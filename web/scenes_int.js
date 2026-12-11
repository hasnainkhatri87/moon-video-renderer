// interior + character scenes: training, capsule, airlock, base rooms, greenhouse, clinic, quake, party, return home
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, shade, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, rng, fbm1, noise1, fract } from "./core.js";
import { PAL, starfield, spaceBg, text, F, moduleInterior, lightCone, table, mug, tray, plant, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, pose, A, CREW, chair } from "./rig.js";
import { infoBg } from "./scenes_info.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a", GREEN = "#6be38a", PINK = "#ff5fd2";
const fadeIn = (t, t0, d = .5) => sstep(t0, t0 + d, t);
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z, r: (a.r || 0) + b.r });
const LI = { a: -Math.PI / 2 - .4, rim: "#ffd7a0", rimA: .8, amt: .42, shadow: "#0d1226", cel: .3 };
const LCOOL = { a: -Math.PI / 2 - .3, rim: "#9fc8ff", rimA: .8, amt: .5, shadow: "#060a18", cel: .3 };
const withBeard = (k, b) => Object.assign({}, CREW[k], { beard: Math.max(CREW[k].beard || 0, b) });

function interior(S, o = {}) {
  S.layer(2.2, g => { moduleInterior(g, { t: S.t, win: o.win, planets: S.planets, drawPlanet, key: o.key || "int", warm: o.warm }); if (o.dim) { g.fillStyle = `rgba(2,4,10,${o.dim})`; g.fillRect(-W, -H, W * 3, H * 3); } if (o.back) o.back(g); });
  if (o.cone !== false) S.layer(1.6, g => { const x = o.lx ?? W * .5; lightCone(g, x, 30, 240, 1000, H * .9, o.lc || "#ffd9a0", o.la ?? .1, S.t, 50); glow(g, x, 40, 280, o.lc || "#ffe2b0", .45 * (o.la ?? .1) / .1); });
}
function hud(g, t, a, l1, l2, col = GOLD) { const k = fadeIn(t, a); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = "rgba(5,8,16,.6)"; rr(g, 90, H - 190, 680, 110, 14); g.fill(); g.fillStyle = col; g.fillRect(90, H - 190, 6, 110);
  text(g, l1, 120, H - 155, { size: 22, w: 400, align: "left", track: 5, col: "rgba(255,255,255,.75)" }); text(g, l2, 120, H - 113, { size: 40, w: 700, align: "left", col: "#fff" }); g.restore(); }
function monitor(g, x, y, w, h, fn, glowCol = "#7fb8ff") {
  g.fillStyle = "#0a0d14"; rr(g, x - 14, y - 14, w + 28, h + 28, 16); g.fill(); g.strokeStyle = "#3a4152"; g.lineWidth = 3; g.stroke();
  g.save(); rr(g, x, y, w, h, 6); g.clip(); fn(g, x, y, w, h); g.fillStyle = "rgba(255,255,255,.03)"; for (let yy = y; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1); g.restore();
  glow(g, x + w / 2, y + h / 2, Math.max(w, h) * .9, glowCol, .18);
}
function bubble(g, x, y, s, a = 1, w = 0) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `600 34px ${F.display}`; const tw = w || g.measureText(s).width + 70;
  g.fillStyle = "rgba(250,248,240,.96)"; rr(g, x - tw / 2, y - 44, tw, 80, 40); g.fill(); g.beginPath(); g.moveTo(x - 20, y + 30); g.lineTo(x - 40, y + 70); g.lineTo(x + 6, y + 34); g.fill();
  text(g, s, x, y - 4, { size: 34, w: 600, col: "#1b2030" }); g.restore(); }
// lying figure (rotated rig)
function lying(g, x, y, sc, c, P, o = {}) { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); person(g, Object.assign({ x: 0, y: 0, sc, c, P, shadow: false, light: LI }, o)); g.restore(); }
function bunkBed(g, x, y, w, col = "#2b3346") { g.fillStyle = shade(col, -.25); rr(g, x - w / 2, y, w, 40, 10); g.fill(); g.fillStyle = "#cfd6e2"; rr(g, x - w / 2 + 10, y - 22, w - 20, 26, 12); g.fill(); g.fillStyle = col; rr(g, x - w / 2 - 10, y - 140, 20, 190, 8); g.fill(); rr(g, x + w / 2 - 10, y - 80, 20, 130, 8); g.fill(); }

export const INT = {
  training: {
    grade: { bloom: .7, vig: .65 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "pool";
      if (mode === "pool") { S.cam = camAt("driftR", p);
        S.layer(3, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * 2, [[0, "#3fb6d8"], [.5, "#0d5a86"], [1, "#03213a"]]); g.fillRect(-W, -H, W * 3, H * 3);
          g.globalCompositeOperation = "lighter"; for (let i = 0; i < 14; i++) { const x = i * 170 - 100 + Math.sin(t * .4 + i) * 40; g.fillStyle = lgrad(g, 0, -100, 0, H, [[0, "rgba(180,240,255,.16)"], [1, "rgba(180,240,255,0)"]]); g.beginPath(); g.moveTo(x, -100); g.lineTo(x + 60, -100); g.lineTo(x + 200, H); g.lineTo(x + 120, H); g.fill(); } g.globalCompositeOperation = "source-over";
          g.fillStyle = "#0b3350"; g.fillRect(-W, H * .86, W * 3, H); for (let i = -10; i < 30; i++) { g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(i * 120, H * .86, 4, H); }
          g.fillStyle = "#6f8aa0"; rr(g, W * .62, H * .48, 420, 30, 6); g.fill(); g.fillRect(W * .62 + 20, H * .48, 14, H * .4); g.fillRect(W * .62 + 380, H * .48, 14, H * .4); });
        S.layer(1.4, g => { const y = H * .62 + Math.sin(t * .8) * 18; g.save(); g.translate(W * .45, y); g.rotate(Math.sin(t * .5) * .05); person(g, { x: 0, y: 0, sc: .8, c: CREW.you, P: mixFloat(t), suit: true, light: { a: -Math.PI / 2, rim: "#bff0ff", rimA: .9, amt: .5, tint: "#2aa0d0", tintA: .2 }, shadow: false }); g.restore();
          for (let i = 0; i < 40; i++) { const k = fract(t * .2 + i * .07), x = W * .45 + Math.sin(i * 3 + t) * 30 + (i % 5) * 8, yy = y - 300 - k * 700; g.strokeStyle = `rgba(220,250,255,${.6 * (1 - k)})`; g.lineWidth = 2; circle(g, x, yy, 3 + (i % 4) * 2); g.stroke(); } });
        S.screen(g => hud(g, t, .5, "HOUSTON · GIANT POOL", "PRACTISING MOONWALKS", CYAN)); return; }
      if (mode === "tools") { S.cam = camAt("push", p);
        S.layer(2, g => { infoBg(g, t); text(g, "YOU ALSO LEARN TO…", W / 2, H * .17, { size: 42, w: 700, track: 6, a: fadeIn(t, .2) });
          const items = [["FIX A TOILET", "🔧"], ["PULL A TOOTH", "🦷"], ["CUT HAIR", "✂️"]];
          items.forEach(([lab, ic], i) => { const k = E.outBack(clamp((t - .5 - i * .6) / .5)); if (k <= 0) return; const x = W * (.25 + i * .25), y = H * .55;
            g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "rgba(14,24,44,.92)"; rr(g, -180, -170, 360, 340, 34); g.fill(); g.strokeStyle = rgba(CYAN, .5); g.lineWidth = 2.5; g.stroke();
            g.font = "120px 'Segoe UI Emoji'"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ic, 0, -30); text(g, lab, 0, 110, { size: 30, w: 700, track: 3 }); g.restore(); }); });
        return; }
      // cave
      S.cam = camAt("push", p);
      S.layer(3, g => { g.fillStyle = "#050404"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .7, 700, "#ffb050", .35 + .05 * Math.sin(t * 9));
        g.fillStyle = "#1a1512"; g.beginPath(); g.moveTo(-W, -H); g.lineTo(W * 2, -H); g.lineTo(W * 2, H * .3); for (let x = W * 2; x > -W; x -= 90) g.lineTo(x, H * .22 + Math.abs(fbm1(x * .004)) * 200); g.fill();
        g.fillStyle = "#211a15"; g.fillRect(-W, H * .82, W * 3, H); });
      S.layer(1.2, g => { g.fillStyle = "#ffcf8a"; rr(g, W * .5 - 20, H * .8, 40, 34, 8); g.fill(); glow(g, W * .5, H * .8, 120, "#ffcf8a", .9);
        const ks = ["cmdr", "kenji", "you", "amara", "tomas", "doc"]; ks.forEach((k, i) => { const x = W * (.2 + i * .12) + (i > 2 ? 60 : -60), f = i > 2 ? -1 : 1, P = A.sit(t + i, i); P.look = [.4, .3];
          person(g, { x, y: H * .84, sc: .62, c: CREW[k], P, face: f, slot: i % 2, light: { a: f > 0 ? 0 : Math.PI, rim: "#ffb050", rimA: 1, amt: .7, shadow: "#050302", cel: .4 }, shadow: false }); }); });
      S.screen(g => { hud(g, t, .5, "A WEEK IN A CAVE", "WHO CRACKS FIRST?", RED); });
    },
  },
  capsuleIn: {
    grade: { bloom: .6, temp: .05, con: 1.08, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, shakeK = sh.shake ? 1 : 0; S.cam = camAt("push", p); if (shakeK) S.cam = add(S.cam, shake(t, 14, 4));
      S.layer(3, g => { g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#2a3140"], [1, "#11151e"]]); g.fillRect(-W, -H, W * 3, H * 3);
        for (let i = 0; i < 9; i++) { g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .5, -200); g.lineTo(-200 + i * 300, H + 100); g.stroke(); }
        // window
        const wx = W * .76, wy = H * .3; g.save(); circle(g, wx, wy, 130); g.clip(); spaceBg(g, "#02040a"); starfield(g, 141, 300, 400, 400, .8);
        if (sh.shake) { g.fillStyle = lgrad(g, 0, wy - 130, 0, wy + 130, [[0, "#0b1430"], [1, "#4a7ac0"]]); g.fillRect(wx - 130, wy - 130, 260, 260); } else drawPlanet(g, S.planets, wx + 40, wy + 60, 110, { rot: 2.3 + t * .02, tilt: .4, sun: [-.6, .2, .8], cloudRot: t * .01 }); g.restore();
        g.strokeStyle = "#8d97a8"; g.lineWidth = 18; circle(g, wx, wy, 140); g.stroke();
        // control panel
        g.fillStyle = "#151a24"; rr(g, W * .08, H * .12, W * .5, H * .26, 20); g.fill(); for (let i = 0; i < 3; i++) monitorSmall(g, W * .1 + i * 300, H * .15, t + i);
        g.fillStyle = "#0e121a"; g.fillRect(-W, H * .9, W * 3, H); });
      S.layer(1.3, g => {
        const L = { a: -.4, rim: "#bcd8ff", rimA: .7, amt: .45, shadow: "#0a0e1c" };
        [["cmdr", W * .26], ["you", W * .54]].forEach(([k, x], i) => {
          g.fillStyle = "#3a4256"; rr(g, x - 120, H * .4, 90, 420, 30); g.fill(); g.fillStyle = "#2b3346"; rr(g, x - 95, H * .86, 300, 60, 24); g.fill();
          const P = A.sit(t + i * 2, i); P.armF = [1.0, .9]; P.armB = [.9, 1.0]; P.look = [.5, -.1];
          if (sh.shake) { P.smile = -.3; P.brow = -.8; P.open = .2; P.head = -.15; P.armF = [.8, .3]; P.armB = [.7, .3]; }
          if (sh.calm || sh.pencil) { P.smile = .6; P.look = [.2, -.6]; P.head = -.1; P.armF = [1.4 + Math.sin(t * .6) * .1, .5]; P.armB = [1.2, .6]; }
          if (sh.tortilla && k === "you") { P.armF = [1.5, 1.4]; P.smile = .5; P.open = .3 * Math.abs(Math.sin(t * 3)); }
          if (sh.crumbs) { P.brow = -.5; P.smile = -.2; P.look = [.4, -.4]; }
          person(g, { x, y: H * .87, sc: 1.25, c: CREW[k], P, slot: i, light: L, shadow: false, prop: sh.tortilla && k === "you" ? (g2, hx, hy) => { g2.fillStyle = "#e8c98a"; ell(g2, hx + 18, hy - 10, 40, 34, .4); g2.fill(); g2.fillStyle = "rgba(160,110,50,.6)"; for (let j = 0; j < 7; j++) { circle(g2, hx + 4 + (j * 13) % 36, hy - 26 + (j * 7) % 30, 3); g2.fill(); } } : null });
        });
        if (sh.pencil) { const k = E.out2(inv(.4, 3, t)), x = W * .62 + Math.sin(t) * 30, y = lerp(H * .74, H * .4, k); g.save(); g.translate(x, y); g.rotate(t * .7); g.fillStyle = "#ffcf3a"; g.fillRect(-60, -7, 110, 14); g.fillStyle = "#f2c9a0"; g.beginPath(); g.moveTo(50, -7); g.lineTo(72, 0); g.lineTo(50, 7); g.fill(); g.fillStyle = "#e88a9a"; g.fillRect(-72, -7, 14, 14); g.restore(); }
        if (sh.crumbs || sh.calm) { const R = rng(8); for (let i = 0; i < (sh.crumbs ? 70 : 6); i++) { const x = R() * W, y = R() * H * .8 + Math.sin(t * (.3 + R()) + i) * 30, s = sh.crumbs ? 3 + R() * 5 : 8; g.fillStyle = sh.crumbs ? "#c9a36a" : ["#ffcf5a", "#e0412f", "#7fd8ff"][i % 3]; g.save(); g.translate(x + t * 10 * (R() - .5), y); g.rotate(t * R()); g.fillRect(-s / 2, -s / 2, s, s * .7); g.restore(); } }
      });
      S.screen(g => {
        if (sh.shake) { const gF = lerp(1, 3, E.in2(clamp(t / (S.dur * .8)))); hud(g, t, .2, "LAUNCH", gF.toFixed(1) + " × YOUR WEIGHT", RED); }
        if (sh.pencil) hud(g, t, 2, "TEN MINUTES LATER", "ZERO GRAVITY", CYAN);
        if (sh.tortilla) hud(g, t, .5, "4 PEOPLE · A MINIVAN-SIZED CAPSULE", "TORTILLAS, NOT BREAD");
        if (sh.crumbs) { const it = ["EYES", "AIR FILTERS", "ELECTRONICS"]; it.forEach((s, i) => { const k = fadeIn(t, .5 + i * .5); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(60,10,10,.7)"; rr(g, W - 560, 520 + i * 100, 460, 76, 12); g.fill(); g.fillStyle = RED; g.fillRect(W - 560, 520 + i * 100, 6, 76); text(g, "CRUMBS IN THE " + s, W - 530, 558 + i * 100, { size: 26, w: 700, align: "left" }); g.restore(); }); }
      });
    },
  },
  thumbPOV: {
    grade: { bloom: .8, vig: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1 }, to: { z: 1.06 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 151, 1500, W * 1.6, H * 1.6, .8); });
      S.layer(12, g => drawPlanet(g, S.planets, W * .55, H * .42, 70, { rot: 2.8 + t * .03, tilt: .4, sun: [-.6, .2, .8], cloudRot: t * .01, lights: 1 }));
      S.layer(1, g => { const k = E.io3(inv(.8, 3.2, t)), x = lerp(W * .9, W * .575, k), y = lerp(H * 1.1, H * .6, k);
        g.save(); g.translate(x, y); g.rotate(.15);
        g.fillStyle = "#2d3d5c"; rr(g, -40, 180, 260, 700, 80); g.fill();
        g.fillStyle = "#d9a07a"; rr(g, -10, 40, 230, 210, 70); g.fill();
        g.fillStyle = "#e2b088"; rr(g, -18, -200, 96, 290, 48); g.fill(); g.fillStyle = "#f0c8a8"; ell(g, 30, -150, 30, 38); g.fill(); g.fillStyle = "rgba(255,255,255,.2)"; ell(g, 14, -100, 12, 60); g.fill();
        g.strokeStyle = "rgba(120,70,50,.45)"; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(80, 90 + i * 50); g.lineTo(200, 90 + i * 50); g.stroke(); } g.restore(); }, { blur: 3 });
      S.screen(g => hud(g, t, .5, "THE WHOLE EARTH", "BEHIND YOUR THUMB", CYAN));
    },
  },
  suitUp: {
    grade: { bloom: .6, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, worn = sh.mode === "worn"; S.cam = camAt("push", p);
      S.layer(2, g => { infoBg(g, t);
        person(g, { x: W * .5, y: H * .94, sc: 1.55, c: CREW.you, P: A.idle(t), suit: true, view: "front", visor: worn ? .4 : 1, light: { a: -Math.PI / 2 - .4, rim: CYAN, rimA: .7, amt: .3 } });
        if (!worn) { const k = E.io2(inv(1.4, 3.2, t)); g.save(); g.globalAlpha = .9 * k; g.strokeStyle = "#4db8ff"; g.lineWidth = 4; for (let i = 0; i < 9; i++) { g.beginPath(); for (let y = 0; y < 300; y += 10) { const xx = W * .5 - 80 + i * 20 + Math.sin(y * .05 + i + t * 2) * 8; y ? g.lineTo(xx, H * .4 + y) : g.moveTo(xx, H * .4 + y); } g.stroke(); } g.restore();
          callout(g, W * .47, H * .55, W * .42, H * .4, "COOLING WATER TUBES", "IN YOUR UNDERWEAR", fadeIn(t, 1.6), CYAN);
          callout(g, W * .56, H * .3, W * .72, H * .2, "ON EARTH IT WEIGHS", "100+ KG", fadeIn(t, .5));
          callout(g, W * .6, H * .8, W * .72, H * .72, "TO PUT ON", "40 MIN", fadeIn(t, 2.6)); }
        else { const R = rng(3); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,80,70,${.4 * R()})`; circle(g, W * .5 + (R() - .5) * 260, H * .45 + R() * 420, 4 + R() * 12); g.fill(); }
          callout(g, W * .44, H * .72, W * .4, H * .58, "GLOVE SEAMS", "WEARING THROUGH", fadeIn(t, .5), RED); callout(g, W * .5, H * .2, W * .7, H * .2, "VISOR", "SCRATCHED", fadeIn(t, 1.2), RED); }
        text(g, worn ? "APOLLO SUITS LASTED 3 DAYS" : "A TINY SPACESHIP", W / 2, 110, { size: 44, w: 700, track: 6, a: fadeIn(t, .2) }); });
    },
  },
  airlock: {
    grade: { bloom: .55, temp: -.05, con: 1.1, vig: .72 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "helmetOff"; S.cam = camAt(mode === "scratch" ? "pushBig" : "push", p);
      if (mode === "scratch") { S.layer(2, g => { g.fillStyle = "#0d1018"; g.fillRect(-W, -H, W * 3, H * 3); const cx = W / 2, cy = H / 2;
          g.save(); circle(g, cx, cy, 420); g.clip(); g.fillStyle = lgrad(g, cx - 400, cy - 400, cx + 400, cy + 400, [[0, "#ffe6a6"], [.45, "#d99a2b"], [1, "#2a1606"]]); g.fillRect(0, 0, W, H);
          const k = E.io2(inv(.3, 3.2, t)), R = rng(9); g.strokeStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 90 * k; i++) { const x = cx + (R() - .5) * 760, y = cy + (R() - .5) * 760, a = R() * TAU, l = 10 + R() * 80; g.lineWidth = .5 + R() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.restore();
          g.strokeStyle = "#e9edf2"; g.lineWidth = 40; circle(g, cx, cy, 440); g.stroke(); });
        S.screen(g => hud(g, t, .6, "MOON DUST", "SCRATCHES VISORS", RED)); return; }
      interior(S, { key: "airlock", lx: W * .5, lc: "#dfe9ff", la: .09, back: g => { g.fillStyle = "#2a303c"; circle(g, W * .82, H * .5, 190); g.fill(); g.strokeStyle = "#8d97a8"; g.lineWidth = 16; circle(g, W * .82, H * .5, 190); g.stroke(); g.fillStyle = "#151a24"; circle(g, W * .82, H * .5, 140); g.fill(); g.strokeStyle = "#ffcf3a"; g.lineWidth = 10; g.setLineDash([24, 18]); circle(g, W * .82, H * .5, 205); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#5b6475"; g.fillRect(W * .04, H * .2, W * .3, 12); for (let i = 0; i < 3; i++) suitRack(g, W * (.08 + i * .1), H * .22, .9); } });
      S.layer(1.1, g => {
        const L = { a: -Math.PI / 2 - .3, rim: "#dfe9ff", rimA: .8, amt: .45, shadow: "#0a0e1c", cel: .3 };
        if (mode === "helmetOff") { const k = E.out3(inv(.3, 1.4, t)), P = A.idle(t); P.armF = [lerp(2.4, 1.2, k), lerp(.9, .5, k)]; P.smile = -.3; P.brow = -.9; P.look = [.4, 0]; P.open = .2 * fadeIn(t, 1.6);
          person(g, { x: W * .5, y: H * 1.02, sc: 1.15, c: CREW.you, P, suit: true, visor: 0, light: L, prop: (g2, hx, hy) => { g2.save(); g2.translate(hx + 30, hy - 10); g2.strokeStyle = "#e9edf2"; g2.lineWidth = 9; circle(g2, 0, 0, 56); g2.stroke(); g2.fillStyle = "rgba(217,154,43,.85)"; circle(g2, 0, 0, 48); g2.fill(); g2.restore(); } });
          if (k >= 1 || t > 1) { const R = rng(4); for (let i = 0; i < 50; i++) { const a = fract(t * .25 + R()), x = W * .5 + (R() - .5) * 600 + Math.sin(t + i) * 40, y = H * .55 - a * 400; g.fillStyle = `rgba(150,145,140,${.25 * Math.sin(a * Math.PI)})`; circle(g, x, y, 12 + a * 40); g.fill(); } } }
        if (mode === "clean") { const P = A.idle(t); P.armF = [1.4 + Math.sin(t * 7) * .25, .7]; P.look = [.3, .6]; P.head = .15; person(g, { x: W * .45, y: H * .98, sc: 1.05, c: CREW.you, P, suit: true, visor: 0, light: L, prop: (g2, hx, hy) => { g2.fillStyle = "#6b4a2a"; g2.fillRect(hx - 6, hy - 4, 60, 16); g2.fillStyle = "#d9c08a"; g2.fillRect(hx + 50, hy - 10, 30, 28); } });
          const R = rng(2); for (let i = 0; i < 60; i++) { const a = fract(t * .5 + R()), x = W * .52 + (R() - .3) * 300 * a, y = H * .62 + (R() - .5) * 200 * a; g.fillStyle = `rgba(170,160,150,${.5 * (1 - a)})`; g.fillRect(x, y, 3, 3); }
          g.strokeStyle = "#3a3f4a"; g.lineWidth = 16; g.beginPath(); g.moveTo(W * .7, H * .62); g.bezierCurveTo(W * .8, H * .9, W * .95, H * .7, W * 1.05, H * .9); g.stroke(); }
        if (mode === "suitOn") { const P = A.idle(t); P.armF = [2.6, .2]; P.armB = [2.5, .2]; P.smile = .1; P.brow = -.3; person(g, { x: W * .45, y: H * .98, sc: 1.0, c: CREW.you, P, suit: true, visor: 0, view: "front", light: L, slot: 0 });
          const P2 = A.idle(t, 3); P2.armF = [1.5, .6]; person(g, { x: W * .66, y: H * .98, sc: .98, c: CREW.kenji, P: P2, face: -1, light: L, slot: 1 }); }
      });
      S.screen(g => { if (mode === "helmetOff") hud(g, t, 1.2, "THE AIRLOCK SMELLS LIKE", "SPENT GUNPOWDER", "#ff8a3d"); if (mode === "clean") hud(g, t, .5, "AFTER EVERY WALK", "30 MIN OF CLEANING", CYAN); if (mode === "suitOn") { const m = Math.floor(lerp(0, 40, p)); hud(g, t, .3, "SUITING UP", m + " / 40 MIN"); } });
    },
  },
  dollhouse: {
    grade: { bloom: .7, temp: .1, con: 1.08, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { x: -560, z: 1.32, y: 30 }, to: { x: 560, z: 1.32, y: 30 } }, p, E.io2);
      if (p > .85) S.cam = camAt({ from: { x: 560, z: 1.32, y: 30 }, to: { x: 0, z: 1, y: 0 } }, inv(.85, 1, p), E.io3);
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 161, 1100, W * 1.6, H * 1.6, .55); });
      S.layer(1, g => {
        g.fillStyle = "#5b5853"; g.beginPath(); g.moveTo(-W, H * .2); g.bezierCurveTo(W * .1, H * .05, W * .9, H * .05, W * 2, H * .2); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
        g.fillStyle = "rgba(255,240,215,.25)"; g.beginPath(); g.moveTo(-W, H * .2); g.bezierCurveTo(W * .1, H * .05, W * .9, H * .05, W * 2, H * .2); g.lineTo(W * 2, H * .23); g.bezierCurveTo(W * .9, H * .09, W * .1, H * .09, -W, H * .23); g.fill();
        const rooms = [["BUNKS", "#7fb8ff"], ["GALLEY", "#ffb867"], ["CLINIC", "#bfe8ff"], ["WORKSHOP", "#ffcf5a"], ["GREENHOUSE", PINK]];
        const rw = 560, x0 = W / 2 - rw * 2.5 - 40;
        rooms.forEach(([name, col], i) => { const x = x0 + i * (rw + 20), y = H * .32, h = H * .56;
          g.fillStyle = "#e9edf2"; rr(g, x - 16, y - 16, rw + 32, h + 32, 120); g.fill(); g.fillStyle = col === PINK ? "#2a1430" : "#1a2130"; rr(g, x, y, rw, h, 104); g.fill();
          g.save(); rr(g, x, y, rw, h, 104); g.clip(); glow(g, x + rw / 2, y + 40, rw, col, .35); g.fillStyle = "#121620"; g.fillRect(x, y + h - 70, rw, 70);
          roomProps(g, i, x, y, rw, h, t); g.restore();
          if (i < 4) { g.fillStyle = "#9a958d"; rr(g, x + rw + 4, y + h * .45, 32, 120, 10); g.fill(); }
          const k = fadeIn(S.t, .3 + i * .9); text(g, name, x + rw / 2, y - 56, { size: 34, w: 700, track: 6, a: k, col: "#fff", glow: rgba(col, .6) }); });
      });
    },
  },
  greenhouse: {
    grade: { bloom: .9, temp: .05, con: 1.06, sat: 1.12, vig: .62, tint: .08 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "intro", close = mode === "brush" || mode === "toothbrush";
      const grow = sh.grow === "time" ? lerp(.15, 1, E.io2(p)) : (sh.grow ?? .8), dark = mode === "dark" ? E.io2(inv(.5, 2.5, t)) : 0;
      S.cam = camAt(close ? "pushBig" : mode === "pilot" ? "pull" : "driftR", p);
      if (close) { S.layer(2, g => { g.fillStyle = "#1a0a1c"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .2, 1000, PINK, .45);
          for (let i = 0; i < 9; i++) { g.save(); g.translate(W * (.1 + i * .1), H * 1.1); g.rotate(Math.sin(i) * .3); g.fillStyle = shade("#4fae4a", (i % 3 - 1) * .15); ell(g, 0, -300, 70, 300); g.fill(); g.restore(); } }, { blur: 6 });
        S.layer(1.1, g => { const cx = W * .45, cy = H * .5; g.strokeStyle = "#4a8a3a"; g.lineWidth = 14; g.beginPath(); g.moveTo(cx - 400, cy + 400); g.quadraticCurveTo(cx - 100, cy + 200, cx, cy); g.stroke();
          for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; g.fillStyle = "#ffd93a"; g.save(); g.translate(cx, cy); g.rotate(a); ell(g, 0, -70, 34, 70); g.fill(); g.restore(); } g.fillStyle = "#ff9a1f"; circle(g, cx, cy, 34); g.fill();
          const vib = mode === "toothbrush" ? Math.sin(t * 90) * 4 : 0, bx = cx + 40 + vib + Math.sin(t * 2) * 20, by = cy - 30;
          if (mode === "toothbrush") { g.save(); g.translate(bx, by); g.rotate(-.7); g.fillStyle = "#f2f4f8"; rr(g, 0, -30, 520, 60, 28); g.fill(); g.fillStyle = "#4db8ff"; rr(g, 120, -20, 40, 40, 10); g.fill(); g.fillStyle = "#cfd6e2"; rr(g, -30, -20, 50, 40, 10); g.fill(); g.restore();
            const R = rng(3); for (let i = 0; i < 80; i++) { const a = fract(t * .8 + R()), ang = R() * TAU; g.fillStyle = `rgba(255,220,60,${1 - a})`; circle(g, cx + Math.cos(ang) * a * 260, cy + Math.sin(ang) * a * 200 + a * 60, 3); g.fill(); } }
          else { g.save(); g.translate(bx, by); g.rotate(-.6 + Math.sin(t * 3) * .1); g.fillStyle = "#a0602a"; rr(g, 20, -10, 520, 20, 8); g.fill(); g.fillStyle = "#c9cdd3"; g.fillRect(0, -12, 30, 24); g.fillStyle = "#2a1a10"; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(-50, 0, 0, 10); g.fill(); g.restore(); } });
        S.screen(g => hud(g, t, .4, mode === "toothbrush" ? "BUZZ LIKE A BUMBLEBEE" : "NO BEES ON THE MOON", mode === "toothbrush" ? "ELECTRIC TOOTHBRUSH" : "POLLINATE BY HAND", GOLD)); return; }
      S.layer(2.2, g => { g.fillStyle = "#1a0f22"; g.fillRect(-W, -H, W * 3, H * 3);
        for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(255,180,240,.06)"; g.lineWidth = 50; g.beginPath(); g.moveTo(i * 200 - 200, -100); g.quadraticCurveTo(i * 200 - 100, H / 2, i * 200 - 200, H + 100); g.stroke(); }
        g.fillStyle = "#120a16"; g.fillRect(-W, H * .86, W * 3, H); });
      S.layer(1.4, g => { const lights = 1 - dark * .85;
        for (let r = 0; r < 3; r++) { const y = H * (.32 + r * .24);
          g.fillStyle = "#e9edf2"; g.fillRect(-200, y, W + 400, 16); g.fillStyle = `rgba(255,120,230,${.9 * lights})`; g.fillRect(-200, y - 150, W + 400, 10); g.fillStyle = `rgba(120,160,255,${.7 * lights})`; for (let x = -200; x < W + 200; x += 40) g.fillRect(x, y - 150, 18, 10);
          g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, y - 140, 0, y, [[0, `rgba(255,95,210,${.22 * lights})`], [1, "rgba(255,95,210,0)"]]); g.fillRect(-200, y - 140, W + 400, 140); g.globalCompositeOperation = "source-over";
          for (let k = 0; k < 18; k++) { const x = -100 + k * 120 + (r % 2) * 60, kind = (k + r) % 4, gk = clamp(grow * (1.1 - ((k * 7 + r * 3) % 5) * .05));
            if (kind === 3 && (mode === "tomato" || mode === "beard" || mode === "pilot" || grow > .85)) { plant(g, x, y - 4, .9, gk, "#3f9a45", t); if (gk > .6) for (let j = 0; j < 4; j++) { g.fillStyle = mode === "tomato" || grow > .95 ? "#e0412f" : "#8fbf4a"; circle(g, x - 20 + j * 13, y - 40 - (j % 2) * 18, 9); g.fill(); } }
            else plant(g, x, y - 4, .9 + (kind === 1) * .2, gk, kind === 2 ? "#c9b45a" : kind === 1 ? "#7ccf5a" : "#4fae4a", t + k); } }
        if (dark) { g.fillStyle = `rgba(2,3,10,${dark * .55})`; g.fillRect(-W, -H, W * 3, H * 3); } });
      S.layer(1.05, g => {
        const L = { a: -Math.PI / 2 - .3, rim: "#ff9be8", rimA: .9, amt: .45, shadow: "#14061a", cel: .3, tint: PINK, tintA: .06 };
        if (mode === "intro" || mode === "crops") { const P = A.idle(t); P.look = [.5, -.2]; person(g, { x: W * .3, y: H * .97, sc: 1, c: CREW.priya, P, light: L }); }
        if (mode === "tomato") { const P = A.idle(t); P.smile = 1; P.armF = [1.5, .5]; person(g, { x: W * .4, y: H * .97, sc: 1.05, c: CREW.you, P, light: L, prop: (g2, hx, hy) => { g2.fillStyle = "#e0412f"; circle(g2, hx + 16, hy - 6, 22); g2.fill(); g2.fillStyle = "#3f9a45"; g2.fillRect(hx + 10, hy - 32, 12, 8); } }); }
        if (mode === "beard") { const P = A.idle(t); P.smile = .5; P.armF = [1.2, .9]; person(g, { x: W * .42, y: H * .97, sc: 1.05, c: withBeard("you", 1), P, light: L, over: { beardLen: 1 } }); }
        if (mode === "dark") { const P = A.idle(t); P.smile = -.3; P.brow = -.6; P.look = [-.3, -.4]; person(g, { x: W * .5, y: H * .97, sc: 1.05, c: CREW.you, P, view: "front", light: Object.assign({}, L, { amt: .5 + dark * .3 }) }); }
        if (mode === "pilot") { const P = A.idle(t); P.smile = lerp(.8, .1, fadeIn(t, 1.2, 1)); P.open = .5 * fadeIn(t, 1.4); P.brow = .8; P.look = [.3, -.5]; P.head = -.15; person(g, { x: W * .5, y: H * .97, sc: 1.05, c: CREW.pilot, P, light: L }); }
      });
      S.screen(g => { if (mode === "crops") { const it = [["LETTUCE", "30 DAYS"], ["POTATOES", "90 DAYS"], ["WHEAT", ""], ["BEANS", ""]]; it.forEach(([a, b], i) => { const k = fadeIn(t, .3 + i * .6); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(20,6,24,.7)"; rr(g, W - 520, 140 + i * 110, 420, 88, 14); g.fill(); g.fillStyle = GREEN; g.fillRect(W - 520, 140 + i * 110, 6, 88);
          text(g, a, W - 490, 184 + i * 110, { size: 32, w: 700, align: "left" }); if (b) text(g, b, W - 130, 184 + i * 110, { size: 28, w: 600, align: "right", col: GREEN }); g.restore(); }); }
        if (sh.grow === "time") text(g, "DAY " + Math.round(lerp(1, 90, p)), W - 120, 120, { font: F.mono, size: 56, w: 700, align: "right", col: GREEN });
        if (mode === "intro") hud(g, t, .6, "THE GREENHOUSE", "SIZE OF A GARAGE", PINK);
        if (mode === "dark") { hud(g, t, 1.2, "ON BATTERIES YOU CHOOSE", "HEAT  OR  LIGHT?", RED); } });
    },
  },
  commRoom: {
    grade: { bloom: .65, temp: -.05, con: 1.08, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, sc = sh.screen || "houston", dark = sc === "wedding" || sc === "houston";
      S.cam = camAt(sc === "wedding" ? { from: { z: 1.0, x: -40 }, to: { z: 1.12, x: 20 } } : "push", p);
      S.layer(2.4, g => { g.fillStyle = dark ? "#070a12" : "#121826"; g.fillRect(-W, -H, W * 3, H * 3);
        for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(255,255,255,.025)"; g.fillRect(i * 220 - 100, 0, 110, H); }
        monitor(g, W * .22, H * .1, W * .56, H * .5, (m, x, y, w, h) => screenContent(m, sc, x, y, w, h, t, S), sc === "wedding" ? "#ffd9a0" : sc === "cancel" ? "#ff5a4a" : "#7fb8ff");
        g.fillStyle = "#0b0e16"; g.fillRect(-W, H * .84, W * 3, H); });
      S.layer(1.1, g => {
        const L = { a: -Math.PI / 2 + .1, rim: sc === "wedding" ? "#ffd9a0" : "#9fc8ff", rimA: 1, amt: .7, shadow: "#04060c", cel: 0 };
        if (sc === "houston") { const ks = ["tomas", "amara", "kenji", "cmdr", "you", "doc", "priya", "sam"]; ks.forEach((k, i) => { const x = W * (.14 + i * .1) + (i % 2) * 10, y = H * (1.05 + (i % 2) * .06), P = A.idle(t + i, i); P.head = -.05;
          person(g, { x, y, sc: 1.0 - (i % 2) * .06, c: CREW[k], P, view: "back", slot: i % 2, light: L, over: sh.pyjamas ? { outfit: ["#5a6c8a", "#7a5a8a", "#5a8a7a", "#8a6a5a"][i % 4] } : {} }); }); }
        if (sc === "call" || sc === "schedule" || sc === "cancel") { const P = A.sit(t); P.look = [.2, -.6]; P.head = -.1; P.smile = sc === "call" ? lerp(.2, .9, fadeIn(t, 2.6)) : sc === "cancel" ? -.4 : .2; chair(g, W * .5 - 30, H * .96, 1.1, 1); person(g, { x: W * .5, y: H * .96, sc: 1.1, c: CREW.you, P, view: "back", light: L }); }
        if (sc === "wedding") { const clap = t > 2.7, P = A.sit(t); P.armF = clap ? [1.3 + Math.abs(Math.sin((t - 2.7) * 9)) * .3, 1.2] : [.6, .9]; P.armB = clap ? [1.2 + Math.abs(Math.sin((t - 2.7) * 9)) * .3, 1.2] : [.5, .9]; chair(g, W * .5 - 30, H * .96, 1.1, 1); person(g, { x: W * .5, y: H * .96, sc: 1.1, c: CREW.you, P, view: "back", light: L }); }
      });
      S.screen(g => { if (sc === "call" || sc === "wedding") { const d = sc === "call" ? fract(t / 2.6) : 0; text(g, "SIGNAL DELAY 1.3 S", W - 110, 90, { font: F.mono, size: 24, w: 700, align: "right", col: CYAN, a: .85 }); }
        if (sc === "houston") hud(g, t, .6, "DAY 71 · 03:04", "HOUSTON ON THE LINE", RED); });
    },
  },
  treadmill: {
    grade: { bloom: .55, temp: .05, con: 1.08, vig: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      interior(S, { key: "gym", lx: W * .45 });
      S.layer(1.1, g => { g.fillStyle = "#1b202b"; rr(g, W * .2, H * .88, W * .55, 40, 12); g.fill(); g.fillStyle = "#2d3444"; for (let i = 0; i < 14; i++) g.fillRect(W * .2 + ((i * 80 - t * 300) % (W * .55) + W * .55) % (W * .55), H * .88, 6, 40);
        g.strokeStyle = "#ffcf3a"; g.lineWidth = 6; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(W * .47 + sd * 30, H * .58); g.lineTo(W * .47 + sd * 200, H * .89); g.stroke(); }
        person(g, { x: W * .47, y: H * .88, sc: 1.05, c: CREW.you, P: Object.assign(A.run(t), { open: .35 }), light: LI });
        g.fillStyle = "#151a24"; rr(g, W * .72, H * .5, 130, 380, 14); g.fill(); text(g, "01:" + String(Math.floor(t * 4) % 60).padStart(2, "0"), W * .72 + 65, H * .56, { font: F.mono, size: 34, col: GREEN }); });
      S.screen(g => hud(g, t, .4, "EVERY DAY", "2 HOURS · BUNGEE HARNESS", GOLD));
    },
  },
  youIntro: {
    grade: { bloom: .6, temp: .1, con: 1.08, vig: .72 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.1, y: -20 } }, p);
      interior(S, { key: "ls", lx: W * .4, back: g => { for (let i = 0; i < 4; i++) { g.fillStyle = "#2a3346"; rr(g, W * .58 + i * 110, H * .2, 90, 460, 14); g.fill(); for (let j = 0; j < 6; j++) { const on = Math.sin(t * 2 + i + j) > 0; g.fillStyle = on ? GREEN : "#1b2130"; circle(g, W * .58 + i * 110 + 45, H * .25 + j * 60, 6); g.fill(); } } } });
      S.layer(1.1, g => { const P = A.idle(t); P.smile = .5; P.look = [-.3, 0]; person(g, { x: W * .36, y: H * 1.12, sc: 1.55, c: CREW.you, P, view: "front", light: LI }); });
      S.screen(g => { const k = E.out5(inv(.4, 1.4, t)); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(8,12,22,.75)"; rr(g, W * .58, H * .66, 720, 170, 16); g.fill(); g.fillStyle = PAL.red; g.fillRect(W * .58, H * .66, 8, 170);
        text(g, "YOU", W * .58 + 40, H * .66 + 50, { size: 30, w: 400, track: 10, align: "left", col: "rgba(255,255,255,.7)" }); text(g, "LIFE SUPPORT ENGINEER", W * .58 + 40, H * .66 + 110, { size: 46, w: 700, align: "left" }); g.restore();
        for (let i = 0; i < 8; i++) { const a = fadeIn(t, 1.6 + i * .12); g.fillStyle = rgba(GREEN, a); circle(g, W * .6 + i * 46, H * .6, 14); g.fill(); } text(g, "8 PEOPLE BREATHING", W * .6 + 380, H * .6, { size: 22, w: 600, align: "left", track: 3, a: fadeIn(t, 2.6), col: GREEN }); });
    },
  },
  lifeSupport: {
    grade: { bloom: .65, temp: -.1, con: 1.1, vig: .72 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "water"; S.cam = camAt("driftR", p);
      interior(S, { key: "ls2", lx: W * .5, lc: "#cfe4ff", dim: mode === "check" ? .45 : 0, back: g => {
        for (let i = 0; i < 3; i++) { const x = W * (.2 + i * .3); g.fillStyle = lgrad(g, x - 100, 0, x + 100, 0, [[0, "#cfd6e2"], [.6, "#8d97a8"], [1, "#4a5262"]]); rr(g, x - 100, H * .3, 200, 420, 30); g.fill();
          if (mode === "water") { const lvl = .5 + .2 * Math.sin(t + i); g.fillStyle = "rgba(77,184,255,.55)"; rr(g, x - 70, H * .3 + 40 + 340 * (1 - lvl), 140, 340 * lvl, 14); g.fill(); }
          g.strokeStyle = "#5b6475"; g.lineWidth = 16; g.beginPath(); g.moveTo(x + 100, H * .4); g.lineTo(x + 200, H * .4); g.stroke(); g.strokeStyle = "rgba(77,184,255,.8)"; g.lineWidth = 6; g.setLineDash([16, 14]); g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(x + 100, H * .4); g.lineTo(x + 200, H * .4); g.stroke(); g.setLineDash([]); } } });
      S.layer(1.1, g => { if (mode === "co2" || mode === "check") { const P = A.idle(t); P.armF = [1.6, .6]; P.look = [.6, -.2]; P.brow = mode === "check" ? -.3 : 0; person(g, { x: W * .3, y: H * .98, sc: 1.05, c: CREW.you, P, light: LI, prop: mode === "check" ? (g2, hx, hy) => { g2.fillStyle = "#2a2f3a"; rr(g2, hx - 6, hy - 8, 50, 18, 6); g2.fill(); glow(g2, hx + 46, hy, 50, "#fff6dc", .9); } : null }); }
        if (mode === "co2") { const cx = W * .68, cy = H * .5, v = .35 + .5 * E.io2(inv(.4, 3, t)); g.fillStyle = "#151a24"; circle(g, cx, cy, 190); g.fill(); g.strokeStyle = "#3a4152"; g.lineWidth = 10; g.stroke();
          for (let i = 0; i < 3; i++) { g.strokeStyle = [GREEN, GOLD, RED][i]; g.lineWidth = 22; g.beginPath(); g.arc(cx, cy, 150, Math.PI * (.8 + i * .47), Math.PI * (.8 + (i + 1) * .47)); g.stroke(); }
          const a = Math.PI * (.8 + 1.4 * v); g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 130, cy + Math.sin(a) * 130); g.stroke(); text(g, "CO₂", cx, cy + 70, { size: 40, w: 700 }); } });
      S.screen(g => { if (mode === "water") hud(g, t, .4, "ICE IN", "WATER + OXYGEN OUT", CYAN);
        if (mode === "co2") { ["HEADACHES", "CONFUSION", "WORSE"].forEach((s, i) => { const k = fadeIn(t, 1 + i * .6); text(g, s, W - 140, H * .3 + i * 70, { size: 34, w: 700, align: "right", col: [GOLD, "#ff8a3d", RED][i], a: k }); }); hud(g, t, .4, "EVERY BREATH OUT", "CARBON DIOXIDE", RED); }
        if (mode === "check") hud(g, t, .4, "FIRST THING EVERY MORNING", "LAST THING EVERY NIGHT", GREEN); });
    },
  },
  bunk: {
    grade: { bloom: .8, temp: -.3, con: 1.1, vig: .85 },
    draw(S, sh) {
      const { t, p } = S, call = sh.mode === "call"; S.cam = camAt("push", p);
      S.layer(2, g => { g.fillStyle = "#05070e"; g.fillRect(-W, -H, W * 3, H * 3); g.fillStyle = "#0c111c"; rr(g, W * .08, H * .1, W * .84, H * .78, 40); g.fill();
        bunkBed(g, W * .46, H * .72, W * .56, "#1b2232");
        const blink = call ? (Math.sin(t * 8) > 0 ? 1 : .25) : .15; g.fillStyle = "#111724"; rr(g, W * .78, H * .26, 220, 130, 12); g.fill(); g.fillStyle = rgba(call ? RED : CYAN, blink); rr(g, W * .78 + 16, H * .26 + 16, 188, 98, 8); g.fill(); glow(g, W * .78 + 110, H * .26 + 65, 300, call ? RED : CYAN, .35 * blink);
        if (call) text(g, "03:00", W * .78 + 110, H * .26 + 65, { font: F.mono, size: 44, w: 700, col: "#fff" }); });
      S.layer(1.1, g => { const P = pose({ armF: [.4, .5], armB: [.3, .4] }); P.blink = call ? lerp(1, 0, fadeIn(t, 1.6)) : 0; P.look = call ? [.8, -.6] : [0, -1]; P.smile = 0; P.brow = call ? .5 : -.2;
        lying(g, W * .62, H * .665, 1.15, CREW.you, P, { light: { a: 0, rim: call ? RED : "#7fa6ff", rimA: .9, amt: .6, shadow: "#03050c" } });
        g.fillStyle = lgrad(g, 0, H * .6, 0, H * .72, [[0, "#3c4a6c"], [1, "#222b40"]]); g.beginPath(); g.moveTo(W * .37, H * .705); g.bezierCurveTo(W * .38, H * .6, W * .52, H * .61, W * .66, H * .63); g.quadraticCurveTo(W * .72, H * .64, W * .73, H * .705); g.closePath(); g.fill();
        g.strokeStyle = "rgba(160,190,255,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .385, H * .628); g.bezierCurveTo(W * .45, H * .6, W * .55, H * .615, W * .66, H * .633); g.stroke(); });
      S.screen(g => { if (!call) hud(g, t, .5, "THREE DAYS OF WAITING", "YOU BARELY SLEEP", CYAN); });
    },
  },
  window: {
    grade: { bloom: .75, temp: -.15, con: 1.12, vig: .8 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.1 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 171, 1400, W * 1.6, H * 1.6, .7); });
      S.layer(8, g => { drawPlanet(g, S.planets, W * .58, H * .4, 170, { rot: 3.6 + t * .02, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01, lights: 1 }); if (sh.mood === "locked") { const k = E.outBack(clamp((t - 1.2) / .6)); if (k > 0) { g.save(); g.translate(W * .58, H * .4); g.scale(k, k); g.strokeStyle = "#e9edf2"; g.lineWidth = 16; g.beginPath(); g.arc(0, -40, 50, Math.PI, 0); g.stroke(); g.fillStyle = GOLD; rr(g, -76, -40, 152, 120, 18); g.fill(); g.fillStyle = "#3a2a10"; circle(g, 0, 10, 14); g.fill(); g.fillRect(-6, 10, 12, 36); g.restore(); } } });
      S.layer(1.5, g => { g.fillStyle = "#0b0e16"; g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.arc(W * .58, H * .42, 330, 0, TAU); g.fill("evenodd"); g.strokeStyle = "#5b6475"; g.lineWidth = 34; circle(g, W * .58, H * .42, 345); g.stroke(); });
      S.layer(1.1, g => { const P = A.idle(t * .5); P.head = -.08; person(g, { x: W * .36, y: H * 1.08, sc: 1.4, c: CREW.you, P, view: "back", light: { a: -Math.PI / 2 + .5, rim: "#9fc8ff", rimA: 1, amt: .8, shadow: "#03050c", cel: 0 } }); });
      S.screen(g => { if (sh.mood === "locked") hud(g, t, 1.6, "FOR EVERYONE ON EARTH: INVISIBLE", "FOR YOU: A LOCKED DOOR", GOLD); });
    },
  },
  clinic: {
    grade: { bloom: .55, temp: -.1, con: 1.06, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "chart"; S.cam = camAt("push", p);
      if (mode === "rule") { S.layer(2, g => { infoBg(g, t); text(g, "THE DOCTOR'S RULE", W / 2, H * .16, { size: 30, w: 400, track: 10, col: CYAN, a: fadeIn(t, .1) }); text(g, "NOBODY SKIPS A MEAL. EVER.", W / 2, H * .3, { size: 64, w: 700, a: fadeIn(t, .4), glow: rgba(GOLD, .3) });
        const ch = [["HUNGER", GOLD], ["ANGER", "#ff8a3d"], ["MISTAKES", RED], ["DEATH", "#ff2a2a"]]; ch.forEach(([s, c], i) => { const k = E.outBack(clamp((t - 1 - i * .6) / .5)); if (k <= 0) return; const x = W * (.17 + i * .22), y = H * .62;
          g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "rgba(14,24,44,.92)"; rr(g, -150, -60, 300, 120, 60); g.fill(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); text(g, s, 0, 0, { size: 34, w: 700, col: c }); g.restore();
          if (i < 3) { g.fillStyle = rgba("#fff", fadeIn(t, 1.4 + i * .6)); g.beginPath(); g.moveTo(x + 168, y - 14); g.lineTo(x + 196, y); g.lineTo(x + 168, y + 14); g.fill(); } }); }); return; }
      interior(S, { key: "clinic", lx: W * .5, lc: "#e9f6ff", la: .12, back: g => { g.fillStyle = "#6d7d8c"; rr(g, W * .62, H * .55, 520, 60, 20); g.fill(); g.fillStyle = "#a9b8c6"; rr(g, W * .62, H * .5, 520, 50, 20); g.fill(); g.fillStyle = "#c9d3dc"; rr(g, W * .62 + 20, H * .48, 120, 30, 14); g.fill(); g.fillStyle = "#2fb3a8"; g.fillRect(W * .9, H * .2, 50, 50); g.fillStyle = "#fff"; g.fillRect(W * .9 + 20, H * .2 + 8, 10, 34); g.fillRect(W * .9 + 8, H * .2 + 20, 34, 10); } });
      S.layer(1.1, g => {
        if (mode === "chart") { const x = W * .18, y = H * .14; g.fillStyle = "#f4f1e8"; g.save(); g.translate(x, y); g.rotate(-.02); rr(g, 0, 0, 560, 420, 6); g.fill(); g.fillStyle = "rgba(255,230,140,.8)"; g.fillRect(230, -16, 100, 30);
          g.strokeStyle = "#c9c4b8"; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(40, i * 50); g.lineTo(530, i * 50); g.stroke(); }
          const k = E.io2(inv(.3, 3, t)), cols = [RED, "#2f7fd8", "#2fa86a", "#d8a63a"]; cols.forEach((c, j) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 20 * k; i++) { const xx = 50 + i * 24, yy = 80 + j * 30 + i * 9 + Math.sin(i * 1.7 + j) * 6; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); });
          text(g, "WEIGHT", 50, 30, { size: 22, w: 700, col: "#2a2f3a", align: "left", track: 3 }); g.restore();
          const P = A.idle(t); P.armF = [1.7, .3]; P.handF = "point"; P.look = [-.6, -.3]; person(g, { x: W * .62, y: H * .98, sc: 1.05, c: CREW.doc, P, face: -1, light: LI }); }
        if (mode === "splint") { const P = A.sit(t); P.armF = [1.3, .3]; P.brow = -.7; P.smile = -.3; chair(g, W * .4 - 18, H * .84, 1.1, 1); person(g, { x: W * .4, y: H * .84, sc: 1.1, c: CREW.tomas, P, light: LI, shadow: false, prop: (g2, hx, hy) => { g2.fillStyle = "#e9f6ff"; rr(g2, hx - 60, hy - 18, 90, 36, 12); g2.fill(); g2.strokeStyle = "#2fb3a8"; g2.lineWidth = 3; for (let i = 0; i < 4; i++) { circle(g2, hx - 44 + i * 22, hy, 6); g2.stroke(); } } });
          const P2 = A.idle(t, 2); P2.armF = [1.5, .4]; P2.look = [.4, .4]; person(g, { x: W * .66, y: H * .98, sc: 1.08, c: CREW.doc, P: P2, face: -1, light: LI }); }
        if (mode === "ultrasound") { lying(g, W * .62 + 470, H * .463, .9, CREW.you, pose({ armF: [.2, .3], armB: [.2, .3], smile: -.2, brow: -.5 }), { light: LI });
          const P = A.idle(t); P.armF = [1.5, .5]; P.look = [.4, .3]; person(g, { x: W * .35, y: H * .98, sc: 1.05, c: CREW.doc, P, light: LI, prop: (g2, hx, hy) => { g2.fillStyle = "#cfd6e2"; rr(g2, hx, hy - 8, 40, 16, 6); g2.fill(); } });
          monitor(g, W * .06, H * .12, 380, 240, (m, x, y, w, h) => { m.fillStyle = "#0a1a2a"; m.fillRect(x, y, w, h); person(m, { x: x + w / 2, y: y + h * 1.4, sc: .6, c: CREW.houston, P: A.idle(t, 5), view: "front", light: { rimA: .3, amt: .2 } }); text(m, "HOSPITAL · EARTH", x + 16, y + 22, { size: 18, w: 600, align: "left", col: CYAN }); });
          for (let i = 0; i < 6; i++) { const k = fract(t * .8 + i / 6); g.strokeStyle = `rgba(127,216,255,${.6 * (1 - k)})`; g.lineWidth = 3; circle(g, W * .62 + 300, H * .46, 20 + k * 120); g.stroke(); } }
      });
      S.screen(g => { if (mode === "splint") hud(g, t, .6, "NO X-RAY MACHINE", "A 3D-PRINTED SPLINT", CYAN); if (mode === "ultrasound") hud(g, t, .6, "KIDNEY STONE", "BROKEN UP WITH SOUND", CYAN); if (mode === "chart") hud(g, t, .6, "EVERYONE GETS THINNER", "THE CHART ON THE DOOR", RED); });
    },
  },
  quake: {
    grade: { bloom: .6, temp: .1, con: 1.1, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, ph = sh.phase || "calm", amp = ph === "calm" ? (t > S.dur * .6 ? 6 * (t - S.dur * .6) : 0) : ph === "shake" ? 22 : 12;
      S.cam = add(camAt("push", p), shake(t, amp, 6));
      const alarm = ph === "alarm" ? (Math.sin(t * 6) > 0 ? 1 : 0) : 0;
      interior(S, { key: "quake", lx: W * .45, la: ph === "calm" ? .1 : .1 * (fract(t * 7) > .2 ? 1 : .2), back: g => { if (alarm) { g.fillStyle = "rgba(255,40,30,.22)"; g.fillRect(-W, -H, W * 3, H * 3); } } });
      S.layer(1.1, g => { table(g, W * .5, H * .66, 700); const jit = amp * .4; mug(g, W * .42 + noise1(t * 20) * jit, H * .66, 1.3, "#e9e4da", 1, t); mug(g, W * .58 + noise1(t * 22 + 5) * jit, H * .66, 1.3, "#d94a3a", 0, t); tray(g, W * .5 + noise1(t * 18 + 9) * jit, H * .66 + 2, 1.2);
        if (ph !== "calm") { const R = rng(3); for (let i = 0; i < 40; i++) { const a = fract(t * .6 + R()), x = R() * W; g.fillStyle = `rgba(200,195,185,${.5 * (1 - a)})`; g.fillRect(x, a * H, 3, 3); } }
        const P = ph === "calm" ? A.sit(t) : pose({ sit: true, armF: [1.6, .4], armB: [1.4, .5], brow: 1, open: .5, smile: -.4, look: [-.3, -.6] }); chair(g, W * .3 - 18, H * .8, 1.05, 1); person(g, { x: W * .3, y: H * .8, sc: 1.05, c: CREW.you, P, light: LI, shadow: false });
        if (ph === "alarm") { glow(g, W * .85, H * .1, 300, RED, alarm * .8); g.fillStyle = RED; rr(g, W * .85 - 40, H * .05, 80, 40, 10); g.fill(); } });
      S.screen(g => { if (ph === "calm") hud(g, t, .4, "YEAR TWO", "14:00", GOLD); if (ph === "alarm") { const pr = Math.max(80, 101 - t * 3).toFixed(1); hud(g, t, .2, "MODULE 3 · PRESSURE", pr + " kPa", RED); text(g, "8 MINUTES", W - 120, 120, { font: F.mono, size: 56, w: 700, align: "right", col: GOLD }); } });
    },
  },
  leak: {
    grade: { bloom: .6, temp: -.05, con: 1.1, vig: .78 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "crack"; S.cam = camAt(mode === "sit" ? "pull" : "pushBig", p);
      if (mode === "sit") { interior(S, { key: "leak", lx: W * .5, dim: .35 }); S.layer(1.1, g => { const P = A.sit(t); P.armF = [.9, 1.6]; P.armB = [.8, 1.6]; P.head = .25; P.look = [0, .8]; P.smile = -.2; P.brow = -.4; g.save(); g.translate(Math.sin(t * 30) * 1.5, 0); person(g, { x: W * .5, y: H * .9, sc: 1.15, c: CREW.you, P, light: LI }); g.restore(); g.fillStyle = "#cfd6e2"; rr(g, W * .62, H * .62, 120, 40, 8); g.fill(); g.fillStyle = "#8a8f98"; g.fillRect(W * .64, H * .5, 30, 120); }); return; }
      S.layer(2, g => { g.fillStyle = "#1e2636"; g.fillRect(-W, -H, W * 3, H * 3); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#232c3d" : "#1b2333"; rr(g, i * 360 - 100, H * .1, 340, H * .8, 16); g.fill(); g.fillStyle = "rgba(200,215,240,.2)"; for (const [x, y] of [[20, 20], [320, 20], [20, H * .8 - 20], [320, H * .8 - 20]]) { circle(g, i * 360 - 100 + x, H * .1 + y, 5); g.fill(); } }
        g.strokeStyle = "#0a0d14"; g.lineWidth = 16; g.beginPath(); g.moveTo(-W, H * .5); g.lineTo(W * 2, H * .5); g.stroke(); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, H * .5 - 8); g.lineTo(W * 2, H * .5 - 8); g.stroke();
        const cx = W * .55, cy = H * .5; g.fillStyle = "rgba(255,40,30,.10)"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, cx, cy, 380, "#ff3b30", .12 + .08 * Math.sin(t * 6));
        g.strokeStyle = "#020305"; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 230, cy - 6); g.lineTo(cx - 140, cy + 10); g.lineTo(cx - 60, cy - 8); g.lineTo(cx + 30, cy + 9); g.lineTo(cx + 120, cy - 6); g.lineTo(cx + 230, cy + 5); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 230, cy - 12); g.lineTo(cx - 140, cy + 4); g.lineTo(cx - 60, cy - 14); g.lineTo(cx + 30, cy + 3); g.lineTo(cx + 120, cy - 12); g.stroke();
        if (mode === "patch") { const k = E.out3(inv(.3, 1.4, t)); g.fillStyle = "#1a1a1d"; rr(g, cx - 140 * k, cy - 60, 280 * k, 120, 14); g.fill(); g.fillStyle = "rgba(200,190,160,.85)"; for (let i = 0; i < 4; i++) { if (t < 1.4 + i * .4) break; g.save(); g.translate(cx, cy); g.rotate(i * .45 - .7); g.fillRect(-200, -18, 400, 36); g.restore(); } }
        if (mode !== "patch" || t < .6) { const R = rng(5); for (let i = 0; i < 160; i++) { const a = fract(t * 1.8 + R()), x0 = cx + (R() - .5) * 440, dir = (R() - .5) * 1.2; g.fillStyle = `rgba(225,238,255,${.45 * (1 - a)})`; circle(g, x0 + a * dir * 160, cy - 4 - a * (60 + R() * 260), 2 + a * 14); g.fill(); } } });
      if (mode === "incense") S.layer(1.1, g => { const sx = W * .3, sy = H * .82; g.fillStyle = "#6b3a1a"; g.save(); g.translate(sx, sy); g.rotate(.5); g.fillRect(-3, -260, 6, 260); g.restore(); glow(g, sx + 128, sy - 228, 20, "#ff6a2a", .9);
        g.lineCap = "round"; for (let s = 0; s < 5; s++) { g.strokeStyle = `rgba(230,232,240,${.22 - s * .03})`; g.lineWidth = 8 + s * 7; g.beginPath(); for (let i = 0; i <= 50; i++) { const u = i / 50, k = clamp(t / 2.2), x = lerp(sx + 128, W * .55 - 60 + s * 30, u * k) + Math.sin(u * 14 - t * 3 + s) * (16 + s * 6) * (1 - u), y = lerp(sy - 228, H * .5, Math.pow(u * k, .8)) + Math.sin(u * 9 + t * 2 + s) * 10; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.lineCap = "butt";
        const P = A.idle(t); P.armF = [1.5, .4]; P.look = [.8, -.4]; person(g, { x: W * .2, y: H * 1.02, sc: 1.1, c: CREW.you, P, light: LI }); });
      S.screen(g => { if (mode === "crack") hud(g, t, .4, "MODULE 3", "AIR HISSING OUT", RED); if (mode === "incense") hud(g, t, .8, "FINDING THE LEAK", "A STICK OF INCENSE", GOLD); if (mode === "patch") hud(g, t, .8, "RUBBER SHEET", "+ A LOT OF TAPE", GREEN); });
    },
  },
  printer: {
    grade: { bloom: .75, temp: .05, con: 1.1, vig: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      interior(S, { key: "shop", lx: W * .45 });
      S.layer(1.1, g => { const cx = W * .45, cy = H * .62; g.fillStyle = "#2b3346"; rr(g, cx - 260, cy - 340, 520, 460, 22); g.fill(); g.fillStyle = "#0b0e16"; rr(g, cx - 220, cy - 300, 440, 380, 12); g.fill(); glow(g, cx, cy - 100, 300, "#ffd9a0", .25);
        const layers = Math.min(40, Math.floor(t * 9)), nx = cx + Math.sin(t * 6) * 90; g.fillStyle = "#cfd6e2"; g.fillRect(cx - 200, cy - 260 + 0, 400, 10); g.fillStyle = "#e9edf2"; rr(g, nx - 26, cy - 250, 52, 40, 6); g.fill();
        for (let i = 0; i < layers; i++) { const w = 120 + Math.sin(i * .25) * 40; g.fillStyle = i % 2 ? "#ff8a3d" : "#ff9a52"; g.fillRect(cx - w / 2, cy + 40 - i * 4, w, 4); } glow(g, nx, cy + 40 - layers * 4, 30, "#ffb35a", .8);
        const items = ["CLIPS", "VALVES", "GLOVE BUCKLES"]; items.forEach((s, i) => { const k = fadeIn(t, 1.2 + i * .7); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(8,12,22,.75)"; rr(g, W * .7, H * .25 + i * 120, 400, 90, 14); g.fill(); g.fillStyle = "#ff8a3d"; g.fillRect(W * .7, H * .25 + i * 120, 6, 90); text(g, s, W * .7 + 34, H * .25 + 45 + i * 120, { size: 34, w: 700, align: "left" }); g.restore(); }); });
      S.screen(g => hud(g, t, .4, "PLASTIC WASTE IN", "SPARE PARTS OUT", "#ff8a3d"));
    },
  },
  washer: {
    grade: { bloom: .55, temp: .2, con: 1.06, vig: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      interior(S, { key: "wash", lx: W * .5 });
      S.layer(1.1, g => { const cx = W * .58, cy = H * .62; g.fillStyle = "#c9b48a"; rr(g, cx - 180, cy - 160, 360, 300, 14); g.fill(); g.fillStyle = "#a89468"; g.fillRect(cx - 180, cy - 160, 360, 30); text(g, "FOOD · 24 MEALS", cx, cy - 100, { size: 22, w: 700, col: "#5a4a2a" });
        g.fillStyle = "#1b2230"; circle(g, cx, cy + 10, 100); g.fill(); g.save(); circle(g, cx, cy + 10, 96); g.clip(); for (let i = 0; i < 6; i++) { const a = t * 2 + i; g.fillStyle = ["#2d3d5c", "#e0412f", "#c9d3dc", "#3c5a45"][i % 4]; ell(g, cx + Math.cos(a) * 50, cy + 10 + Math.sin(a) * 50, 40, 22, a); g.fill(); } g.fillStyle = "rgba(160,210,255,.3)"; g.fillRect(cx - 100, cy + 30, 200, 90); g.restore();
        const ca = t * 3, hx = cx + 220 + Math.cos(ca) * 50, hy = cy + Math.sin(ca) * 50; g.strokeStyle = "#8d97a8"; g.lineWidth = 12; g.beginPath(); g.moveTo(cx + 180, cy); g.lineTo(cx + 220, cy); g.lineTo(hx, hy); g.stroke(); g.fillStyle = "#e0412f"; circle(g, hx, hy, 14); g.fill();
        const P = A.idle(t); P.armF = [1.4 + Math.sin(ca) * .3, .7 + Math.cos(ca) * .2]; P.smile = .4; person(g, { x: cx + 400, y: H * .98, sc: 1.05, c: CREW.you, P, face: -1, light: LI }); });
      S.screen(g => hud(g, t, .4, "A FOOD BOX + A HAND CRANK", "WASHING MACHINE", GOLD));
    },
  },
  party: {
    grade: { bloom: .8, temp: .3, con: 1.06, sat: 1.1, vig: .68, halo: .6 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "cake";
      if (mode === "football") { S.cam = camAt("static", p);
        S.layer(2, g => { g.fillStyle = "#0e121b"; g.fillRect(-W, -H, W * 3, H * 3); const vp = [W * .5, H * .46];
          for (let i = 0; i < 16; i++) { const k = Math.pow(i / 16, 1.8), r = lerp(900, 60, k); g.strokeStyle = `rgba(160,180,220,${.08 + k * .15})`; g.lineWidth = 6 * (1 - k) + 1; ell(g, vp[0], vp[1], r, r * .62); g.stroke(); }
          glow(g, vp[0], vp[1], 200, "#ffd9a0", .5); for (let i = 0; i < 10; i++) { const k = i / 10, r = lerp(880, 70, Math.pow(k, 1.5)); glow(g, vp[0], vp[1] - r * .6, 60 * (1 - k) + 10, "#ffe2b0", .4); } });
        S.layer(1.1, g => { const k = E.out2(clamp((t - .6) / 2.4)), bx = lerp(W * .5, W * .5, k), by = lerp(H * .9, H * .46, Math.pow(k, .7)) - Math.sin(k * Math.PI) * 120, br = lerp(70, 6, Math.pow(k, .7));
          const P = t < .6 ? A.idle(t) : pose({ legF: [lerp(-.5, 1.4, clamp((t - .4) / .25)), .2], legB: [-.1, .3], armF: [-.5, .3], armB: [.8, .3], smile: 1, open: .5 }); person(g, { x: W * .38, y: H * 1.12, sc: 1.4, c: withBeard("sam", .6), P, light: LI });
          g.fillStyle = "#fff"; circle(g, bx, by, br); g.fill(); g.fillStyle = "#1b1e24"; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 6; circle(g, bx + Math.cos(a) * br * .55, by + Math.sin(a) * br * .55, br * .22); g.fill(); } });
        S.screen(g => hud(g, t, .4, "FOOTBALL IN THE LONG TUNNEL", "ONE KICK · THE WHOLE MODULE", GREEN)); return; }
      if (mode === "rock") { S.cam = camAt("pushBig", p); S.layer(2, g => { g.fillStyle = "#0b0e16"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .45, 700, "#ffe2b0", .35);
          g.fillStyle = "#e2b088"; ell(g, W * .5, H * .66, 360, 140); g.fill(); g.fillStyle = "#d9a07a"; for (let i = 0; i < 4; i++) { rr(g, W * .5 - 300 + i * 120, H * .5, 90, 180, 44); g.fill(); }
          g.fillStyle = lgrad(g, W * .4, H * .4, W * .6, H * .6, [[0, "#f4f1ea"], [1, "#a7a39b"]]); g.beginPath(); g.moveTo(W * .42, H * .5); g.lineTo(W * .5, H * .38); g.lineTo(W * .6, H * .44); g.lineTo(W * .62, H * .56); g.lineTo(W * .5, H * .62); g.closePath(); g.fill();
          const R = rng(2); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${R() * .8})`; g.fillRect(W * (.44 + R() * .16), H * (.42 + R() * .17), 3, 3); } });
        S.screen(g => { text(g, "4.4 BILLION YEARS", W / 2, H * .16, { size: 72, w: 700, col: GOLD, a: fadeIn(t, .6), glow: rgba(GOLD, .35) }); hud(g, t, 1.4, "FOUND ON THE CRATER RIM", "OLDER THAN ALMOST ANYTHING ON EARTH", CYAN); }); return; }
      S.cam = camAt(mode === "guitar" ? "driftL" : "push", p);
      interior(S, { key: "party", lx: W * .5, la: .12, back: g => { for (let i = 0; i < 18; i++) { const x = i * 120, y = 120 + Math.sin(i) * 20; g.fillStyle = ["#ff5a4a", "#ffcf5a", "#7fd8ff", "#6be38a"][i % 4]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.lineTo(x + 20, y + 50); g.fill(); } } });
      S.layer(1.1, g => { const ks = ["kenji", "priya", "cmdr", "doc", "amara", "tomas"];
        ks.forEach((k, i) => { const x = W * (.12 + i * .155), P = mode === "guitar" ? A.idle(t + i, i) : A.idle(t + i, i); P.smile = .9; P.open = mode === "guitar" ? .4 * Math.abs(Math.sin(t * 4 + i)) : .2; P.look = [(W * .5 - x) / 900, 0];
          if (mode === "cake" && i === 2) { P.armF = [2.4, .3]; P.armB = [2.3, .3]; }
          person(g, { x, y: H * .98, sc: .92, c: withBeard(k, .5), P, view: "front", slot: i % 2, light: LI }); });
        if (mode === "cake") { g.fillStyle = "#e9c98a"; rr(g, W * .44, H * .62, 240, 110, 16); g.fill(); g.fillStyle = "#fff4e2"; rr(g, W * .44, H * .62, 240, 26, 12); g.fill(); for (let i = 0; i < 6; i++) { const x = W * .44 + 30 + i * 36; g.fillStyle = ["#ff5a4a", "#7fd8ff", "#ffcf5a"][i % 3]; g.fillRect(x - 4, H * .62 - 40, 8, 40); glow(g, x, H * .62 - 50, 30, "#ffcf8a", .9); g.fillStyle = "#fff2b0"; ell(g, x, H * .62 - 50, 5, 10 + Math.sin(t * 9 + i) * 2); g.fill(); } }
        if (mode === "guitar") { const P = A.sit(t); P.armF = [1.2 + Math.abs(Math.sin(t * 7)) * .2, .6]; P.armB = [.9, 1.4]; P.smile = .9; P.open = .4; chair(g, W * .5 - 18, H * .84, 1.15, 1); person(g, { x: W * .5, y: H * .84, sc: 1.15, c: withBeard("you", 1), P, light: LI, shadow: false });
          g.save(); g.translate(W * .52, H * .66); g.rotate(-.35); g.fillStyle = "#c9a06a"; rr(g, -40, -60, 200, 120, 40); g.fill(); g.fillStyle = "#1b1410"; circle(g, 40, 0, 26); g.fill(); g.fillStyle = "#8a6a40"; g.fillRect(150, -12, 260, 24); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20, -9 + i * 6); g.lineTo(410, -9 + i * 6); g.stroke(); } g.restore();
          for (let i = 0; i < 6; i++) { const a = fract(t * .4 + i / 6), x = W * .55 + Math.sin(i * 2 + t) * 120, y = H * .55 - a * 300; text(g, i % 2 ? "♪" : "♫", x, y, { size: 44, w: 400, col: GOLD, a: Math.sin(a * Math.PI) }); } } });
      S.screen(g => { if (mode === "cake") hud(g, t, .5, "BIRTHDAY CAKE", "MOON-GROWN WHEAT", GOLD); if (mode === "guitar") hud(g, t, .5, "A SHELF PANEL + FISHING LINE", "EVERYONE LEARNS 3 SONGS", GOLD); });
    },
  },
  shelter: {
    grade: { bloom: .6, temp: .15, con: 1.1, vig: .82 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2.2, g => { g.fillStyle = "#0b0e16"; g.fillRect(-W, -H, W * 3, H * 3);
        for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = i * 230 - 40, y = 40 + r * 240; g.fillStyle = lgrad(g, x, y, x + 210, y, [[0, "#1c3f66"], [.5, "#2f6aa6"], [1, "#16324f"]]); rr(g, x, y, 210, 220, 24); g.fill(); g.fillStyle = "rgba(255,255,255,.10)"; rr(g, x + 20, y + 14, 40, 190, 18); g.fill(); }
        g.fillStyle = "rgba(5,8,16,.35)"; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .5, H * .45, 600, "#ffcf8a", .3); g.fillStyle = "#121620"; g.fillRect(-W, H * .82, W * 3, H); });
      S.layer(1.1, g => { const ks = ["sam", "priya", "cmdr", "you", "doc", "kenji", "amara", "tomas"];
        ks.forEach((k, i) => { const row = i < 4 ? 0 : 1, x = W * (.18 + (i % 4) * .21) + row * 90, y = H * (.8 + row * .2), P = A.sit(t + i, i); P.armF = [1.1, .9]; P.look = [(W * .5 - x) / 700, .4]; P.smile = .25;
          person(g, { x, y, sc: .9 + row * .12, c: withBeard(k, .5), P, face: x < W / 2 ? 1 : -1, slot: i % 2, light: LI, shadow: false }); });
        g.fillStyle = "#2b3346"; rr(g, W * .3, H * .78, W * .4, 26, 10); g.fill(); for (let i = 0; i < 6; i++) { g.save(); g.translate(W * .38 + i * 70, H * .77); g.rotate((i - 3) * .12); g.fillStyle = "#f4f1e8"; rr(g, -22, -32, 44, 64, 6); g.fill(); g.fillStyle = i % 2 ? RED : "#1b1e24"; text(g, ["A", "7", "K", "3", "Q", "9"][i], 0, 0, { size: 26, w: 700, col: i % 2 ? RED : "#1b1e24" }); g.restore(); } });
      S.screen(g => { const click = fract(t * 1.7) < .08; g.fillStyle = "rgba(8,12,22,.8)"; rr(g, W - 360, 80, 260, 120, 14); g.fill(); g.fillStyle = click ? GOLD : "#3a3f4a"; circle(g, W - 320, 140, 12); g.fill(); text(g, "DOSIMETER", W - 290, 120, { size: 20, w: 600, align: "left", track: 3, col: "rgba(255,255,255,.7)" }); text(g, (.12 + t * .01).toFixed(2) + " mSv", W - 290, 160, { font: F.mono, size: 30, w: 700, align: "left", col: GOLD });
        hud(g, t, .5, "WATER STOPS RADIATION", "TWO DAYS · ONE TINY ROOM", CYAN); });
    },
  },
  rehab: {
    grade: { bloom: .65, temp: .15, con: 1.05, sat: 1.05, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, walk = sh.mode === "walk"; S.cam = camAt(walk ? "driftR" : "push", p);
      if (!walk) { S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * .6, [[0, "#2a5f9e"], [1, "#9cc8ea"]]); g.fillRect(-W, -H, W * 3, H * 3); });
        S.layer(3, g => { g.fillStyle = lgrad(g, 0, H * .45, 0, H * .62, [[0, "#2a6aa0"], [1, "#16456e"]]); g.fillRect(-W, H * .45, W * 3, H * .2); });
        S.layer(2, g => { g.fillStyle = "#7a8490"; g.fillRect(-W, H * .62, W * 3, H); g.fillStyle = "#5b6470"; g.fillRect(-W, H * .62, W * 3, 16); g.strokeStyle = "#c9cdd3"; g.lineWidth = 6; g.beginPath(); g.moveTo(-W, H * .5); g.lineTo(W * 2, H * .5); g.stroke(); for (let x = -200; x < W + 200; x += 160) { g.beginPath(); g.moveTo(x, H * .5); g.lineTo(x, H * .62); g.stroke(); } });
        S.layer(1.1, g => { const L = { a: -1.2, rim: "#ffffff", rimA: .5, amt: .3 }, bob = Math.sin(t * 4) * 3, sy = H * .7 + bob;
          [[W * .24, CREW.kenji, 1], [W * .76, CREW.houston, -1]].forEach(([x, c, f], i) => { const P = A.walk(t * .5, i); P.armF = [1.25, .25]; P.armB = [1.2, .25]; person(g, { x, y: H * .99, sc: 1.0, c, P, face: f, slot: i, light: L, over: { outfit: "#1d3557" } }); });
          g.fillStyle = "#4a525e"; g.fillRect(W * .26, sy + 30, W * .48, 10); g.fillStyle = "#e9edf2"; rr(g, W * .28, sy, W * .44, 34, 14); g.fill();
          const P = pose({ smile: .3, brow: -.4, armF: [.3, .3], armB: [.2, .3], look: [0, -1] }); lying(g, W * .62, sy - 34, .95, withBeard("you", 1), P, { light: L });
          g.fillStyle = "#c8372a"; rr(g, W * .52, sy - 56, W * .12, 50, 20); g.fill(); });
        S.screen(g => hud(g, t, .5, "EARTH'S GRAVITY", "6× HEAVIER", RED)); return; }
      interior(S, { key: "rehab", lx: W * .5, lc: "#fff4e2", la: .12, back: g => { g.fillStyle = "rgba(220,235,255,.1)"; g.fillRect(-W, -H, W * 3, H * 3); } });
      S.layer(1.1, g => { g.fillStyle = "#cfd6e2"; for (const y of [H * .64, H * .7]) { rr(g, W * .15, y, W * .7, 14, 7); g.fill(); } for (let i = 0; i < 4; i++) g.fillRect(W * (.16 + i * .22), H * .64, 12, H * .3);
        const x = lerp(W * .25, W * .62, p); const P = A.walk(t, 0, .35); P.armF = [.9, .9]; P.armB = [.8, .9]; P.brow = -.4; P.smile = .2; person(g, { x, y: H * .96, sc: 1.05, c: withBeard("you", .6), P, light: LI });
        const P2 = A.idle(t, 4); P2.armF = [1.2, .5]; P2.smile = .6; person(g, { x: x + 220, y: H * .97, sc: 1.02, c: CREW.doc, P: P2, face: -1, slot: 1, light: LI, over: { outfit: "#3f7fbf" } }); });
      S.screen(g => hud(g, t, .5, "MONTHS OF WALKING, SWIMMING, LIFTING", "RELEARNING EARTH", GREEN));
    },
  },
  nephew: {
    grade: { bloom: .6, temp: .35, con: 1.04, sat: 1.08, vig: .6, halo: .5 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2.2, g => { g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#9c8a72"], [1, "#6e5e4c"]]); g.fillRect(-W, -H, W * 3, H * 3); g.fillStyle = "#8fc0e8"; rr(g, W * .62, H * .12, 460, 360, 10); g.fill(); g.strokeStyle = "#f4efe6"; g.lineWidth = 20; rr(g, W * .62, H * .12, 460, 360, 10); g.stroke(); g.beginPath(); g.moveTo(W * .62 + 230, H * .12); g.lineTo(W * .62 + 230, H * .12 + 360); g.stroke();
        glow(g, W * .75, H * .3, 600, "#fff4dc", .45); g.fillStyle = "#8a6a4a"; g.fillRect(-W, H * .86, W * 3, H); g.fillStyle = "#3f5a7a"; rr(g, W * .12, H * .6, W * .5, 200, 40); g.fill(); g.fillStyle = "#4a6a8e"; rr(g, W * .12, H * .48, W * .5, 140, 40); g.fill(); });
      S.layer(1.1, g => { const L = { a: -.6, rim: "#fff4dc", rimA: .7, amt: .3, shadow: "#3a2a1a", cel: .25 };
        const P = A.sit(t); P.smile = .7; P.look = [.6, .2]; P.head = .08; person(g, { x: W * .28, y: H * .72, sc: 1.05, c: withBeard("you", .4), P, light: L, shadow: false });
        const P2 = A.sit(t, 3); P2.smile = .8; P2.open = .4 * Math.abs(Math.sin(t * 7)) * (t < 2.4 ? 1 : 0); P2.look = [-.6, -.4]; P2.head = -.12; person(g, { x: W * .48, y: H * .72, sc: .62, c: CREW.nephew, P: P2, face: -1, slot: 1, light: L, shadow: false });
        bubble(g, W * .58, H * .3, "Did you see any aliens?", fadeIn(t, .4) * (1 - fadeIn(t, S.dur * .55)));
        bubble(g, W * .3, H * .3, "No. But let me tell you about the footprints…", fadeIn(t, S.dur * .58)); });
      S.screen(g => hud(g, t, .3, "YOUR NEPHEW", "WAS 2 · NOW 6", GOLD));
    },
  },
};

// ---------- helpers for INT scenes
function mixFloat(t) { return pose({ bob: 0, lean: .3, legF: [.3 + Math.sin(t) * .1, .4], legB: [-.1, .5], armF: [.8 + Math.sin(t * .7) * .2, .4], armB: [.5, .5], smile: .3, head: -.1 }); }
function monitorSmall(g, x, y, t) { g.fillStyle = "#0b1a2a"; rr(g, x, y, 260, 150, 10); g.fill(); g.strokeStyle = "rgba(127,216,255,.7)"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 50; i++) { const xx = x + 10 + i * 4.8, yy = y + 75 + Math.sin(i * .4 + t * 2) * 30 * Math.sin(t + i * .05); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
function screenContent(m, sc, x, y, w, h, t, S) {
  m.fillStyle = "#0a1220"; m.fillRect(x, y, w, h);
  if (sc === "schedule") { text(m, "MISSION SCHEDULE · HOUSTON TIME", x + 40, y + 50, { size: 26, w: 700, align: "left", track: 3, col: CYAN });
    [["07:00", "WAKE UP"], ["08:00", "EXERCISE · 2 H"], ["10:00", "WORK · 8 H"], ["19:00", "DINNER TOGETHER"]].forEach(([a, b], i) => { const k = fadeIn(t, .4 + i * .5); text(m, a, x + 60, y + 130 + i * 80, { font: F.mono, size: 40, w: 700, align: "left", col: GOLD, a: k }); text(m, b, x + 260, y + 130 + i * 80, { size: 38, w: 600, align: "left", a: k }); }); }
  if (sc === "houston") { m.fillStyle = "#16233a"; m.fillRect(x, y, w, h); for (let i = 0; i < 6; i++) { m.fillStyle = "rgba(127,216,255,.08)"; m.fillRect(x + i * 180, y + 30, 150, 90); }
    const P = A.idle(t, 7); P.smile = .05; P.brow = -.4; P.open = .3 * Math.abs(Math.sin(t * 8)); person(m, { x: x + w / 2, y: y + h * 1.35, sc: 1.4, c: CREW.houston, P, view: "front", light: { a: -1.5, rimA: .4, amt: .3 } });
    m.fillStyle = "rgba(200,40,30,.85)"; m.fillRect(x, y + h - 54, w, 54); text(m, "MISSION CONTROL · HOUSTON · LIVE", x + 30, y + h - 27, { size: 24, w: 700, align: "left", track: 3 }); }
  if (sc === "cancel") { const rows = [["CARGO LANDER 4", "CANCELLED"], ["CREW RETURN", "CANCELLED"], ["NEW ESTIMATE", ["3 MONTHS", "1 YEAR", "—"][Math.min(2, Math.floor(t / (S.dur / 3)))]]];
    rows.forEach(([a, b], i) => { const k = fadeIn(t, .3 + i * 1.1); text(m, a, x + 50, y + 90 + i * 110, { size: 38, w: 600, align: "left", a: k }); text(m, b, x + w - 50, y + 90 + i * 110, { size: 40, w: 700, align: "right", col: RED, a: k }); }); }
  if (sc === "call") { m.fillStyle = "#2a3a50"; m.fillRect(x, y, w, h); glow(m, x + w * .7, y + h * .3, 500, "#ffd9a0", .3); const P = A.idle(t, 6); const reply = fract(t / 2.6) > .5; P.smile = reply ? 1 : .5; P.open = reply ? .4 * Math.abs(Math.sin(t * 8)) : 0;
    person(m, { x: x + w / 2, y: y + h * 1.3, sc: 1.3, c: CREW.mom, P, view: "front", light: { a: -1.2, rimA: .5, amt: .3 } }); text(m, reply ? "“I love you too.”" : "…", x + w / 2, y + h - 50, { size: 36, w: 600, col: "#fff" }); }
  if (sc === "wedding") { m.fillStyle = lgrad(m, 0, y, 0, y + h, [[0, "#f6e6d0"], [1, "#d9b89a"]]); m.fillRect(x, y, w, h); for (let i = 0; i < 20; i++) { m.fillStyle = "rgba(255,255,255,.6)"; circle(m, x + (i * 97 % w), y + (i * 53 % (h * .5)), 6); m.fill(); }
    const kiss = t > 2, P1 = A.idle(t, 1), P2 = A.idle(t, 2); P1.smile = 1; P2.smile = 1; P1.look = [.8, 0]; P2.look = [-.8, 0];
    person(m, { x: x + w * .44 + (kiss ? 20 : 0), y: y + h * 1.25, sc: 1.1, c: CREW.sister, P: P1, face: 1, light: { a: -1.2, rimA: .4, amt: .2 } }); person(m, { x: x + w * .58 - (kiss ? 20 : 0), y: y + h * 1.25, sc: 1.1, c: CREW.groom, P: P2, face: -1, slot: 1, light: { a: -1.2, rimA: .4, amt: .2 } });
    if (kiss) for (let i = 0; i < 12; i++) { const a = fract(t * .5 + i / 12); text(m, "✦", x + (i * 131 % w), y + h * (1 - a), { size: 30, col: "#ffcf5a", a: 1 - a }); } }
}
function roomProps(g, i, x, y, w, h, t) {
  const fy = y + h - 70, s = .55, L = { a: -Math.PI / 2 - .3, rim: "#ffd7a0", rimA: .7, amt: .4 };
  if (i === 0) { for (let k = 0; k < 2; k++) { g.fillStyle = "#2b3346"; rr(g, x + 40, y + 120 + k * 150, w - 80, 26, 8); g.fill(); g.fillStyle = "#cfd6e2"; rr(g, x + 50, y + 104 + k * 150, w - 100, 22, 10); g.fill(); } lyingTiny(g, x + w * .5, y + 100, s * .8, CREW.sam, L, t); }
  if (i === 1) { table(g, x + w / 2, fy - 130, 340); mug(g, x + w / 2 - 60, fy - 130, 1, "#e9e4da", 1, t); [["cmdr", -1], ["you", 1]].forEach(([k, f], j) => { chair(g, x + w / 2 + (j ? 190 : -190) - f * 18, fy - 40, s * 1.6, f); person(g, { x: x + w / 2 + (j ? 190 : -190), y: fy - 40, sc: s * 1.6, c: CREW[k], P: Object.assign(A.sit(t + j, j), { armF: [1.1, .9], look: [.6, 0] }), face: f, slot: j, light: L, shadow: false }); }); }
  if (i === 2) { g.fillStyle = "#e9f1f6"; rr(g, x + 80, fy - 110, 300, 40, 16); g.fill(); g.fillStyle = "#2fb3a8"; g.fillRect(x + w - 120, y + 80, 50, 50); person(g, { x: x + w * .72, y: fy, sc: s * 1.6, c: CREW.doc, P: A.idle(t, 3), face: -1, light: L }); }
  if (i === 3) { g.fillStyle = "#2b3346"; rr(g, x + 60, fy - 220, 200, 200, 12); g.fill(); g.fillStyle = "#0b0e16"; rr(g, x + 76, fy - 204, 168, 150, 8); g.fill(); g.fillStyle = "#ff8a3d"; g.fillRect(x + 140, fy - 80, 40, 20 + Math.sin(t) * 4); glow(g, x + 160, fy - 90, 60, "#ffb35a", .6); person(g, { x: x + w * .7, y: fy, sc: s * 1.6, c: CREW.kenji, P: Object.assign(A.idle(t, 2), { armF: [1.5, .5] }), face: -1, light: L }); }
  if (i === 4) { for (let r = 0; r < 2; r++) { const yy = y + 200 + r * 170; g.fillStyle = "#e9edf2"; g.fillRect(x + 30, yy, w - 60, 10); g.fillStyle = "rgba(255,120,230,.9)"; g.fillRect(x + 30, yy - 120, w - 60, 8); for (let k = 0; k < 6; k++) plant(g, x + 70 + k * 80, yy - 2, .7, .9, "#4fae4a", t + k); } person(g, { x: x + w * .5, y: fy, sc: s * 1.6, c: CREW.priya, P: A.idle(t, 5), light: Object.assign({}, L, { rim: "#ff9be8" }) }); }
}
function suitRack(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = "#8d97a8"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 20); g.stroke();
  g.fillStyle = "#c9ced6"; rr(g, -50, 80, 100, 120, 18); g.fill(); g.fillStyle = lgrad(g, -60, 0, 60, 0, [[0, "#f4f5f7"], [1, "#a9afb8"]]); rr(g, -56, 70, 112, 170, 30); g.fill();
  for (const sd of [-1, 1]) { rr(g, sd * 56 - 16, 84, 32, 150, 16); g.fill(); rr(g, sd * 24 - 18, 230, 36, 170, 16); g.fill(); g.fillStyle = "#cfd4db"; rr(g, sd * 24 - 22, 390, 44, 24, 10); g.fill(); g.fillStyle = lgrad(g, -60, 0, 60, 0, [[0, "#f4f5f7"], [1, "#a9afb8"]]); }
  g.fillStyle = "#e9edf2"; circle(g, 0, 36, 42); g.fill(); g.fillStyle = lgrad(g, -30, 10, 30, 60, [[0, "#ffe6a6"], [.5, "#d99a2b"], [1, "#3a2208"]]); circle(g, 0, 38, 32); g.fill();
  g.fillStyle = "#e0412f"; g.fillRect(-56, 150, 112, 8); g.restore(); }
function lyingTiny(g, x, y, sc, c, L, t) { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); person(g, { x: 0, y: 0, sc, c, P: pose({ blink: 1, armF: [.3, .4] }), light: L, shadow: false }); g.restore(); }
