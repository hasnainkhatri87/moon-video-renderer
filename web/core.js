// core: math, noise, easing, colour, canvases, and the 2.5D camera stage
export const W = 1920, H = 1080;
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const sstep = (a, b, x) => { const k = inv(a, b, x); return k * k * (3 - 2 * k); };
export const fract = x => x - Math.floor(x);
// global clock (seconds into the timeline), set by the engine each frame: lets shared art animate subtly (twinkle) without new params
export const CLOCK = { t: 0 };

// easing
export const E = {
  lin: k => k,
  in2: k => k * k, out2: k => 1 - (1 - k) * (1 - k),
  io2: k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2,
  io3: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  io5: k => k < .5 ? 16 * k ** 5 : 1 - Math.pow(-2 * k + 2, 5) / 2,
  out3: k => 1 - Math.pow(1 - k, 3), out5: k => 1 - Math.pow(1 - k, 5), in3: k => k * k * k,
  outBack: k => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  outElastic: k => k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * (TAU / 3)) + 1,
  sine: k => -(Math.cos(Math.PI * k) - 1) / 2,
};
// animate a value through time: tw(t, t0, t1, a, b, ease)
export const tw = (t, t0, t1, a = 0, b = 1, ease = E.io3) => lerp(a, b, ease(inv(t0, t1, t)));

// deterministic random
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const hash = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export const hash2 = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);

// smooth value noise
export function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; }
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}
export function fbm1(x, oct = 4) { let v = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise1(x * f + i * 17.3); f *= 2.03; a *= .5; } return v; }
export function fbm2(x, y, oct = 4) { let v = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise2(x * f + i * 7.1, y * f - i * 3.7); f *= 2.03; a *= .5; } return v; }

// colour
// parse "#rgb", "#rrggbb", "rgb(..)" or "rgba(..)" (memoised: called a lot by the shading code)
const RGBM = new Map();
export function rgb(c) {
  let v = RGBM.get(c); if (v) return v;
  if (c[0] === "#") { let h = c.slice(1); if (h.length === 3) h = h.replace(/./g, "$&$&"); const n = parseInt(h.slice(0, 6), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  else { const m = c.match(/[\d.]+/g) || [0, 0, 0]; v = [+m[0], +m[1], +m[2]]; }
  if (RGBM.size > 6000) RGBM.clear(); RGBM.set(c, v); return v;
}
const MIXM = new Map();
export function mix(c1, c2, k, a = 1) {
  const key = c1 + "|" + c2 + "|" + k + "|" + a; let v = MIXM.get(key); if (v) return v;
  const A = rgb(c1), B = rgb(c2);
  v = `rgba(${Math.round(lerp(A[0], B[0], k))},${Math.round(lerp(A[1], B[1], k))},${Math.round(lerp(A[2], B[2], k))},${a})`;
  if (MIXM.size > 8000) MIXM.clear(); MIXM.set(key, v); return v;
}
export function rgba(hex, a) { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; }
export function shade(hex, k) { return k >= 0 ? mix(hex, "#ffffff", k) : mix(hex, "#000000", -k); }

// canvases
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
const pool = {};
export function scratch(name, w = W, h = H) {
  let c = pool[name];
  if (!c || c.width !== w || c.height !== h) c = pool[name] = canvas(w, h);
  const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.filter = "none";
  g.clearRect(0, 0, w, h); return [c, g];
}
const cache = new Map();
// draw once, reuse every frame (static art)
export function cached(key, w, h, fn) {
  let c = cache.get(key);
  if (!c) { c = canvas(w, h); fn(c.getContext("2d"), w, h); cache.set(key, c); if (cache.size > 160) cache.delete(cache.keys().next().value); }
  return c;
}

// paths
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); }
export function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); }
export function poly(g, pts, close = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
// smooth closed/open curve through points
export function spline(g, pts, close = false, move = true) {
  const n = pts.length; if (n < 2) return;
  const P = i => close ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  if (move) g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (close) g.closePath();
}
// soft radial glow (additive)
export function glow(g, x, y, r, col, a = 1, comp = "lighter") {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(.25, rgba(col, a * .45)); gr.addColorStop(.6, rgba(col, a * .1)); gr.addColorStop(1, rgba(col, 0));
  const o = g.globalCompositeOperation; g.globalCompositeOperation = comp; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = o;
}
export function lgrad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr; }
export function rgrad(g, x, y, r0, r1, stops, x1 = x, y1 = y) { const gr = g.createRadialGradient(x, y, r0, x1, y1, r1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr; }

// grain/texture pattern tiles
export function noiseTile(key, size, fn) {
  return cached("tile:" + key, size, size, (g) => {
    const im = g.createImageData(size, size), d = im.data, R = rng(key.length * 991 + size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [r, gg, b, a] = fn(x, y, R); const i = (y * size + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a; }
    g.putImageData(im, 0, 0);
  });
}

// ---------------------------------------------------------------- the stage: camera + parallax layers
// cam: {x, y, z, r}: x/y = pan in px at the focal plane, z = zoom, r = roll (rad). Layer depth d: 1 = focal plane,
// d > 1 farther (moves less), d < 1 nearer (moves more). d = Infinity: fixed (sky).
export class Stage {
  constructor(g) { this.g = g; this.cam = { x: 0, y: 0, z: 1, r: 0 }; this.t = 0; this.p = 0; this.dur = 1; this.fx = {}; }
  // opt.soft (0..1 resolution factor, e.g. .45): cheap depth-of-field by down/up-sampling the layer (no filter).
  // this.dof: default soft factor applied to far, non-sky layers (2.05 < d < 6) when the engine enables it for a shot.
  layer(d, fn, opt = {}) {
    const g0 = this.g, c = this.cam;
    const f = d === Infinity ? 0 : 1 / d, k = 1 + (c.z - 1) * (d === Infinity ? .04 : f);
    const soft = opt.blur > .3 ? 0 : opt.soft ?? (this.dof && d > 2.05 && d < 6 ? this.dof : 0);
    let g = g0, cv = null;
    if (opt.blur > .3 || opt.alpha !== undefined && opt.alpha < 1 || opt.comp || soft) {
      [cv, g] = scratch("layer" + (opt.slot || 0)); this.g = g;
    }
    g.save();
    g.translate(W / 2, H / 2); g.rotate(c.r * (d === Infinity ? .3 : 1)); g.scale(k, k); g.translate(-W / 2 - c.x * f, -H / 2 - c.y * f);
    fn(g);
    g.restore();
    if (cv) {
      this.g = g0;
      let img = cv;
      if (soft) { const sw = Math.round(W * soft), shh = Math.round(H * soft), [dc, dg] = scratch("dof", sw, shh); dg.imageSmoothingQuality = "medium"; dg.drawImage(cv, 0, 0, sw, shh); img = dc; }
      g0.save();
      if (opt.blur > .3) g0.filter = `blur(${opt.blur.toFixed(1)}px)`;
      g0.globalAlpha = opt.alpha ?? 1; if (opt.comp) g0.globalCompositeOperation = opt.comp;
      if (soft) { g0.imageSmoothingQuality = "medium"; g0.drawImage(img, 0, 0, W, H); } else g0.drawImage(img, 0, 0); g0.restore();
    }
  }
  // screen-space drawing (HUD, cards): no camera
  screen(fn) { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); fn(g); g.restore(); }
}

// camera moves, evaluated at progress p (0..1) with easing; m = preset name or object {from, to}
export const CAMS = {
  static: [{ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 1 }],
  push: [{ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 1.12 }],
  pushBig: [{ x: 0, y: 0, z: 1 }, { x: 0, y: -20, z: 1.3 }],
  pull: [{ x: 0, y: 0, z: 1.14 }, { x: 0, y: 0, z: 1 }],
  panR: [{ x: -120, y: 0, z: 1.06 }, { x: 120, y: 0, z: 1.06 }],
  panL: [{ x: 120, y: 0, z: 1.06 }, { x: -120, y: 0, z: 1.06 }],
  rise: [{ x: 0, y: 90, z: 1.06 }, { x: 0, y: -60, z: 1.06 }],
  sink: [{ x: 0, y: -60, z: 1.06 }, { x: 0, y: 80, z: 1.06 }],
  driftR: [{ x: -50, y: 10, z: 1.04 }, { x: 50, y: -10, z: 1.09 }],
  driftL: [{ x: 50, y: -10, z: 1.04 }, { x: -50, y: 10, z: 1.09 }],
};
export function camAt(m, p, ease = E.io2) {
  const [a, b] = typeof m === "string" ? (CAMS[m] || CAMS.static) : [m.from, m.to];
  const k = ease(p);
  return { x: lerp(a.x || 0, b.x || 0, k), y: lerp(a.y || 0, b.y || 0, k), z: lerp(a.z || 1, b.z || 1, k), r: lerp(a.r || 0, b.r || 0, k) };
}
// handheld / shake noise
export function shake(t, amp, freq = 1, seed = 0) {
  return { x: fbm1(t * freq + seed) * amp, y: fbm1(t * freq + seed + 50) * amp, r: fbm1(t * freq * .7 + seed + 99) * amp * .0009 };
}
