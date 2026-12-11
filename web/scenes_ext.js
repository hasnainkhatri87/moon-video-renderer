// exterior + space scenes: surface, launches, landers, debris, eclipse, Earth return
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, shade, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, rng, fbm1, noise1, fract } from "./core.js";
import { PAL, starfield, spaceBg, sunDisc, terrainLayer, ridgeY, baseModules, rover, dustBurst, text, F, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, pose, A, CREW } from "./rig.js";
import { infoBg } from "./scenes_info.js";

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
function lunar(S, o = {}) {
  const t = S.t, sunA = o.sunA ?? 1;
  S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, o.starSeed || 5, 1100, W * 1.6, H * 1.6, o.stars ?? .55); if (o.sky) o.sky(g); });
  if (o.earth !== 0) S.layer(14, g => drawPlanet(g, S.planets, o.ex ?? W * .74, o.ey ?? H * .37, o.er ?? 62, { rot: 4.1 + t * .02, tilt: .35, sun: [-.95, .05, .3], lights: 1, cloudRot: t * .01 }));
  if (sunA > 0) S.layer(12, g => sunDisc(g, o.sx ?? W * .06, o.sy ?? H * .43, o.sr || 18, sunA));
  const lit = sunA > .3, sd = o.sunDir ?? -1;
  S.layer(8, g => terrainLayer(g, "far" + (lit ? "L" : "D"), { seed: 2, y: H * .5, amp: 90, col: lit ? "#56534f" : "#2a2a2e", hi: lit ? "#cfc6b6" : "#55565e", lo: "#141316", sun: sd, craters: 4, light: lit ? "#ffe7c2" : "#9fb2d0" }));
  S.layer(4, g => { terrainLayer(g, "mid" + (lit ? "L" : "D"), { seed: 5, y: H * .62, amp: 70, col: lit ? "#6d6a65" : "#34343a", hi: lit ? "#e6dccb" : "#6b6e78", lo: "#18171a", sun: sd, craters: 12, light: lit ? "#fff0d4" : "#a8bad6" }); if (o.mid) o.mid(g, x => ridgeY(5, H * .62, 70, x)); });
  S.layer(1.6, g => { terrainLayer(g, "near" + (lit ? "L" : "D"), { seed: 9, y: H * .84, amp: 60, col: lit ? "#77736d" : "#3a3a40", hi: lit ? "#f2e8d6" : "#777b86", lo: "#141316", sun: sd, craters: 10, cscale: 1.6, light: lit ? "#fff3df" : "#b0c2dc" }); });
  return x => ridgeY(9, H * .84, 60, x) + 18;
}
function fgRocks(S) { S.layer(.62, g => { const R = rng(4); for (let i = 0; i < 5; i++) { const x = [-60, 240, 1500, 1780, 2050][i], y = H * .97 + R() * 40, r = 50 + R() * 70;
  g.fillStyle = "#121113"; ell(g, x, y, r * 1.4, r * .8); g.fill(); g.fillStyle = "rgba(240,228,210,.45)"; ell(g, x - r * .5, y - r * .45, r * .7, r * .3); g.fill(); } }, { blur: 9 }); }
const hud = (g, t, a, l1, l2, col = GOLD) => { const k = fadeIn(t, a); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = "rgba(5,8,16,.55)"; rr(g, 90, H - 190, 640, 110, 14); g.fill(); g.fillStyle = col; g.fillRect(90, H - 190, 6, 110);
  text(g, l1, 120, H - 155, { size: 22, w: 400, align: "left", track: 5, col: "rgba(255,255,255,.75)" }); text(g, l2, 120, H - 113, { size: 40, w: 700, align: "left", col: "#fff" }); g.restore(); };

// debris cloud around a planet centred at cx,cy radius re (2D projected shells)
function debris(g, cx, cy, re, t, dens, o = {}) {
  const R = rng(o.seed || 7), n = Math.round(2600 * dens), tilt = .35;
  for (let i = 0; i < n; i++) { const rad = re * (1.06 + Math.pow(R(), 2) * .5), inc = (R() - .5) * 2.4, w = (.25 + R() * .3) * (re * 1.2 / rad), th = R() * TAU + w * t * .5;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad, y = z * Math.sin(inc), z2 = z * Math.cos(inc), yy = y * Math.cos(tilt) - z2 * Math.sin(tilt), zz = y * Math.sin(tilt) + z2 * Math.cos(tilt);
    if (zz < 0 && Math.hypot(x, yy) < re) continue; if ((zz > 0) !== !!o.front) continue;
    const hot = o.hot && R() < .5; g.fillStyle = hot ? "rgba(255,170,110,.9)" : `rgba(${200 + R() * 55 | 0},${190 + R() * 50 | 0},${180 + R() * 40 | 0},${.5 + R() * .5})`; const sz = 1.4 + R() * 1.8; g.fillRect(cx + x - sz / 2, cy + yy - sz / 2, sz, sz); }
}

export const EXT = {
  surface: {
    grade: { bloom: .6, temp: .05, con: 1.12, sat: 1.05, vig: .62 },
    draw(S, sh) {
      const { t, p } = S, who = sh.who || "stand", dusk = sh.dusk, flare = sh.flare;
      S.cam = camAt(sh.cam || "driftR", p, E.io2); if (who === "fall" || who === "slip") S.cam = add(S.cam, shake(t, 6, .6));
      const gy = lunar(S, { earth: sh.earth ?? 1, sunA: dusk ? lerp(1, 0, E.io2(inv(.5, 3, t))) : 1, sr: flare ? 26 : 18, stars: sh.star ? 1 : .55,
        sky: g => { if (sh.star) { const k = p, x = lerp(W * .25, W * .7, k), y = lerp(H * .18, H * .12, k); glow(g, x, y, 40, "#fff6d0", .9); circle(g, x, y, 4); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = "rgba(255,246,208,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 180, y + 30); g.lineTo(x, y); g.stroke(); } },
        mid: (g, my) => { if (!sh.pad) baseModules(g, W * .62, my(W * .62) + 8, .34, { t, win: dusk ? 1 : .8 }); else { g.fillStyle = "#4a4844"; ell(g, W * .4, my(W * .4) + 14, 160, 22); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; ell(g, W * .4, my(W * .4) + 14, 120, 16); g.stroke(); baseModules(g, W * .9, my(W * .9) + 6, .14, { t }); } } });
      const L = Object.assign({}, SUITL, dusk ? { rim: "#9fb8ff", rimA: lerp(.95, .4, p) } : {}, flare ? { rim: "#ffb070", tint: "#ff7a30", tintA: .12 } : {});
      S.layer(1.25, g => {
        if (who === "stand") { const n = sh.n ?? 1; for (let i = 0; i < n; i++) { const x = W * (n === 1 ? .38 : .3 + i * .5 / Math.max(1, n - 1)); const P = A.idle(t + i * 1.7, i); if (sh.star) { P.head = -.4; P.armF = [i % 2 ? 2.4 : .2, .3]; }
          person(g, { x, y: gy(x) + (i % 2) * 10, sc: .55 - (i % 2) * .04, c: CREW[["you", "cmdr", "kenji", "doc", "amara", "tomas"][i % 6]], P, suit: true, slot: i % 2, face: i % 3 ? -1 : 1, cast: { len: sh.longShadow ? 6 : 2.4, dir: -1, a: .55, sq: .2 }, light: L }); } }
        if (who === "hop") { const x = lerp(W * .15, W * .75, p); person(g, { x, y: gy(x), sc: .6, c: CREW.you, P: A.hop(t), suit: true, cast: { len: 2.4, dir: -1, a: .5, sq: .2 }, light: L }); const n = Math.floor(t * .95); for (let k = Math.max(0, n - 2); k <= n; k++) { const lx = lerp(W * .15, W * .75, (k / .95) / S.dur); dustBurst(g, lx, gy(lx), t - k / .95, 30 + k, 26, .6); } }
        if (who === "walk") { const x = lerp(W * .25, W * .6, p); person(g, { x, y: gy(x), sc: .58, c: CREW.you, P: A.walk(t, 0, .6), suit: true, cast: { len: 3, dir: -1, a: .5, sq: .2 }, light: L }); }
        if (who === "fall" || who === "slip") { const tf = who === "fall" ? 1.4 : .9, x = lerp(W * .3, W * .55, clamp(t / tf)) , k = E.out3(inv(tf, tf + .5, t));
          g.save(); g.translate(x, gy(x)); g.rotate(k * (who === "fall" ? 1.35 : -1.3)); const P = t < tf ? A.hop(t) : pose({ armF: [2.2, .4], armB: [1.8, .3], legF: [.6, .4], legB: [-.2, .3], open: .6, smile: who === "fall" ? .6 : -.2, brow: 1 });
          person(g, { x: 0, y: 0, sc: .6, c: who === "slip" ? CREW.tomas : CREW.you, P, suit: true, light: L, shadow: false }); g.restore();
          if (t > tf) dustBurst(g, x + 40, gy(x), t - tf, 77, 70, 1.2); }
        if (who === "rover") { const x = lerp(W * .1, W * .55, p); rover(g, x, gy(x) + 4, .55, { t, face: 1, bucket: true }); if (fract(t * 2) < .5) dustBurst(g, x - 50, gy(x), fract(t * .5) * 2, 3, 20, .4); }
      });
      fgRocks(S);
      if (flare) S.screen(g => { const k = fadeIn(t, .6); g.fillStyle = rgba("#ff3b20", .12 * k * (.6 + .4 * Math.sin(t * 6))); g.fillRect(0, 0, W, H); hud(g, t, .5, "SOLAR STORM WARNING", "30 MINUTES", RED); });
      if (dusk) S.screen(g => hud(g, t, 1.2, "SUN BEHIND THE MOUNTAINS", "BATTERY POWER", CYAN));
      if (flare) S.post.halo = 1.2;
    },
  },
  earthHang: {
    grade: { bloom: .8, temp: -.05, con: 1.12, vig: .7 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0, y: 10 }, to: { z: 1.12, y: -10 } }, p, E.io2);
      const ey = H * .5 + (sh.wobble ? Math.sin(t * .6) * 6 : 0);
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 17, 1400, W * 1.6, H * 1.6, .7); });
      S.layer(9, g => drawPlanet(g, S.planets, W * .5, ey, 220, { rot: 3.1 + t * .03, tilt: .4, sun: [-.85, .2, .5], lights: 1, cloudRot: t * .01 }));
      S.layer(3, g => terrainLayer(g, "hangRim", { seed: 31, y: H * .8, amp: 60, col: "#4b4844", hi: "#e6dccb", lo: "#0d0c0e", sun: -1, craters: 5, light: "#ffe7c2" }));
      if (sh.people) S.layer(2.2, g => { [["you", .42, 0], ["cmdr", .56, 1]].forEach(([k, x, i]) => { const X = W * x; person(g, { x: X, y: ridgeY(31, H * .8, 60, X) + 12, sc: .5 - i * .05, c: CREW[k], P: A.idle(t + i * 2, i), suit: true, view: "back", slot: i, light: { a: Math.PI + .3, rim: "#bcd8ff", rimA: 1, amt: .65, shadow: "#04060c" } }); }); });
      if (sh.wobble) S.screen(g => hud(g, t, .8, "EARTH IN THE SKY", "NEVER RISES · NEVER SETS", CYAN));
    },
  },
  signal: {
    grade: { bloom: .8, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "distance"; S.cam = camAt("push", p);
      const ex = W * .2, mx = W * .8, cy = H * .52;
      S.layer(Infinity, g => { spaceBg(g, "#03050b"); starfield(g, 22, 1300, W * 1.6, H * 1.6, .6); });
      S.layer(2, g => {
        g.strokeStyle = "rgba(127,216,255,.25)"; g.setLineDash([6, 12]); g.lineWidth = 2; g.beginPath(); g.moveTo(ex + 130, cy); g.lineTo(mx - 70, cy); g.stroke(); g.setLineDash([]);
        drawPlanet(g, S.planets, ex, cy, 120, { rot: 2.2 + t * .04, tilt: .4, sun: [-.3, .2, .9], cloudRot: t * .01 });
        drawPlanet(g, S.planets, mx, cy, 50, { moon: true, rot: 1 + t * .01, tilt: -.3, sun: [-.6, .1, .8] });
        if (mode === "ships") { for (let k = 0; k < 4; k++) { const u = fract(t * .22 + k * .25), x = lerp(ex + 140, mx - 70, u), y = cy - Math.sin(u * Math.PI) * 120 * (k % 2 ? 1 : -1);
            g.fillStyle = k === 0 ? "#fff" : GOLD; circle(g, x, y, 6); g.fill(); glow(g, x, y, 30, k === 0 ? "#cfe4ff" : GOLD, .7); }
          text(g, "A SHIP BRINGS YOU · A SHIP TAKES YOU HOME", W / 2, H * .2, { size: 30, w: 600, track: 5, a: fadeIn(t, .3) });
          text(g, "CARGO EVERY FEW MONTHS", W / 2, H * .84, { size: 28, w: 400, track: 8, col: GOLD, a: fadeIn(t, 1.2) }); }
        if (mode === "distance") { const k = E.out3(inv(.3, 2.4, t)); g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(ex + 130, cy + 170); g.lineTo(lerp(ex + 130, mx - 70, k), cy + 170); g.stroke();
          text(g, Math.round(384400 * k).toLocaleString("en-US") + " km", W / 2, cy + 220, { font: F.mono, size: 52, w: 700, col: GOLD });
          const hit = fadeIn(t, 2.6); if (hit > 0) { glow(g, ex + 150, cy - 40, 160, "#ff6a3a", hit * (.6 + .4 * Math.sin(t * 8))); text(g, "DAY 71", ex, cy - 190, { size: 40, w: 700, col: RED, a: hit }); } }
        if (mode === "delay") { const per = 2.6, u = fract(t / per), there = u < .5, k = there ? u * 2 : (u - .5) * 2, x = there ? lerp(ex + 130, mx - 70, k) : lerp(mx - 70, ex + 130, k);
          for (let i = 0; i < 6; i++) { g.fillStyle = there ? `rgba(127,216,255,${1 - i * .15})` : `rgba(255,207,90,${1 - i * .15})`; circle(g, x + (there ? -1 : 1) * i * 18, cy, 9 - i); g.fill(); }
          glow(g, x, cy, 60, there ? CYAN : GOLD, .7);
          text(g, (k * 1.28).toFixed(2) + " s", W / 2, cy + 120, { font: F.mono, size: 64, w: 700, col: there ? CYAN : GOLD });
          text(g, there ? "“I LOVE YOU”" : "… AND BACK", W / 2, cy - 110, { size: 34, w: 600, track: 5, col: "#fff" }); }
      });
    },
  },
  debrisEarth: {
    grade: { bloom: .8, temp: -.1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "grow"; S.cam = camAt({ from: { z: 1 }, to: { z: 1.1 } }, p, E.io2);
      const cx = W * .5, cy = H * .55, re = mode === "meteors" ? 1400 : mode === "earthLife" ? 520 : 300;
      const ry = mode === "meteors" ? H * .55 + 1400 - 260 : mode === "earthLife" ? H * .5 : cy;
      let dens = { grow: lerp(.15, 1, E.io2(inv(.3, S.dur * .8, t))), rocket: 1, gap: .55, clear: lerp(.8, .3, E.io2(p)), cleanup: .45, earthLife: 0, meteors: 0 }[mode];
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 14, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(5, g => debris(g, cx, ry, re, t, dens));
      S.layer(5, g => drawPlanet(g, S.planets, cx, ry, re, { rot: (mode === "earthLife" ? 4.6 : 1.2) + t * .02, tilt: .4, sun: mode === "earthLife" ? [.9, .1, -.3] : [-.8, .3, .5], lights: 1, cloudRot: t * .01 }));
      S.layer(5, g => {
        debris(g, cx, ry, re, t, dens, { front: true });
        if (mode === "rocket" || mode === "gap") { const k = E.in2(clamp(t / (S.dur * .9))), a0 = -1.9, x = cx + Math.cos(a0) * re * lerp(1, 1.9, k) + k * 140, y = ry + Math.sin(a0) * re * lerp(1, 1.9, k);
          if (mode === "gap") { g.strokeStyle = rgba("#6be38a", .5 * fadeIn(t, .3)); g.lineWidth = 40; g.beginPath(); g.moveTo(cx + Math.cos(a0) * re, ry + Math.sin(a0) * re); g.quadraticCurveTo(cx + 40, ry - re * 1.7, cx + 300, ry - re * 1.95); g.stroke(); g.fillStyle = "#020309"; g.globalAlpha = .0; }
          g.globalAlpha = 1; glow(g, x, y, 40, "#ffcf8a", 1); circle(g, x, y, 5); g.fillStyle = "#fff"; g.fill();
          if (mode === "rocket" && t > S.dur * .55) { const a = 1 - inv(S.dur * .55, S.dur * .55 + .6, t); glow(g, x, y, 200 * (1 - a) + 30, "#ffd28a", a); } }
        if (mode === "meteors") { const R = rng(3); for (let i = 0; i < 14; i++) { const ph = fract(t * (.25 + R() * .3) + R()), x0 = R() * W * 1.2 - 100, y0 = H * .05 + R() * H * .3, x = x0 + ph * 500, y = y0 + ph * 260;
          const a = Math.sin(ph * Math.PI); g.strokeStyle = `rgba(255,220,170,${a})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 120, y - 62); g.lineTo(x, y); g.stroke(); glow(g, x, y, 26, "#ffcf8a", a); } }
        if (mode === "cleanup") { const items = [["NETS", -2.4, n => { g.strokeStyle = CYAN; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-40 + k * 20, -40); g.lineTo(-40 + k * 20, 40); g.moveTo(-40, k * 20); g.lineTo(40, k * 20); g.stroke(); } }],
            ["HARPOONS", -.8, n => { g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.moveTo(-50, 20); g.lineTo(40, -20); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(50, -25); g.lineTo(28, -24); g.lineTo(40, -6); g.fill(); }],
            ["TUGS", .8, n => satellite(g, 0, 0, .3, t * .3, "#9be15d")]];
          items.forEach(([lab, ang, fn], i) => { const k = E.outBack(clamp((t - .4 - i * .5) / .6)); if (k <= 0) return; const x = cx + Math.cos(ang) * re * 1.75, y = ry + Math.sin(ang) * re * 1.35;
            g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "rgba(10,16,30,.85)"; circle(g, 0, 0, 70); g.fill(); g.strokeStyle = rgba(CYAN, .6); g.lineWidth = 2; g.stroke(); fn(); g.restore(); text(g, lab, x, y + 100, { size: 24, w: 700, track: 4, a: clamp(k) }); }); }
      });
      S.screen(g => {
        if (mode === "grow") { text(g, "WEEK " + (1 + Math.min(2, Math.floor(p * 3))), W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: GOLD }); hud(g, t, .6, "FRAGMENTS IN ORBIT", Math.round(lerp(40000, 380000, dens)).toLocaleString("en-US")); }
        if (mode === "rocket") hud(g, t, .5, "EVERY LAUNCH", "FLIES THROUGH IT", RED);
        if (mode === "gap") hud(g, t, .5, "MISSION CONTROL FINDS", "A GAP", "#6be38a");
        if (mode === "clear") hud(g, t, .5, "EVERY MONTH", "FEWER FRAGMENTS", "#6be38a");
        if (mode === "earthLife") { const it = [["GPS", "PATCHY", GOLD], ["WEATHER", "WORSE", GOLD], ["SATELLITE TV", "DARK", RED], ["THE LIGHTS", "STAY ON", "#6be38a"]];
          it.forEach(([a, b, c], i) => { const k = fadeIn(t, .4 + i * .55); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(5,8,16,.6)"; rr(g, 100, 200 + i * 120, 470, 92, 14); g.fill(); g.fillStyle = c; g.fillRect(100, 200 + i * 120, 6, 92);
            text(g, a, 130, 230 + i * 120, { size: 22, w: 400, track: 4, align: "left", col: "rgba(255,255,255,.75)" }); text(g, b, 130, 266 + i * 120, { size: 34, w: 700, align: "left", col: c }); g.restore(); }); }
        if (mode === "meteors") hud(g, t, .6, "OLD FRAGMENTS BURN UP", "AS SHOOTING STARS");
      });
    },
  },
  satCollision: {
    grade: { bloom: .9, con: 1.12, vig: .7 },
    draw(S) {
      const { t, p } = S, hit = 2.2; S.cam = camAt({ from: { z: 1 }, to: { z: 1.15 } }, p, E.io2); if (t > hit) S.cam = add(S.cam, shake(t, 18 * Math.max(0, 1 - (t - hit) / 1.5), 3));
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 41, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(12, g => drawPlanet(g, S.planets, W * .5, H * 1.9, 1150, { rot: 2.4 + t * .01, tilt: .3, sun: [-.5, -.6, .6], cloudRot: t * .006, lights: 1 }));
      S.layer(1.5, g => {
        const k = clamp(t / hit), cx = W * .5, cy = H * .42;
        if (t < hit) { satellite(g, lerp(-200, cx - 60, k), lerp(cy - 120, cy, k), .9, .3 + t * .2, "#d8a63a"); satellite(g, lerp(W + 200, cx + 60, k), lerp(cy + 160, cy, k), .8, -.5 - t * .15, "#b9c3cf"); }
        else { const a = t - hit, R = rng(5);
          for (let i = 0; i < 260; i++) { const ang = R() * TAU, sp = 80 + R() * 520, x = cx + Math.cos(ang) * sp * a, y = cy + Math.sin(ang) * sp * a * .7, s = 2 + R() * 7;
            g.save(); g.translate(x, y); g.rotate(a * (R() * 10 - 5)); g.fillStyle = R() < .4 ? "#d8a63a" : R() < .5 ? "#3c5a8a" : "#c9cdd3"; g.fillRect(-s, -s * .6, s * 2, s * 1.2); g.restore(); }
          glow(g, cx, cy, 600 * Math.max(0, 1 - a * .8) + 80, "#ffe2b0", Math.max(0, 1 - a * .6)); }
      });
      S.post.flash = t > hit ? Math.max(0, 1 - (t - hit) / .35) * .9 : 0;
      S.screen(g => { hud(g, t, .4, "LOW EARTH ORBIT", "TWO OLD SATELLITES"); if (t > hit + .8) text(g, "≈ 8 KM / S", W - 120, H - 120, { font: F.mono, size: 60, w: 700, align: "right", col: GOLD, a: fadeIn(t, hit + .8) }); });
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
        if (ph !== "pad" && ph !== "ascent") { const R = rng(9); for (let i = 0; i < 46; i++) { const sd = R() < .5 ? -1 : 1, age = clamp(t - .6 - R() * 1.2), r = (60 + R() * 120) * (.4 + age * 1.2), xx = x + sd * (60 + age * (300 + R() * 700)), yy = H * .86 - 20 - R() * 120 * age;
          if (age <= 0) continue; const sh2 = R() * .25; g.fillStyle = night ? `rgba(${110 + R() * 40},${80 + R() * 30},${70},${.6})` : `rgba(${Math.round(150 + sh2 * 160)},${Math.round(135 + sh2 * 130)},${Math.round(130 + sh2 * 100)},${.85})`; circle(g, xx, yy, r);
          g.fill(); g.fillStyle = `rgba(255,150,60,${.18 * (1 - age)})`; circle(g, xx, yy + r * .3, r * .8); g.fill(); }
          glow(g, x, H * .84, 420, "#ffb35a", .45 * fl); }
        if (ph === "pad") { const R = rng(2); for (let i = 0; i < 10; i++) { const a = fract(t * .3 + R()), xx = x + (R() - .5) * 60 + a * 60, yy = H * .86 - 260 - R() * 300 - a * 60; g.fillStyle = `rgba(255,255,255,${.25 * (1 - a)})`; circle(g, xx, yy, 20 + a * 60); g.fill(); } }
      });
      S.screen(g => {
        if (ph === "pad") { text(g, "KENNEDY SPACE CENTER · FLORIDA", 120, 110, { size: 26, w: 400, track: 6, align: "left", a: fadeIn(t, .3) * .85 }); text(g, "T−" + Math.max(0, 10 - Math.floor(t * 1.4)), W - 120, 120, { font: F.mono, size: 64, w: 700, align: "right", col: GOLD }); }
        if (ph === "ascent") { const gF = lerp(1, 3, E.in2(clamp(t / (S.dur * .75)))); hud(g, t, .2, "G-FORCE", gF.toFixed(1) + " G", gF > 2.5 ? RED : GOLD); text(g, "MAIN ENGINE CUTOFF · 8 MIN", W - 120, 120, { size: 24, w: 600, align: "right", track: 4, a: fadeIn(t, S.dur * .8) }); }
        if (ph === "night") hud(g, t, .6, "THE RESCUE", "EXTRA SHIELDING", GOLD);
        if (ph === "liftoff") { const k = fadeIn(t, .3); text(g, "LIFTOFF", W - 120, 120, { size: 44, w: 700, align: "right", track: 10, a: k * fadeIn(t, 1.4) }); }
      });
      if (ph === "liftoff") S.post.flash = Math.max(0, .25 - Math.abs(t - .9)) * 1.6;
    },
  },
  capsuleOut: {
    grade: { bloom: .8, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1, x: -30 }, to: { z: 1.1, x: 30 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 61, 1500, W * 1.6, H * 1.6, .7); });
      S.layer(9, g => sh.home ? drawPlanet(g, S.planets, W * .72, H * .48, 300, { rot: 4.4 + t * .03, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01 }) : drawPlanet(g, S.planets, W * .78, H * .3, (sh.earth || 150) * lerp(1, .82, p), { rot: 2.6 + t * .03, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01 }));
      S.layer(1.8, g => { const x = lerp(W * .28, W * .38, p), y = H * .6; glow(g, x, y, 200, "#cfe4ff", .1); capsuleCraft(g, x, y, .9, { rot: sh.home ? .4 : -.15, gold: sh.home }); });
      S.screen(g => hud(g, t, .6, sh.home ? "THREE DAYS LATER" : "DAY 2 OF 3", sh.home ? "HOME" : "384,400 KM TO GO", sh.home ? "#6be38a" : CYAN));
    },
  },
  landing: {
    grade: { bloom: .75, temp: .05, con: 1.12, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, ph = sh.phase || "descent";
      if (ph === "blast") {
        S.cam = add(camAt("push", p), shake(t, 10, 3));
        const gy = lunar(S, { earth: 0, sx: W * .1 });
        const h = lerp(260, 60, E.io2(clamp(t / (S.dur * .7))));
        S.layer(1.25, g => { const x = W * .5, R = rng(13);
          for (let i = 0; i < 420; i++) { const sd = R() < .5 ? -1 : 1, sp = 600 + R() * 1400, ph2 = fract(t * (1 + R()) + R()), xx = x + sd * (40 + ph2 * sp), yy = gy(x) - R() * 50 * ph2;
            g.strokeStyle = `rgba(230,215,195,${.6 * (1 - ph2)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - sd * 70, yy + 4); g.stroke(); }
          g.fillStyle = "rgba(230,215,195,.25)"; ell(g, x, gy(x) - 20, 700, 60); g.fill();
          lander(g, x, gy(x) - h, .9, { t, thrust: 1 }); });
        S.screen(g => { hud(g, t, .4, "ENGINE BLAST", "FASTER THAN A BULLET", RED); callout(g, W * .82, H * .55, W * .72, H * .3, "LANDING PAD TO BASE", "1 KM", fadeIn(t, 1.6)); });
        return;
      }
      S.cam = camAt({ from: { z: 1.0, y: -20 }, to: { z: 1.08, y: 10 } }, p);
      const gy = lunar(S, { earth: ph === "cargo" ? 0 : 1, ex: W * .82, ey: H * .22, er: 50 });
      S.layer(1.25, g => { const x = ph === "cargo" ? lerp(W * .3, W * .5, p) : W * .45, ground = gy(x), y = lerp(ground - 640, ground - 70, E.out2(clamp(t / (S.dur * .95))));
        const near = clamp(1 - (ground - y) / 400); if (near > 0) { dustBurst(g, x, ground, fract(t * 1.3) * 1.5, Math.floor(t * 1.3), 60, 1.6); g.fillStyle = `rgba(230,215,195,${.18 * near})`; ell(g, x, ground - 10, 400 * near, 40 * near); g.fill(); }
        g.fillStyle = `rgba(0,0,0,${.4 * near})`; ell(g, x, ground + 6, 120, 14); g.fill();
        lander(g, x, y, ph === "cargo" ? .7 : .85, { t, thrust: .8, cargo: ph === "cargo" }); });
      fgRocks(S);
      S.screen(g => { if (ph === "cargo") hud(g, t, .5, "CARGO LANDER", "FOOD EVERY FEW MONTHS"); else hud(g, t, .5, "SHACKLETON CRATER", "LUNAR SOUTH POLE", CYAN); });
    },
  },
  capsuleLanding: {
    grade: { bloom: .75, temp: .1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, ph = sh.phase || "land"; S.cam = camAt(ph === "hatch" ? { from: { z: 1.15, x: 60 }, to: { z: 1.28, x: 90 } } : "push", p);
      const gy = lunar(S, { ex: W * .2, ey: H * .2, er: 55 });
      S.layer(1.25, g => { const x = W * .62, ground = gy(x), y = ph === "land" ? lerp(ground - 600, ground - 70, E.out2(clamp(t / (S.dur * .85)))) : ground - 70;
        if (ph === "land") { const near = clamp(1 - (ground - y) / 400); dustBurst(g, x, ground, fract(t * 1.3) * 1.5, Math.floor(t * 1.3), 60, 1.6 * near); }
        lander(g, x, y, 1, { t, thrust: ph === "land" ? .9 * clamp((S.dur * .9 - t) * 2) : 0 }); g.fillStyle = GOLD; g.fillRect(x - 80, y - 60, 160, 8);
        if (ph === "hatch") { const k = E.out3(inv(.3, 1.4, t)); g.fillStyle = "#ffd9a0"; rr(g, x - 26, y - 176, 52, 30 * k + 2, 8); g.fill(); glow(g, x, y - 160, 160 * k, "#ffd9a0", .7);
          const P = A.idle(t, 3); P.armF = [1.4, .5]; P.smile = .8; person(g, { x: x - 150, y: ground, sc: .55, c: CREW.pilot, P, suit: true, visor: 0, slot: 0, light: SUITL, prop: (g2, hx, hy) => { g2.fillStyle = "#f2f2f2"; rr(g2, hx - 4, hy - 10, 60, 46, 10); g2.fill(); for (let i = 0; i < 5; i++) { g2.fillStyle = "#ff9a1f"; circle(g2, hx + 8 + (i % 3) * 16, hy - 6 - Math.floor(i / 3) * 14, 9); g2.fill(); } } });
          const P2 = A.idle(t, 1); P2.armF = [1.2, .4]; P2.smile = 1; person(g, { x: x - 330, y: gy(x - 330), sc: .58, c: Object.assign({}, CREW.you, { beard: 1 }), P: P2, suit: true, visor: 0, face: 1, slot: 1, light: SUITL }); } });
      S.screen(g => { if (ph === "land") hud(g, t, .5, "DAY 1,315", "2 KM FROM THE BASE", "#6be38a"); if (ph === "hatch") hud(g, t, 1.4, "THE FIRST THING THE PILOT HANDS YOU", "FRESH ORANGES", "#ff9a1f"); });
    },
  },
  craterSection: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        g.fillStyle = "#020309"; g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 71, 900, W * 1.6, H * 1.6, .5);
        const sx = W * .03, sy = H * .36; sunDisc(g, sx, sy, 22);
        // cross-section: rims at left/right, deep bowl
        const top = H * .42, bot = H * .9;
        g.fillStyle = lgrad(g, 0, top, 0, H, [[0, "#6d6a65"], [1, "#1c1b1d"]]); g.beginPath(); g.moveTo(-50, top + 40); g.lineTo(W * .18, top); g.bezierCurveTo(W * .3, top + 30, W * .35, bot, W * .5, bot); g.bezierCurveTo(W * .65, bot, W * .7, top + 30, W * .82, top); g.lineTo(W + 50, top + 40); g.lineTo(W + 50, H + 50); g.lineTo(-50, H + 50); g.fill();
        // sunlight grazing: lit rims, shadow inside
        const k = fadeIn(t, .3, 1); g.fillStyle = rgba("#ffe7c2", .55 * k); g.beginPath(); g.moveTo(W * .1, top + 10); g.lineTo(W * .18, top); g.lineTo(W * .21, top + 6); g.fill(); g.beginPath(); g.moveTo(W * .78, top + 10); g.lineTo(W * .82, top); g.lineTo(W * .9, top + 10); g.fill();
        g.strokeStyle = rgba("#ffe7c2", .35 * k); g.lineWidth = 2; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(sx, sy); g.lineTo(W * .82, top - 4); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(0,0,10,.75)"; g.beginPath(); g.moveTo(W * .2, top + 4); g.bezierCurveTo(W * .3, top + 30, W * .35, bot, W * .5, bot); g.bezierCurveTo(W * .62, bot, W * .68, top + 200, W * .8, top + 10); g.lineTo(W * .2, top + 4); g.fill();
        for (let i = 0; i < 40; i++) { const x = W * .4 + (i * 37) % (W * .2), y = bot - 10 - (i * 13) % 40; g.fillStyle = `rgba(190,230,255,${.4 + .4 * Math.sin(t * 2 + i)})`; g.fillRect(x, y, 3, 3); }
        baseModules(g, W * .87, top + 6, .1, { t });
        callout(g, W * .84, top - 10, W * .74, H * .2, "THE RIM", "ALMOST ALWAYS SUNLIT", fadeIn(t, 1));
        callout(g, W * .5, bot - 20, W * .62, H * .7, "THE FLOOR", "NEVER SUNLIT", fadeIn(t, 2), CYAN);
        text(g, "SHACKLETON CRATER · 21 KM WIDE · 4 KM DEEP", W / 2, H * .1, { size: 28, w: 600, track: 6, a: fadeIn(t, .2) });
      });
    },
  },
  craterDark: {
    grade: { bloom: .9, temp: -.35, con: 1.15, vig: .8 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt(sh.dig ? "driftR" : "sink", p);
      S.layer(Infinity, g => { spaceBg(g, "#010207"); starfield(g, 81, 1600, W * 1.6, H * 1.6, .9); });
      S.layer(9, g => { g.fillStyle = "#08090d"; g.beginPath(); g.moveTo(-W, H * .4); for (let x = -W; x < W * 2; x += 60) g.lineTo(x, H * .35 - Math.abs(fbm1(x * .002 + 3)) * 160); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
        g.strokeStyle = "rgba(255,231,194,.6)"; g.lineWidth = 3; g.beginPath(); for (let x = -W; x < W * 2; x += 60) { const y = H * .35 - Math.abs(fbm1(x * .002 + 3)) * 160; x === -W ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); });
      S.layer(2, g => { g.fillStyle = lgrad(g, 0, H * .55, 0, H, [[0, "#2a3140"], [.5, "#1a1f2a"], [1, "#0b0d12"]]); g.fillRect(-W, H * .6, W * 3, H);
        glow(g, W * .7, H * .62, 900, "#5f86c8", .22); g.fillStyle = "rgba(150,180,230,.18)"; for (let i = 0; i < 24; i++) { const R0 = rng(i + 40), x = R0() * W * 1.4 - W * .2, y = H * .66 + R0() * H * .3, r = 20 + R0() * 70; ell(g, x, y, r, r * .3); g.fill(); g.fillStyle = "rgba(5,6,10,.35)"; ell(g, x + r * .2, y + r * .08, r * .8, r * .22); g.fill(); g.fillStyle = "rgba(150,180,230,.18)"; }
        const R = rng(6); for (let i = 0; i < 420; i++) { const x = R() * W * 1.4 - W * .2, y = H * .62 + R() * H * .4, tw = .5 + .5 * Math.sin(t * (1 + R() * 3) + i), s = 1.5 + R() * 2.5; g.fillStyle = `rgba(210,240,255,${.25 + .7 * tw * R()})`; g.fillRect(x, y, s, s); if (tw > .97) glow(g, x, y, 14, "#cfeaff", .8); } });
      if (sh.dig) S.layer(1.2, g => { const x = lerp(W * .3, W * .55, p); rover(g, x, H * .82, .7, { t, face: 1, bucket: true }); dustBurst(g, x - 90, H * .8, fract(t * .7) * 1.4, Math.floor(t * .7), 40, .7, "#cfe4ff"); });
      S.screen(g => { if (sh.temp) { const k = E.io3(inv(.3, 2.6, t)), v = Math.round(lerp(20, -180, k)); hud(g, t, .2, "CRATER FLOOR", v + "°C", CYAN);
          const tx = W - 220, ty = H * .18, th2 = H * .55; g.fillStyle = "rgba(8,12,22,.75)"; rr(g, tx - 50, ty - 30, 100, th2 + 120, 50); g.fill(); g.fillStyle = "#1b2433"; rr(g, tx - 14, ty, 28, th2, 14); g.fill();
          const lv = lerp(.75, .04, k); g.fillStyle = k > .5 ? CYAN : "#ff8a3d"; rr(g, tx - 10, ty + th2 * (1 - lv), 20, th2 * lv, 10); g.fill(); circle(g, tx, ty + th2 + 30, 34); g.fill(); glow(g, tx, ty + th2 + 30, 80, k > .5 ? CYAN : "#ff8a3d", .5); }
        else if (!sh.dig) text(g, "NO SUNLIGHT FOR BILLIONS OF YEARS", W / 2, H * .16, { size: 30, w: 600, track: 6, a: fadeIn(t, .5) });
        if (sh.dig) hud(g, t, .5, "WATER ICE", "A FEW % OF THE SOIL", CYAN); });
    },
  },
  sunCircle: {
    grade: { bloom: .8, vig: .65 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => { infoBg(g, t);
        const cx = W * .5, cy = H * .56, R = 330, a = t * .55 - 1;
        g.strokeStyle = "rgba(127,216,255,.25)"; g.lineWidth = 2; g.setLineDash([8, 10]); ell(g, cx, cy, R, R * .45); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(110,106,100,.5)"; ell(g, cx, cy, R * .92, R * .4); g.fill();
        const sx = cx + Math.cos(a) * R, sy = cy + Math.sin(a) * R * .45; sunDisc(g, sx, sy - 20, 16);
        // long shadow pointing away from the sun
        g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - Math.cos(a) * R * .85, cy - Math.sin(a) * R * .85 * .45); g.stroke(); g.lineCap = "butt";
        person(g, { x: cx, y: cy, sc: .35, c: CREW.you, P: A.idle(t), suit: true, light: { a: a + Math.PI, rim: "#ffe2b8", rimA: .9 } });
        text(g, "THE SUN CIRCLES THE HORIZON", W / 2, H * .13, { size: 40, w: 700, track: 6, a: fadeIn(t, .2) });
        text(g, "1 MOON DAY ≈ 29.5 EARTH DAYS", W / 2, H * .2, { size: 24, w: 400, track: 6, col: CYAN, a: fadeIn(t, .6) });
        callout(g, cx - Math.cos(a) * R * .6, cy - Math.sin(a) * R * .6 * .45, W * .2, H * .82, "YOUR SHADOW", "30 M", fadeIn(t, 1.4));
      });
    },
  },
  moonShrink: {
    grade: { bloom: .6, vig: .65 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 91, 1200, W * 1.6, H * 1.6, .6); });
      S.layer(3, g => { drawPlanet(g, S.planets, W * .36, H * .55, 330, { moon: true, rot: 1.8 + t * .03, tilt: -.2, sun: [-.7, .2, .7] });
        const k = E.io2(inv(.6, 3, t)); g.save(); circle(g, W * .36, H * .55, 330); g.clip(); g.strokeStyle = rgba("#ffcf5a", .7 * k); g.lineWidth = 3;
        const R = rng(3); for (let i = 0; i < 9; i++) { const x = W * .36 + (R() - .5) * 480, y = H * .55 + (R() - .5) * 480, l = 60 + R() * 90, a = R() * TAU; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 20, y + Math.sin(a) * l * .5 - 20, x + Math.cos(a) * l * k, y + Math.sin(a) * l * k); g.stroke(); } g.restore();
        // the grape drying into a raisin
        const gx = W * .76, gyy = H * .55, s = lerp(1, .72, k); g.fillStyle = rgrad(g, gx - 30, gyy - 40, 10, 140 * s, [[0, mix3("#a7d46a", "#7a4a2a", k)], [1, mix3("#4b7a2a", "#3a1f12", k)]]); circle(g, gx, gyy, 120 * s); g.fill();
        g.strokeStyle = rgba("#1a0d06", .5 * k); g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); const a = i * .8; g.moveTo(gx + Math.cos(a) * 30 * s, gyy + Math.sin(a) * 30 * s); g.quadraticCurveTo(gx + Math.cos(a + .4) * 80 * s, gyy + Math.sin(a + .4) * 80 * s, gx + Math.cos(a) * 110 * s, gyy + Math.sin(a) * 110 * s); g.stroke(); }
        g.fillStyle = "rgba(255,255,255,.3)"; ell(g, gx - 40 * s, gyy - 50 * s, 26 * s, 14 * s, -.6); g.fill();
        text(g, "SHRINKING AS IT COOLS", W / 2, H * .12, { size: 40, w: 700, track: 6, a: fadeIn(t, .2) }); text(g, "WRINKLES = CLIFFS", W * .36, H * .93, { size: 24, w: 600, track: 5, col: GOLD, a: fadeIn(t, 1.4) }); });
    },
  },
  moonDistance: {
    grade: { bloom: .7, vig: .65 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("pull", p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 101, 1300, W * 1.6, H * 1.6, .6); });
      S.layer(3, g => { const ex = W * .22, cy = H * .5, k = E.io2(inv(.5, 4, t)), mx = lerp(W * .7, W * .78, k);
        drawPlanet(g, S.planets, ex, cy, 150, { rot: 2 + t * .03, tilt: .4, sun: [-.5, .2, .8], cloudRot: t * .01 }); drawPlanet(g, S.planets, mx, cy, 46, { moon: true, rot: 1, tilt: -.3, sun: [-.6, .1, .8] });
        g.strokeStyle = rgba(GOLD, .8); g.lineWidth = 2; g.setLineDash([8, 10]); g.beginPath(); g.moveTo(ex + 170, cy + 110); g.lineTo(mx, cy + 110); g.stroke(); g.setLineDash([]);
        arrowR(g, W * .7 + 60, cy - 90, mx + 70, cy - 90, k);
        text(g, "+3.8 CM EVERY YEAR", W * .72, cy - 150, { size: 30, w: 700, col: GOLD, track: 4, a: fadeIn(t, .8) });
        // a 15 cm ruler
        const rx = W * .32, ry = H * .8, rl = 620 * E.out3(inv(2.4, 3.6, t)); g.fillStyle = "#e8d49a"; rr(g, rx, ry, rl, 60, 6); g.fill(); g.fillStyle = "#3a2f1a"; for (let i = 0; i <= 15; i++) { const xx = rx + i * 40; if (xx > rx + rl) break; g.fillRect(xx, ry, 2, i % 5 ? 18 : 32); }
        text(g, "15 CM IN FOUR YEARS", W / 2, H * .93, { size: 30, w: 700, track: 4, a: fadeIn(t, 3.4) }); });
    },
  },
  footprints: {
    grade: { bloom: .55, temp: .05, con: 1.15, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, old = sh.mode === "old"; S.cam = camAt(old ? { from: { x: -80, z: 1.1 }, to: { x: 80, z: 1.18 } } : { from: { z: 1.2 }, to: { z: 1.05 } }, p);
      S.layer(2, g => { g.fillStyle = "#6f6b65"; g.fillRect(-W, -H, W * 3, H * 3);
        const tile = noise2tile(); g.drawImage(tile, -W * .3, -H * .3, W * 1.6, H * 1.6);
        glow(g, -200, -200, 1600, "#fff0d4", .18);
        const prints = old ? 8 : 1;
        for (let i = 0; i < prints; i++) { const x = W * (old ? .1 + i * .12 : .5), y = H * (old ? .82 - i * .055 + (i % 2) * .07 : .55), k = old ? 1 : E.out3(inv(.6, 1.6, t));
          bootPrint(g, x, y, old ? .9 : 1.25, k, i % 2); }
        if (!old) { const down = E.in2(inv(0, .6, t)), up = E.out2(inv(1.6, 2.6, t)), by = lerp(-560, H * .55 - 30, down) - up * 800;
          g.fillStyle = `rgba(0,0,0,${.35 * down * (1 - up)})`; ell(g, W * .5 + 40, H * .58, 200, 50); g.fill();
          g.save(); g.translate(W * .5, by); g.fillStyle = lgrad(g, -170, 0, 170, 0, [[0, "#f2f3f5"], [.6, "#cfd4db"], [1, "#8d939c"]]); rr(g, -120, -520, 240, 460, 60); g.fill();
          g.fillStyle = "#9aa1ab"; for (let k = 0; k < 4; k++) rr(g, -122, -460 + k * 90, 244, 14, 7), g.fill();
          g.fillStyle = lgrad(g, -200, 0, 200, 0, [[0, "#e9edf2"], [1, "#9aa1ab"]]); rr(g, -175, -110, 350, 120, 50); g.fill();
          g.fillStyle = "#3a3f48"; rr(g, -185, -8, 370, 44, 20); g.fill(); g.fillStyle = "#e0412f"; g.fillRect(-120, -150, 240, 14); g.restore();
          if (t > .55 && t < 2) dustBurst(g, W * .5, H * .58, t - .55, 5, 80, 1.4); }
      });
      S.screen(g => { if (old) { hud(g, t, .4, "DAY 1,316", "STILL SHARP", CYAN); text(g, "NO WIND · NO RAIN · A MILLION YEARS", W - 120, 120, { size: 26, w: 600, align: "right", track: 4, a: fadeIn(t, 1.6) }); } else hud(g, t, 1.2, "DAY 1", "YOUR FIRST STEP"); });
    },
  },
  baseExt: {
    grade: { bloom: .65, temp: .05, con: 1.12, vig: .65 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.05, x: -60 }, to: { z: 1.15, x: 40 } }, p);
      const gy = lunar(S, { ex: W * .85, ey: H * .2, er: 50 });
      S.layer(1.25, g => { baseModules(g, W * .5, gy(W * .5) - 10, .9, { t }); const x = lerp(W * .1, W * .22, p); rover(g, x, gy(x) + 8, .5, { t, face: 1, bucket: true });
        dustBurst(g, x + 80, gy(x), fract(t * .6) * 1.6, Math.floor(t * .6), 30, .6); });
      fgRocks(S);
      S.screen(g => { callout(g, W * .46, H * .66, W * .36, H * .3, "UNDER", "2 M OF MOON DUST", fadeIn(t, .8)); hud(g, t, .4, "THE BASE", "4 MODULES · 8 PEOPLE", CYAN); });
    },
  },
  solarLens: {
    grade: { bloom: 1, temp: .25, con: 1.12, vig: .65 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      const gy = lunar(S, { earth: 0, sx: W * .08, sy: H * .25, sr: 22 });
      S.layer(1.25, g => { const lx = W * .55, ly = H * .35, fx = W * .55, fy = gy(fx) - 10;
        g.save(); g.translate(lx, ly); g.rotate(-.5); g.fillStyle = "rgba(180,220,255,.25)"; ell(g, 0, 0, 260, 34); g.fill(); g.strokeStyle = "#c9d0db"; g.lineWidth = 6; ell(g, 0, 0, 260, 34); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 2; for (let i = 1; i < 6; i++) { ell(g, 0, 0, 260 * i / 6, 34 * i / 6); g.stroke(); } g.restore();
        g.strokeStyle = "#6f747d"; g.lineWidth = 8; g.beginPath(); g.moveTo(lx - 200, ly + 120); g.lineTo(lx - 260, gy(lx - 260)); g.moveTo(lx + 200, ly - 100); g.lineTo(lx + 260, gy(lx + 260)); g.stroke();
        g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, ly, 0, fy, [[0, "rgba(255,240,200,.25)"], [1, "rgba(255,200,120,.6)"]]); g.beginPath(); g.moveTo(lx - 220, ly + 110); g.lineTo(lx + 220, ly - 110); g.lineTo(fx + 6, fy); g.lineTo(fx - 6, fy); g.fill(); g.globalCompositeOperation = "source-over";
        const melt = .7 + .3 * Math.sin(t * 10); glow(g, fx, fy, 160, "#ffb35a", melt); glow(g, fx, fy, 40, "#ffffff", 1); g.fillStyle = "#ff8a3d"; ell(g, fx, fy, 50, 12); g.fill();
        for (let i = 0; i < Math.min(9, Math.floor(t * 2)); i++) { g.fillStyle = "#5a3a2a"; rr(g, W * .7 + (i % 3) * 74, gy(W * .75) - 40 - Math.floor(i / 3) * 40, 70, 36, 4); g.fill(); g.fillStyle = "rgba(255,180,110,.3)"; g.fillRect(W * .7 + (i % 3) * 74, gy(W * .75) - 40 - Math.floor(i / 3) * 40, 70, 5); } });
      S.screen(g => hud(g, t, .5, "SUNLIGHT + MOON DUST", "BRICKS", "#ff8a3d"));
    },
  },
  eclipse: {
    grade: { bloom: 1.1, temp: .1, con: 1.15, vig: .75, halo: .9 },
    draw(S, sh) {
      const { t, p } = S, mode = sh.mode || "close";
      if (mode === "diagram") { S.cam = camAt("push", p); S.layer(2, g => { infoBg(g, t);
        const y = H * .55; sunDisc(g, W * .1, y, 60); drawPlanet(g, S.planets, W * .52, y, 110, { rot: 2, tilt: .4, sun: [-1, 0, .05], cloudRot: 0 }); drawPlanet(g, S.planets, W * .85, y, 34, { moon: true, rot: 1, tilt: 0, sun: [-1, 0, .1] });
        g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.moveTo(W * .52, y - 110); g.lineTo(W * .95, y - 50); g.lineTo(W * .95, y + 50); g.lineTo(W * .52, y + 110); g.fill();
        g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,80,40,.18)"; g.beginPath(); g.moveTo(W * .52, y - 112); g.lineTo(W * .95, y - 30); g.lineTo(W * .95, y + 30); g.lineTo(W * .52, y + 112); g.fill(); g.globalCompositeOperation = "source-over";
        callout(g, W * .85, y - 40, W * .75, H * .24, "FROM EARTH", "A RED MOON", fadeIn(t, .6), RED); callout(g, W * .52, y + 110, W * .4, H * .85, "FROM THE MOON", "A RING OF FIRE", fadeIn(t, 1.6)); }); return; }
      const inside = mode === "window";
      const k = mode === "approach" ? E.io2(inv(.2, S.dur, t)) * .7 : 1, ecl = mode === "approach" ? 0 : 1, r = mode === "ring" ? 380 : inside ? 160 : 260;
      S.cam = camAt(mode === "ring" ? { from: { z: 1 }, to: { z: 1.12 } } : "push", p);
      S.layer(Infinity, g => { spaceBg(g, "#010103"); starfield(g, 111, 1600, W * 1.6, H * 1.6, ecl ? 1 : .5); });
      S.layer(10, g => { const cx = W * .5, cy = inside ? H * .36 : H * .46;
        if (mode === "approach") { sunDisc(g, cx + lerp(330, 40, k / .7), cy, 34, 1); drawPlanet(g, S.planets, cx, cy, r, { rot: 2.5 + t * .02, tilt: .3, sun: [lerp(.2, .98, k / .7), 0, lerp(.98, .2, k / .7)], cloudRot: t * .01, lights: 1 }); return; }
        glow(g, cx, cy, r * 2.4, "#ff6a2a", .35); glow(g, cx, cy, r * 1.4, "#ffb070", .5);
        drawPlanet(g, S.planets, cx, cy, r, { rot: 2.5 + t * .02, tilt: .3, sun: [0, 0, -1], eclipse: 1, lights: 1, cloudRot: t * .01 });
        g.lineWidth = r * .05; g.strokeStyle = "rgba(255,90,40,.85)"; circle(g, cx, cy, r * 1.015); g.stroke(); g.lineWidth = r * .015; g.strokeStyle = "rgba(255,220,180,.9)"; circle(g, cx, cy, r * 1.005); g.stroke();
        const R2 = rng(4); for (let i = 0; i < 24; i++) { const a = R2() * TAU, f = .5 + .5 * Math.sin(t * 2 + i); glow(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .25, "#ff7a3a", .25 * f); } });
      if (inside) { S.layer(1.4, g => { g.fillStyle = "#0b0d14"; g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.roundRect(W * .2, H * .08, W * .6, H * .62, 120); g.fill("evenodd");
          g.strokeStyle = "#3a3f4a"; g.lineWidth = 22; rr(g, W * .2, H * .08, W * .6, H * .62, 120); g.stroke(); g.fillStyle = "#0e1018"; g.fillRect(-W, H * .82, W * 3, H); });
        S.layer(1.1, g => { const ks = ["sam", "priya", "tomas", "cmdr", "you", "doc", "kenji", "amara"]; ks.forEach((key, i) => { const x = W * (.16 + i * .097), P = A.idle(t * .4 + i, i); P.head = -.12;
          person(g, { x, y: H * 1.02 + (i % 2) * 14, sc: .95, c: CREW[key], P, view: "back", slot: i % 2, light: { a: -Math.PI / 2, rim: "#ff7a3a", rimA: 1, amt: .85, shadow: "#05030a", cel: 0 } }); }); }); }
      S.screen(g => { if (mode === "close") hud(g, t, 1, "SEEN FROM THE MOON", "EVERY SUNRISE AND SUNSET AT ONCE", RED); if (mode === "ring") text(g, "8 BILLION PEOPLE · ONE THIN BLUE SKIN OF AIR", W / 2, H * .9, { size: 28, w: 600, track: 5, a: fadeIn(t, 1.2) }); });
    },
  },
  telescope: {
    grade: { bloom: .8, con: 1.12, vig: .9 },
    draw(S, sh) {
      const { t, p } = S, star = sh.mode === "star"; S.cam = camAt("push", p);
      S.layer(2, g => { g.fillStyle = "#000"; g.fillRect(-W, -H, W * 3, H * 3);
        g.save(); circle(g, W / 2, H / 2, 430); g.clip(); spaceBg(g, "#02030a"); starfield(g, 121, 900, W * 1.6, H * 1.6, .8);
        if (!star) { drawPlanet(g, S.planets, W / 2, H / 2, 330, { rot: 4.9 + t * .02, tilt: .35, sun: [-.6, .2, .75], cloudRot: t * .01, lights: 1 }); const k = Math.max(0, t - 1); if (k > 0) { const x = W * .43 + k * 18, y = H * .36 - k * 40; glow(g, x, y, 30, "#ffe2b0", 1); circle(g, x, y, 4); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = "rgba(255,226,176,.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .43, H * .36); g.lineTo(x, y); g.stroke(); } }
        else { const x = lerp(W * .3, W * .7, p), y = H * .55 - p * 80; glow(g, x, y, 60, "#fff6d0", .9); circle(g, x, y, 5); g.fillStyle = "#fff"; g.fill(); }
        const vg = rgrad(g, W / 2, H / 2, 250, 440, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.9)"]]); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore();
        g.strokeStyle = "rgba(127,216,255,.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 - 430, H / 2); g.lineTo(W / 2 + 430, H / 2); g.moveTo(W / 2, H / 2 - 430); g.lineTo(W / 2, H / 2 + 430); g.stroke(); circle(g, W / 2, H / 2, 60); g.stroke(); });
      S.screen(g => hud(g, t, .4, star ? "THIRD NIGHT" : "TELESCOPE · EARTH", star ? "A MOVING STAR" : "LAUNCH DETECTED", star ? GOLD : "#6be38a"));
    },
  },
  splashdown: {
    grade: { bloom: .4, th: .92, temp: .05, con: 1.1, sat: 1.1, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("pushBig", p);
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * .6, [[0, "#2a5f9e"], [1, "#8fbfe6"]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .8, H * .1, 400, "#fff6dc", .3); });
      S.layer(4, g => { for (let i = 0; i < 6; i++) { const x = (i * 400 + t * 10) % (W * 1.6) - W * .2, y = H * .15 + (i % 3) * 60; g.fillStyle = "rgba(255,255,255,.85)"; ell(g, x, y, 140, 34); g.fill(); ell(g, x + 60, y - 20, 90, 30); g.fill(); } });
      S.layer(2, g => { g.fillStyle = lgrad(g, 0, H * .55, 0, H, [[0, "#1f6aa8"], [1, "#0a2f55"]]); g.fillRect(-W, H * .55, W * 3, H);
        for (let i = 0; i < 80; i++) { const y = H * .56 + (i % 20) * 24, x = ((i * 233) + t * 40 * (1 + i % 3)) % (W * 1.6) - W * .3; g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 6, x + 60, y); g.stroke(); }
        g.fillStyle = "#e8e2d8"; rr(g, W * .76, H * .6, 260, 50, 12); g.fill(); g.fillStyle = "#26323f"; g.fillRect(W * .8, H * .56, 90, 44); });
      S.layer(1.3, g => { const bob = Math.sin(t * 1.5) * 8; capsuleCraft(g, W * .42, H * .7 + bob, .9, { rot: Math.sin(t) * .06, chute: t < 1.2 });
        g.fillStyle = "rgba(255,255,255,.6)"; ell(g, W * .42, H * .71 + bob, 140, 16); g.fill(); });
      S.screen(g => hud(g, t, .5, "PACIFIC OCEAN · CALIFORNIA", "SPLASHDOWN", CYAN));
    },
  },
  blueSky: {
    grade: { bloom: .45, th: .92, temp: .05, con: 1.06, sat: 1.12, vig: .55, halo: .3 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0, y: 0 }, to: { z: 1.06, y: -30 } }, p);
      S.layer(Infinity, g => { const k = E.io2(inv(0, 2.5, t)); g.fillStyle = lgrad(g, 0, -H, 0, H * 2, [[0, mix3("#05070f", "#1d5fb0", k)], [.5, mix3("#0b1020", "#4f94d8", k)], [1, mix3("#121a30", "#a9d2f2", k)]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .85, H * .1, 600, "#fff6dc", .6 * k); });
      S.layer(4, g => { for (let i = 0; i < 7; i++) { const x = (i * 330 + t * 14) % (W * 1.7) - W * .3, y = H * .2 + (i % 3) * 140; g.fillStyle = "rgba(255,255,255,.9)"; ell(g, x, y, 170, 44); g.fill(); ell(g, x + 70, y - 26, 110, 40); g.fill(); ell(g, x - 80, y - 10, 90, 32); g.fill(); }
        for (let i = 0; i < 3; i++) { const x = (W * .3 + t * 60 + i * 90) % (W * 1.4), y = H * .4 + i * 30 + Math.sin(t * 3 + i) * 8; g.strokeStyle = "#2a3140"; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x - 10, y - 10 * Math.abs(Math.sin(t * 6 + i)), x, y); g.quadraticCurveTo(x + 10, y - 10 * Math.abs(Math.sin(t * 6 + i)), x + 20, y); g.stroke(); } });
      S.layer(1.2, g => { const P = A.idle(t * .5, 2); P.smile = 1; P.blink = .9; P.head = -.1; person(g, { x: W * .5, y: H * 1.16, sc: 1.45, c: Object.assign({}, CREW.you, { beard: 1 }), P, view: "front", light: { a: -Math.PI / 2, rim: "#ffffff", rimA: .5, amt: .25 } }); });
      S.screen(g => text(g, "BLUE", W / 2, H * .14, { size: 60, w: 300, track: 40, a: fadeIn(t, 2.5, 1.2) * .9 }));
    },
  },
  beachMoon: {
    grade: { bloom: .9, temp: -.05, con: 1.12, vig: .75, halo: .7 },
    draw(S) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0, y: 30 }, to: { z: 1.12, y: -30 } }, p, E.io3);
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, H, [[0, "#03060f"], [.7, "#0d1a33"], [1, "#25385a"]]); g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 131, 900, W * 1.6, H * 1.6, .6); });
      S.layer(10, g => { const my = lerp(H * .58, H * .3, E.io2(inv(0, S.dur, t))); glow(g, W * .62, my, 380, "#bcd4ff", .4); drawPlanet(g, S.planets, W * .62, my, 70, { moon: true, rot: 1, tilt: -.2, sun: [-.2, .1, 1] }); });
      S.layer(3, g => { g.fillStyle = lgrad(g, 0, H * .6, 0, H, [[0, "#0d2244"], [1, "#04101f"]]); g.fillRect(-W, H * .6, W * 3, H);
        const my = lerp(H * .58, H * .3, E.io2(inv(0, S.dur, t))); for (let i = 0; i < 40; i++) { const y = H * .61 + i * 8, w = 30 + i * 6 + Math.sin(t * 2 + i) * 10; g.fillStyle = `rgba(200,220,255,${.35 * (1 - i / 40)})`; g.fillRect(W * .62 - w / 2 + Math.sin(t + i) * 8, y, w, 2); }
        g.fillStyle = "#1a1d26"; g.beginPath(); g.moveTo(-W, H * .82); g.quadraticCurveTo(W * .5, H * .76, W * 2, H * .84); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill(); });
      S.layer(1.6, g => { const P = A.sit(t, 1); P.head = -.25; P.armF = [.4, .4]; P.armB = [.3, .5]; person(g, { x: W * .4, y: H * .82, sc: .75, c: Object.assign({}, CREW.you, { beard: .6 }), P, view: "back", light: { a: -Math.PI / 2 + .4, rim: "#bcd4ff", rimA: 1, amt: .8, shadow: "#03050c", cel: 0 }, shadow: false }); });
      S.screen(g => { const a = fadeIn(t, 2.4, 1.4) * (1 - sstep(S.dur - 1.2, S.dur - .2, t)); text(g, "You came back anyway.", W / 2, H * .17, { font: F.serif, size: 56, w: 400, a, col: "#f2f4ff" }); });
    },
  },
};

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
