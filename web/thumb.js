// YouTube thumbnail renderer: scene art (Canvas2D + WebGL planets) -> WebGL post (bloom/grade) -> crisp headline on top.
// window.thumb(variant, width = 1920, type = "image/jpeg", q = .95) -> dataURL
import { W, H, TAU, clamp, lerp, rng, fbm1, glow, circle, ell, rr, lgrad, rgrad, rgba, shade } from "./core.js";
import { Post, Planets, drawPlanet } from "./gl.js";
import { starfield, spaceBg, sunDisc, terrainLayer, ridgeY } from "./art.js";
import { person, pose, A, CREW } from "./rig.js";

export const VARIANTS = ["a", "b", "c", "d"];
const FONT = "'Bahnschrift', 'Impact', sans-serif";
const YEL = "#ffd23a", RED = "#ff3b2f";

// ---------------------------------------------------------------- headline typography
// thick black outline + soft drop shadow + vertical gradient fill; auto-shrinks to maxW
function headline(g, s, x, y, o = {}) {
  let size = o.size || 200;
  const setFont = () => { g.font = `${o.stretch || "condensed"} ${o.w || 700} ${size}px ${o.font || FONT}`; };
  g.save(); setFont(); g.textAlign = o.align || "left"; g.textBaseline = "alphabetic";
  if (o.track) g.letterSpacing = o.track + "px";
  if (o.maxW) { const m = g.measureText(s).width; if (m > o.maxW) { size *= o.maxW / m; setFont(); } }
  const m = g.measureText(s), top = y - m.actualBoundingBoxAscent, bot = y + m.actualBoundingBoxDescent;
  g.lineJoin = "round"; g.lineCap = "round";
  // shadow + outline pass
  g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = size * .22; g.shadowOffsetY = size * .07;
  g.strokeStyle = o.outline || "#05060a"; g.lineWidth = size * (o.stroke ?? .15); g.strokeText(s, x, y);
  g.shadowColor = "transparent";
  // fill
  const c = o.fill || ["#ffffff", "#e6ebf2"];
  g.fillStyle = Array.isArray(c) ? lgrad(g, 0, top, 0, bot, c.map((col, i) => [i / (c.length - 1), col])) : c;
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = size * .25; }
  g.fillText(s, x, y); g.shadowColor = "transparent";
  // thin top highlight for a printed, premium edge
  g.save(); g.beginPath(); g.rect(x - 4000, top, 8000, (bot - top) * .45); g.clip(); g.globalAlpha = .18; g.fillStyle = "#fff"; g.fillText(s, x, y); g.restore();
  const w = m.width, x0 = g.textAlign === "center" ? x - w / 2 : g.textAlign === "right" ? x - w : x;
  g.restore();
  return { x0, x1: x0 + w, top, bot, size };
}

// ---------------------------------------------------------------- debris shell around Earth (LEO junk, exaggerated so it reads)
function debrisShell(g, cx, cy, re, front, dens = 1, seed = 7) {
  const R = rng(seed), n = Math.round(3400 * dens), tilt = .38;
  for (let i = 0; i < n; i++) {
    const rad = re * (1.035 + Math.pow(R(), 2.2) * .5), inc = (R() - .5) * 2.8, th = R() * TAU;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad, y = z * Math.sin(inc), z2 = z * Math.cos(inc);
    const yy = y * Math.cos(tilt) - z2 * Math.sin(tilt), zz = y * Math.sin(tilt) + z2 * Math.cos(tilt);
    const big = R() < .05, hot = R() < .12, a = .45 + R() * .55, sz = big ? 3.2 + R() * 2.6 : 1.5 + R() * 2;
    if ((zz > 0) !== front) continue; if (zz < 0 && Math.hypot(x, yy) < re) continue;
    g.fillStyle = hot ? `rgba(255,${150 + R() * 60 | 0},90,${a})` : `rgba(${205 + R() * 50 | 0},${200 + R() * 45 | 0},${195 + R() * 40 | 0},${a * (front ? 1 : .7)})`;
    g.fillRect(cx + x - sz / 2, cy + yy - sz / 2, sz, sz);
    if (big && front) { g.strokeStyle = `rgba(255,235,210,${a * .45})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx + x, cy + yy); g.lineTo(cx + x - 26 * Math.sin(th), cy + yy + 10 * Math.cos(th)); g.stroke(); }
  }
}
function debrisHaze(g, cx, cy, re, a = 1) {
  g.save(); g.globalCompositeOperation = "lighter";
  g.fillStyle = rgrad(g, cx, cy, re * .98, re * 1.55, [[0, `rgba(255,190,140,${.16 * a})`], [.35, `rgba(220,200,190,${.08 * a})`], [1, "rgba(0,0,0,0)"]]);
  g.fillRect(cx - re * 1.6, cy - re * 1.6, re * 3.2, re * 3.2); g.restore();
}
// a couple of bright collision flashes in the shell
function flashes(g, pts) { for (const [x, y, r] of pts) { glow(g, x, y, r * 6, "#ff8a3a", .55); glow(g, x, y, r * 2, "#ffe2b0", .9); circle(g, x, y, r * .45); g.fillStyle = "#fff"; g.fill(); } }

const SUN_RIM = { a: Math.PI + .35, rim: "#ffe2b8", rimA: 1, amt: .62, shadow: "#05070f", cel: .45 };

// ---------------------------------------------------------------- variant A: lone astronaut on the Shackleton rim, huge Earth wrapped in debris
// rim foreground shared by A and D: the astronaut stands on the crest, the crater falls away behind
// near crater rim: flat-ish crest on the left that drops away to the right into Shackleton's shadowed interior
function rimY(x) { const k = clamp((x - W * .56) / (W * .3)); return H * .9 + fbm1(x / 260 + 3) * 22 + fbm1(x / 60) * 4 + k * k * (3 - 2 * k) * H * .24; }
function nearRim(g, o) {
  const pts = []; for (let i = 0; i <= 120; i++) { const x = -40 + i / 120 * (W + 80); pts.push([x, rimY(x)]); }
  g.save(); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(W + 40, H + 40); g.lineTo(-40, H + 40); g.closePath();
  g.fillStyle = lgrad(g, 0, H * .84, 0, H, [[0, o.hi], [.25, o.col], [1, o.lo]]); g.fill(); g.clip();
  // grazing light: bright on the sun side, falling into shadow toward the crater
  g.fillStyle = lgrad(g, 0, 0, W, 0, o.sun < 0 ? [[0, rgba(o.light, .22)], [.45, "rgba(0,0,0,0)"], [.8, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,.8)"]] : [[0, "rgba(0,0,0,.55)"], [.4, "rgba(0,0,0,.1)"], [.62, rgba(o.light, .12)], [1, "rgba(0,0,0,.7)"]]); g.fillRect(0, 0, W, H);
  const R = rng(19);
  for (let i = 0; i < 9000; i++) { const x = R() * W, y = H * .82 + R() * H * .2; g.fillStyle = R() < .5 ? rgba(o.hi, .1) : "rgba(0,0,0,.18)"; g.fillRect(x, y, 1 + R() * 2.5, 1 + R() * 1.5); }
  for (let k = 0; k < 16; k++) { const bx = R() * W * .8, by = rimY(bx) + 14 + R() * 90, r = 4 + Math.pow(R(), 2.5) * 26;
    g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.moveTo(bx - r, by); g.lineTo(bx - o.sun * r * 8, by + r * .2); g.lineTo(bx - o.sun * r * 8, by + r * .5); g.lineTo(bx + r, by + r * .3); g.closePath(); g.fill();
    g.fillStyle = o.lo; ell(g, bx, by - r * .3, r, r * .7); g.fill(); g.fillStyle = rgba(o.hi, .8); ell(g, bx + o.sun * r * .3, by - r * .5, r * .55, r * .4); g.fill(); }
  g.restore();
  // lit crest line
  g.save(); g.strokeStyle = lgrad(g, 0, 0, W, 0, [[0, rgba(o.light, .85)], [.6, rgba(o.light, .6)], [.85, rgba(o.light, .1)], [1, rgba(o.light, 0)]]); g.lineWidth = 3;
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
}
function rimScene(g, o) {
  // far wall of the crater: a low lit ridge, with the never-lit crater floor below it
  terrainLayer(g, o.key + "_far", { seed: 3, y: H * .78, amp: 70, rough: 1.6, col: o.farCol, hi: o.farHi, lo: "#060508", sun: o.sun, craters: 2, rocks: 0, light: o.light, lit: o.farLit ?? .8 });
  g.fillStyle = lgrad(g, 0, H * .74, 0, H, [[0, "rgba(0,0,0,0)"], [.3, "rgba(1,1,3,.85)"], [1, "#010103"]]); g.fillRect(0, H * .74, W, H * .26);
  nearRim(g, { hi: o.nearHi, col: o.nearCol, lo: "#070608", light: o.light, sun: o.sun });
  const x = o.x, gy = rimY(x) + 10;
  const Pz = A.idle(0, 0); Pz.head = -.16; Pz.look = [.4, -.6]; Pz.armF = [.1, .25]; Pz.armB = [.18, .3];
  person(g, { x, y: gy, sc: o.sc, face: 1, c: CREW.you, P: Pz, suit: true, light: o.L, cast: o.cast, shadowA: .5 });
}
function sceneA(g, P) {
  spaceBg(g, "#010208"); starfield(g, 41, 1700, W * 1.6, H * 1.6, 1);
  const ex = W * .715, ey = H * .43, er = 360;
  glow(g, ex, ey, er * 2.2, "#2f6bff", .16);
  debrisHaze(g, ex, ey, er, 1.2);
  debrisShell(g, ex, ey, er, false, 1.1);
  drawPlanet(g, P, ex, ey, er, { rot: 4.25, tilt: .32, sun: [-.78, .18, .6], lights: 1, cloudRot: .35, spec: .7 });
  debrisShell(g, ex, ey, er, true, 1.1);
  flashes(g, [[ex - er * .95, ey - er * .55, 9], [ex + er * .55, ey + er * 1.12, 6]]);
  // low polar sun just off the left edge: only its glow reaches the frame
  glow(g, -60, H * .8, 700, "#ffd9a0", .35);
  rimScene(g, { key: "thA", x: W * .505, sc: 1.3, sun: -1, farCol: "#3e3c39", farHi: "#cbbfac", nearCol: "#5f5b56", nearHi: "#efe3cf", light: "#fff1da", haze: "rgba(20,24,40,.0)",
    L: { a: Math.PI + .3, rim: "#ffe2b8", rimA: 1, amt: .7, shadow: "#060a18", cel: .45, tint: "#3a6bff", tintA: .06 }, cast: { len: 5, dir: 1, a: .55, sq: .14 } });
  return { bloom: .5, th: .9, vig: .7, grain: .025, con: 1.14, sat: 1.12, temp: .02, halo: .5, ca: .15 };
}
function textA(g) {
  const a = headline(g, "STUCK", 66, 272, { size: 272, maxW: 860 });
  headline(g, "4 YEARS", 72, 272 + a.size * .82, { size: 272, maxW: 860, fill: ["#ffe46b", "#ffb21e"] });
}

// ---------------------------------------------------------------- variant B: before / after split  (6 MONTHS -> 4 YEARS)
function tallyWall(g, x0, y0, w, h, n, seed = 3) {
  const R = rng(seed); g.save(); g.strokeStyle = "rgba(255,226,200,.5)"; g.lineCap = "round"; g.lineWidth = 4;
  const cw = 64, ch = 74, cols = Math.floor(w / cw); let k = 0;
  for (let r = 0; k < n; r++) for (let c = 0; c < cols && k < n; c++, k++) {
    const bx = x0 + c * cw + (R() - .5) * 6, by = y0 + r * ch + (R() - .5) * 6; if (by > y0 + h) { k = n; break; }
    for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(bx + j * 11 + (R() - .5) * 3, by); g.lineTo(bx + j * 11 + (R() - .5) * 3, by + 50); g.stroke(); }
    g.beginPath(); g.moveTo(bx - 6, by + 40); g.lineTo(bx + 42, by + 8); g.stroke();
  }
  g.restore();
}
function sceneB(g, P) {
  const split = (x) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(x + 70, 0); g.lineTo(x - 70, H); g.lineTo(0, H); g.closePath(); };
  // ---- left: day 1, fresh, clean, the Earth bright behind
  g.save(); split(W / 2); g.clip();
  spaceBg(g, "#030712"); starfield(g, 7, 1200, W * 1.6, H * 1.6, .8);
  glow(g, W * .1, H * .25, 380, "#3f7cff", .22);
  drawPlanet(g, P, W * .1, H * .28, 120, { rot: 4.2, tilt: .3, sun: [-.5, .2, .8], lights: 1, cloudRot: .2 });
  terrainLayer(g, "thB_l", { seed: 21, y: H * .86, amp: 60, col: "#77736d", hi: "#f2e8d6", lo: "#141316", sun: -1, craters: 6, light: "#fff3df" });
  const P1 = pose({ smile: 1, open: .45, brow: .3, look: [.1, -.1], armF: [.25, .3], armB: [.25, .3] });
  person(g, { x: W * .265, y: H + 420, sc: 2.35, c: CREW.you, P: P1, suit: true, visor: 0, view: "front", light: { a: -.9, rim: "#cfe4ff", rimA: .9, amt: .3, shadow: "#0a1430", cel: .25 }, shadow: false, slot: 1 });
  g.restore();
  // ---- right: year 4, red emergency light, tally marks, long beard
  g.save(); g.beginPath(); g.moveTo(W / 2 + 70, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(W / 2 - 70, H); g.closePath(); g.clip();
  g.fillStyle = rgrad(g, W * .75, H * .45, 50, W * .55, [[0, "#3a1410"], [.6, "#1a0807"], [1, "#070203"]]); g.fillRect(W / 2 - 80, 0, W / 2 + 80, H);
  // module wall ribs
  for (let i = 0; i < 6; i++) { const x = W * .5 + i * 190; g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, 0, 14, H); g.fillStyle = "rgba(255,140,100,.06)"; g.fillRect(x + 14, 0, 3, H); }
  tallyWall(g, W * .53, 60, W * .45, H * .9, 140, 9);
  glow(g, W * .92, H * .1, 520, "#ff3b20", .35);
  const P2 = pose({ smile: -.25, open: 0, brow: -.35, look: [-.15, .15], beard: 1, armF: [.12, .2], armB: [.12, .2] });
  person(g, { x: W * .735, y: H + 420, sc: 2.35, c: Object.assign({}, CREW.you, { hair: "#2e1d14", style: "long" }), P: P2, suit: true, visor: 0, view: "front", light: { a: -2.3, rim: "#ff7a50", rimA: 1, amt: .55, shadow: "#12030a", cel: .35, tint: "#ff3010", tintA: .16 }, shadow: false, slot: 2 });
  // tired eyes: dark bags under both eyes (front head: centre at y - 320*sc, eyes at +-17*1.3*sc)
  { const sc = 2.35, hx = W * .735, hy = H + 420 - 320 * sc; g.save(); g.globalCompositeOperation = "multiply";
    for (const sd of [-1, 1]) { g.fillStyle = "rgba(120,60,70,.55)"; ell(g, hx + sd * 17 * 1.3 * sc, hy + 7 * 1.3 * sc, 11 * sc, 4.2 * sc); g.fill(); }
    g.restore(); }
  g.restore();
  // divider: hot seam
  g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(255,230,200,.95)"; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 + 70, 0); g.lineTo(W / 2 - 70, H); g.stroke();
  g.strokeStyle = "rgba(255,150,80,.35)"; g.lineWidth = 30; g.stroke(); g.restore();
  return { bloom: .6, th: .82, vig: .55, grain: .02, con: 1.12, sat: 1.12, halo: .3, ca: .12 };
}
function textB(g) {
  const l = headline(g, "6 MONTHS", W * .25, 250, { size: 210, align: "center", maxW: W * .44 });
  // strike-through
  g.save(); g.lineCap = "round"; const y = (l.top + l.bot) / 2 + 6;
  g.strokeStyle = "#05060a"; g.lineWidth = 26; g.beginPath(); g.moveTo(l.x0 - 24, y + 14); g.lineTo(l.x1 + 24, y - 14); g.stroke();
  g.strokeStyle = RED; g.lineWidth = 13; g.stroke(); g.restore();
  headline(g, "4 YEARS", W * .75, 250, { size: 230, align: "center", maxW: W * .44, fill: ["#ffe46b", "#ffb21e"] });
}

// ---------------------------------------------------------------- variant C: helmet close-up, visor reflecting Earth in a debris cloud
function sceneC(g, P) {
  spaceBg(g, "#010207"); starfield(g, 77, 1500, W * 1.6, H * 1.6, .9);
  glow(g, W * .95, H * .1, 700, "#2a4a8a", .18);
  const cx = W * .32, cy = H * .56, R0 = 500;
  // suit shoulders + neck ring
  g.fillStyle = lgrad(g, cx - 700, 0, cx + 700, 0, [[0, "#f6f7f9"], [.55, "#c4c9d1"], [1, "#4f5661"]]);
  g.beginPath(); g.moveTo(cx - 760, H + 20); g.bezierCurveTo(cx - 720, H * .78, cx - 420, H * .86, cx - 200, H * .9); g.lineTo(cx + 260, H * .9); g.bezierCurveTo(cx + 480, H * .86, cx + 720, H * .8, cx + 800, H + 20); g.closePath(); g.fill();
  g.fillStyle = "#e0412f"; g.fillRect(cx - 640, H * .97, 300, 22);
  // helmet shell
  g.fillStyle = lgrad(g, cx - R0, cy - R0, cx + R0, cy + R0, [[0, "#ffffff"], [.45, "#d9dde3"], [.85, "#6d7480"], [1, "#30353e"]]);
  circle(g, cx, cy, R0); g.fill();
  g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 6; circle(g, cx, cy, R0 - 3); g.stroke();
  // lamp housings on top
  for (const s of [-1, 1]) { g.save(); g.translate(cx + s * R0 * .62, cy - R0 * .8); g.rotate(s * .62); g.fillStyle = "#b8bec7"; rr(g, -60, -30, 120, 60, 14); g.fill(); g.fillStyle = "#fff8e6"; rr(g, -44, -18, 88, 36, 10); g.fill(); glow(g, 0, 0, 120, "#fff1cc", .55); g.restore(); }
  // visor: gold, large
  const vx = cx + 10, vy = cy + 20, vrx = R0 * .84, vry = R0 * .8;
  g.save(); ell(g, vx, vy, vrx, vry); g.clip();
  // reflection content (convex mirror: drawn small and curved)
  g.fillStyle = "#050308"; g.fillRect(vx - vrx, vy - vry, vrx * 2, vry * 2);
  starfield(g, 5, 900, W * 1.6, H * 1.6, .8);
  const ex = vx + vrx * .28, ey = vy - vry * .22, er = 210;
  debrisHaze(g, ex, ey, er, 1.5);
  debrisShell(g, ex, ey, er, false, .9, 11);
  drawPlanet(g, P, ex, ey, er, { rot: 4.4, tilt: .3, sun: [-.85, .15, .5], lights: 1, cloudRot: .5, spec: .8 });
  debrisShell(g, ex, ey, er, true, .9, 11);
  flashes(g, [[ex - er * 1.05, ey + er * .35, 8], [ex + er * .7, ey - er * .95, 6]]);
  // curved lunar horizon in the lower visor
  g.fillStyle = lgrad(g, 0, vy + vry * .38, 0, vy + vry, [[0, "#f4efe6"], [.25, "#a9a49c"], [1, "#2a282c"]]);
  g.beginPath(); g.ellipse(vx, vy + vry * 1.55, vrx * 1.6, vry * 1.12, 0, 0, TAU); g.fill();
  // gold tint (multiply) + fresnel
  g.globalCompositeOperation = "multiply"; g.globalAlpha = .5; g.fillStyle = lgrad(g, vx - vrx, vy - vry, vx + vrx, vy + vry, [[0, "#ffe7a8"], [.5, "#e0a640"], [1, "#9a5a18"]]); g.fillRect(vx - vrx, vy - vry, vrx * 2, vry * 2);
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  g.fillStyle = rgrad(g, vx, vy, vrx * .6, vrx * 1.02, [[0, "rgba(0,0,0,0)"], [1, "rgba(255,200,110,.35)"]]); g.fillRect(vx - vrx, vy - vry, vrx * 2, vry * 2);
  // dim face behind the visor: two eyes catching the reflection
  // specular glints
  g.globalCompositeOperation = "lighter";
  g.fillStyle = "rgba(255,255,255,.55)"; ell(g, vx - vrx * .5, vy - vry * .55, vrx * .28, vry * .09, -.7); g.fill();
  g.fillStyle = "rgba(255,255,255,.25)"; ell(g, vx - vrx * .72, vy - vry * .2, vrx * .08, vry * .3, -.25); g.fill();
  glow(g, vx - vrx * .58, vy - vry * .62, 90, "#ffffff", .8);
  g.restore();
  g.strokeStyle = "#20242b"; g.lineWidth = 16; ell(g, vx, vy, vrx, vry); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 3; g.beginPath(); g.ellipse(vx, vy, vrx + 9, vry + 9, 0, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
  return { bloom: .7, th: .8, vig: .6, grain: .02, con: 1.12, sat: 1.1, halo: .4, ca: .15 };
}
function textC(g) {
  const a = headline(g, "NO WAY", W * .97, 330, { size: 300, align: "right", maxW: W * .44 });
  headline(g, "HOME", W * .97, 330 + a.size * .9, { size: 330, align: "right", maxW: W * .44, fill: ["#ffe46b", "#ffb21e"] });
}

// ---------------------------------------------------------------- variant D: eclipse seen from the Moon, crew silhouettes on the rim
function sceneD(g, P) {
  spaceBg(g, "#010103"); starfield(g, 111, 1800, W * 1.6, H * 1.6, 1);
  const cx = W * .715, cy = H * .41, r = 315;
  glow(g, cx, cy, r * 2.6, "#ff5a1e", .35); glow(g, cx, cy, r * 1.5, "#ffb070", .45);
  drawPlanet(g, P, cx, cy, r, { rot: 2.5, tilt: .3, sun: [0, 0, -1], eclipse: 1, lights: 1, cloudRot: .2 });
  g.lineWidth = r * .05; g.strokeStyle = "rgba(255,90,40,.9)"; circle(g, cx, cy, r * 1.015); g.stroke();
  g.lineWidth = r * .016; g.strokeStyle = "rgba(255,225,190,.95)"; circle(g, cx, cy, r * 1.005); g.stroke();
  const R2 = rng(4); for (let i = 0; i < 26; i++) { const a = R2() * TAU, f = .6 + .4 * R2(); glow(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .22, "#ff7a3a", .25 * f); }
  rimScene(g, { key: "thD", x: W * .44, sc: 1.12, sun: 1, farCol: "#1a1719", farHi: "#6a4034", nearCol: "#141215", nearHi: "#4a3028", light: "#ff8a5a", haze: "rgba(0,0,0,0)", farLit: 1,
    L: { a: -.45, rim: "#ff8a50", rimA: 1, amt: .9, shadow: "#05030a", cel: .2, tint: "#ff4a20", tintA: .08 }, cast: null });
  return { bloom: 1.0, th: .7, vig: .72, grain: .025, con: 1.15, sat: 1.12, temp: .08, halo: .9, ca: .15 };
}
function textD(g) { textA(g); }

const SCENES = { a: [sceneA, textA], b: [sceneB, textB], c: [sceneC, textC], d: [sceneD, textD] };

export async function boot(glCanvas, finalCanvas) {
  await document.fonts.load(`condensed 700 100px Bahnschrift`).catch(() => {});
  const land = await (await fetch("land110.json")).json();
  const planets = new Planets(land), post = new Post(glCanvas);
  const src = document.createElement("canvas"); src.width = W; src.height = H; const g = src.getContext("2d", { alpha: false });
  const fg = finalCanvas.getContext("2d");
  window.thumb = (v = "a", width = 1920, type = "image/jpeg", q = .95) => {
    const [scene, overlay] = SCENES[v] || SCENES.a;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const grade = scene(g, planets); g.restore();
    post.run(src, grade, 1.7);
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.drawImage(glCanvas, 0, 0);
    fg.save(); overlay(fg); fg.restore();
    if (width === W) return finalCanvas.toDataURL(type, q);
    const o = document.createElement("canvas"); o.width = width; o.height = Math.round(width * H / W);
    const og = o.getContext("2d"); og.imageSmoothingQuality = "high"; og.drawImage(finalCanvas, 0, 0, o.width, o.height);
    return o.toDataURL(type, q);
  };
  window.ready = true;
}
