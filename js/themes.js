/* Popperz — the ten themes. Each theme has its own 3D hero scene, sky, lighting,
   camera, firework show and product-stage dressing. Page styling lives in css/style.css
   under body[data-theme="<slug>"]. Hero copy lives in js/content.js. */
(function () {
  'use strict';
  var APS = window.APS, M = APS.M, Geo = APS.Geo, B = APS.build, PI = Math.PI;
  var D2R = PI / 180;

  /* camera helper: a wide config and a narrow one (phones, or a region under 760px) */
  function cam(d, p) {
    return function (t, asp, px, py, w) {
      var c = ((asp < 1 || w < 760) && p) ? p : d, dr = c.drift || [0.5, 0.25], pa = c.par || [1.0, 0.5];
      return {
        eye: [c.eye[0] + Math.sin(t * 0.17) * dr[0] + px * pa[0], c.eye[1] + Math.sin(t * 0.13 + 1.3) * dr[1] - py * pa[1], c.eye[2]],
        target: c.target, fov: c.fov * D2R, near: c.near || 1, far: c.far || 600
      };
    };
  }
  function noise(seed) { return function (x) { return Math.sin(x * 0.11 + seed) * 0.5 + Math.sin(x * 0.27 + seed * 2.3) * 0.3 + Math.sin(x * 0.63 + seed * 5.1) * 0.2; }; }
  function ridge(x0, x1, n, f) { var p = []; for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; p.push([x, f(x)]); } return p; }
  function lens(L, W, n) { var p = [], i; for (i = 0; i <= n; i++) p.push([L * i / n, -W * Math.sin(PI * i / n)]); for (i = n - 1; i >= 1; i--) p.push([L * i / n, W * Math.sin(PI * i / n)]); return p; }
  function drum(G, o) {
    /* turntable plinth with its top at y = 0 */
    var r = o.r || 1.25, h = o.h || 0.5, c = o.cols, n = o.stripes || 0, i;
    if (n) { for (i = 0; i < n; i++) G.push().T(0, -h, 0).RY(i * PI * 2 / n).col(c[i % 2]).lathe([[r, 0], [r, h]], 2, false, PI * 2 / n).pop(); }
    else G.col(c[0]).push().T(0, -h, 0).lathe([[r, 0], [r, h]], 40).pop();
    G.col(o.top || c[0]).lathe([[r, 0], [0, 0]], 40);
    if (o.trim) { G.col(o.trim).push().T(0, -0.07, 0).lathe([[r + 0.04, 0], [r + 0.04, 0.07], [r, 0.07]], 40).pop(); G.push().T(0, -h, 0).lathe([[r + 0.05, 0], [r + 0.05, 0.08], [r, 0.08]], 40).pop(); }
  }
  var FXN = { blend: 'normal', soft: 0, hot: 0, size: 1.5, minPx: 2 };

  APS.themes = [];

  /* ------------------------------------------------------------------ 1 */
  (function () {
    var R = '#E3262B', Y = '#FFD21F', Bl = '#1E3FA8', W = '#FFF8E6';
    APS.themes.push({
      slug: 'cracker-label', name: 'Cracker label', light: true, meta: '#FFD21F',
      hero: {
        groundY: -9, still: 3.05,
        build: function () {
          var g = new Geo(), s = new Geo(), i;
          g.push().T(0, -2.3, 0);
          B.rocket(g, { r: 0.95, len: 3.7, nose: 1.95, stick: 6.4, stickW: 0.17, fuse: 1.3, stars: 5, seg: 30, cols: [R, Y, Bl], stickCol: '#C98F4E', fuseCol: '#1A1208' });
          g.pop();
          var st = [[-6.6, 4.3, -2, 0.75, W], [5.9, 3.9, -3, 0.6, R], [-7.4, -2.6, -2, 0.5, Bl], [6.6, -3.3, -1, 0.85, W], [-3.2, 5.0, -4, 0.45, Bl], [3.4, -4.9, -2, 0.5, R], [-4.4, -4.6, -3, 0.62, W]];
          for (i = 0; i < st.length; i++) s.col(st[i][4]).push().T(st[i][0], st[i][1], st[i][2]).RZ(i * 0.7).RY(0.25).star(5, st[i][3], st[i][3] * 0.44, 0.14).pop();
          return [
            { g: g, mat: function (t) { return M.mul(M.mul(M.T(0, Math.sin(t * 0.9) * 0.2, 0), M.RZ(-0.44)), M.RY(t * 0.45)); } },
            { g: s, mat: function (t) { return M.RZ(Math.sin(t * 0.35) * 0.05); } }];
        },
        sky: { top: Y, mid: Y, bot: Y, g1: Y, g2: Y, horizon: false, rays: { w: [0, 0, -6], n: 14, a: '#FFD21F', b: '#FFB400' }, dots: 0.07 },
        shade: { mode: 'toon', L: [-0.5, 0.55, 0.65], ambG: '#B79C9C', ink: '#1A1208', outline: 0.0042 },
        cam: cam({ eye: [-3.6, 0, 15.5], target: [-3.6, 0, 0], fov: 40, drift: [0.25, 0.15], par: [0.6, 0.4] }, { eye: [0, 0.2, 21], target: [0, 0.2, 0], fov: 38, drift: [0.2, 0.12] }),
        show: { period: 7, events: [
          { at: 0.0, type: 'ring', p: [-5.4, 3.1, -1], col: [R, R], inner: { col: [Bl, Bl], scale: 0.55 }, scale: 0.46, count: 0.3, life: 1.5, rise: 0.8 },
          { at: 1.3, type: 'peony', p: [4.3, 3.3, -2], col: [Bl, Bl], scale: 0.44, count: 0.32, life: 1.4, rise: 0.8 },
          { at: 2.7, type: 'peony', p: [-4.6, -2.6, -1.5], col: [W, R], scale: 0.42, count: 0.32, life: 1.4, rise: 0.8 },
          { at: 4.0, type: 'ring', p: [4.5, -2.7, 0], col: [Bl, Bl], inner: { col: [R, R], scale: 0.55 }, scale: 0.42, count: 0.3, life: 1.5, rise: 0.8 },
          { at: 5.3, type: 'peony', p: [-1.4, 5.0, -3], col: [R, R], scale: 0.4, count: 0.32, life: 1.4, rise: 0.8 }] },
        fx: { blend: 'normal', soft: 0, hot: 0, size: 2.3, minPx: 3 },
        tap: { z: -1, minY: -7, fromY: -9, scale: 0.4, types: ['ring', 'peony', 'confetti'], cols: [[R, R], [Bl, Bl], [W, R]] }
      },
      stage: {
        sky: { top: Y, mid: Y, bot: Y, g1: Y, g2: Y, horizon: false, rays: { c: [0, -0.35], n: 12, a: '#FFD21F', b: '#FFB400' }, dots: 0.07 },
        shade: { mode: 'toon', L: [-0.5, 0.55, 0.65], ambG: '#B79C9C', ink: '#1A1208', outline: 0.0038 },
        plinth: function (G) { drum(G, { r: 1.3, h: 0.7, cols: [R, W], stripes: 12, top: Bl, trim: Y }); },
        fx: { blend: 'normal', soft: 0, hot: 0, size: 1.0, minPx: 2.5 }, cols: [[R, R], [Bl, Bl], [W, R]]
      }
    });
  })();

  /* ------------------------------------------------------------------ 2 */
  (function () {
    var LAMP = '#FFA63D';
    function gopuram(g) {
      var stone = '#B5855A', stone2 = '#A47148', dark = '#7A4E34', acc = ['#2F7F86', '#A83A2E', '#D9A441'], i, k, x, n;
      g.emi(0.5).col(dark).boxB(11.4, 0.6, 8);
      g.push().T(0, 0.6, 0).col(stone).boxB(10.2, 3.1, 7.2).pop();
      g.col('#3A1E12').emi(0.2).push().T(0, 0.6, 3.62).boxB(2.7, 3.0, 0.1).pop();
      g.col('#FFB347').emi(1).push().T(0, 0.6, 3.66).boxB(1.9, 2.5, 0.08).pop();
      g.col('#FFD9A0').emi(1.2).push().T(0, 0.6, 3.7).boxB(0.9, 2.2, 0.06).pop();
      g.glow(0, 1.9, 4.0, '#FF9A2E', 5);
      for (i = -1; i <= 1; i += 2) for (k = 0; k < 2; k++) g.emi(0.45).col(acc[k]).push().T(i * (2.6 + k * 1.7), 0.9, 3.66).boxB(0.9, 2.3, 0.14).pop();
      g.emi(0.5).col(dark).push().T(0, 3.7, 0).boxB(10.8, 0.3, 7.7).pop();
      var y = 4.0, w = 9.3, d = 6.3;
      for (i = 0; i < 7; i++) {
        var h = 1.55 - 0.07 * i, e = 0.46 - 0.045 * i; n = 9 - i;
        g.emi(e).col(i % 2 ? stone : stone2).push().T(0, y, 0).boxB(w, h, d).pop();
        for (k = 0; k < n; k++) {
          x = (k - (n - 1) / 2) * (w / n);
          g.col(acc[(k + i) % 3]).push().T(x, y + 0.12, d / 2 + 0.09).boxB(w / n * 0.5, h * 0.6, 0.18).pop();
          g.col(dark).push().T(x, y + 0.12 + h * 0.6, d / 2 + 0.11).boxB(w / n * 0.72, 0.1, 0.24).pop();
        }
        g.col(dark).push().T(0, y + h, 0).boxB(w + 0.5, 0.22, d + 0.5).pop();
        for (k = 0; k <= n; k++) {
          x = (k - n / 2) * (w / n);
          g.col('#FFD08A').emi(1.5).push().T(x, y + h + 0.3, d / 2 + 0.2).sphere(0.075, 6).pop();
          g.glow(x, y + h + 0.34, d / 2 + 0.24, LAMP, 0.62);
        }
        y += h + 0.22; w *= 0.895; d *= 0.895;
      }
      g.emi(0.16).col(stone2).push().T(w / 2, y, 0).RZ(PI / 2).cyl(d * 0.6, d * 0.6, w, 18).pop();
      g.col('#E0B040').emi(0.55);
      for (k = 0; k < 5; k++) g.push().T((k - 2) * w / 5.2, y + d * 0.58, 0).lathe([[0, 0], [0.13, 0], [0.22, 0.2], [0.09, 0.42], [0.15, 0.52], [0.035, 0.85], [0, 0.9]], 8).pop();
      g.emi(0);
    }
    APS.themes.push({
      slug: 'temple-night', name: 'Temple night', light: false, meta: '#0A1226',
      hero: {
        still: 4.35,
        build: function () {
          var g = new Geo(), i, k;
          g.col('#15100C').disc(220, 48);
          g.col('#4A3626').emi(0.18).push().T(0, 0.02, 20).box(4.6, 0.04, 30).pop().emi(0);
          gopuram(g);
          /* striped compound wall with lamps */
          for (i = -34; i <= 34; i++) {
            var x = i * 1.25; if (Math.abs(x) < 3.2) continue;
            g.emi(0.3).col(i % 2 ? '#D9CDB8' : '#8E3B2B').push().T(x, 0, 6.2).boxB(1.25, 2.4, 0.5).pop();
            if (i % 2 === 0) { g.col('#FFD08A').emi(1.5).push().T(x, 2.6, 6.2).sphere(0.08, 6).pop(); g.glow(x, 2.66, 6.25, LAMP, 0.7); }
          }
          g.emi(0.25).col('#6B4631').push().T(-23.2, 2.4, 6.2).boxB(40, 0.16, 0.7).pop().push().T(23.2, 2.4, 6.2).boxB(40, 0.16, 0.7).pop();
          for (i = -1; i <= 1; i += 2) { g.emi(0.4).col('#A47148').push().T(i * 3.5, 0, 6.2).boxB(0.9, 3.4, 0.9).pop(); g.col('#E0B040').emi(0.6).push().T(i * 3.5, 3.4, 6.2).lathe([[0, 0], [0.3, 0], [0.12, 0.4], [0.2, 0.55], [0, 0.85]], 8).pop(); g.glow(i * 3.5, 3.9, 6.5, LAMP, 1.3); }
          /* lamp pillar */
          g.emi(0.3).col('#5A4636').push().T(-8.6, 0, 10).lathe([[0, 0], [0.75, 0], [0.75, 0.3], [0.3, 0.6], [0.2, 8.6], [0, 8.9]], 10).pop();
          for (k = 0; k < 8; k++) {
            var py = 1.4 + k * 0.95, pr = 0.95 - k * 0.07;
            g.emi(0.35).col('#6B5442').push().T(-8.6, py, 10).lathe([[0, -0.05], [pr, 0], [pr, 0.06], [0, 0.06]], 12).pop();
            for (i = 0; i < 8; i++) { var a = i * PI / 4 + k * 0.3; g.glow(-8.6 + Math.cos(a) * pr, py + 0.16, 10 + Math.sin(a) * pr, LAMP, 0.5); }
          }
          g.emi(0);
          g.push().T(-17, 0, 3); B.palm(g, 12, 1.8, '#1B1714', '#13261C'); g.pop();
          g.push().T(-22, 0, -4).RY(1); B.palm(g, 14.5, 1.2, '#1B1714', '#13261C'); g.pop();
          g.push().T(13.5, 0, 2).RY(2.4); B.palm(g, 13, 1.6, '#1B1714', '#13261C'); g.pop();
          g.push().T(19, 0, 8).RY(4); B.palm(g, 10, 1.4, '#1B1714', '#13261C'); g.pop();
          g.push().T(-30, 0, 9).RY(5); B.palm(g, 11, 1.4, '#1B1714', '#13261C'); g.pop();
          return [{ g: g }];
        },
        sky: { top: '#040817', mid: '#0C1A3A', bot: '#24456A', g1: '#0E1620', g2: '#0A0806', midP: 0.42, stars: 0.9, glow: { w: [-60, 62, -160], r: 0.05, col: '#E6ECFF', s: 0.95 } },
        shade: { L: [-0.45, 0.6, 0.5], LC: '#4A5878', ambS: '#1A2238', ambG: '#241A14', rim: '#141C2E', fog: ['#0B1428', 0.005], bk: 0.0025, burst: 1.3 },
        cam: cam({ eye: [-11.5, 2.4, 35], target: [-8.5, 9.6, 0], fov: 46, drift: [0.7, 0.2], par: [1.4, 0.5] }, { eye: [0, 2.3, 39], target: [0, 6.6, 0], fov: 64, drift: [0.5, 0.2] }),
        show: { period: 13, events: [
          { at: 0.0, type: 'willow', p: [-10, 27, -24], col: ['#FFE2A0', '#E8A23A'], scale: 1.9 },
          { at: 2.0, type: 'chrys', p: [9, 29, -28], col: ['#FFF1C8', '#F2B64A'], scale: 1.7 },
          { at: 4.6, type: 'peony', p: [-3, 31, -30], col: ['#FF7A52', '#C8242C'], scale: 1.5 },
          { at: 6.5, type: 'palm', p: [12, 23, -20], col: ['#FFE2A0', '#E8A23A'], scale: 1.1 },
          { at: 8.4, type: 'willow', p: [3, 30, -26], col: ['#FFEFC0', '#E8A23A'], scale: 2.1 },
          { at: 9.0, type: 'crackle', p: [-14, 21, -22], col: ['#FFF6DC', '#FFC860'], scale: 1.0 }] },
        tap: { z: -24, minY: 16, scale: 1.2, types: ['willow', 'chrys', 'peony'], cols: [['#FFE2A0', '#E8A23A'], ['#FFF1C8', '#F2B64A'], ['#FF7A52', '#C8242C']] }
      },
      stage: {
        sky: { top: '#050A1C', mid: '#0D1C3C', bot: '#1F3A5C', g1: '#1A130E', g2: '#0A0705', stars: 0.8, midP: 0.5 },
        shade: { L: [-0.4, 0.7, 0.6], LC: '#FFC890', ambS: '#3A4058', ambG: '#3A2A20', rim: '#2A3550', spec: 0.15 },
        plinth: function (G) {
          G.col('#8A6A50').push().T(0, -0.75, 0).lathe([[0, 0], [1.5, 0], [1.5, 0.14], [1.15, 0.26], [1.0, 0.5], [1.32, 0.66], [1.36, 0.75], [0, 0.75]], 32).pop();
          for (var i = 0; i < 10; i++) { var a = i * PI / 5; G.col('#FFD08A').emi(1.5).push().T(Math.cos(a) * 1.42, -0.56, Math.sin(a) * 1.42).sphere(0.05, 6).pop().emi(0); G.glow(Math.cos(a) * 1.44, -0.5, Math.sin(a) * 1.44, LAMP, 0.3); }
        },
        cols: [['#FFE2A0', '#E8A23A'], ['#FFF1C8', '#F2B64A'], ['#FF7A52', '#C8242C']]
      }
    });
  })();

  /* ------------------------------------------------------------------ 3 */
  (function () {
    APS.themes.push({
      slug: 'diya-courtyard', name: 'Diya courtyard', light: false, meta: '#2A0B0E',
      hero: {
        still: 6.4,
        build: function () {
          var g = new Geo(), i, j, a, s = 2.5;
          g.col('#2A0C0A').push().T(0, -0.02, 0).disc(120, 24).pop();
          for (i = -14; i < 14; i++) for (j = -14; j < 14; j++) {
            var x = i * s, z = j * s, q = 0.05;
            g.col((i + j) % 2 ? '#6A2620' : '#5C1F1A').quad([x + q, 0, z + s - q], [x + s - q, 0, z + s - q], [x + s - q, 0, z + q], [x + q, 0, z + q]);
          }
          function flat(y, col, fn) { g.col(col).push().T(0, y, 0); fn(); g.pop(); }
          flat(0.03, '#F4EBDD', function () { g.ring(6.05, 6.3, 64); });
          flat(0.03, '#F4EBDD', function () { for (i = 0; i < 16; i++) g.push().RY(i * PI / 8 + PI / 16).T(3.5, 0, 0).RX(-PI / 2).fan(lens(2.5, 0.72, 8), 0, 1.25, 0).pop(); });
          flat(0.06, '#D12E6F', function () { for (i = 0; i < 16; i++) g.push().RY(i * PI / 8 + PI / 16).T(3.62, 0, 0).RX(-PI / 2).fan(lens(2.24, 0.56, 8), 0, 1.1, 0).pop(); });
          flat(0.09, '#F2B01E', function () { for (i = 0; i < 16; i++) g.push().RY(i * PI / 8).T(2.1, 0, 0).RX(-PI / 2).fan(lens(2.1, 0.5, 8), 0, 1.05, 0).pop(); });
          flat(0.12, '#1F9E6A', function () { for (i = 0; i < 8; i++) g.push().RY(i * PI / 4 + PI / 8).T(0.9, 0, 0).RX(-PI / 2).fan(lens(1.7, 0.46, 8), 0, 0.85, 0).pop(); });
          flat(0.15, '#F4EBDD', function () { g.disc(1.45, 32); });
          flat(0.18, '#F26B1D', function () { g.disc(1.2, 32); });
          flat(0.21, '#F4EBDD', function () { for (i = 0; i < 32; i++) { a = i * PI / 16; g.push().T(Math.cos(a) * 5.35, 0, Math.sin(a) * 5.35).disc(0.1, 8).pop(); } });
          /* marigold garland */
          for (i = 0; i < 84; i++) { a = i / 84 * PI * 2; g.col(i % 2 ? '#F28C1E' : '#F6C12A').push().T(Math.cos(a) * 6.85, 0.16, Math.sin(a) * 6.85).S(1, 0.7, 1).sphere(0.24, 6).pop(); }
          /* lamps */
          for (i = 0; i < 16; i++) { a = i * PI / 8 + PI / 16; g.push().T(Math.cos(a) * 6.17, 0.05, Math.sin(a) * 6.17).RY(-a + PI); B.diya(g, 1.15, 2.4); g.pop(); }
          for (i = 0; i < 8; i++) { a = i * PI / 4; g.push().T(Math.cos(a) * 3.15, 0.12, Math.sin(a) * 3.15).RY(-a); B.diya(g, 1.0, 2.0); g.pop(); }
          for (i = -4; i <= 4; i++) for (j = -1; j <= 1; j += 2) {
            g.push().T(i * 2.5, 0, j * 10.6).RY(PI / 2); B.diya(g, 0.95, 1.9); g.pop();
            g.push().T(j * 10.6, 0, i * 2.5); B.diya(g, 0.95, 1.9); g.pop();
          }
          /* brass lamp in the centre */
          g.col('#D9A441').push().T(0, 0.2, 0).lathe([[0, 0], [0.55, 0], [0.6, 0.08], [0.22, 0.22], [0.11, 0.55], [0.16, 0.95], [0.09, 1.35], [0.46, 1.5], [0.5, 1.58], [0.12, 1.6], [0.06, 1.95], [0, 2.05]], 14).pop();
          for (i = 0; i < 5; i++) { a = i * PI * 2 / 5; g.col('#FFD36B').emi(1.4).push().T(Math.cos(a) * 0.46, 1.8, Math.sin(a) * 0.46).lathe([[0, 0], [0.06, 0.07], [0.03, 0.18], [0, 0.28]], 6).pop().emi(0); g.glow(Math.cos(a) * 0.46, 1.98, Math.sin(a) * 0.46, '#FF9A2E', 2.0); }
          g.glow(0, 2.2, 0, '#FF8A1E', 7, 1);
          /* flower pots waiting to be lit */
          [[-8.6, -2.5], [8.4, -3.6], [0.4, -9.2]].forEach(function (p) { g.push().T(p[0], 0, p[1]); B.flowerpot(g, 1.0); g.pop(); });
          return [{ g: g }];
        },
        sky: { top: '#160606', mid: '#160606', bot: '#160606', g1: '#160606', g2: '#160606', horizon: false, vig: 0.25 },
        shade: { L: [0.25, 1, 0.3], LC: '#6A4A38', ambS: '#B08A78', ambG: '#2A1612', fog: ['#160606', 0.03], bk: 0.012, burst: 1.3, spec: 0.25 },
        cam: cam({ eye: [-4.8, 16.5, 12.5], target: [-4.8, 0, 1.0], fov: 44, near: 2, drift: [0.4, 0.3], par: [0.9, 0.6] }, { eye: [0, 25, 12], target: [0, 0, -4.4], fov: 62, near: 3, drift: [0.3, 0.3] }),
        show: { period: 13, events: [
          { at: 0.0, type: 'fountain', p: [-8.6, 0.87, -2.5], dur: 5, col: ['#FFE9A8', '#FF9A2E'], scale: 0.95 },
          { at: 3.4, type: 'fountain', p: [8.4, 0.87, -3.6], dur: 5, col: ['#FFFFFF', '#FFD27A'], scale: 0.95 },
          { at: 6.6, type: 'fountain', p: [0.4, 0.87, -9.2], dur: 4.6, col: ['#FFE9A8', '#FF7A3A'], scale: 1.0 },
          { at: 5.4, type: 'spinner', p: [-7.4, 0.12, 6.4], dur: 5, col: ['#FFF3B0', '#FF8AB0'], scale: 0.62 },
          { at: 0.6, type: 'spinner', p: [7.6, 0.12, 6.0], dur: 4, col: ['#FFF3B0', '#8AE8C0'], scale: 0.55 }] },
        fx: { size: 1.6 },
        tap: { mode: 'ground', y: 0.15, scale: 0.6, types: ['fountain', 'spinner'], cols: [['#FFE9A8', '#FF9A2E'], ['#FFF3B0', '#FF8AB0'], ['#FFFFFF', '#FFD27A']] }
      },
      stage: {
        sky: { top: '#1A0707', mid: '#2A0C0C', bot: '#3A1210', g1: '#3A1210', g2: '#1A0707', glow: { p: [0, -0.3], r: 0.7, col: '#8A3A14', s: 0.5 } },
        shade: { L: [0.3, 0.8, 0.5], LC: '#FFC890', ambS: '#5A4038', ambG: '#3A2018', spec: 0.3 },
        plinth: function (G) {
          G.col('#D9A441').push().T(0, -0.3, 0).lathe([[0, 0], [0.9, 0], [1.0, 0.06], [1.55, 0.2], [1.62, 0.3], [1.5, 0.3], [1.3, 0.24], [0, 0.3]], 36).pop();
          G.col('#5C1F1A').push().T(0, -0.32, 0).disc(4, 32).pop();
          for (var i = 0; i < 7; i++) { var a = i * PI * 2 / 7 + 0.3; G.push().T(Math.cos(a) * 2.25, -0.3, Math.sin(a) * 2.25).RY(-a + PI); B.diya(G, 0.8, 1.4); G.pop(); }
        },
        cols: [['#FFE9A8', '#FF9A2E'], ['#FFFFFF', '#FFD27A'], ['#FFF3B0', '#FF8AB0']]
      }
    });
  })();

  /* ------------------------------------------------------------------ 4 */
  (function () {
    APS.themes.push({
      slug: 'still-water', name: 'Still water', light: false, meta: '#0A1A22',
      hero: {
        still: 3.1,
        build: function () {
          var g = new Geo(), i, n1 = noise(1.7), n2 = noise(4.2), r = APS.rng(5);
          g.col('#1C3944').push().T(0, 0, -120).profile(ridge(-260, 260, 90, function (x) { return 9 + n1(x * 0.5) * 7 + 5 * Math.exp(-Math.pow((x + 60) / 50, 2)); }), 0, 1).pop();
          g.col('#0D2029').push().T(0, 0, -78).profile(ridge(-200, 200, 110, function (x) { return 3.2 + n2(x) * 2.6 + 3.5 * Math.exp(-Math.pow((x - 34) / 22, 2)); }), 0, 1).pop();
          g.col('#081820');
          for (i = 0; i < 46; i++) { var x = -90 + r() * 180, h = 2.5 + r() * 3.5; g.push().T(x, 0.8, -74 + r() * 3).cone(1.1 + r() * 0.8, h, 6).pop(); }
          for (i = 0; i < 11; i++) { var lx = -70 + r() * 140; g.glow(lx, 1.1 + r() * 1.5, -73, i % 3 ? '#FFC27A' : '#FFE6C0', 1.5 + r()); }
          /* pavilion on the far shore */
          g.col('#0A1C24').push().T(-30, 0, -72).boxB(9, 2.2, 4).pop().push().T(-30, 2.2, -72).lathe([[5.6, 0], [3, 1.4], [0.3, 3.4], [0, 4.6]], 4).pop();
          g.glow(-30, 1.4, -69.8, '#FFB45A', 3.2);
          /* jetty */
          for (i = 0; i < 22; i++) g.col(i % 2 ? '#2A241E' : '#241F1A').push().T(10.4, 0.62, 30 - i * 0.82).boxB(2.6, 0.12, 0.74).pop();
          for (i = 0; i < 6; i++) for (var k = -1; k <= 1; k += 2) g.col('#1A1612').push().T(10.4 + k * 1.2, 0, 29 - i * 3.3).cyl(0.13, 0.13, i === 5 ? 2.8 : 1.15, 7).pop();
          g.col('#FFD9A0').emi(1.3).push().T(9.2, 2.8, 12.5).boxB(0.3, 0.42, 0.3).pop().emi(0); g.glow(9.2, 3.0, 12.5, '#FFB45A', 2.6);
          /* boat */
          g.col('#14100E').push().T(2.8, 0.42, 3).RY(0.5).S(2.5, 0.62, 0.75).lathe([[0, -1], [0.7, -0.72], [1, 0], [0.9, 0], [0.62, -0.62], [0, -0.86]], 14).pop();
          g.col('#14100E').push().T(2.8, 0.3, 3).cyl(0.035, 0.035, 1.5, 5).pop();
          g.col('#FFD9A0').emi(1.3).push().T(2.8, 1.75, 3).boxB(0.24, 0.32, 0.24).pop().emi(0); g.glow(2.8, 1.9, 3, '#FFB45A', 2.2);
          return [{ g: g }];
        },
        sky: { top: '#061219', mid: '#1B4350', bot: '#EDB083', midP: 0.2, g1: '#8E6E5C', gm: '#143039', g2: '#040E14', gmP: 0.16, stars: 0.55 },
        shade: { L: [0, 0.3, -1], LC: '#3A2A22', ambS: '#1A2C34', ambG: '#0C161A', fog: ['#2A4E58', 0.0035], bk: 0.0012, burst: 0.9 },
        cam: cam({ eye: [-3, 2.4, 31], target: [-3, 5.0, 0], fov: 44, drift: [0.9, 0.08], par: [1.2, 0.2] }, { eye: [0, 3.0, 31], target: [0, 2.6, 0], fov: 58, drift: [0.5, 0.08] }),
        show: { period: 15, events: [
          { at: 0.0, type: 'willow', p: [2, 22, -40], col: ['#FFF1D0', '#E8A850'], scale: 2.2 },
          { at: 5.2, type: 'ring', p: [5, 19, -40], col: ['#A8E8E0', '#4FA8A8'], inner: { col: ['#FFFFFF', '#CFE8E8'] }, scale: 1.8 },
          { at: 10.1, type: 'chrys', p: [-2, 23, -40], col: ['#FFFFFF', '#C8D8E0'], scale: 1.9 }] },
        fx: { mirrorY: 0, mirrorDim: 0.42, size: 1.8 },
        tap: { z: -40, minY: 12, scale: 1.4, types: ['willow', 'ring', 'chrys'], cols: [['#FFF1D0', '#E8A850'], ['#A8E8E0', '#4FA8A8'], ['#FFFFFF', '#C8D8E0']] }
      },
      stage: {
        lift: 0.16,
        sky: { top: '#061219', mid: '#1B4350', bot: '#C99A7A', midP: 0.25, g1: '#6E5A50', gm: '#123039', g2: '#050F15', gmP: 0.2, stars: 0.4 },
        shade: { L: [-0.3, 0.6, 0.7], LC: '#C8B8A0', ambS: '#4A5A60', ambG: '#1E2A2E', spec: 0.1 },
        plinth: function (G) {
          for (var i = -3; i <= 3; i++) G.col(i % 2 ? '#3A322A' : '#332C25').push().T(i * 0.5, 0.04, 0).boxB(0.46, 0.12, 2.6).pop();
          for (i = -1; i <= 1; i += 2) for (var k = -1; k <= 1; k += 2) G.col('#221C17').push().T(i * 1.5, 0, k * 1.0).cyl(0.1, 0.1, 0.42, 7).pop();
        },
        fx: { mirrorY: 0, mirrorDim: 0.4, size: 0.8 },
        cols: [['#FFF1D0', '#E8A850'], ['#A8E8E0', '#4FA8A8'], ['#FFFFFF', '#C8D8E0']]
      }
    });
  })();

  /* ------------------------------------------------------------------ 5 */
  (function () {
    APS.themes.push({
      slug: 'rooftop-city', name: 'Rooftop city', light: false, meta: '#0B1226',
      hero: {
        still: 8.15,
        build: function () {
          var g = new Geo(), r = APS.rng(11), rows = [8, -5, -19, -34, -52, -72], i, k, m;
          var cols = ['#161D31', '#1B2338', '#121829', '#20283E', '#191F2E'], warm = ['#FFC66B', '#FFE2A8', '#FFB04A', '#FFD98A'];
          g.col('#0B0F1A').disc(300, 32);
          for (i = 0; i < rows.length; i++) {
            var x = -95 - r() * 6, z = rows[i];
            while (x < 95) {
              var w = 5 + r() * 6, d = 6 + r() * 4, h = 7 + i * 2.6 + r() * (4 + i * 2.2); if (r() > 0.86 && i > 1) h *= 1.35; h = Math.min(h, 29);
              if (i === 0) h = Math.min(h, 12.5);
              g.emi(0).col(cols[(r() * cols.length) | 0]).push().T(x + w / 2, 0, z).boxB(w, h, d).pop();
              if (r() > 0.4) g.col('#0E1424').push().T(x + w * (0.3 + r() * 0.4), h, z).boxB(1.6, 1.3, 1.6).pop();
              if (r() > 0.6) g.col('#0A0D16').push().T(x + w * (0.2 + r() * 0.6), h, z + 1).cyl(0.7, 0.7, 1.2, 8).pop();
              var nc = Math.max(2, Math.floor(w / 1.35)), nr = Math.max(2, Math.floor(h / 1.7)), cw = w / nc, ch = h / nr, lit = 0.25 + r() * 0.3;
              for (k = 0; k < nc; k++) for (m = 0; m < nr; m++) {
                var on = r() < lit, sk = r();
                if (!on && sk > 0.3) continue;
                var wx = x + (k + 0.5) * cw, wy = (m + 0.5) * ch + 0.2, wz = z + d / 2 + 0.04, ww = cw * 0.3, wh = ch * 0.3;
                g.col(on ? (r() > 0.85 ? '#A9D6FF' : warm[(r() * 4) | 0]) : '#080C16').emi(on ? 1 : 0);
                g.quad([wx - ww, wy - wh, wz], [wx + ww, wy - wh, wz], [wx + ww, wy + wh, wz], [wx - ww, wy + wh, wz]);
              }
              x += w + 0.8 + r() * 1.6;
            }
          }
          g.emi(0).col('#0C1222').push().T(0, 0, -100).profile(ridge(-220, 220, 120, function (xx) { return 14 + Math.floor(noise(3)(xx * 2.1) * 3) * 6 + (Math.abs(xx % 23) < 4 ? 14 : 0); }), 0, 1).pop();
          /* our own roof: floor, parapet, tank, festoon lights */
          g.col('#1A2030').push().T(0, 11.5, 31).box(70, 0.3, 18).pop();
          g.col('#1E2436').push().T(0, 11.6, 22.2).boxB(70, 2.7, 0.6).pop();
          g.col('#39415A').push().T(0, 14.3, 22.2).boxB(70, 0.12, 0.9).pop();
          g.col('#0D0D12').push().T(9.6, 15.5, 22.3).lathe([[0, 0], [1.25, 0], [1.3, 0.2], [1.3, 1.7], [1.05, 2.05], [0.4, 2.15], [0.4, 2.3], [0, 2.3]], 18).pop();
          g.col('#2A3145').push().T(9.6, 14.42, 22.3).boxB(2.9, 1.08, 1.4).pop();
          g.col('#11151F').push().T(-11, 14.4, 22.4).cyl(0.06, 0.06, 3.4, 6).pop();
          var wire = [];
          for (i = 0; i <= 22; i++) { var u = i / 22, lx = -11 + u * 19.2, ly = 17.7 - Math.sin(u * PI) * 1.3 - u * 0.2; wire.push([lx, ly, 22.4]); if (i > 0 && i < 22) g.glow(lx, ly - 0.12, 22.45, ['#FFD27A', '#FF8FA8', '#8FE0D0', '#FFD27A'][i % 4], 0.42); }
          g.col('#0A0C12').tube(wire, 0.02, 4);
          return [{ g: g }];
        },
        sky: { top: '#050916', mid: '#0E2238', bot: '#7A4A2E', midP: 0.2, g1: '#0B0F1A', g2: '#0B0F1A', stars: 0.5 },
        shade: { L: [0.3, 0.6, 0.6], LC: '#2A3350', ambS: '#1E2848', ambG: '#201814', fog: ['#1C2438', 0.0055], bk: 0.0016, burst: 1.5 },
        cam: cam({ eye: [0, 14.75, 30.2], target: [0, 15.2, 0], fov: 52, drift: [0.4, 0.04], par: [0.8, 0.1] }, { eye: [0, 14.75, 30.2], target: [0, 15.6, 0], fov: 64, drift: [0.25, 0.04], par: [0.5, 0.1] }),
        show: { period: 11, events: [
          { at: 0.0, type: 'peony', p: [-22, 38, -45], col: ['#FF7AA2', '#E0245E'], scale: 1.9 },
          { at: 0.8, type: 'chrys', p: [5, 41, -48], col: ['#FFF1C8', '#F2B64A'], scale: 2.0 },
          { at: 1.7, type: 'ring', p: [21, 35, -42], col: ['#8FE8FF', '#2FA8D8'], inner: { col: ['#FFFFFF', '#CFEFFF'] }, scale: 1.7 },
          { at: 2.6, type: 'palm', p: [-9, 34, -38], col: ['#FFE2A0', '#E8A23A'], scale: 1.5 },
          { at: 3.4, type: 'crackle', p: [12, 43, -50], col: ['#FFFFFF', '#FFE2A0'], scale: 1.9 },
          { at: 5.0, type: 'willow', p: [2, 42, -44], col: ['#FFEFC0', '#E8A23A'], scale: 2.2 },
          { at: 5.9, type: 'peony', p: [-13, 39, -46], col: ['#9DFFB0', '#2FBF6A'], scale: 1.9 },
          { at: 6.5, type: 'chrys', p: [14, 37, -46], col: ['#FFB0C8', '#E0245E'], scale: 1.9 },
          { at: 7.6, type: 'peony', p: [26, 41, -46], col: ['#FFB07A', '#F0502A'], scale: 1.8 },
          { at: 8.4, type: 'ring', p: [-4, 36, -40], col: ['#FF7AA2', '#E0245E'], inner: { col: ['#FFE2A0'] }, scale: 1.6 },
          { at: 9.2, type: 'chrys', p: [-28, 34, -42], col: ['#8FE8FF', '#2FA8D8'], scale: 1.7 }] },
        tap: { z: -44, minY: 32, scale: 1.7, types: ['peony', 'chrys', 'ring', 'palm'], cols: [['#FF7AA2', '#E0245E'], ['#FFF1C8', '#F2B64A'], ['#8FE8FF', '#2FA8D8'], ['#9DFFB0', '#2FBF6A']] }
      },
      stage: {
        sky: { top: '#050916', mid: '#0E2238', bot: '#6A4230', midP: 0.3, g1: '#141A2A', g2: '#0A0E18', stars: 0.4 },
        shade: { L: [0.4, 0.7, 0.6], LC: '#FFD9A8', ambS: '#3A4668', ambG: '#2A2420', rim: '#22304A', spec: 0.12 },
        plinth: function (G) {
          G.col('#59607A').push().T(0, -0.6, 0).boxB(2.7, 0.6, 2.7).pop();
          G.col('#FFC83D').push().T(0, -0.13, 0).boxB(2.74, 0.09, 2.74).pop();
          G.col('#3D4358').push().T(0, -0.62, 0).boxB(3.1, 0.1, 3.1).pop();
        },
        cols: [['#FF7AA2', '#E0245E'], ['#FFF1C8', '#F2B64A'], ['#8FE8FF', '#2FA8D8'], ['#9DFFB0', '#2FBF6A']]
      }
    });
  })();

  /* ------------------------------------------------------------------ 6 */
  (function () {
    var CORAL = '#EE6C4D', MUST = '#F2B134', NAVY = '#1D3557', TEAL = '#2A9D8F', WH = '#FFFFFF';
    var POP = [{ at: 0, p: [-5.8, 18.6, -4], c: [CORAL, NAVY] }, { at: 3, p: [4.4, 17.2, -3], c: [NAVY, MUST] }, { at: 6, p: [-0.6, 23.6, -5], c: [TEAL, WH] }];
    function rosette(c1, c2) {
      var g = new Geo(), i;
      for (i = 0; i < 16; i++) {
        var L = i % 2 ? 1.75 : 2.7;
        g.col(i % 2 ? c2 : c1).push().RZ(i * PI / 8).T(0, 0, i % 2 ? 0.06 : 0).fan([[-0.26, 0.5], [0.26, 0.5], [0, L]], 0.05, 0, 0.9).pop();
      }
      g.col(WH).push().T(0, 0, 0.14).RX(PI / 2).cyl(0.62, 0.62, 0.06, 20).pop();
      g.col(c2).push().T(0, 0, 0.2).RX(PI / 2).cyl(0.3, 0.3, 0.06, 16).pop();
      return g;
    }
    function popScale(t, at) {
      var lt = ((t - at - 0.75) % 9 + 9) % 9;
      if (lt < 0.3) { var u = lt / 0.3; return 1 + 1.7 * Math.pow(u - 1, 3) + 0.7 * Math.pow(u - 1, 2); }
      if (lt < 7.4) return 1; if (lt < 7.9) return 1 - (lt - 7.4) / 0.5 + 0.0001; return 0.0001;
    }
    function cloud(g, x, y, z, s) {
      var b = [[0, 0, 1.5], [1.7, 0.25, 1.15], [-1.7, 0.1, 1.05], [3.0, -0.25, 0.75], [-2.9, -0.3, 0.7], [0.7, 0.9, 1.0]];
      b.forEach(function (c) { g.col('#D3E6EA').push().T(x + c[0] * s + 0.18, y + c[1] * s - 0.22, z - 0.25).RX(PI / 2).cyl(c[2] * s, c[2] * s, 0.08, 20).pop(); });
      b.forEach(function (c) { g.col(WH).push().T(x + c[0] * s, y + c[1] * s, z).RX(PI / 2).cyl(c[2] * s, c[2] * s, 0.08, 20).pop(); });
      g.col(WH).push().T(x, y - 0.75 * s, z).box(6.4 * s, 1.1 * s, 0.08).pop();
    }
    function house(g, x, y, z, w, h, wall, roof) {
      g.col(wall).push().T(x, y, z).boxB(w, h, 0.5).pop();
      g.col(roof).push().T(x, y + h, z).fan([[-w * 0.62, 0], [w * 0.62, 0], [0, w * 0.55]], 0.6, 0, 0.1).pop();
      g.col(NAVY).push().T(x - w * 0.2, y + h * 0.18, z + 0.27).boxB(w * 0.22, h * 0.45, 0.04).pop();
      g.col(MUST).push().T(x + w * 0.2, y + h * 0.45, z + 0.27).boxB(w * 0.2, w * 0.2, 0.04).pop();
    }
    APS.themes.push({
      slug: 'paper-sky', name: 'Paper sky', light: true, meta: '#BFE3EA',
      hero: {
        groundY: -6, still: 7.6,
        build: function () {
          var g = new Geo(), sun = new Geo(), cl = new Geo(), i, f1 = noise(2.1), f2 = noise(6.3), f3 = noise(9.4);
          function hill(z, col, sh, f) {
            g.col(sh).push().T(0.25, -0.3, z - 0.3).profile(ridge(-60, 60, 80, f), -30, 0.1).pop();
            g.col(col).push().T(0, 0, z).profile(ridge(-60, 60, 80, f), -30, 0.3).pop();
          }
          var hb = function (x) { return 7.2 + f1(x * 1.6) * 2.4; }, hm = function (x) { return 3.8 + f2(x * 1.9) * 1.9; }, hf = function (x) { return 0.2 + f3(x * 1.5) * 1.5; };
          hill(-9, '#8EC3B0', '#77AE9B', hb); hill(-4, '#4FA58D', '#3F8F79', hm); hill(1.5, '#2C7F6E', '#236B5C', hf);
          house(g, -8.4, hm(-8.4) - 0.3, -3.5, 2.6, 2.2, WH, CORAL); house(g, -5.2, hm(-5.2) - 0.3, -3.4, 2.0, 3.0, '#F7E3C4', NAVY);
          house(g, 6.2, hm(6.2) - 0.3, -3.5, 2.4, 2.1, WH, MUST); house(g, 9.2, hm(9.2) - 0.3, -3.4, 1.9, 2.9, '#F7E3C4', CORAL); house(g, 1.2, hm(1.2) - 0.3, -3.5, 2.1, 1.8, WH, TEAL);
          [-11.6, -2.6, 3.4, 11.6, 13.2, -14.5, 15.5, -17].forEach(function (x, k) { g.col(k % 2 ? '#1F6B5C' : '#35917C').push().T(x, hm(x) - 0.2, -3.3).cone(0.7, 2.2 + (k % 3) * 0.5, 4).pop(); });
          [-8.5, -3.4, 2.2, 6.5, 10.5, -12.5].forEach(function (x, k) { g.col(k % 2 ? '#1D5E52' : '#256F60').push().T(x, hf(x) - 0.2, 2).cone(0.9, 2.6 + (k % 2) * 0.8, 4).pop(); });
          /* dashed stitch trails under each paper burst */
          POP.forEach(function (p) { for (i = 0; i < 9; i++) { var u = i / 9; g.col(NAVY).push().T(p.p[0] * (0.9 + 0.1 * u) + Math.sin(u * 3) * 0.3, 3 + (p.p[1] - 6.2) * u, p.p[2] - 0.2).RZ(Math.cos(u * 3) * 0.2).box(0.09, 0.5, 0.03).pop(); } });
          sun.col('#F6A13A').push().RX(PI / 2).cyl(2.0, 2.0, 0.1, 36).pop();
          for (i = 0; i < 14; i++) sun.col(i % 2 ? '#F6A13A' : MUST).push().RZ(i * PI / 7).fan([[-0.36, 2.45], [0.36, 2.45], [0, 3.6]], 0.08, 0, 2.8).pop();
          cloud(cl, -11.5, 17.2, -8, 1.0); cloud(cl, 5.6, 21.3, -10, 0.85); cloud(cl, -3.2, 9.6, -6.5, 0.6); cloud(cl, 12.5, 11.5, -7, 0.8); cloud(cl, -16, 9.5, -7.5, 0.7);
          var parts = [{ g: g }, { g: sun, mat: function (t) { return M.mul(M.T(11.5, 19.6, -13), M.RZ(t * 0.06)); } }, { g: cl, mat: function (t) { return M.T(Math.sin(t * 0.07) * 1.2, 0, 0); } }];
          POP.forEach(function (p, k) {
            parts.push({ g: rosette(p.c[0], p.c[1]), mat: function (t) { var s = popScale(t, p.at); return M.mul(M.mul(M.T(p.p[0], p.p[1], p.p[2]), M.S(s, s, s)), M.RZ(t * 0.12 + k)); } });
          });
          return parts;
        },
        sky: { top: '#A9D8E6', mid: '#BFE3EA', bot: '#D6EEF0', g1: '#2C7F6E', g2: '#2C7F6E', grain: 0.035, horizon: false },
        shade: { mode: 'paper', L: [-0.35, 0.7, 0.6], LC: '#7A7A7A', ambG: '#8C8C8C', grain: 0.09, burst: 0 },
        cam: cam({ eye: [-6.5, 5.5, 30], target: [-6.5, 8.6, 0], fov: 44, drift: [0.8, 0.2], par: [1.4, 0.5] }, { eye: [0, 5, 31], target: [0, 9.6, 0], fov: 60, drift: [0.5, 0.2] }),
        show: { period: 9, events: POP.map(function (p) { return { at: p.at, type: 'confetti', p: p.p, from: [p.p[0] * 0.9, 3, p.p[2]], rise: 0.75, col: p.c, scale: 0.5 }; }) },
        fx: { blend: 'normal', soft: -1, hot: 0, size: 1.5, minPx: 2.4 },
        tap: { z: -4, minY: 7, fromY: 2, scale: 0.45, types: ['confetti'], cols: [[CORAL, MUST], [NAVY, TEAL], [MUST, WH], [TEAL, CORAL]] }
      },
      stage: {
        sky: { top: '#A9D8E6', mid: '#BFE3EA', bot: '#D6EEF0', g1: '#D6EEF0', g2: '#BFE3EA', grain: 0.035, horizon: false },
        shade: { mode: 'paper', L: [-0.35, 0.7, 0.6], LC: '#7A7A7A', ambG: '#8C8C8C', grain: 0.09, burst: 0 },
        plinth: function (G) {
          G.col(WH).push().T(0, -0.16, 0).lathe([[1.25, 0], [1.25, 0.16], [0, 0.16]], 36).pop();
          G.col(MUST).push().T(0, -0.32, 0).lathe([[1.6, 0], [1.6, 0.16], [0, 0.16]], 36).pop();
          G.col(CORAL).push().T(0, -0.48, 0).lathe([[1.95, 0], [1.95, 0.16], [0, 0.16]], 36).pop();
        },
        fx: { blend: 'normal', soft: -1, hot: 0, size: 1.0, minPx: 2.5 }, cols: [[CORAL, MUST], [NAVY, TEAL], [MUST, CORAL], [TEAL, NAVY]]
      }
    });
  })();

  /* ------------------------------------------------------------------ 7 */
  (function () {
    var FIELD = '#EE3A14', SPIN = 7;
    APS.themes.push({
      slug: 'chakkar', name: 'Chakkar', light: false, meta: '#EE3A14',
      hero: {
        still: 4.0,
        build: function () {
          var g = new Geo(), c = new Geo();
          g.col('#D52F0C').push().T(0, 0.02, 0).disc(3.0, 48).pop();
          [[4.6, 4.72], [6.6, 6.7], [9.2, 9.28], [12.6, 12.67], [17, 17.06]].forEach(function (r, i) { g.col('#D8320E').push().T(0, 0.02 + i * 0.01, 0).ring(r[0], r[1], 72).pop(); });
          c.push().T(0, 0.3, 0).RX(-PI / 2);
          B.coil(c, 2.45, 4.6, 0.2, ['#1A0500', '#1A0500', '#FFD23A'], '#FFF3B0');
          c.pop();
          c.glow(2.3, 0.4, 0, '#FFF3B0', 3); c.glow(-2.3, 0.4, 0, '#FFF3B0', 3);
          return [{ g: g }, { g: c, mat: function (t) { return M.RY(-t * SPIN); } }];
        },
        sky: { top: FIELD, mid: FIELD, bot: FIELD, g1: FIELD, g2: FIELD, horizon: false, glow: { w: [0, 0.3, 0], r: 0.55, col: '#FF9A1A', s: 0.42 } },
        shade: { mode: 'toon', L: [0.2, 1, 0.3], ambG: '#9A8478' },
        cam: cam({ eye: [-5.4, 10.5, 10.6], target: [-5.4, 0, -2.6], fov: 50, near: 2, drift: [0.3, 0.2], par: [0.8, 0.5] }, { eye: [0, 17, 13.5], target: [0, 0, -10], fov: 66, near: 2, drift: [0.2, 0.2] }),
        show: { period: 10, events: [
          { loop: true, type: 'spinner', p: [0, 0.35, 0], scale: 2.5, rad: 0.98, spin: SPIN, col: ['#FFF8D0', '#FFB81F'], life: 1.3 },
          { loop: true, type: 'sparkle', p: [0, 0.5, 0], scale: 1.1, col: ['#FFFFFF', '#FFE27A'] }] },
        fx: { size: 1.8 },
        tap: { mode: 'ground', y: 0.2, scale: 0.75, types: ['spinner', 'fountain'], cols: [['#FFF8D0', '#FFB81F'], ['#FFFFFF', '#FFE27A']] }
      },
      stage: {
        sky: { top: FIELD, mid: FIELD, bot: FIELD, g1: FIELD, g2: FIELD, horizon: false, glow: { p: [0, -0.1], r: 0.42, col: '#FF9A1A', s: 0.3 } },
        shade: { mode: 'toon', L: [-0.3, 0.8, 0.6], ambG: '#A08C80' },
        plinth: function (G) { G.col('#1A0500').push().T(0, -0.12, 0).lathe([[1.55, 0], [1.55, 0.12], [0, 0.12]], 48).pop(); G.col('#D52F0C').push().T(0, -0.13, 0).disc(2.1, 48).pop(); },
        cols: [['#FFF8D0', '#FFB81F'], ['#FFFFFF', '#FFE27A'], ['#FFF8D0', '#FFD23A']]
      }
    });
  })();

  /* ------------------------------------------------------------------ 8 */
  (function () {
    var WALL = '#F3F2EE', X0 = -2.5, X1 = 9.5, Y0 = 1.0, Y1 = 8.2, WZ = -8;
    APS.themes.push({
      slug: 'showroom', name: 'Showroom', light: true, meta: '#F3F2EE',
      hero: {
        still: 3.15,
        build: function () {
          var g = new Geo(), sh = new Geo(), i;
          g.col('#E9E7E1').emi(0.55).quad([-70, 0, 40], [70, 0, 40], [70, 0, WZ], [-70, 0, WZ]).emi(0);
          g.col(WALL).emi(0.82).push().T((X0 - 70) / 2, 0, WZ - 0.3).boxB(X0 + 70, 16, 0.6).pop().push().T((X1 + 70) / 2, 0, WZ - 0.3).boxB(70 - X1, 16, 0.6).pop();
          g.push().T((X0 + X1) / 2, 0, WZ - 0.3).boxB(X1 - X0, Y0, 0.6).pop().push().T((X0 + X1) / 2, Y1, WZ - 0.3).boxB(X1 - X0, 16 - Y1, 0.6).pop().emi(0);
          g.col('#D8D6D0').push().T(0, 0, WZ + 0.06).boxB(140, 0.22, 0.1).pop();
          g.col('#26282C');
          g.push().T(0, 0, WZ - 0.3).ribbon([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], 0.14, 0.2, true).pop();
          [1.5, 5.5].forEach(function (x) { g.push().T(x, Y0, WZ - 0.3).boxB(0.09, Y1 - Y0, 0.16).pop(); });
          /* far skyline seen through the window */
          g.col('#0A101C').push().T(0, 0, -90).profile(ridge(-120, 160, 90, function (x) { return 3 + Math.floor(noise(8)(x * 2.3) * 3) * 2.2; }), -2, 1).pop();
          var r = APS.rng(4); for (i = 0; i < 26; i++) g.glow(-40 + r() * 120, 1 + r() * 3.5, -88, i % 4 ? '#FFC98A' : '#BFE0FF', 1.1);
          /* plinths and what stands on them */
          var pl = [[-1.2, -3.6, 1.5, B.rocketStand, 1.15], [1.7, -2.3, 1.0, function (G) { B.flowerpot(G, 1.3); }, 1], [4.3, -3.8, 1.8, B.cake, 1.0], [6.9, -2.1, 1.2, B.chakkarStand, 1.05], [9.4, -3.5, 1.6, B.sparklers, 1.0]];
          pl.forEach(function (p, k) {
            g.col('#FBFBF9').push().T(p[0], 0, p[1]).boxB(1.55, p[2], 1.55).pop();
            g.push().T(p[0], p[2], p[1]).RY(0.5 + k * 0.9).S(p[4], p[4], p[4]); p[3](g); g.pop();
            for (i = 0; i < 4; i++) { var e = 0.9 + i * 0.16; sh.col('#000000').quad([p[0] - e + 0.25, 0.012 + i * 0.002, p[1] + e], [p[0] + e + 0.25, 0.012 + i * 0.002, p[1] + e], [p[0] + e + 0.25, 0.012 + i * 0.002, p[1] - e], [p[0] - e + 0.25, 0.012 + i * 0.002, p[1] - e]); }
          });
          return [{ g: g }, { g: sh, blend: 'alpha', alpha: 0.035 }];
        },
        sky: { top: '#070D1C', mid: '#132444', bot: '#2C4A6E', midP: 0.5, g1: '#0C1420', g2: '#0C1420', stars: 0.6 },
        shade: { L: [-0.35, 0.85, 0.5], LC: '#A8A49E', ambS: '#9C9C9E', ambG: '#7E7A76', spec: 0.35, bk: 0.0009, burst: 0.9 },
        cam: cam({ eye: [-2.2, 3.3, 13.5], target: [-0.4, 4.1, -4], fov: 40, drift: [0.4, 0.08], par: [0.8, 0.25] }, { eye: [3.8, 3.6, 19], target: [3.8, 4.0, -4], fov: 34, drift: [0.3, 0.08] }),
        show: { period: 9, events: [
          { at: 0.0, type: 'peony', p: [6, 10.4, -45], col: ['#FFD98A', '#F2A23A'], scale: 1.0, rise: 0.9 },
          { at: 1.5, type: 'chrys', p: [15, 11.6, -45], col: ['#FFB0C8', '#E0245E'], scale: 1.0, rise: 0.9 },
          { at: 3.3, type: 'ring', p: [10, 8.6, -45], col: ['#A8E8FF', '#2FA8D8'], inner: { col: ['#FFFFFF'] }, scale: 0.9, rise: 0.9 },
          { at: 4.9, type: 'willow', p: [7, 12.2, -45], col: ['#FFF1C8', '#F2B64A'], scale: 1.1, rise: 0.9 },
          { at: 6.4, type: 'peony', p: [14, 9.4, -45], col: ['#9DFFB0', '#2FBF6A'], scale: 0.9, rise: 0.9 }] },
        fx: { size: 1.5 },
        tap: { z: -45, minY: 6, fromY: -2, scale: 0.9, types: ['peony', 'chrys', 'ring'], cols: [['#FFD98A', '#F2A23A'], ['#FFB0C8', '#E0245E'], ['#A8E8FF', '#2FA8D8']] }
      },
      stage: {
        sky: { top: '#F6F5F2', mid: '#F3F2EE', bot: '#ECEAE5', g1: '#DAD8D2', g2: '#E6E4DE', midP: 0.5 },
        shade: { L: [-0.35, 0.85, 0.5], LC: '#A8A49E', ambS: '#9C9C9E', ambG: '#7E7A76', spec: 0.35, burst: 0 },
        plinth: function (G) { G.col('#FBFBF9').push().T(0, -1.2, 0).boxB(2.5, 1.2, 2.5).pop(); },
        fx: { blend: 'normal', soft: 0, hot: 0, size: 0.8, minPx: 2.2 }, cols: [['#E8900C', '#D85A00'], ['#D81E5B', '#A8123F'], ['#1F4FB4', '#163A86']]
      }
    });
  })();

  /* ------------------------------------------------------------------ 9 */
  (function () {
    /* POPPERZ, built from ribbons; every letter is 5.8 units tall */
    function letters(g) {
      function arc(cx, cy, r, n) { var q = [], i, a; for (i = 0; i <= n; i++) { a = PI / 2 - i * PI / n; q.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return q; }
      function stem() { g.ribbon([[0, 0], [0, 5.8]], 0.95, 1.0); }
      function P() { stem(); g.ribbon([[0, 5.32]].concat(arc(1.2, 4.07, 1.25, 12), [[0, 2.82]]), 0.95, 1.0); }
      function O() { var q = [], i, a; for (i = 0; i <= 28; i++) { a = i * 2 * PI / 28; q.push([1.6 + Math.cos(a) * 1.6, 2.9 + Math.sin(a) * 2.45]); } g.ribbon(q, 0.95, 1.0); }
      function E() { stem(); [0.48, 2.9, 5.32].forEach(function (y) { g.ribbon([[0, y], [2.4, y]], 0.95, 1.0); }); }
      function R() { P(); g.ribbon([[1.0, 2.8], [2.5, 0]], 0.95, 1.0); }
      function Z() { g.ribbon([[0, 5.32], [2.8, 5.32]], 0.95, 1.0).ribbon([[2.6, 5.2], [0.2, 0.6]], 0.95, 1.0).ribbon([[0, 0.48], [2.8, 0.48]], 0.95, 1.0); }
      var x = 0; [[P, 3.6], [O, 4.7], [P, 3.9], [P, 3.9], [E, 3.7], [R, 3.9], [Z, 2.8]].forEach(function (l) { g.push().T(x, 0, 0); l[0](); g.pop(); x += l[1]; });
    }
    function beam() { var g = new Geo(); g.col('#FFFFFF').emi(1).lathe([[0.25, 0], [4.2, 70]], 14); return g; }
    APS.themes.push({
      slug: 'silver-screen', name: 'Silver screen', light: false, sat: 0, meta: '#000000',
      hero: {
        still: 3.3,
        build: function () {
          var g = new Geo(), i, r = APS.rng(9), hf = function (x) { return 1.2 + 7.4 * Math.exp(-Math.pow(x / 30, 2)) + noise(3.3)(x * 2) * 0.5; };
          g.col('#181818').push().T(0, 0, -14).profile(ridge(-120, 120, 90, hf), -4, 16).pop();
          g.col('#0C0C0C').push().T(0, 0, 6).profile(ridge(-120, 120, 60, function (x) { return 1.1 + noise(7)(x * 1.6) * 0.7; }), -4, 14).pop();
          g.push().T(-12.6, 8.1, -8).S(0.96, 1.2, 1).col('#EDEDED').emi(0.3); letters(g); g.emi(0).pop();
          g.col('#3A3A3A'); for (i = 0; i < 9; i++) g.push().T(-9 + i * 2.3, 5.2, -9.1).boxB(0.14, 6 + (i % 2) * 4, 0.14).pop();
          for (i = 0; i < 46; i++) { var x = -44 + i * 1.95 + r() * 0.7, s = 0.85 + r() * 0.35; g.col('#050505').push().T(x, 0.9, 21).boxB(1.25 * s, 1.5 * s, 0.5).pop().push().T(x, 0.9 + 1.95 * s, 21).sphere(0.52 * s, 8).pop(); }
          g.push().T(-27, 0, 12); B.palm(g, 15, 2, '#060606', '#060606'); g.pop();
          g.push().T(29, 0, 10).RY(2.5); B.palm(g, 17, 1.8, '#060606', '#060606'); g.pop();
          g.push().T(-35, 0, 8).RY(4); B.palm(g, 12, 1.5, '#060606', '#060606'); g.pop();
          g.col('#2A2A2A').push().T(-21, 3.4, -3).cyl(0.9, 0.7, 1.1, 10).pop().push().T(23, 2.6, -2).cyl(0.9, 0.7, 1.1, 10).pop();
          return [{ g: g },
            { g: beam(), blend: 'add', alpha: 0.075, mat: function (t) { return M.mul(M.mul(M.T(-21, 4.2, -3), M.RZ(-0.55 + Math.sin(t * 0.33) * 0.3)), M.RX(-0.25)); } },
            { g: beam(), blend: 'add', alpha: 0.075, mat: function (t) { return M.mul(M.mul(M.T(23, 3.4, -2), M.RZ(0.6 + Math.sin(t * 0.27 + 2) * 0.3)), M.RX(-0.2)); } }];
        },
        sky: { top: '#000000', mid: '#080808', bot: '#262626', midP: 0.4, g1: '#050505', g2: '#000000', stars: 0.7, grain: 0.07, vig: 0.55 },
        shade: { L: [-0.5, 0.5, 0.7], LC: '#6A6A6A', ambS: '#262626', ambG: '#141414', rim: '#2A2A2A', fog: ['#0A0A0A', 0.004], bk: 0.0016, burst: 1.7 },
        cam: cam({ eye: [0, 5, 41], target: [0, 13.2, 0], fov: 35, drift: [1.0, 0.15], par: [1.4, 0.3] }, { eye: [0, 5, 46], target: [0, 14.5, 0], fov: 46, drift: [0.6, 0.15] }),
        show: { period: 12, events: [
          { at: 0.0, type: 'willow', p: [14, 30, -32], col: ['#FFFFFF', '#C8C8C8'], scale: 2.4 },
          { at: 1.0, type: 'chrys', p: [-17, 27, -30], col: ['#FFFFFF', '#A8A8A8'], scale: 2.2 },
          { at: 1.7, type: 'chrys', p: [1, 31, -30], col: ['#FFFFFF', '#B8B8B8'], scale: 2.3 },
          { at: 4.2, type: 'crackle', p: [-4, 30, -34], col: ['#FFFFFF', '#DDDDDD'], scale: 1.9 },
          { at: 5.8, type: 'peony', p: [-22, 24, -28], col: ['#FFFFFF', '#999999'], scale: 1.6 },
          { at: 7.2, type: 'ring', p: [20, 25, -30], col: ['#FFFFFF', '#BBBBBB'], inner: { col: ['#DDDDDD'] }, scale: 1.8 },
          { at: 8.0, type: 'willow', p: [-9, 30, -30], col: ['#FFFFFF', '#C8C8C8'], scale: 2.3 },
          { at: 9.3, type: 'chrys', p: [18, 27, -30], col: ['#FFFFFF', '#A8A8A8'], scale: 2.0 }] },
        tap: { z: -30, minY: 20, scale: 1.8, types: ['chrys', 'willow', 'crackle'], cols: [['#FFFFFF', '#A8A8A8']] }
      },
      stage: {
        sky: { top: '#000000', mid: '#0A0A0A', bot: '#1E1E1E', g1: '#161616', g2: '#000000', grain: 0.07, vig: 0.6, glow: { p: [0, 0.1], r: 0.6, col: '#3A3A3A', s: 0.5 } },
        shade: { L: [-0.5, 0.7, 0.6], LC: '#D8D8D8', ambS: '#3A3A3A', ambG: '#161616', rim: '#555555', spec: 0.5 },
        plinth: function (G) {
          G.col('#8C8C8C').push().T(0, -0.5, 0).lathe([[0, 0], [1.5, 0], [1.5, 0.06], [0.5, 0.06], [0.5, 0.44], [1.5, 0.44], [1.5, 0.5], [0, 0.5]], 40).pop();
          for (var i = 0; i < 5; i++) { var a = i * PI * 2 / 5; G.col('#1A1A1A').push().T(Math.cos(a) * 0.95, 0.004, Math.sin(a) * 0.95).disc(0.3, 16).pop(); }
        },
        cols: [['#FFFFFF', '#A8A8A8'], ['#FFFFFF', '#CCCCCC']]
      }
    });
  })();

  /* ----------------------------------------------------------------- 10 */
  (function () {
    var HUB = [-8, 11.4, -6], RW = 9, SPD = 0.2, GC = ['#D8343A', '#1FA6A0', '#F2B632', '#E8588A'], BULB = ['#FFD27A', '#FF8FA8', '#8FE8D8'];
    function tent(g, x, z, w, a, b, h0) {
      var i;
      g.col('#5A4636').push().T(x, 0, z).boxB(w * 1.5, 1.05, w * 1.1).pop();
      g.col(a).push().T(x, 0.3, z + w * 0.56).boxB(w * 1.5, 0.5, 0.04).pop();
      g.col('#FFD9A0').emi(0.9).push().T(x, 1.05, z - w * 0.45).boxB(w * 1.4, h0 - 1.05, 0.08).pop().emi(0);
      for (i = -1; i <= 1; i += 2) g.col('#3A2C22').push().T(x + i * w * 0.72, 0, z + w * 0.5).cyl(0.06, 0.06, h0, 5).pop();
      for (i = 0; i < 8; i++) g.col(i % 2 ? a : b).push().T(x, h0, z).RY(i * PI / 4 + PI / 8).lathe([[w * 1.15, 0], [0, w * 0.75]], 1, false, PI / 4).pop();
      g.col(a).push().T(x, h0 + w * 0.75, z).cone(0.12, 0.5, 5).pop();
      g.glow(x, h0 - 0.5, z + w * 0.2, '#FFC27A', 3.2);
    }
    function festoon(g, a, b, sag, n, bunting) {
      var w = [], i;
      for (i = 0; i <= n; i++) {
        var u = i / n, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * PI) * sag, a[2] + (b[2] - a[2]) * u]; w.push(p);
        if (i > 0 && i < n) { if (bunting) g.col(GC[i % 4]).push().T(p[0], p[1], p[2]).fan([[-0.3, 0], [0, -0.75], [0.3, 0]].reverse(), 0.02, 0, -0.2).pop(); else g.glow(p[0], p[1] - 0.14, p[2], BULB[i % 3], 0.5); }
      }
      g.col('#1A1614').tube(w, 0.025, 4);
    }
    APS.themes.push({
      slug: 'mela-dusk', name: 'Mela dusk', light: false, meta: '#1A3148',
      hero: {
        still: 2.8,
        build: function () {
          var g = new Geo(), wh = new Geo(), car = new Geo(), i, a, parts;
          g.col('#2C221D').disc(260, 40);
          g.col('#1E2B30').push().T(0, 0, -60).profile(ridge(-200, 200, 90, function (x) { return 4 + noise(2.2)(x * 1.3) * 2.5; }), 0, 1).pop();
          /* wheel supports */
          for (i = -1; i <= 1; i += 2) for (a = -1; a <= 1; a += 2) g.col('#33485C').tube([[HUB[0], HUB[1], HUB[2] + i * 1.7], [HUB[0] + a * 5.2, 0, HUB[2] + i * 2.2]], 0.24, 6);
          g.col('#22303E').push().T(HUB[0], 0, HUB[2]).boxB(12.5, 0.5, 5.4).pop();
          /* wheel */
          for (i = -1; i <= 1; i += 2) {
            wh.col('#E9E1D2').push().T(0, 0, i * 1.0).RX(PI / 2).torus(RW, 0.14, 56, 6).pop().push().T(0, 0, i * 1.0).RX(PI / 2).torus(RW * 0.55, 0.09, 40, 5).pop();
            for (a = 0; a < 12; a++) wh.col(a % 2 ? '#C84A3A' : '#F2C14E').push().T(0, 0, i * 1.0).RZ(a * PI / 6).T(0, RW / 2, 0).box(0.11, RW, 0.11).pop();
          }
          wh.col('#F2C14E').push().T(0, 0, -1.4).RX(PI / 2).cyl(0.7, 0.7, 2.8, 14).pop();
          for (a = 0; a < 12; a++) { var an = a * PI / 6; wh.col('#E9E1D2').push().T(Math.cos(an) * RW, Math.sin(an) * RW, 0).box(0.1, 0.1, 2.0).pop(); }
          for (a = 0; a < 36; a++) { var bn = a * PI / 18; wh.glow(Math.cos(bn) * RW, Math.sin(bn) * RW, 1.15, BULB[a % 3], 0.62); if (a % 3 === 0) wh.glow(Math.cos(bn) * RW * 0.55, Math.sin(bn) * RW * 0.55, 1.1, '#FFD27A', 0.5); }
          wh.glow(0, 0, 1.5, '#FFD27A', 2.2);
          parts = [{ g: g }, { g: wh, mat: function (t) { return M.mul(M.T(HUB[0], HUB[1], HUB[2]), M.RZ(t * SPD)); } }];
          for (i = 0; i < 12; i++) (function (k) {
            var q = new Geo(), c = GC[k % 4];
            q.col('#E9E1D2').push().T(0, -0.55, 0).box(0.05, 1.1, 0.05).pop();
            q.col(c).push().T(0, -2.1, 0).boxB(1.35, 0.75, 1.3).pop();
            q.col('#F7EFE0').push().T(0, -1.2, 0).lathe([[0.95, 0], [0, 0.42]], 4).pop();
            for (var s = -1; s <= 1; s += 2) q.col('#E9E1D2').push().T(s * 0.6, -1.35, 0.6).boxB(0.05, 0.2, 0.05).pop().push().T(s * 0.6, -1.35, -0.6).boxB(0.05, 0.2, 0.05).pop();
            parts.push({ g: q, mat: function (t) { var an2 = t * SPD + k * PI / 6; return M.T(HUB[0] + Math.cos(an2) * RW, HUB[1] + Math.sin(an2) * RW, HUB[2]); } });
          })(i);
          /* stalls */
          tent(g, 3.5, 3, 2.3, '#D8343A', '#F7EFE0', 3.0); tent(g, 10.5, 5, 2.0, '#1FA6A0', '#F7EFE0', 2.8); tent(g, 17.5, 2, 2.4, '#F2B632', '#D8343A', 3.1);
          tent(g, -19.5, 5, 2.2, '#F2B632', '#F7EFE0', 2.9); tent(g, -2.6, 7.5, 1.8, '#E8588A', '#F7EFE0', 2.6);
          /* carousel */
          g.col('#7A3A3A').push().T(13, 0, -9).cyl(3.4, 3.4, 0.5, 20).pop();
          car.col('#F7EFE0').push().T(0, 0.5, 0).cyl(0.35, 0.35, 3.3, 8).pop();
          for (i = 0; i < 16; i++) car.col(i % 2 ? '#D8343A' : '#F7EFE0').push().T(0, 3.7, 0).RY(i * PI / 8).lathe([[3.9, 0], [0, 1.9]], 1, false, PI / 8).pop();
          car.col('#F2C14E').push().T(0, 3.55, 0).lathe([[3.9, 0], [3.9, 0.18], [3.7, 0.18]], 24).pop();
          for (i = 0; i < 8; i++) { a = i * PI / 4; car.col('#F2C14E').push().T(Math.cos(a) * 2.7, 0.5, Math.sin(a) * 2.7).cyl(0.05, 0.05, 3.1, 5).pop(); car.col(GC[i % 4]).push().T(Math.cos(a) * 2.7, 1.3 + (i % 2) * 0.5, Math.sin(a) * 2.7).RY(-a).box(0.35, 0.6, 1.0).pop(); car.glow(Math.cos(a) * 3.8, 3.6, Math.sin(a) * 3.8, '#FFD27A', 0.7); }
          parts.push({ g: car, mat: function (t) { return M.mul(M.T(13, 0, -9), M.RY(t * 0.5)); } });
          /* poles, festoon lights and bunting */
          [[-12, 9], [0, 10], [9, 9.5], [20, 9], [-24, 9]].forEach(function (p) { g.col('#2A2420').push().T(p[0], 0, p[1]).cyl(0.09, 0.07, 7.2, 6).pop(); });
          festoon(g, [-24, 7.2, 9], [-12, 7.2, 9], 1.1, 12); festoon(g, [-12, 7.2, 9], [0, 7.2, 10], 1.2, 12); festoon(g, [0, 7.2, 10], [9, 7.2, 9.5], 1.0, 10); festoon(g, [9, 7.2, 9.5], [20, 7.2, 9], 1.2, 12);
          festoon(g, [0, 6.6, 10], [3.5, 5.2, 3], 0.5, 9, true); festoon(g, [-12, 6.6, 9], [-2.6, 4.6, 7.5], 0.6, 11, true); festoon(g, [9, 6.6, 9.5], [17.5, 5.4, 2], 0.6, 12, true);
          return parts;
        },
        sky: { top: '#0F2A42', mid: '#5E6F80', bot: '#F5A262', midP: 0.34, g1: '#3A2A22', g2: '#1E1714', stars: 0.08, glow: { p: [-0.1, -0.25], r: 0.8, col: '#FFC27A', s: 0.3 } },
        shade: { L: [-0.6, 0.45, 0.55], LC: '#FFB888', ambS: '#5A5866', ambG: '#3A2C26', rim: '#3A2A20', fog: ['#9A6A54', 0.0035], bk: 0.0016, burst: 1.2 },
        cam: cam({ eye: [4, 3.4, 35], target: [4, 11, 0], fov: 50, drift: [0.7, 0.15], par: [1.3, 0.4] }, { eye: [-8, 3.4, 41], target: [-8, 8, 0], fov: 62, drift: [0.5, 0.15] }),
        show: { period: 12, events: [
          { at: 0.0, type: 'chrys', p: [4, 37, -32], col: ['#FFF1C8', '#FFC23A'], scale: 1.9 },
          { at: 0.9, type: 'peony', p: [-16, 34, -30], col: ['#FFB0D0', '#F0508A'], scale: 1.8 },
          { at: 1.5, type: 'ring', p: [-5, 40, -30], col: ['#A8FFF0', '#2FD0C0'], inner: { col: ['#FFFFFF', '#FFE9A8'] }, scale: 1.7 },
          { at: 4.9, type: 'crackle', p: [12, 33, -28], col: ['#FFFFFF', '#FFE9A8'], scale: 1.5 },
          { at: 6.6, type: 'palm', p: [-1, 33, -34], col: ['#FFF1C8', '#FFC23A'], scale: 1.5 },
          { at: 8.4, type: 'peony', p: [-20, 31, -30], col: ['#A8FFF0', '#2FD0C0'], scale: 1.5 },
          { at: 9.6, type: 'willow', p: [6, 36, -30], col: ['#FFF1C8', '#FFC23A'], scale: 1.8 }] },
        tap: { z: -30, minY: 26, scale: 1.5, types: ['peony', 'chrys', 'ring', 'willow'], cols: [['#FF9AC0', '#E8457A'], ['#FFE9A8', '#F2B632'], ['#8FF0E0', '#1FA6A0']] }
      },
      stage: {
        sky: { top: '#0F2A42', mid: '#5E6F80', bot: '#F5A262', midP: 0.4, g1: '#3A2A22', g2: '#241C18', stars: 0.2 },
        shade: { L: [-0.6, 0.5, 0.6], LC: '#FFC89A', ambS: '#6A6672', ambG: '#3A2C26', rim: '#4A3020', spec: 0.1 },
        plinth: function (G) { drum(G, { r: 1.35, h: 0.85, cols: ['#D8343A', '#F7EFE0'], stripes: 16, top: '#F2B632', trim: '#F2C14E' }); for (var i = 0; i < 16; i++) { var a = i * PI / 8; G.glow(Math.cos(a) * 1.42, -0.04, Math.sin(a) * 1.42, BULB[i % 3], 0.22); } },
        cols: [['#FF9AC0', '#E8457A'], ['#FFE9A8', '#F2B632'], ['#8FF0E0', '#1FA6A0']]
      }
    });
  })();

  APS.themeBySlug = function (s) { for (var i = 0; i < APS.themes.length; i++) if (APS.themes[i].slug === s) return APS.themes[i]; return null; };
})();
