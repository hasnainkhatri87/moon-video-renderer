// premium layout kit: lower-thirds, infographic stage, titles, glass cards, foreground depth
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, glow, circle, rr, lgrad, rgrad, rng, fbm2, cached } from "./core.js";
import { text, F, speckle } from "./art.js";

export const CUR = { dur: 6, t: 0 };            // set by the engine for every shot drawn
const GOLD = "#ffcf5a", CYAN = "#7fd8ff";

// animated lower third: accent bar grows, frosted panel wipes in, each line rises out of its own mask; exits before the cut.
// geometry is fixed: bottom edge at H-96, so the bottom ~90 px stay free for subtitles
export function lowerThird(g, t, a, l1, l2, col = GOLD) {
  const kin = E.out5(clamp((t - a) / .7)), kout = 1 - E.in3(clamp((t - (CUR.dur - .55)) / .45)), k = kin * kout;
  if (k <= 0.001) return;
  g.save();
  g.font = `700 44px ${F.display}`; const w2 = g.measureText(l2).width; g.font = `500 20px ${F.display}`; g.letterSpacing = "6px"; const w1 = g.measureText(l1).width; g.letterSpacing = "0px";
  const x = 96, y = H - 214, w = Math.max(w1 + 30, w2) + 120, h = 118, pw = w * kin + 40;
  // soft drop shadow so the panel separates from busy backgrounds
  g.save(); g.globalAlpha = kout * kin * .5; g.fillStyle = lgrad(g, x, 0, x + w + 40, 0, [[0, "rgba(0,0,0,.6)"], [.75, "rgba(0,0,0,.35)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(x + 6, y + 10, pw, h); g.restore();
  g.save(); g.beginPath(); g.rect(x, y - 10, pw, h + 20); g.clip(); g.globalAlpha = kout;
  // frosted panel: deep navy with a faint vertical sheen, hairline top rule in the accent colour
  g.fillStyle = lgrad(g, x, 0, x + w + 40, 0, [[0, "rgba(8,13,28,.86)"], [.65, "rgba(8,13,28,.7)"], [1, "rgba(8,13,28,0)"]]); g.fillRect(x, y, w + 40, h);
  g.fillStyle = lgrad(g, 0, y, 0, y + h, [[0, "rgba(255,255,255,.07)"], [.4, "rgba(255,255,255,.015)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(x, y, w + 40, h);
  g.globalAlpha = kout * .5; g.fillStyle = g.createPattern(speckle(128, 26, 5), "repeat"); g.fillRect(x, y, w + 40, h); g.globalAlpha = kout;
  g.fillStyle = lgrad(g, x, 0, x + w, 0, [[0, rgba(col, .95)], [.6, rgba(col, .35)], [1, rgba(col, 0)]]); g.fillRect(x, y, w, 2);
  g.fillStyle = lgrad(g, x, 0, x + w * .8, 0, [[0, "rgba(255,255,255,.14)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(x, y + h - 1, w * .8, 1);
  // one light sweep across the panel as it lands
  const sw = clamp((t - a - .25) / .9); if (sw > 0 && sw < 1) { const sx = x + sw * (w + 200) - 100; g.fillStyle = lgrad(g, sx - 70, 0, sx + 70, 0, [[0, "rgba(255,255,255,0)"], [.5, "rgba(255,255,255,.07)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(sx - 70, y, 140, h); }
  // lines rise out of their own masks, the second a beat later
  const r1 = E.out5(clamp((t - a - .12) / .6)), r2 = E.out5(clamp((t - a - .22) / .65));
  g.save(); g.beginPath(); g.rect(x, y + 20, w + 40, 36); g.clip();
  const ty1 = (1 - r1) * 30; circle(g, x + 34, y + 38 + ty1, 4.5); g.fillStyle = col; g.fill(); glow(g, x + 34, y + 38 + ty1, 16 + 5 * Math.sin(t * 4), col, .55);
  text(g, l1, x + 52, y + 38 + ty1, { size: 20, w: 500, align: "left", track: 6, col: "rgba(232,238,250,.78)" });
  g.restore();
  g.save(); g.beginPath(); g.rect(x, y + 58, w + 40, 52); g.clip();
  text(g, l2, x + 32, y + 84 + (1 - r2) * 44, { size: 44, w: 700, align: "left", col: "#ffffff", glow: "rgba(0,0,0,.55)", glowR: 14 });
  g.restore();
  g.restore();
  // accent bar grows first, with a hot core
  g.globalAlpha = kout; const bh = h * E.out3(clamp((t - a) / .35));
  g.fillStyle = col; g.fillRect(x, y + h - bh, 5, bh); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(x + 1.5, y + h - bh, 1.5, bh);
  glow(g, x + 2, y + h / 2, 60, col, .22 * kin);
  g.restore();
}

// cinematic infographic stage: deep radial field, nebula haze, perspective floor grid, drifting motes, frame brackets
export function infoBg(g, t) {
  g.fillStyle = rgrad(g, W * .5, H * .42, 0, W * .8, [[0, "#14284d"], [.55, "#0a1430"], [1, "#03060e"]]); g.fillRect(-W, -H, W * 3, H * 3);
  const neb = cached("nebula", 480, 270, (s, w, h) => { const im = s.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm2(x / 90, y / 90, 5), m = fbm2(x / 60 + 9, y / 60 - 4, 4), i = (y * w + x) * 4;
      im.data[i] = 40 + 90 * Math.max(0, m); im.data[i + 1] = 90 + 80 * Math.max(0, n); im.data[i + 2] = 170 + 80 * n; im.data[i + 3] = 255 * Math.max(0, n * .9 + .1) ** 2 * .55; }
    s.putImageData(im, 0, 0); });
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = .55; g.drawImage(neb, -W * .1 + Math.sin(t * .05) * 30, -H * .1, W * 1.2, H * 1.2); g.restore();
  // perspective floor grid
  const hz = H * .7, vx = W / 2; g.save(); g.beginPath(); g.rect(-W, hz, W * 3, H * 2); g.clip();
  for (let i = -24; i <= 24; i++) { g.strokeStyle = `rgba(127,216,255,${.10 - Math.abs(i) * .003})`; g.lineWidth = 1; g.beginPath(); g.moveTo(vx + i * 30, hz); g.lineTo(vx + i * 260, H * 1.6); g.stroke(); }
  for (let j = 0; j < 14; j++) { const u = ((j + (t * .25) % 1) / 14), y = hz + Math.pow(u, 2.2) * H * .8; g.strokeStyle = `rgba(127,216,255,${.12 * u})`; g.beginPath(); g.moveTo(-W, y); g.lineTo(W * 2, y); g.stroke(); }
  g.fillStyle = lgrad(g, 0, hz, 0, hz + 120, [[0, "rgba(127,216,255,.10)"], [1, "rgba(127,216,255,0)"]]); g.fillRect(-W, hz, W * 3, 120); g.restore();
  glow(g, W * .5, hz, 700, "#3f7fd0", .16);
  const R = rng(3); for (let i = 0; i < 70; i++) { const x = (R() * W * 1.2 + t * (4 + R() * 8)) % (W * 1.2) - W * .1, y = (R() * H - t * (5 + R() * 9) + H * 5) % H, s = .8 + R() * 2.2;
    g.fillStyle = `rgba(170,220,255,${.08 + R() * .2})`; circle(g, x, y, s); g.fill(); }
}
// fixed frame brackets (screen space)
export function frame(g, a = 1, col = CYAN) {
  if (a <= 0) return; g.save(); g.globalAlpha = a * .5; g.strokeStyle = col; g.lineWidth = 2; const m = 44, L = 46;
  for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); }
  g.restore();
}
// title block: gold kicker with a short rule, big title with letter-spacing settle + soft shadow, animated underline with a travelling glint
export function head(g, t, title, sub, a = 1) {
  const k = E.out5(inv(.05, 1.0, t)) * a; if (k <= 0) return;
  const x = 120, y = 140; g.save(); g.globalAlpha = k;
  if (sub) { g.fillStyle = GOLD; g.fillRect(x + 2, y - 47, 18 * k, 2); text(g, sub, x + 30, y - 46, { size: 20, w: 600, align: "left", track: 7, col: GOLD }); }
  text(g, title, x + 2, y + 3, { size: 54, w: 700, align: "left", track: 3 + 6 * (1 - k), col: "rgba(0,0,0,.45)", glow: "rgba(0,0,0,.6)", glowR: 18 });
  text(g, title, x, y, { size: 54, w: 700, align: "left", track: 3 + 6 * (1 - k), glow: "rgba(80,150,255,.3)", glowR: 22 });
  g.fillStyle = lgrad(g, x, 0, x + 420, 0, [[0, GOLD], [.7, "rgba(255,207,90,.35)"], [1, "rgba(255,207,90,0)"]]); g.fillRect(x + 2, y + 40, 420 * k, 3);
  const gx = x + 2 + 420 * E.io2(clamp((t - .3) / 1.4)); if (t > .3 && t < 1.7) glow(g, gx, y + 41.5, 26, "#fff3cc", .7 * k);
  g.restore();
}
// glass card: soft shadow, frosted body with tooth, top sheen, inner hairline highlight, gradient rim, faint colour glow
export function glassCard(g, x, y, w, h, r, col = CYAN, a = 1) {
  g.save(); g.globalAlpha = a;
  g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = "rgba(12,20,40,.82)"; rr(g, x, y, w, h, r); g.fill(); g.shadowColor = "transparent";
  g.save(); rr(g, x, y, w, h, r); g.clip();
  g.fillStyle = rgrad(g, x + w * .25, y, 0, Math.max(w, h) * 1.1, [[0, rgba(col, .1)], [1, rgba(col, 0)]]); g.fillRect(x, y, w, h);
  g.fillStyle = lgrad(g, 0, y, 0, y + h, [[0, "rgba(255,255,255,.11)"], [.3, "rgba(255,255,255,.025)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(x, y, w, h);
  g.globalAlpha = a * .6; g.fillStyle = g.createPattern(speckle(128, 26, 9), "repeat"); g.fillRect(x, y, w, h); g.globalAlpha = a;
  g.restore();
  g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 1; rr(g, x + 2.5, y + 2.5, w - 5, h - 5, Math.max(0, r - 2)); g.stroke();
  g.strokeStyle = lgrad(g, x, y, x + w, y + h, [[0, rgba(col, .85)], [.5, rgba(col, .15)], [1, rgba(col, .5)]]); g.lineWidth = 2; rr(g, x, y, w, h, r); g.stroke();
  g.strokeStyle = lgrad(g, x, 0, x + w, 0, [[0, "rgba(255,255,255,0)"], [.3, "rgba(255,255,255,.45)"], [.6, "rgba(255,255,255,0)"]]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + r, y + .6); g.lineTo(x + w - r, y + .6); g.stroke();
  g.restore();
}
// out-of-focus foreground for interiors: a rail + cable framing one corner, bokeh specks (draw in a near layer with blur)
export function fgDepth(g, seed, t, warm = "#ffd9a0") {
  const R = rng(seed * 13 + 1), side = R() < .5 ? -1 : 1, x0 = side < 0 ? -40 : W + 40;
  g.fillStyle = "#06080d"; g.beginPath(); g.moveTo(x0, H * (.55 + R() * .2)); g.quadraticCurveTo(W / 2 + side * W * .32, H * 1.02, x0, H * 1.3); g.lineTo(x0, H * 1.4); g.fill();
  g.strokeStyle = "#0a0d14"; g.lineWidth = 34; g.beginPath(); g.moveTo(W / 2 + side * W * .28, H + 60); g.lineTo(W / 2 + side * W * .62, H * .78); g.stroke();
  g.strokeStyle = rgba(warm, .18); g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 + side * W * .28, H + 44); g.lineTo(W / 2 + side * W * .62, H * .78 - 14); g.stroke();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i++) { const x = W / 2 + side * (W * .25 + R() * W * .3), y = H * (.1 + R() * .5) + Math.sin(t * .3 + i) * 10, r = 20 + R() * 46; g.fillStyle = rgba(i % 3 ? warm : "#9fc8ff", .05 + R() * .06); circle(g, x, y, r); g.fill(); }
  g.globalCompositeOperation = "source-over";
}
