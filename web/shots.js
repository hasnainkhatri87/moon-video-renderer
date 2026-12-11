// shot library: each shot = { grade, draw(S, sh) }, S = Stage (t = local seconds, p = progress, dur)
import { W, H, TAU, clamp, lerp, E, tw, inv, sstep, rgba, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, fbm1, noise1, rng, scratch } from "./core.js";
import { head, glassCard } from "./ui.js";
import { PAL, starfield, spaceBg, sunDisc, terrainLayer, ridgeY, baseModules, rover, dustBurst, text, chapterCard, F, moduleInterior, lightCone, table, mug, tray, plant, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { fract } from "./core.js";
import { person, pose, A, CREW, mixPose, chair } from "./rig.js";
import { shipX, sunX, milky, earthX, terrX, massif, fgRocksX } from "./scenes_ext.js";

export const SHOTS = {
  // the Moon from space, camera drifting toward the south pole, a tiny ship crossing
  moonApproach: {
    grade: { bloom: .75, temp: .12, con: 1.14, vig: .74, halo: .5 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0, x: -30, y: -10 }, to: { z: 1.2, x: 30, y: 60 } }, p, E.io2);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 3, 1600); milky(g, .8, -.32); });
      S.layer(40, g => earthX(g, S, W * .87, H * .16, 30, { sun: [-.95, .25, .1], halo: .7, rot: 3.2 + t * .02 }));
      S.layer(24, g => sunX(g, W * .02, H * .05, 30, 1));
      S.layer(6, g => { const mx = W * .55, my = H * .66, mr = 520;
        glow(g, mx - mr * .35, my - mr * .35, mr * 1.6, "#ffe2b8", .06);
        drawPlanet(g, S.planets, mx, my, mr, { moon: true, rot: 2.1 + t * .012, tilt: .08, sun: [-.8, .45, .4] });
        // hot sunlit limb + faint earthshine on the night side
        g.save(); g.globalCompositeOperation = "lighter"; g.lineWidth = 6; g.strokeStyle = lgrad(g, mx - mr, my - mr, mx + mr * .2, my, [[0, "rgba(255,240,215,.55)"], [1, "rgba(255,240,215,0)"]]); g.beginPath(); g.arc(mx, my, mr - 2, Math.PI * .85, Math.PI * 1.7); g.stroke();
        g.restore(); g.save(); circle(g, mx, my, mr); g.clip(); g.globalCompositeOperation = "lighter"; g.fillStyle = rgrad(g, mx + mr * .6, my - mr * .1, mr * .2, mr * 1.1, [[0, "rgba(70,95,150,.07)"], [1, "rgba(70,95,150,0)"]]); g.fillRect(mx - mr, my - mr, mr * 2, mr * 2); g.restore(); });
      // the ship, close to camera, gliding toward the south pole; it fires a short braking pulse mid-shot
      S.layer(.85, g => { const k = E.io2(p), x = lerp(W * .06, W * .42, k), y = lerp(H * .27, H * .4, k) + Math.sin(t * .7) * 4, burn = Math.max(0, Math.sin(clamp((t - 1.6) / 1.4) * Math.PI)) * .7;
        glow(g, x, y, 260, "#cfe4ff", .06); shipX(g, x, y, .95, .36 + Math.sin(t * .5) * .015, { t, burn, rcs: 1 }); });
    },
  },
  // the south pole: low sun skimming the horizon, Earth low and blue, base on the rim, you hopping in the foreground
  poleWide: {
    grade: { bloom: .6, temp: .05, con: 1.12, sat: 1.05, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("driftR", p, E.io2);
      const sunX = W * .06, sunY = H * .43;
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 5, 1100, W * 1.6, H * 1.6, .55); });
      S.layer(14, g => { drawPlanet(g, S.planets, W * .74, H * .37, 62, { rot: 4.1 + t * .02, tilt: .35, sun: [-.95, .05, .3], lights: 1, cloudRot: t * .01 }); });
      S.layer(12, g => { sunDisc(g, sunX, sunY, 18); });
      S.layer(8, g => terrainLayer(g, "far1", { seed: 2, y: H * .5, amp: 90, col: "#56534f", hi: "#cfc6b6", lo: "#1d1c1e", sun: -1, craters: 4, light: "#ffe7c2" }));
      S.layer(4, g => { terrainLayer(g, "mid1", { seed: 5, y: H * .62, amp: 70, col: "#6d6a65", hi: "#e6dccb", lo: "#232224", sun: -1, craters: 12, light: "#fff0d4" });
        baseModules(g, W * .62, ridgeY(5, H * .62, 70, W * .62) + 8, .34, { t });
        rover(g, W * .36, ridgeY(5, H * .62, 70, W * .36) + 20, .32, { t, face: 1 }); });
      S.layer(1.6, g => terrainLayer(g, "near1", { seed: 9, y: H * .84, amp: 60, col: "#77736d", hi: "#f2e8d6", lo: "#1a191b", sun: -1, craters: 10, cscale: 1.6, light: "#fff3df" }));
      S.layer(1.25, g => {
        // you, hopping across, dust arcs at each landing
        const x = lerp(W * .2, W * .72, p), hopT = t * .95, ph = hopT % 1;
        for (let k = 0; k < 40; k++) { const fx = W * .2 + k * 26; if (fx > x - 30) break; const fy = ridgeY(9, H * .84, 60, fx) + 20 + (k % 2) * 6; g.fillStyle = "rgba(20,18,20,.45)"; ell(g, fx, fy, 9, 3.2); g.fill(); g.fillStyle = "rgba(255,240,220,.25)"; ell(g, fx - 2, fy - 1.5, 7, 1.5); g.fill(); }
        const gy = ridgeY(9, H * .84, 60, x) + 18;
        const n = Math.floor(hopT); for (let k = Math.max(0, n - 2); k <= n; k++) { const lt = (t - k / .95); const lx = lerp(W * .2, W * .72, (k / .95) / S.dur); dustBurst(g, lx, ridgeY(9, H * .84, 60, lx) + 18, lt, 50 + k, 26, .6); }
        person(g, { x, y: gy, sc: .62, c: CREW.you, P: A.hop(t), suit: true, visor: 1, cast: { len: 2.4, dir: -1, a: .55, sq: .2 }, light: { a: Math.PI + .25, rim: "#ffe2b8", rimA: .95, amt: .5, shadow: "#0b1022", cel: .4 } });
      });
      S.layer(.62, g => { const R = rng(4); for (let i = 0; i < 5; i++) { const x = [-60, 240, 1500, 1780, 2050][i], y = H * .97 + R() * 40, r = 50 + R() * 70;
        g.fillStyle = "#121113"; ell(g, x, y, r * 1.4, r * .8); g.fill(); g.fillStyle = "rgba(240,228,210,.5)"; ell(g, x - r * .5, y - r * .45, r * .7, r * .3); g.fill(); } }, { blur: 9 });
    },
  },
  // the crew of eight, lined up in a softly lit module
  crew: {
    grade: { bloom: .5, temp: .25, con: 1.05, vig: .65 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("pull", p, E.io2);
      S.layer(3, g => {
        g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#1a2233"], [.7, "#0d1220"], [1, "#070a12"]]); g.fillRect(-W, -H, W * 3, H * 3);
        // curved module ribs
        for (let i = -6; i <= 6; i++) { const x = W / 2 + i * 190; g.strokeStyle = "rgba(160,190,230,.08)"; g.lineWidth = 14; g.beginPath(); g.moveTo(x - 60, H); g.quadraticCurveTo(x, -200, x + 60, H); g.stroke(); }
        glow(g, W / 2, H * .2, 900, "#ffcf9a", .25); glow(g, W * .2, H * .3, 400, "#7fb8ff", .12);
        g.fillStyle = "#151b28"; g.fillRect(-W, H * .83, W * 3, H);
        g.fillStyle = "rgba(255,210,160,.07)"; ell(g, W / 2, H * .86, 900, 60); g.fill();
      });
      S.layer(1, g => {
        const order = ["sam", "priya", "tomas", "cmdr", "you", "doc", "kenji", "amara"];
        order.forEach((k, i) => {
          const x = W / 2 + (i - 3.5) * 205, y = H * .86 + (i % 2) * 8;
          const P = A.idle(t + i * 1.3, i); if (k === "you") { P.smile = .35; }
          P.look = [(W / 2 - x) / 900, 0];
          person(g, { x, y, sc: .8, c: CREW[k], P, view: "front", slot: i % 2, light: { a: -Math.PI / 2 - .3, rim: "#ffd9a8", rimA: .7, amt: .4, shadow: "#0a1020" } });
        });
      });
      S.screen(g => { const a = sstep(.5, 1.3, t) * (1 - sstep(S.dur - .6, S.dur, t)); text(g, "8 PEOPLE  ·  6 MONTHS  ·  1 BASE", W / 2, H * .12, { size: 34, w: 400, track: 12, a, col: "#fff" }); });
    },
  },
  // title: "You stayed for four years." A lone figure on the rim, Earth hanging over the horizon, long grazing light
  title: {
    grade: { bloom: .55, th: .88, temp: .1, con: 1.15, vig: .78 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0, y: 24 }, to: { z: 1.09, y: -12 } }, p, E.io2);
      const ex = W * .72, ey = H * .36, rimY = H * .82, fx = W * .34;
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 8, 1500, W * 1.6, H * 1.6, .8); });
      S.layer(12, g => { glow(g, ex, ey, 520, "#3f8fff", .14); glow(g, ex, ey, 240, "#6fb4ff", .18);
        drawPlanet(g, S.planets, ex, ey, 160, { rot: 3.3 + t * .015, tilt: .4, sun: [-.9, .1, .45], lights: 1, cloudRot: t * .01 }); });
      S.layer(Infinity, g => milky(g, .7, -.5));
      S.layer(9, g => { sunX(g, W * .015, rimY - 44, 22, 1, { burst: .8 }); glow(g, -40, rimY - 30, 900, "#ffcf8a", .16);
        const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, 0, W * .9, 0, [[0, "rgba(255,226,180,.5)"], [1, "rgba(255,226,180,0)"]]); g.fillRect(-40, rimY - 32, W * .9, 3); g.globalCompositeOperation = o; });
      S.layer(10, g => massif(g, "titleM", { seed: 41, y: rimY - 30, amp: 120, n: 6, sun: -1, light: "#ffe2bc", dark: "#121219", peaks: [[W * .1, .8, 220], [W * .55, .55, 260], [W * .95, .9, 240]] }));
      S.layer(2, g => terrX(g, "titleRim3", { seed: 21, y: rimY, amp: 46, col: "#4a4743", mid: "#34322f", hi: "#e6dccb", lo: "#0b0a0c", sun: -1, craters: 18, rocks: 22, light: "#ffe7c2", fall: .5, swells: 4 }));
      S.layer(1.8, g => {
        // a trail of bootprints leading to where you stand
        for (let k = 0; k < 16; k++) { const x = fx - 60 - k * 46, y = ridgeY(21, rimY, 46, x) + 22 + k * 4 + (k % 2) * 7; if (x < -40) break;
          g.fillStyle = `rgba(8,8,10,${.5 - k * .02})`; ell(g, x, y, 11 + k * .4, 3.6); g.fill(); g.fillStyle = "rgba(255,236,210,.18)"; ell(g, x - 3, y - 2, 8, 1.4); g.fill(); }
        person(g, { x: fx, y: ridgeY(21, rimY, 46, fx) + 16, sc: .6, c: CREW.you, P: A.idle(t), suit: true, view: "back", cast: { len: 3.2, dir: 1, a: .5, sq: .14 },
          light: { a: Math.PI + .1, rim: "#ffd9a0", rimA: 1, amt: .85, shadow: "#141c34", cel: .55, celCol: "#10162a", tint: "#4a5f8a", tintA: .28 } });
        glow(g, fx, ridgeY(21, rimY, 46, fx) - 60, 140, "#9fc8ff", .12);
      });
      fgRocksX(S, 21, { spots: [[-120, 1.1], [W + 40, 1.0]], blur: 12 });
      S.screen(g => {
        const a1 = sstep(.4, 1.2, t), a2 = sstep(1.1, 2.0, t), k = E.out5(inv(1.1, 2.4, t)), cx = W * .34, cy = H * .3;
        text(g, "YOU STAYED FOR", cx, cy - 92, { size: 44, w: 400, track: 20 - 6 * a1, a: a1 * .9, col: "#e8eef8" });
        g.save(); g.translate(cx, cy); const s = lerp(1.06, 1, k); g.scale(s, s); g.translate(-cx, -cy);
        sweep(g, "FOUR YEARS", cx, cy, { size: 150, w: 700, track: 10 + 20 * (1 - k), col: "#ffffff", glow: "rgba(255,207,90,.45)", glowR: 44 }, inv(1.6, 3.4, t), a2);
        g.restore();
        g.save(); g.globalAlpha = a2; g.fillStyle = lgrad(g, cx - 260, 0, cx + 260, 0, [[0, "rgba(255,207,90,0)"], [.5, "rgba(255,207,90,.9)"], [1, "rgba(255,207,90,0)"]]); g.fillRect(cx - 260 * k, cy + 92, 520 * k, 2); g.restore();
      });
    },
  },
  // the galley: warm overhead light, porthole with Earth, crew at dinner, commander with coffee
  galley: {
    grade: { bloom: .55, temp: .35, con: 1.08, sat: 1.08, vig: .72, halo: .6, leak: .18 },
    draw(S, sh) {
      const { t, p } = S, dur = S.dur, mood = sh.mood || "dinner", sad = mood === "quiet" || mood === "silent" || mood === "stubble";
      const beard = mood === "stubble" ? .35 : mood === "silent" || mood === "goodthing" ? .55 : 0;
      if (mood === "wall") { galleyWall(S, t, p, dur); return; }
      galleyRoom(S, sh, mood, sad, beard);
      if (mood === "joke") S.screen(g => { const k = sstep(1.5, 2.0, t) * (1 - sstep(dur - .45, dur - .05, t)); if (k <= 0) return;
        const s2 = "Yesterday's coffee is tomorrow's coffee.", y = H * .15; g.font = `italic 400 46px ${F.serif}`; const w2 = g.measureText(s2).width + 170;
        glassCard(g, W / 2 - w2 / 2, y - 62, w2, 124, 22, "#ffcf5a", k * .95);
        text(g, "“", W / 2 - w2 / 2 + 46, y - 8, { font: F.serif, size: 90, w: 700, col: "#ffcf5a", a: k });
        text(g, s2, W / 2 + 14, y - 10, { font: F.serif, size: 46, w: 400, col: "#fff", a: k });
        text(g, "— THE COMMANDER", W / 2 + 14, y + 36, { size: 22, w: 600, track: 5, col: "rgba(255,207,90,.85)", a: k }); });
      if (mood === "laugh") S.screen(g => { const k = sstep(.9, 1.4, t) * (1 - sstep(dur - .5, dur - .1, t)); if (k <= 0) return;
        glassCard(g, W / 2 - 260, H * .1 - 34, 520, 68, 34, "#ffcf5a", k);
        for (let i = 0; i < 10; i++) { const x = W / 2 - 228 + i * 15 + Math.floor(i / 5) * 12, a = sstep(1.0 + i * .06, 1.1 + i * .06, t); g.save(); g.globalAlpha = k * a; g.strokeStyle = "#ffcf5a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H * .1 - 15); g.lineTo(x + (i % 5 === 4 ? -60 : 0), H * .1 + 15); g.stroke(); g.restore(); }
        text(g, "BY THE TENTH TIME", W / 2 - 46, H * .1 + 1, { size: 22, w: 700, track: 4, col: "#fff", a: k, align: "left" }); });
      if (sad) { S.post.temp = -.05; S.post.sat = .72; S.post.vig = .95; S.post.leak = 0; S.post.halo = .3; }
    },
  },
  // character sheet for design review
  charsheet: {
    grade: { bloom: .4, vig: .4 },
    draw(S) {
      const { t } = S;
      S.layer(1, g => { g.fillStyle = "#1b2233"; g.fillRect(0, 0, W, H); glow(g, W / 2, H * .3, 900, "#ffd9a0", .15);
        const ks = Object.keys(CREW);
        ks.forEach((k, i) => { const x = 140 + i * 235; const P = A.idle(t + i, i);
          person(g, { x, y: H * .5, sc: .85, c: CREW[k], P, face: 1, slot: i % 2 });
          const P2 = A.walk(t + i * .3, i); person(g, { x, y: H * .95, sc: .85, c: CREW[k], P: P2, face: i % 2 ? 1 : -1, slot: i % 2, suit: i === 0 }); });
      });
    },
  },
  // Kessler syndrome: orbits around Earth. early = the fragment cloud of the first collision ("millions of pieces");
  // default = the cascade: fragments hit other satellites, which break apart too
  kessler: {
    grade: { bloom: .9, temp: -.1, con: 1.12, vig: .7, halo: .3 },
    draw(S, sh) {
      const { t, p } = S, early = !!sh.early; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.14 } }, p, E.io2);
      const cx = W * .5, cy = H * .55, re = 290, tilt = .38;
      const proj = (R, th, inc, node) => { let x = Math.cos(th) * R, y = 0, z = Math.sin(th) * R;
        let y2 = y * Math.cos(inc) - z * Math.sin(inc), z2 = y * Math.sin(inc) + z * Math.cos(inc); y = y2; z = z2;
        let x2 = x * Math.cos(node) + z * Math.sin(node); z2 = -x * Math.sin(node) + z * Math.cos(node); x = x2; z = z2;
        y2 = y * Math.cos(tilt) - z * Math.sin(tilt); z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
        return [cx + x, cy + y2, z2]; };
      const R0 = rng(12), objs = [];
      for (let i = 0; i < 90; i++) objs.push({ R: re * (1.12 + R0() * .5), th0: R0() * TAU, inc: (R0() - .5) * 2.2, node: R0() * TAU, w: .35 + R0() * .25, born: -99, dead: 99, frag: false });
      // collision events [time, fragments]; the first one happened before these shots began
      const evs = (early ? [[-2.2, 900]] : [[-8, 900], [1.0, 70], [2.2, 110], [3.0, 140], [3.7, 170], [4.3, 200], [4.9, 230], [5.4, 260], [5.9, 280], [6.3, 300], [6.7, 320], [7.1, 340], [7.5, 360]]).map(([te, n]) => ({ te, n }));
      const R1 = rng(99);
      evs.forEach(e => { e.par = 1 + Math.floor(R1() * 89); const par = objs[e.par]; par.dead = Math.min(par.dead, e.te);
        for (let j = 0; j < e.n; j++) { const w = par.w * (1 + (R1() - .5) * .3); objs.push({ R: par.R * (1 + (R1() - .5) * .08), th0: par.th0 + par.w * e.te - w * e.te, inc: par.inc + (R1() - .5) * .14, node: par.node + (R1() - .5) * .14, w, born: e.te, dead: 99, frag: true }); } });
      const pts = [];
      for (const o of objs) { if (t < o.born || t > o.dead) continue; const [x, y, z] = proj(o.R, o.th0 + o.w * t, o.inc, o.node), [x2, y2] = proj(o.R, o.th0 + o.w * (t - .22), o.inc, o.node); pts.push([x, y, z, o.frag, t - o.born, x2, y2]); }
      // every object leaves a short streak along its orbit: fresh fragments hot orange, older ones cooling to grey-gold, satellites white
      const drawPts = front => S.layer(5, g => { const buckets = [[], [], []];
        for (const q of pts) { const [x, y, z, fr, age] = q; if ((z > 0) !== front) continue; if (!front && Math.hypot(x - cx, y - cy) < re) continue; buckets[fr ? (age < 1.6 ? 0 : 1) : 2].push(q); }
        const st = [["rgba(255,170,90,.55)", "#ffd2a0", 2.4], ["rgba(220,200,170,.35)", "#e8dcc8", 2], ["rgba(190,220,255,.4)", "#ffffff", 3.6]];
        buckets.forEach((B, k) => { g.strokeStyle = st[k][0]; g.lineWidth = k === 2 ? 1.6 : 1.2; g.beginPath(); for (const [x, y, , , , x2, y2] of B) { g.moveTo(x2, y2); g.lineTo(x, y); } g.stroke();
          g.fillStyle = st[k][1]; const s = st[k][2]; for (const [x, y] of B) g.fillRect(x - s / 2, y - s / 2, s, s); }); });
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 14, 1300, W * 1.6, H * 1.6, .7); milky(g, .55, -.25); });
      S.layer(5, g => { g.lineWidth = 1; for (let i = 0; i < 18; i++) { const o = objs[i + 1]; g.strokeStyle = "rgba(127,216,255,.10)"; g.beginPath(); for (let k = 0; k <= 64; k++) { const [x, y] = proj(o.R, k / 64 * TAU, o.inc, o.node); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
      drawPts(false);
      S.layer(5, g => earthX(g, S, cx, cy, re, { rot: 1.2 + t * .03, tilt: .4, sun: [-.8, .3, .5], cloudRot: t * .01 }));
      drawPts(true);
      // collision flashes
      S.layer(5, g => { for (const e of evs) { const a = 1 - inv(e.te, e.te + .7, t); if (t < e.te || a <= 0) continue; const par = objs[e.par], [x, y] = proj(par.R, par.th0 + par.w * e.te, par.inc, par.node);
        glow(g, x, y, 100 * a + 24, "#ffd28a", a); circle(g, x, y, 6 * a); g.fillStyle = "#fff"; g.fill(); } });
      S.screen(g => {
        if (early) {
          head(g, t, "A CLOUD OF FRAGMENTS", "AFTER THE COLLISION");
          const a = sstep(.6, 1.2, t), k = E.outBack(clamp((t - 4.6) / .6));
          text(g, "PIECES OF DEBRIS", W - 130, H - 250, { size: 24, w: 700, align: "right", track: 6, a: a * .85, col: "#dfe8f6" });
          if (k > 0) { g.save(); g.translate(W - 130, H - 180); g.scale(k, k); text(g, "MILLIONS", 0, 0, { size: 96, w: 700, align: "right", col: "#ffcf5a", glow: "rgba(255,180,90,.5)", glowR: 30 }); g.restore(); }
          else text(g, "· · ·", W - 130, H - 180, { size: 60, w: 700, align: "right", col: "#ffcf5a", a: a * (.4 + .4 * Math.sin(t * 6)) });
          return;
        }
        head(g, t, "A CHAIN REACTION", "THE FRAGMENTS HIT OTHER SATELLITES");
        // cascade tree: one collision becomes two, four, eight...
        const tx = W - 560, ty = H - 330, lv = [0, 1.0, 3.0, 4.9, 6.7];
        text(g, "ONE COLLISION LEADS TO THE NEXT", W - 130, ty - 40, { size: 22, w: 700, align: "right", track: 4, a: sstep(.6, 1.2, t) * .85, col: "#dfe8f6" });
        for (let L = 0; L < 5; L++) { const a = sstep(lv[L], lv[L] + .5, t); if (a <= 0) continue; const n = 1 << L, y = ty + L * 46;
          for (let i = 0; i < n; i++) { const x = tx + (i + .5) / n * 430;
            if (L > 0) { const px = tx + (Math.floor(i / 2) + .5) / (n / 2) * 430; g.strokeStyle = `rgba(255,190,120,${.5 * a})`; g.lineWidth = 2; g.beginPath(); g.moveTo(px, y - 46); g.lineTo(lerp(px, x, a), lerp(y - 46, y, a)); g.stroke(); }
            circle(g, x, y, (8 - L) * a); g.fillStyle = L ? "#ffb070" : "#ffffff"; g.fill(); glow(g, x, y, 22, "#ffb070", .5 * a); } }
      });
      S.post.flash = early ? 0 : evs.reduce((m, e) => Math.max(m, t > e.te && e.te >= 0 ? (1 - inv(e.te, e.te + .3, t)) * (e.te < 1.5 ? .25 : .08) : 0), 0);
    },
  },
};

// ---------------------------------------------------------------- helpers for the hero shots
// big type with a moving light sweep across the glyphs
function sweep(g, s, x, y, o, k, a = 1) {
  if (a <= 0) return; const hh = Math.ceil(o.size * 2.3), [c, s2] = scratch("sweepS", W, hh);
  text(s2, s, W / 2, hh / 2, Object.assign({}, o, { a: 1 }));
  if (k > 0 && k < 1) { s2.save(); s2.font = `${o.w || 700} ${o.size}px ${F.display}`; s2.letterSpacing = (o.track || 0) + "px"; const tw = s2.measureText(s).width; s2.restore();
    const bx = lerp(W / 2 - tw / 2 - 260, W / 2 + tw / 2 + 260, E.io2(k));
    s2.globalCompositeOperation = "source-atop"; s2.setTransform(1, 0, -.4, 1, hh * .2, 0);
    s2.fillStyle = lgrad(s2, bx - 150, 0, bx + 150, 0, [[0, "rgba(255,240,200,0)"], [.5, "rgba(255,250,235,.9)"], [1, "rgba(255,240,200,0)"]]); s2.fillRect(bx - 160, 0, 320, hh);
    s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = "source-over"; }
  g.save(); g.globalAlpha = a; g.drawImage(c, x - W / 2, y - hh / 2); g.restore();
}
// two-bone IK for the rig's front arm: angles that put the hand at world (tx, ty) for a person drawn with o = {x, y, sc, face}
function reach(o, P, tx, ty) {
  const sc = o.sc, f = o.face ?? 1, footY = L => Math.cos(L[0]) * 60 + Math.cos(L[0] - L[1]) * 56 + 12, hip = Math.max(footY(P.legF), footY(P.legB));
  const sx = Math.sin(P.lean) * 108.56 + 12, sy = -Math.cos(P.lean) * 108.56 + 12;
  const dx = (tx - o.x) / (sc * f) - sx, dy = (ty - o.y) / sc + hip - P.bob - sy, U = 50, F2 = 44;
  const d = clamp(Math.hypot(dx, dy), 12, U + F2 - .5), phi = Math.atan2(dx, dy);
  const al = Math.acos(clamp((U * U + d * d - F2 * F2) / (2 * U * d), -1, 1)), be = Math.acos(clamp((F2 * F2 + d * d - U * U) / (2 * F2 * d), -1, 1));
  const a0 = phi - al, fa = phi + be; return [a0, fa - a0];
}
const MARKER = "'Segoe Print', 'Comic Sans MS', 'Bradley Hand', cursive";
// D1: the commander writes three things on the galley wall, hand tracking the pen line by line
function galleyWall(S, t, p, dur) {
  S.cam = camAt({ from: { x: -20, z: 1.03 }, to: { x: 30, z: 1.1 } }, p, E.io2);
  const bx0 = 700, by0 = 230, bw = 860, bh = 500, LX = bx0 + 80, LY = [by0 + 130, by0 + 270, by0 + 400];
  const lines = [["8 PEOPLE", 4.5, 5.9, 92, "#1b2333"], ["240 DAYS OF FOOD", 6.3, 8.5, 70, "#1b2333"], ["?", 9.2, 9.8, 150, "#c62f2a"]];
  const mw = (g, s, size) => { g.save(); g.font = `700 ${size}px ${MARKER}`; const m = g.measureText(s).width; g.restore(); return m; };
  // where the pen is at time tt (null = not writing)
  const pen = (g, tt) => { for (let i = 0; i < 3; i++) { const [s, a, b, size] = lines[i]; if (tt >= a - .25 && tt <= b + .05) { const k = clamp((tt - a) / (b - a)), w = mw(g, s, size);
    return [LX + w * k, LY[i] + Math.sin(tt * 26) * size * .16 * (k > 0 && k < 1) - size * .1, i]; } } return null; };
  S.layer(2.2, g => { moduleInterior(g, { t, key: "galley" }); g.fillStyle = "rgba(4,6,14,.25)"; g.fillRect(-W, -H, W * 3, H * 3); });
  S.layer(1.6, g => { lightCone(g, W * .5, 30, 220, 900, H * .9, "#ffd9a0", .06, t, 30); });
  S.layer(1.1, g => {
    // the board: matte panel in a brushed frame, lit softly from above (never blown out)
    g.fillStyle = "rgba(0,0,0,.4)"; rr(g, bx0 + 14, by0 + 22, bw, bh, 14); g.fill();
    g.fillStyle = lgrad(g, 0, by0 - 14, 0, by0 + bh + 14, [[0, "#9aa2ae"], [1, "#5d6470"]]); rr(g, bx0 - 14, by0 - 14, bw + 28, bh + 28, 16); g.fill();
    g.fillStyle = lgrad(g, 0, by0, 0, by0 + bh, [[0, "#d6d1c4"], [1, "#b3ad9f"]]); rr(g, bx0, by0, bw, bh, 8); g.fill();
    g.fillStyle = rgrad(g, bx0 + bw * .45, by0 - 40, 50, bw * .8, [[0, "rgba(255,236,205,.16)"], [1, "rgba(0,0,0,.10)"]]); rr(g, bx0, by0, bw, bh, 8); g.fill();
    g.strokeStyle = "rgba(60,70,90,.08)"; g.lineWidth = 18; g.beginPath(); g.moveTo(bx0 + 520, by0 + 90); g.quadraticCurveTo(bx0 + 700, by0 + 60, bx0 + 800, by0 + 140); g.stroke();
    g.fillStyle = "#e9e1c8"; g.save(); g.translate(bx0 + bw - 120, by0 + 60); g.rotate(.05); g.fillRect(-56, -40, 112, 120); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-20, -48, 40, 14);
    g.fillStyle = "rgba(40,50,70,.35)"; for (let i = 0; i < 6; i++) g.fillRect(-42, -22 + i * 16, 84 - (i % 3) * 18, 4); g.restore();
    g.fillStyle = "#6f7682"; rr(g, bx0 + 60, by0 + bh + 10, 260, 16, 6); g.fill();
    lines.forEach(([s, a, b, size, col], i) => { const k = clamp((t - a) / (b - a)); if (k <= 0) return; const w = mw(g, s, size);
      g.save(); g.beginPath(); g.rect(LX - 20, LY[i] - size, (w + 40) * k + 4, size * 2); g.clip();
      text(g, s, LX, LY[i], { font: MARKER, size, w: 700, align: "left", col }); g.restore(); });
    // the commander stands beside the board (never in front of the text): her arm reaches toward the pen line, then she steps back
    const xt = tt => { const pp = pen(g, tt); if (pp) return 545 + Math.min(40, (pp[0] - LX) * .08); return tt > 9.9 ? 480 : 545; };
    let x = 0; for (let j = 0; j < 8; j++) x += xt(t - j * .06) / 8; const xp = (() => { let v = 0; for (let j = 0; j < 8; j++) v += xt(t - .1 - j * .06) / 8; return v; })();
    const v = (x - xp) / .1, P = mixPose(A.idle(t, 9), A.walk(t, 9, .8), clamp(Math.abs(v) / 160));
    const o = { x, y: H * .87, sc: 2.0, face: 1 }, pp = pen(g, t);
    P.look = [.9, -.15]; P.smile = -.12; P.brow = -.25; P.lean = .04;
    if (pp) P.armF = reach(o, P, pp[0] - 36, pp[1] + 32); else { const up = t < lines[0][1] ? sstep(3.6, 4.25, t) : 0; P.armF = up > 0 ? reach(o, P, lerp(x + 90, LX, up), lerp(H * .62, LY[0], up)) : [.25, .5]; }
    if (t > 9.9) { P.look = [.8, -.35]; P.head = -.06; }
    const L = { a: -Math.PI / 2 - .4, rim: "#ffd7a0", rimA: .8, amt: .45, shadow: "#0d1226", cel: .3 };
    person(g, Object.assign({}, o, { c: CREW.cmdr, P, slot: 2, light: L, prop: (g2, hx, hy, ha) => { g2.save(); g2.translate(hx, hy); g2.rotate(-(ha ?? 0)); g2.fillStyle = "#1d2433"; rr(g2, -5.5, -14, 11, 38, 5); g2.fill(); g2.fillStyle = "#c62f2a"; rr(g2, -3, 20, 6, 7, 2); g2.fill(); g2.restore(); } }));
  });
  S.post.temp = .2;
}


// ---------- the galley: 8 crew around one long table, warm pendant lamps, a lived-in kitchen wall ----------
function galleyBack(g, sad) {
  // wall gradient + panel bays
  g.fillStyle = lgrad(g, 0, -H * .2, 0, H, [[0, "#1a2133"], [.6, "#232c40"], [1, "#151b29"]]); g.fillRect(-W, -H, W * 3, H * 3);
  for (let i = -3; i < 12; i++) { const x = i * 230 - 60;
    g.fillStyle = lgrad(g, x, 0, x + 220, 0, [[0, "#273149"], [.5, "#2c3650"], [1, "#222a3e"]]); rr(g, x + 6, H * .05, 218, H * .52, 10); g.fill();
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; rr(g, x + 6, H * .05, 218, H * .52, 10); g.stroke();
    g.strokeStyle = "rgba(160,190,240,.08)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 12, H * .05 + 4); g.lineTo(x + 218, H * .05 + 4); g.stroke(); }
  // ceiling soffit with cable tray
  g.fillStyle = "#0e131e"; g.fillRect(-W, -H, W * 3, H + H * .04); g.fillStyle = "#1b2232"; g.fillRect(-W, H * .02, W * 3, 18);
  // food lockers (left), labelled drawers
  const R = rng(41), labels = ["RICE", "BEANS", "OATS", "SOUP", "PASTA", "SALT", "TEA", "COFFEE", "SPICE", "FLOUR", "SUGAR", "MISC"];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const x = 70 + q * 132, y = H * .1 + r * 118;
    g.fillStyle = lgrad(g, 0, y, 0, y + 104, [[0, "#3a455e"], [1, "#2c3549"]]); rr(g, x, y, 120, 104, 8); g.fill();
    g.fillStyle = "rgba(0,0,0,.35)"; rr(g, x, y + 98, 120, 6, 3); g.fill();
    g.fillStyle = "#d9d2c0"; rr(g, x + 18, y + 18, 84, 22, 4); g.fill();
    text(g, labels[r * 4 + q], x + 60, y + 30, { size: 15, w: 700, col: "#2a2f3a", track: 2 });
    g.fillStyle = "#8a96b0"; rr(g, x + 40, y + 70, 40, 8, 4); g.fill(); }
  // rehydration station (right of lockers)
  const sx = 640; g.fillStyle = "#30394f"; rr(g, sx, H * .12, 230, 330, 14); g.fill();
  g.fillStyle = "#0b1220"; rr(g, sx + 26, H * .12 + 30, 178, 96, 8); g.fill();
  text(g, "HOT WATER", sx + 115, H * .12 + 66, { size: 22, w: 700, col: "#7fd8ff", font: F.mono });
  text(g, "RECYCLED", sx + 115, H * .12 + 98, { size: 15, w: 600, col: "rgba(127,216,255,.6)", font: F.mono });
  for (let k = 0; k < 3; k++) { const x = sx + 52 + k * 64; g.fillStyle = "#9aa6bf"; rr(g, x - 10, H * .12 + 160, 20, 46, 6); g.fill(); g.fillStyle = ["#ff7a5a", "#7fd8ff", "#ffcf5a"][k]; circle(g, x, H * .12 + 226, 7); g.fill(); }
  g.fillStyle = "#1c2333"; rr(g, sx + 20, H * .12 + 250, 190, 60, 8); g.fill();
  // herb shelf with grow light (right)
  const hx = W * .62; g.fillStyle = "#2a3247"; rr(g, hx, H * .1, 360, 210, 12); g.fill();
  g.fillStyle = "rgba(255,90,210,.22)"; rr(g, hx + 10, H * .1 + 8, 340, 14, 6); g.fill();
  for (let k = 0; k < 6; k++) { const x = hx + 36 + k * 56; plant(g, x, H * .1 + 186, .8, 1, k % 2 ? "#4fae54" : "#6cc860", 0); g.fillStyle = "#6b4a3a"; rr(g, x - 18, H * .1 + 180, 36, 18, 4); g.fill(); }
  // photo board
  const px = W * .82; g.fillStyle = "#4a3a2e"; rr(g, px, H * .1, 250, 190, 10); g.fill(); g.fillStyle = "#8a6a4e"; rr(g, px + 8, H * .1 + 8, 234, 174, 6); g.fill();
  for (let k = 0; k < 6; k++) { const x = px + 22 + (k % 3) * 74 + (R() - .5) * 8, y = H * .1 + 20 + Math.floor(k / 3) * 80 + (R() - .5) * 8;
    g.save(); g.translate(x + 30, y + 30); g.rotate((R() - .5) * .25); g.fillStyle = "#f2efe6"; g.fillRect(-30, -32, 60, 64);
    g.fillStyle = ["#6aa0d8", "#e8a060", "#7ac08a", "#d87a8a", "#9a8ad8", "#e0c060"][k]; g.fillRect(-25, -27, 50, 42); g.fillStyle = "#d33"; circle(g, 0, -30, 4); g.fill(); g.restore(); }
  // wainscot + floor
  g.fillStyle = "#1d2435"; g.fillRect(-W, H * .58, W * 3, H); g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(-W, H * .58, W * 3, 3);
  g.fillStyle = lgrad(g, 0, H * .7, 0, H * 1.2, [[0, "#171c29"], [1, "#0c0f17"]]); g.fillRect(-W, H * .7, W * 3, H);
  // ambient occlusion along the ceiling line and corners
  g.fillStyle = lgrad(g, 0, H * .03, 0, H * .2, [[0, "rgba(0,0,0,.55)"], [1, "rgba(0,0,0,0)"]]); g.fillRect(-W, H * .03, W * 3, H * .2);
}
function lamp(g, x, y, on, t) {
  g.strokeStyle = "#0a0d14"; g.lineWidth = 4; g.beginPath(); g.moveTo(x, -H); g.lineTo(x, y - 40); g.stroke();
  g.fillStyle = lgrad(g, x - 90, 0, x + 90, 0, [[0, "#2a3042"], [.45, "#59627a"], [1, "#1c2130"]]);
  g.beginPath(); g.moveTo(x - 30, y - 44); g.lineTo(x + 30, y - 44); g.lineTo(x + 92, y + 8); g.lineTo(x - 92, y + 8); g.closePath(); g.fill();
  g.fillStyle = on > 0 ? `rgba(255,236,200,${.55 + .45 * on})` : "#3a3f4d"; ell(g, x, y + 8, 90, 10); g.fill();
  if (on > 0) glow(g, x, y + 14, 220, "#ffd9a0", .55 * on);
}
function galleyRoom(S, sh, mood, sad, beard) {
  const { t, p } = S, dur = S.dur;
  const on1 = sad ? .35 : 1, on2 = sad ? 0 : 1;
  S.cam = camAt({ from: { x: -30, y: 0, z: 1.0 }, to: { x: 30, y: -8, z: 1.06 } }, p, E.io2);
  // back wall + window
  S.layer(1.9, g => {
    g.drawImage(cachedBack(sad), -W * .25, -H * .1);
    // porthole with Earth
    const wx = 1000, wy = H * .25, wr = 112; g.fillStyle = "#05070d"; circle(g, wx, wy, wr); g.fill();
    g.save(); circle(g, wx, wy, wr - 4); g.clip(); const R = rng(5); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.3 + R() * .6})`; g.fillRect(wx - wr + R() * wr * 2, wy - wr + R() * wr * 2, 1.6, 1.6); }
    drawPlanet(g, S.planets, wx + 26, wy + 10, 48, { rot: 2 + t * .02, tilt: .4, sun: [-.7, .3, .6], cloudRot: t * .01, lights: 1 }); g.restore();
    g.strokeStyle = "#8d98b0"; g.lineWidth = 16; circle(g, wx, wy, wr + 4); g.stroke(); g.strokeStyle = "#4a536a"; g.lineWidth = 4; circle(g, wx, wy, wr + 14); g.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.fillStyle = "#c7cfdf"; circle(g, wx + Math.cos(a) * (wr + 4), wy + Math.sin(a) * (wr + 4), 3); g.fill(); }
    if (sad) { g.fillStyle = "rgba(3,6,14,.45)"; g.fillRect(-W, -H, W * 3, H * 3); }
  });
  // lamps + light pools
  S.layer(1.25, g => {
    lamp(g, W * .34, H * .2, on1, t); lamp(g, W * .66, H * .2, on2, t);
    g.save(); g.globalCompositeOperation = "lighter";
    for (const [x, on] of [[W * .34, on1], [W * .66, on2]]) if (on > 0) { g.fillStyle = rgrad(g, x, H * .62, 0, 520, [[0, `rgba(255,200,140,${.16 * on})`], [1, "rgba(255,200,140,0)"]]); ell(g, x, H * .62, 560, 160); g.fill();
      g.fillStyle = lgrad(g, 0, H * .2, 0, H * .62, [[0, `rgba(255,220,170,${.035 * on})`], [1, "rgba(255,220,170,0)"]]); g.beginPath(); g.moveTo(x - 80, H * .22); g.lineTo(x + 80, H * .22); g.lineTo(x + 420, H * .64); g.lineTo(x - 420, H * .64); g.closePath(); g.fill(); }
    g.restore();
  });
  // the table and the crew
  S.layer(1.0, g => {
    const L = { a: -Math.PI / 2 - .2, rim: sad ? "#b9c6e0" : "#ffd7a0", rimA: sad ? .4 : .8, amt: sad ? .62 : .4, shadow: "#0d1226", cel: .3, tint: sad ? "#5a7aaa" : "#ff9a40", tintA: sad ? .08 : .05 };
    const laugh = mood === "laugh" ? sstep(.6, 1.1, t) : mood === "goodthing" ? sstep(2.0, 2.6, t) * .45 : mood === "dinner" ? .25 + .15 * Math.sin(t * .7) : 0;
    const crewP = (k, i) => { const P = A.sit(t + i * 1.7, i); P.armF = [1.05, .95]; P.armB = [1.0, 1.0];
      P.smile = sad ? -.25 : lerp(.15, 1, laugh); P.open = laugh * (.35 + .3 * Math.abs(Math.sin(t * 9 + i))); P.head += laugh * Math.sin(t * 8 + i) * .05 - .04; P.look = [i % 2 ? -.6 : .6, -.1];
      if (mood === "joke") { P.smile = i === 2 ? .05 : -.05; P.brow = i === 0 ? .5 : -.1; P.look = [-.9, -.2]; P.open = 0; }
      if (sad) { P.head = .26; P.look = [.2, .9]; P.brow = -.35; P.open = 0; P.lid = .35; }
      if (mood === "goodthing" && k === "priya") { P.smile = .85; P.open = t > 1.0 && t < 2.6 ? .35 * Math.abs(Math.sin(t * 8)) : 0; P.look = [-.6, -.2]; P.head = -.05; }
      return P; };
    const cr = k => Object.assign({}, CREW[k], beard && !["priya", "doc", "amara", "cmdr"].includes(k) ? { beard: Math.max(CREW[k].beard || 0, beard) } : {});
    // back row: four seated facing camera, the table hides their legs
    const backY = H * .65, back = [["kenji", W * .3], ["priya", W * .43], ["sam", W * .57], ["doc", W * .7]];
    back.forEach(([k, x], i) => person(g, { x, y: backY, sc: .92, c: cr(k), P: crewP(k, i), face: i < 2 ? 1 : -1, view: "front", slot: i % 3, light: L, shadow: false }));
    // table in perspective: back edge narrower, thick front edge, light pools, items
    const by = H * .63, fy = H * .8, bw = 700, fw = 980, cx = W * .5;
    g.fillStyle = "rgba(0,0,0,.45)"; ell(g, cx, fy + 120, fw * .62, 40); g.fill();
    g.fillStyle = lgrad(g, 0, by, 0, fy, [[0, sad ? "#3c4558" : "#4a5268"], [1, sad ? "#2c3344" : "#363d50"]]);
    g.beginPath(); g.moveTo(cx - bw, by); g.lineTo(cx + bw, by); g.lineTo(cx + fw, fy); g.lineTo(cx - fw, fy); g.closePath(); g.fill();
    // light pools on the table top
    g.save(); g.clip(); g.globalCompositeOperation = "lighter";
    for (const [x, on] of [[W * .34, on1], [W * .66, on2]]) if (on > 0) { g.fillStyle = rgrad(g, x, (by + fy) / 2, 0, 420, [[0, `rgba(255,214,160,${.22 * on})`], [1, "rgba(255,214,160,0)"]]); ell(g, x, (by + fy) / 2, 440, 120); g.fill(); }
    g.restore();
    g.fillStyle = "rgba(255,230,190,.25)"; g.beginPath(); g.moveTo(cx - bw, by); g.lineTo(cx + bw, by); g.lineTo(cx + bw + 6, by + 4); g.lineTo(cx - bw - 6, by + 4); g.fill();
    g.fillStyle = lgrad(g, 0, fy, 0, fy + 46, [[0, "#2a3042"], [1, "#151925"]]); g.fillRect(cx - fw, fy, fw * 2, 46);
    g.fillStyle = "rgba(255,240,210,.18)"; g.fillRect(cx - fw, fy, fw * 2, 3);
    // placemats, trays and mugs for the back row, and a centrepiece pot
    back.forEach(([k, x]) => { const mx = x + (x - cx) * .08; g.fillStyle = sad ? "rgba(20,26,40,.55)" : "rgba(120,70,40,.45)"; g.beginPath(); g.moveTo(mx - 110, by + 18); g.lineTo(mx + 110, by + 18); g.lineTo(mx + 124, by + 70); g.lineTo(mx - 124, by + 70); g.closePath(); g.fill(); });
    const small = mood === "silent" || mood === "goodthing" ? .8 : 1.1;
    back.forEach(([k, x], i) => { tray(g, x + (x - cx) * .08, by + 38, small); if (i % 2 === 0) mug(g, x + 70, by + 34, 1, ["#e9e4da", "#d94a3a"][i / 2], sad ? 0 : 1, t + i); });
    g.fillStyle = "#7a5040"; rr(g, cx - 26, by + 46, 52, 36, 6); g.fill(); plant(g, cx, by + 50, .9, 1, "#5fbf5a", t);
    if (mood === "goodthing" || mood === "silent") for (let k = 0; k < 3; k++) { g.fillStyle = "#d9412f"; circle(g, cx - 14 + k * 14, by + 28 - (k % 2) * 10, 7); g.fill(); }
    // front row: three seen from behind, close to camera
    const fr = [["tomas", W * .33], ["amara", W * .52], ["you", W * .71]];
    fr.forEach(([k, x], i) => { const P = crewP(k, i + 4); person(g, { x, y: H * 1.04, sc: 1.18, c: cr(k), P, face: i === 0 ? 1 : -1, view: "back", slot: i % 3, light: L, shadow: false }); });
    // the commander stands at the head of the table (left)
    const P = A.idle(t, 9);
    if (sad) { P.armF = [.4, .9]; P.smile = -.2; P.look = [.4, .7]; P.head = .2; P.brow = -.3; P.lid = .3; }
    else { P.armF = [1.35 + Math.sin(t * 2) * .05, 1.2]; P.smile = mood === "joke" ? .75 : .8; P.brow = .6;
      P.open = mood === "joke" ? .35 * Math.abs(Math.sin(t * 7)) * sstep(1.5, 1.7, t) * (1 - sstep(4.6, 4.9, t)) : laugh * .5; P.look = [.6, 0]; }
    person(g, { x: W * .14, y: H * .93, sc: 1.0, c: cr("cmdr"), P, face: 1, slot: 2, light: L, prop: sad ? null : (g2, hx, hy) => mug(g2, hx + 16, hy + 12, 1.2, "#ffcf5a", 1, t) });
    if (mood === "goodthing") { const k = E.outBack(clamp((t - 1.0) / .5)) * (1 - sstep(dur - .5, dur - .1, t)); if (k > 0) {
      const s2 = "“The tomatoes are red.”"; g.font = "600 40px " + F.display; const w2 = g.measureText(s2).width + 90, bx = W * .43, by2 = H * .3;
      g.save(); g.translate(bx, by2 + 60); g.scale(k, k); g.translate(-bx, -by2 - 60); g.globalAlpha = clamp(k);
      g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = "#f3efe4"; rr(g, bx - w2 / 2, by2 - 48, w2, 96, 48); g.fill(); g.shadowColor = "transparent";
      g.beginPath(); g.moveTo(bx - 10, by2 + 40); g.lineTo(bx - 4, by2 + 100); g.lineTo(bx + 34, by2 + 44); g.fill();
      text(g, s2, bx, by2, { size: 40, w: 600, col: "#1b2030" }); g.restore(); } }
  });
}
const _gb = {};
function cachedBack(sad) { const k = sad ? 1 : 0; if (_gb[k]) return _gb[k];
  const c = document.createElement("canvas"); c.width = W * 1.5; c.height = H * 1.2; const g = c.getContext("2d");
  g.translate(W * .25, H * .1); galleyBack(g, sad); return (_gb[k] = c); }
