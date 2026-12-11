// shot library: each shot = { grade, draw(S, sh) }, S = Stage (t = local seconds, p = progress, dur)
import { W, H, TAU, clamp, lerp, E, tw, inv, sstep, rgba, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, fbm1, noise1, rng, scratch } from "./core.js";
import { head, glassCard } from "./ui.js";
import { PAL, starfield, spaceBg, sunDisc, terrainLayer, ridgeY, baseModules, rover, dustBurst, text, chapterCard, F, moduleInterior, lightCone, table, mug, tray, plant, callout } from "./art.js";
import { drawPlanet } from "./gl.js";
import { fract } from "./core.js";
import { person, pose, A, CREW, mixPose, chair } from "./rig.js";

export const SHOTS = {
  // the Moon from space, camera drifting toward the south pole, a tiny ship crossing
  moonApproach: {
    grade: { bloom: .7, temp: .2, con: 1.1, vig: .7 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1 }, to: { z: 1.18, y: 40 } }, p, E.io2);
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 3, 1600); });
      S.layer(6, g => { drawPlanet(g, S.planets, W * .5, H * .58, 470, { moon: true, rot: 2.1 + t * .012, tilt: -.55, sun: [-.85, .15, .5] }); });
      S.layer(1.4, g => {
        const x = lerp(W * .2, W * .8, p), y = H * .26 + Math.sin(p * 3) * 10;
        g.fillStyle = "#e9edf2"; rr(g, x - 4, y - 4, 14, 8, 3); g.fill(); g.fillStyle = "#9aa3af"; g.fillRect(x - 10, y - 2.5, 6, 5);
        glow(g, x - 14, y, 22, "#9fd8ff", .7);
      });
      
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
      S.layer(9, g => { glow(g, -40, rimY - 30, 900, "#ffcf8a", .22); glow(g, -40, rimY - 20, 260, "#fff0d0", .45);
        const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; g.fillStyle = lgrad(g, 0, 0, W * .9, 0, [[0, "rgba(255,226,180,.5)"], [1, "rgba(255,226,180,0)"]]); g.fillRect(-40, rimY - 32, W * .9, 3); g.globalCompositeOperation = o; });
      S.layer(2, g => terrainLayer(g, "titleRim2", { seed: 21, y: rimY, amp: 46, col: "#4b4844", hi: "#e6dccb", lo: "#0b0a0c", sun: -1, craters: 4, rocks: 10, light: "#ffe7c2" }));
      S.layer(1.8, g => {
        // a trail of bootprints leading to where you stand
        for (let k = 0; k < 16; k++) { const x = fx - 60 - k * 46, y = ridgeY(21, rimY, 46, x) + 22 + k * 4 + (k % 2) * 7; if (x < -40) break;
          g.fillStyle = `rgba(8,8,10,${.5 - k * .02})`; ell(g, x, y, 11 + k * .4, 3.6); g.fill(); g.fillStyle = "rgba(255,236,210,.18)"; ell(g, x - 3, y - 2, 8, 1.4); g.fill(); }
        person(g, { x: fx, y: ridgeY(21, rimY, 46, fx) + 16, sc: .6, c: CREW.you, P: A.idle(t), suit: true, view: "back", cast: { len: 3.2, dir: 1, a: .5, sq: .14 },
          light: { a: Math.PI + .1, rim: "#ffd9a0", rimA: 1, amt: .85, shadow: "#141c34", cel: .55, celCol: "#10162a", tint: "#4a5f8a", tintA: .28 } });
        glow(g, fx, ridgeY(21, rimY, 46, fx) - 60, 140, "#9fc8ff", .12);
      });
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
      S.cam = camAt({ from: { x: -40, z: 1.0 }, to: { x: 30, z: 1.08 } }, p, E.io2);
      S.layer(2.2, g => { moduleInterior(g, { t, win: { x: W * .8, y: H * .3, r: 150 }, planets: S.planets, drawPlanet, key: "galley" }); if (sad) { g.fillStyle = "rgba(3,5,12,.5)"; g.fillRect(-W, -H, W * 3, H * 3); } });
      S.layer(1.6, g => { lightCone(g, W * .45, 30, 240, 1000, H * .9, "#ffd9a0", sad ? .045 : .12, t, sad ? 20 : 60); glow(g, W * .45, 40, 280, "#ffe2b0", sad ? .18 : .5); });
      S.layer(1.1, g => {
        const L = { a: -Math.PI / 2 - .4, rim: sad ? "#c9d4ea" : "#ffd7a0", rimA: sad ? .45 : .8, amt: sad ? .62 : .42, shadow: "#0d1226", cel: .3, tint: sad ? "#5a7aaa" : "#ff9a40", tintA: sad ? .08 : .05 };
        const seatY = H * .74, sc = 1.0;
        const seated = [["kenji", W * .22, 1], ["priya", W * .36, 1], ["sam", W * .6, -1], ["doc", W * .74, -1]];
        const laugh = mood === "laugh" ? sstep(.6, 1.1, t) : mood === "goodthing" ? sstep(2.0, 2.6, t) * .45 : mood === "dinner" ? .25 + .15 * Math.sin(t * .7) : 0;
        seated.forEach(([k, x, f], i) => {
          chair(g, x - f * 18, seatY, sc, f);
          const P = A.sit(t + i * 1.7, i); P.armF = [1.05, .95]; P.armB = [1.0, 1.0];
          P.smile = sad ? -.25 : lerp(.15, 1, laugh); P.open = laugh * (.35 + .3 * Math.abs(Math.sin(t * 9 + i))); P.head += laugh * Math.sin(t * 8 + i) * .05 - .04; P.look = [.9, -.3];
          if (mood === "joke") { P.smile = i === 2 ? .05 : -.05; P.brow = i === 0 ? .5 : -.1; P.look = [.9, -.4]; P.open = 0; }
          if (sad) { P.head = .26; P.look = [.3, .9]; P.brow = -.35; P.open = 0; }
          if (mood === "goodthing" && k === "priya") { P.smile = .85; P.open = t > 1.0 && t < 2.6 ? .35 * Math.abs(Math.sin(t * 8)) : 0; P.look = [.9, -.4]; P.head = -.05; }
          person(g, { x, y: seatY, sc, c: Object.assign({}, CREW[k], beard && k !== "priya" && k !== "doc" ? { beard: Math.max(CREW[k].beard || 0, beard) } : {}), P, face: f, slot: i % 2, light: L, shadow: false });
        });
        const ty = seatY - 52;
        g.fillStyle = "rgba(0,0,0,.35)"; ell(g, W * .48, H * .95, 760, 30); g.fill();
        g.fillStyle = "#2b3346"; g.fillRect(W * .48 - 640, ty + 24, 1280, 150);
        g.fillStyle = lgrad(g, 0, ty, 0, ty + 30, [[0, sad ? "#47516a" : "#556179"], [1, "#3a4356"]]); rr(g, W * .48 - 680, ty, 1360, 30, 10); g.fill();
        g.fillStyle = sad ? "rgba(200,215,240,.18)" : "rgba(255,225,180,.35)"; rr(g, W * .48 - 680, ty, 1360, 5, 3); g.fill();
        const small = mood === "silent" || mood === "goodthing" ? .8 : 1.15;
        tray(g, W * .24, ty + 2, small); tray(g, W * .38, ty + 2, small); tray(g, W * .58, ty + 2, small); tray(g, W * .72, ty + 2, small);
        mug(g, W * .31, ty + 4, 1.2, "#e9e4da", sad ? 0 : 1, t); mug(g, W * .66, ty + 4, 1.2, "#d94a3a", sad ? 0 : 1, t + 1);
        if (mood === "goodthing") { const k = E.outBack(clamp((t - 1.0) / .5)) * (1 - sstep(dur - .5, dur - .1, t)); if (k > 0) {
          const s2 = "“The tomatoes are red.”"; g.font = "600 40px " + F.display; const w2 = g.measureText(s2).width + 90, bx = W * .38, by = H * .28;
          g.save(); g.translate(bx, by + 60); g.scale(k, k); g.translate(-bx, -by - 60); g.globalAlpha = clamp(k);
          g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = "#f3efe4"; rr(g, bx - w2 / 2, by - 48, w2, 96, 48); g.fill(); g.shadowColor = "transparent";
          g.beginPath(); g.moveTo(bx - 40, by + 40); g.lineTo(bx - 50, by + 96); g.lineTo(bx + 6, by + 44); g.fill();
          text(g, s2, bx, by, { size: 40, w: 600, col: "#1b2030" }); g.restore(); } }
        // the commander stands at the head of the table
        const P = A.idle(t, 9);
        if (sad) { P.armF = [.4, .9]; P.smile = -.2; P.look = [-.4, .7]; P.head = .2; P.brow = -.3; }
        else { P.armF = [1.35 + Math.sin(t * 2) * .05, 1.2]; P.smile = mood === "joke" ? .75 : .8; P.brow = .6;
          P.open = mood === "joke" ? .35 * Math.abs(Math.sin(t * 7)) * sstep(1.5, 1.7, t) * (1 - sstep(4.6, 4.9, t)) : laugh * .5; P.look = [-.4, 0]; }
        person(g, { x: W * .48, y: H * 1.02, sc: 1.12, c: Object.assign({}, CREW.cmdr), P, face: 1, slot: 2, light: L, prop: sad ? null : (g2, hx, hy) => mug(g2, hx + 16, hy + 12, 1.2, "#ffcf5a", 1, t) });
      });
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
      for (const o of objs) { if (t < o.born || t > o.dead) continue; const [x, y, z] = proj(o.R, o.th0 + o.w * t, o.inc, o.node); pts.push([x, y, z, o.frag, t - o.born]); }
      const drawPts = front => S.layer(5, g => { for (const [x, y, z, fr, age] of pts) { if ((z > 0) !== front) continue; if (!front && Math.hypot(x - cx, y - cy) < re) continue;
        g.fillStyle = fr ? `rgba(255,${Math.round(210 - Math.min(age, 3) * 30)},${Math.round(150 - Math.min(age, 3) * 30)},.85)` : "#cfe6ff"; const s = fr ? 2.6 : 4; g.fillRect(x - s / 2, y - s / 2, s, s); } });
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 14, 1300, W * 1.6, H * 1.6, .7); });
      S.layer(5, g => { g.lineWidth = 1; for (let i = 0; i < 18; i++) { const o = objs[i + 1]; g.strokeStyle = "rgba(127,216,255,.10)"; g.beginPath(); for (let k = 0; k <= 64; k++) { const [x, y] = proj(o.R, k / 64 * TAU, o.inc, o.node); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
      drawPts(false);
      S.layer(5, g => { glow(g, cx, cy, re * 1.5, "#3f8fff", .12); drawPlanet(g, S.planets, cx, cy, re, { rot: 1.2 + t * .03, tilt: .4, sun: [-.8, .3, .5], cloudRot: t * .01 }); });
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
