// infographic scenes + chapter cards: one consistent premium HUD look (navy, fine grid, gold + cyan accents)
import { W, H, TAU, clamp, lerp, E, tw, inv, sstep, rgba, glow, circle, ell, rr, lgrad, camAt, rng, fbm1, noise1 } from "./core.js";
import { PAL, starfield, spaceBg, text, chapterCard, F } from "./art.js";
import { drawPlanet } from "./gl.js";
import { person, A, CREW } from "./rig.js";

const GOLD = "#ffcf5a", CYAN = "#7fd8ff", RED = "#ff5a4a", GREEN = "#6be38a";
export function infoBg(g, t, hue = "#0b1324") {
  g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#0d1730"], [1, "#050811"]]); g.fillRect(-W, -H, W * 3, H * 3);
  g.strokeStyle = "rgba(127,216,255,.05)"; g.lineWidth = 1;
  for (let x = -W; x < W * 2; x += 60) { g.beginPath(); g.moveTo(x, -H); g.lineTo(x, H * 2); g.stroke(); }
  for (let y = -H; y < H * 2; y += 60) { g.beginPath(); g.moveTo(-W, y); g.lineTo(W * 2, y); g.stroke(); }
  glow(g, W * .5, H * .45, 900, "#2a5aa0", .18);
  const R = rng(3); for (let i = 0; i < 50; i++) { const x = R() * W, y = (R() * H - t * (6 + R() * 10)) % H; g.fillStyle = `rgba(127,216,255,${.08 + R() * .15})`; g.fillRect(x, (y + H) % H, 2, 2); }
}
const head = (g, t, title, sub, a = 1) => {
  const k = E.out5(inv(.1, 1.1, t)) * a;
  text(g, title, 120, 110, { size: 50, w: 700, align: "left", track: 5, a: k });
  if (sub) text(g, sub, 122, 160, { size: 22, w: 400, align: "left", track: 5, a: k * .7, col: CYAN });
  g.fillStyle = rgba(GOLD, k); g.fillRect(122, 186, 80 * k, 3);
};
const pop = (t, t0, d = .5) => E.outBack(clamp((t - t0) / d));
const fadeIn = (t, t0, d = .5) => sstep(t0, t0 + d, t);
function arrow(g, x1, y1, x2, y2, k, col = GOLD) {
  if (k <= 0) return; const x = lerp(x1, x2, k), y = lerp(y1, y2, k);
  g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([12, 10]); g.lineDashOffset = -k * 60; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
  const a = Math.atan2(y2 - y1, x2 - x1); g.fillStyle = col; g.beginPath(); g.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.lineTo(x + Math.cos(a + 2.5) * 14, y + Math.sin(a + 2.5) * 14); g.lineTo(x + Math.cos(a - 2.5) * 14, y + Math.sin(a - 2.5) * 14); g.fill();
}
function iconCard(g, x, y, s, a, label, draw, col = CYAN) {
  if (a <= 0) return; g.save(); g.translate(x, y); g.scale(s * a, s * a); g.globalAlpha = clamp(a);
  g.fillStyle = "rgba(14,24,44,.9)"; rr(g, -110, -110, 220, 220, 30); g.fill(); g.strokeStyle = rgba(col, .6); g.lineWidth = 2.5; g.stroke();
  glow(g, 0, -10, 140, col, .12); draw(g);
  text(g, label, 0, 150, { size: 26, w: 600, track: 4 }); g.restore();
}

export const INFO = {
  chapter: {
    grade: { bloom: .9, vig: .8, con: 1.1 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt({ from: { z: 1.0 }, to: { z: 1.08 } }, p, E.io2);
      S.layer(Infinity, g => { spaceBg(g, "#020309"); starfield(g, 31, 1400, W * 1.6, H * 1.6, .7); });
      S.layer(6, g => { if (sh.style === "info") infoBg(g, t); else drawPlanet(g, S.planets, W * .5, H * 1.55, 900, { rot: 2 + t * .01, tilt: .3, sun: [-.6, .7, .3], cloudRot: t * .005 }); });
      S.screen(g => chapterCard(g, t, S.dur, sh.big, sh.sub, { accent: sh.style === "info" ? "#ff7a4a" : GOLD }));
      S.post.letterbox = 1;
    },
  },
  weightScale: {
    grade: { bloom: .6, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "ONE SIXTH GRAVITY", "WHAT YOU WEIGH");
        const pans = [[W * .3, "EARTH", 80, "#4da3ff"], [W * .7, "MOON", 13.3, "#d9d2c6"]];
        pans.forEach(([x, lab, kg, col], i) => { const k = fadeIn(t, .4 + i * .6);
          g.save(); g.globalAlpha = k;
          g.fillStyle = "#1b2740"; rr(g, x - 170, H * .78, 340, 60, 14); g.fill(); g.fillStyle = "#26355a"; rr(g, x - 150, H * .7, 300, 90, 18); g.fill();
          const v = i === 0 ? kg : lerp(80, kg, E.io3(inv(1.4, 3, t)));
          text(g, v.toFixed(i ? 1 : 0) + " kg", x, H * .745, { font: F.mono, size: 52, w: 700, col: i && t > 1.4 ? GOLD : "#fff" });
          text(g, lab, x, H * .86, { size: 28, w: 400, track: 8, col });
          const P = i === 1 ? A.hop(t, 0, 30) : A.idle(t);
          person(g, { x, y: H * .69, sc: .62, c: CREW.you, P, suit: true, slot: i, light: { a: -1.2, rim: col, rimA: .8, amt: .4 } });
          g.restore(); });
        text(g, "÷ 6", W * .5, H * .5, { size: 90, w: 700, col: GOLD, a: fadeIn(t, 1.2), glow: rgba(GOLD, .4) });
      });
    },
  },
  radiationCut: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "THE DUST IS YOUR SHIELD", "NO AIR · NO MAGNETIC FIELD");
        const gy = H * .62;
        g.fillStyle = lgrad(g, 0, gy - 200, 0, H, [[0, "#8d877e"], [.4, "#5c5852"], [1, "#2a2827"]]);
        g.beginPath(); g.moveTo(0, gy); g.bezierCurveTo(W * .3, gy - 10, W * .35, gy - 250, W * .5, gy - 250); g.bezierCurveTo(W * .65, gy - 250, W * .7, gy - 10, W, gy); g.lineTo(W, H); g.lineTo(0, H); g.fill();
        // module inside the mound, cut open
        g.fillStyle = "#e9edf2"; rr(g, W * .38, gy - 170, W * .24, 160, 80); g.fill(); g.fillStyle = "#1c2536"; rr(g, W * .395, gy - 156, W * .21, 132, 66); g.fill();
        glow(g, W * .5, gy - 90, 220, "#ffb867", .5);
        person(g, { x: W * .5, y: gy - 30, sc: .38, c: CREW.you, P: A.idle(t), slot: 1, light: { a: -1.4, rim: "#ffd9a0", rimA: .7 } });
        // the 2 m dimension
        const k = fadeIn(t, 1.2); g.strokeStyle = rgba(GOLD, k); g.lineWidth = 3; g.beginPath(); g.moveTo(W * .66, gy - 250); g.lineTo(W * .66, gy - 172); g.stroke();
        text(g, "2 m", W * .66 + 50, gy - 212, { size: 40, w: 700, col: GOLD, a: k, align: "left" });
        // radiation particles stopping in the dust
        const R = rng(8);
        for (let i = 0; i < 70; i++) { const x0 = R() * W, sp = .5 + R() * .6, ph = (t * sp + R()) % 1.6;
          const stopY = Math.abs(x0 - W * .5) < W * .17 ? gy - 260 + Math.abs(x0 - W * .5) * .1 + R() * 60 : gy - 10 + R() * 40;
          const y = lerp(-40, stopY, Math.min(1, ph)), x = x0 + ph * 120;
          const a = ph < 1 ? 1 : clamp(1.6 - ph) * 1.6;
          g.strokeStyle = `rgba(255,${120 + R() * 80},90,${a * .9})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 40, y - 60); g.lineTo(x, y); g.stroke();
          if (ph > 1) glow(g, x, y, 22, "#ff8a5a", a * .5); }
      });
    },
  },
  iceProcess: {
    grade: { bloom: .8, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t);
        if (sh.mode === "buckets") {
          head(g, t, "20 BUCKETS OF DIRT", "= 1 BUCKET OF WATER");
          for (let i = 0; i < 20; i++) { const k = pop(t, .3 + i * .08, .4); const x = 260 + (i % 10) * 120, y = H * .45 + Math.floor(i / 10) * 140;
            g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "#6b655d"; g.beginPath(); g.moveTo(-40, -40); g.lineTo(40, -40); g.lineTo(30, 40); g.lineTo(-30, 40); g.fill(); g.fillStyle = "#9a938a"; ell(g, 0, -40, 40, 10); g.fill(); g.restore(); }
          const k = pop(t, 2.4, .6); g.save(); g.translate(W * .82, H * .75); g.scale(k * 1.4, k * 1.4); g.fillStyle = "#2f8fe0"; g.beginPath(); g.moveTo(-40, -40); g.lineTo(40, -40); g.lineTo(30, 40); g.lineTo(-30, 40); g.fill(); g.fillStyle = "#8fd3ff"; ell(g, 0, -40, 40, 10); g.fill(); g.restore();
          glow(g, W * .82, H * .75, 160, "#4db8ff", .5 * k); arrow(g, W * .55, H * .75, W * .74, H * .75, sstep(2, 2.6, t));
          return;
        }
        head(g, t, "ICE  →  WATER  →  AIR", "WHAT THE BASE DOES WITH MOON DIRT");
        const steps = [["FROZEN SOIL", "#8d877e", g2 => { g2.fillStyle = "#6b655d"; rr(g2, -60, -40, 120, 80, 16); g2.fill(); for (let i = 0; i < 14; i++) { g2.fillStyle = "rgba(200,240,255,.9)"; g2.fillRect(-50 + (i * 37) % 100, -30 + (i * 23) % 60, 6, 6); } }],
          ["BAKE", "#ff8a3d", g2 => { g2.fillStyle = "#3a4356"; rr(g2, -60, -50, 120, 100, 14); g2.fill(); g2.fillStyle = "#ff8a3d"; for (let i = 0; i < 3; i++) { g2.beginPath(); g2.ellipse(-30 + i * 30, 20, 9, 20 + Math.sin(t * 8 + i) * 6, 0, 0, TAU); g2.fill(); } }],
          ["WATER", "#4db8ff", g2 => { g2.fillStyle = "#4db8ff"; g2.beginPath(); g2.moveTo(0, -60); g2.bezierCurveTo(50, 0, 40, 50, 0, 50); g2.bezierCurveTo(-40, 50, -50, 0, 0, -60); g2.fill(); g2.fillStyle = "rgba(255,255,255,.5)"; ell(g2, -14, 10, 8, 16); g2.fill(); }],
          ["OXYGEN", "#6be38a", g2 => { for (let i = 0; i < 7; i++) { const yy = 40 - ((t * 40 + i * 23) % 100); g2.strokeStyle = "#6be38a"; g2.lineWidth = 4; circle(g2, -36 + (i * 17) % 72, yy, 8 + i % 3 * 3); g2.stroke(); } text(g2, "O₂", 0, 0, { size: 46, w: 700, col: "#fff" }); }]];
        steps.forEach(([lab, col, fn], i) => { const x = 280 + i * 450, k = pop(t, .5 + i * .9, .6); iconCard(g, x, H * .55, 1, k, lab, fn, col);
          if (i < 3) arrow(g, x + 130, H * .55, x + 320, H * .55, sstep(1 + i * .9, 1.5 + i * .9, t)); });
        text(g, "ELECTRICITY SPLITS WATER INTO OXYGEN + HYDROGEN", W / 2, H * .88, { size: 26, w: 400, track: 4, a: fadeIn(t, 3.6) * .8, col: CYAN });
      });
    },
  },
  waterLoop: {
    grade: { bloom: .8, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "NOTHING IS WASTED", "THE WATER LOOP");
        const cx = W / 2, cy = H * .57, R = 260;
        g.strokeStyle = "rgba(77,184,255,.25)"; g.lineWidth = 26; circle(g, cx, cy, R); g.stroke();
        const k = E.io2(inv(.4, 3.5, t)); g.strokeStyle = "#4db8ff"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * .98 * k); g.stroke(); g.lineCap = "butt";
        for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i / 14 + t * .06) * TAU; circle(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 6); g.fillStyle = "#e8f6ff"; g.fill(); }
        const nodes = [["DRINK", -90], ["SWEAT", 0], ["URINE", 90], ["CLEAN", 180]];
        nodes.forEach(([n, ang], i) => { const a = ang * Math.PI / 180, x = cx + Math.cos(a - Math.PI / 2 + Math.PI / 2) * 0 + Math.cos(a) * (R + 150), y = cy + Math.sin(a) * (R + 110); const kk = pop(t, .5 + i * .5);
          g.save(); g.globalAlpha = clamp(kk); g.fillStyle = "rgba(14,24,44,.95)"; rr(g, x - 110, y - 36, 220, 72, 36); g.fill(); g.strokeStyle = CYAN; g.lineWidth = 2; g.stroke(); text(g, n, x, y, { size: 28, w: 600, track: 4 }); g.restore(); });
        text(g, Math.round(98 * k) + "%", cx, cy - 10, { size: 120, w: 700, col: "#fff", glow: rgba("#4db8ff", .5) });
        text(g, "RECYCLED", cx, cy + 70, { size: 26, w: 400, track: 8, col: CYAN });
      });
    },
  },
  dustMacro: {
    grade: { bloom: .5, vig: .7, con: 1.15 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("pushBig", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "MOON DUST UNDER A MICROSCOPE", "NEVER TOUCHED BY WIND OR WATER");
        const grain = (x, y, r, sharp, col, seed) => { const R = rng(seed); g.beginPath(); const n = sharp ? 9 : 24;
          for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.sin(t * .2) * .05, rr2 = r * (sharp ? (i % 2 ? .55 + R() * .3 : 1 + R() * .3) : .9 + R() * .12); const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2; i ? g.lineTo(px, py) : g.moveTo(px, py); }
          g.closePath(); g.fillStyle = lgrad(g, x - r, y - r, x + r, y + r, [[0, col], [1, "#1c1a1a"]]); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.stroke(); };
        const k1 = pop(t, .4, .7), k2 = pop(t, 1.1, .7);
        g.save(); g.globalAlpha = clamp(k1); circle(g, W * .32, H * .56, 260); g.save(); g.clip(); g.fillStyle = "#121a2a"; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 8; i++) grain(W * .32 + Math.cos(i * 2.4) * 120 * (i % 3) / 2, H * .56 + Math.sin(i * 2.4) * 110 * (i % 3) / 2, 70 - i * 4, false, "#d9b98a", i + 1); g.restore();
        g.strokeStyle = "#7d8696"; g.lineWidth = 10; circle(g, W * .32, H * .56, 260); g.stroke(); text(g, "BEACH SAND · ROUNDED", W * .32, H * .92, { size: 26, w: 600, track: 4 }); g.restore();
        g.save(); g.globalAlpha = clamp(k2); circle(g, W * .68, H * .56, 260); g.save(); g.clip(); g.fillStyle = "#121a2a"; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 8; i++) grain(W * .68 + Math.cos(i * 2.4) * 120 * (i % 3) / 2, H * .56 + Math.sin(i * 2.4) * 110 * (i % 3) / 2, 70 - i * 4, true, "#a8a39b", i + 11); g.restore();
        g.strokeStyle = RED; g.lineWidth = 10; circle(g, W * .68, H * .56, 260); g.stroke(); text(g, "MOON DUST · LIKE CRUSHED GLASS", W * .68, H * .92, { size: 26, w: 600, track: 4, col: "#ffb3a8" }); g.restore();
      });
    },
  },
  speedBars: {
    grade: { bloom: .7, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t);
        if (sh.mode === "paint") {
          head(g, t, "SIZE DOESN'T MATTER", "AT 8 KILOMETRES A SECOND");
          // a paint fleck streaking into a window, the window cracks
          const hit = 1.6, k = clamp(t / hit), x = lerp(-100, W * .6, E.in2(k)), y = lerp(H * .3, H * .55, E.in2(k));
          g.fillStyle = "#1a2a44"; rr(g, W * .45, H * .3, 520, 420, 40); g.fill(); g.strokeStyle = "#9aa3b2"; g.lineWidth = 16; g.stroke();
          g.fillStyle = "rgba(160,210,255,.12)"; rr(g, W * .45 + 20, H * .3 + 20, 480, 380, 30); g.fill();
          if (t < hit) { g.strokeStyle = "rgba(255,240,200,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 200, y - 50); g.lineTo(x, y); g.stroke(); circle(g, x, y, 4); g.fillStyle = "#fff"; g.fill(); }
          else { const c = E.out3(inv(hit, hit + .5, t)), R = rng(5); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2;
            for (let i = 0; i < 14; i++) { const a = R() * TAU, l = (40 + R() * 120) * c; g.beginPath(); g.moveTo(W * .6, H * .55); g.lineTo(W * .6 + Math.cos(a) * l, H * .55 + Math.sin(a) * l); g.stroke(); }
            g.strokeStyle = "rgba(255,255,255,.5)"; circle(g, W * .6, H * .55, 30 * c); g.stroke(); circle(g, W * .6, H * .55, 70 * c); g.stroke(); glow(g, W * .6, H * .55, 120, "#fff", (1 - c) * .8); }
          callout(g, W * .6, H * .55, W * .35, H * .78, "A FLECK OF PAINT", "SPACE SHUTTLE WINDOW", fadeIn(t, 2.2));
          return;
        }
        head(g, t, "HOW FAST?", "KILOMETRES PER SECOND");
        const rows = [["RIFLE BULLET", .9, "#cfd6df"], ["DEBRIS IN LOW ORBIT", 7.8, RED]];
        rows.forEach(([lab, v, col], i) => { const y = H * .45 + i * 200, k = E.out5(inv(.5 + i * .8, 2 + i * .8, t));
          text(g, lab, 160, y - 50, { size: 30, w: 600, align: "left", track: 3, a: fadeIn(t, .3 + i * .8) });
          g.fillStyle = "rgba(255,255,255,.06)"; rr(g, 160, y - 20, W - 520, 50, 25); g.fill();
          g.fillStyle = col; rr(g, 160, y - 20, Math.max(50, (W - 520) * v / 8 * k), 50, 25); g.fill(); glow(g, 160 + (W - 520) * v / 8 * k, y + 5, 60, col, .5 * k);
          text(g, (v * k).toFixed(1), W - 300, y + 4, { font: F.mono, size: 56, w: 700, col, align: "left" }); });
        text(g, "× 10", W * .5, H * .86, { size: 64, w: 700, col: GOLD, a: fadeIn(t, 2.8), glow: rgba(GOLD, .4) });
      });
    },
  },
  rationPlate: {
    grade: { bloom: .5, temp: .25, vig: .7 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        g.fillStyle = lgrad(g, 0, 0, 0, H, [[0, "#2b2421"], [1, "#0e0b0a"]]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W / 2, H * .3, 800, "#ffb867", .25);
        g.fillStyle = "#3b2f29"; g.fillRect(-W, H * .62, W * 3, H); g.fillStyle = "rgba(255,210,160,.08)"; g.fillRect(-W, H * .62, W * 3, 6);
        const cx = W / 2, cy = H * .7;
        g.fillStyle = "rgba(0,0,0,.4)"; ell(g, cx, cy + 22, 330, 70); g.fill(); g.fillStyle = "#cbc6bc"; ell(g, cx, cy, 320, 90); g.fill(); g.fillStyle = "#b5b0a6"; ell(g, cx, cy, 250, 66); g.fill();
        if (sh.mode === "apple") {
          const n = 8; for (let i = 0; i < n; i++) { const k = E.out3(inv(.6, 2.2, t)), a = i / n * TAU, r = 30 + 110 * k;
            g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .3); g.rotate(a); g.fillStyle = "#fff2cf"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 70, -.35, .35); g.closePath(); g.fill(); g.strokeStyle = "#c62f2a"; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 66, -.35, .35); g.stroke(); g.restore(); }
          text(g, "THE LAST APPLE ON THE MOON", W / 2, H * .18, { size: 42, w: 700, track: 6, a: fadeIn(t, .5) });
          text(g, "÷ 8", W / 2, H * .28, { size: 56, w: 700, col: GOLD, a: fadeIn(t, 1.6) });
          return;
        }
        const k = sh.mode === "small" ? 1 : E.io3(inv(.8, 3, t)), sc = lerp(1, .62, k);
        g.fillStyle = "#c9a15a"; ell(g, cx - 90 * sc, cy - 6, 80 * sc, 30 * sc); g.fill(); g.fillStyle = "#6aa84f"; ell(g, cx + 80 * sc, cy - 4, 90 * sc, 32 * sc); g.fill(); g.fillStyle = "#e0913a"; ell(g, cx, cy + 24 * sc, 60 * sc, 20 * sc); g.fill();
        if (sh.mode !== "small") {
          text(g, "CALORIES PER DAY", W / 2, H * .16, { size: 30, w: 400, track: 8, col: "rgba(255,255,255,.75)", a: fadeIn(t, .2) });
          text(g, Math.round(lerp(2000, 1500, k)).toLocaleString("en-US"), W / 2, H * .3, { font: F.mono, size: 130, w: 700, col: k > .02 ? GOLD : "#fff", glow: rgba(GOLD, .35) });
        }
      });
    },
  },
  foodTriad: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t);
        const items = [["ICE", "#bfe8ff", g2 => { g2.fillStyle = "#bfe8ff"; g2.beginPath(); g2.moveTo(0, -60); g2.lineTo(52, -20); g2.lineTo(34, 50); g2.lineTo(-34, 50); g2.lineTo(-52, -20); g2.fill(); }],
          ["WATER", "#4db8ff", g2 => { g2.fillStyle = "#4db8ff"; g2.beginPath(); g2.moveTo(0, -60); g2.bezierCurveTo(50, 0, 40, 50, 0, 50); g2.bezierCurveTo(-40, 50, -50, 0, 0, -60); g2.fill(); }],
          ["AIR", "#6be38a", g2 => { text(g2, "O₂", 0, 0, { size: 70, w: 700, col: "#6be38a" }); }],
          ["FOOD", RED, g2 => { text(g2, "?", 0, 0, { size: 110, w: 700, col: RED }); }]];
        items.forEach(([n, col, fn], i) => { const x = 300 + i * 440; iconCard(g, x, H * .5, 1, pop(t, .3 + i * .7), n, fn, col); if (i < 3) arrow(g, x + 130, H * .5, x + 310, H * .5, sstep(.8 + i * .7, 1.2 + i * .7, t), i === 2 ? RED : GOLD); });
        text(g, "FOOD HAS TO GROW", W / 2, H * .85, { size: 44, w: 700, track: 6, a: fadeIn(t, 2.8), col: "#fff" });
      });
    },
  },
  apolloPlants: {
    grade: { bloom: .6, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "2022 · SEEDS IN REAL MOON SOIL", "SOIL BROUGHT BACK BY APOLLO");
        const wells = [[W * .3, "EARTH SOIL", 1, "#5a4a3a"], [W * .7, "APOLLO SOIL", .45, "#8d877e"]];
        wells.forEach(([x, lab, gsz, soil], i) => { const k = fadeIn(t, .4 + i * .5);
          g.save(); g.globalAlpha = k; g.fillStyle = "#aab2be"; rr(g, x - 220, H * .42, 440, 330, 26); g.fill();
          for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const wx = x - 140 + c * 140, wy = H * .52 + r * 140;
            g.fillStyle = "#c9ced6"; circle(g, wx, wy, 52); g.fill(); g.fillStyle = soil; circle(g, wx, wy, 44); g.fill();
            const gr = gsz * E.out3(inv(.8, 3, t)); const col = i ? "#9fb33a" : "#4fae4a";
            for (let l = 0; l < 6; l++) { const a = l / 6 * TAU + c; g.fillStyle = l % 2 ? col : (i ? "#8a6aa0" : col); ell(g, wx + Math.cos(a) * 18 * gr, wy + Math.sin(a) * 18 * gr, 16 * gr, 8 * gr, a); g.fill(); } }
          text(g, lab, x, H * .88, { size: 28, w: 600, track: 4, col: i ? "#ffcf9a" : "#b8f0b0" }); g.restore(); });
        text(g, "SMALL · STRESSED", W * .7, H * .37, { size: 26, w: 700, track: 6, col: RED, a: fadeIn(t, 2.6) });
      });
    },
  },
  hydroponics: {
    grade: { bloom: .7, vig: .6, temp: .1 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "NO SOIL NEEDED", "ROOTS IN WATER, FED WITH RECYCLED WASTE");
        const cx = W / 2, ty = H * .55;
        g.fillStyle = "rgba(77,184,255,.25)"; rr(g, cx - 420, ty, 840, 300, 26); g.fill(); g.strokeStyle = "rgba(127,216,255,.7)"; g.lineWidth = 3; g.stroke();
        for (let i = 0; i < 40; i++) { const x = cx - 400 + (i * 97) % 800, y = ty + 280 - ((t * 30 + i * 41) % 270); g.strokeStyle = "rgba(200,240,255,.5)"; g.lineWidth = 2; circle(g, x, y, 4 + i % 4); g.stroke(); }
        g.fillStyle = "#e9edf2"; g.fillRect(cx - 440, ty - 18, 880, 26);
        const grow = E.out3(inv(.3, 3, t));
        for (let k = 0; k < 4; k++) { const x = cx - 300 + k * 200;
          g.strokeStyle = "#f3ead2"; g.lineWidth = 3; for (let r = 0; r < 7; r++) { g.beginPath(); g.moveTo(x, ty); g.bezierCurveTo(x + (r - 3) * 14, ty + 80 * grow, x + (r - 3) * 26, ty + 160 * grow, x + (r - 3) * 20 + Math.sin(t + r) * 6, ty + 240 * grow); g.stroke(); }
          for (let l = 0; l < 8; l++) { const a = -Math.PI / 2 + (l / 7 - .5) * 2.2; g.fillStyle = l % 2 ? "#5fbf5a" : "#4aa84a"; g.save(); g.translate(x, ty - 18); g.rotate(a + Math.PI / 2); ell(g, 0, -60 * grow, 22 * grow, 60 * grow); g.fill(); g.restore(); } }
        glow(g, cx, H * .2, 700, "#ff5fd2", .2);
        callout(g, cx + 300, ty + 200, cx + 520, ty + 260, "NUTRIENTS", "FROM RECYCLED WASTE", fadeIn(t, 2), CYAN);
      });
    },
  },
  bones: {
    grade: { bloom: .6, vig: .6 },
    draw(S, sh) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, sh.mode === "after" ? "AFTER FOUR YEARS" : "LOW GRAVITY THINS YOUR BONES", sh.mode === "after" ? "BONE STRENGTH" : "BONE DENSITY");
        const k = E.io3(inv(.6, 3, t)), lost = sh.mode === "after" ? .1 : .06 * k / .06 * .06;
        const draw = (x, holes, lab) => { g.save(); g.translate(x, H * .56);
          g.fillStyle = "#cfc4ab"; rr(g, -70, -230, 140, 460, 60); g.fill(); circle(g, -55, -230, 60); g.fill(); circle(g, 55, -230, 60); g.fill(); circle(g, -55, 230, 60); g.fill(); circle(g, 55, 230, 60); g.fill();
          const R = rng(4); for (let i = 0; i < 60 * holes; i++) { g.fillStyle = "rgba(60,50,40,.45)"; ell(g, (R() - .5) * 110, (R() - .5) * 420, 4 + R() * 10, 3 + R() * 8, R()); g.fill(); }
          g.restore(); text(g, lab, x, H * .95, { size: 26, w: 600, track: 4 }); };
        draw(W * .35, .2, "BEFORE"); draw(W * .65, .2 + k * 2.5, sh.mode === "after" ? "AFTER" : "MONTHS LATER");
        text(g, sh.mode === "after" ? "−10%" : "−1% A MONTH", W * .5, H * .42, { size: 64, w: 700, col: RED, a: fadeIn(t, 2), glow: rgba(RED, .4) });
      });
    },
  },
  seismo: {
    grade: { bloom: .7, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("driftR", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "THE MOON RINGS LIKE A BELL", "APOLLO SEISMOMETER");
        const x0 = 120, x1 = W - 120, y0 = H * .58, k = clamp(t / (S.dur * .9));
        g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
        const drawWave = (yy, amp0, decay, col, lab) => { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath();
          for (let x = x0; x <= lerp(x0, x1, k); x += 2) { const u = (x - x0) / (x1 - x0), env = u < .08 ? 0 : Math.exp(-(u - .08) * decay) * Math.min(1, (u - .08) * 30);
            const y = yy + Math.sin(u * 900) * amp0 * env * (.6 + .4 * noise1(u * 80)); x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
          text(g, lab, x0, yy - 120, { size: 24, w: 600, align: "left", track: 4, col }); };
        drawWave(H * .45, 90, 18, "#9fb0c8", "EARTHQUAKE · FADES FAST");
        drawWave(H * .78, 90, 1.4, GOLD, "MOONQUAKE · KEEPS RINGING");
        text(g, Math.round(k * 10) + "+ MIN", x1, H * .9, { font: F.mono, size: 44, w: 700, align: "right", col: GOLD });
      });
    },
  },
  moraleChart: {
    grade: { bloom: .6, vig: .6 },
    draw(S) {
      const { t, p } = S; S.cam = camAt("push", p);
      S.layer(2, g => {
        infoBg(g, t); head(g, t, "THE THIRD-QUARTER EFFECT", "MORALE ON LONG MISSIONS");
        const x0 = 200, x1 = W - 200, yb = H * .82, yt = H * .32, k = E.io2(inv(.4, 3.4, t));
        g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, yt); g.lineTo(x0, yb); g.lineTo(x1, yb); g.stroke();
        ["START", "HALFWAY", "3/4", "END?"].forEach((l, i) => text(g, l, lerp(x0, x1, [0, .5, .75, 1][i]), yb + 40, { size: 22, w: 600, track: 3, col: i === 3 ? RED : "rgba(255,255,255,.6)" }));
        g.strokeStyle = GOLD; g.lineWidth = 6; g.beginPath();
        for (let u = 0; u <= k; u += .005) { const m = .85 - .15 * u - .45 * Math.exp(-Math.pow((u - .72) / .1, 2)) + .02 * Math.sin(u * 60); const x = lerp(x0, x1, u), y = lerp(yb, yt, m); u ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
        if (k > .72) { const x = lerp(x0, x1, .72); g.strokeStyle = rgba(RED, .6); g.setLineDash([8, 8]); g.beginPath(); g.moveTo(x, yt); g.lineTo(x, yb); g.stroke(); g.setLineDash([]); }
        text(g, "BUT WHERE IS YOUR HALFWAY POINT?", W / 2, H * .22, { size: 30, w: 600, track: 4, col: RED, a: fadeIn(t, 3.4) });
      });
    },
  },
};
export { callout } from "./art.js";
import { callout } from "./art.js";
