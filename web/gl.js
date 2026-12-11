// WebGL: (1) cinematic post-processing of the 2D frame, (2) shaded planet renderer (Earth / Moon)
import { W, H, canvas, rng, fbm2, clamp } from "./core.js";

function mk(gl, type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + "\n" + src.slice(0, 300)); return s; }
function prog(gl, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl, gl.VERTEX_SHADER, `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = a*.5+.5; gl_Position = vec4(a,0.,1.); }`));
  gl.attachShader(p, mk(gl, gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;\n" + fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); p.u[info.name] = gl.getUniformLocation(p, info.name); }
  return p;
}
function quad(gl) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); return b; }
function tex(gl, w, h, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}
function fbo(gl, w, h) { const t = tex(gl, w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
function draw(gl, p, buf) { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); const l = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

// ------------------------------------------------------------------ post
export class Post {
  constructor(out) {
    const gl = this.gl = out.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
    this.buf = quad(gl); this.src = tex(gl);
    this.a = fbo(gl, W / 4, H / 4); this.b = fbo(gl, W / 4, H / 4); this.c = fbo(gl, W / 8, H / 8); this.d = fbo(gl, W / 8, H / 8);
    this.e = fbo(gl, W / 16, H / 16); this.f = fbo(gl, W / 16, H / 16);
    // static paper/print texture (tileable value noise, fine tooth + soft mottling), built once
    { const N = 256, im = new Uint8Array(N * N * 4), R = rng(91), lat = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < n * n; i++) a[i] = R(); return a; };
      const oct = [[8, .38, lat(8)], [32, .3, lat(32)], [128, .22, lat(128)], [256, .1, lat(256)]];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0;
        for (const [n, w, L] of oct) { const fx = x * n / N, fy = y * n / N, ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy, sx = ux * ux * (3 - 2 * ux), sy = uy * uy * (3 - 2 * uy);
          const A = L[(iy % n) * n + ix % n], B = L[(iy % n) * n + (ix + 1) % n], C = L[((iy + 1) % n) * n + ix % n], D = L[((iy + 1) % n) * n + (ix + 1) % n];
          v += w * (A + (B - A) * sx + (C - A) * sy + (A - B - C + D) * sx * sy); }
        const i = (y * N + x) * 4; im[i] = im[i + 1] = im[i + 2] = Math.round(clamp(v) * 255); im[i + 3] = 255; }
      this.paper = tex(gl, 0, 0, gl.LINEAR, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, im); }
    this.pBright = prog(gl, `in vec2 uv; out vec4 o; uniform sampler2D s; uniform float th; uniform vec2 px;
      void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ c+=texture(s,uv+vec2(i,j)*px).rgb; } c/=9.;
        float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(th,th+.25,l),1.); }`);
    this.pBlur = prog(gl, `in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec2 d;
      void main(){ vec3 c=texture(s,uv).rgb*.227; c+=(texture(s,uv+d*1.385).rgb+texture(s,uv-d*1.385).rgb)*.316; c+=(texture(s,uv+d*3.23).rgb+texture(s,uv-d*3.23).rgb)*.070; o=vec4(c,1.); }`);
    this.pFinal = prog(gl, `in vec2 uv; out vec4 o; uniform sampler2D s, b1, b2, b3, pap; uniform float halo, leak, t, bloom, ca, vig, grain, expo, con, sat, fade, flash, temp, tint, paper, split;
      uniform vec3 lift, gain, shTone, hiTone; uniform vec2 res, poff;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      // filmic shoulder: linear below k, exponential roll-off to 1 above (no hard clip, highlights keep their hue)
      vec3 shoulder(vec3 x){ const float k = .76; vec3 y = k + (1.-k)*(1.-exp(-(max(x, k)-k)/(1.-k))); return mix(x, y, step(k, x)); }
      vec3 toe(vec3 x){ const float t0 = .035; vec3 y = t0*exp((min(x, t0)-t0)/t0); return mix(y, x, step(t0, x)); }
      void main(){
        vec2 q = uv; vec2 dc = q-.5; float r2 = dot(dc,dc);
        // lateral CA: barely-there at the default (about 1.5 px in the corners), the glitch transition pushes ca far past .5
        vec2 off = dc*r2*(min(ca,.5)*.016 + max(ca-.5,0.)*.045);
        vec3 c = vec3(texture(s,q-off).r, texture(s,q).g, texture(s,q+off).b);
        vec3 B2 = texture(b2,q).rgb, B3 = texture(b3,q).rgb;
        vec3 bl = texture(b1,q).rgb*.5 + B2*.68 + B3*.42;
        c += bl*bloom; c += (B2*.6+B3*.5)*vec3(.35,.08,.02)*halo;
        c *= expo;
        c *= vec3(1.+temp*.08+tint*.02, 1.-tint*.04, 1.-temp*.10+tint*.02);
        c = c*gain + lift*(1.-c);
        float L = dot(c, vec3(.2126,.7152,.0722));
        c = mix(vec3(L), c, sat);
        // split toning: cool shadows, warm highlights (per-scene colours), weighted by luminance
        c += split*(shTone*(1.-smoothstep(.0,.5,L))*smoothstep(.0,.16,L) + hiTone*smoothstep(.45,1.,L));
        c = (c-.5)*con+.5;
        c = toe(max(c, vec3(-.2)));
        c = shoulder(c);
        // print texture: fine paper tooth + soft mottling, strongest in the midtones, breaks up flat vector fills
        float pp = texture(pap, (q*res + poff)/256.).r*.65 + texture(pap, (q*res + poff)/1024. + .37).r*.35;
        float Lm = dot(c, vec3(.2126,.7152,.0722));
        c *= 1. + (pp-.5)*paper*(.35 + 2.6*Lm*(1.-Lm));
        c *= mix(1., smoothstep(.95, .2, sqrt(r2)*1.25), vig);
        // film grain: triangular-distributed, luminance-weighted, faint chroma
        vec2 gp = q*res + fract(t*7.13)*100.;
        float n = (h(gp) + h(gp + 17.31) - 1.)*.75; vec3 nc = vec3(n) + (vec3(h(gp+3.1), h(gp+5.7), h(gp+8.3)) - .5)*.18;
        c += nc*grain*(1.15-Lm*.75);
        c = mix(c, vec3(1.), flash);
        c += vec3(1.,.55,.25)*leak*smoothstep(.9,.0,length((q-vec2(.02,.9))*vec2(1.,1.6)))*(.6+.4*sin(t*.7));
        c *= 1.-fade;
        o = vec4(clamp(c,0.,1.),1.);
      }`);
  }
  run(srcCanvas, P, t) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
    const pass = (p, target, uni) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : W, target ? target.h : H); gl.useProgram(p); uni(p); draw(gl, p, this.buf); };
    const bindT = (p, name, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[name], unit); };
    pass(this.pBright, this.a, p => { bindT(p, "s", 0, this.src); gl.uniform1f(p.u.th, P.th ?? .74); gl.uniform2f(p.u.px, 1 / W, 1 / H); });
    for (let i = 0; i < 2; i++) {
      pass(this.pBlur, this.b, p => { bindT(p, "s", 0, this.a.t); gl.uniform2f(p.u.d, 1.5 / this.a.w, 0); });
      pass(this.pBlur, this.a, p => { bindT(p, "s", 0, this.b.t); gl.uniform2f(p.u.d, 0, 1.5 / this.a.h); });
    }
    pass(this.pBlur, this.c, p => { bindT(p, "s", 0, this.a.t); gl.uniform2f(p.u.d, 1.5 / this.c.w, 0); });
    for (let i = 0; i < 2; i++) {
      pass(this.pBlur, this.d, p => { bindT(p, "s", 0, this.c.t); gl.uniform2f(p.u.d, 0, 2 / this.c.h); });
      pass(this.pBlur, this.c, p => { bindT(p, "s", 0, this.d.t); gl.uniform2f(p.u.d, 2 / this.c.w, 0); });
    }
    // third, widest bloom level (1/16 res): soft atmospheric glow around bright sources
    pass(this.pBlur, this.e, p => { bindT(p, "s", 0, this.c.t); gl.uniform2f(p.u.d, 1.5 / this.e.w, 0); });
    for (let i = 0; i < 2; i++) {
      pass(this.pBlur, this.f, p => { bindT(p, "s", 0, this.e.t); gl.uniform2f(p.u.d, 0, 2 / this.e.h); });
      pass(this.pBlur, this.e, p => { bindT(p, "s", 0, this.f.t); gl.uniform2f(p.u.d, 2 / this.e.w, 0); });
    }
    pass(this.pFinal, null, p => {
      bindT(p, "s", 0, this.src); bindT(p, "b1", 1, this.a.t); bindT(p, "b2", 2, this.c.t); bindT(p, "b3", 3, this.e.t); bindT(p, "pap", 4, this.paper);
      const f = (n, v) => gl.uniform1f(p.u[n], v);
      f("t", t); f("halo", P.halo ?? .5); f("leak", P.leak ?? 0); f("bloom", P.bloom ?? .55); f("ca", P.ca ?? .22); f("vig", P.vig ?? .55); f("grain", P.grain ?? .05);
      f("expo", P.expo ?? 1); f("con", P.con ?? 1.06); f("sat", P.sat ?? 1.05); f("fade", P.fade ?? 0); f("flash", P.flash ?? 0);
      f("temp", P.temp ?? 0); f("tint", P.tint ?? 0);
      gl.uniform3fv(p.u.lift, P.lift ?? [0.01, 0.012, 0.025]); gl.uniform3fv(p.u.gain, P.gain ?? [1, 1, 1]); gl.uniform2f(p.u.res, W, H);
      f("paper", P.paper ?? .05); f("split", P.split ?? 1);
      gl.uniform3fv(p.u.shTone, P.shTone ?? [-.012, .004, .022]); gl.uniform3fv(p.u.hiTone, P.hiTone ?? [.02, .008, -.016]);
      const po = P.poff ?? 0; gl.uniform2f(p.u.poff, (po * 97.3) % 256, (po * 41.7) % 256);
    });
  }
}

// ------------------------------------------------------------------ planet renderer
const PS = 1024;  // planet canvas size
// noise that wraps horizontally (period w) so the texture has no seam
const wrapN = (x, y, w, sx, sy, oct) => { const k = x / w; return fbm2(x / sx, y / sy, oct) * (1 - k) + fbm2((x - w) / sx, y / sy, oct) * k; };
export class Planets {
  constructor(land) {
    this.cv = canvas(PS, PS);
    const gl = this.gl = this.cv.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: true, alpha: true });
    this.buf = quad(gl);
    this.p = prog(gl, `in vec2 uv; out vec4 o; uniform sampler2D day, night, cloud; uniform vec3 sun; uniform float rot, tilt, R, clouds, lights, atmo, moon, eclipse, cloudRot, spec;
      uniform vec3 atmoCol;
      mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
      mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
      vec2 eq(vec3 n, float r){ n = ry(r)*n; return vec2(atan(n.x, n.z)/6.2831853+.5, .5-asin(clamp(n.y,-1.,1.))/3.14159265); }
      void main(){
        vec2 p = (uv-.5)*2./R; float r = length(p);
        vec3 L = normalize(sun);
        vec4 col = vec4(0.);
        if (r < 1.) {
          vec3 n = vec3(p, sqrt(1.-r*r));
          vec3 m = rx(tilt)*n;
          vec2 q = eq(m, rot);
          vec3 d = texture(day, q).rgb;
          float dl = dot(n, L);
          float lit = smoothstep(-.06, .18, dl);
          if (moon > .5) {
            float sh = clamp(dl*1.1+.05, 0., 1.);
            vec3 c = d*(.03 + 1.15*pow(sh,.8));
            c += d*.05*(1.-lit);
            col = vec4(c, 1.);
          } else {
            float cl = texture(cloud, eq(m, rot+cloudRot)).r*clouds;
            float cls = texture(cloud, eq(m, rot+cloudRot) + L.xy*.004).r*clouds;
            float water = step(.5, texture(night, q).g);
            vec3 c = d*(.04+1.05*lit);
            c *= 1.-cls*.35*lit;
            vec3 h = normalize(L+vec3(0.,0.,1.));
            c += water*pow(max(dot(n,h),0.), 60.)*spec*vec3(1.,.95,.85)*lit;
            c = mix(c, vec3(1.)*(.05+1.1*lit), cl*.88);
            float nl = texture(night, q).r*(1.-lit)*lights*(1.-cl*.7);
            c += vec3(1.,.72,.38)*nl*1.6;
            float rim = pow(1.-n.z, 2.5);
            c = mix(c, atmoCol*(.15+lit*1.2), rim*.55*atmo);
            c *= 1.-eclipse*.97;
            col = vec4(c, 1.);
          }
        }
        if (moon < .5) {
          float h = (r-1.);
          float g = r < 1. ? 0. : exp(-h*h*1100.)*.9 + exp(-h*38.)*.35;
          vec2 pd = p/max(r,1e-4);
          float f = dot(normalize(vec3(pd, .0)), L)*.5+.5;
          float sunside = smoothstep(.15, 1., f + .25);
          vec3 ac = atmoCol*sunside*atmo;
          vec3 ring = vec3(1.,.26,.08)*eclipse*(exp(-h*h*2500.)*1.6+exp(-h*40.)*.5)*step(1.,r);
          vec3 a = ac*g + ring;
          float al = clamp(max(a.r, max(a.g,a.b)), 0., 1.);
          if (r >= 1.) col = vec4(a, al);
          else col.rgb += atmoCol*.0;
        }
        o = vec4(col.rgb*col.a, col.a);
      }`);
    this.texDay = tex(gl, 0, 0, gl.LINEAR, gl.REPEAT); this.texNight = tex(gl, 0, 0, gl.LINEAR, gl.REPEAT); this.texCloud = tex(gl, 0, 0, gl.LINEAR, gl.REPEAT);
    this.moonTex = tex(gl, 0, 0, gl.LINEAR, gl.REPEAT);
    this.build(land);
  }
  upload(t, c) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap?.(gl.TEXTURE_2D); }
  build(land) {
    const TW = 2048, TH = 1024;
    // land mask from Natural Earth polygons (equirectangular)
    const mk = canvas(TW, TH), g = mk.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, TW, TH); g.fillStyle = "#fff";
    for (const f of land.features) {
      const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const pg of polys) { g.beginPath(); for (const ring of pg) { ring.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * TW, y = (90 - la) / 180 * TH; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); } g.fill("evenodd"); }
    }
    const mask = g.getImageData(0, 0, TW, TH).data;
    const bl = canvas(TW, TH), bg = bl.getContext("2d"); bg.filter = "blur(10px)"; bg.drawImage(mk, 0, 0); const coast = bg.getImageData(0, 0, TW, TH).data;
    const day = canvas(TW, TH), dg = day.getContext("2d"), di = dg.createImageData(TW, TH), D = di.data;
    const nt = canvas(TW, TH), ng = nt.getContext("2d"), ni = ng.createImageData(TW, TH), N = ni.data;
    const R = rng(7);
    for (let y = 0; y < TH; y++) {
      const lat = 90 - y / TH * 180, al = Math.abs(lat);
      for (let x = 0; x < TW; x++) {
        const i = (y * TW + x) * 4, isLand = mask[i] > 127, cs = coast[i] / 255;
        const n = wrapN(x, y, TW, 90, 90, 4), n2 = wrapN(x, y, TW, 25, 25, 3);
        let r, gg, b;
        if (isLand) {
          const desert = clamp(1 - Math.abs(al - 24) / 13 + n * .6) * (lat > -40 ? 1 : .5);
          const ice = clamp((al - 62) / 6 + n * .5);
          r = 52 + 60 * desert + n2 * 14; gg = 92 + 40 * desert + n2 * 16 - 10 * (1 - desert) * clamp((30 - al) / 30); b = 46 + 30 * desert + n2 * 8;
          if (al < 18) { r -= 12; gg += 4; b -= 6; }
          r = r + (235 - r) * ice; gg = gg + (240 - gg) * ice; b = b + (246 - b) * ice;
          // city lights: noisy, denser near coasts and mid latitudes
          const pop = clamp((cs - .25) * 1.5 + .2) * clamp(1 - Math.abs(al - 35) / 35) * (1 - ice);
          const sp = R(), pc = pop * pop; N[i] = sp < pc * .10 ? 150 + R() * 105 : (sp < pc * .22 ? 40 + R() * 40 : 0);
          N[i + 1] = 0;
        } else {
          const ice = clamp((al - 70) / 5 + n * .4);
          r = 8 + 20 * cs + n * 4; gg = 30 + 45 * cs + n * 6; b = 78 + 60 * cs + n * 8;
          r = r + (225 - r) * ice; gg = gg + (232 - gg) * ice; b = b + (240 - b) * ice;
          N[i] = 0; N[i + 1] = ice > .5 ? 0 : 255;
        }
        D[i] = r; D[i + 1] = gg; D[i + 2] = b; D[i + 3] = 255; N[i + 2] = 0; N[i + 3] = 255;
      }
    }
    dg.putImageData(di, 0, 0); ng.putImageData(ni, 0, 0);
    // clouds: stretched fbm
    const CW = 1024, CH = 512, cl = canvas(CW, CH), cg = cl.getContext("2d"), ci = cg.createImageData(CW, CH), C = ci.data;
    for (let y = 0; y < CH; y++) { const lat = 90 - y / CH * 180, band = .55 + .45 * Math.cos(lat / 90 * Math.PI * 2.6); for (let x = 0; x < CW; x++) {
      const v = wrapN(x, y, CW, 60, 26, 5) * .9 + wrapN(x, y, CW, 14, 9, 3) * .35; const k = clamp((v + .08 - (1 - band) * .35) * 2.4) ** 1.3;
      const i = (y * CW + x) * 4; C[i] = C[i + 1] = C[i + 2] = 255 * k; C[i + 3] = 255; } }
    cg.putImageData(ci, 0, 0);
    // moon: grey highlands, dark maria, soft crater bowls (seamless)
    const MW = TW / 2, MH = TH / 2, mm = canvas(MW, MH), mg = mm.getContext("2d"), mi = mg.createImageData(MW, MH), M = mi.data;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const mar = clamp(wrapN(x, y, MW, 130, 90, 4) * 2.4 - .05), d = wrapN(x, y, MW, 9, 9, 3) * 10 + wrapN(x, y, MW, 40, 40, 2) * 12;
      const v = 168 - mar * 70 + d; const i = (y * MW + x) * 4; M[i] = v * 1.0; M[i + 1] = v * .985; M[i + 2] = v * .96; M[i + 3] = 255;
    }
    mg.putImageData(mi, 0, 0);
    const cr = canvas(MW, MH), cg2 = cr.getContext("2d"), RC = rng(3);
    const crater = (x, y, r) => { for (const ox of [-MW, 0, MW]) { const X = x + ox, sq = 1 / Math.max(.25, Math.cos((y / MH - .5) * Math.PI));
      cg2.save(); cg2.translate(X, y); cg2.scale(sq, 1);
      let gr = cg2.createRadialGradient(0, 0, r * .2, 0, 0, r); gr.addColorStop(0, "rgba(40,38,36,.22)"); gr.addColorStop(.7, "rgba(60,58,55,.10)"); gr.addColorStop(.88, "rgba(235,230,220,.13)"); gr.addColorStop(1, "rgba(235,230,220,0)");
      cg2.fillStyle = gr; cg2.beginPath(); cg2.arc(0, 0, r, 0, Math.PI * 2); cg2.fill();
      if (r > 14 && RC() < .25) { cg2.strokeStyle = "rgba(240,236,228,.06)"; cg2.lineWidth = 1.5; for (let k = 0; k < 18; k++) { const a = RC() * 6.28, l = r * (2 + RC() * 4); cg2.beginPath(); cg2.moveTo(Math.cos(a) * r, Math.sin(a) * r); cg2.lineTo(Math.cos(a) * l, Math.sin(a) * l); cg2.stroke(); } }
      cg2.restore(); } };
    for (let k = 0; k < 900; k++) { const r = Math.pow(RC(), 4) * 30 + 1.5; crater(RC() * MW, MH * .1 + RC() * MH * .8, r); }
    mg.filter = "blur(1px)"; mg.drawImage(cr, 0, 0); mg.filter = "none";
    this.upload(this.texDay, day); this.upload(this.texNight, nt); this.upload(this.texCloud, cl); this.upload(this.moonTex, mm);
  }
  // returns a canvas (PS x PS) with the planet drawn to fit radius R (fraction of half-size)
  render(o) {
    const gl = this.gl, p = this.p;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, PS, PS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p);
    const t = (n, u, tx) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(p.u[n], u); };
    const moon = o.moon ? 1 : 0;
    t("day", 0, moon ? this.moonTex : this.texDay); t("night", 1, this.texNight); t("cloud", 2, this.texCloud);
    const s = o.sun || [-.6, .3, .7]; gl.uniform3f(p.u.sun, s[0], s[1], s[2]);
    const f = (n, v) => gl.uniform1f(p.u[n], v);
    f("rot", o.rot ?? 0); f("tilt", o.tilt ?? .3); f("R", o.R ?? .86); f("clouds", o.clouds ?? 1); f("lights", o.lights ?? 1); f("atmo", o.atmo ?? 1);
    f("moon", moon); f("eclipse", o.eclipse ?? 0); f("cloudRot", o.cloudRot ?? 0); f("spec", o.spec ?? .5);
    const a = o.atmoCol || [.35, .62, 1]; gl.uniform3f(p.u.atmoCol, a[0], a[1], a[2]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw(gl, p, this.buf);
    return this.cv;
  }
}
// draw a planet into a 2D context centred at x,y with disc radius r
export function drawPlanet(g, planets, x, y, r, o = {}) {
  const R = o.R ?? .86; const cv = planets.render(Object.assign({}, o, { R }));
  const s = r / (R * PS / 2) * PS; g.drawImage(cv, x - s / 2, y - s / 2, s, s);
}
