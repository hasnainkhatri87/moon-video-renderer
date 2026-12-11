// environment kit: sky, stars, sun, lunar terrain, base, dust, typography
import { W, H, TAU, clamp, lerp, rng, fbm1, noise1, fbm2, rgba, mix, shade, cached, circle, ell, rr, poly, spline, glow, lgrad, rgrad, E, tw, inv, sstep, CLOCK, hash, canvas } from "./core.js";

export const PAL = {
  space: "#03050b", navy: "#0a1222", sun: "#fff1d6", warm: "#ffcf8a", earth: "#4da3ff",
  rego: "#8d8a86", regoHi: "#d9d2c6", regoLo: "#2c2a2c", red: "#e0412f", gold: "#ffcf5a", cyan: "#7fd8ff",
};

// ---------- shared textures (built once)
// fine speckle tile: light + dark grains, used as a low-alpha pattern to give flat fills a tooth
const TEX = {};
export function speckle(n = 128, amt = 40, seed = 3) {
  const k = n + ":" + amt + ":" + seed; if (TEX[k]) return TEX[k];
  const c = canvas(n, n), g = c.getContext("2d"), im = g.createImageData(n, n), d = im.data, R = rng(seed);
  for (let i = 0; i < n * n; i++) { const v = R() > .5 ? 255 : 0; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = Math.round(Math.pow(R(), 2.5) * amt); }
  g.putImageData(im, 0, 0); return TEX[k] = c;
}
// low-frequency mottling: tiny value-noise canvas, meant to be drawn stretched (smooth upscale = soft blotches)
export function mottle(w = 96, h = 54, seed = 1) {
  const k = "m" + w + ":" + h + ":" + seed; if (TEX[k]) return TEX[k];
  const c = canvas(w, h), g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm2(x / 9 + seed * 3.1, y / 9 - seed, 4), i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v > 0 ? 255 : 0; d[i + 3] = Math.round(Math.min(1, Math.abs(v) * 1.6) * 255); }
  g.putImageData(im, 0, 0); return TEX[k] = c;
}
export function texturize(g, x, y, w, h, a = 1, seed = 3) {
  g.save(); g.globalAlpha *= a; g.fillStyle = g.createPattern(speckle(128, 40, seed), "repeat"); g.fillRect(x, y, w, h); g.restore();
}
// soft star sprite (cached) for twinkles and bright stars
function starSprite(col) {
  return cached("starspr" + col, 64, 64, (s) => { const gr = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.08, rgba(col, .9)); gr.addColorStop(.25, rgba(col, .22)); gr.addColorStop(1, rgba(col, 0)); s.fillStyle = gr; s.fillRect(0, 0, 64, 64);
    s.globalCompositeOperation = "lighter"; const l = s.createLinearGradient(0, 32, 64, 32); l.addColorStop(0, rgba(col, 0)); l.addColorStop(.5, rgba(col, .5)); l.addColorStop(1, rgba(col, 0));
    s.fillStyle = l; s.fillRect(0, 31.4, 64, 1.2); s.save(); s.translate(32, 32); s.rotate(Math.PI / 2); s.translate(-32, -32); s.fillRect(0, 31.4, 64, 1.2); s.restore(); });
}
// ---------- sky
const STAR_COLS = ["#9bb0ff", "#c4d2ff", "#f2f4ff", "#fff4e8", "#ffe2bd", "#ffc78f"];
export function starfield(g, seed = 1, n = 1400, w = W * 1.6, h = H * 1.6, bright = 1) {
  const c = cached("stars" + seed + n + bright, w, h, (s) => {
    const R = rng(seed), tw = [];
    // faint milky band: dust clouds first, then the unresolved star haze
    for (let i = 0; i < 26; i++) { const u = R(), x = u * w, y = h * (.25 + u * .45) + (R() - .5) * h * .12, r = 90 + R() * 220;
      const gr = s.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${R() < .5 ? "150,170,230" : "200,180,220"},${.025 * bright})`); gr.addColorStop(1, "rgba(0,0,0,0)");
      s.save(); s.translate(x, y); s.scale(1.8, .7); s.translate(-x, -y); s.fillStyle = gr; s.fillRect(x - r, y - r, r * 2, r * 2); s.restore(); }
    for (let i = 0; i < 2600; i++) { const u = R(), v = (R() + R() + R() - 1.5) * .18; const x = u * w, y = h * (.25 + u * .45) + v * h;
      s.fillStyle = `rgba(200,210,255,${.06 + R() * .13})`; s.fillRect(x, y, 1.1, 1.1); }
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, m = Math.pow(R(), 6), r = .45 + m * 2.1, a = (.22 + R() * .62) * bright, col = STAR_COLS[Math.floor(Math.pow(R(), .8) * STAR_COLS.length)];
      s.fillStyle = rgba(col, a); circle(s, x, y, r); s.fill();
      if (m > .35) { s.globalCompositeOperation = "lighter"; const k = (m - .35) / .65, sz = 10 + k * 40; s.globalAlpha = Math.min(1, a * (.35 + k * .6)); s.drawImage(starSprite(col), x - sz / 2, y - sz / 2, sz, sz); s.globalAlpha = 1; s.globalCompositeOperation = "source-over"; }
      if (m > .2 && tw.length < 46) tw.push([x, y, col, .3 + m, R() * TAU, 1.2 + R() * 2.5]);
    }
    s.canvas.tw = tw;
  });
  const ox = (W - w) / 2, oy = (H - h) / 2;
  g.drawImage(c, ox, oy);
  // subtle twinkle on a handful of brighter stars (scintillation is a camera/optics effect here: gentle, slow)
  if (c.tw && bright > .2) { const t = CLOCK.t, o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter";
    for (const [x, y, col, m, ph, f] of c.tw) { const k = Math.max(0, Math.sin(t * f + ph)); if (k < .05) continue; const sz = 8 + m * 14; g.globalAlpha = k * .45 * bright * Math.min(1, m); g.drawImage(starSprite(col), ox + x - sz / 2, oy + y - sz / 2, sz, sz); }
    g.globalAlpha = 1; g.globalCompositeOperation = o; }
}
export function spaceBg(g, col = PAL.space) { g.fillStyle = col; g.fillRect(-W, -H, W * 3, H * 3); }
// sun: limb-darkened disc, layered glare, fine corona rays and an anamorphic streak (vacuum: no sky scatter, so the glare is lens glare)
function sunRays(r) {
  const R0 = Math.round(r), S = Math.ceil(R0 * 28);
  return cached("sunrays" + R0, S, S, (s) => { const R = rng(R0 * 7 + 1), c = S / 2; s.globalCompositeOperation = "lighter";
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + (R() - .5) * .08, l = R0 * (3 + Math.pow(R(), 3) * 11), wd = R0 * (.05 + R() * .1);
      const gr = s.createLinearGradient(c, c, c + Math.cos(a) * l, c + Math.sin(a) * l); gr.addColorStop(0, `rgba(255,236,200,${.16 + R() * .16})`); gr.addColorStop(1, "rgba(255,236,200,0)");
      s.fillStyle = gr; s.beginPath(); s.moveTo(c + Math.cos(a + Math.PI / 2) * wd, c + Math.sin(a + Math.PI / 2) * wd); s.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l); s.lineTo(c + Math.cos(a - Math.PI / 2) * wd, c + Math.sin(a - Math.PI / 2) * wd); s.closePath(); s.fill(); } });
}
export function sunDisc(g, x, y, r = 26, a = 1) {
  glow(g, x, y, r * 18, "#ffd9a0", .2 * a); glow(g, x, y, r * 6, "#fff0d0", .5 * a); glow(g, x, y, r * 2.4, "#ffffff", .5 * a);
  const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter";
  const rays = sunRays(r), S = rays.width; g.save(); g.globalAlpha = a * .8; g.translate(x, y); g.rotate(CLOCK.t * .01); g.drawImage(rays, -S / 2, -S / 2); g.restore();
  g.globalCompositeOperation = o;
  const dg = g.createRadialGradient(x, y, 0, x, y, r); dg.addColorStop(0, `rgba(255,255,252,${a})`); dg.addColorStop(.7, `rgba(255,250,236,${a})`); dg.addColorStop(1, `rgba(255,226,180,${a})`);
  circle(g, x, y, r); g.fillStyle = dg; g.fill();
  // anamorphic streak: wide soft band + thin hot core
  g.globalCompositeOperation = "lighter";
  let gr = g.createLinearGradient(x - r * 40, y, x + r * 40, y); gr.addColorStop(0, "rgba(120,170,255,0)"); gr.addColorStop(.5, `rgba(200,225,255,${.32 * a})`); gr.addColorStop(1, "rgba(120,170,255,0)");
  g.fillStyle = gr; g.fillRect(x - r * 40, y - r * .35, r * 80, r * .7);
  gr = g.createLinearGradient(x - r * 30, y, x + r * 30, y); gr.addColorStop(0, "rgba(160,200,255,0)"); gr.addColorStop(.5, `rgba(235,245,255,${.6 * a})`); gr.addColorStop(1, "rgba(160,200,255,0)");
  g.fillStyle = gr; g.fillRect(x - r * 30, y - 1.5, r * 60, 3); g.globalCompositeOperation = o;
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
    const off = (w - W) / 2, sd = o.sun || -1, lt = o.light || "#fff3df", lit = o.lit ?? 1;
    const pts = ridge(o.seed, o.y, o.amp, o.rough || 1, w).map(([x, y]) => [x + off, y]);
    const body = () => { s.beginPath(); spline(s, pts); s.lineTo(w, h); s.lineTo(0, h); s.closePath(); };
    body(); s.fillStyle = lgrad(s, 0, o.y - o.amp, 0, h, [[0, o.hi], [.18, o.col], [1, o.lo]]); s.fill();
    s.save(); body(); s.clip();
    const R = rng(o.seed * 77 + 5);
    // grazing sun: lighter toward the sun side, darker away
    s.fillStyle = lgrad(s, 0, 0, w, 0, sd < 0 ? [[0, rgba(lt, .16 * lit)], [.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.28)"]] : [[0, "rgba(0,0,0,.28)"], [.5, "rgba(0,0,0,0)"], [1, rgba(lt, .16 * lit)]]);
    s.fillRect(0, 0, w, h);
    // lit slope just under the crest, then the shadowed fall-off further down (reads as relief, not a cut-out)
    s.save(); s.translate(0, 10); s.beginPath(); spline(s, pts); s.strokeStyle = rgba(lt, .1 * lit); s.lineWidth = 26; s.stroke(); s.restore();
    s.save(); s.translate(0, 46); s.beginPath(); spline(s, pts); s.strokeStyle = "rgba(0,0,0,.1)"; s.lineWidth = 50; s.stroke(); s.restore();
    // low-frequency albedo mottling (stretched noise) + soft blotches
    s.globalAlpha = .09; s.globalCompositeOperation = "soft-light"; s.drawImage(mottle(96, 40, o.seed % 7 + 1), 0, o.y - o.amp, w, h - o.y + o.amp); s.globalCompositeOperation = "source-over"; s.globalAlpha = 1;
    for (let k = 0; k < 26; k++) { const bx = R() * w, by = o.y + R() * (h - o.y), br = 80 + R() * 260; const gr = s.createRadialGradient(bx, by, 0, bx, by, br);
      gr.addColorStop(0, R() < .5 ? "rgba(0,0,0,.13)" : rgba(o.hi, .07)); gr.addColorStop(1, "rgba(0,0,0,0)"); s.save(); s.translate(bx, by); s.scale(1, .35); s.translate(-bx, -by); s.fillStyle = gr; s.fillRect(bx - br, by - br, br * 2, br * 2); s.restore(); }
    // craters (ellipses squashed by perspective): ejecta halo, shadowed inner wall on the sun side, lit far wall, bright raised rim
    for (let i = 0; i < (o.craters ?? 14); i++) {
      const cx = R() * w, cy = o.y + 30 + Math.pow(R(), .7) * (h - o.y - 40), sc = .3 + (cy - o.y) / (h - o.y), r = (8 + Math.pow(R(), 2) * 70) * sc * (o.cscale || 1);
      s.save(); s.translate(cx, cy); s.scale(1, .32); const eg = s.createRadialGradient(0, 0, r * .9, 0, 0, r * 1.9); eg.addColorStop(0, rgba(o.hi, .1)); eg.addColorStop(1, rgba(o.hi, 0)); s.fillStyle = eg; s.fillRect(-r * 2, -r * 2, r * 4, r * 4); s.restore();
      const ig = s.createLinearGradient(cx + sd * r, 0, cx - sd * r, 0); ig.addColorStop(0, rgba(o.lo, .95)); ig.addColorStop(.55, rgba(o.lo, .8)); ig.addColorStop(1, rgba(o.col, .7));
      s.fillStyle = ig; ell(s, cx, cy, r, r * .32); s.fill();
      s.fillStyle = rgba(o.hi, .55); s.beginPath(); s.ellipse(cx, cy, r, r * .32, 0, sd < 0 ? 0 : Math.PI, sd < 0 ? Math.PI : TAU); s.ellipse(cx - sd * r * .25, cy - r * .02, r * .8, r * .25, 0, sd < 0 ? Math.PI : 0, sd < 0 ? 0 : Math.PI, true); s.fill();
      s.strokeStyle = rgba(o.hi, .55); s.lineWidth = Math.max(1, r * .05); s.beginPath(); s.ellipse(cx, cy - r * .02, r * 1.04, r * .34, 0, Math.PI * (sd < 0 ? 1.0 : 1.5), Math.PI * (sd < 0 ? 1.5 : 2.0)); s.stroke();
      s.strokeStyle = rgba(o.hi, .3); s.lineWidth = 1.2; s.beginPath(); s.ellipse(cx, cy - r * .02, r * 1.05, r * .35, 0, Math.PI * (sd < 0 ? 1.05 : 1.95), Math.PI * (sd < 0 ? 1.95 : 1.05), sd > 0); s.stroke();
    }
    // boulders: long shadows away from the low sun, contact occlusion, rounded shading with a crisp lit edge
    const rock = (bx, by, r) => {
      const sg = s.createLinearGradient(bx, by, bx - sd * r * 9, by); sg.addColorStop(0, "rgba(8,8,10,.62)"); sg.addColorStop(1, "rgba(8,8,10,.25)");
      s.fillStyle = sg; s.beginPath(); s.moveTo(bx - r * .9, by); s.lineTo(bx - sd * r * 9, by + r * .15); s.lineTo(bx - sd * r * 9, by + r * .45); s.lineTo(bx + r * .9, by + r * .3); s.closePath(); s.fill();
      s.fillStyle = "rgba(0,0,0,.35)"; ell(s, bx, by + r * .05, r * 1.15, r * .28); s.fill();
      const rg = s.createRadialGradient(bx + sd * r * .45, by - r * .7, r * .1, bx, by - r * .35, r * 1.1); rg.addColorStop(0, o.hi); rg.addColorStop(.45, mix(o.hi, o.lo, .45)); rg.addColorStop(1, o.lo);
      s.fillStyle = rg; s.beginPath(); s.moveTo(bx - r, by - r * .1); s.quadraticCurveTo(bx - r * .95, by - r * .9, bx - r * .1, by - r * 1.02); s.quadraticCurveTo(bx + r * .9, by - r * .95, bx + r, by - r * .15); s.quadraticCurveTo(bx, by + r * .18, bx - r, by - r * .1); s.fill();
      s.strokeStyle = rgba(lt, .55 * lit); s.lineWidth = Math.max(.8, r * .1); s.beginPath(); s.arc(bx, by - r * .3, r * .78, sd < 0 ? Math.PI * 1.05 : Math.PI * 1.55, sd < 0 ? Math.PI * 1.45 : Math.PI * 1.95); s.stroke();
    };
    for (let k = 0; k < (o.rocks ?? 18); k++) { const bx = R() * w, by = o.y + 20 + Math.pow(R(), .8) * (h - o.y - 20), sc = .3 + (by - o.y) / (h - o.y); rock(bx, by, (3 + Math.pow(R(), 3) * 26) * sc * (o.cscale || 1)); }
    // pebble scatter
    for (let k = 0; k < (o.rocks ?? 18) * 4; k++) { const bx = R() * w, by = o.y + 10 + Math.pow(R(), .9) * (h - o.y - 10), sc = .3 + (by - o.y) / (h - o.y), r = (1 + R() * 2.4) * sc * (o.cscale || 1);
      s.fillStyle = "rgba(8,8,10,.45)"; s.fillRect(bx - (sd > 0 ? r * 4 : 0), by - r * .2, r * 4, r * .5); s.fillStyle = rgba(o.hi, .7); ell(s, bx, by - r * .3, r, r * .65); s.fill(); }
    // regolith tooth: fine speckle + grains
    s.globalAlpha = .55; s.fillStyle = s.createPattern(speckle(128, 46, o.seed % 5 + 2), "repeat"); s.fillRect(0, o.y - o.amp, w, h); s.globalAlpha = 1;
    for (let i = 0; i < (w * h) / 900; i++) { const x = R() * w, y = o.y - o.amp + R() * (h - o.y + o.amp); const d = R(); s.fillStyle = d < .5 ? rgba(o.hi, .12) : rgba(o.lo, .22); s.fillRect(x, y, 1 + R() * 2, 1 + R() * 1.4); }
    s.restore();
    // rim light along the ridge crest: hot thin line + soft bloom
    s.beginPath(); spline(s, pts); s.strokeStyle = rgba(lt, .16 * lit); s.lineWidth = 7; s.stroke();
    s.beginPath(); spline(s, pts); s.strokeStyle = rgba(lt, .55 * lit); s.lineWidth = 2; s.stroke();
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
  const k = cached("modwall2:" + (o.key || "a"), W * 1.5, H * 1.2, (s, w, h) => {
    const R = rng(11);
    // curved ribs: each bay is a shallow cylinder section (lit centre, dark seams)
    for (let i = 0; i < 12; i++) { const x = i * w / 11;
      s.fillStyle = lgrad(s, x - 60, 0, x + 60, 0, [[0, "rgba(255,255,255,.02)"], [.5, "rgba(255,255,255,.07)"], [1, "rgba(0,0,0,.25)"]]); s.fillRect(x - 60, 0, 120, h);
      s.fillStyle = "rgba(0,0,0,.42)"; s.fillRect(x + 56, 0, 6, h); s.fillStyle = "rgba(255,255,255,.06)"; s.fillRect(x + 62, 0, 1.5, h); }
    for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { const x = i * w / 11 + 70, y = 130 + j * 230, pw = w / 11 - 26, ph = 200;
      // recess shadow (AO) around the panel, then the panel face with a vertical light falloff
      s.fillStyle = "rgba(0,0,0,.35)"; rr(s, x - 3, y - 2, pw + 6, ph + 7, 14); s.fill();
      const base = j === 1 ? "#232c3d" : "#1e2636";
      s.fillStyle = lgrad(s, 0, y, 0, y + ph, [[0, shade(base, .07)], [.5, base], [1, shade(base, -.16)]]); rr(s, x, y, pw, ph, 12); s.fill();
      // bevel: lit top-left edge, shadowed bottom-right edge
      s.save(); rr(s, x, y, pw, ph, 12); s.clip();
      s.strokeStyle = "rgba(190,210,240,.16)"; s.lineWidth = 3; s.beginPath(); s.moveTo(x + 2, y + ph - 12); s.lineTo(x + 2, y + 2); s.lineTo(x + pw - 12, y + 2); s.stroke();
      s.strokeStyle = "rgba(0,0,0,.45)"; s.lineWidth = 3; s.beginPath(); s.moveTo(x + 12, y + ph - 1.5); s.lineTo(x + pw - 1.5, y + ph - 1.5); s.lineTo(x + pw - 1.5, y + 12); s.stroke();
      s.restore();
      s.strokeStyle = "rgba(150,175,215,.14)"; s.lineWidth = 1.5; rr(s, x, y, pw, ph, 12); s.stroke();
      for (const [sx, sy] of [[10, 10], [pw - 10, 10], [10, ph - 10], [pw - 10, ph - 10]]) { s.fillStyle = "rgba(0,0,0,.4)"; circle(s, x + sx + .8, y + sy + .8, 3); s.fill(); s.fillStyle = "rgba(200,215,240,.3)"; circle(s, x + sx, y + sy, 2.4); s.fill(); s.fillStyle = "rgba(255,255,255,.35)"; circle(s, x + sx - .7, y + sy - .7, .9); s.fill(); }
      if (R() < .35) { s.fillStyle = ["#e0412f", "#ffcf5a", "#2fb3a8", "#7fb8ff"][Math.floor(R() * 4)]; s.globalAlpha = .7; s.fillRect(x + 14, y + 16, 26, 6); s.globalAlpha = 1;
        s.fillStyle = "rgba(200,215,240,.18)"; for (let q = 0; q < 3; q++) s.fillRect(x + 46, y + 15 + q * 4, 22 + R() * 30, 1.6); }
      if (R() < .3) { for (let v = 0; v < 6; v++) { s.fillStyle = "rgba(0,0,0,.42)"; rr(s, x + 20, y + 60 + v * 18, pw - 40, 8, 4); s.fill(); s.fillStyle = "rgba(255,255,255,.07)"; s.fillRect(x + 24, y + 68 + v * 18, pw - 48, 1.2); } }
      else if (R() < .25) { // small access hatch with a latch
        s.strokeStyle = "rgba(0,0,0,.4)"; s.lineWidth = 2; rr(s, x + 24, y + 70, pw - 48, 80, 6); s.stroke(); s.strokeStyle = "rgba(190,210,240,.1)"; s.lineWidth = 1; rr(s, x + 25.5, y + 71.5, pw - 48, 80, 6); s.stroke();
        s.fillStyle = "#3a4458"; rr(s, x + pw - 46, y + 104, 14, 12, 3); s.fill(); }
      if (j === 2 && R() < .25) { s.save(); s.beginPath(); s.rect(x, y + ph - 18, pw, 12); s.clip(); for (let q = -2; q < pw / 14 + 2; q++) { s.fillStyle = q % 2 ? "rgba(255,207,90,.32)" : "rgba(10,10,12,.4)"; s.beginPath(); s.moveTo(x + q * 14, y + ph - 6); s.lineTo(x + q * 14 + 14, y + ph - 18); s.lineTo(x + q * 14 + 28, y + ph - 18); s.lineTo(x + q * 14 + 14, y + ph - 6); s.fill(); } s.restore(); }
    }
    // cable bundles (rounded: dark body + highlight) + handrail
    for (let c = 0; c < 3; c++) { const path = () => { s.beginPath(); s.moveTo(0, 96 + c * 12); for (let x = 0; x <= w; x += 160) s.quadraticCurveTo(x + 80, 120 + c * 12 + (c % 2) * 14, x + 160, 96 + c * 12); };
      path(); s.strokeStyle = "#0b0f18"; s.lineWidth = 8; s.stroke(); s.save(); s.translate(0, -2); path(); s.strokeStyle = ["rgba(120,140,170,.22)", "rgba(224,65,47,.3)", "rgba(120,140,170,.18)"][c]; s.lineWidth = 2; s.stroke(); s.restore(); }
    s.fillStyle = "rgba(0,0,0,.35)"; s.fillRect(0, h * .62 + 6, w, 8);
    s.fillStyle = lgrad(s, 0, h * .62 - 5, 0, h * .62 + 5, [[0, "#c3cbd8"], [.45, "#8d97a8"], [1, "#4a5262"]]); s.fillRect(0, h * .62 - 5, w, 10);
    for (let x = 60; x < w; x += 330) { s.fillStyle = "#4a5262"; rr(s, x - 5, h * .62 - 4, 10, 30, 3); s.fill(); s.fillStyle = "rgba(255,255,255,.18)"; s.fillRect(x - 4, h * .62 + 4, 2, 20); }
    // overall light falloff from the ceiling strip + micro texture
    s.fillStyle = lgrad(s, 0, 0, 0, h, [[0, "rgba(255,225,190,.07)"], [.35, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.32)"]]); s.fillRect(0, 0, w, h);
    s.globalAlpha = .7; s.fillStyle = s.createPattern(speckle(128, 26, 7), "repeat"); s.fillRect(0, 0, w, h); s.globalAlpha = 1;
  });
  g.drawImage(k, -W * .25, -H * .1);
  // ceiling light strip: housing, emitter, glow pooling down the wall
  g.fillStyle = "#0c1018"; rr(g, -W * .2, 12, W * 1.4, 24, 8); g.fill();
  g.fillStyle = lgrad(g, 0, 18, 0, 30, [[0, "#ffffff"], [1, "#ffe7c4"]]); rr(g, -W * .2, 18, W * 1.4, 12, 6); g.fill();
  glow(g, W * .5, 30, W * .7, warm, .25);
  { const o2 = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, 30, 0, 260, [[0, rgba(warm, .1)], [1, rgba(warm, 0)]]); g.fillRect(-W * .2, 30, W * 1.4, 230); g.globalCompositeOperation = o2; }
  // porthole window with space + Earth
  if (o.win) { const { x, y, r } = o.win;
    g.save(); circle(g, x, y, r); g.clip(); g.fillStyle = "#02040a"; g.fillRect(x - r, y - r, r * 2, r * 2);
    const R = rng(5); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${R() * .8})`; g.fillRect(x - r + R() * r * 2, y - r + R() * r * 2, 1.6, 1.6); }
    if (o.planets) o.drawPlanet(g, o.planets, x + r * .25, y - r * .1, r * .42, { rot: 3.4 + t * .02, tilt: .35, sun: [-.9, .1, .45], cloudRot: t * .01 });
    g.fillStyle = "rgba(160,200,255,.07)"; g.fillRect(x - r, y - r, r * 2, r * 2);
    // glass: inner shadow at the frame + a soft reflection sweep of the cabin light
    const ig = g.createRadialGradient(x, y, r * .7, x, y, r); ig.addColorStop(0, "rgba(0,0,0,0)"); ig.addColorStop(1, "rgba(0,0,0,.5)"); g.fillStyle = ig; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = lgrad(g, x - r, y - r, x + r * .2, y + r * .2, [[0, "rgba(255,240,220,.1)"], [.45, "rgba(255,240,220,.03)"], [.5, "rgba(255,240,220,0)"]]); g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
    g.lineWidth = 26; g.strokeStyle = lgrad(g, x - r, y - r, x + r, y + r, [[0, "#c3cad6"], [.5, "#9aa3b2"], [1, "#5d6676"]]); circle(g, x, y, r + 12); g.stroke();
    g.lineWidth = 5; g.strokeStyle = "#4b5364"; circle(g, x, y, r + 24); g.stroke(); g.lineWidth = 2; g.strokeStyle = "rgba(0,0,0,.5)"; circle(g, x, y, r + 1); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 4, 3.6, 4.6); g.stroke();
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 20, .4, 1.4); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, bx = x + Math.cos(a) * (r + 18), by = y + Math.sin(a) * (r + 18); g.fillStyle = "rgba(0,0,0,.4)"; circle(g, bx + 1, by + 1, 3.8); g.fill(); g.fillStyle = "#c9d0db"; circle(g, bx, by, 3.5); g.fill(); g.fillStyle = "#fff"; circle(g, bx - 1, by - 1, 1.1); g.fill(); }
    glow(g, x, y, r * 2.2, cool, .12); }
  // floor: deck plates with a soft reflection of the light strip, contact occlusion where wall meets floor
  g.fillStyle = lgrad(g, 0, H * .8, 0, H, [[0, "#1a2030"], [1, "#0a0d14"]]); g.fillRect(-W * .5, H * .8, W * 2, H * .5);
  g.fillStyle = lgrad(g, 0, H * .8, 0, H * .8 + 40, [[0, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(-W * .5, H * .8, W * 2, 40);
  { const o2 = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, H * .82, 0, H, [[0, rgba(warm, .05)], [1, rgba(warm, 0)]]); g.fillRect(-W * .2, H * .82, W * 1.4, H * .18); g.globalCompositeOperation = o2; }
  g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 2; for (let i = -10; i < 30; i++) { g.beginPath(); g.moveTo(i * 90, H * .8); g.lineTo(i * 140 - 500, H * 1.1); g.stroke(); }
  g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; for (let j = 0; j < 4; j++) { const yy = H * .8 + Math.pow((j + 1) / 5, 1.6) * H * .22; g.beginPath(); g.moveTo(-W * .5, yy); g.lineTo(W * 1.5, yy); g.stroke(); }
  // blinking status LEDs
  for (let i = 0; i < 14; i++) { const x = 120 + i * 140, on = Math.sin(t * (1.3 + i * .37) + i) > .2; g.fillStyle = on ? ["#3fd17a", "#ffcf5a", "#4db8ff"][i % 3] : "#20262f"; circle(g, x, H * .3 + (i % 3) * 230, 3.5); g.fill(); if (on) glow(g, x, H * .3 + (i % 3) * 230, 16, ["#3fd17a", "#ffcf5a", "#4db8ff"][i % 3], .5); }
}
// volumetric light cone from (x,y) downward: soft-edged shaft (nested layers), dust motes with glints, a pool of light below
export function lightCone(g, x, y, w0, w1, h, col, a = .18, t = 0, motes = 40) {
  const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter";
  for (let L = 0; L < 3; L++) { const sc = 1 - L * .22, aa = a * (L === 0 ? .4 : .38);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, rgba(col, aa)); gr.addColorStop(.6, rgba(col, aa * .45)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w0 / 2 * sc, y); g.lineTo(x + w0 / 2 * sc, y); g.lineTo(x + w1 / 2 * sc, y + h); g.lineTo(x - w1 / 2 * sc, y + h); g.closePath(); g.fill(); }
  // hot core near the source
  glow(g, x, y + 10, w0 * 1.1, col, a * 1.4, "lighter");
  // pool of light where the shaft lands
  g.save(); g.translate(x, y + h * .96); g.scale(1, .18); const pg = g.createRadialGradient(0, 0, 0, 0, 0, w1 * .55); pg.addColorStop(0, rgba(col, a * .55)); pg.addColorStop(1, rgba(col, 0)); g.fillStyle = pg; g.fillRect(-w1, -w1, w1 * 2, w1 * 2); g.restore();
  const R = rng(Math.round(x));
  for (let i = 0; i < motes; i++) { const k = R(), yy = y + fract3(R() + t * (.01 + R() * .02)) * h, spread = lerp(w0, w1, (yy - y) / h) / 2, xx = x + (R() * 2 - 1) * spread * .9 + Math.sin(t * .5 + i) * 6;
    const fade = (1 - (yy - y) / h) * (1 - Math.pow(Math.abs(xx - x) / Math.max(1, spread), 3)), tw2 = .6 + .4 * Math.sin(t * (1 + k * 2) + i * 1.7);
    g.fillStyle = rgba(col, .55 * k * fade * tw2); circle(g, xx, yy, .7 + k * 1.7); g.fill();
    if (k > .82) { g.fillStyle = rgba("#ffffff", .5 * fade * tw2); circle(g, xx, yy, .8); g.fill(); glow(g, xx, yy, 7 + k * 6, col, .25 * fade * tw2, "lighter"); } }
  g.globalCompositeOperation = o;
}
function fract3(x) { return x - Math.floor(x); }
// soft contact shadow ellipse
function contact(g, x, y, rx, ry, a = .4) { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.6, `rgba(0,0,0,${a * .5})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
export function table(g, x, y, w, col = "#3a4356") {
  contact(g, x, y + 150, w * .62, 22, .45);
  for (const lx of [x - w * .42, x + w * .42 - 16]) { g.fillStyle = lgrad(g, lx, 0, lx + 16, 0, [[0, shade(col, -.15)], [.4, shade(col, -.28)], [1, shade(col, -.45)]]); g.fillRect(lx, y + 20, 16, 130);
    contact(g, lx + 8, y + 150, 16, 4, .5); }
  // underside shadow cast by the top onto the legs
  g.fillStyle = lgrad(g, 0, y + 20, 0, y + 50, [[0, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(x - w * .44, y + 20, w * .88, 30);
  g.fillStyle = lgrad(g, 0, y, 0, y + 26, [[0, shade(col, .1)], [.3, col], [1, shade(col, -.28)]]); rr(g, x - w / 2, y, w, 26, 8); g.fill();
  g.fillStyle = shade(col, .28); rr(g, x - w / 2, y, w, 6, 4); g.fill();
  g.fillStyle = lgrad(g, x - w / 2, 0, x + w / 2, 0, [[0, "rgba(255,255,255,0)"], [.45, "rgba(255,255,255,.18)"], [.55, "rgba(255,255,255,.18)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(x - w / 2 + 8, y + 1, w - 16, 1.5);
}
export function mug(g, x, y, s = 1, col = "#e9e4da", steam = 0, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  contact(g, 2, 0, 20, 4, .45);
  g.strokeStyle = shade(col, -.2); g.lineWidth = 5.5; g.beginPath(); g.arc(15, -15, 8, -1.2, 1.2); g.stroke();
  g.strokeStyle = shade(col, .15); g.lineWidth = 1.5; g.beginPath(); g.arc(15, -16, 9, -1, .4); g.stroke();
  g.fillStyle = lgrad(g, -14, 0, 14, 0, [[0, shade(col, .12)], [.3, col], [.75, shade(col, -.2)], [1, shade(col, -.32)]]); rr(g, -14, -30, 28, 30, 5); g.fill();
  g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(-13, -3, 26, 3);
  g.fillStyle = shade(col, -.45); ell(g, 0, -30, 13, 3.2); g.fill(); g.fillStyle = "#3a2216"; ell(g, 0, -29.4, 11, 2.4); g.fill();
  g.strokeStyle = shade(col, .3); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, -30, 13.5, 3.4, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  g.fillStyle = "rgba(255,255,255,.35)"; rr(g, -10, -26, 3, 20, 1.5); g.fill();
  if (steam) for (let i = 0; i < 3; i++) { g.lineCap = "round"; for (const [lw, al] of [[7, .05], [3, .16]]) { g.strokeStyle = `rgba(255,255,255,${al * steam})`; g.lineWidth = lw; g.beginPath(); for (let k = 0; k < 10; k++) { const yy = -36 - k * 7, xx = Math.sin(k * .7 + t * 2 + i * 2) * 5 * (1 + k * .08) + (i - 1) * 7; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
  g.restore();
}
export function tray(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); contact(g, 0, 2, 56, 6, .35);
  g.fillStyle = lgrad(g, 0, -10, 0, 2, [[0, "#e6ebf1"], [1, "#9aa3af"]]); rr(g, -50, -10, 100, 12, 4); g.fill();
  g.fillStyle = "#7aa35a"; ell(g, -20, -14, 16, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; ell(g, -24, -17, 7, 2.5); g.fill();
  g.fillStyle = "#d9a441"; ell(g, 18, -14, 18, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; ell(g, 14, -17, 8, 2.5); g.fill(); g.restore(); }
export function plant(g, x, y, s = 1, grow = 1, col = "#5fbf5a", t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  contact(g, 0, 28, 34, 5, .4);
  g.fillStyle = lgrad(g, -28, 0, 28, 0, [[0, "#ffffff"], [.35, "#e9edf2"], [1, "#9aa4b1"]]); rr(g, -28, -6, 56, 34, 6); g.fill();
  g.fillStyle = "#3a2a20"; ell(g, 0, -5, 25, 4); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(-26, -6, 52, 1.5);
  const n = Math.round(4 + grow * 7);
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.2 + Math.sin(t * .8 + i) * .04, l = (30 + (i % 3) * 14) * grow, lc = shade(col, (i % 3 - 1) * .12);
    g.save(); g.translate(0, -4); g.rotate(a + Math.PI / 2);
    g.fillStyle = lgrad(g, -l * .22, 0, l * .22, 0, [[0, shade(lc, .15)], [.5, lc], [1, shade(lc, -.25)]]); ell(g, 0, -l / 2, l * .22, l / 2); g.fill();
    g.strokeStyle = rgba(shade(lc, .35), .55); g.lineWidth = 1; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -l * .92); g.stroke();
    g.restore(); }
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
