// burned-in word-by-word "pop" captions (Hormozi style): 1-3 words at a time, the spoken word pops and turns yellow
import { W, H, clamp, E } from "./core.js";
const KEY = /^(\d[\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|hundred|thousand|million|billion|years?|months?|days?|minutes?|seconds?|never|nobody|nothing|every|alone|home|blue|oranges?)$/i;
export function buildCaptions(words) {
  // group into short lines: break at punctuation, after 3 words, or when the line gets long or a pause appears
  const groups = []; let cur = [];
  const flush = () => { if (cur.length) groups.push(cur); cur = []; };
  words.forEach((w, i) => {
    const prev = cur[cur.length - 1];
    if (prev && (w.seg !== prev.seg || w.s - prev.e > .35)) flush();
    cur.push(w);
    const chars = cur.reduce((a, x) => a + x.w.length + 1, 0);
    if (/[.!?,;:—]$/.test(w.w) || cur.length >= 3 || chars > 15) flush();
  });
  flush();
  groups.forEach((g, i) => { const nx = groups[i + 1]; g.t0 = g[0].s - .06; g.t1 = Math.min(g[g.length - 1].e + .25, nx ? nx[0].s - .06 : 1e9); });
  return groups;
}
const clean = s => s.replace(/[“”"]/g, "").replace(/[.,;:!?]+$/, "").toUpperCase();
export function drawCaptions(g, groups, t) {
  // binary search for the active group
  let lo = 0, hi = groups.length - 1, gi = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (groups[m].t0 <= t) { gi = m; lo = m + 1; } else hi = m - 1; }
  if (gi < 0) return; const grp = groups[gi]; if (t > grp.t1) return;
  const fs = 78, y = H * .755, gap = 30, POP = .1;
  g.save(); g.font = `700 ${fs}px Bahnschrift, 'Segoe UI', sans-serif`; g.letterSpacing = "1px"; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
  const items = grp.map(w => ({ w, s: clean(w.w), wd: g.measureText(clean(w.w)).width }));
  items.forEach(it => { it.slot = it.wd * (1 + POP); });
  const total = items.reduce((a, it) => a + it.slot, 0) + gap * (items.length - 1);
  let x = W / 2 - total / 2;
  const out = clamp((grp.t1 - t) / .12);      // quick fade as the line leaves
  const gin = E.outBack(clamp((t - grp.t0) / .14));          // the whole line pops in
  let ai = -1; items.forEach((it, k) => { if (t >= it.w.s - .02) ai = k; });   // exactly one highlighted word: the latest one spoken
  for (const [k, it] of items.entries()) {
    const active = k === ai && t < it.w.e + .3, said = t >= it.w.s - .02;
    const wp = said ? E.outBack(clamp((t - it.w.s + .02) / .14)) : 0;
    const sc = (.7 + .3 * gin) * (active ? 1 + POP * wp : 1), lift = active ? -8 * wp : 0;
    const col = active ? (KEY.test(it.s.replace(/[^A-Z0-9]/g, "")) ? "#3ef07a" : "#ffd60a") : "#ffffff";
    g.save(); g.globalAlpha = clamp(gin * 1.3) * out; g.translate(x + it.slot / 2, y + lift); g.scale(sc, sc); g.translate(-it.wd / 2, 0);
    g.shadowColor = "rgba(0,0,0,.7)"; g.shadowBlur = 18; g.shadowOffsetY = 6;
    g.strokeStyle = "#000"; g.lineWidth = 14; g.strokeText(it.s, 0, 0); g.shadowColor = "transparent";
    g.fillStyle = col; g.fillText(it.s, 0, 0);
    g.restore(); x += it.slot + gap;
  }
  g.restore();
}
