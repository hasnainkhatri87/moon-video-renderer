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

// ---- drawing helpers
function seg(g, x, y, a, len, w0, w1, col) {
  const dx = Math.sin(a), dy = Math.cos(a), nx = -dy, ny = dx, x2 = x + dx * len, y2 = y + dy * len;
  g.fillStyle = col;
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
  g.fillStyle = col; g.strokeStyle = line; g.lineWidth = 1.5; g.lineJoin = "round"; g.lineCap = "round";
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
  g.fillStyle = "#fbfaf5"; ell(g, x, y, rx, ry); g.fill();
  g.save(); ell(g, x, y, rx, ry); g.clip();
  const ix = x + lx, iy = y + ly + 1.2, ir = ry * .64;
  g.fillStyle = c.iris || "#5a3a22"; circle(g, ix, iy, ir); g.fill();
  g.fillStyle = shade(c.iris || "#5a3a22", .28); circle(g, ix + ir * .15, iy + ir * .3, ir * .55); g.fill();
  g.fillStyle = "#0b0605"; circle(g, ix, iy, ir * .5); g.fill();
  g.fillStyle = "#fff"; circle(g, ix + ir * .38, iy - ir * .42, ir * .3); g.fill(); circle(g, ix - ir * .35, iy + ir * .35, ir * .12); g.fill();
  // upper lid shadow on the white
  g.fillStyle = "rgba(60,40,40,.12)"; ell(g, x, y - ry * 1.15, rx * 1.3, ry * .6); g.fill();
  // lids: upper comes down (tired/blink), lower rises (smiling squint)
  const top = y - ry + ry * 2 * lid * .92;
  if (lid > 0) { g.fillStyle = c.skin; g.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, top - (y - ry) + 2); }
  if (sq > 0) { g.fillStyle = c.skin; ell(g, x, y + ry * (1.9 - sq * 2.2), rx * 1.5, ry); g.fill(); }
  g.restore();
  // lid line
  g.strokeStyle = ink; g.lineWidth = 2.9;
  g.beginPath();
  if (lid > .02) { g.moveTo(x - rx * .98, top + ry * .25 * (1 - lid)); g.quadraticCurveTo(x, top - ry * .35 * (1 - lid), x + rx * .98, top + ry * .25 * (1 - lid)); }
  else g.ellipse(x, y, rx + .6, ry + .6, 0, Math.PI * 1.06, Math.PI * 1.94);
  g.stroke();
  if (c.lashes) { g.lineWidth = 2.2; const ox = x - inner * rx * .92, oy = lid > .02 ? top + 1 : y - ry * .45; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox - inner * rx * .42, oy - ry * .32); g.stroke(); }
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
    g.strokeStyle = shade(c.skin, -.45); g.lineWidth = 2.8; g.lineCap = "round";
    g.beginPath(); g.moveTo(-w, -sm * 3); g.quadraticCurveTo(0, sm * 8.5, w * .95, -sm * 4); g.stroke();
    if (sm > .45) { g.lineWidth = 2; g.beginPath(); g.moveTo(w * .95 - 2, -sm * 4 - 3); g.lineTo(w * .95 + 2, -sm * 4 + 2); g.stroke(); }
  }
  g.restore();
}

// ---- head (3/4 view, facing +x). origin = head centre
function head34(g, c, P, s) {
  const skin = c.skin, line = shade(skin, -.35), hr = c.hair;
  g.lineCap = "round"; g.lineJoin = "round";
  // back hair mass (long / pony / bun) behind head
  g.fillStyle = hr; g.strokeStyle = shade(hr, -.3); g.lineWidth = 2;
  if (c.style === "long") { g.beginPath(); g.moveTo(-46, -36); g.bezierCurveTo(-62, 10, -58, 60, -34, 84); g.quadraticCurveTo(-6, 92, 10, 70); g.lineTo(10, -20); g.closePath(); g.fill(); }
  if (c.style === "pony") { g.save(); g.translate(-44, -14); g.rotate(.35 + Math.sin(s.t * 3) * .05); ell(g, -6, 36, 15, 42); g.fill(); g.stroke(); g.restore(); }
  if (c.style === "bun") { circle(g, -44, -28, 19); g.fill(); g.stroke(); }
  // neck
  g.fillStyle = shade(skin, -.14); rr(g, -14, 28, 28, 36, 9); g.fill();
  // ear (back side)
  g.fillStyle = skin; ell(g, -27, 4, 9, 12); g.fill(); g.strokeStyle = line; g.lineWidth = 2; g.stroke();
  g.strokeStyle = rgba("#000000", .18); g.beginPath(); g.arc(-27, 5, 5, -1.2, 1.6); g.stroke();
  // head shape
  g.beginPath(); g.moveTo(-40, -10);
  g.bezierCurveTo(-42, -52, -10, -58, 10, -56); g.bezierCurveTo(38, -54, 50, -30, 48, -2);
  g.bezierCurveTo(52, 6, 50, 14, 46, 18); g.bezierCurveTo(42, 40, 20, 52, 2, 50); g.bezierCurveTo(-24, 48, -40, 28, -40, -10);
  g.fillStyle = skin; g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  // jaw shading + cheek blush
  g.save(); g.clip(); g.fillStyle = rgba("#3a1a10", .08); ell(g, -30, 30, 30, 40); g.fill(); g.restore();
  g.fillStyle = rgba("#ff7a6a", .16 + Math.max(0, P.smile) * .06); ell(g, 30, 18, 10, 6); g.fill();
  if (c.style === "bald") { g.fillStyle = rgba("#ffffff", .16); ell(g, 6, -44, 22, 7, -.15); g.fill(); }
  // beard
  const bd = Math.max(c.beard || 0, P.beard || 0);
  if (bd > 0) {
    g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95);
    g.beginPath(); g.moveTo(-30, 8); g.bezierCurveTo(-28, 30 + bd * 22, 0, 52 + bd * 26, 20, 50 + bd * 22); g.bezierCurveTo(40, 46 + bd * 10, 50, 28, 47, 14);
    g.bezierCurveTo(36, 30, 10, 24, 0, 22); g.bezierCurveTo(-12, 20, -22, 12, -30, 8); g.fill();
    if (bd > .4) { g.strokeStyle = rgba(shade(hr, .25), .4); g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-12 + i * 10, 30 + bd * 6); g.quadraticCurveTo(-10 + i * 10, 40 + bd * 14, -6 + i * 11, 44 + bd * 18); g.stroke(); } }
  }
  // eyes (look offsets the irises)
  const lx = P.look[0] * 3.2, ly = P.look[1] * 3;
  eye(g, c, P, -2, -6, 7.8, 11.2, lx, ly, 1); eye(g, c, P, 23, -6, 9.6, 12.2, lx, ly, -1);
  // brows
  brow(g, c, P, 5, -10, -24); brow(g, c, P, 14, 32, -25);
  // nose
  g.strokeStyle = line; g.lineWidth = 2.4; g.beginPath(); g.moveTo(42, 0); g.quadraticCurveTo(53, 12, 41, 15); g.stroke();
  g.fillStyle = rgba("#ffffff", .25); ell(g, 46, 4, 2.5, 4); g.fill();
  // mouth (moustache sits over it)
  mouth(g, c, P, 23, 29, 10.5);
  if (bd > .5) { g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95); g.beginPath(); g.moveTo(8, 25); g.quadraticCurveTo(24, 16 - P.smile * 2, 42, 22); g.quadraticCurveTo(26, 25, 8, 25); g.fill(); }
  if (c.glasses) { g.strokeStyle = "#20242c"; g.lineWidth = 2.6; rr(g, 11, -19, 26, 23, 8); g.stroke(); rr(g, -13, -19, 19, 23, 8); g.stroke(); g.beginPath(); g.moveTo(6, -10); g.lineTo(11, -10); g.stroke(); g.beginPath(); g.moveTo(-13, -10); g.lineTo(-26, -6); g.stroke();
    g.strokeStyle = rgba("#ffffff", .35); g.lineWidth = 2; g.beginPath(); g.moveTo(15, -14); g.lineTo(21, -17); g.stroke(); }
  // front hair
  g.fillStyle = hr; g.strokeStyle = shade(hr, -.3); g.lineWidth = 2;
  const st = c.style;
  if (st !== "bald") {
    g.beginPath();
    if (st === "curly") {
      g.beginPath(); g.moveTo(-40, 10); g.bezierCurveTo(-50, -44, -14, -66, 14, -62); g.bezierCurveTo(40, -58, 50, -40, 46, -26); g.bezierCurveTo(30, -34, 4, -34, -14, -26); g.bezierCurveTo(-22, -14, -26, 0, -30, 12); g.closePath(); g.fill();
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (.92 + i * .085); circle(g, Math.cos(a) * 44 - 2, Math.sin(a) * 46 - 10, 13 + (i % 2) * 3); g.fill(); }
      g.strokeStyle = rgba("#ffffff", .2); g.lineWidth = 4; g.beginPath(); g.arc(0, -12, 44, -2.4, -1.6); g.stroke();
    }
    else {
      g.moveTo(-42, 8); g.bezierCurveTo(-48, -40, -18, -66, 12, -62); g.bezierCurveTo(40, -60, 54, -40, 48, -22);
      if (st === "short" || st === "pony" || st === "long") g.bezierCurveTo(34, -36, 20, -30, 8, -40), g.bezierCurveTo(0, -28, -14, -30, -20, -26);
      else g.bezierCurveTo(34, -40, 0, -40, -20, -30);
      g.bezierCurveTo(-24, -16, -24, -4, -26, 10); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = rgba("#ffffff", .22); g.lineWidth = 5; g.beginPath(); g.arc(4, -14, 44, -2.5, -1.7); g.stroke();
      g.strokeStyle = rgba(shade(hr, -.4), .6); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -52); g.quadraticCurveTo(-22, -40, -28, -16); g.moveTo(10, -54); g.quadraticCurveTo(-6, -42, -12, -28); g.stroke();
    }
    if (st === "long") { g.fillStyle = hr; g.beginPath(); g.moveTo(-28, -20); g.bezierCurveTo(-36, 10, -30, 50, -18, 66); g.lineTo(-10, 60); g.bezierCurveTo(-20, 30, -22, 0, -18, -18); g.fill(); }
  }
}
function headFront(g, c, P, s, back = false) {
  const skin = c.skin, line = shade(skin, -.35), hr = c.hair, tx = back ? 0 : clamp(P.look[0], -1, 1) * 3.5;
  g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = hr;
  if (c.style === "long") { rr(g, -54, -30, 108, back ? 118 : 108, 36); g.fill(); }
  if (c.style === "pony" && back) { ell(g, 0, 40, 15, 40); g.fill(); }
  if (c.style === "bun" && back) { circle(g, 0, -34, 20); g.fill(); }
  g.fillStyle = shade(skin, -.14); rr(g, -15, 28, 30, 36, 9); g.fill();
  g.fillStyle = skin; ell(g, -45 + tx * .3, 2, 9, 12); g.fill(); ell(g, 45 + tx * .3, 2, 9, 12); g.fill();
  g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(30, -56, 47, -34, 47, -4); g.bezierCurveTo(47, 28, 26, 52, 0, 52); g.bezierCurveTo(-26, 52, -47, 28, -47, -4); g.bezierCurveTo(-47, -34, -30, -56, 0, -56); g.closePath();
  g.fillStyle = skin; g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  g.save(); g.clip(); g.fillStyle = rgba("#3a1a10", .07); ell(g, 0, 56, 50, 16); g.fill(); g.restore();
  if (!back) {
    g.save(); g.translate(tx, 0);
    if (c.style === "bald") { g.fillStyle = rgba("#ffffff", .15); ell(g, -10, -44, 20, 7, -.2); g.fill(); }
    const bd = Math.max(c.beard || 0, P.beard || 0);
    if (bd > 0) { g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95); g.beginPath(); g.moveTo(-44, 6); g.bezierCurveTo(-40, 40 + bd * 20, -12, 56 + bd * 26, 0, 56 + bd * 26); g.bezierCurveTo(12, 56 + bd * 26, 40, 40 + bd * 20, 44, 6); g.bezierCurveTo(30, 24, -30, 24, -44, 6); g.fill(); }
    g.fillStyle = rgba("#ff7a6a", .15 + Math.max(0, P.smile) * .06); ell(g, -27, 19, 10, 6); g.fill(); ell(g, 27, 19, 10, 6); g.fill();
    const lx = P.look[0] * 3, ly = P.look[1] * 3;
    eye(g, c, P, -17, -6, 8.6, 11, lx, ly, 1); eye(g, c, P, 17, -6, 8.6, 11, lx, ly, -1);
    brow(g, c, P, -7, -27, -25); brow(g, c, P, 7, 27, -25);
    g.strokeStyle = line; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, 9); g.quadraticCurveTo(0, 14, 4, 9); g.stroke();
    mouth(g, c, P, 0, 29, 12);
    if (bd > .5) { g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95); g.beginPath(); g.moveTo(-18, 26); g.quadraticCurveTo(0, 15 - P.smile * 2, 18, 26); g.quadraticCurveTo(0, 22, -18, 26); g.fill(); }
    if (c.glasses) { g.strokeStyle = "#20242c"; g.lineWidth = 2.6; rr(g, -31, -19, 26, 23, 8); g.stroke(); rr(g, 5, -19, 26, 23, 8); g.stroke(); g.beginPath(); g.moveTo(-5, -10); g.lineTo(5, -10); g.stroke(); }
    g.restore();
  }
  g.fillStyle = hr; g.strokeStyle = shade(hr, -.3); g.lineWidth = 2;
  if (c.style === "curly") { if (back) { ell(g, 0, -14, 50, 48); g.fill(); } for (let i = 0; i < 11; i++) { const a = Math.PI * (1.02 + i * .096); circle(g, Math.cos(a) * 44, Math.sin(a) * 46 - 8, 15); g.fill(); } }
  else if (c.style !== "bald") {
    g.beginPath(); g.moveTo(-48, 6); g.bezierCurveTo(-56, -82, 56, -82, 48, 6);
    if (back) g.bezierCurveTo(50, 40, -50, 40, -48, 6);
    else { g.bezierCurveTo(44, -22, 30, -36, 6, -38); g.bezierCurveTo(-10, -30, -36, -30, -44, -12); }
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = rgba("#ffffff", .2); g.lineWidth = 5; g.beginPath(); g.arc(0, -4, 46, -2.6, -1.9); g.stroke();
    if (back) { g.strokeStyle = rgba(shade(hr, -.4), .6); g.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 6, -60); g.quadraticCurveTo(i * 16, -20, i * 20, 24); g.stroke(); } }
    if (c.style === "bun" && !back) { circle(g, 0, -60, 17); g.fill(); g.stroke(); }
  } else if (back) { g.fillStyle = rgba("#ffffff", .12); ell(g, 0, -40, 22, 9); g.fill(); g.fillStyle = rgba(hr, .4); g.beginPath(); g.moveTo(-46, 0); g.bezierCurveTo(-40, 40, 40, 40, 46, 0); g.bezierCurveTo(30, 18, -30, 18, -46, 0); g.fill(); }
}

// ---- clothing helpers
function patch(g, x, y, r, acc) {
  g.fillStyle = shade(acc, -.25); circle(g, x, y, r); g.fill(); g.fillStyle = acc; circle(g, x, y, r * .82); g.fill();
  g.fillStyle = "#13203a"; circle(g, x, y, r * .58); g.fill(); g.fillStyle = "#f2efe6"; circle(g, x - r * .12, y, r * .34); g.fill(); g.fillStyle = "#13203a"; circle(g, x + r * .02, y - r * .06, r * .28); g.fill();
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
    const [kx, ky] = seg(g, dx * .3, hipY, L[0], UL, lw, lw * .9, col);
    const sa = L[0] - L[1];
    const [fx, fy] = seg(g, kx, ky, sa, LL, lw * .9, lw * .78, col);
    if (!suit && !c.dress) { band(g, fx, fy, sa, -5, lw * .84, 7, shade(col, -.12)); if (!dark && !c.casual) { g.save(); g.translate(kx - Math.sin(L[0]) * 26, ky - Math.cos(L[0]) * 26); g.rotate(-L[0]); g.strokeStyle = rgba("#ffffff", .1); g.lineWidth = 1.5; rr(g, -lw * .1, -12, lw * .5, 22, 4); g.stroke(); g.fillStyle = rgba("#000000", .12); g.fillRect(-lw * .1, -12, lw * .5, 4); g.restore(); } }
    // shoe
    g.save(); g.translate(fx, fy); g.rotate(-sa * .6);
    if (suit) { g.fillStyle = shade("#cfd4db", dark ? -.15 : 0); rr(g, -lw * .5, -8, lw * 1.4, 24, 8); g.fill(); g.fillStyle = shade("#8d95a1", dark ? -.15 : 0); rr(g, -lw * .5, 11, lw * 1.42, 6, 3); g.fill(); }
    else { const sh = c.casual ? "#3a2c24" : "#262a33"; g.fillStyle = dark ? shade(sh, -.25) : sh; g.beginPath(); g.moveTo(-lw * .45, -6); g.lineTo(lw * .35, -6); g.quadraticCurveTo(lw * 1.0, -4, lw * 1.0, 8); g.lineTo(-lw * .45, 10); g.closePath(); g.fill();
      g.fillStyle = dark ? "#2a2e36" : "#d8dbe0"; rr(g, -lw * .47, 7, lw * 1.5, 5, 2.5); g.fill(); }
    g.restore();
    if (suit) { g.strokeStyle = "rgba(90,98,110,.55)"; g.lineWidth = 2.2; for (const [jx, jy, ja] of [[kx, ky, L[0]], [kx + Math.sin(sa) * 18, ky + Math.cos(sa) * 18, sa]]) { for (let r = -1; r <= 1; r++) { const cx2 = jx + Math.sin(ja) * r * 5, cy2 = jy + Math.cos(ja) * r * 5; g.beginPath(); g.moveTo(cx2 - Math.cos(ja) * lw * .45, cy2 + Math.sin(ja) * lw * .45); g.lineTo(cx2 + Math.cos(ja) * lw * .45, cy2 - Math.sin(ja) * lw * .45); g.stroke(); } } }
    if (suit && c.you) { g.strokeStyle = acc; g.lineWidth = 5; g.beginPath(); const a = L[0]; g.moveTo(dx * .3 + Math.sin(a) * 30 - Math.cos(a) * lw * .45, Math.cos(a) * 30 + Math.sin(a) * lw * .45); g.lineTo(dx * .3 + Math.sin(a) * 30 + Math.cos(a) * lw * .45, Math.cos(a) * 30 - Math.sin(a) * lw * .45); g.stroke(); }
  };
  const drawArm = ([Aa, col, hk, side]) => {
    const sx = shoulder[0] + side * (suit ? 6 : 12), sy = shoulder[1] + 12;
    const fa = Aa[0] + Aa[1];
    // front sleeve gets a thin darker contour so it separates from the torso
    if (side > 0) { const oc = shade(col, -.3); const [ex0, ey0] = seg(g, sx, sy, Aa[0], UA, aw + 3, aw * .88 + 3, oc); seg(g, ex0, ey0, fa, LA, aw * .88 + 3, aw * .76 + 3, oc); }
    const [ex, ey] = seg(g, sx, sy, Aa[0], UA, aw, aw * .88, col);
    const [hx, hy] = seg(g, ex, ey, fa, LA, aw * .88, aw * .76, col);
    if (!suit) {
      g.strokeStyle = rgba("#000000", .14); g.lineWidth = 1.6; g.beginPath(); g.arc(sx, sy - 2, aw * .58, Math.PI * .1 - Aa[0], Math.PI * .9 - Aa[0]); g.stroke();
      if (side > 0 && !c.casual) { g.save(); g.translate(sx + Math.sin(Aa[0]) * 16, sy + Math.cos(Aa[0]) * 16); g.rotate(-Aa[0]); g.fillStyle = acc; rr(g, -7, -6, 14, 11, 2); g.fill(); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(-7, -2, 14, 2.5); g.restore(); }
      // elbow crease when bent
      if (Aa[1] > .5) { g.strokeStyle = rgba("#000000", .16); g.lineWidth = 1.6; g.beginPath(); g.arc(ex, ey, aw * .3, -fa + .3, -fa + 1.3); g.stroke(); }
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
  drawLeg(legs[0], true);
  if (c.dress) drawLeg(legs[1], false);
  // torso
  g.save(); g.rotate(lean);
  const torso = () => { g.beginPath(); g.moveTo(-tw * .4, 10); g.bezierCurveTo(-tw * .44, -15, -tw * .5, -40, -tw * .47, -66); g.bezierCurveTo(-tw * .45, -98, -tw * .46, -118, -tw * .3, -126);
    g.quadraticCurveTo(0, -136, tw * .3, -126); g.bezierCurveTo(tw * .5, -120, tw * .54, -96, tw * .5, -70); g.bezierCurveTo(tw * .46, -40, tw * .47, -14, tw * .43, 10); g.quadraticCurveTo(0, 20, -tw * .4, 10); g.closePath(); };
  if (c.dress) { g.fillStyle = out; g.beginPath(); g.moveTo(-tw * .42, -40); g.bezierCurveTo(-tw * .6, 20, -tw * .8, 90, -tw * .85, 130); g.quadraticCurveTo(0, 150, tw * .9, 130); g.bezierCurveTo(tw * .8, 80, tw * .62, 20, tw * .45, -40); g.closePath(); g.fill(); g.strokeStyle = outLine; g.lineWidth = 2; g.stroke(); }
  torso(); g.fillStyle = out; g.fill(); g.strokeStyle = outLine; g.lineWidth = 2.2; g.stroke();
  if (suit) {
    g.fillStyle = "#c3c9d1"; rr(g, -tw * .24, -98, tw * .5, 34, 8); g.fill();
    g.fillStyle = "#3a4250"; rr(g, -tw * .18, -92, tw * .36, 20, 5); g.fill();
    for (let i = 0; i < 3; i++) { g.fillStyle = ["#ff4d4d", "#3fd17a", "#4db8ff"][i]; circle(g, -tw * .1 + i * 10, -82, 3); g.fill(); }
    if (c.you) { g.fillStyle = acc; g.fillRect(-tw * .44, -60, tw * .9, 9); }
  } else {
    g.save(); torso(); g.clip();
    // soft form shading: chest highlight, back shadow, waist fold
    g.fillStyle = rgba("#000000", .12); ell(g, -tw * .5, -50, tw * .16, 80); g.fill();
    if (c.suitJacket) { g.fillStyle = "#f2f2f2"; g.beginPath(); g.moveTo(-4, -126); g.lineTo(20, -126); g.lineTo(14, -40); g.lineTo(2, -40); g.closePath(); g.fill(); g.fillStyle = "#c22a3a"; g.beginPath(); g.moveTo(6, -122); g.lineTo(14, -122); g.lineTo(13, -74); g.lineTo(10, -66); g.lineTo(7, -74); g.closePath(); g.fill();
      g.strokeStyle = shade(out, .25); g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -126); g.lineTo(4, -60); g.moveTo(22, -126); g.lineTo(14, -60); g.stroke(); }
    else if (c.dress) { g.fillStyle = shade(out, -.06); g.fillRect(-tw, -60, tw * 2, 8); g.fillStyle = shade(skin, -.08); g.beginPath(); g.moveTo(-10, -130); g.quadraticCurveTo(8, -100, 28, -130); g.closePath(); g.fill(); }
    else if (c.casual) { g.fillStyle = shade(skin, -.1); g.beginPath(); g.moveTo(-6, -130); g.quadraticCurveTo(8, -110, 24, -130); g.closePath(); g.fill(); g.strokeStyle = shade(out, -.18); g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -128); g.quadraticCurveTo(8, -106, 26, -128); g.stroke();
      g.fillStyle = shade(out, -.1); rr(g, tw * .08, -94, 22, 20, 4); g.fill(); }
    else {
      // zipper, belt + buckle, name tape, mission patch, collar
      g.strokeStyle = shade(out, -.32); g.lineWidth = 2; g.beginPath(); g.moveTo(9, -124); g.lineTo(8, -6); g.stroke();
      g.fillStyle = shade(out, .35); rr(g, 6, -112, 6, 10, 2); g.fill();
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
    // helmet
    g.fillStyle = rgba("#bfe0ff", .1); circle(g, 4, -4, 64); g.fill();
    g.strokeStyle = "#e9edf2"; g.lineWidth = 9; circle(g, 4, -4, 64); g.stroke();
    g.strokeStyle = "#9aa3ae"; g.lineWidth = 2; circle(g, 4, -4, 69); g.stroke();
    const v = s.visor ?? 1;
    if (v > 0) {
      g.save(); circle(g, 4, -4, 60); g.clip();
      const gr = g.createLinearGradient(-40, -60, 60, 50); gr.addColorStop(0, "#ffe6a6"); gr.addColorStop(.35, "#d99a2b"); gr.addColorStop(.7, "#6a3d12"); gr.addColorStop(1, "#2a1606");
      g.globalAlpha = v; g.fillStyle = gr; g.beginPath(); g.ellipse(14, -4, 56, 54 * v, 0, 0, TAU); g.fill();
      // reflection: curved horizon of the scene, the Earth, and a hard sun glint
      g.globalAlpha = v * .9; g.fillStyle = "rgba(40,30,20,.55)"; g.beginPath(); g.ellipse(10, 46, 80, 40, -.15, Math.PI, TAU); g.fill();
      g.strokeStyle = "rgba(255,240,210,.7)"; g.lineWidth = 2; g.beginPath(); g.ellipse(10, 46, 80, 40, -.15, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = "rgba(120,190,255,.95)"; circle(g, 36, -24, 5.5); g.fill();
      g.fillStyle = "rgba(255,255,255,.85)"; ell(g, -14, -28, 16, 6, -.6); g.fill(); circle(g, -26, -16, 3); g.fill(); g.globalAlpha = 1;
      g.restore();
    }
    g.fillStyle = "rgba(255,255,255,.35)"; ell(g, -22, -34, 14, 6, -.7); g.fill();
  } else head34(g, c, P, s);
  g.restore();
  // front arm last
  const hp = drawArm(arms[1]);
  if (s.prop) s.prop(g, hp[0], hp[1], hp[2]);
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
    rg.drawImage(cv, 0, 0); rg.globalCompositeOperation = "source-in"; rg.fillStyle = L.rim || "#ffe9c4"; rg.fillRect(0, 0, CW, CH);
    rg.globalCompositeOperation = "destination-out"; const w = 3.6 * sc + 1.2; rg.drawImage(cv, -lx * w, -ly * w);
    cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = (L.rimA ?? .8) * .9; cg.drawImage(rc, 0, 0); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // cel shadow: crisp core-shadow band on the side away from the key light
  if ((L.cel ?? .32) > 0) {
    const [sc2, sg] = scratch("cel" + (o.slot || 0), CW, CH);
    sg.drawImage(cv, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = L.celCol || "#1a1f3a"; sg.fillRect(0, 0, CW, CH);
    sg.globalCompositeOperation = "destination-out"; const w2 = 13 * sc + 2; sg.drawImage(cv, lx * w2, ly * w2);
    cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = (L.cel ?? .32) * .85; cg.drawImage(sc2, 0, 0); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // long cast shadow on the ground (o.cast = {len, a, dir}); soft edge = two slightly offset passes (no ctx.filter)
  if (o.cast && !P.sit) {
    const [kc, kg] = scratch("cast" + (o.slot || 0), CW, CH); kg.drawImage(cv, 0, 0); kg.globalCompositeOperation = "source-in"; kg.fillStyle = "#000"; kg.fillRect(0, 0, CW, CH);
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
    const shc = suit ? "#cfd4db" : c.casual ? "#3a2c24" : "#262a33";
    g.fillStyle = shc; rr(g, fx - lw * .58 + sd * 3, fy - 7, lw * 1.16, 18, 8); g.fill(); g.fillStyle = suit ? "#8d95a1" : "#d8dbe0"; rr(g, fx - lw * .6 + sd * 3, fy + 7, lw * 1.2, 5, 2.5); g.fill(); }
  if (suit && back) { g.fillStyle = "#c9ced6"; g.strokeStyle = "#7d8591"; g.lineWidth = 2; rr(g, -50, -128, 100, 112, 14); g.fill(); g.stroke(); }
  g.save(); g.rotate(sway);
  // arms behind? no: arms are drawn after the torso so they read against it
  const torso = () => { g.beginPath(); g.moveTo(-tw * .42, 8); g.bezierCurveTo(-tw * .46, -30, -tw * .5, -60, -tw * .5, -96); g.bezierCurveTo(-tw * .5, -118, -tw * .44, -128, -tw * .26, -131); g.lineTo(tw * .26, -131);
    g.bezierCurveTo(tw * .44, -128, tw * .5, -118, tw * .5, -96); g.bezierCurveTo(tw * .5, -60, tw * .46, -30, tw * .42, 8); g.quadraticCurveTo(0, 16, -tw * .42, 8); g.closePath(); };
  if (c.dress) { g.fillStyle = out; g.beginPath(); g.moveTo(-tw * .42, -40); g.bezierCurveTo(-tw * .6, 20, -tw * .75, 90, -tw * .8, 128); g.quadraticCurveTo(0, 146, tw * .8, 128); g.bezierCurveTo(tw * .75, 90, tw * .6, 20, tw * .42, -40); g.closePath(); g.fill(); g.strokeStyle = line; g.lineWidth = 2; g.stroke(); }
  torso(); g.fillStyle = out; g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  g.save(); torso(); g.clip();
  g.fillStyle = rgba("#000000", .1); ell(g, -tw * .5, -50, tw * .14, 90); g.fill(); ell(g, tw * .5, -50, tw * .14, 90); g.fill();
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
    g.fillStyle = col; circle(g, sx, sy - 2, aw * .6); g.fill();
    if (!suit) { band(g, hx, hy, fa, -4, aw * .82, 7, shade(col, c.suitJacket ? .6 : -.14)); if (!back && sd > 0 && !c.casual) { g.save(); g.translate(sx + Math.sin(a0) * 16, sy + Math.cos(a0) * 16); g.rotate(-a0); g.fillStyle = acc; rr(g, -7, -6, 14, 11, 2); g.fill(); g.restore(); } }
    else { g.fillStyle = "#aab2bd"; g.save(); g.translate(hx, hy); g.rotate(-fa); rr(g, -aw * .48, -6, aw * .96, 12, 4); g.fill(); g.restore(); }
    g.save(); g.translate(hx + Math.sin(fa) * 3, hy + Math.cos(fa) * 3); g.scale(-sd, 1); hand(g, 0, 0, -sd * fa, suit ? 14 : 12.5, back ? shade(glove, -.1) : glove, (sd < 0 ? P.handB : P.handF) === "fist" || suit ? "fist" : sd < 0 ? P.handB : P.handF, shade(glove, -.38)); g.restore(); }
  g.restore();
  // head: tilt with P.head, sway with the torso
  g.save(); g.translate(Math.sin(sway) * 190, -192); g.rotate(P.head * .5 + sway * .6); g.scale(1.3, 1.3);
  if (suit) { if ((o.visor ?? 1) < 1) headFront(g, c, P, o, back); g.strokeStyle = "#e9edf2"; g.lineWidth = 9; circle(g, 0, -4, 66); g.stroke(); g.fillStyle = rgba("#bfe0ff", .08); circle(g, 0, -4, 64); g.fill();
    const v = o.visor ?? 1; if (v > 0 && !back) { g.save(); circle(g, 0, -4, 60); g.clip(); const gr = g.createLinearGradient(-50, -60, 50, 50); gr.addColorStop(0, "#ffe6a6"); gr.addColorStop(.4, "#d99a2b"); gr.addColorStop(1, "#2a1606"); g.globalAlpha = v; g.fillStyle = gr; g.fillRect(-60, -64, 120, 120 * v);
      g.globalAlpha = v * .85; g.fillStyle = "rgba(255,255,255,.8)"; ell(g, -22, -30, 16, 6, -.6); g.fill(); g.fillStyle = "rgba(40,30,20,.5)"; g.beginPath(); g.ellipse(0, 50, 80, 36, 0, Math.PI, TAU); g.fill(); g.restore(); }
    if (back) { g.fillStyle = "#e3e7ec"; circle(g, 0, -4, 60); g.fill(); } }
  else headFront(g, c, P, o, back);
  g.restore();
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
