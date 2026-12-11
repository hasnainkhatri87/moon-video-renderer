// interior + character scenes: training, capsule, airlock, base rooms, greenhouse, clinic, quake, party, return home
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, shade, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, rng, fbm1, noise1, fract } from "./core.js";
import { PAL, starfield, spaceBg, text, F, moduleInterior, lightCone, table, mug, tray, plant, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, pose, A, CREW, chair, handAt } from "./rig.js";
import { lowerThird, glassCard, infoBg } from "./ui.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a", GREEN = "#6be38a", PINK = "#ff5fd2", ORANGE = "#ff8a3d";
const fadeIn = (t, t0, d = .5) => sstep(t0, t0 + d, t);
const win = (t, a, b, d = .4) => sstep(a, a + d, t) * (1 - sstep(b - d, b, t));
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z, r: (a.r || 0) + b.r });
const LI = { a: -Math.PI / 2 - .4, rim: "#ffd7a0", rimA: .8, amt: .42, shadow: "#0d1226", cel: .3 };
const LC = (rim, o = {}) => Object.assign({ a: -Math.PI / 2 - .35, rim, rimA: .85, amt: .45, shadow: "#0a0e1c", cel: .3 }, o);
const withBeard = (k, b) => Object.assign({}, CREW[k], { beard: Math.max(CREW[k].beard || 0, b) });
// ground y that puts a standing figure's head top at `top`; seat y for a seated one
const stand = (top, sc) => top + 401 * sc, seatAt = (top, sc) => top + 273 * sc;
// map a point drawn in layer d1 to the coordinates of layer d2 (so effects line up across parallax layers)
function rebase(S, x, y, d1, d2) { const c = S.cam, k1 = 1 + (c.z - 1) / d1, k2 = 1 + (c.z - 1) / d2;
  const sx = (x - W / 2 - c.x / d1) * k1, sy = (y - H / 2 - c.y / d1) * k1; return [sx / k2 + W / 2 + c.x / d2, sy / k2 + H / 2 + c.y / d2]; }

function interior(S, o = {}) {
  S.layer(2.2, g => { moduleInterior(g, { t: S.t, win: o.win, planets: S.planets, drawPlanet, key: o.key || "int", warm: o.warm });
    if (o.tint) { g.save(); g.globalCompositeOperation = "color"; g.fillStyle = rgba(o.tint, o.tintA ?? .3); g.fillRect(-W, -H, W * 3, H * 3); g.restore(); }
    if (o.dim) { g.fillStyle = `rgba(2,4,10,${o.dim})`; g.fillRect(-W, -H, W * 3, H * 3); } if (o.back) o.back(g); });
  if (o.cone !== false) S.layer(1.6, g => { const x = o.lx ?? W * .5; lightCone(g, x, 30, 240, 1000, H * .9, o.lc || "#ffd9a0", o.la ?? .1, S.t, 50); glow(g, x, 40, 280, o.lc || "#ffe2b0", .45 * (o.la ?? .1) / .1); });
}
const hud = (g, t, a, l1, l2, col = GOLD) => lowerThird(g, t, a, l1, l2, col);
function monitor(g, x, y, w, h, fn, glowCol = "#7fb8ff") {
  g.fillStyle = "#0a0d14"; rr(g, x - 14, y - 14, w + 28, h + 28, 16); g.fill(); g.strokeStyle = "#3a4152"; g.lineWidth = 3; g.stroke();
  g.save(); rr(g, x, y, w, h, 6); g.clip(); fn(g, x, y, w, h); g.fillStyle = "rgba(255,255,255,.03)"; for (let yy = y; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1); g.restore();
  glow(g, x + w / 2, y + h / 2, Math.max(w, h) * .9, glowCol, .18);
}
function bubble(g, x, y, s, a = 1, o = {}) { if (a <= 0) return; g.save(); g.globalAlpha = a; const sz = o.size || 34; g.font = `600 ${sz}px ${F.display}`; const tw = g.measureText(s).width + 70, k = E.outBack(clamp(a * 1.4));
  g.translate(x, y); g.scale(k, k); g.fillStyle = "rgba(250,248,240,.93)"; rr(g, -tw / 2, -sz * 1.3, tw, sz * 2.4, sz * 1.2); g.fill(); const tx = (o.tail ?? -1) * 24;
  g.beginPath(); g.moveTo(tx - 16, sz * .9); g.lineTo(tx * 2.2, sz * 2.1); g.lineTo(tx + 16, sz * .9); g.fill();
  text(g, s, 0, -sz * .1, { size: sz, w: 600, col: "#1b2030" }); g.restore(); }
// lying figure (rotated rig): x,y = feet end, head toward -x, face up
function lying(g, x, y, sc, c, P, o = {}) { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); person(g, Object.assign({ x: 0, y: 0, sc, c, P, shadow: false, light: LI }, o)); g.restore(); }
function bunkBed(g, x, y, w, col = "#2b3346") { g.fillStyle = shade(col, -.25); rr(g, x - w / 2, y, w, 40, 10); g.fill(); g.fillStyle = "#8f9bb0"; rr(g, x - w / 2 + 10, y - 22, w - 20, 26, 12); g.fill(); g.fillStyle = col; rr(g, x - w / 2 - 10, y - 140, 20, 190, 8); g.fill(); rr(g, x + w / 2 - 10, y - 80, 20, 130, 8); g.fill(); }

// ---------- set dressing (varied per room)
function shelf(g, x, y, w, seed) {
  const R = rng(seed);
  g.fillStyle = "#3a4458"; rr(g, x, y, w, 10, 3); g.fill(); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, y + 10, w, 6);
  g.fillStyle = "#2a3142"; g.fillRect(x + 10, y + 10, 8, 26); g.fillRect(x + w - 18, y + 10, 8, 26);
  let cx = x + 12;
  while (cx < x + w - 50) { const bw = 36 + R() * 56, bh = 30 + R() * 46, k = R(), col = ["#b8a27a", "#5a6f8a", "#9aa4b2", "#8a5a4a", "#4a7a6a", "#c9a040"][Math.floor(R() * 6)];
    if (k < .6) { g.fillStyle = col; rr(g, cx, y - bh, bw, bh, 4); g.fill(); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(cx, y - bh, bw, 6); g.fillStyle = "rgba(240,240,235,.7)"; g.fillRect(cx + 6, y - bh * .6, bw * .5, 5); cx += bw + 6 + R() * 8; }
    else { const r = bw * .26; g.fillStyle = col; rr(g, cx, y - bh, r * 2, bh, r); g.fill(); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(cx + r * .4, y - bh + 6, 4, bh - 12); cx += r * 2 + 6 + R() * 8; } }
}
function wallScreen(g, x, y, w, h, col, t, kind = 0) {
  g.fillStyle = "#0a0d14"; rr(g, x - 8, y - 8, w + 16, h + 16, 10); g.fill(); g.strokeStyle = "#3a4152"; g.lineWidth = 2; g.stroke();
  g.save(); rr(g, x, y, w, h, 4); g.clip(); g.fillStyle = "#07101c"; g.fillRect(x, y, w, h);
  g.strokeStyle = rgba(col, .85); g.fillStyle = rgba(col, .7); g.lineWidth = 2;
  if (kind === 0) { g.beginPath(); for (let i = 0; i <= 40; i++) { const xx = x + i / 40 * w, yy = y + h * .55 + Math.sin(i * .7 + t * 3) * h * .22 * Math.sin(i * .21 + t); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  if (kind === 1) for (let i = 0; i < 5; i++) g.fillRect(x + 8, y + 8 + i * (h - 16) / 5, (w - 16) * (.3 + .6 * fract(Math.sin(i * 9.1) * 99 + t * .05)), (h - 16) / 5 - 5);
  if (kind === 2) for (let i = 0; i < 8; i++) { const hh = (h - 16) * (.2 + .7 * (.5 + .5 * Math.sin(t * 1.3 + i * 1.7))); g.fillRect(x + 8 + i * (w - 16) / 8, y + h - 8 - hh, (w - 16) / 8 - 5, hh); }
  if (kind === 3) { g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, xx = x + u * w, ph = fract(u * 3 - t * .8), yy = y + h * .6 - (ph < .08 ? Math.sin(ph / .08 * Math.PI) * h * .4 : 0); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  g.fillStyle = "rgba(255,255,255,.03)"; for (let yy = y; yy < y + h; yy += 3) g.fillRect(x, yy, w, 1); g.restore();
  glow(g, x + w / 2, y + h / 2, w * .8, col, .1);
}
function pipes(g, x0, y0, x1, y1, n = 3, col = "#2a3140") { g.lineCap = "round"; for (let i = 0; i < n; i++) { g.strokeStyle = shade(col, i * .08); g.lineWidth = 12 - i * 2; g.beginPath(); g.moveTo(x0, y0 + i * 16); g.lineTo(x1, y1 + i * 16); g.stroke(); g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 + i * 16 - 3); g.lineTo(x1, y1 + i * 16 - 3); g.stroke(); } g.lineCap = "butt"; }
function clockBox(g, x, y, s, col = RED) { g.fillStyle = "#0a0d14"; rr(g, x - 110, y - 40, 220, 80, 12); g.fill(); g.strokeStyle = "#3a4152"; g.lineWidth = 2; g.stroke(); text(g, s, x, y + 2, { font: F.mono, size: 46, w: 700, col }); glow(g, x, y, 140, col, .15); }
function hatchDoor(g, x, y, w, h, col = "#4a5366") { g.fillStyle = shade(col, -.35); rr(g, x - 18, y - 18, w + 36, h + 36, 40); g.fill(); g.fillStyle = col; rr(g, x, y, w, h, 30); g.fill();
  g.fillStyle = shade(col, -.15); rr(g, x + 20, y + 20, w - 40, h - 40, 20); g.fill(); g.fillStyle = "#ffcf3a"; for (let i = 0; i < 6; i++) g.fillRect(x + 30 + i * (w - 60) / 6, y + h - 34, (w - 60) / 12, 10); g.fillStyle = "#c9ced6"; rr(g, x + w - 44, y + h * .45, 16, 70, 8); g.fill(); }

export const INT = {
  training: {
    grade: { bloom: .7, vig: .65 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "pool";
      if (mode === "pool") { S.cam = camAt({ from: { x: -40, z: 1.02 }, to: { x: 60, z: 1.12 } }, p);
        S.layer(3, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * 2, [[0, "#3fb6d8"], [.5, "#0d5a86"], [1, "#03213a"]]); g.fillRect(-W, -H, W * 3, H * 3);
          g.globalCompositeOperation = "lighter"; for (let i = 0; i < 14; i++) { const x = i * 170 - 100 + Math.sin(t * .4 + i) * 40; g.fillStyle = lgrad(g, 0, -100, 0, H, [[0, "rgba(180,240,255,.16)"], [1, "rgba(180,240,255,0)"]]); g.beginPath(); g.moveTo(x, -100); g.lineTo(x + 60, -100); g.lineTo(x + 200, H); g.lineTo(x + 120, H); g.fill(); } g.globalCompositeOperation = "source-over";
          g.fillStyle = "#0b3350"; g.fillRect(-W, H * .86, W * 3, H); for (let i = -10; i < 30; i++) { g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + (i - 10) * 60, H * .86); g.lineTo(W / 2 + (i - 10) * 220, H * 1.3); g.stroke(); }
          // mock-up lander + grey "regolith" mounds on the pool floor
          g.fillStyle = "#5d7488"; for (const [x, r] of [[W * .1, 160], [W * .3, 90], [W * .86, 130]]) { ell(g, x, H * .88, r, r * .3); g.fill(); }
          g.fillStyle = "#6f8aa0"; rr(g, W * .62, H * .5, 420, 30, 6); g.fill(); g.fillRect(W * .62 + 20, H * .5, 14, H * .38); g.fillRect(W * .62 + 380, H * .5, 14, H * .38); g.fillStyle = "#8a6a2a"; rr(g, W * .62 + 60, H * .38, 300, 120, 10); g.fill(); g.fillStyle = "rgba(255,210,120,.35)"; g.fillRect(W * .62 + 60, H * .38, 300, 16); });
        S.layer(1.4, g => { const y = H * .66 + Math.sin(t * .8) * 16, x = lerp(W * .36, W * .46, E.io2(p)); g.save(); g.translate(x, y); g.rotate(Math.sin(t * .5) * .05); person(g, { x: 0, y: 0, sc: 1.15, c: CREW.you, P: mixFloat(t), suit: true, light: { a: -Math.PI / 2, rim: "#bff0ff", rimA: .9, amt: .5, tint: "#2aa0d0", tintA: .2 }, shadow: false }); g.restore();
          for (let i = 0; i < 40; i++) { const k = fract(t * .2 + i * .07), xx = x + 20 + Math.sin(i * 3 + t) * 30 + (i % 5) * 8, yy = y - 440 - k * 600; g.strokeStyle = `rgba(220,250,255,${.6 * (1 - k)})`; g.lineWidth = 2; circle(g, xx, yy, 3 + (i % 4) * 2); g.stroke(); } });
        S.screen(g => hud(g, t, .5, "HOUSTON · GIANT POOL", "PRACTISING MOONWALKS", CYAN)); return; }
      if (mode === "tools") { S.cam = camAt("push", p);
        S.layer(2, g => { infoBg(g, t); text(g, "YOU ALSO LEARN TO…", W / 2, H * .17, { size: 42, w: 700, track: 6, a: fadeIn(t, .2) });
          const items = [["FIX A TOILET", "🔧"], ["PULL A TOOTH", "🦷"], ["CUT HAIR", "✂️"]];
          items.forEach(([lab, ic], i) => { const k = E.outBack(clamp((t - .5 - i * S.dur * .12) / .5)); if (k <= 0) return; const x = W * (.25 + i * .25), y = H * .55 + Math.sin(t * 1.2 + i) * 6;
            g.save(); g.translate(x, y); g.scale(k, k); glassCard(g, -180, -170, 360, 340, 34, CYAN);
            g.font = "120px 'Segoe UI Emoji'"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ic, 0, -30); text(g, lab, 0, 110, { size: 30, w: 700, track: 3 }); g.restore(); }); });
        return; }
      // cave: six people around one lantern, faces lit from below
      S.cam = camAt({ from: { z: 1.04, y: 10 }, to: { z: 1.16, y: -10 } }, p);
      const fl = .86 + .14 * noise1(t * 7);
      S.layer(3, g => { g.fillStyle = "#050404"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .78, 760, "#ffb050", .34 * fl);
        g.fillStyle = "#1a1512"; g.beginPath(); g.moveTo(-W, -H); g.lineTo(W * 2, -H); g.lineTo(W * 2, H * .3); for (let x = W * 2; x > -W; x -= 90) g.lineTo(x, H * .22 + Math.abs(fbm1(x * .004)) * 200); g.fill();
        g.fillStyle = "#120e0c"; for (let i = 0; i < 9; i++) { const x = i * 250 - 80; g.beginPath(); g.moveTo(x - 30, H * .2); g.lineTo(x, H * .2 + 80 + (i % 3) * 50); g.lineTo(x + 30, H * .2); g.fill(); }
        g.fillStyle = "#211a15"; g.fillRect(-W, H * .8, W * 3, H); });
      S.layer(1.2, g => {
        const seats = [["tomas", .3, .75, 1, .95], ["amara", .7, .75, -1, .95], ["kenji", .39, .84, 1, 1.15], ["doc", .61, .84, -1, 1.15], ["you", .16, .97, 1, 1.4], ["cmdr", .84, .97, -1, 1.4]];
        seats.forEach(([k, x, y, f, sc], i) => { const P = A.sit(t + i * 1.3, i); P.look = [.5, .2]; P.armF = [.95, 1.1]; P.armB = [.9, 1.15];
          if (k === "you") { P.look = [.9, -.1]; P.brow = -.2; P.smile = 0; } if (k === "tomas") { P.brow = -.7; P.smile = -.3; P.lid = .3; } if (k === "amara") { P.lid = .45 + .1 * Math.sin(t); P.head = .12; }
          if (k === "kenji") { P.armF = [1.0 + Math.abs(Math.sin(t * 9)) * .08, .9]; P.look = [.2, .6]; P.brow = -.4; } if (k === "cmdr") { P.smile = .35; } if (k === "doc") { P.look = [-.6 + .9 * sstep(.4, .6, fract(t / 5)), 0]; }
          person(g, { x: W * x, y: H * y, sc, c: CREW[k], P, face: f, slot: i, light: { a: .35, rim: "#ffb050", rimA: 1, amt: .75, shadow: "#050302", cel: .45 }, shadow: false });
          if (i === 1) { g.fillStyle = "#2a2a2a"; rr(g, W * .5 - 24, H * .8, 48, 44, 8); g.fill(); g.fillStyle = `rgba(255,207,138,${fl})`; rr(g, W * .5 - 16, H * .8 + 6, 32, 28, 6); g.fill(); glow(g, W * .5, H * .82, 160, "#ffcf8a", .9 * fl); } }); });
      S.screen(g => { hud(g, t, .5, "A WEEK IN A CAVE", "WHO CRACKS FIRST?", RED); });
    },
  },
  capsuleIn: {
    grade: { bloom: .6, temp: .05, con: 1.08, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, shakeK = sh.shake ? 1 : 0; S.cam = camAt("push", p); if (shakeK) S.cam = add(S.cam, shake(t, 14 * (1 - sstep(S.dur * .85, S.dur, t)), 4));
      S.layer(3, g => { g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#2a3140"], [1, "#11151e"]]); g.fillRect(-W, -H, W * 3, H * 3);
        for (let i = 0; i < 9; i++) { g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .5, -200); g.lineTo(-200 + i * 300, H + 100); g.stroke(); }
        g.fillStyle = "#151a24"; rr(g, W * .04, H * .05, W * .52, H * .2, 20); g.fill(); for (let i = 0; i < 3; i++) monitorSmall(g, W * .06 + i * 320, H * .07, t + i, sh.shake ? RED : CYAN);
        for (let i = 0; i < 14; i++) { const on = Math.sin(t * 3 + i * 1.7) > 0; g.fillStyle = on ? ["#3fd17a", "#ffcf5a", "#ff5a4a"][i % 3] : "#20262f"; circle(g, W * .07 + i * 70, H * .235, 5); g.fill(); }
        const wx = W * .9, wy = H * .2; g.save(); circle(g, wx, wy, 100); g.clip(); spaceBg(g, "#02040a"); starfield(g, 141, 300, 400, 400, .8);
        if (sh.shake) { g.fillStyle = lgrad(g, 0, wy - 100, 0, wy + 100, [[0, "#0b1430"], [1, "#4a7ac0"]]); g.fillRect(wx - 100, wy - 100, 200, 200); } else drawPlanet(g, S.planets, wx + 30, wy + 50, 84, { rot: 2.3 + t * .02, tilt: .4, sun: [-.6, .2, .8], cloudRot: t * .01 }); g.restore();
        g.strokeStyle = "#8d97a8"; g.lineWidth = 16; circle(g, wx, wy, 110); g.stroke();
        g.fillStyle = "#0e121a"; g.fillRect(-W, H * .92, W * 3, H); });
      S.layer(1.3, g => {
        const L = { a: -.4, rim: sh.shake ? "#ffb08a" : "#bcd8ff", rimA: .75, amt: .45, shadow: "#0a0e1c" };
        const crew = [["kenji", W * .44, H * .5, .92, 2], ["amara", W * .76, H * .5, .92, 3], ["cmdr", W * .26, H * .68, 1.5, 0], ["you", W * .58, H * .68, 1.5, 1]];
        crew.forEach(([k, x, y, sc, i]) => { const back = i > 1;
          couch(g, x, y, sc, back ? "#2c3344" : "#3a4256");
          const P = A.sit(t + i * 2, i); P.armF = [1.0, .9]; P.armB = [.9, 1.0]; P.look = [.5, -.1];
          if (sh.shake) { const gk = sstep(0, S.dur * .6, t) * (1 - sstep(S.dur * .85, S.dur, t)); P.smile = lerp(0, -.45, gk); P.brow = lerp(0, -.9, gk); P.lid = .35 * gk; P.open = .22 * gk; P.head = -.18 * gk; P.armF = [lerp(1, .55, gk), .5]; P.armB = [lerp(.9, .5, gk), .5]; P.lean = -.06 * gk;
            if (t > S.dur * .85) { P.smile = .4; P.brow = .5; P.look = [.3, -.8]; } }
          if (sh.calm || sh.pencil) { P.smile = .6; P.look = [.2, -.6]; P.head = -.1; P.armF = [1.4 + Math.sin(t * .6 + i) * .12, .5]; P.armB = [1.2, .6]; }
          if (sh.pencil && k === "you") { const pk = sstep(.4, S.dur * .7, t); P.look = [.7, lerp(.5, -.8, pk)]; P.head = lerp(.1, -.18, pk); P.brow = .5; P.open = .3 * pk; }
          if (sh.tortilla && k === "you") { P.armF = [1.5, 1.4]; P.smile = .5; P.open = .3 * Math.abs(Math.sin(t * 3)); }
          if (sh.tortilla && k !== "you") { P.smile = .5; P.look = [k === "cmdr" ? .8 : -.2, 0]; }
          if (sh.crumbs) { P.brow = -.5; P.smile = -.2; P.look = [.4, -.4]; }
          const o = { x, y, sc, c: CREW[k], P, slot: i, light: back ? Object.assign({}, L, { amt: .65, tint: "#0a0e1c", tintA: .25 }) : L, shadow: false };
          if (sh.tortilla && k === "you") o.prop = (g2, hx, hy) => { g2.fillStyle = "#e8c98a"; ell(g2, hx + 18, hy - 10, 40, 34, .4); g2.fill(); g2.fillStyle = "rgba(160,110,50,.6)"; for (let j = 0; j < 7; j++) { circle(g2, hx + 4 + (j * 13) % 36, hy - 26 + (j * 7) % 30, 3); g2.fill(); } };
          person(g, o); straps(g, x, y, sc); });
        if (sh.pencil) { const k = E.out2(inv(.4, S.dur * .8, t)), x = lerp(W * .58 + 95, W * .66, k) + Math.sin(t) * 16, y = lerp(H * .68 - 22, H * .36, k); g.save(); g.translate(x, y); g.rotate(t * .7 * k); g.fillStyle = "#ffcf3a"; g.fillRect(-60, -7, 110, 14); g.fillStyle = "#f2c9a0"; g.beginPath(); g.moveTo(50, -7); g.lineTo(72, 0); g.lineTo(50, 7); g.fill(); g.fillStyle = "#333"; g.beginPath(); g.moveTo(64, -3); g.lineTo(72, 0); g.lineTo(64, 3); g.fill(); g.fillStyle = "#e88a9a"; g.fillRect(-72, -7, 14, 14); g.restore(); }
        if (sh.crumbs || sh.calm) { const R = rng(8); for (let i = 0; i < (sh.crumbs ? 70 : 6); i++) { const x = R() * W, y = R() * H * .8 + Math.sin(t * (.3 + R()) + i) * 30, s = sh.crumbs ? 3 + R() * 5 : 8; g.fillStyle = sh.crumbs ? "#c9a36a" : ["#ffcf5a", "#e0412f", "#7fd8ff"][i % 3]; g.save(); g.translate(x + t * 10 * (R() - .5), y); g.rotate(t * R()); g.fillRect(-s / 2, -s / 2, s, s * .7); g.restore(); } }
      });
      S.screen(g => {
        if (sh.shake) { const gF = t > S.dur * .85 ? 0 : lerp(1, 3, E.in2(clamp(t / (S.dur * .75)))); hud(g, t, .2, t > S.dur * .85 ? "8 MINUTES LATER" : "LAUNCH", t > S.dur * .85 ? "ENGINES OFF" : gF.toFixed(1) + " × YOUR WEIGHT", t > S.dur * .85 ? CYAN : RED); }
        if (sh.pencil) hud(g, t, 1.2, "TEN MINUTES LATER", "ZERO GRAVITY", CYAN);
        if (sh.tortilla) hud(g, t, .5, "4 PEOPLE · A MINIVAN-SIZED CAPSULE", "TORTILLAS, NOT BREAD");
        if (sh.crumbs) { const it = ["EYES", "AIR FILTERS", "ELECTRONICS"]; it.forEach((s, i) => { const k = fadeIn(t, .5 + i * S.dur * .15); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(60,10,10,.75)"; rr(g, W - 560, 600 + i * 96, 460, 76, 12); g.fill(); g.fillStyle = RED; g.fillRect(W - 560, 600 + i * 96, 6, 76); text(g, "CRUMBS IN THE " + s, W - 530, 638 + i * 96, { size: 26, w: 700, align: "left" }); g.restore(); }); }
      });
    },
  },
  thumbPOV: {
    grade: { bloom: .8, vig: .75 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1 }, to: { z: 1.06 } }, p);
      const ex = W * .54, ey = H * .4;
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 151, 1500, W * 1.6, H * 1.6, .8); });
      S.layer(12, g => { glow(g, ex, ey, 150, "#6fb6ff", .35); drawPlanet(g, S.planets, ex, ey, 62, { rot: 2.8 + t * .03, tilt: .4, sun: [-.6, .2, .8], cloudRot: t * .01, lights: 1 }); });
      // your hand: a thumbs-up seen from behind, the thumb slides over the little Earth until it hides it completely
      S.layer(1, g => { const k = E.io3(inv(.5, S.dur * .7, t)), [tx, ty] = rebase(S, ex, ey, 12, 1);
        const ox = lerp(520, 0, k), oy = lerp(640, 0, k) + Math.sin(t * 1.3) * 3 * k;
        g.save(); g.translate(tx + ox - 15, ty + oy + 296); g.rotate(.16);
        g.fillStyle = "#24324e"; rr(g, -40, 180, 330, 760, 110); g.fill(); g.fillStyle = "#e0412f"; g.fillRect(-30, 250, 310, 16);
        g.fillStyle = "#1b263c"; rr(g, -50, 150, 340, 90, 40); g.fill();
        g.fillStyle = lgrad(g, -170, 0, 190, 0, [[0, "#e9b994"], [.6, "#d9a07a"], [1, "#b67a56"]]); rr(g, -150, -150, 330, 320, 120); g.fill();
        g.strokeStyle = "rgba(120,70,50,.35)"; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(40 + i * 46, -120); g.quadraticCurveTo(60 + i * 46, -10, 40 + i * 46, 120); g.stroke(); }
        g.fillStyle = "#c58a64"; for (let i = 0; i < 4; i++) { ell(g, 150, -100 + i * 70, 34, 30); g.fill(); }
        // thumb
        g.fillStyle = lgrad(g, -110, 0, 50, 0, [[0, "#f0c4a2"], [.7, "#e2b088"], [1, "#c48c66"]]); g.beginPath(); g.moveTo(-120, -110); g.bezierCurveTo(-125, -260, -110, -360, -30, -372); g.bezierCurveTo(40, -372, 56, -290, 46, -110); g.closePath(); g.fill();
        g.fillStyle = "#f4cdb5"; rr(g, -78, -350, 92, 120, 40); g.fill(); g.fillStyle = "rgba(255,255,255,.4)"; rr(g, -66, -342, 30, 70, 14); g.fill(); g.strokeStyle = "rgba(150,90,70,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-82, -230); g.quadraticCurveTo(-32, -214, 18, -230); g.stroke();
        g.strokeStyle = "rgba(120,70,50,.35)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-100, -160); g.quadraticCurveTo(-40, -148, 30, -162); g.stroke();
        // earthlight wrapping around the thumb tip
        g.strokeStyle = rgba("#9fd0ff", .55 * k); g.lineWidth = 5; g.beginPath(); g.moveTo(-122, -200); g.bezierCurveTo(-120, -300, -100, -366, -30, -374); g.bezierCurveTo(30, -374, 52, -320, 50, -220); g.stroke();
        g.restore(); }, { blur: 1.5 });
      // capsule window frame
      S.layer(.85, g => { g.fillStyle = "#07090e"; g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.ellipse(W * .5, H * .5, W * .56, H * .62, 0, 0, TAU); g.fill("evenodd"); g.strokeStyle = "#2a3140"; g.lineWidth = 40; ell(g, W * .5, H * .5, W * .56 + 20, H * .62 + 20); g.stroke(); }, { blur: 6, slot: 2 });
      S.screen(g => hud(g, t, .5, "THE WHOLE EARTH", "BEHIND YOUR THUMB", CYAN));
    },
  },
  suitUp: {
    grade: { bloom: .6, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, worn = sh.mode === "worn"; S.cam = camAt("push", p);
      S.layer(2, g => { infoBg(g, t);
        const P = A.idle(t); if (worn) { P.armF = [.5, .4]; P.armB = [.45, .4]; }
        person(g, { x: W * .5, y: H * .94, sc: 1.55, c: CREW.you, P, suit: true, view: "front", visor: worn ? .4 : 1, light: { a: -Math.PI / 2 - .4, rim: CYAN, rimA: .7, amt: .3 } });
        if (!worn) { const k = E.io2(inv(S.dur * .25, S.dur * .5, t)); g.save(); g.globalAlpha = .9 * k; g.strokeStyle = "#4db8ff"; g.lineWidth = 4; for (let i = 0; i < 9; i++) { g.beginPath(); for (let y = 0; y < 300; y += 10) { const xx = W * .5 - 80 + i * 20 + Math.sin(y * .05 + i + t * 2) * 8; y ? g.lineTo(xx, H * .4 + y) : g.moveTo(xx, H * .4 + y); } g.stroke(); } g.restore();
          callout(g, W * .56, H * .3, W * .7, H * .2, "ON EARTH IT WEIGHS", "100+ KG", fadeIn(t, S.dur * .12));
          callout(g, W * .47, H * .55, W * .38, H * .42, "COOLING WATER TUBES", "IN YOUR UNDERWEAR", fadeIn(t, S.dur * .3), CYAN);
          callout(g, W * .6, H * .8, W * .7, H * .68, "TO PUT ON", "40 MIN", fadeIn(t, S.dur * .58));
          callout(g, W * .42, H * .86, W * .34, H * .76, "TO TAKE OFF", "LONGER", fadeIn(t, S.dur * .78), "#ff8a3d"); }
        else { const R = rng(3), k = sstep(0, S.dur * .5, t); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,80,70,${.45 * R() * k})`; circle(g, W * .5 + (R() - .5) * 260, H * .45 + R() * 420, 4 + R() * 12); g.fill(); }
          callout(g, W * .44, H * .72, W * .36, H * .6, "GLOVE SEAMS", "WEARING THROUGH", fadeIn(t, S.dur * .3), RED); callout(g, W * .5, H * .22, W * .66, H * .2, "VISOR", "SCRATCHED", fadeIn(t, S.dur * .12), RED);
          callout(g, W * .56, H * .62, W * .66, H * .52, "YOURS HAS TO LAST", "YEARS", fadeIn(t, S.dur * .6), GOLD); }
        text(g, worn ? "APOLLO SUITS LASTED 3 DAYS" : "A TINY SPACESHIP", W / 2, 110, { size: 44, w: 700, track: 6, a: fadeIn(t, .2) }); });
    },
  },
  airlock: {
    grade: { bloom: .55, temp: -.05, con: 1.1, vig: .72 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "helmetOff"; S.cam = camAt(mode === "scratch" ? "pushBig" : "push", p);
      if (mode === "scratch") { S.layer(2, g => { g.fillStyle = "#0d1018"; g.fillRect(-W, -H, W * 3, H * 3); const cx = W / 2, cy = H / 2;
          g.save(); circle(g, cx, cy, 420); g.clip(); g.fillStyle = lgrad(g, cx - 400, cy - 400, cx + 400, cy + 400, [[0, "#ffe6a6"], [.45, "#d99a2b"], [1, "#2a1606"]]); g.fillRect(0, 0, W, H);
          const k = E.io2(inv(.3, S.dur * .7, t)), R = rng(9); g.strokeStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 90 * k; i++) { const x = cx + (R() - .5) * 760, y = cy + (R() - .5) * 760, a = R() * TAU, l = 10 + R() * 80; g.lineWidth = .5 + R() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.restore();
          g.strokeStyle = "#e9edf2"; g.lineWidth = 40; circle(g, cx, cy, 440); g.stroke();
          // magnified dust grain: sharp like crushed glass
          const gk = fadeIn(t, S.dur * .35, .6); if (gk > 0) { g.save(); g.globalAlpha = gk; g.translate(W * .8, H * .3); g.fillStyle = "rgba(8,12,22,.85)"; circle(g, 0, 0, 150); g.fill(); g.strokeStyle = CYAN; g.lineWidth = 3; g.stroke(); g.fillStyle = "#b9b2a6"; g.beginPath(); g.moveTo(-70, 30); g.lineTo(-20, -80); g.lineTo(10, -30); g.lineTo(60, -90); g.lineTo(80, 20); g.lineTo(20, 70); g.lineTo(-40, 60); g.closePath(); g.fill(); g.fillStyle = "#e9e4da"; g.beginPath(); g.moveTo(-20, -80); g.lineTo(10, -30); g.lineTo(-30, 10); g.closePath(); g.fill(); g.restore(); text(g, "×1000", W * .8, H * .3 + 185, { size: 26, w: 700, col: CYAN, a: gk }); } });
        S.screen(g => hud(g, t, .6, "MOON DUST", "SCRATCHES VISORS", RED)); return; }
      interior(S, { key: "airlock", lx: W * .5, lc: "#dfe9ff", la: .09, tint: "#7fa0c0", tintA: .2, back: g => { g.fillStyle = "#2a303c"; circle(g, W * .86, H * .48, 190); g.fill(); g.strokeStyle = "#8d97a8"; g.lineWidth = 16; circle(g, W * .86, H * .48, 190); g.stroke(); g.fillStyle = "#151a24"; circle(g, W * .86, H * .48, 140); g.fill(); g.strokeStyle = "#ffcf3a"; g.lineWidth = 10; g.setLineDash([24, 18]); circle(g, W * .86, H * .48, 205); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#5b6475"; g.fillRect(W * .02, H * .2, W * .3, 12); for (let i = 0; i < 3; i++) suitRack(g, W * (.06 + i * .1), H * .22, .9);
        g.fillStyle = `rgba(255,60,40,${.5 + .5 * Math.sin(S.t * 3)})`; circle(g, W * .86, H * .1, 12); g.fill(); text(g, "AIRLOCK 1", W * .86, H * .17, { size: 24, w: 700, track: 6, col: "#ffcf3a" }); } });
      S.layer(1.1, g => {
        const L = { a: -Math.PI / 2 - .3, rim: "#dfe9ff", rimA: .8, amt: .45, shadow: "#0a0e1c", cel: .3 };
        if (mode === "helmetOff") { const k = E.out3(inv(.3, 1.6, t)), P = A.idle(t); P.armF = [lerp(2.5, 1.25, k), lerp(.9, .45, k)]; P.smile = lerp(0, -.35, fadeIn(t, 1.8)); P.brow = -.9 * fadeIn(t, 1.8); P.look = [.4, 0]; P.open = .22 * fadeIn(t, 2); P.head = -.08 * fadeIn(t, 2);
          person(g, { x: W * .44, y: stand(300, 1.75), sc: 1.75, c: CREW.you, P, suit: true, visor: 0, light: L, prop: (g2, hx, hy) => { g2.save(); g2.translate(hx + 30, hy - 10); g2.strokeStyle = "#e9edf2"; g2.lineWidth = 9; circle(g2, 0, 0, 56); g2.stroke(); g2.fillStyle = "rgba(217,154,43,.85)"; circle(g2, 0, 0, 48); g2.fill(); g2.fillStyle = "rgba(255,255,255,.5)"; ell(g2, -16, -18, 14, 6, -.6); g2.fill(); g2.restore(); } });
          if (t > 1) { const R = rng(4); for (let i = 0; i < 50; i++) { const a = fract(t * .25 + R()), x = W * .5 + (R() - .5) * 700 + Math.sin(t + i) * 40, y = H * .5 - a * 400; g.fillStyle = `rgba(150,145,140,${.22 * Math.sin(a * Math.PI) * fadeIn(t, 1)})`; circle(g, x, y, 12 + a * 40); g.fill(); } } }
        if (mode === "clean") { suitRack(g, W * .68, H * .2, 1.75);
          const P = A.idle(t); P.armF = [1.65 + Math.sin(t * 7) * .22, .35]; P.look = [.6, -.3]; P.head = .05; P.smile = -.05; P.brow = -.2;
          const o = { x: W * .36, y: stand(290, 1.7), sc: 1.7, c: CREW.you, P, light: L, prop: (g2, hx, hy) => { g2.fillStyle = "#6b4a2a"; g2.save(); g2.translate(hx, hy); g2.rotate(.2); g2.fillRect(-6, -8, 70, 16); g2.fillStyle = "#d9c08a"; g2.fillRect(56, -16, 26, 32); g2.restore(); } };
          person(g, o); const [hx, hy] = handAt(o);
          const R = rng(2); for (let i = 0; i < 60; i++) { const a = fract(t * .5 + R()), x = hx + 90 + (R() - .3) * 260 * a, y = hy + (R() - .5) * 200 * a + a * 60; g.fillStyle = `rgba(170,160,150,${.5 * (1 - a)})`; g.fillRect(x, y, 3, 3); }
          // vacuum canister + hose to the suit's legs
          g.fillStyle = "#3a6a8a"; rr(g, W * .86, H * .72, 120, 170, 20); g.fill(); g.fillStyle = "#5a8aaa"; rr(g, W * .86, H * .72, 120, 26, 12); g.fill();
          g.strokeStyle = "#2a2f3a"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(W * .86 + 20, H * .78); g.bezierCurveTo(W * .82, H * .95, W * .74, H * .92, W * .7 + Math.sin(t * 2) * 10, H * .8); g.stroke(); g.lineCap = "butt"; }
        if (mode === "suitOn") { const k = sstep(0, S.dur, t), P = A.idle(t); P.armF = [lerp(2.7, 1.0, sstep(.55, .8, k)), .25]; P.armB = [lerp(2.6, .9, sstep(.55, .8, k)), .25]; P.smile = .15; P.brow = -.3 + .5 * sstep(.8, .95, k); P.look = [.4, -.2];
          person(g, { x: W * .42, y: stand(300, 1.6), sc: 1.6, c: CREW.you, P, suit: true, visor: 0, view: "front", light: L, slot: 0 });
          const P2 = A.idle(t, 3); P2.armF = [1.55 + Math.sin(t * 2) * .08, .5]; P2.armB = [1.3, .7]; P2.look = [.5, -.3]; P2.smile = .3; person(g, { x: W * .7, y: stand(330, 1.5), sc: 1.5, c: CREW.kenji, P: P2, face: -1, light: L, slot: 1 }); }
      });
      S.screen(g => { if (mode === "helmetOff") hud(g, t, 1.2, "THE AIRLOCK SMELLS LIKE", "SPENT GUNPOWDER", "#ff8a3d"); if (mode === "clean") hud(g, t, .5, "AFTER EVERY WALK", "30 MIN OF CLEANING", CYAN); if (mode === "suitOn") { const m = Math.floor(lerp(0, 40, p)); hud(g, t, .3, "SUITING UP", m + " / 40 MIN"); } });
    },
  },
  dollhouse: {
    grade: { bloom: .7, temp: .1, con: 1.08, vig: .6 },
    draw(S) {
      const { t, p } = S, rw = 560, x0 = W / 2 - rw * 2.5 - 40, cxs = [0, 1, 2, 3, 4].map(i => x0 + i * (rw + 20) + rw / 2 - W / 2);
      const zin = sstep(.06, .2, p), u = clamp((p - .16) / .8) * 4, i0 = Math.min(3, Math.floor(u)), f = sstep(.25, .75, u - i0);
      S.cam = { x: lerp(0, lerp(cxs[i0], cxs[i0 + 1], f), E.io2(zin)), y: lerp(40, 110, E.io2(zin)), z: lerp(.66, 1.16, E.io2(zin)), r: 0 };
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 161, 1100, W * 1.6, H * 1.6, .55); });
      S.layer(1, g => {
        g.fillStyle = "#5b5853"; g.beginPath(); g.moveTo(-W, H * .24); g.bezierCurveTo(W * .1, H * .08, W * .9, H * .08, W * 2, H * .24); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
        g.fillStyle = "rgba(255,240,215,.22)"; g.beginPath(); g.moveTo(-W, H * .24); g.bezierCurveTo(W * .1, H * .08, W * .9, H * .08, W * 2, H * .24); g.lineTo(W * 2, H * .27); g.bezierCurveTo(W * .9, H * .11, W * .1, H * .11, -W, H * .27); g.fill();
        const rooms = [["8 BUNKS", "#7fb8ff"], ["GALLEY", "#ffb867"], ["CLINIC · 1 DOCTOR", "#9fe3ff"], ["WORKSHOP · 3D PRINTER", "#ffcf5a"], ["GREENHOUSE", PINK]];
        rooms.forEach(([name, col], i) => { const x = x0 + i * (rw + 20), y = H * .32, h = H * .56;
          g.fillStyle = "#c9cdd3"; rr(g, x - 16, y - 16, rw + 32, h + 32, 120); g.fill(); g.fillStyle = col === PINK ? "#2a1430" : "#1a2130"; rr(g, x, y, rw, h, 104); g.fill();
          g.save(); rr(g, x, y, rw, h, 104); g.clip(); glow(g, x + rw / 2, y + 40, rw, col, .35); g.fillStyle = "#121620"; g.fillRect(x, y + h - 70, rw, 70);
          roomProps(g, i, x, y, rw, h, t); g.restore();
          if (i < 4) { g.fillStyle = "#9a958d"; rr(g, x + rw + 4, y + h * .45, 32, 120, 10); g.fill(); }
          // label pill: all visible in the wide view, then the one in focus
          const a = Math.max(1 - zin, 1 - sstep(.35, .75, Math.abs(u - i))) * fadeIn(t, .4 + i * .15);
          if (a > .01) { g.save(); g.globalAlpha = a; g.font = `700 26px ${F.display}`; g.letterSpacing = "4px"; const tw = g.measureText(name).width + 70; g.letterSpacing = "0px"; const lx = x + rw / 2, ly = y + 66;
            g.fillStyle = "rgba(6,10,22,.78)"; rr(g, lx - tw / 2, ly - 26, tw, 52, 26); g.fill(); g.strokeStyle = rgba(col, .8); g.lineWidth = 2; g.stroke(); circle(g, lx - tw / 2 + 26, ly, 6); g.fillStyle = col; g.fill();
            text(g, name, lx + 12, ly + 1, { size: 26, w: 700, track: 4 }); g.restore(); } });
      });
      S.screen(g => { const a = (1 - zin) * fadeIn(t, .3); if (a > .01) text(g, "INSIDE: A TINY TOWN", W / 2, 120, { size: 46, w: 700, track: 8, a, glow: "rgba(0,0,0,.6)" }); });
    },
  },
  greenhouse: {
    grade: { bloom: .9, temp: .05, con: 1.06, sat: 1.12, vig: .62, tint: .08 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || (sh.grow === "time" ? "time" : "intro"), close = mode === "brush" || mode === "toothbrush";
      const grow = sh.grow === "time" ? lerp(.15, 1, E.io2(p)) : (sh.grow ?? .8), dark = mode === "dark" ? E.io2(inv(S.dur * .1, S.dur * .4, t)) : 0;
      S.cam = camAt(close ? "pushBig" : mode === "pilot" ? { from: { z: 1.14, x: 40 }, to: { z: 1.0, x: -20 } } : mode === "time" ? { from: { z: 1.0 }, to: { z: 1.12, y: -20 } } : "driftR", p);
      if (close) { S.layer(2, g => { g.fillStyle = "#1a0a1c"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .2, 1000, PINK, .45);
          for (let i = 0; i < 9; i++) { g.save(); g.translate(W * (.1 + i * .1), H * 1.1); g.rotate(Math.sin(i) * .3); g.fillStyle = shade("#4fae4a", (i % 3 - 1) * .15); ell(g, 0, -300, 70, 300); g.fill(); g.restore(); } }, { blur: 6 });
        S.layer(1.1, g => { const cx = W * .45, cy = H * .5, tb = mode === "toothbrush"; g.strokeStyle = "#4a8a3a"; g.lineWidth = 14; g.beginPath(); g.moveTo(cx - 400, cy + 400); g.quadraticCurveTo(cx - 100, cy + 200, cx, cy); g.stroke();
          g.fillStyle = "#4fae4a"; g.save(); g.translate(cx - 180, cy + 240); g.rotate(-.8); ell(g, 0, -40, 26, 50); g.fill(); g.restore();
          for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3 + (tb ? Math.sin(t * 60 + i) * .03 : 0); g.fillStyle = "#ffd93a"; g.save(); g.translate(cx, cy); g.rotate(a); ell(g, 0, -70, 34, 70); g.fill(); g.restore(); } g.fillStyle = "#ff9a1f"; circle(g, cx, cy, 34); g.fill();
          const R0 = rng(5); g.fillStyle = "#ffe066"; for (let i = 0; i < 26; i++) { const a = R0() * TAU, r = R0() * 26; circle(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3); g.fill(); }
          const vib = tb ? Math.sin(t * 90) * 4 : 0, reach = E.io2(inv(.2, 1.4, t)), bx = cx + 40 + vib + Math.sin(t * 2) * 20 + (1 - reach) * 300, by = cy - 30 - (1 - reach) * 200;
          if (tb) { g.save(); g.translate(bx, by); g.rotate(-.7); g.fillStyle = "#e2e6ec"; rr(g, 0, -30, 520, 60, 28); g.fill(); g.fillStyle = "#4db8ff"; rr(g, 120, -20, 40, 40, 10); g.fill(); g.fillStyle = "#b9c2cf"; rr(g, -30, -20, 50, 40, 10); g.fill(); g.restore();
            const R = rng(3), on = sstep(.8, 1.4, t); for (let i = 0; i < 80; i++) { const a = fract(t * .8 + R()), ang = R() * TAU; g.fillStyle = `rgba(255,220,60,${(1 - a) * on})`; circle(g, cx + Math.cos(ang) * a * 260, cy + Math.sin(ang) * a * 200 + a * 60, 3); g.fill(); }
            for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,255,${.25 * on})`; g.lineWidth = 2; g.beginPath(); g.arc(bx + 20, by + 10, 40 + i * 18 + (t * 60 % 18), -2.6, -1.4); g.stroke(); } }
          else { g.save(); g.translate(bx, by); g.rotate(-.6 + Math.sin(t * 3) * .1); g.fillStyle = "#a0602a"; rr(g, 20, -10, 520, 20, 8); g.fill(); g.fillStyle = "#c9cdd3"; g.fillRect(0, -12, 30, 24); g.fillStyle = "#2a1a10"; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(-50, 0, 0, 10); g.fill(); g.fillStyle = "#ffe066"; circle(g, -30, 0, 4); g.fill(); circle(g, -22, -6, 3); g.fill(); g.restore(); } });
        S.screen(g => hud(g, t, .4, mode === "toothbrush" ? "BUZZ LIKE A BUMBLEBEE" : "NO BEES ON THE MOON", mode === "toothbrush" ? "ELECTRIC TOOTHBRUSH" : "POLLINATE BY HAND", GOLD)); return; }
      S.layer(2.2, g => { g.fillStyle = "#1a0f22"; g.fillRect(-W, -H, W * 3, H * 3);
        for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(255,180,240,.06)"; g.lineWidth = 50; g.beginPath(); g.moveTo(i * 200 - 200, -100); g.quadraticCurveTo(i * 200 - 100, H / 2, i * 200 - 200, H + 100); g.stroke(); }
        pipes(g, -W, H * .06, W * 2, H * .06, 2, "#3a2a44"); g.fillStyle = "#120a16"; g.fillRect(-W, H * .86, W * 3, H); });
      S.layer(1.4, g => { const lights = 1 - dark * .85;
        for (let r = 0; r < 3; r++) { const y = H * (.3 + r * .24);
          g.fillStyle = "#b9c0cc"; g.fillRect(-200, y, W + 400, 14); g.fillStyle = `rgba(255,120,230,${.9 * lights})`; g.fillRect(-200, y - 150, W + 400, 10); g.fillStyle = `rgba(120,160,255,${.7 * lights})`; for (let x = -200; x < W + 200; x += 40) g.fillRect(x, y - 150, 18, 10);
          g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, y - 140, 0, y, [[0, `rgba(255,95,210,${.22 * lights})`], [1, "rgba(255,95,210,0)"]]); g.fillRect(-200, y - 140, W + 400, 140); g.globalCompositeOperation = "source-over";
          for (let k = 0; k < 18; k++) { const x = -100 + k * 120 + (r % 2) * 60, kind = (k + r) % 4, gk = clamp(grow * (1.1 - ((k * 7 + r * 3) % 5) * .05));
            if (kind === 3 && (mode === "tomato" || mode === "beard" || mode === "pilot" || grow > .85)) { plant(g, x, y - 4, .9, gk, "#3f9a45", t); if (gk > .6) for (let j = 0; j < 4; j++) { g.fillStyle = mode === "tomato" || grow > .95 ? "#e0412f" : "#8fbf4a"; circle(g, x - 20 + j * 13, y - 40 - (j % 2) * 18, 9); g.fill(); } }
            else plant(g, x, y - 4, .9 + (kind === 1) * .2, gk, kind === 2 ? "#c9b45a" : kind === 1 ? "#7ccf5a" : "#4fae4a", t + k); } }
        // every spare corner fills with green: vines creep down from the top
        if (grow > .5) { g.strokeStyle = "#3f8a3a"; g.lineWidth = 5; for (let i = 0; i < 8; i++) { const x = 80 + i * 250, l = (grow - .5) * 2 * (120 + (i % 3) * 60); g.beginPath(); g.moveTo(x, H * .05); g.quadraticCurveTo(x + 20, H * .05 + l * .5, x - 10, H * .05 + l); g.stroke(); for (let j = 0; j < l / 30; j++) { g.fillStyle = "#5fbf5a"; ell(g, x + (j % 2 ? 10 : -10), H * .05 + j * 30 + 10, 10, 6, j % 2 ? .5 : -.5); g.fill(); } } }
        if (dark) { g.fillStyle = `rgba(2,3,10,${dark * .55})`; g.fillRect(-W, -H, W * 3, H * 3); } });
      S.layer(1.05, g => {
        const L = { a: -Math.PI / 2 - .3, rim: "#ff9be8", rimA: .9, amt: .45, shadow: "#14061a", cel: .3, tint: PINK, tintA: .06 };
        if (mode === "intro" || mode === "crops") { const P = A.idle(t); P.look = [.6, .1]; P.smile = .55; P.armF = [1.45 + Math.sin(t * 1.5) * .05, .35]; P.head = .05;
          const o = { x: W * .26, y: stand(280, 1.75), sc: 1.75, c: CREW.priya, P, light: L, prop: mode === "intro" ? (g2, hx, hy) => { g2.fillStyle = "#4db8ff"; rr(g2, hx - 10, hy - 34, 34, 50, 8); g2.fill(); g2.fillStyle = "#e9edf2"; rr(g2, hx - 4, hy - 50, 22, 18, 4); g2.fill(); g2.fillRect(hx + 16, hy - 46, 18, 6); } : (g2, hx, hy) => { g2.fillStyle = "#7ccf5a"; for (let i = 0; i < 7; i++) { g2.save(); g2.translate(hx + 14, hy - 10); g2.rotate(i * .9); ell(g2, 0, -16, 16, 22); g2.fill(); g2.restore(); } g2.fillStyle = "#a8e07a"; circle(g2, hx + 14, hy - 10, 12); g2.fill(); } };
          person(g, o); if (mode === "intro") { const [hx, hy] = handAt(o); const R = rng(6); for (let i = 0; i < 40; i++) { const a = fract(t * 1.2 + R()), ang = -.4 + (R() - .5) * .6; g.fillStyle = `rgba(200,230,255,${.5 * (1 - a) * (Math.sin(t * 2) > -.3 ? 1 : 0)})`; circle(g, hx + 60 + Math.cos(ang) * a * 260, hy - 70 + Math.sin(ang) * a * 260, 2 + a * 4); g.fill(); } } }
        if (mode === "time") { const P = A.idle(t * .6, 2); P.look = [.4, -.4]; P.smile = lerp(.1, .8, p); person(g, { x: W * .78, y: stand(380, 1.45), sc: 1.45, c: CREW.you, P, face: -1, light: L }); }
        if (mode === "tomato") { const P = A.idle(t); P.smile = 1; P.armF = [1.75, .55]; P.look = [.6, -.2]; P.open = .3 * win(t, S.dur * .3, S.dur * .75); person(g, { x: W * .36, y: stand(270, 1.85), sc: 1.85, c: CREW.you, P, light: L, prop: (g2, hx, hy) => { g2.fillStyle = "#e0412f"; circle(g2, hx + 16, hy - 8, 24); g2.fill(); g2.fillStyle = "rgba(255,255,255,.35)"; ell(g2, hx + 8, hy - 18, 7, 4, -.5); g2.fill(); g2.fillStyle = "#3f9a45"; g2.fillRect(hx + 10, hy - 36, 12, 8); } }); }
        if (mode === "beard") { const P = A.idle(t); P.smile = .55; P.armF = [1.3, 1.9 + Math.sin(t * 3) * .12]; P.look = [.4, -.1]; P.head = -.06; person(g, { x: W * .42, y: stand(260, 1.9), sc: 1.9, c: withBeard("you", 1.15), P, light: L }); }
        if (mode === "dark") { const P = A.idle(t); P.smile = -.35; P.brow = -.7; P.look = [Math.sin(t * .8) * .8, -.2]; P.armF = [.4, 1.2]; P.armB = [.4, 1.2]; person(g, { x: W * .5, y: stand(250, 1.9), sc: 1.9, c: CREW.you, P, view: "front", light: Object.assign({}, L, { amt: .5 + dark * .3, rimA: .9 - dark * .4 }) });
          // the choice: heat for people or light for plants, a balance tipping back and forth
          const tip = Math.sin(t * 1.1) * .25 * dark, cx = W * .5, cy = H * .2; g.save(); g.globalAlpha = fadeIn(t, S.dur * .35); g.translate(cx, cy); g.rotate(tip); g.strokeStyle = "#e9edf2"; g.lineWidth = 6; g.beginPath(); g.moveTo(-380, 0); g.lineTo(380, 0); g.stroke();
          for (const [sx, col, lab] of [[-380, ORANGE, "HEAT"], [380, PINK, "LIGHT"]]) { g.save(); g.translate(sx, 0); g.rotate(-tip); glassCard(g, -90, 20, 180, 120, 20, col); text(g, lab, 0, 80, { size: 30, w: 700, col, track: 4 }); g.restore(); }
          g.restore(); g.fillStyle = "#e9edf2"; g.beginPath(); g.moveTo(cx - 20, cy + 40); g.lineTo(cx, cy); g.lineTo(cx + 20, cy + 40); g.fill(); }
        if (mode === "pilot") { const k = sstep(S.dur * .42, S.dur * .58, t), laugh = 1 - k;
          const P = A.idle(t); P.smile = lerp(1, .05, k); P.open = lerp(.55 * Math.abs(Math.sin(t * 8)) + .2, .45, k); P.brow = lerp(.3, 1, k); P.lid = .5 * laugh * (Math.sin(t * 8) > 0 ? 1 : .6); P.look = k > .5 ? [.6, -.6] : [.8, -.1]; P.head = lerp(-.12, -.2, k); P.armF = k > .5 ? [.4, .5] : [1.2, 1.6];
          person(g, { x: lerp(W * .34, W * .46, sstep(S.dur * .45, S.dur * .8, t)), y: stand(280, 1.75), sc: 1.75, c: CREW.pilot, P, light: L, slot: 0 });
          const P2 = A.idle(t, 3); P2.smile = lerp(.3, .9, k); P2.look = [.6, 0]; person(g, { x: W * .8, y: stand(300, 1.7), sc: 1.7, c: withBeard("you", 1.15), P: P2, face: -1, light: L, slot: 1 }); }
      });
      S.screen(g => { if (mode === "crops") { const it = [["LETTUCE", "30 DAYS"], ["POTATOES", "90 DAYS"], ["WHEAT", ""], ["BEANS", ""]]; it.forEach(([a, b], i) => { const k = fadeIn(t, .3 + i * S.dur * .14); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(20,6,24,.75)"; rr(g, W - 520, 140 + i * 110, 420, 88, 14); g.fill(); g.fillStyle = GREEN; g.fillRect(W - 520, 140 + i * 110, 6, 88);
          text(g, a, W - 490, 184 + i * 110, { size: 32, w: 700, align: "left" }); if (b) text(g, b, W - 130, 184 + i * 110, { size: 28, w: 600, align: "right", col: GREEN }); g.restore(); }); }
        if (sh.grow === "time") { text(g, "DAY " + Math.round(lerp(1, 90, p)), W - 120, 120, { font: F.mono, size: 56, w: 700, align: "right", col: GREEN }); hud(g, t, .5, "THE MOST IMPORTANT ROOM", "ON THE MOON", GREEN); }
        if (mode === "intro") hud(g, t, .6, "THE GREENHOUSE", "SIZE OF A GARAGE", PINK);
        if (mode === "dark") { const b = 1 - .8 * sstep(S.dur * .1, S.dur * .95, t); g.save(); g.translate(W - 230, 110); g.strokeStyle = "#e9edf2"; g.lineWidth = 4; rr(g, 0, 0, 120, 56, 8); g.stroke(); g.fillStyle = "#e9edf2"; g.fillRect(122, 18, 8, 20); g.fillStyle = b < .35 ? RED : GREEN; g.fillRect(8, 8, 104 * b, 40); g.restore(); text(g, "BATTERY", W - 250, 138, { size: 22, w: 700, align: "right", track: 4, col: "rgba(255,255,255,.75)" });
          hud(g, t, 1.2, "ON BATTERIES YOU CHOOSE", "HEAT  OR  LIGHT?", RED); }
        if (mode === "pilot") hud(g, t, S.dur * .55, "FRESH FOOD", "GROWN ON THE MOON", GREEN); });
    },
  },
  commRoom: {
    grade: { bloom: .65, temp: -.05, con: 1.08, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, sc = sh.screen || "houston", dark = sc === "wedding" || sc === "houston";
      S.cam = camAt(sc === "wedding" ? { from: { z: 1.0, x: -40 }, to: { z: 1.14, x: 20, y: 10 } } : sc === "houston" ? { from: { z: 1.0 }, to: { z: 1.1, y: -10 } } : "push", p);
      const glowCol = sc === "wedding" ? "#ffd9a0" : sc === "cancel" ? "#ff5a4a" : sc === "call" ? "#ffd9a0" : "#7fb8ff";
      S.layer(2.4, g => { g.fillStyle = dark ? "#070a12" : "#121826"; g.fillRect(-W, -H, W * 3, H * 3);
        for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(255,255,255,.025)"; g.fillRect(i * 220 - 100, 0, 110, H); }
        pipes(g, -W, H * .03, W * 2, H * .03, 3, "#1a202c");
        // side racks with small screens, headset on a hook, status lights
        for (const [x, k] of [[W * .03, 0], [W * .86, 1]]) { g.fillStyle = "#151a26"; rr(g, x, H * .12, W * .11, H * .58, 12); g.fill(); wallScreen(g, x + 20, H * .16, W * .11 - 40, 110, k ? GREEN : CYAN, t + k, k ? 2 : 0); wallScreen(g, x + 20, H * .34, W * .11 - 40, 90, k ? GOLD : CYAN, t + k * 2, 1);
          for (let i = 0; i < 6; i++) { g.fillStyle = Math.sin(t * 2 + i + k * 3) > 0 ? ["#3fd17a", "#ffcf5a"][i % 2] : "#20262f"; circle(g, x + 30 + i * 30, H * .52, 5); g.fill(); } }
        g.strokeStyle = "#20242c"; g.lineWidth = 6; g.beginPath(); g.arc(W * .8, H * .62, 30, Math.PI, TAU); g.stroke(); g.fillStyle = "#20242c"; rr(g, W * .8 - 40, H * .62 - 6, 16, 30, 6); g.fill(); rr(g, W * .8 + 24, H * .62 - 6, 16, 30, 6); g.fill();
        if (sc === "wedding") monitor(g, W * .4, H * .1, W * .52, H * .5, (m, x, y, w, h) => screenContent(m, sc, x, y, w, h, t, S), glowCol); else monitor(g, W * .2, H * .08, W * .6, H * .52, (m, x, y, w, h) => screenContent(m, sc, x, y, w, h, t, S), glowCol);
        g.fillStyle = "#1c2230"; g.fillRect(-W, H * .66, W * 3, 26); g.fillStyle = "#2a3142"; g.fillRect(-W, H * .66, W * 3, 5); g.fillStyle = "#0b0e16"; g.fillRect(-W, H * .68, W * 3, H);
        mug(g, W * .26, H * .66, 1.4, "#e0412f", 1, t); g.fillStyle = "#2a3142"; rr(g, W * .66, H * .64, 160, 20, 6); g.fill(); });
      S.layer(1.1, g => {
        const L = { a: -Math.PI / 2 + .1, rim: glowCol, rimA: 1, amt: .7, shadow: "#04060c", cel: 0 };
        if (sc === "houston") { const ks = ["tomas", "amara", "kenji", "cmdr", "you", "doc", "priya", "sam"]; ks.forEach((k, i) => { const back = i % 2 === 0, x = W * (.13 + i * .105) + (back ? 0 : 10), y = H * (back ? .98 : 1.1), P = A.idle(t * .6 + i, i); P.head = -.04 + (k === "cmdr" ? .06 : 0);
          if (k === "doc") P.armF = [.9, 1.3]; if (k === "sam") { P.armF = [.4, 1.6]; P.armB = [.3, 1.7]; }
          person(g, { x, y, sc: back ? 1.02 : 1.14, c: CREW[k], P, view: "back", slot: i % 2, light: L, over: sh.pyjamas ? { outfit: ["#5a6c8a", "#7a5a8a", "#5a8a7a", "#8a6a5a"][i % 4], casual: true } : {} }); }); }
        if (sc === "wedding") { const c0 = S.dur * .62, on = t > c0 && t < c0 + S.dur * .13, ph = Math.sin((t - c0) * 14), P = A.sit(t); P.look = [.9, -.35]; P.head = -.1; P.smile = .45; P.armF = [.55, .9]; P.armB = [.5, .9];
          if (t > S.dur * .5) { P.smile = .8; P.brow = .3; } if (on) { P.armF = [1.35, 1.0 + ph * .35]; P.armB = [1.3, 1.0 - ph * .35]; P.open = .3; } if (t > c0 + S.dur * .13) { P.armF = [.5, 1.0]; P.armB = [.45, 1.0]; P.smile = .3; P.head = .1; P.look = [.6, .2]; }
          const o = { x: W * .2, y: seatAt(330, 1.6), sc: 1.6, c: CREW.you, P, light: { a: -.2, rim: "#ffd9a0", rimA: 1, amt: .75, shadow: "#04060c", cel: .25 }, shadow: false }; chair(g, o.x - 30, o.y, 1.4, 1, "#1c2232"); person(g, o);
          if (on && ph > .6) { const [hx, hy] = handAt(o); g.strokeStyle = "rgba(255,230,180,.8)"; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = -1.2 + i * .6; g.beginPath(); g.moveTo(hx + 10 + Math.cos(a) * 30, hy + Math.sin(a) * 30); g.lineTo(hx + 10 + Math.cos(a) * 52, hy + Math.sin(a) * 52); g.stroke(); } } }
        if (sc === "call" || sc === "schedule" || sc === "cancel") { const P = A.sit(t); P.look = [.2, -.6]; P.head = -.06;
          if (sc === "cancel") { const k = sstep(S.dur * .2, S.dur * .85, t); P.head = lerp(-.06, .28, k); P.armF = [lerp(.6, .3, k), .9]; P.armB = [lerp(.5, .3, k), .9]; P.lean = .05 * k; }
          if (sc === "call") { P.armF = [.9, 1.5]; P.armB = [.5, .9]; P.head = -.02 + .05 * sstep(S.dur * .55, S.dur * .65, t); }
          chair(g, W * .58 - 30, H * 1.12, 1.6, 1, "#1c2232"); person(g, { x: W * .58, y: seatAt(H * .6, 1.75), sc: 1.75, c: CREW.you, P, view: "back", light: L }); }
      });
      S.screen(g => { if (sc === "call" || sc === "wedding") text(g, sc === "wedding" ? "LIVE · 1.3 S BEHIND" : "SIGNAL DELAY 1.3 S", W - 110, sc === "wedding" ? 58 : 90, { font: F.mono, size: 24, w: 700, align: "right", col: CYAN, a: .85 });
        if (sc === "call") { bubble(g, W * .42, H * .74, "“I love you.”", win(t, S.dur * .1, S.dur * .42), { tail: 1 });
          const dk = inv(S.dur * .4, S.dur * .58, t); if (dk > 0 && dk < 1) { g.save(); g.strokeStyle = CYAN; g.lineWidth = 6; g.beginPath(); g.arc(W * .5, H * .36, 54, -Math.PI / 2, -Math.PI / 2 + TAU * dk); g.stroke(); text(g, (1.3 * dk).toFixed(1) + " s", W * .5, H * .36, { font: F.mono, size: 26, w: 700, col: CYAN }); g.restore(); } }
        if (sc === "houston") hud(g, t, .6, "DAY 71 · 03:04", "HOUSTON ON THE LINE", RED);
        if (sc === "wedding") hud(g, t, .6, "YOUR SISTER'S WEDDING", "WATCHED FROM THE MOON", GOLD);
        if (sc === "cancel") hud(g, t, .6, "MISSION CONTROL", "NO DATE HOME", RED); });
    },
  },
  treadmill: {
    grade: { bloom: .55, temp: -.02, con: 1.08, vig: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.02, x: -30 }, to: { z: 1.12, x: 20 } }, p);
      interior(S, { key: "gym", lx: W * .45, lc: "#c8f4ff", la: .1, tint: "#2fb3a8", tintA: .22, back: g => {
        for (let i = 0; i < 5; i++) { g.strokeStyle = ["#e0412f", "#ffcf5a", "#4db8ff", "#6be38a", "#ff8a3d"][i]; g.lineWidth = 8; g.beginPath(); g.moveTo(W * .06 + i * 34, H * .2); g.quadraticCurveTo(W * .06 + i * 34 + 8, H * .42, W * .06 + i * 34, H * .55); g.stroke(); }
        g.fillStyle = "#3a4458"; g.fillRect(W * .05, H * .18, 200, 12); shelf(g, W * .05, H * .66, 300, 21);
        wallScreen(g, W * .78, H * .14, 300, 160, GREEN, S.t, 3); text(g, "HEART RATE", W * .78 + 150, H * .14 + 190, { size: 20, w: 700, track: 4, col: GREEN }); } });
      S.layer(1.1, g => { const x = W * .46, by = H * .86, sc = 1.6;
        g.fillStyle = "#1b202b"; rr(g, W * .2, by, W * .56, 46, 14); g.fill(); g.fillStyle = "#2d3444"; for (let i = 0; i < 16; i++) g.fillRect(W * .2 + ((i * 70 - t * 420) % (W * .56) + W * .56) % (W * .56), by + 4, 6, 38);
        g.fillStyle = "#3a4458"; rr(g, W * .2, by - 6, W * .56, 10, 4); g.fill();
        g.fillStyle = "#2b3346"; g.fillRect(W * .72, H * .42, 16, by - H * .42); rr(g, W * .68, H * .38, 150, 90, 12); g.fill(); g.fillStyle = "#07101c"; rr(g, W * .68 + 10, H * .38 + 10, 130, 70, 8); g.fill();
        const secs = Math.floor(lerp(4, 7140, p)); text(g, Math.floor(secs / 3600) + ":" + String(Math.floor(secs / 60) % 60).padStart(2, "0") + ":" + String(secs % 60).padStart(2, "0"), W * .68 + 75, H * .38 + 45, { font: F.mono, size: 28, col: GREEN });
        const P = Object.assign(A.run(t), { open: .35, smile: -.1, brow: -.3 }), o = { x, y: by, sc, c: CREW.you, P, light: LC("#bff4ff") }; person(g, o);
        // bungee harness: waist belt pulled down to the deck by cords
        const hipY = by - 112 * sc + P.bob * sc; g.strokeStyle = "#ffcf3a"; g.lineWidth = 7; for (const [dx, ax] of [[-26, W * .24], [26, W * .69]]) { g.beginPath(); g.moveTo(x + dx, hipY); g.quadraticCurveTo((x + ax) / 2, (hipY + by) / 2 + 20 + Math.sin(t * 9) * 6, ax, by - 4); g.stroke(); }
        g.strokeStyle = "#e0b030"; g.lineWidth = 10; g.beginPath(); g.moveTo(x - 50, hipY - 6); g.lineTo(x + 50, hipY - 6); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(x - 18, hipY - 6); g.lineTo(x - 10 + P.lean * 120, hipY - 150); g.stroke(); });
      S.screen(g => hud(g, t, .4, "EVERY DAY", "2 HOURS · BUNGEE HARNESS", GOLD));
    },
  },
  youIntro: {
    grade: { bloom: .6, temp: .1, con: 1.08, vig: .72 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.1, y: -20 } }, p);
      interior(S, { key: "ls", lx: W * .32, back: g => { for (let i = 0; i < 4; i++) { g.fillStyle = "#2a3346"; rr(g, W * .58 + i * 110, H * .2, 90, 460, 14); g.fill(); for (let j = 0; j < 6; j++) { const on = Math.sin(S.t * 2 + i + j) > 0; g.fillStyle = on ? GREEN : "#1b2130"; circle(g, W * .58 + i * 110 + 45, H * .25 + j * 60, 6); g.fill(); } } pipes(g, W * .5, H * .14, W * 1.2, H * .14, 3); } });
      S.layer(1.1, g => { const P = A.idle(t), wv = 1 - sstep(S.dur * .45, S.dur * .6, t); P.smile = .55 + .2 * wv; P.look = [-.3, 0]; P.armF = [lerp(.1, 2.2, wv), lerp(.4, 1.1 + Math.sin(t * 7) * .35, wv)]; P.armB = [.12, .4]; person(g, { x: W * .3, y: stand(270, 2.0), sc: 2.0, c: CREW.you, P, view: "front", light: LI, prop: null }); });
      S.screen(g => { const k = E.out5(inv(.4, 1.4, t)); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(8,12,22,.75)"; rr(g, W * .58, H * .66, 720, 170, 16); g.fill(); g.fillStyle = PAL.red; g.fillRect(W * .58, H * .66, 8, 170);
        text(g, "YOU", W * .58 + 40, H * .66 + 50, { size: 30, w: 400, track: 10, align: "left", col: "rgba(255,255,255,.7)" }); text(g, "LIFE SUPPORT ENGINEER", W * .58 + 40, H * .66 + 110, { size: 46, w: 700, align: "left" }); g.restore();
        for (let i = 0; i < 8; i++) { const a = fadeIn(t, S.dur * .3 + i * .12); g.fillStyle = rgba(GREEN, a); circle(g, W * .6 + i * 46, H * .6, 14); g.fill(); } text(g, "8 PEOPLE BREATHING", W * .6 + 380, H * .6, { size: 22, w: 600, align: "left", track: 3, a: fadeIn(t, S.dur * .3 + 1), col: GREEN }); });
    },
  },
  lifeSupport: {
    grade: { bloom: .65, temp: -.1, con: 1.1, vig: .72 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "water", night = mode === "check" ? sstep(S.dur * .46, S.dur * .56, t) : 0; S.cam = camAt(mode === "water" ? "driftR" : { from: { z: 1.02, x: -20 }, to: { z: 1.1, x: 20 } }, p);
      interior(S, { key: "ls2", lx: W * .5, lc: night ? "#8fb0ff" : "#cfe4ff", la: .1 - night * .06, dim: night * .5, tint: mode === "co2" ? "#5a9a8a" : null, tintA: .18, back: g => {
        if (mode === "water") for (let i = 0; i < 3; i++) { const x = W * (.2 + i * .3); g.fillStyle = lgrad(g, x - 100, 0, x + 100, 0, [[0, "#aab4c2"], [.6, "#76808f"], [1, "#4a5262"]]); rr(g, x - 100, H * .3, 200, 420, 30); g.fill();
          const lvl = .5 + .2 * Math.sin(S.t + i); g.fillStyle = "rgba(77,184,255,.55)"; rr(g, x - 70, H * .3 + 40 + 340 * (1 - lvl), 140, 340 * lvl, 14); g.fill();
          text(g, ["ICE", "WATER", "O₂"][i], x, H * .3 + 30 + 0, { size: 24, w: 700, track: 4, col: "#1b2230" });
          g.strokeStyle = "#5b6475"; g.lineWidth = 16; g.beginPath(); g.moveTo(x + 100, H * .4); g.lineTo(x + 200, H * .4); g.stroke(); g.strokeStyle = "rgba(77,184,255,.8)"; g.lineWidth = 6; g.setLineDash([16, 14]); g.lineDashOffset = -S.t * 60; g.beginPath(); g.moveTo(x + 100, H * .4); g.lineTo(x + 200, H * .4); g.stroke(); g.setLineDash([]); }
        else { shelf(g, W * .03, H * .5, 380, 7); wallScreen(g, W * .06, H * .14, 300, 150, GREEN, S.t, 1); pipes(g, W * .3, H * .1, W * 1.2, H * .1, 3, "#2a3442"); } } });
      if (mode === "water") { S.layer(1.1, g => { const R = rng(4); for (let i = 0; i < 8; i++) { const k = fract(t * .35 + i / 8), x = lerp(-60, W * .2 - 40, k), y = H * .28 - Math.sin(k * Math.PI) * 60; g.fillStyle = "rgba(220,240,255,.85)"; g.save(); g.translate(x, y); g.rotate(i + t); rr(g, -18, -18, 36, 36, 6); g.fill(); g.restore(); }
          for (let i = 0; i < 30; i++) { const a = fract(t * .6 + R()), x = W * .8 + (R() - .5) * 120; g.strokeStyle = `rgba(160,220,255,${.7 * (1 - a)})`; g.lineWidth = 2; circle(g, x, H * .75 - a * 300, 4 + R() * 5); g.stroke(); } });
        S.screen(g => hud(g, t, .4, "ICE IN", "WATER + OXYGEN OUT", CYAN)); return; }
      const co2 = mode === "co2", rise = co2 ? sstep(S.dur * .08, S.dur * .45, t) : 0, scrub = co2 ? sstep(S.dur * .55, S.dur * .8, t) : 1, v = co2 ? .3 + .55 * rise - .5 * scrub * rise : .3;
      S.layer(1.1, g => { // the CO2 scrubber: fans + sorbent canisters
        const mx = W * .54, my = H * .2; g.fillStyle = "#2a3346"; rr(g, mx, my, 520, 560, 24); g.fill(); g.fillStyle = "#1c2433"; rr(g, mx + 20, my + 20, 480, 70, 12); g.fill(); text(g, "CO₂ SCRUBBER", mx + 260, my + 56, { size: 28, w: 700, track: 6, col: CYAN });
        for (let j = 0; j < 2; j++) { const fx = mx + 140 + j * 240, fy = my + 220, sp = t * (co2 ? lerp(2, 14, scrub) : 8); g.fillStyle = "#0d1119"; circle(g, fx, fy, 96); g.fill(); g.strokeStyle = "#4a5568"; g.lineWidth = 6; g.stroke(); g.fillStyle = "#5a6478"; for (let b = 0; b < 5; b++) { g.save(); g.translate(fx, fy); g.rotate(sp + b * TAU / 5); ell(g, 0, -46, 20, 42, .3); g.fill(); g.restore(); } g.fillStyle = "#8a94a8"; circle(g, fx, fy, 18); g.fill(); }
        for (let j = 0; j < 4; j++) { g.fillStyle = lgrad(g, mx + 40 + j * 115, 0, mx + 130 + j * 115, 0, [[0, "#9aa4b2"], [1, "#4a5262"]]); rr(g, mx + 40 + j * 115, my + 350, 90, 180, 16); g.fill(); g.fillStyle = j === 1 ? GOLD : GREEN; g.fillRect(mx + 60 + j * 115, my + 380, 50, 8); }
        const P = A.idle(t); P.armF = [1.55, .5]; P.look = [.7, -.2]; P.brow = co2 ? lerp(0, -.7, rise) * (1 - scrub * .8) : -.2; P.smile = co2 ? lerp(.1, -.3, rise) + scrub * .5 : .1;
        if (mode === "check") { P.armB = [1.0, 1.2]; P.lid = .3 * night; }
        const o = { x: W * .28, y: stand(270, 1.9), sc: 1.9, c: CREW.you, P, light: night ? LC("#8fb0ff", { amt: .65 }) : LI, prop: mode === "check" ? (night ? (g2, hx, hy) => { g2.fillStyle = "#2a2f3a"; rr(g2, hx - 6, hy - 8, 50, 18, 6); g2.fill(); } : (g2, hx, hy) => { g2.fillStyle = "#c9b48a"; rr(g2, hx - 10, hy - 40, 56, 70, 6); g2.fill(); g2.fillStyle = "#f2efe6"; rr(g2, hx - 4, hy - 32, 44, 56, 3); g2.fill(); g2.fillStyle = "#3a4250"; for (let i = 0; i < 4; i++) g2.fillRect(hx + 2, hy - 24 + i * 12, 30, 3); }) : null };
        person(g, o);
        if (mode === "check" && night > .5) { const [hx, hy] = handAt(o); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, hx, 0, hx + 600, 0, [[0, "rgba(255,246,220,.35)"], [1, "rgba(255,246,220,0)"]]); g.beginPath(); g.moveTo(hx + 30, hy - 6); g.lineTo(hx + 620, hy - 200); g.lineTo(hx + 620, hy + 160); g.closePath(); g.fill(); g.restore(); glow(g, hx + 40, hy, 50, "#fff6dc", .9); }
        if (co2) { const cx = W * .87, cy = H * .3; g.fillStyle = "#151a24"; circle(g, cx, cy, 150); g.fill(); g.strokeStyle = "#3a4152"; g.lineWidth = 8; g.stroke();
          for (let i = 0; i < 3; i++) { g.strokeStyle = [GREEN, GOLD, RED][i]; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, 118, Math.PI * (.8 + i * .47), Math.PI * (.8 + (i + 1) * .47)); g.stroke(); }
          const a = Math.PI * (.8 + 1.4 * v); g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100); g.stroke(); text(g, "CO₂", cx, cy + 60, { size: 34, w: 700 }); } });
      S.screen(g => { if (co2) { ["HEADACHES", "CONFUSION", "WORSE"].forEach((s, i) => { const k = fadeIn(t, S.dur * (.15 + i * .1)) * (1 - fadeIn(t, S.dur * .6)); text(g, s, W - 120, H * .76 + i * 58, { size: 34, w: 700, align: "right", col: [GOLD, "#ff8a3d", RED][i], a: k }); });
          const k2 = fadeIn(t, S.dur * .6); text(g, "SCRUBBED OUT · DAY AND NIGHT", W - 120, H * .8, { size: 30, w: 700, align: "right", col: GREEN, a: k2 }); hud(g, t, .4, "EVERY BREATH OUT", "CARBON DIOXIDE", RED); }
        if (mode === "check") { g.save(); g.globalAlpha = 1 - night; clockBox(g, W - 240, 120, "06:30", GOLD); g.globalAlpha = night; clockBox(g, W - 240, 120, "23:30", CYAN); g.restore(); hud(g, t, .4, "FIRST THING EVERY MORNING", "LAST THING EVERY NIGHT", GREEN); } });
    },
  },
  bunk: {
    grade: { bloom: .8, temp: -.3, con: 1.1, vig: .85 },
    draw(S, sh) {
      const { t, p } = S, call = sh.mode === "call"; S.cam = camAt({ from: { z: 1.22, x: 60, y: 60 }, to: { z: 1.42, x: 110, y: 90 } }, p);
      S.layer(2, g => { g.fillStyle = "#05070e"; g.fillRect(-W, -H, W * 3, H * 3); g.fillStyle = "#0c111c"; rr(g, W * .08, H * .1, W * .84, H * .78, 40); g.fill();
        shelf(g, W * .12, H * .3, 360, 31); g.fillStyle = "#18202e"; rr(g, W * .12, H * .36, 200, 150, 10); g.fill(); g.fillStyle = "#2a3346"; rr(g, W * .13, H * .37, 180, 130, 8); g.fill();
        // photo pinned above the bed
        g.save(); g.translate(W * .42, H * .3); g.rotate(-.05); g.fillStyle = "#d8d2c4"; g.fillRect(-70, -50, 140, 110); g.fillStyle = "#4a7ab0"; g.fillRect(-60, -40, 120, 70); g.fillStyle = "#4fae4a"; g.fillRect(-60, 10, 120, 20); g.restore();
        bunkBed(g, W * .46, H * .72, W * .56, "#1b2232");
        const blink = call ? (Math.sin(t * 8) > 0 ? 1 : .25) : .15; g.fillStyle = "#111724"; rr(g, W * .78, H * .26, 220, 130, 12); g.fill(); g.fillStyle = rgba(call ? RED : CYAN, blink * .85); rr(g, W * .78 + 16, H * .26 + 16, 188, 98, 8); g.fill(); glow(g, W * .78 + 110, H * .26 + 65, 340, call ? RED : CYAN, .35 * blink);
        text(g, call ? "03:00" : "0" + (2 + Math.floor(p * 2)) + ":" + String(Math.floor(fract(p * 2) * 60)).padStart(2, "0"), W * .78 + 110, H * .26 + 65, { font: F.mono, size: 44, w: 700, col: "#fff", a: call ? 1 : .8 }); });
      S.layer(1.1, g => { const P = pose({ armF: [.4, .5], armB: [.3, .4] }); P.blink = 0; P.lid = call ? lerp(1, 0, fadeIn(t, S.dur * .3)) : .25 + .1 * Math.sin(t * .7); P.look = call ? [.8, -.6] : [.2, -1]; P.smile = call ? 0 : -.15; P.brow = call ? .6 * fadeIn(t, S.dur * .35) : -.4;
        if (call && t > S.dur * .45) { P.head = -.25; P.armF = [1.4, .6]; }
        lying(g, W * .7, H * .67, 1.2, CREW.you, P, { light: { a: 0, rim: call ? RED : "#7fa6ff", rimA: .9, amt: .6, shadow: "#03050c" } });
        g.fillStyle = lgrad(g, 0, H * .6, 0, H * .72, [[0, "#3c4a6c"], [1, "#222b40"]]); g.beginPath(); g.moveTo(W * .535, H * .705); g.bezierCurveTo(W * .54, H * .6, W * .62, H * .61, W * .7, H * .63); g.quadraticCurveTo(W * .76, H * .64, W * .76, H * .705); g.closePath(); g.fill();
        g.strokeStyle = "rgba(160,190,255,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .545, H * .628); g.bezierCurveTo(W * .58, H * .6, W * .64, H * .615, W * .7, H * .633); g.stroke(); });
      S.screen(g => { if (!call) hud(g, t, .5, "THREE DAYS OF WAITING", "YOU BARELY SLEEP", CYAN); });
    },
  },
  window: {
    grade: { bloom: .75, temp: -.15, con: 1.12, vig: .8 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.1 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 171, 1400, W * 1.6, H * 1.6, .7); });
      S.layer(8, g => { drawPlanet(g, S.planets, W * .58, H * .4, 170, { rot: 3.6 + t * .02, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01, lights: 1 }); if (sh.mood === "locked") { const k = E.outBack(clamp((t - S.dur * .55) / .6)); if (k > 0) { g.save(); g.translate(W * .58, H * .4); g.scale(k, k); g.strokeStyle = "#e9edf2"; g.lineWidth = 16; g.beginPath(); g.arc(0, -40, 50, Math.PI, 0); g.stroke(); g.fillStyle = GOLD; rr(g, -76, -40, 152, 120, 18); g.fill(); g.fillStyle = "#3a2a10"; circle(g, 0, 10, 14); g.fill(); g.fillRect(-6, 10, 12, 36); g.restore(); } } });
      S.layer(1.5, g => { g.fillStyle = "#0b0e16"; g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.arc(W * .58, H * .42, 330, 0, TAU); g.fill("evenodd"); g.strokeStyle = "#5b6475"; g.lineWidth = 34; circle(g, W * .58, H * .42, 345); g.stroke(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.fillStyle = "#8d97a8"; circle(g, W * .58 + Math.cos(a) * 345, H * .42 + Math.sin(a) * 345, 5); g.fill(); } });
      S.layer(1.1, g => { const P = A.idle(t * .5); P.head = sh.mood === "alone" ? .12 : -.08; if (sh.mood === "alone") { P.armF = [.15, .2]; P.armB = [.15, .2]; } else P.armF = [.3, 1.7]; person(g, { x: W * .34, y: H * 1.12, sc: 1.55, c: CREW.you, P, view: "back", light: { a: -Math.PI / 2 + .5, rim: "#9fc8ff", rimA: 1, amt: .8, shadow: "#03050c", cel: 0 } }); });
      S.screen(g => { if (sh.mood === "locked") { ["GPS: PATCHY", "WEATHER FORECASTS: WORSE", "SATELLITE TV: DARK"].forEach((s, i) => { const k = win(t, S.dur * (.08 + i * .1), S.dur * .55); text(g, s, W - 120, 140 + i * 54, { size: 28, w: 700, align: "right", track: 3, col: "rgba(220,235,255,.85)", a: k }); }); hud(g, t, S.dur * .55, "FOR EVERYONE ON EARTH: INVISIBLE", "FOR YOU: A LOCKED DOOR", GOLD); } });
    },
  },
  clinic: {
    grade: { bloom: .55, temp: -.1, con: 1.06, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "chart"; S.cam = camAt(mode === "rule" ? "push" : { from: { z: 1.02, x: -20 }, to: { z: 1.1, x: 20 } }, p);
      if (mode === "rule") { S.layer(2, g => { infoBg(g, t); text(g, "THE DOCTOR'S RULE", W / 2, H * .16, { size: 30, w: 400, track: 10, col: CYAN, a: fadeIn(t, .1) }); text(g, "NOBODY SKIPS A MEAL. EVER.", W / 2, H * .3, { size: 64, w: 700, a: fadeIn(t, .4), glow: rgba(GOLD, .3) });
        const ch = [["HUNGER", GOLD], ["ANGER", "#ff8a3d"], ["MISTAKES", RED], ["DEATH", "#ff2a2a"]]; ch.forEach(([s, c], i) => { const t0 = S.dur * (.2 + i * .17), k = E.outBack(clamp((t - t0) / .5)); if (k <= 0) return; const x = W * (.17 + i * .22), y = H * .62;
          g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "rgba(14,24,44,.92)"; rr(g, -150, -60, 300, 120, 60); g.fill(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); text(g, s, 0, 0, { size: 34, w: 700, col: c }); g.restore();
          if (i < 3) { g.fillStyle = rgba("#ffffff", fadeIn(t, t0 + .4)); g.beginPath(); g.moveTo(x + 168, y - 14); g.lineTo(x + 196, y); g.lineTo(x + 168, y + 14); g.fill(); } }); }); return; }
      interior(S, { key: "clinic", lx: W * .5, lc: "#e9f6ff", la: .12, tint: "#6fc8d0", tintA: .22, back: g => { g.fillStyle = "#3a4a5c"; rr(g, W * .78, H * .18, 300, 300, 12); g.fill(); for (let r = 0; r < 3; r++) { g.fillStyle = "#4a5c70"; rr(g, W * .78 + 14, H * .18 + 14 + r * 96, 272, 84, 8); g.fill(); g.fillStyle = "#c9d3dc"; rr(g, W * .78 + 120, H * .18 + 50 + r * 96, 60, 10, 4); g.fill(); }
        g.fillStyle = "#2fb3a8"; rr(g, W * .78 + 110, H * .1, 70, 70, 10); g.fill(); g.fillStyle = "#e9f6ff"; g.fillRect(W * .78 + 138, H * .1 + 12, 14, 46); g.fillRect(W * .78 + 122, H * .1 + 28, 46, 14); } });
      S.layer(1.1, g => {
        if (mode === "chart") { hatchDoor(g, W * .1, H * .1, W * .3, H * .72, "#506070");
          const x = W * .13, y = H * .2; g.save(); g.translate(x, y); g.rotate(-.03); g.fillStyle = "#e9e4d8"; rr(g, 0, 0, 480, 380, 6); g.fill(); g.fillStyle = "rgba(255,220,120,.85)"; g.fillRect(190, -16, 100, 30); g.save(); g.rotate(.4); g.fillRect(-20, -10, 70, 24); g.restore();
            g.strokeStyle = "#c9c4b8"; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(40, i * 46); g.lineTo(460, i * 46); g.stroke(); }
            const k = E.io2(inv(.3, S.dur * .8, t)), cols = [RED, "#2f7fd8", "#2fa86a", "#d8a63a"]; cols.forEach((c, j) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 18 * k; i++) { const xx = 50 + i * 22, yy = 80 + j * 28 + i * 8 + Math.sin(i * 1.7 + j) * 6; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); });
            text(g, "WEIGHT · ALL CREW", 50, 28, { size: 22, w: 700, col: "#2a2f3a", align: "left", track: 3 }); g.restore();
          const P = A.idle(t); P.armF = [1.85, .15]; P.handF = "point"; P.look = [-.6, -.3]; P.brow = -.4; P.smile = -.1; person(g, { x: W * .6, y: stand(270, 1.85), sc: 1.85, c: CREW.doc, P, face: -1, light: LI }); }
        if (mode === "splint") { const k1 = sstep(S.dur * .45, S.dur * .55, t), k2 = sstep(S.dur * .72, S.dur * .8, t);
          // printer on the counter makes the splint
          g.fillStyle = "#6d7d8c"; rr(g, W * .76, H * .6, 380, 40, 12); g.fill(); g.fillStyle = "#2b3346"; rr(g, W * .8, H * .34, 250, 260, 16); g.fill(); g.fillStyle = "#0b0e16"; rr(g, W * .8 + 20, H * .34 + 20, 210, 200, 10); g.fill();
          const pk = inv(S.dur * .45, S.dur * .72, t); if (pk > 0 && pk < 1) { glow(g, W * .8 + 125, H * .34 + 150, 120, "#ffb35a", .6); g.fillStyle = "#e9f6ff"; g.fillRect(W * .8 + 70, H * .34 + 196 - 50 * pk, 110, 50 * pk); }
          text(g, "SCAN → PRINT", W * .8 + 125, H * .34 - 30, { size: 22, w: 700, track: 4, col: CYAN, a: fadeIn(t, S.dur * .42) });
          const P = A.sit(t); P.armF = [1.35, .15]; P.brow = lerp(-.8, -.1, k2); P.smile = lerp(-.4, .3, k2); P.lid = .2 * (1 - k2); P.look = [.6, .4];
          chair(g, W * .3 - 22, seatAt(340, 1.55), 1.35, 1); person(g, { x: W * .3, y: seatAt(340, 1.55), sc: 1.55, c: CREW.tomas, P, light: LI, shadow: false, slot: 0, prop: k2 > 0 ? (g2, hx, hy) => { g2.globalAlpha = k2; g2.fillStyle = "#e9f6ff"; rr(g2, hx - 60, hy - 18, 90, 36, 12); g2.fill(); g2.strokeStyle = "#2fb3a8"; g2.lineWidth = 3; for (let i = 0; i < 4; i++) { circle(g2, hx - 44 + i * 22, hy, 6); g2.stroke(); } g2.globalAlpha = 1; } : null });
          const P2 = A.idle(t, 2); P2.armF = [1.4 + Math.sin(t * 3) * .04 * (1 - k1), .45]; P2.armB = [1.2, .7]; P2.look = [.4, .5]; P2.head = .14; P2.brow = -.2; P2.lean = .1; person(g, { x: W * .53, y: stand(300, 1.6), sc: 1.6, c: CREW.doc, P: P2, face: -1, light: LI, slot: 1 }); }
        if (mode === "ultrasound") { g.fillStyle = "#6d7d8c"; rr(g, W * .6, H * .7, W * .34, 40, 16); g.fill(); g.fillStyle = "#a9b8c6"; rr(g, W * .6, H * .66, W * .34, 46, 18); g.fill(); g.fillStyle = "#4a5260"; g.fillRect(W * .63, H * .74, 16, H * .2); g.fillRect(W * .9, H * .74, 16, H * .2);
          lying(g, W * .9, H * .66 - 40, 1.05, CREW.you, pose({ armF: [.2, .3], armB: [.2, .3], smile: -.25, brow: -.5, look: [.4, -.6], lid: .2 }), { light: LI });
          const P = A.idle(t); P.armF = [1.45, .45]; P.look = [.5, .5]; P.head = .12; P.lean = .06; const o = { x: W * .5, y: stand(300, 1.65), sc: 1.65, c: CREW.doc, P, light: LI, prop: (g2, hx, hy) => { g2.fillStyle = "#cfd6e2"; rr(g2, hx, hy - 8, 40, 16, 6); g2.fill(); } }; person(g, o);
          const [hx, hy] = handAt(o); for (let i = 0; i < 6; i++) { const k = fract(t * .8 + i / 6); g.strokeStyle = `rgba(127,216,255,${.6 * (1 - k)})`; g.lineWidth = 3; g.beginPath(); g.arc(hx + 60, hy, 20 + k * 140, -.9, .9); g.stroke(); }
          monitor(g, W * .06, H * .1, 400, 250, (m, x, y, w, h) => { m.fillStyle = "#0a1a2a"; m.fillRect(x, y, w, h); person(m, { x: x + w / 2, y: y + h * 1.45, sc: .62, c: CREW.houston, P: Object.assign(A.idle(t, 5), { open: .3 * Math.abs(Math.sin(t * 6)) * (Math.sin(t * .9) > 0 ? 1 : 0) }), view: "front", slot: 3, light: { rimA: .3, amt: .2 } }); text(m, "HOSPITAL · EARTH", x + 16, y + 22, { size: 18, w: 600, align: "left", col: CYAN }); });
          monitor(g, W * .62, H * .12, 300, 220, (m, x, y, w, h) => { m.fillStyle = "#050608"; m.fillRect(x, y, w, h); m.fillStyle = "rgba(180,190,200,.35)"; m.beginPath(); m.moveTo(x + w / 2, y + 10); m.arc(x + w / 2, y + 10, h * .95, .45 * Math.PI, .55 * Math.PI + .5); m.closePath(); m.fill();
            const sk = 1 - sstep(S.dur * .5, S.dur * .85, t); m.fillStyle = `rgba(255,255,255,${.85 * sk})`; circle(m, x + w * .52, y + h * .6, 14 * sk + 2); m.fill(); for (let i = 0; i < 8 * (1 - sk); i++) { circle(m, x + w * .52 + Math.cos(i) * 30 * (1 - sk), y + h * .6 + Math.sin(i * 1.7) * 24 * (1 - sk), 3); m.fill(); } text(m, "KIDNEY STONE", x + 12, y + 20, { size: 16, w: 700, align: "left", col: CYAN }); }, CYAN); }
      });
      S.screen(g => { if (mode === "splint") hud(g, t, .6, "NO X-RAY MACHINE", "A 3D-PRINTED SPLINT", CYAN); if (mode === "ultrasound") hud(g, t, .6, "KIDNEY STONE", "BROKEN UP WITH SOUND", CYAN); if (mode === "chart") hud(g, t, .6, "EVERYONE GETS THINNER", "THE CHART ON THE DOOR", RED); });
    },
  },
  quake: {
    grade: { bloom: .6, temp: .1, con: 1.1, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, ph = sh.phase || "calm", onset = ph === "calm" ? sstep(S.dur * .55, S.dur, t) : 1, amp = ph === "calm" ? 10 * onset : ph === "shake" ? 22 : 12;
      S.cam = add(camAt({ from: { z: 1.04 }, to: { z: ph === "calm" ? 1.14 : 1.1 } }, p), shake(t, amp, 6));
      const alarm = ph === "alarm" ? (Math.sin(t * 6) > 0 ? 1 : 0) : 0, swing = ph === "calm" ? Math.sin(t * 3) * .05 * onset : Math.sin(t * 2.6) * (ph === "shake" ? .35 : .2);
      interior(S, { key: "quake", lx: W * .48 + swing * 300, la: ph === "calm" ? .1 : .1 * (fract(t * 7) > .2 ? 1 : .25), tint: "#c08a5a", tintA: .15, back: g => { shelf(g, W * .08, H * .42, 420, 41); shelf(g, W * .7, H * .42, 380, 43);
        wallScreen(g, W * .72, H * .14, 320, 150, ph === "calm" ? GREEN : RED, S.t, 0); text(g, "SEISMOMETER", W * .72 + 160, H * .14 + 182, { size: 18, w: 700, track: 4, col: ph === "calm" ? GREEN : RED });
        clockBox(g, W * .42, H * .18, "14:0" + Math.floor(ph === "calm" ? 0 : ph === "shake" ? 1 : 3), GOLD);
        if (alarm) { g.fillStyle = "rgba(255,40,30,.22)"; g.fillRect(-W, -H, W * 3, H * 3); } } });
      S.layer(1.1, g => { const sc = 1.6, sy = seatAt(330, sc), tx = W * .62, ty = sy - 52, jit = amp * .4 * onset;
        // hanging lamp swinging
        g.save(); g.translate(W * .48, -40); g.rotate(swing); g.strokeStyle = "#2a3140"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 200); g.stroke(); g.fillStyle = "#3a4458"; g.beginPath(); g.moveTo(-40, 200); g.lineTo(40, 200); g.lineTo(26, 176); g.lineTo(-26, 176); g.fill(); glow(g, 0, 206, 120, "#ffe2b0", .7); g.restore();
        if (ph === "alarm") { const P = A.idle(t); P.brow = 1; P.open = .5; P.smile = -.4; P.look = [.6, -.9]; P.head = -.2; P.armF = [.8, .9]; chair(g, W * .3 - 18, sy, 1.4, 1); person(g, { x: W * .34, y: stand(250, 1.75), sc: 1.75, c: CREW.you, P, light: LI }); }
        else { const P = ph === "calm" ? A.sit(t) : pose({ sit: true, armF: [1.3 + noise1(t * 9) * .08, .35], armB: [1.2, .45], brow: 1, open: .5, smile: -.4, look: [-.3, -.6], lean: -.05 });
          if (ph === "calm") { P.armF = [1.15, .8]; P.armB = [1.05, .9]; P.look = [.6, .4 - onset * .6]; P.brow = onset * .6; P.head = .08 - onset * .1; P.open = onset * .25; }
          chair(g, W * .34 - 22, sy, 1.4, 1); person(g, { x: W * .34, y: sy, sc, c: CREW.you, P, light: LI, shadow: false }); }
        table(g, tx, ty, 640); const tilt = ph === "shake" ? sstep(1.5, 2.5, t) : ph === "alarm" ? 1 : 0;
        mug(g, tx - 140 + noise1(t * 20) * jit, ty, 1.5, "#e9e4da", 1, t); g.save(); g.translate(tx + 60 + noise1(t * 22 + 5) * jit + tilt * 70, ty); g.rotate(tilt * 1.4); mug(g, 0, 0, 1.5, "#d94a3a", 0, t); g.restore(); tray(g, tx + 160 + noise1(t * 18 + 9) * jit, ty + 2, 1.3);
        if (onset > 0 && ph === "calm") for (let i = 0; i < 3; i++) { const k = fract(t * 1.5 + i / 3); g.strokeStyle = `rgba(255,255,255,${.5 * (1 - k) * onset})`; g.lineWidth = 2; ell(g, tx - 140, ty - 36, 4 + k * 12, 1 + k * 3); g.stroke(); }
        if (ph !== "calm") { const R = rng(3); for (let i = 0; i < 60; i++) { const a = fract(t * .6 + R()), x = R() * W; g.fillStyle = `rgba(200,195,185,${.5 * (1 - a)})`; g.fillRect(x, a * H, 3, 3); } }
        if (ph === "alarm") { glow(g, W * .86, H * .08, 320, RED, alarm * .8); g.fillStyle = RED; rr(g, W * .86 - 40, H * .04, 80, 40, 10); g.fill(); } });
      S.screen(g => { if (ph === "calm") hud(g, t, .4, "YEAR TWO", "14:00", GOLD); if (ph === "shake") hud(g, t, .4, "MOONQUAKES CAN LAST", "OVER 10 MINUTES", RED); if (ph === "alarm") { const pr = Math.max(80, 101 - t * 3).toFixed(1); hud(g, t, .2, "MODULE 3 · PRESSURE", pr + " kPa", RED); text(g, "8 MINUTES", W - 120, 160, { font: F.mono, size: 56, w: 700, align: "right", col: GOLD }); } });
    },
  },
  leak: {
    grade: { bloom: .6, temp: -.05, con: 1.1, vig: .78 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "crack"; S.cam = camAt(mode === "sit" ? "pull" : mode === "incense" ? { from: { z: 1.02 }, to: { z: 1.12, x: 30 } } : "pushBig", p);
      if (mode === "sit") { interior(S, { key: "leak", lx: W * .5, dim: .4, lc: "#9fb8ff", tint: "#5a6a9a", tintA: .25, back: g => { g.save(); g.translate(W * .7, H * .42); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * .45 - .7); g.fillStyle = "rgba(200,190,160,.75)"; g.fillRect(-150, -14, 300, 28); g.restore(); } g.restore(); } });
        S.layer(1.1, g => { const P = A.hug(t); P.look = [.1, .7 + Math.sin(t * .5) * .1]; g.save(); g.translate(Math.sin(t * 31) * 2, Math.sin(t * 27) * 1); person(g, { x: W * .34, y: H * .9, sc: 1.75, c: CREW.you, P, light: LC("#9fb8ff", { amt: .6 }) }); g.restore();
          g.fillStyle = "#6b3a1a"; g.save(); g.translate(W * .7, H * .9); g.rotate(1.3); g.fillRect(-2, -120, 4, 120); g.restore(); g.fillStyle = "#8a8f98"; g.fillRect(W * .62, H * .86, 120, 10); g.fillStyle = "#cfd6e2"; rr(g, W * .78, H * .8, 120, 60, 10); g.fill(); g.fillStyle = "#8a8f98"; rr(g, W * .78 + 20, H * .8 + 10, 80, 12, 4); g.fill(); });
        S.screen(g => hud(g, t, .8, "THE MOON STOPPED SHAKING", "YOU DIDN'T", CYAN)); return; }
      const cx = W * .55, cy = H * .5;
      S.layer(2, g => { g.fillStyle = "#1e2636"; g.fillRect(-W, -H, W * 3, H * 3); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#232c3d" : "#1b2333"; rr(g, i * 360 - 100, H * .1, 340, H * .8, 16); g.fill(); g.fillStyle = "rgba(200,215,240,.2)"; for (const [x, y] of [[20, 20], [320, 20], [20, H * .8 - 20], [320, H * .8 - 20]]) { circle(g, i * 360 - 100 + x, H * .1 + y, 5); g.fill(); } }
        g.strokeStyle = "#0a0d14"; g.lineWidth = 16; g.beginPath(); g.moveTo(-W, H * .5); g.lineTo(W * 2, H * .5); g.stroke(); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, H * .5 - 8); g.lineTo(W * 2, H * .5 - 8); g.stroke();
        g.fillStyle = "rgba(255,40,30,.10)"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, cx, cy, 380, "#ff3b30", .12 + .08 * Math.sin(t * 6));
        g.strokeStyle = "#020305"; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 230, cy - 6); g.lineTo(cx - 140, cy + 10); g.lineTo(cx - 60, cy - 8); g.lineTo(cx + 30, cy + 9); g.lineTo(cx + 120, cy - 6); g.lineTo(cx + 230, cy + 5); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 230, cy - 12); g.lineTo(cx - 140, cy + 4); g.lineTo(cx - 60, cy - 14); g.lineTo(cx + 30, cy + 3); g.lineTo(cx + 120, cy - 12); g.stroke();
        if (mode === "patch") { const k = E.out3(inv(.3, 1.4, t)); g.fillStyle = "#1a1a1d"; rr(g, cx - 140 * k, cy - 60, 280 * k, 120, 14); g.fill(); g.fillStyle = "rgba(200,190,160,.85)"; for (let i = 0; i < 4; i++) { if (t < S.dur * (.3 + i * .14)) break; g.save(); g.translate(cx, cy); g.rotate(i * .45 - .7); g.fillRect(-200, -18, 400, 36); g.restore(); } }
        const hiss = mode === "patch" ? 1 - sstep(.3, .8, t) : 1;
        if (hiss > 0) { const R = rng(5); for (let i = 0; i < 160; i++) { const a = fract(t * 1.8 + R()), x0 = cx + (R() - .5) * 440, dir = (R() - .5) * 1.2; g.fillStyle = `rgba(225,238,255,${.45 * (1 - a) * hiss})`; circle(g, x0 + a * dir * 160, cy - 4 - a * (60 + R() * 260), 2 + a * 14); g.fill(); } } });
      if (mode === "incense") { const P = A.idle(t); P.armF = [1.5, .3]; P.look = [.8, -.3]; P.brow = -.3; P.smile = -.1; const o = { x: W * .2, y: stand(290, 1.75), sc: 1.75, c: CREW.you, P, light: LC("#ffb08a"), prop: (g2, hx, hy, fa) => { g2.save(); g2.translate(hx, hy); g2.rotate(-(fa - .9)); g2.fillStyle = "#6b3a1a"; g2.fillRect(-2, 0, 5, 120); g2.restore(); } };
        S.layer(1.1, g => person(g, o));
        const [hx, hy, fa] = handAt(o), sx = hx + Math.sin(fa - .9) * 120 * 1.75, sy = hy + Math.cos(fa - .9) * 120 * 1.75, [tx, ty] = rebase(S, sx, sy, 1.1, 2);
        S.layer(2, g => { glow(g, tx, ty, 24, "#ff6a2a", .9); g.lineCap = "round"; for (let s = 0; s < 5; s++) { g.strokeStyle = `rgba(230,232,240,${.22 - s * .03})`; g.lineWidth = 8 + s * 7; g.beginPath(); for (let i = 0; i <= 50; i++) { const u = i / 50, k = clamp(t / (S.dur * .45)), x = lerp(tx, cx - 60 + s * 30, u * k) + Math.sin(u * 14 - t * 3 + s) * (16 + s * 6) * (1 - u), y = lerp(ty, cy, Math.pow(u * k, .8)) + Math.sin(u * 9 + t * 2 + s) * 10; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.lineCap = "butt"; }); }
      S.screen(g => { if (mode === "crack") hud(g, t, .4, "MODULE 3", "AIR HISSING OUT", RED); if (mode === "incense") hud(g, t, .8, "FINDING THE LEAK", "A STICK OF INCENSE", GOLD); if (mode === "patch") hud(g, t, .8, "RUBBER SHEET", "+ A LOT OF TAPE", GREEN); });
    },
  },
  printer: {
    grade: { bloom: .75, temp: .05, con: 1.1, vig: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.02, x: -20 }, to: { z: 1.12, x: 30 } }, p);
      interior(S, { key: "shop", lx: W * .42, tint: "#c08040", tintA: .18, back: g => { shelf(g, W * .62, H * .3, 420, 51); shelf(g, W * .62, H * .5, 420, 52); for (let i = 0; i < 6; i++) { g.fillStyle = "#8a8f98"; g.save(); g.translate(W * .05 + i * 40, H * .25); g.rotate(.1 * (i % 3 - 1)); g.fillRect(-4, 0, 8, 120); g.fillRect(-14, 110, 28, 18); g.restore(); } g.fillStyle = "#3a4458"; g.fillRect(W * .03, H * .24, 280, 8); } });
      S.layer(1.1, g => { const cx = W * .42, cy = H * .62; g.fillStyle = "#4a5366"; rr(g, cx - 330, cy + 120, 660, 40, 10); g.fill();
        g.fillStyle = "#2b3346"; rr(g, cx - 260, cy - 340, 520, 460, 22); g.fill(); g.fillStyle = "#0b0e16"; rr(g, cx - 220, cy - 300, 440, 380, 12); g.fill(); glow(g, cx, cy - 100, 300, "#ffd9a0", .25);
        const pk = clamp(t / (S.dur * .62)), layers = Math.floor(40 * pk), nx = cx + Math.sin(t * 6) * 90 * (pk < 1 ? 1 : 0); g.fillStyle = "#cfd6e2"; g.fillRect(cx - 200, cy - 260, 400, 10); g.fillStyle = "#b9c2cf"; rr(g, nx - 26, cy - 250, 52, 40, 6); g.fill();
        g.strokeStyle = "#ff8a3d"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 260, cy - 200); g.bezierCurveTo(cx - 320, cy - 300, nx - 40, cy - 320, nx, cy - 250); g.stroke();
        const lift = sstep(S.dur * .7, S.dur * .8, t);
        if (lift < 1) for (let i = 0; i < layers; i++) { const w = 120 + Math.sin(i * .25) * 40; g.fillStyle = i % 2 ? "#ff8a3d" : "#ff9a52"; g.fillRect(cx - w / 2, cy + 40 - i * 4 - lift * 300, w, 4); }
        if (pk < 1) glow(g, nx, cy + 40 - layers * 4, 30, "#ffb35a", .8);
        // plastic waste bin feeding it
        g.fillStyle = "#3a4250"; rr(g, cx - 330, cy - 20, 60, 140, 8); g.fill(); g.fillStyle = "#e0e4ea"; for (let i = 0; i < 5; i++) { g.save(); g.translate(cx - 300 + (i % 2) * 14, cy - 26 - i * 6); g.rotate(i); rr(g, -14, -6, 28, 12, 4); g.fill(); g.restore(); }
        const P = A.idle(t); P.look = [-.6, .3]; P.smile = lift > 0 ? .8 : .3; P.armF = lift > 0 ? [1.7, .5] : [.9, 1.2]; P.brow = lift > 0 ? .3 : 0;
        person(g, { x: W * .78, y: stand(280, 1.75), sc: 1.75, c: CREW.you, P, face: -1, light: LI, prop: lift > 0 ? (g2, hx, hy) => { g2.globalAlpha = lift; g2.fillStyle = "#ff8a3d"; rr(g2, hx - 10, hy - 30, 44, 20, 6); g2.fill(); rr(g2, hx - 10, hy - 30, 14, 44, 6); g2.fill(); g2.globalAlpha = 1; } : null });
        });
      S.screen(g => { ["CLIPS", "VALVES", "GLOVE BUCKLES"].forEach((s, i) => { const k = fadeIn(t, S.dur * (.22 + i * .14)); g.save(); g.globalAlpha = k; g.translate((1 - E.out3(k)) * -40, 0); g.fillStyle = "rgba(8,12,22,.78)"; rr(g, 110, 200 + i * 106, 360, 84, 14); g.fill(); g.fillStyle = "#ff8a3d"; g.fillRect(110, 200 + i * 106, 6, 84); text(g, s, 144, 242 + i * 106, { size: 32, w: 700, align: "left" }); g.restore(); });
        hud(g, t, .4, "PLASTIC WASTE IN", "SPARE PARTS OUT", "#ff8a3d"); });
    },
  },
  washer: {
    grade: { bloom: .55, temp: .2, con: 1.06, vig: .7 },
    draw(S) {
      const { t, p } = S, d = S.dur, ph1 = d * .3, ph2 = d * .55, ph3 = d * .68;
      S.cam = camAt({ from: { z: 1.08, x: 80 }, to: { z: 1.0, x: -20 } }, p);
      interior(S, { key: "wash", lx: W * .55, tint: "#b07a4a", tintA: .16, back: g => { shelf(g, W * .04, H * .36, 360, 61); g.strokeStyle = "#8a8f98"; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .02, H * .16); g.quadraticCurveTo(W * .2, H * .22, W * .38, H * .16); g.stroke();
        [["#2d3d5c", .06], ["#e0412f", .14], ["#c9d3dc", .22], ["#3c5a45", .3]].forEach(([c, x]) => { g.fillStyle = c; g.beginPath(); g.moveTo(W * x - 30, H * .18); g.lineTo(W * x + 30, H * .18); g.lineTo(W * x + 40, H * .3); g.lineTo(W * x - 40, H * .3); g.closePath(); g.fill(); }); } });
      S.layer(1.1, g => {
        const bk = E.outBack(clamp((t - ph3) / .7)), ck = sstep(ph3 + .9, ph3 + 1.4, t), crank = t > ph3 + 1.4, ca = (t - ph3 - 1.4) * 3.2;
        const bx = lerp(-300, W * .48, bk), by = H * .66;
        if (t > ph3) { g.fillStyle = "#c9b48a"; rr(g, bx - 190, by - 170, 380, 310, 14); g.fill(); g.fillStyle = "#a89468"; g.fillRect(bx - 190, by - 170, 380, 32); text(g, "FOOD · 24 MEALS", bx, by - 110, { size: 22, w: 700, col: "#5a4a2a" });
          g.fillStyle = "#1b2230"; circle(g, bx, by + 6, 100); g.fill(); g.save(); circle(g, bx, by + 6, 96); g.clip(); const sp = crank ? ca : 0; for (let i = 0; i < 6; i++) { const a = sp * .7 + i; g.fillStyle = ["#2d3d5c", "#e0412f", "#c9d3dc", "#3c5a45"][i % 4]; ell(g, bx + Math.cos(a) * 46, by + 6 + Math.sin(a) * 46, 40, 22, a); g.fill(); }
            if (crank) { g.fillStyle = "rgba(160,210,255,.35)"; g.fillRect(bx - 100, by + 20 + Math.sin(ca) * 6, 200, 90); g.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 14; i++) { circle(g, bx - 80 + (i * 37) % 160, by + 20 + Math.sin(ca + i) * 8, 6 + (i % 3) * 3); g.fill(); } } g.restore();
          g.strokeStyle = "#8d97a8"; g.lineWidth = 6; circle(g, bx, by + 6, 100); g.stroke(); }
        // you: phase A sniff a grimy shirt, phase C turn the crank
        const P = A.idle(t), sc = 1.8, o = { x: W * .72, y: stand(270, sc), sc, c: CREW.you, P, face: -1, light: LI };
        if (t < ph3) { const hold = sstep(.3, 1, t); P.armF = [lerp(.2, 1.85, hold), .5]; P.armB = [lerp(.1, .9, hold), 1.1]; P.smile = lerp(.1, -.55, sstep(.8, 1.6, t)); P.brow = -.6 * sstep(.8, 1.6, t); P.head = -.12 * hold; P.look = [.6, -.2]; P.lid = .25 * sstep(.8, 1.6, t);
          if (t > ph1) { P.look = [-.6, -.1]; P.head = 0; P.armF = [lerp(1.85, .6, sstep(ph1, ph1 + .6, t)), .6]; P.smile = -.2; P.brow = -.2; }
          if (t > ph2) { P.brow = -.6; P.smile = -.35; P.look = [.2, .2]; P.armF = [.3, .4]; } }
        else if (crank) { P.armF = [1.25 + Math.sin(ca) * .22, .35 + Math.cos(ca) * .3]; P.smile = .6; P.look = [.6, .3]; P.lean = .06; P.head = .06; }
        else { P.armF = [1.4, .5]; P.smile = .3; P.look = [.6, .3]; }
        if (t < ph1 + .6) o.prop = (g2, hx, hy) => { g2.save(); g2.translate(hx + 10, hy + 6); g2.rotate(.2); g2.fillStyle = "#8a7a5a"; g2.beginPath(); g2.moveTo(-50, 0); g2.lineTo(50, 0); g2.lineTo(64, 30); g2.lineTo(44, 36); g2.lineTo(44, 120); g2.lineTo(-44, 120); g2.lineTo(-44, 36); g2.lineTo(-64, 30); g2.closePath(); g2.fill(); g2.fillStyle = "rgba(60,50,30,.5)"; for (let i = 0; i < 6; i++) { circle(g2, -20 + (i * 23) % 50, 50 + (i * 31) % 60, 8); g2.fill(); } g2.restore(); };
        person(g, o);
        if (t < ph1 + .6) { const [hx, hy] = handAt(o), k = sstep(1, 1.8, t) * (1 - sstep(ph1, ph1 + .6, t)); g.strokeStyle = `rgba(150,200,90,${.6 * k})`; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); for (let j = 0; j <= 20; j++) { const u = j / 20, x = hx - 30 + i * 30 + Math.sin(u * 12 + t * 4 + i) * 10, y = hy + 40 - u * 160 - fract(t * .5) * 20; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
        if (t > ph3 && ck > 0) { const hub = [bx + 190, by - 120], [hx, hy] = crank ? handAt(o) : [hub[0] + 70, hub[1] + 40]; g.globalAlpha = ck; g.strokeStyle = "#8d97a8"; g.lineWidth = 14; g.lineCap = "round"; g.beginPath(); g.moveTo(hub[0] - 20, hub[1]); g.lineTo(hub[0] + 20, hub[1]); g.lineTo(hx, hy); g.stroke(); g.lineCap = "butt"; g.fillStyle = "#e0412f"; circle(g, hx, hy, 14); g.fill(); g.fillStyle = "#5b6475"; circle(g, hub[0] + 20, hub[1], 12); g.fill(); g.globalAlpha = 1; }
      });
      S.screen(g => {
        const ka = win(t, ph1, ph3 + .2, .5); if (ka > 0) { g.save(); g.globalAlpha = ka; glassCard(g, 120, 130, 640, 420, 26, t < ph2 ? CYAN : RED);
          if (t < ph2) { text(g, "ON THE SPACE STATION", 440, 180, { size: 26, w: 700, track: 6, col: CYAN });
            g.save(); g.translate(440, 260); g.fillStyle = "#8d97a8"; g.fillRect(-150, -4, 300, 8); for (const sx of [-150, -90, 90, 150]) { g.fillStyle = "#3c5a8a"; g.fillRect(sx - 22, -40, 44, 80); } g.fillStyle = "#cfd6e2"; rr(g, -40, -18, 80, 36, 10); g.fill(); g.restore();
            const wk = Math.min(4, 1 + Math.floor((t - ph1) / ((ph2 - ph1) * .18))), fly = sstep(ph1 + (ph2 - ph1) * .7, ph2 - .2, t);
            text(g, "WEAR A SHIRT FOR " + wk + (wk > 1 ? " WEEKS" : " WEEK"), 440, 350, { size: 34, w: 700 });
            g.save(); g.translate(lerp(330, 560, fly), lerp(450, 470, fly) - Math.sin(fly * Math.PI) * 60); g.rotate(fly * 3); g.fillStyle = "#e0412f"; g.beginPath(); g.moveTo(-30, -24); g.lineTo(30, -24); g.lineTo(40, -6); g.lineTo(26, 0); g.lineTo(26, 30); g.lineTo(-26, 30); g.lineTo(-26, 0); g.lineTo(-40, -6); g.closePath(); g.fill(); g.restore();
            g.fillStyle = "#4a5260"; rr(g, 530, 440, 70, 80, 10); g.fill(); text(g, "THEN THROW IT AWAY", 300, 500, { size: 24, w: 700, track: 2, col: "rgba(255,255,255,.75)", a: fly }); }
          else { g.save(); g.translate(440, 300); g.fillStyle = "#4a5260"; rr(g, -60, -70, 120, 150, 12); g.fill(); g.fillStyle = "#5b6475"; rr(g, -72, -84, 144, 20, 6); g.fill(); g.strokeStyle = RED; g.lineWidth = 14; g.lineCap = "round"; const k = sstep(ph2, ph2 + .5, t); g.beginPath(); g.moveTo(-90, -100); g.lineTo(-90 + 180 * k, -100 + 200 * k); g.stroke(); g.restore();
            text(g, "YOU CAN'T THROW ANYTHING AWAY", 440, 480, { size: 32, w: 700, col: "#fff" }); }
          g.restore(); }
        hud(g, t, ph3 + .4, "A FOOD BOX + A HAND CRANK", "WASHING MACHINE", GOLD); });
    },
  },
  party: {
    grade: { bloom: .8, temp: .3, con: 1.06, sat: 1.1, vig: .68, halo: .6 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "cake";
      if (mode === "football") { S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.06 } }, p);
        S.layer(2, g => { g.fillStyle = "#0e121b"; g.fillRect(-W, -H, W * 3, H * 3); const vp = [W * .5, H * .46];
          for (let i = 0; i < 16; i++) { const k = Math.pow(i / 16, 1.8), r = lerp(900, 60, k); g.strokeStyle = `rgba(160,180,220,${.08 + k * .15})`; g.lineWidth = 6 * (1 - k) + 1; ell(g, vp[0], vp[1], r, r * .62); g.stroke(); }
          glow(g, vp[0], vp[1], 200, "#ffd9a0", .5); for (let i = 0; i < 10; i++) { const k = i / 10, r = lerp(880, 70, Math.pow(k, 1.5)); glow(g, vp[0], vp[1] - r * .6, 60 * (1 - k) + 10, "#ffe2b0", .4); }
          g.fillStyle = "#1a2030"; g.beginPath(); g.moveTo(vp[0] - 900, H * 1.2); g.lineTo(vp[0] - 40, vp[1] + 40); g.lineTo(vp[0] + 40, vp[1] + 40); g.lineTo(vp[0] + 900, H * 1.2); g.fill();
          // the others at the far end of the tunnel, cheering
          for (let i = 0; i < 4; i++) { const x = vp[0] - 45 + i * 30, y = vp[1] + 38, b = Math.abs(Math.sin(t * 6 + i)) * 4 * sstep(2.6, 3.2, t); g.fillStyle = ["#e0412f", "#3c5a45", "#c9d3dc", "#5a4636"][i]; rr(g, x - 7, y - 30 - b, 14, 30, 5); g.fill(); g.fillStyle = "#c58b5c"; circle(g, x, y - 36 - b, 6); g.fill(); } });
        S.layer(1.1, g => { const k = E.out2(clamp((t - .6) / 2.4)), bx = W * .5, by = lerp(H * .86, H * .46, Math.pow(k, .7)) - Math.sin(k * Math.PI) * 120, br = lerp(60, 6, Math.pow(k, .7));
          const kick = clamp((t - .35) / .3), P = t < .35 ? A.idle(t) : pose({ legF: [lerp(-.6, 1.5, E.out2(kick)), lerp(.9, .1, kick)], legB: [-.15, .3], armF: [-.6, .4], armB: [1.1, .3], smile: 1, open: .5, lean: -.08, look: [.6, -.4] });
          person(g, { x: W * .34, y: stand(260, 1.7), sc: 1.7, c: withBeard("sam", .6), P, light: LI });
          if (t > .6) { g.fillStyle = "#fff"; circle(g, bx, by, br); g.fill(); g.fillStyle = "#1b1e24"; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 6; circle(g, bx + Math.cos(a) * br * .55, by + Math.sin(a) * br * .55, br * .22); g.fill(); } }
          else { g.fillStyle = "#fff"; circle(g, W * .46, H * .9, 50); g.fill(); } });
        S.screen(g => hud(g, t, .4, "FOOTBALL IN THE LONG TUNNEL", "ONE KICK · THE WHOLE MODULE", GREEN)); return; }
      if (mode === "rock") { S.cam = camAt("pushBig", p);
        S.layer(3, g => { g.fillStyle = "#020309"; g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 181, 600, W * 1.6, H * 1.6, .5); g.fillStyle = lgrad(g, 0, H * .5, 0, H, [[0, "#8d8a86"], [1, "#2c2a2c"]]); g.beginPath(); g.moveTo(-W, H * .62); g.bezierCurveTo(W * .2, H * .5, W * .6, H * .66, W * 2, H * .54); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill(); }, { blur: 5 });
        S.layer(1.2, g => { const cx = W * .5, cy = H * .62, tilt = Math.sin(t * .6) * .05; g.save(); g.translate(cx, cy); g.rotate(tilt);
          // EVA glove cradling the pale rock: cuff from the right, palm under, thumb over the left, fingers curled in front
          g.fillStyle = "#b9bec6"; rr(g, 180, 10, 460, 190, 80); g.fill(); g.fillStyle = "#e0412f"; g.fillRect(400, 10, 26, 190); g.fillStyle = "#9aa3af"; rr(g, 170, 0, 50, 210, 20); g.fill();
          g.fillStyle = lgrad(g, -260, 0, 240, 160, [[0, "#eef0f3"], [1, "#a3abb6"]]); g.beginPath(); g.moveTo(200, 20); g.bezierCurveTo(120, 150, -200, 170, -250, 90); g.bezierCurveTo(-270, 50, -230, 20, -180, 30); g.lineTo(200, 40); g.closePath(); g.fill();
          g.fillStyle = lgrad(g, -140, -150, 140, 60, [[0, "#f4f1ea"], [1, "#a7a39b"]]); g.beginPath(); g.moveTo(-150, 20); g.lineTo(-70, -130); g.lineTo(50, -110); g.lineTo(150, -20); g.lineTo(80, 60); g.lineTo(-80, 60); g.closePath(); g.fill();
          g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.moveTo(-70, -130); g.lineTo(50, -110); g.lineTo(-10, -50); g.closePath(); g.fill(); g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.moveTo(80, 60); g.lineTo(150, -20); g.lineTo(60, 10); g.closePath(); g.fill();
          g.fillStyle = "#d9dde3"; g.save(); g.translate(-190, 40); g.rotate(-.9); rr(g, -26, -110, 52, 130, 26); g.fill(); g.strokeStyle = "rgba(90,98,110,.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -50); g.lineTo(20, -50); g.stroke(); g.restore();
          for (let i = 0; i < 4; i++) { g.fillStyle = shade("#dfe3e8", -i * .05); rr(g, -110 + i * 72, 40 + Math.abs(i - 1.5) * 8, 66, 92, 30); g.fill(); g.strokeStyle = "rgba(90,98,110,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-100 + i * 72, 90 + Math.abs(i - 1.5) * 8); g.lineTo(-54 + i * 72, 90 + Math.abs(i - 1.5) * 8); g.stroke(); }
          const R = rng(2); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${R() * .8 * (.5 + .5 * Math.sin(t * 3 + i))})`; g.fillRect(-120 + R() * 240, -130 + R() * 160, 3, 3); } g.restore(); });
        S.screen(g => { text(g, "4.4 BILLION YEARS", W / 2, H * .16, { size: 72, w: 700, col: GOLD, a: fadeIn(t, .6), glow: rgba(GOLD, .35) }); hud(g, t, 1.4, "FOUND ON THE CRATER RIM", "OLDER THAN ALMOST ANYTHING ON EARTH", CYAN); }); return; }
      S.cam = camAt(mode === "guitar" ? "driftL" : { from: { z: 1.0 }, to: { z: 1.1, y: -10 } }, p);
      interior(S, { key: "party", lx: W * .5, la: .12, tint: "#e09050", tintA: .18, back: g => { for (let i = 0; i < 18; i++) { const x = i * 120, y = 120 + Math.sin(i) * 20; g.fillStyle = ["#ff5a4a", "#ffcf5a", "#7fd8ff", "#6be38a"][i % 4]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.lineTo(x + 20, y + 50); g.fill(); }
        g.strokeStyle = "#3a3020"; g.lineWidth = 2; g.beginPath(); g.moveTo(-50, 220); for (let x = 0; x <= W + 100; x += 160) g.quadraticCurveTo(x + 80, 260, x + 160, 220); g.stroke(); for (let i = 0; i < 14; i++) { const x = i * 160 + 80; glow(g, x, 238, 40, ["#ffcf5a", "#ff8a6a", "#9fe0ff"][i % 3], .6 + .3 * Math.sin(S.t * 2 + i)); } } });
      S.layer(1.1, g => {
        if (mode === "cake") { const tk = W * .5, ty = H * .78, L = LC("#ffd09a");
          [["priya", .3], ["kenji", .42], ["cmdr", .56], ["doc", .7]].forEach(([k, x], i) => { const P = A.idle(t + i, i); P.smile = .9; P.open = .25 + .2 * Math.abs(Math.sin(t * 4 + i)); P.look = [(.5 - x) * 1.6, .4];
            if (k === "cmdr") { P.armF = [2.5 + Math.sin(t * 5) * .1, .3]; P.armB = [2.4, .3]; P.open = .6; } else { const c = Math.abs(Math.sin(t * 7 + i)); P.armF = [1.1, 1.3 + c * .4]; P.armB = [1.0, 1.3 + c * .4]; }
            person(g, { x: W * x, y: stand(400, 1.2), sc: 1.2, c: withBeard(k, .5), P, view: "front", slot: i % 2, light: L }); });
          g.fillStyle = "#3a4356"; rr(g, tk - 520, ty, 1040, 34, 10); g.fill(); g.fillStyle = "#4e5a72"; rr(g, tk - 520, ty, 1040, 9, 4); g.fill(); g.fillStyle = "#2a3142"; g.fillRect(tk - 500, ty + 34, 1000, H);
          const cy = ty - 4; g.fillStyle = "#e9c98a"; rr(g, tk - 150, cy - 120, 300, 120, 18); g.fill(); g.fillStyle = "#d9b070"; rr(g, tk - 100, cy - 200, 200, 84, 14); g.fill(); g.fillStyle = "#f6e8d2"; rr(g, tk - 150, cy - 120, 300, 24, 12); g.fill(); rr(g, tk - 100, cy - 200, 200, 20, 10); g.fill();
          for (let i = 0; i < 5; i++) { const x = tk - 70 + i * 35; g.fillStyle = ["#ff5a4a", "#7fd8ff", "#ffcf5a"][i % 3]; g.fillRect(x - 4, cy - 240, 8, 40); glow(g, x, cy - 252, 36, "#ffcf8a", .9); g.fillStyle = "#fff2b0"; ell(g, x, cy - 252, 5, 11 + Math.sin(t * 9 + i) * 2); g.fill(); }
          for (let i = 0; i < 6; i++) { g.fillStyle = "#d9c27a"; ell(g, tk - 130 + i * 52, cy - 66, 8, 3, .6); g.fill(); }
          [["you", .14, 1, 1], ["tomas", .86, -1, 0]].forEach(([k, x, f, b], i) => { const P = A.idle(t + i * 2, i + 4); P.smile = 1; P.open = .35; P.look = [.4, 0]; const c = Math.abs(Math.sin(t * 7 + i * 2)); P.armF = [1.2, 1.4 + c * .4]; P.armB = [1.1, 1.4 + c * .4];
            person(g, { x: W * x, y: stand(300, 1.6), sc: 1.6, c: k === "you" ? withBeard("you", 1.1) : CREW.tomas, P, face: f, slot: 2 + i, light: L }); }); }
        if (mode === "guitar") { const L = LC("#ffd09a");
          [["kenji", .16, 1], ["amara", .84, -1], ["doc", .7, -1]].forEach(([k, x, f], i) => { const P = A.idle(t * 1.2 + i, i); P.smile = .9; P.open = .3 + .3 * Math.abs(Math.sin(t * 4 + i)); P.lean = Math.sin(t * 2 + i) * .06; P.look = [.6, -.1]; P.head = Math.sin(t * 2 + i) * .08;
            person(g, { x: W * x, y: stand(i === 2 ? 380 : 330, i === 2 ? 1.25 : 1.45), sc: i === 2 ? 1.25 : 1.45, c: withBeard(k, .5), P, face: f, slot: i, light: L }); });
          const P = A.sit(t); P.armF = [1.05, .9]; P.armB = [1.3, 1.1]; P.smile = .9; P.open = .35 + .25 * Math.abs(Math.sin(t * 4)); P.head = .1 + Math.sin(t * 2) * .05; P.look = [.4, .6];
          const sx = W * .42, sy = seatAt(360, 1.6); chair(g, sx - 30, sy, 1.4, 1); person(g, { x: sx, y: sy, sc: 1.6, c: withBeard("you", 1.1), P, light: L, shadow: false, slot: 3 });
          g.save(); g.translate(sx + 70, sy - 40); g.rotate(-.42); g.fillStyle = "#8a6a40"; g.fillRect(120, -12, 300, 24); g.fillStyle = "#5a4020"; rr(g, 410, -20, 60, 40, 8); g.fill();
          g.fillStyle = "#c9a06a"; rr(g, -110, -80, 240, 160, 60); g.fill(); g.fillStyle = "#b08a50"; rr(g, -110, -80, 240, 26, 12); g.fill(); g.fillStyle = "#1b1410"; circle(g, 30, 0, 30); g.fill();
          g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const v = Math.sin(t * 40 + i) * 1.5; g.beginPath(); g.moveTo(-70, -9 + i * 6); g.quadraticCurveTo(160, -9 + i * 6 + v, 440, -9 + i * 6); g.stroke(); }
          text(g, "SHELF PANEL #7", -30, 56, { size: 14, w: 700, col: "rgba(60,40,20,.6)" });
          g.fillStyle = "#e2b088"; ell(g, 360, -24, 16, 12); g.fill(); ell(g, 30 + Math.sin(t * 7) * 12, 30 + Math.abs(Math.sin(t * 7)) * 10, 18, 14); g.fill(); g.restore();
          for (let i = 0; i < 6; i++) { const a = fract(t * .4 + i / 6), x = W * .5 + Math.sin(i * 2 + t) * 140, y = H * .5 - a * 340; text(g, i % 2 ? "♪" : "♫", x, y, { size: 48, w: 400, col: GOLD, a: Math.sin(a * Math.PI) }); } } });
      S.screen(g => { if (mode === "cake") hud(g, t, .5, "BIRTHDAY CAKE", "MOON-GROWN WHEAT", GOLD); if (mode === "guitar") hud(g, t, .5, "A SHELF PANEL + FISHING LINE", "EVERYONE LEARNS 3 SONGS", GOLD); });
    },
  },
  shelter: {
    grade: { bloom: .6, temp: .15, con: 1.1, vig: .82 },
    draw(S) {
      const { t, p } = S, click = fract(t * 1.7 + Math.sin(t * 3) * .2) < .06; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.12, y: 10 } }, p);
      S.layer(2.2, g => { g.fillStyle = "#0b0e16"; g.fillRect(-W, -H, W * 3, H * 3);
        // water bags packed on every wall
        for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) { const x = i * 200 - 40 + (r % 2) * 100, y = -20 + r * 190; g.fillStyle = lgrad(g, x, y, x + 190, y, [[0, "#163a5c"], [.5, "#2a6296"], [1, "#122c46"]]); rr(g, x, y, 190, 180, 40); g.fill(); g.fillStyle = "rgba(255,255,255,.10)"; rr(g, x + 22, y + 16, 34, 140, 17); g.fill(); if ((i + r) % 3 === 0) text(g, "H₂O", x + 110, y + 96, { size: 22, w: 700, col: "rgba(200,230,255,.35)" }); }
        g.fillStyle = "rgba(5,8,16,.35)"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .5, 640, "#ffcf8a", .32 + (click ? .03 : 0)); g.fillStyle = "#121620"; g.fillRect(-W, H * .84, W * 3, H); });
      S.layer(1.1, g => { const L = LC("#ffcf8a", { a: -Math.PI / 2 }), ks = [["sam", .2, 1], ["priya", .4, 1], ["cmdr", .6, -1], ["tomas", .8, -1]];
        g.fillStyle = "#2b3346"; rr(g, W * .08, H * .66, W * .84, 30, 10); g.fill();
        ks.forEach(([k, x, f], i) => { const P = A.sit(t * .7 + i, i); P.armF = [.9, 1.0]; P.look = [.4, .5]; P.smile = .2; P.lid = .2; person(g, { x: W * x, y: H * .66, sc: 1.0, c: withBeard(k, .5), P, face: f, slot: i % 2, light: Object.assign({}, L, { amt: .6 }), shadow: false }); });
        // card game on a crate in the middle, front row close to camera
        const cx = W * .58, cy = H * .86; g.fillStyle = "#6b5236"; rr(g, cx - 260, cy - 60, 520, 160, 10); g.fill(); g.fillStyle = "#8a6a46"; rr(g, cx - 260, cy - 60, 520, 20, 8); g.fill();
        for (let i = 0; i < 6; i++) { g.save(); g.translate(cx - 160 + i * 64, cy - 66); g.rotate((i - 3) * .12); g.fillStyle = "#f4f1e8"; rr(g, -22, -32, 44, 64, 6); g.fill(); text(g, ["A", "7", "K", "3", "Q", "9"][i], 0, 0, { size: 26, w: 700, col: i % 2 ? RED : "#1b1e24" }); g.restore(); }
        const play = Math.floor(t / (S.dur / 4)) % 4;
        [["you", .36, 1], ["kenji", .8, -1], ["amara", .16, 1], ["doc", .97, -1]].forEach(([k, x, f], i) => { const P = A.sit(t + i * 2, i + 4); P.armF = [1.25, .7]; P.look = [.6, .5]; P.smile = play === i ? .8 : .3; P.open = play === i ? .3 : 0; if (play === i) P.armF = [1.5 + Math.sin(t * 4) * .1, .4];
          person(g, { x: W * x, y: H * 1.02, sc: i < 2 ? 1.5 : 1.35, c: k === "you" ? withBeard("you", .6) : withBeard(k, .5), P, face: f, slot: 2 + i, light: L, shadow: false, prop: i < 2 ? (g2, hx, hy) => { for (let j = 0; j < 3; j++) { g2.save(); g2.translate(hx + 10, hy - 10); g2.rotate(-.5 + j * .25); g2.fillStyle = "#f4f1e8"; rr(g2, -12, -36, 24, 36, 4); g2.fill(); g2.restore(); } } : null }); }); });
      S.screen(g => { glassCard(g, W - 380, 90, 280, 130, 16, click ? GOLD : CYAN); g.fillStyle = click ? GOLD : "#3a3f4a"; circle(g, W - 340, 155, 12); g.fill(); if (click) glow(g, W - 340, 155, 40, GOLD, .8); text(g, "DOSIMETER", W - 310, 132, { size: 20, w: 600, align: "left", track: 3, col: "rgba(255,255,255,.7)" }); text(g, (.12 + t * .01).toFixed(2) + " mSv", W - 310, 176, { font: F.mono, size: 30, w: 700, align: "left", col: GOLD });
        text(g, "HOUR " + Math.floor(lerp(1, 48, p)) + " / 48", W - 120, 260, { font: F.mono, size: 26, w: 700, align: "right", col: CYAN });
        hud(g, t, .5, "WATER STOPS RADIATION", "TWO DAYS · ONE TINY ROOM", CYAN); });
    },
  },
  rehab: {
    grade: { bloom: .65, temp: .15, con: 1.05, sat: 1.05, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, walk = sh.mode === "walk"; S.cam = camAt(walk ? { from: { x: -40, z: 1.04 }, to: { x: 40, z: 1.1 } } : "push", p);
      if (!walk) { S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * .6, [[0, "#2a5f9e"], [1, "#8cbde2"]]); g.fillRect(-W, -H, W * 3, H * 3); });
        S.layer(3, g => { g.fillStyle = lgrad(g, 0, H * .45, 0, H * .62, [[0, "#2a6aa0"], [1, "#16456e"]]); g.fillRect(-W, H * .45, W * 3, H * .2); g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 2; for (let i = 0; i < 20; i++) { const x = (i * 173 + t * 20) % (W + 200) - 100; g.beginPath(); g.moveTo(x, H * .5 + (i % 4) * 22); g.lineTo(x + 60, H * .5 + (i % 4) * 22); g.stroke(); }
          // the capsule bobbing in the ocean, parachutes on the water
          const by = H * .5 + Math.sin(t * 1.2) * 4; g.fillStyle = "#d9dde3"; g.beginPath(); g.moveTo(W * .72, by - 70); g.lineTo(W * .78, by - 70); g.lineTo(W * .84, by); g.lineTo(W * .66, by); g.closePath(); g.fill(); g.fillStyle = "#2a3346"; rr(g, W * .735, by - 50, 30, 20, 6); g.fill();
          g.fillStyle = "#e0412f"; ell(g, W * .9, H * .52, 60, 10); g.fill(); g.fillStyle = "#e9edf2"; ell(g, W * .95, H * .53, 50, 8); g.fill(); });
        S.layer(2, g => { g.fillStyle = "#7a8490"; g.fillRect(-W, H * .62, W * 3, H); g.fillStyle = "#5b6470"; g.fillRect(-W, H * .62, W * 3, 16); g.strokeStyle = "#c9cdd3"; g.lineWidth = 6; g.beginPath(); g.moveTo(-W, H * .5); g.lineTo(W * 2, H * .5); g.stroke(); for (let x = -200; x < W + 200; x += 160) { g.beginPath(); g.moveTo(x, H * .5); g.lineTo(x, H * .62); g.stroke(); } });
        S.layer(1.1, g => { const L = { a: -1.2, rim: "#ffffff", rimA: .5, amt: .3 }, bob = Math.sin(t * 4) * 3, sy = H * .62 + bob, sc = 1.35;
          [[W * .2, CREW.kenji, 1], [W * .8, CREW.houston, -1]].forEach(([x, c, f], i) => { const P = A.walk(t * .5, i); P.armF = [1.25, .25]; P.armB = [1.2, .25]; P.look = [.2, .4]; P.brow = -.2; person(g, { x, y: H * .99, sc, c, P, face: f, slot: i, light: L, over: { outfit: "#1d3557", casual: false } }); });
          g.fillStyle = "#4a525e"; g.fillRect(W * .22, sy + 30, W * .56, 10); g.fillStyle = "#e9edf2"; rr(g, W * .24, sy, W * .52, 34, 14); g.fill();
          const P = pose({ smile: -.3, brow: -.7, armF: [.3, .3], armB: [.2, .3], look: [-.2, -1], lid: .35, open: .15 }); lying(g, W * .72, sy - 40, 1.15, withBeard("you", 1.1), P, { light: L });
          g.fillStyle = "#c8372a"; rr(g, W * .48, sy - 60, W * .2, 56, 22); g.fill();
          // the weight of Earth: heavy arrows pressing down
          const k = fadeIn(t, S.dur * .3); for (let i = 0; i < 3; i++) { const x = W * (.42 + i * .1), y = H * .2 + ((t * 40 + i * 30) % 60); g.fillStyle = rgba(RED, .8 * k); g.fillRect(x - 8, y, 16, 70); g.beginPath(); g.moveTo(x - 26, y + 70); g.lineTo(x + 26, y + 70); g.lineTo(x, y + 104); g.fill(); } });
        S.screen(g => hud(g, t, .5, "EARTH'S GRAVITY", "6× HEAVIER", RED)); return; }
      // physio gym back on Earth: daylight, a window with sky and trees
      S.layer(2.2, g => { g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#c9b9a4"], [1, "#a8977f"]]); g.fillRect(-W, -H, W * 3, H * 3);
        g.fillStyle = lgrad(g, 0, H * .1, 0, H * .55, [[0, "#6aa8e0"], [1, "#b8dcf2"]]); rr(g, W * .52, H * .1, W * .4, H * .42, 8); g.fill(); g.fillStyle = "#4f8a4a"; for (let i = 0; i < 6; i++) { ell(g, W * .54 + i * 130, H * .5, 90, 60); g.fill(); }
        g.strokeStyle = "#eae4d8"; g.lineWidth = 18; rr(g, W * .52, H * .1, W * .4, H * .42, 8); g.stroke(); g.beginPath(); g.moveTo(W * .72, H * .1); g.lineTo(W * .72, H * .52); g.stroke();
        g.fillStyle = "#3a6a8a"; rr(g, W * .06, H * .16, 300, 200, 10); g.fill(); g.fillStyle = "#7fc0e8"; rr(g, W * .06 + 20, H * .16 + 60, 260, 120, 8); g.fill(); text(g, "POOL · 10:00", W * .06 + 150, H * .16 + 34, { size: 24, w: 700, track: 3 });
        g.fillStyle = "#3a4458"; g.fillRect(W * .06, H * .62, 320, 10); for (let i = 0; i < 5; i++) { g.fillStyle = "#2a2f3a"; circle(g, W * .08 + i * 64, H * .6, 20 + i * 2); g.fill(); g.fillRect(W * .08 + i * 64 - 20, H * .6 - 4, 40, 8); }
        g.fillStyle = "#8a7a64"; g.fillRect(-W, H * .84, W * 3, H); g.fillStyle = "#3f7fbf"; rr(g, W * .1, H * .86, W * .8, 60, 10); g.fill(); });
      S.layer(1.1, g => { const sc = 1.6; g.fillStyle = "#b9c2cf"; for (const y of [H * .56, H * .62]) { rr(g, W * .1, y, W * .8, 14, 7); g.fill(); } for (let i = 0; i < 4; i++) g.fillRect(W * (.11 + i * .26), H * .56, 14, H * .36);
        const x = lerp(W * .24, W * .56, p), P = A.walk(t, 0, .3); P.armF = [.75, .9]; P.armB = [.7, .9]; P.brow = -.5; P.smile = lerp(-.2, .4, p); P.lean = .1; P.look = [.6, .3];
        person(g, { x, y: stand(300, sc), sc, c: withBeard("you", .6), P, light: LI, over: { outfit: "#5a6c8a", casual: true } });
        const P2 = A.idle(t, 4); P2.armF = [1.3, .5]; P2.armB = [1.1, .6]; P2.smile = .7; P2.look = [.6, .1]; person(g, { x: x + 330, y: stand(320, 1.55), sc: 1.55, c: CREW.doc, P: P2, face: -1, slot: 1, light: LI, over: { outfit: "#3f7fbf" } }); });
      S.screen(g => { ["BONES −10%", "SMALLER HEART"].forEach((s, i) => { const k = win(t, S.dur * (.08 + i * .14), S.dur * .6); g.save(); g.globalAlpha = k; glassCard(g, W - 500, 120 + i * 100, 400, 80, 16, RED); text(g, s, W - 300, 160 + i * 100, { size: 30, w: 700, col: "#fff" }); g.restore(); });
        hud(g, t, .5, "MONTHS OF WALKING, SWIMMING, LIFTING", "RELEARNING EARTH", GREEN); });
    },
  },
  nephew: {
    grade: { bloom: .6, temp: .35, con: 1.04, sat: 1.08, vig: .6, halo: .5 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.02, x: -20 }, to: { z: 1.12, x: 20 } }, p);
      S.layer(2.2, g => { g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#8c7a64"], [1, "#6e5e4c"]]); g.fillRect(-W, -H, W * 3, H * 3);
        g.fillStyle = "rgba(255,255,255,.04)"; for (let i = -10; i < 30; i++) g.fillRect(i * 80, -H, 30, H * 3);
        // window with garden and sky
        g.fillStyle = lgrad(g, 0, H * .1, 0, H * .48, [[0, "#7ab4e4"], [1, "#c8e4f4"]]); rr(g, W * .62, H * .1, 480, 380, 10); g.fill(); g.fillStyle = "#5f9a4a"; for (let i = 0; i < 5; i++) { ell(g, W * .63 + i * 110, H * .44, 80, 50); g.fill(); }
        g.strokeStyle = "#e8dfcf"; g.lineWidth = 20; rr(g, W * .62, H * .1, 480, 380, 10); g.stroke(); g.beginPath(); g.moveTo(W * .62 + 240, H * .1); g.lineTo(W * .62 + 240, H * .1 + 380); g.stroke();
        g.fillStyle = "#b85a4a"; g.fillRect(W * .6, H * .06, 30, 450); g.fillRect(W * .62 + 470, H * .06, 30, 450); glow(g, W * .75, H * .3, 600, "#fff4dc", .4);
        // bookshelf, framed Moon photo, lamp
        g.fillStyle = "#5a4030"; rr(g, W * .03, H * .14, 300, 520, 8); g.fill(); for (let r = 0; r < 4; r++) { g.fillStyle = "#3a2a1e"; g.fillRect(W * .03 + 14, H * .14 + 20 + r * 125, 272, 105); for (let b = 0; b < 9; b++) { g.fillStyle = ["#c25a4a", "#4a6a8e", "#d9b46a", "#3c5a45", "#8a5a8a"][(b + r) % 5]; g.fillRect(W * .03 + 20 + b * 29, H * .14 + 40 + r * 125 + (b % 3) * 6, 24, 85 - (b % 3) * 6); } }
        g.fillStyle = "#e8dfcf"; rr(g, W * .47, H * .06, 150, 124, 6); g.fill(); g.fillStyle = "#0a0d16"; g.fillRect(W * .47 + 12, H * .06 + 12, 126, 100); g.fillStyle = "#cfc8bc"; circle(g, W * .47 + 75, H * .06 + 62, 36); g.fill(); g.fillStyle = "rgba(0,0,0,.25)"; circle(g, W * .47 + 64, H * .06 + 54, 8); g.fill(); circle(g, W * .47 + 88, H * .06 + 74, 6); g.fill();
        g.fillStyle = "#8a6a4a"; g.fillRect(-W, H * .86, W * 3, H); g.fillStyle = "#b0503a"; ell(g, W * .45, H * .93, 600, 60); g.fill(); g.fillStyle = "#c8684e"; ell(g, W * .45, H * .93, 520, 46); g.fill();
        g.fillStyle = "#3f5a7a"; rr(g, W * .12, H * .62, W * .52, 200, 40); g.fill(); g.fillStyle = "#4a6a8e"; rr(g, W * .12, H * .46, W * .52, 160, 40); g.fill(); g.fillStyle = "#56789c"; rr(g, W * .1, H * .56, 90, 170, 30); g.fill(); rr(g, W * .6, H * .56, 90, 170, 30); g.fill();
        g.fillStyle = "#e0412f"; g.save(); g.translate(W * .7, H * .9); g.rotate(-.5); rr(g, -14, -60, 28, 80, 14); g.fill(); g.fillStyle = "#e9edf2"; g.beginPath(); g.moveTo(-14, -60); g.lineTo(0, -86); g.lineTo(14, -60); g.fill(); g.restore(); });
      S.layer(1.1, g => { const L = { a: -.6, rim: "#fff4dc", rimA: .7, amt: .3, shadow: "#3a2a1a", cel: .25 }, sy = H * .66, tell = t > S.dur * .58;
        const P = A.sit(t); P.smile = tell ? .9 : .7; P.look = [.6, .3]; P.head = .1; P.open = tell ? .3 * Math.abs(Math.sin(t * 6)) : 0; if (tell) { P.armF = [1.6 + Math.sin(t * 2) * .15, .6]; P.brow = .4; }
        person(g, { x: W * .3, y: sy, sc: 1.55, c: withBeard("you", .4), P, light: L, shadow: false });
        const P2 = A.sit(t, 3); P2.smile = .8; P2.open = .4 * Math.abs(Math.sin(t * 7)) * win(t, S.dur * .08, S.dur * .45) + (tell ? .35 : 0); P2.brow = tell ? .8 : .4; P2.look = [-.6, -.5]; P2.head = -.12; P2.armF = tell ? [.6, 1.6] : [1.2, .6];
        person(g, { x: W * .52, y: sy, sc: 1.0, c: CREW.nephew, P: P2, face: -1, slot: 1, light: L, shadow: false, prop: (g2, hx, hy) => { g2.fillStyle = "#e9edf2"; rr(g2, hx - 8, hy - 30, 22, 34, 8); g2.fill(); g2.fillStyle = "#d99a2b"; circle(g2, hx + 3, hy - 36, 10); g2.fill(); } });
        bubble(g, W * .62, H * .26, "Did you see any aliens?", win(t, S.dur * .1, S.dur * .5), { tail: -1 });
        bubble(g, W * .34, H * .24, "No. But let me tell you about the footprints…", fadeIn(t, S.dur * .58), { tail: -1, size: 32 });
        const fk = fadeIn(t, S.dur * .75); if (fk > 0) { g.save(); g.globalAlpha = fk; for (let i = 0; i < 4; i++) { g.save(); g.translate(W * .14 + i * 70, H * .38 + (i % 2) * 24); g.rotate(-.2); g.fillStyle = "rgba(240,236,226,.85)"; rr(g, -14, -26, 28, 52, 12); g.fill(); g.fillStyle = "rgba(120,110,100,.6)"; for (let j = 0; j < 4; j++) g.fillRect(-12, -18 + j * 11, 24, 3); g.restore(); } g.restore(); } });
      S.screen(g => hud(g, t, .3, "YOUR NEPHEW", "WAS 2 · NOW 6", GOLD));
    },
  },
};

// ---------- helpers for INT scenes
function mixFloat(t) { return pose({ bob: 0, lean: .3, legF: [.3 + Math.sin(t) * .1, .4], legB: [-.1, .5], armF: [.8 + Math.sin(t * .7) * .2, .4], armB: [.5, .5], smile: .3, head: -.1 }); }
function monitorSmall(g, x, y, t, col = CYAN) { g.fillStyle = "#0b1a2a"; rr(g, x, y, 280, 150, 10); g.fill(); g.strokeStyle = rgba(col, .7); g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 50; i++) { const xx = x + 10 + i * 5.2, yy = y + 75 + Math.sin(i * .4 + t * 2) * 30 * Math.sin(t + i * .05); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
// contoured capsule couch seen from the side (facing +x); x,y = hip point
function couch(g, x, y, s, col = "#3a4256") {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "#151a24"; g.fillRect(-26, 20, 14, 150); g.fillRect(60, 20, 12, 150); rr(g, -60, 160, 160, 10, 5); g.fill();
  g.save(); g.translate(-44, 14); g.rotate(.1);
  g.fillStyle = shade(col, -.2); rr(g, -32, -262, 50, 278, 22); g.fill();
  g.fillStyle = col; rr(g, -26, -254, 40, 262, 18); g.fill(); g.strokeStyle = rgba("#000000", .25); g.lineWidth = 2; for (const yy of [-190, -126, -62]) { g.beginPath(); g.moveTo(-22, yy); g.lineTo(10, yy); g.stroke(); }
  g.fillStyle = shade(col, .08); rr(g, -34, -322, 56, 66, 22); g.fill(); g.fillStyle = shade(col, -.1); rr(g, -34, -268, 56, 10, 5); g.fill();
  g.restore();
  g.fillStyle = col; g.beginPath(); g.moveTo(-54, -10); g.quadraticCurveTo(20, -2, 100, -16); g.quadraticCurveTo(114, -6, 104, 14); g.quadraticCurveTo(20, 30, -54, 26); g.closePath(); g.fill();
  g.fillStyle = shade(col, .15); rr(g, -50, -12, 150, 6, 3); g.fill();
  g.fillStyle = shade(col, -.25); rr(g, 92, 14, 30, 120, 10); g.fill();
  g.restore();
}
// five-point harness over a seated figure
function straps(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = "#b08a3a"; g.lineWidth = 8; g.lineCap = "round";
  g.beginPath(); g.moveTo(-12, -118); g.lineTo(30, -16); g.moveTo(-40, -12); g.lineTo(44, -12); g.stroke(); g.fillStyle = "#c9cdd3"; rr(g, 18, -24, 22, 22, 5); g.fill(); g.lineCap = "butt"; g.restore(); }
function screenContent(m, sc, x, y, w, h, t, S) {
  m.fillStyle = "#0a1220"; m.fillRect(x, y, w, h);
  if (sc === "schedule") { text(m, "MISSION SCHEDULE · HOUSTON TIME", x + 40, y + 50, { size: 26, w: 700, align: "left", track: 3, col: CYAN });
    [["07:00", "WAKE UP"], ["08:00", "EXERCISE · 2 H"], ["10:00", "WORK · 8 H"], ["19:00", "DINNER TOGETHER"]].forEach(([a, b], i) => { const k = fadeIn(t, .4 + i * S.dur * .16); const hl = i === Math.min(3, Math.floor(t / (S.dur * .16))); if (hl) { m.fillStyle = rgba(GOLD, .12 * k); m.fillRect(x + 40, y + 98 + i * 80, w - 80, 64); }
      text(m, a, x + 60, y + 130 + i * 80, { font: F.mono, size: 40, w: 700, align: "left", col: GOLD, a: k }); text(m, b, x + 260, y + 130 + i * 80, { size: 38, w: 600, align: "left", a: k }); }); }
  if (sc === "houston") { m.fillStyle = "#16233a"; m.fillRect(x, y, w, h); for (let i = 0; i < 6; i++) { m.fillStyle = "rgba(127,216,255,.08)"; m.fillRect(x + i * 180, y + 30, 150, 90); }
    const P = A.idle(t, 7); P.smile = .05; P.brow = -.4; P.open = .3 * Math.abs(Math.sin(t * 8)) * (Math.sin(t * 1.1) > -.5 ? 1 : 0); P.armF = [.9, 1.4]; person(m, { x: x + w / 2, y: y + h * 1.35, sc: 1.4, c: CREW.houston, P, view: "front", slot: 5, light: { a: -1.5, rimA: .4, amt: .3 } });
    m.fillStyle = "rgba(200,40,30,.85)"; m.fillRect(x, y + h - 54, w, 54); text(m, "MISSION CONTROL · HOUSTON · LIVE", x + 30, y + h - 27, { size: 24, w: 700, align: "left", track: 3 }); }
  if (sc === "cancel") { const rows = [["CARGO LANDER 4", "CANCELLED"], ["CREW RETURN", "CANCELLED"], ["NEW ESTIMATE", ["3 MONTHS", "1 YEAR", "—"][Math.min(2, Math.floor(t / (S.dur * .28)))]]];
    rows.forEach(([a, b], i) => { const k = fadeIn(t, .3 + i * S.dur * .18); text(m, a, x + 50, y + 90 + i * 110, { size: 38, w: 600, align: "left", a: k }); text(m, b, x + w - 50, y + 90 + i * 110, { size: 40, w: 700, align: "right", col: RED, a: k }); }); }
  if (sc === "call") { m.fillStyle = "#2a3a50"; m.fillRect(x, y, w, h); glow(m, x + w * .7, y + h * .3, 500, "#ffd9a0", .3); const P = A.idle(t, 6); const reply = t > S.dur * .58; P.smile = reply ? 1 : .5; P.open = reply ? .4 * Math.abs(Math.sin(t * 8)) * (t < S.dur * .8 ? 1 : 0) : 0; P.look = [0, -.1];
    person(m, { x: x + w / 2, y: y + h * 1.3, sc: 1.3, c: CREW.mom, P, view: "front", slot: 5, light: { a: -1.2, rimA: .5, amt: .3 } }); if (reply) text(m, "“I love you too.”", x + w / 2, y + h - 50, { size: 40, w: 600, col: "#fff", a: fadeIn(t, S.dur * .58) }); }
  if (sc === "wedding") { m.fillStyle = lgrad(m, 0, y, 0, y + h, [[0, "#f0dcc4"], [1, "#c9a88a"]]); m.fillRect(x, y, w, h); for (let i = 0; i < 20; i++) { m.fillStyle = "rgba(255,255,255,.5)"; circle(m, x + (i * 97 % w), y + (i * 53 % (h * .5)), 6); m.fill(); }
    const tk = S.dur * .55, kiss = sstep(tk - .6, tk, t), P1 = A.idle(t, 1), P2 = A.idle(t, 2); P1.smile = 1; P2.smile = 1; P1.look = [.8, 0]; P2.look = [-.8, 0]; P1.blink = P2.blink = 0; P1.lid = P2.lid = kiss; P1.head = .1 * kiss; P2.head = .1 * kiss;
    person(m, { x: x + w * .42 + 34 * kiss, y: y + h * 1.25, sc: 1.1, c: CREW.sister, P: P1, face: 1, slot: 5, light: { a: -1.2, rimA: .4, amt: .2 } }); person(m, { x: x + w * .6 - 34 * kiss, y: y + h * 1.25, sc: 1.1, c: CREW.groom, P: P2, face: -1, slot: 6, light: { a: -1.2, rimA: .4, amt: .2 } });
    // guests in the foreground: heads, arms go up when they kiss
    const ch = sstep(tk, tk + .3, t) * (1 - sstep(tk + 1, tk + 1.8, t)); for (let i = 0; i < 9; i++) { const gx = x + 30 + i * w / 9, gy = y + h - 10 + (i % 2) * 14, j = ch * Math.abs(Math.sin(t * 8 + i)) * 10; m.fillStyle = ["#3a2a20", "#5a4030", "#2a1d15", "#6a5040"][i % 4]; m.strokeStyle = m.fillStyle; m.lineWidth = 9; m.lineCap = "round";
      if (ch > 0) { m.lineWidth = 15; m.beginPath(); m.moveTo(gx - 26, gy - 30); m.lineTo(gx - 44, gy - 30 - 56 * ch - j); m.moveTo(gx + 26, gy - 30); m.lineTo(gx + 44, gy - 30 - 56 * ch - j); m.stroke(); circle(m, gx - 44, gy - 34 - 56 * ch - j, 11); m.fill(); circle(m, gx + 44, gy - 34 - 56 * ch - j, 11); m.fill(); } circle(m, gx, gy - 50 - j * .3, 26); m.fill(); rr(m, gx - 38, gy - 30, 76, 60, 24); m.fill(); m.lineCap = "butt"; }
    if (ch > 0) for (let i = 0; i < 24; i++) { const a = fract(t * .4 + i / 24); m.fillStyle = ["#ffcf5a", "#ff8a8a", "#ffffff", "#9fe0ff"][i % 4]; m.save(); m.translate(x + (i * 131 % w), y + h * a); m.rotate(t * 3 + i); m.globalAlpha = ch * (1 - a); m.fillRect(-5, -3, 10, 6); m.restore(); } }
}
function roomProps(g, i, x, y, w, h, t) {
  const fy = y + h - 70, s = .55, L = { a: -Math.PI / 2 - .3, rim: "#ffd7a0", rimA: .7, amt: .4 };
  if (i === 0) { for (let c = 0; c < 2; c++) for (let k = 0; k < 2; k++) { const bx = x + 40 + c * (w / 2 - 20), bw = w / 2 - 60, by = y + 220 + k * 160; g.fillStyle = "#2b3346"; rr(g, bx, by, bw, 24, 8); g.fill(); g.fillStyle = "#8f9bb0"; rr(g, bx + 8, by - 16, bw - 16, 20, 9); g.fill(); g.fillStyle = ["#3f5a8a", "#8a4a5a", "#3c5a45", "#6a5a8a"][c * 2 + k]; rr(g, bx + bw * .35, by - 20, bw * .6, 16, 8); g.fill();
      g.fillStyle = rgba("#2a4a7a", .9); g.fillRect(bx + bw - 30, by - 130, 26, 130); } lyingTiny(g, x + 40 + w / 2 - 20 + (w / 2 - 60) - 20, y + 220 - 26, s * .75, CREW.sam, L, t); }
  if (i === 1) { table(g, x + w / 2, fy - 130, 300); mug(g, x + w / 2 - 60, fy - 130, 1, "#e9e4da", 1, t); tray(g, x + w / 2 + 30, fy - 128, .8); [["cmdr", -1], ["you", 1]].forEach(([k, f], j) => { chair(g, x + w / 2 + (j ? 170 : -170) - f * 18, fy - 40, s * 1.6, f); person(g, { x: x + w / 2 + (j ? 170 : -170), y: fy - 40, sc: s * 1.6, c: CREW[k], P: Object.assign(A.sit(t + j, j), { armF: [1.1, .9], look: [.6, 0], smile: .5, open: j ? .2 * Math.abs(Math.sin(t * 5)) : 0 }), face: f, slot: j, light: L, shadow: false }); }); }
  if (i === 2) { g.fillStyle = "#a9b8c6"; rr(g, x + 60, fy - 110, 260, 36, 16); g.fill(); g.fillStyle = "#6d7d8c"; g.fillRect(x + 80, fy - 74, 14, 74); g.fillRect(x + 290, fy - 74, 14, 74); g.fillStyle = "#2fb3a8"; rr(g, x + w - 130, y + 110, 56, 56, 8); g.fill(); g.fillStyle = "#e9f6ff"; g.fillRect(x + w - 108, y + 120, 12, 36); g.fillRect(x + w - 120, y + 132, 36, 12); person(g, { x: x + w * .74, y: fy, sc: s * 1.6, c: CREW.doc, P: Object.assign(A.idle(t, 3), { armF: [1.3, .6], smile: .4 }), face: -1, light: L }); }
  if (i === 3) { g.fillStyle = "#2b3346"; rr(g, x + 50, fy - 230, 210, 210, 12); g.fill(); g.fillStyle = "#0b0e16"; rr(g, x + 66, fy - 214, 178, 160, 8); g.fill(); g.fillStyle = "#ff8a3d"; g.fillRect(x + 135, fy - 80 - Math.floor(t * 4) % 10 * 4, 40, 20 + Math.floor(t * 4) % 10 * 4); glow(g, x + 155, fy - 100, 60, "#ffb35a", .6); person(g, { x: x + w * .72, y: fy, sc: s * 1.6, c: CREW.kenji, P: Object.assign(A.idle(t, 2), { armF: [1.5, .5], look: [.6, .3] }), face: -1, light: L }); }
  if (i === 4) { for (let r = 0; r < 2; r++) { const yy = y + 220 + r * 160; g.fillStyle = "#b9c0cc"; g.fillRect(x + 30, yy, w - 60, 10); g.fillStyle = "rgba(255,120,230,.9)"; g.fillRect(x + 30, yy - 120, w - 60, 8); for (let k = 0; k < 6; k++) plant(g, x + 70 + k * 80, yy - 2, .7, .9, "#4fae4a", t + k); } person(g, { x: x + w * .5, y: fy, sc: s * 1.6, c: CREW.priya, P: Object.assign(A.idle(t, 5), { smile: .6, look: [.4, -.2] }), light: Object.assign({}, L, { rim: "#ff9be8" }) }); }
}
function suitRack(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = "#8d97a8"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 20); g.stroke();
  g.fillStyle = "#c9ced6"; rr(g, -50, 80, 100, 120, 18); g.fill(); g.fillStyle = lgrad(g, -60, 0, 60, 0, [[0, "#e4e7eb"], [1, "#a9afb8"]]); rr(g, -56, 70, 112, 170, 30); g.fill();
  for (const sd of [-1, 1]) { rr(g, sd * 56 - 16, 84, 32, 150, 16); g.fill(); rr(g, sd * 24 - 18, 230, 36, 170, 16); g.fill(); g.fillStyle = "#cfd4db"; rr(g, sd * 24 - 22, 390, 44, 24, 10); g.fill(); g.fillStyle = lgrad(g, -60, 0, 60, 0, [[0, "#e4e7eb"], [1, "#a9afb8"]]); }
  g.fillStyle = "#e9edf2"; circle(g, 0, 36, 42); g.fill(); g.fillStyle = lgrad(g, -30, 10, 30, 60, [[0, "#ffe6a6"], [.5, "#d99a2b"], [1, "#3a2208"]]); circle(g, 0, 38, 32); g.fill();
  g.fillStyle = "rgba(110,95,80,.45)"; for (let i = 0; i < 12; i++) { circle(g, -40 + (i * 29) % 80, 260 + (i * 47) % 140, 4 + (i % 3) * 2); g.fill(); }
  g.fillStyle = "#e0412f"; g.fillRect(-56, 150, 112, 8); g.restore(); }
function lyingTiny(g, x, y, sc, c, L, t) { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); person(g, { x: 0, y: 0, sc, c, P: pose({ blink: 1, lid: 1, armF: [.3, .4] }), light: L, shadow: false, slot: 7 }); g.restore(); }
