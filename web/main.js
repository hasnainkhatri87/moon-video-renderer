// engine entry: shot libraries + editing layer (transitions, camera breathing, letterbox) + post pipeline
import { W, H, Stage, clamp, lerp, sstep, E, fbm1, rng, CLOCK } from "./core.js";
import { Post, Planets } from "./gl.js";
import { SHOTS as BASE } from "./shots.js";
import { INFO } from "./scenes_info.js";
import { EXT } from "./scenes_ext.js";
import { INT } from "./scenes_int.js";
import { CUR, fgDepth, frame } from "./ui.js";
import { buildCaptions, drawCaptions } from "./captions.js";
const SHOTS = Object.assign({}, BASE, INFO, EXT, INT);
// interiors that get an out-of-focus foreground for depth
const FG = new Set(["galley", "commRoom", "treadmill", "youIntro", "lifeSupport", "quake", "printer", "washer", "clinic", "airlock", "greenhouse", "party", "shelter"]);
export { SHOTS };

// per-scene-type film look: split-tone colours (shadow / highlight offsets) and print-texture strength.
// interiors: teal shadows + warm practical highlights; exteriors: cold blue-black shadows, clean neutral-warm sun;
// infographics: restrained so the graphics stay clean. Scene .grade / shot .grade still override.
const TONE = {
  int:  { shTone: [-.018, .006, .02], hiTone: [.03, .013, -.022], split: 1, paper: .055 },
  ext:  { shTone: [-.016, -.002, .03], hiTone: [.018, .01, -.008], split: 1, paper: .045 },
  info: { shTone: [-.01, .0, .02], hiTone: [.012, .006, -.006], split: .7, paper: .035 },
};
const toneFor = s => INFO[s] ? TONE.info : (INT[s] || FG.has(s) || s === "galley" || s === "crew") ? TONE.int : TONE.ext;

// transition lengths (seconds)
const TRD = { fade: .7, soft: 1.4, whip: .42, zoom: .5, glitch: .55, flash: .3, dip: .5 };

const DEMO = { fps: 30, shots: [
  { s: "moonApproach", start: 0, end: 6 },
  { s: "poleWide", start: 6, end: 14, tr: "whip" },
  { s: "crew", start: 14, end: 20, tr: "zoom" },
  { s: "galley", start: 20, end: 28, tr: "fade" },
  { s: "kessler", start: 28, end: 37, tr: "glitch" },
  { s: "title", start: 37, end: 44, tr: "dip" },
  { s: "charsheet", start: 44, end: 48 },
] };

export async function boot(out, tlUrl) {
  const land = await (await fetch("land110.json")).json();
  let TL = DEMO;
  if (tlUrl) { try { TL = await (await fetch(tlUrl, { cache: "no-store" })).json(); } catch (e) { console.warn("no timeline, using demo"); } }
  TL.duration = TL.duration || TL.shots[TL.shots.length - 1].end;
  TL.shots.forEach((s, k) => { if (s.i === undefined) s.i = k; });
  // the WebGL post pass renders off-screen; the visible canvas is 2D so captions sit on top of the graded frame
  const glc = document.createElement("canvas"); glc.width = W; glc.height = H;
  const planets = new Planets(land), post = new Post(glc), og = out.getContext("2d", { alpha: false });
  let CAPS = []; const capsOn = new URLSearchParams(location.search).get("caps") !== "0";
  if (capsOn) { try { CAPS = buildCaptions(await (await fetch("words.json", { cache: "no-store" })).json()); } catch (e) { console.warn("no words.json: captions off"); } }
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return [c, c.getContext("2d", { alpha: false })]; };
  const [src, g] = mk(), [tmp, tg] = mk(), [tmp2, tg2] = mk();

  function drawShot(ctx, sh, t) {
    const def = SHOTS[sh.s] || SHOTS.poleWide;
    const S = new Stage(ctx); S.dof = (INT[sh.s] || sh.s === "galley" || sh.s === "crew") ? .45 : 0; S.t = t - sh.start; S.dur = sh.end - sh.start; S.p = clamp(S.t / S.dur); S.planets = planets; S.post = {}; S.sh = sh;
    ctx.save(); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    // camera breathing: a slow, tiny handheld drift on every shot so nothing is ever frozen
    const seed = (sh.i || 0) * 7.13, bx = fbm1(t * .23 + seed) * 7, by = fbm1(t * .19 + seed + 40) * 5, br = fbm1(t * .11 + seed + 80) * .0018;
    ctx.translate(W / 2, H / 2); ctx.rotate(br); ctx.scale(1.022, 1.022); ctx.translate(-W / 2 + bx, -H / 2 + by);
    CUR.dur = S.dur; CUR.t = S.t; CLOCK.t = t;
    // infographics: spread reveals across the shot so long shots never freeze, short ones still finish
    if (INFO[sh.s] && sh.s !== "chapter") { S.t *= clamp(7.5 / S.dur, .5, 1.5); }
    try { def.draw(S, sh);
      if (FG.has(sh.s)) S.layer(.5, gg => fgDepth(gg, sh.i || 0, t), { blur: 14, slot: 9 });
      if (INFO[sh.s] && sh.s !== "chapter") S.screen(gg => frame(gg, sstep(0, .8, S.t)));
    } catch (e) { console.error(sh.s, e.message); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#300"; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    const soft = INT[sh.s] || INFO[sh.s] || sh.s === "galley" || sh.s === "crew";
    return Object.assign({ th: soft ? .9 : .82, poff: (sh.i || 0) * 3.7 }, toneFor(sh.s), def.grade || {}, soft ? { bloom: Math.min((def.grade || {}).bloom ?? .55, .5) } : {}, sh.grade || {}, S.post);
  }
  // directional smear: equal-weight average of offset copies (cheap motion blur)
  function smear(ctx, imgs, blur) {
    const n = blur > 2 ? 6 : 1;
    for (let j = 0; j < n; j++) { const off = n > 1 ? (j / (n - 1) - .5) * blur : 0; ctx.globalAlpha = 1 / (j + 1);
      for (const [img, x] of imgs) ctx.drawImage(img, x + off, 0); }
    ctx.globalAlpha = 1;
  }
  function render(t) {
    const shots = TL.shots; let i = shots.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = shots.length - 1;
    const sh = shots[i], prev = shots[i - 1], into = t - sh.start, tr = i > 0 ? (sh.tr || "cut") : "cut", D = TRD[tr] || 0, k = D ? clamp(into / D) : 1;
    let grade = drawShot(g, sh, t);
    if (prev && k < 1) {
      if (tr === "fade" || tr === "soft") { drawShot(tg, prev, t); g.save(); g.globalAlpha = 1 - E.io2(k); g.drawImage(tmp, 0, 0); g.restore(); }
      if (tr === "whip") { drawShot(tg, prev, t); tg2.drawImage(src, 0, 0); const e = E.io3(k), blur = Math.sin(k * Math.PI) * 160;
        g.fillStyle = "#000"; g.fillRect(0, 0, W, H); smear(g, [[tmp, -e * W], [tmp2, (1 - e) * W]], blur); grade.expo = (grade.expo ?? 1) + Math.sin(k * Math.PI) * .15; }
      if (tr === "zoom") { drawShot(tg, prev, t); tg2.drawImage(src, 0, 0); const e = E.io2(k);
        g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const s1 = lerp(1.18, 1, e); g.save(); g.translate(W / 2, H / 2); g.scale(s1, s1); g.drawImage(tmp2, -W / 2, -H / 2); g.restore();
        const s0 = lerp(1, 1.9, E.in2(k)); g.save(); g.globalAlpha = 1 - E.io2(k); g.translate(W / 2, H / 2); g.scale(s0, s0); g.drawImage(tmp, -W / 2, -H / 2); g.restore(); }
      if (tr === "glitch") { drawShot(tg, prev, t); const R = rng(Math.floor(t * 30) + 1); const a = 1 - k;
        for (let s = 0; s < 14; s++) { if (R() > a) continue; const y = R() * H, h = 10 + R() * 90, dx = (R() - .5) * 260 * a; g.drawImage(R() < .5 ? tmp : src, 0, y, W, h, dx, y, W, h); }
        grade.ca = (grade.ca ?? .22) + 4 * a; grade.flash = Math.max(grade.flash || 0, a * .25 * (R() < .3)); }
      if (tr === "flash") grade.flash = Math.max(grade.flash || 0, (1 - k) * .9);
    }
    if (tr === "dip" && into < TRD.dip) { grade.fade = 1 - E.out2(into / TRD.dip); grade.leak = Math.max(grade.leak || 0, .5 * (1 - into / TRD.dip)); }
    const nx = shots[i + 1]; if (nx && nx.tr === "dip" && sh.end - t < TRD.dip) grade.fade = Math.max(grade.fade || 0, E.in2(1 - (sh.end - t) / TRD.dip));
    if (t < .6) grade.fade = Math.max(grade.fade || 0, 1 - t / .6);
    if (t > TL.duration - 1.5) grade.fade = Math.max(grade.fade || 0, (t - (TL.duration - 1.5)) / 1.5);
    // cinematic letterbox for chapter cards, the title and the final shot
    const dur = sh.end - sh.start, lb = sh.s === "chapter" || sh.s === "title" || sh.s === "beachMoon" ? sstep(0, .6, into) * (1 - sstep(dur - .4, dur, into)) : 0;
    if (lb > 0) { const bh = H * .1 * lb; g.fillStyle = "#000"; g.fillRect(0, 0, W, bh); g.fillRect(0, H - bh, W, bh); }
    post.run(src, grade, t);
    og.drawImage(glc, 0, 0);
    if (CAPS.length) drawCaptions(og, CAPS, t);
  }
  window.TL = TL; window.render = render; window.SHOTS = SHOTS;
  window.frame = (t, q = .92) => { render(t); return out.toDataURL("image/jpeg", q); };
  window.ready = true;
  return TL;
}
