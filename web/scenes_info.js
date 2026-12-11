// infographic scenes + chapter cards: one consistent premium explainer look (navy stage, glass cards, gold + cyan accents)
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, glow, circle, ell, rr, lgrad, rgrad, camAt, rng, noise1, cached, scratch } from "./core.js";
import { starfield, spaceBg, text, F } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, A, CREW } from "./rig.js";
import { infoBg, head, glassCard } from "./ui.js";
export { infoBg } from "./ui.js";
export { callout } from "./art.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a", GREEN = "#6be38a", BLUE = "#4db8ff", INK = "#eef4ff", DIM = "rgba(222,232,248,.78)";
const pop = (t, t0, d = .5) => t <= t0 ? 0 : E.outBack(clamp((t - t0) / d));
const fin = (t, t0, d = .5) => sstep(t0, t0 + d, t);

// ---------------------------------------------------------------- shared kit
function measure(g, s, size, w = 700, track = 0, font = F.display) {
  g.save(); g.font = `${w} ${size}px ${font}`; g.letterSpacing = track + "px"; const m = g.measureText(s).width; g.restore(); return m;
}
// glass pill label with a status dot
function chip(g, s, x, y, col = GOLD, a = 1, o = {}) {
  if (a <= .003) return; const size = o.size || 24, tr = o.track ?? 4, tw = measure(g, s, size, 700, tr) - tr;
  const pad = size * .95, dot = o.dot === false ? 0 : size * .9, w = tw + pad * 2 + dot, h = size * 2.1;
  const x0 = o.align === "left" ? x : o.align === "right" ? x - w : x - w / 2, sc = o.sc ?? (.9 + .1 * clamp(a));
  g.save(); g.translate(x, y); g.scale(sc, sc); g.translate(-x, -y);
  glassCard(g, x0, y - h / 2, w, h, h / 2, col, a);
  if (dot) { circle(g, x0 + pad + 3, y, 6.5); g.globalAlpha = a; g.fillStyle = col; g.fill(); glow(g, x0 + pad + 3, y, 24, col, .5 * a); g.globalAlpha = 1; }
  text(g, s, x0 + pad + dot + tw / 2, y + 1, { size, w: 700, track: tr, col: o.col || INK, a });
  g.restore();
}
// animated flow arrow: draws on with k, then keeps pulsing packets along it
function flow(g, x1, y1, x2, y2, k, t, col = GOLD, o = {}) {
  if (k <= 0) return; const x = lerp(x1, x2, k), y = lerp(y1, y2, k), ang = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  g.save(); g.lineCap = "round";
  g.strokeStyle = rgba(col, .18); g.lineWidth = 10; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y); g.stroke();
  g.strokeStyle = col; g.lineWidth = 4; if (o.dash) { g.setLineDash([14, 12]); g.lineDashOffset = -t * 40; }
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x - Math.cos(ang) * 12, y - Math.sin(ang) * 12); g.stroke(); g.setLineDash([]);
  g.fillStyle = col; g.beginPath(); g.moveTo(x + Math.cos(ang) * 6, y + Math.sin(ang) * 6); g.lineTo(x + Math.cos(ang + 2.5) * 20, y + Math.sin(ang + 2.5) * 20); g.lineTo(x + Math.cos(ang - 2.5) * 20, y + Math.sin(ang - 2.5) * 20); g.fill();
  if (k >= 1 && !o.dash) for (let j = 0; j < 2; j++) { const u = ((t * .7 + j * .5) % 1), px = lerp(x1, x2, u), py = lerp(y1, y2, u);
    circle(g, px, py, 5); g.fillStyle = "#fff"; g.globalAlpha = Math.sin(u * Math.PI); g.fill(); glow(g, px, py, 26, col, .7 * Math.sin(u * Math.PI)); g.globalAlpha = 1; }
  g.restore(); void L;
}
// big type with a moving light sweep across the glyphs
function sweepText(g, s, x, y, o, k, a = 1) {
  if (a <= 0) return; const hh = Math.ceil(o.size * 2.3), [c, s2] = scratch("sweep", W, hh);
  text(s2, s, W / 2, hh / 2, Object.assign({}, o, { a: 1 }));
  if (k > 0 && k < 1) { const tw = measure(s2, s, o.size, o.w || 700, o.track || 0, o.font), bx = lerp(W / 2 - tw / 2 - 260, W / 2 + tw / 2 + 260, E.io2(k));
    s2.globalCompositeOperation = "source-atop"; s2.setTransform(1, 0, -.4, 1, hh * .2, 0);
    s2.fillStyle = lgrad(s2, bx - 150, 0, bx + 150, 0, [[0, "rgba(255,240,200,0)"], [.5, "rgba(255,250,235,.9)"], [1, "rgba(255,240,200,0)"]]); s2.fillRect(bx - 160, 0, 320, hh);
    s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = "source-over"; }
  g.save(); g.globalAlpha = a; g.drawImage(c, x - W / 2, y - hh / 2); g.restore();
}
// numbered glass step card with an illustrated icon, title and subtitle underneath
function stepCard(g, x, y, k, n, title, sub, col, act, icon, t, sz = 300) {
  if (k <= 0) return; const a = clamp(k), s = .86 + .14 * k, hs = sz / 2;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (act > 0) glow(g, 0, 0, sz * .95, col, .22 * act * a);
  glassCard(g, -hs, -hs, sz, sz, 34, col, a);
  if (act > 0) { g.globalAlpha = a * act; g.strokeStyle = col; g.lineWidth = 3; rr(g, -hs, -hs, sz, sz, 34); g.stroke(); g.globalAlpha = 1; }
  g.save(); g.globalAlpha = a; icon(g, a, t); g.restore();
  if (n) text(g, String(n).padStart(2, "0"), -hs + 26, -hs + 30, { font: F.mono, size: 22, w: 700, col, align: "left", a });
  g.restore();
  text(g, title, x, y + hs + 46, { size: 32, w: 700, track: 5, col: INK, a });
  if (sub) text(g, sub, x, y + hs + 86, { size: 22, w: 600, track: 3, col: DIM, a: a * .95 });
}
// microscope lens: clipped field + metal rim with ticks
function lens(g, cx, cy, r, k, col, fill, t) {
  if (k <= 0) return; const a = clamp(k), s = .88 + .12 * E.out3(a);
  g.save(); g.translate(cx, cy); g.scale(s, s); g.globalAlpha = a;
  glow(g, 0, 0, r * 1.6, col, .14);
  g.fillStyle = "rgba(0,0,0,.45)"; circle(g, 10, 22, r + 26); g.fill();
  g.save(); circle(g, 0, 0, r); g.clip();
  g.fillStyle = rgrad(g, -r * .3, -r * .35, 0, r * 1.25, [[0, "#1f2c48"], [1, "#05080f"]]); g.fillRect(-r, -r, r * 2, r * 2);
  fill(g, r, t);
  g.strokeStyle = "rgba(127,216,255,.16)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke();
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * r / 5, -8); g.lineTo(i * r / 5, 8); g.stroke(); }
  g.fillStyle = rgrad(g, 0, 0, r * .55, r, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.6)"]]); g.fillRect(-r, -r, r * 2, r * 2);
  g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, -r, -r, r * .2, r * .1, [[0, "rgba(160,200,255,.10)"], [1, "rgba(160,200,255,0)"]]); g.fillRect(-r, -r, r * 2, r * 2); g.globalCompositeOperation = "source-over";
  g.restore();
  g.strokeStyle = lgrad(g, -r, -r, r, r, [[0, "#aab4c3"], [.5, "#3d4452"], [1, "#7d8796"]]); g.lineWidth = 18; circle(g, 0, 0, r + 9); g.stroke();
  g.strokeStyle = rgba(col, .9); g.lineWidth = 3; circle(g, 0, 0, r + 24); g.stroke();
  g.strokeStyle = rgba(col, .5); g.lineWidth = 2; for (let i = 0; i < 48; i++) { const an = i / 48 * TAU + t * .05, l = i % 4 ? 6 : 12; g.beginPath(); g.moveTo(Math.cos(an) * (r + 30), Math.sin(an) * (r + 30)); g.lineTo(Math.cos(an) * (r + 30 + l), Math.sin(an) * (r + 30 + l)); g.stroke(); }
  g.restore();
}
function droplet(g, x, y, r, a = 1, c1 = "#9fe0ff", c2 = "#1f6fd0") {
  g.save(); g.globalAlpha *= a; g.translate(x, y);
  g.beginPath(); g.moveTo(0, -r * 1.25); g.bezierCurveTo(r * .55, -r * .5, r, 0, r, r * .3); g.arc(0, r * .3, r, 0, Math.PI); g.bezierCurveTo(-r, 0, -r * .55, -r * .5, 0, -r * 1.25); g.closePath();
  g.fillStyle = lgrad(g, -r, -r, r, r * 1.3, [[0, c1], [1, c2]]); g.fill();
  g.fillStyle = "rgba(255,255,255,.45)"; ell(g, -r * .38, r * .05, r * .16, r * .36, .35); g.fill();
  g.restore();
}
function bucket(g, x, y, s, water, t, a = 1) {
  if (a <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(a);
  g.fillStyle = "rgba(0,0,0,.35)"; ell(g, 0, 42, 40, 8); g.fill();
  g.fillStyle = lgrad(g, -38, 0, 38, 0, [[0, "#4d5460"], [.35, "#9aa3af"], [.55, "#7d8592"], [1, "#363b44"]]);
  g.beginPath(); g.moveTo(-38, -32); g.lineTo(38, -32); g.lineTo(30, 38); g.quadraticCurveTo(0, 44, -30, 38); g.closePath(); g.fill();
  g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 2.5; for (const yy of [-12, 16]) { g.beginPath(); g.moveTo(-36 + (yy + 32) * .11, yy); g.quadraticCurveTo(0, yy + 6, 36 - (yy + 32) * .11, yy); g.stroke(); }
  g.fillStyle = "#b3bac4"; ell(g, 0, -32, 38, 9); g.fill(); g.fillStyle = "#3a3f48"; ell(g, 0, -31, 33, 7); g.fill();
  if (water) { g.fillStyle = lgrad(g, -33, 0, 33, 0, [[0, "#1f7fe0"], [.5, "#5cc0ff"], [1, "#1f6fd0"]]); ell(g, 0, -30, 33, 6.5); g.fill();
    g.strokeStyle = "rgba(220,245,255,.7)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(Math.sin(t * 2) * 6, -30, 14 + Math.sin(t * 3) * 3, 2.6, 0, 0, TAU); g.stroke(); }
  else { g.fillStyle = lgrad(g, 0, -52, 0, -30, [[0, "#8a8277"], [1, "#4f4a43"]]); g.beginPath(); g.moveTo(-34, -31); g.quadraticCurveTo(-14, -56, 4, -50); g.quadraticCurveTo(22, -54, 34, -31); g.closePath(); g.fill();
    const R = rng(Math.round(x * 3 + y)); for (let i = 0; i < 7; i++) { const px = -22 + R() * 44, py = -46 + R() * 12, tw = .3 + .7 * Math.max(0, Math.sin(t * 3 + i * 2.1 + x)); g.fillStyle = `rgba(200,240,255,${.25 + .6 * tw * (i < 2)})`; g.fillRect(px, py, 3, 3); } }
  g.strokeStyle = "#8a919c"; g.lineWidth = 3; g.beginPath(); g.arc(0, -32, 40, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- chapter card helpers
const PREV_DAY = { 71: 1, 365: 71, 730: 365, 1312: 730 };
function missionBar(g, day, a, acc) {
  const x0 = W * .24, x1 = W * .76, y = H * .705, D = 1461, X = d => lerp(x0, x1, d / D);
  g.save(); g.globalAlpha = a;
  g.fillStyle = "rgba(255,255,255,.13)"; rr(g, x0, y - 2, x1 - x0, 4, 2); g.fill();
  for (const d of [365, 730, 1095]) { g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(X(d) - 1, y - 9, 2, 18); }
  ["YEAR 1", "YEAR 2", "YEAR 3", "YEAR 4"].forEach((s, i) => text(g, s, X(i * 365 + 182), y + 36, { size: 22, w: 600, track: 5, col: "rgba(220,230,250,.55)", a }));
  g.fillStyle = lgrad(g, x0, 0, x1, 0, [[0, GOLD], [.124, GOLD], [.2, "#ff8a4a"], [1, "#ff4a3a"]]); rr(g, x0, y - 3, Math.max(6, X(day) - x0), 6, 3); g.fill();
  g.fillStyle = GOLD; g.fillRect(X(182) - 1.5, y - 30, 3, 30); text(g, "PLANNED · 6 MONTHS", X(182), y - 48, { size: 22, w: 700, track: 4, col: GOLD, a });
  circle(g, X(day), y, 8); g.fillStyle = "#fff"; g.fill(); glow(g, X(day), y, 46, acc, .8);
  g.restore();
}
function debrisRings(g, t, col) {
  const cx = W / 2, cy = H * .47;
  for (let k = 0; k < 4; k++) { const rx = 520 + k * 110, ry = rx * (.2 + k * .03), rot = -.25 + k * .17;
    g.save(); g.translate(cx, cy); g.rotate(rot); g.strokeStyle = rgba(col, .1); g.lineWidth = 1.5; ell(g, 0, 0, rx, ry); g.stroke();
    const R = rng(40 + k); for (let i = 0; i < 70; i++) { const an = R() * TAU + t * (.12 - k * .02), j = (R() - .5) * 18;
      g.fillStyle = rgba(i % 5 ? col : "#ffd9a0", .25 + R() * .5); g.fillRect(Math.cos(an) * (rx + j) - 1.5, Math.sin(an) * (ry + j * .4) - 1.5, 3, 3); }
    g.restore(); }
}

// ---------------------------------------------------------------- per-scene art
function iconSoil(g, a, t) {
  g.fillStyle = lgrad(g, 0, -70, 0, 72, [[0, "#9b9081"], [1, "#4a443d"]]); poly(g, [[-92, 12], [-72, -46], [-22, -72], [42, -64], [88, -20], [94, 42], [40, 74], [-52, 68]]); g.fill();
  g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-72, -46); g.lineTo(-10, -8); g.lineTo(88, -20); g.moveTo(-10, -8); g.lineTo(40, 74); g.stroke();
  g.fillStyle = "rgba(255,240,220,.12)"; poly(g, [[-72, -46], [-22, -72], [42, -64], [88, -20], [-10, -8]]); g.fill();
  const R = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = R() < .5 ? "rgba(0,0,0,.25)" : "rgba(255,240,220,.15)"; g.fillRect(-70 + R() * 140, -50 + R() * 110, 3, 3); }
  for (let i = 0; i < 9; i++) { const x = -60 + R() * 120, y = -44 + R() * 100, tw = .35 + .65 * Math.max(0, Math.sin(t * 2.6 + i * 1.9)), s = 5 + R() * 4;
    g.fillStyle = `rgba(190,240,255,${.5 + .5 * tw})`; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .7, y); g.lineTo(x, y + s); g.lineTo(x - s * .7, y); g.fill(); glow(g, x, y, 20, CYAN, .35 * tw * a); }
}
function iconBake(g, a, t) {
  g.fillStyle = "#26304a"; rr(g, -88, -56, 176, 128, 18); g.fill(); g.strokeStyle = "#5b6a86"; g.lineWidth = 3; g.stroke();
  const fl = .85 + .15 * Math.sin(t * 11) * Math.sin(t * 7.3);
  g.fillStyle = lgrad(g, 0, -34, 0, 46, [[0, "#ffb35c"], [1, "#b8410f"]]); g.globalAlpha = a * fl; rr(g, -62, -32, 124, 78, 12); g.fill(); g.globalAlpha = a;
  glow(g, 0, 10, 120, "#ff8a3d", .45 * fl * a);
  g.fillStyle = "#5a4a3c"; ell(g, -18, 30, 26, 9); g.fill(); ell(g, 20, 32, 22, 8); g.fill();
  g.fillStyle = "#8d97a8"; rr(g, -70, 60, 20, 14, 4); g.fill(); rr(g, 50, 60, 20, 14, 4); g.fill();
  for (let i = 0; i < 4; i++) { const u = (t * .45 + i * .25) % 1, x0 = -36 + i * 24;
    g.strokeStyle = `rgba(220,240,255,${.55 * Math.sin(u * Math.PI)})`; g.lineWidth = 5; g.lineCap = "round"; g.beginPath();
    for (let k = 0; k <= 8; k++) { const yy = -62 - u * 50 - k * 6, xx = x0 + Math.sin(k * .8 + t * 3 + i) * 6; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
}
function iconWater(g, a, t) {
  for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1; g.strokeStyle = `rgba(127,216,255,${.5 * (1 - u)})`; g.lineWidth = 2.5; ell(g, 0, 84, 30 + u * 70, 7 + u * 14); g.stroke(); }
  droplet(g, 0, -6 + Math.sin(t * 1.6) * 4, 62, 1);
  glow(g, 0, 0, 120, BLUE, .25 * a);
}
function iconO2(g, a, t) {
  for (let i = 0; i < 9; i++) { const u = (t * .32 + i / 9) % 1, x = -70 + ((i * 53) % 140) + Math.sin(t * 2 + i) * 6, y = 80 - u * 170, r = 7 + (i % 3) * 5;
    g.strokeStyle = rgba(GREEN, .85 * Math.sin(u * Math.PI)); g.lineWidth = 3.5; circle(g, x, y, r); g.stroke(); }
  text(g, "O₂", 0, 0, { size: 84, w: 700, col: "#eafff0", a, glow: rgba(GREEN, .7), glowR: 26 });
}
function iconIce(g, a, t) {
  g.fillStyle = lgrad(g, -60, -70, 60, 70, [[0, "#dff6ff"], [.5, "#7fc8ee"], [1, "#2a6f9a"]]); poly(g, [[0, -78], [62, -36], [56, 44], [0, 78], [-58, 40], [-64, -34]]); g.fill();
  g.fillStyle = "rgba(255,255,255,.25)"; poly(g, [[0, -78], [62, -36], [4, -6], [-64, -34]]); g.fill();
  g.fillStyle = "rgba(0,30,60,.25)"; poly(g, [[4, -6], [56, 44], [0, 78]]); g.fill();
  g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(4, -6); g.lineTo(0, 78); g.moveTo(4, -6); g.lineTo(-58, 40); g.stroke();
  const tw = Math.max(0, Math.sin(t * 2.2)) ** 6; glow(g, -30, -40, 50, "#ffffff", .6 * tw * a);
}
function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }

// waterLoop node icons
const icons = {
  you(g) { g.fillStyle = "#e8f4ff"; circle(g, 0, -10, 11); g.fill(); g.beginPath(); g.arc(0, 22, 20, Math.PI, 0); g.fill(); },
  sweat(g) { droplet(g, -10, -6, 9); droplet(g, 10, 6, 7); g.strokeStyle = "rgba(230,245,255,.8)"; g.lineWidth = 2.5; g.beginPath(); for (let x = -20; x <= 20; x += 2) g.lineTo(x, 20 + Math.sin(x * .3) * 3); g.stroke(); },
  flask(g) { g.fillStyle = "rgba(255,214,110,.85)"; g.beginPath(); g.moveTo(-5, -22); g.lineTo(5, -22); g.lineTo(5, -6); g.lineTo(18, 18); g.lineTo(-18, 18); g.lineTo(-5, -6); g.closePath(); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(-9, 6, 18, 3); },
  glass(g) { g.fillStyle = "rgba(230,245,255,.25)"; g.beginPath(); g.moveTo(-15, -20); g.lineTo(15, -20); g.lineTo(11, 20); g.lineTo(-11, 20); g.closePath(); g.fill(); g.fillStyle = BLUE; g.beginPath(); g.moveTo(-13, -4); g.lineTo(13, -4); g.lineTo(11, 20); g.lineTo(-11, 20); g.closePath(); g.fill(); g.strokeStyle = "#e8f4ff"; g.lineWidth = 2; g.beginPath(); g.moveTo(-15, -20); g.lineTo(-11, 20); g.lineTo(11, 20); g.lineTo(15, -20); g.stroke(); },
};
function nodeCard(g, x, y, k, title, sub, col, icon) {
  if (k <= 0) return; const a = clamp(k), tw = Math.max(measure(g, title, 30, 700, 3), measure(g, sub, 22, 600, 2)), w = tw + 130, h = 104, s = .8 + .2 * k;
  g.save(); g.translate(x, y); g.scale(s, s);
  glow(g, 0, 0, w * .7, col, .12 * a);
  glassCard(g, -w / 2, -h / 2, w, h, 52, col, a);
  g.globalAlpha = a; circle(g, -w / 2 + 52, 0, 34); g.fillStyle = rgba(col, .2); g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
  g.save(); g.translate(-w / 2 + 52, 0); icon(g); g.restore(); g.globalAlpha = 1;
  text(g, title, -w / 2 + 102, -17, { size: 30, w: 700, align: "left", track: 3, col: INK, a });
  text(g, sub, -w / 2 + 102, 21, { size: 22, w: 600, align: "left", track: 2, col, a: a * .95 });
  g.restore();
}

// dust grains (lens units), precomputed
function mkGrains(seed, n, sharp) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const m = sharp ? 5 + Math.floor(R() * 4) : 24, pts = [];
    for (let j = 0; j < m; j++) { const an = (j + (sharp ? (R() - .5) * .6 : 0)) / m * TAU; pts.push([an, sharp ? (j % 2 ? .4 + R() * .35 : .95 + R() * .45) : .86 + R() * .16 + Math.sin(j * .9 + i) * .04]); }
    out.push({ x: (R() - .5) * 1.65, y: (R() - .5) * 1.65, r: .17 + R() * .17, rot: R() * TAU, sp: (R() - .5) * .25, pts, h: R() }); }
  return out;
}
const SAND = mkGrains(5, 13, false), SHARDS = mkGrains(11, 13, true);
function drawGrains(g, r, G, sharp, t, zoom) {
  for (const q of G) { const x = q.x * r * zoom, y = q.y * r * zoom, s = q.r * r * zoom, rot = q.rot + t * q.sp * .2;
    g.save(); g.translate(x, y); g.rotate(rot);
    g.beginPath(); q.pts.forEach(([an, m], j) => { const px = Math.cos(an) * s * m, py = Math.sin(an) * s * m; j ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath();
    g.fillStyle = sharp ? lgrad(g, -s, -s, s, s, [[0, "#cfccc5"], [.45, "#8a8780"], [1, "#25231f"]]) : rgrad(g, -s * .35, -s * .4, 0, s * 1.15, [[0, "#e4c995"], [.55, "#a88152"], [1, "#4a3420"]]);
    g.fill();
    if (sharp) { g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1.5; g.beginPath(); q.pts.forEach(([an, m], j) => { if (j % 2) return; g.moveTo(s * .1, -s * .1); g.lineTo(Math.cos(an) * s * m, Math.sin(an) * s * m); }); g.stroke();
      for (let j = 0; j < q.pts.length; j++) { const gl = Math.pow(Math.max(0, Math.sin(t * 1.4 + j * 1.7 + q.h * 9)), 8); if (gl < .05) continue; const [a1, m1] = q.pts[j], [a2, m2] = q.pts[(j + 1) % q.pts.length];
        g.strokeStyle = `rgba(255,255,255,${.9 * gl})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(Math.cos(a1) * s * m1, Math.sin(a1) * s * m1); g.lineTo(Math.cos(a2) * s * m2, Math.sin(a2) * s * m2); g.stroke(); } }
    else { g.fillStyle = "rgba(255,245,225,.3)"; ell(g, -s * .3, -s * .35, s * .3, s * .18, -.5); g.fill(); }
    g.restore(); }
}

// trabecular bone lattice (unit disk), precomputed
const LAT = (() => { const R = rng(77), pts = [], ed = [], idx = {}, sp = .17, n = 7;
  for (let gy = -n; gy <= n; gy++) for (let gx = -n; gx <= n; gx++) { const x = gx * sp + (R() - .5) * sp * .7, y = gy * sp + (R() - .5) * sp * .7; if (x * x + y * y > 1.3) { R(); continue; } idx[gx + "," + gy] = pts.length; pts.push([x, y, R() * TAU]); }
  for (let gy = -n; gy <= n; gy++) for (let gx = -n; gx <= n; gx++) { const i = idx[gx + "," + gy]; if (i === undefined) continue;
    for (const [dx, dy, pr] of [[1, 0, .8], [0, 1, .8], [1, 1, .3], [1, -1, .3]]) { const j = idx[(gx + dx) + "," + (gy + dy)]; if (j !== undefined && R() < pr) ed.push([i, j, R(), .6 + R() * .8]); } }
  return { pts, ed }; })();
function lattice(g, r, k, t) {
  g.fillStyle = rgrad(g, 0, 0, 0, r, [[0, "#4a2422"], [1, "#1c0d10"]]); g.fillRect(-r, -r, r * 2, r * 2);
  const P = LAT.pts.map(([x, y, ph]) => [(x + Math.sin(t * .6 + ph) * .006) * r, (y + Math.cos(t * .5 + ph) * .006) * r]);
  g.lineCap = "round";
  for (const pass of [0, 1]) for (const [i, j, f, wv] of LAT.ed) { const vis = clamp((f - k * .62) / .12); if (vis <= 0) continue;
    const w = r * .036 * wv * (1 - .62 * k) * (.55 + .45 * vis); g.lineWidth = w;
    g.strokeStyle = pass ? `rgba(214,200,168,${vis})` : `rgba(0,0,0,${.4 * vis})`;
    g.beginPath(); g.moveTo(P[i][0] + (pass ? 0 : 3), P[i][1] + (pass ? 0 : 4)); g.lineTo(P[j][0] + (pass ? 0 : 3), P[j][1] + (pass ? 0 : 4)); g.stroke(); }
  g.fillStyle = "rgba(255,245,225,.18)"; for (const [i, j, f] of LAT.ed) { if (f < k * .62 + .1) continue; const mx = (P[i][0] + P[j][0]) / 2, my = (P[i][1] + P[j][1]) / 2; circle(g, mx - 1, my - 2, r * .008); g.fill(); }
}
function heart(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-60, -10, -40, -60, 0, -32); g.bezierCurveTo(40, -60, 60, -10, 0, 30); g.closePath(); g.restore(); }

// warm galley table (ration scenes)
function warmTable(g, t) {
  g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#241c19"], [.55, "#130e0c"], [1, "#090706"]]); g.fillRect(-W, -H, W * 3, H * 3);
  glow(g, W / 2, H * .22, 900, "#ffb867", .2);
  const tex = cached("rationTable", 2400, 560, (s, w, h) => {
    s.fillStyle = lgrad(s, 0, 0, 0, h, [[0, "#4a3a30"], [1, "#1e1612"]]); s.fillRect(0, 0, w, h);
    const R = rng(9); for (let i = 0; i < 220; i++) { const y = R() * h; s.strokeStyle = `rgba(${R() < .5 ? "0,0,0" : "255,220,180"},${.03 + R() * .05})`; s.lineWidth = 1 + R() * 2; s.beginPath(); s.moveTo(0, y); for (let x = 0; x <= w; x += 120) s.lineTo(x, y + Math.sin(x * .004 + i) * 4); s.stroke(); }
    s.fillStyle = "rgba(255,220,180,.16)"; s.fillRect(0, 0, w, 3);
  });
  g.drawImage(tex, W / 2 - 1200, H * .56);
  g.fillStyle = rgrad(g, W / 2, H * .72, 0, 900, [[0, "rgba(255,190,120,.12)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(-W, H * .56, W * 3, H);
}
function plate(g, cx, cy, s = 1) {
  g.fillStyle = "rgba(0,0,0,.5)"; ell(g, cx + 14, cy + 30 * s, 345 * s, 92 * s); g.fill();
  g.fillStyle = lgrad(g, 0, cy - 95 * s, 0, cy + 95 * s, [[0, "#b3ab9e"], [1, "#6f695f"]]); ell(g, cx, cy, 330 * s, 95 * s); g.fill();
  g.fillStyle = lgrad(g, 0, cy - 66 * s, 0, cy + 70 * s, [[0, "#7c766b"], [1, "#9a9387"]]); ell(g, cx, cy + 5 * s, 248 * s, 66 * s); g.fill();
  g.strokeStyle = "rgba(255,244,225,.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 320 * s, 90 * s, 0, Math.PI * 1.08, Math.PI * 1.62); g.stroke();
}
function blob(g, x, y, rx, ry, c1, c2) { if (rx < 1) return; g.fillStyle = lgrad(g, 0, y - ry, 0, y + ry, [[0, c2], [1, c1]]); ell(g, x, y, rx, ry); g.fill(); g.fillStyle = "rgba(255,240,220,.18)"; ell(g, x - rx * .2, y - ry * .45, rx * .45, ry * .25); g.fill(); }
function meal(g, cx, cy, q, fresh, t) {
  blob(g, cx - 100, cy - 4, 92 * q, 36 * q, "#6e4426", "#a8703f");
  for (let i = 0; i < 6; i++) { g.fillStyle = "#4a2c18"; ell(g, cx - 130 * q + i * 18 * q, cy - 8 + (i % 2) * 10 * q, 7 * q, 4 * q); g.fill(); }
  blob(g, cx + 70, cy + 14, 78 * q, 32 * q, "#bfa877", "#e0cfa2");
  if (fresh > 0) { g.save(); g.globalAlpha = fresh; const lift = (1 - fresh) * 30;
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#4f9a3e" : "#6cbf4f"; ell(g, cx + 20 + i * 26 * q, cy - 34 * q - lift, 40 * q, 15 * q, -.4 + i * .3); g.fill(); }
    for (let i = 0; i < 3; i++) { const x = cx + 150 * q - i * 34 * q, y = cy - 6 * q - lift; g.fillStyle = "#b8321f"; ell(g, x, y, 24 * q, 10 * q); g.fill(); g.fillStyle = "#e0553a"; ell(g, x, y, 19 * q, 7.5 * q); g.fill(); g.fillStyle = "rgba(255,220,150,.7)"; for (let k = 0; k < 3; k++) { ell(g, x - 8 * q + k * 8 * q, y, 2.2 * q, 1.4 * q); g.fill(); } }
    g.restore(); }
}

// ---------------------------------------------------------------- the scenes
export const INFO = {
  chapter: {
    grade: { bloom: .9, vig: .8, con: 1.1 },
    draw(S, sh) {
      const { t, p } = S, dur = S.dur, info = sh.style === "info", acc = info ? "#ff7a4a" : GOLD;
      S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.06 } }, p, E.io2);
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 31, 1400, W * 1.6, H * 1.6, .75); });
      if (info) S.layer(4, g => { infoBg(g, t); g.fillStyle = "rgba(2,4,10,.35)"; g.fillRect(-W, -H, W * 3, H * 3); debrisRings(g, t, acc); });
      else {
        S.layer(16, g => { glow(g, W * .8, H * .27, 240, "#4da3ff", .16); drawPlanet(g, S.planets, W * .8, H * .27, 56, { rot: 3.1 + t * .03, tilt: .35, sun: [-.9, .1, .45], lights: 1, cloudRot: t * .01 }); });
        S.layer(5, g => { drawPlanet(g, S.planets, W * .5, H * 1.75, 1020, { moon: true, rot: 1.2 + t * .004, tilt: .15, sun: [-.8, .45, .4] }); glow(g, W * .5, H * .86, 900, "#9fb8e0", .08); });
      }
      S.screen(g => {
        const a = sstep(0, .5, t) * (1 - sstep(dur - .45, dur, t)); if (a <= 0) return;
        const m = /DAY ([\d,]+)/.exec((sh.big || "") + " " + (sh.sub || "")), day = m ? +m[1].replace(/,/g, "") : 0, timeSub = /\d\d:\d\d/.test(sh.sub || "");
        const rk = timeSub ? 1 : E.out3(inv(.15, clamp(dur * .5, 1.1, 3.0), t)), cur = Math.round(lerp(PREV_DAY[day] ?? day, day, rk));
        const k = E.out5(inv(0, 1.3, t)), cy = H * .47;
        let big = sh.big || ""; if (/^DAY \d/.test(big)) big = "DAY " + cur.toLocaleString("en-US");
        // kicker line with rules
        const sub = /^DAY [\d,]+$/.test(sh.sub || "") ? "DAY " + cur.toLocaleString("en-US") : (sh.sub || ""), mono = /^DAY |\d\d:\d\d/.test(sub);
        const sz = mono ? 40 : 30, tw = measure(g, sub, sz, 700, mono ? 6 : 12, mono ? F.mono : F.display), ky = cy - 152;
        text(g, sub, W / 2, ky, { font: mono ? F.mono : F.display, size: sz, w: 700, track: mono ? 6 : 12 + 6 * (1 - k), col: mono ? acc : "rgba(238,244,255,.85)", a, glow: mono ? rgba(acc, .4) : null });
        g.save(); g.globalAlpha = a; g.fillStyle = acc; const rl = 150 * k;
        g.fillRect(W / 2 - tw / 2 - 30 - rl, ky - 1, rl, 2); g.fillRect(W / 2 + tw / 2 + 30, ky - 1, rl, 2); g.restore();
        // the big word: scale settle + light sweep + anamorphic streak
        g.save(); g.translate(W / 2, cy); const s = lerp(1.08, 1, E.out3(inv(0, 1.2, t))); g.scale(s, s); g.translate(-W / 2, -cy);
        sweepText(g, big, W / 2, cy, { size: 200, w: 700, track: 10 + 26 * (1 - k), col: "#ffffff", glow: rgba(acc, .45), glowR: 50 }, inv(.45, 1.9, t), a);
        g.restore();
        const st = Math.exp(-Math.pow((t - .7) / .35, 2)); if (st > .02) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, 0, W, 0, [[0, "rgba(255,210,140,0)"], [.5, rgba(acc, .55 * st * a)], [1, "rgba(255,210,140,0)"]]); g.fillRect(0, cy - 2, W, 4); g.restore(); }
        if (day && !info) missionBar(g, cur, a * fin(t, .35, .6), acc);
      });
      S.post.letterbox = 1;
    },
  },

  weightScale: {
    grade: { bloom: .6, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "YOU WEIGH ONE SIXTH", "GRAVITY ON THE MOON");
        const drop = E.io3(inv(1.3, 2.8, t)), yp = H * .62;
        [[W * .28, "ON EARTH", "#4da3ff", 0], [W * .72, "ON THE MOON", "#d9d2c6", 1]].forEach(([x, name, col, i]) => {
          const k = fin(t, .2 + i * .45, .6); if (k <= 0) return;
          g.save(); g.globalAlpha = k; glow(g, x, 262, 150, col, .2);
          drawPlanet(g, S.planets, x, 262, 52, i ? { moon: true, rot: 2 + t * .02, tilt: .1, sun: [-.7, .3, .6] } : { rot: 3 + t * .03, tilt: .35, sun: [-.7, .3, .6], cloudRot: t * .01 }); g.restore();
          text(g, name, x, 350, { size: 32, w: 700, track: 8, col: INK, a: k });
          // platform scale
          g.save(); g.globalAlpha = k; g.fillStyle = "rgba(0,0,0,.35)"; ell(g, x, yp + 44, 165, 22); g.fill();
          g.fillStyle = lgrad(g, 0, yp, 0, yp + 34, [[0, "#2c3d62"], [1, "#101a2e"]]); rr(g, x - 150, yp, 300, 34, 12); g.fill();
          g.fillStyle = lgrad(g, x - 150, 0, x + 150, 0, [[0, rgba(col, 0)], [.5, rgba(col, .9)], [1, rgba(col, 0)]]); g.fillRect(x - 150, yp, 300, 3);
          glow(g, x, yp, 220, col, .12);
          const hop = i && t > 2.9, P = hop ? A.hop(t - 2.9, 0, 44) : A.idle(t, i * 3);
          person(g, { x, y: yp + 2, sc: .6, c: CREW.you, P, suit: true, visor: 1, slot: i, light: { a: -1.2, rim: col, rimA: .8, amt: .4 } });
          g.restore();
          // weight arrow
          const L = i ? lerp(150, 25, drop) : 150, ax = x + 150, ay = yp - 210, ac = i && drop > .97 ? GOLD : col;
          g.save(); g.globalAlpha = k; g.strokeStyle = ac; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax, ay + L); g.stroke();
          g.fillStyle = ac; g.beginPath(); g.moveTo(ax - 16, ay + L); g.lineTo(ax + 16, ay + L); g.lineTo(ax, ay + L + 24); g.fill(); glow(g, ax, ay + L, 50, ac, .4); g.restore();
          text(g, "WEIGHT", ax, ay - 28, { size: 22, w: 700, track: 4, col: DIM, a: k });
          // six-block meter
          const bw = 46, gap = 10, tot = 6 * bw + 5 * gap, bx0 = x - tot / 2, by = yp + 86;
          for (let b = 0; b < 6; b++) { const on = i ? (b === 0 ? 1 : 1 - sstep(1.3 + (5 - b) * .25, 1.52 + (5 - b) * .25, t)) : 1, bx = bx0 + b * (bw + gap);
            g.globalAlpha = k; g.fillStyle = "rgba(255,255,255,.07)"; rr(g, bx, by, bw, 26, 8); g.fill();
            if (on > 0) { const c2 = i && t > 2.6 ? GOLD : col; g.fillStyle = rgba(c2, .9 * on); rr(g, bx, by, bw, 26, 8); g.fill(); glow(g, bx + bw / 2, by + 13, 40, c2, .3 * on * k); }
            g.globalAlpha = 1; }
          text(g, i ? "ONE SIXTH" : "FULL WEIGHT", x, by + 64, { size: 26, w: 700, track: 6, col: i ? GOLD : INK, a: k * (i ? fin(t, 2.6, .5) : 1) });
        });
        flow(g, W * .28 + 175, yp + 17, W * .72 - 175, yp + 17, E.io2(inv(.9, 1.6, t)), t, GOLD);
        const fk = pop(t, 2.6, .7);
        if (fk > 0) { g.save(); g.translate(W / 2, H * .38); g.scale(fk, fk); glow(g, 0, 0, 280, GOLD, .2);
          text(g, "1", 0, -80, { size: 130, w: 700, col: GOLD, glow: rgba(GOLD, .55), glowR: 30 }); g.fillStyle = GOLD; rr(g, -70, -6, 140, 11, 5); g.fill();
          text(g, "6", 0, 84, { size: 130, w: 700, col: GOLD, glow: rgba(GOLD, .55), glowR: 30 }); g.restore(); }
      });
    },
  },

  radiationCut: {
    grade: { bloom: .7, vig: .65 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "RADIATION FROM THE SUN", "WHAT HITS THE MOON");
        const gy = H * .78, xa = W * .1, xb = W * .9, top = 250;
        const surf = x => { const u = (x - xa) / (xb - xa); return u <= 0 || u >= 1 ? gy : gy - top * E.sine(clamp(u / .2)) * E.sine(clamp((1 - u) / .2)); };
        glow(g, W * .87, H * .2, 420, "#ffd9a0", .25); glow(g, W * .87, H * .2, 120, "#fff0d0", .7); circle(g, W * .87, H * .2, 26); g.fillStyle = "#fffbf0"; g.fill();
        // ground + mound, cut open
        g.beginPath(); g.moveTo(-W, gy); for (let x = -40; x <= W + 40; x += 16) g.lineTo(x, surf(x)); g.lineTo(W * 2, gy); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.closePath();
        g.save(); g.fillStyle = lgrad(g, 0, gy - top, 0, H, [[0, "#857e74"], [.4, "#55504a"], [1, "#232120"]]); g.fill(); g.clip();
        const tex = cached("radTex", W, 600, (s, w, h) => { const R = rng(4); for (let i = 0; i < 5200; i++) { s.fillStyle = R() < .5 ? "rgba(0,0,0,.22)" : "rgba(255,240,220,.10)"; s.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
          for (let i = 0; i < 9; i++) { s.strokeStyle = "rgba(0,0,0,.12)"; s.lineWidth = 3; s.beginPath(); for (let x = 0; x <= w; x += 40) s.lineTo(x, 40 + i * 60 + Math.sin(x * .01 + i) * 8); s.stroke(); } });
        g.drawImage(tex, 0, gy - top - 20); g.restore();
        g.strokeStyle = "rgba(255,240,215,.55)"; g.lineWidth = 3; g.beginPath(); for (let x = -40; x <= W + 40; x += 16) x < -30 ? g.moveTo(x, surf(x)) : g.lineTo(x, surf(x)); g.stroke();
        // four modules
        const xs = [W * .32, W * .44, W * .56, W * .68], cw = 200, ch = 118;
        g.fillStyle = "#5b6068"; for (let i = 0; i < 3; i++) g.fillRect(xs[i] + cw / 2 - 6, gy - 70, xs[i + 1] - xs[i] - cw + 12, 34);
        xs.forEach((cx, i) => { const x0 = cx - cw / 2, y0 = gy - 8 - ch;
          g.fillStyle = "rgba(0,0,0,.35)"; rr(g, x0 - 9, y0 - 9, cw + 18, ch + 18, 68); g.fill();
          g.fillStyle = lgrad(g, 0, y0, 0, y0 + ch, [[0, "#c2c8d1"], [1, "#6f7784"]]); rr(g, x0, y0, cw, ch, 59); g.fill();
          g.fillStyle = lgrad(g, 0, y0 + 12, 0, y0 + ch - 12, [[0, "#3c2e2c"], [1, "#1a1620"]]); rr(g, x0 + 12, y0 + 12, cw - 24, ch - 24, 47); g.fill();
          g.fillStyle = "#ffe2b0"; rr(g, cx - 30, y0 + 17, 60, 5, 2); g.fill(); glow(g, cx, y0 + ch * .45, 120, "#ffb867", .32);
        });
        person(g, { x: xs[1] - 20, y: gy - 22, sc: .25, c: CREW.you, P: A.idle(t), slot: 3, shadow: false, light: { a: -1.4, rim: "#ffd9a0", rimA: .7, cel: 0 } });
        person(g, { x: xs[2] + 30, y: gy - 22, sc: .25, c: CREW.doc, P: A.idle(t, 2), face: -1, slot: 4, shadow: false, light: { a: -1.4, rim: "#ffd9a0", rimA: .7, cel: 0 } });
        // 2 m of dust
        const dk = fin(t, 3.2, .7), dx = xs[3] + 40, yA = gy - 8 - ch - 6, yB = surf(dx) + 4;
        if (dk > 0) { g.save(); g.globalAlpha = dk; g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(dx, yA); g.lineTo(dx, lerp(yA, yB, E.out3(dk))); g.moveTo(dx - 14, yA); g.lineTo(dx + 14, yA); g.moveTo(dx - 14, yB); g.lineTo(dx + 14, yB); g.stroke(); g.restore();
          text(g, "2 m", dx + 30, (yA + yB) / 2 - 14, { size: 44, w: 700, align: "left", col: GOLD, a: dk, glow: "rgba(0,0,0,.7)", glowR: 10 });
          text(g, "OF MOON DUST", dx + 32, (yA + yB) / 2 + 24, { size: 22, w: 700, align: "left", track: 3, col: INK, a: dk, glow: "rgba(0,0,0,.7)", glowR: 10 }); }
        // radiation: streaks from the sun stop in the top layer of dust
        const sk = fin(t, 5.0, .8), ddx = -.5, ddy = .866, R = rng(8);
        for (let i = 0; i < 110; i++) { const sp = .55 + R() * .5, ph0 = R(), lane = R(), pen = 4 + R() * 26, hue = R();
          const sx = lerp(W * .15, W * 1.45, lane), sy = -60; let s = 0;
          for (; s < 2600; s += 22) { const x = sx + ddx * s, y = sy + ddy * s; if (y >= surf(x) + pen) break; }
          const tr = ((t * sp * .45 + ph0) % 1) * 1.6, d = Math.min(tr, 1) * s, x = sx + ddx * d, y = sy + ddy * d, a = tr < 1 ? fin(t, .1, .6) : clamp(1 - (tr - 1) / .6);
          if (a <= 0) continue;
          g.strokeStyle = `rgba(255,${Math.round(140 + hue * 90)},90,${a * .85})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - ddx * 60, y - ddy * 60); g.lineTo(x, y); g.stroke();
          if (tr >= 1) glow(g, x, y, 24 + sk * 10, sk > .5 ? GOLD : "#ff8a5a", a * (.5 + .3 * sk)); }
        if (sk > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = rgba(GOLD, .5 * sk); g.lineWidth = 14; g.beginPath(); for (let x = xa; x <= xb; x += 16) x === xa ? g.moveTo(x, surf(x)) : g.lineTo(x, surf(x)); g.stroke();
          g.strokeStyle = rgba("#fff3d0", .8 * sk); g.lineWidth = 3; g.stroke(); g.restore(); }
        chip(g, "NO AIR", W * .33, H * .3, RED, fin(t, .5, .5));
        chip(g, "NO MAGNETIC FIELD", W * .55, H * .3, RED, fin(t, 1.7, .5));
        const kk = pop(t, 5.0, .7);
        if (kk > 0) { g.save(); g.translate(W / 2, H * .43); g.scale(kk, kk); glow(g, 0, 0, 380, "#000000", .5, "source-over");
          text(g, "THE DUST IS YOUR SHIELD", 0, 0, { size: 64, w: 700, track: 4, col: GOLD, glow: rgba(GOLD, .5), glowR: 26 }); g.restore(); }
      });
    },
  },

  iceProcess: {
    grade: { bloom: .8, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t);
        if (sh.mode === "buckets") {
          head(g, t, "NOT MUCH ICE DOWN THERE", "A FEW PER CENT OF THE SOIL, AT BEST");
          // soil core sample
          const ck = fin(t, .3, .6); glassCard(g, 140, 236, 340, 560, 30, "#c9b79a", ck);
          text(g, "THE SOIL", 310, 280, { size: 26, w: 700, track: 6, col: INK, a: ck });
          if (ck > 0) { g.save(); g.globalAlpha = ck; const cx0 = 200, cy0 = 320, cwid = 140, chh = 390, fillK = E.out3(inv(.6, 2.2, t));
            g.fillStyle = "rgba(255,255,255,.06)"; rr(g, cx0, cy0, cwid, chh, 22); g.fill();
            g.save(); rr(g, cx0, cy0 + chh * (1 - fillK), cwid, chh * fillK, 22); g.clip();
            g.fillStyle = lgrad(g, 0, cy0, 0, cy0 + chh, [[0, "#8f877c"], [1, "#4a443e"]]); g.fillRect(cx0, cy0, cwid, chh);
            const R = rng(21); for (let i = 0; i < 160; i++) { g.fillStyle = R() < .5 ? "rgba(0,0,0,.25)" : "rgba(255,240,220,.12)"; g.fillRect(cx0 + R() * cwid, cy0 + R() * chh, 3, 3); }
            for (let i = 0; i < 7; i++) { const x = cx0 + 14 + R() * (cwid - 28), y = cy0 + 20 + R() * (chh - 40), tw = .4 + .6 * Math.max(0, Math.sin(t * 2.5 + i * 2)); g.fillStyle = `rgba(200,245,255,${tw})`; g.fillRect(x, y, 5, 5); glow(g, x + 2, y + 2, 16, CYAN, .4 * tw); }
            g.restore();
            g.strokeStyle = "rgba(200,220,255,.4)"; g.lineWidth = 2; rr(g, cx0, cy0, cwid, chh, 22); g.stroke();
            // stacked gauge: a sliver of ice
            const gx = 392, gh = chh, ice = .04 * fin(t, 2.6, .6);
            g.fillStyle = "rgba(255,255,255,.08)"; rr(g, gx, cy0, 30, gh, 15); g.fill();
            g.fillStyle = rgba("#9a8f80", .8); rr(g, gx, cy0 + gh * (1 - fillK), 30, gh * fillK, 15); g.fill();
            if (ice > 0) { g.fillStyle = CYAN; rr(g, gx, cy0 + gh - gh * ice - 6, 30, gh * ice + 6, 8); g.fill(); glow(g, gx + 15, cy0 + gh - 10, 50, CYAN, .6); }
            g.restore(); }
          chip(g, "ICE · A FEW %", 310, 754, CYAN, fin(t, 2.7, .5), { size: 24 });
          // 20 buckets of dirt
          let n = 0; for (let i = 0; i < 20; i++) { const k = pop(t, 3.4 + i * .1, .45); if (k > 0) n++; bucket(g, 680 + (i % 5) * 118, 440 + Math.floor(i / 5) * 106, .95 * k, false, t, clamp(k * 2)); }
          const nk = fin(t, 3.3, .4);
          text(g, String(n), 916, 286, { font: F.mono, size: 76, w: 700, col: "#fff", a: nk, glow: rgba(CYAN, .4) });
          text(g, "BUCKETS OF FROZEN DIRT", 916, 342, { size: 24, w: 700, track: 4, col: DIM, a: nk });
          flow(g, 1250, 590, 1430, 590, E.io2(inv(5.5, 6.1, t)), t, GOLD);
          const wk = pop(t, 6.0, .6);
          if (wk > 0) { glow(g, 1610, 600, 260, BLUE, .35 * clamp(wk)); bucket(g, 1610, 610, 1.9 * wk, true, t, clamp(wk)); }
          text(g, "1", 1610, 286, { font: F.mono, size: 76, w: 700, col: BLUE, a: clamp(wk), glow: rgba(BLUE, .6) });
          text(g, "BUCKET OF WATER", 1610, 342, { size: 24, w: 700, track: 4, col: DIM, a: clamp(wk) });
          return;
        }
        head(g, t, "ICE  →  WATER  →  AIR", "WHAT THE BASE DOES WITH MOON DIRT");
        const at = [.2, 1.0, 2.0, 5.0], xs = [300, 740, 1180, 1620], cy = H * .48;
        const st = [["FROZEN SOIL", "SCRAPED UP BY A ROVER", "#c9b79a", iconSoil], ["BAKE IT", "CATCH THE VAPOUR", "#ff8a3d", iconBake], ["WATER", "SPLIT WITH ELECTRICITY", BLUE, iconWater], ["OXYGEN", "TO BREATHE", GREEN, iconO2]];
        for (let i = 0; i < 3; i++) flow(g, xs[i] + 162, cy, xs[i + 1] - 162, cy, E.io2(inv(i === 2 ? 3.6 : at[i + 1] - .4, i === 2 ? 4.9 : at[i + 1], t)), t, i === 2 ? "#ffe066" : GOLD);
        st.forEach(([ti, su, col, ic], i) => { const act = i === 3 ? fin(t, at[3], .3) : fin(t, at[i], .3) * (1 - fin(t, at[i + 1], .3)); stepCard(g, xs[i], cy, pop(t, at[i], .6), i + 1, ti, su, col, act, ic, t); });
        // electricity bolt on the last arrow
        const bk = fin(t, 3.5, .3); if (bk > 0) { const bx = (xs[2] + xs[3]) / 2, by = cy - 52, fl = t < 5 ? .6 + .4 * Math.abs(Math.sin(t * 17)) : 1;
          g.save(); g.globalAlpha = bk * fl; g.fillStyle = "#ffe066"; poly(g, [[bx + 6, by - 34], [bx - 16, by + 4], [bx - 2, by + 4], [bx - 8, by + 34], [bx + 16, by - 6], [bx + 2, by - 6]]); g.fill(); glow(g, bx, by, 70, "#ffe066", .6); g.restore(); }
      });
    },
  },

  waterLoop: {
    grade: { bloom: .8, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "NOTHING IS WASTED", "THE WATER LOOP");
        const cx = W / 2, cy = H * .55, R = 230;
        const prog = [[1.0, 2.4], [3.3, 5.1], [5.2, 6.2], [6.2, 6.9]].reduce((s, [a, b]) => s + E.io2(inv(a, b, t)) * .25, 0);
        g.strokeStyle = "rgba(77,184,255,.14)"; g.lineWidth = 16; circle(g, cx, cy, R); g.stroke();
        if (prog > 0) { g.lineCap = "round"; g.strokeStyle = rgba(BLUE, .25); g.lineWidth = 34; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * prog); g.stroke();
          g.strokeStyle = BLUE; g.lineWidth = 14; g.stroke(); g.lineCap = "butt"; }
        for (let j = 0; j < 18; j++) { const u = (j / 18 + t * .05) % 1; if (u > prog) continue; const an = -Math.PI / 2 + u * TAU; droplet(g, cx + Math.cos(an) * R, cy + Math.sin(an) * R, 7, 1, "#ffffff", "#7fd8ff"); }
        // centre: the drop that keeps going round
        const ck = pop(t, .3, .8);
        if (ck > 0) { g.save(); g.translate(cx, cy); g.scale(ck, ck); glow(g, 0, 0, 200, BLUE, .3);
          g.strokeStyle = rgba(CYAN, .55); g.lineWidth = 4; for (let k = 0; k < 2; k++) { const a0 = t * .8 + k * Math.PI; g.beginPath(); g.arc(0, 0, 118, a0, a0 + 2.3); g.stroke();
            const ax = Math.cos(a0 + 2.3) * 118, ay = Math.sin(a0 + 2.3) * 118, d = a0 + 2.3 + Math.PI / 2; g.fillStyle = rgba(CYAN, .7); g.beginPath(); g.moveTo(ax + Math.cos(d) * 14, ay + Math.sin(d) * 14); g.lineTo(ax + Math.cos(d + 2.4) * 12, ay + Math.sin(d + 2.4) * 12); g.lineTo(ax + Math.cos(d - 2.4) * 12, ay + Math.sin(d - 2.4) * 12); g.fill(); }
          droplet(g, 0, -4 + Math.sin(t * 1.5) * 5, 58, 1); g.restore(); }
        nodeCard(g, cx, cy - R, pop(t, .5, .6), "YOU", "DRINK, BREATHE, SWEAT", CYAN, icons.you);
        nodeCard(g, cx + R + 40, cy, pop(t, 2.2, .6), "SWEAT IN THE AIR", "CAUGHT AND CLEANED", CYAN, icons.sweat);
        nodeCard(g, cx, cy + R, pop(t, 5.0, .6), "URINE", "DISTILLED", GOLD, icons.flask);
        nodeCard(g, cx - R - 40, cy, pop(t, 6.0, .6), "DRINKING WATER", "BACK TO YOU", BLUE, icons.glass);
      });
    },
  },

  dustMacro: {
    grade: { bloom: .5, vig: .7, con: 1.15 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "MOON DUST, MAGNIFIED", "UNDER A MICROSCOPE");
        const L = [W * .29, H * .5, 215], Rr = [W * .69, H * .5, 240];
        lens(g, L[0], L[1], L[2], fin(t, .5, .7), "#e4c995", (g2, r) => drawGrains(g2, r, SAND, false, t, 1 + .1 * p), t);
        lens(g, Rr[0], Rr[1], Rr[2], fin(t, 1.8, .7), RED, (g2, r) => drawGrains(g2, r, SHARDS, true, t, 1 + .22 * E.io2(p)), t);
        text(g, "VS", W * .49, H * .5, { size: 34, w: 700, track: 6, col: "rgba(220,232,250,.5)", a: fin(t, 2.2, .5) });
        text(g, "SAND ON EARTH", L[0], L[1] + L[2] + 66, { size: 30, w: 700, track: 6, col: INK, a: fin(t, .8, .5) });
        text(g, "ROUNDED BY WIND AND WATER", L[0], L[1] + L[2] + 104, { size: 22, w: 600, track: 3, col: "#e4c995", a: fin(t, 2.6, .5) });
        text(g, "MOON DUST", Rr[0], Rr[1] + Rr[2] + 50, { size: 30, w: 700, track: 6, col: INK, a: fin(t, 2.0, .5) });
        text(g, "NEVER TOUCHED BY WIND OR WATER", Rr[0], Rr[1] + Rr[2] + 88, { size: 22, w: 600, track: 3, col: "#ffb3a8", a: fin(t, 3.0, .5) });
        chip(g, "SHARP · LIKE CRUSHED GLASS", Rr[0], Rr[1] - Rr[2] - 30, RED, pop(t, 5.6, .6), { size: 28 });
      });
    },
  },

  speedBars: {
    grade: { bloom: .7, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t);
        if (sh.mode === "paint") {
          head(g, t, "SIZE DOESN'T MATTER", "AT THAT SPEED");
          const cx = W * .63, cy = H * .55, hit = 4.8, ix = cx + 40, iy = cy + 10;
          // shuttle nose: white quilted blanket over black heat tiles, soft-masked into the stage
          const nose = cached("shuttleNose", 1300, 860, (s2, w, h) => {
            s2.fillStyle = lgrad(s2, 0, 0, 0, h, [[0, "#6d737d"], [.25, "#a3a9b2"], [1, "#7d848f"]]); s2.fillRect(0, 0, w, h);
            s2.strokeStyle = "rgba(0,0,0,.13)"; s2.lineWidth = 2; for (let x = 0; x <= w; x += 54) { s2.beginPath(); s2.moveTo(x, 0); s2.lineTo(x, h); s2.stroke(); } for (let y = 0; y <= h; y += 54) { s2.beginPath(); s2.moveTo(0, y); s2.lineTo(w, y); s2.stroke(); }
            s2.save(); s2.beginPath(); s2.moveTo(0, 300); s2.quadraticCurveTo(w / 2, 150, w, 300); s2.lineTo(w, h); s2.lineTo(0, h); s2.closePath(); s2.clip();
            s2.fillStyle = "#15171c"; s2.fillRect(0, 0, w, h); const R = rng(17);
            for (let y = 140, row = 0; y < h; y += 58, row++) for (let x = -60 + (row % 2) * 29; x < w; x += 58) { s2.fillStyle = `rgb(${22 + R() * 10},${24 + R() * 10},${30 + R() * 10})`; s2.fillRect(x + 2, y + 2, 54, 54); }
            s2.restore();
            s2.strokeStyle = "rgba(255,255,255,.35)"; s2.lineWidth = 3; s2.beginPath(); s2.moveTo(0, 300); s2.quadraticCurveTo(w / 2, 150, w, 300); s2.stroke();
            s2.globalCompositeOperation = "destination-in"; s2.setTransform(1, 0, 0, .68, 0, h * .16);
            s2.fillStyle = rgrad(s2, w / 2, h / 2 / .68 * .68 + 60, 0, w / 2, [[0, "#000"], [.55, "#000"], [1, "rgba(0,0,0,0)"]]); s2.fillRect(0, -h * 2, w, h * 5);
            s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = "source-over"; });
          g.drawImage(nose, cx - 650, cy - 430);
          g.fillStyle = rgrad(g, cx, cy - 60, 100, 700, [[0, "rgba(255,240,215,.06)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(cx - 650, cy - 430, 1300, 860);
          const pane = [[cx - 270, cy - 190], [cx + 270, cy - 190], [cx + 320, cy + 200], [cx - 320, cy + 200]];
          g.fillStyle = "#6f7682"; poly(g, pane.map(([x, y]) => [x + Math.sign(x - cx) * 34, y + Math.sign(y - cy) * 30])); g.fill();
          g.strokeStyle = "#a3aab6"; g.lineWidth = 3; g.stroke();
          g.fillStyle = lgrad(g, 0, cy - 190, 0, cy + 200, [[0, "#0d1a33"], [.6, "#08101f"], [1, "#02050c"]]); poly(g, pane); g.fill();
          g.save(); poly(g, pane); g.clip();
          g.strokeStyle = "rgba(77,163,255,.35)"; g.lineWidth = 40; g.beginPath(); g.arc(cx - 120, cy + 900, 980, -2.1, -1.2); g.stroke();
          g.fillStyle = lgrad(g, cx - 300, cy - 200, cx + 100, cy + 200, [[0, "rgba(255,255,255,0)"], [.45, "rgba(200,225,255,.10)"], [.55, "rgba(200,225,255,0)"]]); g.fillRect(cx - 340, cy - 200, 680, 400);
          const R = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${R() * .6})`; g.fillRect(cx - 300 + R() * 600, cy - 180 + R() * 220, 2, 2); }
          if (t > hit) { const c = E.out3(inv(hit, hit + .9, t)), RC = rng(5);
            g.strokeStyle = "rgba(235,245,255,.85)"; g.lineWidth = 2;
            for (let i = 0; i < 18; i++) { const a0 = i / 18 * TAU + RC() * .3, l = (50 + RC() * 150) * c; g.beginPath(); g.moveTo(ix, iy); let x = ix, y = iy; for (let s2 = 1; s2 <= 4; s2++) { const a = a0 + (RC() - .5) * .5; x = ix + Math.cos(a) * l * s2 / 4; y = iy + Math.sin(a) * l * s2 / 4; g.lineTo(x, y); } g.stroke(); }
            g.strokeStyle = "rgba(235,245,255,.5)"; circle(g, ix, iy, 24 * c); g.stroke(); circle(g, ix, iy, 52 * c); g.stroke();
            g.fillStyle = "rgba(220,235,255,.7)"; circle(g, ix, iy, 8); g.fill();
            glow(g, ix, iy, 220, "#ffffff", (1 - c) * .9); glow(g, ix, iy, 60, CYAN, .3 + .15 * Math.sin(t * 3)); }
          g.restore();
          g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 2; poly(g, pane); g.stroke();
          // the fleck
          const fk = inv(1.0, hit, t), fx = lerp(-60, ix, fk), fy = lerp(H * .3, iy, fk);
          if (t > 1.0 && t < hit) { g.strokeStyle = lgrad(g, fx - 240, fy - 60, fx, fy, [[0, "rgba(255,240,210,0)"], [1, "rgba(255,240,210,.9)"]]); g.lineWidth = 3; g.beginPath(); g.moveTo(fx - 240, fy - 240 * (iy - H * .3) / (ix + 60)); g.lineTo(fx, fy); g.stroke(); circle(g, fx, fy, 4); g.fillStyle = "#fff"; g.fill(); glow(g, fx, fy, 40, "#fff2d0", .8); }
          // magnified inset of the fleck
          const ik = fin(t, 1.6, .6), mx = W * .2, my = H * .6;
          if (ik > 0) { if (t < hit) { g.save(); g.globalAlpha = ik * .7; g.strokeStyle = GOLD; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(mx + 130, my - 30); g.lineTo(fx, fy); g.stroke(); g.setLineDash([]); g.restore(); }
            lens(g, mx, my, 120, ik, GOLD, (g2, r) => { g2.save(); g2.rotate(t * .3); g2.fillStyle = lgrad(g2, -50, -40, 50, 40, [[0, "#e6e9ee"], [1, "#8d949e"]]); poly(g2, [[-60, -20], [-30, -48], [20, -40], [58, -8], [40, 36], [-10, 44], [-50, 22]]); g2.fill();
              g2.strokeStyle = "rgba(60,70,90,.5)"; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(-30, -10); g2.lineTo(20, 8); g2.moveTo(-10, 30); g2.lineTo(30, -20); g2.stroke(); g2.restore(); }, t);
            text(g, "A FLECK OF PAINT", mx, my + 186, { size: 28, w: 700, track: 4, col: INK, a: ik }); }
          chip(g, "CRACKED A SPACE SHUTTLE WINDOW", cx, H * .2, CYAN, fin(t, hit + .4, .5), { size: 26 });
          return;
        }
        head(g, t, "ALMOST 8 KILOMETRES A SECOND", "HOW FAST THE FRAGMENTS MOVE");
        const x0 = 200, x1 = W - 260, bw = x1 - x0, y1 = H * .42, y2 = H * .64, dk = E.out3(inv(.4, 2.4, t)), bk = E.out3(inv(3.2, 4.0, t)) * .1;
        const lane = (y, k, col, lab, a, val) => {
          text(g, lab, x0, y - 54, { size: 30, w: 700, track: 4, align: "left", col: INK, a });
          if (val) text(g, val, x1, y - 54, { font: F.mono, size: 40, w: 700, align: "right", col, a, glow: rgba(col, .4) });
          g.globalAlpha = a; g.fillStyle = "rgba(255,255,255,.06)"; rr(g, x0, y - 18, bw, 36, 18); g.fill();
          if (k > 0) { g.fillStyle = lgrad(g, x0, 0, x0 + bw, 0, [[0, rgba(col, .5)], [1, col]]); rr(g, x0, y - 18, Math.max(36, bw * k), 36, 18); g.fill(); glow(g, x0 + bw * k, y, 70, col, .5); }
          g.globalAlpha = 1; };
        const dv = lerp(0, 7.8, dk);
        lane(y1, dk, RED, "SPACE DEBRIS", fin(t, .2, .5), t < 2.5 ? dv.toFixed(1) + " KM/S" : "≈ 8 KM/S");
        lane(y2, bk, "#cfd6df", "RIFLE BULLET", fin(t, 3.0, .5), null);
        // ten bullet-lengths fit in the debris bar
        for (let i = 1; i < 10; i++) { const a = fin(t, 4.2 + i * .1, .2); if (a <= 0) continue; const x = x0 + bw * i / 10; g.fillStyle = `rgba(10,16,30,${.8 * a})`; g.fillRect(x - 2, y1 - 18, 4, 36); }
        for (let i = 0; i < 10; i++) { const a = fin(t, 4.1 + i * .1, .2) * (1 - fin(t, 4.4 + i * .1, .4)); if (a > 0) glow(g, x0 + bw * (i + .5) / 10, y1, 90, "#ffffff", .35 * a); }
        // moving projectiles: debris ten times faster
        if (dk >= 1) { const u = (t * 1.6) % 1, x = x0 + bw * u; g.strokeStyle = lgrad(g, x - 220, 0, x, 0, [[0, "rgba(255,200,160,0)"], [1, "rgba(255,230,200,.9)"]]); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 220, y1 - 46); g.lineTo(x, y1 - 46); g.stroke(); circle(g, x, y1 - 46, 5); g.fillStyle = "#fff"; g.fill(); }
        if (t > 3.2) { const u = ((t - 3.2) * .16) % 1, x = x0 + bw * u; g.fillStyle = "#cfa35a"; rr(g, x - 26, y2 + 30, 34, 12, 6); g.fill(); g.fillStyle = "#9aa3af"; g.fillRect(x - 32, y2 + 30, 8, 12); }
        const tk = pop(t, 5.0, .6);
        if (tk > 0) { g.save(); g.translate(x1, H * .79); g.scale(tk, tk); text(g, "10×", -560, 0, { size: 96, w: 700, col: GOLD, align: "right", glow: rgba(GOLD, .5), glowR: 30 });
          text(g, "FASTER THAN", -530, -20, { size: 28, w: 700, track: 4, col: INK, align: "left" }); text(g, "A RIFLE BULLET", -530, 18, { size: 28, w: 700, track: 4, col: INK, align: "left" }); g.restore(); }
      });
    },
  },

  rationPlate: {
    grade: { bloom: .5, temp: .25, vig: .7 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        warmTable(g, t); const cx = W / 2, cy = H * .71;
        plate(g, cx, cy);
        if (sh.mode === "apple") {
          const cut = fin(t, 2.0, .5), wk = fin(t, 2.35, .4), spread = E.out3(inv(2.5, 3.5, t));
          if (wk > 0) { g.save(); g.globalAlpha = wk; g.translate(cx, cy - 4); g.scale(1, .42);
            for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + TAU / 16, off = 16 + 44 * spread, ox = Math.cos(an) * off, oy = Math.sin(an) * off, eat = E.io2(inv(3.9 + i * .4, 5.6 + i * .4, t)) * .62;
              g.save(); g.translate(ox, oy);
              if (eat > 0) { g.beginPath(); g.rect(-400, -400, 800, 800); g.arc(Math.cos(an) * 150, Math.sin(an) * 150, 30 + 120 * eat, 0, TAU); g.clip("evenodd"); }
              g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(6, 14); g.arc(6, 14, 140, an - .34, an + .34); g.closePath(); g.fill();
              g.fillStyle = rgrad(g, 0, 0, 0, 140, [[0, "#e9d9a8"], [.8, "#dcc68a"], [1, "#c9b070"]]); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 136, an - .34, an + .34); g.closePath(); g.fill();
              g.strokeStyle = "#b52a22"; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, 132, an - .33, an + .33); g.stroke();
              g.fillStyle = "#3a2214"; ell(g, Math.cos(an) * 40, Math.sin(an) * 40, 7, 12, an); g.fill();
              g.restore(); }
            g.restore(); }
          const aa = 1 - fin(t, 2.4, .35);
          if (aa > 0) { g.save(); g.globalAlpha = aa; const ax = cx, ay = cy - 78, r = 100;
            g.fillStyle = "rgba(0,0,0,.4)"; ell(g, ax + 10, cy + 8, 120, 28); g.fill();
            g.fillStyle = rgrad(g, ax - 36, ay - 40, 10, r * 1.2, [[0, "#ff6a52"], [.5, "#c62f2a"], [1, "#5a0f0c"]]); g.beginPath(); g.moveTo(ax, ay - r * .78); g.bezierCurveTo(ax + r * 1.15, ay - r * 1.2, ax + r * 1.25, ay + r * .9, ax, ay + r * .95); g.bezierCurveTo(ax - r * 1.25, ay + r * .9, ax - r * 1.15, ay - r * 1.2, ax, ay - r * .78); g.fill();
            g.fillStyle = "rgba(255,235,220,.35)"; ell(g, ax - 40, ay - 36, 18, 30, -.5); g.fill();
            g.strokeStyle = "#4a2c14"; g.lineWidth = 7; g.beginPath(); g.moveTo(ax, ay - r * .7); g.quadraticCurveTo(ax + 4, ay - r * 1.05, ax + 14, ay - r * 1.15); g.stroke();
            g.fillStyle = "#5fa83e"; ell(g, ax + 46, ay - r * 1.0, 34, 13, -.45); g.fill();
            for (let i = 0; i < 8; i++) { const k = fin(t, 1.9 + i * .06, .12) * (1 - cut * .3); if (k <= 0) continue; const an = i / 8 * Math.PI; g.strokeStyle = `rgba(255,250,235,${.8 * k})`; g.lineWidth = 3; g.beginPath(); g.moveTo(ax - Math.cos(an) * 120, ay - Math.sin(an) * 50); g.lineTo(ax + Math.cos(an) * 120, ay + Math.sin(an) * 50); g.stroke(); }
            glow(g, ax, ay, 260, "#ff8a5a", .15); g.restore(); }
          text(g, "THE LAST APPLE ON THE MOON", W / 2, H * .17, { size: 50, w: 700, track: 6, col: INK, a: fin(t, .3, .6), glow: "rgba(0,0,0,.6)", glowR: 14 });
          chip(g, "8 SLICES · 8 PEOPLE", W / 2, H * .28, GOLD, fin(t, 2.6, .5), { size: 28 });
          text(g, "eaten very, very slowly", W / 2, H * .38, { font: F.serif, size: 34, w: 400, col: "rgba(255,230,200,.8)", a: fin(t, 4.2, .8) });
          return;
        }
        if (sh.mode === "small") {
          const q = lerp(1, .55, E.io3(inv(.4, 2.4, t)));
          g.save(); g.globalAlpha = fin(t, .6, .5) * .6; g.setLineDash([10, 10]); g.strokeStyle = "rgba(255,230,200,.7)"; g.lineWidth = 2.5; ell(g, cx - 100, cy - 4, 92, 36); g.stroke(); ell(g, cx + 70, cy + 14, 78, 32); g.stroke(); g.setLineDash([]); g.restore();
          meal(g, cx, cy, q, 0, t);
          text(g, "MEALS GET SMALLER", W / 2, H * .2, { size: 56, w: 700, track: 6, col: INK, a: fin(t, .2, .5), glow: "rgba(0,0,0,.6)", glowR: 14 });
          chip(g, "EVERYONE GETS THINNER", W / 2, H * .32, GOLD, fin(t, 3.1, .5), { size: 26 });
          return;
        }
        const k = E.io3(inv(1.6, 3.4, t)), fresh = 1 - fin(t, 5.0, 1.0);
        meal(g, cx, cy, lerp(1, .8, k), fresh, t);
        text(g, "CALORIES A DAY", W / 2, H * .15, { size: 30, w: 700, track: 10, col: DIM, a: fin(t, .1, .5) });
        text(g, (Math.round(lerp(2000, 1500, k) / 10) * 10).toLocaleString("en-US"), W / 2, H * .28, { size: 170, w: 700, col: k > .02 ? GOLD : "#fff", a: fin(t, .1, .5), glow: rgba(GOLD, .4), glowR: 40 });
        chip(g, "−500", W / 2 + 300, H * .28, RED, pop(t, 3.4, .5), { size: 30, align: "left" });
        chip(g, "THE FRESH FOOD GOES FIRST", W / 2, H * .43, RED, fin(t, 4.8, .5), { size: 26 });
      });
    },
  },

  foodTriad: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "WHAT KEEPS YOU ALIVE", "ICE · WATER · AIR · FOOD");
        const at = [.1, .9, 2.5, 4.9], xs = [300, 740, 1180, 1620], cy = H * .46;
        const food = (g2, a, tt) => { const gk = E.out3(inv(5.4, 7.2, tt)), qa = 1 - fin(tt, 5.2, .4);
          if (qa > 0) text(g2, "?", 0, 0, { size: 130, w: 700, col: RED, a: a * qa, glow: rgba(RED, .5), glowR: 24 });
          if (gk > 0) { g2.fillStyle = "#5a4030"; ell(g2, 0, 70, 80, 18); g2.fill();
            g2.strokeStyle = "#6cc95a"; g2.lineWidth = 7; g2.lineCap = "round"; g2.beginPath(); g2.moveTo(0, 66); g2.quadraticCurveTo(-8, 66 - 60 * gk, 0, 66 - 110 * gk); g2.stroke();
            for (const [sd, h, d] of [[-1, 50, 0], [1, 80, .25], [-1, 100, .5]]) { const lk = clamp((gk - d) / (1 - d)); if (lk <= 0) continue; g2.save(); g2.translate(0, 66 - h * gk); g2.rotate(sd * (.9 - .2 * Math.sin(tt * 2 + h))); g2.fillStyle = sd > 0 ? "#7bd863" : "#4fae4a"; ell(g2, 0, -26 * lk, 13 * lk, 28 * lk); g2.fill(); g2.restore(); }
            glow(g2, 0, 0, 120, GREEN, .2 * gk); } };
        const st = [["ICE", "", CYAN, iconIce], ["WATER", "FROM THE ICE", BLUE, iconWater], ["AIR", "FROM THE WATER", GREEN, iconO2], ["FOOD", "HAS TO GROW", t > 5.3 ? GREEN : RED, food]];
        for (let i = 0; i < 3; i++) { const k = E.io2(inv(at[i + 1] - .45, at[i + 1], t)); flow(g, xs[i] + 154, cy, xs[i + 1] - 154, cy, k, t, i === 2 ? RED : GOLD, { dash: i === 2 }); }
        st.forEach(([ti, su, col, ic], i) => stepCard(g, xs[i], cy, pop(t, at[i], .6), 0, ti, su, col, i === 3 ? fin(t, 5.3, .4) : 0, ic, t, 280));
        const xk = pop(t, 4.6, .5); if (xk > 0) { const bx = (xs[2] + xs[3]) / 2; g.save(); g.translate(bx, cy); g.scale(xk, xk); circle(g, 0, 0, 24); g.fillStyle = "#2a0d10"; g.fill(); g.strokeStyle = RED; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(-9, -9); g.lineTo(9, 9); g.moveTo(9, -9); g.lineTo(-9, 9); g.stroke(); g.restore(); }
        const fk = pop(t, 5.5, .7);
        if (fk > 0) { g.save(); g.translate(W / 2, H * .79); g.scale(fk, fk); text(g, "FOOD HAS TO GROW", 0, 0, { size: 60, w: 700, track: 8, col: "#fff", glow: rgba(GREEN, .5), glowR: 26 }); g.restore(); }
      });
    },
  },

  apolloPlants: {
    grade: { bloom: .6, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "SEEDS IN REAL MOON SOIL", "SCIENTISTS · 2022");
        const grow = E.out3(inv(4.4, 6.6, t));
        [[W * .29, "EARTH SOIL", "#4a3426", "#6b4a34", 0], [W * .71, "APOLLO MOON SOIL", "#77726b", "#9a948b", 1]].forEach(([x, lab, s1, s2, i]) => {
          const k = fin(t, .3 + i * .4, .6); if (k <= 0) return; const y = H * .53, pw = 470, ph = 330;
          g.save(); g.globalAlpha = k;
          g.fillStyle = "rgba(0,0,0,.45)"; rr(g, x - pw / 2 + 12, y - ph / 2 + 22, pw, ph, 28); g.fill();
          g.fillStyle = lgrad(g, 0, y - ph / 2, 0, y + ph / 2, [[0, "#6d7685"], [1, "#3d4552"]]); rr(g, x - pw / 2, y - ph / 2, pw, ph, 28); g.fill();
          g.strokeStyle = "rgba(220,230,245,.35)"; g.lineWidth = 2; g.stroke();
          for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const wx = x - 156 + c * 104, wy = y - 104 + r * 104, j = r * 4 + c;
            g.fillStyle = "#262c36"; circle(g, wx, wy, 43); g.fill(); g.fillStyle = rgrad(g, wx - 8, wy - 8, 2, 38, [[0, s2], [1, s1]]); circle(g, wx, wy, 37); g.fill();
            const sk = inv(.7 + j * .07, 1.1 + j * .07, t); if (sk > 0 && sk < 1) { g.fillStyle = "#d9b870"; ell(g, wx, wy - (1 - E.in2(sk)) * 140, 5, 7); g.fill(); } else if (sk >= 1 && grow < .05) { g.fillStyle = "#c9a860"; ell(g, wx, wy, 5, 4); g.fill(); }
            const gr = grow * (i ? .42 + .06 * Math.sin(j * 2.3) : .95 + .08 * Math.sin(j * 1.7)); if (gr <= .01) continue;
            for (let l = 0; l < 7; l++) { const an = l / 7 * TAU + j + Math.sin(t * .8 + l) * .05, L = 40 * gr;
              g.fillStyle = i ? (l % 2 ? "#9a8a5a" : "#7d5a8a") : (l % 2 ? "#5fbf5a" : "#3f9a44"); ell(g, wx + Math.cos(an) * L * .55, wy + Math.sin(an) * L * .55, L * .55, L * (i ? .2 : .28), an); g.fill(); }
            g.fillStyle = i ? "#b0a060" : "#8fe07a"; circle(g, wx, wy, 5 * gr); g.fill(); }
          g.restore();
          text(g, lab, x, y + ph / 2 + 50, { size: 30, w: 700, track: 5, col: i ? "#e9dcc4" : "#b8f0b0", a: k });
        });
        // Apollo badge on the Moon-soil plate
        const ak = pop(t, 3.2, .6); if (ak > 0) { const bx = W * .71 + 250, by = H * .53 - 180; g.save(); g.translate(bx, by); g.scale(ak, ak);
          circle(g, 0, 0, 52); g.fillStyle = "#0e1a36"; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 4; g.stroke();
          g.fillStyle = "#d9d2c6"; circle(g, -6, 10, 26); g.fill(); g.fillStyle = "#0e1a36"; circle(g, 6, 2, 24); g.fill(); text(g, "APOLLO", 0, -26, { size: 18, w: 700, track: 2, col: GOLD }); g.restore();
          chip(g, "BROUGHT BACK BY APOLLO", bx - 30, by - 84, GOLD, fin(t, 3.3, .5), { size: 22, align: "right" }); }
        chip(g, "SMALL AND STRESSED", W * .71, H * .53 + 260, RED, pop(t, 6.3, .6), { size: 26 });
        chip(g, "THE PLANTS GREW", W * .29, H * .53 + 260, GREEN, fin(t, 5.4, .5), { size: 26 });
      });
    },
  },

  hydroponics: {
    grade: { bloom: .7, vig: .6, temp: .1 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "GROW IT IN WATER", "NOT IN MOON DUST");
        // the dust option, crossed out
        const ak = fin(t, .6, .6); glassCard(g, 140, 230, 370, 300, 30, RED, ak);
        if (ak > 0) { text(g, "MOON DUST", 325, 272, { size: 26, w: 700, track: 6, col: INK, a: ak });
          g.save(); g.globalAlpha = ak; g.fillStyle = lgrad(g, 260, 0, 390, 0, [[0, "#5b6170"], [1, "#3b414e"]]); g.beginPath(); g.moveTo(250, 380); g.lineTo(400, 380); g.lineTo(385, 480); g.lineTo(265, 480); g.closePath(); g.fill();
          g.fillStyle = "#8d877e"; ell(g, 325, 380, 75, 14); g.fill();
          g.strokeStyle = "#a8a050"; g.lineWidth = 4; g.beginPath(); g.moveTo(325, 378); g.quadraticCurveTo(320, 350, 338, 336); g.stroke(); g.fillStyle = "#9a9a4a"; ell(g, 346, 340, 12, 5, .7); g.fill();
          const xk = E.out3(inv(2.2, 2.8, t)); if (xk > 0) { g.strokeStyle = RED; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.moveTo(200, 300); g.lineTo(lerp(200, 450, xk), lerp(300, 500, xk)); g.moveTo(450, 300); g.lineTo(lerp(450, 200, xk), lerp(300, 500, xk)); g.stroke(); glow(g, 325, 400, 160, RED, .25 * xk); }
          g.restore(); }
        // recycled waste feeding the tank
        const wk = fin(t, 5.0, .6); glassCard(g, 140, 600, 370, 220, 30, GOLD, wk);
        if (wk > 0) { g.save(); g.globalAlpha = wk; g.fillStyle = "#3a4356"; rr(g, 190, 660, 90, 130, 18); g.fill(); g.fillStyle = lgrad(g, 0, 700, 0, 790, [[0, "#d9b048"], [1, "#8a6a1c"]]); rr(g, 196, 700 + Math.sin(t * 2) * 3, 78, 86, 14); g.fill(); g.restore();
          text(g, "RECYCLED WASTE", 300, 690, { size: 24, w: 700, track: 3, col: INK, a: wk, align: "left" }); text(g, "FEEDS THE PLANTS", 300, 728, { size: 22, w: 600, track: 2, col: GOLD, a: wk, align: "left" }); }
        const tx0 = 720, tx1 = 1700, ty = H * .58, tb = H * .8;
        const pk = E.io2(inv(5.2, 5.9, t)); if (pk > 0) { g.save(); g.strokeStyle = "#5b6475"; g.lineWidth = 14; g.lineCap = "round"; g.beginPath(); g.moveTo(510, 760); g.lineTo(lerp(510, tx0 + 20, pk), 760); g.stroke();
          if (pk >= 1) for (let j = 0; j < 6; j++) { const u = (t * .6 + j / 6) % 1; circle(g, lerp(520, tx0 + 10, u), 760, 5); g.fillStyle = GOLD; g.fill(); glow(g, lerp(520, tx0 + 10, u), 760, 20, GOLD, .6); } g.restore(); }
        // the hydroponic tank
        const tk = fin(t, 3.2, .7);
        const gk = fin(t, .9, .8) * (1 - tk); if (gk > 0) { g.save(); g.globalAlpha = gk * .5; g.setLineDash([12, 12]); g.lineDashOffset = -t * 20; g.strokeStyle = CYAN; g.lineWidth = 2; rr(g, tx0, ty, tx1 - tx0, tb - ty, 22); g.stroke(); rr(g, 760, 300, 900, 28, 14); g.stroke(); g.setLineDash([]); g.restore(); text(g, "?", (tx0 + tx1) / 2, (ty + tb) / 2 - 140, { size: 120, w: 700, col: CYAN, a: gk * .35 }); }
        if (tk > 0) { g.save(); g.globalAlpha = tk;
          const lk = fin(t, 3.4, .6); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, 330, 0, ty, [[0, `rgba(255,95,210,${.22 * lk})`], [1, "rgba(255,95,210,0)"]]); g.beginPath(); g.moveTo(780, 330); g.lineTo(1640, 330); g.lineTo(1700, ty); g.lineTo(720, ty); g.fill(); g.restore();
          g.fillStyle = "#3a4356"; rr(g, 760, 300, 900, 28, 14); g.fill(); g.fillStyle = "#ff8ae0"; rr(g, 776, 318, 868, 8, 4); g.fill(); glow(g, 1210, 322, 520, "#ff5fd2", .35 * lk);
          g.fillStyle = lgrad(g, 0, ty, 0, tb, [[0, "rgba(77,184,255,.32)"], [1, "rgba(30,90,160,.22)"]]); rr(g, tx0, ty, tx1 - tx0, tb - ty, 22); g.fill();
          for (let i = 0; i < 36; i++) { const x = tx0 + 30 + (i * 97) % (tx1 - tx0 - 60), y = tb - 14 - ((t * 32 + i * 41) % (tb - ty - 30)); g.strokeStyle = "rgba(200,240,255,.45)"; g.lineWidth = 2; circle(g, x, y, 3 + i % 4); g.stroke(); }
          for (let i = 0; i < 4; i++) { const x = 840 + i * 245, gr = E.out3(inv(3.6 + i * .25, 6.4 + i * .25, t));
            g.strokeStyle = "rgba(238,228,205,.75)"; g.lineWidth = 2.5; for (let r = 0; r < 8; r++) { g.beginPath(); g.moveTo(x, ty + 16); g.bezierCurveTo(x + (r - 3.5) * 12, ty + 70 * gr, x + (r - 3.5) * 22, ty + 140 * gr, x + (r - 3.5) * 18 + Math.sin(t + r) * 6, ty + 16 + 160 * gr); g.stroke(); }
            for (let l = 0; l < 11; l++) { const an = -Math.PI / 2 + (l / 10 - .5) * 2.6 + Math.sin(t * .9 + l + i) * .03, L = (40 + (l % 3) * 14) * gr; g.fillStyle = l % 3 === 0 ? "#3f9a44" : l % 3 === 1 ? "#5fbf5a" : "#8fd870";
              g.save(); g.translate(x, ty - 4); g.rotate(an + Math.PI / 2); ell(g, 0, -L, L * .45, L); g.fill(); g.restore(); } }
          g.fillStyle = lgrad(g, 0, ty - 6, 0, ty + 16, [[0, "#b8c0cc"], [1, "#7d8594"]]); rr(g, tx0 - 10, ty - 6, tx1 - tx0 + 20, 22, 8); g.fill();
          g.strokeStyle = "rgba(127,216,255,.6)"; g.lineWidth = 3; rr(g, tx0, ty, tx1 - tx0, tb - ty, 22); g.stroke();
          g.restore(); }
        chip(g, "ROOTS IN WATER", 1560, tb - 50, BLUE, fin(t, 4.3, .5), { size: 24 });
      });
    },
  },

  bones: {
    grade: { bloom: .6, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t);
        if (sh.mode === "after") {
          head(g, t, "AFTER FOUR YEARS", "WHAT LOW GRAVITY TOOK");
          const lx = W * .29, ly = H * .53;
          lens(g, lx, ly, 250, fin(t, .3, .6), "#d6c8a8", (g2, r) => lattice(g2, r, .42 + .04 * Math.sin(t * .5), t), t);
          text(g, "YOUR BONES", lx, ly + 330, { size: 30, w: 700, track: 6, col: INK, a: fin(t, .5, .5) });
          const bx = W * .55, by = H * .36, sw = 64, gp = 8, sk = fin(t, .8, .5), lose = E.in2(inv(1.6, 2.6, t));
          text(g, "BONE STRENGTH", bx, by - 58, { size: 26, w: 700, track: 6, col: DIM, a: sk, align: "left" });
          for (let i = 0; i < 10; i++) { const x = bx + i * (sw + gp), ki = fin(t, .8 + i * .05, .3) * sk; if (ki <= 0) continue;
            if (i < 9) { g.globalAlpha = ki; g.fillStyle = lgrad(g, 0, by, 0, by + 46, [[0, "#e2d6b8"], [1, "#a89c80"]]); rr(g, x, by, sw, 46, 10); g.fill(); g.globalAlpha = 1; continue; }
            g.save(); g.globalAlpha = ki * .7; g.setLineDash([6, 6]); g.strokeStyle = RED; g.lineWidth = 2; rr(g, x, by, sw, 46, 10); g.stroke(); g.setLineDash([]); g.restore();
            const fa = (1 - fin(t, 2.4, .5)) * ki; if (fa > 0) { g.save(); g.globalAlpha = fa; g.translate(x + sw / 2, by + 23 + lose * 140); g.rotate(lose * .6); g.fillStyle = lose > 0 ? RED : "#e2d6b8"; rr(g, -sw / 2, -23, sw, 46, 10); g.fill(); g.restore(); } }
          const nk = pop(t, 2.3, .6);
          if (nk > 0) { g.save(); g.translate(bx, H * .52); g.scale(nk, nk); text(g, "−10%", 0, 0, { size: 120, w: 700, col: RED, align: "left", glow: rgba(RED, .45), glowR: 30 }); g.restore(); }
          text(g, "A TENTH OF THEIR STRENGTH", bx + 4, H * .61, { size: 28, w: 700, track: 4, col: INK, a: fin(t, 2.6, .5), align: "left" });
          const hk = fin(t, 4.6, .6);
          if (hk > 0) { const hx = bx + 60, hy = H * .75, beat = 1 + .05 * Math.pow(Math.max(0, Math.sin(t * 5)), 6), hs = lerp(1.15, 1.0, E.io2(inv(4.8, 6.2, t)));
            g.save(); g.globalAlpha = hk * .6; g.setLineDash([6, 7]); g.strokeStyle = "#ff9a8a"; g.lineWidth = 2; heart(g, hx, hy, 1.15); g.stroke(); g.setLineDash([]); g.restore();
            g.save(); g.globalAlpha = hk; heart(g, hx, hy, hs * beat); g.fillStyle = rgrad(g, hx - 15, hy - 20, 5, 70, [[0, "#ff6a6a"], [1, "#a01a2a"]]); g.fill(); glow(g, hx, hy, 110, RED, .3); g.restore();
            text(g, "YOUR HEART SHRANK A LITTLE", hx + 90, hy, { size: 28, w: 700, track: 4, col: INK, a: hk, align: "left" }); }
          return;
        }
        head(g, t, "LOW GRAVITY THINS YOUR BONES", "INSIDE YOUR BONES");
        const k = .62 * E.io2(inv(1.0, 6.8, t)), L = [W * .29, H * .53], R = [W * .67, H * .53];
        lens(g, L[0], L[1], 240, fin(t, .3, .6), "#d6c8a8", (g2, r) => lattice(g2, r, 0, t), t);
        lens(g, R[0], R[1], 240, fin(t, .8, .6), RED, (g2, r) => lattice(g2, r, k, t), t);
        text(g, "ON EARTH", L[0], L[1] + 318, { size: 30, w: 700, track: 6, col: INK, a: fin(t, .5, .5) });
        text(g, "IN LOW GRAVITY", R[0], R[1] + 318, { size: 30, w: 700, track: 6, col: INK, a: fin(t, 1.0, .5) });
        const gk = fin(t, 1.2, .5), gx = R[0] + 340, gy0 = R[1] - 170, gh = 340;
        if (gk > 0) { g.save(); g.globalAlpha = gk; g.fillStyle = "rgba(255,255,255,.08)"; rr(g, gx - 15, gy0, 30, gh, 15); g.fill();
          const lvl = 1 - k * .55; g.fillStyle = lgrad(g, 0, gy0, 0, gy0 + gh, [[0, "#e2d6b8"], [1, "#8a7e64"]]); rr(g, gx - 15, gy0 + gh * (1 - lvl), 30, gh * lvl, 15); g.fill();
          g.strokeStyle = rgba(RED, .8); g.setLineDash([5, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(gx - 28, gy0 + 2); g.lineTo(gx + 28, gy0 + 2); g.stroke(); g.setLineDash([]); g.restore();
          text(g, "DENSITY", gx, gy0 - 34, { size: 22, w: 700, track: 4, col: DIM, a: gk }); }
        chip(g, "SLOWLY THINNING", R[0], R[1] - 300, RED, fin(t, 2.4, .5), { size: 26 });
      });
    },
  },

  seismo: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "THE MOON RINGS LIKE A BELL", "APOLLO SEISMOMETER RECORDINGS");
        const x0 = 200, x1 = W - 200, M = 12, X = m => lerp(x0, x1, m / M), yA = H * .42, yB = H * .66, ax = H * .82;
        const mins = Math.max(0, inv(.5, 6.3, t) * M), ak = fin(t, .2, .5);
        g.save(); g.globalAlpha = ak;
        for (let m = 0; m <= M; m++) { g.strokeStyle = m % 2 ? "rgba(127,216,255,.06)" : "rgba(127,216,255,.12)"; g.lineWidth = 1; g.beginPath(); g.moveTo(X(m), yA - 110); g.lineTo(X(m), ax); g.stroke(); }
        g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, ax); g.lineTo(x1, ax); g.stroke(); g.restore();
        for (let m = 0; m <= M; m += 2) text(g, m + (m === M ? " MIN" : ""), X(m), ax + 32, { size: 22, w: 600, track: 2, col: "rgba(220,232,250,.6)", a: ak });
        const tk = fin(t, 4.8, .5); if (tk > 0) { g.save(); g.globalAlpha = tk; g.strokeStyle = GOLD; g.lineWidth = 2.5; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(X(10), yA - 120); g.lineTo(X(10), ax); g.stroke(); g.setLineDash([]); g.restore(); }
        const trace = (yy, env, col, amp, seed) => { const xe = X(mins); if (xe <= x0) return;
          g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath();
          for (let x = x0; x <= xe; x += 2) { const m = (x - x0) / (x1 - x0) * M, y = yy + Math.sin(x * 1.3 + seed) * amp * env(m) * (.55 + .45 * noise1(x * .05 + seed)); x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
          const ye = yy + Math.sin(xe * 1.3 + seed) * amp * env(mins) * .8; circle(g, xe, ye, 6); g.fillStyle = "#fff"; g.fill(); glow(g, xe, ye, 40, col, .8); };
        trace(yA, m => m < .4 ? 0 : Math.min(1, (m - .4) * 6) * Math.exp(-(m - .4) * 2.2), "#9fb4d4", 80, 1);
        trace(yB, m => m < .4 ? 0 : Math.min(1, (m - .4) * .9) * Math.exp(-Math.max(0, m - 1.5) * .14), GOLD, 80, 4);
        text(g, "EARTHQUAKE", x0, yA - 92, { size: 30, w: 700, track: 4, align: "left", col: "#c8d6ec", a: fin(t, .4, .5) });
        text(g, "FADES QUICKLY", x0 + 236, yA - 92, { size: 22, w: 600, track: 3, align: "left", col: DIM, a: fin(t, 1.6, .5) });
        text(g, "MOONQUAKE", x0, yB - 92, { size: 30, w: 700, track: 4, align: "left", col: GOLD, a: fin(t, .6, .5) });
        text(g, "KEEPS RINGING", x0 + 222, yB - 92, { size: 22, w: 600, track: 3, align: "left", col: DIM, a: fin(t, 2.2, .5) });
        const cl = Math.floor(mins), sc = Math.floor((mins - cl) * 60);
        text(g, String(cl).padStart(2, "0") + ":" + String(sc).padStart(2, "0"), x1, 158, { font: F.mono, size: 64, w: 700, align: "right", col: mins >= 10 ? GOLD : "#fff", a: ak, glow: rgba(GOLD, mins >= 10 ? .5 : 0) });
        text(g, "ELAPSED", x1, 106, { size: 20, w: 600, track: 7, align: "right", col: DIM, a: ak });
        chip(g, "MORE THAN 10 MINUTES", X(10), yB - 150, GOLD, pop(t, 5.3, .6), { size: 26 });
      });
    },
  },

  moraleChart: {
    grade: { bloom: .6, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "THE THIRD-QUARTER EFFECT", "MORALE ON LONG MISSIONS");
        const x0 = 260, yb = H * .74, yt = H * .32, ak = fin(t, .2, .6), q = fin(t, 5.2, .8);
        const endX = W - 260 + q * (90 * Math.sin((t - 5.2) * 1.1) + 60 * Math.sin((t - 5.2) * 2.3)), X = u => lerp(x0, endX, u);
        const mor = u => .84 - .12 * u - .5 * Math.exp(-Math.pow((u - .7) / .11, 2)) + .02 * Math.sin(u * 37);
        g.save(); g.globalAlpha = ak; g.strokeStyle = "rgba(255,255,255,.32)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, yt - 20); g.lineTo(x0, yb); g.lineTo(W - 260, yb); g.stroke();
        if (q > 0) { g.setLineDash([8, 10]); g.strokeStyle = rgba(RED, .5 * q); g.beginPath(); g.moveTo(W - 260, yb); g.lineTo(W - 120, yb); g.stroke(); g.setLineDash([]); }
        g.restore();
        text(g, "MORALE", x0 - 2, yt - 50, { size: 22, w: 700, track: 5, align: "left", col: DIM, a: ak });
        text(g, "MISSION TIME", W - 260, yb + 70, { size: 22, w: 700, track: 5, align: "right", col: DIM, a: ak * (1 - q) });
        // third-quarter band
        const bk = fin(t, 2.4, .6); if (bk > 0) { g.fillStyle = lgrad(g, X(.5), 0, X(.85), 0, [[0, rgba(RED, 0)], [.6, rgba(RED, .16 * bk)], [1, rgba(RED, 0)]]); g.fillRect(X(.5), yt - 20, X(.85) - X(.5), yb - yt + 20); }
        const k = E.io2(inv(.7, 4.6, t));
        if (k > 0) { g.beginPath(); g.moveTo(X(0), yb); for (let u = 0; u <= k; u += .004) g.lineTo(X(u), lerp(yb, yt, mor(u))); g.lineTo(X(k), yb); g.closePath(); g.fillStyle = lgrad(g, 0, yt, 0, yb, [[0, rgba(GOLD, .22)], [1, rgba(GOLD, 0)]]); g.fill();
          g.strokeStyle = GOLD; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); for (let u = 0; u <= k; u += .004) { const x = X(u), y = lerp(yb, yt, mor(u)); u ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
          const ex = X(k), ey = lerp(yb, yt, mor(k)); circle(g, ex, ey, 9); g.fillStyle = "#fff"; g.fill(); glow(g, ex, ey, 50, GOLD, .8); }
        // markers: start, halfway, 3/4, end (end + halfway lose their certainty)
        const hw = .5 + q * .06 * Math.sin((t - 5.2) * 1.7);
        [["START", 0, "rgba(220,232,250,.7)"], [q > .5 ? "HALFWAY?" : "HALFWAY", hw, q > .5 ? RED : "rgba(220,232,250,.7)"], ["3/4", .75, "rgba(220,232,250,.7)"], [q > .5 ? "END?" : "END", 1, q > .5 ? RED : "rgba(220,232,250,.7)"]].forEach(([s, u, col], i) => {
          const a = ak * fin(t, .5 + i * .2, .4) * (i === 2 ? 1 - q * .6 : 1); text(g, s, X(u), yb + 34, { size: 22, w: 700, track: 3, col, a });
          g.fillStyle = `rgba(255,255,255,${.4 * a})`; g.fillRect(X(u) - 1, yb - 8, 2, 16); });
        const hk = fin(t, 2.0, .5); if (hk > 0) { g.save(); g.globalAlpha = hk * (.6 + .4 * q); g.strokeStyle = q > .5 ? RED : "rgba(255,255,255,.5)"; g.lineWidth = 2; g.setLineDash([8, 8]); g.lineDashOffset = -t * 20; g.beginPath(); g.moveTo(X(hw), yt - 20); g.lineTo(X(hw), yb); g.stroke(); g.setLineDash([]); g.restore(); }
        chip(g, "MORALE DROPS HARDEST", X(.7), lerp(yb, yt, mor(.7)) + 70, RED, fin(t, 3.2, .5), { size: 24 });
        const qk = pop(t, 5.4, .7); if (qk > 0) { g.save(); g.translate(W * .6, H * .23); g.scale(qk, qk); text(g, "WHERE IS YOUR HALFWAY POINT?", 0, 0, { size: 44, w: 700, track: 4, col: "#fff", glow: rgba(RED, .55), glowR: 24 }); g.restore(); }
      });
    },
  },
};
