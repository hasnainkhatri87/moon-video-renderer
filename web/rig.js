// character rig: posed vector people (3/4 side view, front view, back view), EVA suits, faces, lit with shade + rim light
import { TAU, clamp, lerp, rgba, mix, shade, scratch, circle, ell, rr, noise1, fract, hash, E, sstep } from "./core.js";

export const CREW = {
  you:   { skin: "#e2b088", hair: "#3a2418", style: "short", outfit: "#2d3d5c", accent: "#e0412f", beard: 0, you: true, iris: "#4a6b8a" },
  cmdr:  { skin: "#7b4a2d", hair: "#1b1210", style: "bun", outfit: "#4a5566", accent: "#e8b54a", lashes: true },
  doc:   { skin: "#f1cba7", hair: "#d9b46a", style: "bun", outfit: "#c9d3dc", accent: "#2fb3a8", iris: "#3d7fa8", lashes: true },
  kenji: { skin: "#e6c096", hair: "#16120f", style: "short", outfit: "#3c5a45", accent: "#9be15d", glasses: true },
  amara: { skin: "#c58b5c", hair: "#24160f", style: "pony", outfit: "#5a4636", accent: "#ff8a3d", lashes: true },
  tomas: { skin: "#b87b4f", hair: "#2a1d15", style: "bald", outfit: "#4b4f57", accent: "#ffd23f", beard: .8 },
  priya: { skin: "#a56e48", hair: "#120c0a", style: "long", outfit: "#3f3a5c", accent: "#b48cff", lashes: true },
  sam:   { skin: "#f3d3b3", hair: "#b4502a", style: "curly", outfit: "#2f4f66", accent: "#5bc0ff", iris: "#4f8a4a" },
  pilot: { skin: "#d8a27a", hair: "#3a2a1e", style: "pony", outfit: "#1d3557", accent: "#ffcf5a", lashes: true },
  nephew:{ skin: "#e2b088", hair: "#5a3a22", style: "curly", outfit: "#e0412f", accent: "#ffcf5a", iris: "#4a6b8a", casual: true },
  houston:{ skin: "#c58b5c", hair: "#2a1d15", style: "short", outfit: "#e9edf2", accent: "#1d3557", glasses: true, casual: true },
  mom:   { skin: "#e2b088", hair: "#8a8a8a", style: "bun", outfit: "#7a5a8a", accent: "#ffcf5a", lashes: true, casual: true },
  sister:{ skin: "#e2b088", hair: "#3a2418", style: "long", outfit: "#f6f2ea", accent: "#ffcf5a", lashes: true, casual: true, dress: true },
  groom: { skin: "#b87b4f", hair: "#16120f", style: "short", outfit: "#1b1e24", accent: "#e9edf2", casual: true, suitJacket: true },
};

// pose: angles in radians, 0 = limb hanging straight down; + swings toward facing direction
// brow: + raised (surprise), - worried/strained.  lid: 0 open .. 1 closed (tired/sad).  sit: seated (hip at y)
export function pose(o = {}) {
  return Object.assign({
    lean: 0, bob: 0, head: 0, armB: [.12, .2], armF: [-.06, .25], legB: [.05, 0], legF: [-.05, 0],
    smile: .15, open: 0, brow: 0, blink: 0, lid: 0, look: [0, 0], handF: "open", handB: "open", sit: false,
  }, o);
}
export function mixPose(a, b, k) {
  const o = {};
  for (const key in a) {
    const x = a[key], y = b[key] ?? x;
    o[key] = typeof x === "number" ? lerp(x, y, k) : Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : (k < .5 ? x : y);
  }
  return o;
}
// ---- motion library (t in seconds)
export function blinkAt(t, seed = 0) { const p = fract(t * .29 + hash(seed) * 7); return p < .024 ? Math.sin(p / .024 * Math.PI) : 0; }
export const A = {
  idle(t, s = 0) { const b = Math.sin(t * 1.7 + s), w = noise1(t * .35 + s * 3);
    return pose({ bob: b * 1.6, lean: .02 + b * .006 + w * .012, head: noise1(t * .3 + s) * .06, armB: [.1 + b * .015, .24 + w * .04], armF: [-.05 - b * .015, .3 - w * .04], blink: blinkAt(t, s), look: [noise1(t * .4 + s) * .6, noise1(t * .23 + s + 9) * .15] }); },
  hop(t, s = 0, h = 46) { const ph = fract(t * .95 + s), air = Math.sin(ph * Math.PI), land = 1 - air;
    return pose({ bob: -air * h, lean: .22, legF: [.25 - air * .15, .35 + land * .55], legB: [-.05 - air * .2, .3 + land * .6], armF: [.55, .55], armB: [.35, .5], head: -.06, blink: blinkAt(t, s), smile: .35, open: .15 }); },
  walk(t, s = 0, sp = 1) { const ph = t * 5.2 * sp + s, a = Math.sin(ph);
    return pose({ bob: -Math.abs(Math.cos(ph)) * 4, lean: .05, head: Math.sin(ph * 2) * .015, legF: [a * .38, Math.max(0, -Math.cos(ph)) * .7 + .05], legB: [-a * .38, Math.max(0, Math.cos(ph)) * .7 + .05], armF: [-a * .32, .35], armB: [a * .32, .35], blink: blinkAt(t, s), look: [.2, 0] }); },
  run(t, s = 0) { const ph = t * 9 + s, a = Math.sin(ph);
    return pose({ bob: -Math.abs(Math.cos(ph)) * 9, lean: .16, legF: [a * .6, Math.max(0, -Math.cos(ph)) * 1.3 + .15], legB: [-a * .6, Math.max(0, Math.cos(ph)) * 1.3 + .15], armF: [-a * .6, 1.5], armB: [a * .6, 1.5], handF: "fist", handB: "fist", open: .25, blink: blinkAt(t, s), look: [.4, 0] }); },
  sit(t, s = 0) { const b = Math.sin(t * 1.6 + s); return pose({ sit: true, bob: b, legF: [1.45, 1.45], legB: [1.4, 1.5], armF: [.5, .9], armB: [.45, .9], blink: blinkAt(t, s), head: noise1(t * .3 + s) * .05, look: [noise1(t * .4 + s) * .5, 0] }); },
  type(t, s = 0) { const p = A.sit(t, s); p.armF = [.95 + Math.sin(t * 13) * .04, .75]; p.armB = [.9 + Math.sin(t * 11 + 1) * .04, .8]; p.head = .12; p.look = [.6, .5]; return p; },
  point(t, s = 0) { const p = A.idle(t, s); p.armF = [2.0 + Math.sin(t * 2) * .03, .1]; p.handF = "point"; p.open = .2; return p; },
  cheer(t, s = 0) { const b = Math.sin(t * 6 + s); return pose({ bob: -Math.abs(b) * 10, armF: [2.7 + b * .1, .3], armB: [2.6 - b * .1, .3], handF: "fist", handB: "fist", smile: 1, open: .7, head: -.1, blink: 0 }); },
  lookUp(t, s = 0) { const p = A.idle(t, s); p.head = -.32; p.look = [.3, -1]; p.smile = .05; return p; },
  // seated on the floor, legs out, hands on the knees, head down
  hug(t, s = 0) { const b = Math.sin(t * 1.4 + s); return pose({ sit: true, bob: b * .6, legF: [1.75, .45], legB: [1.6, .3], armF: [1.0, .45], armB: [.9, .5], head: .2 + noise1(t * .3 + s) * .04, look: [.2, .6], blink: blinkAt(t, s), smile: -.2, brow: -.5, lid: .25, lean: .14 }); },
};

// ---- lighting context: key-light direction in canvas pixels (set by person()), mapped into any local frame on demand
const LT = { wx: .83, wy: -.56, k: 1 };
function ldir(g) {
  const m = g.getTransform(), det = m.a * m.d - m.b * m.c || 1;
  const x = (m.d * LT.wx - m.c * LT.wy) / det, y = (-m.b * LT.wx + m.a * LT.wy) / det, l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}
const sh = (col, k) => shade(col, Math.round(k * 100) / 100);
const WARM = "#5e1f1a";   // warm shadow tint for skin (subsurface feel instead of grey)
// colour ramp across a rounded form: lit edge -> base -> core shadow -> reflected (bounce) light at the far edge
function formGrad(g, x0, y0, x1, y1, col, k = 1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, sh(col, .14 * k)); gr.addColorStop(.3, col); gr.addColorStop(.62, sh(col, -.15 * k)); gr.addColorStop(.84, sh(col, -.27 * k)); gr.addColorStop(1, sh(col, -.15 * k));
  return gr;
}
// skin ramp: warm, saturated shadows
function skinGrad(g, x, y, r, skin, k = 1) {
  const gr = g.createRadialGradient(x, y, r * .05, x, y, r);
  gr.addColorStop(0, sh(skin, .09 * k)); gr.addColorStop(.42, skin); gr.addColorStop(.75, mix(skin, WARM, .2 * k)); gr.addColorStop(1, mix(skin, WARM, .36 * k));
  return gr;
}
// soft radial blob (blush, AO, occlusion)
function blob(g, x, y, rx, ry, col, a) {
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(.6, rgba(col, a * .45)); gr.addColorStop(1, rgba(col, 0));
  g.save(); g.translate(x, y); g.scale(Math.max(rx, .01), Math.max(ry, .01)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
}
// ---- drawing helpers
function seg(g, x, y, a, len, w0, w1, col, flat) {
  const dx = Math.sin(a), dy = Math.cos(a), nx = -dy, ny = dx, x2 = x + dx * len, y2 = y + dy * len;
  if (flat || !LT.k) g.fillStyle = col;
  else { const [lx, ly] = ldir(g), d = nx * lx + ny * ly, sd = d >= 0 ? 1 : -1, wm = Math.max(w0, w1) * .52, mx = (x + x2) / 2, my = (y + y2) / 2;
    g.fillStyle = formGrad(g, mx + nx * sd * wm, my + ny * sd * wm, mx - nx * sd * wm, my - ny * sd * wm, col, LT.k * (.6 + .4 * Math.abs(d))); }
  g.beginPath(); g.moveTo(x + nx * w0 / 2, y + ny * w0 / 2); g.lineTo(x2 + nx * w1 / 2, y2 + ny * w1 / 2); g.lineTo(x2 - nx * w1 / 2, y2 - ny * w1 / 2); g.lineTo(x - nx * w0 / 2, y - ny * w0 / 2); g.closePath(); g.fill();
  g.beginPath(); g.arc(x, y, w0 / 2, 0, TAU); g.fill();
  g.beginPath(); g.arc(x2, y2, w1 / 2, 0, TAU); g.fill();
  return [x2, y2];
}
// band across a limb at distance d along angle a (cuffs, seams)
function band(g, x, y, a, d, w, th, col) { g.save(); g.translate(x + Math.sin(a) * d, y + Math.cos(a) * d); g.rotate(-a); g.fillStyle = col; rr(g, -w / 2, -th / 2, w, th, th / 2); g.fill(); g.restore(); }
// hand, local +y = along the forearm, +x = thumb side (facing direction)
function hand(g, x, y, a, r, col, kind, line) {
  g.save(); g.translate(x, y); g.rotate(-a);
  const [hlx, hly] = ldir(g);
  g.fillStyle = LT.k ? (() => { const gr = g.createRadialGradient(hlx * r * .5, r * .55 + hly * r * .5, r * .1, 0, r * .6, r * 1.6); gr.addColorStop(0, sh(col, .1)); gr.addColorStop(.5, col); gr.addColorStop(1, mix(col, WARM, .25)); return gr; })() : col;
  g.strokeStyle = line; g.lineWidth = 1.5; g.lineJoin = "round"; g.lineCap = "round";
  if (kind === "fist" || kind === "point") {
    rr(g, -r * .82, -r * .2, r * 1.64, r * 1.42, r * .62); g.fill(); g.stroke();
    if (kind === "point") { rr(g, -r * .05, r * .85, r * .46, r * 1.5, r * .23); g.fill(); g.stroke(); g.fillStyle = shade(col, .18); rr(g, r * .04, r * 1.9, r * .28, r * .34, r * .12); g.fill(); g.fillStyle = col; }
    g.beginPath(); for (let i = 0; i < 3; i++) { const xx = -r * .5 + i * r * .36; g.moveTo(xx, r * 1.18); g.lineTo(xx, r * .92); } g.stroke();
    g.fillStyle = shade(col, -.05); g.beginPath(); g.ellipse(r * .42, r * .38, r * .52, r * .26, -.5, 0, TAU); g.fill(); g.stroke();
  } else if (kind === "grip") {
    rr(g, -r * .8, -r * .2, r * 1.6, r * 1.3, r * .6); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(r * .55, r * .2, r * .26, r * .5, -.3, 0, TAU); g.fill(); g.stroke();
  } else {
    g.beginPath(); g.moveTo(-r * .72, -r * .15); g.quadraticCurveTo(-r * .95, r * .85, -r * .5, r * 1.45); g.quadraticCurveTo(-r * .02, r * 1.85, r * .44, r * 1.48); g.quadraticCurveTo(r * .78, r * .9, r * .62, -r * .15); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(r * .7, r * .5, r * .25, r * .55, -.55, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = rgba("#000000", .18); g.beginPath(); g.moveTo(-r * .22, r * 1.6); g.lineTo(-r * .26, r * 1.12); g.moveTo(r * .14, r * 1.62); g.lineTo(r * .16, r * 1.14); g.stroke();
  }
  g.restore();
}

// ---- faces (shared by 3/4 and front heads)
// one eye: x,y centre, inner = +1 if the inner corner points +x
function eye(g, c, P, x, y, rx, ry, lx, ly, inner) {
  const bl = clamp(P.blink), lid = clamp(Math.max(P.lid || 0, bl * 1.05)), sq = clamp((P.smile - .55) * 1.6) * .42 * (1 - lid);
  const ink = "#1b1210";
  g.lineCap = "round";
  if (lid > .9) { // closed: soft arc (happy arc when smiling)
    g.strokeStyle = ink; g.lineWidth = 2.8; g.beginPath(); const hap = P.smile > .55 ? -1 : 1;
    g.moveTo(x - rx, y + 2); g.quadraticCurveTo(x, y + 2 + hap * ry * .45, x + rx, y + 2); g.stroke();
    if (c.lashes) { g.lineWidth = 2; g.beginPath(); g.moveTo(x - inner * rx, y + 2); g.lineTo(x - inner * rx * 1.35, y - 1); g.stroke(); }
    return;
  }
  // sclera: never pure white; shaded toward the corners and under the lid
  const wg = g.createRadialGradient(x + rx * .1, y + ry * .25, ry * .1, x, y, Math.max(rx, ry) * 1.15);
  wg.addColorStop(0, "#fffdf8"); wg.addColorStop(.6, "#f3eee6"); wg.addColorStop(1, "#d9cdc4");
  g.fillStyle = wg; ell(g, x, y, rx, ry); g.fill();
  g.save(); ell(g, x, y, rx, ry); g.clip();
  const ix = x + lx, iy = y + ly + 1.2, ir = ry * .64, ic = c.iris || "#5a3a22";
  // iris: dark limbal ring, lighter lower half (light passing through the cornea), radial fibres
  const ig = g.createRadialGradient(ix, iy + ir * .35, ir * .1, ix, iy, ir);
  ig.addColorStop(0, sh(ic, .42)); ig.addColorStop(.5, sh(ic, .12)); ig.addColorStop(.82, ic); ig.addColorStop(1, sh(ic, -.55));
  g.fillStyle = ig; circle(g, ix, iy, ir); g.fill();
  if (ir > 4) { g.strokeStyle = rgba("#000000", .14); g.lineWidth = .8; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.moveTo(ix + Math.cos(a) * ir * .55, iy + Math.sin(a) * ir * .55); g.lineTo(ix + Math.cos(a) * ir * .9, iy + Math.sin(a) * ir * .9); } g.stroke(); }
  g.fillStyle = "#0b0605"; circle(g, ix, iy, ir * .48); g.fill();
  // upper lid shadow on the eyeball (soft)
  const lg = g.createLinearGradient(0, y - ry, 0, y - ry * .1); lg.addColorStop(0, "rgba(70,35,30,.38)"); lg.addColorStop(1, "rgba(70,35,30,0)");
  g.fillStyle = lg; g.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 1.1);
  // catchlights: key + small fill
  g.fillStyle = "#fff"; ell(g, ix + ir * .36, iy - ir * .4, ir * .3, ir * .26, -.4); g.fill(); g.fillStyle = "rgba(255,255,255,.7)"; circle(g, ix - ir * .36, iy + ir * .36, ir * .11); g.fill();
  // lids: upper comes down (tired/blink), lower rises (smiling squint)
  const top = y - ry + ry * 2 * lid * .92;
  if (lid > 0) { g.fillStyle = c.skin; g.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, top - (y - ry) + 2); }
  if (sq > 0) { g.fillStyle = c.skin; ell(g, x, y + ry * (1.9 - sq * 2.2), rx * 1.5, ry); g.fill(); }
  g.restore();
  // lid line: tapered, heavier toward the outer corner; a faint crease above
  g.strokeStyle = ink; g.lineWidth = 2.3;
  g.beginPath();
  if (lid > .02) { g.moveTo(x - rx * .98, top + ry * .25 * (1 - lid)); g.quadraticCurveTo(x, top - ry * .35 * (1 - lid), x + rx * .98, top + ry * .25 * (1 - lid)); }
  else g.ellipse(x, y, rx + .6, ry + .6, 0, Math.PI * 1.06, Math.PI * 1.94);
  g.stroke();
  if (lid <= .02) { g.lineWidth = c.lashes ? 3.6 : 3.1; g.beginPath(); if (inner < 0) g.ellipse(x, y, rx + .6, ry + .6, 0, Math.PI * 1.45, Math.PI * 1.96); else g.ellipse(x, y, rx + .6, ry + .6, 0, Math.PI * 1.04, Math.PI * 1.55); g.stroke();
    g.strokeStyle = rgba("#5a2a1a", .22); g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y - 1.5, rx * 1.02, ry * 1.18, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.strokeStyle = ink; }
  // lower lid: thin warm line
  if (sq < .05) { g.strokeStyle = rgba("#5a2a1a", .3); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, rx * .92, ry * .98, 0, Math.PI * .2, Math.PI * .8); g.stroke(); g.strokeStyle = ink; }
  if (c.lashes) { g.lineWidth = 1.8; const ox = x - inner * rx * .92, oy = lid > .02 ? top + 1 : y - ry * .45; g.beginPath();
    for (let i = 0; i < 3; i++) { const px = ox + inner * i * rx * .28, py = oy - i * ry * .2 * (lid > .02 ? 0 : 1); g.moveTo(px, py); g.lineTo(px - inner * rx * (.42 - i * .08), py - ry * (.34 - i * .04)); } g.stroke(); }
  if (sq > .05) { g.strokeStyle = rgba("#5a2a1a", .35 * sq / .42); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - rx * .7, y + ry * (1.05 - sq)); g.quadraticCurveTo(x, y + ry * (.8 - sq), x + rx * .7, y + ry * (1.05 - sq)); g.stroke(); }
}
// brow from inner (xi) to outer (xo); worry lifts the inner end, raise lifts both
function brow(g, c, P, xi, xo, y, w = 5.5) {
  const raise = Math.max(0, P.brow) * 5.5, worry = Math.max(0, -P.brow);
  const yi = y - raise - worry * 5.5, yo = y - raise * .8 + worry * 2.5, ym = Math.min(yi, yo) - 3.5 + worry * 1.5;
  g.strokeStyle = shade(c.hair, .04); g.lineWidth = w; g.lineCap = "round";
  g.beginPath(); g.moveTo(xi, yi); g.quadraticCurveTo((xi + xo) / 2, ym, xo, yo); g.stroke();
}
function mouth(g, c, P, x, y, w) {
  const sm = P.smile, op = clamp(P.open);
  g.save(); g.translate(x, y);
  if (op > .08) {
    const ww = w * (1 - op * .25 + Math.max(0, sm) * .12), hh = 4 + op * 15, cy = -sm * 3;
    const mp = () => { g.beginPath(); g.moveTo(-ww, cy); g.quadraticCurveTo(0, cy - 3 - Math.max(0, sm) * 1.5, ww, cy); g.quadraticCurveTo(ww * .6, hh + sm * 3, 0, hh + sm * 3); g.quadraticCurveTo(-ww * .6, hh + sm * 3, -ww, cy); g.closePath(); };
    mp(); g.fillStyle = "#4a1820"; g.fill();
    g.save(); g.clip();
    g.fillStyle = "#fbf6ee"; rr(g, -ww * .75, cy - 5, ww * 1.5, 5.5, 2); g.fill();
    g.fillStyle = "#d65a63"; ell(g, 0, hh + sm * 3, ww * .62, hh * .42); g.fill();
    g.restore();
    mp(); g.strokeStyle = shade(c.skin, -.4); g.lineWidth = 1.6; g.stroke();
  } else {
    blob(g, 0, 7 + Math.max(0, sm) * 3, w * .55, 3.2, WARM, .2);
    g.strokeStyle = rgba(mix(c.skin, "#c0404a", .35), .55); g.lineWidth = 4.5; g.lineCap = "round"; g.beginPath(); g.moveTo(-w * .6, 2 + sm * 1.5); g.quadraticCurveTo(0, 4 + sm * 7, w * .55, 2 - sm * 1.5); g.stroke();
    g.strokeStyle = mix(c.skin, "#2a0f0a", .55); g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-w, -sm * 3); g.quadraticCurveTo(0, sm * 8.5, w * .95, -sm * 4); g.stroke();
    if (sm > .45) { g.lineWidth = 2; g.beginPath(); g.moveTo(w * .95 - 2, -sm * 4 - 3); g.lineTo(w * .95 + 2, -sm * 4 + 2); g.stroke(); }
  }
  g.restore();
}

// ---- head (3/4 view, facing +x). origin = head centre
function hairGrad(g, hr, lx, ly, r = 60) {
  const gr = g.createLinearGradient(lx * r, ly * r - 20, -lx * r, -ly * r + 30);
  gr.addColorStop(0, sh(hr, .2)); gr.addColorStop(.4, hr); gr.addColorStop(1, sh(hr, -.28)); return gr;
}
// sheen: broken highlight band made of tapered clumps (reads as strands, not a sticker)
function sheen(g, hr, cx, cy, R, a0, a1, w = 5) {
  // centre the band on the key light (clamped to the crown), keeping the requested angular width
  const [lx, ly] = ldir(g), hw = (a1 - a0) / 2, mid = clamp(Math.atan2(Math.min(ly, -.35), lx), -Math.PI + .5, -.5); a0 = mid - hw; a1 = mid + hw;
  const n = 5, hi = sh(hr, .45);
  for (let i = 0; i < n; i++) { const u0 = a0 + (a1 - a0) * (i / n + .04), u1 = a0 + (a1 - a0) * ((i + .8) / n), rr2 = R + (i % 2 ? 2.5 : -1.5);
    g.strokeStyle = rgba(hi, .2 + (i % 2) * .1); g.lineWidth = w * (1 - Math.abs(i - 2) * .18); g.beginPath(); g.arc(cx, cy, rr2, u0, u1); g.stroke(); }
  g.strokeStyle = rgba("#ffffff", .14); g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R + .5, a0 + (a1 - a0) * .3, a0 + (a1 - a0) * .55); g.stroke();
}
function head34(g, c, P, s) {
  const skin = c.skin, line = mix(skin, "#2a0f0a", .5), hr = c.hair, hl = sh(hr, -.32);
  const [lx, ly] = ldir(g);
  g.lineCap = "round"; g.lineJoin = "round";
  // back hair mass (long / pony / bun) behind head
  g.fillStyle = hairGrad(g, hr, lx, ly); g.strokeStyle = hl; g.lineWidth = 2;
  if (c.style === "long") { g.beginPath(); g.moveTo(-46, -36); g.bezierCurveTo(-62, 10, -58, 60, -34, 84); g.quadraticCurveTo(-6, 92, 10, 70); g.lineTo(10, -20); g.closePath(); g.fill();
    g.strokeStyle = rgba(hl, .55); g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(-40 + i * 9, -10); g.bezierCurveTo(-50 + i * 10, 20, -44 + i * 10, 56, -30 + i * 10, 80); } g.stroke(); }
  if (c.style === "pony") { g.save(); g.translate(-44, -14); g.rotate(.35 + Math.sin(s.t * 3) * .05); ell(g, -6, 36, 15, 42); g.fill(); g.stroke();
    g.strokeStyle = rgba(sh(hr, .4), .35); g.lineWidth = 3; g.beginPath(); g.ellipse(-6, 36, 9, 34, 0, -2.2, -1.1); g.stroke();
    g.strokeStyle = rgba(hl, .6); g.lineWidth = 1.3; g.beginPath(); g.moveTo(-8, 4); g.quadraticCurveTo(-14, 36, -6, 74); g.moveTo(0, 6); g.quadraticCurveTo(4, 40, -2, 72); g.stroke();
    g.fillStyle = c.accent; rr(g, -13, -2, 14, 7, 3); g.fill(); g.restore(); }
  if (c.style === "bun") { circle(g, -44, -28, 19); g.fill(); g.stroke(); g.strokeStyle = rgba(hl, .6); g.lineWidth = 1.4; g.beginPath(); g.arc(-44, -28, 12, 2.2, 4.4); g.arc(-44, -28, 6, 4, 6); g.stroke(); sheen(g, hr, -44, -28, 13, -2.4, -1.2, 3.5); }
  // neck: occluded under the jaw (AO), warm
  const ng = g.createLinearGradient(0, 30, 0, 64); ng.addColorStop(0, mix(skin, WARM, .45)); ng.addColorStop(.45, mix(skin, WARM, .22)); ng.addColorStop(1, sh(skin, -.06));
  g.fillStyle = ng; rr(g, -14, 28, 28, 36, 9); g.fill();
  // ear (back side): subsurface red inside, rim on the lit edge
  g.fillStyle = mix(skin, "#8a2a1e", .14); ell(g, -27, 4, 9, 12); g.fill(); g.strokeStyle = line; g.lineWidth = 1.8; g.stroke();
  blob(g, -27, 6, 5, 7, "#b8402e", .28);
  g.strokeStyle = rgba(WARM, .45); g.lineWidth = 1.6; g.beginPath(); g.arc(-27, 5, 5, -1.2, 1.6); g.stroke();
  // head shape
  const hp = () => { g.beginPath(); g.moveTo(-40, -10);
    g.bezierCurveTo(-42, -52, -10, -58, 10, -56); g.bezierCurveTo(38, -54, 50, -30, 48, -2);
    g.bezierCurveTo(52, 6, 50, 14, 46, 18); g.bezierCurveTo(42, 40, 20, 52, 2, 50); g.bezierCurveTo(-24, 48, -40, 28, -40, -10); };
  hp(); g.fillStyle = LT.k ? skinGrad(g, 16 + lx * 18, -12 + ly * 18, 78, skin) : skin; g.fill();
  g.save(); hp(); g.clip();
  // planes of the face: shadowed side plane behind the cheekbone, jaw underside, eye sockets, hair shadow on the forehead
  blob(g, -30, 18, 26, 44, WARM, .16);
  blob(g, 4, 54, 46, 12, WARM, .22);
  blob(g, 11, -12, 24, 9, WARM, .07);
  g.fillStyle = rgba(WARM, .2); g.save(); g.translate(2, 6); frontHair34(g, c.style, true); g.restore();
  g.restore();
  hp(); g.strokeStyle = line; g.lineWidth = 2.1; g.stroke();
  // cheek blush: soft, never a hard disc
  blob(g, 30, 19, 12, 7.5, "#ff6a5a", .26 + Math.max(0, P.smile) * .08);
  blob(g, 44, 9, 4, 4, "#ff6a5a", .18);   // nose-tip warmth
  if (c.style === "bald") { blob(g, 6, -42, 24, 9, "#ffffff", .2); g.fillStyle = rgba("#ffffff", .25); ell(g, 10, -44, 9, 3, -.15); g.fill(); }
  // beard
  const bd = Math.max(c.beard || 0, P.beard || 0);
  if (bd > 0) {
    const bg = g.createLinearGradient(0, 10, 0, 60 + bd * 22); bg.addColorStop(0, rgba(hr, clamp(bd * 1.4) * .7)); bg.addColorStop(.35, rgba(hr, clamp(bd * 1.4) * .95)); bg.addColorStop(1, rgba(sh(hr, -.2), clamp(bd * 1.4) * .95));
    g.fillStyle = bg;
    g.beginPath(); g.moveTo(-30, 8); g.bezierCurveTo(-28, 30 + bd * 22, 0, 52 + bd * 26, 20, 50 + bd * 22); g.bezierCurveTo(40, 46 + bd * 10, 50, 28, 47, 14);
    g.bezierCurveTo(36, 30, 10, 24, 0, 22); g.bezierCurveTo(-12, 20, -22, 12, -30, 8); g.fill();
    if (bd > .4) { g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? rgba(sh(hr, .3), .35) : rgba(sh(hr, -.4), .5); g.beginPath(); g.moveTo(-16 + i * 8, 30 + bd * 6); g.quadraticCurveTo(-14 + i * 8, 40 + bd * 14, -10 + i * 8.6, 44 + bd * 18); g.stroke(); } }
  }
  // eyes (look offsets the irises)
  const lx2 = P.look[0] * 3.2, ly2 = P.look[1] * 3;
  eye(g, c, P, -2, -6, 7.8, 11.2, lx2, ly2, 1); eye(g, c, P, 23, -6, 9.6, 12.2, lx2, ly2, -1);
  // brows
  brow(g, c, P, 5, -10, -24); brow(g, c, P, 14, 32, -25);
  // nose: shadow plane under the tip, bridge highlight
  blob(g, 40, 18, 7, 3.2, WARM, .32);
  g.strokeStyle = line; g.lineWidth = 2.4; g.beginPath(); g.moveTo(42, 0); g.quadraticCurveTo(53, 12, 41, 15); g.stroke();
  g.strokeStyle = rgba(WARM, .35); g.lineWidth = 1.4; g.beginPath(); g.moveTo(36, 13); g.quadraticCurveTo(38, 16, 41, 15); g.stroke();
  g.fillStyle = rgba("#ffffff", .32); ell(g, 46, 3, 2.2, 4.5, -.3); g.fill();
  // mouth (moustache sits over it)
  mouth(g, c, P, 23, 29, 10.5);
  if (bd > .5) { g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95); g.beginPath(); g.moveTo(8, 25); g.quadraticCurveTo(24, 16 - P.smile * 2, 42, 22); g.quadraticCurveTo(26, 25, 8, 25); g.fill(); }
  if (c.glasses) { blob(g, 24, 6, 14, 4, WARM, .12);
    g.fillStyle = "rgba(190,220,255,.08)"; rr(g, 11, -19, 26, 23, 8); g.fill(); rr(g, -13, -19, 19, 23, 8); g.fill();
    g.strokeStyle = "#20242c"; g.lineWidth = 2.6; rr(g, 11, -19, 26, 23, 8); g.stroke(); rr(g, -13, -19, 19, 23, 8); g.stroke(); g.beginPath(); g.moveTo(6, -10); g.lineTo(11, -10); g.stroke(); g.beginPath(); g.moveTo(-13, -10); g.lineTo(-26, -6); g.stroke();
    g.strokeStyle = rgba("#ffffff", .5); g.lineWidth = 1.6; g.beginPath(); g.moveTo(15, -14); g.lineTo(21, -17); g.moveTo(14, -9); g.lineTo(16, -10); g.stroke(); }
  // front hair
  if (c.style !== "bald") { g.fillStyle = hairGrad(g, hr, lx, ly); g.strokeStyle = hl; g.lineWidth = 2; frontHair34(g, c.style, false, hr, hl); }
}
// curls: a soft sheen dab on the lit top of each curl and a little occlusion where curls overlap (no inner lines)
function curlLights(g, hr, hl, n, at) {
  const [lx, ly] = ldir(g), hi = sh(hr, .4);
  for (let i = 0; i < n; i++) { const [cx, cy, r] = at(i);
    blob(g, cx + lx * r * .35, cy + ly * r * .35, r * .5, r * .38, hi, .26); }
}
// fringe/cap shape (3/4); shadowOnly = path filled with the current fill (used for the cast shadow on the forehead)
function frontHair34(g, st, shadowOnly, hr, hl) {
  if (st === "bald") return;
  if (st === "curly") {
    g.beginPath(); g.moveTo(-40, 10); g.bezierCurveTo(-50, -44, -14, -66, 14, -62); g.bezierCurveTo(40, -58, 50, -40, 46, -26); g.bezierCurveTo(30, -34, 4, -34, -14, -26); g.bezierCurveTo(-22, -14, -26, 0, -30, 12); g.closePath(); g.fill();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (.92 + i * .085); circle(g, Math.cos(a) * 44 - 2, Math.sin(a) * 46 - 10, 13 + (i % 2) * 3); g.fill(); }
    if (shadowOnly) return;
    curlLights(g, hr, hl, 11, i => [Math.cos(Math.PI * (.92 + i * .085)) * 44 - 2, Math.sin(Math.PI * (.92 + i * .085)) * 46 - 10, 13 + (i % 2) * 3]);
    return;
  }
  g.beginPath();
  g.moveTo(-42, 8); g.bezierCurveTo(-48, -40, -18, -66, 12, -62); g.bezierCurveTo(40, -60, 54, -40, 48, -22);
  if (st === "short" || st === "pony" || st === "long") g.bezierCurveTo(34, -36, 20, -30, 8, -40), g.bezierCurveTo(0, -28, -14, -30, -20, -26);
  else g.bezierCurveTo(34, -40, 0, -40, -20, -30);
  g.bezierCurveTo(-24, -16, -24, -4, -26, 10); g.closePath(); g.fill();
  if (shadowOnly) return;
  g.stroke();
  // strand clumps: dark partings + light strands following the flow
  g.lineWidth = 1.6; g.strokeStyle = rgba(hl, .7); g.beginPath();
  g.moveTo(-6, -52); g.quadraticCurveTo(-22, -40, -28, -16); g.moveTo(10, -54); g.quadraticCurveTo(-6, -42, -12, -28); g.moveTo(26, -52); g.quadraticCurveTo(22, -42, 12, -36); g.moveTo(-24, -44); g.quadraticCurveTo(-36, -30, -36, -8); g.stroke();
  g.lineWidth = 1.1; g.strokeStyle = rgba(sh(hr, .35), .45); g.beginPath();
  g.moveTo(0, -55); g.quadraticCurveTo(-14, -44, -20, -22); g.moveTo(18, -55); g.quadraticCurveTo(8, -46, 2, -34); g.moveTo(36, -46); g.quadraticCurveTo(36, -38, 30, -32); g.stroke();
  sheen(g, hr, 4, -14, 44, -2.5, -1.7, 5);
  if (st === "long") { g.beginPath(); g.moveTo(-28, -20); g.bezierCurveTo(-36, 10, -30, 50, -18, 66); g.lineTo(-10, 60); g.bezierCurveTo(-20, 30, -22, 0, -18, -18); g.fill();
    g.strokeStyle = rgba(hl, .5); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-24, -6); g.bezierCurveTo(-28, 20, -26, 44, -16, 60); g.stroke(); }
}
function headFront(g, c, P, s, back = false) {
  const skin = c.skin, line = mix(skin, "#2a0f0a", .5), hr = c.hair, hl = sh(hr, -.32), tx = back ? 0 : clamp(P.look[0], -1, 1) * 3.5;
  const [lx, ly] = ldir(g);
  g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = hairGrad(g, hr, lx, ly);
  if (c.style === "long") { rr(g, -54, -30, 108, back ? 118 : 108, 36); g.fill(); g.strokeStyle = rgba(hl, .5); g.lineWidth = 1.4; g.beginPath(); for (const sx of [-46, -36, 36, 46]) { g.moveTo(sx, -10); g.quadraticCurveTo(sx * 1.04, 30, sx * .96, back ? 84 : 74); } g.stroke(); }
  if (c.style === "pony" && back) { ell(g, 0, 40, 15, 40); g.fill(); }
  if (c.style === "bun" && back) { circle(g, 0, -34, 20); g.fill(); }
  const ng = g.createLinearGradient(0, 30, 0, 64); ng.addColorStop(0, mix(skin, WARM, .45)); ng.addColorStop(.45, mix(skin, WARM, .22)); ng.addColorStop(1, sh(skin, -.06));
  g.fillStyle = ng; rr(g, -15, 28, 30, 36, 9); g.fill();
  for (const sd of [-1, 1]) { g.fillStyle = mix(skin, "#8a2a1e", .12); ell(g, sd * 45 + tx * .3, 2, 9, 12); g.fill(); blob(g, sd * 45 + tx * .3, 4, 5, 7, "#b8402e", .28 + (sd * lx < 0 ? .08 : 0)); }
  const hp = () => { g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(30, -56, 47, -34, 47, -4); g.bezierCurveTo(47, 28, 26, 52, 0, 52); g.bezierCurveTo(-26, 52, -47, 28, -47, -4); g.bezierCurveTo(-47, -34, -30, -56, 0, -56); g.closePath(); };
  hp(); g.fillStyle = LT.k ? skinGrad(g, lx * 22 + tx, -10 + ly * 18, 80, skin) : skin; g.fill();
  g.save(); hp(); g.clip();
  blob(g, 0, 58, 50, 16, WARM, .26);                      // under-jaw
  blob(g, -lx * 44, 8, 16, 46, WARM, .13);                // shadow-side plane
  if (!back) { g.fillStyle = rgba(WARM, .2); g.save(); g.translate(lx * 2, 6); frontHairF(g, c.style, true); g.restore(); }
  g.restore();
  hp(); g.strokeStyle = line; g.lineWidth = 2.1; g.stroke();
  if (!back) {
    g.save(); g.translate(tx, 0);
    if (c.style === "bald") { blob(g, -6, -42, 22, 9, "#ffffff", .2); }
    const bd = Math.max(c.beard || 0, P.beard || 0);
    if (bd > 0) { const bg = g.createLinearGradient(0, 6, 0, 60 + bd * 26); bg.addColorStop(0, rgba(hr, clamp(bd * 1.4) * .7)); bg.addColorStop(.35, rgba(hr, clamp(bd * 1.4) * .95)); bg.addColorStop(1, rgba(sh(hr, -.2), clamp(bd * 1.4) * .95));
      g.fillStyle = bg; g.beginPath(); g.moveTo(-44, 6); g.bezierCurveTo(-40, 40 + bd * 20, -12, 56 + bd * 26, 0, 56 + bd * 26); g.bezierCurveTo(12, 56 + bd * 26, 40, 40 + bd * 20, 44, 6); g.bezierCurveTo(30, 24, -30, 24, -44, 6); g.fill();
      if (bd > .4) { g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? rgba(sh(hr, .3), .35) : rgba(sh(hr, -.4), .5); g.beginPath(); g.moveTo(-24 + i * 8, 34 + bd * 6); g.quadraticCurveTo(-24 + i * 8, 44 + bd * 14, -22 + i * 7.4, 48 + bd * 20); g.stroke(); } } }
    blob(g, -27, 19, 12, 7.5, "#ff6a5a", .24 + Math.max(0, P.smile) * .08); blob(g, 27, 19, 12, 7.5, "#ff6a5a", .24 + Math.max(0, P.smile) * .08);
    blob(g, -17, -12, 13, 6, WARM, .07); blob(g, 17, -12, 13, 6, WARM, .07);
    const ex = P.look[0] * 3, ey = P.look[1] * 3;
    eye(g, c, P, -17, -6, 8.6, 11, ex, ey, 1); eye(g, c, P, 17, -6, 8.6, 11, ex, ey, -1);
    brow(g, c, P, -7, -27, -25); brow(g, c, P, 7, 27, -25);
    // nose: shadow on the side away from the light + under the tip, highlight on the bridge
    blob(g, -lx * 4, 13, 7, 3, WARM, .3); blob(g, -lx * 5, 4, 2.5, 7, WARM, .14);
    g.strokeStyle = line; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, 9); g.quadraticCurveTo(0, 14, 4, 9); g.stroke();
    g.fillStyle = rgba("#ffffff", .28); ell(g, lx * 2, 3, 1.8, 4); g.fill(); blob(g, 0, 8, 4, 3, "#ff6a5a", .14);
    mouth(g, c, P, 0, 29, 12);
    if (bd > .5) { g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95); g.beginPath(); g.moveTo(-18, 26); g.quadraticCurveTo(0, 15 - P.smile * 2, 18, 26); g.quadraticCurveTo(0, 22, -18, 26); g.fill(); }
    if (c.glasses) { g.fillStyle = "rgba(190,220,255,.08)"; rr(g, -31, -19, 26, 23, 8); g.fill(); rr(g, 5, -19, 26, 23, 8); g.fill();
      g.strokeStyle = "#20242c"; g.lineWidth = 2.6; rr(g, -31, -19, 26, 23, 8); g.stroke(); rr(g, 5, -19, 26, 23, 8); g.stroke(); g.beginPath(); g.moveTo(-5, -10); g.lineTo(5, -10); g.stroke();
      g.strokeStyle = rgba("#ffffff", .45); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-27, -14); g.lineTo(-21, -17); g.moveTo(9, -14); g.lineTo(15, -17); g.stroke(); }
    g.restore();
  }
  g.fillStyle = hairGrad(g, hr, lx, ly); g.strokeStyle = hl; g.lineWidth = 2;
  if (c.style === "curly") { if (back) { ell(g, 0, -14, 50, 48); g.fill(); } frontHairF(g, "curly", false, hr, hl); }
  else if (c.style !== "bald") {
    if (back) { g.beginPath(); g.moveTo(-48, 6); g.bezierCurveTo(-56, -82, 56, -82, 48, 6); g.bezierCurveTo(50, 40, -50, 40, -48, 6); g.closePath(); g.fill(); g.stroke();
      sheen(g, hr, 0, -4, 46, -2.6, -1.9, 5);
      g.strokeStyle = rgba(hl, .6); g.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 6, -60); g.quadraticCurveTo(i * 16, -20, i * 20, 24); g.stroke(); }
      g.strokeStyle = rgba(sh(hr, .35), .35); g.lineWidth = 1.1; for (let i = -2; i <= 1; i++) { g.beginPath(); g.moveTo(i * 6 + 3, -58); g.quadraticCurveTo(i * 16 + 8, -20, i * 20 + 10, 22); g.stroke(); } }
    else frontHairF(g, c.style, false, hr, hl);
    if (c.style === "bun" && !back) { circle(g, 0, -60, 17); g.fill(); g.stroke(); g.strokeStyle = rgba(hl, .6); g.lineWidth = 1.4; g.beginPath(); g.arc(0, -60, 10, 2.4, 4.6); g.stroke(); sheen(g, hr, 0, -60, 11, -2.5, -1.3, 3.5); }
  } else if (back) { blob(g, 0, -40, 22, 9, "#ffffff", .14); g.fillStyle = rgba(hr, .4); g.beginPath(); g.moveTo(-46, 0); g.bezierCurveTo(-40, 40, 40, 40, 46, 0); g.bezierCurveTo(30, 18, -30, 18, -46, 0); g.fill(); }
}
function frontHairF(g, st, shadowOnly, hr, hl) {
  if (st === "bald") return;
  if (st === "curly") { for (let i = 0; i < 11; i++) { const a = Math.PI * (1.02 + i * .096); circle(g, Math.cos(a) * 44, Math.sin(a) * 46 - 8, 15); g.fill(); }
    if (shadowOnly) return;
    curlLights(g, hr, hl, 11, i => [Math.cos(Math.PI * (1.02 + i * .096)) * 44, Math.sin(Math.PI * (1.02 + i * .096)) * 46 - 8, 15]);
    return; }
  g.beginPath(); g.moveTo(-48, 6); g.bezierCurveTo(-56, -82, 56, -82, 48, 6);
  g.bezierCurveTo(44, -22, 30, -36, 6, -38); g.bezierCurveTo(-10, -30, -36, -30, -44, -12);
  g.closePath(); g.fill(); if (shadowOnly) return; g.stroke();
  g.lineWidth = 1.6; g.strokeStyle = rgba(hl, .65); g.beginPath();
  g.moveTo(4, -58); g.quadraticCurveTo(-16, -50, -34, -20); g.moveTo(14, -56); g.quadraticCurveTo(30, -46, 40, -18); g.moveTo(-8, -56); g.quadraticCurveTo(-30, -44, -42, -4); g.stroke();
  g.lineWidth = 1.1; g.strokeStyle = rgba(sh(hr, .35), .4); g.beginPath();
  g.moveTo(8, -58); g.quadraticCurveTo(-6, -50, -22, -32); g.moveTo(20, -55); g.quadraticCurveTo(34, -42, 42, -24); g.stroke();
  sheen(g, hr, 0, -4, 46, -2.6, -1.9, 5);
}

// ---- clothing helpers
function patch(g, x, y, r, acc) {
  g.fillStyle = shade(acc, -.25); circle(g, x, y, r); g.fill(); g.fillStyle = acc; circle(g, x, y, r * .82); g.fill();
  g.fillStyle = "#13203a"; circle(g, x, y, r * .58); g.fill(); g.fillStyle = "#f2efe6"; circle(g, x - r * .12, y, r * .34); g.fill(); g.fillStyle = "#13203a"; circle(g, x + r * .02, y - r * .06, r * .28); g.fill();
}

// torso fill: a horizontal form ramp toward the key light plus top-light falloff (shoulders catch light, waist falls off)
function torsoGrad(g, out, tw, y0, y1) {
  const [lx] = ldir(g), sd = lx >= 0 ? 1 : -1;
  const gr = g.createLinearGradient(-sd * tw * .55, 0, sd * tw * .55, 0);
  gr.addColorStop(0, sh(out, -.24)); gr.addColorStop(.18, sh(out, -.16)); gr.addColorStop(.32, sh(out, -.04)); gr.addColorStop(.62, out); gr.addColorStop(.86, sh(out, .1)); gr.addColorStop(1, sh(out, .02));
  return gr;
}
// fabric: folds radiating from the armpit, bunching above the belt; dark crease + light edge pairs
function clothFolds(g, out, tw, c) {
  g.lineCap = "round";
  const fold = (x0, y0, cx, cy, x1, y1, a) => { g.strokeStyle = rgba("#000000", .2 * a); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    g.strokeStyle = rgba("#ffffff", .09 * a); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 + 1.5, y0 + 1.5); g.quadraticCurveTo(cx + 1.5, cy + 1.5, x1 + 1.5, y1 + 1.5); g.stroke(); };
  fold(tw * .32, -104, tw * .18, -92, tw * .06, -82, .9);
  fold(tw * .36, -96, tw * .26, -80, tw * .2, -68, .7);
  fold(-tw * .26, -30, -tw * .16, -24, -tw * .04, -22, .9);
  fold(tw * .12, -30, tw * .24, -26, tw * .36, -30, .8);
  fold(-tw * .08, -40, 0, -34, tw * .1, -36, .5);
}
function suitFolds(g, tw) {
  g.strokeStyle = "rgba(80,90,105,.28)"; g.lineWidth = 1.8; g.lineCap = "round"; g.beginPath();
  g.moveTo(-tw * .36, -40); g.quadraticCurveTo(-tw * .2, -30, -tw * .02, -34); g.moveTo(tw * .06, -30); g.quadraticCurveTo(tw * .22, -24, tw * .38, -32);
  g.moveTo(-tw * .4, -14); g.quadraticCurveTo(0, -4, tw * .42, -14); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-tw * .4, -11); g.quadraticCurveTo(0, -1, tw * .42, -11); g.stroke();
}

// ---- body (3/4 view)
const UL = 60, LL = 56, UA = 50, LA = 44;
function body(g, c, P, s) {
  const suit = !!s.suit, out = suit ? "#eceff3" : c.outfit, outLine = shade(out, suit ? -.32 : -.35), acc = c.accent;
  const back = shade(out, -.16), skin = c.skin, glove = suit ? "#d9dde3" : skin;
  const lw = suit ? 36 : 28, aw = suit ? 30 : 24, tw = suit ? 92 : 88;
  const hipY = 0, neckY = -118;
  const lean = P.lean;
  const pants = suit ? out : (c.dress ? out : c.pants || shade(out, c.casual ? -.38 : -.16)), pantsB = suit ? back : shade(pants, -.16);
  const legs = [[P.legB, pantsB, -8], [P.legF, pants, 8]];
  const arms = [[P.armB, back, P.handB, -1], [P.armF, out, P.handF, 1]];
  const shoulder = [Math.sin(lean) * -neckY * .92, hipY + Math.cos(lean) * neckY * .92];
  const drawLeg = ([L, col, dx], dark) => {
    const [kx, ky] = seg(g, dx * .3, hipY, L[0], UL, P.sit ? lw * 1.18 : lw, lw * .9, col);
    const sa = L[0] - L[1];
    const [fx, fy] = seg(g, kx, ky, sa, LL, lw * .9, lw * .78, col);
    // fabric bunching behind the knee when bent + a soft highlight on the kneecap
    if (L[1] > .3 && !c.dress) { const ba = (L[0] + sa) / 2 + Math.PI / 2, bx = kx - Math.sin(ba) * lw * .2, by = ky - Math.cos(ba) * lw * .2;
      g.strokeStyle = rgba("#000000", .22); g.lineWidth = 1.6; g.beginPath();
      for (let i = 0; i < 2; i++) { const r = lw * (.32 + i * .16); g.moveTo(bx + Math.cos(-ba + .9) * r, by + Math.sin(-ba + .9) * r); g.arc(bx, by, r, -ba + .9, -ba + 2.1); } g.stroke();
      blob(g, kx + Math.sin(L[0] + Math.PI / 2) * lw * .18, ky + Math.cos(L[0] + Math.PI / 2) * lw * .18, lw * .32, lw * .26, "#ffffff", dark ? .03 : .07); }
    if (!suit && !c.dress) { band(g, fx, fy, sa, -5, lw * .84, 7, shade(col, -.12)); if (!dark && !c.casual) { g.save(); g.translate(kx - Math.sin(L[0]) * 26, ky - Math.cos(L[0]) * 26); g.rotate(-L[0]); g.fillStyle = rgba("#000000", .1); rr(g, -lw * .1, -12, lw * .5, 22, 4); g.fill(); g.strokeStyle = rgba("#ffffff", .14); g.lineWidth = 1; g.setLineDash([2, 2.5]); rr(g, -lw * .06, -9, lw * .42, 17, 3); g.stroke(); g.setLineDash([]);
        g.fillStyle = rgba("#000000", .22); g.fillRect(-lw * .1, -12, lw * .5, 5); g.fillStyle = rgba("#ffffff", .12); g.fillRect(-lw * .1, -12, lw * .5, 1.2); g.restore(); } }
    // shoe
    g.save(); g.translate(fx, fy); g.rotate(-sa * .6);
    if (suit) { g.fillStyle = shade("#cfd4db", dark ? -.15 : 0); rr(g, -lw * .5, -8, lw * 1.4, 24, 8); g.fill(); g.fillStyle = shade("#8d95a1", dark ? -.15 : 0); rr(g, -lw * .5, 11, lw * 1.42, 6, 3); g.fill(); }
    else { const shc = c.casual ? "#3a2c24" : "#262a33"; g.fillStyle = dark ? shade(shc, -.25) : shc; g.beginPath(); g.moveTo(-lw * .45, -6); g.lineTo(lw * .35, -6); g.quadraticCurveTo(lw * 1.0, -4, lw * 1.0, 8); g.lineTo(-lw * .45, 10); g.closePath(); g.fill();
      if (!dark) { g.fillStyle = "rgba(255,255,255,.16)"; ell(g, lw * .55, -2, lw * .28, 3, -.15); g.fill(); g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-lw * .3, -4); g.lineTo(lw * .2, -4); g.stroke(); }
      g.fillStyle = dark ? "#2a2e36" : "#d8dbe0"; rr(g, -lw * .47, 7, lw * 1.5, 5, 2.5); g.fill(); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(-lw * .47, 10, lw * 1.5, 2); }
    g.restore();
    if (suit) { g.strokeStyle = "rgba(90,98,110,.55)"; g.lineWidth = 2.2; for (const [jx, jy, ja] of [[kx, ky, L[0]], [kx + Math.sin(sa) * 18, ky + Math.cos(sa) * 18, sa]]) { for (let r = -1; r <= 1; r++) { const cx2 = jx + Math.sin(ja) * r * 5, cy2 = jy + Math.cos(ja) * r * 5; g.beginPath(); g.moveTo(cx2 - Math.cos(ja) * lw * .45, cy2 + Math.sin(ja) * lw * .45); g.lineTo(cx2 + Math.cos(ja) * lw * .45, cy2 - Math.sin(ja) * lw * .45); g.stroke(); } } }
    if (suit && c.you) { g.strokeStyle = acc; g.lineWidth = 5; g.beginPath(); const a = L[0]; g.moveTo(dx * .3 + Math.sin(a) * 30 - Math.cos(a) * lw * .45, Math.cos(a) * 30 + Math.sin(a) * lw * .45); g.lineTo(dx * .3 + Math.sin(a) * 30 + Math.cos(a) * lw * .45, Math.cos(a) * 30 - Math.sin(a) * lw * .45); g.stroke(); }
  };
  const drawArm = ([Aa, col, hk, side]) => {
    const sx = shoulder[0] + side * (suit ? 6 : 12), sy = shoulder[1] + 12;
    const fa = Aa[0] + Aa[1];
    // front sleeve gets a thin darker contour so it separates from the torso
    if (side > 0) { const oc = shade(col, -.3); const [ex0, ey0] = seg(g, sx, sy, Aa[0], UA, aw + 3, aw * .88 + 3, oc, true); seg(g, ex0, ey0, fa, LA, aw * .88 + 3, aw * .76 + 3, oc, true); }
    const [ex, ey] = seg(g, sx, sy, Aa[0], UA, aw, aw * .88, col);
    const [hx, hy] = seg(g, ex, ey, fa, LA, aw * .88, aw * .76, col);
    if (!suit) {
      g.strokeStyle = rgba("#000000", .14); g.lineWidth = 1.6; g.beginPath(); g.arc(sx, sy - 2, aw * .58, Math.PI * .1 - Aa[0], Math.PI * .9 - Aa[0]); g.stroke();
      if (side > 0 && !c.casual) { g.save(); g.translate(sx + Math.sin(Aa[0]) * 16, sy + Math.cos(Aa[0]) * 16); g.rotate(-Aa[0]); g.fillStyle = acc; rr(g, -7, -6, 14, 11, 2); g.fill(); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(-7, -2, 14, 2.5); g.restore(); }
      // elbow crease when bent
      if (Aa[1] > .35) { const kf = clamp((Aa[1] - .35) * 1.5); g.lineWidth = 1.5;
        g.strokeStyle = rgba("#000000", .24 * kf); g.beginPath(); g.arc(ex, ey, aw * .3, -fa + .3, -fa + 1.3); g.moveTo(ex + Math.cos(-fa + .5) * aw * .48, ey + Math.sin(-fa + .5) * aw * .48); g.arc(ex, ey, aw * .48, -fa + .5, -fa + 1.2); g.stroke();
        g.strokeStyle = rgba("#ffffff", .1 * kf); g.beginPath(); g.arc(ex, ey, aw * .39, -fa + .4, -fa + 1.2); g.stroke(); }
      // sleeve drape: a long soft fold down the upper arm
      g.strokeStyle = rgba("#000000", .1); g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx + Math.sin(Aa[0]) * 14 - Math.cos(Aa[0]) * aw * .18, sy + Math.cos(Aa[0]) * 14 + Math.sin(Aa[0]) * aw * .18); g.lineTo(ex - Math.cos(Aa[0]) * aw * .12, ey + Math.sin(Aa[0]) * aw * .12); g.stroke();
      band(g, hx, hy, fa, -4, aw * .82, 7, shade(col, c.suitJacket ? .6 : -.14));
    }
    if (suit) { g.strokeStyle = "rgba(90,98,110,.55)"; g.lineWidth = 2; for (let r = -1; r <= 1; r++) { const cx2 = ex + Math.sin(fa) * r * 4, cy2 = ey + Math.cos(fa) * r * 4; g.beginPath(); g.moveTo(cx2 - Math.cos(fa) * aw * .45, cy2 + Math.sin(fa) * aw * .45); g.lineTo(cx2 + Math.cos(fa) * aw * .45, cy2 - Math.sin(fa) * aw * .45); g.stroke(); } }
    if (suit) { g.fillStyle = shade("#aab2bd", side < 0 ? -.15 : 0); g.save(); g.translate(hx, hy); g.rotate(-fa); rr(g, -aw * .48, -6, aw * .96, 12, 4); g.fill(); g.restore(); }
    hand(g, hx + Math.sin(fa) * 3, hy + Math.cos(fa) * 3, fa, suit ? 14 : 12.5, side < 0 ? shade(glove, -.12) : glove, hk, shade(glove, -.38));
    return [hx, hy, fa];
  };
  // backpack (suit)
  if (suit) { g.save(); g.translate(shoulder[0] * .5, -60); g.rotate(lean); g.fillStyle = "#c9ced6"; g.strokeStyle = "#7d8591"; g.lineWidth = 2; rr(g, -78, -62, 46, 112, 12); g.fill(); g.stroke(); g.fillStyle = "#9aa3af"; rr(g, -72, -40, 34, 8, 3); g.fill(); g.strokeStyle = "#8b93a0"; g.lineWidth = 6; g.beginPath(); g.moveTo(-40, -30); g.bezierCurveTo(-10, 20, 30, -10, 20, -40); g.stroke(); g.restore(); }
  drawArm(arms[0]);
  // seated: the hips/seat spread and the pelvis tips back, so the torso meets the thighs as a mass, not a hinge
  if (P.sit && !c.dress) { const hg = g.createRadialGradient(-6, -6, 4, -4, 4, lw * 1.5); hg.addColorStop(0, pants); hg.addColorStop(1, sh(pants, -.25)); g.fillStyle = hg; ell(g, -4, 4, lw * 1.35, lw * .82, .08); g.fill(); }
  drawLeg(legs[0], true);
  if (c.dress) drawLeg(legs[1], false);
  // torso
  g.save(); g.rotate(lean);
  const torso = () => { g.beginPath(); g.moveTo(-tw * .4, 10); g.bezierCurveTo(-tw * .44, -15, -tw * .5, -40, -tw * .47, -66); g.bezierCurveTo(-tw * .45, -98, -tw * .46, -118, -tw * .3, -126);
    g.quadraticCurveTo(0, -136, tw * .3, -126); g.bezierCurveTo(tw * .5, -120, tw * .54, -96, tw * .5, -70); g.bezierCurveTo(tw * .46, -40, tw * .47, -14, tw * .43, 10); g.quadraticCurveTo(0, 20, -tw * .4, 10); g.closePath(); };
  if (c.dress) { g.fillStyle = out; g.beginPath(); g.moveTo(-tw * .42, -40); g.bezierCurveTo(-tw * .6, 20, -tw * .8, 90, -tw * .85, 130); g.quadraticCurveTo(0, 150, tw * .9, 130); g.bezierCurveTo(tw * .8, 80, tw * .62, 20, tw * .45, -40); g.closePath(); g.fill(); g.strokeStyle = outLine; g.lineWidth = 2; g.stroke(); }
  torso(); g.fillStyle = LT.k ? torsoGrad(g, out, tw, -136, 16) : out; g.fill(); g.strokeStyle = outLine; g.lineWidth = 2.2; g.stroke();
  if (suit) { g.save(); torso(); g.clip(); suitFolds(g, tw); g.restore();
    g.fillStyle = "#c3c9d1"; rr(g, -tw * .24, -98, tw * .5, 34, 8); g.fill();
    g.fillStyle = "#3a4250"; rr(g, -tw * .18, -92, tw * .36, 20, 5); g.fill();
    for (let i = 0; i < 3; i++) { g.fillStyle = ["#ff4d4d", "#3fd17a", "#4db8ff"][i]; circle(g, -tw * .1 + i * 10, -82, 3); g.fill(); }
    if (c.you) { g.fillStyle = acc; g.fillRect(-tw * .44, -60, tw * .9, 9); }
  } else {
    g.save(); torso(); g.clip();
    // soft form shading: chest highlight, back shadow, waist fold
    blob(g, -tw * .5, -50, tw * .22, 90, "#000000", .2);
    blob(g, 0, 14, tw * .6, 14, "#000000", .16);                 // waist occlusion
    if (!c.dress) clothFolds(g, out, tw, c);
    if (c.suitJacket) { g.fillStyle = "#f2f2f2"; g.beginPath(); g.moveTo(-4, -126); g.lineTo(20, -126); g.lineTo(14, -40); g.lineTo(2, -40); g.closePath(); g.fill(); g.fillStyle = "#c22a3a"; g.beginPath(); g.moveTo(6, -122); g.lineTo(14, -122); g.lineTo(13, -74); g.lineTo(10, -66); g.lineTo(7, -74); g.closePath(); g.fill();
      g.strokeStyle = shade(out, .25); g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -126); g.lineTo(4, -60); g.moveTo(22, -126); g.lineTo(14, -60); g.stroke(); }
    else if (c.dress) { g.fillStyle = shade(out, -.06); g.fillRect(-tw, -60, tw * 2, 8); g.fillStyle = shade(skin, -.08); g.beginPath(); g.moveTo(-10, -130); g.quadraticCurveTo(8, -100, 28, -130); g.closePath(); g.fill(); }
    else if (c.casual) { g.fillStyle = shade(skin, -.1); g.beginPath(); g.moveTo(-6, -130); g.quadraticCurveTo(8, -110, 24, -130); g.closePath(); g.fill(); g.strokeStyle = shade(out, -.18); g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -128); g.quadraticCurveTo(8, -106, 26, -128); g.stroke();
      g.fillStyle = shade(out, -.1); rr(g, tw * .08, -94, 22, 20, 4); g.fill(); }
    else {
      // zipper, belt + buckle, name tape, mission patch, collar
      g.strokeStyle = shade(out, -.32); g.lineWidth = 2; g.beginPath(); g.moveTo(9, -124); g.lineTo(8, -6); g.stroke();
      g.strokeStyle = rgba("#ffffff", .12); g.lineWidth = 1; g.beginPath(); g.moveTo(11, -124); g.lineTo(10, -6); g.stroke();
      // yoke seam + side seam, stitched
      g.strokeStyle = rgba("#000000", .2); g.lineWidth = 1.4; g.beginPath(); g.moveTo(-tw * .46, -108); g.quadraticCurveTo(0, -100, tw * .5, -110); g.moveTo(-tw * .3, -118); g.quadraticCurveTo(-tw * .36, -60, -tw * .32, -18); g.stroke();
      g.strokeStyle = rgba("#ffffff", .1); g.lineWidth = 1; g.setLineDash([2.5, 3]); g.beginPath(); g.moveTo(-tw * .46, -105); g.quadraticCurveTo(0, -97, tw * .5, -107); g.stroke(); g.setLineDash([]);
      // chest pocket with flap
      g.fillStyle = rgba("#000000", .1); rr(g, -tw * .36, -86, 30, 26, 3); g.fill();
      g.fillStyle = shade(out, -.05); rr(g, -tw * .37, -88, 32, 9, 3); g.fill(); g.fillStyle = rgba("#000000", .25); g.fillRect(-tw * .37 + 1, -79, 30, 1.6); g.fillStyle = rgba("#ffffff", .14); g.fillRect(-tw * .37 + 2, -88, 28, 1.2);
      g.strokeStyle = rgba("#ffffff", .12); g.lineWidth = .9; g.setLineDash([2, 2.4]); rr(g, -tw * .36 + 2.5, -77, 25, 15, 2); g.stroke(); g.setLineDash([]);
      g.fillStyle = shade(out, .35); rr(g, 6, -112, 6, 10, 2); g.fill(); g.fillStyle = rgba("#ffffff", .5); g.fillRect(7, -111, 1.5, 6);
      g.fillStyle = shade(out, -.2); g.fillRect(-tw, -18, tw * 2, 12); g.fillStyle = shade(out, -.3); g.fillRect(-tw, -8, tw * 2, 2);
      g.fillStyle = "#c9cdd3"; rr(g, 2, -20, 16, 15, 3); g.fill(); g.fillStyle = shade(out, -.2); g.fillRect(6, -16, 8, 7);
      g.fillStyle = rgba("#000000", .14); g.beginPath(); g.moveTo(-tw * .3, -6); g.quadraticCurveTo(-tw * .1, 2, -tw * .02, -5); g.lineTo(-tw * .1, 2); g.closePath(); g.fill();
      g.fillStyle = shade(out, .14); rr(g, -tw * .34, -100, 30, 9, 2); g.fill(); g.fillStyle = rgba("#ffffff", .5); g.fillRect(-tw * .34 + 4, -97, 18, 2);
      patch(g, tw * .28, -92, 10, acc);
      g.strokeStyle = rgba("#000000", .16); g.lineWidth = 1.5; g.beginPath(); g.moveTo(tw * .12, -66); g.lineTo(tw * .44, -66); g.stroke();
    }
    g.restore();
    if (!c.suitJacket && !c.dress && !c.casual) {
      g.fillStyle = shade(skin, -.12); g.beginPath(); g.moveTo(-6, -130); g.lineTo(9, -110); g.lineTo(22, -130); g.closePath(); g.fill();
      g.fillStyle = shade(out, .12); g.strokeStyle = shade(out, -.25); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(-14, -132); g.lineTo(-6, -131); g.lineTo(8, -108); g.lineTo(-10, -114); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(30, -131); g.lineTo(22, -131); g.lineTo(10, -108); g.lineTo(28, -114); g.closePath(); g.fill(); g.stroke();
    }
  }
  g.restore();
  if (!c.dress) drawLeg(legs[1], false);
  // head
  const hx = Math.sin(lean) * 160, hy = -Math.cos(lean) * 160 - 18;
  g.save(); g.translate(hx, hy - 14); g.rotate(P.head + lean * .5); g.scale(1.3, 1.3);
  if (suit) {
    if (s.visor < 1) head34(g, c, P, s);
    helmet(g, 4, -4, 64, s.visor ?? 1, true, false, 14);
  } else head34(g, c, P, s);
  g.restore();
  // front arm last
  const hp = drawArm(arms[1]);
  if (s.prop) s.prop(g, hp[0], hp[1], hp[2]);
}

// tiny tileable speckle (light + dark grains at low alpha), built once
let GRAIN = null;
function grainTile() {
  if (GRAIN) return GRAIN;
  const n = 96, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), im = g.createImageData(n, n), d = im.data;
  for (let i = 0; i < n * n; i++) { const h1 = hash(i * 1.37 + .5), h2 = hash(i * 2.11 + 9.7), v = h1 > .5 ? 255 : 0; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = Math.round(Math.pow(h2, 3) * 34); }
  g.putImageData(im, 0, 0); return GRAIN = c;
}

// public: draw a character. o = {x, y (ground or seat), sc, face: 1|-1, c (crew spec), P (pose), suit, visor, light:{x,y,col,amt}, rim, view}
export function person(g, o) {
  const sc = o.sc ?? 1, f = o.face ?? 1, P = o.P || pose(), c = Object.assign({}, o.c || CREW.you, o.over || {});
  const CW = Math.ceil(460 * sc), CH = Math.ceil(560 * sc);
  const [cv, cg] = scratch("person" + (o.slot || 0), CW, CH);
  // hip height so the lower foot touches the ground (standing) or hip at seat (sitting)
  const footY = L => Math.cos(L[0]) * UL + Math.cos(L[0] - L[1]) * LL + 12;
  const front = o.view === "front" || o.view === "back";
  const hipAbove = P.sit ? 0 : front ? Math.max(frontFoot(P.legF), frontFoot(P.legB)) : Math.max(footY(P.legF), footY(P.legB));
  const L0 = o.light || {}; LT.wx = Math.cos(L0.a ?? -.6) * f; LT.wy = Math.sin(L0.a ?? -.6); LT.k = L0.form ?? 1;
  cg.save(); cg.translate(CW / 2, CH - 40 * sc); cg.scale(sc * f, sc);
  cg.translate(0, -hipAbove + P.bob);
  if (front) frontBody(cg, c, P, o, o.view === "back"); else body(cg, c, P, o);
  cg.restore();
  // lighting: shading gradient + rim light
  const L = o.light || { a: -.6, col: "#ffffff", amt: .35, rim: "#ffe9c4", rimA: .8 };
  const lx = Math.cos(L.a ?? -.6) * f, ly = Math.sin(L.a ?? -.6);
  cg.globalCompositeOperation = "source-atop";
  const gr = cg.createLinearGradient(CW / 2 + lx * CW * .35, CH / 2 + ly * CH * .3, CW / 2 - lx * CW * .35, CH / 2 - ly * CH * .3);
  gr.addColorStop(0, rgba(L.hi || "#ffffff", .07)); gr.addColorStop(.55, "rgba(0,0,0,0)"); gr.addColorStop(1, rgba(L.shadow || "#0a1430", L.amt ?? .35));
  cg.fillStyle = gr; cg.fillRect(0, 0, CW, CH);
  // ground bounce: feet a touch darker (ambient occlusion toward the floor)
  if (!o.suit) { const ao = cg.createLinearGradient(0, CH - 140 * sc, 0, CH - 30 * sc); ao.addColorStop(0, "rgba(0,0,0,0)"); ao.addColorStop(1, "rgba(0,0,0,.22)"); cg.fillStyle = ao; cg.fillRect(0, CH - 140 * sc, CW, 110 * sc); }
  if (L.tint) { cg.fillStyle = rgba(L.tint, L.tintA ?? .15); cg.fillRect(0, 0, CW, CH); }
  cg.globalCompositeOperation = "source-over";
  if ((L.rimA ?? .8) > 0) {
    const [rc, rg] = scratch("rim" + (o.slot || 0), CW, CH);
    // rim: thin hot edge + a wider soft falloff; strongest where the light grazes from above, fading down the body
    const rimC = L.rim || "#ffe9c4", rgd = rg.createLinearGradient(0, CH * (ly < 0 ? 0 : 1), 0, CH * (ly < 0 ? 1 : 0));
    rgd.addColorStop(0, rgba(rimC, 1)); rgd.addColorStop(.55, rgba(rimC, .75)); rgd.addColorStop(1, rgba(rimC, .3));
    rg.drawImage(cv, 0, 0); rg.globalCompositeOperation = "source-in"; rg.fillStyle = rgd; rg.fillRect(0, 0, CW, CH);
    rg.globalCompositeOperation = "destination-out"; const w = 2.6 * sc + .9; rg.globalAlpha = .55; rg.drawImage(cv, -lx * w * .45, -ly * w * .45); rg.globalAlpha = 1; rg.drawImage(cv, -lx * w, -ly * w);
    cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = (L.rimA ?? .8) * .78; cg.drawImage(rc, 0, 0); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // core shadow on the side away from the key light: a soft terminator (three stepped erosions, no blur filter)
  if ((L.cel ?? .32) > 0) {
    const [sc2, sg] = scratch("cel" + (o.slot || 0), CW, CH);
    sg.drawImage(cv, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = L.celCol || "#1a1f3a"; sg.fillRect(0, 0, CW, CH);
    sg.globalCompositeOperation = "destination-out"; const w2 = 13 * sc + 2;
    sg.globalAlpha = .3; sg.drawImage(cv, lx * w2 * .3, ly * w2 * .3); sg.globalAlpha = .4; sg.drawImage(cv, lx * w2 * .65, ly * w2 * .65); sg.globalAlpha = .5; sg.drawImage(cv, lx * w2 * 1.0, ly * w2 * 1.0); sg.globalAlpha = 1; sg.drawImage(cv, lx * w2 * 1.4, ly * w2 * 1.4);
    cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = (L.cel ?? .32) * .7; cg.drawImage(sc2, 0, 0); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // micro texture: fine fabric/paper tooth so fills are never perfectly flat (moves with the character)
  if ((L.tex ?? 1) > 0) { cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = .32 * (L.tex ?? 1); cg.fillStyle = cg.createPattern(grainTile(), "repeat"); cg.fillRect(0, 0, CW, CH); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over"; }
  // contour weight: a darker line that thickens on the shadow side (drawn behind the figure)
  let sil = null;   // dark silhouette, shared by the contour and the cast shadow
  if ((L.line ?? 1) > 0) {
    const [oc, og] = scratch("oline" + (o.slot || 0), CW, CH); sil = oc;
    og.drawImage(cv, 0, 0); og.globalCompositeOperation = "source-in"; og.fillStyle = L.lineCol || "#0b0e1a"; og.fillRect(0, 0, CW, CH);
    const w3 = 1.1 * sc + .6;
    cg.globalCompositeOperation = "destination-over"; cg.globalAlpha = .8 * (L.line ?? 1);
    cg.drawImage(oc, -lx * w3 * 1.6, -ly * w3 * 1.6); cg.drawImage(oc, -lx * w3 * .6 + ly * w3 * .5, -ly * w3 * .6 - lx * w3 * .5); cg.drawImage(oc, -lx * w3 * .6 - ly * w3 * .5, -ly * w3 * .6 + lx * w3 * .5);
    cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // long cast shadow on the ground (o.cast = {len, a, dir}); soft edge = two slightly offset passes (no ctx.filter)
  if (o.cast && !P.sit) {
    let kc = sil; if (!kc) { let kg; [kc, kg] = scratch("cast" + (o.slot || 0), CW, CH); kg.drawImage(cv, 0, 0); kg.globalCompositeOperation = "source-in"; kg.fillStyle = "#000"; kg.fillRect(0, 0, CW, CH); }
    g.save(); g.translate(o.x, o.y); g.transform(1, 0, (o.cast.dir || 1) * (o.cast.len || 3), -(o.cast.sq || .18), 0, 0);
    const a = o.cast.a ?? .45; g.globalAlpha = a * .6; g.drawImage(kc, -CW / 2 - 1.5, -(CH - 40 * sc)); g.drawImage(kc, -CW / 2 + 1.5, -(CH - 40 * sc) - 2); g.restore();
  }
  // contact shadow + composite
  if (o.shadow !== false && !P.sit) { const k = clamp(1 + P.bob / 120); g.fillStyle = `rgba(0,0,0,${(o.shadowA ?? .35) * k * .6})`; ell(g, o.x, o.y + 2, 70 * sc * clamp(1 + P.bob / 150, .4, 1), 12 * sc); g.fill(); g.fillStyle = `rgba(0,0,0,${(o.shadowA ?? .35) * k})`; ell(g, o.x, o.y + 2, 46 * sc * clamp(1 + P.bob / 150, .4, 1), 6 * sc); g.fill(); }
  g.drawImage(cv, o.x - CW / 2, o.y - (CH - 40 * sc));
}

// ---- front / back view
// leg in front view: L[0] swing toward camera foreshortens the thigh, L[1] knee bend lifts the foot
function frontLeg(L, sit) { const t = sit ? .3 : 1 - .28 * Math.abs(Math.sin(L[0])), k = 1 - .3 * Math.sin(clamp(L[1], 0, 1.6)); return [UL * t, LL * (sit ? 1 : k)]; }
function frontFoot(L) { const [a, b] = frontLeg(L, false); return a + b + 12; }
function frontBody(g, c, P, o, back) {
  const suit = !!o.suit, out = suit ? "#eceff3" : c.outfit, line = shade(out, -.35), skin = c.skin, glove = suit ? "#d9dde3" : skin, acc = c.accent;
  const lw = suit ? 36 : 28, aw = suit ? 30 : 24, tw = suit ? 104 : 88;
  const pants = suit ? out : (c.dress ? out : c.pants || shade(out, c.casual ? -.38 : -.16));
  const sway = clamp(P.lean - .02, -.2, .2) * .6 + (P.armF[0] - P.armB[0]) * .015;
  // legs
  for (const sd of [-1, 1]) { const L = sd < 0 ? P.legB : P.legF, [ul, ll] = frontLeg(L, P.sit), col = shade(pants, sd < 0 ? -.08 : 0);
    const [kx, ky] = seg(g, sd * 19, 0, sd * .05, ul, lw, lw * .92, col); const [fx, fy] = seg(g, kx, ky, sd * .02, ll, lw * .92, lw * .8, col);
    if (P.sit) { g.fillStyle = shade(col, .08); ell(g, kx, ky, lw * .56, lw * .42); g.fill(); }
    if (!suit && !c.dress) band(g, fx, fy, 0, -5, lw * .86, 7, shade(col, -.12));
    if (suit) { g.strokeStyle = "rgba(90,98,110,.45)"; g.lineWidth = 2; for (let r = -1; r <= 1; r++) { g.beginPath(); g.moveTo(kx - lw * .44, ky + r * 5); g.quadraticCurveTo(kx, ky + r * 5 + 3, kx + lw * .44, ky + r * 5); g.stroke(); }
      g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1; g.beginPath(); g.moveTo(kx - lw * .4, ky - 7); g.quadraticCurveTo(kx, ky - 4, kx + lw * .4, ky - 7); g.stroke(); }
    const shc = suit ? "#cfd4db" : c.casual ? "#3a2c24" : "#262a33";
    g.fillStyle = shc; rr(g, fx - lw * .58 + sd * 3, fy - 7, lw * 1.16, 18, 8); g.fill(); g.fillStyle = suit ? "#8d95a1" : "#d8dbe0"; rr(g, fx - lw * .6 + sd * 3, fy + 7, lw * 1.2, 5, 2.5); g.fill(); }
  if (suit && back) { g.fillStyle = "#c9ced6"; g.strokeStyle = "#7d8591"; g.lineWidth = 2; rr(g, -50, -128, 100, 112, 14); g.fill(); g.stroke(); }
  g.save(); g.rotate(sway);
  // arms behind? no: arms are drawn after the torso so they read against it
  const torso = () => { g.beginPath(); g.moveTo(-tw * .42, 8); g.bezierCurveTo(-tw * .46, -30, -tw * .5, -60, -tw * .5, -96); g.bezierCurveTo(-tw * .5, -118, -tw * .44, -128, -tw * .26, -131); g.lineTo(tw * .26, -131);
    g.bezierCurveTo(tw * .44, -128, tw * .5, -118, tw * .5, -96); g.bezierCurveTo(tw * .5, -60, tw * .46, -30, tw * .42, 8); g.quadraticCurveTo(0, 16, -tw * .42, 8); g.closePath(); };
  if (c.dress) { g.fillStyle = out; g.beginPath(); g.moveTo(-tw * .42, -40); g.bezierCurveTo(-tw * .6, 20, -tw * .75, 90, -tw * .8, 128); g.quadraticCurveTo(0, 146, tw * .8, 128); g.bezierCurveTo(tw * .75, 90, tw * .6, 20, tw * .42, -40); g.closePath(); g.fill(); g.strokeStyle = line; g.lineWidth = 2; g.stroke(); }
  torso(); g.fillStyle = LT.k ? torsoGrad(g, out, tw, -136, 16) : out; g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  g.save(); torso(); g.clip();
  blob(g, -tw * .52, -50, tw * .2, 95, "#000000", .16); blob(g, tw * .52, -50, tw * .2, 95, "#000000", .1); blob(g, 0, 14, tw * .6, 14, "#000000", .16);
  if (!c.dress) { g.lineCap = "round"; for (const sd of [-1, 1]) { g.strokeStyle = rgba("#000000", suit ? .14 : .18); g.lineWidth = 1.6; g.beginPath(); g.moveTo(sd * tw * .4, -104); g.quadraticCurveTo(sd * tw * .28, -94, sd * tw * .18, -86); g.moveTo(sd * tw * .34, -28); g.quadraticCurveTo(sd * tw * .2, -22, sd * tw * .06, -24); g.stroke();
    g.strokeStyle = rgba("#ffffff", .08); g.lineWidth = 1.1; g.beginPath(); g.moveTo(sd * tw * .4 + 1.5, -102); g.quadraticCurveTo(sd * tw * .28 + 1.5, -92, sd * tw * .18 + 1.5, -84); g.stroke(); } }
  if (!suit && !back) {
    if (c.suitJacket) { g.fillStyle = "#f2f2f2"; g.beginPath(); g.moveTo(-14, -131); g.lineTo(14, -131); g.lineTo(6, -40); g.lineTo(-6, -40); g.closePath(); g.fill(); g.fillStyle = "#c22a3a"; g.beginPath(); g.moveTo(-4, -124); g.lineTo(4, -124); g.lineTo(5, -76); g.lineTo(0, -68); g.lineTo(-5, -76); g.closePath(); g.fill();
      g.strokeStyle = shade(out, .25); g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -131); g.lineTo(-4, -60); g.moveTo(14, -131); g.lineTo(4, -60); g.stroke(); }
    else if (c.dress) { g.fillStyle = shade(out, -.06); g.fillRect(-tw, -60, tw * 2, 8); g.fillStyle = shade(skin, -.06); g.beginPath(); g.moveTo(-18, -132); g.quadraticCurveTo(0, -104, 18, -132); g.closePath(); g.fill(); }
    else if (c.casual) { g.fillStyle = shade(skin, -.1); g.beginPath(); g.moveTo(-16, -132); g.quadraticCurveTo(0, -112, 16, -132); g.closePath(); g.fill(); g.strokeStyle = shade(out, -.18); g.lineWidth = 3; g.beginPath(); g.moveTo(-18, -131); g.quadraticCurveTo(0, -108, 18, -131); g.stroke(); }
    else {
      g.strokeStyle = shade(out, -.32); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -122); g.lineTo(0, -6); g.stroke(); g.fillStyle = shade(out, .35); rr(g, -3, -112, 6, 10, 2); g.fill();
      g.fillStyle = shade(out, -.2); g.fillRect(-tw, -18, tw * 2, 12); g.fillStyle = "#c9cdd3"; rr(g, -8, -20, 16, 15, 3); g.fill(); g.fillStyle = shade(out, -.2); g.fillRect(-4, -16, 8, 7);
      patch(g, -tw * .26, -94, 10, acc);
      g.fillStyle = shade(out, .14); rr(g, tw * .1, -100, 28, 9, 2); g.fill(); g.fillStyle = rgba("#ffffff", .5); g.fillRect(tw * .1 + 4, -97, 18, 2);
    }
  }
  if (!suit && back) { g.strokeStyle = shade(out, -.25); g.lineWidth = 2; g.beginPath(); g.moveTo(-tw * .45, -106); g.quadraticCurveTo(0, -96, tw * .45, -106); g.stroke(); if (!c.casual) { g.fillStyle = shade(out, -.2); g.fillRect(-tw, -18, tw * 2, 12); g.fillStyle = acc; rr(g, -14, -118, 28, 8, 2); g.fill(); } }
  g.restore();
  if (!back && !suit && !c.casual && !c.dress && !c.suitJacket) { g.fillStyle = shade(skin, -.12); g.beginPath(); g.moveTo(-12, -132); g.lineTo(0, -112); g.lineTo(12, -132); g.fill();
    g.fillStyle = shade(out, .12); g.strokeStyle = shade(out, -.25); g.lineWidth = 1.5;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 22, -133); g.lineTo(sd * 12, -133); g.lineTo(0, -110); g.lineTo(sd * 22, -116); g.closePath(); g.fill(); g.stroke(); } }
  if (back && !suit) { g.fillStyle = shade(out, -.12); rr(g, -22, -136, 44, 10, 5); g.fill(); }
  if (!back && suit) { g.fillStyle = "#c3c9d1"; rr(g, -30, -98, 60, 34, 8); g.fill(); g.fillStyle = "#3a4250"; rr(g, -22, -92, 44, 20, 5); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = ["#ff4d4d", "#3fd17a", "#4db8ff"][i]; circle(g, -10 + i * 10, -82, 3); g.fill(); } if (c.you) { g.fillStyle = acc; g.fillRect(-tw * .45, -60, tw * .9, 9); } }
  // arms: upper arm swings outward (raised arms go up and out), bent forearms come across toward the body
  for (const sd of [-1, 1]) { const A2 = sd < 0 ? P.armB : P.armF, a = A2[0], b = clamp(A2[1], 0, 2.4);
    const up = .1 + Math.max(0, a) * .22 + sstep(1.3, 2.7, a) * Math.max(0, a) * .66, a0 = sd * up;
    const col = shade(out, back ? -.04 : -.02), sx = sd * tw * .42, sy = -114;
    const [ex, ey] = seg(g, sx, sy, a0, UA * (1 - .18 * sstep(.6, 1.4, a) * (1 - sstep(1.6, 2.4, a))), aw, aw * .88, col);
    const fa = a0 - sd * b * (a > 1.6 ? -.9 : .75), fl = LA * (1 - .35 * Math.sin(Math.min(b, 1.5)) * (a < 1.6 ? 1 : .3));
    const [hx, hy] = seg(g, ex, ey, fa, fl, aw * .88, aw * .76, col);
    { const [slx, sly] = ldir(g), sg2 = g.createRadialGradient(sx + slx * aw * .25, sy - 2 + sly * aw * .25, 1, sx, sy - 2, aw * .62); sg2.addColorStop(0, sh(col, .1)); sg2.addColorStop(.6, col); sg2.addColorStop(1, sh(col, -.18)); g.fillStyle = sg2; circle(g, sx, sy - 2, aw * .6); g.fill(); }
    if (suit) { g.strokeStyle = "rgba(90,98,110,.45)"; g.lineWidth = 2; for (let r = -1; r <= 1; r++) { const jx = ex + Math.sin(fa) * r * 4, jy = ey + Math.cos(fa) * r * 4; g.beginPath(); g.moveTo(jx - Math.cos(fa) * aw * .45, jy + Math.sin(fa) * aw * .45); g.lineTo(jx + Math.cos(fa) * aw * .45, jy - Math.sin(fa) * aw * .45); g.stroke(); } }
    if (!suit) { band(g, hx, hy, fa, -4, aw * .82, 7, shade(col, c.suitJacket ? .6 : -.14)); if (!back && sd > 0 && !c.casual) { g.save(); g.translate(sx + Math.sin(a0) * 16, sy + Math.cos(a0) * 16); g.rotate(-a0); g.fillStyle = acc; rr(g, -7, -6, 14, 11, 2); g.fill(); g.restore(); } }
    else { g.fillStyle = "#aab2bd"; g.save(); g.translate(hx, hy); g.rotate(-fa); rr(g, -aw * .48, -6, aw * .96, 12, 4); g.fill(); g.restore(); }
    g.save(); g.translate(hx + Math.sin(fa) * 3, hy + Math.cos(fa) * 3); g.scale(-sd, 1); hand(g, 0, 0, -sd * fa, suit ? 14 : 12.5, back ? shade(glove, -.1) : glove, (sd < 0 ? P.handB : P.handF) === "fist" || suit ? "fist" : sd < 0 ? P.handB : P.handF, shade(glove, -.38)); g.restore(); }
  g.restore();
  // head: tilt with P.head, sway with the torso
  g.save(); g.translate(Math.sin(sway) * 190, -192); g.rotate(P.head * .5 + sway * .6); g.scale(1.3, 1.3);
  if (suit) { if ((o.visor ?? 1) < 1) headFront(g, c, P, o, back); helmet(g, 0, -4, 66, o.visor ?? 1, false, back, 0); }
  else headFront(g, c, P, o, back);
  g.restore();
}

// bubble helmet: shaded neck ring, glass volume, gold visor with spherical falloff, horizon + key-light reflections
function helmet(g, cx, cy, R, v, side, back, vx) {
  const [lx, ly] = ldir(g);
  if (back) { const bg = g.createRadialGradient(cx + lx * R * .4, cy + ly * R * .4, R * .1, cx, cy, R); bg.addColorStop(0, "#f4f6f9"); bg.addColorStop(.7, "#dfe4ea"); bg.addColorStop(1, "#aab3bf");
    g.fillStyle = bg; circle(g, cx, cy, R - 4); g.fill(); }
  else { const gg = g.createRadialGradient(cx, cy, R * .55, cx, cy, R); gg.addColorStop(0, "rgba(190,224,255,.05)"); gg.addColorStop(1, "rgba(200,230,255,.2)"); g.fillStyle = gg; circle(g, cx, cy, R); g.fill(); }
  if (v > 0 && !back) {
    g.save(); circle(g, cx, cy, R - 4); g.clip(); g.globalAlpha = v;
    const gr = g.createLinearGradient(cx + lx * R, cy + ly * R - 10, cx - lx * R * .8, cy - ly * R * .8 + 20); gr.addColorStop(0, "#ffe6a6"); gr.addColorStop(.35, "#d99a2b"); gr.addColorStop(.72, "#6a3d12"); gr.addColorStop(1, "#2a1606");
    g.fillStyle = gr; if (side) { g.beginPath(); g.ellipse(cx + vx - 4, cy, R - 8, (R - 10) * v, 0, 0, TAU); g.fill(); } else g.fillRect(cx - R, cy - R, R * 2, R * 2 * v);
    // spherical falloff toward the visor edge
    const eg = g.createRadialGradient(cx + lx * 8, cy + ly * 8, R * .35, cx, cy, R); eg.addColorStop(0, "rgba(0,0,0,0)"); eg.addColorStop(.75, "rgba(20,8,0,.18)"); eg.addColorStop(1, "rgba(20,8,0,.55)"); g.fillStyle = eg; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    // reflected world: dark ground below a bright curved horizon line, a distant blue Earth
    g.fillStyle = "rgba(30,20,12,.55)"; g.beginPath(); g.ellipse(cx + 6, cy + 50, R * 1.3, R * .62, -.12, Math.PI, TAU); g.fill();
    const hz = g.createLinearGradient(cx - R, 0, cx + R, 0); hz.addColorStop(0, "rgba(255,240,210,0)"); hz.addColorStop(.5, "rgba(255,240,210,.8)"); hz.addColorStop(1, "rgba(255,240,210,0)");
    g.strokeStyle = hz; g.lineWidth = 2; g.beginPath(); g.ellipse(cx + 6, cy + 50, R * 1.3, R * .62, -.12, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    if (side) { g.fillStyle = "rgba(120,190,255,.9)"; circle(g, cx + 32, cy - 20, 5); g.fill(); blob(g, cx + 32, cy - 20, 10, 10, "#9fd0ff", .3); }
    // key-light reflection: broad soft window + crisp glint
    blob(g, cx + lx * R * .45, cy + ly * R * .5, R * .42, R * .26, "#fff6e0", .32);
    g.fillStyle = "rgba(255,255,255,.88)"; g.save(); g.translate(cx + lx * R * .5, cy + ly * R * .55); g.rotate(Math.atan2(ly, lx) + Math.PI / 2); ell(g, 0, 0, 15, 5.5); g.fill(); circle(g, -14, 7, 2.6); g.fill(); g.restore();
    // bounce: thin warm fresnel arc along the lower edge
    g.strokeStyle = "rgba(255,200,140,.28)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R - 7, Math.PI * .2, Math.PI * .8); g.stroke();
    g.restore(); g.globalAlpha = 1;
  }
  // neck ring / helmet rim: lit side bright, shadow side grey; a dark gasket line inside
  const rg = g.createLinearGradient(cx + lx * R, cy + ly * R, cx - lx * R, cy - ly * R); rg.addColorStop(0, "#ffffff"); rg.addColorStop(.5, "#e3e8ee"); rg.addColorStop(1, "#98a3b0");
  g.strokeStyle = rg; g.lineWidth = 9; circle(g, cx, cy, R); g.stroke();
  g.strokeStyle = "rgba(40,48,60,.45)"; g.lineWidth = 1.6; circle(g, cx, cy, R - 4.8); g.stroke();
  g.strokeStyle = "#8a94a1"; g.lineWidth = 2; circle(g, cx, cy, R + 5); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R + 1.5, Math.atan2(ly, lx) - .5, Math.atan2(ly, lx) + .5); g.stroke();
  if (!back) { g.fillStyle = "rgba(255,255,255,.3)"; g.save(); g.translate(cx - lx * 4 - 22, cy - 30); g.rotate(-.7); ell(g, 0, 0, 14, 5.5); g.fill(); g.restore(); }
}

// office-style chair seen from the side; x,y = seat point
export function chair(g, x, y, sc = 1, face = 1, col = "#2b3346") {
  g.save(); g.translate(x, y); g.scale(sc * face, sc);
  g.fillStyle = "#151a24"; g.fillRect(-4, 10, 8, 70); rr(g, -46, 78, 92, 8, 4); g.fill();
  g.fillStyle = "#0d1118"; circle(g, -40, 90, 6); g.fill(); circle(g, 40, 90, 6); g.fill();
  g.fillStyle = col; rr(g, -52, -4, 96, 20, 9); g.fill();
  g.fillStyle = shade(col, -.15); rr(g, -62, -110, 20, 116, 9); g.fill();
  g.fillStyle = shade(col, .1); rr(g, -60, -104, 8, 96, 4); g.fill();
  g.fillStyle = shade(col, .18); rr(g, -52, -4, 96, 5, 3); g.fill();
  g.restore();
}

// world position of the front hand of a 3/4-view figure drawn with person(g, o) -> [x, y, forearm angle]
export function handAt(o) {
  const sc = o.sc ?? 1, f = o.face ?? 1, P = o.P || pose(), suit = !!o.suit;
  const footY = L => Math.cos(L[0]) * UL + Math.cos(L[0] - L[1]) * LL + 12;
  const hipAbove = P.sit ? 0 : Math.max(footY(P.legF), footY(P.legB));
  const sh = [Math.sin(P.lean) * 118 * .92, -Math.cos(P.lean) * 118 * .92];
  const sx = sh[0] + (suit ? 6 : 12), sy = sh[1] + 12, a = P.armF[0], fa = a + P.armF[1];
  const hx = sx + Math.sin(a) * UA + Math.sin(fa) * (LA + 10), hy = sy + Math.cos(a) * UA + Math.cos(fa) * (LA + 10);
  return [o.x + f * sc * hx, o.y + sc * (hy - hipAbove + P.bob), fa];
}
