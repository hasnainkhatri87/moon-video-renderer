// interior + character scenes: training, capsule, airlock, base rooms, greenhouse, clinic, quake, party, return home
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, shade, glow, circle, ell, rr, poly, lgrad, rgrad, camAt, shake, rng, fbm1, noise1, fract, cached } from "./core.js";
import { PAL, starfield, spaceBg, text, F, texturize, moduleInterior, lightCone, table, mug, tray, plant, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, pose, A, CREW, chair, handAt } from "./rig.js";
import { lowerThird, glassCard, infoBg } from "./ui.js";
import { lunar } from "./scenes_ext.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a", GREEN = "#6be38a", PINK = "#ff5fd2", ORANGE = "#ff8a3d";
const fadeIn = (t, t0, d = .5) => sstep(t0, t0 + d, t);
const win = (t, a, b, d = .4) => sstep(a, a + d, t) * (1 - sstep(b - d, b, t));
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z, r: (a.r || 0) + b.r });
const LI = { a: -Math.PI / 2 - .4, rim: "#ffd7a0", rimA: .8, amt: .42, shadow: "#0d1226", cel: .3 };
const LC = (rim, o = {}) => Object.assign({ a: -Math.PI / 2 - .35, rim, rimA: .85, amt: .45, shadow: "#0a0e1c", cel: .3 }, o);
const NOBEARD = new Set(["cmdr", "doc", "amara", "priya", "pilot", "mom", "sister", "nephew"]);
const withBeard = (k, b) => NOBEARD.has(k) ? CREW[k] : Object.assign({}, CREW[k], { beard: Math.max(CREW[k].beard || 0, b) });
// ground y that puts a standing figure's head top at `top`; seat y for a seated one
const stand = (top, sc) => top + 401 * sc, seatAt = (top, sc) => top + 273 * sc;
// map a point drawn in layer d1 to the coordinates of layer d2 (so effects line up across parallax layers)
function rebase(S, x, y, d1, d2) { const c = S.cam, k1 = 1 + (c.z - 1) / d1, k2 = 1 + (c.z - 1) / d2;
  const sx = (x - W / 2 - c.x / d1) * k1, sy = (y - H / 2 - c.y / d1) * k1; return [sx / k2 + W / 2 + c.x / d2, sy / k2 + H / 2 + c.y / d2]; }

function interior(S, o = {}) {
  const key = o.key || "int", P = Object.assign({}, PALS[key] || PALS.int, o.pal || {});
  S.layer(2.2, g => { hullWall(g, key, P); wallLive(g, key, S.t, P, { coveA: o.coveA ?? 1 });
    if (o.back) o.back(g);
    if (o.tint) { g.save(); g.globalCompositeOperation = "color"; g.fillStyle = rgba(o.tint, (o.tintA ?? .3) * .6); g.fillRect(-W, -H, W * 3, H * 3); g.restore(); }
    if (o.dim) { g.fillStyle = `rgba(2,4,10,${o.dim})`; g.fillRect(-W, -H, W * 3, H * 3); }
    // corner shadows: the room falls off into darkness away from its lights
    g.fillStyle = rgrad(g, o.lx ?? W * .5, H * .45, H * .3, W * .9, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.45)"]]); g.fillRect(-W, -H, W * 3, H * 3); });
  if (o.cone !== false) S.layer(1.6, g => { const x = o.lx ?? W * .5, c = o.lc || P.light, a = o.la ?? .1; lightCone(g, x, 30, 260, 1100, H * .95, c, a * .9, S.t, 60); glow(g, x, 36, 300, c, .4 * a / .1);
    pool(g, x, H * .93, 520, 70, c, .16 * a / .1); });
  if (o.near !== false) nearFrame(S, Object.assign({ lit: P.light, top: true }, o.nearO || {}));
}
const hud = (g, t, a, l1, l2, col = GOLD) => lowerThird(g, t, a, l1, l2, col);
function monitor(g, x, y, w, h, fn, glowCol = "#7fb8ff") {
  bezel(g, x, y, w, h, 12);
  g.save(); rr(g, x, y, w, h, 6); g.clip(); fn(g, x, y, w, h); g.restore(); glassSheen(g, x, y, w, h);
  g.fillStyle = glowCol; g.globalAlpha = .9; circle(g, x + w - 14, y + h + 6, 3); g.fill(); g.globalAlpha = 1;
  glow(g, x + w / 2, y + h / 2, Math.max(w, h) * .95, glowCol, .16);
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
  contact(g, x + w / 2, y + 18, w * .55, 14, .35);
  for (const bx of [x + 14, x + w - 22]) { g.fillStyle = "#1c222c"; g.beginPath(); g.moveTo(bx, y + 10); g.lineTo(bx + 8, y + 10); g.lineTo(bx + 8, y + 44); g.closePath(); g.fill(); }
  g.fillStyle = lgrad(g, 0, y, 0, y + 12, [[0, "#6a7488"], [.3, "#4a5468"], [1, "#2a3142"]]); rr(g, x, y, w, 12, 3); g.fill(); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x + 4, y + 12, w - 8, 7);
  let cx = x + 12;
  while (cx < x + w - 50) { const k = R(), col = ["#b8a27a", "#5a6f8a", "#9aa4b2", "#8a5a4a", "#4a7a6a", "#c9a040", "#d9d4c4"][Math.floor(R() * 7)];
    if (k < .5) { const bw = 34 + R() * 50, bh = 30 + R() * 46; contact(g, cx + bw / 2, y, bw * .6, 5, .4); g.fillStyle = lgrad(g, cx, 0, cx + bw, 0, [[0, shade(col, .14)], [.65, col], [1, shade(col, -.38)]]); rr(g, cx, y - bh, bw, bh, 3); g.fill();
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(cx + 2, y - bh, bw - 4, 2); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(cx, y - bh + 4, bw, 4); g.fillStyle = "rgba(240,240,235,.75)"; g.fillRect(cx + 6, y - bh * .62, bw * .5, 6); g.fillStyle = "rgba(30,30,40,.45)"; g.fillRect(cx + 8, y - bh * .62 + 2, bw * .3, 1.5); cx += bw + 5 + R() * 8; }
    else if (k < .85) { const r = 9 + R() * 9, bh = 34 + R() * 46; contact(g, cx + r, y, r * 1.4, 4, .45); g.fillStyle = lgrad(g, cx, 0, cx + r * 2, 0, [[0, shade(col, -.3)], [.32, shade(col, .32)], [.5, col], [1, shade(col, -.5)]]); rr(g, cx, y - bh, r * 2, bh, r * .6); g.fill();
      g.fillStyle = "#e3e7ec"; rr(g, cx + r * .45, y - bh - 7, r * 1.1, 8, 2); g.fill(); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(cx + r * .25, y - bh * .55, r * 1.5, 6); cx += r * 2 + 6 + R() * 8; }
    else { const rw = 46 + R() * 20, rh = 20 + R() * 10; g.fillStyle = lgrad(g, 0, y - rh, 0, y, [[0, shade(col, .22)], [1, shade(col, -.35)]]); rr(g, cx, y - rh, rw, rh, rh / 2); g.fill(); g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx + rw - rh / 2, y - rh / 2, rh * .28, 0, TAU); g.stroke(); cx += rw + 6; } }
  g.strokeStyle = "#c46a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 6, y - 26); g.quadraticCurveTo(x + w / 2, y - 18, x + w - 6, y - 26); g.stroke();
}
function bezel(g, x, y, w, h, r = 10) { g.fillStyle = "rgba(0,0,0,.45)"; rr(g, x - 10, y - 4, w + 28, h + 30, r + 4); g.fill();
  g.fillStyle = lgrad(g, 0, y - 12, 0, y + h + 12, [[0, "#3a4252"], [.08, "#1a1f29"], [1, "#0c0f15"]]); rr(g, x - 12, y - 12, w + 24, h + 24, r + 2); g.fill();
  g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1.5; rr(g, x - 11, y - 11, w + 22, h + 22, r + 1); g.stroke(); g.fillStyle = "#020408"; rr(g, x - 2, y - 2, w + 4, h + 4, r * .5); g.fill(); }
function glassSheen(g, x, y, w, h) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, x, y, x + w * .6, y + h, [[0, "rgba(255,255,255,.08)"], [.42, "rgba(255,255,255,.02)"], [.43, "rgba(255,255,255,0)"]]); g.fillRect(x, y, w, h); g.fillStyle = "rgba(255,255,255,.035)"; for (let yy = y; yy < y + h; yy += 3) g.fillRect(x, yy, w, 1); g.restore(); }
function wallScreen(g, x, y, w, h, col, t, kind = 0) {
  bezel(g, x, y, w, h, 6);
  g.save(); rr(g, x, y, w, h, 4); g.clip(); g.fillStyle = lgrad(g, 0, y, 0, y + h, [[0, "#081624"], [1, "#040a12"]]); g.fillRect(x, y, w, h);
  g.strokeStyle = rgba(col, .1); g.lineWidth = 1; for (let gx = x; gx < x + w; gx += 18) { g.beginPath(); g.moveTo(gx, y); g.lineTo(gx, y + h); g.stroke(); } for (let gy = y; gy < y + h; gy += 18) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x + w, gy); g.stroke(); }
  g.strokeStyle = rgba(col, .9); g.fillStyle = rgba(col, .75); g.lineWidth = 2.2;
  if (kind === 0) { g.beginPath(); for (let i = 0; i <= 40; i++) { const xx = x + i / 40 * w, yy = y + h * .55 + Math.sin(i * .7 + t * 3) * h * .22 * Math.sin(i * .21 + t); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  if (kind === 1) for (let i = 0; i < 5; i++) { const bw = (w - 16) * (.3 + .6 * fract(Math.sin(i * 9.1) * 99 + t * .05)); g.fillStyle = rgba(col, .18); g.fillRect(x + 8, y + 8 + i * (h - 16) / 5, w - 16, (h - 16) / 5 - 5); g.fillStyle = rgba(col, .75); g.fillRect(x + 8, y + 8 + i * (h - 16) / 5, bw, (h - 16) / 5 - 5); }
  if (kind === 2) for (let i = 0; i < 8; i++) { const hh = (h - 16) * (.2 + .7 * (.5 + .5 * Math.sin(t * 1.3 + i * 1.7))); g.fillRect(x + 8 + i * (w - 16) / 8, y + h - 8 - hh, (w - 16) / 8 - 5, hh); }
  if (kind === 3) { g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, xx = x + u * w, ph = fract(u * 3 - t * .8), yy = y + h * .6 - (ph < .08 ? Math.sin(ph / .08 * Math.PI) * h * .4 : 0); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  g.restore(); glassSheen(g, x, y, w, h); glow(g, x + w / 2, y + h / 2, w * .85, col, .12);
}
function pipes(g, x0, y0, x1, y1, n = 3, col = "#2a3140") { for (let i = 0; i < n; i++) { const r = 7 - i, yy0 = y0 + i * 18, yy1 = y1 + i * 18; g.save(); g.translate(x0, yy0); g.rotate(Math.atan2(yy1 - yy0, x1 - x0)); tubeH(g, 0, Math.hypot(x1 - x0, yy1 - yy0), 0, r, shade(col, .25 + i * .08)); g.restore(); }
  for (let x = x0 + 80; x < x1; x += 260) { g.fillStyle = "#151a22"; rr(g, x, y0 - 10, 16, n * 18 + 8, 4); g.fill(); g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(x + 2, y0 - 9, 2, n * 18 + 6); } }
function clockBox(g, x, y, s, col = RED) { bezel(g, x - 110, y - 40, 220, 80, 10); g.fillStyle = "#05070b"; rr(g, x - 110, y - 40, 220, 80, 6); g.fill(); text(g, "88:88", x, y + 2, { font: F.mono, size: 46, w: 700, col: rgba(col, .07) }); text(g, s, x, y + 2, { font: F.mono, size: 46, w: 700, col, glow: rgba(col, .6), glowR: 14 }); glassSheen(g, x - 110, y - 40, 220, 80); glow(g, x, y, 160, col, .14); }
function hatchDoor(g, x, y, w, h, col = "#4a5366") { g.fillStyle = "rgba(0,0,0,.5)"; rr(g, x - 26, y - 14, w + 60, h + 50, 44); g.fill();
  g.fillStyle = lgrad(g, x, 0, x + w, 0, [[0, shade(col, -.2)], [.4, shade(col, -.05)], [1, shade(col, -.5)]]); rr(g, x - 18, y - 18, w + 36, h + 36, 40); g.fill();
  g.fillStyle = lgrad(g, x, y, x + w, y + h, [[0, shade(col, .18)], [.5, col], [1, shade(col, -.3)]]); rr(g, x, y, w, h, 30); g.fill(); g.strokeStyle = "rgba(255,255,255,.15)"; g.lineWidth = 2; rr(g, x + 1, y + 1, w - 2, h - 2, 29); g.stroke();
  recess(g, x + 20, y + 20, w - 40, h - 40, 20, col); hazard(g, x + 30, y + h - 40, w - 60, 14);
  tubeV(g, x + w - 36, y + h * .42, y + h * .42 + 90, 9, "#c9ced6"); for (let i = 0; i < 8; i++) { const a = i / 8; screw(g, x + 10 + a * (w - 20), y + 8, 3); screw(g, x + 10 + a * (w - 20), y + h - 8, 3); } }

// =====================================================================================
// premium interior kit: cached, richly shaded module walls, motivated light, depth layers
// =====================================================================================
const keyHash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const bz = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
// raised panel: drop shadow, vertical shading, top highlight, dark outline
function raised(s, x, y, w, h, r, col, hl = .14) {
  s.fillStyle = "rgba(0,0,0,.32)"; rr(s, x + 2, y + 5, w, h, r); s.fill();
  s.fillStyle = lgrad(s, 0, y, 0, y + h, [[0, shade(col, .14)], [.12, col], [1, shade(col, -.3)]]); rr(s, x, y, w, h, r); s.fill();
  s.fillStyle = `rgba(255,255,255,${hl})`; s.fillRect(x + r * .7, y + 1, Math.max(0, w - r * 1.4), 1.6);
  s.strokeStyle = "rgba(0,0,0,.42)"; s.lineWidth = 1.4; rr(s, x + .5, y + .5, w - 1, h - 1, r); s.stroke();
}
// recessed niche: dark fill, inner shadow top + left, light lip at the bottom
function recess(s, x, y, w, h, r, col) {
  s.fillStyle = shade(col, -.42); rr(s, x, y, w, h, r); s.fill();
  s.save(); rr(s, x, y, w, h, r); s.clip();
  s.fillStyle = lgrad(s, 0, y, 0, y + 26, [[0, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(x, y, w, 26);
  s.fillStyle = lgrad(s, x, 0, x + 16, 0, [[0, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(x, y, 16, h);
  s.fillStyle = lgrad(s, x + w - 10, 0, x + w, 0, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.3)"]]); s.fillRect(x + w - 10, y, 10, h);
  s.restore(); s.fillStyle = "rgba(255,255,255,.09)"; s.fillRect(x + r, y + h - 1.5, w - 2 * r, 1.5);
}
function screw(s, x, y, r = 3) { s.fillStyle = "rgba(0,0,0,.5)"; circle(s, x + .7, y + 1.1, r); s.fill(); s.fillStyle = "#8f99a9"; circle(s, x, y, r); s.fill(); s.strokeStyle = "rgba(0,0,0,.55)"; s.lineWidth = 1; s.beginPath(); s.moveTo(x - r * .7, y - r * .3); s.lineTo(x + r * .7, y + r * .3); s.stroke(); }
function tag(s, x, y, str, col = "#ddd8c8", ink = "#1b2030", size = 11) { s.save(); s.font = `700 ${size}px ${F.display}`; const tw = s.measureText(str).width + 10; s.fillStyle = "rgba(0,0,0,.35)"; rr(s, x + 1, y + 1.5, tw, size + 7, 2); s.fill(); s.fillStyle = col; rr(s, x, y, tw, size + 7, 2); s.fill(); s.fillStyle = ink; s.textAlign = "left"; s.textBaseline = "middle"; s.fillText(str, x + 5, y + (size + 7) / 2 + .5); s.restore(); return tw; }
function hazard(s, x, y, w, h) { s.save(); s.beginPath(); s.rect(x, y, w, h); s.clip(); s.fillStyle = "#d9a92a"; s.fillRect(x, y, w, h); s.fillStyle = "#16181c"; for (let i = -h; i < w; i += 18) { s.beginPath(); s.moveTo(x + i, y + h); s.lineTo(x + i + 9, y + h); s.lineTo(x + i + 9 + h, y); s.lineTo(x + i + h, y); s.fill(); } s.fillStyle = "rgba(255,255,255,.18)"; s.fillRect(x, y, w, 1.5); s.restore(); }
// sagging cable with a highlight
function sag(s, x0, y0, x1, y1, d, col, w = 6) { s.lineCap = "round"; s.strokeStyle = col; s.lineWidth = w; s.beginPath(); s.moveTo(x0, y0); s.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + d, x1, y1); s.stroke();
  s.strokeStyle = "rgba(255,255,255,.14)"; s.lineWidth = Math.max(1, w * .22); s.beginPath(); s.moveTo(x0, y0 - w * .25); s.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + d - w * .25, x1, y1 - w * .25); s.stroke(); s.lineCap = "butt"; }
// metal tube (handrail / pipe) with cylindrical shading, horizontal
function tubeH(s, x0, x1, y, r, col) { s.fillStyle = "rgba(0,0,0,.35)"; rr(s, x0, y - r + 5, x1 - x0, r * 2, r); s.fill(); s.fillStyle = lgrad(s, 0, y - r, 0, y + r, [[0, shade(col, -.25)], [.3, shade(col, .35)], [.55, col], [1, shade(col, -.5)]]); rr(s, x0, y - r, x1 - x0, r * 2, r); s.fill(); }
function tubeV(s, x, y0, y1, r, col) { s.fillStyle = "rgba(0,0,0,.35)"; rr(s, x - r + 5, y0, r * 2, y1 - y0, r); s.fill(); s.fillStyle = lgrad(s, x - r, 0, x + r, 0, [[0, shade(col, -.25)], [.3, shade(col, .35)], [.55, col], [1, shade(col, -.5)]]); rr(s, x - r, y0, r * 2, y1 - y0, r); s.fill(); }
// soft contact shadow under an object
function contact(g, x, y, rx, ry = rx * .14, a = .45) { g.save(); g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = rgrad(g, 0, 0, 0, rx, [[0, `rgba(0,0,0,${a})`], [.6, `rgba(0,0,0,${a * .45})`], [1, "rgba(0,0,0,0)"]]); g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
// elliptical light pool (additive)
function pool(g, x, y, rx, ry, col, a = .2, comp = "lighter") { g.save(); g.globalCompositeOperation = comp; g.translate(x, y); g.scale(1, ry / rx); g.fillStyle = rgrad(g, 0, 0, 0, rx, [[0, rgba(col, a)], [.45, rgba(col, a * .4)], [1, rgba(col, 0)]]); g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
// floating dust motes in a light beam (deterministic)
function motes(g, t, seed, n, x, y, w, h, col = "#ffe9c8", a = .5) { const R = rng(seed); g.save(); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) { const px = x + fract(R() + t * (R() - .5) * .012) * w, py = y + fract(R() + t * (.004 + R() * .01)) * h, s = .7 + R() * 2.2, tw = .5 + .5 * Math.sin(t * (1 + R() * 2) + i);
    g.fillStyle = rgba(col, a * tw * (.3 + R() * .7)); circle(g, px, py, s); g.fill(); } g.restore(); }

// ---------- rack bays (painted into cached walls)
const LOCKER_NAMES = ["CREW PREF", "HYGIENE", "MED KIT B", "SPARES 04", "FOOD · 3", "TOOLS", "CLOTHING", "EVA SPARES", "FILTERS", "SCI KIT", "WIPES", "BATT 2", "CABLES", "O₂ MASKS", "SAMPLES", "SOCKS"];
function bayLocker(s, x, y, w, h, R, P) {
  recess(s, x, y, w, h, 6, P.wall);
  const cols = w > 250 ? 2 : 1, rows = 3, gp = 9, dw = (w - gp * (cols + 1)) / cols, dh = (h - gp * (rows + 1)) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const dx = x + gp + i * (dw + gp), dy = y + gp + j * (dh + gp), col = shade(P.panel, (R() - .5) * .08);
    raised(s, dx, dy, dw, dh, 7, P.panel);
    if (R() < .5) { s.fillStyle = col; rr(s, dx + 3, dy + 3, dw - 6, dh - 6, 5); s.fill(); }
    const hx = dx + dw / 2 - 28, hy = dy + dh - 30; s.fillStyle = "rgba(0,0,0,.6)"; rr(s, hx, hy, 56, 13, 6); s.fill(); s.fillStyle = "rgba(255,255,255,.2)"; rr(s, hx + 3, hy + 10, 50, 2, 1); s.fill();
    tag(s, dx + 12, dy + 12, LOCKER_NAMES[Math.floor(R() * LOCKER_NAMES.length)]);
    if (R() < .45) { s.fillStyle = ["#e0412f", "#2fb3a8", "#ffcf5a", "#4d8fff"][Math.floor(R() * 4)]; circle(s, dx + dw - 16, dy + 18, 4.5); s.fill(); }
    if (R() < .3) { s.save(); s.translate(dx + dw * .62, dy + dh * .42); s.rotate((R() - .5) * .3); s.fillStyle = "rgba(0,0,0,.3)"; s.fillRect(1, 2, 34, 30); s.fillStyle = ["#f2e27a", "#f4f1e8", "#9fd8ff"][Math.floor(R() * 3)]; s.fillRect(0, 0, 34, 30); s.fillStyle = "rgba(40,40,60,.5)"; for (let k = 0; k < 3; k++) s.fillRect(5, 7 + k * 7, 18 + R() * 8, 2); s.restore(); }
    for (const [sx, sy] of [[8, dh - 8], [dw - 8, dh - 8]]) screw(s, dx + sx, dy + sy, 2.2);
    for (let k = 0; k < 4; k++) { s.strokeStyle = `rgba(255,255,255,${.03 + R() * .04})`; s.lineWidth = 1; const sx = dx + 8 + R() * (dw - 30), sy = dy + 20 + R() * (dh - 30); s.beginPath(); s.moveTo(sx, sy); s.lineTo(sx + 8 + R() * 22, sy + (R() - .5) * 5); s.stroke(); } }
}
function bayBags(s, x, y, w, h, R, P) {
  recess(s, x, y, w, h, 8, P.wall); s.save(); rr(s, x + 3, y + 3, w - 6, h - 6, 6); s.clip();
  const fab = ["#b3ad9c", "#a39d8c", "#bab5a6", "#4d6682", "#938d7c", "#6a5c7e"];
  let yy = y + h - 6;
  while (yy > y + 30) { let xx = x + 6; const bh = Math.max(50, Math.min(yy - y - 4, 64 + R() * 80));
    while (xx < x + w - 20) { const bw = Math.min(x + w - 6 - xx, 64 + R() * 110), c = fab[Math.floor(R() * fab.length)], by = yy - bh;
      s.fillStyle = "rgba(0,0,0,.45)"; rr(s, xx + 3, by + 5, bw - 2, bh - 2, 14); s.fill();
      s.fillStyle = rgrad(s, xx + bw * .35, by + bh * .3, 4, Math.max(bw, bh) * .95, [[0, shade(c, .1)], [.6, c], [1, shade(c, -.42)]]); rr(s, xx, by, bw - 4, bh - 4, 14); s.fill();
      s.strokeStyle = "rgba(0,0,0,.22)"; s.setLineDash([4, 3]); s.lineWidth = 1.2; rr(s, xx + 6, by + 6, bw - 16, bh - 16, 9); s.stroke(); s.setLineDash([]);
      if (bw > 70) { s.fillStyle = "rgba(255,255,255,.6)"; rr(s, xx + bw * .25, by + bh * .35, Math.min(46, bw * .4), 16, 2); s.fill(); s.fillStyle = "rgba(30,40,60,.6)"; s.fillRect(xx + bw * .25 + 4, by + bh * .35 + 6, Math.min(30, bw * .3), 2.5); }
      s.strokeStyle = shade(c, -.35); s.lineWidth = 4; s.beginPath(); s.moveTo(xx + bw * .35, by + 4); s.quadraticCurveTo(xx + bw * .5, by - 6, xx + bw * .65, by + 4); s.stroke();
      xx += bw; }
    yy -= bh; }
  // cargo net + edge straps + hooks
  s.strokeStyle = "rgba(14,16,20,.8)"; s.lineWidth = 2.2; const st = 34;
  for (let i = -h; i < w + h; i += st) { s.beginPath(); s.moveTo(x + i, y); s.lineTo(x + i + h * .8, y + h); s.stroke(); s.beginPath(); s.moveTo(x + i, y); s.lineTo(x + i - h * .8, y + h); s.stroke(); }
  s.strokeStyle = "rgba(255,255,255,.07)"; s.lineWidth = 1; for (let i = -h; i < w + h; i += st) { s.beginPath(); s.moveTo(x + i + 1, y); s.lineTo(x + i + 1 + h * .8, y + h); s.stroke(); }
  s.restore();
  s.strokeStyle = "#c46a2a"; s.lineWidth = 6; rr(s, x + 4, y + 4, w - 8, h - 8, 6); s.stroke(); s.strokeStyle = "rgba(255,255,255,.18)"; s.lineWidth = 1.2; rr(s, x + 4, y + 2.5, w - 8, h - 8, 6); s.stroke();
  for (const [hx, hy] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) { s.fillStyle = "#b9c0cc"; circle(s, hx, hy, 6); s.fill(); s.fillStyle = "#3a404a"; circle(s, hx, hy, 2.5); s.fill(); }
}
function bayEquip(s, x, y, w, h, R, P, leds) {
  recess(s, x, y, w, h, 6, P.wall); raised(s, x + 8, y + 8, w - 16, h - 16, 8, shade(P.panel, -.06));
  const sw = w - 52, sh = 100, sx = x + 26, sy = y + 34;
  recess(s, sx - 6, sy - 6, sw + 12, sh + 12, 7, "#2a3240"); s.fillStyle = "#06101b"; rr(s, sx, sy, sw, sh, 4); s.fill();
  s.strokeStyle = "rgba(127,216,255,.1)"; s.lineWidth = 1; for (let gx = sx; gx < sx + sw; gx += 16) { s.beginPath(); s.moveTo(gx, sy); s.lineTo(gx, sy + sh); s.stroke(); }
  const pc = [P.cool, "#6be38a", "#ffcf5a"][Math.floor(R() * 3)]; s.strokeStyle = rgba(pc, .85); s.lineWidth = 1.8; s.beginPath(); for (let i = 0; i <= 40; i++) { const px = sx + 6 + i / 40 * (sw - 12), py = sy + sh * .6 - Math.sin(i * .5 + R() * 2) * sh * .22 * (.5 + .5 * Math.sin(i * .13)); i ? s.lineTo(px, py) : s.moveTo(px, py); } s.stroke();
  s.fillStyle = rgba(pc, .7); s.font = `700 10px ${F.mono}`; s.textAlign = "left"; s.fillText(["PP O₂ 21.3", "CO₂ 0.31", "T 22.4°C", "RH 41%"][Math.floor(R() * 4)], sx + 6, sy + 14);
  s.fillStyle = "rgba(255,255,255,.05)"; s.beginPath(); s.moveTo(sx, sy); s.lineTo(sx + sw * .45, sy); s.lineTo(sx + sw * .25, sy + sh); s.lineTo(sx, sy + sh); s.fill();
  // guarded toggle switches
  const ty = sy + sh + 30, n = Math.max(3, Math.floor((w - 60) / 46));
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const tx = x + 34 + i * ((w - 68) / (n - 1)), yy = ty + r * 74;
    s.fillStyle = "#11151c"; rr(s, tx - 11, yy - 9, 22, 30, 4); s.fill();
    const up = R() < .6; s.strokeStyle = "#c9d0da"; s.lineWidth = 4; s.lineCap = "round"; s.beginPath(); s.moveTo(tx, yy + 6); s.lineTo(tx + (up ? -2 : 2), yy + (up ? -12 : 22)); s.stroke(); s.lineCap = "butt";
    if (r === 0 && i % 2 === 0) { s.strokeStyle = i % 4 === 0 ? "#d9a92a" : "#8a93a3"; s.lineWidth = 3; s.beginPath(); s.moveTo(tx - 14, yy + 20); s.lineTo(tx - 14, yy - 16); s.lineTo(tx + 14, yy - 16); s.lineTo(tx + 14, yy + 20); s.stroke(); }
    s.fillStyle = "rgba(225,228,236,.55)"; s.fillRect(tx - 10, yy + 28, 20, 3);
    leds.push([tx, yy - 22, ["#3fd17a", "#ffcf5a", "#4db8ff", "#3fd17a"][(i + r) % 4], .6 + R() * 2.4, R() * 6]); }
  // knobs + connectors with a cable loop
  const ky = ty + 160; for (let i = 0; i < 3; i++) { const kx = x + 50 + i * ((w - 100) / 2); if (ky + 30 > y + h) break; s.fillStyle = "rgba(0,0,0,.45)"; circle(s, kx + 2, ky + 3, 17); s.fill(); s.fillStyle = rgrad(s, kx - 5, ky - 6, 2, 18, [[0, "#9aa3b1"], [1, "#2c323c"]]); circle(s, kx, ky, 16); s.fill(); s.strokeStyle = "#e9edf2"; s.lineWidth = 2; s.beginPath(); s.moveTo(kx, ky); s.lineTo(kx + Math.cos(R() * 6) * 12, ky + Math.sin(R() * 6) * 12); s.stroke(); }
  if (y + h - ky > 70) { const cx0 = x + w * .3, cx1 = x + w * .72, cy0 = y + h - 40; s.fillStyle = "#2b313b"; circle(s, cx0, cy0, 9); s.fill(); circle(s, cx1, cy0, 9); s.fill(); sag(s, cx0, cy0, cx1, cy0, 70, ["#2a2f38", "#c46a2a", "#3a5a8a"][Math.floor(R() * 3)], 6); }
  tag(s, x + 18, y + 14, ["ECLSS · 2", "POWER DIST", "AVIONICS", "THERMAL", "COMMS · B", "DATA"][Math.floor(R() * 6)], "#1d222b", "#cfd6e2", 10);
}
function bayVent(s, x, y, w, h, R, P) {
  recess(s, x, y, w, h, 6, P.wall); raised(s, x + 8, y + 8, w - 16, h - 16, 8, P.panel);
  const gx = x + 26, gy = y + 40, gw = w - 52, gh = h * .46; recess(s, gx, gy, gw, gh, 10, "#262c36");
  for (let yy = gy + 12; yy < gy + gh - 6; yy += 12) { s.fillStyle = "rgba(0,0,0,.6)"; s.fillRect(gx + 8, yy, gw - 16, 5); s.fillStyle = "rgba(255,255,255,.1)"; s.fillRect(gx + 8, yy + 5, gw - 16, 1.4); }
  const fy = gy + gh + 70, fr = Math.min(gw * .36, 62); if (fy + fr < y + h - 10) { s.fillStyle = "#0e1218"; circle(s, x + w / 2, fy, fr); s.fill(); s.strokeStyle = "#5a6372"; s.lineWidth = 4; s.stroke(); s.strokeStyle = "rgba(0,0,0,.6)"; s.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.beginPath(); s.moveTo(x + w / 2, fy); s.lineTo(x + w / 2 + Math.cos(a) * fr, fy + Math.sin(a) * fr); s.stroke(); } s.fillStyle = "#7a8494"; circle(s, x + w / 2, fy, fr * .22); s.fill(); }
  tag(s, x + 22, y + 16, R() < .5 ? "AIR FILTER" : "CABIN FAN"); hazard(s, x + 18, y + h - 34, w - 36, 12);
}
function bayShelf(s, x, y, w, h, R, P) {
  recess(s, x, y, w, h, 6, P.wall);
  for (let r = 0; r < 2; r++) { const sy = y + 34 + (r + 1) * (h - 40) / 2 - 10;
    s.fillStyle = lgrad(s, 0, sy, 0, sy + 12, [[0, shade(P.panel, .25)], [1, shade(P.panel, -.3)]]); s.fillRect(x + 6, sy, w - 12, 12); s.fillStyle = "rgba(0,0,0,.45)"; s.fillRect(x + 6, sy + 12, w - 12, 10);
    let cx = x + 16; while (cx < x + w - 40) { const k = R(), col = ["#c9a46a", "#5a7a9a", "#a9b2bf", "#8a5a4a", "#4a7a6a", "#d9c9a0", "#e0412f"][Math.floor(R() * 7)];
      if (k < .45) { const bw = 30 + R() * 40, bh = 40 + R() * 60; s.fillStyle = lgrad(s, cx, 0, cx + bw, 0, [[0, shade(col, .12)], [.7, col], [1, shade(col, -.35)]]); rr(s, cx, sy - bh, bw, bh, 3); s.fill(); s.fillStyle = "rgba(255,255,255,.55)"; s.fillRect(cx + 5, sy - bh * .62, bw * .55, 6); s.fillStyle = "rgba(0,0,0,.25)"; s.fillRect(cx, sy - bh, bw, 4); cx += bw + 4; }
      else if (k < .8) { const r2 = 9 + R() * 8, bh = 44 + R() * 50; s.fillStyle = lgrad(s, cx, 0, cx + r2 * 2, 0, [[0, shade(col, -.3)], [.35, shade(col, .3)], [1, shade(col, -.45)]]); rr(s, cx, sy - bh, r2 * 2, bh, r2 * .5); s.fill(); s.fillStyle = "#e9edf2"; rr(s, cx + r2 * .5, sy - bh - 8, r2, 9, 2); s.fill(); s.fillStyle = "rgba(255,255,255,.5)"; s.fillRect(cx + r2 * .2, sy - bh * .55, r2 * 1.6, 7); cx += r2 * 2 + 5; }
      else { const rw = 50 + R() * 20, rh = 22 + R() * 10; s.fillStyle = lgrad(s, 0, sy - rh, 0, sy, [[0, shade(col, .2)], [1, shade(col, -.35)]]); rr(s, cx, sy - rh, rw, rh, rh / 2); s.fill(); s.strokeStyle = "rgba(0,0,0,.2)"; s.lineWidth = 1.5; s.beginPath(); s.arc(cx + rw - rh / 2, sy - rh / 2, rh * .3, 0, TAU); s.stroke(); cx += rw + 5; } }
    s.strokeStyle = "#c46a2a"; s.lineWidth = 4; s.beginPath(); s.moveTo(x + 8, sy - 40); s.quadraticCurveTo(x + w / 2, sy - 30, x + w - 8, sy - 40); s.stroke(); }
}
function bayScreen(s, x, y, w, h, R, P, leds) { bayLocker(s, x, y, w, h, R, P); }

// cached module wall. P: {wall, panel, light, cool, floor, seq}
const LEDS = {};
const PALS = {
  int:     { wall: "#2a3343", panel: "#3a4558", light: "#ffd9a8", cool: "#8fc4ff", seq: "LBELVS" },
  airlock: { wall: "#283240", panel: "#3a4656", light: "#dfe9ff", cool: "#9fd0ff", seq: "EVLBE" },
  gym:     { wall: "#233436", panel: "#33494d", light: "#c8f4ff", cool: "#7fe0d8", seq: "SLBVE" },
  ls:      { wall: "#29323f", panel: "#3a4656", light: "#ffd9a8", cool: "#8fc4ff", seq: "EEVLE" },
  ls2:     { wall: "#26303c", panel: "#36424f", light: "#cfe4ff", cool: "#8fc4ff", seq: "VEELB" },
  clinic:  { wall: "#2c3a44", panel: "#4a5c68", light: "#e9f6ff", cool: "#8fe3e0", seq: "LLSEL" },
  quake:   { wall: "#30302f", panel: "#45484e", light: "#ffd6a0", cool: "#8fc4ff", seq: "SLBSL" },
  leak:    { wall: "#252c3a", panel: "#353f52", light: "#9fb8ff", cool: "#8fc4ff", seq: "VLBEL" },
  shop:    { wall: "#30302e", panel: "#46464a", light: "#ffcf9a", cool: "#8fc4ff", seq: "SESLB" },
  wash:    { wall: "#2e2f33", panel: "#45474f", light: "#ffd6a8", cool: "#8fc4ff", seq: "BSLVS" },
  party:   { wall: "#30292a", panel: "#4a4042", light: "#ffcf9a", cool: "#ffb8d8", seq: "SBLSB" },
  comm:    { wall: "#1b2130", panel: "#283246", light: "#9fc0ff", cool: "#7fb8ff", seq: "ELEVE" },
};
function hullWall(g, key, P) {
  const cv = cached("hull:" + key, Math.ceil(W * 1.5), Math.ceil(H * 1.26), (s) => {
    s.translate(W * .25, H * .12); const R = rng(keyHash(key)), leds = LEDS[key] = [];
    const X0 = -W * .25, X1 = W * 1.25, Y0 = -H * .12, Y1 = H * 1.14, cy = 118, bot = 800, fy = 862;
    s.fillStyle = lgrad(s, 0, Y0, 0, Y1, [[0, shade(P.wall, -.6)], [.22, shade(P.wall, -.05)], [.5, P.wall], [.75, shade(P.wall, -.3)], [1, shade(P.wall, -.65)]]); s.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    // ceiling soffit with ribs + cove light housing
    s.fillStyle = lgrad(s, 0, Y0, 0, cy, [[0, "#05070b"], [1, shade(P.wall, -.55)]]); s.fillRect(X0, Y0, X1 - X0, cy - Y0);
    for (let x = X0 + 40; x < X1; x += 230) { s.fillStyle = "rgba(255,255,255,.045)"; s.fillRect(x, Y0, 4, cy - Y0); s.fillStyle = "rgba(0,0,0,.4)"; s.fillRect(x + 4, Y0, 6, cy - Y0); }
    s.fillStyle = "#0a0d13"; s.fillRect(X0, cy - 10, X1 - X0, 24); s.fillStyle = rgba(P.light, .9); s.fillRect(X0, cy + 4, X1 - X0, 4); s.fillStyle = rgba(P.light, .25); s.fillRect(X0, cy + 1, X1 - X0, 10);
    // cable tray with a loom of cables + zip ties
    const ty = cy + 30; s.fillStyle = shade(P.wall, -.5); s.fillRect(X0, ty, X1 - X0, 42); s.fillStyle = "rgba(255,255,255,.08)"; s.fillRect(X0, ty + 40, X1 - X0, 2);
    const cc = ["#151a22", "#2a3a52", "#c46a2a", "#20252e", "#5a6a3a"]; cc.forEach((c, i) => { s.strokeStyle = c; s.lineWidth = 7; s.beginPath(); for (let x = X0; x <= X1; x += 40) { const yy = ty + 10 + i * 6 + Math.sin(x * .01 + i * 1.3) * 2.2; x === X0 ? s.moveTo(x, yy) : s.lineTo(x, yy); } s.stroke(); });
    s.strokeStyle = "rgba(255,255,255,.08)"; s.lineWidth = 1.5; s.beginPath(); s.moveTo(X0, ty + 8); s.lineTo(X1, ty + 8); s.stroke();
    for (let x = X0 + 30; x < X1; x += 130) { s.fillStyle = "#d8d8d0"; s.fillRect(x, ty + 4, 4, 38); s.fillStyle = "rgba(0,0,0,.3)"; s.fillRect(x + 4, ty + 4, 2, 38); }
    // rack bays
    const top = ty + 58, seq = P.seq || "LBELVS"; let x = X0 + 30, i = Math.floor(R() * seq.length);
    while (x < X1) { const type = seq[i++ % seq.length], w = type === "V" ? 220 : type === "E" ? 250 : 270 + Math.floor(R() * 3) * 26;
      tubeV(s, x - 12, top - 8, bot + 8, 8, shade(P.panel, -.15)); for (let yy = top + 12; yy < bot; yy += 40) { s.fillStyle = "rgba(0,0,0,.55)"; circle(s, x - 12, yy, 2.2); s.fill(); }
      const bx = x + 4, bw = w - 8, bh = bot - top;
      if (type === "L") bayLocker(s, bx, top, bw, bh, R, P); else if (type === "B") bayBags(s, bx, top, bw, bh, R, P); else if (type === "E") bayEquip(s, bx, top, bw, bh, R, P, leds); else if (type === "V") bayVent(s, bx, top, bw, bh, R, P); else bayShelf(s, bx, top, bw, bh, R, P);
      x += w + 12; }
    // handrail on standoffs
    const hy = 590; for (let x2 = X0 + 120; x2 < X1; x2 += 300) { s.fillStyle = "#2a2f38"; rr(s, x2 - 7, hy - 4, 14, 30, 4); s.fill(); }
    tubeH(s, X0, X1, hy, 8, P.rail || "#6f86a6");
    // kick base with vents, floor
    s.fillStyle = lgrad(s, 0, bot, 0, fy, [[0, shade(P.wall, -.45)], [1, shade(P.wall, -.7)]]); s.fillRect(X0, bot, X1 - X0, fy - bot);
    for (let x2 = X0 + 60; x2 < X1; x2 += 340) for (let k = 0; k < 5; k++) { s.fillStyle = "rgba(0,0,0,.55)"; rr(s, x2 + k * 18, bot + 18, 10, 30, 4); s.fill(); }
    s.fillStyle = "rgba(255,255,255,.1)"; s.fillRect(X0, bot, X1 - X0, 2);
    const fl = P.floor || shade(P.wall, -.15);
    s.fillStyle = lgrad(s, 0, fy, 0, Y1, [[0, shade(P.wall, -.25)], [.4, shade(P.wall, -.5)], [1, shade(P.wall, -.78)]]); s.fillRect(X0, fy, X1 - X0, Y1 - fy);
    s.strokeStyle = "rgba(255,255,255,.05)"; s.lineWidth = 2; for (let k = -16; k <= 16; k++) { s.beginPath(); s.moveTo(W / 2 + k * 150, fy); s.lineTo(W / 2 + k * 520, Y1); s.stroke(); }
    for (const yy of [fy + 38, fy + 100, fy + 196]) { s.fillStyle = "rgba(0,0,0,.25)"; s.fillRect(X0, yy, X1 - X0, 3); s.fillStyle = "rgba(255,255,255,.04)"; s.fillRect(X0, yy + 3, X1 - X0, 1.5); }
    // floor sheen reflecting the cove light
    s.globalCompositeOperation = "lighter"; s.fillStyle = lgrad(s, 0, fy, 0, fy + 120, [[0, rgba(P.light, .07)], [1, rgba(P.light, 0)]]); s.fillRect(X0, fy, X1 - X0, 120); s.globalCompositeOperation = "source-over";
    // ambient occlusion: under the soffit, above the floor, wall/floor seam
    s.fillStyle = lgrad(s, 0, ty + 42, 0, ty + 120, [[0, "rgba(0,0,0,.35)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(X0, ty + 42, X1 - X0, 78);
    s.fillStyle = lgrad(s, 0, bot - 90, 0, bot, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.4)"]]); s.fillRect(X0, bot - 90, X1 - X0, 90);
    s.fillStyle = lgrad(s, 0, fy, 0, fy + 50, [[0, "rgba(0,0,0,.5)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(X0, fy, X1 - X0, 50);
    // light from the cove falls off down the wall; corners fall into shadow
    s.globalCompositeOperation = "lighter"; s.fillStyle = lgrad(s, 0, cy, 0, cy + 420, [[0, rgba(P.light, .13)], [.4, rgba(P.light, .05)], [1, rgba(P.light, 0)]]); s.fillRect(X0, cy, X1 - X0, 420); s.globalCompositeOperation = "source-over";
    s.fillStyle = rgrad(s, W * .5, H * .42, H * .25, W * .85, [[0, "rgba(0,0,0,0)"], [.7, "rgba(0,0,0,.28)"], [1, "rgba(0,0,0,.62)"]]); s.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  });
  g.drawImage(cv, -W * .25, -H * .12);
}
// per-frame life on a wall: blinking LEDs, cove glow
function wallLive(g, key, t, P, o = {}) {
  const L = LEDS[key] || [];
  for (const [x, y, col, rate, ph] of L) { const on = Math.sin(t * rate + ph) > -.3; g.fillStyle = on ? col : "#1a1f27"; circle(g, x, y, 3.2); g.fill(); if (on) glow(g, x, y, 14, col, .55); }
  if (o.cove !== false) for (let i = 0; i < 5; i++) glow(g, -W * .1 + i * W * .3, 124, 300, P.light, .1 * (o.coveA ?? 1));
}
// near-foreground frame: out-of-focus silhouettes that sell depth (blurred, very close)
function nearFrame(S, o = {}) {
  const lit = o.lit || "#ffd9a8";
  S.layer(Infinity, g => { g.translate(-S.cam.x * (o.par ?? .35), -S.cam.y * (o.par ?? .35));
    const c = o.col || "#05070b";
    if (o.left !== false) { const lw = o.lw ?? 70; g.fillStyle = c; g.beginPath(); g.moveTo(-400, -300); g.lineTo(lw + 30, -300); g.bezierCurveTo(lw + 70, H * .3, lw - 30, H * .7, lw - 60, H + 300); g.lineTo(-400, H + 300); g.fill();
      g.strokeStyle = rgba(lit, .22); g.lineWidth = 6; g.beginPath(); g.moveTo(lw + 30, -300); g.bezierCurveTo(lw + 70, H * .3, lw - 30, H * .7, lw - 60, H + 300); g.stroke();
      for (let i = 0; i < 4; i++) { const yy = 140 + i * 230; g.fillStyle = "#0d1118"; rr(g, lw - 60, yy, 70, 40, 10); g.fill(); } }
    if (o.right) { const rw = W - (o.rw ?? 80); g.fillStyle = c; g.beginPath(); g.moveTo(W + 400, -300); g.lineTo(rw - 20, -300); g.bezierCurveTo(rw - 70, H * .35, rw + 20, H * .7, rw + 50, H + 300); g.lineTo(W + 400, H + 300); g.fill();
      g.strokeStyle = rgba(lit, .18); g.lineWidth = 6; g.beginPath(); g.moveTo(rw - 20, -300); g.bezierCurveTo(rw - 70, H * .35, rw + 20, H * .7, rw + 50, H + 300); g.stroke(); }
    if (o.top) { g.lineCap = "round"; for (const [x0, x1, d, w, col] of [[-100, W * .55, 120, 26, "#07090d"], [W * .3, W * 1.1, 90, 18, "#0b0e14"], [W * .7, W + 200, 140, 34, "#06080b"]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, -40); g.quadraticCurveTo((x0 + x1) / 2, -40 + d, x1, -40); g.stroke(); } g.lineCap = "butt"; }
    if (o.bottom) { const by = H - (o.bh ?? 90); g.fillStyle = c; g.beginPath(); g.moveTo(-400, H + 300); g.lineTo(-400, by + 30); g.quadraticCurveTo(W * .5, by - 30, W + 400, by + 40); g.lineTo(W + 400, H + 300); g.fill();
      g.strokeStyle = rgba(lit, .25); g.lineWidth = 5; g.beginPath(); g.moveTo(-400, by + 30); g.quadraticCurveTo(W * .5, by - 30, W + 400, by + 40); g.stroke();
      if (o.bokeh) { const R = rng(o.bokeh); for (let i = 0; i < 9; i++) { const bx = R() * W, cl = ["#3fd17a", "#ffcf5a", "#7fd8ff", "#ff5a4a"][i % 4]; glow(g, bx, by + 40 + R() * 40, 26, cl, .5); } } }
    if (o.fn) o.fn(g);
  }, { blur: o.blur ?? 9, slot: 4 });
}

// =====================================================================================
// crew capsule (Orion / Dragon inspired): quilted pressure hull, sweeping glass console, contoured couches
// =====================================================================================
const REC = .36, CAP_APEX = [W * 1.25, -H * .55], CAP_PORT = [W * .9, H * .3, 64];
function capHull(g) {
  const cv = cached("cap:hull", Math.ceil(W * 1.6), Math.ceil(H * 1.45), (s) => {
    s.translate(W * .3, H * .2); const X0 = -W * .3, Y0 = -H * .2, X1 = W * 1.3, Y1 = H * 1.25, [ax, ay] = CAP_APEX, R = rng(77);
    s.fillStyle = "#262b33"; s.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    // quilted padding: annular panels around the nose (docking hatch, upper right)
    const base = "#454d59";
    for (let r0 = 420; r0 < 3300; r0 += 132) { const r1 = r0 + 132, n = Math.ceil(r0 * 1.65 / 150), A0 = 1.4, A1 = 3.15;
      for (let j = 0; j < n; j++) { const a0 = A0 + j / n * (A1 - A0), a1 = a0 + (A1 - A0) / n, gp = 1.6, ra = r0 + gp, rb = r1 - gp, aa = a0 + gp / r0, ab = a1 - gp / r0, rm = (ra + rb) / 2, am = (aa + ab) / 2;
        const cx = ax + Math.cos(am) * rm, cy = ay + Math.sin(am) * rm; if (cx < X0 - 200 || cx > X1 + 200 || cy < Y0 - 200 || cy > Y1 + 200) continue;
        const col = shade(base, (R() - .5) * .07);
        s.beginPath(); s.arc(ax, ay, rb, aa, ab); s.arc(ax, ay, ra, ab, aa, true); s.closePath();
        s.fillStyle = rgrad(s, cx - 8, cy - 10, 2, Math.max(rb - ra, rm * (ab - aa)) * .78, [[0, shade(base, .13)], [.55, col], [1, shade(base, -.42)]]); s.fill();
        // diamond quilting + stitching
        const P = (r, a) => [ax + Math.cos(a) * r, ay + Math.sin(a) * r], q = [P(rm, aa + .004), P(rb - 4, am), P(rm, ab - .004), P(ra + 4, am)];
        s.strokeStyle = "rgba(0,0,0,.13)"; s.lineWidth = 1.4; poly(s, q); s.stroke(); s.strokeStyle = "rgba(255,255,255,.04)"; s.lineWidth = 1; s.save(); s.translate(.8, 1.2); poly(s, q); s.stroke(); s.restore();
        s.strokeStyle = "rgba(230,232,236,.12)"; s.setLineDash([5, 4]); s.lineWidth = 1.1; s.beginPath(); s.arc(ax, ay, rb - 7, aa + 6 / r0, ab - 6 / r0); s.stroke(); s.beginPath(); s.arc(ax, ay, ra + 7, aa + 6 / r0, ab - 6 / r0); s.stroke(); s.setLineDash([]); } }
    // structural ring band + cable loom following the hull
    const rb0 = 1720; s.lineWidth = 40; s.strokeStyle = "#252b35"; s.beginPath(); s.arc(ax, ay, rb0, 1.2, 3.3); s.stroke(); s.lineWidth = 3; s.strokeStyle = "rgba(255,255,255,.12)"; s.beginPath(); s.arc(ax, ay, rb0 - 19, 1.2, 3.3); s.stroke(); s.strokeStyle = "rgba(0,0,0,.5)"; s.beginPath(); s.arc(ax, ay, rb0 + 20, 1.2, 3.3); s.stroke();
    for (let a = 1.22; a < 3.3; a += .028) { const x = ax + Math.cos(a) * (rb0 + 8), y = ay + Math.sin(a) * (rb0 + 8); screw(s, x, y, 2.6); }
    ["#1a1e26", "#2a3a52", "#c46a2a"].forEach((c, i) => { s.strokeStyle = c; s.lineWidth = 7; s.beginPath(); s.arc(ax, ay, 1240 + i * 7, 1.3, 3.25); s.stroke(); });
    for (let a = 1.32; a < 3.25; a += .05) { const x = ax + Math.cos(a) * 1247, y = ay + Math.sin(a) * 1247; s.save(); s.translate(x, y); s.rotate(a); s.fillStyle = "#d8d8d0"; s.fillRect(-12, -2, 24, 4); s.restore(); }
    // docking hatch in the nose
    s.fillStyle = "#1a1e25"; circle(s, ax, ay, 300); s.fill(); s.strokeStyle = "#8a93a2"; s.lineWidth = 22; circle(s, ax, ay, 286); s.stroke(); s.strokeStyle = "rgba(255,255,255,.25)"; s.lineWidth = 2; circle(s, ax, ay, 296); s.stroke();
    s.save(); circle(s, ax, ay, 268); s.clip(); s.lineWidth = 16; for (let a = 0; a < TAU; a += .16) { s.strokeStyle = Math.floor(a / .16) % 2 ? "#d9a92a" : "#16181c"; s.beginPath(); s.arc(ax, ay, 262, a, a + .16); s.stroke(); } s.fillStyle = lgrad(s, ax - 250, ay, ax + 100, ay + 250, [[0, "#6a7380"], [1, "#2a3038"]]); circle(s, ax, ay, 252); s.fill(); s.restore();
    tubeH(s, ax - 230, ax - 60, ay + 170, 9, "#c9ced6"); tag(s, ax - 250, ay + 196, "HATCH · PUSH TO OPEN", "#d9a92a", "#16181c", 12);
    // porthole bezel (glass content drawn live)
    const [px, py, pr] = CAP_PORT; s.fillStyle = "rgba(0,0,0,.55)"; circle(s, px + 4, py + 8, pr + 34); s.fill();
    s.fillStyle = rgrad(s, px - 20, py - 25, pr * .6, pr + 34, [[0, "#9aa3b0"], [.75, "#5f6875"], [1, "#2a3038"]]); circle(s, px, py, pr + 30); s.fill();
    s.fillStyle = "#0c0f14"; circle(s, px, py, pr + 6); s.fill(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; screw(s, px + Math.cos(a) * (pr + 19), py + Math.sin(a) * (pr + 19), 2.6); }
    tubeV(s, px - pr - 70, py - 70, py + 80, 7, "#c9ced6"); tag(s, px - 38, py + pr + 40, "WINDOW 3", "#1d222b", "#cfd6e2", 11);
    // cargo net with stowed bags (behind the near couch)
    bayBags(s, W * .82, H * .55, 460, 420, rng(5), { wall: "#3a414c" });
    bayBags(s, -W * .12, H * .42, 420, 380, rng(9), { wall: "#3a414c" });
    // fire port, labels, hand holds
    s.fillStyle = "#11151b"; circle(s, W * .66, H * .2, 16); s.fill(); s.strokeStyle = "#e0412f"; s.lineWidth = 4; s.stroke(); tag(s, W * .66 - 34, H * .2 + 24, "FIRE PORT", "#e0412f", "#fff", 11);
    tag(s, W * .5, H * .1, "O₂ ISOL ▸", "#ddd8c8", "#1b2030", 12); tag(s, W * .2, H * .78, "CREW 2 STOW", "#ddd8c8", "#1b2030", 12);
    for (const [hx, hy, a] of [[W * .72, H * .45, .4], [W * .45, H * .7, .2], [W * 1.12, H * .82, -.3]]) { s.save(); s.translate(hx, hy); s.rotate(a); s.strokeStyle = "rgba(0,0,0,.4)"; s.lineWidth = 13; s.lineCap = "round"; s.beginPath(); s.moveTo(-46, 6); s.lineTo(-40, -18); s.lineTo(40, -18); s.lineTo(46, 6); s.stroke(); s.strokeStyle = "#c9a23a"; s.lineWidth = 10; s.beginPath(); s.moveTo(-46, 0); s.lineTo(-40, -24); s.lineTo(40, -24); s.lineTo(46, 0); s.stroke(); s.strokeStyle = "rgba(255,255,255,.35)"; s.lineWidth = 2; s.beginPath(); s.moveTo(-38, -28); s.lineTo(38, -28); s.stroke(); s.lineCap = "butt"; s.restore(); }
    // baked light: console side + floor fall into shadow, soft vignette
    s.fillStyle = lgrad(s, X0, 0, W * .62, 0, [[0, "rgba(0,0,0,.55)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(X0, Y0, W * .62 - X0, Y1 - Y0);
    s.fillStyle = lgrad(s, 0, H * .7, 0, Y1, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.65)"]]); s.fillRect(X0, H * .7, X1 - X0, Y1 - H * .7);
    s.fillStyle = rgrad(s, W * .7, H * .4, H * .3, W, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.5)"]]); s.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  });
  g.drawImage(cv, -W * .3, -H * .2);
}
function capPort(g, S, mode, t) {
  const [px, py, pr] = CAP_PORT; g.save(); circle(g, px, py, pr); g.clip(); g.fillStyle = "#01030a"; g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  if (mode === "shake") { g.fillStyle = lgrad(g, 0, py - pr, 0, py + pr, [[0, "#050a1c"], [.6, "#1d3f7a"], [1, "#6a9ad6"]]); g.fillRect(px - pr, py - pr, pr * 2, pr * 2); glow(g, px - pr * .4, py + pr, pr * 1.2, "#ffb070", .35 + .15 * noise1(t * 9)); }
  else if (mode === "pencil" || mode === "calm") { const R = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${R() * .8})`; g.fillRect(px - pr + R() * pr * 2, py - pr + R() * pr * 2, 1.4, 1.4); }
    drawPlanet(g, S.planets, px + pr * .5, py + pr * 2.25, pr * 2.6, { rot: 1.8 + t * .01, tilt: .2, sun: [-.7, -.3, .65], cloudRot: t * .004 }); }
  else { const R = rng(4); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${R() * .85})`; g.fillRect(px - pr + R() * pr * 2, py - pr + R() * pr * 2, 1.4, 1.4); } drawPlanet(g, S.planets, px + pr * .2, py - pr * .1, pr * .36, { rot: 2.6 + t * .02, tilt: .4, sun: [-.7, .2, .7], cloudRot: t * .01 }); }
  g.fillStyle = lgrad(g, px - pr, py - pr, px + pr, py + pr, [[0, "rgba(180,210,255,.10)"], [.45, "rgba(180,210,255,0)"], [.55, "rgba(180,210,255,.06)"], [1, "rgba(180,210,255,0)"]]); g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  g.restore(); g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 2; g.beginPath(); g.arc(px, py, pr + 2, 3.5, 4.6); g.stroke();
}
// LED cove on the ring band + console spill; flick = rumble flicker (1 steady)
function capLights(g, t, flick, mode) {
  const [ax, ay] = CAP_APEX, warm = mode === "shake" ? "#ffb57a" : "#ffd9a8";
  g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  g.strokeStyle = rgba(warm, .06 * flick); g.lineWidth = 220; g.beginPath(); g.arc(ax, ay, 1600, 1.3, 3.2); g.stroke();
  g.strokeStyle = rgba(warm, .16 * flick); g.lineWidth = 30; g.beginPath(); g.arc(ax, ay, 1690, 1.3, 3.2); g.stroke();
  g.strokeStyle = rgba(warm, .85 * flick); g.lineWidth = 3.5; g.beginPath(); g.arc(ax, ay, 1697, 1.3, 3.2); g.stroke();
  g.restore();
  pool(g, W * .3, H * .32, 1000, 520, "#6fb8ff", .14 * flick); pool(g, W * .95, H * .75, 800, 500, warm, .1 * flick);
  if (mode === "shake") pool(g, W * .1, -60, 600, 360, "#ff4a30", (.1 + .08 * Math.sin(t * 7)) * flick);
}
function capConsole(g, S, mode, t, gk, flick, gv) {
  const m = -.1107, yl = x => 425 + m * (x + 672);
  const cv = cached("cap:console", Math.ceil(W * 1.75), 700, (s) => {
    s.translate(W * .35, 170); const R = rng(21);
    // soft shadow the console throws below its lip
    s.fillStyle = "rgba(0,0,0,.35)"; s.beginPath(); s.moveTo(-W * .35, yl(-W * .35) + 6); s.lineTo(1180, yl(1180) + 6); s.quadraticCurveTo(1300, 120, 1360, -60); s.lineTo(1420, -60); s.quadraticCurveTo(1360, 170, 1180, yl(1180) + 70); s.lineTo(-W * .35, yl(-W * .35) + 80); s.fill();
    // body
    s.beginPath(); s.moveTo(-W * .35, -170); s.lineTo(1340, -170); s.quadraticCurveTo(1330, 110, 1180, yl(1180)); s.lineTo(-W * .35, yl(-W * .35)); s.closePath();
    s.fillStyle = lgrad(s, 0, -170, 0, 380, [[0, "#07090d"], [.6, "#161b23"], [1, "#232a35"]]); s.fill();
    s.save(); s.clip();
    for (let k = 1; k < 5; k++) { s.strokeStyle = "rgba(0,0,0,.5)"; s.lineWidth = 2; s.beginPath(); s.moveTo(-W * .35, yl(-W * .35) - 210 - k * 44); s.lineTo(1300, yl(1300) - 210 - k * 44); s.stroke(); s.strokeStyle = "rgba(255,255,255,.04)"; s.lineWidth = 1; s.beginPath(); s.moveTo(-W * .35, yl(-W * .35) - 208 - k * 44); s.lineTo(1300, yl(1300) - 208 - k * 44); s.stroke(); }
    // upper switch clusters + placards
    for (let c = 0; c < 7; c++) { const cx = -380 + c * 230, cy = yl(cx) - 250; if (cy < -150) continue; s.save(); s.translate(cx, cy); s.transform(1, m, 0, 1, 0, 0);
      raised(s, -90, -34, 180, 62, 6, "#1d232d", .08); for (let i = 0; i < 5; i++) { s.fillStyle = "#0b0e13"; rr(s, -78 + i * 34, -22, 20, 26, 3); s.fill(); s.strokeStyle = "#b9c0cc"; s.lineWidth = 3; s.lineCap = "round"; s.beginPath(); s.moveTo(-68 + i * 34, -8); s.lineTo(-68 + i * 34 + (R() < .5 ? -2 : 2), -22); s.stroke(); s.lineCap = "butt"; }
      s.fillStyle = "rgba(220,225,232,.5)"; s.font = `700 9px ${F.display}`; s.textAlign = "left"; s.fillText(["CABIN FAN", "O₂ FLOW", "LIGHTS", "COMM A", "THRUST", "PYRO ARM", "H₂O"][c], -80, 20); s.restore(); }
    // screen recesses
    for (const cx of [120, 500, 880]) { s.save(); s.translate(cx, yl(cx) - 112); s.transform(1, m, 0, 1, 0, 0); recess(s, -176, -94, 352, 188, 14, "#2a313c"); s.fillStyle = "#020509"; rr(s, -166, -84, 332, 168, 8); s.fill(); s.restore(); }
    s.restore();
    // rounded lip with backlit keys, highlight
    s.lineCap = "round"; s.strokeStyle = "#2c343f"; s.lineWidth = 30; s.beginPath(); s.moveTo(-W * .35, yl(-W * .35) - 12); s.lineTo(1180, yl(1180) - 12); s.quadraticCurveTo(1310, 110, 1325, -170); s.stroke();
    s.strokeStyle = "rgba(255,255,255,.22)"; s.lineWidth = 2.5; s.beginPath(); s.moveTo(-W * .35, yl(-W * .35) - 26); s.lineTo(1180, yl(1180) - 26); s.quadraticCurveTo(1296, 106, 1311, -170); s.stroke();
    s.strokeStyle = "rgba(0,0,0,.6)"; s.lineWidth = 3; s.beginPath(); s.moveTo(-W * .35, yl(-W * .35) + 3); s.lineTo(1180, yl(1180) + 3); s.stroke(); s.lineCap = "butt";
    for (const [hx, w2] of [[-240, 120], [330, 80], [700, 80]]) { s.save(); s.translate(hx, yl(hx) - 216); s.transform(1, m, 0, 1, 0, 0); tubeH(s, -w2 / 2, w2 / 2, 0, 7, "#9aa3b1"); s.restore(); }
  });
  g.drawImage(cv, -W * .35, -170);
  // live screens
  const scr = (cx, fn) => { g.save(); g.translate(cx, yl(cx) - 112); g.transform(1, m, 0, 1, 0, 0); rr(g, -166, -84, 332, 168, 8); g.clip(); g.translate(-166, -84); fn(g, 332, 168); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,255,255,.035)"; for (let y = 0; y < 168; y += 3) g.fillRect(0, y, 332, 1); g.fillStyle = lgrad(g, 0, 0, 332, 168, [[0, "rgba(255,255,255,.07)"], [.35, "rgba(255,255,255,0)"]]); g.fillRect(0, 0, 332, 168); g.restore(); };
  const roll = mode === "shake" ? Math.sin(t * 1.3) * .08 + noise1(t * 8) * .04 * gk : Math.sin(t * .2) * .3, pitch = mode === "shake" ? -30 + t * 3 : Math.sin(t * .15) * 12;
  scr(120, (m2, w, h) => scrOrbit(m2, w, h, t, mode));
  scr(500, (m2, w, h) => scrADI(m2, w, h, t, roll, pitch, mode));
  scr(880, (m2, w, h) => mode === "shake" ? scrG(m2, w, h, t, gv) : scrList(m2, w, h, t, mode));
  for (const cx of [120, 500, 880]) glow(g, cx, yl(cx) - 112, 260, mode === "shake" ? "#ff7a5a" : "#6fb8ff", .12 * flick);
  // backlit key row on the lip
  for (let i = 0; i < 46; i++) { const x = -560 + i * 38, y = yl(x) - 14, on = Math.sin(t * (.4 + (i % 5) * .3) + i * 1.7) > -.2, col = mode === "shake" && i % 7 === 3 ? "#ff5a4a" : ["#3fd17a", "#e9edf2", "#ffcf5a", "#7fd8ff"][i % 4];
    if (x > 1150) break; g.fillStyle = on ? rgba(col, .9 * flick) : "#151a21"; rr(g, x - 9, y - 4, 18, 8, 2); g.fill(); if (on && i % 3 === 0) glow(g, x, y, 16, col, .35 * flick); }
}
function scrOrbit(m, w, h, t, mode) {
  m.fillStyle = "#04101c"; m.fillRect(0, 0, w, h);
  m.strokeStyle = "rgba(127,216,255,.09)"; m.lineWidth = 1; for (let x = 0; x < w; x += 22) { m.beginPath(); m.moveTo(x, 0); m.lineTo(x, h); m.stroke(); } for (let y = 0; y < h; y += 22) { m.beginPath(); m.moveTo(0, y); m.lineTo(w, y); m.stroke(); }
  const ex = w * .2, ey = h * .66, mx = w * .86, my = h * .3;
  m.fillStyle = rgrad(m, ex - 5, ey - 5, 2, 18, [[0, "#6fc0ff"], [1, "#1a4a8a"]]); circle(m, ex, ey, 16); m.fill(); m.strokeStyle = "rgba(127,216,255,.4)"; m.lineWidth = 1; circle(m, ex, ey, 24); m.stroke();
  m.fillStyle = "#b9b4aa"; circle(m, mx, my, 8); m.fill();
  m.setLineDash([5, 4]); m.strokeStyle = "rgba(127,216,255,.75)"; m.lineWidth = 1.6; m.beginPath(); m.moveTo(ex + 24, ey); m.bezierCurveTo(w * .45, h * 1.0, w * .72, h * .02, mx - 10, my); m.stroke(); m.setLineDash([]);
  if (mode === "shake") { m.strokeStyle = "rgba(255,207,90,.9)"; m.lineWidth = 2; m.beginPath(); m.arc(ex, ey, 24, -.2, -.2 + clamp(t / 8) * 1.4); m.stroke(); }
  const u = mode === "shake" ? .0 : mode === "pencil" || mode === "calm" ? .03 : .38 + fract(t * .01) * .05, cx = bz(ex + 24, w * .45, w * .72, mx - 10, u), cy = bz(ey, h * 1.0, h * .02, my, u);
  if (mode !== "shake") { glow(m, cx, cy, 14, "#ffcf5a", .9); m.fillStyle = "#ffcf5a"; circle(m, cx, cy, 3); m.fill(); }
  m.fillStyle = "rgba(127,216,255,.85)"; m.font = `700 11px ${F.mono}`; m.textAlign = "left"; m.fillText(mode === "shake" ? "ASCENT · STAGE 1" : mode === "tortilla" || mode === "crumbs" ? "TRANS-LUNAR · DAY 2" : "ORBIT INSERTION", 8, 16);
  m.fillText("MET " + (mode === "shake" ? "00:01:" + String(Math.floor(10 + t)).padStart(2, "0") : mode === "tortilla" || mode === "crumbs" ? "1/09:" + String(14 + Math.floor(t / 60)).padStart(2, "0") : "00:10:" + String(Math.floor(2 + t)).padStart(2, "0")), 8, h - 10);
}
function scrADI(m, w, h, t, roll, pitch, mode) {
  m.fillStyle = "#04080f"; m.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, r = h * .4;
  m.save(); circle(m, cx, cy, r); m.clip(); m.translate(cx, cy); m.rotate(roll);
  m.fillStyle = "#2a6aa8"; m.fillRect(-r * 2, -r * 3 + pitch, r * 4, r * 3); m.fillStyle = "#7a5026"; m.fillRect(-r * 2, pitch, r * 4, r * 3);
  m.strokeStyle = "#fff"; m.lineWidth = 2; m.beginPath(); m.moveTo(-r * 2, pitch); m.lineTo(r * 2, pitch); m.stroke();
  m.lineWidth = 1.2; m.strokeStyle = "rgba(255,255,255,.8)"; for (let i = -4; i <= 4; i++) { if (!i) continue; const y = pitch - i * 14, l = i % 2 ? 12 : 24; m.beginPath(); m.moveTo(-l, y); m.lineTo(l, y); m.stroke(); }
  m.restore();
  m.fillStyle = rgrad(m, cx - r * .4, cy - r * .5, r * .1, r * 1.1, [[0, "rgba(255,255,255,.18)"], [.6, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.55)"]]); circle(m, cx, cy, r); m.fill();
  m.strokeStyle = "#5a6474"; m.lineWidth = 4; circle(m, cx, cy, r + 2); m.stroke();
  for (let i = -6; i <= 6; i++) { const a = -Math.PI / 2 + i * .17; m.strokeStyle = "rgba(255,255,255,.7)"; m.lineWidth = 1.4; m.beginPath(); m.moveTo(cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5)); m.lineTo(cx + Math.cos(a) * (r + (i % 3 ? 10 : 15)), cy + Math.sin(a) * (r + (i % 3 ? 10 : 15))); m.stroke(); }
  m.strokeStyle = "#ffcf3a"; m.lineWidth = 3.5; m.beginPath(); m.moveTo(cx - 40, cy); m.lineTo(cx - 14, cy); m.lineTo(cx, cy + 10); m.lineTo(cx + 14, cy); m.lineTo(cx + 40, cy); m.stroke();
  // side tapes
  for (const [x0, v, lab] of [[10, mode === "shake" ? 900 + t * 300 : 7790, "VEL"], [w - 54, mode === "shake" ? 12 + t * 6 : 186, "ALT"]]) { m.fillStyle = "rgba(10,20,34,.9)"; m.fillRect(x0, 14, 44, h - 28); m.strokeStyle = "rgba(127,216,255,.5)"; m.lineWidth = 1; for (let k = 0; k < 9; k++) { const y = 14 + fract(v * .01 + k / 9) * (h - 28); m.beginPath(); m.moveTo(x0, y); m.lineTo(x0 + 10, y); m.stroke(); }
    m.fillStyle = "#e9edf2"; m.font = `700 10px ${F.mono}`; m.textAlign = "center"; m.fillText(lab, x0 + 22, 11); m.fillStyle = "#000"; m.fillRect(x0, h / 2 - 9, 44, 18); m.fillStyle = "#7fd8ff"; m.fillText(String(Math.round(v)), x0 + 22, h / 2 + 4); }
}
function scrList(m, w, h, t, mode) {
  m.fillStyle = "#06101a"; m.fillRect(0, 0, w, h); m.fillStyle = "rgba(127,216,255,.18)"; m.fillRect(0, 0, w, 24);
  m.fillStyle = "#cfe8ff"; m.font = `700 11px ${F.display}`; m.textAlign = "left"; m.fillText(mode === "tortilla" || mode === "crumbs" ? "CHECKLIST · CABIN CONFIG" : "CHECKLIST · POST-INSERTION", 10, 16);
  const items = mode === "tortilla" || mode === "crumbs" ? ["MEAL PREP", "TRASH STOW", "AIR FILTER CHECK", "CO₂ SCRUB", "SLEEP CONFIG"] : ["ENGINE CUT-OFF", "CABIN PRESS", "HARNESS RELEASE", "O₂ FLOW", "COMM CHECK"], done = Math.floor(t * .8) + 1;
  items.forEach((s, i) => { const y = 40 + i * 25, ok = i < done; if (i === Math.min(done, 4)) { m.fillStyle = "rgba(255,207,90,.14)"; m.fillRect(4, y - 12, w - 8, 22); }
    m.strokeStyle = ok ? "#6be38a" : "rgba(207,232,255,.5)"; m.lineWidth = 1.5; m.strokeRect(12, y - 7, 12, 12); if (ok) { m.strokeStyle = "#6be38a"; m.lineWidth = 2; m.beginPath(); m.moveTo(14, y - 1); m.lineTo(17, y + 3); m.lineTo(23, y - 5); m.stroke(); }
    m.fillStyle = ok ? "rgba(207,232,255,.6)" : "#e9f4ff"; m.font = `600 12px ${F.display}`; m.fillText(s, 34, y + 4); m.fillStyle = ok ? "#6be38a" : "rgba(207,232,255,.35)"; m.textAlign = "right"; m.fillText(ok ? "DONE" : "—", w - 12, y + 4); m.textAlign = "left"; });
}
function scrG(m, w, h, t, gv) {
  m.fillStyle = "#150607"; m.fillRect(0, 0, w, h); m.fillStyle = "rgba(255,90,74,.22)"; m.fillRect(0, 0, w, 24);
  m.fillStyle = "#ffd0c8"; m.font = `700 11px ${F.display}`; m.textAlign = "left"; m.fillText("ACCELERATION · CREW LOAD", 10, 16);
  m.fillStyle = "#ff7a5a"; m.font = `700 64px ${F.mono}`; m.textAlign = "left"; m.fillText(gv.toFixed(1), 16, 104); m.font = `700 22px ${F.mono}`; m.fillText("G", 136, 104);
  for (let i = 0; i < 16; i++) { const on = i / 16 < gv / 4; m.fillStyle = on ? (i > 11 ? "#ff5a4a" : i > 7 ? "#ffcf5a" : "#6be38a") : "rgba(255,255,255,.08)"; m.fillRect(176 + (i % 4) * 36, 120 - Math.floor(i / 4) * 24 - 10, 30, 18); }
  m.fillStyle = "rgba(255,208,200,.7)"; m.font = `700 11px ${F.mono}`; m.fillText("THRUST 100%   VEL " + Math.round(900 + t * 300) + " m/s", 16, h - 14);
}
// contoured couch, local frame facing +x, hip at 0,0 (unscaled rig units)
function capCouch(g, col) {
  const dk = "#22272f", lt = shade(col, .18);
  g.fillStyle = "#11151b"; rr(g, -80, 40, 210, 14, 7); g.fill(); g.save(); g.translate(-34, 46); g.rotate(.32); g.fillStyle = "#1a1f27"; rr(g, -9, 0, 18, 220, 6); g.fill(); g.fillStyle = "#8a93a2"; rr(g, -5, 60, 10, 90, 4); g.fill(); g.restore();
  g.save(); g.translate(96, 46); g.rotate(-.2); g.fillStyle = "#1a1f27"; rr(g, -8, 0, 16, 200, 6); g.fill(); g.restore();
  // backrest shell + bolster
  g.fillStyle = dk; g.beginPath(); g.moveTo(-20, 34); g.bezierCurveTo(-72, 34, -92, -40, -90, -150); g.bezierCurveTo(-88, -232, -78, -266, -50, -270); g.lineTo(-26, -264); g.bezierCurveTo(-22, -200, -18, -60, 0, 6); g.closePath(); g.fill();
  g.fillStyle = lgrad(g, -86, 0, -24, 0, [[0, shade(col, -.25)], [.55, col], [1, lt]]); g.beginPath(); g.moveTo(-26, 20); g.bezierCurveTo(-64, 18, -78, -40, -76, -150); g.bezierCurveTo(-74, -222, -66, -248, -46, -252); g.lineTo(-34, -248); g.bezierCurveTo(-32, -190, -28, -60, -12, 4); g.closePath(); g.fill();
  for (const yy of [-210, -160, -110, -60]) { g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-74, yy); g.quadraticCurveTo(-54, yy + 5, -32, yy + 2); g.stroke(); g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-74, yy + 2); g.quadraticCurveTo(-54, yy + 7, -32, yy + 4); g.stroke(); }
  // headrest with side wings
  g.fillStyle = dk; rr(g, -112, -360, 82, 124, 32); g.fill(); g.fillStyle = lgrad(g, -108, 0, -36, 0, [[0, shade(col, -.2)], [1, lt]]); rr(g, -104, -350, 66, 104, 28); g.fill();
  g.fillStyle = "rgba(255,255,255,.12)"; rr(g, -98, -344, 8, 70, 4); g.fill(); g.fillStyle = shade(col, -.3); rr(g, -46, -352, 18, 108, 9); g.fill();
  // seat + leg pan following the raised thighs
  g.fillStyle = dk; g.beginPath(); g.moveTo(-44, 8); g.lineTo(78, -30); g.quadraticCurveTo(92, -20, 84, -2); g.lineTo(-30, 44); g.closePath(); g.fill();
  g.fillStyle = lgrad(g, 0, -30, 0, 40, [[0, lt], [1, shade(col, -.25)]]); g.beginPath(); g.moveTo(-38, 14); g.lineTo(74, -22); g.quadraticCurveTo(82, -16, 78, -6); g.lineTo(-28, 32); g.closePath(); g.fill();
  // footrest
  g.fillStyle = "#1a1f27"; g.save(); g.translate(70, 0); g.rotate(.15); rr(g, -5, 0, 10, 56, 4); g.fill(); g.restore(); g.fillStyle = lgrad(g, 0, 50, 0, 66, [[0, "#6a7383"], [1, "#2a3038"]]); rr(g, 36, 50, 82, 14, 6); g.fill();
}
function capHarness(g, slack, gk) {
  const web = "#3a4452", edge = "rgba(255,255,255,.18)", bx = 28, by = -14, d = slack * 18;
  g.lineCap = "round";
  for (const [x0, y0, w] of [[-34, -118, 11], [-14, -122, 12]]) { g.strokeStyle = web; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + bx) / 2 + 10 + d, (y0 + by) / 2 - 6 + d, bx, by); g.stroke(); g.strokeStyle = edge; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0 + 3, y0); g.quadraticCurveTo((x0 + bx) / 2 + 13 + d, (y0 + by) / 2 - 7 + d, bx + 3, by); g.stroke(); }
  g.strokeStyle = web; g.lineWidth = 11; g.beginPath(); g.moveTo(-40, -4); g.quadraticCurveTo(-6, -6 + d * .5, bx, by); g.lineTo(70, -26); g.stroke(); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx - 6, by + 16, bx - 10, by + 30); g.stroke();
  g.lineCap = "butt";
  for (const [x, y] of [[-6, -86], [4, -96]]) { g.fillStyle = "#9aa3b1"; rr(g, x - 7, y - 4, 14, 8, 2); g.fill(); }
  g.fillStyle = rgrad(g, bx - 3, by - 4, 1, 11, [[0, "#b9c0cc"], [1, "#3a404a"]]); circle(g, bx, by, 10); g.fill(); g.strokeStyle = "#20252c"; g.lineWidth = 1.5; circle(g, bx, by, 6); g.stroke(); g.fillStyle = "#b8372a"; circle(g, bx, by, 2.4); g.fill();
}
// world position of a point given in a couch-local frame (face left, reclined)
function capPt(x, y, sc, lx, ly) { const X = -lx * sc, Y = ly * sc, c = Math.cos(REC), s = Math.sin(REC); return [x + X * c - Y * s, y + X * s + Y * c]; }
// G4a: the rescue capsule interior with eight empty couches; seat numbers light up one by one (used by scenes_ext capsuleSeats)
const SEATS8 = [[W * .2, H * .6, .78], [W * .37, H * .58, .78], [W * .54, H * .56, .78], [W * .71, H * .54, .78], [W * .26, H * .95, 1.08], [W * .47, H * .93, 1.08], [W * .68, H * .91, 1.08], [W * .89, H * .89, 1.08]];
export function capSeats8(S, t, lit) {
  S.layer(2.3, g => { capHull(g); capPort(g, S, "calm", t); capLights(g, t, 1, "calm"); });
  S.layer(1.45, g => capConsole(g, S, "calm", t, 0, 1, 1));
  S.layer(1.12, g => SEATS8.forEach(([x, y, sc], i) => {
    g.save(); g.translate(x, y); g.rotate(REC); g.save(); g.scale(-sc, sc); capCouch(g, i < 4 ? "#5d646f" : "#767d88"); capHarness(g, 1, 0); g.restore();
    const on = i < lit, [tx, ty] = [-40 * sc, -300 * sc];
    g.fillStyle = on ? "rgba(127,216,255,.95)" : "rgba(20,26,36,.85)"; rr(g, tx - 26 * sc, ty - 18 * sc, 52 * sc, 36 * sc, 8 * sc); g.fill();
    if (on) glow(g, tx, ty, 70 * sc, "#7fd8ff", .45);
    text(g, String(i + 1), tx, ty, { font: F.mono, size: 26 * sc, w: 700, col: on ? "#08121e" : "rgba(255,255,255,.45)" });
    g.restore(); }));
}
const CAPCREW = [["kenji", W * .27, H * .6, .9, 1, "#6a717c"], ["amara", W * .55, H * .57, .86, 1, "#6a717c"], ["cmdr", W * .36, H * .88, 1.3, 0, "#767d88"], ["you", W * .75, H * .9, 1.36, 0, "#767d88"]];
function pencilDraw(g, x, y, a, s = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.25)"; rr(g, -58, -4, 124, 14, 3); g.fill();
  g.fillStyle = lgrad(g, 0, -7, 0, 7, [[0, "#ffe27a"], [.33, "#ffd23a"], [.34, "#f2b81e"], [.66, "#e3a414"], [.67, "#c98c0e"], [1, "#a8740a"]]); g.fillRect(-48, -7, 96, 14);
  g.fillStyle = lgrad(g, 0, -7, 0, 7, [[0, "#d9dde3"], [.5, "#9aa3b1"], [1, "#5a6372"]]); g.fillRect(-60, -7.5, 14, 15); g.fillStyle = "rgba(0,0,0,.25)"; for (let i = 0; i < 3; i++) g.fillRect(-57 + i * 4, -7.5, 1.2, 15);
  g.fillStyle = "#e88a9a"; rr(g, -74, -7, 16, 14, 4); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-72, -6, 12, 3);
  g.fillStyle = "#f0cfa4"; g.beginPath(); g.moveTo(48, -7); g.lineTo(72, -1.5); g.lineTo(72, 1.5); g.lineTo(48, 7); g.closePath(); g.fill(); g.fillStyle = "#2a2a30"; g.beginPath(); g.moveTo(66, -2.6); g.lineTo(76, 0); g.lineTo(66, 2.6); g.fill();
  g.restore(); }
function plush(g, x, y, a, s = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.fillStyle = rgrad(g, -8, -10, 2, 34, [[0, "#9fd6ff"], [1, "#2a6aa8"]]); ell(g, 0, 0, 26, 30); g.fill();
  g.fillStyle = "#e9edf2"; ell(g, 2, 8, 14, 16); g.fill(); g.fillStyle = "#3f9a45"; ell(g, -10, -14, 9, 6, -.5); g.fill(); ell(g, 12, -6, 7, 5, .4); g.fill();
  g.fillStyle = "#1b1e24"; circle(g, -7, -4, 3.4); g.fill(); circle(g, 8, -4, 3.4); g.fill(); g.fillStyle = "#fff"; circle(g, -6, -5, 1.2); g.fill(); circle(g, 9, -5, 1.2); g.fill();
  g.strokeStyle = "#1b1e24"; g.lineWidth = 2; g.beginPath(); g.arc(1, 2, 5, .3, Math.PI - .3); g.stroke(); g.fillStyle = "#2a6aa8"; ell(g, -24, 6, 8, 5, .6); g.fill(); ell(g, 25, 6, 8, 5, -.6); g.fill(); g.restore(); }

const CAPSULE_SCENE = {
  grade: { bloom: .62, temp: .02, con: 1.1, vig: .8 },
  draw(S, sh) {
    const { t, p } = S, d = S.dur, mode = sh.shake ? "shake" : sh.pencil ? "pencil" : sh.calm ? "calm" : sh.tortilla ? "tortilla" : "crumbs";
    let gk = 0, vib = 0; const cut = 1.3;
    if (mode === "shake") { gk = sstep(0, 2, t); vib = .5 + .5 * gk; }
    if (mode === "pencil") { vib = 1 - sstep(cut - .1, cut + .12, t); gk = vib * .8; }
    if (mode === "calm") { vib = .55 * (1 - sstep(.15, .6, t)); gk = vib * 1.2; }
    const zg = 1 - clamp(gk), flick = 1 - vib * (.14 + .14 * noise1(t * 21)), gv = lerp(1, 3, E.out3(clamp((t - .2) / 2.6)));
    const CM = { shake: { from: { x: 20, y: 30, z: 1.04 }, to: { x: 70, y: 40, z: 1.13 } }, pencil: { from: { x: 430, y: 200, z: 1.5 }, to: { x: 420, y: 150, z: 1.62 } },
      calm: { from: { x: 80, y: 10, z: 1.12 }, to: { x: 30, y: -10, z: 1.02 } }, tortilla: { from: { x: -30, y: 10, z: 1.0 }, to: { x: 50, y: 0, z: 1.08 } }, crumbs: { from: { x: 470, y: 120, z: 1.3 }, to: { x: 520, y: 90, z: 1.42 } } };
    S.cam = camAt(CM[mode], p); if (vib > 0) S.cam = add(S.cam, shake(t, 15 * vib, 5));
    S.layer(2.3, g => { capHull(g); capPort(g, S, mode, t); capLights(g, t, flick, mode);
      if (mode !== "shake") { const [px, py] = CAP_PORT; g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, px, py, px - 900, py + 600, [[0, "rgba(200,225,255,.09)"], [1, "rgba(200,225,255,0)"]]); g.beginPath(); g.moveTo(px - 40, py - 50); g.lineTo(px + 40, py + 40); g.lineTo(px - 700, py + 900); g.lineTo(px - 1100, py + 500); g.closePath(); g.fill(); g.restore(); } });
    S.layer(1.45, g => capConsole(g, S, mode, t, gk, flick, gv));
    S.layer(1.12, g => {
      // zero-g indicator plush on a string under the console
      const ax = W * .47, ay = H * .2, len = 120, jit = noise1(t * 14) * 10 * vib;
      if (zg < .5) { const a = Math.PI / 2 - REC + jit * .01, px = ax + Math.cos(a) * len + jit, py = ay + Math.sin(a) * len; g.strokeStyle = "rgba(230,230,220,.8)"; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(px, py); g.stroke(); plush(g, px, py + 24, -REC * .6 + jit * .02); }
      else { const k = mode === "calm" ? E.out3(inv(.4, 3.5, t)) : 1, a = lerp(Math.PI / 2 - REC, -1.2 + Math.sin(t * .35) * .5, k), r2 = len * lerp(1, .8, k), px = ax + Math.cos(a) * r2, py = ay + Math.sin(a) * r2;
        g.strokeStyle = "rgba(230,230,220,.75)"; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + px) / 2 + 30 * k, (ay + py) / 2 + 26 * k, px, py); g.stroke(); plush(g, px, py, t * .25 * k + Math.sin(t * .6) * .2); }
      const L0 = { a: -.55, rim: mode === "shake" ? "#ffcaa0" : "#a8dcff", rimA: .85 * flick, amt: .46, shadow: "#0a0e1c", cel: .3 };
      CAPCREW.forEach(([k, x, y, sc, row, col], i) => {
        const P = A.sit(t + i * 1.7, i); P.legF = [1.78, 1.5]; P.legB = [1.72, 1.42]; P.armF = [.5, .5]; P.armB = [.45, .55]; P.look = [.4, -.2]; P.head = 0;
        const strain = clamp(gk);
        if (strain > 0) { const tr = noise1(t * 11 + i * 5) * .05 * vib; P.smile = lerp(P.smile, .32, strain); P.open = .16 * strain; P.brow = -.85 * strain; P.lid = .5 * strain; P.head = -.22 * strain; P.lean = -.08 * strain;
          P.armF = [lerp(.5, .26, strain) + tr, lerp(.5, .22, strain)]; P.armB = [lerp(.45, .22, strain) - tr, .25]; P.look = [.3, -.3]; if (k === "cmdr") { P.brow = -.45 * strain; P.lid = .3 * strain; P.smile = lerp(.1, .05, strain); P.open = 0; } }
        if (zg > 0) { const fl = zg * E.io2(clamp(mode === "calm" ? (t - .4) / 2.5 : mode === "pencil" ? (t - cut) / 2.5 : 1));
          P.armF = [lerp(P.armF[0], 1.25 + Math.sin(t * .5 + i * 2) * .18, fl), lerp(P.armF[1], .7 + Math.sin(t * .4 + i) * .15, fl)]; P.armB = [lerp(P.armB[0], 1.0 + Math.sin(t * .45 + i) * .15, fl), lerp(P.armB[1], .8, fl)];
          P.smile = lerp(P.smile, .55, fl); P.brow = lerp(P.brow, .3, fl); P.lid = lerp(P.lid, 0, fl); P.head = lerp(P.head, -.05, fl); P.look = [.3 + Math.sin(t * .3 + i) * .4, -.4]; P.open = lerp(P.open, 0, fl); }
        let prop = null;
        if (mode === "pencil" && k === "you") { const pk = sstep(cut, cut + 1.6, t); P.look = [.75, lerp(.6, -.55, pk)]; P.head = lerp(.12, -.12, pk); P.brow = .55 * pk; P.open = .22 * pk; P.smile = lerp(.1, .45, sstep(cut + 1.2, d, t)); }
        if (mode === "calm") { if (k === "kenji") { P.look = [.9, -.8]; P.smile = .9 * zg; P.open = .25 * zg; } if (k === "amara") { P.open = .35 * zg * Math.abs(Math.sin(t * 5)); P.smile = 1 * zg; P.lid = .35 * zg; } }
        if (mode === "tortilla") { P.smile = .6; if (k === "you") { P.armF = [1.55, 1.25]; P.open = .32 * Math.max(0, Math.sin(t * 3.2)); P.look = [.6, .1];
            prop = (g2, hx, hy) => { g2.save(); g2.translate(hx + 10, hy - 14); g2.rotate(-.5); g2.fillStyle = "rgba(0,0,0,.2)"; ell(g2, 3, 4, 44, 30); g2.fill(); g2.fillStyle = rgrad(g2, -8, -8, 4, 50, [[0, "#f3dca8"], [.7, "#e2be7e"], [1, "#b98a4a"]]); ell(g2, 0, 0, 44, 30); g2.fill();
              g2.fillStyle = "rgba(140,90,40,.55)"; for (let j = 0; j < 9; j++) { circle(g2, -26 + (j * 17) % 50, -16 + (j * 11) % 30, 2.6); g2.fill(); } g2.fillStyle = "#6fae4a"; ell(g2, 18, -6, 16, 8, .3); g2.fill(); g2.fillStyle = "#d94a3a"; ell(g2, 26, 2, 10, 6); g2.fill(); g2.restore(); }; }
          else { P.look = [k === "cmdr" ? .9 : -.2, k === "kenji" ? -.5 : 0]; P.open = .2 * Math.max(0, Math.sin(t * 2 + i)); } }
        if (mode === "crumbs") { P.smile = -.1; P.brow = -.45; P.look = [.4, -.5]; if (k === "kenji") { P.lid = .75; P.armF = [2.35, 1.6]; P.brow = -.8; P.smile = -.35; } if (k === "you") { P.armF = [1.45, 1.1]; P.look = [.7, .2]; P.brow = -.6; P.open = .15;
            prop = (g2, hx, hy) => { g2.save(); g2.translate(hx + 8, hy - 14); g2.rotate(-.3); g2.fillStyle = "#c98a4a"; rr(g2, -30, -32, 60, 62, 18); g2.fill(); g2.fillStyle = rgrad(g2, -6, -6, 2, 34, [[0, "#f6e2b8"], [1, "#e0bf86"]]); rr(g2, -24, -24, 48, 48, 12); g2.fill(); g2.fillStyle = "rgba(170,120,60,.5)"; for (let j = 0; j < 10; j++) { circle(g2, -16 + (j * 13) % 34, -16 + (j * 7) % 34, 1.8); g2.fill(); } g2.restore(); }; } }
        g.save(); g.translate(x, y); g.rotate(REC);
        g.save(); g.scale(-sc, sc); capCouch(g, row ? shade(col, -.15) : col); g.restore();
        if (strain > 0) g.scale(1 + .02 * strain, 1 - .045 * strain);
        const light = row ? Object.assign({}, L0, { amt: .62, tint: "#06080f", tintA: .22 }) : L0;
        person(g, { x: 0, y: 0, sc, c: CREW[k], P, face: -1, slot: i, light, shadow: false, prop });
        g.save(); g.scale(-sc, sc); capHarness(g, zg, strain); g.restore();
        g.restore();
      });
      // B1: the pencil rests on your knee through the shaking, then floats up
      if (mode === "pencil") { const [x, y, sc] = [CAPCREW[3][1], CAPCREW[3][2], CAPCREW[3][3]], [kx, ky] = capPt(x, y, sc, 46, -40), pk = E.out2(inv(cut + .1, d, t)), jit = noise1(t * 30) * 3 * vib;
        pencilDraw(g, kx - 10 - pk * 120 + Math.sin(t * .9) * 6 * pk, ky - 6 + jit - pk * 140, lerp(-2.58, -2.58 + 1.3, pk) + Math.sin(t * .7) * .05 * pk, 1.15); }
      // zero-g clutter: checklist on a tether, water ball, a drifting pen
      if (zg > .5 && mode !== "pencil") { const k2 = mode === "calm" ? E.out3(inv(.4, 3.2, t)) : 1;
        const cx = W * .62 + Math.sin(t * .3) * 30, cy = lerp(H * .33, H * .26, k2) + Math.sin(t * .4) * 12; g.strokeStyle = "rgba(200,200,190,.6)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W * .66, H * .17); g.quadraticCurveTo(cx + 40, cy - 60, cx, cy); g.stroke();
        g.save(); g.translate(cx, cy); g.rotate(Math.sin(t * .35) * .4 + .2); g.fillStyle = "rgba(0,0,0,.3)"; rr(g, -36, -24, 76, 54, 4); g.fill(); g.fillStyle = "#e9e4d6"; rr(g, -38, -28, 76, 54, 4); g.fill(); g.fillStyle = "#e0412f"; g.fillRect(-38, -28, 76, 9); g.fillStyle = "rgba(30,40,60,.55)"; for (let j = 0; j < 4; j++) g.fillRect(-30, -12 + j * 9, 40 + (j % 2) * 14, 2.5); g.restore();
        const wx = W * .44 + Math.sin(t * .5) * 40, wy = H * .42 + Math.cos(t * .4) * 20, wb = Math.sin(t * 3.1) * .12; g.save(); g.translate(wx, wy); g.scale(1 + wb, 1 - wb); g.fillStyle = rgrad(g, -5, -6, 1, 18, [[0, "rgba(230,245,255,.75)"], [.6, "rgba(120,190,255,.35)"], [1, "rgba(80,150,230,.55)"]]); circle(g, 0, 0, 14); g.fill(); g.fillStyle = "rgba(255,255,255,.8)"; circle(g, -5, -5, 3); g.fill(); g.restore();
        if (mode !== "calm") pencilDraw(g, W * .2 + Math.sin(t * .2) * 50, H * .36 + Math.sin(t * .3) * 18, t * .3, .8); }
      // tortilla bag drifting
      if (mode === "tortilla") { const bx = W * .66 + Math.sin(t * .25) * 50, by = H * .3 + Math.cos(t * .3) * 18; g.save(); g.translate(bx, by); g.rotate(-.3 + Math.sin(t * .3) * .25); g.fillStyle = "rgba(0,0,0,.3)"; rr(g, -50, -30, 104, 70, 12); g.fill(); g.fillStyle = "rgba(220,230,240,.55)"; rr(g, -52, -34, 104, 68, 12); g.fill(); g.fillStyle = "#e9d6a8"; ell(g, 0, 2, 40, 22); g.fill(); g.fillStyle = "#e0412f"; rr(g, -30, -28, 60, 14, 4); g.fill(); g.fillStyle = "#fff"; g.font = `700 10px ${F.display}`; g.textAlign = "center"; g.fillText("TORTILLAS", 0, -18); g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(-46, -28, 6, 52); g.restore(); }
      // crumbs: a cloud shed by the bread, swirling toward the air-filter grille on the hull
      if (mode === "crumbs") { const R = rng(8), src = capPt(CAPCREW[3][1], CAPCREW[3][2], CAPCREW[3][3], -40, -150), vx = W * .9, vy = H * .62;
        for (let i = 0; i < 130; i++) { const life = fract(R() + t * (.05 + R() * .05)), sp = R(), u = E.io2(life), ang = R() * TAU, wob = 90 * sp * Math.sin(life * 6 + i);
          const x = lerp(src[0], R() < .55 ? vx : src[0] - 500 + R() * 400, u * (R() < .3 ? .4 : 1)) + Math.cos(ang) * (60 + wob), y = lerp(src[1], R() < .5 ? vy : src[1] - 260 + R() * 200, u) + Math.sin(ang) * (50 + wob * .6), s = 2 + R() * 5;
          g.save(); g.translate(x, y); g.rotate(t * (R() - .5) * 2 + i); g.fillStyle = R() < .5 ? "#d9b27a" : "#b78a50"; g.beginPath(); g.moveTo(-s, -s * .4); g.lineTo(s * .6, -s * .7); g.lineTo(s, s * .5); g.lineTo(-s * .4, s * .7); g.closePath(); g.fill(); g.restore(); } }
      if (zg > .3) motes(g, t, 17, 70, W * .2, H * .1, W * .7, H * .7, "#e8f0ff", .45 * zg);
    });
    // out-of-focus foreground: couch armrest + hand controller (bottom right), tether loop (top right)
    S.layer(Infinity, g => { g.translate(-S.cam.x * .3, -S.cam.y * .3); g.fillStyle = "#06080c"; g.beginPath(); g.moveTo(W * .78, H + 200); g.bezierCurveTo(W * .8, H * .9, W * .9, H * .82, W + 300, H * .8); g.lineTo(W + 300, H + 200); g.fill();
      g.strokeStyle = "rgba(255,220,180,.18)"; g.lineWidth = 5; g.beginPath(); g.moveTo(W * .8, H * 1.02); g.bezierCurveTo(W * .82, H * .9, W * .9, H * .83, W + 300, H * .81); g.stroke();
      g.save(); g.translate(W * .92, H * .8); g.rotate(-.25); g.fillStyle = "#0b0e13"; rr(g, -26, -110, 52, 120, 18); g.fill(); g.fillStyle = "#d9a92a"; rr(g, -22, -116, 44, 20, 8); g.fill(); g.restore(); glow(g, W * .86, H * .9, 30, "#3fd17a", .6 * flick); glow(g, W * .9, H * .93, 24, "#ff5a4a", .5 * flick);
      g.strokeStyle = "#07090d"; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.moveTo(W * .8, -60); g.quadraticCurveTo(W * .9 + (zg > .5 ? Math.sin(t * .4) * 40 : 0), H * (zg > .5 ? .16 : .3), W + 80, -40); g.stroke(); g.lineCap = "butt"; }, { blur: 10, slot: 4 });
    S.screen(g => {
      if (vib > 0) { g.fillStyle = `rgba(0,0,0,${(1 - flick) * .7})`; g.fillRect(0, 0, W, H); }
      if (mode === "shake") hud(g, t, .2, "LAUNCH", gv.toFixed(1) + " × YOUR WEIGHT", RED);
      if (mode === "calm") hud(g, t, .7, "EIGHT MINUTES LATER", "IT ALL JUST STOPS", CYAN);
      if (mode === "pencil") hud(g, t, 1.4, "TEN MINUTES OF SHAKING", "THEN SILENCE", CYAN);
      if (mode === "tortilla") hud(g, t, .5, "4 PEOPLE · A MINIVAN-SIZED CAPSULE", "TORTILLAS, NOT BREAD");
      if (mode === "crumbs") { const it = ["EYES", "AIR FILTERS", "ELECTRONICS"]; it.forEach((s, i) => { const k = fadeIn(t, .5 + i * d * .15); g.save(); g.globalAlpha = k; g.translate((1 - E.out3(k)) * 40, 0); g.fillStyle = "rgba(40,10,10,.78)"; rr(g, W - 560, 560 + i * 96, 460, 76, 12); g.fill(); g.fillStyle = RED; g.fillRect(W - 560, 560 + i * 96, 6, 76); text(g, "CRUMBS IN THE " + s, W - 530, 598 + i * 96, { size: 26, w: 700, align: "left" }); g.restore(); }); }
    });
  },
};

// =====================================================================================
// thumb POV: Earth through a capsule window, your hand rises and the thumb hides it
// =====================================================================================
const SKIN = { lit: "#d9a882", mid: "#b98262", dark: "#7a4a34", sss: "#c8452a" };
function thumbHand(g, k, t) {
  // local frame: thumbnail centre at 0,0, thumb pointing up; arm leaves frame bottom-right
  const ek = k;
  // sleeve + cuff
  g.save(); g.translate(150, 640); g.rotate(-.32);
  g.fillStyle = lgrad(g, -170, 0, 190, 0, [[0, "#1a2438"], [.45, "#2c3c5e"], [1, "#121a2a"]]); rr(g, -170, 0, 360, 900, 90); g.fill();
  g.fillStyle = lgrad(g, 0, -10, 0, 70, [[0, "#3a4c72"], [1, "#1c273c"]]); rr(g, -180, -14, 380, 84, 34); g.fill();
  g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(-160 + i * 30, -6); g.lineTo(-160 + i * 30, 62); g.stroke(); }
  g.fillStyle = "#e0412f"; g.fillRect(-170, 120, 360, 14); g.fillStyle = "#c9b48a"; rr(g, 40, 170, 110, 70, 6); g.fill(); g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(-150, 90, 6, 400);
  g.restore();
  // wrist
  g.fillStyle = lgrad(g, 0, 520, 260, 620, [[0, SKIN.mid], [1, SKIN.dark]]); g.beginPath(); g.moveTo(-20, 470); g.quadraticCurveTo(60, 600, 40, 690); g.lineTo(290, 640); g.quadraticCurveTo(250, 520, 230, 430); g.closePath(); g.fill();
  // fist: back of the hand mass
  const fist = new Path2D(); fist.moveTo(-120, 240); fist.bezierCurveTo(-160, 300, -170, 420, -120, 500); fist.bezierCurveTo(-60, 580, 150, 600, 250, 520); fist.bezierCurveTo(300, 460, 290, 330, 240, 270); fist.bezierCurveTo(180, 200, 20, 190, -120, 240); fist.closePath();
  g.fillStyle = rgrad(g, 20, 320, 30, 330, [[0, SKIN.lit], [.55, SKIN.mid], [1, SKIN.dark]]); g.fill(fist);
  // thumb
  const th = new Path2D(), thO = new Path2D(); thO.moveTo(-104, 330); thO.bezierCurveTo(-112, 200, -92, 40, -70, -30); thO.bezierCurveTo(-58, -78, -26, -96, 4, -96); thO.bezierCurveTo(40, -96, 64, -70, 70, -24); thO.bezierCurveTo(78, 60, 76, 190, 84, 330); th.moveTo(-98, 300); th.bezierCurveTo(-112, 200, -92, 40, -70, -30); th.bezierCurveTo(-58, -78, -26, -96, 4, -96); th.bezierCurveTo(40, -96, 64, -70, 70, -24); th.bezierCurveTo(78, 60, 76, 190, 90, 420); th.lineTo(-104, 420); th.closePath();
  g.fillStyle = "rgba(70,30,20,.35)"; g.save(); g.translate(10, 14); g.fill(th); g.restore();
  g.fillStyle = lgrad(g, -110, 0, 86, 0, [[0, SKIN.dark], [.14, SKIN.mid], [.42, SKIN.lit], [.75, SKIN.mid], [1, SKIN.dark]]); g.fill(th);
  g.save(); g.clip(th);
  g.fillStyle = lgrad(g, 0, -100, 0, 320, [[0, "rgba(255,240,225,.12)"], [.5, "rgba(0,0,0,0)"], [1, "rgba(70,30,20,.35)"]]); g.fillRect(-120, -100, 220, 420);
  // subsurface warmth at the edges
  g.strokeStyle = rgba(SKIN.sss, .3); g.lineWidth = 18; g.stroke(thO); g.strokeStyle = rgba(SKIN.sss, .22); g.lineWidth = 7; g.stroke(thO);
  // joint creases
  g.strokeStyle = "rgba(120,60,40,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-90, 128); g.quadraticCurveTo(-12, 146, 72, 126); g.stroke(); g.strokeStyle = "rgba(120,60,40,.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-86, 146); g.quadraticCurveTo(-10, 160, 70, 144); g.stroke(); g.beginPath(); g.moveTo(-60, 112); g.quadraticCurveTo(-10, 120, 40, 112); g.stroke();
  g.strokeStyle = "rgba(255,235,215,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-86, 134); g.quadraticCurveTo(-12, 152, 70, 132); g.stroke();
  g.restore();
  // nail: cuticle fold, nail bed, lunula, free edge, specular
  const nail = new Path2D(); nail.moveTo(-46, 62); nail.bezierCurveTo(-52, 10, -48, -50, -34, -68); nail.bezierCurveTo(-18, -84, 26, -84, 40, -66); nail.bezierCurveTo(52, -48, 54, 10, 46, 62); nail.quadraticCurveTo(0, 74, -46, 62); nail.closePath();
  g.fillStyle = "rgba(120,60,40,.4)"; g.save(); g.translate(0, 4); g.fill(nail); g.restore();
  g.fillStyle = lgrad(g, -50, 0, 54, 0, [[0, "#d99a88"], [.35, "#f2c4b6"], [.7, "#efbcae"], [1, "#c98a78"]]); g.fill(nail);
  g.save(); g.clip(nail);
  g.fillStyle = lgrad(g, 0, -90, 0, -50, [[0, "rgba(255,246,238,.95)"], [1, "rgba(255,246,238,0)"]]); g.fillRect(-60, -90, 120, 40);
  g.fillStyle = "rgba(255,240,235,.55)"; ell(g, 0, 66, 34, 22); g.fill();
  g.fillStyle = lgrad(g, -30, 0, -6, 0, [[0, "rgba(255,255,255,0)"], [.5, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]]); g.beginPath(); g.moveTo(-30, 50); g.quadraticCurveTo(-36, -10, -20, -60); g.lineTo(-8, -62); g.quadraticCurveTo(-22, -10, -14, 50); g.fill();
  g.restore();
  g.strokeStyle = "rgba(150,80,60,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-50, 64); g.quadraticCurveTo(0, 80, 50, 64); g.stroke(); g.strokeStyle = "rgba(255,225,205,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-48, 70); g.quadraticCurveTo(0, 86, 48, 70); g.stroke();
  g.strokeStyle = "rgba(150,80,60,.35)"; g.lineWidth = 2; g.stroke(nail);
  // Earthlight rim wrapping the thumb tip + top of the fist
  g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = `rgba(140,200,255,${.55 * ek})`; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-104, 160); g.bezierCurveTo(-104, 60, -92, 10, -70, -30); g.bezierCurveTo(-58, -80, -26, -98, 4, -98); g.bezierCurveTo(42, -98, 66, -70, 72, -24); g.bezierCurveTo(78, 30, 78, 90, 78, 150); g.stroke();
  g.strokeStyle = `rgba(140,200,255,${.2 * ek})`; g.lineWidth = 12; g.stroke();
  g.restore();
  g.save(); g.clip(fist);
  // curled fingers seen edge-on: index on top, the rest stacked below, receding into shadow
  const fingers = [[-150, 236, 262, 80, 0], [-158, 326, 250, 70, .08], [-150, 396, 236, 64, .16], [-128, 458, 210, 56, .26]];
  for (const [x, y, w, h, dk] of fingers) { g.fillStyle = "rgba(90,40,25,.35)"; rr(g, x + 4, y + h - 10, w, 16, 8); g.fill();
    g.fillStyle = lgrad(g, 0, y, 0, y + h, [[0, shade(SKIN.lit, -dk)], [.5, shade(SKIN.mid, -dk)], [1, shade(SKIN.dark, -dk - .1)]]); rr(g, x, y, w, h, h * .48); g.fill();
    g.strokeStyle = "rgba(120,60,40,.35)"; g.lineWidth = 2.5; for (const cx of [x + w * .36, x + w * .7]) { g.beginPath(); g.moveTo(cx - 4, y + 10); g.quadraticCurveTo(cx + 4, y + h / 2, cx - 4, y + h - 10); g.stroke(); }
    g.fillStyle = shade("#d9a890", -dk - .1); ell(g, x + 20, y + h * .5, 12, h * .26); g.fill(); g.fillStyle = "rgba(255,255,255,.12)"; ell(g, x + 17, y + h * .42, 4, h * .08); g.fill(); }
  // knuckles of the back of the hand (far side, in perspective)
  g.fillStyle = rgrad(g, 210, 330, 10, 160, [[0, "rgba(255,220,190,.25)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(60, 200, 260, 360);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(255,230,205,.09)"; ell(g, 236 - i * 6, 290 + i * 62, 30, 22, .2); g.fill(); }
  g.fillStyle = lgrad(g, 120, 0, 300, 0, [[0, "rgba(0,0,0,0)"], [1, "rgba(60,20,10,.4)"]]); g.fillRect(120, 180, 200, 440);
  g.restore();
}
function windowFrame(g, t) {
  const x0 = W * .13, y0 = H * .07, x1 = W * .87, y1 = H * .92, ins = 60;
  const ap = new Path2D(); ap.moveTo(x0 + 220, y0); ap.lineTo(x1 - 220, y0); ap.quadraticCurveTo(x1, y0, x1 + 10, y0 + 220); ap.lineTo(x1 + 30, y1 - 200); ap.quadraticCurveTo(x1 + 30, y1, x1 - 220, y1); ap.lineTo(x0 + 220, y1); ap.quadraticCurveTo(x0 - 30, y1, x0 - 30, y1 - 200); ap.lineTo(x0 - 10, y0 + 220); ap.quadraticCurveTo(x0, y0, x0 + 220, y0); ap.closePath();
  // padded bezel (whole frame minus aperture)
  g.save(); const outer = new Path2D(); outer.rect(-W, -H, W * 3, H * 3); outer.addPath(ap); g.clip(outer, "evenodd");
  g.fillStyle = lgrad(g, 0, -100, 0, H + 100, [[0, "#0d1016"], [.6, "#2a2f38"], [1, "#4a4038"]]); g.fillRect(-W, -H, W * 3, H * 3);
  g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; for (let i = 1; i < 5; i++) { g.save(); g.translate(W / 2, H / 2); g.scale(1 + i * .07, 1 + i * .09); g.translate(-W / 2, -H / 2); g.stroke(ap); g.restore(); }
  g.strokeStyle = "rgba(255,230,200,.10)"; g.setLineDash([8, 6]); g.lineWidth = 2; g.save(); g.translate(W / 2, H / 2); g.scale(1.1, 1.13); g.translate(-W / 2, -H / 2); g.stroke(ap); g.restore(); g.setLineDash([]);
  g.fillStyle = rgrad(g, W * .5, H * 1.25, 100, W * .7, [[0, "rgba(255,190,130,.28)"], [1, "rgba(255,190,130,0)"]]); g.fillRect(-W, -H, W * 3, H * 3);
  g.fillStyle = "#c9a23a"; g.save(); g.translate(W * .93, H * .55); g.rotate(-.05); rr(g, -14, -120, 28, 240, 12); g.fill(); g.restore();
  tag(g, W * .9, H * .97, "WINDOW 1 · DO NOT KICK", "#ddd8c8", "#1b2030", 14);
  g.restore();
  // window recess: inner bevel lit warm at the bottom, glass edge highlight
  g.save(); g.clip(ap); g.lineWidth = ins * 2; g.strokeStyle = lgrad(g, 0, y0, 0, y1, [[0, "rgba(20,24,30,.95)"], [.7, "rgba(40,40,46,.9)"], [1, "rgba(120,90,60,.9)"]]); g.stroke(ap);
  g.lineWidth = 3; g.strokeStyle = "rgba(255,225,190,.35)"; g.save(); g.translate(W / 2, H / 2); g.scale(.935, .915); g.translate(-W / 2, -H / 2); g.stroke(ap); g.restore();
  g.restore();
}
const THUMB_SCENE = {
  grade: { bloom: .85, vig: .78, temp: -.03, con: 1.08 },
  draw(S) {
    const { t, p } = S, d = S.dur; S.cam = camAt({ from: { z: 1.0, y: 8 }, to: { z: 1.07, y: -6 } }, p);
    const ex = W * .5, ey = H * .43, er = 56, dE = 14, dH = .9;
    S.layer(Infinity, g => { spaceBg(g, "#010208"); starfield(g, 151, 1500, W * 1.6, H * 1.6, .7); });
    const kk = E.io3(inv(.9, d * .74, t));
    S.layer(dE, g => { glow(g, ex, ey, er * 4.6, "#3d7fff", .3 + .25 * kk); glow(g, ex, ey, er * 1.6, "#a8d8ff", .55); glow(g, ex, ey, er * 3.2, "#cfe8ff", .55 * kk);
      drawPlanet(g, S.planets, ex, ey, er, { rot: 2.8 + t * .03, tilt: .4, sun: [-.7, .25, .7], cloudRot: t * .01, lights: 1 });
      g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(150,205,255,.5)"; g.lineWidth = 2.5; g.beginPath(); g.arc(ex, ey, er + 1.5, Math.PI * .65, Math.PI * 1.55); g.stroke(); g.restore(); });
    S.layer(.85, g => windowFrame(g, t), { blur: 5, slot: 2 });
    // the hand: rises slowly (soft focus), the thumbnail settles exactly over the little Earth
    const k = E.io3(inv(.9, d * .74, t)), [tx, ty] = rebase(S, ex, ey, dE, dH);
    S.layer(dH, g => { if (k <= 0) return; const ox = lerp(430, 0, k) - Math.sin(k * Math.PI) * 60, oy = lerp(820, 0, k) + noise1(t * 1.1) * 2.5 * k;
      g.save(); g.translate(tx + ox, ty + oy + 4); g.rotate(lerp(.25, .04, k)); g.scale(.85, .85); thumbHand(g, k, t); g.restore(); }, { blur: 2.4, slot: 1 });
    S.screen(g => { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, W * .2, 0, W * .5, H, [[0, "rgba(180,210,255,0)"], [.45, "rgba(180,210,255,.035)"], [.55, "rgba(180,210,255,0)"]]); g.fillRect(0, 0, W, H); g.restore();
      hud(g, t, .5, "THE WHOLE EARTH", "BEHIND YOUR THUMB", CYAN); });
  },
};

// ---------- premium props
// table seen slightly from above: y = top front edge (items stand on y)
function desk(g, x, y, w, col = "#3d4658", legH = 150) {
  contact(g, x, y + legH, w * .62, 20, .5);
  for (const lx of [-w * .42, w * .42 - 16]) { g.fillStyle = lgrad(g, x + lx, 0, x + lx + 16, 0, [[0, shade(col, -.3)], [.4, shade(col, .12)], [1, shade(col, -.55)]]); g.fillRect(x + lx, y + 22, 16, legH - 22); }
  g.fillStyle = lgrad(g, 0, y - 24, 0, y, [[0, shade(col, -.05)], [1, shade(col, .2)]]); g.beginPath(); g.moveTo(x - w / 2 + 22, y - 24); g.lineTo(x + w / 2 - 22, y - 24); g.lineTo(x + w / 2, y); g.lineTo(x - w / 2, y); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.07)"; g.beginPath(); g.moveTo(x - w * .1, y - 24); g.lineTo(x + w * .05, y - 24); g.lineTo(x - w * .05, y); g.lineTo(x - w * .25, y); g.closePath(); g.fill();
  g.fillStyle = lgrad(g, 0, y, 0, y + 24, [[0, shade(col, .38)], [.14, col], [1, shade(col, -.4)]]); rr(g, x - w / 2, y, w, 24, 4); g.fill();
  g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x - w / 2 + 12, y + 24, w - 24, 9);
}
function onDesk(g, x, y, r = 22) { contact(g, x, y + 1, r, 5, .55); }
// enclosed 3D printer: cx centre, by bottom, pk print progress 0..1, part(g, plateY, pk) draws the part
function printer3d(g, cx, by, w, h, t, pk, part) {
  const x0 = cx - w / 2, y0 = by - h, ins = w * .07;
  contact(g, cx, by + 4, w * .62, 16, .55);
  g.fillStyle = lgrad(g, x0, 0, x0 + w, 0, [[0, "#1d222b"], [.15, "#3a414e"], [.85, "#2a303a"], [1, "#12161c"]]); rr(g, x0, y0, w, h, 18); g.fill();
  g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x0 + 18, y0 + 2, w - 36, 2);
  // chamber
  const cx0 = x0 + ins, cy0 = y0 + ins, cw = w - ins * 2, ch = h - ins * 2.6;
  g.save(); rr(g, cx0, cy0, cw, ch, 8); g.clip();
  g.fillStyle = lgrad(g, 0, cy0, 0, cy0 + ch, [[0, "#3a2e22"], [.35, "#1a1612"], [1, "#0b0a09"]]); g.fillRect(cx0, cy0, cw, ch);
  g.fillStyle = lgrad(g, cx0, 0, cx0 + cw, 0, [[0, "rgba(0,0,0,.5)"], [.2, "rgba(0,0,0,0)"], [.8, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.5)"]]); g.fillRect(cx0, cy0, cw, ch);
  pool(g, cx, cy0 + 8, cw * .6, ch * .7, "#ffcf9a", .22);
  // rails + gantry + carriage
  const gy = cy0 + ch * .2, nx = cx + (pk < 1 ? Math.sin(t * 5.5) * cw * .26 : 0), plateY = cy0 + ch * .86;
  for (const rx of [cx0 + 14, cx0 + cw - 22]) { g.fillStyle = lgrad(g, rx, 0, rx + 8, 0, [[0, "#9aa3b1"], [1, "#4a525e"]]); g.fillRect(rx, cy0, 8, ch); }
  tubeH(g, cx0 + 10, cx0 + cw - 10, gy, 6, "#b9c0cc");
  // the part on the plate
  g.fillStyle = lgrad(g, 0, plateY, 0, plateY + 18, [[0, "#c9ced6"], [1, "#5a6170"]]); g.beginPath(); g.moveTo(cx0 + 40, plateY); g.lineTo(cx0 + cw - 40, plateY); g.lineTo(cx0 + cw - 20, plateY + 18); g.lineTo(cx0 + 20, plateY + 18); g.closePath(); g.fill();
  const top = part(g, plateY, pk);
  g.strokeStyle = "#ff8a3d"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx0 + cw - 30, cy0 + 6); g.bezierCurveTo(cx0 + cw - 60, gy - 60, nx + 40, gy - 50, nx, gy - 10); g.stroke();
  g.fillStyle = lgrad(g, nx - 26, 0, nx + 26, 0, [[0, "#d9dde3"], [1, "#7a8290"]]); rr(g, nx - 26, gy - 18, 52, 40, 6); g.fill(); g.fillStyle = "#2a3038"; g.beginPath(); g.moveTo(nx - 7, gy + 22); g.lineTo(nx + 7, gy + 22); g.lineTo(nx, gy + 34); g.fill();
  if (pk < 1) { const zy = top ?? plateY; g.strokeStyle = "rgba(255,180,90,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(nx, gy + 34); g.lineTo(nx, zy); g.stroke(); glow(g, nx, zy, 34, "#ffb35a", .9); }
  g.restore();
  // glass door: rim + reflections
  g.strokeStyle = "#0b0e12"; g.lineWidth = 6; rr(g, cx0, cy0, cw, ch, 8); g.stroke(); g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1.5; rr(g, cx0 + 3, cy0 + 3, cw - 6, ch - 6, 6); g.stroke();
  g.save(); rr(g, cx0, cy0, cw, ch, 8); g.clip(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,255,255,.06)"; g.beginPath(); g.moveTo(cx0 + cw * .1, cy0); g.lineTo(cx0 + cw * .32, cy0); g.lineTo(cx0 + cw * .02, cy0 + ch); g.lineTo(cx0 - cw * .2, cy0 + ch); g.fill(); g.fillRect(cx0 + cw * .38, cy0, cw * .04, ch); g.restore();
  tubeV(g, cx0 + cw - 16, cy0 + ch * .35, cy0 + ch * .65, 5, "#c9ced6");
  // control strip with screen + progress
  const sy = cy0 + ch + ins * .4; g.fillStyle = "#05080c"; rr(g, x0 + w - 150, sy, 110, 40, 5); g.fill(); g.fillStyle = "#7fd8ff"; g.font = `700 18px ${F.mono}`; g.textAlign = "center"; g.fillText(Math.round(pk * 100) + "%", x0 + w - 95, sy + 27);
  g.fillStyle = "rgba(127,216,255,.25)"; g.fillRect(x0 + 40, sy + 16, w - 220, 8); g.fillStyle = "#ff8a3d"; g.fillRect(x0 + 40, sy + 16, (w - 220) * pk, 8); glow(g, x0 + w - 95, sy + 20, 70, "#7fd8ff", .2);
  // spool on the side
  g.save(); g.translate(x0 + w + 6, y0 + h * .3); g.fillStyle = "#1a1f27"; g.fillRect(0, -8, 30, 16); g.fillStyle = rgrad(g, 30, 0, 10, 62, [[0, "#ffb070"], [.7, "#e06a2a"], [1, "#8a3a14"]]); ell(g, 36, 0, 18, 60); g.fill(); g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1; for (let i = 0; i < 8; i++) { ell(g, 36, 0, 16, 56 - i * 5); g.stroke(); } g.fillStyle = "#2a3038"; ell(g, 36, 0, 6, 16); g.fill(); g.restore();
}
function buckleLayers(g, cx, plateY, pk, n = 40, w0 = 180) { const L = Math.floor(n * pk); let top = plateY;
  for (let i = 0; i < L; i++) { const y = plateY - 4 - i * 4, w = w0 - Math.max(0, i - 28) * 6, hole = i > 8 && i < 30; top = y;
    g.fillStyle = i === L - 1 && pk < 1 ? "#ffcf8a" : i % 2 ? "#e9782f" : "#ff8a3d"; g.fillRect(cx - w / 2, y, w, 4); if (hole) { g.fillStyle = "#2a1408"; g.fillRect(cx - w * .22, y, w * .44, 4); } }
  if (L > 0) { g.fillStyle = lgrad(g, cx - w0 / 2, 0, cx + w0 / 2, 0, [[0, "rgba(0,0,0,.3)"], [.3, "rgba(255,255,255,.08)"], [1, "rgba(0,0,0,.35)"]]); g.fillRect(cx - w0 / 2, top, w0, plateY - top); }
  return top; }
function cake(g, x, y, t) {
  contact(g, x, y + 2, 230, 14, .55);
  g.fillStyle = lgrad(g, 0, y - 10, 0, y + 8, [[0, "#e9edf2"], [1, "#8a93a2"]]); ell(g, x, y, 220, 18); g.fill();
  const tier = (w, h, yb, c1, c2) => { g.fillStyle = lgrad(g, x - w / 2, 0, x + w / 2, 0, [[0, shade(c1, -.25)], [.35, shade(c1, .08)], [.75, c1], [1, shade(c1, -.35)]]); rr(g, x - w / 2, yb - h, w, h, 14); g.fill();
    g.fillStyle = "rgba(120,70,30,.35)"; g.fillRect(x - w / 2 + 4, yb - h * .5, w - 8, 4);
    g.fillStyle = c2; ell(g, x, yb - h, w / 2, 14); g.fill(); g.beginPath(); g.moveTo(x - w / 2, yb - h); for (let i = 0; i <= 12; i++) { const xx = x - w / 2 + i / 12 * w, d = 10 + ((i * 37) % 7) * 4; g.lineTo(xx, yb - h + d); g.lineTo(xx + w / 24, yb - h + 4); } g.lineTo(x + w / 2, yb - h); g.fill();
    g.fillStyle = "rgba(255,255,255,.35)"; ell(g, x - w * .18, yb - h - 3, w * .2, 4); g.fill(); };
  tier(300, 110, y - 4, "#d9b276", "#f6ead8"); tier(200, 84, y - 116, "#cfa466", "#f6ead8");
  for (let i = 0; i < 8; i++) { g.fillStyle = "#e0b84a"; ell(g, x - 120 + i * 34, y - 70 + (i % 2) * 6, 7, 3, .6); g.fill(); }
  for (let i = 0; i < 5; i++) { const cx = x - 70 + i * 35, top = y - 240; g.fillStyle = lgrad(g, cx - 4, 0, cx + 4, 0, [[0, shade(["#ff5a4a", "#7fd8ff", "#ffcf5a"][i % 3], .3)], [1, shade(["#ff5a4a", "#7fd8ff", "#ffcf5a"][i % 3], -.3)]]); g.fillRect(cx - 4, top, 8, 42);
    glow(g, cx, top - 14, 44, "#ffb060", .8); g.fillStyle = "#fff2b0"; ell(g, cx, top - 14, 5, 12 + Math.sin(t * 9 + i) * 2); g.fill(); g.fillStyle = "#ff9a3a"; ell(g, cx, top - 9, 3, 5); g.fill(); }
}
// CO2 scrubber rack
function scrubber(g, mx, my, t, sp, warn) {
  contact(g, mx + 260, my + 600, 330, 20, .55);
  pipes(g, mx + 60, my - 200, mx + 60, my, 1, "#5a6372"); tubeV(g, mx + 90, my - 220, my + 10, 12, "#6a7383"); tubeV(g, mx + 430, my - 220, my + 10, 12, "#6a7383");
  g.fillStyle = lgrad(g, mx, 0, mx + 520, 0, [[0, "#1e2531"], [.12, "#3a4558"], [.85, "#2c3546"], [1, "#151a23"]]); rr(g, mx, my, 520, 580, 22); g.fill(); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(mx + 20, my + 2, 480, 2);
  recess(g, mx + 20, my + 20, 480, 70, 10, "#2a3240"); text(g, "CO₂ SCRUBBER", mx + 260, my + 56, { size: 28, w: 700, track: 6, col: CYAN, glow: rgba(CYAN, .4), glowR: 10 });
  for (let j = 0; j < 2; j++) { const fx = mx + 140 + j * 240, fy = my + 230;
    g.fillStyle = "rgba(0,0,0,.5)"; circle(g, fx + 3, fy + 6, 104); g.fill(); g.fillStyle = rgrad(g, fx - 20, fy - 30, 20, 110, [[0, "#5a6474"], [1, "#1a1f27"]]); circle(g, fx, fy, 104); g.fill(); g.fillStyle = "#06080b"; circle(g, fx, fy, 88); g.fill();
    const blur = clamp(sp / 10); g.fillStyle = `rgba(110,122,140,${.85 - blur * .5})`; for (let b = 0; b < 5; b++) { g.save(); g.translate(fx, fy); g.rotate(t * sp + b * TAU / 5); ell(g, 0, -44, 20, 40, .3); g.fill(); g.restore(); }
    if (blur > .2) { g.fillStyle = `rgba(110,122,140,${blur * .25})`; circle(g, fx, fy, 84); g.fill(); }
    g.fillStyle = rgrad(g, fx - 5, fy - 5, 2, 20, [[0, "#c9d0da"], [1, "#4a525e"]]); circle(g, fx, fy, 18); g.fill();
    g.strokeStyle = "rgba(160,170,185,.55)"; g.lineWidth = 2; for (let r = 30; r < 90; r += 14) { circle(g, fx, fy, r); g.stroke(); } g.beginPath(); g.moveTo(fx - 88, fy); g.lineTo(fx + 88, fy); g.moveTo(fx, fy - 88); g.lineTo(fx, fy + 88); g.stroke(); }
  for (let j = 0; j < 4; j++) { const x = mx + 40 + j * 115, y = my + 360, lv = .55 + .3 * Math.sin(t * .4 + j); recess(g, x - 6, y - 6, 102, 192, 18, "#2a3240");
    g.fillStyle = lgrad(g, x, 0, x + 90, 0, [[0, "rgba(160,190,220,.25)"], [.3, "rgba(220,235,255,.35)"], [1, "rgba(60,80,100,.3)"]]); rr(g, x, y, 90, 180, 16); g.fill();
    g.fillStyle = j === 1 && warn ? "#c9a040" : "#5fb38a"; rr(g, x + 8, y + 180 * (1 - lv), 74, 180 * lv - 8, 10); g.fill(); g.fillStyle = "rgba(255,255,255,.18)"; for (let k = 0; k < 14; k++) { circle(g, x + 16 + (k * 23) % 60, y + 180 * (1 - lv) + 12 + (k * 31) % Math.max(10, 180 * lv - 30), 3); g.fill(); }
    g.fillStyle = "rgba(255,255,255,.35)"; rr(g, x + 12, y + 8, 8, 160, 4); g.fill(); const col = j === 1 && warn ? GOLD : GREEN; g.fillStyle = col; circle(g, x + 45, y - 18 + 6, 5); g.fill(); glow(g, x + 45, y - 12, 20, col, .6); }
}

// ---------- greenhouse: a long aisle of grow racks in perspective under pink LEDs
const GH_VP = [W * .5, H * .43];
function ghP(X, Y, z) { return [GH_VP[0] + X / z, GH_VP[1] + Y / z]; }
function ghStatic(g) {
  const cv = cached("gh:static", Math.ceil(W * 1.4), Math.ceil(H * 1.3), (s) => {
    s.translate(W * .2, H * .15); const X0 = -W * .2, Y0 = -H * .15, X1 = W * 1.2, Y1 = H * 1.15;
    s.fillStyle = "#0c0610"; s.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    // far wall + hatch
    const zf = 5.5, [fl, ft] = ghP(-1250, -900, zf), [fr, fb] = ghP(1250, 700, zf);
    s.fillStyle = "#241430"; s.fillRect(fl, ft, fr - fl, fb - ft); s.fillStyle = "#3a2448"; rr(s, GH_VP[0] - 34, GH_VP[1] - 60, 68, 120, 14); s.fill(); s.fillStyle = "#ffcf9a"; rr(s, GH_VP[0] - 14, GH_VP[1] - 40, 28, 22, 5); s.fill();
    // ceiling + floor planes
    s.fillStyle = lgrad(s, 0, Y0, 0, ft, [[0, "#06030a"], [1, "#1c1024"]]); s.beginPath(); s.moveTo(X0, Y0); s.lineTo(X1, Y0); s.lineTo(fr, ft); s.lineTo(fl, ft); s.closePath(); s.fill();
    s.fillStyle = lgrad(s, 0, fb, 0, Y1, [[0, "#1e1226"], [1, "#07040a"]]); s.beginPath(); s.moveTo(fl, fb); s.lineTo(fr, fb); s.lineTo(X1, Y1); s.lineTo(X0, Y1); s.closePath(); s.fill();
    // floor grating converging to the vanishing point
    s.strokeStyle = "rgba(255,150,230,.08)"; s.lineWidth = 2; for (let k = -6; k <= 6; k++) { const [a, b] = ghP(k * 120, 700, 1), [c, d] = ghP(k * 120, 700, zf); s.beginPath(); s.moveTo(a, b); s.lineTo(c, d); s.stroke(); }
    for (let z = 1; z < zf; z *= 1.18) { const [a, b] = ghP(-900, 700, z), [c] = ghP(900, 700, z); s.fillStyle = "rgba(0,0,0,.3)"; s.fillRect(a, b, c - a, Math.max(1, 5 / z)); }
    // ceiling pipes
    for (const X of [-500, -200, 260, 560]) { const [a, b] = ghP(X, -900, 1), [c, d] = ghP(X, -900, zf); s.strokeStyle = "#2a1c34"; s.lineWidth = 26; s.beginPath(); s.moveTo(a, b); s.lineTo(c, d); s.stroke(); s.strokeStyle = "rgba(255,180,240,.12)"; s.lineWidth = 3; s.beginPath(); s.moveTo(a, b - 8); s.lineTo(c, d - 1); s.stroke(); }
    // rack uprights on both sides
    for (const side of [-1, 1]) for (let z = 1; z < zf; z *= 1.35) { const [a, b] = ghP(side * 1250, -900, z), [, d] = ghP(side * 1250, 700, z), w = 40 / z; s.fillStyle = lgrad(s, a - w, 0, a + w, 0, [[0, "#1a1020"], [.5, "#4a3a56"], [1, "#140b18"]]); s.fillRect(a - w / 2, b, w, d - b); }
  });
  g.drawImage(cv, -W * .2, -H * .15);
}
function ghShelf(g, side, Y, t, grow, lights, mode) {
  const zf = 5.5, X = side * 1250, Xin = side * 820, lk = lights;
  // shelf plane (top) between the rack face and inner edge
  const q = [ghP(X, Y, 1), ghP(Xin, Y, 1), ghP(Xin, Y, zf), ghP(X, Y, zf)];
  g.fillStyle = "#3a2c46"; poly(g, q); g.fill();
  const e = [ghP(Xin, Y, 1), ghP(Xin, Y + 40, 1), ghP(Xin, Y + 40, zf), ghP(Xin, Y, zf)]; g.fillStyle = lgrad(g, 0, e[0][1], 0, e[1][1], [[0, "#a898b8"], [1, "#3a2c48"]]); poly(g, e); g.fill();
  // LED bar under the shelf above: glowing strip + light wash downwards
  const LY = Y - 380, l1 = ghP(Xin + side * 40, LY, 1), l2 = ghP(Xin + side * 40, LY, zf);
  g.save(); g.lineCap = "round"; g.strokeStyle = `rgba(255,120,230,${.95 * lk})`; g.lineWidth = 10; g.beginPath(); g.moveTo(l1[0], l1[1]); g.lineTo(l2[0], l2[1]); g.stroke();
  g.globalCompositeOperation = "lighter"; g.strokeStyle = `rgba(255,95,210,${.25 * lk})`; g.lineWidth = 60; g.stroke();
  const wash = [ghP(X, LY, 1), ghP(Xin + side * 40, LY, 1), ghP(Xin, Y, 1), ghP(X, Y, 1)]; g.fillStyle = lgrad(g, 0, wash[0][1], 0, wash[3][1], [[0, `rgba(255,95,210,${.22 * lk})`], [1, `rgba(255,95,210,${.03 * lk})`]]);
  g.beginPath(); g.moveTo(...ghP(X, LY, 1)); g.lineTo(...ghP(Xin, LY, 1)); g.lineTo(...ghP(Xin, LY, zf)); g.lineTo(...ghP(X, LY, zf)); g.closePath(); g.fill();
  g.restore();
  // plants: far to near so near ones overlap
  const zs = []; for (let z = zf * .95; z > 1.02; z /= 1.12) zs.push(z);
  zs.forEach((z, i) => { const k = (i * 7 + (side > 0 ? 3 : 0) + Math.round(Y)) % 5, [px, py] = ghP(lerp(X, Xin, .5), Y, z), sc = 2.2 / z, gk = clamp(grow * (1.08 - ((i * 7 + k) % 5) * .05));
    const tom = k === 3 && (mode === "tomato" || mode === "beard" || mode === "pilot" || grow > .85);
    ghPlant(g, px, py, sc * (k === 1 ? 1.2 : 1), gk, k === 2 ? "#a9a440" : k === 1 ? "#6cc85a" : k === 4 ? "#3f8a3a" : "#4fae4a", t * .8 + i, lk);
    if (tom && gk > .6) for (let j = 0; j < 4; j++) { g.fillStyle = mode === "tomato" || grow > .95 ? "#e0412f" : "#8fbf4a"; circle(g, px + (-18 + j * 12) * sc, py + (-40 - (j % 2) * 16) * sc, 8 * sc); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; circle(g, px + (-20 + j * 12) * sc, py + (-43 - (j % 2) * 16) * sc, 2.5 * sc); g.fill(); }
    g.fillStyle = `rgba(255,120,230,${.12 * lk})`; g.fillRect(px - 30 * sc, py - 60 * sc, 60 * sc, 4 * sc); });
}
function ghPlant(g, x, y, s, grow, col, t, lk) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.4)"; ell(g, 0, 2, 32, 7); g.fill(); g.fillStyle = "#2a2232"; rr(g, -26, -12, 52, 14, 3); g.fill(); g.fillStyle = "#4a3a58"; g.fillRect(-26, -12, 52, 3);
  const n = Math.round(5 + grow * 9), L = 16 + grow * 34;
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5, a = u * 2.5 + Math.sin(t * .7 + i) * .04, l = L * (.75 + ((i * 7) % 4) * .1);
    g.save(); g.translate(0, -10); g.rotate(a); g.fillStyle = lgrad(g, 0, 0, 0, -l, [[0, shade(col, -.35)], [.6, col], [1, shade(col, .2)]]); ell(g, 0, -l / 2, l * .3, l / 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -l * .85); g.stroke(); g.restore(); }
  g.fillStyle = `rgba(255,150,235,${.35 * lk})`; for (let i = 0; i < 3; i++) { ell(g, (i - 1) * L * .32, -10 - L * .85, L * .16, L * .06); g.fill(); }
  g.restore();
}
function greenhouseAisle(g, t, grow, lights, mode) {
  ghStatic(g);
  for (const side of [-1, 1]) for (const Y of [-520, -140, 260]) ghShelf(g, side, Y, t, grow, lights, mode);
  // light at the far end + haze
  glow(g, GH_VP[0], GH_VP[1], 520, "#ff6ad8", .22 * lights); pool(g, W * .5, H * .95, 900, 160, "#ff5fd2", .14 * lights);
  // hanging vines once the room fills up
  if (grow > .5) { g.lineCap = "round"; for (let i = 0; i < 10; i++) { const z = 1.2 + i * .7, X = (i % 2 ? 1 : -1) * (300 + (i * 97) % 400), [x0, y0] = ghP(X, -900, z), l = (grow - .5) * 2 * (260 + (i % 3) * 140) / z;
    g.strokeStyle = "#2f6a2c"; g.lineWidth = 5 / z + 1; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 18 / z, y0 + l * .5, x0 - 8 / z, y0 + l); g.stroke(); g.fillStyle = "#5fbf5a"; for (let j = 0; j < l / (24 / z); j++) { ell(g, x0 + (j % 2 ? 9 : -9) / z, y0 + j * 24 / z + 8 / z, 9 / z + 1, 5 / z + 1, j % 2 ? .5 : -.5); g.fill(); } } g.lineCap = "butt"; }
  const R = rng(4); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 70; i++) { const x = R() * W, y = fract(R() + t * (.01 + R() * .02)) * H; g.fillStyle = `rgba(255,190,240,${.35 * R() * lights})`; circle(g, x, y, .8 + R() * 1.8); g.fill(); } g.restore();
}

function bunkPod(g) {
  const cv = cached("bunk:pod", Math.ceil(W * 1.4), Math.ceil(H * 1.4), (s) => {
    s.translate(W * .2, H * .2); s.fillStyle = "#04060b"; s.fillRect(-W * .2, -H * .2, W * 1.4, H * 1.4);
    const x0 = W * .08, y0 = H * .1, w = W * .84, h = H * .78; s.fillStyle = "#121827"; rr(s, x0, y0, w, h, 40); s.fill(); s.save(); rr(s, x0, y0, w, h, 40); s.clip();
    const cw = w / 9, ch = h / 5; for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const x = x0 + c * cw, y = y0 + r * ch;
      s.fillStyle = rgrad(s, x + cw * .45, y + ch * .4, 4, cw * .75, [[0, "#3a4660"], [.6, "#2a3448"], [1, "#161c2a"]]); rr(s, x + 2, y + 2, cw - 4, ch - 4, 14); s.fill();
      s.strokeStyle = "rgba(200,215,240,.1)"; s.setLineDash([5, 4]); s.lineWidth = 1.2; rr(s, x + 9, y + 9, cw - 18, ch - 18, 10); s.stroke(); s.setLineDash([]); }
    s.fillStyle = lgrad(s, 0, y0, 0, y0 + 60, [[0, "rgba(0,0,0,.55)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(x0, y0, w, 60);
    // curtain on the left with folds + rail
    tubeH(s, x0, x0 + 330, y0 + 22, 6, "#8a93a2"); for (let i = 0; i < 9; i++) { const fx = x0 + 10 + i * 34; s.fillStyle = lgrad(s, fx, 0, fx + 36, 0, [[0, "#1a2340"], [.5, "#34406a"], [1, "#141b30"]]); s.beginPath(); s.moveTo(fx, y0 + 28); s.lineTo(fx + 36, y0 + 28); s.quadraticCurveTo(fx + 30 + Math.sin(i) * 8, y0 + h * .6, fx + 40, y0 + h); s.lineTo(fx + 4, y0 + h); s.quadraticCurveTo(fx - 4, y0 + h * .6, fx, y0 + 28); s.fill(); s.fillStyle = "#9aa3b1"; circle(s, fx + 18, y0 + 24, 5); s.fill(); }
    // photos, a child's drawing, a pressed flower: the personal wall
    const pics = [[W * .42, H * .27, -.06, "#4a7ab0", "#4fae4a"], [W * .5, H * .25, .05, "#d98a4a", "#e9c46a"], [W * .58, H * .29, -.03, "#6a5a8a", "#e9edf2"]];
    for (const [px, py, a, c1, c2] of pics) { s.save(); s.translate(px, py); s.rotate(a); s.fillStyle = "rgba(0,0,0,.45)"; s.fillRect(-60, -46, 128, 112); s.fillStyle = "#d8d2c4"; s.fillRect(-64, -52, 128, 112); s.fillStyle = c1; s.fillRect(-56, -44, 112, 74); s.fillStyle = c2; s.fillRect(-56, 6, 112, 24); s.fillStyle = "#e2b088"; circle(s, -12, -6, 12); s.fill(); circle(s, 18, -2, 10); s.fill(); s.fillStyle = "rgba(240,235,200,.6)"; s.fillRect(-14, -60, 40, 16); s.restore(); }
    s.save(); s.translate(W * .66, H * .32); s.rotate(.08); s.fillStyle = "#f2efe6"; s.fillRect(-50, -60, 100, 120); s.strokeStyle = "#e0412f"; s.lineWidth = 4; s.beginPath(); s.moveTo(0, -40); s.lineTo(14, 10); s.lineTo(-14, 10); s.closePath(); s.stroke(); s.strokeStyle = "#ffb03a"; s.beginPath(); s.moveTo(-6, 14); s.lineTo(0, 34); s.lineTo(6, 14); s.stroke(); s.fillStyle = "#4a7ab0"; circle(s, -28, -38, 8); s.fill(); s.restore();
    shelf(s, W * .12 + 330, H * .5, 260, 31);
    // reading lamp (off)
    s.strokeStyle = "#3a4250"; s.lineWidth = 8; s.lineCap = "round"; s.beginPath(); s.moveTo(W * .3, H * .14); s.quadraticCurveTo(W * .33, H * .2, W * .36, H * .22); s.stroke(); s.lineCap = "butt"; s.fillStyle = "#2a303a"; rr(s, W * .35, H * .21, 50, 34, 10); s.fill();
    // bed: frame, mattress, sheet
    const by = H * .7; contact(s, W * .5, by + 70, W * .4, 26, .6); s.fillStyle = lgrad(s, 0, by + 10, 0, by + 70, [[0, "#2a3246"], [1, "#11151f"]]); rr(s, W * .16, by + 10, W * .7, 60, 10); s.fill();
    s.fillStyle = lgrad(s, 0, by - 26, 0, by + 14, [[0, "#8a93a8"], [1, "#4a5268"]]); rr(s, W * .17, by - 26, W * .68, 40, 16); s.fill(); s.fillStyle = "rgba(255,255,255,.12)"; s.fillRect(W * .18, by - 24, W * .66, 3);
    tubeH(s, W * .16, W * .86, by + 74, 6, "#5a6372"); s.restore();
    s.strokeStyle = "#2a3346"; s.lineWidth = 14; rr(s, x0, y0, w, h, 40); s.stroke(); s.strokeStyle = "rgba(255,255,255,.08)"; s.lineWidth = 2; rr(s, x0 + 6, y0 + 6, w - 12, h - 12, 36); s.stroke();
  });
  g.drawImage(cv, -W * .2, -H * .2);
}
function windowWall(g) {
  const cv = cached("win:wall", Math.ceil(W * 1.6), Math.ceil(H * 1.4), (s) => {
    s.translate(W * .3, H * .2); hullWall(s, "win", Object.assign({}, PALS.int, { seq: "LBSEL" })); s.fillStyle = "rgba(3,5,10,.45)"; s.fillRect(-W * .3, -H * .2, W * 1.6, H * 1.4);
    const cx = W * .58, cy = H * .42, r = 330;
    s.fillStyle = "rgba(0,0,0,.6)"; circle(s, cx + 8, cy + 14, r + 74); s.fill();
    s.fillStyle = rgrad(s, cx - 120, cy - 160, r * .7, r + 72, [[0, "#9aa3b0"], [.55, "#6a7380"], [.8, "#3a414c"], [1, "#1a1e25"]]); circle(s, cx, cy, r + 70); s.fill();
    s.strokeStyle = "rgba(255,255,255,.22)"; s.lineWidth = 3; s.beginPath(); s.arc(cx, cy, r + 66, 3.4, 4.9); s.stroke();
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; screw(s, cx + Math.cos(a) * (r + 46), cy + Math.sin(a) * (r + 46), 5); }
    s.fillStyle = "#14181f"; circle(s, cx, cy, r + 22); s.fill(); s.strokeStyle = "#0a0c10"; s.lineWidth = 10; circle(s, cx, cy, r + 8); s.stroke();
    s.globalCompositeOperation = "destination-out"; circle(s, cx, cy, r); s.fill(); s.globalCompositeOperation = "source-over";
    tubeV(s, cx + r + 110, cy - 200, cy + 200, 9, "#c9a23a"); tag(s, cx + r + 40, cy + r + 30, "OBSERVATION · DO NOT LEAN", "#ddd8c8", "#1b2030", 12);
  });
  g.drawImage(cv, -W * .3, -H * .2);
}
function bigHatch(g, x, y, r, t) {
  g.fillStyle = "rgba(0,0,0,.55)"; circle(g, x + 10, y + 16, r + 64); g.fill();
  g.fillStyle = rgrad(g, x - r * .5, y - r * .6, r * .4, r + 62, [[0, "#9aa3b0"], [.6, "#5a6370"], [1, "#22272f"]]); circle(g, x, y, r + 60); g.fill();
  g.save(); g.lineWidth = 18; for (let a = 0; a < TAU; a += .2) { g.strokeStyle = Math.round(a / .2) % 2 ? "#d9a92a" : "#16181c"; g.beginPath(); g.arc(x, y, r + 34, a, a + .2); g.stroke(); } g.restore();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; screw(g, x + Math.cos(a) * (r + 52), y + Math.sin(a) * (r + 52), 4); }
  g.fillStyle = "#0c0f14"; circle(g, x, y, r + 16); g.fill();
  g.fillStyle = rgrad(g, x - r * .4, y - r * .5, r * .1, r * 1.1, [[0, "#7a8494"], [.6, "#4a525e"], [1, "#22272f"]]); circle(g, x, y, r); g.fill();
  g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 4, 3.5, 4.9); g.stroke(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; circle(g, x, y, r * .72); g.stroke();
  // round window in the door
  const wx = x, wy = y - r * .38, wr = r * .24; g.fillStyle = "#1a1e25"; circle(g, wx, wy, wr + 10); g.fill(); g.fillStyle = rgrad(g, wx, wy, 2, wr, [[0, "#1a2a3e"], [1, "#05080d"]]); circle(g, wx, wy, wr); g.fill(); g.save(); circle(g, wx, wy, wr); g.clip(); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(wx - wr, wy - wr, wr * .5, wr * 2); g.restore();
  // locking wheel
  g.save(); g.translate(x, y + r * .22); g.rotate(Math.sin(t * .3) * .02); g.strokeStyle = "#c9ced6"; g.lineWidth = 10; circle(g, 0, 0, r * .3); g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + .4); g.fillStyle = "#aab2be"; rr(g, -5, -r * .3, 10, r * .3, 4); g.fill(); g.restore(); } g.fillStyle = "#e0412f"; circle(g, 0, 0, 12); g.fill(); g.restore();
  tag(g, x - 70, y + r * .68, "EQUALIZE BEFORE OPEN", "#d9a92a", "#16181c", 12);
}
function nephewRoom(g) {
  const cv = cached("neph:room", Math.ceil(W * 1.5), Math.ceil(H * 1.4), (s) => {
    s.translate(W * .25, H * .2); const R = rng(12);
    s.fillStyle = lgrad(s, 0, -H * .2, 0, H, [[0, "#7a6650"], [.5, "#9a8468"], [1, "#6a5642"]]); s.fillRect(-W * .25, -H * .2, W * 1.5, H * 1.4);
    for (let x = -W * .25; x < W * 1.25; x += 64) { s.fillStyle = "rgba(255,240,220,.035)"; s.fillRect(x, -H * .2, 22, H * 1.1); s.fillStyle = "rgba(60,40,20,.04)"; s.fillRect(x + 30, -H * .2, 3, H * 1.1); }
    // window: sky, clouds, trees, frame, sill with a model rocket
    const wx = W * .62, wy = H * .1, ww = 480, wh = 380; s.save(); rr(s, wx, wy, ww, wh, 8); s.clip();
    s.fillStyle = lgrad(s, 0, wy, 0, wy + wh, [[0, "#6aa6dc"], [1, "#bcdcee"]]); s.fillRect(wx, wy, ww, wh);
    for (let i = 0; i < 6; i++) { s.fillStyle = "rgba(255,255,255,.55)"; ell(s, wx + 40 + i * 90 + R() * 30, wy + 60 + R() * 70, 50 + R() * 40, 16 + R() * 10); s.fill(); }
    s.fillStyle = "#4e7e4a"; for (let i = 0; i < 8; i++) { circle(s, wx + i * 70 + R() * 20, wy + wh * .72, 50 + R() * 30); s.fill(); } s.fillStyle = "#3e6a3c"; s.fillRect(wx, wy + wh * .8, ww, wh * .2); s.fillStyle = "#e8dfcf"; for (let i = 0; i < 12; i++) s.fillRect(wx + i * 42, wy + wh * .78, 8, 40); s.restore();
    s.strokeStyle = "#e3d8c6"; s.lineWidth = 22; rr(s, wx, wy, ww, wh, 8); s.stroke(); s.lineWidth = 12; s.beginPath(); s.moveTo(wx + ww / 2, wy); s.lineTo(wx + ww / 2, wy + wh); s.moveTo(wx, wy + wh * .45); s.lineTo(wx + ww, wy + wh * .45); s.stroke();
    s.strokeStyle = "rgba(0,0,0,.18)"; s.lineWidth = 3; rr(s, wx + 11, wy + 11, ww - 22, wh - 22, 4); s.stroke();
    s.fillStyle = lgrad(s, 0, wy + wh + 6, 0, wy + wh + 30, [[0, "#efe6d6"], [1, "#a89a84"]]); rr(s, wx - 30, wy + wh + 6, ww + 60, 24, 4); s.fill(); contact(s, wx + ww / 2, wy + wh + 34, ww * .5, 10, .35);
    s.save(); s.translate(wx + 90, wy + wh + 6); s.fillStyle = "#e9edf2"; rr(s, -10, -70, 20, 70, 9); s.fill(); s.fillStyle = "#e0412f"; s.beginPath(); s.moveTo(-10, -70); s.lineTo(0, -96); s.lineTo(10, -70); s.fill(); s.fillRect(-18, -20, 8, 20); s.fillRect(10, -20, 8, 20); s.restore();
    s.save(); s.translate(wx + ww - 90, wy + wh + 6); s.fillStyle = "#b85a3a"; rr(s, -22, -36, 44, 36, 6); s.fill(); s.fillStyle = "#4f9a4a"; for (let i = 0; i < 7; i++) { s.save(); s.rotate(-1.2 + i * .4); ell(s, 0, -60, 10, 28); s.fill(); s.restore(); } s.restore();
    // curtains with folds
    for (const cx0 of [wx - 70, wx + ww + 10]) for (let i = 0; i < 4; i++) { const fx = cx0 + i * 16; s.fillStyle = lgrad(s, fx, 0, fx + 20, 0, [[0, "#7a3a2e"], [.5, "#c4644e"], [1, "#6a3026"]]); s.fillRect(fx, wy - 40, 20, wh + 110); }
    tubeH(s, wx - 90, wx + ww + 90, wy - 44, 6, "#8a6a4a");
    // bookshelf
    const bx = W * .03, byy = H * .14; s.fillStyle = "rgba(0,0,0,.35)"; s.fillRect(bx + 10, byy + 10, 300, 520); s.fillStyle = lgrad(s, bx, 0, bx + 300, 0, [[0, "#4a3020"], [.5, "#6a4a32"], [1, "#3a2618"]]); rr(s, bx, byy, 300, 520, 8); s.fill();
    for (let r = 0; r < 4; r++) { const sy = byy + 20 + r * 125; s.fillStyle = "#2a1c12"; s.fillRect(bx + 14, sy, 272, 105); s.fillStyle = lgrad(s, 0, sy, 0, sy + 20, [[0, "rgba(0,0,0,.5)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(bx + 14, sy, 272, 20);
      let x = bx + 20; while (x < bx + 270) { const w = 16 + R() * 14, h = 70 + R() * 26, c = ["#c25a4a", "#4a6a8e", "#d9b46a", "#3c5a45", "#8a5a8a", "#e0d6c0"][Math.floor(R() * 6)]; if (x + w > bx + 280) break; s.fillStyle = lgrad(s, x, 0, x + w, 0, [[0, shade(c, .15)], [1, shade(c, -.35)]]); s.fillRect(x, sy + 105 - h, w, h); s.fillStyle = "rgba(255,255,255,.3)"; s.fillRect(x + 3, sy + 105 - h + 10, w - 6, 3); x += w + 2; } }
    // framed Moon photo
    s.fillStyle = "rgba(0,0,0,.35)"; s.fillRect(W * .47 + 6, H * .06 + 8, 150, 124); s.fillStyle = "#e8dfcf"; rr(s, W * .47, H * .06, 150, 124, 6); s.fill(); s.fillStyle = "#0a0d16"; s.fillRect(W * .47 + 12, H * .06 + 12, 126, 100); s.fillStyle = rgrad(s, W * .47 + 66, H * .06 + 52, 4, 38, [[0, "#e6e0d4"], [1, "#8a847a"]]); circle(s, W * .47 + 75, H * .06 + 62, 36); s.fill();
    // floor: wooden planks, skirting board
    s.fillStyle = lgrad(s, 0, H * .82, 0, H * .86, [[0, "#efe6d6"], [1, "#a89a84"]]); s.fillRect(-W * .25, H * .82, W * 1.5, H * .04);
    let yy = H * .86, ph = 18; while (yy < H * 1.2) { for (let x = -W * .25 + ((yy * 7) % 200); x < W * 1.25; x += 260) { const c = ["#7a5a3c", "#6e5034", "#82603f"][Math.floor(R() * 3)]; s.fillStyle = c; s.fillRect(x, yy, 258, ph - 2); s.strokeStyle = "rgba(40,24,12,.18)"; s.lineWidth = 1; s.beginPath(); s.moveTo(x + 10, yy + ph * .4); s.quadraticCurveTo(x + 130, yy + ph * .6, x + 250, yy + ph * .3); s.stroke(); }
      s.fillStyle = "rgba(0,0,0,.25)"; s.fillRect(-W * .25, yy + ph - 2, W * 1.5, 2); yy += ph; ph *= 1.12; }
    // rug + sofa with shading
    contact(s, W * .45, H * .93, 640, 70, .35); s.fillStyle = "#8a3a2a"; ell(s, W * .45, H * .93, 600, 60); s.fill(); for (const [r, c] of [[540, "#b0503a"], [460, "#c8684e"], [380, "#a8463a"], [300, "#d9805e"]]) { s.fillStyle = c; ell(s, W * .45, H * .93, r, r * .1); s.fill(); }
    contact(s, W * .38, H * .86, W * .32, 28, .55);
    s.fillStyle = lgrad(s, 0, H * .46, 0, H * .62, [[0, "#5a7aa0"], [1, "#3f5a7a"]]); rr(s, W * .12, H * .46, W * .52, 170, 40); s.fill();
    for (let i = 0; i < 3; i++) { const cx = W * .14 + i * W * .165; s.fillStyle = rgrad(s, cx + W * .08, H * .5, 10, 200, [[0, "#6a8ab0"], [1, "#3f5a7a"]]); rr(s, cx, H * .47, W * .16, 140, 30); s.fill(); }
    s.fillStyle = lgrad(s, 0, H * .62, 0, H * .82, [[0, "#56789c"], [.2, "#4a6a8e"], [1, "#2c4460"]]); rr(s, W * .12, H * .62, W * .52, 200, 30); s.fill();
    s.strokeStyle = "rgba(0,0,0,.2)"; s.lineWidth = 3; s.beginPath(); s.moveTo(W * .38, H * .63); s.lineTo(W * .38, H * .7); s.stroke(); s.fillStyle = "rgba(255,255,255,.1)"; s.fillRect(W * .13, H * .625, W * .5, 4);
    for (const ax of [W * .1, W * .6]) { s.fillStyle = lgrad(s, ax, 0, ax + 90, 0, [[0, "#3f5a7a"], [.4, "#6a8ab0"], [1, "#2c4460"]]); rr(s, ax, H * .56, 90, 170, 30); s.fill(); }
    // floor lamp
    s.fillStyle = "#3a2a1e"; s.fillRect(W * .95 - 3, H * .32, 6, H * .52); ell(s, W * .95, H * .845, 40, 8); s.fill(); s.fillStyle = lgrad(s, W * .92, 0, W * .98, 0, [[0, "#e9d6a8"], [1, "#b89a6a"]]); s.beginPath(); s.moveTo(W * .93, H * .22); s.lineTo(W * .97, H * .22); s.lineTo(W * .99, H * .32); s.lineTo(W * .91, H * .32); s.closePath(); s.fill();
  });
  g.drawImage(cv, -W * .25, -H * .2);
}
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
  capsuleIn: CAPSULE_SCENE,
  thumbPOV: THUMB_SCENE,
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
          callout(g, W * .56, H * .62, W * .66, H * .52, "YOURS HAS TO LAST", "MUCH LONGER", fadeIn(t, S.dur * .6), GOLD); }
        text(g, worn ? "APOLLO CREWS STAYED 3 DAYS" : "A TINY SPACESHIP", W / 2, 110, { size: 44, w: 700, track: 6, a: fadeIn(t, .2) }); });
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
      interior(S, { key: "airlock", lx: W * .5, lc: "#dfe9ff", la: .09, tint: "#7fa0c0", tintA: .2, back: g => { bigHatch(g, W * .86, H * .48, 190, S.t);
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
      S.layer(3, g => drawPlanet(g, S.planets, W * .8, H * .1, 64, { rot: 2.4 + t * .02, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01, lights: 1 }));
      S.layer(1, g => {
        // regolith mound in cross-section: strata, rocks, texture, sunlit crest
        g.drawImage(dollSoil(), -W, -H * .1);
        const rooms = [["8 BUNKS", "#7fb8ff"], ["GALLEY", "#ffb867"], ["CLINIC · 1 DOCTOR", "#9fe3ff"], ["WORKSHOP · 3D PRINTER", "#ffcf5a"], ["GREENHOUSE", PINK]];
        rooms.forEach(([name, col], i) => { const x = x0 + i * (rw + 20), y = H * .32, h = H * .56;
          dollRoom(g, x, y, rw, h, col, i, t);
          roomProps(g, i, x, y, rw, h, t); g.restore();
          if (i < 4) { const ty = y + h * .5; g.fillStyle = lgrad(g, 0, ty - 50, 0, ty + 50, [[0, "#8d96a6"], [.5, "#c3cad6"], [1, "#59616f"]]); rr(g, x + rw + 2, ty - 50, 36, 100, 12); g.fill();
            for (let k = 0; k < 3; k++) { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x + rw + 8 + k * 10, ty - 46, 2, 92); } }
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
      S.layer(2, g => { greenhouseAisle(g, t, grow, 1 - dark * .85, mode); if (dark) { g.fillStyle = `rgba(2,3,10,${dark * .5})`; g.fillRect(-W, -H, W * 3, H * 3); } });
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
          const tip = Math.sin(t * 1.1) * .25 * dark, cx = W * .5, cy = H * .11; g.save(); g.globalAlpha = fadeIn(t, S.dur * .35); g.translate(cx, cy); g.rotate(tip); g.strokeStyle = "#e9edf2"; g.lineWidth = 6; g.beginPath(); g.moveTo(-380, 0); g.lineTo(380, 0); g.stroke();
          for (const [sx, col, lab] of [[-380, ORANGE, "HEAT"], [380, PINK, "LIGHT"]]) { g.save(); g.translate(sx, 0); g.rotate(-tip); glassCard(g, -90, 20, 180, 120, 20, col); text(g, lab, 0, 80, { size: 30, w: 700, col, track: 4 }); g.restore(); }
          g.restore(); g.fillStyle = "#e9edf2"; g.beginPath(); g.moveTo(cx - 20, cy + 40); g.lineTo(cx, cy); g.lineTo(cx + 20, cy + 40); g.fill(); }
        if (mode === "pilot") { const k = sstep(S.dur * .42, S.dur * .58, t), laugh = 1 - k;
          const P = A.idle(t); P.smile = lerp(1, .05, k); P.open = lerp(.55 * Math.abs(Math.sin(t * 8)) + .2, .45, k); P.brow = lerp(.3, 1, k); P.lid = .5 * laugh * (Math.sin(t * 8) > 0 ? 1 : .6); P.look = k > .5 ? [.6, -.6] : [.8, -.1]; P.head = lerp(-.12, -.2, k); P.armF = k > .5 ? [.4, .5] : [1.2, 1.6];
          person(g, { x: lerp(W * .34, W * .46, sstep(S.dur * .45, S.dur * .8, t)), y: stand(280, 1.75), sc: 1.75, c: CREW.pilot, P, light: L, slot: 0 });
          const P2 = A.idle(t, 3); P2.smile = lerp(.3, .9, k); P2.look = [.6, 0]; person(g, { x: W * .8, y: stand(300, 1.7), sc: 1.7, c: withBeard("you", 1.15), P: P2, face: -1, light: L, slot: 1 }); }
      });
      nearFrame(S, { left: false, blur: 10, fn: g => { for (const [x, y, a, sc] of [[-60, H + 40, -.5, 1.4], [90, H + 80, -.15, 1.1], [W + 40, H + 60, .55, 1.5], [W - 120, H + 90, .2, 1.0]]) { g.save(); g.translate(x, y); g.rotate(a + Math.sin(S.t * .6 + x) * .03); g.scale(sc, sc); g.fillStyle = "#0d2410"; ell(g, 0, -170, 70, 190); g.fill(); g.strokeStyle = "rgba(255,120,230,.25)"; g.lineWidth = 4; g.beginPath(); g.ellipse(0, -170, 70, 190, 0, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); g.restore(); } } });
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
      S.layer(2.4, g => { const P = PALS.comm; hullWall(g, "comm", P); wallLive(g, "comm", t, P, { coveA: dark ? .25 : .6 });
        g.fillStyle = `rgba(3,5,10,${dark ? .6 : .38})`; g.fillRect(-W, -H, W * 3, H * 3);
        const mon = sc === "wedding" ? [W * .4, H * .1, W * .52, H * .5] : [W * .2, H * .08, W * .6, H * .52];
        pool(g, mon[0] + mon[2] / 2, mon[1] + mon[3] / 2, mon[2] * .9, mon[3] * 1.15, glowCol, dark ? .2 : .14);
        // side racks with small screens + status lights
        for (const [x, k] of [[W * .03, 0], [W * .86, 1]]) { if (sc === "wedding" && k) continue; raised(g, x, H * .12, W * .11, H * .56, 10, "#1a2030"); wallScreen(g, x + 24, H * .16, W * .11 - 48, 110, k ? GREEN : CYAN, t + k, k ? 2 : 0); wallScreen(g, x + 24, H * .34, W * .11 - 48, 90, k ? GOLD : CYAN, t + k * 2, 1);
          for (let i = 0; i < 6; i++) { const on = Math.sin(t * 2 + i + k * 3) > 0, c = ["#3fd17a", "#ffcf5a"][i % 2]; g.fillStyle = on ? c : "#20262f"; circle(g, x + 30 + i * 30, H * .52, 5); g.fill(); if (on) glow(g, x + 30 + i * 30, H * .52, 16, c, .5); } }
        // headset on a hook
        g.strokeStyle = "#20242c"; g.lineWidth = 7; g.beginPath(); g.arc(W * .82, H * .6, 30, Math.PI, TAU); g.stroke(); g.fillStyle = "#20242c"; rr(g, W * .82 - 40, H * .6 - 6, 16, 32, 6); g.fill(); rr(g, W * .82 + 24, H * .6 - 6, 16, 32, 6); g.fill();
        monitor(g, mon[0], mon[1], mon[2], mon[3], (m, x, y, w, h) => screenContent(m, sc, x, y, w, h, t, S), glowCol);
        // console counter under the screen: top surface catches the screen light
        const cy = H * .66; g.fillStyle = lgrad(g, 0, cy - 26, 0, cy, [[0, "#1c2332"], [1, "#2e384c"]]); g.fillRect(-W, cy - 26, W * 3, 26);
        pool(g, mon[0] + mon[2] / 2, cy - 12, mon[2] * .6, 22, glowCol, dark ? .35 : .22);
        g.fillStyle = lgrad(g, 0, cy, 0, cy + 34, [[0, "#4a5670"], [.1, "#252d3e"], [1, "#121722"]]); g.fillRect(-W, cy, W * 3, 34); g.fillStyle = "#0a0d14"; g.fillRect(-W, cy + 34, W * 3, H);
        for (let x = -200; x < W + 200; x += 300) for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(0,0,0,.5)"; rr(g, x + k * 16, cy + 70, 8, 40, 4); g.fill(); }
        g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(-W, cy + 34, W * 3, 14);
        // keyboard, mug, notes on the counter
        const kx = W * .52, ky = cy - 16; onDesk(g, kx, ky + 8, 200); g.fillStyle = "#151a24"; g.beginPath(); g.moveTo(kx - 170, ky + 6); g.lineTo(kx + 170, ky + 6); g.lineTo(kx + 150, ky - 10); g.lineTo(kx - 150, ky - 10); g.closePath(); g.fill();
        for (let r = 0; r < 3; r++) for (let c = 0; c < 18; c++) { g.fillStyle = (r * 18 + c) % 11 === 0 ? rgba(glowCol, .5) : "#2a3244"; g.fillRect(kx - 146 + c * 16.5 + r * 4, ky - 7 + r * 4.5, 13, 3.4); }
        onDesk(g, W * .26, cy - 10, 30); mug(g, W * .26, cy - 10, 1.4, "#e0412f", 1, t);
        g.save(); g.translate(W * .7, cy - 14); g.rotate(-.04); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(2, 3, 120, 10); g.fillStyle = "#cfd6e2"; g.fillRect(0, 0, 120, 10); g.fillStyle = "#f2e27a"; g.fillRect(140, -2, 40, 12); g.restore(); });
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
          const dk = inv(S.dur * .4, S.dur * .58, t); if (dk > 0 && dk < 1) { g.save(); g.strokeStyle = CYAN; g.lineWidth = 6; g.beginPath(); g.arc(W * .72, H * .3, 54, -Math.PI / 2, -Math.PI / 2 + TAU * dk); g.stroke(); text(g, (1.3 * dk).toFixed(1) + " s", W * .72, H * .3, { font: F.mono, size: 26, w: 700, col: CYAN }); g.restore(); } }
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
        const mx = W * .54, my = H * .2; scrubber(g, mx, my, t, co2 ? lerp(2, 14, scrub) : 8, co2 && scrub < .5);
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
      S.layer(2, g => { bunkPod(g);
        const blink = call ? (Math.sin(t * 8) > 0 ? 1 : .3) : .55, pc = call ? RED : CYAN, px = W * .78, py = H * .26;
        bezel(g, px, py, 220, 130, 10); g.fillStyle = "#03060b"; rr(g, px, py, 220, 130, 6); g.fill(); g.fillStyle = rgba(pc, call ? blink * .55 : .12); rr(g, px + 6, py + 6, 208, 118, 5); g.fill();
        text(g, call ? "03:00" : "0" + (2 + Math.floor(p * 2)) + ":" + String(Math.floor(fract(p * 2) * 60)).padStart(2, "0"), px + 110, py + 58, { font: F.mono, size: 46, w: 700, col: call ? "#fff" : rgba(CYAN, .9), glow: rgba(pc, .7), glowR: 16 });
        text(g, call ? "INCOMING · HOUSTON" : "DAY 3 · WAITING", px + 110, py + 104, { size: 15, w: 700, track: 3, col: rgba(pc, .9) }); glassSheen(g, px, py, 220, 130);
        g.fillStyle = "rgba(2,4,12,.42)"; g.fillRect(-W, -H, W * 3, H * 3);
        pool(g, px + 110, py + 65, 520, 420, pc, call ? .3 * blink : .14); pool(g, W * .45, H * .62, 520, 200, pc, call ? .14 * blink : .06);
        motes(g, t, 31, 40, W * .3, H * .15, W * .6, H * .6, call ? "#ffb0a0" : "#bcd4ff", .35); });
      S.layer(1.1, g => { const P = pose({ armF: [.4, .5], armB: [.3, .4] }); P.blink = 0; P.lid = call ? lerp(1, 0, fadeIn(t, S.dur * .3)) : .25 + .1 * Math.sin(t * .7); P.look = call ? [.8, -.6] : [.2, -1]; P.smile = call ? 0 : -.15; P.brow = call ? .6 * fadeIn(t, S.dur * .35) : -.4;
        if (call && t > S.dur * .45) { P.head = -.25; P.armF = [1.4, .6]; }
        g.fillStyle = "rgba(0,0,0,.35)"; ell(g, W * .44, H * .7, 150, 22); g.fill(); g.fillStyle = lgrad(g, 0, H * .6, 0, H * .7, [[0, "#c9cfdb"], [1, "#6a7488"]]); rr(g, W * .39, H * .585, 250, 90, 40); g.fill(); g.strokeStyle = "rgba(0,0,0,.15)"; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .4, H * .63); g.quadraticCurveTo(W * .46, H * .615, W * .52, H * .635); g.stroke();
        lying(g, W * .7, H * .67, 1.2, CREW.you, P, { light: { a: 0, rim: call ? RED : "#7fa6ff", rimA: .9, amt: .6, shadow: "#03050c" } });
        g.fillStyle = lgrad(g, 0, H * .6, 0, H * .72, [[0, "#3c4a6c"], [1, "#222b40"]]); g.beginPath(); g.moveTo(W * .535, H * .705); g.bezierCurveTo(W * .54, H * .6, W * .62, H * .61, W * .7, H * .63); g.quadraticCurveTo(W * .76, H * .64, W * .76, H * .705); g.closePath(); g.fill();
        g.strokeStyle = "rgba(160,190,255,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .545, H * .628); g.bezierCurveTo(W * .58, H * .6, W * .64, H * .615, W * .7, H * .633); g.stroke();
        g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 2; for (let k = 1; k < 5; k++) { const x = W * (.55 + k * .042); g.beginPath(); g.moveTo(x, H * .62 + (k === 1 ? 4 : 0)); g.quadraticCurveTo(x + 8, H * .66, x - 4, H * .703); g.stroke(); }
        g.fillStyle = "#c46a2a"; g.fillRect(W * .6, H * .615, 10, 92); });
      S.screen(g => { if (!call) hud(g, t, .5, "THREE DAYS OF WAITING", "YOU BARELY SLEEP", CYAN); });
    },
  },
  window: {
    grade: { bloom: .75, temp: -.15, con: 1.12, vig: .8 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.1 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 171, 1400, W * 1.6, H * 1.6, .7); });
      S.layer(8, g => { drawPlanet(g, S.planets, W * .58, H * .4, 170, { rot: 3.6 + t * .02, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01, lights: 1 }); if (sh.mood === "locked") { const k = E.outBack(clamp((t - S.dur * .55) / .6)); if (k > 0) { g.save(); g.translate(W * .58, H * .4); g.scale(k, k); g.strokeStyle = "#e9edf2"; g.lineWidth = 16; g.beginPath(); g.arc(0, -40, 50, Math.PI, 0); g.stroke(); g.fillStyle = GOLD; rr(g, -76, -40, 152, 120, 18); g.fill(); g.fillStyle = "#3a2a10"; circle(g, 0, 10, 14); g.fill(); g.fillRect(-6, 10, 12, 36); g.restore(); } } });
      S.layer(1.5, g => { windowWall(g); pool(g, W * .2, H * .7, 700, 420, "#ffcf9a", .1); g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(150,200,255,.18)"; g.lineWidth = 6; g.beginPath(); g.arc(W * .58, H * .42, 336, 2.2, 3.6); g.stroke(); g.restore(); });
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
          text(g, "PRINTING A SPLINT", W * .8 + 125, H * .34 - 30, { size: 22, w: 700, track: 4, col: CYAN, a: fadeIn(t, S.dur * .42) });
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
        desk(g, tx, ty, 640, "#3d4452", 150); onDesk(g, tx - 140, ty, 26); onDesk(g, tx + 60, ty, 26); onDesk(g, tx + 160, ty, 60); const tilt = ph === "shake" ? sstep(1.5, 2.5, t) : ph === "alarm" ? 1 : 0;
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
      S.layer(2, g => { const P = PALS.leak; hullWall(g, "leak", P); wallLive(g, "leak", t, P, { coveA: .5 }); g.fillStyle = "rgba(4,4,10,.35)"; g.fillRect(-W, -H, W * 3, H * 3);
        // pressure seal band between two hull segments
        g.fillStyle = lgrad(g, 0, cy - 30, 0, cy + 30, [[0, "#1a1f29"], [.2, "#5a6372"], [.5, "#3a414e"], [1, "#11151b"]]); g.fillRect(-W, cy - 30, W * 3, 60); g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(-W, cy - 24, W * 3, 2);
        for (let x = -200; x < W + 200; x += 70) { screw(g, x, cy - 16, 4); screw(g, x + 35, cy + 16, 4); }
        hazard(g, -W, cy + 30, W * 3, 10); tag(g, cx + 300, cy + 52, "MOD 3 · SEAL B-12", "#ddd8c8", "#1b2030", 13);
        const al = .5 + .5 * Math.sin(t * 6); g.fillStyle = `rgba(255,40,30,${.06 + .08 * al})`; g.fillRect(-W, -H, W * 3, H * 3); glow(g, cx, cy, 420, "#ff3b30", .12 + .1 * al); glow(g, W * .1, H * .12, 300, "#ff3b30", .3 * al); g.fillStyle = `rgba(255,60,40,${.5 + .5 * al})`; rr(g, W * .1 - 30, H * .12 - 14, 60, 28, 8); g.fill();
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
      S.layer(1.1, g => { const cx = W * .42, cy = H * .62, by = cy + 132, pk = clamp(t / (S.dur * .62)), lift = sstep(S.dur * .7, S.dur * .8, t);
        desk(g, cx, by, 800, "#4a4a52", 170); printer3d(g, cx, by - 6, 500, 470, t, pk, (m, plateY, k) => lift < 1 ? buckleLayers(m, cx, plateY - lift * 300, k) : plateY);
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
      if (mode === "rock") { S.cam = camAt({ from: { z: 1.0, y: 10 }, to: { z: 1.08, y: -10 } }, p);
        lunar(S, { ex: W * .8, ey: H * .26, er: 54, sx: W * .08, sy: H * .46 });
        S.layer(1.25, g => { g.fillStyle = "rgba(2,3,8,.35)"; g.fillRect(-W, -H, W * 3, H * 3); });
        S.layer(1.2, g => { const cx = W * .5, cy = H * .62, tilt = Math.sin(t * .6) * .05; g.save(); g.translate(cx, cy); g.rotate(tilt);
          // EVA glove cradling the pale rock: cuff from the right, palm under, thumb over the left, fingers curled in front
          g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = "#b9bec6"; rr(g, 180, 10, 460, 190, 80); g.fill(); g.shadowColor = "transparent"; g.fillStyle = lgrad(g, 0, 10, 0, 200, [[0, "rgba(255,255,255,.35)"], [.4, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,.35)"]]); rr(g, 180, 10, 460, 190, 80); g.fill(); g.fillStyle = "#e0412f"; g.fillRect(400, 10, 26, 190); g.fillStyle = "#9aa3af"; rr(g, 170, 0, 50, 210, 20); g.fill();
          g.fillStyle = lgrad(g, -260, 0, 240, 160, [[0, "#eef0f3"], [1, "#a3abb6"]]); g.beginPath(); g.moveTo(200, 20); g.bezierCurveTo(120, 150, -200, 170, -250, 90); g.bezierCurveTo(-270, 50, -230, 20, -180, 30); g.lineTo(200, 40); g.closePath(); g.fill();
          g.fillStyle = lgrad(g, -140, -150, 140, 60, [[0, "#f4f1ea"], [1, "#a7a39b"]]); g.beginPath(); g.moveTo(-150, 20); g.lineTo(-70, -130); g.lineTo(50, -110); g.lineTo(150, -20); g.lineTo(80, 60); g.lineTo(-80, 60); g.closePath(); g.fill();
          g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.moveTo(-70, -130); g.lineTo(50, -110); g.lineTo(-10, -50); g.closePath(); g.fill(); g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.moveTo(80, 60); g.lineTo(150, -20); g.lineTo(60, 10); g.closePath(); g.fill();
          g.save(); g.translate(-190, 40); g.rotate(-.9); g.fillStyle = lgrad(g, -26, 0, 26, 0, [[0, "#f4f5f7"], [1, "#9aa3af"]]); rr(g, -26, -110, 52, 130, 26); g.fill(); g.strokeStyle = "rgba(60,68,82,.55)"; g.lineWidth = 3; rr(g, -26, -110, 52, 130, 26); g.stroke(); g.strokeStyle = "rgba(90,98,110,.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -50); g.lineTo(20, -50); g.stroke(); g.restore();
          for (let i = 0; i < 4; i++) { const fx = -110 + i * 72, fy = 40 + Math.abs(i - 1.5) * 8; g.fillStyle = lgrad(g, fx, fy, fx + 66, fy + 92, [[0, "#f6f7f9"], [.55, shade("#d6dbe2", -i * .04)], [1, "#8d96a3"]]); rr(g, fx, fy, 66, 92, 30); g.fill(); g.strokeStyle = "rgba(60,68,82,.55)"; g.lineWidth = 3; rr(g, fx, fy, 66, 92, 30); g.stroke(); g.strokeStyle = "rgba(90,98,110,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-100 + i * 72, 90 + Math.abs(i - 1.5) * 8); g.lineTo(-54 + i * 72, 90 + Math.abs(i - 1.5) * 8); g.stroke(); }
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
          desk(g, tk, ty, 1080, "#3a4356", 260); cake(g, tk, ty - 8, t);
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
        S.layer(1.1, g => { const L = { a: -1.2, rim: "#fff4dc", rimA: .6, amt: .32, shadow: "#1a2a40", cel: .3 }, bob = Math.sin(t * 3.2) * 4, sc = 1.3;
          // two recovery crew carry the stretcher at hand height; it sways with their steps
          const navy = { outfit: "#22344f", accent: "#ffcf5a", casual: false, suitJacket: false };
          const carriers = [[W * .2, Object.assign({}, CREW.groom, navy, { hair: "#2a1d15" }), 1], [W * .8, Object.assign({}, CREW.pilot, { outfit: "#22344f" }), -1]];
          const hands = carriers.map(([x, c, f], i) => { const P = A.walk(t * .45, i); P.armF = [.55, .55]; P.armB = [.5, .55]; P.look = [.3, .5]; P.brow = -.25; P.lean = -.04;
            const o = { x, y: H * 1.0 + (i ? -bob : bob) * .3, sc, c, P, face: f, slot: i, light: L }; return [o, handAt(o)]; });
          const [hl, hr] = [hands[0][1], hands[1][1]], sy = (hl[1] + hr[1]) / 2 + bob;
          // back carrier first, stretcher, patient, then the front carrier's arm reads over the pole
          person(g, hands[1][0]);
          g.fillStyle = "rgba(0,0,0,.25)"; ell(g, W * .5, H * .99, 520, 26); g.fill();
          g.strokeStyle = "#3a414d"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(hl[0], hl[1] + 4); g.lineTo(hr[0], hr[1] + 4); g.stroke(); g.lineCap = "butt";
          g.fillStyle = lgrad(g, 0, sy - 16, 0, sy + 14, [[0, "#f2a23a"], [1, "#b8641c"]]); rr(g, hl[0] + 50, sy - 14, hr[0] - hl[0] - 100, 26, 10); g.fill();
          for (const xx of [hl[0] + 120, hr[0] - 120]) { g.fillStyle = "#2a2f38"; g.fillRect(xx - 6, sy + 10, 12, 30); }
          const P = pose({ smile: -.35, brow: -.75, armF: [.2, .2], armB: [.15, .25], look: [-.2, -1], lid: .4, open: .18 }); lying(g, W * .66, sy - 50, 1.12, withBeard("you", 1.1), P, { light: L });
          // a silver thermal blanket over the legs
          g.fillStyle = lgrad(g, W * .5, 0, W * .67, 0, [[0, "#9aa6b6"], [.5, "#e6ebf2"], [1, "#8a94a4"]]); g.beginPath(); g.moveTo(W * .5, sy - 14); g.quadraticCurveTo(W * .58, sy - 92, W * .67, sy - 70); g.lineTo(W * .68, sy - 14); g.closePath(); g.fill();
          g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(W * (.52 + k * .035), sy - 18); g.lineTo(W * (.54 + k * .035), sy - 70); g.stroke(); }
          person(g, hands[0][0]);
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
      S.layer(2.2, g => { nephewRoom(g);
        g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, W * .7, H * .2, W * .4, H * 1.0, [[0, "rgba(255,226,170,.16)"], [1, "rgba(255,226,170,0)"]]); g.beginPath(); g.moveTo(W * .62, H * .12); g.lineTo(W * .62 + 480, H * .12); g.lineTo(W * .7, H * 1.05); g.lineTo(W * .12, H * 1.05); g.closePath(); g.fill(); g.restore();
        motes(g, t, 41, 60, W * .25, H * .2, W * .55, H * .8, "#ffe6b8", .55); glow(g, W * .95, H * .3, 340, "#ffc070", .3); pool(g, W * .9, H * .9, 420, 90, "#ffc070", .14); });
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
  if (sc === "cancel") { const rows = [["NEXT CARGO LANDER", "CANCELLED"], ["YOUR RIDE HOME", "CANCELLED"], ["NEW ESTIMATE", ["A FEW MONTHS", "1 YEAR", "—"][Math.min(2, Math.floor(t / (S.dur * .28)))]]];
    rows.forEach(([a, b], i) => { const k = fadeIn(t, .3 + i * S.dur * .18); text(m, a, x + 50, y + 90 + i * 110, { size: 38, w: 600, align: "left", a: k }); text(m, b, x + w - 50, y + 90 + i * 110, { size: 40, w: 700, align: "right", col: RED, a: k }); }); }
  if (sc === "call") { m.fillStyle = "#2a3a50"; m.fillRect(x, y, w, h); glow(m, x + w * .7, y + h * .3, 500, "#ffd9a0", .3); const P = A.idle(t, 6); const reply = t > S.dur * .58; P.smile = reply ? 1 : .5; P.open = reply ? .4 * Math.abs(Math.sin(t * 8)) * (t < S.dur * .8 ? 1 : 0) : 0; P.look = [0, -.1];
    person(m, { x: x + w / 2, y: y + h * 1.3, sc: 1.3, c: CREW.mom, P, view: "front", slot: 5, light: { a: -1.2, rimA: .5, amt: .3 } }); if (reply) text(m, "“I love you too.”", x + w / 2, y + h - 50, { size: 40, w: 600, col: "#fff", a: fadeIn(t, S.dur * .58) }); }
  if (sc === "wedding") { m.fillStyle = lgrad(m, 0, y, 0, y + h, [[0, "#cdb294"], [1, "#8a6a50"]]); m.fillRect(x, y, w, h); glow(m, x + w * .5, y + h * .4, w * .5, "#ffe2b8", .25); for (let i = 0; i < 20; i++) { m.fillStyle = "rgba(255,255,255,.5)"; circle(m, x + (i * 97 % w), y + (i * 53 % (h * .5)), 6); m.fill(); }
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
  if (i === 1) { desk(g, x + w / 2, fy - 130, 300, "#3d4452", 130); mug(g, x + w / 2 - 60, fy - 130, 1, "#e9e4da", 1, t); tray(g, x + w / 2 + 30, fy - 128, .8); [["cmdr", -1], ["you", 1]].forEach(([k, f], j) => { chair(g, x + w / 2 + (j ? 170 : -170) - f * 18, fy - 40, s * 1.6, f); person(g, { x: x + w / 2 + (j ? 170 : -170), y: fy - 40, sc: s * 1.6, c: CREW[k], P: Object.assign(A.sit(t + j, j), { armF: [1.1, .9], look: [.6, 0], smile: .5, open: j ? .2 * Math.abs(Math.sin(t * 5)) : 0 }), face: f, slot: j, light: L, shadow: false }); }); }
  if (i === 2) { g.fillStyle = "#a9b8c6"; rr(g, x + 60, fy - 110, 260, 36, 16); g.fill(); g.fillStyle = "#6d7d8c"; g.fillRect(x + 80, fy - 74, 14, 74); g.fillRect(x + 290, fy - 74, 14, 74); g.fillStyle = "#2fb3a8"; rr(g, x + w - 130, y + 110, 56, 56, 8); g.fill(); g.fillStyle = "#e9f6ff"; g.fillRect(x + w - 108, y + 120, 12, 36); g.fillRect(x + w - 120, y + 132, 36, 12); person(g, { x: x + w * .74, y: fy, sc: s * 1.6, c: CREW.doc, P: Object.assign(A.idle(t, 3), { armF: [1.3, .6], smile: .4 }), face: -1, light: L }); }
  if (i === 3) { const pk = (t * .12) % 1; printer3d(g, x + 155, fy - 8, 230, 220, t, pk, (m, plateY, k) => { const hh = 70 * k; m.fillStyle = lgrad(m, 0, plateY - hh, 0, plateY, [[0, "#ffb05a"], [1, "#d8702a"]]); rr(m, x + 125, plateY - hh, 60, hh, 6); m.fill(); return plateY - hh; }); person(g, { x: x + w * .72, y: fy, sc: s * 1.6, c: CREW.kenji, P: Object.assign(A.idle(t, 2), { armF: [1.5, .5], look: [.6, .3] }), face: -1, light: L });  }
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


// dollhouse helpers: soil cross-section (cached) and a detailed module room
function dollSoil() {
  return cached("doll:soil", W * 3, Math.ceil(H * 2.2), (g, w, h) => {
    g.translate(W, H * .1);
    const crest = (x) => H * .24 - Math.sin(clamp((x + W * .2) / (W * 1.4)) * Math.PI) * H * .13 + Math.sin(x * .013) * 6;
    g.beginPath(); g.moveTo(-W, crest(-W)); for (let x = -W; x <= W * 2; x += 20) g.lineTo(x, crest(x)); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.closePath();
    g.save(); g.clip();
    g.fillStyle = lgrad(g, 0, 0, 0, H * 1.1, [[0, "#6d6862"], [.35, "#57534e"], [1, "#2e2c2a"]]); g.fillRect(-W, -H, W * 3, H * 3);
    // strata bands
    for (let k = 0; k < 7; k++) { const y0 = H * (.34 + k * .1); g.fillStyle = k % 2 ? "rgba(0,0,0,.08)" : "rgba(255,240,220,.04)"; g.beginPath(); g.moveTo(-W, y0);
      for (let x = -W; x <= W * 2; x += 40) g.lineTo(x, y0 + Math.sin(x * .004 + k) * 14 + Math.sin(x * .017 + k * 3) * 5); g.lineTo(W * 2, y0 + 70); g.lineTo(-W, y0 + 70); g.fill(); }
    texturize(g, -W, -H, W * 3, H * 3, .9, 11);
    // embedded rocks with lit tops
    const R = rng(23); for (let i = 0; i < 160; i++) { const x = -W + R() * W * 3, y = H * (.3 + R() * .8), r = 4 + R() * R() * 26;
      g.fillStyle = shade("#4a4642", (R() - .5) * .3); ell(g, x, y, r * 1.3, r, R()); g.fill(); g.fillStyle = "rgba(255,245,230,.12)"; ell(g, x - r * .2, y - r * .4, r * .8, r * .35, R() * .3); g.fill(); }
    g.restore();
    // sunlit crest line + boulders on top
    g.strokeStyle = "rgba(255,240,215,.45)"; g.lineWidth = 5; g.beginPath(); for (let x = -W; x <= W * 2; x += 20) x === -W ? g.moveTo(x, crest(x)) : g.lineTo(x, crest(x)); g.stroke();
    for (let i = 0; i < 26; i++) { const x = -W + R() * W * 3, y = crest(x), r = 8 + R() * 22; g.fillStyle = "#5c5853"; ell(g, x, y - r * .4, r * 1.4, r * .8); g.fill(); g.fillStyle = "rgba(255,240,220,.35)"; ell(g, x - r * .4, y - r * .8, r * .7, r * .3); g.fill(); }
  });
}
function dollRoom(g, x, y, rw, h, col, i, t) {
  // hull: thick ribbed shell with a metallic gradient
  g.fillStyle = "rgba(0,0,0,.45)"; rr(g, x - 26, y - 14, rw + 52, h + 44, 128); g.fill();
  g.fillStyle = lgrad(g, 0, y - 18, 0, y + h + 18, [[0, "#e6e9ee"], [.15, "#b7bdc7"], [.6, "#8e96a3"], [1, "#5d6470"]]); rr(g, x - 18, y - 18, rw + 36, h + 36, 122); g.fill();
  for (let k = 1; k < 6; k++) { const xx = x - 18 + k * (rw + 36) / 6; g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(xx - 2, y - 18, 4, 14); g.fillRect(xx - 2, y + h + 4, 4, 14); }
  // interior walls tinted by the room's light
  const pink = col === PINK; g.save(); rr(g, x, y, rw, h, 104); g.clip();
  g.fillStyle = lgrad(g, 0, y, 0, y + h, [[0, pink ? "#3a1a44" : "#26304a"], [.7, pink ? "#2a1232" : "#1b2234"], [1, "#0f131c"]]); g.fillRect(x, y, rw, h);
  for (let k = 1; k < 8; k++) { const xx = x + k * rw / 8; g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(xx - 1, y, 2, h - 70); g.fillStyle = "rgba(255,255,255,.04)"; g.fillRect(xx + 1, y, 1, h - 70); }
  g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(x, y + h * .52, rw, 3); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x, y + h * .52 + 3, rw, 6);
  // pipes along the ceiling
  for (const [yy, c] of [[y + 30, "#7f8899"], [y + 46, "#a0703c"]]) { g.fillStyle = lgrad(g, 0, yy - 5, 0, yy + 5, [[0, shade(c, .3)], [1, shade(c, -.35)]]); g.fillRect(x, yy - 5, rw, 10); }
  // ceiling light strip and its glow
  const fl = .9 + .1 * Math.sin(t * 3 + i * 2);
  g.fillStyle = "#fff6e6"; rr(g, x + rw * .28, y + 116, rw * .44, 8, 4); g.fill(); glow(g, x + rw / 2, y + 124, rw * .9, col, .4 * fl);
  g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, y + 124, 0, y + h, [[0, rgba(col, .16)], [1, rgba(col, 0)]]);
  g.beginPath(); g.moveTo(x + rw * .28, y + 124); g.lineTo(x + rw * .72, y + 124); g.lineTo(x + rw, y + h - 70); g.lineTo(x, y + h - 70); g.closePath(); g.fill(); g.restore();
  // floor grating with a front lip
  g.fillStyle = "#121620"; g.fillRect(x, y + h - 70, rw, 70); g.strokeStyle = "rgba(255,255,255,.06)"; g.lineWidth = 1; for (let k = 0; k < 24; k++) { g.beginPath(); g.moveTo(x + k * rw / 24, y + h - 70); g.lineTo(x + k * rw / 24 + (k - 12) * 4, y + h); g.stroke(); }
  g.fillStyle = rgba(col, .18); g.fillRect(x, y + h - 72, rw, 3);
  // ambient occlusion: darker corners
  g.fillStyle = rgrad(g, x + rw / 2, y + h * .45, rw * .3, rw * .8, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.5)"]]); g.fillRect(x, y, rw, h);
}
