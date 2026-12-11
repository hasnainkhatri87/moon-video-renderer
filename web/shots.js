// shot library: each shot = { grade, draw(S, sh) }, S = Stage (t = local seconds, p = progress, dur)
import { W, H, TAU, clamp, lerp, E, tw, inv, sstep, rgba, glow, circle, ell, rr, lgrad, rgrad, camAt, shake, fbm1, noise1, rng } from "./core.js";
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
  // title: lone figure on the rim watching Earth
  title: {
    grade: { bloom: .8, temp: .1, con: 1.15, vig: .75 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0, y: 20 }, to: { z: 1.1, y: -10 } }, p, E.io2);
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 8, 1500, W * 1.6, H * 1.6, .8); });
      S.layer(10, g => { drawPlanet(g, S.planets, W * .5, H * .42, 210, { rot: 3.3 + t * .015, tilt: .4, sun: [-.9, .1, .45], cloudRot: t * .01 }); });
      S.layer(2, g => terrainLayer(g, "titleRim", { seed: 21, y: H * .88, amp: 70, col: "#4b4844", hi: "#e6dccb", lo: "#0d0c0e", sun: -1, craters: 3, light: "#ffe7c2" }));
      S.layer(1.8, g => person(g, { x: W * .5, y: ridgeY(21, H * .88, 70, W * .5) + 14, sc: .42, c: CREW.you, P: A.idle(t), suit: true, view: "back", light: { a: Math.PI + .2, rim: "#cfe6ff", rimA: 1, amt: .6, shadow: "#05070f" } }));
      S.screen(g => {
        const a = sstep(.8, 2.2, t);
        text(g, "YOU STAYED FOR", W / 2, H * .14, { size: 40, w: 300, track: 18, a: a * .85 });
        text(g, "FOUR YEARS", W / 2, H * .14 + 78, { size: 110, w: 700, track: 10, a, glow: "rgba(255,207,90,.35)", glowR: 40, col: "#fff" });
      });
    },
  },
  // the galley: warm overhead light, porthole with Earth, crew at dinner, commander with coffee
  galley: {
    grade: { bloom: .55, temp: .35, con: 1.08, sat: 1.08, vig: .72, halo: .6, leak: .18 },
    draw(S, sh) {
      const { t, p } = S, mood = sh.mood || "dinner", sad = mood === "quiet" || mood === "silent" || mood === "stubble";
      const beard = mood === "stubble" ? .35 : mood === "silent" || mood === "goodthing" ? .55 : 0;
      if (mood === "wall") {
        S.cam = camAt({ from: { x: -30, z: 1.04 }, to: { x: 40, z: 1.16 } }, p, E.io2);
        S.layer(2.2, g => { moduleInterior(g, { t, key: "galley" }); g.fillStyle = "#e8e4da"; rr(g, W * .38, H * .14, 760, 520, 10); g.fill(); g.strokeStyle = "#b9b3a6"; g.lineWidth = 4; g.stroke();
          const lines = [["8", " PEOPLE"], ["240", " DAYS OF FOOD"], ["?", ""]];
          lines.forEach(([a, b], i) => { const t0 = .6 + i * 1.3, k = clamp((t - t0) / 1.0); if (k <= 0) return; g.save(); g.beginPath(); g.rect(W * .4, H * .2 + i * 150, 700 * k, 150); g.clip();
            text(g, a, W * .42, H * .28 + i * 150, { font: "'Segoe Print', 'Comic Sans MS', cursive", size: i === 2 ? 130 : 92, w: 700, align: "left", col: i === 2 ? "#c62f2a" : "#1d2433" });
            text(g, b, W * .42 + (i === 0 ? 70 : 170), H * .29 + i * 150, { font: "'Segoe Print', 'Comic Sans MS', cursive", size: 54, w: 700, align: "left", col: "#1d2433" }); g.restore(); }); });
        S.layer(1.6, g => { lightCone(g, W * .55, 30, 240, 1000, H * .9, "#ffd9a0", .1, t, 50); });
        S.layer(1.1, g => { const L = { a: -Math.PI / 2 - .4, rim: "#ffd7a0", rimA: .8, amt: .45, shadow: "#0d1226", cel: .3 };
          const wi = Math.min(2, Math.floor((t - .6) / 1.3)), wk = fract(Math.max(0, t - .6) / 1.3), wx = W * .42 + wk * 380, wy = H * .28 + Math.max(0, wi) * 150;
          const P = A.idle(t, 9); P.armF = [2.0 + Math.sin(t * 12) * .06 + (wy - H * .3) / 900, .5]; P.look = [.8, -.2]; P.smile = -.1; P.brow = -.3;
          person(g, { x: W * .3, y: H * 1.06, sc: 1.2, c: CREW.cmdr, P, face: 1, light: L, prop: (g2, hx, hy) => { g2.fillStyle = "#1d2433"; g2.save(); g2.translate(hx, hy); g2.rotate(-.8); rr(g2, -6, -40, 12, 60, 5); g2.fill(); g2.restore(); } }); });
        S.post.temp = .2; return;
      }
      S.cam = camAt({ from: { x: -40, z: 1.0 }, to: { x: 30, z: 1.08 } }, p, E.io2);
      S.layer(2.2, g => { moduleInterior(g, { t, win: { x: W * .8, y: H * .3, r: 150 }, planets: S.planets, drawPlanet, key: "galley" }); if (sad) { g.fillStyle = "rgba(4,6,14,.35)"; g.fillRect(-W, -H, W * 3, H * 3); } });
      S.layer(1.6, g => { lightCone(g, W * .45, 30, 240, 1000, H * .9, "#ffd9a0", sad ? .07 : .12, t, 60); glow(g, W * .45, 40, 280, "#ffe2b0", sad ? .3 : .5); });
      S.layer(1.1, g => {
        const L = { a: -Math.PI / 2 - .4, rim: "#ffd7a0", rimA: .8, amt: sad ? .55 : .42, shadow: "#0d1226", cel: .3, tint: "#ff9a40", tintA: .05 };
        const seatY = H * .74, sc = 1.0;
        const seated = [["kenji", W * .22, 1], ["priya", W * .36, 1], ["sam", W * .6, -1], ["doc", W * .74, -1]];
        const laugh = mood === "joke" ? sstep(2.6, 3.3, t) : mood === "laugh" ? sstep(.1, .5, t) : mood === "goodthing" ? sstep(2.2, 2.8, t) * .5 : 0;
        seated.forEach(([k, x, f], i) => {
          chair(g, x - f * 18, seatY, sc, f);
          const P = A.sit(t + i * 1.7, i); P.armF = [1.05, .95]; P.armB = [1.0, 1.0];
          P.smile = sad ? -.15 : lerp(.15, 1, laugh); P.open = laugh * (.35 + .3 * Math.abs(Math.sin(t * 9 + i))); P.head += laugh * Math.sin(t * 8 + i) * .05 - .04; P.look = [.9, -.3];
          if (sad) { P.head = .22; P.look = [.4, .8]; P.brow = -.3; }
          if (mood === "goodthing" && k === "priya") { P.smile = .8; P.open = t < 2.2 ? .35 * Math.abs(Math.sin(t * 8)) : 0; P.look = [.9, -.4]; P.head = -.05; }
          person(g, { x, y: seatY, sc, c: Object.assign({}, CREW[k], beard && k !== "priya" && k !== "doc" ? { beard: Math.max(CREW[k].beard || 0, beard) } : {}), P, face: f, slot: i % 2, light: L, shadow: false });
        });
        const ty = seatY - 52;
        g.fillStyle = "rgba(0,0,0,.35)"; ell(g, W * .48, H * .95, 760, 30); g.fill();
        g.fillStyle = "#2b3346"; g.fillRect(W * .48 - 640, ty + 24, 1280, 150);
        g.fillStyle = lgrad(g, 0, ty, 0, ty + 30, [[0, "#556179"], [1, "#3a4356"]]); rr(g, W * .48 - 680, ty, 1360, 30, 10); g.fill();
        g.fillStyle = "rgba(255,225,180,.35)"; rr(g, W * .48 - 680, ty, 1360, 5, 3); g.fill();
        const small = mood === "silent" || mood === "goodthing" ? .8 : 1.15;
        tray(g, W * .24, ty + 2, small); tray(g, W * .38, ty + 2, small); tray(g, W * .58, ty + 2, small); tray(g, W * .72, ty + 2, small);
        mug(g, W * .31, ty + 4, 1.2, "#e9e4da", sad ? 0 : 1, t); mug(g, W * .66, ty + 4, 1.2, "#d94a3a", sad ? 0 : 1, t + 1);
        if (mood === "goodthing") { const k = sstep(.4, .9, t) * (1 - sstep(S.dur - .6, S.dur - .1, t)); if (k > 0) { g.save(); g.globalAlpha = k; g.font = "600 36px " + F.display; const s2 = "\u201CThe tomatoes are red.\u201D", w2 = g.measureText(s2).width + 80; const bx = W * .36, by = H * .3;
          g.fillStyle = "rgba(250,248,240,.96)"; rr(g, bx - w2 / 2, by - 46, w2, 84, 42); g.fill(); g.beginPath(); g.moveTo(bx - 10, by + 34); g.lineTo(bx - 30, by + 80); g.lineTo(bx + 20, by + 36); g.fill(); text(g, s2, bx, by - 4, { size: 36, w: 600, col: "#1b2030" }); g.restore(); } }
        // the commander stands at the head of the table
        const P = A.idle(t, 9);
        if (sad) { P.armF = [.5, .9]; P.smile = -.1; P.look = [-.4, .5]; P.head = .15; }
        else { P.armF = [1.35 + Math.sin(t * 2) * .05, 1.2]; P.smile = mood === "joke" ? .7 : .8; P.brow = .6; P.open = mood === "joke" ? .35 * Math.abs(Math.sin(t * 6)) * (1 - sstep(2.2, 2.7, t)) : laugh * .5; P.look = [-.4, 0]; }
        person(g, { x: W * .48, y: H * 1.02, sc: 1.12, c: Object.assign({}, CREW.cmdr), P, face: 1, slot: 2, light: L, prop: sad ? null : (g2, hx, hy) => mug(g2, hx + 16, hy + 12, 1.2, "#ffcf5a", 1, t) });
      });
      if (mood === "joke") S.screen(g => { const k = sstep(.3, .8, t) * (1 - sstep(2.4, 2.8, t)); if (k > 0) { g.save(); g.globalAlpha = k; g.fillStyle = "rgba(8,12,22,.7)"; rr(g, W * .5 - 560, H * .06, 1120, 100, 16); g.fill(); text(g, "\u201CYesterday's coffee is tomorrow's coffee.\u201D", W / 2, H * .06 + 50, { font: F.serif, size: 44, w: 400, col: "#fff" }); g.restore(); } });
      if (sad) S.post.temp = .05, S.post.sat = .85;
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
  // Kessler syndrome: orbits around Earth, one collision becomes a chain reaction
  kessler: {
    grade: { bloom: .9, temp: -.1, con: 1.12, vig: .7, halo: .3 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.14 } }, p, E.io2);
      const cx = W * .5, cy = H * .54, re = 300, tilt = .38;
      const proj = (R, th, inc, node) => { let x = Math.cos(th) * R, y = 0, z = Math.sin(th) * R;
        let y2 = y * Math.cos(inc) - z * Math.sin(inc), z2 = y * Math.sin(inc) + z * Math.cos(inc); y = y2; z = z2;
        let x2 = x * Math.cos(node) + z * Math.sin(node); z2 = -x * Math.sin(node) + z * Math.cos(node); x = x2; z = z2;
        y2 = y * Math.cos(tilt) - z * Math.sin(tilt); z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
        return [cx + x, cy + y2, z2]; };
      // orbits + objects
      const R0 = rng(12), objs = [];
      for (let i = 0; i < 90; i++) objs.push({ R: re * (1.12 + R0() * .5), th0: R0() * TAU, inc: (R0() - .5) * 2.2, node: R0() * TAU, w: .35 + R0() * .25, born: 0, frag: false });
      const events = [1.6, 3.0, 3.9, 4.6, 5.2, 5.7, 6.1, 6.5, 6.9, 7.2, 7.5, 7.8];
      const R1 = rng(99);
      events.forEach((te, k) => { const par = objs[Math.floor(R1() * 90)]; const n = 30 + k * 45;
        for (let j = 0; j < n; j++) objs.push({ R: par.R * (1 + (R1() - .5) * .08), th0: par.th0 + par.w * te - (par.w * (1 + (R1() - .5) * .3)) * te, inc: par.inc + (R1() - .5) * .12, node: par.node + (R1() - .5) * .12, w: par.w * (1 + (R1() - .5) * .3), born: te, frag: true, ev: k }); });
      const pts = [];
      for (const o of objs) { if (t < o.born) continue; const th = o.th0 + o.w * t; const [x, y, z] = proj(o.R, th, o.inc, o.node); const age = t - o.born; pts.push([x, y, z, o.frag, age]); }
      const drawPts = (front) => S.layer(5, g => { for (const [x, y, z, fr, age] of pts) { if ((z > 0) !== front) continue; if (!front && Math.hypot(x - cx, y - cy) < re) continue;
        const a = fr ? .85 : 1; g.fillStyle = fr ? `rgba(255,${Math.round(200 - Math.min(age, 3) * 30)},${Math.round(140 - Math.min(age, 3) * 30)},${a})` : "#cfe6ff"; g.fillRect(x - 1.5, y - 1.5, fr ? 2.6 : 4, fr ? 2.6 : 4); } });
      S.layer(Infinity, g => { spaceBg(g); starfield(g, 14, 1300, W * 1.6, H * 1.6, .7); });
      // faint orbit paths of the first satellites
      S.layer(5, g => { g.lineWidth = 1; for (let i = 0; i < 18; i++) { const o = objs[i]; g.strokeStyle = "rgba(127,216,255,.10)"; g.beginPath(); for (let k = 0; k <= 64; k++) { const [x, y] = proj(o.R, k / 64 * TAU, o.inc, o.node); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
      drawPts(false);
      S.layer(5, g => { drawPlanet(g, S.planets, cx, cy, re, { rot: 1.2 + t * .03, tilt: .4, sun: [-.8, .3, .5], cloudRot: t * .01 }); });
      drawPts(true);
      // collision flashes
      S.layer(5, g => { events.forEach((te, k) => { const a = 1 - inv(te, te + .6, t); if (t < te || a <= 0) return; const fr = pts.find(q => q[3] && Math.abs(q[4] - (t - te)) < 1e-6); });
        const R2 = rng(99); events.forEach((te, k) => { const par = objs[Math.floor(R2() * 90)]; for (let j = 0; j < 30 + k * 45; j++) { R2(); R2(); R2(); R2(); }
          const a = 1 - inv(te, te + .7, t); if (t < te || a <= 0) return; const [x, y] = proj(par.R, par.th0 + par.w * te, par.inc, par.node); glow(g, x, y, 90 * a + 20, "#ffd28a", a); circle(g, x, y, 6 * a); g.fillStyle = "#fff"; g.fill(); }); });
      S.screen(g => {
        const n = pts.length, shown = Math.round(lerp(34000, 412000, clamp(inv(1.6, 8.2, t)) ** 1.6));
        text(g, "KESSLER SYNDROME", 120, 120, { size: 54, w: 700, align: "left", track: 6, a: sstep(.3, 1.2, t) });
        text(g, "ONE COLLISION  →  A CHAIN REACTION", 122, 172, { size: 24, w: 400, align: "left", track: 5, a: sstep(.6, 1.5, t) * .75 });
        text(g, "OBJECTS IN ORBIT", W - 120, H - 170, { size: 22, w: 400, align: "right", track: 6, a: .75 });
        text(g, shown.toLocaleString("en-US"), W - 120, H - 115, { size: 72, w: 700, align: "right", col: t > 1.6 ? "#ffcf5a" : "#fff", glow: "rgba(255,180,90,.4)" });
      });
      S.post.flash = Math.max(0, 1 - inv(1.6, 1.9, t)) * (t > 1.6 ? .25 : 0);
    },
  },
};
