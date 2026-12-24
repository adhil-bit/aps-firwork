/* APS Fireworks — page logic: fills the page from content.js, runs the design switcher,
   the product tabs, the turntable and the tap-to-launch. */
(function () {
  'use strict';
  var APS = window.APS, C = window.APS_CONTENT, E = APS.engine, themes = APS.themes, doc = document;
  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  var cur = 0, sel = 0, tabs = [];
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ------------------------------------------------------------ content */
  function fill() {
    doc.title = C.name;
    $('wordmark').textContent = C.name; $('foot-name').textContent = C.name;
    $('skip').textContent = C.ui.skip;
    $('nav-range').textContent = C.nav.range; $('nav-safety').textContent = C.nav.safety; $('nav-contact').textContent = C.nav.contact;
    $('hero-btn').textContent = C.hero.button;
    $('range-h').textContent = C.range.title; $('range-intro').textContent = C.range.intro;
    $('stage-hint').textContent = C.range.dragHint;
    $('panel-effect-l').textContent = C.range.effectLabel; $('panel-use-l').textContent = C.range.useLabel; $('panel-ask').textContent = C.range.ask;
    $('safety-h').textContent = C.safety.title; $('safety-intro').textContent = C.safety.intro; $('safety-note').textContent = C.safety.note;
    var ul = $('rules');
    C.safety.rules.forEach(function (r) { var li = el('li', 'rule'); li.appendChild(el('h3', '', r.title)); li.appendChild(el('p', '', r.text)); ul.appendChild(li); });
    $('contact-h').textContent = C.contactSection.title; $('contact-intro').textContent = C.contactSection.intro;
    $('foot-line').textContent = C.footer.line; $('foot-note').textContent = C.footer.themeNote;
    $('sw-prev-l').textContent = C.ui.prev; $('sw-next-l').textContent = C.ui.next;
    $('picker-h').textContent = C.ui.choose; $('picker-close').textContent = C.ui.close;
    fillContact(); buildTabs(); buildPicker();
  }
  function digits(s) { return String(s).replace(/[^\d+]/g, ''); }
  function fillContact() {
    var S = C.contactSection, K = C.contact, dl = $('contact-list');
    function row(key, make) {
      var v = (K[key] || '').trim(); if (!v && key === 'email') return;
      var d = el('div', 'contact__row contact__row--' + key), dd = el('dd');
      d.appendChild(el('dt', '', S.labels[key]));
      if (v) make(dd, v); else { dd.appendChild(el('span', 'blank', S.blank[key])); }
      d.appendChild(dd); dl.appendChild(d);
    }
    function link(dd, href, text, ext) { var a = el('a', '', text); a.href = href; if (ext) { a.rel = 'noopener'; a.target = '_blank'; } dd.appendChild(a); return a; }
    row('phone', function (dd, v) { link(dd, 'tel:' + digits(v), v); });
    row('whatsapp', function (dd, v) { link(dd, 'https://wa.me/' + digits(v).replace('+', ''), v, true).setAttribute('aria-label', S.whatsappText + ' ' + v); });
    row('email', function (dd, v) { link(dd, 'mailto:' + v, v); });
    row('address', function (dd, v) {
      v.split('\n').forEach(function (l, i) { if (i) dd.appendChild(el('br')); dd.appendChild(doc.createTextNode(l)); });
      if ((K.mapLink || '').trim()) { dd.appendChild(el('br')); link(dd, K.mapLink.trim(), S.mapText, true).className = 'contact__map'; }
    });
    row('hours', function (dd, v) { dd.textContent = v; });
  }

  /* --------------------------------------------------------- product tabs */
  function buildTabs() {
    var list = $('tabs');
    C.range.products.forEach(function (p, i) {
      var b = el('button', 'tab', p.name); b.type = 'button'; b.id = 'tab-' + p.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'panel');
      b.addEventListener('click', function () { selectProduct(i, false); });
      b.addEventListener('keydown', function (e) {
        var n = tabs.length, j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + n - 1) % n;
        else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = n - 1;
        if (j >= 0) { e.preventDefault(); e.stopPropagation(); selectProduct(j, true); }
      });
      list.appendChild(b); tabs.push(b);
    });
    selectProduct(0, false);
  }
  function selectProduct(i, focus) {
    sel = i; var p = C.range.products[i];
    tabs.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
    if (focus) tabs[i].focus();
    $('panel').setAttribute('aria-labelledby', 'tab-' + p.id);
    $('panel-name').textContent = p.name; $('panel-what').textContent = p.what; $('panel-effect').textContent = p.effect; $('panel-use').textContent = p.use;
    $('stage').setAttribute('aria-label', '3D model: ' + p.name + '. ' + p.effect);
    var k = 0; for (var j = 0; j < APS.products.length; j++) if (APS.products[j].id === p.id) k = j;
    E.setProduct(k);
  }

  /* -------------------------------------------------------------- themes */
  function indexFromHash() {
    var h = (location.hash || '').replace('#', '').toLowerCase();
    for (var i = 0; i < themes.length; i++) if (themes[i].slug === h) return i;
    return -1;
  }
  function applyTheme(i, writeHash) {
    cur = (i + themes.length) % themes.length; var t = themes[cur], h = C.hero.themes[t.slug] || {};
    /* keep the reader in the same section when the layout changes */
    var secs = ['top', 'range', 'safety', 'contact'], anchor = null, off = 0, y = window.pageYOffset;
    if (y > 40) secs.forEach(function (id) { var s = $(id), r = s.getBoundingClientRect(); if (r.top <= 80 && r.bottom > 80) { anchor = s; off = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height))); } });
    doc.body.setAttribute('data-theme', t.slug); doc.body.className = t.slug + (t.light ? ' is-light' : ' is-dark');
    $('hero-h').textContent = h.headline || C.name; $('hero-line').textContent = h.line || C.description; $('hero-hint').textContent = h.hint || C.hero.hint;
    $('sw-count').textContent = C.ui.themeOf.replace('{n}', cur + 1).replace('{total}', themes.length); $('sw-title').textContent = t.name;
    var pv = themes[(cur + themes.length - 1) % themes.length], nx = themes[(cur + 1) % themes.length];
    $('sw-prev-l').textContent = C.ui.prev + ': ' + pv.name; $('sw-next-l').textContent = C.ui.next + ': ' + nx.name;
    var m = doc.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t.meta || '#000000');
    var btns = $('picker-grid').querySelectorAll('button');
    for (var k = 0; k < btns.length; k++) { if (k === cur) btns[k].setAttribute('aria-current', 'true'); else btns[k].removeAttribute('aria-current'); }
    if (writeHash) { try { history.replaceState(null, '', '#' + t.slug); } catch (e) { location.hash = t.slug; } }
    if (anchor) { var r2 = anchor.getBoundingClientRect(); window.scrollTo(0, window.pageYOffset + r2.top + off * r2.height); }
    E.setTheme(t);
  }
  function buildPicker() {
    var grid = $('picker-grid');
    themes.forEach(function (t, i) {
      var li = el('li'), b = el('button', 'picker__item'); b.type = 'button';
      var img = el('img'); img.src = 'previews/thumbs/' + pad2(i + 1) + '-' + t.slug + '.jpg'; img.alt = ''; img.width = 480; img.height = 300; img.loading = 'lazy'; img.decoding = 'async';
      b.appendChild(img); var s = el('span', 'picker__name'); s.appendChild(el('span', 'picker__num', String(i + 1))); s.appendChild(doc.createTextNode(' ' + t.name)); b.appendChild(s);
      b.addEventListener('click', function () { applyTheme(i, true); closePicker(); });
      li.appendChild(b); grid.appendChild(li);
    });
  }
  var picker = $('picker');
  function openPicker() {
    if (picker.showModal) picker.showModal(); else picker.setAttribute('open', '');
    var c = $('picker-grid').querySelectorAll('button')[cur]; if (c) c.focus();
  }
  function closePicker() { if (picker.close && picker.open) picker.close(); else picker.removeAttribute('open'); $('sw-name').focus(); }

  /* ------------------------------------------------------------- wiring */
  function go(id) {
    var t = $(id); if (!t) return;
    var top = t.getBoundingClientRect().top + window.pageYOffset;
    try { window.scrollTo({ top: top, behavior: mq.matches ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, top); }
    if (id !== 'top') try { t.focus({ preventScroll: true }); } catch (e2) { /* older browsers */ }
  }
  function wire() {
    doc.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('[data-go]') : null;
      if (a) { e.preventDefault(); go(a.getAttribute('data-go')); }
    });
    $('sw-prev').addEventListener('click', function () { applyTheme(cur - 1, true); });
    $('sw-next').addEventListener('click', function () { applyTheme(cur + 1, true); });
    $('sw-name').addEventListener('click', openPicker);
    $('picker-close').addEventListener('click', closePicker);
    picker.addEventListener('click', function (e) { if (e.target === picker) closePicker(); });
    window.addEventListener('hashchange', function () { var i = indexFromHash(); if (i >= 0 && i !== cur) applyTheme(i, false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || picker.open) return;
      var a = doc.activeElement, tag = a && a.tagName;
      if (a && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || a.isContentEditable || a.getAttribute('role') === 'tab' || a.id === 'stage')) return;
      applyTheme(cur + (e.key === 'ArrowRight' ? 1 : -1), true);
    });
    /* tap or click the hero to launch */
    var hero = $('top');
    hero.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a,button')) return;
      E.launchAt(e.clientX, e.clientY);
    });
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect(); E.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    });
    hero.addEventListener('pointerleave', function () { E.setPointer(0, 0); });
    /* turntable */
    var st = $('stage'), drag = null;
    st.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, t: performance.now(), v: 0, id: e.pointerId, cap: false }; E.stage.drag = true; });
    st.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, now = performance.now(), dt = Math.max(1, now - drag.t);
      if (!drag.cap && Math.abs(dx) > 3) { try { st.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } drag.cap = true; }
      E.rotateStage(dx * 0.011); drag.v = drag.v * 0.6 + (dx * 0.011 / dt * 1000) * 0.4; drag.x = e.clientX; drag.t = now;
    });
    function end(e) { if (!drag || (e && e.pointerId !== drag.id)) return; E.stage.drag = false; if (performance.now() - drag.t < 120) E.flingStage(drag.v); drag = null; }
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end); st.addEventListener('lostpointercapture', end);
    st.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { E.rotateStage(-0.25); e.preventDefault(); } else if (e.key === 'ArrowRight') { E.rotateStage(0.25); e.preventDefault(); }
    });
    var onMq = function () { E.setReduced(mq.matches); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* --------------------------------------------------------------- start */
  var ok = E.init($('gl'), { reducedMotion: mq.matches });
  if (!ok) { doc.documentElement.className += ' no-webgl'; }
  E.addRegion($('hero-scene'), 'hero'); E.addRegion($('stage'), 'stage');
  fill(); wire();
  if (!ok) $('stage-hint').textContent = C.ui.noWebgl;
  var first = indexFromHash();
  applyTheme(first >= 0 ? first : 0, false);
  if (ok) E.start();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { E.requestStill(); });

  /* Screenshot hook: stop the loop and draw one deterministic frame.
     APS.renderAt('temple-night', 3.2)  or  APS.renderAt('showroom', 2, { product: 'cake', angle: 0.8 }) */
  APS.renderAt = function (slug, seconds, o) {
    o = o || {};
    for (var i = 0; i < themes.length; i++) if (themes[i].slug === slug && (i !== cur || doc.body.getAttribute('data-theme') !== slug)) applyTheme(i, true);
    if (o.product) for (var k = 0; k < C.range.products.length; k++) if (C.range.products[k].id === o.product && k !== sel) selectProduct(k, false);
    E.freeze(seconds === undefined ? (themes[cur].hero.still || 0) : seconds, o.angle);
    return E.info();
  };
  APS.resume = function () { E.unfreeze(); };
  APS.setTheme = function (slug) { for (var i = 0; i < themes.length; i++) if (themes[i].slug === slug) applyTheme(i, true); };
})();
