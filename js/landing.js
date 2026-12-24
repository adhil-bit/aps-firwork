/* APS Fireworks landing page.
   - fills the page from js/content.js and js/landing-content.js
   - hero film (two crops), product films that load and play only when needed
   - the fuse: scroll burns it, each firework goes off as the spark reaches it
   - real-time sparks on one WebGL canvas (fuse tip, ignition, pointer and tap on the film)
   - enquiry list kept in this browser and sent as a WhatsApp message (no cart, no checkout)
   Classic script, no libraries, works from file://. */
(function () {
  'use strict';
  var C = window.APS_CONTENT || {}, L = window.APS_LANDING || {};
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var WIDE = window.matchMedia ? window.matchMedia('(min-width:900px) and (min-aspect-ratio:1/1)') : { matches: false };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function get(o, path) { return path.split('.').reduce(function (a, k) { return a && a[k]; }, o); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ------------------------------------------------------------ wording */
  [].forEach.call(document.querySelectorAll('[data-t]'), function (n) { var v = get(L, n.getAttribute('data-t')); if (typeof v === 'string') n.textContent = v; });
  if (L.ui) $('skip').textContent = L.ui.skip;

  var COLORS = { rocket: '#FFB300', flowerpot: '#F6C453', chakkar: '#FF8FB1', sparkler: '#FFE9B8', garland: '#FF9D5C', cake: '#7ADCEB' };
  var ORDER = ['rocket', 'flowerpot', 'chakkar', 'sparkler'];
  if (L.showGarland === true) ORDER.push('garland');
  ORDER.push('cake');
  var byId = {};
  ((C.range && C.range.products) || []).forEach(function (p) { byId[p.id] = p; });
  var prods = ORDER.filter(function (id) { return byId[id]; }).map(function (id) { return { id: id, c: byId[id] }; });

  /* ------------------------------------------------------------ enquiry list */
  var KEY = 'aps-enquiry-v1', list = {};
  try { var raw = JSON.parse(window.localStorage.getItem(KEY) || '{}'); Object.keys(raw).forEach(function (k) { var n = raw[k] | 0; if (byId[k] && ORDER.indexOf(k) >= 0 && n > 0) list[k] = Math.min(n, 99); }); } catch (e) { list = {}; }
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* private mode: the list lasts for this visit only */ } }
  function setQty(id, n) { n = clamp(n | 0, 0, 99); if (n) list[id] = n; else delete list[id]; save(); render(); }
  function message() {
    var E = L.enquiry, lines = [E.messageStart];
    ORDER.forEach(function (id) { if (list[id]) lines.push('- ' + byId[id].name + ': ' + list[id]); });
    lines.push(E.messageEnd);
    return lines.join('\n');
  }
  function stepper(id, name) {
    var E = L.enquiry, w = el('span', 'qty');
    var a = el('button', null, '\u2212'), o = el('output', null, String(list[id] || 0)), b = el('button', null, '+');
    a.type = b.type = 'button';
    a.setAttribute('aria-label', E.less + ': ' + name); b.setAttribute('aria-label', E.more + ': ' + name);
    o.setAttribute('aria-label', E.quantity + ': ' + name);
    a.addEventListener('click', function () { setQty(id, (list[id] || 0) - 1); refocus(id, 0); });
    b.addEventListener('click', function () { setQty(id, (list[id] || 0) + 1); refocus(id, 1); });
    w.appendChild(a); w.appendChild(o); w.appendChild(b);
    return w;
  }
  var lastScope = null;
  function refocus(id, which) { /* the stepper is rebuilt on every change; put focus back where it was */
    var scope = lastScope && lastScope.isConnected ? lastScope : document;
    var root = scope.querySelector('[data-item="' + id + '"]') || document.querySelector('[data-item="' + id + '"]');
    if (!root) return;
    var bs = root.querySelectorAll('.qty button'); var t = bs[which] || root.querySelector('button');
    if (t) t.focus();
  }
  document.addEventListener('focusin', function (e) { lastScope = e.target.closest ? (e.target.closest('dialog') || e.target.closest('.prods')) : null; });

  var digits = String((C.contact && C.contact.whatsapp) || '').replace(/\D/g, '');
  function render() {
    var E = L.enquiry, ids = ORDER.filter(function (id) { return list[id]; }), n = ids.length;
    $('listbar-n').textContent = String(n);
    $('listbar-btn').setAttribute('aria-label', E.bar + '. ' + (n === 1 ? E.countOne : E.countMany.replace('{n}', n)));
    barState();
    prods.forEach(function (p) {
      var box = p.buy; if (!box) return; box.textContent = '';
      if (list[p.id]) { box.appendChild(stepper(p.id, p.c.name)); box.appendChild(el('span', 'prod__on', L.products.added)); }
      else { var b = el('button', 'btn btn--gold', L.products.add); b.type = 'button'; b.setAttribute('aria-label', L.products.add + ': ' + p.c.name); b.addEventListener('click', function () { setQty(p.id, 1); bump(); refocus(p.id, 1); }); box.appendChild(b); }
    });
    var ul = $('sheet-items'); ul.textContent = '';
    ids.forEach(function (id) {
      var li = el('li'); li.setAttribute('data-item', id);
      li.appendChild(el('span', 'sheet__name', byId[id].name));
      li.appendChild(stepper(id, byId[id].name));
      var r = el('button', 'sheet__remove', E.remove); r.type = 'button'; r.setAttribute('aria-label', E.remove + ': ' + byId[id].name);
      r.addEventListener('click', function () { setQty(id, 0); $('sheet-close').focus(); });
      li.appendChild(r); ul.appendChild(li);
    });
    $('sheet-empty').hidden = n > 0;
    var send = $('sheet-send'), copy = $('sheet-copy'), msg = message();
    $('sheet-text').value = msg;
    if (digits) {
      send.hidden = false; $('sheet-nonum').hidden = true;
      if (n) { send.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent(msg); send.removeAttribute('aria-disabled'); }
      else { send.removeAttribute('href'); send.setAttribute('aria-disabled', 'true'); }
      copy.className = 'btn btn--line';
    } else { send.hidden = true; $('sheet-nonum').hidden = false; copy.className = 'btn btn--gold'; }
    copy.disabled = !n;
  }
  function barState() { $('listbar').classList.toggle('is-away', heroVisible && !Object.keys(list).length); }
  function bump() { var b = $('listbar-btn'); b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
  var sheet = $('sheet');
  function openSheet() { $('sheet-status').textContent = ''; $('sheet-text').hidden = true; if (sheet.showModal) { if (!sheet.open) sheet.showModal(); } else sheet.setAttribute('open', ''); }
  function closeSheet() { if (sheet.close) sheet.close(); else sheet.removeAttribute('open'); }
  [].forEach.call(document.querySelectorAll('[data-open-enquiry]'), function (b) { b.addEventListener('click', openSheet); });
  $('sheet-close').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  $('sheet-copy').addEventListener('click', function () {
    var E = L.enquiry, msg = message(), st = $('sheet-status');
    function ok() { st.textContent = E.copied; }
    function fail() { var ta = $('sheet-text'); ta.hidden = false; ta.focus(); ta.select(); var done = false; try { done = document.execCommand('copy'); } catch (e) { } st.textContent = done ? E.copied : E.copyFailed; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msg).then(ok, fail); else fail();
  });

  /* ------------------------------------------------------------ products */
  var olist = $('prods');
  prods.forEach(function (p, i) {
    var li = el('li', 'prod'); li.style.setProperty('--pc', COLORS[p.id] || '#FFB300'); li.setAttribute('data-item', p.id);
    li.appendChild(el('span', 'prod__knot'));
    var head = el('div', 'prod__head'); head.appendChild(el('h3', null, p.c.name));
    var fig = el('figure', 'prod__obj'), im = document.createElement('img'); im.src = 'media/' + p.id + '-object.jpg'; im.alt = p.c.name + ': ' + p.c.what; im.loading = 'lazy'; im.width = 480; im.height = 480; im.onerror = function () { fig.style.display = 'none'; };
    fig.appendChild(im); fig.appendChild(el('figcaption', null, L.products.objectCaption)); head.appendChild(fig); li.appendChild(head);
    var stage = el('div', 'prod__stage'), film = el('div', 'prod__film'), v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'none';
    v.poster = 'media/' + p.id + '.jpg'; v.setAttribute('aria-label', p.c.name + ': ' + p.c.effect); v.tabIndex = -1;
    var tg = el('button', 'prod__toggle'); tg.type = 'button'; tg.setAttribute('aria-label', L.products.play + ': ' + p.c.name); tg.setAttribute('aria-pressed', 'false');
    film.appendChild(v); film.appendChild(tg); stage.appendChild(film); li.appendChild(stage);
    var text = el('div', 'prod__text'); text.appendChild(el('p', 'prod__what', p.c.what));
    var dl = el('dl', 'prod__facts'), d1 = el('div'), d2 = el('div');
    d1.appendChild(el('dt', null, L.products.effectLabel)); d1.appendChild(el('dd', null, p.c.effect));
    d2.appendChild(el('dt', null, L.products.useLabel)); d2.appendChild(el('dd', null, p.c.use));
    dl.appendChild(d1); dl.appendChild(d2); text.appendChild(dl);
    p.buy = el('div', 'prod__buy'); text.appendChild(p.buy); li.appendChild(text);
    olist.appendChild(li);
    p.li = li; p.film = film; p.video = v; p.toggle = tg; p.i = i; p.lit = RM; p.visible = false; p.near = false; p.user = null; p.knotY = 0;
    if (RM) li.classList.add('is-lit');
    tg.addEventListener('click', function () { p.user = v.paused ? 'play' : 'pause'; sync(p); });
    v.addEventListener('play', function () { tg.setAttribute('aria-label', L.products.pause + ': ' + p.c.name); tg.setAttribute('aria-pressed', 'true'); });
    v.addEventListener('pause', function () { tg.setAttribute('aria-label', L.products.play + ': ' + p.c.name); tg.setAttribute('aria-pressed', 'false'); });
  });
  function sync(p) {
    var want = p.user === 'play' ? p.visible : p.user === 'pause' ? false : (p.visible && p.lit && !RM);
    var v = p.video;
    if (want) { if (!v.getAttribute('src')) v.src = 'media/' + p.id + '.mp4'; var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); }
    else if (!v.paused) v.pause();
  }
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { var p = prods[+e.target.getAttribute('data-i')]; if (e.isIntersecting && !p.near) { p.near = true; if (!RM) { p.video.preload = 'metadata'; p.video.src = 'media/' + p.id + '.mp4'; } } }); }, { rootMargin: '500px 0px' });
    var vis = new IntersectionObserver(function (es) { es.forEach(function (e) { var p = prods[+e.target.getAttribute('data-i')]; p.visible = e.isIntersecting; if (!p.visible && p.user === 'play') p.user = null; sync(p); }); }, { threshold: 0.3 });
    prods.forEach(function (p) { p.film.setAttribute('data-i', p.i); near.observe(p.film); vis.observe(p.film); });
  } else prods.forEach(function (p) { p.visible = true; });

  /* ------------------------------------------------------------ static sections */
  (L.how.steps || []).forEach(function (s) { var li = el('li'); li.appendChild(el('p', 'steps__when', s.when)); li.appendChild(el('h3', null, s.title)); li.appendChild(el('p', null, s.text)); $('steps').appendChild(li); });
  var S = C.safety || {};
  $('safety-h').textContent = S.title || ''; $('safety-intro').textContent = S.intro || ''; $('safety-note').textContent = S.note || '';
  (S.rules || []).forEach(function (r) { var li = el('li'); li.appendChild(el('h3', null, r.title)); li.appendChild(el('p', null, r.text)); $('rules').appendChild(li); });
  (L.faq.items || []).forEach(function (f) { var d = el('details'); d.appendChild(el('summary', null, f.q)); d.appendChild(el('p', null, f.a)); $('faq-list').appendChild(d); });
  (function contact() {
    var k = C.contact || {}, cs = C.contactSection || { labels: {}, blank: {} }, dl = $('contact-list');
    function row(key, make) {
      var d = el('div'); d.appendChild(el('dt', null, cs.labels[key] || key)); var dd = el('dd');
      if (k[key]) dd.appendChild(make(k[key])); else { dd.className = 'contact__blank'; dd.textContent = cs.blank[key] || ''; }
      d.appendChild(dd); dl.appendChild(d);
    }
    function link(href, text, ext) { var a = el('a', null, text); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener'; } return a; }
    row('phone', function (v) { return link('tel:' + v.replace(/[^\d+]/g, ''), v); });
    row('whatsapp', function (v) { return link('https://wa.me/' + v.replace(/\D/g, ''), v, true); });
    row('address', function (v) { var f = document.createDocumentFragment(); f.appendChild(document.createTextNode(v)); if (k.mapLink) { f.appendChild(document.createTextNode('\n')); f.appendChild(link(k.mapLink, cs.mapText || 'Open in Maps', true)); } return f; });
    row('hours', function (v) { return document.createTextNode(v); });
    if (k.email) row('email', function (v) { return link('mailto:' + v, v); });
  })();
  var heroVisible = true;
  render();

  /* ------------------------------------------------------------ hero film */
  var hv = $('hero-video'), ht = $('film-toggle'), film = $('film'), heroUser = null, heroCrop = '';
  function heroSrc() {
    var crop = WIDE.matches ? 'wide' : 'tall'; if (crop === heroCrop) return; heroCrop = crop;
    var was = !hv.paused; hv.poster = 'media/hero-' + crop + '.jpg';
    if (hv.getAttribute('src') || !RM) { hv.src = 'media/hero-' + crop + '.mp4'; if (was || (!RM && heroUser !== 'pause')) heroPlay(); }
  }
  function heroPlay() { if (!hv.getAttribute('src')) hv.src = 'media/hero-' + heroCrop + '.mp4'; var pr = hv.play(); if (pr && pr.catch) pr.catch(function () { heroLabel(); }); }
  function heroLabel() { ht.textContent = hv.paused ? L.hero.play : L.hero.pause; ht.setAttribute('aria-pressed', hv.paused ? 'true' : 'false'); }
  hv.addEventListener('play', heroLabel); hv.addEventListener('pause', heroLabel);
  ht.addEventListener('click', function (e) { e.stopPropagation(); if (hv.paused) { heroUser = 'play'; heroPlay(); } else { heroUser = 'pause'; hv.pause(); } });
  heroSrc(); heroLabel();
  if (WIDE.addEventListener) WIDE.addEventListener('change', heroSrc); else if (WIDE.addListener) WIDE.addListener(heroSrc);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    heroVisible = es[0].isIntersecting; barState();
    if (!heroVisible) { if (!hv.paused) hv.pause(); } else if (heroUser === 'play' || (!RM && heroUser !== 'pause')) heroPlay();
  }, { threshold: 0.05 }).observe(film);

  /* ------------------------------------------------------------ sparks (WebGL) */
  var cv = $('fx'), gl = null, MAXP = 900, P = [], dpr = 1, vw = 0, vh = 0, raf = 0, lastT = 0, lastScroll = window.pageYOffset;
  var lineBuf, ptBuf, lineProg, ptProg, lineData = new Float32Array(MAXP * 2 * 6), ptData = new Float32Array(MAXP * 6);
  function initGL() {
    if (RM) return;
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false }); } catch (e) { gl = null; }
    if (!gl) { cv.style.display = 'none'; return; }
    function prog(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(p, sh); });
      gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    }
    lineProg = prog('attribute vec2 a;attribute vec4 c;varying vec4 v;void main(){v=c;gl_Position=vec4(a,0.,1.);}',
      'precision mediump float;varying vec4 v;void main(){gl_FragColor=vec4(v.rgb*v.a,0.);}');
    ptProg = prog('attribute vec3 a;attribute vec3 c;varying vec3 v;void main(){v=c;gl_Position=vec4(a.xy,0.,1.);gl_PointSize=a.z;}',
      'precision mediump float;varying vec3 v;void main(){float d=length(gl_PointCoord-.5)*2.;float g=max(0.,1.-d);g=g*g;gl_FragColor=vec4(v*g*g+vec3(1.,.9,.7)*g*g*g*g*step(.001,v.r),0.);}');
    if (!lineProg || !ptProg) { gl = null; cv.style.display = 'none'; return; }
    lineBuf = gl.createBuffer(); ptBuf = gl.createBuffer();
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; cv.style.display = 'none'; });
    size();
  }
  function size() {
    vw = window.innerWidth; vh = window.innerHeight;
    if (!gl) return; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); gl.viewport(0, 0, cv.width, cv.height);
  }
  /* a spark: screen position in CSS px plus depth z (px, + is towards the viewer), heat falls with age */
  function spark(x, y, sp, up, hue) {
    if (!gl || P.length >= MAXP) return;
    var a = Math.random() * Math.PI * 2, e = Math.random(), s = sp * (0.25 + 0.75 * e * e + 0.2 * Math.random());
    var cz = Math.random() * 2 - 1, r = Math.sqrt(1 - cz * cz);
    P.push({ x: x, y: y, z: 0, px: x, py: y, vx: Math.cos(a) * r * s, vy: Math.sin(a) * r * s - up, vz: cz * s, age: 0, life: 0.25 + 0.75 * Math.random() * Math.random() + (Math.random() < 0.06 ? 0.6 : 0), hue: hue || 0, b: 0.6 + 0.8 * Math.random() });
    wake();
  }
  function burst(x, y, n, sp, hue) { for (var i = 0; i < n; i++) spark(x, y, sp, sp * 0.25, hue); }
  var HUES = [[1, 0.62, 0.22], [1, 0.25, 0.3], [0.35, 1, 0.45], [0.4, 0.6, 1], [1, 0.4, 0.8]];
  function frame(t) {
    raf = 0; if (!gl) return;
    var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
    var sy = window.pageYOffset, dsy = sy - lastScroll; lastScroll = sy;
    if (head.on && head.vis) { var rate = 70 + Math.min(260, Math.abs(dsy) * 9); var n = rate * dt, k = (n | 0) + (Math.random() < n % 1 ? 1 : 0); for (var i = 0; i < k; i++) spark(head.sx, head.sy, 240, 40, 0); }
    var nl = 0, np = 0, f = 620, cx = vw / 2, cy = vh / 2, alive = [];
    for (var j = 0; j < P.length; j++) {
      var p = P[j]; p.age += dt; if (p.age >= p.life) continue;
      var dr = Math.exp(-2.2 * dt); p.vx *= dr; p.vy = p.vy * dr + 620 * dt; p.vz *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt - dsy; p.z += p.vz * dt; p.py -= dsy;
      var u = p.age / p.life, s = f / (f - Math.min(p.z, 400)), X = cx + (p.x - cx) * s, Y = cy + (p.y - cy) * s, X0 = cx + (p.px - cx) * s, Y0 = cy + (p.py - cy) * s;
      var heat = (1 - u) * (1 - u), tw = u > 0.6 && Math.random() < 0.3 ? 2 : 1, br = p.b * tw * (u < 0.85 ? 1 : (1 - u) / 0.15);
      var hc = HUES[p.hue], r = hc[0] * (0.55 + 0.45 * heat) + 0.45 * heat, g = hc[1] * (0.35 + 0.65 * heat) + 0.4 * heat * heat, b = hc[2] * (0.3 + 0.7 * heat) + 0.3 * heat * heat * heat;
      var o = nl * 12;
      lineData[o] = X0 / vw * 2 - 1; lineData[o + 1] = 1 - Y0 / vh * 2; lineData[o + 2] = r; lineData[o + 3] = g; lineData[o + 4] = b; lineData[o + 5] = br * 0.25;
      lineData[o + 6] = X / vw * 2 - 1; lineData[o + 7] = 1 - Y / vh * 2; lineData[o + 8] = r; lineData[o + 9] = g; lineData[o + 10] = b; lineData[o + 11] = br;
      nl++;
      o = np * 6; ptData[o] = X / vw * 2 - 1; ptData[o + 1] = 1 - Y / vh * 2; ptData[o + 2] = (3.5 + 3 * heat) * s * dpr; ptData[o + 3] = r * br * 0.8; ptData[o + 4] = g * br * 0.8; ptData[o + 5] = b * br * 0.8; np++;
      p.px = p.x; p.py = p.y; alive.push(p);
    }
    P = alive;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (nl) {
      gl.useProgram(lineProg); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, lineData.subarray(0, nl * 12), gl.DYNAMIC_DRAW);
      var la = gl.getAttribLocation(lineProg, 'a'), lc = gl.getAttribLocation(lineProg, 'c');
      gl.enableVertexAttribArray(la); gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(lc, 4, gl.FLOAT, false, 24, 8);
      gl.lineWidth(Math.min(2, dpr)); gl.drawArrays(gl.LINES, 0, nl * 2);
      gl.useProgram(ptProg); gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); gl.bufferData(gl.ARRAY_BUFFER, ptData.subarray(0, np * 6), gl.DYNAMIC_DRAW);
      var pa = gl.getAttribLocation(ptProg, 'a'), pc = gl.getAttribLocation(ptProg, 'c');
      gl.enableVertexAttribArray(pa); gl.enableVertexAttribArray(pc); gl.vertexAttribPointer(pa, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(pc, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(gl.POINTS, 0, np);
    }
    if (P.length || (head.on && head.vis)) wake();
  }
  function wake() { if (!raf && gl) raf = window.requestAnimationFrame(frame); }

  /* pointer and tap on the film throw sparks */
  if (!RM) {
    var lastMove = 0;
    film.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var t = performance.now(); if (t - lastMove < 30) return; lastMove = t; spark(e.clientX, e.clientY, 150, 30, 0); spark(e.clientX, e.clientY, 150, 30, 0); });
    film.addEventListener('click', function (e) { if (e.target === ht) return; burst(e.clientX, e.clientY, 90, 520, 1 + ((Math.random() * 4) | 0)); burst(e.clientX, e.clientY, 30, 220, 0); });
  }

  /* ------------------------------------------------------------ the fuse */
  var sec = $('fireworks'), fuseSvg = $('fuse'), headEl = $('fuse-head'), clipRect = $('fuse-clip-rect');
  var fuse = { x: 26, y0: 0, y1: 0, seg: 96, amp: 9 }, head = { on: false, vis: false, sx: 0, sy: 0, y: -1 };
  function fuseX(y) { var k = (y - fuse.y0) / fuse.seg, i = Math.floor(k), t = k - i; return fuse.x + 2 * t * (1 - t) * (i % 2 ? -fuse.amp : fuse.amp) * 2; }
  function layout() {
    size();
    var sr = sec.getBoundingClientRect(), lr = olist.getBoundingClientRect();
    var gut = parseFloat(window.getComputedStyle(olist).paddingLeft) || 52;
    fuse.x = lr.left - sr.left + gut / 2;
    fuse.y0 = $('fw-h').getBoundingClientRect().bottom - sr.top + 6;
    fuse.y1 = $('fuse-end').getBoundingClientRect().top - sr.top + 30;
    var d = 'M' + fuse.x + ' ' + fuse.y0, y = fuse.y0, i = 0;
    while (y < fuse.y1) { var y2 = Math.min(y + fuse.seg, fuse.y1); d += ' Q' + (fuse.x + (i % 2 ? -1 : 1) * fuse.amp * 2) + ' ' + (y + (y2 - y) / 2) + ' ' + fuse.x + ' ' + y2; y = y2; i++; }
    ['fuse-ash', 'fuse-shadow', 'fuse-cord', 'fuse-twist', 'fuse-light'].forEach(function (id) { $(id).setAttribute('d', d); });
    prods.forEach(function (p) { p.knotY = p.li.getBoundingClientRect().top - sr.top + 35; });
    head.y = -1; onScroll();
  }
  function onScroll() {
    var sr = sec.getBoundingClientRect();
    if (!RM) {
      var y = clamp(-sr.top + vh * 0.56, fuse.y0, fuse.y1);
      if (y !== head.y) {
        head.y = y; clipRect.setAttribute('y', y);
        var x = fuseX(y); headEl.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        head.on = y > fuse.y0 + 1 && y < fuse.y1 - 1; headEl.classList.toggle('is-on', head.on);
        head.sx = sr.left + x;
        prods.forEach(function (p) {
          var lit = y >= p.knotY;
          if (lit !== p.lit) { p.lit = lit; p.li.classList.toggle('is-lit', lit); if (lit) { var fr = p.film.getBoundingClientRect(); burst(sr.left + fuse.x, sr.top + p.knotY, 70, 420, 0); burst(fr.left + fr.width / 2, fr.top + fr.height * 0.6, 40, 300, 0); } else if (p.user !== 'play') { p.video.pause(); try { p.video.currentTime = 0; } catch (e) { } } sync(p); }
        });
      }
      head.sy = sr.top + head.y; head.vis = head.sy > -20 && head.sy < vh + 20;
      /* the film plates turn to face you as they come through the middle of the screen */
      prods.forEach(function (p) {
        var r = p.film.parentNode.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        var u = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        p.film.style.transform = 'rotateX(' + (-u * 13).toFixed(2) + 'deg) rotateY(' + ((p.i % 2 ? 1 : -1) * u * 9).toFixed(2) + 'deg) translateZ(' + (-Math.abs(u) * 70).toFixed(1) + 'px)';
      });
      if (head.on && head.vis) wake();
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (ticking) return; ticking = true; window.requestAnimationFrame(function () { ticking = false; onScroll(); }); }, { passive: true });
  var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layout, 120); });
  initGL();
  if (RM) { fuseSvg.style.display = 'none'; [].forEach.call(document.querySelectorAll('.prod__knot'), function (k) { k.style.display = 'none'; }); }
  layout();
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  if ('ResizeObserver' in window) new ResizeObserver(function () { clearTimeout(rz); rz = setTimeout(layout, 120); }).observe(sec);
})();
