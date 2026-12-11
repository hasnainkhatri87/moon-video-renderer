// exterior + space scenes: surface, launches, landers, debris, eclipse, Earth return
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, shade, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, rng, fbm1, noise1, fract, cached } from "./core.js";
import { PAL, starfield, spaceBg, sunDisc, terrainLayer, ridgeY, baseModules, rover, dustBurst, text, F, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, pose, A, CREW } from "./rig.js";
import { infoBg } from "./scenes_info.js";
import { lowerThird, head, glassCard, frame, fgDepth, CUR } from "./ui.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a";
const fadeIn = (t, t0, d = .5) => sstep(t0, t0 + d, t);
const SUITL = { a: Math.PI + .25, rim: "#ffe2b8", rimA: .95, amt: .5, shadow: "#0b1022", cel: .4 };
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z, r: (a.r || 0) + b.r });

// ---------- craft
export function lander(g, x, y, s = 1, o = {}) {
  const t = o.t || 0; g.save(); g.translate(x, y); g.scale(s, s);
  if (o.thrust > 0) { const f = o.thrust * (1 + .15 * Math.sin(t * 40)); g.globalCompositeOperation = "lighter";
    g.fillStyle = lgrad(g, 0, 0, 0, 260 * f, [[0, "rgba(255,250,235,.95)"], [.3, "rgba(160,200,255,.55)"], [1, "rgba(120,160,255,0)"]]);
    g.beginPath(); g.moveTo(-22, 0); g.lineTo(22, 0); g.lineTo(46 * f, 260 * f); g.lineTo(-46 * f, 260 * f); g.fill(); glow(g, 0, 10, 120 * f, "#cfe4ff", .8); g.globalCompositeOperation = "source-over"; }
  g.strokeStyle = "#8a8f98"; g.lineWidth = 7; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 50, -60); g.lineTo(sd * 110, 30); g.stroke(); g.fillStyle = "#6c717a"; ell(g, sd * 110, 32, 22, 6); g.fill(); }
  g.fillStyle = "#3b3f47"; g.beginPath(); g.moveTo(-28, -10); g.lineTo(28, -10); g.lineTo(18, 8); g.lineTo(-18, 8); g.fill();
  g.fillStyle = lgrad(g, -80, 0, 80, 0, [[0, "#f4f1ea"], [.6, "#c9c4ba"], [1, "#7d7a73"]]); rr(g, -80, -120, 160, 112, 18); g.fill();
  g.fillStyle = "#d8a63a"; rr(g, -86, -40, 172, 30, 8); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-86, -40, 172, 5);
  g.fillStyle = lgrad(g, -60, -200, 60, -120, [[0, "#ffffff"], [1, "#a9a59d"]]); g.beginPath(); g.moveTo(-60, -120); g.lineTo(-40, -190); g.quadraticCurveTo(0, -214, 40, -190); g.lineTo(60, -120); g.fill();
  g.fillStyle = "#1c2636"; rr(g, -26, -176, 52, 30, 10); g.fill(); g.fillStyle = "rgba(150,200,255,.5)"; rr(g, -20, -172, 16, 10, 4); g.fill();
  if (o.cargo) { g.fillStyle = PAL.red; g.fillRect(-80, -80, 160, 10); }
  g.restore();
}
export function rocket(g, x, y, s = 1, o = {}) {
  const t = o.t || 0, fl = o.flame || 0; g.save(); g.translate(x, y); g.scale(s, s);
  if (fl > 0) { g.globalCompositeOperation = "lighter"; const L = 380 * fl * (1 + .08 * Math.sin(t * 50));
    g.fillStyle = lgrad(g, 0, 0, 0, L, [[0, "rgba(255,255,240,1)"], [.15, "rgba(255,220,120,.95)"], [.5, "rgba(255,120,40,.6)"], [1, "rgba(255,80,20,0)"]]);
    g.beginPath(); g.moveTo(-30, 0); g.bezierCurveTo(-60, L * .3, -20, L * .8, 0, L); g.bezierCurveTo(20, L * .8, 60, L * .3, 30, 0); g.fill(); glow(g, 0, 40, 260 * fl, "#ffb35a", .9); g.globalCompositeOperation = "source-over"; }
  g.fillStyle = "#2a2d33"; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 34, -10); g.lineTo(sd * 64, 10); g.lineTo(sd * 64, -60); g.lineTo(sd * 34, -110); g.fill(); }
  g.fillStyle = lgrad(g, -36, 0, 36, 0, [[0, "#ffffff"], [.55, "#dcdfe4"], [1, "#8d939c"]]); g.fillRect(-36, -620, 72, 620);
  g.fillStyle = "#1b1e24"; for (const yy of [-430, -250, -70]) g.fillRect(-36, yy, 72, 8);
  g.fillStyle = "#d9dde3"; g.beginPath(); g.moveTo(-36, -620); g.quadraticCurveTo(-30, -700, 0, -760); g.quadraticCurveTo(30, -700, 36, -620); g.fill();
  g.fillStyle = "#1c2636"; rr(g, -14, -700, 28, 18, 6); g.fill(); g.fillStyle = PAL.red; g.fillRect(-36, -560, 72, 10);
  g.restore();
}
function capsuleCraft(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.rot || 0);
  if (o.chute) { for (const [cx, cy] of [[-150, -420], [0, -470], [150, -420]]) { g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -120); g.lineTo(cx - 90, cy + 40); g.moveTo(0, -120); g.lineTo(cx + 90, cy + 40); g.stroke();
    g.fillStyle = lgrad(g, cx - 110, 0, cx + 110, 0, [[0, "#e0412f"], [.5, "#ffffff"], [1, "#e0412f"]]); g.beginPath(); g.ellipse(cx, cy + 40, 110, 90, 0, Math.PI, 0); g.fill(); } }
  g.fillStyle = lgrad(g, -110, 0, 110, 0, [[0, "#f4f2ee"], [.6, "#c8c4bc"], [1, "#6f6c66"]]); g.beginPath(); g.moveTo(-110, 0); g.lineTo(-50, -130); g.lineTo(50, -130); g.lineTo(110, 0); g.closePath(); g.fill();
  g.fillStyle = "#4a3a2c"; rr(g, -116, -6, 232, 22, 10); g.fill(); g.fillStyle = "#1c2636"; rr(g, -22, -100, 44, 30, 8); g.fill();
  g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(-50, -130, 100, 6); if (o.gold) { g.fillStyle = GOLD; g.fillRect(-90, -40, 180, 8); }
  g.restore();
}
function satellite(g, x, y, s = 1, rot = 0, col = "#d8a63a") {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (const sd of [-1, 1]) { g.fillStyle = "#6c717a"; g.fillRect(sd * 40, -3, sd * 30, 6); g.fillStyle = lgrad(g, 0, -30, 0, 30, [[0, "#3c5a8a"], [1, "#16233d"]]); g.fillRect(sd > 0 ? 70 : -190, -30, 120, 60);
    g.strokeStyle = "rgba(160,190,240,.6)"; g.lineWidth = 1; for (let k = 1; k < 6; k++) { const xx = (sd > 0 ? 70 : -190) + k * 20; g.beginPath(); g.moveTo(xx, -30); g.lineTo(xx, 30); g.stroke(); } }
  g.fillStyle = col; rr(g, -40, -36, 80, 72, 8); g.fill(); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(-40, -36, 80, 10); g.fillStyle = "#e9edf2"; ell(g, 0, -52, 26, 10); g.fill();
  g.restore();
}

// ---------- shared lunar landscape; returns ground height function of the near layer
// terrain drawn lit and/or dark: a continuous `lit` (0..1) cross-fades the two cached versions (dusk)
function terr2(g, name, lit, mk) {
  if (lit < 1) terrainLayer(g, name + "D", mk(false));
  if (lit > 0) { const a = g.globalAlpha; g.globalAlpha = a * lit; terrainLayer(g, name + "L", mk(true)); g.globalAlpha = a; }
}
function lunar(S, o = {}) {
  const t = S.t, sunA = o.sunA ?? 1;
  S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, o.starSeed || 5, 1100, W * 1.6, H * 1.6, o.stars ?? .55); if (o.sky) o.sky(g); });
  if (o.earth !== 0) S.layer(14, g => drawPlanet(g, S.planets, o.ex ?? W * .74, o.ey ?? H * .37, o.er ?? 62, { rot: 4.1 + t * .02, tilt: .35, sun: [-.95, .05, .3], lights: 1, cloudRot: t * .01 }));
  if (sunA > 0) S.layer(12, g => sunDisc(g, o.sx ?? W * .06, o.sy ?? H * .43, o.sr || 18, sunA));
  const lit = o.lit ?? (sunA > .3 ? 1 : 0), sd = o.sunDir ?? -1;
  S.layer(8, g => terr2(g, "far", lit, L => ({ seed: 2, y: H * .5, amp: 90, col: L ? "#56534f" : "#2a2a2e", hi: L ? "#cfc6b6" : "#55565e", lo: "#141316", sun: sd, craters: 4, light: L ? "#ffe7c2" : "#9fb2d0" })));
  S.layer(4, g => { terr2(g, "mid", lit, L => ({ seed: 5, y: H * .62, amp: 70, col: L ? "#6d6a65" : "#34343a", hi: L ? "#e6dccb" : "#6b6e78", lo: "#18171a", sun: sd, craters: 12, light: L ? "#fff0d4" : "#a8bad6" })); if (o.mid) o.mid(g, x => ridgeY(5, H * .62, 70, x)); });
  S.layer(1.6, g => { terr2(g, "near", lit, L => ({ seed: 9, y: H * .84, amp: 60, col: L ? "#77736d" : "#3a3a40", hi: L ? "#f2e8d6" : "#777b86", lo: "#141316", sun: sd, craters: 10, cscale: 1.6, light: L ? "#fff3df" : "#b0c2dc" })); if (o.near) o.near(g, x => ridgeY(9, H * .84, 60, x) + 18); });
  return x => ridgeY(9, H * .84, 60, x) + 18;
}
// back-lit suit (figure between camera and a light source): dark slate body, crisp bright rim
const BACKLIT = (rim = "#cfe4ff", a = Math.PI + .3) => ({ a, rim, rimA: 1, amt: .55, shadow: "#03050c", tint: "#0e1830", tintA: .58, cel: .25 });
// small chip: rounded label with accent dot (screen space)
function chip(g, x, y, label, col, a = 1, align = "left") {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `700 26px ${F.display}`; g.letterSpacing = "4px"; const w = g.measureText(label).width + 64; g.letterSpacing = "0px";
  const x0 = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  g.fillStyle = "rgba(6,10,22,.72)"; rr(g, x0, y - 26, w, 52, 26); g.fill(); g.strokeStyle = rgba(col, .55); g.lineWidth = 1.5; g.stroke();
  circle(g, x0 + 26, y, 6); g.fillStyle = col; g.fill(); glow(g, x0 + 26, y, 22, col, .5);
  text(g, label, x0 + 44, y + 1, { size: 26, w: 700, align: "left", track: 4, col: "#fff" }); g.restore(); return w;
}
// lunar boot print seen at a grazing angle (small, for trails)
function printSmall(g, x, y, s, a, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s * .42); g.globalAlpha = a;
  g.fillStyle = "rgba(20,18,20,.55)"; rr(g, -34, -15, 68, 30, 15); g.fill();
  g.strokeStyle = "rgba(255,240,220,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-26, 15); g.quadraticCurveTo(0, 19, 26, 15); g.stroke();
  g.strokeStyle = "rgba(10,10,12,.45)"; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const xx = -24 + i * 10; g.beginPath(); g.moveTo(xx, -9); g.lineTo(xx + 3, 0); g.lineTo(xx, 9); g.stroke(); }
  g.restore();
}
function fgRocks(S) { S.layer(.62, g => { const R = rng(4); for (let i = 0; i < 5; i++) { const x = [-60, 240, 1500, 1780, 2050][i], y = H * .97 + R() * 40, r = 50 + R() * 70;
  g.fillStyle = "#121113"; ell(g, x, y, r * 1.4, r * .8); g.fill(); g.fillStyle = "rgba(240,228,210,.45)"; ell(g, x - r * .5, y - r * .45, r * .7, r * .3); g.fill(); } }, { blur: 9 }); }
const hud = (g, t, a, l1, l2, col = GOLD) => lowerThird(g, t, a, l1, l2, col);

// debris cloud around a planet centred at cx,cy radius re (2D projected shells)
function debris(g, cx, cy, re, t, dens, o = {}) {
  const R = rng(o.seed || 7), n = Math.round(2600 * dens), tilt = .35;
  for (let i = 0; i < n; i++) { const rad = re * (1.06 + Math.pow(R(), 2) * .5), inc = (R() - .5) * 2.4, w = (.25 + R() * .3) * (re * 1.2 / rad), th = R() * TAU + w * t * .5;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad, y = z * Math.sin(inc), z2 = z * Math.cos(inc), yy = y * Math.cos(tilt) - z2 * Math.sin(tilt), zz = y * Math.sin(tilt) + z2 * Math.cos(tilt);
    if (zz < 0 && Math.hypot(x, yy) < re) continue; if ((zz > 0) !== !!o.front) continue; if (o.skip && o.skip(cx + x, cy + yy)) continue;
    const hot = o.hot && R() < .5; g.fillStyle = hot ? "rgba(255,170,110,.9)" : `rgba(${200 + R() * 55 | 0},${190 + R() * 50 | 0},${180 + R() * 40 | 0},${.5 + R() * .5})`; const sz = 1.4 + R() * 1.8; g.fillRect(cx + x - sz / 2, cy + yy - sz / 2, sz, sz); }
}

export const EXT = {
  surface: {
    grade: { bloom: .6, temp: .05, con: 1.12, sat: 1.05, vig: .62 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, who = sh.who || "stand", dusk = sh.dusk, flare = sh.flare, star = sh.star;
      S.cam = camAt(sh.cam || "driftR", p, E.io2); if (who === "fall" || who === "slip") S.cam = add(S.cam, shake(t, 6, .6));
      // dusk: the sun slides down behind the far mountains and the whole landscape cools
      const set = dusk ? E.io2(inv(D * .08, D * .62, t)) : 0, lit = dusk ? 1 - E.io2(inv(D * .3, D * .7, t)) : 1;
      const starX = lerp(W * .16, W * .8, E.io2(p)), starY = H * .2 - Math.sin(p * Math.PI) * 60;
      const gy = lunar(S, { earth: sh.earth ?? 1, sunA: dusk ? 1 - E.in2(inv(D * .45, D * .7, t)) : 1, lit, sx: dusk ? W * .2 : undefined, sy: dusk ? lerp(H * .36, H * .5, set) : undefined, sr: flare ? 26 : 18, stars: star ? 1 : dusk ? lerp(.55, .9, set) : .55,
        sky: g => {
          if (star) { // the rescue capsule: a bright moving point with a faint trail and a tracking bracket
            g.save(); g.globalCompositeOperation = "lighter"; const n = 26; for (let i = 1; i < n; i++) { const q = E.io2(clamp(p - i * .006)), x = lerp(W * .16, W * .8, q), y = H * .2 - Math.sin(clamp(p - i * .006) * Math.PI) * 60;
              g.fillStyle = `rgba(255,236,190,${.35 * (1 - i / n)})`; circle(g, x, y, 2.6 * (1 - i / n) + .6); g.fill(); } g.restore();
            const tw = .85 + .15 * Math.sin(t * 9); glow(g, starX, starY, 90, "#fff1c8", .55 * tw); glow(g, starX, starY, 26, "#ffffff", .9); circle(g, starX, starY, 4.5); g.fillStyle = "#fff"; g.fill();
            const a = fadeIn(t, D * .25, .6); if (a > 0) { g.strokeStyle = rgba(GOLD, .8 * a); g.lineWidth = 2; const b = 34; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(starX + sx * b, starY + sy * (b - 12)); g.lineTo(starX + sx * b, starY + sy * b); g.lineTo(starX + sx * (b - 12), starY + sy * b); g.stroke(); }
              text(g, "RESCUE CAPSULE", starX + 50, starY - 14, { size: 18, w: 700, track: 4, align: "left", col: GOLD, a }); text(g, "DAY 1,315 · INBOUND", starX + 50, starY + 12, { size: 15, w: 400, track: 3, align: "left", col: "rgba(255,255,255,.7)", a }); } }
          if (flare) { // radiation streaks racing in from the sun side
            g.save(); g.globalCompositeOperation = "lighter"; const R = rng(8); for (let i = 0; i < 60; i++) { const sp = 1 + R() * 1.5, ph = fract(t * .5 * sp + R()), y0 = R() * H * .75, x = lerp(-200, W * 1.2, ph), y = y0 + (x - W * .06) * .05;
              g.strokeStyle = `rgba(255,${120 + R() * 80 | 0},80,${.35 * Math.sin(ph * Math.PI) * fadeIn(t, .4)})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 140 * sp, y - 7 * sp); g.lineTo(x, y); g.stroke(); } g.restore(); } },
        mid: (g, my) => {
          if (sh.pad) { // landing pad (left) and the base a full kilometre away (right)
            const px = W * .3, py = my(px) + 16, bx = W * .78;
            g.fillStyle = "#3e3c39"; ell(g, px, py, 200, 26); g.fill(); g.strokeStyle = rgba(GOLD, .9); g.lineWidth = 3; ell(g, px, py, 150, 19); g.stroke(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; ell(g, px, py, 60, 8); g.stroke();
            lander(g, px, py - 6, .34, { t }); baseModules(g, bx, my(bx) + 8, .2, { t, win: .9 });
            // the blast sheet: dust sprayed flat and fast, long after the landing it still streaks the scene early in the shot
            const bl = 1 - inv(D * .05, D * .4, t); if (bl > 0) { const R = rng(21); for (let i = 0; i < 160; i++) { const sd = R() < .5 ? -1 : 1, ph = fract(t * (.9 + R()) + R()), xx = px + sd * (120 + ph * (500 + R() * 900)), yy = py - 4 - R() * 26 * ph;
              g.strokeStyle = `rgba(230,215,195,${.55 * bl * (1 - ph)})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - sd * 60, yy + 2); g.stroke(); } }
            const k = E.io3(inv(D * .35, D * .75, t)); if (k > 0) { const y = Math.min(py, my(bx)) - 120, x2 = lerp(px, bx, k);
              g.strokeStyle = rgba(GOLD, .9); g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(px, y); g.lineTo(x2, y); g.stroke(); g.setLineDash([]);
              for (const xx of [px, x2]) { g.beginPath(); g.moveTo(xx, y - 16); g.lineTo(xx, y + 16); g.stroke(); }
              text(g, "1 KM", (px + x2) / 2, y - 40, { size: 54, w: 700, col: "#fff", a: k, glow: "rgba(0,0,0,.6)", glowR: 14 });
              text(g, "LANDING PAD", px, py + 52, { size: 20, w: 700, track: 5, col: GOLD, a: k }); text(g, "BASE", bx, my(bx) + 50, { size: 20, w: 700, track: 5, col: CYAN, a: k }); }
          } else baseModules(g, W * .62, my(W * .62) + 8, .34, { t, win: dusk ? lerp(.8, 1.2, set) : .8 });
        },
        near: (g, ny) => { if (who === "walk") { for (let i = 0; i < 16; i++) { const x = W * .14 + i * 92, y = ny(x) - 2 + (i % 2 ? 14 : 0); printSmall(g, x, y, .9, .85, -.05); } } } });
      const L = Object.assign({}, SUITL, dusk ? { rim: lerp(0, 1, lit) > .5 ? "#ffe2b8" : "#9fb8ff", rimA: lerp(.45, .95, lit), tint: "#1a2440", tintA: .45 * (1 - lit) } : {}, flare ? { rim: "#ffb070", tint: "#ff7a30", tintA: .12 } : {});
      S.layer(1.6, g => {
        if (who === "stand") { const n = sh.n ?? 1, ks = ["you", "cmdr", "kenji", "doc", "amara", "tomas"];
          for (let i = 0; i < n; i++) {
            const x = n === 1 ? W * .36 : n === 2 ? W * (.22 + i * .14) : W * (.13 + i * .74 / (n - 1)), sc = n === 1 ? 1.0 : n === 2 ? .92 - i * .05 : .7 - (i % 2) * .05;
            const P = A.idle(t + i * 1.7, i); if (star) { P.head = -.42; P.look = [.2, -1]; if (i === 1 || i === 4) { P.armF = [2.3 + Math.sin(t * 2 + i) * .05, .15]; P.handF = "point"; } if (i === 3) { P.armF = [1.9, 1.6]; } }
            person(g, { x, y: gy(x) + (i % 2) * 8, sc, c: CREW[ks[i % 6]], P, suit: true, slot: i % 2, face: star ? (x < starX ? 1 : -1) : i % 3 ? -1 : 1, cast: { len: sh.longShadow ? 6.5 : 2.4, dir: -1, a: sh.longShadow ? .78 : .6, sq: sh.longShadow ? .3 : .2 }, light: L }); }
          if (sh.longShadow) { const x = W * .36, gx = gy(x), k = fadeIn(t, D * .3, .8); callout(g, x + 560, gx + 12, x + 700, gx - 300, "YOUR SHADOW", "30 METRES", k); } }
        if (who === "hop") { const x = lerp(W * .18, W * .7, p); person(g, { x, y: gy(x), sc: .9, c: CREW.you, P: A.hop(t), suit: true, cast: { len: 2.4, dir: -1, a: .5, sq: .2 }, light: L }); const n = Math.floor(t * .95); for (let k = Math.max(0, n - 2); k <= n; k++) { const lx = lerp(W * .18, W * .7, (k / .95) / S.dur); dustBurst(g, lx, gy(lx), t - k / .95, 30 + k, 40, .7); } }
        if (who === "walk") { const x = lerp(W * .3, W * .56, p); person(g, { x, y: gy(x), sc: .95, c: CREW.you, P: A.walk(t, 0, .6), suit: true, cast: { len: 3, dir: -1, a: .5, sq: .2 }, light: L }); }
        if (who === "fall" || who === "slip") { const tf = who === "fall" ? 1.1 : .9, x = lerp(W * .3, W * .5, clamp(t / tf)), k = E.out3(inv(tf, tf + .5, t)) - (who === "fall" ? .35 * E.io2(inv(D * .65, D, t)) : 0);
          g.save(); g.translate(x, gy(x)); g.rotate(k * (who === "fall" ? 1.35 : -1.3)); const P = t < tf ? A.hop(t) : pose({ armF: [2.2, .4], armB: [1.8, .3], legF: [.6, .4], legB: [-.2, .3], open: .6, smile: who === "fall" ? .6 : -.2, brow: 1 });
          person(g, { x: 0, y: 0, sc: .92, c: who === "slip" ? CREW.tomas : CREW.you, P, suit: true, light: L, shadow: false }); g.restore();
          if (t > tf) dustBurst(g, x + 60, gy(x), t - tf, 77, 90, 1.3);
        }
        if (who === "rover") { const x = lerp(W * .36, W * .72, p); for (let i = 0; i < 12; i++) { const xx = x - 120 - i * 60; g.fillStyle = "rgba(20,18,22,.35)"; g.fillRect(xx, gy(xx) - 2, 40, 6); }
          rover(g, x, gy(x) + 4, .85, { t, face: 1, bucket: true }); g.save(); g.globalCompositeOperation = "lighter"; const R = rng(5); for (let i = 0; i < 14; i++) { const tw = .5 + .5 * Math.sin(t * 4 + i * 2.1); g.fillStyle = `rgba(190,230,255,${.6 * tw})`; g.fillRect(x - 128 + R() * 50, gy(x) - 70 + R() * 12, 2.5, 2.5); } g.restore();
          if (fract(t * 2) < .5) dustBurst(g, x - 70, gy(x), fract(t * .5) * 2, 3, 30, .45); }
        if (flare) { const x = lerp(W * .2, W * .5, E.io2(inv(D * .15, D * .95, t))), base = W * .62; if (x < base - 30) person(g, { x, y: gy(x), sc: .8, c: CREW.kenji, P: A.run(t), suit: true, face: 1, cast: { len: 2.4, dir: -1, a: .5, sq: .2 }, light: L }); }
      });
      fgRocks(S);
      S.screen(g => {
        if (flare) { const k = fadeIn(t, .6); g.fillStyle = rgba("#ff3b20", .12 * k * (.6 + .4 * Math.sin(t * 6))); g.fillRect(0, 0, W, H); hud(g, t, .5, "SOLAR STORM WARNING", "30 MINUTES", RED);
          const s = Math.max(0, 1800 - Math.floor(t * 7)); text(g, String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"), W - 120, 130, { font: F.mono, size: 72, w: 700, align: "right", col: RED, a: k, glow: rgba(RED, .5), glowR: 20 });
          text(g, "TO SHELTER", W - 120, 186, { size: 22, w: 700, align: "right", track: 6, col: "rgba(255,255,255,.75)", a: k }); }
        if (dusk) { hud(g, t, 1.2, "SUN BEHIND THE MOUNTAINS", "BATTERY POWER", CYAN);
          const bk = fadeIn(t, D * .35), lvl = lerp(1, .38, E.io2(inv(D * .4, D, t))), bx = W - 300, by = 110; if (bk > 0) { g.save(); g.globalAlpha = bk;
            g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; rr(g, bx, by, 170, 70, 12); g.stroke(); g.fillStyle = "rgba(255,255,255,.8)"; rr(g, bx + 172, by + 22, 10, 26, 3); g.fill();
            g.fillStyle = lvl < .5 ? "#ff8a3d" : CYAN; rr(g, bx + 8, by + 8, 154 * lvl, 54, 7); g.fill(); text(g, Math.round(lvl * 100) + "%", bx + 85, by + 108, { font: F.mono, size: 34, w: 700, col: "#fff" }); g.restore(); }
          const c = fadeIn(t, D * .66); if (c > 0) { chip(g, 120, 130, "HEAT FOR THE PEOPLE", "#ff8a3d", c); text(g, "OR", 150, 192, { size: 22, w: 700, track: 6, align: "left", col: "rgba(255,255,255,.7)", a: fadeIn(t, D * .74) }); chip(g, 120, 254, "LIGHT FOR THE PLANTS", "#6be38a", fadeIn(t, D * .8)); } }
        if (who === "hop") hud(g, t, .4, "YOUR WEIGHT", "ONE SIXTH OF EARTH", CYAN);
        if (who === "fall") { hud(g, t, .4, "FALLS BEFORE LUNCH", t < 1.3 ? "1" : "2", GOLD); }
        if (who === "slip") hud(g, t, 1.2, "THE ROVER DRIVER", "A CRACKED WRIST", RED);
        if (who === "rover") { hud(g, t, .3, "ROVER", "HAULING ICY SOIL", CYAN); const st = [["ICY SOIL", CYAN], ["WATER", "#4db8ff"], ["OXYGEN", "#6be38a"]];
          st.forEach(([l, c], i) => { const a = fadeIn(t, D * (.12 + i * .28), .5); chip(g, W - 120, 130 + i * 76, l, c, a, "right"); }); }
        if (who === "none" && !sh.pad && !dusk && !flare) hud(g, t, .5, "FULL SUNLIGHT", "A BLACK SKY", CYAN);
        if (sh.pad) hud(g, t, .5, "THE LANDING PAD", "A KILOMETRE FROM THE BASE", GOLD);
        if (who === "walk") hud(g, t, .6, "ONE LAST WALK", "THE OLD FOOTPRINTS", CYAN);
      });
      if (flare) S.post.halo = 1.2;
    },
  },
  earthHang: {
    grade: { bloom: .8, temp: -.05, con: 1.12, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, lapse = sh.wobble;
      S.cam = camAt(lapse ? { from: { z: 1.0 }, to: { z: 1.08 } } : { from: { z: 1.0, y: 10, x: -20 }, to: { z: 1.1, y: -10, x: 20 } }, p, E.io2);
      const ex = lapse ? W * .5 : W * .63, ey = lapse ? H * .42 : H * .4, er = lapse ? 250 : 215;
      // time-lapse: the stars wheel overhead, Earth stays nailed to the same spot while its phase cycles
      S.layer(Infinity, g => { spaceBg(g, "#020309"); if (lapse) { g.save(); g.translate(W * .5, H * 1.4); g.rotate(-t * .05); g.translate(-W * .5, -H * 1.4); starfield(g, 17, 1400, W * 1.6, H * 1.6, .7); g.restore(); } else starfield(g, 17, 1400, W * 1.6, H * 1.6, .7); });
      const ph = lapse ? -1.9 + E.io2(p) * 3.8 : 0, sun = lapse ? [Math.sin(ph), .15, Math.cos(ph)] : [-.85, .2, .5];
      S.layer(9, g => { glow(g, ex, ey, er * 1.9, "#4d8cff", .12); drawPlanet(g, S.planets, ex, ey, er, { rot: 3.1 + t * (lapse ? .4 : .03), tilt: .4, sun, lights: 1, cloudRot: t * .01 }); });
      S.layer(3, g => { terrainLayer(g, "hangRim", { seed: 31, y: H * .8, amp: 60, col: "#4b4844", hi: "#e6dccb", lo: "#0d0c0e", sun: -1, craters: 5, light: "#ffe7c2" });
        if (sh.people) [["you", .3, 0, .82], ["cmdr", .41, 1, .76]].forEach(([k, x, i, sc]) => { const X = W * x, P = A.idle(t + i * 2, i); P.head = -.08;
          person(g, { x: X, y: ridgeY(31, H * .8, 60, X) + 14, sc, c: CREW[k], P, suit: true, view: "back", slot: i, light: { a: -.75, rim: "#d8e8ff", rimA: 1, amt: .6, shadow: "#03050c", tint: "#1a2848", tintA: .38, cel: .35 } }); }); });
      if (lapse) S.screen(g => { hud(g, t, .8, "EARTH IN THE SKY", "NEVER RISES · NEVER SETS", CYAN);
        const day = Math.round(lerp(1, 120, E.io2(p))); text(g, "DAY " + day, W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: CYAN, a: fadeIn(t, .3) });
        text(g, "MONTH AFTER MONTH", W - 120, 172, { size: 20, w: 700, align: "right", track: 6, col: "rgba(255,255,255,.7)", a: fadeIn(t, D * .4) }); });
      else if (sh.people && sh.seg !== "A1") S.screen(g => hud(g, t, 1, "ON THE HORIZON", "LOW AND BLUE", CYAN));
    },
  },
  signal: {
    grade: { bloom: .8, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, mode = sh.mode || "distance"; S.cam = camAt("push", p);
      const ships = mode === "ships", ex = W * .2, mx = W * .8, cy = H * .5, er = ships ? 170 : 150, mr = ships ? 82 : 64;
      S.layer(Infinity, g => { spaceBg(g, "#03050b"); starfield(g, 22, 1300, W * 1.6, H * 1.6, .6); });
      S.layer(2, g => {
        glow(g, ex, cy, er * 2, "#3d7dff", .12);
        drawPlanet(g, S.planets, ex, cy, er, { rot: 2.2 + t * .04, tilt: .4, sun: [-.3, .2, .9], cloudRot: t * .01 });
        drawPlanet(g, S.planets, mx, cy, mr, { moon: true, rot: 1 + t * .01, tilt: -.3, sun: [-.6, .1, .8] });
        const la = fadeIn(t, .2); text(g, "EARTH", ex, cy + er + 44, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)", a: la }); text(g, "MOON", mx, cy + mr + 44, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)", a: la });
        if (ships) {
          // the base at the south pole
          const bx = mx + 8, by = cy + mr * .9; circle(g, bx, by, 6); g.fillStyle = GOLD; g.fill(); g.strokeStyle = rgba(GOLD, .7 * (1 - fract(t * .8))); g.lineWidth = 2; circle(g, bx, by, 6 + fract(t * .8) * 30); g.stroke();
          const out = [[ex + er * .75, cy - er * .66], [W / 2, cy - 400], [mx - mr * .6, cy - mr * .8]], back = [[mx - mr * .6, cy + mr * .8], [W / 2, cy + 400], [ex + er * .75, cy + er * .66]], cargo = [[ex + er, cy - 20], [W / 2, cy - 140], [mx - mr, cy - 10]];
          const u1 = E.io2(inv(D * .04, D * .36, t)), u2 = E.io2(inv(D * .34, D * .64, t));
          route(g, out, u1, "#ffffff", fadeIn(t, D * .02)); route(g, back, u2, "#7fd8ff", fadeIn(t, D * .32));
          if (u1 > 0 && u1 < 1) shipAt(g, out, u1, "crew", t); if (u2 > 0 && u2 < 1) shipAt(g, back, u2, "crew", t);
          text(g, "A SHIP BRINGS YOU", W / 2, cy - 270, { size: 30, w: 700, track: 6, a: fadeIn(t, D * .06), col: "#fff" });
          text(g, "A SHIP TAKES YOU HOME", W / 2, cy + 280, { size: 30, w: 700, track: 6, a: fadeIn(t, D * .36), col: CYAN });
          const c0 = D * .58; route(g, cargo, clamp((t - c0) / 1.2), GOLD, fadeIn(t, c0 - .2));
          for (let k = 0; k < 4; k++) { const u = (t - c0 - k * .85) / 1.7; if (u > 0 && u < 1) shipAt(g, cargo, E.io2(u), "cargo", t); }
          const ca = fadeIn(t, c0 + .2); if (ca > 0) { text(g, "CARGO LANDERS", W / 2, cy + 40, { size: 34, w: 700, track: 6, col: GOLD, a: ca }); text(g, "FOOD · EVERY FEW MONTHS", W / 2, cy + 86, { size: 22, w: 400, track: 6, col: "rgba(255,255,255,.75)", a: fadeIn(t, c0 + .6) }); }
        }
        if (mode === "distance") { const k = E.out3(inv(.2, D * .5, t)), y = cy + er + 110;
          g.strokeStyle = rgba(GOLD, .35); g.lineWidth = 2; g.setLineDash([6, 10]); g.beginPath(); g.moveTo(ex, y); g.lineTo(mx, y); g.stroke(); g.setLineDash([]);
          g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(ex, y); g.lineTo(lerp(ex, mx, k), y); g.stroke(); for (const xx of [ex, lerp(ex, mx, k)]) { g.beginPath(); g.moveTo(xx, y - 12); g.lineTo(xx, y + 12); g.stroke(); }
          text(g, Math.round(384400 * k).toLocaleString("en-US") + " km", W / 2, y + 56, { font: F.mono, size: 52, w: 700, col: GOLD });
          const th = D * .52, hit = fadeIn(t, th, .3); if (hit > 0) { const a = t - th; for (let i = 0; i < 3; i++) { const r = er * (1.05 + fract(a * .6 + i / 3) * .9); g.strokeStyle = rgba(RED, .55 * (1 - fract(a * .6 + i / 3))); g.lineWidth = 3; circle(g, ex, cy, r); g.stroke(); }
            glow(g, ex + er * .55, cy - er * .55, 140, "#ff6a3a", hit * (.6 + .4 * Math.sin(t * 8)));
            text(g, "DAY 71", ex, cy - er - 70, { size: 46, w: 700, col: RED, a: hit, track: 4 }); }
          const lk = fadeIn(t, D * .72, .5); if (lk > 0) { lockIcon(g, mx, cy - mr - 90, 1, lk); text(g, "4 YEARS · NO WAY HOME", mx, cy - mr - 170, { size: 26, w: 700, track: 6, col: "#fff", a: lk }); } }
        if (mode === "delay") { // you speak on the Moon; 1.28 s later it reaches Earth; the reply takes 1.28 s back
          const T = 1.28, t0 = D * .12, t1 = t0 + T, t2 = t1 + .7, t3 = t2 + T;
          const leg = t < t1 ? 0 : t < t2 ? 1 : t < t3 ? 2 : 3, k = leg === 0 ? inv(t0, t1, t) : leg === 2 ? inv(t2, t3, t) : 0;
          const x0 = mx - mr - 10, x1 = ex + er + 10;
          g.strokeStyle = "rgba(127,216,255,.18)"; g.setLineDash([6, 12]); g.lineWidth = 2; g.beginPath(); g.moveTo(x1, cy); g.lineTo(x0, cy); g.stroke(); g.setLineDash([]);
          if ((leg === 0 && t > t0) || leg === 2) { const there = leg === 0, x = there ? lerp(x0, x1, k) : lerp(x1, x0, k), dir = there ? -1 : 1, col = there ? CYAN : GOLD;
            for (let i = 0; i < 4; i++) { g.strokeStyle = rgba(col, .8 - i * .18); g.lineWidth = 4 - i * .6; g.beginPath(); g.arc(x - dir * i * 22, cy, 22 + i * 10, dir > 0 ? -.7 : Math.PI - .7, dir > 0 ? .7 : Math.PI + .7); g.stroke(); }
            g.strokeStyle = rgba(col, .5); g.lineWidth = 3; g.beginPath(); g.moveTo(there ? x0 : x1, cy); g.lineTo(x, cy); g.stroke(); glow(g, x, cy, 70, col, .8);
            text(g, (k * T).toFixed(2) + " s", W / 2, cy + 120, { font: F.mono, size: 64, w: 700, col }); }
          if (leg === 1 || leg === 3) text(g, leg === 1 ? "1.28 s" : "2.6 s ROUND TRIP", W / 2, cy + 120, { font: F.mono, size: leg === 1 ? 64 : 48, w: 700, col: leg === 1 ? CYAN : GOLD });
          text(g, "“I love you.”", mx, cy - mr - 70, { font: F.serif, size: 44, w: 400, col: "#fff", a: fadeIn(t, t0 - .5, .4) });
          text(g, "you wait…", W / 2, cy - 90, { font: F.serif, size: 34, w: 400, col: "rgba(255,255,255,.6)", a: fadeIn(t, t0 + .5, .5) * (1 - fadeIn(t, t2 + .3, .4)) });
          text(g, "“I love you too.”", ex, cy - er - 60, { font: F.serif, size: 44, w: 400, col: GOLD, a: fadeIn(t, t1 + .1, .4) });
          const ba = fadeIn(t, t3, .4); if (ba > 0) { glow(g, mx, cy, mr * 2.2, GOLD, .35 * ba * (1 - inv(t3, t3 + 1.2, t))); } }
      });
      if (mode === "delay") S.screen(g => hud(g, t, .4, "CALLS HOME", "A LITTLE OVER 1 SECOND EACH WAY", CYAN));
    },
  },
  debrisEarth: {
    grade: { bloom: .8, temp: -.1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, mode = sh.mode || "grow", rk = mode === "rocket", gap = mode === "gap", life = mode === "earthLife";
      const cx = life ? W * .56 : W * .5, cy = H * .55, re = mode === "meteors" ? 1400 : life ? 480 : mode === "cleanup" ? 250 : 300;
      const ry = mode === "meteors" ? H * .55 + 1400 - 260 : life ? H * .56 : mode === "cleanup" ? H * .64 : cy;
      const dens = { grow: lerp(.15, 1, E.io2(inv(.3, D * .8, t))), rocket: 1, gap: .55, clear: lerp(.8, .25, E.io2(p)), cleanup: .45, earthLife: 0, meteors: 0 }[mode];
      // launch path (rocket / gap): from the surface, curving out through the shell
      const a0 = -1.15, path = k => { const r = re * (1 + 1.05 * k), a = a0 + .28 * k; return [cx + Math.cos(a) * r, ry + Math.sin(a) * r * .92]; };
      const kR = rk ? E.in2(inv(.2, D * .96, t)) * .8 + inv(.2, D * .96, t) * .2 : gap ? E.io2(inv(D * .55, D, t)) : 0;
      if (rk) { const [px, py] = path(kR); const f = E.io2(p) * .55; S.cam = { x: (px - W / 2) * f, y: (py - H / 2) * f, z: 1 + E.io2(p) * .45, r: 0 }; }
      else S.cam = camAt({ from: { z: 1 }, to: { z: 1.1 } }, p, E.io2);
      const dep = rk ? 1 : 5;
      const laneW = gap ? 46 * E.io2(inv(D * .08, D * .45, t)) : 0, [lx0, ly0] = path(0), [lx1, ly1] = path(1);
      const skip = laneW > 0 ? (x, y) => { const vx = lx1 - lx0, vy = ly1 - ly0, u = clamp(((x - lx0) * vx + (y - ly0) * vy) / (vx * vx + vy * vy)), dx = x - (lx0 + vx * u), dy = y - (ly0 + vy * u); return dx * dx + dy * dy < laneW * laneW; } : null;
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 14, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(dep, g => debris(g, cx, ry, re, t, dens, { skip }));
      S.layer(dep, g => drawPlanet(g, S.planets, cx, ry, re, { rot: (life ? 4.6 : 1.2) + t * .02, tilt: .4, sun: life ? [.9, .1, -.3] : [-.8, .3, .5], lights: 1, cloudRot: t * .01 }));
      S.layer(dep, g => {
        if (mode === "gap") { const k = laneW / 46;
          g.save(); g.globalCompositeOperation = "lighter"; const nx = -(ly1 - ly0), ny = lx1 - lx0, nl = Math.hypot(nx, ny), ox = nx / nl * laneW, oy = ny / nl * laneW;
          g.fillStyle = rgba("#6be38a", .07 * k); g.beginPath(); g.moveTo(lx0 + ox, ly0 + oy); g.lineTo(lx1 + ox, ly1 + oy); g.lineTo(lx1 - ox, ly1 - oy); g.lineTo(lx0 - ox, ly0 - oy); g.fill();
          g.strokeStyle = rgba("#6be38a", .75 * k); g.lineWidth = 2; g.setLineDash([12, 10]); g.lineDashOffset = -t * 30; for (const s of [1, -1]) { g.beginPath(); g.moveTo(lx0 + ox * s, ly0 + oy * s); g.lineTo(lx1 + ox * s, ly1 + oy * s); g.stroke(); } g.setLineDash([]);
          const ang = Math.atan2(ly1 - ly0, lx1 - lx0); for (let i = 0; i < 6; i++) { const u = fract(i / 6 + t * .25), x = lerp(lx0, lx1, u), y = lerp(ly0, ly1, u); g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = rgba("#6be38a", .8 * k * Math.sin(u * Math.PI)); g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -12); g.lineTo(4, 0); g.lineTo(-8, 12); g.stroke(); g.restore(); }
          g.restore();
          text(g, "THE GAP", lx1 + 40, ly1 + 10, { size: 30, w: 700, track: 8, align: "left", col: "#6be38a", a: fadeIn(t, D * .3) });
          if (kR > 0) { const [x, y] = path(kR), [x2, y2] = path(Math.max(0, kR - .02)); trail(g, path, kR, .4, "#bff5cf"); miniRocket(g, x, y, Math.atan2(y - y2, x - x2), .55, t); } }
        debris(g, cx, ry, re, t, dens, { front: true, skip });
        if (rk) { const [x, y] = path(kR), [x2, y2] = path(Math.max(0, kR - .02)), ang = Math.atan2(y - y2, x - x2), rr0 = re * (1 + 1.05 * kR);
          trail(g, path, kR, .5, "#ffe2b8"); miniRocket(g, x, y, ang, .7, t);
          // inside the shell: impacts flash around the rocket
          const inS = rr0 > re * 1.05 && rr0 < re * 1.6, R = rng(Math.floor(t * 7) + 3);
          if (inS) for (let i = 0; i < 3; i++) { const ph = fract(t * 7), hx = x + (R() - .5) * 70, hy = y + (R() - .5) * 70, a = (1 - ph) * (R() < .7 ? 1 : 0); if (a <= 0) continue;
            glow(g, hx, hy, 46 + R() * 40, R() < .5 ? "#ffd28a" : "#ffffff", a); g.strokeStyle = `rgba(255,230,180,${a})`; g.lineWidth = 2; for (let j = 0; j < 5; j++) { const aa = R() * TAU, l = 10 + R() * 24; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(aa) * l, hy + Math.sin(aa) * l); g.stroke(); } }
          S.post.flash = inS ? .06 * (fract(t * 7) < .15 ? 1 : 0) : 0; }
        if (mode === "meteors") { const R = rng(3); for (let i = 0; i < 18; i++) { const sp = .18 + R() * .2, ph = fract(t * sp + R()), th = -2.3 + R() * 1.6, r = re * (1.075 - .07 * ph), a = th + ph * .05 * (R() < .5 ? 1 : -1);
            const x = cx + Math.cos(a) * r, y = ry + Math.sin(a) * r, x2 = cx + Math.cos(a - .012) * (r + re * .012), y2 = ry + Math.sin(a - .012) * (r + re * .012), b = Math.sin(ph * Math.PI) * clamp(ph * 3);
            const gr = g.createLinearGradient(x2 - (x - x2) * 6, y2 - (y - y2) * 6, x, y); gr.addColorStop(0, "rgba(255,180,90,0)"); gr.addColorStop(1, `rgba(255,236,200,${b})`);
            g.strokeStyle = gr; g.lineWidth = 3; g.beginPath(); g.moveTo(x2 - (x - x2) * 6, y2 - (y - y2) * 6); g.lineTo(x, y); g.stroke(); glow(g, x, y, 30, "#ffb35a", b); } }
        if (mode === "cleanup") cleanupCards(g, t, D, cx, ry, re);
      });
      S.screen(g => {
        if (mode === "grow") { text(g, "WEEK " + (1 + Math.min(2, Math.floor(p * 3))), W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: GOLD }); hud(g, t, .6, "FRAGMENTS IN ORBIT", Math.round(lerp(40000, 380000, dens)).toLocaleString("en-US")); }
        if (rk) { hud(g, t, .5, "EVERY LAUNCH", "FLIES STRAIGHT THROUGH IT", RED); }
        if (gap) hud(g, t, .5, "MISSION CONTROL FINDS", "A GAP", "#6be38a");
        if (mode === "clear") { hud(g, t, .5, "EVERY MONTH", "FEWER FRAGMENTS", "#6be38a"); text(g, Math.round(lerp(300000, 95000, E.io2(p))).toLocaleString("en-US"), W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: "#6be38a" }); text(g, "FRAGMENTS LEFT", W - 120, 170, { size: 20, w: 700, track: 6, align: "right", col: "rgba(255,255,255,.7)" }); }
        if (life) { const it = [["GPS", "PATCHY", GOLD], ["WEATHER FORECASTS", "WORSE", GOLD], ["SATELLITE TV", "DARK", RED], ["THE LIGHTS", "STAY ON", "#6be38a"]];
          it.forEach(([a, b, c], i) => { const k = E.out3(inv(D * (.1 + i * .13), D * (.1 + i * .13) + .5, t)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate((1 - k) * -40, 0); g.fillStyle = "rgba(5,8,16,.66)"; rr(g, 100, 190 + i * 124, 480, 98, 14); g.fill(); g.fillStyle = c; g.fillRect(100, 190 + i * 124, 6, 98);
            text(g, a, 132, 222 + i * 124, { size: 22, w: 400, track: 4, align: "left", col: "rgba(255,255,255,.75)" }); text(g, b, 132, 260 + i * 124, { size: 36, w: 700, align: "left", col: c }); g.restore(); });
          const lk = fadeIn(t, D * .7, .6); if (lk > 0) { const mx = W - 250, my = 230; g.save(); g.globalAlpha = lk; drawPlanet(g, S.planets, mx, my, 70, { moon: true, rot: 1, tilt: -.3, sun: [-.6, .1, .8] }); g.restore(); lockIcon(g, mx, my + 6, .9, lk);
            text(g, "FOR YOU", mx, my + 116, { size: 22, w: 400, track: 6, col: "rgba(255,255,255,.75)", a: lk }); text(g, "A LOCKED DOOR", mx, my + 156, { size: 36, w: 700, col: RED, a: lk }); } }
        if (mode === "meteors") hud(g, t, .6, "OLD FRAGMENTS BURN UP", "AS SHOOTING STARS");
      });
    },
  },
  satCollision: {
    grade: { bloom: .9, con: 1.12, vig: .7 },
    draw(S) {
      const { t, p } = S, D = S.dur, hit = 2.2; S.cam = camAt({ from: { z: 1 }, to: { z: 1.15 } }, p, E.io2); if (t > hit) S.cam = add(S.cam, shake(t, 18 * Math.max(0, 1 - (t - hit) / 1.5), 3));
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 41, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(12, g => { glow(g, W * .5, H * 1.78 - 1150, 900, "#4d8cff", .2); drawPlanet(g, S.planets, W * .5, H * 1.78, 1150, { rot: 2.4 + t * .01, tilt: .3, sun: [-.3, .6, .75], cloudRot: t * .006, lights: 1 }); });
      S.layer(1.5, g => {
        const k = clamp(t / hit), cx = W * .5, cy = H * .42;
        // the two orbits, crossing
        g.strokeStyle = "rgba(127,216,255,.18)"; g.lineWidth = 2; g.setLineDash([8, 12]); g.beginPath(); g.moveTo(-200, cy - 140); g.quadraticCurveTo(cx - 300, cy - 40, cx, cy); g.quadraticCurveTo(cx + 300, cy + 40, W + 200, cy + 60); g.stroke();
        g.strokeStyle = "rgba(255,207,90,.18)"; g.beginPath(); g.moveTo(W + 200, cy + 180); g.quadraticCurveTo(cx + 300, cy + 60, cx, cy); g.quadraticCurveTo(cx - 300, cy - 60, -200, cy - 40); g.stroke(); g.setLineDash([]);
        if (t < hit) { satellite(g, lerp(-200, cx - 60, k), lerp(cy - 120, cy, k), .9, .3 + t * .2, "#d8a63a"); satellite(g, lerp(W + 200, cx + 60, k), lerp(cy + 160, cy, k), .8, -.5 - t * .15, "#b9c3cf"); }
        else { const a = t - hit, R = rng(5), sp0 = 1 - Math.exp(-a * 1.3);
          for (let i = 0; i < 320; i++) { const ang = R() * TAU, sp = 120 + R() * 620, drift = 40 + R() * 80, x = cx + Math.cos(ang) * sp * sp0 + a * drift, y = cy + Math.sin(ang) * sp * sp0 * .7 + a * drift * .12, s = 1.5 + R() * 6;
            g.save(); g.translate(x, y); g.rotate(a * (R() * 10 - 5)); g.fillStyle = R() < .4 ? "#d8a63a" : R() < .5 ? "#3c5a8a" : "#c9cdd3"; g.fillRect(-s, -s * .6, s * 2, s * 1.2); g.restore();
            if (i < 40 && a < 1.5) { g.strokeStyle = `rgba(255,220,170,${.5 * (1 - a / 1.5)})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(ang) * 40, y - Math.sin(ang) * 28); g.stroke(); } }
          glow(g, cx, cy, 600 * Math.max(0, 1 - a * .8) + 80, "#ffe2b0", Math.max(0, 1 - a * .6)); }
      });
      S.post.flash = t > hit ? Math.max(0, 1 - (t - hit) / .35) * .9 : 0;
      S.screen(g => { hud(g, t, .4, "LOW EARTH ORBIT", "TWO OLD SATELLITES COLLIDE");
        const a1 = fadeIn(t, hit + .8); if (a1 > 0) { text(g, "≈ 8 KM / S", W - 120, 130, { font: F.mono, size: 64, w: 700, align: "right", col: GOLD, a: a1 }); text(g, "EVERY FRAGMENT", W - 120, 190, { size: 22, w: 700, track: 6, align: "right", col: "rgba(255,255,255,.75)", a: a1 }); }
        const a2 = fadeIn(t, Math.max(hit + 2, D * .72)); if (a2 > 0) chip(g, W - 120, 260, "10× A RIFLE BULLET", RED, a2, "right"); });
    },
  },
  launch: {
    grade: { bloom: .5, th: .9, temp: .1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, ph = sh.phase || "pad", night = ph === "night";
      const lift = ph === "liftoff" ? Math.max(0, t - 1.4) : ph === "night" ? Math.max(0, t - 1) : 0;
      S.cam = camAt(ph === "ascent" ? { from: { z: 1, y: -40 }, to: { z: 1.05, y: -80 } } : { from: { z: 1 }, to: { z: 1.08 } }, p);
      if (ph === "liftoff" || ph === "night" || ph === "ascent") S.cam = add(S.cam, shake(t, ph === "ascent" ? 6 : 14 * clamp(lift), 2.5));
      const ry = ph === "ascent" ? H * .55 : H * .86 - lift * lift * 60;
      S.layer(Infinity, g => {
        const top = ph === "ascent" ? lerp(0, 1, p) : 0;
        g.fillStyle = night ? lgrad(g, 0, -H, 0, H, [[0, "#02040c"], [1, "#0c1630"]]) : lgrad(g, 0, -H, 0, H, [[0, mix3("#14203c", "#05070f", top)], [.55, mix3("#6a4a6a", "#0b1430", top)], [.85, mix3("#d8794a", "#1a2a50", top)], [1, mix3("#f0a060", "#1a2a50", top)]]); g.fillRect(-W, -H, W * 3, H * 3);
        if (night || top > .5) starfield(g, 51, 900, W * 1.6, H * 1.6, night ? .8 : top - .4);
      });
      if (ph !== "ascent") S.layer(6, g => { g.fillStyle = night ? "#060a14" : "#2b2a3a"; g.beginPath(); g.moveTo(-W, H * .86); for (let x = -W; x < W * 2; x += 80) g.lineTo(x, H * .84 - Math.abs(fbm1(x * .003)) * 50); g.lineTo(W * 2, H * 1.2); g.lineTo(-W, H * 1.2); g.fill();
        g.fillStyle = night ? "#0e1a2e" : "#3c5f80"; g.fillRect(-W, H * .88, W * 3, H); });
      S.layer(1.4, g => {
        const x = W * .5;
        if (ph !== "ascent") { g.fillStyle = "#2a2a30"; g.fillRect(x + 90, H * .86 - 800, 50, 800); g.strokeStyle = "#3a3a42"; g.lineWidth = 5; for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(x + 90, H * .86 - k * 50); g.lineTo(x + 140, H * .86 - k * 50 - 50); g.stroke(); }
          g.fillStyle = "#3a3a42"; g.fillRect(x - 200, H * .86, 400, 30); for (let k = 0; k < 6; k++) { g.fillStyle = "#ff3b30"; circle(g, x + 115, H * .86 - 120 - k * 130, 4); g.fill(); glow(g, x + 115, H * .86 - 120 - k * 130, 20, "#ff3b30", .5 * (Math.sin(t * 3 + k) > 0)); } }
        const fl = ph === "pad" ? 0 : ph === "ascent" ? .8 : clamp((t - .6) / .8);
        rocket(g, x, ry, ph === "ascent" ? .55 : 1, { t, flame: fl });
        if (ph === "ascent") { for (let i = 0; i < 30; i++) { const yy = ry + 220 + i * 40; g.fillStyle = `rgba(255,240,220,${.25 * (1 - i / 30)})`; circle(g, x + Math.sin(i * .7 + t) * 6 * i * .3, yy, 18 + i * 4); g.fill(); } }
        // smoke clouds billowing from the pad
        if (ph !== "pad" && ph !== "ascent") { const R = rng(9), DD = S.dur, ps = [];
          for (let i = 0; i < 64; i++) { const sd = R() < .5 ? -1 : 1, t0 = .5 + R() * 1.4, sp = .55 + R() * .9, rr0 = R(), ry0 = R(), age = Math.max(0, t - t0), u = 1 - Math.exp(-age * sp / Math.max(2.5, DD * .35));
            if (age <= 0) continue; const r = (50 + rr0 * 110) * (.35 + u * 1.9), xx = x + sd * (50 + u * (260 + rr0 * 820)), yy = H * .86 - 10 - ry0 * 170 * u - r * .25 + Math.sin(t * .4 + i) * 6; ps.push([yy, xx, r, u, i]); }
          ps.sort((a, b) => a[0] - b[0]);
          for (const [yy, xx, r, u, i] of ps) { const lit = night ? [150, 112, 92] : [222, 206, 196], dk = night ? [52, 40, 40] : [118, 108, 112];
            const gr = g.createRadialGradient(xx - r * .25, yy - r * .4, r * .1, xx, yy, r);
            gr.addColorStop(0, `rgba(${lit},.95)`); gr.addColorStop(.65, `rgba(${dk.map((c, k) => (c + lit[k]) >> 1)},.9)`); gr.addColorStop(1, `rgba(${dk},0)`);
            g.fillStyle = gr; circle(g, xx, yy, r); g.fill();
            const f = (1 - u) * fl; if (f > .02) { g.fillStyle = `rgba(255,${night ? 140 : 160},70,${.35 * f})`; circle(g, xx, yy + r * .35, r * .7); g.fill(); } }
          glow(g, x, H * .84, 420, "#ffb35a", .45 * fl); }
        if (ph === "pad") { const R = rng(2); for (let i = 0; i < 10; i++) { const a = fract(t * .3 + R()), xx = x + (R() - .5) * 60 + a * 60, yy = H * .86 - 260 - R() * 300 - a * 60; g.fillStyle = `rgba(255,255,255,${.25 * (1 - a)})`; circle(g, xx, yy, 20 + a * 60); g.fill(); } }
      });
      S.screen(g => {
        if (ph === "pad") { text(g, "KENNEDY SPACE CENTER · FLORIDA", 120, 110, { size: 26, w: 400, track: 6, align: "left", a: fadeIn(t, .3) * .85 }); text(g, "T−" + Math.max(0, 10 - Math.floor(t * 1.4)), W - 120, 120, { font: F.mono, size: 64, w: 700, align: "right", col: GOLD }); }
        if (ph === "ascent") { const gF = lerp(1, 3, E.in2(clamp(t / (S.dur * .75)))); hud(g, t, .2, "G-FORCE", gF.toFixed(1) + " G", gF > 2.5 ? RED : GOLD); chip(g, 120, 130, "TALLER THAN A 30-STOREY BUILDING", GOLD, fadeIn(t, .3) * (1 - fadeIn(t, S.dur * .55))); text(g, "MAIN ENGINE CUTOFF · 8 MIN", W - 120, 120, { size: 24, w: 600, align: "right", track: 4, a: fadeIn(t, S.dur * .8) }); }
        if (ph === "night") hud(g, t, .6, "THE RESCUE", "EXTRA SHIELDING", GOLD);
        if (ph === "liftoff") { const k = fadeIn(t, .3); text(g, "LIFTOFF", W - 120, 120, { size: 44, w: 700, align: "right", track: 10, a: k * fadeIn(t, 1.4) }); }
      });
      if (ph === "liftoff") S.post.flash = Math.max(0, .25 - Math.abs(t - .9)) * 1.6;
    },
  },
  capsuleOut: {
    grade: { bloom: .8, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, home = sh.home;
      S.cam = camAt(home ? { from: { z: 1 }, to: { z: 1.14, x: 40, y: 20 } } : { from: { z: 1, x: -30 }, to: { z: 1.1, x: 30 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 61, 1500, W * 1.6, H * 1.6, .7); });
      if (home) {
        // re-entry: the capsule falls toward a huge Earth, heat shield first, a plasma sheath building around it
        const ex = W * .74, ey = H * 1.05, er = 640;
        S.layer(6, g => { glow(g, ex, ey, er * 1.5, "#4d8cff", .18); drawPlanet(g, S.planets, ex, ey, er, { rot: 4.4 + t * .03, tilt: .4, sun: [-.7, .45, .55], cloudRot: t * .01, lights: 1 }); });
        S.layer(1.5, g => { const k = E.in2(p), x = lerp(W * .22, W * .4, k), y = lerp(H * .26, H * .42, k), dx = .78, dy = .62, rot = Math.atan2(-dx, dy), heat = E.in2(inv(D * .15, D, t));
          g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 40; i++) { const d = 40 + i * 12, w = 70 + i * 4.5; g.fillStyle = `rgba(255,${150 - i * 2},${70 - i},${.09 * heat * (1 - i / 40)})`; ell(g, x - dx * d, y - dy * d, w, w * .6, Math.atan2(dy, dx)); g.fill(); } g.restore();
          glow(g, x + dx * 60, y + dy * 60, 200, "#ff8a3d", .8 * heat); glow(g, x + dx * 70, y + dy * 70, 70, "#fff2d0", .7 * heat);
          capsuleCraft(g, x, y, .95, { rot, gold: true });
          g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = `rgba(255,200,130,${.85 * heat})`; g.lineWidth = 6; g.beginPath(); g.moveTo(-118, 12); g.quadraticCurveTo(0, 36, 118, 12); g.stroke(); g.restore(); });
        S.screen(g => { hud(g, t, .5, "THREE DAYS LATER", "RE-ENTRY", "#ff8a3d"); });
        return;
      }
      S.layer(9, g => { const r = (sh.earth || 150) * lerp(1, .82, p); glow(g, W * .76, H * .32, r * 2, "#4d8cff", .14); drawPlanet(g, S.planets, W * .76, H * .32, r, { rot: 2.6 + t * .03, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01, lights: 1 }); });
      S.layer(1.8, g => { const x = lerp(W * .3, W * .38, p), y = H * .58, rot = -.15 + Math.sin(t * .4) * .03;
        glow(g, x, y, 260, "#cfe4ff", .08); capsuleCraft(g, x, y, 1.25, { rot });
        // the window: warm cabin light, a tiny figure looking back
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(1.25, 1.25); glow(g, 0, -85, 50, "#ffcf8a", .45); g.fillStyle = "rgba(255,200,130,.55)"; rr(g, -18, -96, 36, 22, 6); g.fill(); g.restore();
        // RCS puffs: tiny attitude jets
        const ph = fract(t * .7); if (ph < .3) { const a = 1 - ph / .3; g.save(); g.translate(x, y); g.rotate(rot); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(220,235,255,${.5 * a})`; ell(g, -150 - ph * 120, -60, 30 + ph * 60, 10 + ph * 16); g.fill(); g.restore(); } });
      S.screen(g => hud(g, t, .6, "DAY 2 OF 3", "LOOKING BACK AT EARTH", CYAN));
    },
  },
  landing: {
    grade: { bloom: .75, temp: .05, con: 1.12, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, ph = sh.phase || "descent";
      if (ph === "blast") {
        S.cam = add(camAt("push", p), shake(t, 10, 3));
        const gy = lunar(S, { earth: 0, sx: W * .1 });
        const h = lerp(260, 60, E.io2(clamp(t / (D * .7))));
        S.layer(1.6, g => { const x = W * .5, R = rng(13);
          for (let i = 0; i < 420; i++) { const sd = R() < .5 ? -1 : 1, sp = 600 + R() * 1400, ph2 = fract(t * (1 + R()) + R()), xx = x + sd * (40 + ph2 * sp), yy = gy(x) - R() * 50 * ph2;
            g.strokeStyle = `rgba(230,215,195,${.6 * (1 - ph2)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - sd * 70, yy + 4); g.stroke(); }
          g.fillStyle = "rgba(230,215,195,.25)"; ell(g, x, gy(x) - 20, 700, 60); g.fill();
          lander(g, x, gy(x) - h, 1.05, { t, thrust: 1 }); });
        S.screen(g => { hud(g, t, .4, "ENGINE BLAST", "FASTER THAN A BULLET", RED); text(g, "THE LAST 100 M", W - 120, 120, { size: 30, w: 700, track: 6, align: "right", a: fadeIn(t, .3) }); });
        return;
      }
      const cargo = ph === "cargo";
      S.cam = camAt({ from: { z: 1.0, y: -20 }, to: { z: 1.08, y: 10 } }, p);
      const gy = lunar(S, { earth: cargo ? 1 : 1, ex: cargo ? W * .24 : W * .82, ey: H * .22, er: 50, mid: cargo ? (g, my) => baseModules(g, W * .2, my(W * .2) + 8, .22, { t }) : undefined });
      S.layer(1.6, g => { const sc = cargo ? 1.15 : 1, x = cargo ? lerp(W * .66, W * .6, p) : W * .58, ground = gy(x), land = E.out2(clamp(t / (D * .92))), y = lerp(ground - 720, ground - 34 * sc, land);
        const near = clamp(1 - (ground - y) / 420); if (near > 0) { dustBurst(g, x, ground, fract(t * 1.3) * 1.5, Math.floor(t * 1.3), 70, 1.6); g.fillStyle = `rgba(230,215,195,${.18 * near})`; ell(g, x, ground - 10, 460 * near, 40 * near); g.fill(); }
        g.fillStyle = `rgba(0,0,0,${.45 * near})`; ell(g, x, ground + 4, 150 * sc, 16); g.fill();
        lander(g, x, y, sc, { t, thrust: .85 * (1 - inv(D * .9, D, t)), cargo });
        if (cargo) { g.save(); g.translate(x, y); g.scale(sc, sc); for (const sd of [-1, 1]) { g.fillStyle = "#c9a24a"; rr(g, sd * 92 - 30, -112, 60, 70, 6); g.fill(); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(sd * 92 - 30, -80, 60, 6); g.strokeStyle = "#6c717a"; g.lineWidth = 3; g.strokeRect(sd * 92 - 30, -112, 60, 70); text(g, "FOOD", sd * 92, -95, { size: 15, w: 700, track: 2, col: "#3a2a10" }); } g.restore(); } });
      fgRocks(S);
      S.screen(g => { if (cargo) { hud(g, t, .5, "CARGO LANDER", "FOOD EVERY FEW MONTHS"); } else hud(g, t, .5, "SHACKLETON CRATER", "LUNAR SOUTH POLE", CYAN); });
    },
  },
  capsuleLanding: {
    grade: { bloom: .7, temp: .1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, ph = sh.phase || "land";
      if (ph === "seats") return capsuleSeats(S, sh);
      S.cam = camAt(ph === "hatch" ? { from: { z: 1.04, x: 30 }, to: { z: 1.14, x: 60 } } : "push", p);
      const gy = lunar(S, { ex: W * .2, ey: H * .2, er: 55, mid: (g, my) => baseModules(g, W * .14, my(W * .14) + 8, .18, { t }) });
      const cx = ph === "hatch" ? W * .75 : W * .6, ground = gy(cx), sc = ph === "hatch" ? 1.05 : .95;
      S.layer(1.6, g => {
        const land = E.out2(clamp(t / (D * .85))), y = ph === "land" ? lerp(ground - 760, ground - 32 * sc, land) : ground - 32 * sc;
        if (ph === "land") { const near = clamp(1 - (ground - y) / 420); dustBurst(g, cx, ground, fract(t * 1.3) * 1.5, Math.floor(t * 1.3), 70, 1.6 * near + .2); g.fillStyle = `rgba(230,215,195,${.16 * near})`; ell(g, cx, ground - 10, 420 * near, 36 * near); g.fill(); }
        g.fillStyle = "rgba(0,0,0,.4)"; ell(g, cx, ground + 4, 170 * sc, 16); g.fill();
        const hk = ph === "hatch" ? E.io3(inv(.2, 1.6, t)) : 0;
        rescueCraft(g, cx, y, sc, { t, thrust: ph === "land" ? .9 * (1 - inv(D * .84, D * .92, t)) : 0, hatch: hk });
        if (ph === "hatch") {
          // warm cabin light spilling softly onto the regolith
          g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = rgrad(g, cx - 120, ground, 0, 260, [[0, `rgba(255,190,120,${.16 * hk})`], [1, "rgba(255,190,120,0)"]]); ell(g, cx - 120, ground, 260, 40); g.fill(); g.restore();
          const P = A.idle(t, 3); P.armF = [1.35, .35]; P.smile = .9; P.open = .2;
          person(g, { x: cx - 250, y: gy(cx - 250), sc: .95, c: CREW.pilot, P, suit: true, visor: 0, face: -1, slot: 0, light: SUITL, cast: { len: 2.4, dir: -1, a: .5, sq: .2 },
            prop: (g2, hx, hy) => { const k = E.out3(inv(1.2, 2.2, t)); if (k <= 0) return; g2.save(); g2.translate(hx, hy + 6); g2.scale(k, k);
              const O = [[-14, 30], [14, 30], [0, 52], [-22, 54], [22, 54], [-8, 76], [12, 76]]; for (const [ox, oy] of O) { g2.fillStyle = rgrad(g2, ox - 5, oy - 6, 2, 18, [[0, "#ffc35a"], [1, "#e9740f"]]); circle(g2, ox, oy, 15); g2.fill(); g2.fillStyle = "rgba(255,255,255,.35)"; circle(g2, ox - 5, oy - 6, 4); g2.fill(); }
              g2.strokeStyle = "rgba(255,240,220,.55)"; g2.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { g2.beginPath(); g2.moveTo(i * 10 - 20, 14); g2.lineTo(i * 10 + 20, 92); g2.stroke(); g2.beginPath(); g2.moveTo(i * 10 + 20, 14); g2.lineTo(i * 10 - 20, 92); g2.stroke(); }
              g2.strokeStyle = "#e0412f"; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(-16, 16); g2.quadraticCurveTo(0, -6, 16, 16); g2.stroke(); g2.fillStyle = "#3f8a2a"; ell(g2, 2, 14, 7, 3, .4); g2.fill(); g2.restore(); } });
          const P2 = A.idle(t, 1); P2.armF = [lerp(.3, 1.2, E.io2(inv(1.6, 2.6, t))), .4]; P2.smile = lerp(.4, 1, inv(1.8, 2.6, t)); P2.open = .3 * inv(2, 2.6, t);
          person(g, { x: cx - 520, y: gy(cx - 520), sc: .97, c: Object.assign({}, CREW.you, { beard: 1 }), P: P2, suit: true, visor: 0, face: 1, slot: 1, light: SUITL, cast: { len: 2.4, dir: -1, a: .5, sq: .2 } }); }
      });
      fgRocks(S);
      S.screen(g => { if (ph === "land") hud(g, t, .5, "DAY 1,315", "TOUCHDOWN · 2 KM FROM THE BASE", "#6be38a"); if (ph === "hatch") hud(g, t, 1.4, "THE FIRST THING THE PILOT HANDS YOU", "FRESH ORANGES", "#ff9a1f"); });
    },
  },
  craterSection: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      S.layer(2, g => {
        g.fillStyle = "#020309"; g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 71, 900, W * 1.6, H * 1.6, .5);
        const sx = W * .03, sy = H * .36; sunDisc(g, sx, sy, 22);
        const top = H * .42, bot = H * .9;
        g.fillStyle = lgrad(g, 0, top, 0, H, [[0, "#6d6a65"], [1, "#1c1b1d"]]); g.beginPath(); g.moveTo(-50, top + 40); g.lineTo(W * .18, top); g.bezierCurveTo(W * .3, top + 30, W * .35, bot, W * .5, bot); g.bezierCurveTo(W * .65, bot, W * .7, top + 30, W * .82, top); g.lineTo(W + 50, top + 40); g.lineTo(W + 50, H + 50); g.lineTo(-50, H + 50); g.fill();
        // the grazing sunlight sweeps in along the rims
        const k = fadeIn(t, .3, 1); g.fillStyle = rgba("#ffe7c2", .55 * k); g.beginPath(); g.moveTo(W * .1, top + 10); g.lineTo(W * .18, top); g.lineTo(W * .21, top + 6); g.fill(); g.beginPath(); g.moveTo(W * .78, top + 10); g.lineTo(W * .82, top); g.lineTo(W * .9, top + 10); g.fill();
        const rk = E.io2(inv(.2, D * .35, t)); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, sx, 0, W * .82, 0, [[0, "rgba(255,231,194,.25)"], [1, "rgba(255,231,194,.05)"]]); g.beginPath(); g.moveTo(sx, sy - 6); g.lineTo(lerp(sx, W * .84, rk), top - 14); g.lineTo(lerp(sx, W * .84, rk), top + 2); g.lineTo(sx, sy + 6); g.fill(); g.restore();
        g.fillStyle = "rgba(0,0,10,.78)"; g.beginPath(); g.moveTo(W * .2, top + 4); g.bezierCurveTo(W * .3, top + 30, W * .35, bot, W * .5, bot); g.bezierCurveTo(W * .62, bot, W * .68, top + 200, W * .8, top + 10); g.lineTo(W * .2, top + 4); g.fill();
        for (let i = 0; i < 40; i++) { const x = W * .4 + (i * 37) % (W * .2), y = bot - 10 - (i * 13) % 40; g.fillStyle = `rgba(190,230,255,${(.4 + .4 * Math.sin(t * 2 + i)) * fadeIn(t, D * .45)})`; g.fillRect(x, y, 3, 3); }
        baseModules(g, W * .87, top + 6, .1, { t }); lander(g, W * .13, top + 4, .16, { t });
        callout(g, W * .84, top - 10, W * .74, H * .2, "THE RIM", "ALMOST ALWAYS SUNLIT", fadeIn(t, D * .22));
        callout(g, W * .5, bot - 20, W * .62, H * .72, "THE FLOOR", "NEVER SUNLIT", fadeIn(t, D * .5), CYAN);
        text(g, "SHACKLETON CRATER · 21 KM WIDE · 4 KM DEEP", W / 2, H * .1, { size: 28, w: 600, track: 6, a: fadeIn(t, .2) });
      });
    },
  },
  craterDark: {
    grade: { bloom: .9, temp: -.35, con: 1.15, vig: .8 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur; S.cam = camAt(sh.dig ? "driftR" : "sink", p);
      S.layer(Infinity, g => { spaceBg(g, "#010207"); starfield(g, 81, 1600, W * 1.6, H * 1.6, .9); });
      S.layer(9, g => { g.fillStyle = "#08090d"; g.beginPath(); g.moveTo(-W, H * .4); for (let x = -W; x < W * 2; x += 60) g.lineTo(x, H * .35 - Math.abs(fbm1(x * .002 + 3)) * 160); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
        g.strokeStyle = "rgba(255,231,194,.6)"; g.lineWidth = 3; g.beginPath(); for (let x = -W; x < W * 2; x += 60) { const y = H * .35 - Math.abs(fbm1(x * .002 + 3)) * 160; x === -W ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); });
      S.layer(2, g => { g.fillStyle = lgrad(g, 0, H * .55, 0, H, [[0, "#2a3140"], [.5, "#1a1f2a"], [1, "#0b0d12"]]); g.fillRect(-W, H * .6, W * 3, H);
        glow(g, W * .7, H * .62, 900, "#5f86c8", .22); for (let i = 0; i < 24; i++) { const R0 = rng(i + 40), x = R0() * W * 1.4 - W * .2, y = H * .66 + R0() * H * .3, r = 20 + R0() * 70; g.fillStyle = "rgba(150,180,230,.18)"; ell(g, x, y, r, r * .3); g.fill(); g.fillStyle = "rgba(5,6,10,.35)"; ell(g, x + r * .2, y + r * .08, r * .8, r * .22); g.fill(); }
        const R = rng(6); for (let i = 0; i < 420; i++) { const x = R() * W * 1.4 - W * .2, y = H * .62 + R() * H * .4, tw = .5 + .5 * Math.sin(t * (1 + R() * 3) + i), s = 1.5 + R() * 2.5; g.fillStyle = `rgba(210,240,255,${.25 + .7 * tw * R()})`; g.fillRect(x, y, s, s); if (tw > .97) glow(g, x, y, 14, "#cfeaff", .8); } });
      if (sh.dig) S.layer(1.2, g => { const x = lerp(W * .44, W * .62, p); rover(g, x, H * .86, 1, { t, face: 1, bucket: true }); dustBurst(g, x - 130, H * .84, fract(t * .7) * 1.4, Math.floor(t * .7), 50, .7, "#cfe4ff"); });
      S.screen(g => {
        if (sh.temp) { const k = E.io3(inv(.3, D * .55, t)), v = Math.round(lerp(20, -180, k)); hud(g, t, .2, "CRATER FLOOR", v + "°C", CYAN);
          const tx = W - 220, ty = H * .18, th2 = H * .55; g.fillStyle = "rgba(8,12,22,.75)"; rr(g, tx - 50, ty - 30, 100, th2 + 120, 50); g.fill(); g.fillStyle = "#1b2433"; rr(g, tx - 14, ty, 28, th2, 14); g.fill();
          const lv = lerp(.75, .04, k); g.fillStyle = k > .5 ? CYAN : "#ff8a3d"; rr(g, tx - 10, ty + th2 * (1 - lv), 20, th2 * lv, 10); g.fill(); circle(g, tx, ty + th2 + 30, 34); g.fill(); glow(g, tx, ty + th2 + 30, 80, k > .5 ? CYAN : "#ff8a3d", .5);
          chip(g, W - 300, H * .5, "COLDER THAN −180 °C", CYAN, fadeIn(t, D * .6), "right"); }
        else if (!sh.dig) { text(g, "NO SUNLIGHT FOR BILLIONS OF YEARS", W / 2, H * .16, { size: 30, w: 600, track: 6, a: fadeIn(t, .5) }); hud(g, t, D * .55, "FROZEN INTO THE DIRT", "WATER ICE", CYAN); }
        if (sh.dig) { hud(g, t, .5, "WATER ICE", "A FEW % OF THE SOIL", CYAN);
          // 20 buckets of frozen dirt -> 1 bucket of water
          const n = Math.floor(clamp(inv(D * .15, D * .7, t)) * 20.999), bx = W - 120 - 5 * 64 - 150, by = 110, a = fadeIn(t, D * .1);
          if (a > 0) { g.save(); g.globalAlpha = a; for (let i = 0; i < 20; i++) { const x = bx + (i % 5) * 64, y = by + Math.floor(i / 5) * 66; bucket(g, x, y, i < n ? "#7d756a" : null); }
            text(g, "20 BUCKETS OF DIRT", bx + 150, by + 4 * 66 + 20, { size: 20, w: 700, track: 4, col: "rgba(255,255,255,.8)" });
            const w = fadeIn(t, D * .72); g.globalAlpha = a * w; text(g, "=", bx + 5 * 64 + 20, by + 120, { size: 60, w: 700, col: "#fff" }); bucket(g, bx + 5 * 64 + 90, by + 100, "#4db8ff", 1.5); text(g, "1 OF WATER", bx + 5 * 64 + 110, by + 4 * 66 + 20, { size: 20, w: 700, track: 4, col: CYAN }); g.restore(); } } });
    },
  },
  sunCircle: {
    grade: { bloom: .8, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      S.layer(2, g => { infoBg(g, t);
        const cx = W * .5, cy = H * .6, R = 430, sq = .38, a = -2.2 + t * .55;
        const sx = cx + Math.cos(a) * R, sy = cy + Math.sin(a) * R * sq - 30, back = Math.sin(a) < 0;
        g.fillStyle = rgrad(g, cx, cy, 0, R, [[0, "rgba(140,136,128,.65)"], [1, "rgba(80,78,74,.45)"]]); ell(g, cx, cy, R * .92, R * .92 * sq); g.fill();
        g.strokeStyle = "rgba(255,231,194,.3)"; g.lineWidth = 2; g.setLineDash([8, 10]); ell(g, cx, cy - 30, R, R * sq); g.stroke(); g.setLineDash([]);
        // trail of the sun's path
        g.save(); g.globalCompositeOperation = "lighter"; for (let i = 1; i < 30; i++) { const b = a - i * .05; g.fillStyle = `rgba(255,220,160,${.35 * (1 - i / 30)})`; circle(g, cx + Math.cos(b) * R, cy + Math.sin(b) * R * sq - 30, 5 * (1 - i / 30) + 1); g.fill(); } g.restore();
        if (back) sunDisc(g, sx, sy, 16);
        // long tapered shadow pointing away from the sun
        const L = R * .8, dx = -Math.cos(a), dy = -Math.sin(a) * sq, nx = -dy, ny = dx, nl = Math.hypot(nx, ny) || 1;
        g.fillStyle = "rgba(10,12,20,.7)"; g.beginPath(); g.moveTo(cx + nx / nl * 26, cy + ny / nl * 9); g.lineTo(cx + dx * L + nx / nl * 4, cy + dy * L + ny / nl * 2); g.lineTo(cx + dx * L - nx / nl * 4, cy + dy * L - ny / nl * 2); g.lineTo(cx - nx / nl * 26, cy - ny / nl * 9); g.fill();
        person(g, { x: cx, y: cy, sc: .62, c: CREW.you, P: A.idle(t), suit: true, face: Math.cos(a) > 0 ? 1 : -1, light: { a: Math.atan2(Math.sin(a) * sq - .3, Math.cos(a)), rim: "#ffe2b8", rimA: .95, amt: .45 } });
        if (!back) sunDisc(g, sx, sy, 16);
        text(g, "THE SUN CIRCLES THE HORIZON", W / 2, H * .12, { size: 40, w: 700, track: 6, a: fadeIn(t, .2) });
        text(g, "1 MOON DAY ≈ 29.5 EARTH DAYS · 2 WEEKS LIGHT, 2 WEEKS DARK", W / 2, H * .19, { size: 22, w: 400, track: 5, col: CYAN, a: fadeIn(t, .6) });
        const mx = cx + dx * L * .6, my = cy + dy * L * .6; callout(g, mx, my, W * .74, H * .86, "YOUR SHADOW", "30 METRES", fadeIn(t, D * .45));
      });
    },
  },
  moonShrink: {
    grade: { bloom: .6, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 91, 1200, W * 1.6, H * 1.6, .6); });
      S.layer(3, g => { const mx = W * .34, my = H * .55, mr = 330 * lerp(1, .97, E.io2(p));
        drawPlanet(g, S.planets, mx, my, mr, { moon: true, rot: 1.8 + t * .03, tilt: -.2, sun: [-.7, .2, .7] });
        const k = E.io2(inv(.6, D * .55, t)); g.save(); circle(g, mx, my, mr); g.clip();
        const R = rng(3); for (let i = 0; i < 11; i++) { const x = mx + (R() - .5) * 480, y = my + (R() - .5) * 480, l = 60 + R() * 100, a = R() * TAU, kk = clamp(k * 1.6 - i * .06);
          if (kk <= 0) continue; g.strokeStyle = rgba(GOLD, .75); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 20, y + Math.sin(a) * l * .5 - 20, x + Math.cos(a) * l * kk, y + Math.sin(a) * l * kk); g.stroke(); glow(g, x, y, 16, GOLD, .4 * kk); } g.restore();
        // arrows: the whole crust pulling inward
        const ak = fadeIn(t, D * .15, .8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, r0 = mr + 70 - 18 * (.5 + .5 * Math.sin(t * 2)), r1 = mr + 24; g.strokeStyle = rgba(CYAN, .6 * ak); g.lineWidth = 3; g.beginPath(); g.moveTo(mx + Math.cos(a) * r0, my + Math.sin(a) * r0); g.lineTo(mx + Math.cos(a) * r1, my + Math.sin(a) * r1); g.stroke(); g.fillStyle = rgba(CYAN, .6 * ak); g.beginPath(); g.moveTo(mx + Math.cos(a) * (r1 - 6), my + Math.sin(a) * (r1 - 6)); g.lineTo(mx + Math.cos(a + .03) * (r1 + 14), my + Math.sin(a + .03) * (r1 + 14)); g.lineTo(mx + Math.cos(a - .03) * (r1 + 14), my + Math.sin(a - .03) * (r1 + 14)); g.fill(); }
        // the grape drying into a raisin
        const gk = E.io2(inv(D * .2, D * .85, t)); grape(g, W * .76, H * .52, lerp(1, .7, gk), gk, t);
        text(g, "SHRINKING AS IT COOLS", W / 2, H * .1, { size: 40, w: 700, track: 6, a: fadeIn(t, .2) });
        text(g, "WRINKLES = CLIFFS", mx, H * .93, { size: 24, w: 600, track: 5, col: GOLD, a: fadeIn(t, D * .35) });
        text(g, "LIKE A DRYING GRAPE", W * .76, H * .93, { size: 24, w: 600, track: 5, col: "#c99a5a", a: fadeIn(t, D * .25) }); });
    },
  },
  moonDistance: {
    grade: { bloom: .7, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("pull", p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 101, 1300, W * 1.6, H * 1.6, .6); });
      S.layer(3, g => { const ex = W * .2, cy = H * .46, k = E.io2(inv(.5, D * .45, t)), mx = lerp(W * .72, W * .8, k);
        glow(g, ex, cy, 320, "#4d8cff", .14); drawPlanet(g, S.planets, ex, cy, 150, { rot: 2 + t * .03, tilt: .4, sun: [-.5, .2, .8], cloudRot: t * .01 }); drawPlanet(g, S.planets, mx, cy, 50, { moon: true, rot: 1, tilt: -.3, sun: [-.6, .1, .8] });
        if (k > 0) { g.strokeStyle = rgba(GOLD, .25); g.lineWidth = 2; g.setLineDash([6, 10]); circle(g, W * .72, cy, 50); g.stroke(); g.setLineDash([]); }
        g.strokeStyle = rgba(GOLD, .8); g.lineWidth = 2; g.setLineDash([8, 10]); g.beginPath(); g.moveTo(ex + 170, cy + 110); g.lineTo(mx, cy + 110); g.stroke(); g.setLineDash([]);
        text(g, "384,400 KM", (ex + mx) / 2 + 80, cy + 140, { font: F.mono, size: 26, w: 700, col: rgba(GOLD, .9), a: fadeIn(t, .5) });
        arrowR(g, W * .72 + 60, cy - 90, mx + 70, cy - 90, k);
        text(g, "+3.8 CM EVERY YEAR", W * .76, cy - 150, { size: 30, w: 700, col: GOLD, track: 4, a: fadeIn(t, .8) });
        // a 15 cm ruler drawing itself
        const rx = W * .5 - 310, ry = H * .76, rk = E.out3(inv(D * .5, D * .72, t)), rl = 620 * rk; g.fillStyle = "#e8d49a"; rr(g, rx, ry, rl, 60, 6); g.fill(); g.fillStyle = "#3a2f1a"; for (let i = 0; i <= 15; i++) { const xx = rx + i * 40 + 10; if (xx > rx + rl) break; g.fillRect(xx, ry, 2, i % 5 ? 18 : 32); if (i % 5 === 0) text(g, String(i), xx, ry + 46, { font: F.mono, size: 16, w: 700, col: "#3a2f1a" }); }
        text(g, "15 CM IN FOUR YEARS", W / 2, H * .9, { size: 34, w: 700, track: 4, a: fadeIn(t, D * .7) }); text(g, "FURTHER FROM HOME", W / 2, H * .95, { size: 22, w: 400, track: 6, col: "rgba(255,255,255,.7)", a: fadeIn(t, D * .78) }); });
    },
  },
  footprints: {
    grade: { bloom: .55, temp: .05, con: 1.15, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, old = sh.mode === "old";
      if (old) { // low-angle dolly along a four-year-old trail of prints, leading to the base on the horizon
        S.cam = camAt({ from: { z: 1.02, x: -30 }, to: { z: 1.08, x: 30 } }, p);
        const hz = H * .4, vx = W * .6;
        S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 7, 1200, W * 1.6, H * 1.6, .6); });
        S.layer(10, g => { glow(g, W * .3, H * .17, 140, "#4d8cff", .14); drawPlanet(g, S.planets, W * .3, H * .17, 52, { rot: 3 + t * .02, tilt: .35, sun: [-.9, .1, .4], lights: 1, cloudRot: t * .01 }); sunDisc(g, W * .04, hz - 30, 18); });
        S.layer(1.2, g => {
          g.fillStyle = lgrad(g, 0, hz, 0, H, [[0, "#cfc6b6"], [.08, "#8d8780"], [.5, "#6e6a64"], [1, "#4a4744"]]); g.fillRect(-W, hz, W * 3, H * 2);
          g.strokeStyle = "rgba(255,240,215,.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, hz); g.lineTo(W * 2, hz); g.stroke();
          baseModules(g, vx + 40, hz + 2, .1, { t });
          const off = E.io2(p) * 1.4, R = rng(12);
          for (let i = 0; i < 70; i++) { const z0 = .7 + R() * 14, xw = (R() - .5) * 2600, z = z0 - off; if (z < .5) continue; const x = vx + xw / z, y = hz + 640 / z, r = (4 + R() * 16) / z;
            g.fillStyle = "rgba(20,18,20,.45)"; ell(g, x + r * 2.4, y + r * .2, r * 2.6, r * .35); g.fill(); g.fillStyle = "#57534e"; ell(g, x, y - r * .3, r, r * .65); g.fill(); g.fillStyle = "rgba(240,230,212,.7)"; ell(g, x - r * .3, y - r * .5, r * .5, r * .35); g.fill(); }
          for (let i = 22; i >= 0; i--) { const z = 1 + i * .55 - off; if (z < .55) continue; const side = i % 2 ? 1 : -1, x = vx + (side * 70 - 90) / z, y = hz + 640 / z, s = .95 / z;
            if (z < 2.2) bootPrint(g, x, y, s, 1, i % 2); else printSmall(g, x, y, 3.2 / z, clamp(1.3 - z * .06), side * .04); }
        });
        S.screen(g => { hud(g, t, .4, "DAY 1,316", "STILL SHARP", CYAN); text(g, "NO WIND · NO RAIN", W - 120, 120, { size: 26, w: 700, align: "right", track: 6, a: fadeIn(t, D * .35) }); text(g, "THEY'LL LAST A MILLION YEARS", W - 120, 166, { size: 26, w: 700, align: "right", track: 6, col: GOLD, a: fadeIn(t, D * .6) }); });
        return;
      }
      // first step: a boot comes down into untouched regolith
      S.cam = camAt({ from: { z: 1.14 }, to: { z: 1.03 } }, p);
      S.layer(2, g => { g.fillStyle = "#6f6b65"; g.fillRect(-W, -H, W * 3, H * 3);
        g.drawImage(noise2tile(), -W * .3, -H * .3, W * 1.6, H * 1.6);
        g.fillStyle = lgrad(g, 0, -H * .3, W, H * 1.3, [[0, "rgba(255,240,212,.22)"], [.6, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.35)"]]); g.fillRect(-W, -H, W * 3, H * 3);
        const c = W * .5, gyy = H * .62, down = E.in2(inv(0, D * .24, t)), up = E.in2(inv(D * .58, D * .92, t));
        bootPrint(g, c, gyy, 1.25, E.out3(inv(D * .24, D * .42, t)), 0);
        if (t > D * .22 && t < D * .9) dustBurst(g, c, gyy + 10, t - D * .22, 5, 120, 1.5);
        const by = lerp(170, gyy + 26, down) - up * 1000, sh2 = down * (1 - up);
        g.fillStyle = `rgba(0,0,0,${.35 * sh2})`; ell(g, c + 70, gyy + 34, 240 * (1.4 - down * .4), 46); g.fill();
        moonBoot(g, c - 10, by, 1.05);
      });
      S.screen(g => { hud(g, t, .6, "DAY 1", "YOUR FIRST STEP"); text(g, "⅙ OF YOUR WEIGHT", W - 120, 120, { size: 30, w: 700, align: "right", track: 6, col: CYAN, a: fadeIn(t, D * .45) }); });
    },
  },
  baseExt: {
    grade: { bloom: .65, temp: .05, con: 1.12, vig: .65 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.02, x: -40 }, to: { z: 1.1, x: 30 } }, p);
      const gy = lunar(S, { ex: W * .8, ey: H * .2, er: 50, sx: W * .07, sy: H * .3 });
      const bx = W * .67;
      S.layer(1.6, g => { const by = gy(bx) - 6, s = .72; baseModules(g, bx, by, s, { t });
        // cutaway through the second module: the white module inside its 2 m regolith shell
        const ck = E.io3(inv(D * .25, D * .55, t)); if (ck > 0) { g.save(); g.translate(bx, by); g.scale(s, s); const mx = -40, mw = 260;
          g.beginPath(); g.rect(mx - mw, -130, mw * 2 * ck, 140); g.clip();
          g.beginPath(); g.moveTo(mx - mw * .75, 4); g.bezierCurveTo(mx - mw * .55, -96, mx + mw * .55, -100, mx + mw * .75, 4); g.closePath(); g.fillStyle = "#5e5953"; g.fill();
          const R = rng(3); for (let i = 0; i < 90; i++) { g.fillStyle = R() < .5 ? "rgba(230,220,205,.35)" : "rgba(20,18,20,.35)"; g.fillRect(mx - mw * .7 + R() * mw * 1.4, -70 + R() * 72, 3, 3); }
          g.fillStyle = lgrad(g, 0, -46, 0, 0, [[0, "#ffffff"], [1, "#b9bec6"]]); rr(g, mx - mw * .45, -44, mw * .9, 44, 22); g.fill(); g.fillStyle = "rgba(255,190,110,.9)"; for (let w = 0; w < 4; w++) { rr(g, mx - mw * .3 + w * 36, -30, 18, 12, 4); g.fill(); }
          g.restore();
          const tx = bx + (-40) * s, ty = by - 100 * s * .97, ty2 = by - 44 * s; g.strokeStyle = GOLD; g.lineWidth = 2; g.globalAlpha = fadeIn(t, D * .5); g.beginPath(); g.moveTo(tx + 140, ty); g.lineTo(tx + 140, ty2); g.moveTo(tx + 128, ty); g.lineTo(tx + 152, ty); g.moveTo(tx + 128, ty2); g.lineTo(tx + 152, ty2); g.stroke(); g.globalAlpha = 1;
          text(g, "2 M OF MOON DUST", tx + 140, ty - 34, { size: 24, w: 700, track: 3, col: GOLD, a: fadeIn(t, D * .5), glow: "rgba(0,0,0,.7)", glowR: 10 }); }
        // solar radiation streaming in from the sun, stopped dead at the berms
        const rk = fadeIn(t, D * .45, .6); if (rk > 0) { g.save(); g.globalCompositeOperation = "lighter"; const R = rng(41); for (let i = 0; i < 26; i++) { const tx = bx + (-380 + R() * 780) * s, ty = by - (40 + R() * 40) * s, ph = fract(t * (.6 + R() * .5) + R()), L = 380, x = tx - .85 * L * (1 - ph), y = ty - .5 * L * (1 - ph);
          if (ph < .9) { g.strokeStyle = `rgba(255,120,90,${.55 * rk})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 60, y - 35); g.lineTo(x, y); g.stroke(); } else glow(g, tx, ty, 16, "#ffb070", rk * (1 - (ph - .9) * 10)); } g.restore(); }
        const x = lerp(W * .97, W * .88, p); rover(g, x, gy(x) + 8, .6, { t, face: -1, bucket: true }); if (fract(t * .6) < .6) dustBurst(g, x + 90, gy(x), fract(t * .6) * 1.6, Math.floor(t * .6), 30, .6); });
      fgRocks(S);
      S.screen(g => { hud(g, t, .4, "THE BASE", "FOUR BURIED MODULES", CYAN); chip(g, 120, 130, "NO AIR · NO MAGNETIC FIELD", RED, fadeIn(t, D * .45)); chip(g, 120, 200, "THE DUST IS YOUR SHIELD", GOLD, fadeIn(t, D * .7)); });
    },
  },
  solarLens: {
    grade: { bloom: 1, temp: .25, con: 1.12, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      const gy = lunar(S, { earth: 0, sx: W * .08, sy: H * .25, sr: 22 });
      S.layer(1.6, g => { const lx = W * .46, ly = H * .34, fx = W * .48, fy = gy(fx) - 6;
        // incoming parallel sunlight onto the lens
        g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,236,200,.06)"; g.beginPath(); g.moveTo(W * .08, H * .2); g.lineTo(lx - 220, ly + 110); g.lineTo(lx + 220, ly - 110); g.lineTo(W * .08, H * .3); g.fill(); g.restore();
        // gantry
        g.strokeStyle = "#5b6068"; g.lineWidth = 9; g.beginPath(); g.moveTo(lx - 210, ly + 116); g.lineTo(lx - 280, gy(lx - 280)); g.moveTo(lx + 210, ly - 96); g.lineTo(lx + 300, gy(lx + 300)); g.moveTo(lx - 245, (ly + 116 + gy(lx - 280)) / 2); g.lineTo(lx + 255, (ly - 96 + gy(lx + 300)) / 2); g.stroke();
        // Fresnel lens
        g.save(); g.translate(lx, ly); g.rotate(-.46); g.fillStyle = "rgba(180,220,255,.22)"; ell(g, 0, 0, 260, 34); g.fill(); g.strokeStyle = "#c9d0db"; g.lineWidth = 7; ell(g, 0, 0, 260, 34); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 2; for (let i = 1; i < 7; i++) { ell(g, 0, 0, 260 * i / 7, 34 * i / 7); g.stroke(); } g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 250, 30, 0, Math.PI * 1.1, Math.PI * 1.5); g.stroke(); g.restore();
        // the focused cone and the melt spot
        const pulse = .7 + .3 * Math.sin(t * 10); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, ly, 0, fy, [[0, "rgba(255,240,200,.2)"], [1, "rgba(255,200,120,.65)"]]); g.beginPath(); g.moveTo(lx - 220, ly + 110); g.lineTo(lx + 220, ly - 110); g.lineTo(fx + 6, fy); g.lineTo(fx - 6, fy); g.fill(); g.globalCompositeOperation = "source-over";
        glow(g, fx, fy, 170, "#ff9a4a", pulse); glow(g, fx, fy, 36, "#fff6e0", .9); g.fillStyle = "#ff8a3d"; ell(g, fx, fy, 56, 13); g.fill(); g.fillStyle = "#ffd28a"; ell(g, fx, fy - 2, 26, 6); g.fill();
        const R = rng(Math.floor(t * 12)); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (R() - .5) * 2, v = R() * 60; g.fillStyle = "rgba(255,200,120,.8)"; g.fillRect(fx + Math.cos(a) * v, fy + Math.sin(a) * v * .6, 2.5, 2.5); }
        // the brick stack grows across the whole shot
        const nb = Math.floor(clamp(inv(D * .1, D * .9, t)) * 12.999), sx = W * .64, sy = gy(W * .7) + 4;
        for (let i = 0; i < nb; i++) { const row = Math.floor(i / 4), col = i % 4, x = sx + col * 82 + (row % 2) * 40, y = sy - 40 - row * 42, fresh = i === nb - 1 ? 1 - fract(clamp(inv(D * .1, D * .9, t)) * 12.999) : 0;
          g.fillStyle = "#5a3a2a"; rr(g, x, y, 78, 38, 4); g.fill(); g.fillStyle = "rgba(255,180,110,.3)"; g.fillRect(x, y, 78, 5); if (fresh > 0) { g.fillStyle = `rgba(255,140,60,${.6 * fresh})`; rr(g, x, y, 78, 38, 4); g.fill(); } }
        text(g, "BRICKS: " + nb, sx + 160, sy + 50, { font: F.mono, size: 24, w: 700, col: "#ffb070", a: fadeIn(t, D * .15) }); });
      S.screen(g => hud(g, t, .5, "SUNLIGHT + MOON DUST", "MELTED INTO BRICKS", "#ff8a3d"));
    },
  },
  eclipse: {
    grade: { bloom: 1.1, temp: .1, con: 1.15, vig: .75, halo: .9 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, mode = sh.mode || "close";
      if (mode === "diagram") { S.cam = camAt("push", p); S.layer(2, g => { infoBg(g, t);
        const y = H * .55, sk = E.io2(inv(.2, D * .3, t)); sunDisc(g, W * .1, y, 60); drawPlanet(g, S.planets, W * .52, y, 110, { rot: 2 + t * .02, tilt: .4, sun: [-1, 0, .05], cloudRot: 0 }); drawPlanet(g, S.planets, W * .85, y, 34, { moon: true, rot: 1, tilt: 0, sun: [-1, 0, .1] });
        g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,236,200,.05)"; g.beginPath(); g.moveTo(W * .1, y - 60); g.lineTo(W * .52, y - 112); g.lineTo(W * .52, y + 112); g.lineTo(W * .1, y + 60); g.fill(); g.restore();
        g.fillStyle = `rgba(0,0,0,${.55 * sk})`; g.beginPath(); g.moveTo(W * .52, y - 110); g.lineTo(lerp(W * .52, W * .95, sk), y - lerp(110, 50, sk)); g.lineTo(lerp(W * .52, W * .95, sk), y + lerp(110, 50, sk)); g.lineTo(W * .52, y + 110); g.fill();
        g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(255,80,40,${.18 * sk})`; g.beginPath(); g.moveTo(W * .52, y - 112); g.lineTo(lerp(W * .52, W * .95, sk), y - 30); g.lineTo(lerp(W * .52, W * .95, sk), y + 30); g.lineTo(W * .52, y + 112); g.fill(); g.globalCompositeOperation = "source-over";
        g.strokeStyle = "rgba(255,90,40,.85)"; g.lineWidth = 4; g.globalAlpha = fadeIn(t, D * .45); circle(g, W * .52, y, 113); g.stroke(); g.globalAlpha = 1;
        text(g, "SUN", W * .1, y + 110, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)" }); text(g, "EARTH", W * .52, y - 150, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)" }); text(g, "MOON", W * .85, y + 70, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)" });
        callout(g, W * .85, y - 40, W * .75, H * .24, "FROM EARTH", "A RED MOON", fadeIn(t, D * .18), RED); callout(g, W * .52, y + 110, W * .4, H * .86, "FROM THE MOON", "A RING OF FIRE", fadeIn(t, D * .45)); }); return; }
      const inside = mode === "window", ring = mode === "ring";
      const k = mode === "approach" ? E.io2(inv(.2, D, t)) * .75 : 1, ecl = mode === "approach" ? 0 : mode === "close" ? lerp(.55, 1, E.io2(inv(0, 2.5, t))) : 1, r = ring ? 380 : inside ? 160 : 260;
      const cx = W * .5, cy = inside ? H * .36 : H * .46;
      if (ring) { const z = 1 + E.io2(p) * .75, f = E.io2(p) * .75; S.cam = { x: (cx + Math.cos(-2.3) * r - W / 2) * f, y: (cy + Math.sin(-2.3) * r - H / 2) * f, z, r: 0 }; }
      else S.cam = camAt(mode === "close" ? { from: { z: 1 }, to: { z: 1.16 } } : "push", p);
      S.layer(Infinity, g => { spaceBg(g, "#010103"); starfield(g, 111, 1600, W * 1.6, H * 1.6, mode === "approach" ? lerp(.5, .8, k) : 1); });
      S.layer(ring ? 1 : 10, g => {
        if (mode === "approach") { sunDisc(g, cx + lerp(420, 60, k / .75), cy - lerp(40, 0, k / .75), 34, 1); glow(g, cx + r * .9, cy, r * 1.5, "#ffb070", .25 * k); drawPlanet(g, S.planets, cx, cy, r, { rot: 2.5 + t * .02, tilt: .3, sun: [lerp(.3, .99, k / .75), 0, lerp(.95, .12, k / .75)], cloudRot: t * .01, lights: 1 }); return; }
        glow(g, cx, cy, r * 2.4, "#ff6a2a", .35 * ecl); glow(g, cx, cy, r * 1.4, "#ffb070", .5 * ecl);
        drawPlanet(g, S.planets, cx, cy, r, { rot: 2.5 + t * .02, tilt: .3, sun: [0, 0, -1], eclipse: ecl, lights: 1, cloudRot: t * .01 });
        g.lineWidth = r * .05; g.strokeStyle = `rgba(255,90,40,${.85 * ecl})`; circle(g, cx, cy, r * 1.015); g.stroke(); g.lineWidth = r * .015; g.strokeStyle = `rgba(255,220,180,${.9 * ecl})`; circle(g, cx, cy, r * 1.005); g.stroke();
        if (ring) { const bk = fadeIn(t, D * .3, 1.5); g.lineWidth = r * .008; g.strokeStyle = `rgba(110,170,255,${.6 * bk})`; circle(g, cx, cy, r * 1.04); g.stroke(); glow(g, cx + Math.cos(-2.3) * r * 1.04, cy + Math.sin(-2.3) * r * 1.04, 120, "#6aa8ff", .25 * bk); }
        const R2 = rng(4); for (let i = 0; i < 24; i++) { const a = R2() * TAU + t * .01, f = .5 + .5 * Math.sin(t * 1.3 + i * 1.7); glow(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .25, "#ff7a3a", .25 * f * ecl); } });
      if (inside) { S.layer(1.4, g => { g.fillStyle = "#0b0d14"; g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.roundRect(W * .2, H * .08, W * .6, H * .62, 120); g.fill("evenodd");
          g.strokeStyle = "#3a3f4a"; g.lineWidth = 22; rr(g, W * .2, H * .08, W * .6, H * .62, 120); g.stroke(); g.strokeStyle = rgba("#ff7a3a", .35); g.lineWidth = 3; rr(g, W * .2 + 11, H * .08 + 11, W * .6 - 22, H * .62 - 22, 110); g.stroke();
          g.fillStyle = "#0e1018"; g.fillRect(-W, H * .82, W * 3, H); g.fillStyle = rgrad(g, W * .5, H * .84, 0, W * .5, [[0, "rgba(255,110,60,.16)"], [1, "rgba(255,110,60,0)"]]); g.fillRect(-W, H * .82, W * 3, H); });
        S.layer(1.1, g => { const ks = ["sam", "priya", "tomas", "cmdr", "you", "doc", "kenji", "amara"]; ks.forEach((key, i) => { const x = W * (.16 + i * .097), P = A.idle(t * .4 + i, i); P.head = -.12;
          person(g, { x, y: H * 1.02 + (i % 2) * 14, sc: .95, c: CREW[key], P, view: "back", slot: i % 2, light: { a: -Math.PI / 2, rim: "#ff7a3a", rimA: 1, amt: .85, shadow: "#05030a", cel: 0 } }); }); }); }
      S.screen(g => {
        if (mode === "approach") hud(g, t, .4, "ONE MORNING", "THE EARTH COVERS THE SUN", GOLD);
        if (mode === "close") hud(g, t, 1, "SEEN FROM THE MOON", "EVERY SUNRISE AND SUNSET AT ONCE", RED);
        if (ring) { chip(g, W / 2, H * .82, "SUNLIGHT BENT THROUGH THE AIR", "#ff8a3d", fadeIn(t, D * .12) * (1 - fadeIn(t, D * .55)), "center");
          text(g, "8 BILLION PEOPLE · ONE THIN BLUE SKIN OF AIR", W / 2, H * .88, { size: 30, w: 600, track: 5, a: fadeIn(t, D * .6, 1.2), glow: "rgba(0,0,0,.8)", glowR: 16 }); }
        if (inside) text(g, "NOBODY SAYS A WORD", W / 2, H * .64, { size: 22, w: 400, track: 10, col: "rgba(255,255,255,.6)", a: fadeIn(t, D * .4, 1) });
      });
    },
  },
  telescope: {
    grade: { bloom: .8, con: 1.12, vig: .9 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, star = sh.mode === "star";
      if (star) { // with your own eyes: a dark lunar night, the Milky Way, one star that moves
        S.cam = camAt({ from: { z: 1.0, y: 10 }, to: { z: 1.08, y: -10 } }, p);
        const sx = lerp(W * .12, W * .86, E.io2(p)), sy = H * .3 - Math.sin(p * Math.PI) * 80;
        lunar(S, { sunA: 0, lit: 0, stars: 1, ex: W * .2, ey: H * .3, er: 44, starSeed: 33,
          sky: g => { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 9; i++) { const u = i / 8; g.save(); g.translate(lerp(-W * .1, W * 1.1, u), lerp(H * .75, -H * .05, u)); g.rotate(-.5); g.scale(1, .35); glow(g, 0, 0, 420, "#8f9cf0", .09); g.restore(); }
              for (let i = 1; i < 40; i++) { const q = clamp(p - i * .005), x = lerp(W * .12, W * .86, E.io2(q)), y = H * .3 - Math.sin(q * Math.PI) * 80; g.fillStyle = `rgba(255,236,190,${.3 * (1 - i / 40)})`; circle(g, x, y, 2.2 * (1 - i / 40) + .5); g.fill(); } g.restore();
            const tw = .85 + .15 * Math.sin(t * 9); glow(g, sx, sy, 110, "#fff1c8", .5 * tw); glow(g, sx, sy, 28, "#ffffff", 1); circle(g, sx, sy, 5); g.fillStyle = "#fff"; g.fill();
            const a = fadeIn(t, D * .2, .6); if (a > 0) { g.strokeStyle = rgba(GOLD, .8 * a); g.lineWidth = 2; const b = 40; for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(sx + ax * b, sy + ay * (b - 14)); g.lineTo(sx + ax * b, sy + ay * b); g.lineTo(sx + ax * (b - 14), sy + ay * b); g.stroke(); }
              text(g, "RESCUE CAPSULE", sx + 56, sy - 14, { size: 20, w: 700, track: 4, align: "left", col: GOLD, a }); text(g, Math.round(lerp(9000, 2000, p)).toLocaleString("en-US") + " KM AWAY", sx + 56, sy + 14, { font: F.mono, size: 17, w: 400, align: "left", col: "rgba(255,255,255,.75)", a }); } },
          mid: (g, my) => baseModules(g, W * .66, my(W * .66) + 8, .3, { t, win: 1.2 }) });
        S.screen(g => hud(g, t, .4, "THE THIRD NIGHT", "A MOVING STAR", GOLD));
        return;
      }
      S.cam = camAt("push", p);
      S.layer(2, g => { g.fillStyle = "#000"; g.fillRect(-W, -H, W * 3, H * 3);
        g.save(); circle(g, W / 2, H / 2, 430); g.clip(); spaceBg(g, "#02030a"); starfield(g, 121, 900, W * 1.6, H * 1.6, .8);
        drawPlanet(g, S.planets, W / 2, H / 2, 330, { rot: 4.9 + t * .02, tilt: .35, sun: [-.6, .2, .75], cloudRot: t * .01, lights: 1 });
        const lk = E.in2(inv(D * .2, D, t)); if (t > D * .18) { const path = k => [W * .43 + k * 120 + k * k * 160, H * .36 - k * 260 - k * k * 40]; trail(g, path, lk, .6, "#ffe2b0"); const [x, y] = path(lk); glow(g, x, y, 40, "#ffe2b0", 1); circle(g, x, y, 4); g.fillStyle = "#fff"; g.fill(); glow(g, W * .43, H * .36, 60, "#ffb35a", .5 * (1 - inv(D * .18, D * .5, t))); }
        const vg = rgrad(g, W / 2, H / 2, 250, 440, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.9)"]]); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore();
        g.strokeStyle = "rgba(127,216,255,.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 - 430, H / 2); g.lineTo(W / 2 + 430, H / 2); g.moveTo(W / 2, H / 2 - 430); g.lineTo(W / 2, H / 2 + 430); g.stroke(); circle(g, W / 2, H / 2, 60); g.stroke();
        for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 6 ? 8 : 18; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 436, H / 2 + Math.sin(a) * 436); g.lineTo(W / 2 + Math.cos(a) * (436 + l), H / 2 + Math.sin(a) * (436 + l)); g.stroke(); } });
      S.screen(g => { hud(g, t, .4, "TELESCOPE · EARTH", "LAUNCH DETECTED", "#6be38a");
        const ta = fadeIn(t, .3); text(g, "TRACKING", W - 120, 120, { font: F.mono, size: 24, w: 700, align: "right", col: "#6be38a", a: ta * (Math.sin(t * 6) > -.3 ? 1 : .4) });
        const s = Math.max(0, t - D * .18); text(g, "T+00:" + String(Math.floor(s * 9)).padStart(2, "0"), W - 120, 160, { font: F.mono, size: 24, w: 400, align: "right", col: "rgba(255,255,255,.7)", a: ta });
        text(g, "384,400 KM", W - 120, 200, { font: F.mono, size: 24, w: 400, align: "right", col: "rgba(255,255,255,.7)", a: ta }); text(g, "3 DAYS TO GO", W - 120, 240, { font: F.mono, size: 24, w: 700, align: "right", col: GOLD, a: fadeIn(t, D * .6) }); });
    },
  },
  splashdown: {
    grade: { bloom: .4, th: .92, temp: .05, con: 1.1, sat: 1.1, vig: .6 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: -10 }, to: { z: 1.14, y: 20 } }, p);
      const hz = H * .5;
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H * .5, 0, hz, [[0, "#1f4f8e"], [.7, "#6fa6dc"], [1, "#cfe3f2"]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .78, H * .14, 500, "#fff6dc", .35); circle(g, W * .78, H * .14, 34); g.fillStyle = "#fffbef"; g.fill(); });
      S.layer(6, g => { for (let i = 0; i < 6; i++) { const x = ((i * 430 + t * 12) % (W * 1.8)) - W * .3, y = H * (.12 + (i % 3) * .1); cloud(g, x, y, .6 + (i % 3) * .25, i); } });
      S.layer(2, g => {
        g.fillStyle = lgrad(g, 0, hz, 0, H * 1.2, [[0, "#3f86c4"], [.15, "#1f6aa8"], [1, "#062646"]]); g.fillRect(-W, hz, W * 3, H * 2);
        g.fillStyle = "rgba(220,235,250,.5)"; g.fillRect(-W, hz, W * 3, 2);
        // sun glitter path
        g.save(); g.globalCompositeOperation = "lighter"; const R = rng(4); for (let i = 0; i < 160; i++) { const y = hz + 4 + Math.pow(R(), 1.6) * H * .5, w = 6 + (y - hz) * .12 * R(), x = W * .78 + (R() - .5) * (40 + (y - hz) * .7) + Math.sin(t * 2 + i) * 6, a = (.5 + .5 * Math.sin(t * 5 + i * 1.3)) * .6;
          g.fillStyle = `rgba(255,250,230,${a})`; g.fillRect(x, y, w, 2); } g.restore();
        for (let i = 0; i < 90; i++) { const row = i % 18, y = hz + 10 + row * row * 1.6, sp = .4 + row * .08, x = ((i * 233) + t * 30 * sp) % (W * 1.6) - W * .3, w = 20 + row * 5; g.strokeStyle = `rgba(255,255,255,${.12 + row * .015})`; g.lineWidth = 1 + row * .12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2 - row * .3, x + w, y); g.stroke(); }
        // recovery ship with its crane reaching for the capsule
        const shx = W * .72, shy = hz + 70; g.fillStyle = "#e8e2d8"; g.beginPath(); g.moveTo(shx - 40, shy - 40); g.lineTo(shx + 380, shy - 40); g.lineTo(shx + 350, shy); g.lineTo(shx - 10, shy); g.fill(); g.fillStyle = "#26323f"; g.fillRect(shx + 180, shy - 96, 120, 56); g.fillStyle = "#9cc3e6"; for (let w = 0; w < 4; w++) g.fillRect(shx + 192 + w * 26, shy - 86, 16, 10);
        g.fillStyle = "#c63a2a"; g.fillRect(shx - 10, shy - 8, 360, 8); g.strokeStyle = "#ffcf5a"; g.lineWidth = 7; g.beginPath(); g.moveTo(shx + 40, shy - 40); g.lineTo(shx - 60, shy - 160); g.stroke(); g.strokeStyle = "#333"; g.lineWidth = 2; g.beginPath(); g.moveTo(shx - 60, shy - 160); g.lineTo(shx - 60, shy - 160 + 80 + 40 * E.io2(p)); g.stroke();
        g.fillStyle = "rgba(255,255,255,.5)"; ell(g, shx + 170, shy + 4, 220, 6); g.fill();
      });
      S.layer(1.3, g => { const bob = Math.sin(t * 1.5) * 8, x = W * .4, y = H * .74 + bob;
        // deflated chutes floating beside it
        g.fillStyle = "rgba(224,65,47,.85)"; ell(g, x - 330, y + 30, 150, 22, .05); g.fill(); g.fillStyle = "rgba(255,255,255,.85)"; ell(g, x - 280, y + 26, 70, 14, .05); g.fill(); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 200, y + 24); g.lineTo(x - 70, y - 40); g.stroke();
        capsuleCraft(g, x, y, 1.05, { rot: Math.sin(t) * .06, gold: true });
        g.fillStyle = "#f08a24"; rr(g, x - 135, y - 14, 270, 30, 14); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x - 120, y - 12, 240, 5);
        g.fillStyle = "rgba(255,255,255,.65)"; ell(g, x, y + 18, 190, 16); g.fill(); for (let i = 0; i < 3; i++) { const ph = fract(t * .5 + i / 3); g.strokeStyle = `rgba(255,255,255,${.5 * (1 - ph)})`; g.lineWidth = 2; ell(g, x, y + 20, 190 + ph * 160, 16 + ph * 14); g.stroke(); } });
      S.screen(g => { hud(g, t, .5, "PACIFIC OCEAN · OFF CALIFORNIA", "SPLASHDOWN", CYAN); chip(g, W - 120, 130, "EARTH GRAVITY · 6× HEAVIER", "#ff8a3d", fadeIn(t, D * .45), "right"); });
    },
  },
  blueSky: {
    grade: { bloom: .45, th: .92, temp: .05, con: 1.06, sat: 1.12, vig: .55, halo: .3 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: 0 }, to: { z: 1.06, y: -30 } }, p);
      const k = E.io2(inv(0, D * .3, t));
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * 2, [[0, mix3("#05070f", "#1d5fb0", k)], [.5, mix3("#0b1020", "#4f94d8", k)], [1, mix3("#121a30", "#a9d2f2", k)]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .85, H * .1, 700, "#fff6dc", .6 * k);
        g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const a = 2.4 + i * .13 + Math.sin(t * .2 + i) * .02; g.fillStyle = `rgba(255,248,225,${.05 * k})`; g.beginPath(); g.moveTo(W * .85, H * .1); g.lineTo(W * .85 + Math.cos(a - .03) * 2400, H * .1 + Math.sin(a - .03) * 2400); g.lineTo(W * .85 + Math.cos(a + .03) * 2400, H * .1 + Math.sin(a + .03) * 2400); g.fill(); } g.restore(); });
      S.layer(4, g => { g.globalAlpha = k; for (let i = 0; i < 7; i++) { const x = ((i * 340 + t * 16) % (W * 1.8)) - W * .35, y = H * (.12 + (i % 3) * .14); cloud(g, x, y, .7 + (i % 3) * .3, i + 3); } g.globalAlpha = 1;
        for (let i = 0; i < 3; i++) { const x = (W * .25 + t * 55 + i * 90) % (W * 1.4), y = H * .36 + i * 30 + Math.sin(t * 3 + i) * 8, f = 10 * Math.abs(Math.sin(t * 6 + i)); g.strokeStyle = `rgba(42,49,64,${k})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x - 10, y - f, x, y); g.quadraticCurveTo(x + 10, y - f, x + 20, y); g.stroke(); } });
      S.layer(1.2, g => { const P = A.idle(t * .5, 2); P.smile = lerp(.3, 1, k); P.blink = lerp(0, .9, inv(D * .4, D * .6, t)); P.head = -.12; person(g, { x: W * .5, y: H * 1.16, sc: 1.45, c: Object.assign({}, CREW.you, { beard: 1 }), P, view: "front", light: { a: -Math.PI / 2 + .5, rim: "#fff6dc", rimA: .6, amt: .25 } }); });
      S.screen(g => { text(g, "BLUE", W / 2, H * .5, { size: 64, w: 300, track: 40 + 20 * E.out3(inv(D * .35, D, t)), a: fadeIn(t, D * .35, 1.2) * .92 }); text(g, "FOR THE FIRST TIME IN FOUR YEARS", W / 2, H * .57, { size: 22, w: 400, track: 8, col: "rgba(255,255,255,.8)", a: fadeIn(t, D * .55, 1) }); });
    },
  },
  beachMoon: {
    grade: { bloom: .9, temp: -.05, con: 1.12, vig: .75, halo: .7 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: 30 }, to: { z: 1.12, y: -30 } }, p, E.io3);
      const hz = H * .6, mx = W * .62, my = lerp(H * .5, H * .28, E.io2(p));
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, hz, [[0, "#02040b"], [.7, "#0b1730"], [1, "#22365a"]]); g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 131, 1100, W * 1.6, H * 1.6, .7); });
      S.layer(10, g => { glow(g, mx, my, 460, "#bcd4ff", .35); glow(g, mx, my, 140, "#e8f0ff", .4); drawPlanet(g, S.planets, mx, my, 64, { moon: true, rot: 1, tilt: -.2, sun: [-.2, .1, 1] }); });
      S.layer(3, g => {
        g.fillStyle = lgrad(g, 0, hz, 0, H, [[0, "#132a4c"], [1, "#04101f"]]); g.fillRect(-W, hz, W * 3, H);
        for (let i = 0; i < 8; i++) { const x = -W * .4 + i * 120; g.fillStyle = "rgba(255,200,130,.7)"; g.fillRect(x, hz - 3, 3, 2); }
        g.save(); g.globalCompositeOperation = "lighter"; const R = rng(8); for (let i = 0; i < 150; i++) { const y = hz + 3 + Math.pow(R(), 1.3) * (H * .82 - hz), d = (y - hz) / (H * .22), w = 8 + d * 40 * R(), x = mx + (R() - .5) * (30 + d * 160) + Math.sin(t * 1.6 + i) * 5, a = (.5 + .5 * Math.sin(t * 3 + i * 2.1)) * .7 * (1 - d * .4);
          g.fillStyle = `rgba(210,225,255,${a})`; g.fillRect(x - w / 2, y, w, 2); } g.restore();
        for (let i = 0; i < 3; i++) { const ph = fract(t * .12 + i / 3), y = lerp(H * .7, H * .8, ph); g.strokeStyle = `rgba(220,235,255,${.35 * Math.sin(ph * Math.PI)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(-W * .2, y); for (let x = -W * .2; x < W * 1.2; x += 40) g.lineTo(x, y + Math.sin(x * .01 + t + i) * 4); g.stroke(); }
        g.fillStyle = lgrad(g, 0, H * .8, 0, H, [[0, "#2a2e3a"], [1, "#0e1016"]]); g.beginPath(); g.moveTo(-W, H * .82); g.quadraticCurveTo(W * .5, H * .78, W * 2, H * .84); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
        g.strokeStyle = "rgba(230,240,255,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, H * .82 - 2); g.quadraticCurveTo(W * .5, H * .78 - 2, W * 2, H * .84 - 2); g.stroke(); });
      S.layer(1.6, g => { const P = A.sit(t, 1); P.head = -.25; P.armF = [.4, .4]; P.armB = [.3, .5]; person(g, { x: W * .36, y: H * .83, sc: .95, c: Object.assign({}, CREW.you, { beard: .6 }), P, view: "back", light: { a: -Math.PI / 2 + .4, rim: "#bcd4ff", rimA: 1, amt: .8, shadow: "#03050c", cel: 0 }, shadow: false }); });
      S.screen(g => { const a = fadeIn(t, D * .22, 1.4) * (1 - sstep(D - 1.2, D - .2, t)); text(g, "You came back anyway.", W / 2, H * .18, { font: F.serif, size: 58, w: 400, a, col: "#f2f4ff", glow: "rgba(150,180,255,.35)", glowR: 20 }); });
    },
  },
};


// ---------- route / ship / icon helpers (signal + debris)
const bez = (P, u) => { const [a, b, c] = P, m = 1 - u; return [m * m * a[0] + 2 * m * u * b[0] + u * u * c[0], m * m * a[1] + 2 * m * u * b[1] + u * u * c[1]]; };
function route(g, P, u, col, a = 1) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = rgba(col === "#ffffff" ? "#cfe4ff" : col, .22); g.lineWidth = 2; g.setLineDash([6, 10]); g.beginPath(); g.moveTo(...P[0]); g.quadraticCurveTo(...P[1], ...P[2]); g.stroke(); g.setLineDash([]);
  if (u > 0) { g.strokeStyle = rgba(col, .85); g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = bez(P, u * i / 40); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.restore();
}
function shipAt(g, P, u, kind, t) {
  const [x, y] = bez(P, u), [x2, y2] = bez(P, Math.max(0, u - .01)), ang = Math.atan2(y - y2, x - x2);
  glow(g, x, y, 60, kind === "cargo" ? GOLD : "#cfe4ff", .55);
  g.save(); g.translate(x, y); g.rotate(ang);
  g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, -14, 0, -60, 0, [[0, "rgba(255,240,210,.9)"], [1, "rgba(120,170,255,0)"]]); g.beginPath(); g.moveTo(-14, -5); g.lineTo(-60 - 6 * Math.sin(t * 40), 0); g.lineTo(-14, 5); g.fill(); g.globalCompositeOperation = "source-over";
  if (kind === "cargo") { g.fillStyle = "#c9a24a"; rr(g, -16, -12, 30, 24, 4); g.fill(); g.fillStyle = "#8a6a2a"; g.fillRect(-16, -2, 30, 4); g.strokeStyle = "#b0b5bd"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-10, 12); g.lineTo(-18, 20); g.moveTo(-10, -12); g.lineTo(-18, -20); g.stroke(); }
  else { g.fillStyle = "#d9dde3"; g.fillRect(-16, -9, 16, 18); g.fillStyle = "#f4f2ee"; g.beginPath(); g.moveTo(0, -11); g.lineTo(20, -5); g.lineTo(20, 5); g.lineTo(0, 11); g.fill(); g.fillStyle = "#3c5a8a"; g.fillRect(-14, -26, 10, 16); g.fillRect(-14, 10, 10, 16); }
  g.restore();
}
function lockIcon(g, x, y, s = 1, a = 1) {
  if (a <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  glow(g, 0, 0, 90, RED, .35); g.strokeStyle = "#e9edf2"; g.lineWidth = 9; g.beginPath(); g.arc(0, -18, 22, Math.PI, 0); g.lineTo(22, 0); g.moveTo(-22, -18); g.lineTo(-22, 0); g.stroke();
  g.fillStyle = RED; rr(g, -34, -4, 68, 52, 10); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-34, -4, 68, 6); g.fillStyle = "#3a0d08"; circle(g, 0, 16, 7); g.fill(); g.fillRect(-3, 16, 6, 16);
  g.restore();
}
// glowing exhaust trail along a path function k -> [x, y]
function trail(g, path, k, len, col) {
  g.save(); g.globalCompositeOperation = "lighter"; const n = 30;
  for (let i = 0; i < n; i++) { const k1 = k - len * i / n, k2 = k - len * (i + 1) / n; if (k2 < 0) break; const [x1, y1] = path(k1), [x2, y2] = path(k2);
    g.strokeStyle = rgba(col, .7 * (1 - i / n)); g.lineWidth = 2 + 10 * (i / n); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  g.restore();
}
function miniRocket(g, x, y, ang, s, t) {
  glow(g, x, y, 90 * s, "#ffcf8a", .7);
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.globalCompositeOperation = "lighter"; const L = 90 + 12 * Math.sin(t * 45);
  g.fillStyle = lgrad(g, -40, 0, -40 - L, 0, [[0, "rgba(255,255,240,1)"], [.3, "rgba(255,200,110,.9)"], [1, "rgba(255,90,30,0)"]]); g.beginPath(); g.moveTo(-40, -9); g.quadraticCurveTo(-40 - L * .5, -16, -40 - L, 0); g.quadraticCurveTo(-40 - L * .5, 16, -40, 9); g.fill(); g.globalCompositeOperation = "source-over";
  g.fillStyle = "#2a2d33"; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(-26, sd * 10); g.lineTo(-44, sd * 22); g.lineTo(-40, sd * 10); g.fill(); }
  g.fillStyle = lgrad(g, 0, -11, 0, 11, [[0, "#ffffff"], [.6, "#d6dae0"], [1, "#7d838c"]]); g.fillRect(-40, -10, 62, 20);
  g.beginPath(); g.moveTo(22, -10); g.quadraticCurveTo(44, -8, 52, 0); g.quadraticCurveTo(44, 8, 22, 10); g.fill(); g.fillStyle = PAL.red; g.fillRect(4, -10, 5, 20); g.fillStyle = "#1b1e24"; g.fillRect(-20, -10, 3, 20);
  g.restore();
}
// F6a: three animated inset "lenses": a net, a harpoon, a tug dragging a dead satellite down to burn
function cleanupCards(g, t, D, cx, cy, re) {
  const cards = [["NETS", "CATCH IT", W * .2, D * .16], ["HARPOONS", "SPEAR IT", W * .5, D * .33], ["TUGS", "DRAG IT DOWN TO BURN", W * .8, D * .5]], y = H * .3, R0 = 150;
  cards.forEach(([lab, sub, x, t0], i) => {
    const k = E.outBack(clamp((t - t0) / .7)); if (k <= 0) return; const u = clamp((t - t0 - .4) / Math.max(2.5, D * .3));
    // leader line into the debris cloud
    const ang = -2.4 + i * .8, px = cx + Math.cos(ang) * re * 1.3, py = cy + Math.sin(ang) * re * 1.15; g.strokeStyle = rgba(CYAN, .35 * clamp(k)); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + R0); g.lineTo(px, py); g.stroke(); circle(g, px, py, 5); g.fillStyle = CYAN; g.fill();
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = "rgba(6,12,26,.88)"; circle(g, 0, 0, R0); g.fill(); g.save(); circle(g, 0, 0, R0 - 3); g.clip();
    const Rs = rng(30 + i); for (let j = 0; j < 40; j++) { g.fillStyle = `rgba(255,255,255,${.2 + Rs() * .4})`; g.fillRect(Rs() * 300 - 150, Rs() * 300 - 150, 1.5, 1.5); }
    if (i === 0 || i === 2) g.scale(1.3, 1.3);
    if (i === 0) { // net flies in and wraps a tumbling fragment
      const fx = 20, fy = 0; g.save(); g.translate(fx, fy); g.rotate(t * .8); g.fillStyle = "#9aa1ab"; g.beginPath(); g.moveTo(-26, -14); g.lineTo(10, -24); g.lineTo(28, 4); g.lineTo(4, 24); g.lineTo(-22, 14); g.fill(); g.fillStyle = "#d8a63a"; g.fillRect(-8, -8, 16, 12); g.restore();
      const nk = E.out3(clamp(u * 1.6)), wrap = E.io2(clamp(u * 1.6 - .6)), nx = lerp(-200, fx, nk), sz = lerp(90, 40, wrap);
      g.strokeStyle = CYAN; g.lineWidth = 1.6; for (let a = -3; a <= 3; a++) { g.beginPath(); g.moveTo(nx + a * sz / 3, fy - sz); g.quadraticCurveTo(nx + a * sz / 3 + 20 * (1 - wrap), fy, nx + a * sz / 3, fy + sz); g.stroke(); g.beginPath(); g.moveTo(nx - sz, fy + a * sz / 3); g.quadraticCurveTo(nx, fy + a * sz / 3 - 20 * (1 - wrap), nx + sz, fy + a * sz / 3); g.stroke(); }
      for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { circle(g, nx + ax * sz, fy + ay * sz, 4); g.fillStyle = GOLD; g.fill(); } }
    if (i === 1) { // harpoon with tether hits a dead satellite
      const hk = E.in2(clamp(u * 2)), hx = lerp(-170, -30, hk), jolt = u > .5 ? Math.exp(-(u - .5) * 12) * 8 : 0;
      satellite(g, 40 + jolt, 0, .55, .3 + (u > .5 ? (u - .5) * .6 : 0), "#b9c3cf");
      g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-160, 60); g.quadraticCurveTo(-100, 40, hx - 30, 10); g.stroke();
      g.save(); g.translate(hx, 0); g.rotate(-.05); g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.moveTo(-40, 8); g.lineTo(0, 0); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(16, -1); g.lineTo(-4, -10); g.lineTo(-4, 8); g.fill(); g.restore();
      if (u > .5) glow(g, -26, 0, 60, "#ffe2b0", Math.exp(-(u - .5) * 8)); }
    if (i === 2) { // tug grabs a dead satellite, then both sink into the atmosphere and burn
      const dk = E.io2(clamp(u * 1.5)), sink = E.in2(clamp(u * 1.4 - .45)), sy = lerp(-30, 140, sink), sxp = lerp(0, -40, sink);
      g.fillStyle = rgba("#4d8cff", .5); g.beginPath(); g.arc(0, 560, 470, 0, TAU); g.fill(); g.strokeStyle = rgba("#7fd8ff", .7); g.lineWidth = 3; g.beginPath(); g.arc(0, 560, 470, -2.4, -.7); g.stroke();
      const burn = clamp((sy - 60) / 60); if (burn > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, sxp, sy, sxp - 30, sy - 120, [[0, `rgba(255,170,80,${.9 * burn})`], [1, "rgba(255,80,30,0)"]]); g.beginPath(); g.moveTo(sxp - 30, sy); g.lineTo(sxp - 50, sy - 140); g.lineTo(sxp + 30, sy - 140); g.lineTo(sxp + 30, sy); g.fill(); g.restore(); glow(g, sxp, sy + 10, 70, "#ff8a3d", burn); }
      satellite(g, sxp, sy, .4, .2, "#8a8f98");
      const tx = lerp(120, 0, dk) + sxp, ty = sy - 44; g.fillStyle = "#9be15d"; rr(g, tx - 18, ty - 14, 36, 28, 6); g.fill(); g.strokeStyle = "#9be15d"; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty + 14); g.lineTo(tx, ty + 26); g.stroke(); glow(g, tx + 22, ty, 26, "#cfe4ff", .6); }
    g.restore(); g.strokeStyle = rgba(CYAN, .7); g.lineWidth = 2.5; circle(g, 0, 0, R0); g.stroke(); g.restore();
    text(g, lab, x, y - R0 - 58, { size: 34, w: 700, track: 6, col: "#fff", a: clamp(k) }); text(g, sub, x, y - R0 - 22, { size: 18, w: 400, track: 4, col: CYAN, a: clamp(k) });
  });
}


// ---------- the rescue capsule: shielded crew capsule on a gold-foil landing stage
function rescueCraft(g, x, y, s = 1, o = {}) {
  const t = o.t || 0, hk = o.hatch || 0; g.save(); g.translate(x, y); g.scale(s, s);
  if (o.thrust > 0) { const f = o.thrust * (1 + .15 * Math.sin(t * 40)); g.globalCompositeOperation = "lighter";
    g.fillStyle = lgrad(g, 0, 10, 0, 280 * f, [[0, "rgba(255,250,235,.95)"], [.3, "rgba(160,200,255,.55)"], [1, "rgba(120,160,255,0)"]]); g.beginPath(); g.moveTo(-26, 10); g.lineTo(26, 10); g.lineTo(52 * f, 280 * f); g.lineTo(-52 * f, 280 * f); g.fill(); glow(g, 0, 20, 130 * f, "#cfe4ff", .8); g.globalCompositeOperation = "source-over"; }
  for (const sd of [-1, 1]) { g.strokeStyle = "#8a8f98"; g.lineWidth = 8; g.beginPath(); g.moveTo(sd * 80, -60); g.lineTo(sd * 155, 26); g.stroke(); g.lineWidth = 4; g.strokeStyle = "#6c717a"; g.beginPath(); g.moveTo(sd * 100, -20); g.lineTo(sd * 150, 20); g.stroke(); g.fillStyle = "#6c717a"; ell(g, sd * 156, 28, 28, 7); g.fill(); }
  g.fillStyle = "#2e3138"; g.beginPath(); g.moveTo(-26, -12); g.lineTo(26, -12); g.lineTo(36, 12); g.lineTo(-36, 12); g.fill();
  g.fillStyle = lgrad(g, -125, 0, 125, 0, [[0, "#f0c45a"], [.45, "#c99a3a"], [1, "#6a4e1e"]]); rr(g, -125, -104, 250, 94, 14); g.fill();
  g.strokeStyle = "rgba(80,55,15,.35)"; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-118 + i * 28, -100); g.lineTo(-110 + i * 28 + (i % 2) * 6, -14); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(-125, -104, 250, 5);
  // capsule (sun from the left)
  g.fillStyle = lgrad(g, -115, 0, 115, 0, [[0, "#f2f0ea"], [.55, "#c9c4ba"], [1, "#67645e"]]); g.beginPath(); g.moveTo(-115, -104); g.lineTo(-56, -330); g.quadraticCurveTo(0, -350, 56, -330); g.lineTo(115, -104); g.closePath(); g.fill();
  g.save(); g.clip(); g.strokeStyle = "rgba(40,40,50,.18)"; g.lineWidth = 1.5; for (let r = 0; r < 7; r++) { const yy = -120 - r * 32; g.beginPath(); g.moveTo(-130, yy); g.lineTo(130, yy); g.stroke(); for (let c = -4; c <= 4; c++) { g.beginPath(); g.moveTo(c * 26 + (r % 2) * 13, yy); g.lineTo(c * 26 + (r % 2) * 13, yy - 32); g.stroke(); } }
  g.fillStyle = "#3a3d44"; g.fillRect(-130, -140, 260, 26); g.fillStyle = PAL.red; g.fillRect(-130, -150, 260, 7); g.restore();
  g.fillStyle = "#1c2636"; rr(g, -74, -292, 26, 18, 6); g.fill(); g.fillStyle = "rgba(150,200,255,.45)"; rr(g, -70, -290, 10, 6, 3); g.fill();
  g.strokeStyle = "#9aa1ab"; g.lineWidth = 3; g.beginPath(); g.moveTo(20, -342); g.lineTo(34, -390); g.stroke(); g.fillStyle = "#e9edf2"; ell(g, 36, -392, 14, 5, -.3); g.fill();
  // hatch: closed panel, or an open doorway with a soft warm interior
  const hx = -8, hy = -268, hw = 74, hh = 112;
  if (hk > 0) { g.fillStyle = "#24180f"; rr(g, hx - hw / 2, hy, hw, hh, 16); g.fill(); g.save(); rr(g, hx - hw / 2, hy, hw, hh, 16); g.clip();
    g.fillStyle = rgrad(g, hx, hy + 40, 4, 90, [[0, `rgba(255,205,140,${.55 * hk})`], [1, "rgba(120,70,30,0)"]]); g.fillRect(hx - hw, hy, hw * 2, hh); g.fillStyle = `rgba(60,70,90,${.8 * hk})`; rr(g, hx - 20, hy + 30, 40, 60, 8); g.fill(); g.restore();
    glow(g, hx, hy + 60, 120, "#ffc98a", .22 * hk); }
  g.save(); g.translate(hx - hw / 2, hy); g.scale(1 - hk * .85, 1); g.fillStyle = hk > 0 ? "#b9b4aa" : "#dcd8d0"; rr(g, 0, 0, hw, hh, 16); g.fill(); g.strokeStyle = "#7d7a73"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#6c717a"; rr(g, hw - 22, hh / 2 - 6, 12, 22, 4); g.fill(); g.restore();
  g.restore();
}
// G4a: inside the rescue capsule: eight seats; the pilot laughs at your beard, then heads for the greenhouse
function capsuleSeats(S, sh) {
  const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.02, x: -20 }, to: { z: 1.1, x: 20 } }, p);
  S.layer(1.4, g => {
    g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#0c1220"], [1, "#05070d"]]); g.fillRect(-W, -H, W * 3, H * 3);
    const bl = W * .22, br = W * .78, tl = W * .34, tr2 = W * .66, top = H * .06, bot = H * .93;
    // side walls
    for (const sd of [-1, 1]) { const x0 = sd < 0 ? -W * .2 : W * 1.2, xb = sd < 0 ? bl : br, xt = sd < 0 ? tl : tr2; g.fillStyle = lgrad(g, x0, 0, xb, 0, [[0, "#1a2232"], [1, "#2a3448"]]); g.beginPath(); g.moveTo(x0, -H * .2); g.lineTo(xt, top); g.lineTo(xb, bot); g.lineTo(x0, H * 1.2); g.fill();
      for (let i = 1; i < 6; i++) { const k = i / 6; g.strokeStyle = "rgba(160,185,225,.12)"; g.lineWidth = 2; g.beginPath(); g.moveTo(lerp(x0, xt, k), lerp(-H * .2, top, k)); g.lineTo(lerp(x0, xb, k), lerp(H * 1.2, bot, k)); g.stroke(); }
      for (let i = 0; i < 5; i++) { const on = Math.sin(t * (1.2 + i * .4) + i + sd) > 0, xx = lerp(xb, x0, .35) + sd * 0, yy = H * (.3 + i * .1); g.fillStyle = on ? ["#3fd17a", "#ffcf5a", "#4db8ff"][i % 3] : "#20262f"; circle(g, lerp(xt, xb, .3 + i * .1) + sd * 60, yy, 4); g.fill(); } }
    // back wall + ceiling window
    g.fillStyle = lgrad(g, 0, top, 0, bot, [[0, "#3a4660"], [1, "#222a3a"]]); g.beginPath(); g.moveTo(tl, top); g.lineTo(tr2, top); g.lineTo(br, bot); g.lineTo(bl, bot); g.fill();
    const wx = W / 2, wy = H * .17, wr = 70; g.save(); circle(g, wx, wy, wr); g.clip(); g.fillStyle = "#02040a"; g.fillRect(wx - wr, wy - wr, wr * 2, wr * 2); const R = rng(9); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${R()})`; g.fillRect(wx - wr + R() * wr * 2, wy - wr + R() * wr * 2, 1.6, 1.6); } g.restore();
    g.strokeStyle = "#9aa3b2"; g.lineWidth = 14; circle(g, wx, wy, wr + 8); g.stroke(); glow(g, wx, wy, 160, "#7fb8ff", .12);
    g.fillStyle = "#fff4e2"; rr(g, tl + 40, top + 6, tr2 - tl - 80, 8, 4); g.fill(); glow(g, W / 2, top + 10, 600, "#ffe2b8", .2);
    // floor
    g.fillStyle = lgrad(g, 0, bot, 0, H * 1.2, [[0, "#1a2030"], [1, "#0a0d14"]]); g.fillRect(-W, bot, W * 3, H);
    // eight seats: back row of four, front row of four; they light up one by one
    const lit = Math.floor(clamp(inv(D * .08, D * .5, t)) * 8.999);
    const rows = [[H * .62, .62, [.38, .46, .54, .62]], [H * .92, .9, [.27, .42, .58, .73]]];
    let n = 0; rows.forEach(([yy, s, xs], r) => xs.forEach(xf => { n++; seatFront(g, W * xf, yy, s, n, n <= lit, t); }));
  });
  S.layer(1.1, g => {
    const ground = H * 1.02, lightO = { a: -1.3, rim: "#cfe4ff", rimA: .7, amt: .4, cel: .3 };
    const P = A.idle(t, 2); P.smile = 1; P.open = .35; P.head = -.06;
    person(g, { x: W * .12, y: ground, sc: 1.15, c: Object.assign({}, CREW.you, { beard: 1 }), P, face: 1, slot: 0, light: lightO });
    const go = t > D * .72, wx = go ? W * .87 + (t - D * .72) * 260 : W * .87, laugh = Math.sin(t * 11);
    const P2 = go ? A.walk(t, 0, .8) : A.idle(t, 4); if (!go) { P2.smile = 1; P2.open = .55 + .25 * laugh; P2.bob = -Math.abs(laugh) * 3; P2.armF = [.9, 1.2]; P2.head = .08 * laugh; } else { P2.smile = lerp(1, 0, inv(D * .72, D * .9, t)); }
    person(g, { x: wx, y: ground, sc: 1.12, c: CREW.pilot, P: P2, face: go ? 1 : -1, slot: 1, light: lightO });
    glow(g, W * 1.02, H * .62, 420, "#9be15d", .25 * fadeIn(t, D * .7, .6));
  });
  S.screen(g => { const a = fadeIn(t, .3); text(g, String(Math.max(1, Math.floor(clamp(inv(D * .08, D * .5, t)) * 8.999))), W - 120, 150, { font: F.mono, size: 110, w: 700, align: "right", col: GOLD, a, glow: rgba(GOLD, .4), glowR: 24 });
    text(g, "SEATS", W - 120, 225, { size: 26, w: 700, track: 10, align: "right", col: "#fff", a }); text(g, "BUILT FOR EXACTLY THIS FLIGHT", W - 120, 268, { size: 20, w: 400, track: 5, align: "right", col: "rgba(255,255,255,.75)", a: fadeIn(t, D * .45) }); });
}
function seatFront(g, x, y, s, n, lit, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.35)"; ell(g, 0, 6, 110, 14); g.fill();
  g.fillStyle = "#4a5266"; g.fillRect(-10, -60, 20, 64);
  g.fillStyle = lgrad(g, -80, 0, 80, 0, [[0, "#556079"], [.5, "#3d465b"], [1, "#262d3c"]]); rr(g, -74, -300, 148, 230, 26); g.fill();
  rr(g, -44, -360, 88, 64, 18); g.fill(); rr(g, -86, -110, 172, 52, 18); g.fill();
  g.fillStyle = "#2a3142"; for (const sd of [-1, 1]) { rr(g, sd * 92 - 14, -200, 28, 110, 10); g.fill(); }
  g.strokeStyle = "#ff8a3d"; g.lineWidth = 9; g.beginPath(); g.moveTo(-52, -290); g.lineTo(-6, -170); g.moveTo(52, -290); g.lineTo(6, -170); g.moveTo(-60, -100); g.lineTo(0, -160); g.lineTo(60, -100); g.stroke();
  g.fillStyle = "#c9cdd3"; circle(g, 0, -165, 14); g.fill();
  if (lit) { g.strokeStyle = rgba(CYAN, .85); g.lineWidth = 3; rr(g, -74, -300, 148, 230, 26); g.stroke(); glow(g, 0, -330, 60, CYAN, .3); }
  text(g, String(n), 0, -328, { font: F.mono, size: 30, w: 700, col: lit ? CYAN : "rgba(255,255,255,.35)" });
  g.restore();
}


// ---------- small props
function bucket(g, x, y, fill, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-22, -20); g.lineTo(22, -20); g.lineTo(17, 22); g.lineTo(-17, 22); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); if (fill === "#4db8ff") glow(g, 0, 0, 40, "#4db8ff", .4); } g.strokeStyle = fill ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.3)"; g.lineWidth = 2.5; g.stroke();
  g.beginPath(); g.arc(0, -20, 20, Math.PI, 0); g.stroke(); g.restore();
}
function grape(g, x, y, s, k, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.35)"; ell(g, 10, 140, 120, 16); g.fill();
  g.fillStyle = rgrad(g, -40, -50, 10, 150, [[0, mix3("#c6ec8a", "#a06a3a", k)], [.6, mix3("#6aa63a", "#6a3a1c", k)], [1, mix3("#2f5a18", "#2a140a", k)]]); circle(g, 0, 0, 130); g.fill();
  // wrinkles deepen as it dries
  const R = rng(19); for (let i = 0; i < 16; i++) { const a = R() * TAU, r0 = 20 + R() * 60, l = 40 + R() * 70, kk = clamp(k * 1.5 - i * .04); if (kk <= 0) continue;
    const x0 = Math.cos(a) * r0, y0 = Math.sin(a) * r0, x1 = x0 + Math.cos(a + 1.2) * l, y1 = y0 + Math.sin(a + 1.2) * l, cxp = (x0 + x1) / 2 + Math.cos(a) * 18, cyp = (y0 + y1) / 2 + Math.sin(a) * 18;
    g.strokeStyle = `rgba(30,12,4,${.55 * kk})`; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cxp, cyp, x1, y1); g.stroke();
    g.strokeStyle = `rgba(255,220,170,${.25 * kk})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 4, y0 - 4); g.quadraticCurveTo(cxp - 4, cyp - 4, x1 - 4, y1 - 4); g.stroke(); }
  g.fillStyle = `rgba(255,255,255,${lerp(.45, .15, k)})`; ell(g, -48, -58, 34, 16, -.6); g.fill();
  g.strokeStyle = "#5a4a2a"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -128); g.quadraticCurveTo(8, -160, 26, -176); g.stroke();
  g.restore();
}
// side view of an EVA boot + lower suit leg; sole bottom at (x, y)
function moonBoot(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = lgrad(g, -140, 0, 60, 0, [[0, "#f4f5f7"], [.6, "#d4d8de"], [1, "#9aa1ab"]]); rr(g, -132, -760, 176, 500, 60); g.fill();
  g.strokeStyle = "rgba(120,128,140,.5)"; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const yy = -700 + i * 80; g.beginPath(); g.moveTo(-128, yy); g.quadraticCurveTo(-44, yy + 18, 40, yy); g.stroke(); }
  g.fillStyle = PAL.red; g.fillRect(-132, -470, 176, 12);
  g.fillStyle = lgrad(g, 0, -300, 0, -250, [[0, "#c7ccd4"], [.5, "#8d949e"], [1, "#5b6270"]]); rr(g, -142, -300, 196, 46, 12); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(-138, -296, 188, 4);
  g.fillStyle = lgrad(g, -150, 0, 190, 0, [[0, "#eef0f3"], [.55, "#cfd4db"], [1, "#8d939c"]]); g.beginPath(); g.moveTo(-138, -256); g.lineTo(46, -256); g.bezierCurveTo(70, -150, 150, -120, 186, -70); g.lineTo(190, -40); g.lineTo(-150, -40); g.lineTo(-146, -200); g.closePath(); g.fill();
  g.strokeStyle = "rgba(100,108,120,.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(40, -200); g.bezierCurveTo(80, -130, 120, -110, 150, -84); g.stroke();
  g.fillStyle = "#3c5a8a"; rr(g, -40, -180, 120, 22, 8); g.fill(); g.fillStyle = "#c9cdd3"; rr(g, 60, -184, 22, 30, 5); g.fill();
  g.fillStyle = "#2e323a"; rr(g, -158, -44, 356, 44, 16); g.fill(); g.fillStyle = "#1c1f25"; for (let i = 0; i < 12; i++) g.fillRect(-148 + i * 29, -6, 18, 10);
  g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(-150, -44, 340, 5);
  g.restore();
}


// soft shaded cumulus sprite (cached per variant)
function cloud(g, x, y, s, v) {
  const c = cached("cloud" + (v % 4), 560, 240, (q, w, h) => { const R = rng(70 + v % 4), puffs = [];
    for (let i = 0; i < 9; i++) { const px = 90 + R() * 380, r = 40 + R() * 50 * (1 - Math.abs(px - 280) / 320); puffs.push([px, 170 - r * .6 - R() * 30, r]); }
    for (const [px, py, r] of puffs) { q.fillStyle = "rgba(160,182,210,.95)"; circle(q, px + 4, py + 12, r); q.fill(); }
    for (const [px, py, r] of puffs) { q.fillStyle = rgrad(q, px - r * .3, py - r * .4, 0, r * 1.1, [[0, "#ffffff"], [.7, "#eef4fb"], [1, "rgba(220,232,245,.9)"]]); circle(q, px, py, r * .92); q.fill(); }
  });
  g.drawImage(c, x - 280 * s, y - 180 * s, 560 * s, 240 * s);
}

// ---------- small helpers
function mix3(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = s => Math.round(lerp(pa >> s & 255, pb >> s & 255, clamp(k))); return `rgb(${c(16)},${c(8)},${c(0)})`; }
function arrowR(g, x1, y1, x2, y2, k) { if (k <= 0) return; const x = lerp(x1, x2, k); g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y2); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(x + 16, y2); g.lineTo(x - 4, y2 - 12); g.lineTo(x - 4, y2 + 12); g.fill(); }
let _rego = null;
function noise2tile() {
  if (_rego) return _rego; const c = document.createElement("canvas"); c.width = 960; c.height = 540; const s = c.getContext("2d"); const R = rng(17);
  s.fillStyle = "#77736d"; s.fillRect(0, 0, 960, 540);
  for (let i = 0; i < 9000; i++) { const v = 90 + R() * 90 | 0; s.fillStyle = `rgba(${v},${v - 4},${v - 10},${.35 + R() * .4})`; const r = R() * 2.2 + .4; s.fillRect(R() * 960, R() * 540, r, r); }
  for (let i = 0; i < 40; i++) { const x = R() * 960, y = R() * 540, r = 3 + R() * 14; s.fillStyle = "rgba(30,28,30,.35)"; ell(s, x + r * .3, y + r * .3, r, r * .7); s.fill(); s.fillStyle = "rgba(220,212,200,.5)"; ell(s, x, y, r * .9, r * .6); s.fill(); }
  return (_rego = c);
}
function bootPrint(g, x, y, s, k, flip) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(flip ? .08 : -.05); g.scale(s, s * .5); g.globalAlpha = k;
  // depression: dark on the sun side wall, bright on the far wall
  g.fillStyle = rgrad(g, -40, -30, 20, 200, [[0, "rgba(28,26,28,.75)"], [1, "rgba(28,26,28,0)"]]); rr(g, -170, -70, 340, 140, 70); g.fill();
  g.fillStyle = "rgba(70,66,62,.85)"; rr(g, -150, -55, 300, 110, 55); g.fill();
  g.strokeStyle = "rgba(255,244,228,.55)"; g.lineWidth = 6; g.beginPath(); g.moveTo(-120, 58); g.quadraticCurveTo(0, 70, 120, 58); g.stroke();
  g.strokeStyle = "rgba(15,14,16,.7)"; g.lineWidth = 7; g.beginPath(); g.moveTo(-130, -50); g.quadraticCurveTo(0, -64, 130, -50); g.stroke();
  // tread: chevron grooves, lit edge under each
  for (let i = 0; i < 9; i++) { const xx = -118 + i * 29; g.strokeStyle = "rgba(35,33,35,.5)"; g.lineWidth = 8; g.beginPath(); g.moveTo(xx, -36); g.lineTo(xx + 10, 0); g.lineTo(xx, 36); g.stroke();
    g.strokeStyle = "rgba(220,210,195,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(xx + 7, -36); g.lineTo(xx + 17, 0); g.lineTo(xx + 7, 36); g.stroke(); }
  g.restore();
}
