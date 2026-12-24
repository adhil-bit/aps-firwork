/* APS Fireworks — small raw WebGL1 engine.
   One canvas, several "regions" (DOM elements) each drawn with its own scene through
   gl.viewport + gl.scissor. Mesh pass (lit / toon / paper), glow sprites, and a
   closed-form point-sprite fireworks pass. No libraries. */
(function () {
  'use strict';
  var APS = window.APS = window.APS || {};

  /* ---------------------------------------------------------------- math */
  function mIdent() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function mMul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function mT(x, y, z) { var m = mIdent(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function mS(x, y, z) { var m = mIdent(); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; }
  function mRX(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function mRY(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function mRZ(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function mPersp(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  }
  function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vNorm(a) { var l = Math.sqrt(vDot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mLook(e, c, u) {
    var z = vNorm(vSub(e, c)), x = vNorm(vCross(u, z)), y = vCross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -vDot(x, e), -vDot(y, e), -vDot(z, e), 1]);
  }
  function mApply(m, p) {
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
  }
  var HEXC = {};
  function hex(h) {
    if (typeof h !== 'string') return h;
    var c = HEXC[h]; if (c) return c;
    var s = h.replace('#', ''); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    c = [parseInt(s.substr(0, 2), 16) / 255, parseInt(s.substr(2, 2), 16) / 255, parseInt(s.substr(4, 2), 16) / 255];
    HEXC[h] = c; return c;
  }
  /* small deterministic random */
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  APS.M = { ident: mIdent, mul: mMul, T: mT, S: mS, RX: mRX, RY: mRY, RZ: mRZ, apply: mApply };
  APS.hex = hex; APS.rng = rng;

  /* ------------------------------------------------------------ geometry */
  /* Geo collects triangles: 10 floats per vertex (pos3, normal3, colour3, emissive1)
     and glow sprites: 8 floats (pos3, colour3, size, phase). */
  function Geo() { this.d = []; this.g = []; this.m = mIdent(); this.st = []; this.c = [1, 1, 1]; this.e = 0; this.nm = null; }
  var P = Geo.prototype;
  P.col = function (h) { this.c = hex(h); return this; };
  P.emi = function (e) { this.e = e; return this; };
  P.push = function () { this.st.push(this.m); return this; };
  P.pop = function () { this.m = this.st.pop(); this.nm = null; return this; };
  P.mulM = function (b) { this.m = mMul(this.m, b); this.nm = null; return this; };
  P.T = function (x, y, z) { return this.mulM(mT(x, y, z)); };
  P.S = function (x, y, z) { return this.mulM(mS(x, y, z)); };
  P.RX = function (a) { return this.mulM(mRX(a)); };
  P.RY = function (a) { return this.mulM(mRY(a)); };
  P.RZ = function (a) { return this.mulM(mRZ(a)); };
  P._nm = function () {
    var m = this.m;
    this.nm = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8],
      m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9],
      m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]];
  };
  P.v = function (p, n) {
    var m = this.m; if (!this.nm) this._nm(); var k = this.nm;
    /* k holds the cofactor matrix column by column; normal' = cof(A) * n */
    var nx = k[0] * n[0] + k[3] * n[1] + k[6] * n[2], ny = k[1] * n[0] + k[4] * n[1] + k[7] * n[2], nz = k[2] * n[0] + k[5] * n[1] + k[8] * n[2];
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    this.d.push(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      nx / l, ny / l, nz / l, this.c[0], this.c[1], this.c[2], this.e);
  };
  P.tri = function (a, b, c, na, nb, nc) {
    if (!na) { na = vCross(vSub(b, a), vSub(c, a)); if (vDot(na, na) < 1e-14) return this; nb = nc = na; }
    this.v(a, na); this.v(b, nb); this.v(c, nc); return this;
  };
  P.quad = function (a, b, c, d, na, nb, nc, nd) {
    if (na) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); } else { this.tri(a, b, c); this.tri(a, c, d); }
    return this;
  };
  /* box centred on the origin */
  P.box = function (w, h, d) {
    var x = w / 2, y = h / 2, z = d / 2;
    this.quad([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
    this.quad([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);
    this.quad([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);
    this.quad([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);
    this.quad([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);
    this.quad([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);
    return this;
  };
  /* box sitting on y = 0 */
  P.boxB = function (w, h, d) { this.push().T(0, h / 2, 0).box(w, h, d).pop(); return this; };
  /* lathe: profile [[r,y],...] listed bottom to top along the outside, revolved round Y */
  P.lathe = function (pr, seg, smooth, arc) {
    seg = seg || 16; arc = arc || Math.PI * 2;
    var i, j, n2 = [], vn = [];
    for (j = 0; j < pr.length - 1; j++) {
      var dr = pr[j + 1][0] - pr[j][0], dy = pr[j + 1][1] - pr[j][1], l = Math.sqrt(dr * dr + dy * dy) || 1;
      n2.push([dy / l, -dr / l]);
    }
    if (smooth) for (j = 0; j < pr.length; j++) {
      var a = n2[Math.max(j - 1, 0)], b = n2[Math.min(j, n2.length - 1)], sx = a[0] + b[0], sy = a[1] + b[1], sl = Math.sqrt(sx * sx + sy * sy) || 1;
      vn.push([sx / sl, sy / sl]);
    }
    for (i = 0; i < seg; i++) {
      var a0 = i / seg * arc, a1 = (i + 1) / seg * arc, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      for (j = 0; j < pr.length - 1; j++) {
        var p0 = pr[j], p1 = pr[j + 1], na = smooth ? vn[j] : n2[j], nb = smooth ? vn[j + 1] : n2[j];
        var A = [p0[0] * c0, p0[1], p0[0] * s0], B = [p0[0] * c1, p0[1], p0[0] * s1], C = [p1[0] * c1, p1[1], p1[0] * s1], D = [p1[0] * c0, p1[1], p1[0] * s0];
        var nA = [na[0] * c0, na[1], na[0] * s0], nB = [na[0] * c1, na[1], na[0] * s1], nC = [nb[0] * c1, nb[1], nb[0] * s1], nD = [nb[0] * c0, nb[1], nb[0] * s0];
        if (p1[0] > 1e-6) this.tri(A, D, C, nA, nD, nC);
        if (p0[0] > 1e-6) this.tri(A, C, B, nA, nC, nB);
      }
    }
    return this;
  };
  P.cyl = function (r1, r2, h, seg) { return this.lathe([[0, 0], [r1, 0], [r2, h], [0, h]], seg || 16); };
  P.cone = function (r, h, seg) { return this.lathe([[0, 0], [r, 0], [0, h]], seg || 16); };
  P.sphere = function (r, seg) {
    seg = seg || 12; var pr = [], n = Math.max(4, seg >> 1);
    for (var i = 0; i <= n; i++) { var a = -Math.PI / 2 + Math.PI * i / n; pr.push([Math.cos(a) * r, Math.sin(a) * r]); }
    pr[0][0] = 0; pr[n][0] = 0;
    return this.lathe(pr, seg, true);
  };
  P.torus = function (R, r, sR, sr) {
    var pr = []; sr = sr || 8;
    for (var i = 0; i <= sr; i++) { var a = -Math.PI / 2 + Math.PI * 2 * i / sr; pr.push([R + Math.cos(a) * r, Math.sin(a) * r]); }
    return this.lathe(pr, sR || 24, true);
  };
  P.disc = function (r, seg) { return this.lathe([[r, 0], [0, 0]], seg || 24); };
  P.ring = function (r0, r1, seg) { return this.lathe([[r1, 0], [r0, 0]], seg || 32); };
  /* tube swept along a 3D path */
  P.tube = function (path, r, seg, rEnd) {
    seg = seg || 6; var rings = [], i, k, n = path.length;
    for (i = 0; i < n; i++) {
      var t = vNorm(vSub(path[Math.min(i + 1, n - 1)], path[Math.max(i - 1, 0)]));
      var ref = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      var nn = vNorm(vCross(t, ref)), bb = vCross(t, nn), ring = [];
      var rr = rEnd === undefined ? r : r + (rEnd - r) * i / (n - 1);
      for (k = 0; k <= seg; k++) {
        var a = k / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        var d = [nn[0] * ca + bb[0] * sa, nn[1] * ca + bb[1] * sa, nn[2] * ca + bb[2] * sa];
        ring.push([[path[i][0] + d[0] * rr, path[i][1] + d[1] * rr, path[i][2] + d[2] * rr], d]);
      }
      rings.push(ring);
    }
    for (i = 0; i < n - 1; i++) for (k = 0; k < seg; k++) {
      var A = rings[i][k], B = rings[i][k + 1], C = rings[i + 1][k + 1], D = rings[i + 1][k];
      this.quad(A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1]);
    }
    return this;
  };
  /* extruded stroke in the XY plane (used for lettering and trims) */
  P.ribbon = function (pts, w, depth, closed) {
    var n = pts.length, L = [], R = [], i, z = depth / 2; w = w / 2;
    for (i = 0; i < n; i++) {
      var a = pts[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)], b = pts[i], c = pts[closed ? (i + 1) % n : Math.min(i + 1, n - 1)];
      var t1 = [b[0] - a[0], b[1] - a[1]], t2 = [c[0] - b[0], c[1] - b[1]];
      var l1 = Math.sqrt(t1[0] * t1[0] + t1[1] * t1[1]), l2 = Math.sqrt(t2[0] * t2[0] + t2[1] * t2[1]);
      if (l1 < 1e-9) { t1 = t2; l1 = l2; } if (l2 < 1e-9) { t2 = t1; l2 = l1; }
      var n1 = [-t1[1] / l1, t1[0] / l1], n2 = [-t2[1] / l2, t2[0] / l2];
      var mx = n1[0] + n2[0], my = n1[1] + n2[1], ml = Math.sqrt(mx * mx + my * my) || 1; mx /= ml; my /= ml;
      var k = w / Math.max(0.35, mx * n1[0] + my * n1[1]);
      L.push([b[0] + mx * k, b[1] + my * k]); R.push([b[0] - mx * k, b[1] - my * k]);
    }
    var m = closed ? n : n - 1;
    for (i = 0; i < m; i++) {
      var j = (i + 1) % n, l0 = L[i], l1p = L[j], r0 = R[i], r1 = R[j];
      this.quad([r0[0], r0[1], z], [r1[0], r1[1], z], [l1p[0], l1p[1], z], [l0[0], l0[1], z]);
      this.quad([l0[0], l0[1], -z], [l1p[0], l1p[1], -z], [r1[0], r1[1], -z], [r0[0], r0[1], -z]);
      this.quad([l0[0], l0[1], z], [l1p[0], l1p[1], z], [l1p[0], l1p[1], -z], [l0[0], l0[1], -z]);
      this.quad([r0[0], r0[1], -z], [r1[0], r1[1], -z], [r1[0], r1[1], z], [r0[0], r0[1], z]);
    }
    if (!closed) {
      var e = n - 1;
      this.quad([L[0][0], L[0][1], z], [L[0][0], L[0][1], -z], [R[0][0], R[0][1], -z], [R[0][0], R[0][1], z]);
      this.quad([R[e][0], R[e][1], z], [R[e][0], R[e][1], -z], [L[e][0], L[e][1], -z], [L[e][0], L[e][1], z]);
    }
    return this;
  };
  /* extruded star-convex polygon (counter-clockwise points) in the XY plane */
  P.fan = function (pts, depth, cx, cy) {
    var z = depth / 2, n = pts.length; cx = cx || 0; cy = cy || 0;
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      this.tri([cx, cy, z], [a[0], a[1], z], [b[0], b[1], z]);
      this.tri([cx, cy, -z], [b[0], b[1], -z], [a[0], a[1], -z]);
      if (depth > 0.0001) this.quad([a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
    }
    return this;
  };
  P.star = function (n, r1, r2, depth) {
    var pts = []; for (var i = 0; i < n * 2; i++) { var a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return this.fan(pts, depth);
  };
  /* skyline / hill profile: top line left to right, filled down to baseY */
  P.profile = function (pts, baseY, depth) {
    var z = depth / 2;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      this.quad([a[0], baseY, z], [b[0], baseY, z], [b[0], b[1], z], [a[0], a[1], z]);
      this.quad([b[0], baseY, -z], [a[0], baseY, -z], [a[0], a[1], -z], [b[0], b[1], -z]);
      this.quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], -z], [a[0], a[1], -z]);
    }
    return this;
  };
  P.glow = function (x, y, z, h, size, phase) {
    var p = mApply(this.m, [x, y, z]), c = hex(h);
    this.g.push(p[0], p[1], p[2], c[0], c[1], c[2], size, phase === undefined ? (x * 7.3 + y * 3.1 + z * 5.7) : phase);
    return this;
  };
  APS.Geo = Geo;

  /* ------------------------------------------------------- firework kinds */
  var FXD = { kind: 0, n: 260, uLife: 1.8, uSpd: 9, uJit: 0.15, uDrag: 1.7, uGrav: 1.2, uSize: 0.2, uDt: 0.03, uTrails: 4, uRing: 0, uSpread: 1, uSpin: 0, uRad: 0, uJets: 1, uFlick: 0, uHot: 1, uLifeJit: 0.3, uTan: 0, axis: [0, 1, 0], line: [0, 0, 0], rise: 1.1, light: 1 };
  function fx(o) { var r = {}, k; for (k in FXD) r[k] = FXD[k]; for (k in o) r[k] = o[k]; return r; }
  var FX = APS.FX = {
    peony: fx({}),
    chrys: fx({ n: 340, uTrails: 11, uDt: 0.035, uSpd: 10, uJit: 0.08, uDrag: 1.5, uGrav: 1.1, uLife: 2.3, uSize: 0.15, uFlick: 0.6 }),
    willow: fx({ n: 230, uTrails: 12, uDt: 0.045, uSpd: 7.5, uJit: 0.35, uDrag: 1.15, uGrav: 2.8, uLife: 3.6, uSize: 0.14, uLifeJit: 0.2 }),
    palm: fx({ n: 20, uTrails: 12, uDt: 0.022, uSpd: 11, uJit: 0.2, uDrag: 1.5, uGrav: 2.4, uLife: 2.4, uSize: 0.4, uSpread: 0.72 }),
    ring: fx({ n: 120, uTrails: 3, uSpd: 8.5, uJit: 0, uDrag: 1.7, uGrav: 0.8, uLife: 1.7, uSize: 0.2, uRing: 1 }),
    crackle: fx({ n: 280, uTrails: 1, uSpd: 8, uJit: 0.6, uDrag: 2.3, uGrav: 1, uLife: 1.6, uSize: 0.2, uFlick: 1 }),
    confetti: fx({ n: 150, uTrails: 2, uDt: 0.05, uSpd: 9, uJit: 0.5, uDrag: 2.0, uGrav: 1.6, uLife: 2.4, uSize: 0.34, uHot: 0, uLifeJit: 0.15 }),
    fountain: fx({ kind: 1, n: 520, uTrails: 5, uSpd: 7, uJit: 0.4, uDrag: 0.9, uGrav: 7, uLife: 1.3, uSize: 0.1, uSpread: 0.28, rise: 0, light: 0.5 }),
    spinner: fx({ kind: 1, n: 1300, uTrails: 6, uDt: 0.02, uSpd: 7, uJit: 0.35, uDrag: 1.6, uGrav: 1.5, uLife: 1.5, uSize: 0.1, uSpread: 0.18, uTan: 1, uSpin: 9, uRad: 0.9, uJets: 2, axis: [0, 0.25, 0], rise: 0, light: 0.5 }),
    sparkle: fx({ kind: 1, n: 170, uTrails: 3, uDt: 0.012, uSpd: 2.2, uJit: 0.7, uDrag: 3, uGrav: 1, uLife: 0.35, uSize: 0.06, uSpread: 6, rise: 0, light: 0.25 }),
    pops: fx({ kind: 1, n: 240, uTrails: 2, uDt: 0.01, uSpd: 2.6, uJit: 0.7, uDrag: 4, uGrav: 1, uLife: 0.3, uSize: 0.08, uSpread: 6, rise: 0, light: 0.3 }),
    rocket: fx({ kind: 2, n: 36, uTrails: 8, uDt: 0.02, uSize: 0.12 })
  };

  /* --------------------------------------------------------------- shaders */
  var HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var SAT = 'vec3 sat(vec3 c,float s){float l=dot(c,vec3(.299,.587,.114));return mix(vec3(l),c,s);}\n';
  var H21 = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n';

  var SKY_VS = 'attribute vec2 aP;varying vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,0.,1.);}';
  var SKY_FS = HP + SAT + H21 +
    'varying vec2 vP;uniform vec3 uTop,uMid,uBot,uG1,uG2,uGM,uRayA,uRayB,uGlowC;uniform vec4 uGlow,uRay;' +
    'uniform float uHor,uMidP,uGMP,uStars,uT,uGrain,uVig,uSat,uAsp,uDots,uPxS;\n' +
    'void main(){float y=vP.y;float s=clamp((y-uHor)/(1.0001-uHor),0.,1.);' +
    'vec3 sky=s<uMidP?mix(uBot,uMid,s/uMidP):mix(uMid,uTop,(s-uMidP)/(1.-uMidP));' +
    'float g=clamp((uHor-y)/(uHor+1.0001),0.,1.);vec3 gr=g<uGMP?mix(uG1,uGM,g/uGMP):mix(uGM,uG2,(g-uGMP)/(1.-uGMP));vec3 c=mix(gr,sky,smoothstep(-.004,.004,y-uHor));' +
    'if(uRay.w>0.){vec2 q=vec2((vP.x-uRay.x)*uAsp,vP.y-uRay.y);float a=atan(q.y,q.x);' +
    'float k=abs(fract(a*uRay.z/6.2831853+uT*.012)-.5)*2.;float e=.004*uRay.z/max(length(q),.03);' +
    'c=mix(c,mix(uRayA,uRayB,smoothstep(.5-e,.5+e,k)),uRay.w);}' +
    'if(uStars>0.&&y>uHor){vec2 f=gl_FragCoord.xy/uPxS;float r=h21(floor(f));vec2 d=fract(f)-.5;' +
    'c+=vec3(.9,.93,1.)*step(1.-uStars*.02,r)*(.55+.45*sin(uT*1.3+r*90.))*smoothstep(.5,.1,length(d))*smoothstep(0.,.15,s);}' +
    'vec2 gq=vec2((vP.x-uGlow.x)*uAsp,vP.y-uGlow.y);c+=uGlowC*uGlow.w*exp(-dot(gq,gq)/(uGlow.z*uGlow.z));' +
    'if(uDots>0.){vec2 dd=fract(gl_FragCoord.xy/(uPxS*3.))-.5;c*=1.-uDots*smoothstep(.34,.26,length(dd));}' +
    'c*=1.-uVig*dot(vP,vP)*.5;c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*uGrain;' +
    'gl_FragColor=vec4(sat(c,uSat),1.);}';

  var MESH_VS = 'attribute vec3 aPos,aNor,aCol;attribute float aEmi;uniform mat4 uVP,uM;uniform float uOut;' +
    'varying vec3 vW,vN,vC;varying float vE;void main(){vec4 w=uM*vec4(aPos,1.);vec3 n=normalize((uM*vec4(aNor,0.)).xyz);' +
    'if(uOut>0.){vec4 cp=uVP*w;w.xyz+=n*uOut*cp.w;}vW=w.xyz;vN=n;vC=aCol;vE=aEmi;gl_Position=uVP*w;}';
  var MESH_FS = HP + SAT + H21 +
    'varying vec3 vW,vN,vC;varying float vE;uniform vec3 uEye,uL,uLC,uAS,uAG,uRimC,uFogC,uInk;' +
    'uniform float uFogD,uSpec,uMode,uDim,uSat,uOutF,uAlpha,uGrain,uBK;uniform vec3 uBP[3];uniform vec3 uBC[3];\n' +
    'void main(){if(uOutF>.5){gl_FragColor=vec4(sat(uInk,uSat),1.);return;}' +
    'vec3 n=normalize(vN);vec3 v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float dl=max(dot(n,uL),0.);vec3 c;' +
    'vec3 bl=vec3(0.);for(int i=0;i<3;i++){vec3 d=uBP[i]-vW;float dd=dot(d,d);bl+=uBC[i]*(max(dot(n,d)*inversesqrt(dd),0.)*.75+.25)/(1.+dd*uBK);}' +
    'if(uMode<.5){vec3 amb=mix(uAG,uAS,n.y*.5+.5);c=vC*(amb+uLC*dl+bl);' +
    'c+=uRimC*pow(1.-max(dot(n,v),0.),3.);c+=uLC*uSpec*pow(max(dot(n,normalize(uL+v)),0.),48.);}' +
    'else if(uMode<1.5){c=vC*mix(uAG,vec3(1.),step(.28,dl));}' +
    'else{c=vC*(uAG+uLC*(dl*.5+.5)+bl*.5);c*=1.-uGrain*(h21(floor(gl_FragCoord.xy*.5))-.5);}' +
    'c=mix(c,vC,min(vE,1.))+vC*max(vE-1.,0.)*.6;' +
    'float f=1.-exp(-length(uEye-vW)*uFogD);c=mix(c,uFogC,f*(1.-.6*min(vE,1.)));' +
    'gl_FragColor=vec4(sat(c*uDim,uSat),uAlpha);}';

  var GLOW_VS = 'attribute vec3 aPos,aCol;attribute vec2 aSz;uniform mat4 uVP,uM;uniform float uPx,uT;varying vec3 vC;' +
    'void main(){vec4 cp=uVP*uM*vec4(aPos,1.);gl_Position=cp;gl_PointSize=clamp(aSz.x*uPx/max(cp.w,.1),1.,64.);' +
    'vC=aCol*(.82+.18*sin(uT*8.+aSz.y*3.));}';
  var GLOW_FS = HP + SAT + 'varying vec3 vC;uniform float uSat,uDim;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);' +
    'float a=exp(-r*5.)*.75+exp(-r*40.)*.9;a*=smoothstep(1.,.7,r);gl_FragColor=vec4(sat(vC*uDim,uSat),a);}';

  var PART_VS = 'attribute vec3 aDir,aRnd;attribute float aTr;uniform mat4 uVP;uniform vec3 uO,uFrom,uAxis,uLine,uC1,uC2;' +
    'uniform float uT,uLife,uSpd,uJit,uDrag,uGrav,uSize,uDt,uTrails,uKind,uRing,uSpread,uSpin,uRad,uJets,uStop,uPx,uFlick,uSeed,uRise,uHot,uAl,uRip,uLifeJit,uTan,uMinPx;' +
    'varying vec4 vC;\n' +
    'vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}\n' +
    'void main(){float hide=0.;vec3 pos;float lf=0.;if(aTr>=uTrails)hide=1.;float trf=aTr/max(uTrails,1.);' +
    'vec3 d=rotY(aDir,uSeed*6.2831853).yzx;d=rotY(d,uSeed*17.);float tt;vec3 o=uO;float k=uDrag;' +
    'if(uKind<.5){tt=uT-aTr*uDt;' +
    'if(uRing>.5)d=normalize(d-uAxis*dot(d,uAxis)+uAxis*.001);else if(uSpread<.99)d=normalize(mix(uAxis,d,uSpread));' +
    'lf=tt/(uLife*(1.-uLifeJit*aRnd.y));}' +
    'else if(uKind<1.5){float ph=fract(uT/uLife+aRnd.y);float tb=uT-ph*uLife;tt=ph*uLife-aTr*uDt;if(tb<0.||tb>uStop)hide=1.;' +
    'float a=uSpin*tb+floor(aRnd.z*uJets)*6.2831853/max(uJets,1.);o=uO+uRad*vec3(cos(a),0.,sin(a))+uLine*(aRnd.z*2.-1.);' +
    'd=normalize(uAxis+uTan*vec3(-sin(a),0.,cos(a))+d*uSpread);lf=tt/uLife;}' +
    'else{tt=uT-aTr*uDt*.7-aRnd.x*.05;float s=clamp(tt/uRise,0.,1.);if(uT>uRise)hide=1.;float es=1.-(1.-s)*(1.-s);' +
    'pos=mix(uFrom,uO,es)+d*aRnd.y*trf*uSize*1.5;lf=trf*.85+.05;}' +
    'if(tt<0.)hide=1.;' +
    'if(uKind<1.5){vec3 v0=d*uSpd*(1.-uJit*aRnd.x);float e=exp(-k*tt);pos=o+v0*(1.-e)/k;pos.y-=uGrav*(tt/k-(1.-e)/(k*k));}' +
    'if(lf>1.)hide=1.;' +
    'float al=smoothstep(0.,.04,lf)*(1.-smoothstep(.55,1.,lf));al*=pow(1.-trf,1.4);' +
    'al*=mix(1.,step(.45,fract(aRnd.z*7.+uT*(7.+aRnd.x*9.))),uFlick*smoothstep(.3,.55,lf));' +
    'float sz=uSize*(1.-.55*trf)*(1.-.35*lf);' +
    'vec3 c=mix(uC1,uC2,smoothstep(.15,.85,lf));c=mix(vec3(1.),c,clamp(lf*5.+1.-uHot,0.,1.));' +
    'vec4 cp=uVP*vec4(pos,1.);cp.x+=uRip*sin(pos.y*2.2+uT*1.6)*.01*cp.w;' +
    'float ps=sz*uPx/max(cp.w,.1);if(ps<uMinPx){al*=ps/uMinPx;ps=uMinPx;}' +
    'gl_Position=hide>.5?vec4(2.,2.,2.,1.):cp;gl_PointSize=min(ps,64.);vC=vec4(c,al*uAl);}';
  var PART_FS = HP + SAT + 'varying vec4 vC;uniform float uSoft,uSat;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);float a;' +
    'if(uSoft>.5){a=(exp(-r*2.4)+exp(-r*14.)*.6)*smoothstep(1.,.45,r);}else if(uSoft>-.5){a=smoothstep(.85,.7,r);}else{a=1.;}' +
    'gl_FragColor=vec4(sat(vC.rgb,uSat),vC.a*a);}';

  /* ---------------------------------------------------------------- engine */
  var gl = null, canvas = null, glGen = 0, progs = null, quadBuf = null, partBuf = null;
  var PART_N = 1300, PART_T = 12;
  var dpr = 1, quality = 1, cssW = 0, cssH = 0;
  var theme = null, heroScene = null, stageScene = null, sceneCache = {};
  var regions = [];            /* {el, kind} */
  var clock = 0, lastNow = 0, running = false, frozen = false, raf = 0, reduced = false, lost = false;
  var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  var taps = [];
  var stage = { sel: 0, angle: 0.6, vel: 0, drag: false, t0: 0 };
  var slow = 0, fast = 0;
  var lastCam = null, lastHeroRect = null;

  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    var o = { p: p, u: {}, a: {} }, i, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), info;
    for (i = 0; i < n; i++) { info = gl.getActiveUniform(p, i); o.u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
    n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (i = 0; i < n; i++) { info = gl.getActiveAttrib(p, i); o.a[info.name] = gl.getAttribLocation(p, info.name); }
    return o;
  }
  function initGL() {
    glGen++;
    progs = { sky: program(SKY_VS, SKY_FS), mesh: program(MESH_VS, MESH_FS), glow: program(GLOW_VS, GLOW_FS), part: program(PART_VS, PART_FS) };
    quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var r = rng(77), d = new Float32Array(PART_N * PART_T * 7), o = 0;
    for (var i = 0; i < PART_N; i++) {
      var z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z), rx = r(), ry = r(), rz = r();
      for (var j = 0; j < PART_T; j++) { d[o++] = s * Math.cos(a); d[o++] = z; d[o++] = s * Math.sin(a); d[o++] = rx; d[o++] = ry; d[o++] = rz; d[o++] = j; }
    }
    partBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, partBuf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }
  function Mesh(arr, stride) { this.data = new Float32Array(arr); this.n = this.data.length / stride; this.gen = -1; this.buf = null; }
  Mesh.prototype.bind = function () {
    if (this.gen !== glGen) { this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.STATIC_DRAW); this.gen = glGen; }
    else gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
  };
  function prepParts(list) {
    return list.map(function (p) {
      return { mesh: p.g.d.length ? new Mesh(p.g.d, 10) : null, glow: p.g.g.length ? new Mesh(p.g.g, 8) : null, mat: p.mat || null, blend: p.blend || null, alpha: p.alpha === undefined ? 1 : p.alpha, noOutline: !!p.noOutline, show: p.show || null };
    });
  }

  var SHADE_D = { mode: 'lit', L: [0.4, 0.8, 0.45], LC: '#ffffff', ambS: '#555555', ambG: '#222222', rim: '#000000', spec: 0, fog: ['#000000', 0], ink: '#111111', outline: 0, grain: 0, bk: 0.004, burst: 1 };
  var SKY_D = { top: '#000', mid: '#000', bot: '#000', g1: '#000', g2: '#000', midP: 0.5, stars: 0, grain: 0, vig: 0, dots: 0, horizon: true };
  function withDefaults(o, d) { var r = {}, k; for (k in d) r[k] = d[k]; for (k in (o || {})) r[k] = o[k]; return r; }

  function buildHero(th) {
    var h = th.hero, parts = prepParts(h.build(APS));
    return { kind: 'hero', parts: parts, sky: withDefaults(h.sky, SKY_D), shade: withDefaults(h.shade, SHADE_D), cam: h.cam, show: h.show, fx: withDefaults(h.fx, { blend: 'add', soft: 1, size: 1.7, alpha: 1, mirrorY: null, mirrorDim: 0.5, hot: 1, minPx: 2.2 }), tap: h.tap || {}, groundY: h.groundY || 0 };
  }
  var productMeshes = null;
  function buildStage(th) {
    var s = th.stage, g = new Geo(), lift = s.lift || 0;
    if (s.plinth) s.plinth(g, APS);
    if (!productMeshes) productMeshes = APS.products.map(function (p) { var pg = new Geo(); p.build(pg, APS); return prepParts([{ g: pg }])[0]; });
    var parts = prepParts([{ g: g }]);
    productMeshes.forEach(function (pm, i) {
      parts.push({ mesh: pm.mesh, glow: pm.glow, blend: null, alpha: 1, noOutline: false, mat: function () { return mMul(mT(0, lift, 0), mRY(stage.angle)); }, show: function () { return stage.sel === i; } });
    });
    return {
      kind: 'stage', parts: parts, sky: withDefaults(s.sky, SKY_D), shade: withDefaults(s.shade, SHADE_D),
      cam: function (t, asp) {
        var w = asp < 0.9 ? 1.25 : 1;
        return { eye: [0, 2.25, 6.5 * w], target: [0, 1.3, 0], fov: 0.64, near: 0.5, far: 80 };
      },
      show: null, fx: withDefaults(s.fx, { blend: 'add', soft: 1, size: 0.8, alpha: 1, mirrorY: null, mirrorDim: 0.5, hot: 1, minPx: 1.8 }), cols: s.cols, groundY: 0, lift: lift
    };
  }

  /* ---------- show: turn the event list into the emitters active at time t ---------- */
  function ringAxis(seed) { return vNorm([Math.sin(seed * 9.1) * 0.6, 0.35 + 0.3 * Math.sin(seed * 5.3), 0.7 + 0.3 * Math.cos(seed * 7.7)]); }
  function pushEvent(ev, lt, out, lights, groundY) {
    var ty = FX[ev.type] || FX.peony, sc = ev.scale || 1, c1 = hex(ev.col ? ev.col[0] : '#ffd27a'), c2 = hex(ev.col ? (ev.col[1] || ev.col[0]) : '#ff7a3a');
    var seed = ev.seed || 0.123;
    if (ty.kind === 1) {
      var dur = ev.dur === undefined ? 1e9 : ev.dur;
      if (lt > dur + ty.uLife + 0.5) return;
      out.push({ ty: ty, T: lt, stop: dur, o: ev.p, sc: sc, c1: c1, c2: c2, seed: seed, ev: ev });
      if (lt < dur) lights.push({ p: [ev.p[0], ev.p[1] + 0.6, ev.p[2]], c: c1, i: ty.light * sc * (0.85 + 0.15 * Math.sin(lt * 31)) });
      return;
    }
    var rise = ev.rise === undefined ? ty.rise : ev.rise;
    if (lt < rise) {
      var from = ev.from || [ev.p[0] * 0.85, groundY, ev.p[2]];
      out.push({ ty: FX.rocket, T: lt, rise: rise, from: from, o: ev.p, sc: Math.sqrt(sc), c1: c1, c2: c1, seed: seed, ev: ev });
      return;
    }
    var bt = lt - rise;
    if (bt > ty.uLife + ty.uTrails * ty.uDt) return;
    out.push({ ty: ty, T: bt, o: ev.p, sc: sc, c1: c1, c2: c2, seed: seed, axis: ty.uRing ? ringAxis(seed) : null, ev: ev });
    if (ev.inner) out.push({ ty: FX[ev.inner.type || 'peony'], T: bt, o: ev.p, sc: sc * (ev.inner.scale || 0.5), c1: hex(ev.inner.col[0]), c2: hex(ev.inner.col[1] || ev.inner.col[0]), seed: seed + 0.31, ev: ev });
    var f = Math.max(0, 1 - bt / 1.3);
    if (f > 0) lights.push({ p: ev.p, c: c1, i: ty.light * sc * f * f });
  }
  function collect(S, t) {
    var out = [], lights = [], i, ev, lt, show = S.show;
    if (S.kind === 'stage') {
      var pr = APS.products[stage.sel]; show = pr.show;
      var lt0 = t - stage.t0, ca = Math.cos(stage.angle), sa = Math.sin(stage.angle), cols = S.cols || [['#ffd27a', '#ff7a3a']];
      for (i = 0; i < show.events.length; i++) {
        ev = show.events[i];
        var e2 = {}, k; for (k in ev) e2[k] = ev[k];
        e2.p = [ca * ev.p[0] + sa * ev.p[2], ev.p[1] + S.lift, -sa * ev.p[0] + ca * ev.p[2]];
        if (ev.line) e2.line = [ca * ev.line[0] + sa * ev.line[2], ev.line[1], -sa * ev.line[0] + ca * ev.line[2]];
        if (ev.from) e2.from = [ca * ev.from[0] + sa * ev.from[2], ev.from[1] + S.lift, -sa * ev.from[0] + ca * ev.from[2]];
        e2.col = cols[(ev.ci || 0) % cols.length]; e2.seed = 0.17 + i * 0.29;
        if (ev.loop) { pushEvent(e2, Math.max(lt0, 0), out, lights, 0); continue; }
        lt = ((lt0 - ev.at) % show.period + show.period) % show.period;
        if (lt0 >= ev.at) pushEvent(e2, lt, out, lights, 0);
      }
      return { fx: out, lights: lights };
    }
    if (show) {
      for (i = 0; i < show.events.length; i++) {
        ev = show.events[i]; if (ev.seed === undefined) ev.seed = 0.11 + i * 0.37;
        if (ev.loop) { pushEvent(ev, t, out, lights, S.groundY); continue; }
        lt = ((t - ev.at) % show.period + show.period) % show.period;
        pushEvent(ev, lt, out, lights, S.groundY);
      }
    }
    for (i = taps.length - 1; i >= 0; i--) {
      lt = t - taps[i].t0;
      if (lt < 0 || lt > 9) { taps.splice(i, 1); continue; }
      pushEvent(taps[i], lt, out, lights, S.groundY);
    }
    return { fx: out, lights: lights };
  }

  /* ---------------------------------------------------------------- drawing */
  function u3(loc, c) { gl.uniform3f(loc, c[0], c[1], c[2]); }
  function drawSky(S, hy, t, asp, VP, sat) {
    var p = progs.sky, u = p.u, k = S.sky;
    gl.useProgram(p.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.enableVertexAttribArray(p.a.aP); gl.vertexAttribPointer(p.a.aP, 2, gl.FLOAT, false, 0, 0);
    u3(u.uTop, hex(k.top)); u3(u.uMid, hex(k.mid)); u3(u.uBot, hex(k.bot)); u3(u.uG1, hex(k.g1)); u3(u.uG2, hex(k.g2));
    var g1 = hex(k.g1), g2 = hex(k.g2); u3(u.uGM, k.gm ? hex(k.gm) : [(g1[0] + g2[0]) / 2, (g1[1] + g2[1]) / 2, (g1[2] + g2[2]) / 2]); gl.uniform1f(u.uGMP, k.gmP || 0.5);
    gl.uniform1f(u.uHor, k.horizon ? Math.max(-1.5, Math.min(4, hy)) : -3); gl.uniform1f(u.uMidP, k.midP); gl.uniform1f(u.uStars, k.stars);
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uGrain, k.grain); gl.uniform1f(u.uVig, k.vig); gl.uniform1f(u.uSat, sat); gl.uniform1f(u.uAsp, asp);
    gl.uniform1f(u.uDots, k.dots); gl.uniform1f(u.uPxS, 2.2 * dpr * quality);
    var r = k.rays;
    if (r) {
      var rc = r.c; if (r.w) { var q = mApply(VP, r.w); rc = [q[0] / q[3], q[1] / q[3]]; }
      gl.uniform4f(u.uRay, rc[0], rc[1], r.n, r.amt === undefined ? 1 : r.amt); u3(u.uRayA, hex(r.a)); u3(u.uRayB, hex(r.b));
    } else gl.uniform4f(u.uRay, 0, 0, 1, 0);
    var g = k.glow;
    if (g) {
      var gc = g.p; if (g.w) { var q2 = mApply(VP, g.w); gc = [q2[0] / q2[3], q2[1] / q2[3]]; }
      gl.uniform4f(u.uGlow, gc[0], gc[1], g.r, g.s === undefined ? 1 : g.s); u3(u.uGlowC, hex(g.col));
    } else { gl.uniform4f(u.uGlow, 0, 0, 1, 0); u3(u.uGlowC, [0, 0, 0]); }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(p.a.aP);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  }
  var MODES = { lit: 0, toon: 1, paper: 2 };
  function meshUniforms(S, VP, eye, lights, sat, dim) {
    var p = progs.mesh, u = p.u, sh = S.shade;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uVP, false, VP); u3(u.uEye, eye); u3(u.uL, vNorm(sh.L)); u3(u.uLC, hex(sh.LC)); u3(u.uAS, hex(sh.ambS)); u3(u.uAG, hex(sh.ambG));
    u3(u.uRimC, hex(sh.rim)); u3(u.uFogC, hex(sh.fog[0])); gl.uniform1f(u.uFogD, sh.fog[1]); gl.uniform1f(u.uSpec, sh.spec);
    gl.uniform1f(u.uMode, MODES[sh.mode]); gl.uniform1f(u.uDim, dim); gl.uniform1f(u.uSat, sat); gl.uniform1f(u.uOutF, 0); gl.uniform1f(u.uOut, 0);
    gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uGrain, sh.grain); gl.uniform1f(u.uBK, sh.bk); u3(u.uInk, hex(sh.ink));
    var bp = [0, 0, 0, 0, 0, 0, 0, 0, 0], bc = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < Math.min(3, lights.length); i++) {
      var l = lights[i], k = l.i * 1.6 * sh.burst;
      bp[i * 3] = l.p[0]; bp[i * 3 + 1] = l.p[1]; bp[i * 3 + 2] = l.p[2]; bc[i * 3] = l.c[0] * k; bc[i * 3 + 1] = l.c[1] * k; bc[i * 3 + 2] = l.c[2] * k;
    }
    gl.uniform3fv(u.uBP, new Float32Array(bp)); gl.uniform3fv(u.uBC, new Float32Array(bc));
  }
  function drawMeshes(S, t, blendPass, outlinePass) {
    var p = progs.mesh, u = p.u, a = p.a, I = mIdent();
    gl.enableVertexAttribArray(a.aPos); gl.enableVertexAttribArray(a.aNor); gl.enableVertexAttribArray(a.aCol); gl.enableVertexAttribArray(a.aEmi);
    for (var i = 0; i < S.parts.length; i++) {
      var q = S.parts[i]; if (!q.mesh || !!q.blend !== blendPass) continue;
      if (q.show && !q.show(t)) continue;
      if (outlinePass && q.noOutline) continue;
      if (blendPass) {
        gl.uniform1f(u.uAlpha, q.alpha);
        if (q.blend === 'add') gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.uniformMatrix4fv(u.uM, false, q.mat ? q.mat(t) : I);
      q.mesh.bind();
      gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(a.aNor, 3, gl.FLOAT, false, 40, 12);
      gl.vertexAttribPointer(a.aCol, 3, gl.FLOAT, false, 40, 24); gl.vertexAttribPointer(a.aEmi, 1, gl.FLOAT, false, 40, 36);
      gl.drawArrays(gl.TRIANGLES, 0, q.mesh.n);
    }
    gl.disableVertexAttribArray(a.aPos); gl.disableVertexAttribArray(a.aNor); gl.disableVertexAttribArray(a.aCol); gl.disableVertexAttribArray(a.aEmi);
  }
  function drawGlows(S, VP, t, px, sat, dim) {
    var p = progs.glow, u = p.u, a = p.a, I = mIdent(), any = false;
    for (var i = 0; i < S.parts.length; i++) {
      var q = S.parts[i]; if (!q.glow) continue; if (q.show && !q.show(t)) continue;
      if (!any) {
        any = true; gl.useProgram(p.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSat, sat); gl.uniform1f(u.uDim, dim);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
        gl.enableVertexAttribArray(a.aPos); gl.enableVertexAttribArray(a.aCol); gl.enableVertexAttribArray(a.aSz);
      }
      gl.uniformMatrix4fv(u.uM, false, q.mat ? q.mat(t) : I);
      q.glow.bind();
      gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(a.aCol, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(a.aSz, 2, gl.FLOAT, false, 32, 24);
      gl.drawArrays(gl.POINTS, 0, q.glow.n);
    }
    if (any) { gl.disableVertexAttribArray(a.aPos); gl.disableVertexAttribArray(a.aCol); gl.disableVertexAttribArray(a.aSz); gl.disable(gl.BLEND); gl.depthMask(true); }
  }
  function drawFx(S, list, VP, t, px, sat, mirror) {
    if (!list.length) return;
    var p = progs.part, u = p.u, a = p.a, f = S.fx;
    gl.useProgram(p.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uSat, sat); gl.uniform1f(u.uSoft, f.soft);
    gl.uniform1f(u.uRip, mirror ? 1 : 0); gl.uniform1f(u.uMinPx, f.minPx * dpr * quality);
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (f.blend === 'add') gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
    gl.enableVertexAttribArray(a.aDir); gl.enableVertexAttribArray(a.aRnd); gl.enableVertexAttribArray(a.aTr);
    gl.vertexAttribPointer(a.aDir, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(a.aRnd, 3, gl.FLOAT, false, 28, 12); gl.vertexAttribPointer(a.aTr, 1, gl.FLOAT, false, 28, 24);
    for (var i = 0; i < list.length; i++) {
      var e = list[i], ty = e.ty, sc = e.sc || 1, ev = e.ev || {};
      gl.uniform1f(u.uKind, ty.kind); gl.uniform1f(u.uT, e.T); gl.uniform1f(u.uLife, ty.uLife * (ev.life || 1)); gl.uniform1f(u.uSpd, ty.uSpd * sc);
      gl.uniform1f(u.uJit, ty.uJit); gl.uniform1f(u.uDrag, ty.uDrag); gl.uniform1f(u.uGrav, ty.uGrav * (ty.kind === 1 ? sc : Math.sqrt(sc)));
      gl.uniform1f(u.uSize, ty.uSize * f.size * (ty.kind === 2 ? sc : Math.sqrt(sc)) * (ev.size || 1));
      gl.uniform1f(u.uDt, ty.uDt); gl.uniform1f(u.uTrails, ty.uTrails); gl.uniform1f(u.uRing, ty.uRing); gl.uniform1f(u.uSpread, ev.spread || ty.uSpread);
      gl.uniform1f(u.uSpin, ev.spin || ty.uSpin); gl.uniform1f(u.uRad, (ev.rad === undefined ? ty.uRad : ev.rad) * (ty.kind === 1 ? sc : 1)); gl.uniform1f(u.uJets, ev.jets || ty.uJets);
      gl.uniform1f(u.uStop, e.stop === undefined ? 1e9 : e.stop); gl.uniform1f(u.uFlick, ty.uFlick); gl.uniform1f(u.uSeed, e.seed || 0);
      gl.uniform1f(u.uRise, e.rise || 1); gl.uniform1f(u.uHot, f.hot * ty.uHot); gl.uniform1f(u.uAl, f.alpha * (mirror ? f.mirrorDim : 1));
      gl.uniform1f(u.uLifeJit, ty.uLifeJit); gl.uniform1f(u.uTan, ty.uTan);
      u3(u.uO, e.o); u3(u.uFrom, e.from || e.o); u3(u.uAxis, e.axis || ev.axis || ty.axis); u3(u.uLine, ev.line || ty.line); u3(u.uC1, e.c1); u3(u.uC2, e.c2);
      gl.drawArrays(gl.POINTS, 0, Math.min(PART_N, Math.round(ty.n * (ev.count || 1))) * PART_T);
    }
    gl.disableVertexAttribArray(a.aDir); gl.disableVertexAttribArray(a.aRnd); gl.disableVertexAttribArray(a.aTr);
    gl.disable(gl.BLEND); gl.depthMask(true);
  }

  function drawScene(S, t, vw, vh) {
    var asp = vw / vh, c = S.cam(t, asp, ptr.x, ptr.y, vw / (dpr * quality)), fov = c.fov, sat = theme.sat === undefined ? 1 : theme.sat;
    if (c.hfov) fov = Math.max(fov, 2 * Math.atan(Math.tan(c.hfov / 2) / asp));
    var Pm = mPersp(fov, asp, c.near || 0.3, c.far || 500), V = mLook(c.eye, c.target, c.up || [0, 1, 0]), VP = mMul(Pm, V);
    var px = vh / (2 * Math.tan(fov / 2));
    var fxd = c.target[0] - c.eye[0], fzd = c.target[2] - c.eye[2], fl = Math.sqrt(fxd * fxd + fzd * fzd) || 1;
    var hp = mApply(VP, [c.eye[0] + fxd / fl * 1e4, S.groundY, c.eye[2] + fzd / fl * 1e4]), hy = hp[3] > 0 ? hp[1] / hp[3] : 4;
    if (S.kind === 'hero') lastCam = { eye: c.eye, target: c.target, fov: fov, asp: asp };
    gl.clear(gl.DEPTH_BUFFER_BIT);
    drawSky(S, hy, t, asp, VP, sat);
    gl.colorMask(true, true, true, false);
    var col = collect(S, t), lights = col.lights.sort(function (a, b) { return b.i - a.i; });
    if (S.fx.mirrorY !== null) {
      var my = S.fx.mirrorY, R = mIdent(); R[5] = -1; R[13] = 2 * my;
      var VPm = mMul(VP, R), eyeM = [c.eye[0], 2 * my - c.eye[1], c.eye[2]];
      meshUniforms(S, VPm, eyeM, lights, sat, S.fx.mirrorDim); drawMeshes(S, t, false, false);
      drawGlows(S, VPm, t, px, sat, S.fx.mirrorDim);
      drawFx(S, col.fx, VPm, t, px, sat, true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    meshUniforms(S, VP, c.eye, lights, sat, 1);
    drawMeshes(S, t, false, false);
    if (S.shade.outline > 0) {
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      gl.uniform1f(progs.mesh.u.uOut, S.shade.outline); gl.uniform1f(progs.mesh.u.uOutF, 1);
      drawMeshes(S, t, false, true);
      gl.uniform1f(progs.mesh.u.uOut, 0); gl.uniform1f(progs.mesh.u.uOutF, 0);
      gl.disable(gl.CULL_FACE);
    }
    gl.enable(gl.BLEND); gl.depthMask(false);
    drawMeshes(S, t, true, false);
    gl.disable(gl.BLEND); gl.depthMask(true);
    drawGlows(S, VP, t, px, sat, 1);
    drawFx(S, col.fx, VP, t, px, sat, false);
    gl.colorMask(true, true, true, true);
  }

  function resize() {
    var w = document.documentElement.clientWidth, h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    var bw = Math.max(1, Math.round(w * dpr * quality)), bh = Math.max(1, Math.round(h * dpr * quality));
    if (w !== cssW || h !== cssH) { cssW = w; cssH = h; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  }
  function render() {
    if (!gl || lost || !theme) return;
    resize();
    var sy = window.pageYOffset || document.documentElement.scrollTop || 0, sx = window.pageXOffset || 0;
    canvas.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
    var k = canvas.width / cssW, H = canvas.height;
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, canvas.width, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    for (var i = 0; i < regions.length; i++) {
      var r = regions[i], b = r.el.getBoundingClientRect();
      if (b.width < 2 || b.height < 2 || b.bottom <= 0 || b.top >= cssH || b.right <= 0 || b.left >= cssW) continue;
      var S = r.kind === 'hero' ? heroScene : stageScene; if (!S) continue;
      var x = Math.round(b.left * k), y = Math.round(H - b.bottom * k), w = Math.round(b.width * k), h = Math.round(b.height * k);
      if (r.kind === 'hero') lastHeroRect = b;
      gl.viewport(x, y, w, h); gl.scissor(x, y, w, h);
      drawScene(S, clock, w, h);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  function loop(now) {
    raf = 0; if (!running) return;
    var dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000)); lastNow = now;
    clock += dt;
    ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 3); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 3);
    if (!stage.drag) { stage.angle += (0.28 + stage.vel) * dt; stage.vel *= Math.pow(0.05, dt); }
    var t0 = performance.now();
    render();
    /* quality governor: if frames stay slow, render fewer pixels */
    var ms = performance.now() - t0;
    if (dt > 0.034 || ms > 22) slow++; else { slow = Math.max(0, slow - 1); }
    if (slow > 45 && quality > 0.55) { quality = Math.max(0.55, quality - 0.15); slow = 0; }
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || frozen || reduced || lost || !gl) return;
    running = true; lastNow = performance.now(); if (!raf) raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  var pending = false;
  function requestStill() { if (running || pending) return; pending = true; requestAnimationFrame(function () { pending = false; render(); }); }

  function setTheme(th) {
    theme = th; if (!gl) return;
    var c = sceneCache[th.slug];
    if (!c) c = sceneCache[th.slug] = { hero: buildHero(th), stage: buildStage(th) };
    heroScene = c.hero; stageScene = c.stage; taps.length = 0;
    clock = th.hero.still || 0; stage.t0 = clock - ((reduced || frozen) ? (APS.products[stage.sel].stillAt || 1.2) : 0.3);
    if (!running) requestStill();
  }
  function setProduct(i) { stage.sel = i; stage.t0 = clock; if (reduced || frozen) stage.t0 = clock - (APS.products[i].stillAt || 1.2); if (!running) requestStill(); }
  function launchAt(cx, cy) {
    if (!lastCam || !lastHeroRect || !heroScene) return false;
    var b = lastHeroRect, nx = ((cx - b.left) / b.width) * 2 - 1, ny = 1 - ((cy - b.top) / b.height) * 2;
    if (nx < -1 || nx > 1 || ny < -1 || ny > 1) return false;
    var c = lastCam, f = vNorm(vSub(c.target, c.eye)), r = vNorm(vCross(f, [0, 1, 0])), up = vCross(r, f), th = Math.tan(c.fov / 2);
    var d = vNorm([f[0] + r[0] * nx * th * c.asp + up[0] * ny * th, f[1] + r[1] * nx * th * c.asp + up[1] * ny * th, f[2] + r[2] * nx * th * c.asp + up[2] * ny * th]);
    var tp = heroScene.tap, hit, s, ev, n = taps.length + Math.floor(clock * 3);
    var types = tp.types || ['peony', 'chrys', 'ring'], cols = tp.cols || [['#ffd27a', '#ff7a3a']];
    if (tp.mode === 'ground') {
      if (d[1] > -0.02) return false;
      s = ((tp.y || 0) - c.eye[1]) / d[1]; hit = [c.eye[0] + d[0] * s, tp.y || 0, c.eye[2] + d[2] * s];
      ev = { t0: clock, p: hit, type: types[n % types.length], col: cols[n % cols.length], dur: 2.2, scale: tp.scale || 1, seed: (n * 0.37) % 1 };
    } else {
      var z = tp.z === undefined ? -30 : tp.z; if (Math.abs(d[2]) < 1e-4) return false;
      s = (z - c.eye[2]) / d[2]; if (s < 0) return false;
      hit = [c.eye[0] + d[0] * s, c.eye[1] + d[1] * s, z];
      var minY = tp.minY === undefined ? heroScene.groundY + 4 : tp.minY; if (hit[1] < minY) hit[1] = minY;
      ev = { t0: clock, p: hit, from: [hit[0] * 0.9, tp.fromY === undefined ? heroScene.groundY : tp.fromY, z], type: types[n % types.length], col: cols[n % cols.length], scale: tp.scale || 1, rise: 0.75, seed: (n * 0.37) % 1 };
      if (ev.type === 'ring') ev.inner = { col: cols[(n + 1) % cols.length], scale: 0.45 };
    }
    taps.push(ev); if (taps.length > 7) taps.shift();
    if (!running) requestStill();
    return true;
  }

  function init(cv, opts) {
    canvas = cv; opts = opts || {};
    reduced = !!opts.reducedMotion;
    var attrs = { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'default' };
    try { gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); } catch (e) { gl = null; }
    if (!gl) return false;
    try { initGL(); } catch (e2) { if (window.console) console.error(e2); gl = null; return false; }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); document.documentElement.classList.add('gl-lost'); }, false);
    canvas.addEventListener('webglcontextrestored', function () {
      try { initGL(); lost = false; document.documentElement.classList.remove('gl-lost'); if (reduced || frozen) requestStill(); else start(); } catch (e) { /* stay on the static page */ }
    }, false);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    window.addEventListener('resize', function () { if (!running) requestStill(); });
    window.addEventListener('scroll', function () { if (!running) requestStill(); }, { passive: true });
    return true;
  }
  APS.engine = {
    init: init, start: start, stop: stop, setTheme: setTheme, setProduct: setProduct, launchAt: launchAt, render: render, requestStill: requestStill,
    addRegion: function (el, kind) { regions.push({ el: el, kind: kind }); },
    setPointer: function (x, y) { ptr.tx = x; ptr.ty = y; },
    stage: stage,
    rotateStage: function (d) { stage.angle += d; stage.vel = 0; if (!running) requestStill(); },
    flingStage: function (v) { stage.vel = Math.max(-6, Math.min(6, v)); },
    setReduced: function (r) { reduced = r; if (r) { stop(); requestStill(); } else start(); },
    /* stop the loop and draw one deterministic frame at `seconds` */
    freeze: function (seconds, angle) {
      frozen = true; stop(); clock = seconds; ptr.x = ptr.y = ptr.tx = ptr.ty = 0; taps.length = 0;
      stage.angle = angle === undefined ? 0.6 : angle; stage.t0 = seconds - (APS.products[stage.sel].stillAt || 1.2);
      render(); if (gl) gl.finish();
    },
    unfreeze: function () { frozen = false; start(); },
    ok: function () { return !!gl && !lost; },
    info: function () { return { quality: quality, dpr: dpr, running: running, clock: clock, taps: taps.length, w: canvas ? canvas.width : 0, h: canvas ? canvas.height : 0 }; }
  };
})();
