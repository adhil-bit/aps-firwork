/* APS Fireworks — shared 3D models: the six products and a few reusable builders.
   Every product stands on y = 0 and fits inside a radius of about 1. */
(function () {
  'use strict';
  var APS = window.APS = window.APS || {};
  var PI = Math.PI;
  var C = { red: '#D8262C', yellow: '#FFC928', blue: '#1F4FB4', green: '#1E9E5A', pink: '#E8457A', paper: '#F4E9D0', kraft: '#B58A56', wood: '#9A6B3F', grey: '#8E8E8E', dark: '#2B2622', gold: '#E0B040', white: '#F7F4EC' };
  var B = APS.build = {};

  /* rocket pointing up the Y axis, body base at y = 0 */
  B.rocket = function (G, o) {
    var r = o.r, len = o.len, nose = o.nose, c = o.cols || [C.red, C.yellow, C.blue], seg = o.seg || 20;
    G.col(c[0]).lathe([[0, 0], [r, 0], [r, len * 0.28]], seg);
    G.col(c[1]).lathe([[r * 1.03, len * 0.28], [r * 1.03, len * 0.42]], seg);
    G.col(c[0]).lathe([[r, len * 0.42], [r, len * 0.82]], seg);
    G.col(c[1]).lathe([[r * 1.03, len * 0.82], [r * 1.03, len * 0.9]], seg);
    G.col(c[0]).lathe([[r, len * 0.9], [r, len]], seg);
    G.col(c[2]).lathe([[0, len], [r * 1.18, len], [r * 0.62, len + nose * 0.55], [0, len + nose]], seg);
    var n = o.stars || 4;
    G.col(c[1]);
    for (var i = 0; i < n; i++) G.push().RY(i * PI * 2 / n + 0.4).T(0, len * 0.62, r * 1.01).star(5, r * 0.42, r * 0.18, r * 0.06).pop();
    if (o.stick) { G.col(o.stickCol || C.wood).push().T(r + o.stickW * 0.5, len * 0.6 - o.stick / 2, 0).box(o.stickW, o.stick, o.stickW).pop(); }
    if (o.fuse) {
      var f = [], k = o.fuse;
      for (var j = 0; j <= 10; j++) { var u = j / 10; f.push([-r * 0.3 - Math.sin(u * 2.6) * k * 0.5, -u * k, Math.sin(u * 5) * k * 0.12]); }
      G.col(o.fuseCol || C.dark).tube(f, r * 0.07, 5);
    }
    return G;
  };
  /* flat spiral coil in the XY plane, centred on the origin */
  B.coil = function (G, R, turns, tr, cols, hub) {
    var N = Math.round(turns * 26), pts = [], i;
    for (i = 0; i <= N; i++) { var a = i / 26 * PI * 2, r = R * (0.14 + 0.86 * i / N); pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
    for (i = 0; i < N; i += 9) G.col(cols[(i / 9 | 0) % cols.length]).tube(pts.slice(i, Math.min(i + 10, N + 1)), tr, 6);
    G.col(hub || cols[0]).push().RX(PI / 2).T(0, -tr * 1.1, 0).cyl(R * 0.13, R * 0.13, tr * 2.2, 10).pop();
    return G;
  };
  B.flowerpot = function (G, s) {
    function f(y) { return 0.45 - (0.31) * (y - 0.05) / 0.77; }
    G.push().S(s, s, s);
    G.col(C.dark).lathe([[0, 0], [0.46, 0], [0.46, 0.05]], 20);
    G.col(C.green).lathe([[f(0.05), 0.05], [f(0.24), 0.24]], 20);
    G.col(C.gold).lathe([[f(0.24) + 0.008, 0.24], [f(0.31) + 0.008, 0.31]], 20);
    G.col(C.red).lathe([[f(0.31), 0.31], [f(0.62), 0.62]], 20);
    G.col(C.gold).lathe([[f(0.62) + 0.008, 0.62], [f(0.69) + 0.008, 0.69]], 20);
    G.col(C.green).lathe([[f(0.69), 0.69], [f(0.82), 0.82]], 20);
    G.col(C.kraft).lathe([[f(0.82), 0.82], [0.1, 0.87], [0, 0.87]], 20);
    G.col(C.yellow);
    for (var i = 0; i < 8; i++) G.push().RY(i * PI / 4).T(0, 0.465, f(0.465) + 0.004).RX(-0.36).star(4, 0.075, 0.03, 0.012).pop();
    G.col(C.dark).tube([[0, 0.86, 0], [0.01, 0.93, 0], [0.04, 0.98, 0.01], [0.09, 1.0, 0.02]], 0.012, 5);
    G.pop();
    return G;
  };

  function standBase(G, r, col) { G.col(col || '#77736D').lathe([[0, 0], [r, 0], [r, 0.035], [r * 0.9, 0.06], [0, 0.06]], 24); }

  APS.products = [
    {
      id: 'rocket', stillAt: 1.5,
      build: function (G) {
        standBase(G, 0.42);
        G.col('#6F6B66').push().T(0, 0.06, 0).lathe([[0.055, 0], [0.055, 0.5], [0.04, 0.5]], 12).pop();
        G.push().T(-0.19, 1.0, 0);
        B.rocket(G, { r: 0.16, len: 0.62, nose: 0.36, stick: 1.25, stickW: 0.03, fuse: 0.3 });
        G.pop();
      },
      show: { period: 4.4, events: [
        { at: 0.4, type: 'peony', p: [0, 2.72, 0], from: [-0.19, 2.0, 0], rise: 0.5, scale: 0.13, count: 0.7, ci: 0 },
        { at: 2.5, type: 'chrys', p: [0.1, 2.7, 0], from: [-0.19, 2.0, 0], rise: 0.5, scale: 0.12, count: 0.6, ci: 1 }] }
    },
    {
      id: 'flowerpot', stillAt: 2.2,
      build: function (G) { B.flowerpot(G, 1.25); },
      show: { period: 10, events: [{ loop: true, type: 'fountain', p: [0, 1.22, 0], scale: 0.5, ci: 0 }] }
    },
    {
      id: 'chakkar', stillAt: 2.4,
      build: function (G) {
        standBase(G, 0.5);
        G.col('#6F6B66').push().T(0, 0.06, -0.2).RX(-0.3).boxB(0.07, 1.0, 0.05).pop();
        G.push().T(0, 0.78, -0.02).RX(-0.3);
        B.coil(G, 0.66, 4.2, 0.05, [C.pink, C.gold, C.green, C.gold], C.dark);
        G.pop();
      },
      show: { period: 10, events: [{ loop: true, type: 'spinner', p: [0, 0.1, 0], scale: 0.42, rad: 1.5, ci: 0 }] }
    },
    {
      id: 'sparkler', stillAt: 2.0,
      build: function (G) {
        G.col(C.kraft).boxB(0.62, 0.12, 0.34);
        G.col(C.red).push().T(0, 0.12, 0).boxB(0.5, 0.03, 0.26).pop();
        for (var i = 0; i < 5; i++) {
          var a = (i - 2) * 0.2;
          G.push().T((i - 2) * 0.08, 0.1, 0).RZ(-a);
          G.col('#A9A9A9').cyl(0.011, 0.011, 1.5, 6);
          G.col('#4B4A4E').push().T(0, 0.55, 0).lathe([[0, 0], [0.03, 0.02], [0.032, 0.92], [0, 0.96]], 7).pop();
          G.pop();
        }
      },
      show: { period: 10, events: [
        { loop: true, type: 'sparkle', p: [-0.74, 1.5, 0], scale: 1, ci: 0 },
        { loop: true, type: 'sparkle', p: [0, 1.62, 0], scale: 1.15, ci: 0 },
        { loop: true, type: 'sparkle', p: [0.74, 1.5, 0], scale: 1, ci: 0 }] }
    },
    {
      id: 'garland', stillAt: 2.0,
      build: function (G) {
        var x, i, pts = [];
        for (i = -1; i <= 1; i += 2) {
          G.col(C.wood).push().T(i * 0.84, 0, 0).cyl(0.035, 0.03, 1.62, 8).pop();
          G.col('#77736D').push().T(i * 0.84, 0, 0).cyl(0.16, 0.13, 0.07, 12).pop();
        }
        for (i = 0; i <= 30; i++) { x = -0.84 + 1.68 * i / 30; pts.push([x, 1.55 - 0.9 * (1 - Math.pow(x / 0.84, 2)), 0]); }
        G.col('#D9C9A0').tube(pts, 0.014, 5);
        for (i = 1; i < 30; i++) {
          var p = pts[i], sgn = i % 2 ? 1 : -1;
          G.push().T(p[0], p[1], sgn * 0.035).RZ(PI + sgn * 0.45).RX(sgn * 0.25);
          G.col(C.red).cyl(0.042, 0.042, 0.2, 7);
          G.col(C.green).push().T(0, 0.2, 0).cyl(0.044, 0.044, 0.04, 7).pop();
          G.pop();
        }
      },
      show: { period: 10, events: [
        { loop: true, type: 'pops', p: [-0.42, 0.98, 0], line: [0.42, -0.4, 0], scale: 1.5, ci: 0 },
        { loop: true, type: 'pops', p: [0.42, 0.98, 0], line: [0.42, 0.4, 0], scale: 1.5, ci: 0 }] }
    },
    {
      id: 'cake', stillAt: 1.9,
      build: function (G) { B.cake(G); },
      show: { period: 4.8, events: [0, 1, 2, 3, 4, 5].map(function (i) {
        return { at: 0.2 + i * 0.5, type: ['peony', 'crackle', 'ring'][i % 3], p: [-1.3 + i * 0.52, 2.35 + (i % 2) * 0.42, 0], from: [-0.3 + i * 0.12, 0.75, 0], rise: 0.45, scale: 0.125, count: 0.6, ci: i };
      }) }
    }
  ];
  B.cake = function (G) {
    var i, j;
    G.col(C.red).boxB(1.06, 0.66, 1.06);
    G.col(C.yellow).push().T(0, 0.25, 0).boxB(1.075, 0.2, 1.075).pop();
    G.col(C.blue);
    for (i = 0; i < 4; i++) for (j = -1; j <= 1; j++) G.push().RY(i * PI / 2).T(j * 0.32, 0.35, 0.542).star(5, 0.075, 0.032, 0.012).pop();
    G.col(C.kraft).push().T(0, 0.66, 0).boxB(1.0, 0.02, 1.0).pop();
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) {
      G.push().T(-0.36 + i * 0.24, 0.68, -0.36 + j * 0.24);
      G.col('#D9C9A0').lathe([[0.1, 0], [0.1, 0.035], [0.075, 0.035]], 10);
      G.col('#2B2622').push().T(0, 0.012, 0).disc(0.076, 10).pop();
      G.pop();
    }
    G.col(C.dark).tube([[0.53, 0.5, 0.3], [0.6, 0.52, 0.32], [0.66, 0.46, 0.36], [0.7, 0.36, 0.38]], 0.012, 5);
    return G;
  };
  B.sparklers = APS.products[3].build; B.garland = APS.products[4].build; B.chakkarStand = APS.products[2].build; B.rocketStand = APS.products[0].build;

  /* palm tree: curved trunk and drooping fronds */
  B.palm = function (G, h, lean, trunk, leaf) {
    var pts = [], i, top;
    for (i = 0; i <= 8; i++) { var u = i / 8; pts.push([lean * u * u, h * u, 0]); }
    G.col(trunk).tube(pts, h * 0.035, 6, h * 0.022);
    top = pts[8]; G.col(leaf);
    for (i = 0; i < 9; i++) {
      var a = i / 9 * PI * 2 + 0.3, fr = [], L = h * (0.3 + 0.06 * (i % 3));
      for (var j = 0; j <= 6; j++) { var v = j / 6; fr.push([top[0] + Math.cos(a) * L * v, top[1] + L * (0.28 * v - 0.75 * v * v), Math.sin(a) * L * v]); }
      G.push().tube(fr, h * 0.03, 4, 0.01).pop();
    }
    return G;
  };
  /* clay lamp with a flame and a glow */
  B.diya = function (G, s, glow) {
    G.push().S(s, s, s);
    G.col('#B5532A').lathe([[0, 0], [0.2, 0], [0.34, 0.11], [0.31, 0.15], [0.12, 0.07], [0, 0.07]], 10);
    G.col('#FFD36B').emi(1.4).push().T(0.2, 0.13, 0).lathe([[0, 0], [0.055, 0.07], [0.03, 0.17], [0, 0.26]], 6).pop().emi(0);
    G.pop();
    if (glow !== false) G.push().S(s, s, s).glow(0.2, 0.26, 0, '#FF9A2E', (glow || 1.0) * s).pop();
    return G;
  };
  APS.C = C;
})();
