// exterior + space scenes: surface, launches, landers, debris, eclipse, Earth return
import { W, H, TAU, clamp, lerp, E, inv, sstep, rgba, shade, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, rng, fbm1, fbm2, noise1, fract, cached, spline, poly } from "./core.js";
import { PAL, starfield, spaceBg, sunDisc, terrainLayer, ridge, ridgeY, baseModules, rover, dustBurst, text, F, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { capSeats8 } from "./scenes_int.js";
import { person, pose, A, CREW } from "./rig.js";
import { infoBg } from "./scenes_info.js";
import { lowerThird, head, glassCard, frame, fgDepth, CUR } from "./ui.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a";
const fadeIn = (t, t0, d = .5) => sstep(t0, t0 + d, t);
const SUITL = { a: Math.PI + .25, rim: "#ffe2b8", rimA: .95, amt: .5, shadow: "#0b1022", cel: .4 };
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z, r: (a.r || 0) + b.r });

// ---------- craft
export function lander(g, x, y, s = 1, o = {}) {
  const t = o.t || 0; g.save(); g.translate(x, y); g.scale(s, s);
  if (o.thrust > 0) { const f = o.thrust * (1 + .15 * Math.sin(t * 40)); g.globalCompositeOperation = "lighter";
    g.fillStyle = lgrad(g, 0, 0, 0, 260 * f, [[0, "rgba(255,250,235,.95)"], [.3, "rgba(160,200,255,.55)"], [1, "rgba(120,160,255,0)"]]);
    g.beginPath(); g.moveTo(-22, 0); g.lineTo(22, 0); g.lineTo(46 * f, 260 * f); g.lineTo(-46 * f, 260 * f); g.fill(); glow(g, 0, 10, 120 * f, "#cfe4ff", .8); g.globalCompositeOperation = "source-over"; }
  g.strokeStyle = "#8a8f98"; g.lineWidth = 7; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 50, -60); g.lineTo(sd * 110, 30); g.stroke(); g.fillStyle = "#6c717a"; ell(g, sd * 110, 32, 22, 6); g.fill(); }
  g.fillStyle = "#3b3f47"; g.beginPath(); g.moveTo(-28, -10); g.lineTo(28, -10); g.lineTo(18, 8); g.lineTo(-18, 8); g.fill();
  g.fillStyle = lgrad(g, -80, 0, 80, 0, [[0, "#f4f1ea"], [.6, "#c9c4ba"], [1, "#7d7a73"]]); rr(g, -80, -120, 160, 112, 18); g.fill();
  g.fillStyle = "#d8a63a"; rr(g, -86, -40, 172, 30, 8); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-86, -40, 172, 5);
  g.fillStyle = lgrad(g, -60, -200, 60, -120, [[0, "#ffffff"], [1, "#a9a59d"]]); g.beginPath(); g.moveTo(-60, -120); g.lineTo(-40, -190); g.quadraticCurveTo(0, -214, 40, -190); g.lineTo(60, -120); g.fill();
  g.fillStyle = "#1c2636"; rr(g, -26, -176, 52, 30, 10); g.fill(); g.fillStyle = "rgba(150,200,255,.5)"; rr(g, -20, -172, 16, 10, 4); g.fill();
  if (o.cargo) { g.fillStyle = PAL.red; g.fillRect(-80, -80, 160, 10); }
  g.restore();
}
// cached launcher art: white core with black interstage, frost on the LOX tank, folded legs, grid fins, crew capsule + abort tower.
// key light warm from the right (sunset), cool sky fill from the left; origin = engine plane, nose at y = -880
function rocketArt(night) {
  const SC = 2; return cached("xr:" + (night ? "n" : "d"), 240 * SC, 940 * SC, (s) => {
    s.scale(SC, SC); s.translate(120, 900); const R = rng(4);
    const body = (y0, y1, w2, c) => { s.fillStyle = lgrad(s, -w2, 0, w2, 0, c); s.fillRect(-w2, y0, w2 * 2, y1 - y0); };
    const white = night ? [[0, "#3a4458"], [.35, "#9aa3b4"], [.75, "#d6dae2"], [1, "#e8d2c0"]] : [[0, "#6a6e86"], [.3, "#c9ccd6"], [.72, "#f4f2ee"], [.9, "#ffe2c4"], [1, "#d8a888"]];
    const black = [[0, "#0c0d10"], [.6, "#2a2c33"], [.9, "#4a3a34"], [1, "#2a2420"]];
    // engines + skirt
    for (const ex of [-22, 0, 22]) { s.fillStyle = lgrad(s, ex - 10, 0, ex + 10, 0, [[0, "#2a2630"], [.5, "#8a7a70"], [1, "#2a2630"]]); s.beginPath(); s.moveTo(ex - 7, -4); s.lineTo(ex + 7, -4); s.lineTo(ex + 11, 22); s.lineTo(ex - 11, 22); s.closePath(); s.fill(); }
    body(-70, 0, 38, black);
    // first stage
    body(-560, -70, 36, white);
    s.fillStyle = "rgba(150,180,230,.18)"; for (let i = 0; i < 26; i++) { const yy = -470 + R() * 160; s.fillRect(-36, yy, 72, 1 + R() * 3); }
    s.strokeStyle = "rgba(40,40,60,.22)"; s.lineWidth = 1; for (let yy = -500; yy < -70; yy += 62) { s.beginPath(); s.moveTo(-36, yy); s.lineTo(36, yy); s.stroke(); }
    s.fillStyle = "rgba(60,64,80,.35)"; s.fillRect(-30, -540, 5, 470);
    s.fillStyle = PAL.red; s.fillRect(-36, -300, 72, 6); s.fillStyle = "#1c2030"; s.fillRect(-36, -292, 72, 3);
    s.save(); s.translate(4, -200); s.rotate(-Math.PI / 2); s.fillStyle = night ? "rgba(20,24,36,.6)" : "rgba(30,34,48,.55)"; s.font = "700 15px " + F.display; s.textAlign = "center"; s.fillText("LUNAR  CREW  4", 0, 0); s.restore();
    // folded landing legs
    for (const lx of [-40, 34]) { s.fillStyle = lgrad(s, lx, 0, lx + 6, 0, [[0, "#15161a"], [1, "#3a3a42"]]); s.fillRect(lx, -250, 6, 190); s.fillStyle = "#2a2c33"; s.fillRect(lx - 2, -64, 10, 10); }
    // interstage + grid fins
    body(-640, -560, 36, black);
    for (const sd of [-1, 1]) { s.fillStyle = "#1a1b20"; s.fillRect(sd > 0 ? 36 : -54, -634, 18, 26); s.strokeStyle = "#4a4c55"; s.lineWidth = 1; for (let k = 1; k < 4; k++) { s.beginPath(); s.moveTo(sd > 0 ? 36 : -54, -634 + k * 6.5); s.lineTo(sd > 0 ? 54 : -36, -634 + k * 6.5); s.stroke(); } }
    // second stage
    body(-770, -640, 36, white);
    s.strokeStyle = "rgba(40,40,60,.2)"; s.beginPath(); s.moveTo(-36, -705); s.lineTo(36, -705); s.stroke();
    // capsule: heat-shield ring, cone, windows; abort tower
    s.fillStyle = "#3a2c24"; s.fillRect(-38, -782, 76, 12);
    s.fillStyle = lgrad(s, -38, 0, 38, 0, white); s.beginPath(); s.moveTo(-38, -782); s.lineTo(-16, -850); s.lineTo(16, -850); s.lineTo(38, -782); s.closePath(); s.fill();
    s.fillStyle = "#1c2636"; s.fillRect(-12, -826, 9, 9); s.fillRect(4, -826, 9, 9);
    s.strokeStyle = night ? "#8a8f9c" : "#c9ccd4"; s.lineWidth = 2; s.beginPath(); s.moveTo(-12, -850); s.lineTo(0, -900); s.lineTo(12, -850); s.moveTo(-8, -866); s.lineTo(8, -866); s.moveTo(-5, -882); s.lineTo(5, -882); s.stroke();
    s.fillStyle = "#c62f2a"; s.fillRect(-2, -908, 4, 10);
    // edge light: warm key on the right edge, cool rim on the left
    s.globalCompositeOperation = "source-atop"; s.fillStyle = lgrad(s, -40, 0, 40, 0, [[0, "rgba(120,150,220,.25)"], [.12, "rgba(120,150,220,0)"], [.9, "rgba(255,200,150,0)"], [1, night ? "rgba(255,170,110,.25)" : "rgba(255,210,160,.45)"]]); s.fillRect(-60, -920, 120, 950);
  });
}
export function rocket(g, x, y, s = 1, o = {}) {
  const t = o.t || 0, fl = o.flame || 0; g.save(); g.translate(x, y); g.scale(s, s);
  if (fl > 0) { g.globalCompositeOperation = "lighter"; const L = 420 * fl * (1 + .08 * Math.sin(t * 50) + .04 * Math.sin(t * 83));
    g.fillStyle = lgrad(g, 0, 0, 0, L, [[0, "rgba(255,255,245,1)"], [.12, "rgba(255,230,150,.95)"], [.45, "rgba(255,130,50,.6)"], [1, "rgba(255,80,20,0)"]]);
    g.beginPath(); g.moveTo(-34, 18); g.bezierCurveTo(-64, L * .3, -22, L * .8, 0, L); g.bezierCurveTo(22, L * .8, 64, L * .3, 34, 18); g.fill();
    for (let i = 0; i < 5; i++) { const yy = 50 + i * 46 * fl; g.fillStyle = `rgba(255,250,235,${.5 * (1 - i / 5) * fl})`; ell(g, 0, yy, 16 - i * 2, 9); g.fill(); }
    glow(g, 0, 50, 300 * fl, "#ffb35a", .9); g.globalCompositeOperation = "source-over"; }
  g.drawImage(rocketArt(o.night), -120, -900, 240, 940);
  g.restore();
}
function capsuleCraft(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.rot || 0);
  if (o.chute) { for (const [cx, cy] of [[-150, -420], [0, -470], [150, -420]]) { g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -120); g.lineTo(cx - 90, cy + 40); g.moveTo(0, -120); g.lineTo(cx + 90, cy + 40); g.stroke();
    g.fillStyle = lgrad(g, cx - 110, 0, cx + 110, 0, [[0, "#e0412f"], [.5, "#ffffff"], [1, "#e0412f"]]); g.beginPath(); g.ellipse(cx, cy + 40, 110, 90, 0, Math.PI, 0); g.fill(); } }
  // cone: lit from the left, scorched toward the heat shield after re-entry
  const cone = () => { g.beginPath(); g.moveTo(-110, 0); g.lineTo(-50, -130); g.lineTo(50, -130); g.lineTo(110, 0); g.closePath(); };
  cone(); g.fillStyle = lgrad(g, -110, 0, 110, 0, [[0, "#f6f4f0"], [.55, "#cbc7bf"], [1, "#5f5c56"]]); g.fill();
  g.save(); cone(); g.clip();
  if (o.gold) { g.fillStyle = lgrad(g, 0, -130, 0, 0, [[0, "rgba(60,40,25,0)"], [.55, "rgba(60,40,25,.18)"], [1, "rgba(40,25,15,.55)"]]); g.fillRect(-120, -140, 240, 150); }
  g.strokeStyle = "rgba(40,40,50,.2)"; g.lineWidth = 1.5; for (let i = 1; i < 5; i++) { const yy = -i * 26; g.beginPath(); g.moveTo(-130, yy); g.lineTo(130, yy); g.stroke(); } for (let c = -3; c <= 3; c++) { g.beginPath(); g.moveTo(c * 30, 0); g.lineTo(c * 14, -130); g.stroke(); }
  g.fillStyle = "#3a3d46"; for (const [rx, ry] of [[-74, -40], [70, -44]]) { rr(g, rx - 7, ry - 5, 14, 10, 2); g.fill(); }
  g.restore();
  g.fillStyle = "#4a3a2c"; rr(g, -116, -6, 232, 22, 10); g.fill(); g.fillStyle = lgrad(g, -116, 0, 116, 0, [[0, "#6a5240"], [1, "#2a1e16"]]); rr(g, -112, 4, 224, 10, 5); g.fill();
  g.fillStyle = "#1c2636"; poly(g, [[-36, -98], [-14, -98], [-16, -76], [-38, -76]]); g.fill(); poly(g, [[14, -98], [36, -98], [38, -76], [16, -76]]); g.fill();
  g.fillStyle = "rgba(150,200,255,.45)"; poly(g, [[-33, -95], [-22, -95], [-23, -88], [-34, -88]]); g.fill();
  g.fillStyle = "#9aa1ab"; rr(g, -30, -140, 60, 12, 4); g.fill(); g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(-48, -130, 96, 4);
  if (o.gold) { g.fillStyle = PAL.red; g.fillRect(-92, -34, 184, 5); }
  g.strokeStyle = "rgba(255,244,225,.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-108, -4); g.lineTo(-49, -128); g.stroke();
  g.restore();
}
function satellite(g, x, y, s = 1, rot = 0, col = "#d8a63a") {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const silver = col !== "#d8a63a";
  for (const sd of [-1, 1]) { g.strokeStyle = "#8a8f98"; g.lineWidth = 4; g.beginPath(); g.moveTo(sd * 40, 0); g.lineTo(sd * 72, 0); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(sd * 40, -6); g.lineTo(sd * 72, 6); g.moveTo(sd * 40, 6); g.lineTo(sd * 72, -6); g.stroke();
    for (let k = 0; k < 3; k++) { const px = sd > 0 ? 72 + k * 44 : -72 - (k + 1) * 44; g.fillStyle = lgrad(g, px, -32, px + 44, 32, [[0, "#4f7bc4"], [.45, "#1f3563"], [1, "#0c1630"]]); g.fillRect(px, -32, 42, 64);
      g.strokeStyle = "rgba(170,200,250,.4)"; g.lineWidth = 1; for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(px + j * 10.5, -32); g.lineTo(px + j * 10.5, 32); g.stroke(); } for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(px, -32 + j * 10.7); g.lineTo(px + 42, -32 + j * 10.7); g.stroke(); }
      g.strokeStyle = "#b9bec6"; g.lineWidth = 2; g.strokeRect(px, -32, 42, 64); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(px, -32, 42, 10); } }
  // bus: crinkled foil
  g.fillStyle = silver ? lgrad(g, -40, -40, 40, 40, [[0, "#f2f4f7"], [.5, "#a9b0ba"], [1, "#4a505a"]]) : lgrad(g, -40, -40, 40, 40, [[0, "#ffe08a"], [.45, "#c99a3a"], [1, "#4a3410"]]); rr(g, -40, -38, 80, 76, 6); g.fill();
  const R = rng(silver ? 5 : 9); g.save(); rr(g, -40, -38, 80, 76, 6); g.clip(); for (let i = 0; i < 26; i++) { const px = -40 + R() * 80, py = -38 + R() * 76; g.fillStyle = R() < .5 ? "rgba(255,250,230,.25)" : "rgba(30,20,5,.22)"; poly(g, [[px, py], [px + 6 + R() * 12, py + (R() - .5) * 8], [px + (R() - .5) * 8, py + 6 + R() * 12]]); g.fill(); } g.restore();
  g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-40, 0); g.lineTo(40, 0); g.stroke();
  g.fillStyle = "#2a2d33"; rr(g, -14, 38, 28, 10, 2); g.fill(); g.fillStyle = "#9aa1ab"; g.fillRect(-4, 48, 8, 10);
  // dish + whip antennas
  g.strokeStyle = "#9aa1ab"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -38); g.lineTo(0, -52); g.stroke();
  g.fillStyle = lgrad(g, -28, -70, 28, -50, [[0, "#ffffff"], [1, "#8a8f98"]]); ell(g, 0, -58, 28, 10); g.fill(); g.fillStyle = "#b9bec6"; ell(g, 0, -56, 20, 6); g.fill();
  g.strokeStyle = "#c9cdd4"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(30, -38); g.lineTo(44, -74); g.moveTo(-30, 38); g.lineTo(-40, 70); g.stroke();
  // Earth glow from below on the underside
  g.fillStyle = lgrad(g, 0, 10, 0, 38, [[0, "rgba(80,150,255,0)"], [1, "rgba(80,150,255,.35)"]]); rr(g, -40, 10, 80, 28, 6); g.fill();
  g.restore();
}
// a fragment of satellite: an irregular shard of foil, panel or metal
function shard(g, x, y, s, rot, kind, glint) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = kind === 0 ? lgrad(g, -1, -1, 1, 1, [[0, "#e8c060"], [1, "#6a4a14"]]) : kind === 1 ? lgrad(g, -1, -1, 1, 1, [[0, "#3a5c9a"], [1, "#0c1630"]]) : kind === 2 ? lgrad(g, -1, -1, 1, 1, [[0, "#dfe3e8"], [1, "#4a505a"]]) : lgrad(g, -1, -1, 1, 1, [[0, "#7d828b"], [1, "#1a1c22"]]);
  g.beginPath(); g.moveTo(-1, -.6); g.lineTo(.9, -.8); g.lineTo(1.1, .3); g.lineTo(.1, .9); g.lineTo(-.9, .5); g.closePath(); g.fill();
  if (glint > 0) { g.fillStyle = `rgba(255,250,230,${glint})`; g.beginPath(); g.moveTo(-1, -.6); g.lineTo(.9, -.8); g.lineTo(.2, -.1); g.closePath(); g.fill(); }
  g.restore();
}

// ---------- shared lunar landscape; returns ground height function of the near layer
// terrain drawn lit and/or dark: a continuous `lit` (0..1) cross-fades the two cached versions (dusk)
function terr2(g, name, lit, mk) {
  if (lit < 1) terrainLayer(g, name + "D", mk(false));
  if (lit > 0) { const a = g.globalAlpha; g.globalAlpha = a * lit; terrainLayer(g, name + "L", mk(true)); g.globalAlpha = a; }
}
function terr2X(g, name, lit, mk) {
  if (lit < 1) terrX(g, name + "D", mk(false));
  if (lit > 0) { const a = g.globalAlpha; g.globalAlpha = a * lit; terrX(g, name + "L", mk(true)); g.globalAlpha = a; }
}
export function lunar(S, o = {}) {
  const t = S.t, sunA = o.sunA ?? 1;
  const lit = o.lit ?? (sunA > .3 ? 1 : 0), sd = o.sunDir ?? -1;
  S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, o.starSeed || 5, 1100, W * 1.6, H * 1.6, o.stars ?? .55); milky(g, (o.stars ?? .55) * .9 - .1); if (o.sky) o.sky(g); });
  if (o.earth !== 0) S.layer(14, g => earthX(g, S, o.ex ?? W * .74, o.ey ?? H * .37, o.er ?? 62));
  if (sunA > 0) S.layer(12, g => sunX(g, o.sx ?? W * .06, o.sy ?? H * .43, o.sr || 18, sunA));
  S.layer(10, g => { const m = L => ({ seed: 13, y: H * .5, amp: 115, n: 8, sun: sd, lit: L ? 1 : .18, light: L ? "#ffe6c0" : "#9fb2d0", dark: L ? "#16161d" : "#0b0c12", peaks: [[W * .42, .95, 260], [W * .62, .7, 200], [W * 1.05, .85, 300]] });
    if (lit < 1) massif(g, "polD", m(false)); if (lit > 0) { const a = g.globalAlpha; g.globalAlpha = a * lit; massif(g, "polL", m(true)); g.globalAlpha = a; } });
  S.layer(8, g => terr2X(g, "far", lit, L => ({ seed: 2, y: H * .52, amp: 60, col: L ? "#4e4b47" : "#24242a", mid: L ? "#3c3a37" : "#1c1c21", hi: L ? "#bdb4a4" : "#4c4e58", lo: "#100f12", sun: sd, lit: L ? 1 : 0, craters: 26, rocks: 10, peb: .4, swells: 4, tex: .8, light: L ? "#ffe7c2" : "#9fb2d0", fall: .1 })));
  S.layer(4, g => { terr2X(g, "mid", lit, L => ({ seed: 5, y: H * .62, amp: 70, col: L ? "#69655f" : "#30303a", mid: L ? "#55524d" : "#26262e", hi: L ? "#e6dccb" : "#666a76", lo: "#141316", sun: sd, lit: L ? 1 : 0, craters: 34, rocks: 22, light: L ? "#fff0d4" : "#a8bad6", fall: .2 })); if (o.mid) o.mid(g, x => ridgeY(5, H * .62, 70, x)); });
  S.layer(1.6, g => { terr2X(g, "near", lit, L => ({ seed: 9, y: H * .84, amp: 60, col: L ? "#76716a" : "#383840", mid: L ? "#5f5b55" : "#2c2c34", hi: L ? "#f2e8d6" : "#747884", lo: "#121114", sun: sd, lit: L ? 1 : 0, craters: 22, rocks: 30, cscale: 1.7, peb: 1.4, slen: 7, light: L ? "#fff3df" : "#b0c2dc", fall: .35 })); if (o.near) o.near(g, x => ridgeY(9, H * .84, 60, x) + 18); });
  return x => ridgeY(9, H * .84, 60, x) + 18;
}
// back-lit suit (figure between camera and a light source): dark slate body, crisp bright rim
const BACKLIT = (rim = "#cfe4ff", a = Math.PI + .3) => ({ a, rim, rimA: 1, amt: .55, shadow: "#03050c", tint: "#0e1830", tintA: .58, cel: .25 });
// small chip: rounded label with accent dot (screen space)
function chip(g, x, y, label, col, a = 1, align = "left") {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `700 26px ${F.display}`; g.letterSpacing = "4px"; const w = g.measureText(label).width + 64; g.letterSpacing = "0px";
  const x0 = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  g.fillStyle = "rgba(6,10,22,.72)"; rr(g, x0, y - 26, w, 52, 26); g.fill(); g.strokeStyle = rgba(col, .55); g.lineWidth = 1.5; g.stroke();
  circle(g, x0 + 26, y, 6); g.fillStyle = col; g.fill(); glow(g, x0 + 26, y, 22, col, .5);
  text(g, label, x0 + 44, y + 1, { size: 26, w: 700, align: "left", track: 4, col: "#fff" }); g.restore(); return w;
}
// lunar boot print seen at a grazing angle (small, for trails)
function printSmall(g, x, y, s, a, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s * .42); g.globalAlpha = a;
  g.fillStyle = "rgba(20,18,20,.55)"; rr(g, -34, -15, 68, 30, 15); g.fill();
  g.strokeStyle = "rgba(255,240,220,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-26, 15); g.quadraticCurveTo(0, 19, 26, 15); g.stroke();
  g.strokeStyle = "rgba(10,10,12,.45)"; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const xx = -24 + i * 10; g.beginPath(); g.moveTo(xx, -9); g.lineTo(xx + 3, 0); g.lineTo(xx, 9); g.stroke(); }
  g.restore();
}
function fgRocks(S, o) { fgRocksX(S, 4, o); }
const hud = (g, t, a, l1, l2, col = GOLD) => lowerThird(g, t, a, l1, l2, col);

// debris cloud around a planet centred at cx,cy radius re (2D projected shells)
function debris(g, cx, cy, re, t, dens, o = {}) {
  const R = rng(o.seed || 7), n = Math.round(2600 * dens), tilt = .35;
  for (let i = 0; i < n; i++) { const rad = re * (1.06 + Math.pow(R(), 2) * .5), inc = (R() - .5) * 2.4, w = (.25 + R() * .3) * (re * 1.2 / rad), th = R() * TAU + w * t * .5;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad, y = z * Math.sin(inc), z2 = z * Math.cos(inc), yy = y * Math.cos(tilt) - z2 * Math.sin(tilt), zz = y * Math.sin(tilt) + z2 * Math.cos(tilt);
    if (zz < 0 && Math.hypot(x, yy) < re) continue; if ((zz > 0) !== !!o.front) continue; if (o.skip && o.skip(cx + x, cy + yy)) continue;
    const hot = o.hot && R() < .5; g.fillStyle = hot ? "rgba(255,170,110,.9)" : `rgba(${200 + R() * 55 | 0},${190 + R() * 50 | 0},${180 + R() * 40 | 0},${.5 + R() * .5})`; const sz = 1.4 + R() * 1.8; g.fillRect(cx + x - sz / 2, cy + yy - sz / 2, sz, sz); }
}

export const EXT = {
  surface: {
    grade: { bloom: .6, temp: .05, con: 1.12, sat: 1.05, vig: .62 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, who = sh.who || "stand", dusk = sh.dusk, flare = sh.flare, star = sh.star;
      S.cam = camAt(sh.cam || "driftR", p, E.io2); if (who === "fall" || who === "slip") S.cam = add(S.cam, shake(t, 6, .6));
      // dusk: the sun slides down behind the far mountains and the whole landscape cools
      const set = dusk ? E.io2(inv(D * .08, D * .62, t)) : 0, lit = dusk ? 1 - E.io2(inv(D * .3, D * .7, t)) : 1;
      const starX = lerp(W * .16, W * .8, E.io2(p)), starY = H * .2 - Math.sin(p * Math.PI) * 60;
      const gy = lunar(S, { earth: sh.earth ?? 1, sunA: dusk ? 1 - E.in2(inv(D * .45, D * .7, t)) : 1, lit, sx: dusk ? W * .2 : undefined, sy: dusk ? lerp(H * .36, H * .5, set) : undefined, sr: flare ? 26 : 18, stars: star ? 1 : dusk ? lerp(.55, .9, set) : .55,
        sky: g => {
          if (star) { // the rescue capsule: a bright moving point with a faint trail and a tracking bracket
            g.save(); g.globalCompositeOperation = "lighter"; const n = 26; for (let i = 1; i < n; i++) { const q = E.io2(clamp(p - i * .006)), x = lerp(W * .16, W * .8, q), y = H * .2 - Math.sin(clamp(p - i * .006) * Math.PI) * 60;
              g.fillStyle = `rgba(255,236,190,${.35 * (1 - i / n)})`; circle(g, x, y, 2.6 * (1 - i / n) + .6); g.fill(); } g.restore();
            const tw = .85 + .15 * Math.sin(t * 9); glow(g, starX, starY, 90, "#fff1c8", .55 * tw); glow(g, starX, starY, 26, "#ffffff", .9); circle(g, starX, starY, 4.5); g.fillStyle = "#fff"; g.fill();
            const a = fadeIn(t, D * .25, .6); if (a > 0) { g.strokeStyle = rgba(GOLD, .8 * a); g.lineWidth = 2; const b = 34; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(starX + sx * b, starY + sy * (b - 12)); g.lineTo(starX + sx * b, starY + sy * b); g.lineTo(starX + sx * (b - 12), starY + sy * b); g.stroke(); }
              text(g, "RESCUE CAPSULE", starX + 50, starY - 14, { size: 18, w: 700, track: 4, align: "left", col: GOLD, a }); text(g, "INBOUND", starX + 50, starY + 12, { size: 15, w: 400, track: 3, align: "left", col: "rgba(255,255,255,.7)", a }); } }
          if (flare) { // radiation streaks racing in from the sun side
            g.save(); g.globalCompositeOperation = "lighter"; const R = rng(8); for (let i = 0; i < 60; i++) { const sp = 1 + R() * 1.5, ph = fract(t * .5 * sp + R()), y0 = R() * H * .75, x = lerp(-200, W * 1.2, ph), y = y0 + (x - W * .06) * .05;
              g.strokeStyle = `rgba(255,${120 + R() * 80 | 0},80,${.35 * Math.sin(ph * Math.PI) * fadeIn(t, .4)})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 140 * sp, y - 7 * sp); g.lineTo(x, y); g.stroke(); } g.restore(); } },
        mid: (g, my) => {
          if (sh.pad) { // landing pad (left) and the base a full kilometre away (right)
            const px = W * .3, py = my(px) + 16, bx = W * .78;
            g.fillStyle = "#3e3c39"; ell(g, px, py, 200, 26); g.fill(); g.strokeStyle = rgba(GOLD, .9); g.lineWidth = 3; ell(g, px, py, 150, 19); g.stroke(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; ell(g, px, py, 60, 8); g.stroke();
            landerX(g, px, py - 6, .34, { t }); basePro(g, bx, my(bx) + 8, .2, { t, win: .9 });
            // the blast sheet: dust sprayed flat and fast, long after the landing it still streaks the scene early in the shot
            const bl = 1 - inv(D * .05, D * .4, t); if (bl > 0) { const R = rng(21); for (let i = 0; i < 160; i++) { const sd = R() < .5 ? -1 : 1, ph = fract(t * (.9 + R()) + R()), xx = px + sd * (120 + ph * (500 + R() * 900)), yy = py - 4 - R() * 26 * ph;
              g.strokeStyle = `rgba(230,215,195,${.55 * bl * (1 - ph)})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - sd * 60, yy + 2); g.stroke(); } }
            const k = E.io3(inv(D * .35, D * .75, t)); if (k > 0) { const y = Math.min(py, my(bx)) - 120, x2 = lerp(px, bx, k);
              g.strokeStyle = rgba(GOLD, .9); g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(px, y); g.lineTo(x2, y); g.stroke(); g.setLineDash([]);
              for (const xx of [px, x2]) { g.beginPath(); g.moveTo(xx, y - 16); g.lineTo(xx, y + 16); g.stroke(); }
              text(g, "1 KM", (px + x2) / 2, y - 40, { size: 54, w: 700, col: "#fff", a: k, glow: "rgba(0,0,0,.6)", glowR: 14 });
              text(g, "LANDING PAD", px, py + 52, { size: 20, w: 700, track: 5, col: GOLD, a: k }); text(g, "BASE", bx, my(bx) + 50, { size: 20, w: 700, track: 5, col: CYAN, a: k }); }
          } else basePro(g, W * .62, my(W * .62) + 8, .34, { t, win: dusk ? lerp(.8, 1.3, set) : .8, dark: dusk && lit < .5 });
        },
        near: (g, ny) => { if (who === "walk") { for (let i = 0; i < 16; i++) { const x = W * .14 + i * 92, y = ny(x) - 2 + (i % 2 ? 14 : 0); printSmall(g, x, y, .9, .85, -.05); } } } });
      const L = Object.assign({}, SUITL, dusk ? { rim: lerp(0, 1, lit) > .5 ? "#ffe2b8" : "#9fb8ff", rimA: lerp(.45, .95, lit), tint: "#1a2440", tintA: .45 * (1 - lit) } : {}, flare ? { rim: "#ffb070", tint: "#ff7a30", tintA: .12 } : {});
      S.layer(1.6, g => {
        if (who === "stand") { const n = sh.n ?? 1, ks = ["you", "cmdr", "kenji", "doc", "amara", "tomas"];
          for (let i = 0; i < n; i++) {
            const x = n === 1 ? W * .36 : n === 2 ? W * (.22 + i * .14) : W * (.13 + i * .74 / (n - 1)), sc = n === 1 ? 1.0 : n === 2 ? .92 - i * .05 : .7 - (i % 2) * .05;
            const P = A.idle(t + i * 1.7, i); if (star) { P.head = -.42; P.look = [.2, -1]; if (i === 1 || i === 4) { P.armF = [2.3 + Math.sin(t * 2 + i) * .05, .15]; P.handF = "point"; } if (i === 3) { P.armF = [1.9, 1.6]; } }
            person(g, { x, y: gy(x) + (i % 2) * 8, sc, c: CREW[ks[i % 6]], P, suit: true, slot: i % 2, face: star ? (x < starX ? 1 : -1) : i % 3 ? -1 : 1, cast: { len: sh.longShadow ? 6.5 : 2.4, dir: -1, a: sh.longShadow ? .78 : .6, sq: sh.longShadow ? .3 : .2 }, light: L }); }
          if (sh.longShadow) { const x = W * .36, gx = gy(x), k = fadeIn(t, D * .3, .8); callout(g, x + 560, gx + 12, x + 700, gx - 300, "YOUR SHADOW", "30 METRES", k); } }
        if (who === "hop") { const x = lerp(W * .18, W * .7, p); person(g, { x, y: gy(x), sc: .9, c: CREW.you, P: A.hop(t), suit: true, cast: { len: 2.4, dir: -1, a: .5, sq: .2 }, light: L }); const n = Math.floor(t * .95); for (let k = Math.max(0, n - 2); k <= n; k++) { const lx = lerp(W * .18, W * .7, (k / .95) / S.dur); dustBurst(g, lx, gy(lx), t - k / .95, 30 + k, 40, .7); } }
        if (who === "walk") { const x = lerp(W * .3, W * .56, p); person(g, { x, y: gy(x), sc: .95, c: CREW.you, P: A.walk(t, 0, .6), suit: true, cast: { len: 3, dir: -1, a: .5, sq: .2 }, light: L }); }
        if (who === "fall" || who === "slip") { const tf = who === "fall" ? 1.1 : .9, x = lerp(W * .3, W * .5, clamp(t / tf)), k = E.out3(inv(tf, tf + .5, t)) - (who === "fall" ? .35 * E.io2(inv(D * .65, D, t)) : 0);
          g.save(); g.translate(x, gy(x)); g.rotate(k * (who === "fall" ? 1.35 : -1.3)); const P = t < tf ? A.hop(t) : pose({ armF: [2.2, .4], armB: [1.8, .3], legF: [.6, .4], legB: [-.2, .3], open: .6, smile: who === "fall" ? .6 : -.2, brow: 1 });
          person(g, { x: 0, y: 0, sc: .92, c: who === "slip" ? CREW.tomas : CREW.you, P, suit: true, light: L, shadow: false }); g.restore();
          if (t > tf) dustBurst(g, x + 60, gy(x), t - tf, 77, 90, 1.3);
        }
        if (who === "rover") { const x = lerp(W * .36, W * .72, p); for (let i = 0; i < 12; i++) { const xx = x - 120 - i * 60; g.fillStyle = "rgba(20,18,22,.35)"; g.fillRect(xx, gy(xx) - 2, 40, 6); }
          roverX(g, x, gy(x) + 4, .85, { t, face: 1, bucket: true }); g.save(); g.globalCompositeOperation = "lighter"; const R = rng(5); for (let i = 0; i < 14; i++) { const tw = .5 + .5 * Math.sin(t * 4 + i * 2.1); g.fillStyle = `rgba(190,230,255,${.6 * tw})`; g.fillRect(x - 128 + R() * 50, gy(x) - 70 + R() * 12, 2.5, 2.5); } g.restore();
          if (fract(t * 2) < .5) dustBurst(g, x - 70, gy(x), fract(t * .5) * 2, 3, 30, .45); }
        if (flare) { const x = lerp(W * .2, W * .5, E.io2(inv(D * .15, D * .95, t))), base = W * .62; if (x < base - 30) person(g, { x, y: gy(x), sc: .8, c: CREW.kenji, P: A.run(t), suit: true, face: 1, cast: { len: 2.4, dir: -1, a: .5, sq: .2 }, light: L }); }
      });
      fgRocks(S);
      S.screen(g => {
        if (flare) { const k = fadeIn(t, .6); g.fillStyle = rgba("#ff3b20", .12 * k * (.6 + .4 * Math.sin(t * 6))); g.fillRect(0, 0, W, H); hud(g, t, .5, "SOLAR STORM WARNING", "30 MINUTES", RED);
          const s = Math.max(0, 1800 - Math.floor(t * 7)); text(g, String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"), W - 120, 130, { font: F.mono, size: 72, w: 700, align: "right", col: RED, a: k, glow: rgba(RED, .5), glowR: 20 });
          text(g, "TO SHELTER", W - 120, 186, { size: 22, w: 700, align: "right", track: 6, col: "rgba(255,255,255,.75)", a: k }); }
        if (dusk) { hud(g, t, 1.2, "SUN BEHIND THE MOUNTAINS", "BATTERY POWER", CYAN);
          const bk = fadeIn(t, D * .35), lvl = lerp(1, .38, E.io2(inv(D * .4, D, t))), bx = W - 300, by = 110; if (bk > 0) { g.save(); g.globalAlpha = bk;
            g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; rr(g, bx, by, 170, 70, 12); g.stroke(); g.fillStyle = "rgba(255,255,255,.8)"; rr(g, bx + 172, by + 22, 10, 26, 3); g.fill();
            g.fillStyle = lvl < .5 ? "#ff8a3d" : CYAN; rr(g, bx + 8, by + 8, 154 * lvl, 54, 7); g.fill(); text(g, "BATTERIES", bx + 85, by + 108, { size: 22, w: 700, track: 5, col: "#fff" }); g.restore(); }
          const c = fadeIn(t, D * .66); if (c > 0) { chip(g, 120, 130, "HEAT FOR THE PEOPLE", "#ff8a3d", c); text(g, "OR", 150, 192, { size: 22, w: 700, track: 6, align: "left", col: "rgba(255,255,255,.7)", a: fadeIn(t, D * .74) }); chip(g, 120, 254, "LIGHT FOR THE PLANTS", "#6be38a", fadeIn(t, D * .8)); } }
        if (who === "hop") hud(g, t, .4, "WALKING DOESN'T WORK", "SO YOU HOP", CYAN);
        if (who === "fall") { hud(g, t, .4, "FALLS BEFORE LUNCH", t < 1.3 ? "1" : "2", GOLD); }
        if (who === "slip") hud(g, t, 1.2, "THE ROVER DRIVER", "A CRACKED WRIST", RED);
        if (who === "rover") { hud(g, t, .3, "ROVER", "HAULING ICY SOIL", CYAN); const st = [["ICY SOIL", CYAN], ["WATER", "#4db8ff"], ["OXYGEN", "#6be38a"]];
          st.forEach(([l, c], i) => { const a = fadeIn(t, D * (.12 + i * .28), .5); chip(g, W - 120, 130 + i * 76, l, c, a, "right"); }); }
        if (who === "none" && !sh.pad && !dusk && !flare) hud(g, t, .5, "FULL SUNLIGHT", "A BLACK SKY", CYAN);
        if (sh.pad) hud(g, t, .5, "THE LANDING PAD", "A KILOMETRE FROM THE BASE", GOLD);
        if (who === "walk") hud(g, t, .6, "ONE LAST WALK", "THE OLD FOOTPRINTS", CYAN);
      });
      if (flare) S.post.halo = 1.2;
    },
  },
  earthHang: {
    grade: { bloom: .8, temp: -.05, con: 1.12, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, lapse = sh.wobble;
      S.cam = camAt(lapse ? { from: { z: 1.0 }, to: { z: 1.08 } } : { from: { z: 1.0, y: 10, x: -20 }, to: { z: 1.1, y: -10, x: 20 } }, p, E.io2);
      const ex = lapse ? W * .5 : W * .63, ey = lapse ? H * .42 : H * .4, er = lapse ? 250 : 215;
      // time-lapse: the stars wheel overhead, Earth stays nailed to the same spot while its phase cycles
      S.layer(Infinity, g => { spaceBg(g, "#020309"); if (lapse) { g.save(); g.translate(W * .5, H * 1.4); g.rotate(-t * .05); g.translate(-W * .5, -H * 1.4); starfield(g, 17, 1400, W * 1.6, H * 1.6, .7); milky(g, .8, -.4); g.restore(); } else { starfield(g, 17, 1400, W * 1.6, H * 1.6, .7); milky(g, .8, -.4); } });
      const ph = lapse ? -1.9 + E.io2(p) * 3.8 : 0, sun = lapse ? [Math.sin(ph), .15, Math.cos(ph)] : [-.85, .2, .5];
      S.layer(9, g => earthX(g, S, ex, ey, er, { rot: 3.1 + t * (lapse ? .4 : .03), tilt: .4, sun, lights: 1, cloudRot: t * .01 }));
      S.layer(5, g => massif(g, "hangM", { seed: 33, y: H * .79, amp: 90, n: 7, sun: -1, light: "#ffe2bc", dark: "#121219" }));
      S.layer(3, g => { terrX(g, "hangRim2", { seed: 31, y: H * .8, amp: 60, col: "#4b4844", mid: "#363431", hi: "#e6dccb", lo: "#0d0c0e", sun: -1, craters: 16, rocks: 18, light: "#ffe7c2", fall: .5, swells: 3 });
        if (sh.people) [["you", .3, 0, .82], ["cmdr", .41, 1, .76]].forEach(([k, x, i, sc]) => { const X = W * x, P = A.idle(t + i * 2, i); P.head = -.08;
          person(g, { x: X, y: ridgeY(31, H * .8, 60, X) + 14, sc, c: CREW[k], P, suit: true, view: "back", slot: i, cast: { len: 4.5, dir: 1, a: .55, sq: .16 }, light: { a: Math.PI + .2, rim: "#ffe2b8", rimA: 1, amt: .7, shadow: "#03050c", tint: "#1a2848", tintA: .42, cel: .35 } }); }); });
      S.layer(Infinity, g => { const op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, 0, W * .5, 0, [[0, "rgba(255,214,160,.10)"], [1, "rgba(255,214,160,0)"]]); g.fillRect(0, H * .55, W * .5, H * .45); g.globalCompositeOperation = op; });
      fgRocksX(S, 31, { spots: [[-60, 1.0], [W + 80, 1.1]], blur: 12 });
      if (lapse) S.screen(g => { hud(g, t, .8, "EARTH IN THE SKY", "NEVER RISES · NEVER SETS", CYAN);
        const mo = 1 + Math.min(3, Math.floor(E.io2(p) * 4)); text(g, "MONTH " + mo, W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: CYAN, a: fadeIn(t, .3) });
        text(g, "MONTH AFTER MONTH", W - 120, 172, { size: 20, w: 700, align: "right", track: 6, col: "rgba(255,255,255,.7)", a: fadeIn(t, D * .4) }); });
      else if (sh.people && sh.seg !== "A1") S.screen(g => hud(g, t, 1, "ON THE HORIZON", "LOW AND BLUE", CYAN));
    },
  },
  signal: {
    grade: { bloom: .8, vig: .6 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, mode = sh.mode || "distance"; S.cam = camAt("push", p);
      const ships = mode === "ships", ex = W * .2, mx = W * .8, cy = H * .5, er = ships ? 170 : 150, mr = ships ? 82 : 64;
      S.layer(Infinity, g => { spaceBg(g, "#03050b"); starfield(g, 22, 1300, W * 1.6, H * 1.6, .6); });
      S.layer(2, g => {
        glow(g, ex, cy, er * 2, "#3d7dff", .12);
        drawPlanet(g, S.planets, ex, cy, er, { rot: 2.2 + t * .04, tilt: .4, sun: [-.3, .2, .9], cloudRot: t * .01 });
        drawPlanet(g, S.planets, mx, cy, mr, { moon: true, rot: 1 + t * .01, tilt: -.3, sun: [-.6, .1, .8] });
        const la = fadeIn(t, .2); text(g, "EARTH", ex, cy + er + 44, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)", a: la }); text(g, "MOON", mx, cy + mr + 44, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)", a: la });
        if (ships) {
          // the base at the south pole
          const bx = mx + 8, by = cy + mr * .9; circle(g, bx, by, 6); g.fillStyle = GOLD; g.fill(); g.strokeStyle = rgba(GOLD, .7 * (1 - fract(t * .8))); g.lineWidth = 2; circle(g, bx, by, 6 + fract(t * .8) * 30); g.stroke();
          const out = [[ex + er * .75, cy - er * .66], [W / 2, cy - 400], [mx - mr * .6, cy - mr * .8]], back = [[mx - mr * .6, cy + mr * .8], [W / 2, cy + 400], [ex + er * .75, cy + er * .66]], cargo = [[ex + er, cy - 20], [W / 2, cy - 140], [mx - mr, cy - 10]];
          const u1 = E.io2(inv(1.2, 3.2, t)), u2 = E.io2(inv(3.1, 5.0, t));
          route(g, out, u1, "#ffffff", fadeIn(t, .9)); route(g, back, u2, "#7fd8ff", fadeIn(t, 2.9));
          if (u1 > 0 && u1 < 1) shipAt(g, out, u1, "crew", t); if (u2 > 0 && u2 < 1) shipAt(g, back, u2, "crew", t);
          text(g, "A SHIP BRINGS YOU", W / 2, cy - 270, { size: 30, w: 700, track: 6, a: fadeIn(t, 1.4), col: "#fff" });
          text(g, "A SHIP TAKES YOU HOME", W / 2, cy + 280, { size: 30, w: 700, track: 6, a: fadeIn(t, 3.2), col: CYAN });
          const c0 = Math.min(D - 1.6, 5.0); route(g, cargo, clamp((t - c0) / 1.2), GOLD, fadeIn(t, c0 - .2));
          for (let k = 0; k < 4; k++) { const u = (t - c0 - k * .85) / 1.7; if (u > 0 && u < 1) shipAt(g, cargo, E.io2(u), "cargo", t); }
          const ca = fadeIn(t, c0 + .2); if (ca > 0) { text(g, "CARGO LANDERS", W / 2, cy + 40, { size: 34, w: 700, track: 6, col: GOLD, a: ca }); text(g, "FOOD · EVERY FEW MONTHS", W / 2, cy + 86, { size: 22, w: 400, track: 6, col: "rgba(255,255,255,.75)", a: fadeIn(t, c0 + .6) }); }
        }
        if (mode === "distance") { const k = E.out3(inv(.2, D * .5, t)), y = cy + er + 110;
          g.strokeStyle = rgba(GOLD, .35); g.lineWidth = 2; g.setLineDash([6, 10]); g.beginPath(); g.moveTo(ex, y); g.lineTo(mx, y); g.stroke(); g.setLineDash([]);
          g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(ex, y); g.lineTo(lerp(ex, mx, k), y); g.stroke(); for (const xx of [ex, lerp(ex, mx, k)]) { g.beginPath(); g.moveTo(xx, y - 12); g.lineTo(xx, y + 12); g.stroke(); }
          text(g, "≈ " + (Math.round(400000 * k / 1000) * 1000).toLocaleString("en-US") + " KM", W / 2, y + 56, { font: F.mono, size: 52, w: 700, col: GOLD });
          const th = D * .52, hit = fadeIn(t, th, .3); if (hit > 0) { const a = t - th; for (let i = 0; i < 3; i++) { const r = er * (1.05 + fract(a * .6 + i / 3) * .9); g.strokeStyle = rgba(RED, .55 * (1 - fract(a * .6 + i / 3))); g.lineWidth = 3; circle(g, ex, cy, r); g.stroke(); }
            glow(g, ex + er * .55, cy - er * .55, 140, "#ff6a3a", hit * (.6 + .4 * Math.sin(t * 8)));
            text(g, "DAY 71", ex, cy - er - 70, { size: 46, w: 700, col: RED, a: hit, track: 4 }); }
        }
        if (mode === "delay") { // you speak on the Moon; 1.28 s later it reaches Earth; the reply takes 1.28 s back
          const T = 1.28, t0 = D * .12, t1 = t0 + T, t2 = t1 + .7, t3 = t2 + T;
          const leg = t < t1 ? 0 : t < t2 ? 1 : t < t3 ? 2 : 3, k = leg === 0 ? inv(t0, t1, t) : leg === 2 ? inv(t2, t3, t) : 0;
          const x0 = mx - mr - 10, x1 = ex + er + 10;
          g.strokeStyle = "rgba(127,216,255,.18)"; g.setLineDash([6, 12]); g.lineWidth = 2; g.beginPath(); g.moveTo(x1, cy); g.lineTo(x0, cy); g.stroke(); g.setLineDash([]);
          if ((leg === 0 && t > t0) || leg === 2) { const there = leg === 0, x = there ? lerp(x0, x1, k) : lerp(x1, x0, k), dir = there ? -1 : 1, col = there ? CYAN : GOLD;
            for (let i = 0; i < 4; i++) { g.strokeStyle = rgba(col, .8 - i * .18); g.lineWidth = 4 - i * .6; g.beginPath(); g.arc(x - dir * i * 22, cy, 22 + i * 10, dir > 0 ? -.7 : Math.PI - .7, dir > 0 ? .7 : Math.PI + .7); g.stroke(); }
            g.strokeStyle = rgba(col, .5); g.lineWidth = 3; g.beginPath(); g.moveTo(there ? x0 : x1, cy); g.lineTo(x, cy); g.stroke(); glow(g, x, cy, 70, col, .8);
            text(g, (k * T).toFixed(2) + " s", W / 2, cy + 120, { font: F.mono, size: 64, w: 700, col }); }
          if (leg === 1 || leg === 3) text(g, leg === 1 ? "A LITTLE OVER 1 s" : "…AND IT COMES BACK", W / 2, cy + 120, { font: leg === 1 ? F.mono : F.display, size: 48, w: 700, col: leg === 1 ? CYAN : GOLD });
          text(g, "“I love you.”", mx, cy - mr - 70, { font: F.serif, size: 44, w: 400, col: "#fff", a: fadeIn(t, t0 - .5, .4) });
          text(g, "you wait…", W / 2, cy - 90, { font: F.serif, size: 34, w: 400, col: "rgba(255,255,255,.6)", a: fadeIn(t, t0 + .5, .5) * (1 - fadeIn(t, t2 + .3, .4)) });
          text(g, "“I love you too.”", ex, cy - er - 60, { font: F.serif, size: 44, w: 400, col: GOLD, a: fadeIn(t, t1 + .1, .4) });
          const ba = fadeIn(t, t3, .4); if (ba > 0) { glow(g, mx, cy, mr * 2.2, GOLD, .35 * ba * (1 - inv(t3, t3 + 1.2, t))); } }
      });
      if (mode === "delay") S.screen(g => hud(g, t, .4, "CALLS HOME", "A LITTLE OVER 1 SECOND EACH WAY", CYAN));
    },
  },
  debrisEarth: {
    grade: { bloom: .8, temp: -.1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, mode = sh.mode || "grow", rk = mode === "rocket", gap = mode === "gap", life = mode === "earthLife";
      const cx = life ? W * .56 : W * .5, cy = H * .55, re = mode === "meteors" ? 1400 : life ? 480 : mode === "cleanup" ? 250 : 300;
      const ry = mode === "meteors" ? H * .55 + 1400 - 260 : life ? H * .56 : mode === "cleanup" ? H * .64 : cy;
      const dens = { grow: lerp(.15, 1, E.io2(inv(.3, D * .8, t))), rocket: 1, gap: .55, clear: lerp(.8, .25, E.io2(p)), cleanup: .45, earthLife: 0, meteors: 0 }[mode];
      // launch path (rocket / gap): from the surface, curving out through the shell
      const a0 = -1.15, path = k => { const r = re * (1 + 1.05 * k), a = a0 + .28 * k; return [cx + Math.cos(a) * r, ry + Math.sin(a) * r * .92]; };
      const kR = rk ? E.in2(inv(.2, D * .96, t)) * .8 + inv(.2, D * .96, t) * .2 : gap ? E.io2(inv(D * .55, D, t)) : 0;
      if (rk) { const [px, py] = path(kR); const f = E.io2(p) * .55; S.cam = { x: (px - W / 2) * f, y: (py - H / 2) * f, z: 1 + E.io2(p) * .45, r: 0 }; }
      else S.cam = camAt({ from: { z: 1 }, to: { z: 1.1 } }, p, E.io2);
      const dep = rk ? 1 : 5;
      const laneW = gap ? 46 * E.io2(inv(D * .08, D * .45, t)) : 0, [lx0, ly0] = path(0), [lx1, ly1] = path(1);
      const skip = laneW > 0 ? (x, y) => { const vx = lx1 - lx0, vy = ly1 - ly0, u = clamp(((x - lx0) * vx + (y - ly0) * vy) / (vx * vx + vy * vy)), dx = x - (lx0 + vx * u), dy = y - (ly0 + vy * u); return dx * dx + dy * dy < laneW * laneW; } : null;
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 14, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(dep, g => debris(g, cx, ry, re, t, dens, { skip }));
      S.layer(dep, g => drawPlanet(g, S.planets, cx, ry, re, { rot: (life ? 4.6 : 1.2) + t * .02, tilt: .4, sun: life ? [.9, .1, -.3] : [-.8, .3, .5], lights: 1, cloudRot: t * .01 }));
      S.layer(dep, g => {
        if (mode === "gap") { const k = laneW / 46;
          g.save(); g.globalCompositeOperation = "lighter"; const nx = -(ly1 - ly0), ny = lx1 - lx0, nl = Math.hypot(nx, ny), ox = nx / nl * laneW, oy = ny / nl * laneW;
          g.fillStyle = rgba("#6be38a", .07 * k); g.beginPath(); g.moveTo(lx0 + ox, ly0 + oy); g.lineTo(lx1 + ox, ly1 + oy); g.lineTo(lx1 - ox, ly1 - oy); g.lineTo(lx0 - ox, ly0 - oy); g.fill();
          g.strokeStyle = rgba("#6be38a", .75 * k); g.lineWidth = 2; g.setLineDash([12, 10]); g.lineDashOffset = -t * 30; for (const s of [1, -1]) { g.beginPath(); g.moveTo(lx0 + ox * s, ly0 + oy * s); g.lineTo(lx1 + ox * s, ly1 + oy * s); g.stroke(); } g.setLineDash([]);
          const ang = Math.atan2(ly1 - ly0, lx1 - lx0); for (let i = 0; i < 6; i++) { const u = fract(i / 6 + t * .25), x = lerp(lx0, lx1, u), y = lerp(ly0, ly1, u); g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = rgba("#6be38a", .8 * k * Math.sin(u * Math.PI)); g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -12); g.lineTo(4, 0); g.lineTo(-8, 12); g.stroke(); g.restore(); }
          g.restore();
          text(g, "THE GAP", lx1 + 40, ly1 + 10, { size: 30, w: 700, track: 8, align: "left", col: "#6be38a", a: fadeIn(t, D * .3) });
          if (kR > 0) { const [x, y] = path(kR), [x2, y2] = path(Math.max(0, kR - .02)); trail(g, path, kR, .4, "#bff5cf"); miniRocket(g, x, y, Math.atan2(y - y2, x - x2), .55, t); } }
        debris(g, cx, ry, re, t, dens, { front: true, skip });
        if (rk) { const [x, y] = path(kR), [x2, y2] = path(Math.max(0, kR - .02)), ang = Math.atan2(y - y2, x - x2), rr0 = re * (1 + 1.05 * kR);
          trail(g, path, kR, .5, "#ffe2b8"); miniRocket(g, x, y, ang, .7, t);
          // inside the shell: impacts flash around the rocket
          const inS = rr0 > re * 1.05 && rr0 < re * 1.6, R = rng(Math.floor(t * 7) + 3);
          if (inS) for (let i = 0; i < 3; i++) { const ph = fract(t * 7), hx = x + (R() - .5) * 70, hy = y + (R() - .5) * 70, a = (1 - ph) * (R() < .7 ? 1 : 0); if (a <= 0) continue;
            glow(g, hx, hy, 46 + R() * 40, R() < .5 ? "#ffd28a" : "#ffffff", a); g.strokeStyle = `rgba(255,230,180,${a})`; g.lineWidth = 2; for (let j = 0; j < 5; j++) { const aa = R() * TAU, l = 10 + R() * 24; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(aa) * l, hy + Math.sin(aa) * l); g.stroke(); } }
          S.post.flash = inS ? .06 * (fract(t * 7) < .15 ? 1 : 0) : 0; }
        if (mode === "meteors") { const R = rng(3); for (let i = 0; i < 18; i++) { const sp = .18 + R() * .2, ph = fract(t * sp + R()), th = -2.3 + R() * 1.6, r = re * (1.075 - .07 * ph), a = th + ph * .05 * (R() < .5 ? 1 : -1);
            const x = cx + Math.cos(a) * r, y = ry + Math.sin(a) * r, x2 = cx + Math.cos(a - .012) * (r + re * .012), y2 = ry + Math.sin(a - .012) * (r + re * .012), b = Math.sin(ph * Math.PI) * clamp(ph * 3);
            const gr = g.createLinearGradient(x2 - (x - x2) * 6, y2 - (y - y2) * 6, x, y); gr.addColorStop(0, "rgba(255,180,90,0)"); gr.addColorStop(1, `rgba(255,236,200,${b})`);
            g.strokeStyle = gr; g.lineWidth = 3; g.beginPath(); g.moveTo(x2 - (x - x2) * 6, y2 - (y - y2) * 6); g.lineTo(x, y); g.stroke(); glow(g, x, y, 30, "#ffb35a", b); } }
        if (mode === "cleanup") cleanupCards(g, t, D, cx, ry, re);
      });
      S.screen(g => {
        if (mode === "grow" && sh.seg === "A3") { hud(g, t, .5, "FOR FOUR YEARS", "NO ROCKET COULD REACH YOU", RED); const lk = fadeIn(t, 1.2, .6); if (lk > 0) lockIcon(g, W - 200, 190, 1, lk); }
        else if (mode === "grow") { text(g, "WEEK " + (1 + Math.min(2, Math.floor(p * 3))), W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: GOLD }); hud(g, t, .6, "PIECES OF METAL IN ORBIT", "HUNDREDS OF THOUSANDS"); }
        if (rk) { hud(g, t, .5, "EVERY LAUNCH", "FLIES STRAIGHT THROUGH IT", RED); }
        if (gap) hud(g, t, .5, "MISSION CONTROL FINDS", "A GAP", "#6be38a");
        if (mode === "clear") { hud(g, t, .5, "EVERY MONTH", "FEWER FRAGMENTS", "#6be38a"); const mo = 1 + Math.floor(E.io2(p) * 11.99); text(g, "MONTH " + mo, W - 120, 120, { font: F.mono, size: 54, w: 700, align: "right", col: "#6be38a" });
          const bx = W - 420, by = 166; g.fillStyle = "rgba(255,255,255,.12)"; rr(g, bx, by, 300, 14, 7); g.fill(); g.fillStyle = "#6be38a"; rr(g, bx, by, 300 * dens / .8, 14, 7); g.fill(); text(g, "DEBRIS IN ORBIT", W - 120, by + 44, { size: 20, w: 700, track: 6, align: "right", col: "rgba(255,255,255,.7)" }); }
        if (life) { const it = [["GPS", "PATCHY", GOLD], ["WEATHER FORECASTS", "WORSE", GOLD], ["SATELLITE TV", "DARK", RED], ["THE LIGHTS", "STAY ON", "#6be38a"]];
          it.forEach(([a, b, c], i) => { const k = E.out3(inv(D * (.1 + i * .13), D * (.1 + i * .13) + .5, t)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate((1 - k) * -40, 0); g.fillStyle = "rgba(5,8,16,.66)"; rr(g, 100, 190 + i * 124, 480, 98, 14); g.fill(); g.fillStyle = c; g.fillRect(100, 190 + i * 124, 6, 98);
            text(g, a, 132, 222 + i * 124, { size: 22, w: 400, track: 4, align: "left", col: "rgba(255,255,255,.75)" }); text(g, b, 132, 260 + i * 124, { size: 36, w: 700, align: "left", col: c }); g.restore(); });
          const lk = fadeIn(t, D * .7, .6); if (lk > 0) { const mx = W - 250, my = 230; g.save(); g.globalAlpha = lk; drawPlanet(g, S.planets, mx, my, 70, { moon: true, rot: 1, tilt: -.3, sun: [-.6, .1, .8] }); g.restore(); lockIcon(g, mx, my + 6, .9, lk);
            text(g, "FOR YOU", mx, my + 116, { size: 22, w: 400, track: 6, col: "rgba(255,255,255,.75)", a: lk }); text(g, "A LOCKED DOOR", mx, my + 156, { size: 36, w: 700, col: RED, a: lk }); } }
        if (mode === "meteors") hud(g, t, .6, "OLD FRAGMENTS BURN UP", "AS SHOOTING STARS");
      });
    },
  },
  satCollision: {
    grade: { bloom: .9, con: 1.12, vig: .7 },
    draw(S) {
      const { t, p } = S, D = S.dur, hit = 2.2; S.cam = camAt({ from: { z: 1 }, to: { z: 1.15 } }, p, E.io2); if (t > hit) S.cam = add(S.cam, shake(t, 18 * Math.max(0, 1 - (t - hit) / 1.5), 3));
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 41, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(12, g => { glow(g, W * .5, H * 1.78 - 1150, 900, "#4d8cff", .2); drawPlanet(g, S.planets, W * .5, H * 1.78, 1150, { rot: 2.4 + t * .01, tilt: .3, sun: [-.3, .6, .75], cloudRot: t * .006, lights: 1 }); });
      S.layer(1.5, g => {
        const k = clamp(t / hit), cx = W * .5, cy = H * .42;
        // the two orbits, crossing
        g.strokeStyle = "rgba(127,216,255,.18)"; g.lineWidth = 2; g.setLineDash([8, 12]); g.beginPath(); g.moveTo(-200, cy - 140); g.quadraticCurveTo(cx - 300, cy - 40, cx, cy); g.quadraticCurveTo(cx + 300, cy + 40, W + 200, cy + 60); g.stroke();
        g.strokeStyle = "rgba(255,207,90,.18)"; g.beginPath(); g.moveTo(W + 200, cy + 180); g.quadraticCurveTo(cx + 300, cy + 60, cx, cy); g.quadraticCurveTo(cx - 300, cy - 60, -200, cy - 40); g.stroke(); g.setLineDash([]);
        if (t < hit) { satellite(g, lerp(-200, cx - 60, k), lerp(cy - 120, cy, k), .9, .3 + t * .2, "#d8a63a"); satellite(g, lerp(W + 200, cx + 60, k), lerp(cy + 160, cy, k), .8, -.5 - t * .15, "#b9c3cf"); }
        else { const a = t - hit, R = rng(5), sp0 = 1 - Math.exp(-a * 1.1);
          // expanding glowing gas + a fireball core that fades fast
          glow(g, cx, cy, 700 * Math.max(0, 1 - a * .7) + 90, "#ffe2b0", Math.max(0, 1 - a * .55)); glow(g, cx + a * 40, cy, 260 + a * 160, "#ff9a5a", .35 * Math.max(0, 1 - a * .3));
          for (let i = 0; i < 380; i++) { const ang = R() * TAU, sp = 90 + Math.pow(R(), .6) * 700, drift = 50 + R() * 70, x = cx + Math.cos(ang) * sp * sp0 + a * drift, y = cy + Math.sin(ang) * sp * sp0 * .62 + a * drift * .1;
            const sz = 1.2 + Math.pow(R(), 5) * 11, kind = Math.floor(R() * 4), spin = a * (R() * 8 - 4) + R() * 6, gl = Math.pow(Math.max(0, Math.sin(spin * 2 + i)), 12);
            if (sz > 3 && a < 2.4) { g.strokeStyle = `rgba(255,${200 + R() * 50 | 0},150,${.35 * (1 - a / 2.4)})`; g.lineWidth = Math.min(3, sz * .4); g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(ang) * (30 + sz * 4) * (1 - sp0 * .6), y - Math.sin(ang) * (20 + sz * 3) * (1 - sp0 * .6)); g.stroke(); }
            shard(g, x, y, sz, spin, kind, gl); if (gl > .5 && sz > 3) glow(g, x, y, 14 + sz * 2, "#fff6e0", gl * .7); }
          // the two broken hulks tumbling apart
          satellite(g, cx - 40 - a * 70, cy - 20 - a * 30, .55, .3 + a * 1.2, "#d8a63a"); satellite(g, cx + 50 + a * 90, cy + 26 + a * 26, .45, -.5 - a * 1.6, "#b9c3cf"); }
      });
      S.post.flash = t > hit ? Math.max(0, 1 - (t - hit) / .35) * .9 : 0;
      S.screen(g => { hud(g, t, .4, "LOW EARTH ORBIT", "TWO OLD SATELLITES COLLIDE");
        const a1 = fadeIn(t, D * .76); if (a1 > 0) { text(g, "≈ 8 KM / S", W - 120, 130, { font: F.mono, size: 64, w: 700, align: "right", col: GOLD, a: a1 }); text(g, "EVERY FRAGMENT", W - 120, 190, { size: 22, w: 700, track: 6, align: "right", col: "rgba(255,255,255,.75)", a: a1 }); }
      });
    },
  },
  launch: {
    grade: { bloom: .5, th: .9, temp: .1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, ph = sh.phase || "pad", night = ph === "night";
      const lift = ph === "liftoff" ? Math.max(0, t - 1.4) : ph === "night" ? Math.max(0, t - 1) : 0;
      S.cam = camAt(ph === "ascent" ? { from: { z: 1, y: -40 }, to: { z: 1.05, y: -80 } } : { from: { z: 1 }, to: { z: 1.08 } }, p);
      if (ph === "liftoff" || ph === "night" || ph === "ascent") S.cam = add(S.cam, shake(t, ph === "ascent" ? 6 : 14 * clamp(lift), 2.5));
      const ry = ph === "ascent" ? H * .55 : H * .86 - lift * lift * 60;
      S.layer(Infinity, g => {
        const top = ph === "ascent" ? lerp(0, 1, p) : 0;
        g.fillStyle = night ? lgrad(g, 0, -H, 0, H, [[0, "#02040c"], [.8, "#0a1430"], [1, "#16244a"]]) : lgrad(g, 0, -H, 0, H, [[0, mix3("#14203c", "#05070f", top)], [.55, mix3("#5a4268", "#0b1430", top)], [.82, mix3("#d8794a", "#1a2a50", top)], [1, mix3("#ffb070", "#2a4a80", top)]]); g.fillRect(-W, -H, W * 3, H * 3);
        if (night || top > .5) { starfield(g, 51, 900, W * 1.6, H * 1.6, night ? .8 : top - .4); if (night) milky(g, .5, -.6); }
        if (!night) { const sa = 1 - top; if (sa > 0) { glow(g, W * .84, H * .86, 700, "#ff9a50", .35 * sa); glow(g, W * .84, H * .86, 160, "#ffd9a0", .7 * sa); circle(g, W * .84, H * .86, 40); g.fillStyle = `rgba(255,236,200,${sa})`; g.fill(); }
          // high cirrus catching the last light
          g.save(); g.globalAlpha = 1 - top; const R = rng(14); for (let i = 0; i < 9; i++) { const y = H * (.12 + R() * .5), x = ((R() * W * 1.6 + t * (6 + R() * 6) * (ph === "ascent" ? -30 : 1)) % (W * 1.8)) - W * .3, w = 300 + R() * 600, hh = 6 + R() * 12;
            g.fillStyle = lgrad(g, x, 0, x + w, 0, [[0, "rgba(255,190,150,0)"], [.5, `rgba(255,${180 + R() * 40 | 0},${140 + R() * 40 | 0},${.25 + R() * .25})`], [1, "rgba(255,190,150,0)"]]); ell(g, x + w / 2, y, w / 2, hh); g.fill(); } g.restore(); }
        if (ph === "ascent") { g.fillStyle = lgrad(g, 0, H * .7, 0, H * 1.3, [[0, "rgba(120,180,255,0)"], [1, `rgba(120,180,255,${.35 * top})`]]); g.fillRect(-W, H * .7, W * 3, H); }
      });
      if (ph !== "ascent") S.layer(6, g => { const hz = H * .86;
        // far coastline, ocean with glitter (dusk) or scattered lights (night)
        g.fillStyle = night ? "#060a14" : "#2a2436"; g.beginPath(); g.moveTo(-W, hz); for (let x = -W; x < W * 2; x += 60) g.lineTo(x, hz - 6 - Math.abs(fbm1(x * .002 + 3)) * 34); g.lineTo(W * 2, hz + 40); g.lineTo(-W, hz + 40); g.fill();
        g.fillStyle = night ? lgrad(g, 0, hz, 0, H, [[0, "#0e1a2e"], [1, "#04070e"]]) : lgrad(g, 0, hz, 0, H, [[0, "#7a6a80"], [.3, "#3c4a6a"], [1, "#1a2238"]]); g.fillRect(-W, hz + 8, W * 3, H);
        const R = rng(6); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 70; i++) { const y = hz + 12 + Math.pow(R(), 1.5) * 120, x = night ? R() * W * 1.4 - W * .2 : W * .84 + (R() - .5) * (40 + (y - hz) * 2.4), a = .3 + .4 * Math.sin(t * 3 + i);
          g.fillStyle = night ? `rgba(255,200,130,${.25 * R()})` : `rgba(255,220,170,${a * .5})`; g.fillRect(x, y, night ? 2 : 10 + R() * 30, 1.5); } g.restore(); });
      S.layer(1.4, g => {
        const x = W * .5;
        if (ph !== "ascent") padTower(g, x, H * .86, night, t, ph === "pad" ? 0 : clamp((t - .4) / 1.2));
        const fl = ph === "pad" ? 0 : ph === "ascent" ? .8 : clamp((t - .6) / .8);
        if (ph === "ascent") { // the plume trail: hot core near the engines, cooling into a long contrail below
          g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 40; i++) { const yy = ry + 240 + i * 34, w = 14 + i * 5 + Math.sin(i * .9 + t * 3) * 4, a = (1 - i / 40); g.fillStyle = `rgba(255,${200 - i * 2},${150 - i * 2},${.16 * a})`; ell(g, x + Math.sin(i * .35 + t * .8) * i * .8, yy, w, 26); g.fill(); } g.restore();
          for (let i = 0; i < 26; i++) { const yy = ry + 380 + i * 46; g.fillStyle = `rgba(236,230,236,${.16 * (1 - i / 26)})`; circle(g, x + Math.sin(i * .5 + t * .5) * i * 1.4, yy, 22 + i * 5); g.fill(); } }
        rocket(g, x, ry, ph === "ascent" ? .55 : .9, { t, flame: fl, night });
        // smoke clouds billowing from the pad
        if (ph !== "pad" && ph !== "ascent") { const R = rng(9), DD = S.dur, ps = [];
          for (let i = 0; i < 64; i++) { const sd = R() < .5 ? -1 : 1, t0 = .5 + R() * 1.4, sp = .55 + R() * .9, rr0 = R(), ry0 = R(), age = Math.max(0, t - t0), u = 1 - Math.exp(-age * sp / Math.max(2.5, DD * .35));
            if (age <= 0) continue; const r = (50 + rr0 * 110) * (.35 + u * 1.9), xx = x + sd * (50 + u * (260 + rr0 * 820)), yy = H * .86 - 10 - ry0 * 170 * u - r * .25 + Math.sin(t * .4 + i) * 6; ps.push([yy, xx, r, u, i]); }
          ps.sort((a, b) => a[0] - b[0]);
          for (const [yy, xx, r, u, i] of ps) { const lit = night ? [150, 112, 92] : [222, 206, 196], dk = night ? [52, 40, 40] : [118, 108, 112];
            const gr = g.createRadialGradient(xx - r * .25, yy - r * .4, r * .1, xx, yy, r);
            gr.addColorStop(0, `rgba(${lit},.95)`); gr.addColorStop(.65, `rgba(${dk.map((c, k) => (c + lit[k]) >> 1)},.9)`); gr.addColorStop(1, `rgba(${dk},0)`);
            g.fillStyle = gr; circle(g, xx, yy, r); g.fill();
            const f = (1 - u) * fl; if (f > .02) { g.fillStyle = `rgba(255,${night ? 140 : 160},70,${.35 * f})`; circle(g, xx, yy + r * .35, r * .7); g.fill(); } }
          glow(g, x, H * .84, 420, "#ffb35a", .45 * fl); }
        if (ph === "pad") { const R = rng(2); for (let i = 0; i < 14; i++) { const a = fract(t * .3 + R()), xx = x + 30 + (R() - .5) * 30 + a * 90, yy = H * .86 - 330 - R() * 120 - a * 50; g.fillStyle = `rgba(255,255,255,${.25 * (1 - a)})`; circle(g, xx, yy, 20 + a * 60); g.fill(); } }
      });
      S.screen(g => {
        if (ph === "pad") { text(g, "LAUNCH PAD · FLORIDA", 120, 110, { size: 26, w: 400, track: 6, align: "left", a: fadeIn(t, .3) * .85 }); text(g, "T−" + Math.max(0, 10 - Math.floor(t * 1.4)), W - 120, 120, { font: F.mono, size: 64, w: 700, align: "right", col: GOLD }); }
        if (ph === "ascent") { const g0 = S.dur * .6, gF = lerp(1, 3, E.out3(clamp((t - g0 - .25) / .9))); hud(g, t, g0, "PUSHED INTO YOUR SEAT", gF.toFixed(1) + " × YOUR WEIGHT", gF > 2.5 ? RED : GOLD); chip(g, 120, 130, "TALLER THAN A 30-STOREY BUILDING", GOLD, fadeIn(t, .3) * (1 - fadeIn(t, S.dur * .62))); }
        if (ph === "night") hud(g, t, .6, "THE RESCUE", "EXTRA SHIELDING", GOLD);
        if (ph === "liftoff") { const k = fadeIn(t, .3); text(g, "LIFTOFF", W - 120, 120, { size: 44, w: 700, align: "right", track: 10, a: k * fadeIn(t, 1.4) }); }
      });
      if (ph === "liftoff") S.post.flash = Math.max(0, .25 - Math.abs(t - .9)) * 1.6;
    },
  },
  capsuleOut: {
    grade: { bloom: .8, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, home = sh.home;
      S.cam = camAt(home ? { from: { z: 1 }, to: { z: 1.14, x: 40, y: 20 } } : { from: { z: 1, x: -30 }, to: { z: 1.1, x: 30 } }, p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 61, 1500, W * 1.6, H * 1.6, .7); });
      if (home) {
        // re-entry: the capsule falls toward a huge Earth, heat shield first, a plasma sheath building around it
        const ex = W * .74, ey = H * 1.05, er = 640;
        S.layer(6, g => { glow(g, ex, ey, er * 1.5, "#4d8cff", .18); drawPlanet(g, S.planets, ex, ey, er, { rot: 4.4 + t * .03, tilt: .4, sun: [-.7, .45, .55], cloudRot: t * .01, lights: 1 }); });
        S.layer(1.5, g => { const k = E.in2(p), x = lerp(W * .22, W * .4, k), y = lerp(H * .26, H * .42, k), dx = .78, dy = .62, rot = Math.atan2(-dx, dy), heat = E.in2(inv(D * .15, D, t));
          g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 40; i++) { const d = 40 + i * 12, w = 70 + i * 4.5; g.fillStyle = `rgba(255,${150 - i * 2},${70 - i},${.09 * heat * (1 - i / 40)})`; ell(g, x - dx * d, y - dy * d, w, w * .6, Math.atan2(dy, dx)); g.fill(); } g.restore();
          glow(g, x + dx * 60, y + dy * 60, 200, "#ff8a3d", .8 * heat); glow(g, x + dx * 70, y + dy * 70, 70, "#fff2d0", .7 * heat);
          capsuleCraft(g, x, y, .95, { rot, gold: true });
          g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = `rgba(255,200,130,${.85 * heat})`; g.lineWidth = 6; g.beginPath(); g.moveTo(-118, 12); g.quadraticCurveTo(0, 36, 118, 12); g.stroke(); g.restore(); });
        S.screen(g => { hud(g, t, .5, "THREE DAYS LATER", "RE-ENTRY", "#ff8a3d"); });
        return;
      }
      S.layer(9, g => { const r = (sh.earth || 150) * lerp(1, .82, p); glow(g, W * .76, H * .32, r * 2, "#4d8cff", .14); drawPlanet(g, S.planets, W * .76, H * .32, r, { rot: 2.6 + t * .03, tilt: .4, sun: [-.8, .2, .55], cloudRot: t * .01, lights: 1 }); });
      // the ship close to camera, nose away from Earth, coasting; Earth small behind it
      S.layer(1.6, g => { const x = lerp(W * .44, W * .38, p), y = H * .56 + Math.sin(t * .5) * 6; glow(g, x, y, 360, "#cfe4ff", .05);
        g.save(); g.translate(x, y); g.scale(-1, 1); shipX(g, 0, 0, 1.5, .08 + Math.sin(t * .35) * .02, { t, rcs: 1 }); g.restore(); });
      S.screen(g => hud(g, t, .4, "EARTH TO MOON", "A THREE-DAY TRIP", CYAN));
    },
  },
  landing: {
    grade: { bloom: .75, temp: .05, con: 1.12, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, ph = sh.phase || "descent";
      if (ph === "blast") {
        S.cam = add(camAt("push", p), shake(t, 10, 3));
        const gy = lunar(S, { earth: 0, sx: W * .1 });
        const h = lerp(260, 60, E.io2(clamp(t / (D * .7))));
        S.layer(1.6, g => { const x = W * .5, R = rng(13);
          for (let i = 0; i < 420; i++) { const sd = R() < .5 ? -1 : 1, sp = 600 + R() * 1400, ph2 = fract(t * (1 + R()) + R()), xx = x + sd * (40 + ph2 * sp), yy = gy(x) - R() * 50 * ph2;
            g.strokeStyle = `rgba(230,215,195,${.6 * (1 - ph2)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - sd * 70, yy + 4); g.stroke(); }
          engineDust(g, x, gy(x), 1, t, 13, 1.05);
          landerX(g, x, gy(x) - h, 1.05, { t, thrust: 1, ground: gy(x) + 6 }); });
        S.screen(g => { hud(g, t, .4, "ENGINE BLAST", "FASTER THAN A BULLET", RED); text(g, "THE LAST 100 M", W - 120, 120, { size: 30, w: 700, track: 6, align: "right", a: fadeIn(t, .3) }); });
        return;
      }
      const cargo = ph === "cargo";
      S.cam = camAt({ from: { z: 1.0, y: -20 }, to: { z: 1.08, y: 10 } }, p);
      const gy = lunar(S, { earth: cargo ? 1 : 1, ex: cargo ? W * .24 : W * .82, ey: H * .22, er: 50, mid: cargo ? (g, my) => basePro(g, W * .2, my(W * .2) + 8, .22, { t }) : undefined });
      S.layer(1.6, g => { const sc = cargo ? 1.1 : 1, x = cargo ? lerp(W * .66, W * .62, p) : W * .58, ground = gy(x), land = E.out2(clamp(t / (D * .92))), y = lerp(ground - 760, ground - 32 * sc, land);
        const near = clamp(1 - (ground - y) / 460), thr = .85 * (1 - inv(D * .9, D, t));
        // the lander's shadow races in along the ground from the right as it comes down (sun almost on the horizon)
        g.fillStyle = `rgba(4,4,8,${.55 * near})`; g.beginPath(); g.moveTo(x - 110 * sc, ground + 26); g.lineTo(x + (ground - y) * 1.8 + 520 * sc, ground + 18); g.lineTo(x + (ground - y) * 1.8 + 520 * sc, ground + 40); g.lineTo(x + 110 * sc, ground + 40); g.closePath(); g.fill();
        engineDust(g, x, ground + 22, near * thr / .85, t, 7, sc);
        landerX(g, x, y, sc, { t, thrust: thr, cargo, ground: ground + 24 }); });
      fgRocks(S);
      S.screen(g => { if (cargo) { hud(g, t, .5, "CARGO LANDER", "FOOD EVERY FEW MONTHS"); } else hud(g, t, .5, "LANDING ON THE RIM OF", "SHACKLETON CRATER", CYAN); });
    },
  },
  capsuleLanding: {
    grade: { bloom: .7, temp: .1, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, ph = sh.phase || "land";
      if (ph === "seats") return capsuleSeats(S, sh);
      S.cam = camAt(ph === "hatch" ? { from: { z: 1.04, x: 30 }, to: { z: 1.14, x: 60 } } : "push", p);
      const gy = lunar(S, { ex: W * .2, ey: H * .2, er: 55, mid: (g, my) => basePro(g, W * .14, my(W * .14) + 8, .18, { t }) });
      const cx = ph === "hatch" ? W * .75 : W * .6, ground = gy(cx), sc = ph === "hatch" ? 1.05 : .95;
      S.layer(1.6, g => {
        const land = E.out2(clamp(t / (D * .85))), y = ph === "land" ? lerp(ground - 760, ground - 32 * sc, land) : ground - 32 * sc;
        if (ph === "land") { const near = clamp(1 - (ground - y) / 460), thr = .9 * (1 - inv(D * .84, D * .92, t)); engineDust(g, cx, ground + 8, near * thr / .9, t, 23, sc);
          g.fillStyle = `rgba(4,4,8,${.5 * near})`; g.beginPath(); g.moveTo(cx - 120 * sc, ground + 10); g.lineTo(cx + (ground - y) * 1.8 + 560 * sc, ground + 4); g.lineTo(cx + (ground - y) * 1.8 + 560 * sc, ground + 24); g.lineTo(cx + 120 * sc, ground + 22); g.closePath(); g.fill(); }
        g.fillStyle = "rgba(0,0,0,.4)"; ell(g, cx, ground + 4, 170 * sc, 16); g.fill();
        const hk = ph === "hatch" ? E.io3(inv(.2, 1.6, t)) : 0;
        rescueCraft(g, cx, y, sc, { t, thrust: ph === "land" ? .9 * (1 - inv(D * .84, D * .92, t)) : 0, hatch: hk });
        if (ph === "hatch") {
          // warm cabin light spilling softly onto the regolith
          g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = rgrad(g, cx - 120, ground, 0, 260, [[0, `rgba(255,190,120,${.16 * hk})`], [1, "rgba(255,190,120,0)"]]); ell(g, cx - 120, ground, 260, 40); g.fill(); g.restore();
          const P = A.idle(t, 3); P.armF = [1.35, .35]; P.smile = .9; P.open = .2;
          person(g, { x: cx - 250, y: gy(cx - 250), sc: .95, c: CREW.pilot, P, suit: true, visor: 0, face: -1, slot: 0, light: SUITL, cast: { len: 2.4, dir: -1, a: .5, sq: .2 },
            prop: (g2, hx, hy) => { const k = E.out3(inv(1.2, 2.2, t)); if (k <= 0) return; g2.save(); g2.translate(hx, hy + 6); g2.scale(k, k);
              const O = [[-14, 30], [14, 30], [0, 52], [-22, 54], [22, 54], [-8, 76], [12, 76]]; for (const [ox, oy] of O) { g2.fillStyle = rgrad(g2, ox - 5, oy - 6, 2, 18, [[0, "#ffc35a"], [1, "#e9740f"]]); circle(g2, ox, oy, 15); g2.fill(); g2.fillStyle = "rgba(255,255,255,.35)"; circle(g2, ox - 5, oy - 6, 4); g2.fill(); }
              g2.strokeStyle = "rgba(255,240,220,.55)"; g2.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { g2.beginPath(); g2.moveTo(i * 10 - 20, 14); g2.lineTo(i * 10 + 20, 92); g2.stroke(); g2.beginPath(); g2.moveTo(i * 10 + 20, 14); g2.lineTo(i * 10 - 20, 92); g2.stroke(); }
              g2.strokeStyle = "#e0412f"; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(-16, 16); g2.quadraticCurveTo(0, -6, 16, 16); g2.stroke(); g2.fillStyle = "#3f8a2a"; ell(g2, 2, 14, 7, 3, .4); g2.fill(); g2.restore(); } });
          const P2 = A.idle(t, 1); P2.armF = [lerp(.3, 1.2, E.io2(inv(1.6, 2.6, t))), .4]; P2.smile = lerp(.4, 1, inv(1.8, 2.6, t)); P2.open = .3 * inv(2, 2.6, t);
          person(g, { x: cx - 520, y: gy(cx - 520), sc: .97, c: Object.assign({}, CREW.you, { beard: 1 }), P: P2, suit: true, visor: 0, face: 1, slot: 1, light: SUITL, cast: { len: 2.4, dir: -1, a: .5, sq: .2 } }); }
      });
      fgRocks(S);
      S.screen(g => { if (ph === "land") hud(g, t, .5, "TOUCHDOWN", "2 KM FROM THE BASE", "#6be38a"); if (ph === "hatch") hud(g, t, 1.4, "THE FIRST THING THE PILOT HANDS YOU", "FRESH ORANGES", "#ff9a1f"); });
    },
  },
  craterSection: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      S.layer(2, g => {
        g.fillStyle = "#020309"; g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 71, 900, W * 1.6, H * 1.6, .5);
        const sx = W * .03, sy = H * .36; milky(g, .5, -.2); sunX(g, sx, sy, 20, 1, { ghosts: false });
        const top = H * .42, bot = H * .9;
        const prof = () => { g.beginPath(); g.moveTo(-50, top + 40); g.lineTo(W * .18, top); g.bezierCurveTo(W * .3, top + 30, W * .35, bot, W * .5, bot); g.bezierCurveTo(W * .65, bot, W * .7, top + 30, W * .82, top); g.lineTo(W + 50, top + 40); g.lineTo(W + 50, H + 50); g.lineTo(-50, H + 50); g.closePath(); };
        prof(); g.fillStyle = lgrad(g, 0, top, 0, H, [[0, "#6d6a65"], [.4, "#3a3734"], [1, "#141316"]]); g.fill();
        // cut-away strata + regolith texture
        g.save(); prof(); g.clip(); g.globalCompositeOperation = "overlay"; g.globalAlpha = .7; g.drawImage(regoTile(), -50, top - 20, W + 100, H - top + 80); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        for (let k = 0; k < 7; k++) { const yy = top + 40 + k * 55; g.strokeStyle = `rgba(0,0,0,${.12 + k * .02})`; g.lineWidth = 3; g.beginPath(); for (let x = -50; x <= W + 50; x += 30) g.lineTo(x, yy + Math.sin(x * .006 + k) * 10); g.stroke(); }
        g.restore();
        // the grazing sunlight sweeps in along the rims
        const k = fadeIn(t, .3, 1); g.fillStyle = rgba("#ffe7c2", .55 * k); g.beginPath(); g.moveTo(W * .1, top + 10); g.lineTo(W * .18, top); g.lineTo(W * .21, top + 6); g.fill(); g.beginPath(); g.moveTo(W * .78, top + 10); g.lineTo(W * .82, top); g.lineTo(W * .9, top + 10); g.fill();
        const rk = E.io2(inv(.2, D * .35, t)); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, sx, 0, W * .82, 0, [[0, "rgba(255,231,194,.25)"], [1, "rgba(255,231,194,.05)"]]); g.beginPath(); g.moveTo(sx, sy - 6); g.lineTo(lerp(sx, W * .84, rk), top - 14); g.lineTo(lerp(sx, W * .84, rk), top + 2); g.lineTo(sx, sy + 6); g.fill(); g.restore();
        g.fillStyle = "rgba(0,0,10,.78)"; g.beginPath(); g.moveTo(W * .2, top + 4); g.bezierCurveTo(W * .3, top + 30, W * .35, bot, W * .5, bot); g.bezierCurveTo(W * .62, bot, W * .68, top + 200, W * .8, top + 10); g.lineTo(W * .2, top + 4); g.fill();
        for (let i = 0; i < 40; i++) { const x = W * .4 + (i * 37) % (W * .2), y = bot - 10 - (i * 13) % 40; g.fillStyle = `rgba(190,230,255,${(.4 + .4 * Math.sin(t * 2 + i)) * fadeIn(t, D * .45)})`; g.fillRect(x, y, 3, 3); }
        basePro(g, W * .87, top + 6, .1, { t }); landerX(g, W * .13, top + 4, .16, { t });
        callout(g, W * .84, top - 10, W * .74, H * .2, "THE RIM", "ALMOST ALWAYS SUNLIT", fadeIn(t, D * .22));
        callout(g, W * .5, bot - 20, W * .62, H * .72, "THE FLOOR", "NEVER SUNLIT", fadeIn(t, D * .5), CYAN);
        text(g, "SHACKLETON CRATER · LUNAR SOUTH POLE", W / 2, H * .1, { size: 28, w: 600, track: 6, a: fadeIn(t, .2) });
      });
    },
  },
  craterDark: {
    grade: { bloom: .9, temp: -.35, con: 1.15, vig: .8 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur; S.cam = camAt(sh.dig ? "driftR" : "sink", p);
      S.layer(Infinity, g => { spaceBg(g, "#010207"); starfield(g, 81, 1600, W * 1.6, H * 1.6, .9); });
      // the far crater wall: sunlight only ever touches its very top edge, kilometres above the floor
      S.layer(9, g => { massif(g, "cdWall3", { seed: 74, y: H * .64, amp: 300, n: 14, lit: 1, light: "#ffe6c4", dark: "#0a0c14", peaks: [[W * .06, .5, 260], [W * .4, 1, 560], [W * .8, .68, 360]] });
        g.fillStyle = lgrad(g, 0, H * .45, 0, H * .64, [[0, "rgba(10,12,20,0)"], [1, "rgba(10,12,20,.8)"]]); g.fillRect(-W, H * .45, W * 3, H * .2); });
      // the floor: frozen regolith in permanent shadow, a faint blue scatter, ice glinting
      S.layer(2, g => { terrX(g, "cdFloor", { seed: 77, y: H * .64, amp: 30, col: "#1c2230", mid: "#151a26", hi: "#55688a", lo: "#06070b", lit: .25, light: "#9fc0ff", craters: 26, rocks: 30, fall: .5, swells: 5, tex: .9 });
        glow(g, W * .62, H * .7, 900, "#4f76c0", .16);
        const R = rng(6); for (let i = 0; i < 300; i++) { const x = R() * W * 1.4 - W * .2, y = H * .66 + Math.pow(R(), .8) * H * .36, tw = Math.pow(.5 + .5 * Math.sin(t * (1 + R() * 3) + i), 6), s2 = 1 + R() * 2 * (y / H);
          g.fillStyle = `rgba(210,240,255,${.15 + .8 * tw})`; g.fillRect(x, y, s2, s2); if (tw > .8) { glow(g, x, y, 10 + s2 * 4, "#cfeaff", .6 * tw); g.fillStyle = `rgba(230,248,255,${.5 * tw})`; g.fillRect(x - s2 * 3, y, s2 * 7, .8); g.fillRect(x, y - s2 * 3, .8, s2 * 7); } } });
      if (sh.dig) S.layer(1.2, g => { const x = lerp(W * .44, W * .62, p); roverX(g, x, H * .86, 1, { t, face: 1, bucket: true, dark: true }); dustBurst(g, x - 130, H * .84, fract(t * .7) * 1.4, Math.floor(t * .7), 50, .7, "#cfe4ff"); });
      S.screen(g => {
        if (sh.temp) { const k = E.io3(inv(.2, D * .4, t)); hud(g, t, 2.0, "FROZEN INTO THE DIRT", "WATER ICE", CYAN);
          const tx = W - 220, ty = H * .18, th2 = H * .55; g.fillStyle = "rgba(8,12,22,.75)"; rr(g, tx - 50, ty - 30, 100, th2 + 120, 50); g.fill(); g.fillStyle = "#1b2433"; rr(g, tx - 14, ty, 28, th2, 14); g.fill();
          const lv = lerp(.75, .04, k); g.fillStyle = k > .5 ? CYAN : "#ff8a3d"; rr(g, tx - 10, ty + th2 * (1 - lv), 20, th2 * lv, 10); g.fill(); circle(g, tx, ty + th2 + 30, 34); g.fill(); glow(g, tx, ty + th2 + 30, 80, k > .5 ? CYAN : "#ff8a3d", .5);
          chip(g, W - 300, H * .5, "COLDER THAN −180 °C", CYAN, fadeIn(t, .3), "right"); }
        else if (!sh.dig) { text(g, "NO SUNLIGHT FOR BILLIONS OF YEARS", W / 2, H * .16, { size: 30, w: 600, track: 6, a: fadeIn(t, .5) }); hud(g, t, D * .74, "THE CRATER FLOOR", "COLDER THAN −180 °C", CYAN); }
        if (sh.dig) { hud(g, t, .5, "THE ROVER DIGS", "EVERY SINGLE DAY", CYAN);
          // 20 buckets of frozen dirt -> 1 bucket of water
          const n = Math.floor(clamp(inv(D * .15, D * .7, t)) * 20.999), bx = W - 120 - 5 * 64 - 150, by = 110, a = fadeIn(t, D * .1);
          if (a > 0) { g.save(); g.globalAlpha = a; for (let i = 0; i < 20; i++) { const x = bx + (i % 5) * 64, y = by + Math.floor(i / 5) * 66; bucket(g, x, y, i < n ? "#7d756a" : null); }
            text(g, "20 BUCKETS OF DIRT", bx + 150, by + 4 * 66 + 20, { size: 20, w: 700, track: 4, col: "rgba(255,255,255,.8)" });
            const w = fadeIn(t, D * .72); g.globalAlpha = a * w; text(g, "=", bx + 5 * 64 + 20, by + 120, { size: 60, w: 700, col: "#fff" }); bucket(g, bx + 5 * 64 + 90, by + 100, "#4db8ff", 1.5); text(g, "1 OF WATER", bx + 5 * 64 + 110, by + 4 * 66 + 20, { size: 20, w: 700, track: 4, col: CYAN }); g.restore(); } } });
    },
  },
  sunCircle: {
    grade: { bloom: .8, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: 10 }, to: { z: 1.08, y: -10 } }, p);
      // beats follow the narration: a month-long day -> 2 weeks light / 2 weeks dark -> the sun stays low -> it circles the horizon
      const b1 = 3.3, b2 = 7.6, b3 = 11.9;
      S.layer(Infinity, g => { infoBg(g, t); });
      S.layer(2, g => {
        const cx = W * .5, cy = H * .64, R = 440, sq = .34, a = -2.2 + t * .5;
        const sx = cx + Math.cos(a) * R, sy = cy + Math.sin(a) * R * sq - 26 - 10 * sstep(b2, b2 + 1.5, t) * 0, back = Math.sin(a) < 0;
        // a little island of lunar ground with craters, the base and you
        const isl = cached("xk:island2", 1000, 460, (q, w, h) => { q.save(); q.translate(w / 2, 160); q.scale(1, sq); q.beginPath(); q.arc(0, 0, 420, 0, TAU); q.restore(); q.save(); q.clip();
          q.fillStyle = lgrad(q, 0, 0, 0, 320, [[0, "#9a948a"], [1, "#56524c"]]); q.fillRect(0, 0, w, h); q.globalCompositeOperation = "overlay"; q.globalAlpha = .7; q.drawImage(regoTile(), 0, 0, w, 320); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1;
          const RR = rng(8), o2 = { hi: "#efe6d6", col: "#8a847a", lo: "#2a282b", light: "#fff3df" }; for (let i = 0; i < 22; i++) { const x = 80 + RR() * 840, y = 70 + RR() * 190; crater(q, x, y, 6 + Math.pow(RR(), 2) * 34, .34, -1, o2, 1); }
          q.restore();
          // the cut edge: a thick slab of ground under the island
          q.save(); q.translate(w / 2, 160); q.beginPath(); q.ellipse(0, 0, 420, 420 * sq, 0, 0, Math.PI); q.lineTo(-420, 0); q.ellipse(0, 70, 420, 420 * sq, 0, Math.PI, 0, true); q.closePath(); q.fillStyle = lgrad(q, 0, 0, 0, 220, [[0, "#4a453f"], [1, "#16141a"]]); q.fill(); q.restore(); });
        g.fillStyle = "rgba(0,0,0,.4)"; ell(g, cx + 20, cy + 120, 470, 60); g.fill();
        g.drawImage(isl, cx - 500, cy - 160);
        basePro(g, cx + 190, cy - 30, .16, { t });
        g.strokeStyle = "rgba(255,231,194,.28)"; g.lineWidth = 2; g.setLineDash([8, 10]); ell(g, cx, cy - 26, R, R * sq); g.stroke(); g.setLineDash([]);
        // trail of the sun's path
        g.save(); g.globalCompositeOperation = "lighter"; for (let i = 1; i < 40; i++) { const b = a - i * .045; g.fillStyle = `rgba(255,220,160,${.4 * (1 - i / 40)})`; circle(g, cx + Math.cos(b) * R, cy + Math.sin(b) * R * sq - 26, 5 * (1 - i / 40) + 1); g.fill(); } g.restore();
        if (back) sunX(g, sx, sy, 14, 1, { ghosts: false, burst: .6 });
        // long tapered shadow pointing away from the sun
        const L = R * .85, dx = -Math.cos(a), dy = -Math.sin(a) * sq, nx = -dy, ny = dx, nl = Math.hypot(nx, ny) || 1, fx = cx - 60, fy = cy + 20;
        g.fillStyle = "rgba(10,12,20,.62)"; g.beginPath(); g.moveTo(fx + nx / nl * 14, fy + ny / nl * 5); g.lineTo(fx + dx * L + nx / nl * 3, fy + dy * L + ny / nl * 1.5); g.lineTo(fx + dx * L - nx / nl * 3, fy + dy * L - ny / nl * 1.5); g.lineTo(fx - nx / nl * 14, fy - ny / nl * 5); g.fill();
        person(g, { x: fx, y: fy, sc: .5, c: CREW.you, P: A.idle(t), suit: true, face: Math.cos(a) > 0 ? 1 : -1, light: { a: Math.atan2(Math.sin(a) * sq - .3, Math.cos(a)), rim: "#ffe2b8", rimA: .95, amt: .45 } });
        if (!back) sunX(g, sx, sy, 14, 1, { ghosts: false, burst: .6 });
        // "never climbs high": the sun's height above the horizon, clamped to a sliver
        const hk = fadeIn(t, b2, .8); if (hk > 0) { const ax = cx + R + 70, y0 = cy - 26, y1 = y0 - 300; g.save(); g.globalAlpha = hk;
          g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, y0); g.lineTo(ax, y1); g.stroke(); for (let k = 0; k <= 3; k++) { g.beginPath(); g.moveTo(ax - 8, y0 - k * 100); g.lineTo(ax + 8, y0 - k * 100); g.stroke(); }
          g.fillStyle = rgba(GOLD, .25); g.fillRect(ax - 12, y0 - 18, 24, 18); g.fillStyle = GOLD; circle(g, ax, y0 - 12 + 4 * Math.sin(t), 7); g.fill(); glow(g, ax, y0 - 12, 30, GOLD, .6);
          text(g, "SUN HEIGHT", ax, y1 - 26, { size: 18, w: 700, track: 4, col: "rgba(255,255,255,.7)" }); g.restore(); }
      });
      S.screen(g => {
        const k1 = fadeIn(t, .3, .7) * (1 - fadeIn(t, b1 - .4, .5));
        text(g, "A DAY ON THE MOON LASTS ABOUT A MONTH", W / 2, H * .13, { size: 40, w: 700, track: 5, a: k1 });
        // day/night dial: two weeks of sunlight, two weeks of night
        const k2 = fadeIn(t, b1, .6) * (1 - fadeIn(t, b2 - .4, .5)); if (k2 > 0) { const dx = W / 2, dy = H * .22, r = 64, sw = E.io2(inv(b1, b2 - .6, t));
          g.save(); g.globalAlpha = k2; g.fillStyle = "#0b1428"; circle(g, dx, dy, r); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(dx, dy); g.arc(dx, dy, r - 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * Math.min(1, sw * 2)); g.closePath(); g.fill();
          if (sw > .5) { g.fillStyle = "#30427a"; g.beginPath(); g.moveTo(dx, dy); g.arc(dx, dy, r - 6, Math.PI / 2, Math.PI / 2 + Math.PI * (sw - .5) * 2); g.closePath(); g.fill(); }
          g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; circle(g, dx, dy, r); g.stroke(); g.restore();
          text(g, "2 WEEKS OF SUNLIGHT", dx - r - 36, dy, { size: 30, w: 700, track: 4, align: "right", col: GOLD, a: k2 }); text(g, "2 WEEKS OF NIGHT", dx + r + 36, dy, { size: 30, w: 700, track: 4, align: "left", col: CYAN, a: k2 * fadeIn(t, b1 + 1.2, .5) }); }
        const k3 = fadeIn(t, b2, .6) * (1 - fadeIn(t, b3 - .4, .5)); text(g, "AT THE POLE, THE SUN NEVER CLIMBS HIGH", W / 2, H * .13, { size: 40, w: 700, track: 5, a: k3 });
        text(g, "IT CIRCLES THE HORIZON", W / 2, H * .13, { size: 44, w: 700, track: 8, a: fadeIn(t, b3, .6), col: GOLD });
      });
    },
  },
  moonShrink: {
    grade: { bloom: .6, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 91, 1200, W * 1.6, H * 1.6, .6); });
      S.layer(3, g => { const mx = W * .34, my = H * .55, mr = 330 * lerp(1, .97, E.io2(p));
        drawPlanet(g, S.planets, mx, my, mr, { moon: true, rot: 1.8 + t * .03, tilt: -.2, sun: [-.7, .2, .7] });
        const k = E.io2(inv(.6, D * .55, t)); g.save(); circle(g, mx, my, mr); g.clip();
        const R = rng(3); for (let i = 0; i < 11; i++) { const x = mx + (R() - .5) * 480, y = my + (R() - .5) * 480, l = 60 + R() * 100, a = R() * TAU, kk = clamp(k * 1.6 - i * .06);
          if (kk <= 0) continue; g.strokeStyle = rgba(GOLD, .75); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 20, y + Math.sin(a) * l * .5 - 20, x + Math.cos(a) * l * kk, y + Math.sin(a) * l * kk); g.stroke(); glow(g, x, y, 16, GOLD, .4 * kk); } g.restore();
        // arrows: the whole crust pulling inward
        const ak = fadeIn(t, D * .15, .8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, r0 = mr + 70 - 18 * (.5 + .5 * Math.sin(t * 2)), r1 = mr + 24; g.strokeStyle = rgba(CYAN, .6 * ak); g.lineWidth = 3; g.beginPath(); g.moveTo(mx + Math.cos(a) * r0, my + Math.sin(a) * r0); g.lineTo(mx + Math.cos(a) * r1, my + Math.sin(a) * r1); g.stroke(); g.fillStyle = rgba(CYAN, .6 * ak); g.beginPath(); g.moveTo(mx + Math.cos(a) * (r1 - 6), my + Math.sin(a) * (r1 - 6)); g.lineTo(mx + Math.cos(a + .03) * (r1 + 14), my + Math.sin(a + .03) * (r1 + 14)); g.lineTo(mx + Math.cos(a - .03) * (r1 + 14), my + Math.sin(a - .03) * (r1 + 14)); g.fill(); }
        // the grape drying into a raisin
        const gk = E.io2(inv(D * .2, D * .85, t)); grape(g, W * .76, H * .52, lerp(1, .7, gk), gk, t);
        text(g, "SHRINKING AS IT COOLS", W / 2, H * .1, { size: 40, w: 700, track: 6, a: fadeIn(t, .2) });
        text(g, "WRINKLES IN THE CRUST", mx, H * .93, { size: 24, w: 600, track: 5, col: GOLD, a: fadeIn(t, D * .35) });
        text(g, "LIKE A DRYING GRAPE", W * .76, H * .93, { size: 24, w: 600, track: 5, col: "#c99a5a", a: fadeIn(t, D * .25) }); });
    },
  },
  moonDistance: {
    grade: { bloom: .7, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.06, x: -20 }, to: { z: 1.0, x: 20 } }, p);
      const t1 = 1.3, t2 = 7.4; // "almost four centimetres every year" / "in the four years ... fifteen centimetres"
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 101, 1300, W * 1.6, H * 1.6, .6); milky(g, .55, -.3); });
      S.layer(3, g => { const ex = W * .2, cy = H * .4, er = 170, k = E.io2(inv(t1, D * .9, t)), m0 = W * .76, mx = lerp(m0, m0 + 46, k), my = cy - 10;
        // the Moon's orbit, and the slightly larger one it is spiralling out to
        g.save(); g.translate(ex, cy); g.strokeStyle = "rgba(127,216,255,.18)"; g.lineWidth = 2; g.setLineDash([6, 10]); ell(g, 0, 0, m0 - ex, (m0 - ex) * .3); g.stroke();
        g.strokeStyle = rgba(GOLD, .35 * fadeIn(t, t1, .8)); ell(g, 0, 0, mx - ex, (mx - ex) * .3); g.stroke(); g.setLineDash([]); g.restore();
        earthX(g, S, ex, cy, er, { rot: 2 + t * .03, tilt: .4, sun: [-.5, .2, .8], cloudRot: t * .01 });
        if (k > 0) { g.globalAlpha = .25; drawPlanet(g, S.planets, m0, my, 54, { moon: true, rot: 1, tilt: -.3, sun: [-.6, .1, .8] }); g.globalAlpha = 1; }
        glow(g, mx, my, 160, "#cfd8ff", .1); drawPlanet(g, S.planets, mx, my, 54, { moon: true, rot: 1, tilt: -.3, sun: [-.6, .1, .8] });
        arrowR(g, m0 + 70, my - 92, mx + 90, my - 92, fadeIn(t, t1, .8));
        text(g, "ALMOST 4 CM EVERY YEAR", m0 + 30, my - 150, { size: 32, w: 700, col: GOLD, track: 4, a: fadeIn(t, t1 + .3, .6) });
        // a steel tape measure pulls out to 15 cm as the years tick by
        const tk = E.io2(inv(t2, t2 + 4.4, t)), tx = W * .5 - 380, ty = H * .78, px = 50, len = 15 * px * tk, ca = fadeIn(t, t2 - .6, .6);
        if (ca > 0) { g.save(); g.globalAlpha = ca;
          g.fillStyle = "rgba(0,0,0,.45)"; ell(g, tx + 380, ty + 92, 520, 20); g.fill();
          g.fillStyle = lgrad(g, 0, ty, 0, ty + 54, [[0, "#ffe27a"], [.5, "#e8c040"], [1, "#a8821c"]]); g.fillRect(tx, ty, len, 54);
          g.fillStyle = "#2a2010"; for (let i = 0; i <= 150; i++) { const xx = tx + i * px / 10; if (xx > tx + len) break; g.fillRect(xx, ty, i % 10 ? 1.5 : 2.5, i % 10 ? (i % 5 ? 12 : 20) : 30); if (i % 10 === 0) text(g, String(i / 10), xx + 4, ty + 42, { font: F.mono, size: 16, w: 700, col: "#2a2010", align: "left" }); }
          g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(tx, ty, len, 4);
          g.fillStyle = "#3a3d46"; g.fillRect(tx + len - 6, ty - 8, 10, 70);
          // the case
          g.fillStyle = lgrad(g, tx - 150, ty - 60, tx, ty + 110, [[0, "#e04a32"], [1, "#7a1a10"]]); rr(g, tx - 150, ty - 50, 150, 150, 34); g.fill(); g.fillStyle = "#2a2d33"; circle(g, tx - 75, ty + 25, 38); g.fill(); g.fillStyle = "#9aa1ab"; circle(g, tx - 75, ty + 25, 14); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; rr(g, tx - 142, ty - 44, 60, 10, 5); g.fill();
          for (let y = 0; y < 4; y++) { const on = tk >= (y + 1) / 4 - .02, ya = fadeIn(t, t2 + y * 1.1, .4); const cx = tx + px * 3.8 * (y + 1) - px * 1.9; g.globalAlpha = ca * ya; text(g, "YEAR " + (y + 1), cx, ty - 34, { size: 20, w: 700, track: 3, col: on ? GOLD : "rgba(255,255,255,.5)" }); }
          g.globalAlpha = ca; g.restore(); }
        text(g, "15 CM FURTHER FROM HOME", W / 2 + 200, H * .7 - 6, { size: 36, w: 700, track: 4, a: fadeIn(t, t2 + 4.2, .6), glow: rgba(GOLD, .3), glowR: 16 }); });
    },
  },
  footprints: {
    grade: { bloom: .55, temp: .05, con: 1.15, vig: .75 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, old = sh.mode === "old";
      if (old) { // low-angle dolly along a four-year-old trail of prints, leading to the base on the horizon
        S.cam = camAt({ from: { z: 1.02, x: -30 }, to: { z: 1.08, x: 30 } }, p);
        const hz = H * .4, vx = W * .6;
        S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 7, 1200, W * 1.6, H * 1.6, .6); });
        S.layer(Infinity, g => milky(g, .5, -.35));
        S.layer(10, g => { earthX(g, S, W * .3, H * .17, 52, { rot: 3 + t * .02, tilt: .35, sun: [-.9, .1, .4] }); sunX(g, W * .04, hz - 34, 18, 1); });
        S.layer(6, g => massif(g, "fpM", { seed: 91, y: hz + 4, amp: 70, n: 8, light: "#ffe2bc", dark: "#15151c" }));
        S.layer(1.2, g => {
          g.fillStyle = lgrad(g, 0, hz, 0, H, [[0, "#bdb4a4"], [.06, "#7d776f"], [.5, "#66625c"], [1, "#3e3b38"]]); g.fillRect(-W, hz, W * 3, H * 2);
          g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = .38; g.drawImage(regoTile(), -W * .2, hz, W * 1.4, H - hz + 40); g.globalAlpha = .45; g.save(); g.translate(0, hz); g.scale(1, .45); g.fillStyle = g.createPattern(grainTile(), "repeat"); g.fillRect(-W, 0, W * 3, H * 2); g.restore(); g.restore();
          g.fillStyle = lgrad(g, 0, 0, W, 0, [[0, "rgba(255,236,205,.12)"], [.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.25)"]]); g.fillRect(-W, hz, W * 3, H);
          g.strokeStyle = "rgba(255,240,215,.45)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-W, hz); g.lineTo(W * 2, hz); g.stroke();
          basePro(g, vx + 40, hz + 2, .1, { t });
          const off = E.io2(p) * 1.4, R = rng(12);
          for (let i = 0; i < 70; i++) { const z0 = .7 + R() * 14, xw = (R() - .5) * 2600, z = z0 - off; if (z < .5) continue; const x = vx + xw / z, y = hz + 640 / z, r = (4 + R() * 16) / z;
            g.fillStyle = "rgba(20,18,20,.45)"; ell(g, x + r * 2.4, y + r * .2, r * 2.6, r * .35); g.fill(); g.fillStyle = "#57534e"; ell(g, x, y - r * .3, r, r * .65); g.fill(); g.fillStyle = "rgba(240,230,212,.7)"; ell(g, x - r * .3, y - r * .5, r * .5, r * .35); g.fill(); }
          for (let i = 22; i >= 0; i--) { const z = 1 + i * .55 - off; if (z < .55) continue; const side = i % 2 ? 1 : -1, x = vx + (side * 70 - 90) / z, y = hz + 640 / z, s = .95 / z;
            if (z < 2.2) bootPrint(g, x, y, s, 1, i % 2); else printSmall(g, x, y, 3.2 / z, clamp(1.3 - z * .06), side * .04); }
        });
        S.screen(g => { hud(g, t, .4, "FROM THE FIRST WEEK", "STILL SHARP", CYAN); text(g, "NO WIND HERE", W - 120, 120, { size: 26, w: 700, align: "right", track: 6, a: fadeIn(t, D * .35) }); text(g, "STILL THERE IN A MILLION YEARS", W - 120, 166, { size: 26, w: 700, align: "right", track: 6, col: GOLD, a: fadeIn(t, D * .6) }); });
        return;
      }
      // first step: a boot comes down into untouched regolith
      S.cam = camAt({ from: { z: 1.14 }, to: { z: 1.03 } }, p);
      S.layer(2, g => { g.fillStyle = "#6f6b65"; g.fillRect(-W, -H, W * 3, H * 3);
        g.drawImage(noise2tile(), -W * .3, -H * .3, W * 1.6, H * 1.6);
        g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = .4; g.drawImage(regoTile(), -W * .3, -H * .3, W * 1.6, H * 1.6); g.globalAlpha = .45; g.fillStyle = g.createPattern(grainTile(), "repeat"); g.fillRect(-W, -H, W * 3, H * 3); g.restore();
        const RF = rng(31), oF = { hi: "#efe6d6", col: "#77736d", lo: "#2a282b", light: "#fff3df" }; for (let i = 0; i < 10; i++) { const x = RF() * W, y = RF() * H; if (Math.abs(x - W / 2) < 360 && Math.abs(y - H * .62) < 220) continue; crater(g, x, y, 14 + Math.pow(RF(), 2) * 70, .55, -1, oF, 1); }
        for (let i = 0; i < 16; i++) { const x = RF() * W, y = RF() * H; if (Math.abs(x - W / 2) < 360 && Math.abs(y - H * .62) < 220) continue; boulder(g, x, y, 4 + Math.pow(RF(), 3) * 26, -1, oF, 1, RF, 3); }
        g.fillStyle = lgrad(g, 0, -H * .3, W, H * 1.3, [[0, "rgba(255,240,212,.22)"], [.6, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.35)"]]); g.fillRect(-W, -H, W * 3, H * 3);
        const c = W * .5, gyy = H * .62, down = E.in2(inv(0, D * .24, t)), up = E.in2(inv(D * .58, D * .92, t));
        bootPrint(g, c, gyy, 1.25, E.out3(inv(D * .24, D * .42, t)), 0);
        if (t > D * .22 && t < D * .9) dustBurst(g, c, gyy + 10, t - D * .22, 5, 120, 1.5);
        const by = lerp(170, gyy + 26, down) - up * 1000, sh2 = down * (1 - up);
        g.fillStyle = `rgba(0,0,0,${.35 * sh2})`; ell(g, c + 70, gyy + 34, 240 * (1.4 - down * .4), 46); g.fill();
        moonBoot(g, c - 10, by, 1.05);
      });
      S.screen(g => { hud(g, t, .5, "YOUR FIRST STEP OUTSIDE", "IT FEELS WRONG"); });
    },
  },
  baseExt: {
    grade: { bloom: .65, temp: .05, con: 1.12, vig: .65 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.02, x: -40 }, to: { z: 1.1, x: 30 } }, p);
      const gy = lunar(S, { ex: W * .8, ey: H * .2, er: 50, sx: W * .07, sy: H * .3 });
      const bx = W * .67;
      S.layer(1.6, g => { const by = gy(bx) - 6, s = .72; basePro(g, bx, by, s, { t });
        // cutaway through the second module: the white module inside its 2 m regolith shell
        const ck = E.io3(inv(D * .25, D * .55, t)); if (ck > 0) { g.save(); g.translate(bx, by); g.scale(s, s); const mx = -40, mw = 260;
          g.beginPath(); g.rect(mx - mw, -130, mw * 2 * ck, 140); g.clip();
          g.beginPath(); g.moveTo(mx - mw * .75, 4); g.bezierCurveTo(mx - mw * .55, -96, mx + mw * .55, -100, mx + mw * .75, 4); g.closePath(); g.fillStyle = "#5e5953"; g.fill();
          const R = rng(3); for (let i = 0; i < 90; i++) { g.fillStyle = R() < .5 ? "rgba(230,220,205,.35)" : "rgba(20,18,20,.35)"; g.fillRect(mx - mw * .7 + R() * mw * 1.4, -70 + R() * 72, 3, 3); }
          g.fillStyle = lgrad(g, 0, -46, 0, 0, [[0, "#ffffff"], [1, "#b9bec6"]]); rr(g, mx - mw * .45, -44, mw * .9, 44, 22); g.fill(); g.fillStyle = "rgba(255,190,110,.9)"; for (let w = 0; w < 4; w++) { rr(g, mx - mw * .3 + w * 36, -30, 18, 12, 4); g.fill(); }
          g.restore();
          const tx = bx + (-40) * s, ty = by - 100 * s * .97, ty2 = by - 44 * s; g.strokeStyle = GOLD; g.lineWidth = 2; g.globalAlpha = fadeIn(t, D * .5); g.beginPath(); g.moveTo(tx + 140, ty); g.lineTo(tx + 140, ty2); g.moveTo(tx + 128, ty); g.lineTo(tx + 152, ty); g.moveTo(tx + 128, ty2); g.lineTo(tx + 152, ty2); g.stroke(); g.globalAlpha = 1;
          text(g, "2 M OF MOON DUST", tx + 140, ty - 70, { size: 24, w: 700, track: 3, col: GOLD, a: fadeIn(t, D * .5), glow: "rgba(0,0,0,.7)", glowR: 10 }); }
        // solar radiation streaming in from the sun, stopped dead at the berms
        const rk = fadeIn(t, D * .45, .6); if (rk > 0) { g.save(); g.globalCompositeOperation = "lighter"; const R = rng(41); for (let i = 0; i < 26; i++) { const tx = bx + (-380 + R() * 780) * s, ty = by - (40 + R() * 40) * s, ph = fract(t * (.6 + R() * .5) + R()), L = 380, x = tx - .85 * L * (1 - ph), y = ty - .5 * L * (1 - ph);
          if (ph < .9) { g.strokeStyle = `rgba(255,120,90,${.55 * rk})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 60, y - 35); g.lineTo(x, y); g.stroke(); } else glow(g, tx, ty, 16, "#ffb070", rk * (1 - (ph - .9) * 10)); } g.restore(); }
        const x = lerp(W * .97, W * .88, p); roverX(g, x, gy(x) + 8, .6, { t, face: -1, bucket: true }); if (fract(t * .6) < .6) dustBurst(g, x + 90, gy(x), fract(t * .6) * 1.6, Math.floor(t * .6), 30, .6); });
      fgRocks(S);
      S.screen(g => { hud(g, t, .4, "THE BASE", "FOUR BURIED MODULES", CYAN); chip(g, 120, 130, "NO AIR · NO MAGNETIC FIELD", RED, fadeIn(t, D * .45)); chip(g, 120, 200, "THE DUST IS YOUR SHIELD", GOLD, fadeIn(t, D * .7)); });
    },
  },
  solarLens: {
    grade: { bloom: 1, temp: .25, con: 1.12, vig: .65 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt("push", p);
      const gy = lunar(S, { earth: 0, sx: W * .08, sy: H * .25, sr: 22 });
      S.layer(1.6, g => { const lx = W * .46, ly = H * .34, fx = W * .48, fy = gy(fx) - 6;
        // incoming parallel sunlight onto the lens
        g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,236,200,.06)"; g.beginPath(); g.moveTo(W * .08, H * .2); g.lineTo(lx - 220, ly + 110); g.lineTo(lx + 220, ly - 110); g.lineTo(W * .08, H * .3); g.fill(); g.restore();
        // gantry
        g.strokeStyle = "#5b6068"; g.lineWidth = 9; g.beginPath(); g.moveTo(lx - 210, ly + 116); g.lineTo(lx - 280, gy(lx - 280)); g.moveTo(lx + 210, ly - 96); g.lineTo(lx + 300, gy(lx + 300)); g.moveTo(lx - 245, (ly + 116 + gy(lx - 280)) / 2); g.lineTo(lx + 255, (ly - 96 + gy(lx + 300)) / 2); g.stroke();
        // Fresnel lens
        g.save(); g.translate(lx, ly); g.rotate(-.46); g.fillStyle = "rgba(180,220,255,.22)"; ell(g, 0, 0, 260, 34); g.fill(); g.strokeStyle = "#c9d0db"; g.lineWidth = 7; ell(g, 0, 0, 260, 34); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 2; for (let i = 1; i < 7; i++) { ell(g, 0, 0, 260 * i / 7, 34 * i / 7); g.stroke(); } g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 250, 30, 0, Math.PI * 1.1, Math.PI * 1.5); g.stroke(); g.restore();
        // the focused cone and the melt spot
        const pulse = .7 + .3 * Math.sin(t * 10); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, ly, 0, fy, [[0, "rgba(255,240,200,.2)"], [1, "rgba(255,200,120,.65)"]]); g.beginPath(); g.moveTo(lx - 220, ly + 110); g.lineTo(lx + 220, ly - 110); g.lineTo(fx + 6, fy); g.lineTo(fx - 6, fy); g.fill(); g.globalCompositeOperation = "source-over";
        glow(g, fx, fy, 170, "#ff9a4a", pulse); glow(g, fx, fy, 36, "#fff6e0", .9); g.fillStyle = "#ff8a3d"; ell(g, fx, fy, 56, 13); g.fill(); g.fillStyle = "#ffd28a"; ell(g, fx, fy - 2, 26, 6); g.fill();
        const R = rng(Math.floor(t * 12)); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (R() - .5) * 2, v = R() * 60; g.fillStyle = "rgba(255,200,120,.8)"; g.fillRect(fx + Math.cos(a) * v, fy + Math.sin(a) * v * .6, 2.5, 2.5); }
        // the brick stack grows across the whole shot
        const nb = Math.floor(clamp(inv(D * .1, D * .9, t)) * 12.999), sx = W * .64, sy = gy(W * .7) + 4;
        for (let i = 0; i < nb; i++) { const row = Math.floor(i / 4), col = i % 4, x = sx + col * 82 + (row % 2) * 40, y = sy - 40 - row * 42, fresh = i === nb - 1 ? 1 - fract(clamp(inv(D * .1, D * .9, t)) * 12.999) : 0;
          g.fillStyle = "#5a3a2a"; rr(g, x, y, 78, 38, 4); g.fill(); g.fillStyle = "rgba(255,180,110,.3)"; g.fillRect(x, y, 78, 5); if (fresh > 0) { g.fillStyle = `rgba(255,140,60,${.6 * fresh})`; rr(g, x, y, 78, 38, 4); g.fill(); } }
        text(g, "BRICKS: " + nb, sx + 160, sy + 50, { font: F.mono, size: 24, w: 700, col: "#ffb070", a: fadeIn(t, D * .15) }); });
      S.screen(g => hud(g, t, .5, "SUNLIGHT + MOON DUST", "MELTED INTO BRICKS", "#ff8a3d"));
    },
  },
  eclipse: {
    grade: { bloom: 1.1, temp: .1, con: 1.15, vig: .75, halo: .9 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, mode = sh.mode || "close";
      if (mode === "diagram") { S.cam = camAt("push", p); S.layer(2, g => { infoBg(g, t);
        const y = H * .55, sk = E.io2(inv(.2, D * .3, t)); sunDisc(g, W * .1, y, 60); drawPlanet(g, S.planets, W * .52, y, 110, { rot: 2 + t * .02, tilt: .4, sun: [-1, 0, .05], cloudRot: 0 }); drawPlanet(g, S.planets, W * .85, y, 34, { moon: true, rot: 1, tilt: 0, sun: [-1, 0, .1] });
        g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,236,200,.05)"; g.beginPath(); g.moveTo(W * .1, y - 60); g.lineTo(W * .52, y - 112); g.lineTo(W * .52, y + 112); g.lineTo(W * .1, y + 60); g.fill(); g.restore();
        g.fillStyle = `rgba(0,0,0,${.55 * sk})`; g.beginPath(); g.moveTo(W * .52, y - 110); g.lineTo(lerp(W * .52, W * .95, sk), y - lerp(110, 50, sk)); g.lineTo(lerp(W * .52, W * .95, sk), y + lerp(110, 50, sk)); g.lineTo(W * .52, y + 110); g.fill();
        g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(255,80,40,${.18 * sk})`; g.beginPath(); g.moveTo(W * .52, y - 112); g.lineTo(lerp(W * .52, W * .95, sk), y - 30); g.lineTo(lerp(W * .52, W * .95, sk), y + 30); g.lineTo(W * .52, y + 112); g.fill(); g.globalCompositeOperation = "source-over";
        g.strokeStyle = "rgba(255,90,40,.85)"; g.lineWidth = 4; g.globalAlpha = fadeIn(t, D * .45); circle(g, W * .52, y, 113); g.stroke(); g.globalAlpha = 1;
        text(g, "SUN", W * .1, y + 110, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)" }); text(g, "EARTH", W * .52, y - 150, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)" }); text(g, "MOON", W * .85, y + 70, { size: 22, w: 700, track: 8, col: "rgba(255,255,255,.7)" });
        callout(g, W * .85, y - 40, W * .75, H * .24, "FROM EARTH", "A RED MOON", fadeIn(t, D * .18), RED); callout(g, W * .52, y + 110, W * .4, H * .86, "FROM THE MOON", "A RING OF FIRE", fadeIn(t, D * .45)); }); return; }
      const inside = mode === "window", ring = mode === "ring";
      const k = mode === "approach" ? E.io2(inv(.2, D, t)) * .75 : 1, ecl = mode === "approach" ? 0 : mode === "close" ? lerp(.55, 1, E.io2(inv(0, 2.5, t))) : 1, r = ring ? 380 : inside ? 160 : 260;
      const cx = W * .5, cy = inside ? H * .36 : H * .46;
      if (ring) { const z = 1 + E.io2(p) * .75, f = E.io2(p) * .75; S.cam = { x: (cx + Math.cos(-2.3) * r - W / 2) * f, y: (cy + Math.sin(-2.3) * r - H / 2) * f, z, r: 0 }; }
      else S.cam = camAt(mode === "close" ? { from: { z: 1 }, to: { z: 1.16 } } : "push", p);
      S.layer(Infinity, g => { spaceBg(g, "#010103"); starfield(g, 111, 1600, W * 1.6, H * 1.6, mode === "approach" ? lerp(.5, .8, k) : 1); });
      S.layer(ring ? 1 : 10, g => {
        if (mode === "approach") { sunDisc(g, cx + lerp(420, 60, k / .75), cy - lerp(40, 0, k / .75), 34, 1); glow(g, cx + r * .9, cy, r * 1.5, "#ffb070", .25 * k); drawPlanet(g, S.planets, cx, cy, r, { rot: 2.5 + t * .02, tilt: .3, sun: [lerp(.3, .99, k / .75), 0, lerp(.95, .12, k / .75)], cloudRot: t * .01, lights: 1 }); return; }
        glow(g, cx, cy, r * 2.2, "#ff5a2a", .22 * ecl); glow(g, cx + Math.cos(-2.3) * r, cy + Math.sin(-2.3) * r, r * 1.2, "#ffb070", .3 * ecl);
        drawPlanet(g, S.planets, cx, cy, r, { rot: 2.5 + t * .02, tilt: .3, sun: [0, 0, -1], eclipse: ecl, lights: 1, cloudRot: t * .01 });
        eclipseRing(g, cx, cy, r, ecl, t, -2.3, ring ? fadeIn(t, D * .3, 1.5) : .4); });
      if (mode === "close") { // the lunar horizon under the eclipse, lit only by the red ring
        S.layer(5, g => massif(g, "eclM", { seed: 52, y: H * .9, amp: 80, n: 6, lit: .45, light: "#ff7a50", dark: "#0a080c" }));
        S.layer(3, g => { terrX(g, "eclT", { seed: 61, y: H * .92, amp: 26, col: "#2a2426", mid: "#1c181a", hi: "#8a5a50", lo: "#08070a", lit: .35, light: "#ff7a4a", craters: 14, rocks: 16, fall: .6, swells: 3 });
          basePro(g, W * .76, ridgeY(61, H * .92, 26, W * .76) + 6, .13, { t, dark: true, win: 1.3 }); }); }
      if (inside) { S.layer(1.4, g => { g.fillStyle = "#0b0d14"; g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.roundRect(W * .2, H * .08, W * .6, H * .62, 120); g.fill("evenodd");
          g.strokeStyle = "#3a3f4a"; g.lineWidth = 22; rr(g, W * .2, H * .08, W * .6, H * .62, 120); g.stroke(); g.strokeStyle = rgba("#ff7a3a", .35); g.lineWidth = 3; rr(g, W * .2 + 11, H * .08 + 11, W * .6 - 22, H * .62 - 22, 110); g.stroke();
          g.fillStyle = "#0e1018"; g.fillRect(-W, H * .82, W * 3, H); g.fillStyle = rgrad(g, W * .5, H * .84, 0, W * .5, [[0, "rgba(255,110,60,.16)"], [1, "rgba(255,110,60,0)"]]); g.fillRect(-W, H * .82, W * 3, H); });
        S.layer(1.1, g => { const ks = ["sam", "priya", "tomas", "cmdr", "you", "doc", "kenji", "amara"]; ks.forEach((key, i) => { const x = W * (.16 + i * .097), P = A.idle(t * .4 + i, i); P.head = -.12;
          person(g, { x, y: H * 1.02 + (i % 2) * 14, sc: .95, c: CREW[key], P, view: "back", slot: i % 2, light: { a: -Math.PI / 2, rim: "#ff7a3a", rimA: 1, amt: .85, shadow: "#05030a", cel: 0 } }); }); }); }
      S.screen(g => {
        if (mode === "approach") hud(g, t, .4, "ONE MORNING", "THE EARTH COVERS THE SUN", GOLD);
        if (mode === "close") hud(g, t, 1, "SEEN FROM THE MOON", "EVERY SUNRISE AND SUNSET AT ONCE", RED);
        if (ring) { chip(g, W / 2, H * .82, "SUNLIGHT BENT THROUGH THE AIR", "#ff8a3d", fadeIn(t, D * .12) * (1 - fadeIn(t, D * .55)), "center");
          text(g, "8 BILLION PEOPLE · ONE THIN BLUE SKIN OF AIR", W / 2, H * .88, { size: 30, w: 600, track: 5, a: fadeIn(t, D * .6, 1.2), glow: "rgba(0,0,0,.8)", glowR: 16 }); }
        if (inside) text(g, "NOBODY SAYS A WORD", W / 2, H * .64, { size: 22, w: 400, track: 10, col: "rgba(255,255,255,.6)", a: fadeIn(t, D * .4, 1) });
      });
    },
  },
  telescope: {
    grade: { bloom: .8, con: 1.12, vig: .9 },
    draw(S, sh) {
      const { t, p } = S, D = S.dur, star = sh.mode === "star";
      if (star) { // with your own eyes: a dark lunar night, the Milky Way, one star that moves
        S.cam = camAt({ from: { z: 1.0, y: 10 }, to: { z: 1.08, y: -10 } }, p);
        const sx = lerp(W * .12, W * .86, E.io2(p)), sy = H * .3 - Math.sin(p * Math.PI) * 80;
        lunar(S, { sunA: 0, lit: 0, stars: 1, ex: W * .2, ey: H * .3, er: 44, starSeed: 33,
          sky: g => { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 9; i++) { const u = i / 8; g.save(); g.translate(lerp(-W * .1, W * 1.1, u), lerp(H * .75, -H * .05, u)); g.rotate(-.5); g.scale(1, .35); glow(g, 0, 0, 420, "#8f9cf0", .09); g.restore(); }
              for (let i = 1; i < 40; i++) { const q = clamp(p - i * .005), x = lerp(W * .12, W * .86, E.io2(q)), y = H * .3 - Math.sin(q * Math.PI) * 80; g.fillStyle = `rgba(255,236,190,${.3 * (1 - i / 40)})`; circle(g, x, y, 2.2 * (1 - i / 40) + .5); g.fill(); } g.restore();
            const tw = .85 + .15 * Math.sin(t * 9); glow(g, sx, sy, 110, "#fff1c8", .5 * tw); glow(g, sx, sy, 28, "#ffffff", 1); circle(g, sx, sy, 5); g.fillStyle = "#fff"; g.fill();
            const a = fadeIn(t, D * .2, .6); if (a > 0) { g.strokeStyle = rgba(GOLD, .8 * a); g.lineWidth = 2; const b = 40; for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(sx + ax * b, sy + ay * (b - 14)); g.lineTo(sx + ax * b, sy + ay * b); g.lineTo(sx + ax * (b - 14), sy + ay * b); g.stroke(); }
              text(g, "RESCUE CAPSULE", sx + 56, sy - 14, { size: 20, w: 700, track: 4, align: "left", col: GOLD, a }); text(g, "INBOUND", sx + 56, sy + 14, { size: 17, w: 400, track: 3, align: "left", col: "rgba(255,255,255,.75)", a }); } },
          mid: (g, my) => basePro(g, W * .66, my(W * .66) + 8, .3, { t, win: 1.2, dark: true }) });
        S.screen(g => hud(g, t, .4, "THE THIRD NIGHT", "A MOVING STAR", GOLD));
        return;
      }
      S.cam = camAt("push", p);
      S.layer(2, g => { g.fillStyle = "#000"; g.fillRect(-W, -H, W * 3, H * 3);
        g.save(); circle(g, W / 2, H / 2, 430); g.clip(); spaceBg(g, "#02030a"); starfield(g, 121, 900, W * 1.6, H * 1.6, .8);
        drawPlanet(g, S.planets, W / 2, H / 2, 330, { rot: 4.9 + t * .02, tilt: .35, sun: [-.6, .2, .75], cloudRot: t * .01, lights: 1 });
        const lk = E.in2(inv(D * .2, D, t)); if (t > D * .18) { const path = k => [W * .43 + k * 120 + k * k * 160, H * .36 - k * 260 - k * k * 40]; trail(g, path, lk, .6, "#ffe2b0"); const [x, y] = path(lk); glow(g, x, y, 40, "#ffe2b0", 1); circle(g, x, y, 4); g.fillStyle = "#fff"; g.fill(); glow(g, W * .43, H * .36, 60, "#ffb35a", .5 * (1 - inv(D * .18, D * .5, t))); }
        const vg = rgrad(g, W / 2, H / 2, 250, 440, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.9)"]]); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore();
        g.strokeStyle = "rgba(127,216,255,.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 - 430, H / 2); g.lineTo(W / 2 + 430, H / 2); g.moveTo(W / 2, H / 2 - 430); g.lineTo(W / 2, H / 2 + 430); g.stroke(); circle(g, W / 2, H / 2, 60); g.stroke();
        for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 6 ? 8 : 18; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 436, H / 2 + Math.sin(a) * 436); g.lineTo(W / 2 + Math.cos(a) * (436 + l), H / 2 + Math.sin(a) * (436 + l)); g.stroke(); } });
      S.screen(g => { hud(g, t, .4, "TELESCOPE · EARTH", "LAUNCH DETECTED", "#6be38a");
        const ta = fadeIn(t, .3); text(g, "TRACKING", W - 120, 120, { font: F.mono, size: 24, w: 700, align: "right", col: "#6be38a", a: ta * (Math.sin(t * 6) > -.3 ? 1 : .4) });
        const s = Math.max(0, t - D * .18); text(g, "T+00:" + String(Math.floor(s * 9)).padStart(2, "0"), W - 120, 160, { font: F.mono, size: 24, w: 400, align: "right", col: "rgba(255,255,255,.7)", a: ta });
        text(g, "3 DAYS TO GO", W - 120, 200, { font: F.mono, size: 24, w: 700, align: "right", col: GOLD, a: fadeIn(t, D * .6) }); });
    },
  },
  splashdown: {
    grade: { bloom: .4, th: .92, temp: .05, con: 1.1, sat: 1.1, vig: .6 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: -10 }, to: { z: 1.14, y: 20 } }, p);
      const hz = H * .5;
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H * .5, 0, hz, [[0, "#1a4682"], [.6, "#5d97d2"], [.92, "#b9d6ee"], [1, "#e6eef4"]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .78, H * .14, 700, "#fff6dc", .3); sunX(g, W * .78, H * .14, 30, .9, { ghosts: false, burst: .5 }); });
      S.layer(6, g => { for (let i = 0; i < 6; i++) { const x = ((i * 430 + t * 12) % (W * 1.8)) - W * .3, y = H * (.12 + (i % 3) * .1); cloud(g, x, y, .6 + (i % 3) * .25, i); } });
      S.layer(2, g => {
        g.fillStyle = lgrad(g, 0, hz, 0, H * 1.2, [[0, "#3f86c4"], [.15, "#1f6aa8"], [1, "#062646"]]); g.fillRect(-W, hz, W * 3, H * 2);
        g.fillStyle = "rgba(220,235,250,.5)"; g.fillRect(-W, hz, W * 3, 2);
        g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = .35; g.drawImage(regoTile(), -W * .3, hz, W * 1.6, H * .6); g.restore();
        g.fillStyle = lgrad(g, 0, hz, 0, hz + 60, [[0, "rgba(200,225,245,.35)"], [1, "rgba(200,225,245,0)"]]); g.fillRect(-W, hz, W * 3, 60);
        // sun glitter path
        g.save(); g.globalCompositeOperation = "lighter"; const R = rng(4); for (let i = 0; i < 160; i++) { const y = hz + 4 + Math.pow(R(), 1.6) * H * .5, w = 6 + (y - hz) * .12 * R(), x = W * .78 + (R() - .5) * (40 + (y - hz) * .7) + Math.sin(t * 2 + i) * 6, a = (.5 + .5 * Math.sin(t * 5 + i * 1.3)) * .6;
          g.fillStyle = `rgba(255,250,230,${a})`; g.fillRect(x, y, w, 2); } g.restore();
        // wave field: perspective rows of crests with lit tops and shaded troughs, drifting
        for (let row = 0; row < 26; row++) { const u = row / 25, y = hz + 6 + Math.pow(u, 1.8) * (H * .62), amp = 1.5 + u * 10, len = 40 + u * 220, sp = 10 + u * 50, R = rng(row + 3);
          g.strokeStyle = `rgba(4,30,60,${.05 + u * .1})`; g.lineWidth = 1 + u * 5; g.beginPath(); for (let x = -W * .3; x < W * 1.3; x += len / 6) { const yy = y + Math.sin(x / len * TAU + t * (1 + u) + row) * amp; x <= -W * .3 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke();
          for (let k = 0; k < 10 + row; k++) { const x = (R() * W * 1.6 + t * sp * (R() < .5 ? 1 : -.4)) % (W * 1.6) - W * .3, w = len * (.3 + R() * .5); g.strokeStyle = `rgba(230,244,255,${(.1 + u * .25) * (.5 + .5 * Math.sin(t * 1.4 + k + row))})`; g.lineWidth = .8 + u * 2.2; g.beginPath(); g.moveTo(x, y - amp * .6); g.quadraticCurveTo(x + w / 2, y - amp * 1.4, x + w, y - amp * .6); g.stroke(); } }
        recoveryShip(g, W * .64, hz + 74, .95, t, p);
      });
      S.layer(1.3, g => { const bob = Math.sin(t * 1.5) * 8, x = W * .4, y = H * .74 + bob;
        floatChutes(g, x - 300, y + 30, t);
        capsuleCraft(g, x, y, 1.05, { rot: Math.sin(t) * .06, gold: true });
        g.fillStyle = "#f08a24"; rr(g, x - 135, y - 14, 270, 30, 14); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x - 120, y - 12, 240, 5);
        // the divers' boat bobbing alongside
        const bx = x + 330, by = y + 34 + Math.sin(t * 1.7 + 1) * 6; g.fillStyle = "rgba(255,255,255,.5)"; ell(g, bx, by + 8, 130, 10); g.fill(); g.fillStyle = "#f07a1c"; g.beginPath(); g.moveTo(bx - 110, by - 18); g.lineTo(bx + 120, by - 18); g.quadraticCurveTo(bx + 150, by - 10, bx + 110, by + 6); g.lineTo(bx - 100, by + 6); g.closePath(); g.fill(); g.fillStyle = "#2a2d33"; g.fillRect(bx - 100, by - 22, 210, 6);
        [[-52, "#c58b5c", 1], [2, "#e0b08a", -1], [54, "#8a5a3a", 1]].forEach(([dx, skin, fc], k) => { const P = A.idle(t + k, k); P.armF = k === 1 ? [1.9 + Math.sin(t * 3) * .2, .4] : [.7, .9]; P.smile = .5;
          person(g, { x: bx + dx, y: by - 4, sc: .36, face: fc, slot: 4 + k, c: { skin, hair: "#16120f", style: "short", outfit: "#15181e", accent: "#f08a24", casual: true }, P, light: { a: -1.1, rim: "#fff4dc", rimA: .7, amt: .3 }, shadow: false }); });
        g.fillStyle = "#f08a24"; g.beginPath(); g.moveTo(bx - 112, by - 14); g.lineTo(bx + 122, by - 14); g.quadraticCurveTo(bx + 150, by - 6, bx + 112, by + 8); g.lineTo(bx - 102, by + 8); g.closePath(); g.fill();
        g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(bx - 102, by + 1, 214, 7); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(bx - 108, by - 14, 228, 3);
        g.fillStyle = "rgba(255,255,255,.65)"; ell(g, x, y + 18, 190, 16); g.fill(); for (let i = 0; i < 3; i++) { const ph = fract(t * .5 + i / 3); g.strokeStyle = `rgba(255,255,255,${.5 * (1 - ph)})`; g.lineWidth = 2; ell(g, x, y + 20, 190 + ph * 160, 16 + ph * 14); g.stroke(); } });
      S.screen(g => { hud(g, t, .5, "PACIFIC OCEAN · OFF CALIFORNIA", "SPLASHDOWN", CYAN); chip(g, W - 120, 130, "EARTH'S GRAVITY · 6× HEAVIER", "#ff8a3d", fadeIn(t, D * .84), "right"); });
    },
  },
  blueSky: {
    grade: { bloom: .45, th: .92, temp: .05, con: 1.06, sat: 1.12, vig: .55, halo: .3 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: 0 }, to: { z: 1.06, y: -30 } }, p);
      const k = E.io2(inv(0, D * .3, t));
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, H * 2, [[0, mix3("#05070f", "#1d5fb0", k)], [.5, mix3("#0b1020", "#4f94d8", k)], [1, mix3("#121a30", "#a9d2f2", k)]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .85, H * .1, 700, "#fff6dc", .6 * k);
        g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const a = 2.4 + i * .13 + Math.sin(t * .2 + i) * .02; g.fillStyle = `rgba(255,248,225,${.05 * k})`; g.beginPath(); g.moveTo(W * .85, H * .1); g.lineTo(W * .85 + Math.cos(a - .03) * 2400, H * .1 + Math.sin(a - .03) * 2400); g.lineTo(W * .85 + Math.cos(a + .03) * 2400, H * .1 + Math.sin(a + .03) * 2400); g.fill(); } g.restore(); });
      S.layer(4, g => { g.globalAlpha = k; for (let i = 0; i < 7; i++) { const x = ((i * 340 + t * 16) % (W * 1.8)) - W * .35, y = H * (.12 + (i % 3) * .14); cloud(g, x, y, .7 + (i % 3) * .3, i + 3); } g.globalAlpha = 1;
        for (let i = 0; i < 3; i++) { const x = (W * .25 + t * 55 + i * 90) % (W * 1.4), y = H * .36 + i * 30 + Math.sin(t * 3 + i) * 8, f = 10 * Math.abs(Math.sin(t * 6 + i)); g.strokeStyle = `rgba(42,49,64,${k})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x - 10, y - f, x, y); g.quadraticCurveTo(x + 10, y - f, x + 20, y); g.stroke(); } });
      // the sea below (salt air), a ship rail behind you
      S.layer(3, g => { const hz = H * .8; g.globalAlpha = k; g.fillStyle = lgrad(g, 0, hz, 0, H * 1.3, [[0, "#3a7fc0"], [.4, "#1f5f9e"], [1, "#0d3a66"]]); g.fillRect(-W, hz, W * 3, H);
        g.fillStyle = lgrad(g, 0, hz - 40, 0, hz + 6, [[0, "rgba(220,235,250,0)"], [1, "rgba(220,235,250,.5)"]]); g.fillRect(-W, hz - 40, W * 3, 46);
        g.save(); g.globalCompositeOperation = "lighter"; const R = rng(4); for (let i = 0; i < 120; i++) { const y = hz + 6 + Math.pow(R(), 1.4) * H * .3, x = W * .85 + (R() - .5) * (200 + (y - hz) * 3) + Math.sin(t * 1.5 + i) * 6; g.fillStyle = `rgba(255,250,230,${(.3 + .4 * Math.sin(t * 3 + i * 1.7)) * .5})`; g.fillRect(x, y, 10 + R() * 30, 2); } g.restore(); g.globalAlpha = 1; });
      S.layer(1.6, g => { g.globalAlpha = k; const ry = H * .86; g.strokeStyle = "#e6eaf0"; g.lineWidth = 9; g.beginPath(); g.moveTo(-W, ry); g.lineTo(W * 2, ry); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(-W, ry + 60); g.lineTo(W * 2, ry + 60); g.stroke();
        for (let x = -100; x < W + 200; x += 170) { g.lineWidth = 7; g.beginPath(); g.moveTo(x, ry); g.lineTo(x, H * 1.2); g.stroke(); } g.globalAlpha = 1; }, { blur: 3 });
      S.layer(1.2, g => { const P = A.idle(t * .5, 2); P.smile = lerp(.3, 1, k); P.blink = lerp(0, .9, inv(D * .4, D * .6, t)); P.head = -.12; person(g, { x: W * .5, y: H * 1.16, sc: 1.45, c: Object.assign({}, CREW.you, { beard: 1 }), P, view: "front", light: { a: -Math.PI / 2 + .5, rim: "#fff6dc", rimA: .6, amt: .25 } }); });
      S.screen(g => { text(g, "BLUE", W / 2, H * .5, { size: 64, w: 300, track: 40 + 20 * E.out3(inv(D * .35, D, t)), a: fadeIn(t, D * .35, 1.2) * .92 }); text(g, "FOR THE FIRST TIME IN FOUR YEARS", W / 2, H * .57, { size: 22, w: 400, track: 8, col: "rgba(255,255,255,.8)", a: fadeIn(t, D * .55, 1) }); });
    },
  },
  beachMoon: {
    grade: { bloom: .9, temp: -.05, con: 1.12, vig: .75, halo: .7 },
    draw(S) {
      const { t, p } = S, D = S.dur; S.cam = camAt({ from: { z: 1.0, y: 30 }, to: { z: 1.12, y: -30 } }, p, E.io3);
      const hz = H * .6, mx = W * .62, my = lerp(H * .5, H * .28, E.io2(p));
      S.layer(Infinity, g => { g.fillStyle = lgrad(g, 0, -H, 0, hz, [[0, "#02040b"], [.7, "#0b1730"], [1, "#2a4068"]]); g.fillRect(-W, -H, W * 3, H * 3); starfield(g, 131, 1100, W * 1.6, H * 1.6, .7); milky(g, .45, -.5); });
      S.layer(10, g => { glow(g, mx, my, 460, "#bcd4ff", .35); glow(g, mx, my, 140, "#e8f0ff", .4); drawPlanet(g, S.planets, mx, my, 64, { moon: true, rot: 1, tilt: -.2, sun: [-.2, .1, 1] }); });
      S.layer(8, g => { // moonlit cloud streaks + a dark headland with a few lights
        const R = rng(12); for (let i = 0; i < 7; i++) { const y = H * (.2 + R() * .3), x = ((R() * W * 1.6 + t * (4 + R() * 4)) % (W * 1.8)) - W * .3, w = 320 + R() * 520;
          g.fillStyle = lgrad(g, x, 0, x + w, 0, [[0, "rgba(120,150,210,0)"], [.5, `rgba(${150 + (Math.abs(x + w / 2 - mx) < 400 ? 60 : 0)},170,220,${.12 + R() * .1})`], [1, "rgba(120,150,210,0)"]]); ell(g, x + w / 2, y, w / 2, 8 + R() * 14); g.fill(); }
        g.fillStyle = "#050a16"; g.beginPath(); g.moveTo(-W * .3, hz + 2); for (let x = -W * .3; x < W * .3; x += 30) g.lineTo(x, hz - 6 - Math.max(0, Math.sin((x + W * .3) / (W * .6) * Math.PI)) * 46 - Math.abs(fbm1(x * .01)) * 10); g.lineTo(W * .3, hz + 2); g.fill();
        for (let i = 0; i < 9; i++) { const x = -W * .2 + i * 52 + Math.sin(i * 3) * 14; g.fillStyle = "rgba(255,200,130,.85)"; g.fillRect(x, hz - 6 - (i % 3) * 5, 3, 2); glow(g, x, hz - 5, 10, "#ffb060", .4); } });
      S.layer(3, g => {
        g.fillStyle = lgrad(g, 0, hz, 0, H, [[0, "#1a3358"], [.4, "#0e2140"], [1, "#04101f"]]); g.fillRect(-W, hz, W * 3, H);
        g.fillStyle = lgrad(g, 0, hz - 30, 0, hz + 4, [[0, "rgba(120,160,230,0)"], [1, "rgba(120,160,230,.18)"]]); g.fillRect(-W, hz - 30, W * 3, 34);
        // perspective swell lines on the water
        for (let row = 0; row < 18; row++) { const u = row / 17, y = hz + 4 + Math.pow(u, 1.7) * (H * .8 - hz), amp = 1 + u * 4; g.strokeStyle = `rgba(160,190,240,${.05 + u * .08})`; g.lineWidth = .8 + u * 1.2; g.beginPath(); for (let x = -W * .3; x < W * 1.3; x += 40) { const yy = y + Math.sin(x * (.012 - u * .006) + t * (.6 + u) + row * 1.7) * amp; x <= -W * .3 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
        g.save(); g.globalCompositeOperation = "lighter"; const R = rng(8); for (let i = 0; i < 190; i++) { const y = hz + 3 + Math.pow(R(), 1.3) * (H * .82 - hz), d = (y - hz) / (H * .22), w = 8 + d * 40 * R(), x = mx + (R() - .5) * (30 + d * 160) + Math.sin(t * 1.6 + i) * 5, a = (.5 + .5 * Math.sin(t * 3 + i * 2.1)) * .7 * (1 - d * .4);
          g.fillStyle = `rgba(210,225,255,${a})`; g.fillRect(x - w / 2, y, w, 2); } g.restore();
        // foam lines washing in
        for (let i = 0; i < 3; i++) { const ph = fract(t * .12 + i / 3), y = lerp(H * .7, H * .815, E.out2(ph)); g.strokeStyle = `rgba(225,238,255,${.4 * Math.sin(ph * Math.PI)})`; g.lineWidth = 2.5; g.beginPath(); for (let x = -W * .2; x < W * 1.2; x += 30) { const yy = y + Math.sin(x * .008 + t * .5 + i) * 5 + fbm1(x * .02 + i * 9) * 4; x <= -W * .2 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
        // wet sand: dark, with a soft smear of moonlight
        g.fillStyle = lgrad(g, 0, H * .8, 0, H, [[0, "#232836"], [1, "#0b0d14"]]); g.beginPath(); g.moveTo(-W, H * .82); g.quadraticCurveTo(W * .5, H * .78, W * 2, H * .84); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
        g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = rgrad(g, mx, H * .86, 10, 260, [[0, "rgba(170,195,240,.16)"], [1, "rgba(170,195,240,0)"]]); ell(g, mx, H * .87, 280, 40); g.fill(); g.restore();
        g.strokeStyle = "rgba(230,240,255,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-W, H * .82 - 2); g.quadraticCurveTo(W * .5, H * .78 - 2, W * 2, H * .84 - 2); g.stroke(); });
      S.layer(1.6, g => { const P = A.sit(t, 1); P.head = -.25; P.armF = [.4, .4]; P.armB = [.3, .5]; person(g, { x: W * .36, y: H * .83, sc: .95, c: Object.assign({}, CREW.you, { beard: .6 }), P, view: "back", light: { a: -Math.PI / 2 + .4, rim: "#bcd4ff", rimA: 1, amt: .8, shadow: "#03050c", cel: 0 }, shadow: false }); });
      S.screen(g => { const a = fadeIn(t, D * .22, 1.4) * (1 - sstep(D - 1.2, D - .2, t)); text(g, "You came back anyway.", W / 2, H * .18, { font: F.serif, size: 58, w: 400, a, col: "#f2f4ff", glow: "rgba(150,180,255,.35)", glowR: 20 }); });
    },
  },
};


// ================================================================ premium lunar kit (cached art; per-frame cost = a few drawImage calls)
// regolith albedo mottling + fine grain tiles (overlay-composited onto the terrain)
function regoTile() { return cached("xk:rego", 640, 320, (s, w, h) => { const im = s.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm2(x / 60, y / 26, 5), m = fbm2(x / 14 + 40, y / 6, 3), v = clamp(128 + n * 130 + m * 46, 0, 255) | 0, i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  s.putImageData(im, 0, 0); }); }
function grainTile() { return cached("xk:grain", 256, 256, (s, w, h) => { const im = s.createImageData(w, h), d = im.data, R = rng(77);
  for (let i = 0; i < w * h; i++) { const v = clamp(128 + (R() - .5) * 110 * (R() < .12 ? 2.2 : 1), 0, 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } s.putImageData(im, 0, 0); }); }
// one crater seen at a grazing angle: rim lit toward the sun, bowl in shadow, a lit lens on the far inner wall, rim shadow outside
function crater(s, cx, cy, r, sq, sd, o, lit) {
  const ry = r * sq, L = r * 1.25;
  s.save(); s.translate(cx, cy); s.scale(1, sq); s.fillStyle = rgrad(s, 0, 0, r * .9, r * 2.1, [[0, rgba(o.hi, .11 * lit + .02)], [1, rgba(o.hi, 0)]]); s.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4); s.restore();
  s.fillStyle = `rgba(4,4,8,${.42 + .2 * lit})`; ell(s, cx - sd * r * .3, cy + ry * .08, r * 1.12, ry * 1.12); s.fill();
  s.fillStyle = rgba(o.hi, .3 * lit + .1); ell(s, cx + sd * r * .07, cy - ry * .05, r * 1.08, ry * 1.13); s.fill();
  s.save(); ell(s, cx, cy, r, ry); s.clip();
  s.fillStyle = lgrad(s, 0, cy - ry, 0, cy + ry, [[0, o.lo], [1, shade(o.col, -.5)]]); s.fillRect(cx - r, cy - ry, r * 2, ry * 2);
  s.fillStyle = lgrad(s, cx - sd * (L - r), 0, cx - sd * (L + r * .3), 0, [[0, rgba(o.hi, .55 * lit + .06)], [1, rgba(o.col, .5)]]); ell(s, cx - sd * L, cy + ry * .12, r, ry); s.fill();
  s.restore();
  s.strokeStyle = rgba(o.light || "#fff3df", .35 * lit + .05); s.lineWidth = Math.max(1, r * .03); s.beginPath(); s.ellipse(cx, cy, r, ry, 0, sd < 0 ? -1.1 : Math.PI - 1.1, sd < 0 ? 1.1 : Math.PI + 1.1); s.stroke();
}
// irregular boulder with a lit sun-side facet and a long hard shadow thrown away from the low sun
function boulder(s, bx, by, r, sd, o, lit, R, slen = 9) {
  const n = 8, pts = []; for (let i = 0; i < n; i++) { const a = Math.PI + i / (n - 1) * Math.PI, k = .72 + R() * .5; pts.push([bx + Math.cos(a) * r * 1.15 * k, by + Math.sin(a) * r * (.8 + R() * .3) * k]); }
  const Ls = r * slen;
  s.fillStyle = `rgba(4,4,8,${.4 + .25 * lit})`; s.beginPath(); s.moveTo(bx - r, by); s.lineTo(bx - sd * Ls, by + r * .1); s.lineTo(bx - sd * Ls * .95, by + r * .38); s.lineTo(bx + r, by + r * .28); s.closePath(); s.fill();
  s.beginPath(); s.moveTo(bx - r * 1.1, by + r * .12); pts.forEach(p => s.lineTo(p[0], p[1])); s.lineTo(bx + r * 1.1, by + r * .12); s.closePath();
  s.fillStyle = o.lo; s.fill(); s.save(); s.clip();
  s.fillStyle = lgrad(s, bx + sd * r, by - r, bx - sd * r * .4, by, [[0, rgba(o.hi, .95 * lit + .1)], [.55, rgba(o.col, .8)], [1, rgba(o.lo, 0)]]); s.fillRect(bx - r * 1.3, by - r * 1.3, r * 2.6, r * 1.6);
  s.restore();
  s.strokeStyle = rgba(o.light || "#fff3df", .7 * lit); s.lineWidth = Math.max(1, r * .08); s.beginPath(); for (let i = 0; i < n / 2 + 1; i++) { const p = pts[sd < 0 ? i : n - 1 - i]; i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); } s.stroke();
}
// a terrain plane: ridge silhouette (same profile as art.js ridge(), so ridgeY() still places things on it), regolith texture,
// rolling swells, perspective-squashed craters, boulders with long shadows, pebbles, rim-lit crest
export function terrX(g, key, o) {
  const w = o.w || W * 1.8, h = o.h || H * 1.2;
  const c = cached("xt:" + key, w, h, (s) => {
    const off = (w - W) / 2, sd = o.sun ?? -1, R = rng(o.seed * 91 + 7), y0 = o.y, amp = o.amp, cs = o.cscale || 1, lit = o.lit ?? 1, lc = o.light || "#fff3df";
    const pts = ridge(o.seed, y0, amp, o.rough || 1, w).map(([x, y]) => [x + off, y]), top = Math.min(...pts.map(p => p[1]));
    const path = () => { s.beginPath(); spline(s, pts); s.lineTo(w, h); s.lineTo(0, h); s.closePath(); };
    path(); s.fillStyle = lgrad(s, 0, top, 0, h, [[0, o.hi], [.1, o.col], [.6, o.mid || o.col], [1, o.lo]]); s.fill();
    s.save(); path(); s.clip();
    s.globalCompositeOperation = "overlay"; s.globalAlpha = .6 * (o.tex ?? 1); s.drawImage(regoTile(), -40, top - 30, w + 80, h - top + 30);
    s.globalAlpha = .3 * (o.tex ?? 1); s.save(); s.scale(1, .5); s.fillStyle = s.createPattern(grainTile(), "repeat"); s.fillRect(0, 0, w, h * 2); s.restore();
    s.globalCompositeOperation = "source-over"; s.globalAlpha = 1;
    s.fillStyle = lgrad(s, 0, 0, w, 0, sd < 0 ? [[0, rgba(lc, .13 * lit)], [.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.3)"]] : [[0, "rgba(0,0,0,.3)"], [.5, "rgba(0,0,0,0)"], [1, rgba(lc, .13 * lit)]]); s.fillRect(0, 0, w, h);
    // rolling swells: a lit lip with soft shade behind it reads as ground receding in depth
    const ns = o.swells ?? 6;
    for (let k = 0; k < ns; k++) { const u = (k + .4 + R() * .4) / ns, yy = top + amp * .7 + Math.pow(u, 1.45) * (h - top - amp * .7), sc = .3 + .7 * (yy - top) / (h - top), A = (8 + R() * 18) * sc * cs, ph = R() * 50;
      const line = []; for (let x = -40; x <= w + 40; x += 28) line.push([x, yy + fbm1(x / (380 * sc + 160) + ph) * A * 2.4]);
      s.beginPath(); spline(s, line); for (let i = line.length - 1; i >= 0; i--) s.lineTo(line[i][0], line[i][1] + A * 2.6); s.closePath();
      s.fillStyle = lgrad(s, 0, yy - A, 0, yy + A * 3, [[0, "rgba(0,0,0,0)"], [.3, `rgba(0,0,0,${.16 + .08 * lit})`], [1, "rgba(0,0,0,0)"]]); s.fill();
      s.beginPath(); spline(s, line); s.strokeStyle = lgrad(s, 0, 0, w, 0, [[0, rgba(o.hi, .14 * lit + .02)], [.3, rgba(o.hi, .03)], [.55, rgba(o.hi, .1 * lit + .02)], [.8, rgba(o.hi, .02)], [1, rgba(o.hi, .08 * lit)]]); s.lineWidth = 1 + sc * 1.5; s.stroke(); }
    // craters, far to near
    const cr = []; for (let i = 0; i < (o.craters ?? 30); i++) { const cy = top + amp * .55 + Math.pow(R(), .8) * (h - top - amp * .55 - 6), sc = .22 + .78 * (cy - top) / (h - top); cr.push([R() * w, cy, (5 + Math.pow(R(), 2.8) * 120) * sc * cs, sc]); }
    cr.sort((a, b) => a[1] - b[1]); for (const [cx, cy, r, sc] of cr) crater(s, cx, cy, r, .16 + sc * .17, sd, o, lit);
    // boulders
    const bl = []; for (let i = 0; i < (o.rocks ?? 26); i++) { const by = top + amp * .5 + Math.pow(R(), .7) * (h - top - amp * .5), sc = .22 + .78 * (by - top) / (h - top); bl.push([R() * w, by, (2 + Math.pow(R(), 3.2) * 30) * sc * cs]); }
    bl.sort((a, b) => a[1] - b[1]); for (const [bx, by, r] of bl) boulder(s, bx, by, r, sd, o, lit, R, o.slen ?? 9);
    // pebbles: tiny lit tops with hairline shadows
    const np = (w * (h - top)) / 1500 * (o.peb ?? 1);
    for (let i = 0; i < np; i++) { const x = R() * w, y = top + R() * (h - top), sc = .2 + .8 * (y - top) / (h - top), r = (.6 + Math.pow(R(), 3) * 3.2) * sc * cs * 1.3;
      s.fillStyle = `rgba(0,0,0,${.3 + .2 * lit})`; s.fillRect(x, y, r * (1.5 + 3 * lit), Math.max(.6, r * .5)); s.fillStyle = rgba(o.hi, .45 * lit + .12); s.fillRect(x - r * .6, y - r * .7, r * 1.1, r * .8); }
    // the ground falls off into shadow toward the camera (vignetted depth) and just below the crest
    s.fillStyle = lgrad(s, 0, top, 0, h, [[0, "rgba(0,0,0,0)"], [.55, "rgba(0,0,0,0)"], [1, `rgba(0,0,0,${o.fall ?? .28})`]]); s.fillRect(0, 0, w, h);
    s.restore();
    // crest: thin hot rim + soft spill
    s.save(); s.beginPath(); spline(s, pts); s.globalCompositeOperation = "lighter"; s.strokeStyle = rgba(lc, .05 * lit); s.lineWidth = 8; s.stroke(); s.strokeStyle = rgba(lc, .32 * lit + .04); s.lineWidth = 1.6; s.stroke(); s.restore();
  });
  g.drawImage(c, (W - (o.w || W * 1.8)) / 2, 0);
}
// distant massifs (Malapert-style): sunlit sun-facing slopes and summits, pitch-black lee faces, gullies (per-pixel, half res, cached)
export function massif(g, key, o) {
  const w = W * 2.2, h = H, q = 2;
  const c = cached("xm:" + key, w / q, h / q, (s, cw, ch) => {
    const R = rng(o.seed || 3), base = o.y / q, amp = o.amp / q, sd = o.sun ?? -1, lit = o.lit ?? 1;
    const L = rgbA(o.light || "#ffe9c8"), Dk = rgbA(o.dark || "#0b0c12");
    const peaks = []; for (let i = 0; i < (o.n || 7); i++) peaks.push([R() * cw, (.35 + R() * .6) * amp, (40 + R() * 110)]);
    if (o.peaks) for (const p of o.peaks) peaks.push([(p[0] + (w - W) / 2) / q, p[1] * amp, p[2] / q * .55]);
    const PAD = 16, Y = new Float32Array(cw + PAD * 2), sd0 = (o.seed || 3) * 7.7;
    for (let x = -PAD; x < cw + PAD; x++) { let v = amp * (.1 + .32 * Math.max(0, fbm1(x / 160 + sd0, 4) + .3)); for (const [px, ph, pw] of peaks) v = Math.max(v, ph * Math.exp(-Math.abs(x - px) / pw * 1.4) * (1 + .12 * fbm1(x / 14 + px, 3)));
      Y[x + PAD] = base - v - (1 - Math.abs(noise1(x / 26 + sd0))) * amp * .07 - fbm1(x / 9 + 3, 3) * amp * .025; }
    const im = s.createImageData(cw, ch), d = im.data;
    const SL = new Float32Array(cw); for (let x = 0; x < cw; x++) SL[x] = (Y[x + PAD + 4] - Y[x + PAD - 4]) * .35 / 8 + (Y[x + PAD * 2 - 1] - Y[x]) * .65 / (PAD * 2 - 1);
    for (let x = 0; x < cw; x++) { const y0 = Y[x + PAD], hgt = clamp((base - y0) / amp);
      for (let y = Math.max(0, Math.floor(y0)); y < ch; y++) { const below = y - y0, xi = clamp(Math.round(x - sd * below * .8), 0, cw - 1), sl = SL[xi], face = clamp((sd < 0 ? -sl : sl) * 1.6 + .06);
        const gl = fbm2(x / 9 + y / 14 * -sd, y / 5, 3), tilt = fbm2(x / 22 - y / 30 * sd, y / 12 + 3, 3), gu = clamp(.55 + gl * 1.4), fp = clamp(face + tilt * 1.1);
        let k = fp * Math.exp(-below / (5 + 34 * hgt)) * (.35 + .65 * hgt) * gu * lit + .05 * (1 - below / 80); if (below < 1.2) k = Math.max(k, .55 * clamp((sd < 0 ? -SL[x] : SL[x]) * 1.6 + .06) * lit + .1);
        k = clamp(k); const i = (y * cw + x) * 4, aa = below < 1 ? clamp(below + .001) : 1; d[i] = Dk[0] + (L[0] - Dk[0]) * k; d[i + 1] = Dk[1] + (L[1] - Dk[1]) * k; d[i + 2] = Dk[2] + (L[2] - Dk[2]) * k; d[i + 3] = 255 * aa; } }
    s.putImageData(im, 0, 0); });
  g.drawImage(c, (W - W * 2.2) / 2, 0, W * 2.2, H);
}
const rgbA = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
// soft Milky Way band (cached) over the starfield
export function milky(g, a = 1, rot = -.42) {
  if (a <= 0) return;
  const c = cached("xk:milky", 900, 300, (s, w, h) => { const im = s.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y - h / 2) / (h / 2), band = Math.exp(-v * v * 3.2), n = fbm2(x / 50, y / 30, 5), dk = fbm2(x / 22 + 9, y / 12, 3), i = (y * w + x) * 4;
      const k = clamp(band * (.55 + n * .9) - Math.max(0, dk) * band * .9); d[i] = 150 + 60 * n; d[i + 1] = 160 + 40 * n; d[i + 2] = 230; d[i + 3] = 255 * k * .5; }
    s.putImageData(im, 0, 0); });
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a * .5; g.translate(W / 2, H / 2); g.rotate(rot); g.drawImage(c, -W * 1.1, -H * .32, W * 2.2, H * .64); g.restore();
}
// the low polar sun: hot core, corona, starburst, anamorphic streak and lens ghosts toward frame centre
export function sunX(g, x, y, r = 20, a = 1, o = {}) {
  if (a <= 0) return; const op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter";
  glow(g, x, y, r * 30, "#ffcf8a", .16 * a); glow(g, x, y, r * 9, "#ffe7c0", .38 * a); glow(g, x, y, r * 3, "#fff6e6", .8 * a);
  for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI + .2, L = r * (i % 3 ? 7 : 16) * (o.burst ?? 1); g.save(); g.translate(x, y); g.rotate(an);
    g.fillStyle = lgrad(g, -L, 0, L, 0, [[0, "rgba(255,240,210,0)"], [.5, `rgba(255,246,228,${.32 * a})`], [1, "rgba(255,240,210,0)"]]); g.fillRect(-L, -r * .07, L * 2, r * .14); g.restore(); }
  g.fillStyle = lgrad(g, x - r * 60, y, x + r * 60, y, [[0, "rgba(110,160,255,0)"], [.5, `rgba(180,210,255,${.08 * a})`], [1, "rgba(110,160,255,0)"]]); g.fillRect(x - r * 14, y - r * .08, r * 28, r * .16);
  if (o.ghosts !== false) { const vx = W / 2 - x, vy = H / 2 - y; [[.45, 14, "#7fb8ff", .07], [.7, 34, "#9fe0c0", .05], [1.15, 22, "#ffb070", .06], [1.4, 70, "#8a7fff", .035], [1.75, 12, "#ffffff", .08]].forEach(([k, gr, col, ga]) => {
    const gx = x + vx * k, gy = y + vy * k; g.fillStyle = rgrad(g, gx, gy, gr * .2, gr, [[0, rgba(col, ga * a * .4)], [.8, rgba(col, ga * a)], [1, rgba(col, 0)]]); circle(g, gx, gy, gr); g.fill(); }); }
  circle(g, x, y, r); g.fillStyle = `rgba(255,253,246,${a})`; g.fill();
  g.globalCompositeOperation = op;
}
// Earth with a soft atmospheric halo
export function earthX(g, S, x, y, r, o = {}) {
  glow(g, x, y, r * 2.1, "#3f86ff", .16 * (o.halo ?? 1)); glow(g, x, y, r * 1.25, "#7fb8ff", .14 * (o.halo ?? 1));
  drawPlanet(g, S.planets, x, y, r, Object.assign({ rot: 4.1 + S.t * .02, tilt: .35, sun: [-.95, .05, .3], lights: 1, cloudRot: S.t * .01 }, o));
}
// out-of-focus foreground boulders framing the bottom corners (draw in a near, blurred layer)
export function fgRocksX(S, seed = 4, o = {}) {
  S.layer(.6, g => { const R = rng(seed), lit = o.lit ?? 1, lc = o.light || "#fff0d8";
    const spots = o.spots || [[-80, 1.0], [260, .7], [W - 330, .65], [W + 60, 1.1]];
    for (const [x0, k] of spots) { const x = x0 + (R() - .5) * 60, y = H * 1.0 + R() * 30, r = (90 + R() * 70) * k;
      g.fillStyle = "#0b0a0d"; g.beginPath(); g.moveTo(x - r * 1.6, y + r); for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI, q = .75 + R() * .4; g.lineTo(x + Math.cos(a) * r * 1.5 * q, y + Math.sin(a) * r * .95 * q); } g.lineTo(x + r * 1.6, y + r); g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = lgrad(g, x - r * 1.4, y - r, x, y, [[0, rgba(lc, .55 * lit)], [.5, rgba("#6a655e", .3 * lit)], [1, "rgba(0,0,0,0)"]]); g.fillRect(x - r * 2, y - r * 1.2, r * 4, r * 2.4); g.restore(); } }, { blur: o.blur ?? 10, slot: 8 });
}
// the base, cached per lighting: four half-buried modules under bagged regolith berms, tunnels, vertical solar arrays, comm mast,
// radiators, floodlight poles, crates and tanks, all with long low-sun shadows; lights are drawn live on top
const MODS = [[-300, 230], [-40, 260], [230, 220], [450, 170]], ARR = [[-520, 420], [560, 470], [-760, 330]];
function baseArt(dark) {
  return cached("xb:" + (dark ? "d" : "l"), 2600, 760, (s) => {
    s.translate(1000, 600); const R = rng(5);
    const hi = dark ? "#8a90a0" : "#f2e8d6", mid = dark ? "#40424a" : "#a0988c", lo = dark ? "#101116" : "#2a282b", shc = dark ? "rgba(3,4,8,.5)" : "rgba(4,4,8,.62)", lc = dark ? "#a8bce0" : "#fff1d8";
    // compacted apron + rover tracks
    s.fillStyle = dark ? "rgba(0,0,0,.18)" : "rgba(30,28,30,.16)"; ell(s, 60, 10, 900, 34); s.fill();
    s.strokeStyle = dark ? "rgba(0,0,0,.25)" : "rgba(25,23,25,.28)"; s.lineWidth = 3; for (const o2 of [0, 26]) { s.beginPath(); s.moveTo(-980, 30 + o2 * .3); s.bezierCurveTo(-600, 22 + o2 * .3, -300, 18 + o2 * .2, 120, 14 + o2 * .2); s.stroke(); }
    // long shadows (sun low on the left): berms, arrays, mast, poles
    s.fillStyle = shc;
    for (const [mx, mw] of MODS) { s.beginPath(); s.moveTo(mx - mw * .2, 0); s.lineTo(mx + mw * .6, -40); s.lineTo(mx + mw * .8 + 360, -2); s.lineTo(mx + mw * .8 + 380, 12); s.lineTo(mx + mw * .8, 12); s.closePath(); s.fill(); }
    for (const [ax, ah] of ARR) { s.beginPath(); s.moveTo(ax, 4); s.lineTo(ax + ah * 2.6, 10); s.lineTo(ax + ah * 2.6, 16); s.lineTo(ax, 12); s.fill(); s.beginPath(); s.moveTo(ax + ah * 1.1, 8); s.lineTo(ax + ah * 2.7, 12); s.lineTo(ax + ah * 2.65, 22); s.lineTo(ax + ah * 1.05, 16); s.fill(); }
    s.beginPath(); s.moveTo(-150, 4); s.lineTo(-150 + 560, 12); s.lineTo(-150 + 560, 17); s.lineTo(-150, 12); s.fill();
    // floodlight poles + tanks behind the berms
    for (const px of [-640, 700]) { s.fillStyle = mid; s.fillRect(px - 3, -190, 6, 190); s.fillStyle = "#2b2e36"; rr(s, px - 18, -200, 36, 14, 4); s.fill(); s.fillStyle = "#ffe8c0"; rr(s, px - 14, -190, 28, 5, 2); s.fill(); }
    // vertical solar arrays: lattice mast + two-column wing of cells, turned toward the sun
    for (const [ax, ah] of ARR) {
      s.strokeStyle = dark ? "#55596a" : "#8b8f98"; s.lineWidth = 3; s.beginPath(); s.moveTo(ax - 5, 0); s.lineTo(ax - 5, -ah); s.moveTo(ax + 5, 0); s.lineTo(ax + 5, -ah); s.stroke();
      s.lineWidth = 1.2; s.beginPath(); for (let yy = 0; yy > -ah; yy -= 16) { s.moveTo(ax - 5, yy); s.lineTo(ax + 5, yy - 16); } s.stroke();
      s.fillStyle = dark ? "#2a2c34" : "#575b64"; rr(s, ax - 16, -16, 32, 16, 3); s.fill();
      const pw = 54, ph = 46, cols = 2, rows = Math.floor((ah - 70) / (ph + 4)), x0 = ax - pw * cols * .5 * .62;
      for (let r2 = 0; r2 < rows; r2++) for (let c2 = 0; c2 < cols; c2++) { const px = x0 + c2 * pw * .62 + 2, py = -ah + 30 + r2 * (ph + 4), pwx = pw * .62 - 3;
        s.fillStyle = lgrad(s, px, py, px + pwx, py + ph, dark ? [[0, "#1d2a44"], [1, "#0b1222"]] : [[0, "#3d63a0"], [.45, "#1c2f55"], [1, "#0f1a33"]]); s.fillRect(px, py, pwx, ph);
        s.strokeStyle = dark ? "rgba(120,150,210,.25)" : "rgba(150,185,240,.5)"; s.lineWidth = 1; for (let k = 1; k < 4; k++) { s.beginPath(); s.moveTo(px, py + k * ph / 4); s.lineTo(px + pwx, py + k * ph / 4); s.stroke(); } s.beginPath(); s.moveTo(px + pwx / 2, py); s.lineTo(px + pwx / 2, py + ph); s.stroke();
        if (!dark) { s.fillStyle = "rgba(255,236,205,.28)"; s.fillRect(px, py, 3, ph); } }
      s.fillStyle = dark ? "#6b7080" : "#c9cdd4"; s.fillRect(ax - 2, -ah - 18, 4, 18); }
    // comm mast + dish
    s.strokeStyle = dark ? "#55596a" : "#8b8f98"; s.lineWidth = 2.5; s.beginPath(); s.moveTo(-160, 0); s.lineTo(-150, -230); s.lineTo(-140, 0); s.stroke(); s.lineWidth = 1; s.beginPath(); for (let yy = 0; yy > -220; yy -= 18) { s.moveTo(-160 + (-yy) * .043, yy); s.lineTo(-140 - (-yy - 18) * .043, yy - 18); } s.stroke();
    s.save(); s.translate(-150, -238); s.rotate(-.55); s.fillStyle = lgrad(s, -50, -20, 50, 20, [[0, hi], [1, mid]]); ell(s, 0, 0, 52, 22); s.fill(); s.fillStyle = dark ? "#2a2c34" : "#77736d"; ell(s, 3, 3, 40, 14); s.fill(); s.strokeStyle = mid; s.lineWidth = 2; s.beginPath(); s.moveTo(0, 0); s.lineTo(26, -30); s.stroke(); s.restore();
    s.strokeStyle = mid; s.lineWidth = 2; s.beginPath(); s.moveTo(-120, -150); s.lineTo(-120, -300); s.stroke();
    // radiator fins behind module 3
    for (let i = 0; i < 3; i++) { const rx = 190 + i * 34; s.fillStyle = lgrad(s, rx, -190, rx + 26, -60, dark ? [[0, "#6a6f7c"], [1, "#2a2c34"]] : [[0, "#f4f2ec"], [1, "#9a968e"]]); s.fillRect(rx, -200 + i * 10, 24, 140); s.strokeStyle = "rgba(0,0,0,.18)"; s.lineWidth = 1; for (let k = 0; k < 8; k++) { s.beginPath(); s.moveTo(rx, -190 + i * 10 + k * 16); s.lineTo(rx + 24, -190 + i * 10 + k * 16); s.stroke(); } }
    // tunnels (partly buried, ribbed)
    for (let i = 0; i < MODS.length - 1; i++) { const x1 = MODS[i][0] + MODS[i][1] * .5, x2 = MODS[i + 1][0] - MODS[i + 1][1] * .5;
      s.fillStyle = lgrad(s, 0, -46, 0, 0, [[0, hi], [.5, mid], [1, lo]]); rr(s, x1, -44, x2 - x1, 44, 18); s.fill();
      s.strokeStyle = "rgba(0,0,0,.22)"; s.lineWidth = 2; for (let x = x1 + 12; x < x2; x += 18) { s.beginPath(); s.moveTo(x, -42); s.lineTo(x, 0); s.stroke(); } }
    // berms: bagged regolith mounds, lit on the sun side
    for (const [mx, mw] of MODS) { const hb = 112, half = mw * .82;
      const mound = () => { s.beginPath(); s.moveTo(mx - half, 6); s.bezierCurveTo(mx - half * .7, -hb * 1.22, mx + half * .7, -hb * 1.25, mx + half, 6); s.closePath(); };
      mound(); s.fillStyle = lgrad(s, mx - half, -hb, mx + half, 0, [[0, hi], [.35, mid], [.75, shade(mid, -.45)], [1, lo]]); s.fill();
      s.save(); mound(); s.clip();
      s.globalCompositeOperation = "overlay"; s.globalAlpha = .55; s.drawImage(regoTile(), mx - half, -hb * 1.3, half * 2, hb * 1.4); s.globalCompositeOperation = "source-over"; s.globalAlpha = 1;
      for (let r2 = 0; r2 < 7; r2++) { const yy = -6 - r2 * 16; for (let x = mx - half + (r2 % 2) * 17; x < mx + half; x += 34) { const u = (x - (mx - half)) / (half * 2);
        s.fillStyle = `rgba(0,0,0,${.12 + .2 * u})`; rr(s, x + 1, yy - 1, 32, 14, 6); s.fill(); s.fillStyle = rgba(hi, .22 * (1 - u)); rr(s, x + 2, yy - 2, 28, 4, 2); s.fill(); } }
      s.restore();
      s.save(); s.beginPath(); s.moveTo(mx - half, 6); s.bezierCurveTo(mx - half * .7, -hb * 1.22, mx + half * .7, -hb * 1.25, mx + half, 6); s.strokeStyle = rgba(lc, dark ? .25 : .7); s.lineWidth = 2.5;
      s.setLineDash([half * 1.1, 9999]); s.stroke(); s.restore();
      // the white module end peeking out with its hatch vestibule
      s.fillStyle = "rgba(0,0,0,.35)"; rr(s, mx - 40, -70, 84, 76, 14); s.fill();
      s.fillStyle = lgrad(s, mx - 38, 0, mx + 38, 0, dark ? [[0, "#9aa0ae"], [1, "#3a3d46"]] : [[0, "#fbfaf6"], [.6, "#d4d1ca"], [1, "#77746e"]]); rr(s, mx - 38, -72, 76, 72, 12); s.fill();
      s.strokeStyle = "rgba(0,0,0,.2)"; s.lineWidth = 1.5; s.beginPath(); s.moveTo(mx - 38, -50); s.lineTo(mx + 38, -50); s.moveTo(mx - 38, -20); s.lineTo(mx + 38, -20); s.stroke();
      s.fillStyle = "#2a2f3a"; rr(s, mx - 18, -60, 36, 60, 8); s.fill(); s.fillStyle = "#3b4250"; rr(s, mx - 14, -56, 28, 54, 6); s.fill();
      s.fillStyle = "#ffbf73"; rr(s, mx - 9, -50, 18, 12, 4); s.fill();
      s.fillStyle = PAL.red; s.fillRect(mx + 22, -66, 10, 4); s.fillStyle = "#ffcf5a"; s.fillRect(mx - 34, -10, 68, 3);
      s.fillStyle = dark ? "rgba(255,255,255,.35)" : "rgba(30,34,44,.7)"; s.font = "700 11px " + F.mono; s.textAlign = "center"; s.fillText("0" + (MODS.findIndex(m => m[0] === mx) + 1), mx + 27, -30); }
    // greenhouse skylight on module 4
    s.fillStyle = "#ff8ae0"; rr(s, 420, -96, 60, 12, 6); s.fill();
    // crates + tanks
    for (const [cx, cy, cw, chh] of [[620, 0, 60, 44], [684, 0, 44, 44], [640, -44, 50, 34]]) { s.fillStyle = lgrad(s, cx, 0, cx + cw, 0, dark ? [[0, "#5a5e6a"], [1, "#22242a"]] : [[0, "#e8e3da"], [1, "#8a857c"]]); s.fillRect(cx, cy - chh, cw, chh); s.strokeStyle = "rgba(0,0,0,.25)"; s.strokeRect(cx + .5, cy - chh + .5, cw - 1, chh - 1); s.fillStyle = PAL.red; s.fillRect(cx, cy - chh + 6, cw, 4); }
    for (const tx of [-870, -820]) { s.fillStyle = rgrad(s, tx - 8, -36, 2, 30, [[0, hi], [1, lo]]); circle(s, tx, -24, 24); s.fill(); s.fillStyle = mid; s.fillRect(tx - 14, -6, 4, 6); s.fillRect(tx + 10, -6, 4, 6); }
  });
}
export function basePro(g, x, y, s = 1, o = {}) {
  const t = o.t || 0, win = o.win ?? 1, dark = !!o.dark;
  g.drawImage(baseArt(dark), x - 1000 * s, y - 600 * s, 2600 * s, 760 * s);
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [mx] of MODS) glow(g, mx, -44, 80, "#ffb15c", .5 * win);
  glow(g, 450, -90, 260, "#ff5fd2", .38 * win);
  for (const px of [-640, 700]) { glow(g, px, -186, 60, "#fff0d0", .7 * win); const op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = rgrad(g, px, 0, 10, 180, [[0, `rgba(255,236,200,${.16 * win})`], [1, "rgba(255,236,200,0)"]]); ell(g, px, 4, 200, 26); g.fill(); g.globalCompositeOperation = op; }
  for (const [ax, ah] of ARR) { const on = fract(t * .5 + ax * .013) < .5; g.fillStyle = on ? "#ff3b30" : "#5a1410"; circle(g, ax, -ah - 22, 5); g.fill(); if (on) glow(g, ax, -ah - 22, 34, "#ff3b30", .7); }
  const on2 = fract(t * .5 + .5) < .5; g.fillStyle = on2 ? "#ff3b30" : "#5a1410"; circle(g, -120, -304, 5); g.fill(); if (on2) glow(g, -120, -304, 34, "#ff3b30", .7);
  g.restore();
}
// cached lander art (crew cabin or cargo pallet on a gold-foil descent stage); origin = bottom of the descent stage, footpads at y = +32
function landerArt(kind) {
  const SC = 2;
  return cached("xl2:" + kind, 300 * SC, 400 * SC, (s) => {
    s.scale(SC, SC); s.translate(150, 340); const R = rng(kind === "cargo" ? 3 : 9);
    // rear legs (behind)
    s.strokeStyle = "#5d626b"; s.lineWidth = 5; for (const sd of [-1, 1]) { s.beginPath(); s.moveTo(sd * 40, -40); s.lineTo(sd * 92, 26); s.stroke(); }
    // engine bell, heat tinted
    s.fillStyle = lgrad(s, -26, 0, 26, 0, [[0, "#3a3550"], [.3, "#8a7aa0"], [.55, "#c8a070"], [1, "#2a2630"]]); s.beginPath(); s.moveTo(-14, -14); s.lineTo(14, -14); s.lineTo(28, 22); s.quadraticCurveTo(0, 28, -28, 22); s.closePath(); s.fill();
    s.fillStyle = "#14121a"; ell(s, 0, 22, 28, 6); s.fill();
    // descent stage: octagon seen front-on, gold MLI foil with wrinkles
    const face = (x0, x1, y0, y1, c0, c1) => { s.fillStyle = lgrad(s, x0, y0, x1, y1, [[0, c0], [1, c1]]); s.fillRect(x0, y0, x1 - x0, y1 - y0); };
    face(-96, -60, -96, -8, "#e8c060", "#a87a28"); face(60, 96, -96, -8, "#8a6420", "#4a3410"); face(-60, 60, -100, -8, "#f6d070", "#b8862e");
    s.save(); s.beginPath(); s.rect(-96, -100, 192, 92); s.clip();
    // crinkled MLI: a jittered grid of facets, each catching the light differently
    const gx = 14, gy = 9, cw = 192 / gx, chh = 92 / gy, V = []; for (let j = 0; j <= gy; j++) { V.push([]); for (let i = 0; i <= gx; i++) V[j].push([-96 + i * cw + (i % gx ? (R() - .5) * cw * .8 : 0), -100 + j * chh + (j % gy ? (R() - .5) * chh * .8 : 0)]); }
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const a2 = V[j][i], b2 = V[j][i + 1], c2 = V[j + 1][i + 1], d2 = V[j + 1][i], side = a2[0] < -60 ? .25 : a2[0] > 60 ? -.45 : 0;
      for (const tri of R() < .5 ? [[a2, b2, c2], [a2, c2, d2]] : [[a2, b2, d2], [b2, c2, d2]]) { const v = (R() - .5) * .7 + side; s.fillStyle = v > 0 ? `rgba(255,244,200,${v * .55})` : `rgba(60,36,6,${-v * .6})`; poly(s, tri); s.fill(); } }
    s.fillStyle = "rgba(255,250,220,.35)"; s.fillRect(-60, -100, 7, 92); s.restore();
    s.strokeStyle = "rgba(60,40,10,.55)"; s.lineWidth = 1.5; s.beginPath(); s.moveTo(-60, -100); s.lineTo(-60, -8); s.moveTo(60, -100); s.lineTo(60, -8); s.moveTo(-96, -54); s.lineTo(96, -54); s.stroke();
    s.fillStyle = "#2c2f36"; s.fillRect(-98, -12, 196, 6); s.fillRect(-98, -102, 196, 5);
    // spherical tank peeking out
    s.fillStyle = "#16181e"; rr(s, -40, -92, 80, 70, 10); s.fill(); s.fillStyle = rgrad(s, -10, -66, 4, 32, [[0, "#e6e9ee"], [.6, "#8d949e"], [1, "#3a3f48"]]); circle(s, 0, -56, 26); s.fill();
    s.strokeStyle = "#6c717a"; s.lineWidth = 3; s.beginPath(); s.moveTo(-40, -30); s.lineTo(40, -30); s.stroke();
    // front legs: primary + secondary struts, footpads
    for (const sd of [-1, 1]) { s.strokeStyle = "#a9aeb6"; s.lineWidth = 7; s.beginPath(); s.moveTo(sd * 80, -60); s.lineTo(sd * 128, 28); s.stroke();
      s.strokeStyle = "rgba(255,255,255,.45)"; s.lineWidth = 2; s.beginPath(); s.moveTo(sd * 80 - 2, -60); s.lineTo(sd * 128 - 2, 26); s.stroke();
      s.strokeStyle = "#7d828b"; s.lineWidth = 4; s.beginPath(); s.moveTo(sd * 94, -14); s.lineTo(sd * 120, 14); s.moveTo(sd * 60, -10); s.lineTo(sd * 116, 6); s.stroke();
      s.fillStyle = lgrad(s, sd * 128 - 24, 0, sd * 128 + 24, 0, [[0, "#c9cdd4"], [1, "#5d626b"]]); ell(s, sd * 128, 30, 26, 7); s.fill(); }
    // RCS quads
    for (const sd of [-1, 1]) { s.fillStyle = "#3a3d46"; rr(s, sd * 96 + (sd > 0 ? 0 : -14), -84, 14, 16, 3); s.fill(); s.fillStyle = "#1a1c22"; s.fillRect(sd * 96 + (sd > 0 ? 12 : -18), -80, 6, 4); s.fillRect(sd * 96 + (sd > 0 ? 12 : -18), -74, 6, 4); }
    if (kind === "cargo") {
      // cargo pallet: strapped containers
      s.fillStyle = "#2c2f36"; s.fillRect(-104, -110, 208, 10);
      const boxes = [[-98, -196, 92, 86, "#c9c4b9"], [-2, -196, 100, 86, "#d47a22"], [-80, -262, 74, 66, "#bdb8ad"], [-2, -262, 82, 66, "#c9c4b9"]];
      for (const [bx, by, bw, bh, col] of boxes) { s.fillStyle = lgrad(s, bx, by, bx + bw, by + bh, [[0, shade(col, .15)], [.6, col], [1, shade(col, -.35)]]); s.fillRect(bx, by, bw, bh);
        s.strokeStyle = "rgba(0,0,0,.25)"; s.lineWidth = 1.5; s.strokeRect(bx + .5, by + .5, bw - 1, bh - 1); s.beginPath(); s.moveTo(bx, by + bh * .5); s.lineTo(bx + bw, by + bh * .5); s.stroke();
        s.fillStyle = "rgba(255,255,255,.4)"; s.fillRect(bx, by, 4, bh); }
      s.fillStyle = "#1c1f25"; s.font = "700 15px " + F.display; s.textAlign = "center"; s.fillText("FOOD", -52, -150); s.fillStyle = "#fff"; s.fillText("FOOD", 48, -150);
      s.strokeStyle = "#ffcf5a"; s.lineWidth = 3; for (const x of [-60, 40]) { s.beginPath(); s.moveTo(x, -262); s.lineTo(x, -110); s.stroke(); } s.beginPath(); s.moveTo(-100, -170); s.lineTo(98, -170); s.stroke();
      s.fillStyle = "#c9cdd4"; s.fillRect(80, -300, 3, 40); s.fillStyle = "#e9edf2"; ell(s, 82, -302, 12, 4); s.fill();
    } else {
      // crew cabin: faceted pressure shell with windows, hatch, docking ring, antenna dish
      s.fillStyle = lgrad(s, -74, 0, 74, 0, [[0, "#fbfaf6"], [.5, "#d8d5ce"], [1, "#6f6c66"]]); poly(s, [[-74, -100], [74, -100], [64, -200], [34, -236], [-34, -236], [-64, -200]]); s.fill();
      s.strokeStyle = "rgba(40,40,50,.22)"; s.lineWidth = 1.5; s.beginPath(); s.moveTo(-68, -150); s.lineTo(68, -150); s.moveTo(-64, -200); s.lineTo(64, -200); s.moveTo(-24, -100); s.lineTo(-20, -236); s.moveTo(24, -100); s.lineTo(20, -236); s.stroke();
      s.fillStyle = "#1c2636"; poly(s, [[-50, -200], [-14, -200], [-16, -176], [-46, -178]]); s.fill(); poly(s, [[14, -200], [50, -200], [46, -178], [16, -176]]); s.fill();
      s.fillStyle = "rgba(150,200,255,.5)"; poly(s, [[-46, -197], [-30, -197], [-32, -186], [-44, -187]]); s.fill();
      s.fillStyle = "#cfccc4"; rr(s, -22, -146, 44, 44, 6); s.fill(); s.strokeStyle = "#8a877f"; s.lineWidth = 2; s.stroke(); s.fillStyle = "#6c717a"; rr(s, 10, -128, 6, 12, 2); s.fill();
      s.fillStyle = "#9aa1ab"; s.fillRect(-26, -246, 52, 10); s.fillStyle = "#c9cdd4"; s.fillRect(-20, -252, 40, 6);
      s.strokeStyle = "#9aa1ab"; s.lineWidth = 3; s.beginPath(); s.moveTo(50, -220); s.lineTo(76, -262); s.stroke(); s.save(); s.translate(78, -266); s.rotate(-.5); s.fillStyle = "#e9edf2"; ell(s, 0, 0, 18, 7); s.fill(); s.restore();
      s.fillStyle = PAL.red; s.fillRect(-70, -116, 140, 5); s.fillStyle = "#3c5a8a"; s.fillRect(-70, -109, 140, 3);
    }
    // sun-side rim light down the whole left edge
    s.globalCompositeOperation = "source-atop"; s.fillStyle = lgrad(s, -130, 0, 130, 0, [[0, "rgba(255,240,215,.22)"], [.35, "rgba(255,240,215,0)"], [.7, "rgba(0,0,10,0)"], [1, "rgba(0,0,10,.35)"]]); s.fillRect(-150, -340, 300, 400);
  });
}
function landerX(g, x, y, s = 1, o = {}) {
  const t = o.t || 0;
  if (o.thrust > 0) { const f = o.thrust * (1 + .12 * Math.sin(t * 43) + .06 * Math.sin(t * 71)); g.save(); if (o.ground !== undefined) { g.beginPath(); g.rect(x - 2000, y - 2000, 4000, o.ground - y + 2000); g.clip(); } g.translate(x, y); g.scale(s, s); g.globalCompositeOperation = "lighter";
    g.fillStyle = lgrad(g, 0, 20, 0, 300 * f, [[0, "rgba(255,252,240,.95)"], [.18, "rgba(190,215,255,.6)"], [1, "rgba(120,160,255,0)"]]); g.beginPath(); g.moveTo(-24, 22); g.lineTo(24, 22); g.lineTo(60 * f, 300 * f); g.lineTo(-60 * f, 300 * f); g.closePath(); g.fill();
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,255,255,${.25 * f})`; ell(g, 0, 40 + i * 34 * f, 14 - i * 2, 6); g.fill(); }
    glow(g, 0, 30, 150 * f, "#cfe4ff", .8); g.restore(); }
  g.drawImage(landerArt(o.cargo ? "cargo" : "crew"), x - 150 * s, y - 340 * s, 300 * s, 400 * s);
}

// crew ship (capsule + service module + four solar wings), nose toward +x; lit from above-left; o = {burn, rcs, t}
export function shipX(g, x, y, s = 1, rot = 0, o = {}) {
  const t = o.t || 0; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const wing = (dir, far) => { g.save(); g.translate(-70, 0); g.rotate(dir * (2.35 + (far ? .25 : 0))); g.globalAlpha = far ? .75 : 1;
    g.fillStyle = "#8a8f98"; g.fillRect(0, -2, 40, 4);
    for (let k = 0; k < 4; k++) { const px = 40 + k * 44; g.fillStyle = lgrad(g, px, -20, px + 42, 20, far ? [[0, "#16233d"], [1, "#0b1324"]] : [[0, "#4a72b8"], [.5, "#1f3563"], [1, "#101c38"]]); g.fillRect(px, -19, 42, 38);
      g.strokeStyle = "rgba(160,190,240,.45)"; g.lineWidth = 1; for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(px + j * 10.5, -19); g.lineTo(px + j * 10.5, 19); g.stroke(); } g.beginPath(); g.moveTo(px, 0); g.lineTo(px + 42, 0); g.stroke();
      g.strokeStyle = "#c9a24a"; g.lineWidth = 2; g.strokeRect(px, -19, 42, 38); }
    if (!far) { g.fillStyle = "rgba(255,240,215,.25)"; g.fillRect(40, -19, 176, 6); } g.restore(); };
  wing(-1, true); wing(1, true);
  // engine bell + burn
  g.fillStyle = lgrad(g, 0, -26, 0, 26, [[0, "#9aa1ab"], [.5, "#5d626b"], [1, "#2a2d33"]]); g.beginPath(); g.moveTo(-118, -14); g.lineTo(-156, -30); g.lineTo(-156, 30); g.lineTo(-118, 14); g.closePath(); g.fill();
  if (o.burn > 0) { const f = o.burn * (1 + .1 * Math.sin(t * 40)); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, -156, 0, -156 - 240 * f, 0, [[0, "rgba(230,240,255,.95)"], [.25, "rgba(140,180,255,.6)"], [1, "rgba(90,130,255,0)"]]);
    g.beginPath(); g.moveTo(-156, -26); g.lineTo(-156 - 240 * f, -50 * f); g.lineTo(-156 - 240 * f, 50 * f); g.lineTo(-156, 26); g.fill(); glow(g, -160, 0, 90 * f, "#cfe4ff", .8); g.restore(); }
  // service module: silver cylinder, foil band, radiators, RCS
  g.fillStyle = lgrad(g, 0, -48, 0, 48, [[0, "#f4f5f7"], [.35, "#c9cdd4"], [.8, "#5d626b"], [1, "#2a2d33"]]); rr(g, -120, -48, 112, 96, 6); g.fill();
  g.fillStyle = lgrad(g, 0, -48, 0, 48, [[0, "#ffe08a"], [.4, "#c99a3a"], [1, "#5a3e12"]]); g.fillRect(-100, -48, 26, 96);
  g.strokeStyle = "rgba(60,40,10,.4)"; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-100, -40 + i * 16); g.lineTo(-74, -36 + i * 16 + (i % 2) * 4); g.stroke(); }
  g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1.5; for (const xx of [-60, -36]) { g.beginPath(); g.moveTo(xx, -48); g.lineTo(xx, 48); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(-66, -46, 26, 10);
  g.fillStyle = "#3a3d46"; rr(g, -50, -56, 16, 10, 2); g.fill(); rr(g, -50, 46, 16, 10, 2); g.fill();
  wing(-1, false); wing(1, false);
  // heat shield + capsule cone + windows + docking nose
  g.fillStyle = "#4a3426"; rr(g, -10, -54, 12, 108, 4); g.fill();
  g.fillStyle = lgrad(g, 0, -54, 0, 54, [[0, "#ffffff"], [.4, "#d8d5ce"], [.85, "#6f6c66"], [1, "#3a3834"]]); g.beginPath(); g.moveTo(2, -52); g.lineTo(78, -20); g.lineTo(78, 20); g.lineTo(2, 52); g.closePath(); g.fill();
  g.strokeStyle = "rgba(40,40,50,.2)"; g.lineWidth = 1; for (let i = 1; i < 4; i++) { const xx = 2 + i * 19; g.beginPath(); g.moveTo(xx, -52 + i * 8); g.lineTo(xx, 52 - i * 8); g.stroke(); }
  g.fillStyle = "#1c2636"; poly(g, [[30, -30], [46, -24], [46, -12], [30, -14]]); g.fill(); g.fillStyle = "rgba(255,200,130,.6)"; poly(g, [[32, -27], [44, -22], [44, -16], [32, -17]]); g.fill();
  g.fillStyle = "#9aa1ab"; g.fillRect(78, -16, 12, 32); g.fillStyle = "#c9cdd4"; g.fillRect(90, -11, 6, 22);
  g.fillStyle = PAL.red; g.fillRect(14, -47, 4, 94);
  if (o.rcs) { const ph = fract(t * .7); if (ph < .25) { const a = 1 - ph / .25; g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(220,235,255,${.5 * a})`; ell(g, -42, -62 - ph * 80, 8 + ph * 30, 16 + ph * 50); g.fill(); g.restore(); } }
  g.restore();
}
// launch complex: concrete pad + flame trench, lattice service tower with crew arm, lightning masts with catenary wires, floodlights
function padTower(g, x, gy, night, t, go) {
  const steel = night ? "#1a1c24" : "#2b2a34", steel2 = night ? "#2a2d38" : "#3d3b48", lit = night ? "#c9a070" : "#ff9a5a";
  // lightning masts + wires
  for (const mx of [x - 420, x + 470]) { g.fillStyle = steel; g.beginPath(); g.moveTo(mx - 9, gy); g.lineTo(mx - 3, gy - 980); g.lineTo(mx + 3, gy - 980); g.lineTo(mx + 9, gy); g.fill(); }
  g.strokeStyle = night ? "rgba(150,170,210,.18)" : "rgba(60,50,70,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 420, gy - 975); g.quadraticCurveTo(x + 25, gy - 760, x + 470, gy - 975); g.moveTo(x - 420, gy - 975); g.lineTo(x - 760, gy); g.moveTo(x + 470, gy - 975); g.lineTo(x + 820, gy); g.stroke();
  // pad deck + trench
  g.fillStyle = night ? "#15171e" : "#4a4552"; g.fillRect(x - 420, gy - 6, 840, 40); g.fillStyle = night ? "#0a0b10" : "#2a2630"; g.fillRect(x - 70, gy - 6, 140, 40);
  g.fillStyle = night ? "rgba(255,190,120,.2)" : "rgba(255,200,150,.35)"; g.fillRect(x - 420, gy - 6, 840, 3);
  // service tower: lattice with X bracing and platforms, warm rim from the sunset side
  const tx = x + 95, tw = 74, th = 860;
  g.fillStyle = steel; g.fillRect(tx, gy - th, 7, th); g.fillRect(tx + tw - 7, gy - th, 7, th);
  g.strokeStyle = steel2; g.lineWidth = 3; g.beginPath(); for (let yy = 0; yy < th; yy += 54) { g.moveTo(tx, gy - yy); g.lineTo(tx + tw, gy - yy - 54); g.moveTo(tx + tw, gy - yy); g.lineTo(tx, gy - yy - 54); } g.stroke();
  g.fillStyle = steel2; for (let yy = 0; yy < th; yy += 108) g.fillRect(tx - 6, gy - yy - 6, tw + 12, 6);
  g.fillStyle = rgba(lit, night ? .35 : .55); g.fillRect(tx + tw - 3, gy - th, 3, th);
  // crew access arm swings away at ignition
  const aa = go * 1.2; g.save(); g.translate(tx, gy - 740); g.rotate(aa); g.fillStyle = steel2; g.fillRect(-70, -12, 70, 24); g.fillStyle = night ? "#3a3020" : "#5a4a40"; g.fillRect(-82, -16, 16, 32); g.fillStyle = "rgba(255,210,150,.6)"; g.fillRect(-80, -6, 10, 10); g.restore();
  g.fillStyle = steel; g.fillRect(tx + 10, gy - th - 60, 4, 60);
  // obstruction lights + floodlights
  for (let k = 0; k < 6; k++) { const yy = gy - 120 - k * 140, on = Math.sin(t * 3 + k) > 0; g.fillStyle = on ? "#ff3b30" : "#5a1410"; circle(g, tx + tw + 4, yy, 4); g.fill(); if (on) glow(g, tx + tw + 4, yy, 22, "#ff3b30", .55); }
  for (const fx of [x - 300, x + 330]) { g.fillStyle = steel; g.fillRect(fx - 3, gy - 120, 6, 120); g.fillStyle = "#fff4dc"; rr(g, fx - 14, gy - 128, 28, 10, 3); g.fill(); glow(g, fx, gy - 124, 50, "#fff0d0", night ? .8 : .45);
    const op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, fx, gy - 124, x, gy - 600, [[0, `rgba(255,240,210,${night ? .16 : .07})`], [1, "rgba(255,240,210,0)"]]); g.beginPath(); g.moveTo(fx - 10, gy - 124); g.lineTo(x - 60, gy - 760); g.lineTo(x + 60, gy - 760); g.lineTo(fx + 10, gy - 124); g.fill(); g.globalCompositeOperation = op; }
}
// Earth's atmosphere lit from behind: an uneven ring, brightest toward the hidden sun, layered red -> orange -> pale gold with a thin
// blue outer skin, cloud tops nicking the inner edge
function eclipseRing(g, cx, cy, r, ecl, t, a0, blue = .4) {
  if (ecl <= 0) return; const op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; const n = 180;
  g.fillStyle = rgrad(g, cx, cy, r * .98, r * 1.22, [[0, `rgba(255,70,30,${.5 * ecl})`], [.25, `rgba(255,60,25,${.18 * ecl})`], [1, "rgba(255,60,25,0)"]]); g.beginPath(); g.arc(cx, cy, r * 1.22, 0, TAU); g.arc(cx, cy, r * .98, 0, TAU, true); g.fill();
  for (let i = 0; i < n; i++) { const a = i / n * TAU, da = TAU / n * 1.15, d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)), I = clamp(.32 + .68 * Math.exp(-d * d / .5) + .14 * fbm1(a * 3 + 9, 3) + .05 * Math.sin(t * .8 + a * 5)) * ecl;
    g.lineWidth = r * (.012 + .03 * I); g.strokeStyle = `rgba(230,${36 + 60 * I | 0},${14 + 16 * I | 0},${.42 * I})`; g.beginPath(); g.arc(cx, cy, r * (1.008 + .01 * I), a, a + da); g.stroke();
    g.lineWidth = r * .006; g.strokeStyle = `rgba(255,${110 + 80 * I | 0},${50 + 30 * I | 0},${.4 * I})`; g.beginPath(); g.arc(cx, cy, r * 1.003, a, a + da); g.stroke();
    const hot = clamp((I - .62) / .38); if (hot > 0) { g.lineWidth = r * .006; g.strokeStyle = `rgba(255,236,200,${.55 * hot})`; g.beginPath(); g.arc(cx, cy, r * 1.002, a, a + da); g.stroke(); }
    g.lineWidth = r * .006; g.strokeStyle = `rgba(110,170,255,${.35 * blue * I})`; g.beginPath(); g.arc(cx, cy, r * (1.03 + .006 * I), a, a + da); g.stroke(); }
  const bx = cx + Math.cos(a0) * r * 1.01, by = cy + Math.sin(a0) * r * 1.01; glow(g, bx, by, r * .5, "#ffd9a0", .55 * ecl); glow(g, bx, by, r * .12, "#fff4e0", .8 * ecl);
  g.globalCompositeOperation = op;
  // cloud tops silhouetted against the bright arc
  const R = rng(19); g.fillStyle = "#050306"; for (let i = 0; i < 26; i++) { const a = a0 + (R() - .5) * 1.1, w = r * (.002 + R() * .005); ell(g, cx + Math.cos(a) * r * 1.0, cy + Math.sin(a) * r * 1.0, w * 2.2, w, a + Math.PI / 2); g.fill(); }
}
// cached rover art: six mesh wheels on a rocker bogie, pressurised cab, regolith bucket on an arm; o.dark = night palette
function roverArt(dark, bucket) {
  return cached("xv:" + (dark ? "d" : "l") + (bucket ? "b" : ""), 520, 260, (s) => {
    s.translate(250, 210); const hi = dark ? "#8a90a0" : "#f4f2ec", mid = dark ? "#4a4e5a" : "#bdb8ae", lo = dark ? "#16181e" : "#3a3d44";
    // bogie + wheels
    s.strokeStyle = "#2a2d33"; s.lineWidth = 7; s.beginPath(); s.moveTo(-110, -26); s.lineTo(-40, -52); s.lineTo(30, -26); s.moveTo(-10, -52); s.lineTo(70, -40); s.lineTo(110, -26); s.stroke();
    for (const wx of [-110, -10, 110]) { s.fillStyle = "#1c1e24"; circle(s, wx, -26, 26); s.fill(); s.strokeStyle = dark ? "#5a5e6a" : "#8a8f98"; s.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; s.beginPath(); s.moveTo(wx + Math.cos(a) * 10, -26 + Math.sin(a) * 10); s.lineTo(wx + Math.cos(a) * 24, -26 + Math.sin(a) * 24); s.stroke(); }
      circle(s, wx, -26, 24); s.stroke(); s.fillStyle = dark ? "#6a6e7a" : "#c9cdd4"; circle(s, wx, -26, 8); s.fill(); }
    // chassis deck + battery boxes
    s.fillStyle = lgrad(s, 0, -78, 0, -54, [[0, mid], [1, lo]]); rr(s, -130, -78, 260, 22, 6); s.fill();
    s.fillStyle = dark ? "#3a3d46" : "#d8a63a"; rr(s, -120, -100, 70, 24, 4); s.fill(); s.fillStyle = "rgba(0,0,0,.25)"; s.fillRect(-120, -88, 70, 2);
    // pressurised cab
    s.fillStyle = lgrad(s, -40, -170, 120, -78, [[0, hi], [.6, mid], [1, lo]]); s.beginPath(); s.moveTo(-40, -78); s.lineTo(-40, -150); s.quadraticCurveTo(-36, -172, -10, -174); s.lineTo(70, -174); s.quadraticCurveTo(120, -170, 128, -120); s.lineTo(128, -78); s.closePath(); s.fill();
    s.fillStyle = "#18222f"; s.beginPath(); s.moveTo(78, -164); s.quadraticCurveTo(112, -160, 118, -122); s.lineTo(80, -122); s.closePath(); s.fill(); s.fillStyle = "rgba(170,210,255,.35)"; s.beginPath(); s.moveTo(84, -160); s.quadraticCurveTo(100, -158, 104, -146); s.lineTo(86, -146); s.closePath(); s.fill();
    s.fillStyle = "#18222f"; rr(s, 10, -160, 50, 30, 8); s.fill(); s.fillStyle = "rgba(255,200,130,.6)"; rr(s, 14, -156, 18, 10, 4); s.fill();
    s.strokeStyle = "rgba(0,0,0,.2)"; s.lineWidth = 1.5; s.beginPath(); s.moveTo(-40, -120); s.lineTo(128, -120); s.moveTo(0, -174); s.lineTo(0, -78); s.stroke();
    s.fillStyle = PAL.red; s.fillRect(-40, -100, 168, 5); s.fillStyle = "#3a3d46"; rr(s, -34, -150, 22, 60, 6); s.fill();
    s.strokeStyle = dark ? "#6a6e7a" : "#9aa1ab"; s.lineWidth = 2.5; s.beginPath(); s.moveTo(-20, -174); s.lineTo(-24, -214); s.stroke(); s.fillStyle = hi; ell(s, -24, -216, 14, 5); s.fill();
    // headlight housing
    s.fillStyle = "#2a2d33"; rr(s, 120, -112, 16, 14, 3); s.fill(); s.fillStyle = "#fff4dc"; rr(s, 130, -110, 6, 10, 2); s.fill();
    if (bucket) { s.strokeStyle = dark ? "#55596a" : "#8b8f98"; s.lineWidth = 8; s.beginPath(); s.moveTo(-120, -80); s.lineTo(-170, -40); s.lineTo(-200, -12); s.stroke();
      s.fillStyle = lgrad(s, -240, -40, -170, 0, [[0, mid], [1, lo]]); s.beginPath(); s.moveTo(-236, -40); s.lineTo(-176, -40); s.lineTo(-186, 0); s.lineTo(-230, 0); s.closePath(); s.fill();
      s.fillStyle = dark ? "#3a3e4c" : "#8d877e"; s.beginPath(); s.moveTo(-234, -40); s.quadraticCurveTo(-206, -62, -178, -40); s.closePath(); s.fill();
      s.strokeStyle = "#2a2d33"; s.lineWidth = 3; for (let k = 0; k < 4; k++) { s.beginPath(); s.moveTo(-228 + k * 12, 0); s.lineTo(-230 + k * 12, 8); s.stroke(); } }
  });
}
function roverX(g, x, y, s = 1, o = {}) {
  const f = o.face || 1;
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "rgba(4,4,8,.5)"; g.beginPath(); g.moveTo(-140, 0); g.lineTo(560, 6); g.lineTo(560, 14); g.lineTo(140, 8); g.closePath(); g.fill(); g.restore();
  g.save(); g.translate(x, y); g.scale(s * f, s); g.drawImage(roverArt(!!o.dark, !!o.bucket), -250, -210, 520, 260);
  if (o.lights !== false) { glow(g, 136, -104, 50, "#fff6dc", .8); const op = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; const gr = g.createLinearGradient(136, -104, 700, -40); gr.addColorStop(0, "rgba(255,246,220,.28)"); gr.addColorStop(1, "rgba(255,246,220,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(136, -110); g.lineTo(720, -190); g.lineTo(720, 30); g.closePath(); g.fill(); g.globalCompositeOperation = op; }
  g.restore();
}
// engine plume hitting the regolith: ground glow, a flat sheet of dust sprayed sideways (no air: straight, fast), ballistic grains
function engineDust(g, x, gy, k, t, seed = 1, sc = 1) {
  if (k <= .01) return; const R = rng(seed), op = g.globalCompositeOperation;
  g.globalCompositeOperation = "lighter"; g.fillStyle = rgrad(g, x, gy, 10, 520 * sc, [[0, `rgba(210,225,255,${.4 * k})`], [.3, `rgba(255,230,200,${.14 * k})`], [1, "rgba(255,230,200,0)"]]); ell(g, x, gy, 560 * sc, 70 * sc); g.fill(); g.globalCompositeOperation = op;
  for (let i = 0; i < 260; i++) { const sd = R() < .5 ? -1 : 1, sp = (500 + R() * 1500) * sc, ph = fract(t * (.8 + R() * .9) + R()), xx = x + sd * (50 * sc + ph * sp), yy = gy - 4 - R() * 46 * sc * ph * ph, l = (40 + R() * 90) * sc;
    g.strokeStyle = `rgba(232,218,198,${.5 * k * (1 - ph)})`; g.lineWidth = 1 + R() * 1.6; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - sd * l, yy + 3); g.stroke(); }
  g.fillStyle = lgrad(g, 0, gy - 70 * sc, 0, gy + 10, [[0, "rgba(220,205,185,0)"], [1, `rgba(220,205,185,${.32 * k})`]]); ell(g, x, gy - 8, 900 * sc * k, 60 * sc); g.fill();
  dustBurst(g, x, gy, fract(t * 1.3) * 1.5, Math.floor(t * 1.3) + seed, 60, 1.7, "#e2d6c4");
}

// ---------- route / ship / icon helpers (signal + debris)
const bez = (P, u) => { const [a, b, c] = P, m = 1 - u; return [m * m * a[0] + 2 * m * u * b[0] + u * u * c[0], m * m * a[1] + 2 * m * u * b[1] + u * u * c[1]]; };
function route(g, P, u, col, a = 1) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = rgba(col === "#ffffff" ? "#cfe4ff" : col, .22); g.lineWidth = 2; g.setLineDash([6, 10]); g.beginPath(); g.moveTo(...P[0]); g.quadraticCurveTo(...P[1], ...P[2]); g.stroke(); g.setLineDash([]);
  if (u > 0) { g.strokeStyle = rgba(col, .85); g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = bez(P, u * i / 40); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.restore();
}
function shipAt(g, P, u, kind, t) {
  const [x, y] = bez(P, u), [x2, y2] = bez(P, Math.max(0, u - .01)), ang = Math.atan2(y - y2, x - x2);
  glow(g, x, y, 60, kind === "cargo" ? GOLD : "#cfe4ff", .55);
  g.save(); g.translate(x, y); g.rotate(ang);
  g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, -14, 0, -60, 0, [[0, "rgba(255,240,210,.9)"], [1, "rgba(120,170,255,0)"]]); g.beginPath(); g.moveTo(-14, -5); g.lineTo(-60 - 6 * Math.sin(t * 40), 0); g.lineTo(-14, 5); g.fill(); g.globalCompositeOperation = "source-over";
  if (kind === "cargo") { g.fillStyle = "#c9a24a"; rr(g, -16, -12, 30, 24, 4); g.fill(); g.fillStyle = "#8a6a2a"; g.fillRect(-16, -2, 30, 4); g.strokeStyle = "#b0b5bd"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-10, 12); g.lineTo(-18, 20); g.moveTo(-10, -12); g.lineTo(-18, -20); g.stroke(); }
  else { g.fillStyle = "#d9dde3"; g.fillRect(-16, -9, 16, 18); g.fillStyle = "#f4f2ee"; g.beginPath(); g.moveTo(0, -11); g.lineTo(20, -5); g.lineTo(20, 5); g.lineTo(0, 11); g.fill(); g.fillStyle = "#3c5a8a"; g.fillRect(-14, -26, 10, 16); g.fillRect(-14, 10, 10, 16); }
  g.restore();
}
function lockIcon(g, x, y, s = 1, a = 1) {
  if (a <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  glow(g, 0, 0, 90, RED, .35); g.strokeStyle = "#e9edf2"; g.lineWidth = 9; g.beginPath(); g.arc(0, -18, 22, Math.PI, 0); g.lineTo(22, 0); g.moveTo(-22, -18); g.lineTo(-22, 0); g.stroke();
  g.fillStyle = RED; rr(g, -34, -4, 68, 52, 10); g.fill(); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-34, -4, 68, 6); g.fillStyle = "#3a0d08"; circle(g, 0, 16, 7); g.fill(); g.fillRect(-3, 16, 6, 16);
  g.restore();
}
// glowing exhaust trail along a path function k -> [x, y]
function trail(g, path, k, len, col) {
  g.save(); g.globalCompositeOperation = "lighter"; const n = 30;
  for (let i = 0; i < n; i++) { const k1 = k - len * i / n, k2 = k - len * (i + 1) / n; if (k2 < 0) break; const [x1, y1] = path(k1), [x2, y2] = path(k2);
    g.strokeStyle = rgba(col, .7 * (1 - i / n)); g.lineWidth = 2 + 10 * (i / n); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  g.restore();
}
function miniRocket(g, x, y, ang, s, t) {
  glow(g, x, y, 90 * s, "#ffcf8a", .7);
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.globalCompositeOperation = "lighter"; const L = 90 + 12 * Math.sin(t * 45);
  g.fillStyle = lgrad(g, -40, 0, -40 - L, 0, [[0, "rgba(255,255,240,1)"], [.3, "rgba(255,200,110,.9)"], [1, "rgba(255,90,30,0)"]]); g.beginPath(); g.moveTo(-40, -9); g.quadraticCurveTo(-40 - L * .5, -16, -40 - L, 0); g.quadraticCurveTo(-40 - L * .5, 16, -40, 9); g.fill(); g.globalCompositeOperation = "source-over";
  g.fillStyle = "#2a2d33"; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(-26, sd * 10); g.lineTo(-44, sd * 22); g.lineTo(-40, sd * 10); g.fill(); }
  g.fillStyle = lgrad(g, 0, -11, 0, 11, [[0, "#ffffff"], [.6, "#d6dae0"], [1, "#7d838c"]]); g.fillRect(-40, -10, 62, 20);
  g.beginPath(); g.moveTo(22, -10); g.quadraticCurveTo(44, -8, 52, 0); g.quadraticCurveTo(44, 8, 22, 10); g.fill(); g.fillStyle = PAL.red; g.fillRect(4, -10, 5, 20); g.fillStyle = "#1b1e24"; g.fillRect(-20, -10, 3, 20);
  g.restore();
}
// F6a: three animated inset "lenses": a net, a harpoon, a tug dragging a dead satellite down to burn
function cleanupCards(g, t, D, cx, cy, re) {
  const cards = [["NETS", "CATCH IT", W * .2, D * .16], ["HARPOONS", "SPEAR IT", W * .5, D * .33], ["SMALL SPACECRAFT", "DRAG IT DOWN TO BURN", W * .8, D * .5]], y = H * .3, R0 = 150;
  cards.forEach(([lab, sub, x, t0], i) => {
    const k = E.outBack(clamp((t - t0) / .7)); if (k <= 0) return; const u = clamp((t - t0 - .4) / Math.max(2.5, D * .3));
    // leader line into the debris cloud
    const ang = -2.4 + i * .8, px = cx + Math.cos(ang) * re * 1.3, py = cy + Math.sin(ang) * re * 1.15; g.strokeStyle = rgba(CYAN, .35 * clamp(k)); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + R0); g.lineTo(px, py); g.stroke(); circle(g, px, py, 5); g.fillStyle = CYAN; g.fill();
    g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = "rgba(6,12,26,.88)"; circle(g, 0, 0, R0); g.fill(); g.save(); circle(g, 0, 0, R0 - 3); g.clip();
    const Rs = rng(30 + i); for (let j = 0; j < 40; j++) { g.fillStyle = `rgba(255,255,255,${.2 + Rs() * .4})`; g.fillRect(Rs() * 300 - 150, Rs() * 300 - 150, 1.5, 1.5); }
    if (i === 0 || i === 2) g.scale(1.3, 1.3);
    if (i === 0) { // net flies in and wraps a tumbling fragment
      const fx = 20, fy = 0; g.save(); g.translate(fx, fy); g.rotate(t * .8); g.fillStyle = "#9aa1ab"; g.beginPath(); g.moveTo(-26, -14); g.lineTo(10, -24); g.lineTo(28, 4); g.lineTo(4, 24); g.lineTo(-22, 14); g.fill(); g.fillStyle = "#d8a63a"; g.fillRect(-8, -8, 16, 12); g.restore();
      const nk = E.out3(clamp(u * 1.6)), wrap = E.io2(clamp(u * 1.6 - .6)), nx = lerp(-200, fx, nk), sz = lerp(90, 40, wrap);
      g.strokeStyle = CYAN; g.lineWidth = 1.6; for (let a = -3; a <= 3; a++) { g.beginPath(); g.moveTo(nx + a * sz / 3, fy - sz); g.quadraticCurveTo(nx + a * sz / 3 + 20 * (1 - wrap), fy, nx + a * sz / 3, fy + sz); g.stroke(); g.beginPath(); g.moveTo(nx - sz, fy + a * sz / 3); g.quadraticCurveTo(nx, fy + a * sz / 3 - 20 * (1 - wrap), nx + sz, fy + a * sz / 3); g.stroke(); }
      for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { circle(g, nx + ax * sz, fy + ay * sz, 4); g.fillStyle = GOLD; g.fill(); } }
    if (i === 1) { // harpoon with tether hits a dead satellite
      const hk = E.in2(clamp(u * 2)), hx = lerp(-170, -30, hk), jolt = u > .5 ? Math.exp(-(u - .5) * 12) * 8 : 0;
      satellite(g, 40 + jolt, 0, .55, .3 + (u > .5 ? (u - .5) * .6 : 0), "#b9c3cf");
      g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-160, 60); g.quadraticCurveTo(-100, 40, hx - 30, 10); g.stroke();
      g.save(); g.translate(hx, 0); g.rotate(-.05); g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.moveTo(-40, 8); g.lineTo(0, 0); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(16, -1); g.lineTo(-4, -10); g.lineTo(-4, 8); g.fill(); g.restore();
      if (u > .5) glow(g, -26, 0, 60, "#ffe2b0", Math.exp(-(u - .5) * 8)); }
    if (i === 2) { // tug grabs a dead satellite, then both sink into the atmosphere and burn
      const dk = E.io2(clamp(u * 1.5)), sink = E.in2(clamp(u * 1.4 - .45)), sy = lerp(-30, 140, sink), sxp = lerp(0, -40, sink);
      g.fillStyle = rgba("#4d8cff", .5); g.beginPath(); g.arc(0, 560, 470, 0, TAU); g.fill(); g.strokeStyle = rgba("#7fd8ff", .7); g.lineWidth = 3; g.beginPath(); g.arc(0, 560, 470, -2.4, -.7); g.stroke();
      const burn = clamp((sy - 60) / 60); if (burn > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, sxp, sy, sxp - 30, sy - 120, [[0, `rgba(255,170,80,${.9 * burn})`], [1, "rgba(255,80,30,0)"]]); g.beginPath(); g.moveTo(sxp - 30, sy); g.lineTo(sxp - 50, sy - 140); g.lineTo(sxp + 30, sy - 140); g.lineTo(sxp + 30, sy); g.fill(); g.restore(); glow(g, sxp, sy + 10, 70, "#ff8a3d", burn); }
      satellite(g, sxp, sy, .4, .2, "#8a8f98");
      const tx = lerp(120, 0, dk) + sxp, ty = sy - 44; g.fillStyle = "#9be15d"; rr(g, tx - 18, ty - 14, 36, 28, 6); g.fill(); g.strokeStyle = "#9be15d"; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty + 14); g.lineTo(tx, ty + 26); g.stroke(); glow(g, tx + 22, ty, 26, "#cfe4ff", .6); }
    g.restore(); g.strokeStyle = rgba(CYAN, .7); g.lineWidth = 2.5; circle(g, 0, 0, R0); g.stroke(); g.restore();
    text(g, lab, x, y - R0 - 58, { size: 34, w: 700, track: 6, col: "#fff", a: clamp(k) }); text(g, sub, x, y - R0 - 22, { size: 18, w: 400, track: 4, col: CYAN, a: clamp(k) });
  });
}


// ---------- the rescue capsule: shielded crew capsule on a gold-foil landing stage
function rescueCraft(g, x, y, s = 1, o = {}) {
  const t = o.t || 0, hk = o.hatch || 0; g.save(); g.translate(x, y); g.scale(s, s);
  if (o.thrust > 0) { const f = o.thrust * (1 + .15 * Math.sin(t * 40)); g.globalCompositeOperation = "lighter";
    g.fillStyle = lgrad(g, 0, 10, 0, 280 * f, [[0, "rgba(255,250,235,.95)"], [.3, "rgba(160,200,255,.55)"], [1, "rgba(120,160,255,0)"]]); g.beginPath(); g.moveTo(-26, 10); g.lineTo(26, 10); g.lineTo(52 * f, 280 * f); g.lineTo(-52 * f, 280 * f); g.fill(); glow(g, 0, 20, 130 * f, "#cfe4ff", .8); g.globalCompositeOperation = "source-over"; }
  for (const sd of [-1, 1]) { g.strokeStyle = "#8a8f98"; g.lineWidth = 8; g.beginPath(); g.moveTo(sd * 80, -60); g.lineTo(sd * 155, 26); g.stroke(); g.lineWidth = 4; g.strokeStyle = "#6c717a"; g.beginPath(); g.moveTo(sd * 100, -20); g.lineTo(sd * 150, 20); g.stroke(); g.fillStyle = "#6c717a"; ell(g, sd * 156, 28, 28, 7); g.fill(); }
  g.fillStyle = "#2e3138"; g.beginPath(); g.moveTo(-26, -12); g.lineTo(26, -12); g.lineTo(36, 12); g.lineTo(-36, 12); g.fill();
  g.fillStyle = lgrad(g, -125, 0, 125, 0, [[0, "#f0c45a"], [.45, "#c99a3a"], [1, "#6a4e1e"]]); rr(g, -125, -104, 250, 94, 14); g.fill();
  g.strokeStyle = "rgba(80,55,15,.35)"; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-118 + i * 28, -100); g.lineTo(-110 + i * 28 + (i % 2) * 6, -14); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(-125, -104, 250, 5);
  // capsule (sun from the left)
  g.fillStyle = lgrad(g, -115, 0, 115, 0, [[0, "#f2f0ea"], [.55, "#c9c4ba"], [1, "#67645e"]]); g.beginPath(); g.moveTo(-115, -104); g.lineTo(-56, -330); g.quadraticCurveTo(0, -350, 56, -330); g.lineTo(115, -104); g.closePath(); g.fill();
  g.save(); g.clip(); g.strokeStyle = "rgba(40,40,50,.18)"; g.lineWidth = 1.5; for (let r = 0; r < 7; r++) { const yy = -120 - r * 32; g.beginPath(); g.moveTo(-130, yy); g.lineTo(130, yy); g.stroke(); for (let c = -4; c <= 4; c++) { g.beginPath(); g.moveTo(c * 26 + (r % 2) * 13, yy); g.lineTo(c * 26 + (r % 2) * 13, yy - 32); g.stroke(); } }
  g.fillStyle = "#3a3d44"; g.fillRect(-130, -140, 260, 26); g.fillStyle = PAL.red; g.fillRect(-130, -150, 260, 7); g.restore();
  g.fillStyle = "#1c2636"; rr(g, -74, -292, 26, 18, 6); g.fill(); g.fillStyle = "rgba(150,200,255,.45)"; rr(g, -70, -290, 10, 6, 3); g.fill();
  g.strokeStyle = "#9aa1ab"; g.lineWidth = 3; g.beginPath(); g.moveTo(20, -342); g.lineTo(34, -390); g.stroke(); g.fillStyle = "#e9edf2"; ell(g, 36, -392, 14, 5, -.3); g.fill();
  // hatch: closed panel, or an open doorway with a soft warm interior
  const hx = -8, hy = -268, hw = 74, hh = 112;
  if (hk > 0) { g.fillStyle = "#24180f"; rr(g, hx - hw / 2, hy, hw, hh, 16); g.fill(); g.save(); rr(g, hx - hw / 2, hy, hw, hh, 16); g.clip();
    g.fillStyle = rgrad(g, hx, hy + 40, 4, 90, [[0, `rgba(255,205,140,${.55 * hk})`], [1, "rgba(120,70,30,0)"]]); g.fillRect(hx - hw, hy, hw * 2, hh); g.fillStyle = `rgba(60,70,90,${.8 * hk})`; rr(g, hx - 20, hy + 30, 40, 60, 8); g.fill(); g.restore();
    glow(g, hx, hy + 60, 120, "#ffc98a", .22 * hk); }
  g.save(); g.translate(hx - hw / 2, hy); g.scale(1 - hk * .85, 1); g.fillStyle = hk > 0 ? "#b9b4aa" : "#dcd8d0"; rr(g, 0, 0, hw, hh, 16); g.fill(); g.strokeStyle = "#7d7a73"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#6c717a"; rr(g, hw - 22, hh / 2 - 6, 12, 22, 4); g.fill(); g.restore();
  g.restore();
}
// G4a: inside the rescue capsule: eight seats; the pilot laughs at your beard, then heads for the greenhouse
function capsuleSeats(S, sh) {
  const { t, p } = S, D = S.dur; S.cam = camAt({ from: { x: 60, y: 10, z: 1.06 }, to: { x: 10, y: -10, z: 1.0 } }, p);
  capSeats8(S, t, Math.floor(clamp(inv(D * .08, D * .5, t)) * 8.999) + (t >= D * .5 ? 1 : 0));
  S.layer(1.1, g => {
    const ground = H * 1.06, lightO = { a: -1.3, rim: "#cfe4ff", rimA: .7, amt: .4, cel: .3 };
    const P = A.idle(t, 2); P.smile = 1; P.open = .35; P.head = -.06;
    person(g, { x: W * .12, y: ground, sc: 1.15, c: Object.assign({}, CREW.you, { beard: 1 }), P, face: 1, slot: 0, light: lightO });
    const go = t > D * .72, wx = go ? W * .87 + (t - D * .72) * 260 : W * .87, laugh = Math.sin(t * 11);
    const P2 = go ? A.walk(t, 0, .8) : A.idle(t, 4); if (!go) { P2.smile = 1; P2.open = .55 + .25 * laugh; P2.bob = -Math.abs(laugh) * 3; P2.armF = [.9, 1.2]; P2.head = .08 * laugh; } else { P2.smile = lerp(1, 0, inv(D * .72, D * .9, t)); }
    person(g, { x: wx, y: ground, sc: 1.12, c: CREW.pilot, P: P2, face: go ? 1 : -1, slot: 1, light: lightO });
    glow(g, W * 1.02, H * .62, 420, "#9be15d", .25 * fadeIn(t, D * .7, .6));
  });
  S.screen(g => { const a = fadeIn(t, .3); glassCard(g, W - 600, 70, 510, 230, 22, GOLD, a * .92); text(g, String(Math.max(1, Math.floor(clamp(inv(D * .08, D * .5, t)) * 8.999))), W - 120, 150, { font: F.mono, size: 110, w: 700, align: "right", col: GOLD, a, glow: rgba(GOLD, .4), glowR: 24 });
    text(g, "SEATS", W - 120, 225, { size: 26, w: 700, track: 10, align: "right", col: "#fff", a }); text(g, "BUILT FOR EXACTLY THIS FLIGHT", W - 120, 268, { size: 20, w: 400, track: 5, align: "right", col: "rgba(255,255,255,.75)", a: fadeIn(t, D * .45) }); });
}
function seatFront(g, x, y, s, n, lit, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.35)"; ell(g, 0, 6, 110, 14); g.fill();
  g.fillStyle = "#4a5266"; g.fillRect(-10, -60, 20, 64);
  g.fillStyle = lgrad(g, -80, 0, 80, 0, [[0, "#556079"], [.5, "#3d465b"], [1, "#262d3c"]]); rr(g, -74, -300, 148, 230, 26); g.fill();
  rr(g, -44, -360, 88, 64, 18); g.fill(); rr(g, -86, -110, 172, 52, 18); g.fill();
  g.fillStyle = "#2a3142"; for (const sd of [-1, 1]) { rr(g, sd * 92 - 14, -200, 28, 110, 10); g.fill(); }
  g.strokeStyle = "#ff8a3d"; g.lineWidth = 9; g.beginPath(); g.moveTo(-52, -290); g.lineTo(-6, -170); g.moveTo(52, -290); g.lineTo(6, -170); g.moveTo(-60, -100); g.lineTo(0, -160); g.lineTo(60, -100); g.stroke();
  g.fillStyle = "#c9cdd3"; circle(g, 0, -165, 14); g.fill();
  if (lit) { g.strokeStyle = rgba(CYAN, .85); g.lineWidth = 3; rr(g, -74, -300, 148, 230, 26); g.stroke(); glow(g, 0, -330, 60, CYAN, .3); }
  text(g, String(n), 0, -328, { font: F.mono, size: 30, w: 700, col: lit ? CYAN : "rgba(255,255,255,.35)" });
  g.restore();
}


// ---------- small props
function bucket(g, x, y, fill, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-22, -20); g.lineTo(22, -20); g.lineTo(17, 22); g.lineTo(-17, 22); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); if (fill === "#4db8ff") glow(g, 0, 0, 40, "#4db8ff", .4); } g.strokeStyle = fill ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.3)"; g.lineWidth = 2.5; g.stroke();
  g.beginPath(); g.arc(0, -20, 20, Math.PI, 0); g.stroke(); g.restore();
}
function grape(g, x, y, s, k, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.35)"; ell(g, 10, 140, 120, 16); g.fill();
  g.fillStyle = rgrad(g, -40, -50, 10, 150, [[0, mix3("#c6ec8a", "#a06a3a", k)], [.6, mix3("#6aa63a", "#6a3a1c", k)], [1, mix3("#2f5a18", "#2a140a", k)]]); circle(g, 0, 0, 130); g.fill();
  // wrinkles deepen as it dries
  const R = rng(19); for (let i = 0; i < 16; i++) { const a = R() * TAU, r0 = 20 + R() * 60, l = 40 + R() * 70, kk = clamp(k * 1.5 - i * .04); if (kk <= 0) continue;
    const x0 = Math.cos(a) * r0, y0 = Math.sin(a) * r0, x1 = x0 + Math.cos(a + 1.2) * l, y1 = y0 + Math.sin(a + 1.2) * l, cxp = (x0 + x1) / 2 + Math.cos(a) * 18, cyp = (y0 + y1) / 2 + Math.sin(a) * 18;
    g.strokeStyle = `rgba(30,12,4,${.55 * kk})`; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cxp, cyp, x1, y1); g.stroke();
    g.strokeStyle = `rgba(255,220,170,${.25 * kk})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 4, y0 - 4); g.quadraticCurveTo(cxp - 4, cyp - 4, x1 - 4, y1 - 4); g.stroke(); }
  g.fillStyle = `rgba(255,255,255,${lerp(.45, .15, k)})`; ell(g, -48, -58, 34, 16, -.6); g.fill();
  g.strokeStyle = "#5a4a2a"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -128); g.quadraticCurveTo(8, -160, 26, -176); g.stroke();
  g.restore();
}
// side view of an EVA boot + lower suit leg; sole bottom at (x, y)
function moonBoot(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = lgrad(g, -140, 0, 60, 0, [[0, "#f4f5f7"], [.6, "#d4d8de"], [1, "#9aa1ab"]]); rr(g, -132, -760, 176, 500, 60); g.fill();
  g.strokeStyle = "rgba(120,128,140,.5)"; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const yy = -700 + i * 80; g.beginPath(); g.moveTo(-128, yy); g.quadraticCurveTo(-44, yy + 18, 40, yy); g.stroke(); }
  g.fillStyle = PAL.red; g.fillRect(-132, -470, 176, 12);
  g.fillStyle = lgrad(g, 0, -300, 0, -250, [[0, "#c7ccd4"], [.5, "#8d949e"], [1, "#5b6270"]]); rr(g, -142, -300, 196, 46, 12); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(-138, -296, 188, 4);
  g.fillStyle = lgrad(g, -150, 0, 190, 0, [[0, "#eef0f3"], [.55, "#cfd4db"], [1, "#8d939c"]]); g.beginPath(); g.moveTo(-138, -256); g.lineTo(46, -256); g.bezierCurveTo(70, -150, 150, -120, 186, -70); g.lineTo(190, -40); g.lineTo(-150, -40); g.lineTo(-146, -200); g.closePath(); g.fill();
  g.strokeStyle = "rgba(100,108,120,.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(40, -200); g.bezierCurveTo(80, -130, 120, -110, 150, -84); g.stroke();
  g.fillStyle = "#3c5a8a"; rr(g, -40, -180, 120, 22, 8); g.fill(); g.fillStyle = "#c9cdd3"; rr(g, 60, -184, 22, 30, 5); g.fill();
  g.fillStyle = "#2e323a"; rr(g, -158, -44, 356, 44, 16); g.fill(); g.fillStyle = "#1c1f25"; for (let i = 0; i < 12; i++) g.fillRect(-148 + i * 29, -6, 18, 10);
  g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(-150, -44, 340, 5);
  g.restore();
}


// soft shaded cumulus sprite (cached per variant)
function cloud(g, x, y, s, v) {
  const c = cached("xcloud" + (v % 4), 560, 240, (q, w, h) => { const R = rng(70 + v % 4), puffs = [];
    for (let i = 0; i < 16; i++) { const px = 70 + R() * 420, r = 26 + R() * 46 * (1 - Math.abs(px - 280) / 340); puffs.push([px, 178 - r * .55 - R() * 40 * (1 - Math.abs(px - 280) / 300), r]); }
    puffs.sort((a, b) => b[1] - a[1]);
    for (const [px, py, r] of puffs) { q.fillStyle = rgrad(q, px, py + r * .5, r * .2, r * 1.1, [[0, "rgba(150,170,200,.9)"], [1, "rgba(150,170,200,0)"]]); circle(q, px, py + 8, r * 1.05); q.fill(); }
    for (const [px, py, r] of puffs) { q.fillStyle = rgrad(q, px + r * .25, py - r * .45, r * .05, r * 1.05, [[0, "#ffffff"], [.55, "#f1f5fa"], [.85, "#c9d6e6"], [1, "rgba(190,205,225,0)"]]); circle(q, px, py, r); q.fill(); }
    q.globalCompositeOperation = "source-atop"; q.fillStyle = lgrad(q, 0, 120, 0, 200, [[0, "rgba(120,140,175,0)"], [1, "rgba(120,140,175,.55)"]]); q.fillRect(0, 0, w, h);
  });
  g.drawImage(c, x - 280 * s, y - 180 * s, 560 * s, 240 * s);
}

// ---------- small helpers
function mix3(a, b, k) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = s => Math.round(lerp(pa >> s & 255, pb >> s & 255, clamp(k))); return `rgb(${c(16)},${c(8)},${c(0)})`; }
function arrowR(g, x1, y1, x2, y2, k) { if (k <= 0) return; const x = lerp(x1, x2, k); g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y2); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(x + 16, y2); g.lineTo(x - 4, y2 - 12); g.lineTo(x - 4, y2 + 12); g.fill(); }
let _rego = null;
function noise2tile() {
  if (_rego) return _rego; const c = document.createElement("canvas"); c.width = 960; c.height = 540; const s = c.getContext("2d"); const R = rng(17);
  s.fillStyle = "#77736d"; s.fillRect(0, 0, 960, 540);
  for (let i = 0; i < 9000; i++) { const v = 90 + R() * 90 | 0; s.fillStyle = `rgba(${v},${v - 4},${v - 10},${.35 + R() * .4})`; const r = R() * 2.2 + .4; s.fillRect(R() * 960, R() * 540, r, r); }
  for (let i = 0; i < 40; i++) { const x = R() * 960, y = R() * 540, r = 3 + R() * 14; s.fillStyle = "rgba(30,28,30,.35)"; ell(s, x + r * .3, y + r * .3, r, r * .7); s.fill(); s.fillStyle = "rgba(220,212,200,.5)"; ell(s, x, y, r * .9, r * .6); s.fill(); }
  return (_rego = c);
}
function bootPrint(g, x, y, s, k, flip) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(flip ? .08 : -.05); g.scale(s, s * .5); g.globalAlpha = k;
  // depression: dark on the sun side wall, bright on the far wall
  g.fillStyle = rgrad(g, -40, -30, 20, 200, [[0, "rgba(28,26,28,.75)"], [1, "rgba(28,26,28,0)"]]); rr(g, -170, -70, 340, 140, 70); g.fill();
  g.fillStyle = "rgba(70,66,62,.85)"; rr(g, -150, -55, 300, 110, 55); g.fill();
  g.strokeStyle = "rgba(255,244,228,.55)"; g.lineWidth = 6; g.beginPath(); g.moveTo(-120, 58); g.quadraticCurveTo(0, 70, 120, 58); g.stroke();
  g.strokeStyle = "rgba(15,14,16,.7)"; g.lineWidth = 7; g.beginPath(); g.moveTo(-130, -50); g.quadraticCurveTo(0, -64, 130, -50); g.stroke();
  // tread: chevron grooves, lit edge under each
  for (let i = 0; i < 9; i++) { const xx = -118 + i * 29; g.strokeStyle = "rgba(35,33,35,.5)"; g.lineWidth = 8; g.beginPath(); g.moveTo(xx, -36); g.lineTo(xx + 10, 0); g.lineTo(xx, 36); g.stroke();
    g.strokeStyle = "rgba(220,210,195,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(xx + 7, -36); g.lineTo(xx + 17, 0); g.lineTo(xx + 7, 36); g.stroke(); }
  g.restore();
}


// ---------- splashdown props
function recoveryShip(g, x, y, s, t, p) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(255,255,255,.55)"; ell(g, 160, 6, 300, 9); g.fill();
  for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(255,255,255,${.35 - i * .08})`; g.lineWidth = 2; g.beginPath(); g.moveTo(-20 - i * 30, 2 + i * 4); g.lineTo(-160 - i * 70, 10 + i * 8); g.stroke(); }
  // hull: dark grey with a red boot stripe, flared bow on the right
  g.fillStyle = lgrad(g, 0, -60, 0, 4, [[0, "#9aa3ae"], [.5, "#6f7884"], [1, "#4a525c"]]);
  g.beginPath(); g.moveTo(-60, -52); g.lineTo(380, -58); g.quadraticCurveTo(420, -56, 430, -48); g.lineTo(392, 0); g.lineTo(-40, 0); g.closePath(); g.fill();
  g.fillStyle = "#b8352a"; g.beginPath(); g.moveTo(-44, -6); g.lineTo(398, -6); g.lineTo(392, 0); g.lineTo(-40, 0); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(-56, -52, 430, 3);
  g.fillStyle = "#e8eaee"; text(g, "RECOVERY", 300, -30, { size: 18, w: 700, track: 3, col: "#e8eaee" });
  // superstructure with bridge windows, mast, radar, antennas
  g.fillStyle = lgrad(g, 0, -150, 0, -52, [[0, "#d9dde3"], [1, "#aeb5bf"]]); rr(g, 150, -150, 170, 98, 6); g.fill();
  g.fillStyle = lgrad(g, 0, -196, 0, -150, [[0, "#e6e9ee"], [1, "#bfc5ce"]]); rr(g, 180, -196, 120, 48, 5); g.fill();
  g.fillStyle = "#1c2a3a"; for (let k = 0; k < 6; k++) rr(g, 186 + k * 19, -186, 15, 14, 2), g.fill();
  g.fillStyle = "#2a3a4c"; for (let k = 0; k < 5; k++) for (let r = 0; r < 2; r++) { g.fillRect(162 + k * 30, -134 + r * 30, 18, 12); }
  g.strokeStyle = "#3a414a"; g.lineWidth = 5; g.beginPath(); g.moveTo(240, -196); g.lineTo(240, -280); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(218, -258); g.lineTo(262, -258); g.stroke();
  g.save(); g.translate(240, -282); g.rotate(t * 1.8); g.fillStyle = "#e9edf2"; g.fillRect(-26, -3, 52, 6); g.restore();
  // helideck aft with its marking, crane forward reaching for the capsule
  g.fillStyle = "#59616c"; g.fillRect(-58, -60, 170, 8); g.strokeStyle = "#ffd60a"; g.lineWidth = 2; circle(g, 26, -58, 30); g.stroke();
  g.strokeStyle = "#f0b020"; g.lineWidth = 9; g.beginPath(); g.moveTo(370, -56); g.lineTo(470, -190); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(360, -56); g.lineTo(440, -150); g.stroke();
  g.strokeStyle = "#2a2a2e"; g.lineWidth = 2; g.beginPath(); g.moveTo(470, -190); g.lineTo(470, -190 + 70 + 40 * E.io2(p)); g.stroke();
  g.fillStyle = "#ffd60a"; rr(g, 462, -126 + 40 * E.io2(p), 16, 12, 3); g.fill();
  // small figures on deck
  for (let k = 0; k < 4; k++) { const xx = 60 + k * 26; g.fillStyle = k % 2 ? "#f08a24" : "#2a3a4c"; rr(g, xx - 5, -78, 10, 20, 4); g.fill(); g.fillStyle = "#d8a27a"; circle(g, xx, -82, 4); g.fill(); }
  g.restore();
}
function floatChutes(g, x, y, t) {
  // three deflated main parachutes lying on the swell: orange/white gores, wet sheen, lines trailing to the capsule
  [[0, 0, 1], [140, -14, .8], [-120, 10, .9]].forEach(([dx, dy, s], k) => {
    const cx = x + dx, cy = y + dy + Math.sin(t * 1.3 + k) * 4;
    g.save(); g.translate(cx, cy); g.scale(s, s * .32); g.rotate(Math.sin(t * .4 + k) * .05);
    for (let j = 0; j < 12; j++) { const a0 = j / 12 * TAU, a1 = (j + 1) / 12 * TAU; g.fillStyle = j % 2 ? "#f2f2ee" : "#e8562a"; g.beginPath(); g.moveTo(0, 0);
      g.arc(0, 0, 130 + Math.sin(t * 1.1 + j + k) * 6, a0, a1); g.closePath(); g.fill(); }
    g.fillStyle = rgrad(g, -30, -40, 10, 140, [[0, "rgba(255,255,255,.35)"], [1, "rgba(0,0,0,.25)"]]); circle(g, 0, 0, 132); g.fill();
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 1.5; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(cx + 40 * s, cy + (j - 2) * 6); g.quadraticCurveTo(x + 220, y + 30, x + 300 - 30, y - 14 + j * 4); g.stroke(); }
  });
}
