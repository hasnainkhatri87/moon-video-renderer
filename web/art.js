// environment kit: sky, stars, sun, lunar terrain, base, dust, typography
import { W, H, TAU, clamp, lerp, rng, fbm1, noise1, fbm2, rgba, mix, shade, cached, circle, ell, rr, poly, spline, glow, lgrad, rgrad, E, tw, inv, sstep } from "./core.js";

export const PAL = {
  space: "#03050b", navy: "#0a1222", sun: "#fff1d6", warm: "#ffcf8a", earth: "#4da3ff",
  rego: "#8d8a86", regoHi: "#d9d2c6", regoLo: "#2c2a2c", red: "#e0412f", gold: "#ffcf5a", cyan: "#7fd8ff",
};

// ---------- sky
export function starfield(g, seed = 1, n = 1400, w = W * 1.6, h = H * 1.6, bright = 1) {
  const c = cached("stars" + seed + n + bright, w, h, (s) => {
    const R = rng(seed);
    s.fillStyle = "#000"; s.globalAlpha = 0; s.fillRect(0, 0, w, h); s.globalAlpha = 1;
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, m = Math.pow(R(), 6), r = .5 + m * 2.2, a = (.25 + R() * .6) * bright;
      const tint = R(); s.fillStyle = tint < .15 ? `rgba(170,200,255,${a})` : tint > .9 ? `rgba(255,220,180,${a})` : `rgba(255,255,255,${a})`;
      circle(s, x, y, r); s.fill();
      if (m > .5) { glow(s, x, y, r * 7, "#bcd4ff", .25 * bright, "lighter"); }
    }
    // faint milky way band
    for (let i = 0; i < 2600; i++) { const u = R(), v = (R() + R() + R() - 1.5) * .18; const x = u * w, y = h * (.25 + u * .45) + v * h;
      s.fillStyle = `rgba(200,210,255,${.08 + R() * .15})`; s.fillRect(x, y, 1.1, 1.1); }
  });
  g.drawImage(c, (W - w) / 2, (H - h) / 2);
}
export function spaceBg(g, col = PAL.space) { g.fillStyle = col; g.fillRect(-W, -H, W * 3, H * 3); }
export function sunDisc(g, x, y, r = 26, a = 1) {
  glow(g, x, y, r * 16, "#ffd9a0", .22 * a); glow(g, x, y, r * 5, "#fff0d0", .55 * a); circle(g, x, y, r); g.fillStyle = `rgba(255,252,240,${a})`; g.fill();
  // anamorphic streak
  const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter";
  const gr = g.createLinearGradient(x - r * 40, y, x + r * 40, y); gr.addColorStop(0, "rgba(120,170,255,0)"); gr.addColorStop(.5, `rgba(200,225,255,${.5 * a})`); gr.addColorStop(1, "rgba(120,170,255,0)");
  g.fillStyle = gr; g.fillRect(x - r * 40, y - 2.5, r * 80, 5); g.globalCompositeOperation = o;
}

// ---------- lunar terrain: a ridge line with lit face toward the sun (sunX = direction, -1 left .. 1 right)
export function ridge(seed, y0, amp, rough = 1, w = W * 1.8) {
  const pts = [], n = 90;
  for (let i = 0; i <= n; i++) { const x = -w / 2 + W / 2 + i / n * w; pts.push([x, y0 - (fbm1(i / n * 4 * rough + seed * 13.1) * .9 + .3) * amp - Math.abs(fbm1(i / n * 13 + seed)) * amp * .12]); }
  return pts;
}
export function terrainLayer(g, key, o) {
  // o: {seed, y, amp, col, hi, lo, sun (x dir), w, h, craters, rough, lit}
  const w = o.w || W * 1.8, h = o.h || H * 1.2;
  const c = cached("terr:" + key, w, h, (s) => {
    const off = (w - W) / 2;
    const pts = ridge(o.seed, o.y, o.amp, o.rough || 1, w).map(([x, y]) => [x + off, y]);
    s.beginPath(); spline(s, pts); s.lineTo(w, h); s.lineTo(0, h); s.closePath();
    s.fillStyle = lgrad(s, 0, o.y - o.amp, 0, h, [[0, o.hi], [.18, o.col], [1, o.lo]]); s.fill();
    s.save(); s.clip();
    const R = rng(o.seed * 77 + 5);
    // grazing sun: lighter toward the sun side, darker away; soft dark trough under each crest
    s.fillStyle = lgrad(s, 0, 0, w, 0, (o.sun || -1) < 0 ? [[0, rgba(o.light || "#fff3df", .16 * (o.lit ?? 1))], [.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.28)"]] : [[0, "rgba(0,0,0,.28)"], [.5, "rgba(0,0,0,0)"], [1, rgba(o.light || "#fff3df", .16 * (o.lit ?? 1))]]);
    s.fillRect(0, 0, w, h);
    // soft albedo blotches (no hard bands)
    for (let k = 0; k < 26; k++) { const bx = R() * w, by = o.y + R() * (h - o.y), br = 80 + R() * 260; const gr = s.createRadialGradient(bx, by, 0, bx, by, br);
      gr.addColorStop(0, R() < .5 ? "rgba(0,0,0,.13)" : rgba(o.hi, .07)); gr.addColorStop(1, "rgba(0,0,0,0)"); s.save(); s.translate(bx, by); s.scale(1, .35); s.translate(-bx, -by); s.fillStyle = gr; s.fillRect(bx - br, by - br, br * 2, br * 2); s.restore(); }
    // boulders with long shadows thrown away from the low sun
    for (let k = 0; k < (o.rocks ?? 18); k++) { const bx = R() * w, by = o.y + 20 + Math.pow(R(), .8) * (h - o.y - 20), sc = .3 + (by - o.y) / (h - o.y), r = (3 + Math.pow(R(), 3) * 26) * sc * (o.cscale || 1), sd = o.sun || -1;
      s.fillStyle = "rgba(10,10,12,.55)"; s.beginPath(); s.moveTo(bx - r * .9, by); s.lineTo(bx - sd * r * 9, by + r * .15); s.lineTo(bx - sd * r * 9, by + r * .45); s.lineTo(bx + r * .9, by + r * .3); s.closePath(); s.fill();
      s.fillStyle = o.lo; s.beginPath(); s.ellipse(bx, by - r * .35, r, r * .7, 0, 0, TAU); s.fill();
      s.fillStyle = rgba(o.hi, .85); s.beginPath(); s.ellipse(bx + sd * r * .3, by - r * .5, r * .55, r * .45, 0, 0, TAU); s.fill(); }
    // craters (ellipses squashed by perspective), long shadow on the side away from the sun
    for (let i = 0; i < (o.craters ?? 14); i++) {
      const cx = R() * w, cy = o.y + 30 + Math.pow(R(), .7) * (h - o.y - 40), sc = .3 + (cy - o.y) / (h - o.y), r = (8 + Math.pow(R(), 2) * 70) * sc * (o.cscale || 1);
      const sd = o.sun || -1;
      s.fillStyle = rgba(o.lo, .85); ell(s, cx, cy, r, r * .32); s.fill();
      s.fillStyle = rgba(o.hi, .55); s.beginPath(); s.ellipse(cx, cy, r, r * .32, 0, sd < 0 ? 0 : Math.PI, sd < 0 ? Math.PI : TAU); s.ellipse(cx - sd * r * .25, cy - r * .02, r * .8, r * .25, 0, sd < 0 ? Math.PI : 0, sd < 0 ? 0 : Math.PI, true); s.fill();
      s.strokeStyle = rgba(o.hi, .35); s.lineWidth = 1.5; s.beginPath(); s.ellipse(cx, cy - r * .02, r * 1.05, r * .35, 0, Math.PI * (sd < 0 ? 1.05 : 1.95), Math.PI * (sd < 0 ? 1.95 : 1.05), sd > 0); s.stroke();
    }
    // regolith speckle
    for (let i = 0; i < (w * h) / 900; i++) { const x = R() * w, y = o.y - o.amp + R() * (h - o.y + o.amp); const d = R(); s.fillStyle = d < .5 ? rgba(o.hi, .12) : rgba(o.lo, .22); s.fillRect(x, y, 1 + R() * 2, 1 + R() * 1.4); }
    s.restore();
    // rim light along ridge crest
    s.beginPath(); spline(s, pts); s.strokeStyle = rgba(o.light || "#fff3df", .5 * (o.lit ?? 1)); s.lineWidth = 2; s.stroke();
  });
  g.drawImage(c, (W - w) / 2, 0);
  return c;
}
// ground y of a ridge at screen x (for placing things on it)
export function ridgeY(seed, y0, amp, x, rough = 1, w = W * 1.8) {
  const n = 90, i = (x - (W / 2 - w / 2)) / w * n, i0 = Math.floor(i), k = i - i0;
  const f = j => y0 - (fbm1(j / n * 4 * rough + seed * 13.1) * .9 + .3) * amp - Math.abs(fbm1(j / n * 13 + seed)) * amp * .12;
  return lerp(f(i0), f(i0 + 1), k);
}

// ---------- the base: half-buried modules under regolith berms, solar masts, dish, lights
export function baseModules(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const t = o.t || 0, win = o.win ?? 1;
  // solar masts (tall vertical arrays, tracking the low sun)
  for (const [mx, mh] of [[-520, 420], [560, 470], [-760, 330]]) {
    g.fillStyle = "#6f747d"; g.fillRect(mx - 4, -mh, 8, mh);
    const tilt = Math.sin(t * .02 + mx) * .1;
    g.save(); g.translate(mx, -mh + 40); g.scale(Math.cos(tilt + .35), 1);
    for (let k = 0; k < 6; k++) { g.fillStyle = lgrad(g, 0, k * 52, 0, k * 52 + 48, [[0, "#3c5a8a"], [1, "#1b2b48"]]); g.fillRect(-46, k * 54, 92, 48); g.strokeStyle = "#8aa6d6"; g.lineWidth = 1; g.strokeRect(-46, k * 54, 92, 48); g.fillStyle = "rgba(255,240,210,.35)"; g.fillRect(-46, k * 54, 6, 48); }
    g.restore();
    g.fillStyle = "#ff3b30"; circle(g, mx, -mh - 6, 4); g.fill(); if (fract2(t * .5 + mx) < .5) glow(g, mx, -mh - 6, 26, "#ff3b30", .6);
  }
  // berms over modules
  const mods = [[-300, 230], [-40, 260], [230, 220], [450, 170]];
  for (const [mx, mw] of mods) {
    g.beginPath(); g.moveTo(mx - mw * .75, 4); g.bezierCurveTo(mx - mw * .55, -96, mx + mw * .55, -100, mx + mw * .75, 4); g.closePath();
    g.fillStyle = lgrad(g, mx - mw, -100, mx + mw, 0, [[0, "#d8d0c3"], [.45, "#9a958d"], [1, "#3a383b"]]); g.fill();
    // bag texture
    g.strokeStyle = "rgba(40,36,34,.25)"; g.lineWidth = 1.5;
    for (let r = 0; r < 4; r++) { g.beginPath(); for (let i = -4; i <= 4; i++) { const xx = mx + i * mw * .16 + (r % 2) * mw * .08, yy = -16 - r * 20 + Math.abs(i) * 4 * (r + 1) * .5; g.moveTo(xx - mw * .07, yy); g.quadraticCurveTo(xx, yy - 6, xx + mw * .07, yy); } g.stroke(); }
  }
  // tunnels between modules
  g.fillStyle = "#77736d"; for (let i = 0; i < mods.length - 1; i++) { rr(g, mods[i][0] + 40, -40, mods[i + 1][0] - mods[i][0] - 80, 40, 14); g.fill(); }
  // hatch + airlock lights + windows
  for (const [mx, mw] of mods) {
    g.fillStyle = "#e9e6df"; rr(g, mx - 26, -58, 52, 58, 10); g.fill(); g.fillStyle = "#2b2f38"; rr(g, mx - 16, -48, 32, 48, 7); g.fill();
    g.fillStyle = `rgba(255,190,110,${.85 * win})`; rr(g, mx - 10, -42, 20, 14, 4); g.fill(); glow(g, mx, -35, 70, "#ffb15c", .5 * win);
  }
  // greenhouse glow on last module
  glow(g, 450, -40, 220, "#ff5fd2", .35 * win); g.fillStyle = `rgba(255,120,220,${.9 * win})`; rr(g, 420, -78, 60, 14, 6); g.fill();
  // comm dish
  g.save(); g.translate(-120, -150); g.fillStyle = "#5b6068"; g.fillRect(-4, 0, 8, 90); g.rotate(-.5); g.fillStyle = "#e8e6e1"; ell(g, 0, 0, 46, 22); g.fill(); g.fillStyle = "#9c9890"; ell(g, 4, 2, 36, 15); g.fill(); g.restore();
  g.restore();
}
function fract2(x) { return x - Math.floor(x); }

export function rover(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s * (o.face || 1), s);
  const t = o.t || 0;
  g.fillStyle = "#2a2c31"; for (const wx of [-70, 0, 70]) { circle(g, wx, -24, 24); g.fill(); g.fillStyle = "#4a4e57"; circle(g, wx, -24, 11); g.fill(); g.fillStyle = "#2a2c31"; }
  g.fillStyle = "#e8e5df"; rr(g, -100, -96, 200, 58, 12); g.fill(); g.fillStyle = "#c7c3bb"; g.fillRect(-100, -50, 200, 10);
  g.fillStyle = "#1e2a3a"; rr(g, 40, -88, 50, 28, 8); g.fill(); g.fillStyle = "rgba(150,200,255,.4)"; rr(g, 44, -86, 20, 10, 4); g.fill();
  g.fillStyle = PAL.red; g.fillRect(-100, -70, 200, 6);
  if (o.lights !== false) { glow(g, 104, -66, 60, "#fff6dc", .9); const o2 = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; const gr = g.createLinearGradient(104, -66, 600, -20); gr.addColorStop(0, "rgba(255,246,220,.35)"); gr.addColorStop(1, "rgba(255,246,220,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(104, -72); g.lineTo(640, -150); g.lineTo(640, 40); g.closePath(); g.fill(); g.globalCompositeOperation = o2; }
  if (o.bucket) { g.fillStyle = "#8d8a86"; rr(g, -150, -70, 60, 40, 6); g.fill(); g.fillStyle = "#cfc7b8"; ell(g, -120, -70, 30, 8); g.fill(); }
  g.restore();
}

// ---------- lunar dust: ballistic particles (no air: perfect arcs, no billowing)
export function dustBurst(g, x, y, t, seed = 1, n = 60, spread = 1, col = "#d8cfc0") {
  if (t < 0) return; const R = rng(seed), gm = 1.62 * 90;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (R() - .5) * 2.4 * spread, v = 60 + R() * 220, vx = Math.cos(a) * v, vy = Math.sin(a) * v;
    const tt = t * (.8 + R() * .4), px = x + vx * tt, py = y + vy * tt + .5 * gm * tt * tt;
    if (py > y + 4) continue;
    g.fillStyle = rgba(col, .75 * clamp(1 - tt / 3)); g.fillRect(px, py, 2.2, 2.2);
  }
}

// ---------- typography
export const F = { display: "'Bahnschrift', 'Segoe UI', sans-serif", serif: "Georgia, 'Cambria', serif", mono: "Consolas, monospace" };
export function text(g, s, x, y, o = {}) {
  g.save(); g.font = `${o.w || 700} ${o.size || 48}px ${o.font || F.display}`; g.textAlign = o.align || "center"; g.textBaseline = o.base || "middle";
  if (o.track) g.letterSpacing = o.track + "px";
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.glowR || 24; }
  g.fillStyle = o.col || "#fff"; g.globalAlpha = o.a ?? 1; g.fillText(s, x, y); g.restore();
}
// premium chapter/year card: big number reveal with a thin rule and subtitle
export function chapterCard(g, t, dur, big, sub, o = {}) {
  const a = sstep(0, .6, t) * (1 - sstep(dur - .5, dur, t));
  g.save(); g.globalAlpha = a;
  const k = E.out5(inv(0, 1.4, t));
  text(g, sub, W / 2, H / 2 - 120, { size: 30, w: 400, track: 14 * k + 4, col: "rgba(255,255,255,.75)" });
  g.strokeStyle = rgba(o.accent || PAL.gold, .9); g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 220 * k, H / 2 - 84); g.lineTo(W / 2 + 220 * k, H / 2 - 84); g.stroke();
  text(g, big, W / 2, H / 2 + 20, { size: 168, w: 700, track: 6 + 10 * (1 - k), col: "#fff", glow: rgba(o.accent || PAL.gold, .35), glowR: 40 });
  g.restore();
}

// ---------- interiors
// module interior: curved wall panels, ceiling light strip, floor, porthole. o = {warm, win:{x,y,r}, t, planets, drawPlanet}
export function moduleInterior(g, o = {}) {
  const t = o.t || 0, warm = o.warm || "#ffb867", cool = o.cool || "#7fb8ff";
  g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#141a26"], [.55, "#1d2433"], [1, "#0c1018"]]); g.fillRect(-W * .5, -H * .5, W * 2, H * 2);
  const k = cached("modwall:" + (o.key || "a"), W * 1.5, H * 1.2, (s, w, h) => {
    const R = rng(11);
    // curved ribs + panels
    for (let i = 0; i < 12; i++) { const x = i * w / 11;
      s.fillStyle = lgrad(s, x - 60, 0, x + 60, 0, [[0, "rgba(255,255,255,.02)"], [.5, "rgba(255,255,255,.07)"], [1, "rgba(0,0,0,.25)"]]); s.fillRect(x - 60, 0, 120, h);
      s.fillStyle = "rgba(0,0,0,.35)"; s.fillRect(x + 56, 0, 6, h); }
    for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { const x = i * w / 11 + 70, y = 130 + j * 230, pw = w / 11 - 26, ph = 200;
      s.fillStyle = j === 1 ? "#232c3d" : "#1e2636"; rr(s, x, y, pw, ph, 12); s.fill(); s.strokeStyle = "rgba(150,175,215,.18)"; s.lineWidth = 2; s.stroke();
      for (const [sx, sy] of [[10, 10], [pw - 10, 10], [10, ph - 10], [pw - 10, ph - 10]]) { s.fillStyle = "rgba(200,215,240,.25)"; circle(s, x + sx, y + sy, 2.5); s.fill(); }
      if (R() < .35) { s.fillStyle = ["#e0412f", "#ffcf5a", "#2fb3a8", "#7fb8ff"][Math.floor(R() * 4)]; s.globalAlpha = .7; s.fillRect(x + 14, y + 16, 26, 6); s.globalAlpha = 1; }
      if (R() < .3) { for (let v = 0; v < 6; v++) { s.fillStyle = "rgba(0,0,0,.35)"; rr(s, x + 20, y + 60 + v * 18, pw - 40, 8, 4); s.fill(); } } }
    // cables + handrail
    s.strokeStyle = "#0e131d"; s.lineWidth = 7; for (let c = 0; c < 3; c++) { s.beginPath(); s.moveTo(0, 96 + c * 12); for (let x = 0; x <= w; x += 160) s.quadraticCurveTo(x + 80, 120 + c * 12 + (c % 2) * 14, x + 160, 96 + c * 12); s.stroke(); }
    s.strokeStyle = "#8d97a8"; s.lineWidth = 9; s.beginPath(); s.moveTo(0, h * .62); s.lineTo(w, h * .62); s.stroke(); s.strokeStyle = "rgba(255,255,255,.25)"; s.lineWidth = 2; s.beginPath(); s.moveTo(0, h * .62 - 3); s.lineTo(w, h * .62 - 3); s.stroke();
  });
  g.drawImage(k, -W * .25, -H * .1);
  // ceiling light strip
  g.fillStyle = "#fff4e2"; rr(g, -W * .2, 18, W * 1.4, 12, 6); g.fill();
  glow(g, W * .5, 30, W * .7, warm, .25);
  // porthole window with space + Earth
  if (o.win) { const { x, y, r } = o.win;
    g.save(); circle(g, x, y, r); g.clip(); g.fillStyle = "#02040a"; g.fillRect(x - r, y - r, r * 2, r * 2);
    const R = rng(5); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${R() * .8})`; g.fillRect(x - r + R() * r * 2, y - r + R() * r * 2, 1.6, 1.6); }
    if (o.planets) o.drawPlanet(g, o.planets, x + r * .25, y - r * .1, r * .42, { rot: 3.4 + t * .02, tilt: .35, sun: [-.9, .1, .45], cloudRot: t * .01 });
    g.fillStyle = "rgba(160,200,255,.07)"; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
    g.lineWidth = 26; g.strokeStyle = "#9aa3b2"; circle(g, x, y, r + 12); g.stroke(); g.lineWidth = 5; g.strokeStyle = "#5b6475"; circle(g, x, y, r + 24); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 4, 3.6, 4.6); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillStyle = "#c9d0db"; circle(g, x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18), 3.5); g.fill(); }
    glow(g, x, y, r * 2.2, cool, .12); }
  // floor
  g.fillStyle = lgrad(g, 0, H * .8, 0, H, [[0, "#1a2030"], [1, "#0a0d14"]]); g.fillRect(-W * .5, H * .8, W * 2, H * .5);
  g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 2; for (let i = -10; i < 30; i++) { g.beginPath(); g.moveTo(i * 90, H * .8); g.lineTo(i * 140 - 500, H * 1.1); g.stroke(); }
  // blinking status LEDs
  for (let i = 0; i < 14; i++) { const x = 120 + i * 140, on = Math.sin(t * (1.3 + i * .37) + i) > .2; g.fillStyle = on ? ["#3fd17a", "#ffcf5a", "#4db8ff"][i % 3] : "#20262f"; circle(g, x, H * .3 + (i % 3) * 230, 3.5); g.fill(); if (on) glow(g, x, H * .3 + (i % 3) * 230, 16, ["#3fd17a", "#ffcf5a", "#4db8ff"][i % 3], .5); }
}
// volumetric light cone from (x,y) downward, with drifting dust motes
export function lightCone(g, x, y, w0, w1, h, col, a = .18, t = 0, motes = 40) {
  const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter";
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - w0 / 2, y); g.lineTo(x + w0 / 2, y); g.lineTo(x + w1 / 2, y + h); g.lineTo(x - w1 / 2, y + h); g.closePath(); g.fill();
  const R = rng(Math.round(x));
  for (let i = 0; i < motes; i++) { const k = R(), yy = y + fract3(R() + t * (.01 + R() * .02)) * h, spread = lerp(w0, w1, (yy - y) / h) / 2, xx = x + (R() * 2 - 1) * spread * .9 + Math.sin(t * .5 + i) * 6;
    g.fillStyle = rgba(col, .5 * k * (1 - (yy - y) / h)); circle(g, xx, yy, .8 + k * 1.6); g.fill(); }
  g.globalCompositeOperation = o;
}
function fract3(x) { return x - Math.floor(x); }
export function table(g, x, y, w, col = "#3a4356") {
  g.fillStyle = "rgba(0,0,0,.35)"; ell(g, x, y + 150, w * .55, 18); g.fill();
  g.fillStyle = shade(col, -.3); g.fillRect(x - w * .42, y + 20, 16, 130); g.fillRect(x + w * .42 - 16, y + 20, 16, 130);
  g.fillStyle = col; rr(g, x - w / 2, y, w, 26, 8); g.fill(); g.fillStyle = shade(col, .25); rr(g, x - w / 2, y, w, 7, 4); g.fill();
}
export function mug(g, x, y, s = 1, col = "#e9e4da", steam = 0, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = col; rr(g, -14, -30, 28, 30, 5); g.fill(); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(15, -15, 8, -1.2, 1.2); g.stroke();
  g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(4, -30, 10, 30);
  if (steam) for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,255,${.18 * steam})`; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 10; k++) { const yy = -36 - k * 7, xx = Math.sin(k * .7 + t * 2 + i * 2) * 5 + (i - 1) * 7; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
  g.restore();
}
export function tray(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#cfd6df"; rr(g, -50, -10, 100, 12, 4); g.fill(); g.fillStyle = "#7aa35a"; ell(g, -20, -14, 16, 7); g.fill(); g.fillStyle = "#d9a441"; ell(g, 18, -14, 18, 7); g.fill(); g.restore(); }
export function plant(g, x, y, s = 1, grow = 1, col = "#5fbf5a", t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "#e9edf2"; rr(g, -28, -6, 56, 34, 6); g.fill();
  const n = Math.round(4 + grow * 7);
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.2 + Math.sin(t * .8 + i) * .04, l = (30 + (i % 3) * 14) * grow;
    g.fillStyle = shade(col, (i % 3 - 1) * .12); g.save(); g.translate(0, -4); g.rotate(a + Math.PI / 2); ell(g, 0, -l / 2, l * .22, l / 2); g.fill(); g.restore(); }
  g.restore();
}
// HUD label with leader line
export function callout(g, x, y, x2, y2, label, value, a = 1, col = "#ffcf5a") {
  g.save(); g.globalAlpha = a;
  g.strokeStyle = rgba(col, .9); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.lineTo(x2 + 120 * Math.sign(x2 - x || 1), y2); g.stroke();
  circle(g, x, y, 6); g.fillStyle = col; g.fill(); glow(g, x, y, 30, col, .5);
  const ax = x2 + 130 * Math.sign(x2 - x || 1), al = x2 > x ? "left" : "right";
  text(g, label, ax, y2 - 18, { size: 22, w: 400, track: 4, align: al, col: "rgba(255,255,255,.75)" });
  text(g, value, ax, y2 + 18, { size: 40, w: 700, align: al, col: "#fff" });
  g.restore();
}
