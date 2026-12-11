// character rig: posed vector people (3/4 side view, front view, back view), EVA suits, faces, lit with shade + rim light
import { TAU, clamp, lerp, rgba, mix, shade, scratch, circle, ell, rr, noise1, fract, hash, E } from "./core.js";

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
  nephew:{ skin: "#e2b088", hair: "#5a3a22", style: "curly", outfit: "#e0412f", accent: "#ffcf5a", iris: "#4a6b8a" },
  houston:{ skin: "#c58b5c", hair: "#2a1d15", style: "short", outfit: "#e9edf2", accent: "#1d3557", glasses: true },
  mom:   { skin: "#e2b088", hair: "#8a8a8a", style: "bun", outfit: "#7a5a8a", accent: "#ffcf5a", lashes: true },
  sister:{ skin: "#e2b088", hair: "#3a2418", style: "long", outfit: "#f6f2ea", accent: "#ffcf5a", lashes: true },
  groom: { skin: "#b87b4f", hair: "#16120f", style: "short", outfit: "#1b1e24", accent: "#e9edf2" },
};

// pose: angles in radians, 0 = limb hanging straight down; + swings toward facing direction
export function pose(o = {}) {
  return Object.assign({
    lean: 0, bob: 0, head: 0, armB: [.12, .2], armF: [-.06, .25], legB: [.05, 0], legF: [-.05, 0],
    smile: .15, open: 0, brow: 0, blink: 0, look: [0, 0], handF: "open", handB: "open", sit: false,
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
export function blinkAt(t, seed = 0) { const p = fract(t * .31 + hash(seed) * 7); return p < .035 ? Math.sin(p / .035 * Math.PI) : 0; }
export const A = {
  idle(t, s = 0) { const b = Math.sin(t * 1.7 + s); return pose({ bob: b * 1.6, lean: .02 + b * .006, head: noise1(t * .3 + s) * .05, armB: [.1 + b * .015, .22], armF: [-.05 - b * .015, .28], blink: blinkAt(t, s), look: [noise1(t * .4 + s) * .6, 0] }); },
  hop(t, s = 0, h = 46) { const ph = fract(t * .95 + s), air = Math.sin(ph * Math.PI), land = 1 - air;
    return pose({ bob: -air * h, lean: .22, legF: [.25 - air * .15, .35 + land * .55], legB: [-.05 - air * .2, .3 + land * .6], armF: [.55, .55], armB: [.35, .5], head: -.06, blink: blinkAt(t, s), smile: .35, open: .15 }); },
  walk(t, s = 0, sp = 1) { const ph = t * 5.2 * sp + s, a = Math.sin(ph);
    return pose({ bob: -Math.abs(Math.cos(ph)) * 4, lean: .05, legF: [a * .38, Math.max(0, -Math.cos(ph)) * .7 + .05], legB: [-a * .38, Math.max(0, Math.cos(ph)) * .7 + .05], armF: [-a * .32, .35], armB: [a * .32, .35], blink: blinkAt(t, s) }); },
  run(t, s = 0) { const ph = t * 9 + s, a = Math.sin(ph);
    return pose({ bob: -Math.abs(Math.cos(ph)) * 9, lean: .16, legF: [a * .6, Math.max(0, -Math.cos(ph)) * 1.3 + .15], legB: [-a * .6, Math.max(0, Math.cos(ph)) * 1.3 + .15], armF: [-a * .6, 1.5], armB: [a * .6, 1.5], handF: "fist", handB: "fist", open: .25, blink: blinkAt(t, s) }); },
  sit(t, s = 0) { const b = Math.sin(t * 1.6 + s); return pose({ sit: true, bob: b, legF: [1.45, 1.45], legB: [1.4, 1.5], armF: [.5, .9], armB: [.45, .9], blink: blinkAt(t, s), head: noise1(t * .3 + s) * .05 }); },
  type(t, s = 0) { const p = A.sit(t, s); p.armF = [.95 + Math.sin(t * 13) * .04, .75]; p.armB = [.9 + Math.sin(t * 11 + 1) * .04, .8]; p.head = .12; p.look = [.6, .5]; return p; },
  point(t, s = 0) { const p = A.idle(t, s); p.armF = [2.0 + Math.sin(t * 2) * .03, .1]; p.handF = "point"; p.open = .2; return p; },
  cheer(t, s = 0) { const b = Math.sin(t * 6 + s); return pose({ bob: -Math.abs(b) * 10, armF: [2.7 + b * .1, .3], armB: [2.6 - b * .1, .3], handF: "fist", handB: "fist", smile: 1, open: .7, head: -.1, blink: 0 }); },
  lookUp(t, s = 0) { const p = A.idle(t, s); p.head = -.32; p.look = [.3, -1]; p.smile = .05; return p; },
};

// ---- drawing helpers
function seg(g, x, y, a, len, w0, w1, col, line) {
  const dx = Math.sin(a), dy = Math.cos(a), nx = -dy, ny = dx, x2 = x + dx * len, y2 = y + dy * len;
  g.fillStyle = col;
  g.beginPath(); g.moveTo(x + nx * w0 / 2, y + ny * w0 / 2); g.lineTo(x2 + nx * w1 / 2, y2 + ny * w1 / 2); g.lineTo(x2 - nx * w1 / 2, y2 - ny * w1 / 2); g.lineTo(x - nx * w0 / 2, y - ny * w0 / 2); g.closePath(); g.fill();
  g.beginPath(); g.arc(x, y, w0 / 2, 0, TAU); g.fill();
  g.beginPath(); g.arc(x2, y2, w1 / 2, 0, TAU); g.fill();
  return [x2, y2];
}
function hand(g, x, y, a, r, col, kind, line) {
  g.save(); g.translate(x, y); g.rotate(-a);
  g.fillStyle = col; g.strokeStyle = line; g.lineWidth = 2;
  ell(g, 0, r * .35, r * .95, r * 1.12); g.fill(); g.stroke();
  if (kind === "point") { rr(g, -r * .25, r * .8, r * .5, r * 1.5, r * .25); g.fill(); g.stroke(); }
  else if (kind !== "fist") { ell(g, r * .75, r * .1, r * .35, r * .6, -.5); g.fill(); g.stroke(); }
  g.restore();
}

// ---- head (3/4 view, facing +x). origin = head centre
function head34(g, c, P, s) {
  const skin = c.skin, line = shade(skin, -.35), hr = c.hair;
  // back hair mass (long / pony / bun) behind head
  g.fillStyle = hr; g.strokeStyle = shade(hr, -.3); g.lineWidth = 2;
  if (c.style === "long") { rr(g, -50, -30, 70, 105, 30); g.fill(); }
  if (c.style === "pony") { g.save(); g.translate(-44, -14); g.rotate(.35 + Math.sin(s.t * 3) * .05); ell(g, -6, 36, 15, 42); g.fill(); g.stroke(); g.restore(); }
  if (c.style === "bun") { circle(g, -44, -28, 19); g.fill(); g.stroke(); }
  // neck
  g.fillStyle = shade(skin, -.12); rr(g, -14, 30, 28, 34, 8); g.fill();
  // ear (back side)
  g.fillStyle = skin; ell(g, -27, 4, 9, 12); g.fill(); g.strokeStyle = line; g.stroke();
  // head shape
  g.beginPath(); g.moveTo(-40, -10);
  g.bezierCurveTo(-42, -52, -10, -58, 10, -56); g.bezierCurveTo(38, -54, 50, -30, 48, -2);
  g.bezierCurveTo(52, 6, 50, 14, 46, 18); g.bezierCurveTo(42, 40, 20, 52, 2, 50); g.bezierCurveTo(-24, 48, -40, 28, -40, -10);
  g.fillStyle = skin; g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  // cheek blush
  g.fillStyle = rgba("#ff7a6a", .16); ell(g, 28, 18, 10, 6); g.fill();
  // beard
  const bd = Math.max(c.beard || 0, P.beard || 0);
  if (bd > 0) {
    g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95);
    g.beginPath(); g.moveTo(-30, 8); g.bezierCurveTo(-28, 30 + bd * 22, 0, 52 + bd * 26, 20, 50 + bd * 22); g.bezierCurveTo(40, 46 + bd * 10, 50, 28, 47, 14);
    g.bezierCurveTo(36, 30, 10, 24, 0, 22); g.bezierCurveTo(-12, 20, -22, 12, -30, 8); g.fill();
  }
  // eyes
  const lx = P.look[0] * 3.2, ly = P.look[1] * 3;
  const eye = (x, y, rx, ry) => {
    const bl = clamp(P.blink);
    g.fillStyle = "#fbfbf7"; ell(g, x, y, rx, ry * (1 - bl * .9)); g.fill();
    if (bl < .85) { g.save(); ell(g, x, y, rx, ry * (1 - bl * .9)); g.clip();
      g.fillStyle = c.iris || "#5a3a22"; circle(g, x + lx + 1.5, y + ly + 1, ry * .66); g.fill(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = "#0b0605"; circle(g, x + lx + 1.5, y + ly + 1, ry * .34); g.fill();
      g.fillStyle = "#fff"; circle(g, x + lx + 3.5, y + ly - 2, ry * .2); g.fill(); g.restore(); }
    g.strokeStyle = "#1b1210"; g.lineWidth = 3.2; g.beginPath(); g.ellipse(x, y, rx + .8, ry * (1 - bl * .9) + .8, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    if (c.lashes) { g.lineWidth = 2; g.beginPath(); g.moveTo(x + rx * .7, y - ry * .7); g.lineTo(x + rx * 1.15, y - ry * 1.0); g.stroke(); }
  };
  eye(22, -6, 8.8, 10.8); eye(-2, -6, 7.2, 10.4);
  // brows
  g.strokeStyle = shade(hr, .05); g.lineWidth = 5; g.lineCap = "round";
  const bw = P.brow * 4;
  g.beginPath(); g.moveTo(14, -24 - bw); g.quadraticCurveTo(22, -28 - bw * 1.4, 31, -24 - bw + P.brow * -2); g.stroke();
  g.beginPath(); g.moveTo(-9, -23 - bw + P.brow * -2); g.quadraticCurveTo(-2, -27 - bw * 1.4, 5, -24 - bw); g.stroke();
  // nose
  g.strokeStyle = line; g.lineWidth = 2.4; g.beginPath(); g.moveTo(42, 0); g.quadraticCurveTo(52, 12, 41, 14); g.stroke();
  // mouth
  const sm = P.smile, op = P.open;
  g.save(); g.translate(22, 28);
  if (op > .08) { g.fillStyle = "#4a1a1a"; g.beginPath(); g.moveTo(-11, -sm * 3); g.quadraticCurveTo(0, 10 * op + 4 + sm * 3, 11, -sm * 3); g.quadraticCurveTo(0, -2 - sm * 2, -11, -sm * 3); g.fill();
    g.fillStyle = "#fff"; g.fillRect(-7, -2 - sm * 2, 14, 2.5); }
  else { g.strokeStyle = shade(skin, -.45); g.lineWidth = 2.8; g.beginPath(); g.moveTo(-10, -sm * 3); g.quadraticCurveTo(0, sm * 8, 10, -sm * 4); g.stroke(); }
  g.restore();
  if (c.glasses) { g.strokeStyle = "#20242c"; g.lineWidth = 2.6; rr(g, 10, -18, 24, 21, 7); g.stroke(); rr(g, -12, -18, 18, 21, 7); g.stroke(); g.beginPath(); g.moveTo(6, -10); g.lineTo(10, -10); g.stroke(); }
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
    }
  }
}
function headFront(g, c, P, s, back = false) {
  const skin = c.skin, line = shade(skin, -.35), hr = c.hair;
  g.fillStyle = hr;
  if (c.style === "long") { rr(g, -52, -30, 104, 108, 34); g.fill(); }
  if (c.style === "bun" && back) { circle(g, 0, -30, 20); g.fill(); }
  g.fillStyle = shade(skin, -.12); rr(g, -15, 30, 30, 34, 8); g.fill();
  g.fillStyle = skin; ell(g, -45, 2, 9, 12); g.fill(); ell(g, 45, 2, 9, 12); g.fill();
  ell(g, 0, -2, 46, 54); g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  if (!back) {
    const bd = Math.max(c.beard || 0, P.beard || 0);
    if (bd > 0) { g.fillStyle = rgba(hr, clamp(bd * 1.4) * .95); g.beginPath(); g.moveTo(-44, 6); g.bezierCurveTo(-40, 40 + bd * 20, -12, 56 + bd * 26, 0, 56 + bd * 26); g.bezierCurveTo(12, 56 + bd * 26, 40, 40 + bd * 20, 44, 6); g.bezierCurveTo(30, 24, -30, 24, -44, 6); g.fill(); }
    g.fillStyle = rgba("#ff7a6a", .15); ell(g, -26, 20, 10, 6); g.fill(); ell(g, 26, 20, 10, 6); g.fill();
    const lx = P.look[0] * 3, ly = P.look[1] * 3, bl = clamp(P.blink);
    for (const ex of [-17, 17]) {
      g.fillStyle = "#fbfbf7"; ell(g, ex, -6, 8, 10.5 * (1 - bl * .9)); g.fill(); g.strokeStyle = "#1b1210"; g.lineWidth = 3; g.beginPath(); g.ellipse(ex, -6, 8.6, 10.5 * (1 - bl * .9) + .8, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      if (bl < .85) { g.fillStyle = c.iris || "#5a3a22"; circle(g, ex + lx, -5 + ly, 6.6); g.fill(); g.fillStyle = "#0b0605"; circle(g, ex + lx, -5 + ly, 3.4); g.fill(); g.fillStyle = "#fff"; circle(g, ex + lx + 2, -8 + ly, 2); g.fill(); }
    }
    g.strokeStyle = shade(hr, .05); g.lineWidth = 5; g.lineCap = "round"; const bw = P.brow * 4;
    g.beginPath(); g.moveTo(-26, -24 - bw + P.brow * 2); g.quadraticCurveTo(-17, -29 - bw * 1.3, -8, -25 - bw); g.stroke();
    g.beginPath(); g.moveTo(8, -25 - bw); g.quadraticCurveTo(17, -29 - bw * 1.3, 26, -24 - bw + P.brow * 2); g.stroke();
    g.strokeStyle = line; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-3, 10); g.quadraticCurveTo(0, 14, 4, 10); g.stroke();
    const sm = P.smile, op = P.open; g.save(); g.translate(0, 28);
    if (op > .08) { g.fillStyle = "#4a1a1a"; g.beginPath(); g.moveTo(-13, -sm * 3); g.quadraticCurveTo(0, 12 * op + 4 + sm * 3, 13, -sm * 3); g.quadraticCurveTo(0, -2 - sm * 2, -13, -sm * 3); g.fill(); }
    else { g.strokeStyle = shade(skin, -.45); g.lineWidth = 2.8; g.beginPath(); g.moveTo(-12, -sm * 3); g.quadraticCurveTo(0, sm * 9, 12, -sm * 3); g.stroke(); }
    g.restore();
    if (c.glasses) { g.strokeStyle = "#20242c"; g.lineWidth = 2.6; rr(g, -30, -18, 25, 21, 7); g.stroke(); rr(g, 5, -18, 25, 21, 7); g.stroke(); }
  }
  g.fillStyle = hr; g.strokeStyle = shade(hr, -.3); g.lineWidth = 2;
  if (c.style === "curly") { for (let i = 0; i < 11; i++) { const a = Math.PI * (1.02 + i * .096); circle(g, Math.cos(a) * 44, Math.sin(a) * 46 - 8, 15); g.fill(); } }
  else if (c.style !== "bald") {
    g.beginPath(); g.moveTo(-48, 6); g.bezierCurveTo(-56, -82, 56, -82, 48, 6);
    if (back) g.bezierCurveTo(50, 40, -50, 40, -48, 6);
    else { g.bezierCurveTo(44, -22, 30, -36, 6, -38); g.bezierCurveTo(-10, -30, -36, -30, -44, -12); }
    g.closePath(); g.fill(); g.stroke();
    if (!back) { g.strokeStyle = rgba("#ffffff", .2); g.lineWidth = 5; g.beginPath(); g.arc(0, -4, 46, -2.6, -1.9); g.stroke(); }
    if (c.style === "bun" && !back) { circle(g, 0, -60, 17); g.fill(); g.stroke(); }
  }
}

// ---- body
const UL = 60, LL = 56, UA = 50, LA = 44;
function body(g, c, P, s, view) {
  const suit = !!s.suit, out = suit ? "#eceff3" : c.outfit, outLine = shade(out, suit ? -.32 : -.35), acc = c.accent;
  const back = shade(out, -.14), skin = c.skin, glove = suit ? "#d9dde3" : skin;
  const lw = suit ? 36 : 28, aw = suit ? 30 : 23, tw = suit ? 92 : 90;
  const hipY = 0, neckY = -118;
  const lean = P.lean;
  const pants = suit ? out : (c.pants || shade(out, -.32)), pantsB = suit ? back : shade(pants, -.14);
  const legs = [[P.legB, pantsB, -8], [P.legF, pants, 8]];
  const arms = [[P.armB, back, P.handB, -1], [P.armF, out, P.handF, 1]];
  const shoulder = [Math.sin(lean) * -neckY * .92, hipY + Math.cos(lean) * neckY * .92];
  const drawLeg = ([L, col, dx], dark) => {
    const [kx, ky] = seg(g, dx * .3, hipY, L[0], UL, lw, lw * .9, col, null);
    const [fx, fy] = seg(g, kx, ky, L[0] - L[1], LL, lw * .9, lw * .8, col, null);
    // boot
    g.fillStyle = suit ? shade("#cfd4db", dark ? -.15 : 0) : (dark ? "#1d2027" : "#2a2e37"); g.strokeStyle = "#111";
    g.save(); g.translate(fx, fy); g.rotate(-(L[0] - L[1]) * .6); rr(g, -lw * .45, -6, lw * 1.35, suit ? 22 : 17, 7); g.fill(); g.restore();
    if (suit) { g.strokeStyle = "rgba(90,98,110,.55)"; g.lineWidth = 2.2; for (const [jx, jy, ja] of [[kx, ky, L[0]], [kx + Math.sin(L[0] - L[1]) * 18, ky + Math.cos(L[0] - L[1]) * 18, L[0] - L[1]]]) { for (let r = -1; r <= 1; r++) { const cx2 = jx + Math.sin(ja) * r * 5, cy2 = jy + Math.cos(ja) * r * 5; g.beginPath(); g.moveTo(cx2 - Math.cos(ja) * lw * .45, cy2 + Math.sin(ja) * lw * .45); g.lineTo(cx2 + Math.cos(ja) * lw * .45, cy2 - Math.sin(ja) * lw * .45); g.stroke(); } } }
    if (suit && c.you) { g.strokeStyle = acc; g.lineWidth = 5; g.beginPath(); const a = L[0]; g.moveTo(dx * .3 + Math.sin(a) * 30 - Math.cos(a) * lw * .45, Math.cos(a) * 30 + Math.sin(a) * lw * .45); g.lineTo(dx * .3 + Math.sin(a) * 30 + Math.cos(a) * lw * .45, Math.cos(a) * 30 - Math.sin(a) * lw * .45); g.stroke(); }
  };
  const drawArm = ([Aa, col, hk, side]) => {
    const sx = shoulder[0] + side * (suit ? 6 : 14), sy = shoulder[1] + 10;
    const [ex, ey] = seg(g, sx, sy, Aa[0], UA, aw, aw * .9, col, null);
    const fa = Aa[0] + Aa[1];
    const [hx, hy] = seg(g, ex, ey, fa, LA, aw * .9, aw * .8, col, null);
    if (suit) { g.strokeStyle = "rgba(90,98,110,.55)"; g.lineWidth = 2; for (let r = -1; r <= 1; r++) { const cx2 = ex + Math.sin(fa) * r * 4, cy2 = ey + Math.cos(fa) * r * 4; g.beginPath(); g.moveTo(cx2 - Math.cos(fa) * aw * .45, cy2 + Math.sin(fa) * aw * .45); g.lineTo(cx2 + Math.cos(fa) * aw * .45, cy2 - Math.sin(fa) * aw * .45); g.stroke(); } }
    if (suit) { g.fillStyle = shade("#aab2bd", side < 0 ? -.15 : 0); g.save(); g.translate(hx, hy); g.rotate(-fa); rr(g, -aw * .48, -6, aw * .96, 12, 4); g.fill(); g.restore(); }
    hand(g, hx + Math.sin(fa) * 6, hy + Math.cos(fa) * 6, fa, suit ? 14 : 12, side < 0 ? shade(glove, -.12) : glove, hk, shade(glove, -.38));
    return [hx, hy, fa];
  };
  // backpack (suit)
  if (suit) { g.save(); g.translate(shoulder[0] * .5, -60); g.rotate(lean); g.fillStyle = "#c9ced6"; g.strokeStyle = "#7d8591"; g.lineWidth = 2; rr(g, -78, -62, 46, 112, 12); g.fill(); g.stroke(); g.fillStyle = "#9aa3af"; rr(g, -72, -40, 34, 8, 3); g.fill(); g.strokeStyle = "#8b93a0"; g.lineWidth = 6; g.beginPath(); g.moveTo(-40, -30); g.bezierCurveTo(-10, 20, 30, -10, 20, -40); g.stroke(); g.restore(); }
  drawArm(arms[0]);
  if (!P.sit) drawLeg(legs[0], true); else drawLeg(legs[0], true);
  // torso
  g.save(); g.rotate(lean);
  g.beginPath(); g.moveTo(-tw * .4, 8); g.bezierCurveTo(-tw * .44, -40, -tw * .6, -96, -tw * .46, -122); g.quadraticCurveTo(0, -138, tw * .48, -122);
  g.bezierCurveTo(tw * .62, -96, tw * .46, -40, tw * .42, 8); g.quadraticCurveTo(0, 18, -tw * .4, 8); g.closePath();
  g.fillStyle = out; g.fill(); g.strokeStyle = outLine; g.lineWidth = 2.2; g.stroke();
  if (suit) {
    g.fillStyle = "#c3c9d1"; rr(g, -tw * .24, -98, tw * .5, 34, 8); g.fill();
    g.fillStyle = "#3a4250"; rr(g, -tw * .18, -92, tw * .36, 20, 5); g.fill();
    for (let i = 0; i < 3; i++) { g.fillStyle = ["#ff4d4d", "#3fd17a", "#4db8ff"][i]; circle(g, -tw * .1 + i * 10, -82, 3); g.fill(); }
    if (c.you) { g.fillStyle = acc; g.fillRect(-tw * .44, -60, tw * .9, 9); }
  } else {
    g.strokeStyle = shade(out, -.3); g.lineWidth = 2; g.beginPath(); g.moveTo(8, -124); g.lineTo(6, 4); g.stroke();
    g.fillStyle = shade(out, -.18); rr(g, -tw * .42, -14, tw * .86, 12, 4); g.fill();
    g.fillStyle = acc; circle(g, -tw * .22, -96, 9); g.fill(); g.fillStyle = "#fff"; circle(g, -tw * .22, -96, 3.5); g.fill();
    g.fillStyle = shade(out, .1); g.beginPath(); g.moveTo(-18, -126); g.lineTo(6, -104); g.lineTo(24, -126); g.closePath(); g.fill();
    g.fillStyle = shade(skin, -.1); g.beginPath(); g.moveTo(-8, -126); g.lineTo(6, -110); g.lineTo(16, -126); g.closePath(); g.fill();
    g.fillStyle = rgba(acc, .9); g.fillRect(tw * .14, -78, 16, 5);
  }
  g.restore();
  drawLeg(legs[1], false);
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
  const hipAbove = P.sit ? 0 : Math.max(footY(P.legF), footY(P.legB));
  cg.save(); cg.translate(CW / 2, CH - 40 * sc - (P.sit ? 0 : 0)); cg.scale(sc * f, sc);
  cg.translate(0, -hipAbove + P.bob);
  if (o.view === "front" || o.view === "back") frontBody(cg, c, P, o, o.view === "back"); else body(cg, c, P, o, "34");
  cg.restore();
  // lighting: shading gradient + rim light
  const L = o.light || { a: -.6, col: "#ffffff", amt: .35, rim: "#ffe9c4", rimA: .8 };
  const lx = Math.cos(L.a ?? -.6) * f, ly = Math.sin(L.a ?? -.6);
  cg.globalCompositeOperation = "source-atop";
  const gr = cg.createLinearGradient(CW / 2 + lx * CW * .35, CH / 2 + ly * CH * .3, CW / 2 - lx * CW * .35, CH / 2 - ly * CH * .3);
  gr.addColorStop(0, rgba(L.hi || "#ffffff", .06)); gr.addColorStop(.55, "rgba(0,0,0,0)"); gr.addColorStop(1, rgba(L.shadow || "#0a1430", L.amt ?? .35));
  cg.fillStyle = gr; cg.fillRect(0, 0, CW, CH);
  if (L.tint) { cg.fillStyle = rgba(L.tint, L.tintA ?? .15); cg.fillRect(0, 0, CW, CH); }
  cg.globalCompositeOperation = "source-over";
  if ((L.rimA ?? .8) > 0) {
    const [rc, rg] = scratch("rim" + (o.slot || 0), CW, CH);
    rg.drawImage(cv, 0, 0); rg.globalCompositeOperation = "source-in"; rg.fillStyle = L.rim || "#ffe9c4"; rg.fillRect(0, 0, CW, CH);
    rg.globalCompositeOperation = "destination-out"; const w = 4.5 * sc + 1.5; rg.drawImage(cv, -lx * w, -ly * w);
    cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = L.rimA ?? .8; cg.drawImage(rc, 0, 0); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // cel shadow: crisp core-shadow band on the side away from the key light
  if ((L.cel ?? .32) > 0) {
    const [sc2, sg] = scratch("cel" + (o.slot || 0), CW, CH);
    sg.drawImage(cv, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = L.celCol || "#1a1f3a"; sg.fillRect(0, 0, CW, CH);
    sg.globalCompositeOperation = "destination-out"; const w2 = 13 * sc + 2; sg.drawImage(cv, lx * w2, ly * w2);
    cg.globalCompositeOperation = "source-atop"; cg.globalAlpha = L.cel ?? .32; cg.drawImage(sc2, 0, 0); cg.globalAlpha = 1; cg.globalCompositeOperation = "source-over";
  }
  // long cast shadow on the ground (o.cast = {len, a, dir})
  if (o.cast && !P.sit) {
    const [kc, kg] = scratch("cast" + (o.slot || 0), CW, CH); kg.drawImage(cv, 0, 0); kg.globalCompositeOperation = "source-in"; kg.fillStyle = "#000"; kg.fillRect(0, 0, CW, CH);
    g.save(); g.translate(o.x, o.y); g.transform(1, 0, (o.cast.dir || 1) * (o.cast.len || 3), -(o.cast.sq || .18), 0, 0);
    g.globalAlpha = o.cast.a ?? .45; g.filter = "blur(2px)"; g.drawImage(kc, -CW / 2, -(CH - 40 * sc)); g.restore();
  }
  // contact shadow + composite
  if (o.shadow !== false && !P.sit) { g.fillStyle = `rgba(0,0,0,${(o.shadowA ?? .35) * clamp(1 + P.bob / 120)})`; ell(g, o.x, o.y + 2, 62 * sc * clamp(1 + P.bob / 150, .4, 1), 10 * sc); g.fill(); }
  g.drawImage(cv, o.x - CW / 2, o.y - (CH - 40 * sc));
}

function frontBody(g, c, P, o, back) {
  const suit = !!o.suit, out = suit ? "#eceff3" : c.outfit, line = shade(out, -.35), skin = c.skin, glove = suit ? "#d9dde3" : skin;
  const lw = suit ? 36 : 28, aw = suit ? 30 : 23, tw = suit ? 104 : 86;
  // legs
  for (const sd of [-1, 1]) { const L = sd < 0 ? P.legB : P.legF; const [kx, ky] = seg(g, sd * 18, 0, sd * Math.abs(L[0]) * .25, UL, lw, lw * .9, suit ? out : shade(c.pants || shade(out, -.32), sd < 0 ? -.08 : 0), null); const [fx, fy] = seg(g, kx, ky, 0, LL, lw * .9, lw * .8, suit ? out : shade(c.pants || shade(out, -.32), sd < 0 ? -.08 : 0), null); g.fillStyle = suit ? "#cfd4db" : "#262a33"; rr(g, fx - lw * .55 + sd * 4, fy - 6, lw * 1.1, 17, 7); g.fill(); }
  if (suit && back) { g.fillStyle = "#c9ced6"; g.strokeStyle = "#7d8591"; rr(g, -50, -128, 100, 112, 14); g.fill(); g.stroke(); }
  // torso
  g.beginPath(); g.moveTo(-tw * .42, 6); g.bezierCurveTo(-tw * .5, -50, -tw * .56, -96, -tw * .46, -116); g.quadraticCurveTo(-tw * .4, -130, -tw * .2, -130); g.lineTo(tw * .2, -130); g.quadraticCurveTo(tw * .4, -130, tw * .46, -116);
  g.bezierCurveTo(tw * .56, -96, tw * .5, -50, tw * .42, 6); g.quadraticCurveTo(0, 14, -tw * .42, 6); g.closePath(); g.fillStyle = out; g.fill(); g.strokeStyle = line; g.lineWidth = 2.2; g.stroke();
  if (!back && !suit) { g.strokeStyle = shade(out, -.3); g.beginPath(); g.moveTo(0, -124); g.lineTo(0, 4); g.stroke(); g.fillStyle = c.accent; circle(g, -tw * .26, -96, 9); g.fill(); g.fillStyle = shade(out, -.18); rr(g, -tw * .42, -14, tw * .84, 12, 4); g.fill(); g.fillStyle = shade(skin, -.1); g.beginPath(); g.moveTo(-12, -126); g.lineTo(0, -110); g.lineTo(12, -126); g.fill(); }
  if (!back && suit) { g.fillStyle = "#c3c9d1"; rr(g, -30, -98, 60, 34, 8); g.fill(); if (c.you) { g.fillStyle = c.accent; g.fillRect(-tw * .45, -60, tw * .9, 9); } }
  // arms: angle = outward swing
  for (const sd of [-1, 1]) { const A2 = sd < 0 ? P.armB : P.armF; const a0 = sd * (Math.abs(A2[0]) * .5 + .08); const [ex, ey] = seg(g, sd * tw * .4, -112, a0, UA, aw, aw * .9, shade(out, -.05), null); const fa = a0 + sd * A2[1] * .6 * (A2[1] > 1 ? -1 : 1); const [hx, hy] = seg(g, ex, ey, fa, LA, aw * .9, aw * .8, shade(out, -.05), null); hand(g, hx, hy + 6, 0, suit ? 14 : 12, glove, "fist", shade(glove, -.38)); }
  g.save(); g.translate(0, -192); g.rotate(P.head * .5); g.scale(1.3, 1.3);
  if (suit) { if ((o.visor ?? 1) < 1) headFront(g, c, P, o, back); g.strokeStyle = "#e9edf2"; g.lineWidth = 9; circle(g, 0, -4, 66); g.stroke(); g.fillStyle = rgba("#bfe0ff", .08); circle(g, 0, -4, 64); g.fill();
    const v = o.visor ?? 1; if (v > 0 && !back) { g.save(); circle(g, 0, -4, 60); g.clip(); const gr = g.createLinearGradient(-50, -60, 50, 50); gr.addColorStop(0, "#ffe6a6"); gr.addColorStop(.4, "#d99a2b"); gr.addColorStop(1, "#2a1606"); g.globalAlpha = v; g.fillStyle = gr; g.fillRect(-60, -64, 120, 120 * v); g.restore(); }
    if (back) { g.fillStyle = "#e3e7ec"; circle(g, 0, -4, 60); g.fill(); } }
  else headFront(g, c, P, o, back);
  g.restore();
}

// office-style chair seen from the side; x,y = seat point
export function chair(g, x, y, sc = 1, face = 1, col = "#2b3346") {
  g.save(); g.translate(x, y); g.scale(sc * face, sc);
  g.fillStyle = "#151a24"; g.fillRect(-4, 10, 8, 70); rr(g, -46, 78, 92, 8, 4); g.fill();
  g.fillStyle = col; rr(g, -52, -4, 96, 20, 9); g.fill();
  g.fillStyle = shade(col, -.15); rr(g, -62, -110, 20, 116, 9); g.fill();
  g.fillStyle = shade(col, .18); rr(g, -52, -4, 96, 5, 3); g.fill();
  g.restore();
}
