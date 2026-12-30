/* PopperzIn shop desk. Plain classic script, no library, no external request. */
(function () {
  'use strict';

  var KEY = 'popperzin-demo';
  var LIM = { name: 80, desc: 400, help: 160, items: 200, variants: 20, modifiers: 40, options: 20, combos: 100, lines: 30, cats: 20 };
  var SAMPLE = { 'rockets': 'media/rockets.webp', 'flower-pots': 'media/flowerpot.jpg', 'ground-chakkars': 'media/chakkar.webp', 'sparklers': 'media/sparkler.jpg', 'multi-shot-cakes': 'media/cake.webp' };
  var EST = ['new', 'contacted', 'ready', 'done', 'cancelled'];
  var ELAB = { new: 'New', contacted: 'Contacted', ready: 'Ready to collect', done: 'Done', cancelled: 'Cancelled' };
  var ILAB = { active: 'Active', soldout: 'Sold out', hidden: 'Hidden' };
  var PRIVATE = 'Shop price, not shown on the website';
  var PAGES = [
    { id: 'home', label: 'Dashboard', icon: 'grid' },
    { id: 'enquiries', label: 'Enquiries', icon: 'inbox' },
    { id: 'products', label: 'Products', icon: 'box' },
    { id: 'combos', label: 'Combos', icon: 'layers' },
    { id: 'modifiers', label: 'Modifiers', icon: 'sliders' },
    { id: 'shop', label: 'Shop', icon: 'shop' }
  ];
  var ICONS = {
    grid: 'M4 4h6.5v6.5H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z', rupee: 'M7 4h10M7 9h10M7 4h3a5 5 0 010 10H7l7 6', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.500 2', users: 'M9 4a4 4 0 100 8 4 4 0 000-8zM2 20c0-4 3-6 7-6s7 2 7 6M16 4.500a4 4 0 010 7M18 14.500c2.500.700 4 2.500 4 5.500',
    home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
    inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5',
    box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
    layers: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
    sliders: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4M16 4v4M8 10v4M14 16v4',
    shop: 'M4 9l1-5h14l1 5M4 9v11h16V9M4 9h16M9 20v-6h6v6',
    up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
    phone: 'M5 4h4l2 5-3 2a12 12 0 005 5l2-3 5 2v4a1 1 0 01-1 1A17 17 0 014 5a1 1 0 011-1z',
    chat: 'M4 5h16v11H9l-5 4z', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
    lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3'
  };

  var S = {
    mode: null, email: '', doc: null,
    ui: { prodCat: 'all', prodQ: '', enqStatus: 'all', enqQ: '' },
    enq: { list: [], next: null, counts: null, loading: false, error: '' },
    newCount: null, shopDirty: null, sheets: []
  };

  /* ---------- small helpers ---------- */
  var uidN = 0;
  function uid() { return 'u' + (++uidN); }
  function add(el, c) {
    if (c == null || c === false || c === true) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, attrs) {
    var el = document.createElement(tag), k, v, val;
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    if (attrs) for (k in attrs) {
      v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') val = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    if (val !== undefined) el.value = val;
    return el;
  }
  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    p.setAttribute('d', ICONS[name]); s.appendChild(p); return s;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function rupee(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function $(id) { return document.getElementById(id); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function slug(name, taken, fallback) {
    var base = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || fallback || 'entry';
    var id = base, n = 2;
    while (taken.indexOf(id) !== -1) id = base + '-' + (n++);
    return id;
  }
  function parsePrice(t) {
    t = String(t == null ? '' : t).replace(/[,\s\u20B9]/g, '');
    if (t === '') return null;
    if (!/^\d{1,7}$/.test(t)) return undefined;
    return parseInt(t, 10);
  }
  function imgSrc(image) {
    if (!image) return null;
    if (image.indexOf('sample:') === 0) return SAMPLE[image.slice(7)] || 'media/sample/' + image.slice(7).replace(/[^a-z0-9-]/g, '') + '.webp';
    if (/^api\/image\/[A-Za-z0-9_-]+$/.test(image)) return image;
    if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image)) return image;
    return null;
  }
  function thumb(image, name, cls) {
    var src = imgSrc(image);
    if (src) return h('img', { class: cls || 'thumb', src: src, alt: '', loading: 'lazy', width: 56, height: 56 });
    return h('div', { class: cls || 'thumb', 'aria-hidden': 'true' }, cls ? 'No photo' : (String(name || '?').trim().charAt(0).toUpperCase() || '?'));
  }
  function when(ms) {
    var d = new Date(ms), now = new Date();
    if (isNaN(d)) return '';
    var t = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    var day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (ms >= day0) return 'Today, ' + t;
    if (ms >= day0 - 864e5) return 'Yesterday, ' + t;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }) + ', ' + t;
  }
  function pill(status, labels) { return h('span', { class: 'pill s-' + status }, labels[status] || status); }
  function privateNote() { return h('span', { class: 'private' }, icon('lock'), 'Not shown on the website'); }

  function toast(msg, bad) {
    var box = $('toasts') || document.body.appendChild(h('div', { class: 'toasts', id: 'toasts', role: 'status', 'aria-live': 'polite' }));
    var open = document.querySelectorAll('dialog[open]');
    var host = open.length ? open[open.length - 1] : document.body;
    if (box.parentNode !== host) host.appendChild(box);
    var t = h('div', { class: 'toast' + (bad ? ' bad' : '') }, msg);
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, bad ? 6000 : 2600);
  }

  function drop(d) { var box = $('toasts'); if (box && d.contains(box)) document.body.appendChild(box); d.close(); d.remove(); }

  /* ---------- own dialogs ---------- */
  function ask(o) {
    return new Promise(function (resolve) {
      var tid = uid(), done = false;
      var acts = h('div', { class: 'ask-acts' });
      var body = h('div', { class: 'ask-body' });
      (Array.isArray(o.body) ? o.body : [o.body]).forEach(function (b) { add(body, typeof b === 'string' ? h('p', null, b) : b); });
      var d = h('dialog', { class: 'ask', 'aria-labelledby': tid }, h('h2', { id: tid }, o.title), body, acts);
      function finish(v) { if (done) return; done = true; drop(d); resolve(v); }
      o.actions.forEach(function (a) {
        acts.appendChild(h('button', { type: 'button', class: 'btn ' + (a.kind || ''), onclick: function () { finish(a.value); } }, a.label));
      });
      d.addEventListener('cancel', function (e) { e.preventDefault(); finish(null); });
      d.addEventListener('close', function () { finish(null); });
      document.body.appendChild(d);
      d.showModal();
      var last = acts.lastChild; if (last) last.focus();
    });
  }
  function useList(names) { return h('ul', { class: 'uselist' }, names.slice(0, 12).map(function (n) { return h('li', null, n); }), names.length > 12 ? h('li', null, 'and ' + (names.length - 12) + ' more') : null); }

  /* ---------- data layer: server ---------- */
  function req(method, action, body) {
    var opt = { method: method, credentials: 'same-origin', headers: { 'X-Admin': '1' } };
    if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
    return fetch('api/admin/' + action, opt).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = JSON.parse(t); } catch (e) { /* not JSON */ }
        if (r.ok && j && typeof j === 'object') return j;
        var msg = j && typeof j.error === 'string' && j.error ? j.error :
          r.status === 401 ? 'You are signed out.' : r.status >= 500 ? 'The server had a problem. Please try again.' : 'That did not work. Please try again.';
        var err = new Error(msg); err.status = r.status; err.isJson = !!j; throw err;
      });
    }, function () {
      var err = new Error('Could not reach the server. Check the internet connection and try again.'); err.status = 0; throw err;
    });
  }
  function authed(p) {
    return p.catch(function (e) {
      if (e.status === 401) { reauth(); e.message = 'You were signed out. Sign in, then try again.'; }
      throw e;
    });
  }
  var server = {
    session: function () { return req('GET', 'session'); },
    setup: function (b) { return req('POST', 'setup', b); },
    login: function (b) { return req('POST', 'login', b); },
    logout: function () { return req('POST', 'logout', {}); },
    password: function (b) { return req('POST', 'password', b); },
    getCatalogue: function () { return authed(req('GET', 'catalogue')); },
    putCatalogue: function (doc) { return authed(req('PUT', 'catalogue', { doc: doc })); },
    enquiries: function (p) {
      var q = 'enquiries?status=' + encodeURIComponent(p.status || 'all') + '&q=' + encodeURIComponent(p.q || '') + '&before=' + encodeURIComponent(p.before == null ? '' : p.before);
      return authed(req('GET', q));
    },
    stats: function () { return authed(req('GET', 'stats')); },
    patchEnquiry: function (b) { return authed(req('PATCH', 'enquiries', b)); },
    deleteEnquiry: function (id) { return authed(req('DELETE', 'enquiries', { id: id })); },
    uploadImage: function (blob) {
      return blobToDataUrl(blob).then(function (url) {
        return authed(req('POST', 'image', { type: blob.type, data: url.slice(url.indexOf(',') + 1) }));
      }).then(function (r) { return r.image; });
    }
  };

  /* ---------- data layer: demo (same shape, kept in this browser) ---------- */
  var demoMem = null, demoWarned = false;
  function demoRead() {
    try {
      var t = localStorage.getItem(KEY);
      if (t) { var d = JSON.parse(t); if (d && d.doc && typeof d.doc === 'object') { if (!Array.isArray(d.enquiries)) d.enquiries = []; demoMem = d; } }
    } catch (e) { /* keep memory copy */ }
    return demoMem;
  }
  function demoWrite() {
    try { localStorage.setItem(KEY, JSON.stringify(demoMem)); }
    catch (e) { if (!demoWarned) { demoWarned = true; toast('This browser could not keep the demo data. It will be lost when you close the page.', true); } }
  }
  function later(v) { return new Promise(function (res) { setTimeout(function () { res(clone(v)); }, 60); }); }
  function fail(status, msg) { var e = new Error(msg); e.status = status; return Promise.reject(e); }
  var demo = {
    getCatalogue: function () { return later(demoRead().doc); },
    putCatalogue: function (doc) {
      var d = demoRead();
      if (doc.rev !== d.doc.rev) return fail(409, 'The catalogue was changed somewhere else.');
      d.doc = clone(doc); d.doc.rev = doc.rev + 1; demoWrite();
      return later({ rev: d.doc.rev });
    },
    enquiries: function (p) {
      var d = demoRead(), counts = { new: 0, contacted: 0, ready: 0, done: 0, cancelled: 0 };
      var q = String(p.q || '').toLowerCase().trim();
      var all = d.enquiries.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
      all.forEach(function (e) { if (counts[e.status] != null) counts[e.status]++; });
      var list = all.filter(function (e) {
        if (p.status && p.status !== 'all' && e.status !== p.status) return false;
        if (q && (e.name + ' ' + e.phone + ' ' + e.message + ' ' + (e.lines || []).map(function (l) { return l.name; }).join(' ')).toLowerCase().indexOf(q) === -1) return false;
        if (p.before && !(e.createdAt < Number(p.before))) return false;
        return true;
      });
      var page = list.slice(0, 30);
      return later({ list: page, next: list.length > 30 ? page[29].createdAt : null, counts: counts });
    },
    stats: function () {
      var from = Date.now() - 62 * 864e5;
      return later({ rows: demoRead().enquiries.filter(function (e) { return e.createdAt > from; }).map(function (e) { return { t: e.createdAt, s: e.status, who: String(e.phone || '').replace(/\D/g, '').slice(-10) || String(e.name).toLowerCase(), lines: e.lines || [] }; }) });
    },
    patchEnquiry: function (b) {
      var d = demoRead(), e = byId(d.enquiries, b.id);
      if (!e) return fail(404, 'That enquiry is no longer there.');
      if (b.status != null) e.status = b.status;
      if (b.note != null) e.note = b.note;
      demoWrite(); return later({ ok: true });
    },
    deleteEnquiry: function (id) {
      var d = demoRead(); d.enquiries = d.enquiries.filter(function (e) { return e.id !== id; });
      demoWrite(); return later({ ok: true });
    },
    uploadImage: function (blob) { return blobToDataUrl(blob); }
  };
  var api = server;

  var FALLBACK_DOC = { rev: 0, shop: { phone: '', whatsapp: '', address: '', hours: '' }, categories: [{ id: 'aerial', name: 'Sky' }, { id: 'ground', name: 'Ground' }, { id: 'handheld', name: 'Handheld' }], modifiers: [],
    items: [['rockets', 'Rockets', 'aerial', 0], ['flower-pots', 'Flower pots', 'ground', 1], ['ground-chakkars', 'Ground chakkars', 'ground', 2], ['sparklers', 'Sparklers', 'handheld', 3], ['multi-shot-cakes', 'Multi-shot cakes', 'aerial', 4]].map(function (r) {
      return { id: r[0], name: r[1], category: r[2], desc: '', image: 'sample:' + r[0], status: 'active', scene: r[3], price: null, variants: [], modifiers: [] };
    }), combos: [] };

  function demoSeed() {
    return fetch('data/catalogue.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return clone(FALLBACK_DOC); }).then(function (doc) {
      doc = normalise(doc);
      var rockets = byId(doc.items, 'rockets'), spark = byId(doc.items, 'sparklers'), pots = byId(doc.items, 'flower-pots');
      doc.modifiers = [
        { id: 'gift-packing-example', name: 'Gift packing (example)', help: 'Example only. Choose how it is packed.', min: 0, max: 1, options: [{ id: 'gift-box', name: 'Gift box', price: 50 }, { id: 'paper-bag', name: 'Paper bag', price: 0 }] },
        { id: 'extras-example', name: 'Extras (example)', help: 'Example only. Add anything you need.', min: 0, max: 2, options: [{ id: 'lighting-stick', name: 'Lighting stick', price: 20 }, { id: 'matchbox', name: 'Matchbox', price: 5 }] }
      ];
      if (rockets) { rockets.variants = [{ id: 'small-example', name: 'Small (example)', price: 100, status: 'active' }, { id: 'medium-example', name: 'Medium (example)', price: 180, status: 'active' }, { id: 'large-example', name: 'Large (example)', price: 260, status: 'soldout' }]; rockets.modifiers = ['gift-packing-example']; }
      if (spark) { spark.variants = [{ id: 'box-of-10-example', name: 'Box of 10 (example)', price: 40, status: 'active' }, { id: 'box-of-25-example', name: 'Box of 25 (example)', price: 90, status: 'active' }, { id: 'box-of-50-example', name: 'Box of 50 (example)', price: 160, status: 'active' }]; spark.modifiers = ['gift-packing-example', 'extras-example']; }
      if (pots) pots.price = 120;
      doc.combos = [];
      if (rockets && spark) doc.combos.push({ id: 'family-evening-example', name: 'Family evening box (example)', desc: 'Example combo. A little of everything for one evening.', image: '', status: 'active', price: 500,
        lines: [{ item: 'rockets', variant: 'medium-example', qty: 2 }, { item: 'sparklers', variant: 'box-of-25-example', qty: 1 }].concat(pots ? [{ item: 'flower-pots', variant: '', qty: 2 }] : []) });
      if (spark) doc.combos.push({ id: 'small-starter-example', name: 'Small starter set (example)', desc: 'Example combo. A small set for a short evening.', image: '', status: 'active', price: null,
        lines: [{ item: 'sparklers', variant: '', qty: 2 }].concat(pots ? [{ item: 'flower-pots', variant: '', qty: 1 }] : []) });
      var now = Date.now(), M = 60000;
      var enquiries = [
        { id: 'example-1', createdAt: now - 25 * M, status: 'new', note: '', name: 'Example customer 1', phone: '00000 00001', message: 'Example enquiry. Please call after 6 in the evening.',
          lines: [{ kind: 'item', id: 'rockets', name: 'Rockets', variant: 'Medium (example)', options: ['Gift box'], qty: 3, price: 180 }, { kind: 'item', id: 'flower-pots', name: 'Flower pots', variant: '', options: [], qty: 4, price: 120 }] },
        { id: 'example-2', createdAt: now - 3 * 60 * M, status: 'new', note: '', name: 'Example customer 2', phone: '00000 00002', message: '',
          lines: [{ kind: 'combo', id: 'family-evening-example', name: 'Family evening box (example)', variant: '', options: [], qty: 1, price: 500 }, { kind: 'item', id: 'ground-chakkars', name: 'Ground chakkars', variant: '', options: [], qty: 2, price: null }] },
        { id: 'example-3', createdAt: now - 26 * 60 * M, status: 'contacted', note: 'Example note. Will come on Saturday.', name: 'Example customer 3', phone: '00000 00003', message: 'Example enquiry.',
          lines: [{ kind: 'item', id: 'sparklers', name: 'Sparklers', variant: 'Box of 50 (example)', options: ['Gift box', 'Matchbox'], qty: 2, price: 160 }] },
        { id: 'example-4', createdAt: now - 3 * 24 * 60 * M, status: 'ready', note: '', name: 'Example customer 4', phone: '00000 00004', message: '',
          lines: [{ kind: 'item', id: 'multi-shot-cakes', name: 'Multi-shot cakes', variant: '', options: [], qty: 1, price: null }] }
      ];
      demoMem = { doc: doc, enquiries: enquiries }; demoWrite();
    });
  }

  function normalise(doc) {
    doc = doc && typeof doc === 'object' ? doc : {};
    if (typeof doc.rev !== 'number') doc.rev = 0;
    var s = doc.shop && typeof doc.shop === 'object' ? doc.shop : {};
    doc.shop = { phone: s.phone || '', whatsapp: s.whatsapp || '', address: s.address || '', hours: s.hours || '' };
    ['categories', 'modifiers', 'items', 'combos'].forEach(function (k) { if (!Array.isArray(doc[k])) doc[k] = []; });
    doc.items.forEach(function (i) { if (!Array.isArray(i.variants)) i.variants = []; if (!Array.isArray(i.modifiers)) i.modifiers = []; if (i.price === undefined) i.price = null; if (i.scene === undefined) i.scene = null; });
    doc.modifiers.forEach(function (m) { if (!Array.isArray(m.options)) m.options = []; });
    doc.combos.forEach(function (c) { if (!Array.isArray(c.lines)) c.lines = []; if (c.price === undefined) c.price = null; });
    return doc;
  }

  /* ---------- images ---------- */
  function blobToDataUrl(blob) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = function () { rej(new Error('Could not read that photo.')); }; r.readAsDataURL(blob); });
  }
  function toBlob(canvas, type, q) { return new Promise(function (res) { canvas.toBlob(function (b) { res(b); }, type, q); }); }
  function shrink(file, maxSide, maxBytes) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) { rej(new Error('Please choose a photo.')); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('This photo could not be opened. Try another one.')); };
      img.src = url;
    }).then(function (img) {
      var tries = [];
      [1, 0.75, 0.55].forEach(function (scale) { ['image/webp', 'image/jpeg'].forEach(function (type) { [0.85, 0.72, 0.6, 0.48, 0.36].forEach(function (q) { tries.push([scale, type, q]); }); }); });
      var canvas = document.createElement('canvas'), lastScale = 0, i = 0;
      function next() {
        if (i >= tries.length) throw new Error('This photo is too large. Try a smaller one.');
        var t = tries[i++];
        if (t[0] !== lastScale) {
          lastScale = t[0];
          var k = Math.min(1, maxSide * t[0] / Math.max(img.naturalWidth, img.naturalHeight));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * k)); canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
          var cx = canvas.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, canvas.width, canvas.height); cx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        return toBlob(canvas, t[1], t[2]).then(function (b) { return b && b.type === t[1] && b.size <= maxBytes ? b : next(); });
      }
      return next();
    });
  }

  /* ---------- saving the catalogue ---------- */
  var saving = Promise.resolve(); /* one save at a time, so two quick taps never clash */
  function commit(mutate, quiet) { var turn = saving.then(function () { return commitNow(mutate, quiet); }); saving = turn.catch(function () {}); return turn; }
  function commitNow(mutate, quiet) {
    var next = clone(S.doc);
    mutate(next);
    return api.putCatalogue(next).then(function (r) {
      next.rev = r && typeof r.rev === 'number' ? r.rev : next.rev + 1;
      S.doc = next; if (!quiet) refresh(); return next;
    }, function (e) {
      if (e.status === 409) conflict();
      throw e;
    });
  }
  var conflictOpen = false;
  function conflict() {
    if (conflictOpen) return; conflictOpen = true;
    ask({ title: 'Changed somewhere else', body: ['The catalogue was changed on another phone or computer, so this save did not go through.', 'Load the newest version, then save again. What you typed on this screen stays here.'],
      actions: [{ label: 'Load the newest', kind: 'pri', value: 1 }, { label: 'Not now', value: null }] }).then(function (v) {
      conflictOpen = false;
      if (!v) return;
      api.getCatalogue().then(function (doc) { S.doc = normalise(doc); refresh(); toast('Newest version loaded. Save again.'); }, function (e) { toast(e.message, true); });
    });
  }
  function quickSave(mutate, okMsg) {
    return commit(mutate).then(function () { toast(okMsg || 'Saved'); }, function (e) { refresh(); if (e.status !== 409) toast('Not saved. ' + e.message, true); });
  }

  /* ---------- sheet (edit panel) ---------- */
  function openSheet(o) {
    var tid = uid(), st = { closing: false, busy: false };
    var state = h('p', { class: 'state', role: 'status' });
    var saveBtn = o.save ? h('button', { type: 'button', class: 'btn pri' }, 'Save') : null;
    var closeBtn = h('button', { type: 'button', class: 'ib', 'aria-label': 'Close' }, icon('x'));
    var body = h('div', { class: 'sheet-body' });
    var d = h('dialog', { class: 'sheet', 'aria-labelledby': tid },
      h('div', { class: 'sheet-head' }, h('h2', { id: tid }, o.title), closeBtn), body,
      o.save ? h('div', { class: 'sheet-foot' }, state, saveBtn) : null);
    var ctx = {
      body: body, dialog: d,
      dirty: function () { return o.dirty ? o.dirty() : false; },
      setState: function (t, kind) { state.textContent = t; state.className = 'state' + (kind ? ' ' + kind : ''); },
      touch: function () { if (!o.save || st.busy) return; if (ctx.dirty()) ctx.setState('Changes not saved yet'); else ctx.setState(''); },
      close: function (force) {
        if (!force && ctx.dirty()) {
          ask({ title: 'Leave without saving?', body: 'Your changes on this screen are not saved yet.', actions: [{ label: 'Keep editing', kind: 'pri', value: null }, { label: 'Leave without saving', kind: 'danger', value: 1 }] })
            .then(function (v) { if (v) ctx.close(true); });
          return;
        }
        st.closing = true; drop(d);
        S.sheets = S.sheets.filter(function (x) { return x !== ctx; });
        if (o.onclose) o.onclose();
        if (ctx.opener && document.contains(ctx.opener)) ctx.opener.focus(); else { var m = $('main'); if (m) m.focus({ preventScroll: true }); }
      },
      setTitle: function (t) { $(tid).textContent = t; }
    };
    ctx.opener = document.activeElement;
    ctx.openerKey = ctx.opener && ctx.opener.getAttribute ? ctx.opener.getAttribute('data-fk') : null;
    closeBtn.addEventListener('click', function () { ctx.close(); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); ctx.close(); });
    d.addEventListener('close', function () {
      if (st.closing) return;
      Array.prototype.forEach.call(document.querySelectorAll('dialog.ask[open]'), function (x) { if (!x.querySelector('form')) x.close(); });
      d.showModal();
    }); /* a second Escape must not throw edits away */
    body.addEventListener('input', ctx.touch); body.addEventListener('change', ctx.touch);
    if (saveBtn) saveBtn.addEventListener('click', function () {
      if (st.busy) return;
      var p; try { p = o.save(ctx); } catch (e) { p = Promise.reject(e); }
      if (!p) return; /* validation stopped it */
      st.busy = true; saveBtn.disabled = true; ctx.setState('Saving\u2026');
      p.then(function () { st.busy = false; saveBtn.disabled = false; ctx.setState('Saved', 'ok'); },
        function (e) { st.busy = false; saveBtn.disabled = false; ctx.setState('Not saved. ' + (e && e.message || 'Please try again.'), 'bad'); });
    });
    o.build(body, ctx);
    document.body.appendChild(d);
    S.sheets.push(ctx);
    d.showModal();
    var first = body.querySelector('[data-first]') || closeBtn; first.focus();
    return ctx;
  }
  function invalid(input, msg) {
    input.setAttribute('aria-invalid', 'true');
    var f = input.closest('.f') || input.parentNode, e = f.querySelector('.err');
    if (!e) { e = h('span', { class: 'err', id: uid() }); f.appendChild(e); input.setAttribute('aria-describedby', e.id); }
    e.textContent = msg; input.focus();
    input.addEventListener('input', function clear() { input.removeAttribute('aria-invalid'); if (e.parentNode) e.parentNode.removeChild(e); input.removeEventListener('input', clear); });
    return null;
  }

  /* ---------- form parts ---------- */
  function field(label, control, hint) {
    var id = control.id || (control.id = uid()), hid = hint ? uid() : null;
    if (hid) control.setAttribute('aria-describedby', hid);
    return h('div', { class: 'f' }, h('label', { for: id }, label), control, hint ? h('span', { class: 'hint', id: hid }, hint) : null);
  }
  function textInput(obj, key, o) {
    o = o || {};
    return h(o.area ? 'textarea' : 'input', { type: o.area ? null : (o.type || 'text'), value: obj[key] || '', maxlength: o.max, autocomplete: o.auto || 'off', inputmode: o.inputmode, 'data-first': o.first, rows: o.area ? 3 : null, placeholder: o.placeholder,
      oninput: function (e) { obj[key] = e.target.value; } });
  }
  /* optional Malayalam text; left out of the data while it is empty */
  function mlInput(obj, key, o) {
    o = o || {};
    return h(o.area ? 'textarea' : 'input', { type: o.area ? null : 'text', lang: 'ml', value: obj[key] || '', maxlength: o.max || LIM.name, autocomplete: 'off', rows: o.area ? 3 : null, placeholder: '\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02',
      oninput: function (e) { if (e.target.value.trim()) obj[key] = e.target.value; else delete obj[key]; } });
  }
  var ML_HINT = 'Optional. Shown when a visitor picks Malayalam. If empty, the English shows.';
  function priceInput(obj, key, small) {
    var inp = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 7, placeholder: small ? 'No price' : 'Leave empty if no price', value: obj[key] == null ? '' : String(obj[key]), 'data-price': true });
    inp.addEventListener('input', function () {
      var clean = inp.value.replace(/\D/g, '').slice(0, 7);
      if (clean !== inp.value) inp.value = clean; /* digits only, so a wrong key never becomes a wrong price */
      obj[key] = clean === '' ? null : parseInt(clean, 10);
    });
    return inp;
  }
  function checkPrices(root) {
    var bad = null;
    Array.prototype.forEach.call(root.querySelectorAll('[data-price]'), function (i) { if (!bad && parsePrice(i.value) === undefined) bad = i; });
    if (bad) { invalid(bad, 'Use whole rupees, numbers only.'); return false; }
    return true;
  }
  function segmented(legend, name, options, value, onpick, hint) {
    name = name + uid();
    return h('fieldset', { class: 'f' }, h('legend', { class: 'lab' }, legend),
      h('div', { class: 'seg' }, options.map(function (o) {
        return h('label', null, h('input', { type: 'radio', name: name, value: o[0], checked: o[0] === value, onchange: function () { onpick(o[0]); } }), o[1]);
      })), hint ? h('span', { class: 'hint' }, hint) : null);
  }
  function photoField(draft, ctx) {
    var box = h('div', { class: 'photo' }), file = h('input', { type: 'file', accept: 'image/*', class: 'vh', tabindex: '-1', 'aria-hidden': 'true' });
    var msg = h('span', { class: 'hint', role: 'status' });
    function draw() {
      box.textContent = '';
      var choose = h('button', { type: 'button', class: 'btn', onclick: function () { file.click(); } }, draft.image ? 'Change photo' : 'Choose photo');
      add(box, [thumb(draft.image, '', 'pv'), h('div', { class: 'pa' }, choose,
        draft.image ? h('button', { type: 'button', class: 'btn quiet', onclick: function () { draft.image = ''; draw(); ctx.touch(); } }, 'Remove photo') : null)]);
    }
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; file.value = '';
      if (!f) return;
      msg.textContent = 'Preparing the photo\u2026';
      var demoMode = S.mode === 'demo';
      shrink(f, demoMode ? 800 : 1000, demoMode ? 150 * 1024 : 220 * 1024).then(function (b) { return api.uploadImage(b); }).then(function (image) {
        draft.image = image; msg.textContent = 'Photo ready. Press Save to keep it.'; draw(); ctx.touch();
      }, function (e) { msg.textContent = 'Photo not added. ' + e.message; });
    });
    draw();
    return h('div', { class: 'f' }, h('span', { class: 'lab' }, 'Photo'), box, file, msg);
  }
  /* A list of editable rows with move up, move down and delete that work by touch and keyboard. */
  function rowsEditor(o) {
    var ol = h('ol', { class: 'rowlist' }), count = h('span', { class: 'note' });
    var addBtn = h('button', { type: 'button', class: 'btn', onclick: function () {
      if (o.list.length >= o.max) return;
      o.list.push(o.make()); draw(); o.touch();
      var li = ol.lastChild, f = li && li.querySelector('input,select'); if (f) f.focus();
    } }, icon('plus'), o.addLabel);
    function label(r, i) { return (o.nameOf(r) || o.noun + ' ' + (i + 1)); }
    function move(i, dir) {
      var j = i + dir, t = o.list[i]; o.list[i] = o.list[j]; o.list[j] = t; draw(); o.touch();
      var li = ol.children[j], b = li.querySelector(dir < 0 ? '[data-up]' : '[data-down]');
      if (b.disabled) b = li.querySelector(dir < 0 ? '[data-down]' : '[data-up]');
      b.focus();
    }
    function remove(i) {
      Promise.resolve(o.beforeRemove ? o.beforeRemove(o.list[i]) : true).then(function (ok) {
        if (!ok) return;
        o.list.splice(i, 1); draw(); o.touch(); addBtn.focus();
      });
    }
    function draw() {
      ol.textContent = '';
      o.list.forEach(function (r, i) {
        var n = label(r, i);
        var li = ol.appendChild(h('li', null, o.row(r, i, api2),
          h('div', { class: 'row-tools' },
            h('button', { type: 'button', class: 'ib', 'data-up': true, 'aria-label': 'Move ' + n + ' up', disabled: i === 0, onclick: function () { move(i, -1); } }, icon('up')),
            h('button', { type: 'button', class: 'ib', 'data-down': true, 'aria-label': 'Move ' + n + ' down', disabled: i === o.list.length - 1, onclick: function () { move(i, 1); } }, icon('down')),
            o.tools ? o.tools(r, i) : null,
            h('span', { class: 'sp' }),
            h('button', { type: 'button', class: 'ib danger', 'data-del': true, 'aria-label': 'Delete ' + n, onclick: function () { remove(i); } }, icon('trash')))));
        function relabel() { /* keep the button names in step with what is typed */
          var m = label(r, i);
          li.querySelector('[data-up]').setAttribute('aria-label', 'Move ' + m + ' up');
          li.querySelector('[data-down]').setAttribute('aria-label', 'Move ' + m + ' down');
          li.querySelector('[data-del]').setAttribute('aria-label', 'Delete ' + m);
        }
        li.addEventListener('input', relabel); li.addEventListener('change', relabel);
      });
      addBtn.disabled = o.list.length >= o.max;
      count.textContent = o.list.length >= o.max ? 'That is the most allowed (' + o.max + ').' : (o.list.length ? '' : o.empty || '');
    }
    var api2 = { redraw: function (i, sel) { draw(); var li = ol.children[i], f = li && li.querySelector(sel); if (f) f.focus(); } };
    draw();
    return h('div', null, ol, h('div', { class: 'rows-foot' }, addBtn, count));
  }
  function rf(label, control, cls) { var id = control.id || (control.id = uid()); return h('div', { class: 'rf' + (cls ? ' ' + cls : '') }, h('label', { for: id }, label), control); }

  /* ---------- look-ups ---------- */
  function combosUsingItem(doc, itemId, variantId) {
    return doc.combos.filter(function (c) { return c.lines.some(function (l) { return l.item === itemId && (variantId == null || l.variant === variantId); }); });
  }
  function catName(id) { var c = byId(S.doc.categories, id); return c ? c.name : 'No category'; }
  function linePrice(doc, l) {
    var it = byId(doc.items, l.item); if (!it) return null;
    if (it.variants.length) { var v = byId(it.variants, l.variant); return v ? v.price : null; }
    return it.price;
  }
  function comboSum(doc, lines) {
    var sum = 0, known = 0;
    lines.forEach(function (l) { var p = linePrice(doc, l); if (p != null) { sum += p * (l.qty || 1); known++; } });
    return { sum: sum, known: known, total: lines.length };
  }
  function itemPriceText(it) {
    if (it.variants.length) {
      var ps = it.variants.map(function (v) { return v.price; }).filter(function (p) { return p != null; });
      if (!ps.length) return plural(it.variants.length, 'variant');
      var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
      return plural(it.variants.length, 'variant') + ', ' + (lo === hi ? rupee(lo) : rupee(lo) + ' to ' + rupee(hi));
    }
    return it.price != null ? rupee(it.price) : 'No price';
  }

  /* ---------- editors ---------- */
  function editProduct(id) {
    var orig = id ? byId(S.doc.items, id) : null;
    if (!orig && S.doc.items.length >= LIM.items) { toast('You have the most products allowed (' + LIM.items + ').', true); return; }
    var draft = orig ? clone(orig) : { id: '', name: '', category: S.ui.prodCat !== 'all' && byId(S.doc.categories, S.ui.prodCat) ? S.ui.prodCat : (S.doc.categories[0] ? S.doc.categories[0].id : ''), desc: '', image: '', status: 'active', scene: null, price: null, variants: [], modifiers: [] };
    var base = clone(draft), newCats = [], nameInp, catSel;
    openSheet({
      title: orig ? 'Edit product' : 'New product',
      dirty: function () { return !same(draft, base) || newCats.length > 0; },
      build: function (body, ctx) {
        nameInp = textInput(draft, 'name', { max: LIM.name, first: !orig });
        function catOptions() {
          var opts = [h('option', { value: '' }, 'No category')];
          S.doc.categories.concat(newCats).forEach(function (c) { opts.push(h('option', { value: c.id }, c.name)); });
          return opts;
        }
        catSel = h('select', { onchange: function () { draft.category = catSel.value; } }, catOptions());
        catSel.value = draft.category || '';
        var newCat = h('input', { type: 'text', maxlength: LIM.name, autocomplete: 'off', placeholder: 'New category name' });
        var newCatBox = h('div', { class: 'f', hidden: true }, h('label', { for: (newCat.id = uid()) }, 'New category'),
          h('div', { style: 'display:flex;gap:8px' }, newCat, h('button', { type: 'button', class: 'btn', onclick: function () {
            var n = newCat.value.trim(); if (!n) return invalid(newCat, 'Type a name for the category.');
            if (S.doc.categories.length + newCats.length >= LIM.cats) return invalid(newCat, 'You have the most categories allowed (' + LIM.cats + ').');
            var c = { id: slug(n, S.doc.categories.concat(newCats).map(function (x) { return x.id; }), 'category'), name: n };
            newCats.push(c); draft.category = c.id;
            catSel.textContent = ''; add(catSel, catOptions()); catSel.value = c.id;
            newCat.value = ''; newCatBox.hidden = true; catSel.focus(); ctx.touch();
          } }, 'Add')));
        var priceBox = h('div');
        function drawPrice() {
          priceBox.textContent = '';
          if (draft.variants.length) add(priceBox, h('div', { class: 'f' }, h('span', { class: 'lab' }, 'Shop price'), h('p', { class: 'note' }, 'This product has variants, so each variant has its own price below.')));
          else add(priceBox, field('Shop price (\u20B9)', priceInput(draft, 'price'), PRIVATE + '.'));
        }
        drawPrice();
        var variants = rowsEditor({
          list: draft.variants, max: LIM.variants, noun: 'variant', addLabel: 'Add a variant', empty: 'No variants. The product is offered as one thing.',
          nameOf: function (v) { return v.name; },
          make: function () { return { id: '', name: '', price: null, status: 'active' }; },
          touch: function () { drawPrice(); ctx.touch(); },
          row: function (v) {
            return h('div', { class: 'row-main' },
              rf('Variant name', h('input', { type: 'text', maxlength: LIM.name, autocomplete: 'off', value: v.name, placeholder: 'Such as Small or Box of 10', oninput: function (e) { v.name = e.target.value; } })),
              rf('Shop price (\u20B9)', priceInput(v, 'price', true)),
              rf('In Malayalam (optional)', mlInput(v, 'nameMl'), 'wide'),
              h('label', { class: 'check wide' }, h('input', { type: 'checkbox', checked: v.status === 'soldout', onchange: function (e) { v.status = e.target.checked ? 'soldout' : 'active'; } }), 'Sold out'));
          },
          beforeRemove: function (v) {
            if (!v.id || !orig) return true;
            var used = combosUsingItem(S.doc, orig.id, v.id);
            if (!used.length) return true;
            return ask({ title: 'This variant is in a combo', body: [h('p', null, '\u201C' + (v.name || 'This variant') + '\u201D is used in:'), useList(used.map(function (c) { return c.name; })), h('p', null, 'If you delete it and save, those combos will leave the variant for the customer to choose.')],
              actions: [{ label: 'Delete the variant', kind: 'danger', value: 1 }, { label: 'Keep it', value: null }] });
          }
        });
        var mods = S.doc.modifiers.length ? h('div', { class: 'checks' }, S.doc.modifiers.map(function (m) {
          return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: draft.modifiers.indexOf(m.id) !== -1, onchange: function (e) {
            draft.modifiers = draft.modifiers.filter(function (x) { return x !== m.id; }); if (e.target.checked) draft.modifiers.push(m.id);
          } }), m.name);
        })) : h('p', { class: 'note' }, 'No modifiers yet. Make one in Modifiers, then come back to attach it.');
        var used = orig ? combosUsingItem(S.doc, orig.id) : [];
        add(body, h('div', { class: 'card' },
          field('Name', nameInp),
          field('Name in Malayalam', mlInput(draft, 'nameMl'), ML_HINT),
          h('div', { class: 'f' }, h('label', { for: (catSel.id = uid()) }, 'Category'), catSel,
            h('button', { type: 'button', class: 'linkbtn', onclick: function () { newCatBox.hidden = false; newCat.focus(); } }, 'Add a new category')),
          newCatBox,
          field('Description', textInput(draft, 'desc', { area: true, max: LIM.desc }), 'Shown on the website.'),
          field('Description in Malayalam', mlInput(draft, 'descMl', { area: true, max: LIM.desc })),
          photoField(draft, ctx),
          segmented('Status', 'st', [['active', 'Active'], ['soldout', 'Sold out'], ['hidden', 'Hidden']], draft.status, function (v) { draft.status = v; }, 'Hidden products do not appear on the website.'),
          priceBox,
          h('div', { class: 'block' }, h('h3', null, 'Variants'), h('p', null, 'Sizes or packs of the same product. Each can have its own shop price. ', privateNote()), variants),
          h('div', { class: 'block' }, h('h3', null, 'Modifiers'), h('p', null, 'Choices a customer can add to this product, such as gift packing.'), mods),
          orig ? h('div', { class: 'block' }, h('h3', null, 'Used in combos'), used.length ? [h('p', null, 'This product is part of:'), useList(used.map(function (c) { return c.name; }))] : h('p', null, 'Not in any combo.')) : null,
          orig ? h('div', { class: 'block' }, h('button', { type: 'button', class: 'btn danger', onclick: function () { deleteProduct(orig.id, ctx); } }, icon('trash'), 'Delete this product')) : null));
      },
      save: function (ctx) {
        draft.name = draft.name.trim();
        if (!draft.name) return invalid(nameInp, 'Give the product a name.');
        if (!checkPrices(ctx.body)) return null;
        var blank = null;
        draft.variants.forEach(function (v, i) { v.name = v.name.trim(); if (!v.name && blank == null) blank = i; });
        if (blank != null) return invalid(ctx.body.querySelectorAll('.rowlist')[0].children[blank].querySelector('input'), 'Give this variant a name, or delete it.');
        var taken = draft.variants.map(function (v) { return v.id; }).filter(Boolean);
        draft.variants.forEach(function (v) { if (!v.id) { v.id = slug(v.name, taken, 'variant'); taken.push(v.id); } });
        if (draft.variants.length) draft.price = null;
        return commit(function (doc) {
          newCats.forEach(function (c) { if (!byId(doc.categories, c.id) && doc.categories.length < LIM.cats) doc.categories.push(c); });
          if (!draft.id) draft.id = slug(draft.name, doc.items.map(function (i) { return i.id; }), 'product');
          var at = -1; doc.items.forEach(function (it, i) { if (it.id === draft.id) at = i; });
          if (at >= 0) doc.items[at] = clone(draft); else doc.items.push(clone(draft));
          var vids = draft.variants.map(function (v) { return v.id; });
          doc.combos.forEach(function (c) { c.lines.forEach(function (l) { if (l.item === draft.id && l.variant && vids.indexOf(l.variant) === -1) l.variant = ''; }); });
        }).then(function () { base = clone(draft); newCats = []; orig = orig || byId(S.doc.items, draft.id); ctx.setTitle('Edit product'); });
      }
    });
  }
  function deleteProduct(id, ctx) {
    var it = byId(S.doc.items, id); if (!it) return;
    var used = combosUsingItem(S.doc, id);
    var body = used.length ? [h('p', null, '\u201C' + it.name + '\u201D is part of:'), useList(used.map(function (c) { return c.name; })), h('p', null, 'Deleting it also takes it out of those combos. Hiding keeps everything and only takes it off the website.')]
      : ['\u201C' + it.name + '\u201D will be removed for good. Hiding keeps it and only takes it off the website.'];
    var actions = [{ label: 'Delete', kind: 'danger', value: 'del' }];
    if (it.status !== 'hidden') actions.push({ label: 'Hide instead', kind: 'pri', value: 'hide' });
    actions.push({ label: 'Keep it', value: null });
    ask({ title: 'Delete this product?', body: body, actions: actions }).then(function (v) {
      if (!v) return;
      commit(function (doc) {
        if (v === 'hide') { var x = byId(doc.items, id); if (x) x.status = 'hidden'; return; }
        doc.items = doc.items.filter(function (i) { return i.id !== id; });
        doc.combos.forEach(function (c) { c.lines = c.lines.filter(function (l) { return l.item !== id; }); });
      }).then(function () { if (ctx) ctx.close(true); toast(v === 'hide' ? 'Hidden from the website' : 'Product deleted'); }, function (e) { if (e.status !== 409) toast('Not saved. ' + e.message, true); });
    });
  }

  function editCombo(id) {
    var orig = id ? byId(S.doc.combos, id) : null;
    if (!orig && S.doc.combos.length >= LIM.combos) { toast('You have the most combos allowed (' + LIM.combos + ').', true); return; }
    if (!S.doc.items.length) { toast('Add a product first. A combo is made of products.', true); return; }
    var draft = orig ? clone(orig) : { id: '', name: '', desc: '', image: '', status: 'active', price: null, lines: [] };
    var base = clone(draft), nameInp;
    openSheet({
      title: orig ? 'Edit combo' : 'New combo',
      dirty: function () { return !same(draft, base); },
      build: function (body, ctx) {
        nameInp = textInput(draft, 'name', { max: LIM.name, first: !orig });
        var sumBox = h('p', { class: 'sumbox', role: 'status' });
        function drawSum() {
          var s = comboSum(S.doc, draft.lines);
          sumBox.textContent = '';
          if (!s.total) add(sumBox, 'Add products to see what the parts add up to.');
          else if (!s.known) add(sumBox, 'The parts have no shop prices yet, so there is no sum.');
          else add(sumBox, ['The parts add up to ', h('b', null, rupee(s.sum)), s.known < s.total ? ' for ' + s.known + ' of ' + s.total + ' lines. The others have no fixed price.' : '.']);
        }
        var lines = rowsEditor({
          list: draft.lines, max: LIM.lines, noun: 'line', addLabel: 'Add a product', empty: 'No products in this combo yet.',
          nameOf: function (l) { var it = byId(S.doc.items, l.item); return it ? it.name : ''; },
          make: function () { return { item: S.doc.items[0].id, variant: '', qty: 1 }; },
          touch: function () { drawSum(); ctx.touch(); },
          row: function (l, i, rows) {
            var it = byId(S.doc.items, l.item);
            var ps = h('select', { 'data-prod': true, onchange: function () { l.item = ps.value; l.variant = ''; rows.redraw(i, '[data-prod]'); drawSum(); ctx.touch(); } },
              it ? null : h('option', { value: l.item }, 'Product no longer exists'),
              S.doc.items.map(function (x) { return h('option', { value: x.id }, x.name + (x.status === 'hidden' ? ' (hidden)' : x.status === 'soldout' ? ' (sold out)' : '')); }));
            ps.value = l.item;
            var hasV = it && it.variants.length;
            var vs = h('select', { disabled: !hasV, onchange: function () { l.variant = vs.value; drawSum(); } },
              h('option', { value: '' }, hasV ? 'Customer chooses' : 'No variants'),
              hasV ? it.variants.map(function (v) { return h('option', { value: v.id }, v.name + (v.price != null ? ', ' + rupee(v.price) : '')); }) : null);
            vs.value = hasV && byId(it.variants, l.variant) ? l.variant : '';
            var q = h('input', { type: 'number', min: 1, max: 99, step: 1, inputmode: 'numeric', value: l.qty, oninput: function () { var n = parseInt(q.value, 10); if (n >= 1 && n <= 99) { l.qty = n; drawSum(); } }, onblur: function () { q.value = l.qty; } });
            return h('div', { class: 'row-main line' }, rf('Product', ps), rf('Variant', vs), rf('How many', q));
          }
        });
        drawSum();
        add(body, h('div', { class: 'card' },
          field('Name', nameInp),
          field('Name in Malayalam', mlInput(draft, 'nameMl'), ML_HINT),
          field('Description', textInput(draft, 'desc', { area: true, max: LIM.desc }), 'Shown on the website.'),
          field('Description in Malayalam', mlInput(draft, 'descMl', { area: true, max: LIM.desc })),
          photoField(draft, ctx),
          segmented('Status', 'st', [['active', 'Active'], ['soldout', 'Sold out'], ['hidden', 'Hidden']], draft.status, function (v) { draft.status = v; }, 'Hidden combos do not appear on the website.'),
          h('div', { class: 'block' }, h('h3', null, 'What is in it'), h('p', null, 'Choose each product, its variant and how many.'), lines),
          h('div', { class: 'block' }, h('h3', null, 'Shop price'), h('p', null, 'Your price for the whole combo, beside what its parts add up to. ', privateNote()),
            field('Combo price (\u20B9)', priceInput(draft, 'price'), PRIVATE + '.'), sumBox),
          orig ? h('div', { class: 'block' }, h('button', { type: 'button', class: 'btn danger', onclick: function () {
            ask({ title: 'Delete this combo?', body: '\u201C' + orig.name + '\u201D will be removed for good. Its products stay.', actions: [{ label: 'Delete', kind: 'danger', value: 1 }, { label: 'Keep it', value: null }] }).then(function (v) {
              if (!v) return;
              commit(function (doc) { doc.combos = doc.combos.filter(function (c) { return c.id !== orig.id; }); }).then(function () { ctx.close(true); toast('Combo deleted'); }, function (e) { if (e.status !== 409) toast('Not saved. ' + e.message, true); });
            });
          } }, icon('trash'), 'Delete this combo')) : null));
      },
      save: function (ctx) {
        draft.name = draft.name.trim();
        if (!draft.name) return invalid(nameInp, 'Give the combo a name.');
        if (!checkPrices(ctx.body)) return null;
        if (!draft.lines.length) { ctx.setState('Add at least one product to the combo.', 'bad'); return null; }
        return commit(function (doc) {
          if (!draft.id) draft.id = slug(draft.name, doc.combos.map(function (c) { return c.id; }), 'combo');
          var at = -1; doc.combos.forEach(function (c, i) { if (c.id === draft.id) at = i; });
          if (at >= 0) doc.combos[at] = clone(draft); else doc.combos.push(clone(draft));
        }).then(function () { base = clone(draft); orig = orig || byId(S.doc.combos, draft.id); ctx.setTitle('Edit combo'); });
      }
    });
  }

  function editModifier(id) {
    var orig = id ? byId(S.doc.modifiers, id) : null;
    if (!orig && S.doc.modifiers.length >= LIM.modifiers) { toast('You have the most modifiers allowed (' + LIM.modifiers + ').', true); return; }
    var draft = orig ? clone(orig) : { id: '', name: '', help: '', min: 0, max: 1, options: [] };
    var attached = S.doc.items.filter(function (i) { return orig && i.modifiers.indexOf(orig.id) !== -1; }).map(function (i) { return i.id; });
    var base = clone(draft), baseAtt = attached.slice(), nameInp, several = draft.max > 1;
    openSheet({
      title: orig ? 'Edit modifier' : 'New modifier',
      dirty: function () { return !same(draft, base) || !same(attached.slice().sort(), baseAtt.slice().sort()); },
      build: function (body, ctx) {
        nameInp = textInput(draft, 'name', { max: LIM.name, first: !orig, placeholder: 'Such as Gift packing' });
        var maxInp = h('input', { type: 'number', min: 2, max: LIM.options, step: 1, inputmode: 'numeric', value: Math.max(2, draft.max) });
        maxInp.addEventListener('input', function () { var n = parseInt(maxInp.value, 10); if (n >= 2 && n <= LIM.options) draft.max = n; });
        var maxBox = field('How many can they pick at most?', maxInp);
        maxBox.hidden = !several;
        var options = rowsEditor({
          list: draft.options, max: LIM.options, noun: 'choice', addLabel: 'Add a choice', empty: 'No choices yet. Add at least one.',
          nameOf: function (o) { return o.name; }, make: function () { return { id: '', name: '', price: 0 }; }, touch: ctx.touch,
          row: function (o) {
            return h('div', { class: 'row-main' },
              rf('Choice', h('input', { type: 'text', maxlength: LIM.name, autocomplete: 'off', value: o.name, placeholder: 'Such as Gift box', oninput: function (e) { o.name = e.target.value; } })),
              rf('Extra (\u20B9)', priceInput(o, 'price', true)),
              rf('In Malayalam (optional)', mlInput(o, 'nameMl'), 'wide'));
          }
        });
        var prods = S.doc.items.length ? h('div', { class: 'checks' }, S.doc.items.map(function (it) {
          return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: attached.indexOf(it.id) !== -1, onchange: function (e) {
            attached = attached.filter(function (x) { return x !== it.id; }); if (e.target.checked) attached.push(it.id);
          } }), it.name);
        })) : h('p', { class: 'note' }, 'No products yet.');
        add(body, h('div', { class: 'card' },
          h('p', { class: 'note', style: 'margin-bottom:14px' }, 'Choices a customer can add to a product, such as gift packing.'),
          field('Name', nameInp),
          field('Name in Malayalam', mlInput(draft, 'nameMl'), ML_HINT),
          field('Short help text', textInput(draft, 'help', { max: LIM.help, placeholder: 'Such as Choose how it is packed' }), 'Shown to the customer under the name.'),
          field('Help text in Malayalam', mlInput(draft, 'helpMl', { max: LIM.help })),
          segmented('Does the customer have to choose?', 'req', [['0', 'Optional'], ['1', 'Required']], draft.min > 0 ? '1' : '0', function (v) { draft.min = v === '1' ? 1 : 0; ctx.touch(); }),
          segmented('How many can they pick?', 'many', [['one', 'Pick one'], ['several', 'Pick several']], several ? 'several' : 'one', function (v) {
            several = v === 'several'; maxBox.hidden = !several;
            draft.max = several ? Math.max(2, Math.min(LIM.options, draft.options.length || 2)) : 1; maxInp.value = Math.max(2, draft.max); ctx.touch();
          }),
          maxBox,
          h('div', { class: 'block' }, h('h3', null, 'Choices'), h('p', null, 'The extra is your shop price added for that choice. Use 0 for no extra. ', privateNote()), options),
          h('div', { class: 'block' }, h('h3', null, 'Products that offer this'), h('p', null, 'Tick every product where the customer can make this choice.'), prods),
          orig ? h('div', { class: 'block' }, h('button', { type: 'button', class: 'btn danger', onclick: function () {
            var used = S.doc.items.filter(function (i) { return i.modifiers.indexOf(orig.id) !== -1; });
            ask({ title: 'Delete this modifier?', body: used.length ? [h('p', null, '\u201C' + orig.name + '\u201D is offered on:'), useList(used.map(function (i) { return i.name; })), h('p', null, 'Deleting it also takes it off those products.')] : '\u201C' + orig.name + '\u201D will be removed for good.',
              actions: [{ label: 'Delete', kind: 'danger', value: 1 }, { label: 'Keep it', value: null }] }).then(function (v) {
              if (!v) return;
              commit(function (doc) {
                doc.modifiers = doc.modifiers.filter(function (m) { return m.id !== orig.id; });
                doc.items.forEach(function (i) { i.modifiers = i.modifiers.filter(function (x) { return x !== orig.id; }); });
              }).then(function () { ctx.close(true); toast('Modifier deleted'); }, function (e) { if (e.status !== 409) toast('Not saved. ' + e.message, true); });
            });
          } }, icon('trash'), 'Delete this modifier')) : null));
      },
      save: function (ctx) {
        draft.name = draft.name.trim(); draft.help = draft.help.trim();
        if (!draft.name) return invalid(nameInp, 'Give the modifier a name.');
        if (!checkPrices(ctx.body)) return null;
        var blank = null;
        draft.options.forEach(function (o, i) { o.name = o.name.trim(); if (o.price == null) o.price = 0; if (!o.name && blank == null) blank = i; });
        if (blank != null) return invalid(ctx.body.querySelector('.rowlist').children[blank].querySelector('input'), 'Give this choice a name, or delete it.');
        if (!draft.options.length) { ctx.setState('Add at least one choice.', 'bad'); return null; }
        var taken = draft.options.map(function (o) { return o.id; }).filter(Boolean);
        draft.options.forEach(function (o) { if (!o.id) { o.id = slug(o.name, taken, 'choice'); taken.push(o.id); } });
        if (draft.max > 1) draft.max = Math.max(1, Math.min(draft.max, draft.options.length));
        if (draft.max < 1) draft.max = 1;
        return commit(function (doc) {
          if (!draft.id) draft.id = slug(draft.name, doc.modifiers.map(function (m) { return m.id; }), 'modifier');
          var at = -1; doc.modifiers.forEach(function (m, i) { if (m.id === draft.id) at = i; });
          if (at >= 0) doc.modifiers[at] = clone(draft); else doc.modifiers.push(clone(draft));
          doc.items.forEach(function (i) {
            i.modifiers = i.modifiers.filter(function (x) { return x !== draft.id; });
            if (attached.indexOf(i.id) !== -1) i.modifiers.push(draft.id);
          });
        }).then(function () { base = clone(draft); baseAtt = attached.slice(); orig = orig || byId(S.doc.modifiers, draft.id); ctx.setTitle('Edit modifier'); });
      }
    });
  }

  /* ---------- enquiries ---------- */
  function loadEnquiries(more) {
    var q = S.enq; q.loading = true; q.error = '';
    var token = (q.token = (q.token || 0) + 1);
    return api.enquiries({ status: S.ui.enqStatus, q: S.ui.enqQ, before: more ? q.next : null }).then(function (r) {
      if (token !== q.token) return;
      var list = Array.isArray(r.list) ? r.list : [];
      q.list = more ? q.list.concat(list) : list; q.next = r.next || null; q.counts = r.counts || q.counts; q.loading = false;
      setNewCount(q.counts);
    }, function (e) { if (token !== q.token) return; q.loading = false; q.error = e.message; });
  }
  function setNewCount(counts) {
    if (!counts) return;
    S.newCount = counts.new || 0; drawNav();
  }
  function enqSummary(e) {
    var lines = e.lines || [];
    return lines.map(function (l) { return l.qty + ' \u00D7 ' + l.name + (l.variant ? ' (' + l.variant + ')' : ''); }).join(', ') || 'No items listed';
  }
  function enqRow(e) {
    return h('li', null, h('button', { type: 'button', class: 'erow', 'data-fk': 'enq-' + e.id, onclick: function () { openEnquiry(e); } },
      h('span', { class: 'who' }, e.name || 'No name given'),
      h('span', { class: 'meta' }, pill(e.status, ELAB), h('span', { class: 'when' }, when(e.createdAt))),
      h('span', { class: 'what' }, enqSummary(e))));
  }
  function waLink(e) {
    var d = String(e.phone || '').replace(/\D/g, '');
    if (d.length === 10) d = '91' + d;
    if (d.length < 8) return null;
    return 'https://wa.me/' + d + '?text=' + encodeURIComponent('Hello' + (e.name ? ' ' + e.name : '') + ', this is PopperzIn about your cracker enquiry.');
  }
  function openEnquiry(e) {
    e = clone(e);
    var savedNote = e.note || '';
    var noteArea, noteState = h('span', { class: 'state', role: 'status' }), changed = false;
    openSheet({
      title: 'Enquiry',
      dirty: function () { return noteArea && noteArea.value !== savedNote; },
      onclose: function () { if (changed) reloadEnquiryViews(); },
      build: function (body, ctx) {
        var digits = String(e.phone || '').replace(/[^\d+]/g, ''), wa = waLink(e), lines = e.lines || [];
        var priced = lines.filter(function (l) { return typeof l.price === 'number'; });
        var total = priced.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
        var statusBox = h('div');
        function drawStatus() {
          statusBox.textContent = '';
          add(statusBox, segmented('Status', 'es', EST.map(function (s) { return [s, ELAB[s]]; }), e.status, function (v) {
            var before = e.status; e.status = v;
            api.patchEnquiry({ id: e.id, status: v }).then(function () { changed = true; toast('Status saved: ' + ELAB[v]); }, function (err) { e.status = before; drawStatus(); toast('Not saved. ' + err.message, true); });
          }));
        }
        drawStatus();
        noteArea = h('textarea', { maxlength: 1000, rows: 3, value: savedNote, 'aria-describedby': (noteState.id = uid()) });
        add(body, [
          h('div', { class: 'card' },
            h('p', { class: 'who-big' }, e.name || 'No name given'),
            h('p', { class: 'muted' }, (e.phone ? e.phone + ' \u00B7 ' : '') + when(e.createdAt)),
            !digits ? h('p', { class: 'note', style: 'margin-top:10px' }, 'Sent on WhatsApp. Look for the chat with this name and list, and reply there.') : h('div', { class: 'contact' },
              digits ? h('a', { class: 'btn pri', href: 'tel:' + digits, 'data-first': true }, icon('phone'), 'Call') : h('button', { class: 'btn', disabled: true, type: 'button' }, icon('phone'), 'Call'),
              wa ? h('a', { class: 'btn', href: wa, target: '_blank', rel: 'noopener noreferrer' }, icon('chat'), 'WhatsApp') : h('button', { class: 'btn', disabled: true, type: 'button' }, icon('chat'), 'WhatsApp')),
            e.message ? h('p', { class: 'msg' }, e.message) : null),
          h('div', { class: 'card' },
            h('h2', null, 'What they asked for'),
            lines.length ? h('ul', { class: 'lines' }, lines.map(function (l) {
              var opts = [l.kind === 'combo' ? 'Combo' : null, l.variant || null].concat(Array.isArray(l.options) ? l.options : []).filter(Boolean).join(' \u00B7 ');
              return h('li', null, h('span', { class: 'ln' }, l.name), h('span', { class: 'lq' }, '\u00D7 ' + l.qty),
                h('span', { class: 'lo' }, opts), h('span', { class: 'lp' }, typeof l.price === 'number' ? rupee(l.price) + ' each' : 'No price'));
            })) : h('p', { class: 'muted' }, 'No items listed.'),
            priced.length ? [h('p', { class: 'total' }, h('span', null, 'Estimate'), h('b', null, rupee(total))),
              h('p', { class: 'note', style: 'margin-top:6px' }, (priced.length < lines.length ? 'For ' + priced.length + ' of ' + lines.length + ' lines; the others had no price. ' : '') + 'An estimate from your shop prices when the enquiry was sent. The customer has not seen it.')] : null),
          h('div', { class: 'card' }, statusBox,
            h('div', { class: 'f' }, h('label', { for: (noteArea.id = uid()) }, 'Private note'), noteArea, h('span', { class: 'hint' }, 'Only you see this.')),
            h('div', { class: 'card-foot' }, h('button', { type: 'button', class: 'btn pri', onclick: function () {
              var v = noteArea.value; noteState.className = 'state'; noteState.textContent = 'Saving\u2026';
              api.patchEnquiry({ id: e.id, note: v }).then(function () { savedNote = v; e.note = v; changed = true; noteState.className = 'state ok'; noteState.textContent = 'Saved'; },
                function (err) { noteState.className = 'state bad'; noteState.textContent = 'Not saved. ' + err.message; });
            } }, 'Save note'), noteState)),
          h('div', { class: 'card' }, h('button', { type: 'button', class: 'btn danger', onclick: function () {
            ask({ title: 'Delete this enquiry?', body: 'The enquiry from ' + (e.name || 'this customer') + ' will be removed for good.', actions: [{ label: 'Delete', kind: 'danger', value: 1 }, { label: 'Keep it', value: null }] }).then(function (v) {
              if (!v) return;
              api.deleteEnquiry(e.id).then(function () { changed = true; noteArea.value = savedNote; ctx.close(true); toast('Enquiry deleted'); }, function (err) { toast('Not deleted. ' + err.message, true); });
            });
          } }, icon('trash'), 'Delete this enquiry'))
        ]);
        noteArea.addEventListener('input', function () { noteState.className = 'state'; noteState.textContent = noteArea.value !== savedNote ? 'Note not saved yet' : ''; });
      }
    });
  }
  function reloadEnquiryViews() {
    var r = route();
    if (r === 'enquiries') loadEnquiries(false).then(refresh);
    else if (r === 'home') refresh(true);
  }

  /* ---------- pages ---------- */
  function pageHead(title, sub, acts) { return h('div', { class: 'ph' }, h('div', null, h('h1', null, title), sub ? h('p', null, sub) : null), acts ? h('div', { class: 'ph-acts' }, acts) : null); }

  var homeData = null;
  /* numbers for the dashboard, worked out here from the last 62 days of enquiries */
  var DAY = 864e5, statRows = null, statErr = '';
  function dayStart(back) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - back); return d.getTime(); }
  /* While the shop has no enquiries, the cards and charts can show made-up numbers. They live only here, never in the database. */
  var sampleRows = null;
  function sampleOn() { return !!statRows && !statRows.length && !!homeData && !homeData.error && !Object.keys(homeData.counts).some(function (k) { return homeData.counts[k] > 0; }) && !noSample(); }
  function noSample(v) { try { if (v !== undefined) localStorage.setItem('popperzin-no-sample', v ? '1' : ''); return localStorage.getItem('popperzin-no-sample') === '1'; } catch (e) { return false; } }
  function makeSample() {
    var seed = 7, out = [], d = S.doc, now = Date.now(), days = [4, 6, 3, 7, 5, 8, 9, 5, 4, 6, 2, 5, 7, 6, 3, 5, 4, 2, 6, 5, 3, 4, 5, 2, 3, 4, 6, 3, 2, 4];
    function rnd(n) { seed = (seed * 16807) % 2147483647; return seed % n; }
    var pool = d.items.filter(function (i) { return i.status === 'active'; }).map(function (i) { var v = i.variants[0]; return { kind: 'item', id: i.id, price: v && v.price != null ? v.price : i.price }; }).concat(d.combos.filter(function (c) { return c.status === 'active'; }).map(function (c) { return { kind: 'combo', id: c.id, price: c.price }; }));
    if (!pool.length) return out;
    for (var day = 0; day < 60; day++) for (var k = 0, n = days[day % 30] - (day > 29 ? 1 : 0); k < n; k++) {
      var lines = [], c = 1 + rnd(3); while (c--) { var x = pool[rnd(pool.length)]; lines.push({ kind: x.kind, id: x.id, qty: 1 + rnd(4), price: x.price }); }
      out.push({ t: day ? dayStart(day) + (10 + rnd(10)) * 36e5 : dayStart(0) + Math.floor((now - dayStart(0)) * (k + 1) / (n + 1)), s: day < 1 ? 'new' : ['done', 'done', 'contacted', 'ready', 'done'][rnd(5)], who: 'sample' + rnd(90), lines: lines });
    }
    return out;
  }
  function rowsNow() { if (!sampleOn()) return statRows || []; return sampleRows || (sampleRows = makeSample()); }
  function between(from, to) { return rowsNow().filter(function (e) { return e.t >= from && e.t < to; }); }
  function lastDays(n, skip) { return between(dayStart(n - 1 + (skip || 0)), dayStart((skip || 0) - 1)); }
  function worth(rows) { return rows.reduce(function (s, e) { return e.s === 'cancelled' ? s : s + e.lines.reduce(function (a, l) { return a + (typeof l.price === 'number' ? l.price * l.qty : 0); }, 0); }, 0); }
  function people(rows) { var o = {}; rows.forEach(function (e) { o[e.who] = 1; }); return Object.keys(o); }
  function svg(tag, attrs, kids) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); }); return e;
  }
  function delta(now, before, words, money) {
    var d = now - before, txt = d === 0 ? 'Same' : (money ? rupee(Math.abs(d)) : String(Math.abs(d))) + (d > 0 ? ' more' : ' fewer');
    if (d !== 0 && money) txt = rupee(Math.abs(d)) + (d > 0 ? ' more' : ' less');
    return [h('span', { class: 'delta' + (d > 0 ? ' up' : d < 0 ? ' dn' : '') }, d ? icon(d > 0 ? 'up' : 'down') : null, h('span', { style: d ? null : 'padding-left:3px' }, txt)), h('small', null, d ? words : words.replace('than', 'as'))];
  }
  function kpi(o) {
    return h('section', { class: 'kpi', style: '--k:var(--' + o.color + ')' },
      h('div', { class: 'k-top' }, h('span', { class: 'k-ic' }, icon(o.icon)), h('h2', null, o.href ? h('a', { href: o.href, onclick: o.onclick || null }, o.title) : o.title)),
      h('div', { class: 'k-now' }, h('b', null, o.value), o.extra || null),
      h('dl', { class: 'k-sub' }, o.sub.map(function (x) { return h('div', null, h('dt', null, x[0]), h('dd', null, x[1])); })),
      o.note ? h('p', { class: 'k-note' }, o.note) : null);
  }
  /* a smooth line that never dips below or above its points */
  function curve(p) {
    if (p.length < 2) return '';
    var n = p.length, m = [], s = [], i, d = 'M' + p[0].join(' ');
    for (i = 0; i < n - 1; i++) s.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    for (i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
    for (i = 0; i < n - 1; i++) { var w = (p[i + 1][0] - p[i][0]) / 3; d += 'C' + [p[i][0] + w, p[i][1] + m[i] * w, p[i + 1][0] - w, p[i + 1][1] - m[i + 1] * w, p[i + 1][0], p[i + 1][1]].map(function (v) { return Math.round(v * 10) / 10; }).join(' '); }
    return d;
  }
  function lineChart(host, now, before, days) {
    var n = now.length, W = Math.max(280, host.clientWidth || 600), H = W < 520 ? 220 : 300, L = 34, R = 22, T = 12, B = 34;
    var top = Math.max(4, Math.max.apply(null, now.concat(before))), step = Math.ceil(top / 4); top = step * 4;
    function X(i) { return L + (W - L - R) * i / (n - 1); } function Y(v) { return T + (H - T - B) * (1 - v / top); }
    var kids = [], i, every = n > 7 ? (W < 520 ? 7 : 4) : 1, id = uid();
    for (i = 0; i <= 4; i++) kids.push(svg('line', { class: 'g', x1: L, x2: W - R, y1: Y(i * step), y2: Y(i * step) }), svg('text', { x: L - 12, y: Y(i * step) + 4.5, 'text-anchor': 'end' }, [String(i * step)]));
    for (i = n - 1; i >= 0; i -= every) kids.push(svg('text', { x: X(i), y: H - 8, 'text-anchor': n > 7 && i === n - 1 ? 'end' : 'middle', class: i === n - 1 ? 'on' : '' }, [i === n - 1 ? 'Today' : n > 7 ? days[i].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : days[i].toLocaleDateString('en-IN', { weekday: 'short' })]));
    var pa = now.map(function (v, k) { return [X(k), Y(v)]; }), pb = before.map(function (v, k) { return [X(k), Y(v)]; }), d = curve(pa);
    kids.push(svg('defs', {}, [svg('linearGradient', { id: id, x1: 0, x2: 0, y1: 0, y2: 1 }, [svg('stop', { offset: 0, style: 'stop-color:var(--accent);stop-opacity:.22' }), svg('stop', { offset: 1, style: 'stop-color:var(--accent);stop-opacity:0' })])]),
      svg('path', { d: d + 'L' + X(n - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z', fill: 'url(#' + id + ')' }), svg('path', { class: 'p', d: curve(pb) }), svg('path', { class: 'a', d: d }));
    if (n <= 7) pa.forEach(function (q) { kids.push(svg('circle', { class: 'd', cx: q[0], cy: q[1], r: 5 })); });
    var hair = svg('line', { class: 'x', y1: T, y2: Y(0), visibility: 'hidden' }), dot = svg('circle', { class: 'd', r: 6, visibility: 'hidden' }); kids.push(hair, dot);
    var sum = function (a) { return a.reduce(function (s, v) { return s + v; }, 0); };
    var el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, tabindex: 0, role: 'img', 'aria-label': 'Enquiries a day. Last ' + n + ' days: ' + sum(now) + '. The ' + n + ' days before: ' + sum(before) + '. Use the left and right arrow keys to read each day.' }, kids);
    var tip = h('div', { class: 'tip', role: 'status', hidden: true }), at = -1;
    function show(k) {
      at = Math.max(0, Math.min(n - 1, k)); hair.setAttribute('x1', X(at)); hair.setAttribute('x2', X(at)); hair.setAttribute('visibility', 'visible'); dot.setAttribute('cx', X(at)); dot.setAttribute('cy', Y(now[at])); dot.setAttribute('visibility', 'visible');
      tip.textContent = ''; add(tip, [h('b', null, days[at].toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })), plural(now[at], 'enquiry', 'enquiries'), h('br'), n + ' days before: ' + before[at]]); tip.hidden = false;
      var x = X(at) * host.clientWidth / W, w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(host.clientWidth - w, x < host.clientWidth / 2 ? x + 14 : x - w - 14)) + 'px';
    }
    function hide() { at = -1; tip.hidden = true; hair.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); }
    el.addEventListener('pointermove', function (e) { var b = el.getBoundingClientRect(); show(Math.round(((e.clientX - b.left) * W / b.width - L) / (W - L - R) * (n - 1))); });
    el.addEventListener('pointerdown', function (e) { var b = el.getBoundingClientRect(); show(Math.round(((e.clientX - b.left) * W / b.width - L) / (W - L - R) * (n - 1))); });
    el.addEventListener('pointerleave', hide); el.addEventListener('blur', hide);
    el.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(at < 0 ? n - 1 : at + (e.key === 'ArrowLeft' ? -1 : 1)); } else if (e.key === 'Escape') hide(); });
    host.textContent = ''; host.appendChild(el); host.appendChild(tip);
    if (!sum(now) && !sum(before)) host.appendChild(h('p', { class: 'none' }, 'No enquiries in this time. The line starts with the first one.'));
  }
  /* what was asked for, by category; a category keeps its colour whatever the period */
  function asked(rows) {
    var d = S.doc, names = d.categories.slice(0, 6).map(function (c, i) { return { id: c.id, name: c.name, color: 'c' + (i + 1), n: 0 }; });
    var combos = { name: 'Combos', color: 'c7', n: 0 }, other = { name: 'Other', color: 'c0', n: 0 };
    rows.forEach(function (e) { e.lines.forEach(function (l) {
      if (l.kind === 'combo') { combos.n += l.qty; return; }
      var it = byId(d.items, l.id), c = it && names.filter(function (x) { return x.id === it.category; })[0]; (c || other).n += l.qty;
    }); });
    return names.concat([combos, other]).filter(function (x) { return x.n > 0; });
  }
  function ringChart(host, list) {
    var total = list.reduce(function (s, x) { return s + x.n; }, 0), C = 2 * Math.PI * 50, gap = list.length > 1 ? 2.2 : 0, at = 0;
    var parts = list.map(function (x) { var len = C * x.n / total, c = svg('circle', { cx: 60, cy: 60, r: 50, style: 'stroke:var(--' + x.color + ')', 'stroke-dasharray': Math.max(.6, len - gap) + ' ' + C, 'stroke-dashoffset': -at }, [svg('title', {}, [x.name + ': ' + x.n])]); at += len; return c; });
    if (!total) parts = [svg('circle', { cx: 60, cy: 60, r: 50, style: 'stroke:var(--sunk)' })];
    host.textContent = '';
    add(host, [h('div', { class: 'ring', role: 'img', 'aria-label': total ? 'Total ' + total + ' pieces: ' + list.map(function (x) { return x.name + ' ' + x.n; }).join(', ') : 'Nothing asked for yet' }, svg('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true' }, parts), h('div', null, h('b', null, String(total)), h('small', null, total ? 'pieces' : 'Nothing yet'))),
      total ? h('ul', { class: 'parts' }, list.slice().sort(function (a, b) { return b.n - a.n; }).map(function (x) { return h('li', null, h('i', { style: 'background:var(--' + x.color + ')' }), h('span', null, x.name), h('b', null, String(x.n)), h('em', null, Math.round(100 * x.n / total) + '%')); })) : null]);
  }

  var homeSize = null;
  function pageHome(main, reload) {
    var d = S.doc, callList = h('div'), note = h('div'), cards = h('div', { class: 'kpis' }), plot = h('div', { class: 'plot' }), sums = h('div', { class: 'sums' }), tbl = h('details', { class: 'astable' }), ring = h('div');
    if (!S.ui.span) S.ui.span = 7; if (!S.ui.ring) S.ui.ring = 30;
    function num(f) { return statRows ? f() : '\u2026'; }
    function drawCards() {
      var c = homeData && !homeData.error ? homeData.counts : null, fake = sampleOn(), today = lastDays(1), yest = lastDays(1, 1), week = lastDays(7), prev = lastDays(7, 7), month = lastDays(30);
      var old = homeData && homeData.oldest, ps = people(week), seen = people(between(0, dayStart(6))), back = ps.filter(function (p) { return seen.indexOf(p) > -1; }).length;
      function cnt(s) { return d.items.filter(function (i) { return i.status === s; }).length; }
      if (fake) { c = {}; rowsNow().forEach(function (e) { c[e.s] = (c[e.s] || 0) + 1; }); }
      note.textContent = '';
      if (fake) add(note, h('div', { class: 'sample', role: 'status' }, h('p', null, h('b', null, 'Sample numbers'), ' to show how the dashboard looks. Your own take over with the first enquiry.'), h('button', { type: 'button', class: 'btn', 'data-fk': 'smp', onclick: function () { noSample(true); draw(); } }, 'Hide sample')));
      else if (statRows && !statRows.length && noSample()) add(note, h('div', { class: 'sample off' }, h('button', { type: 'button', class: 'linkbtn', 'data-fk': 'smp', onclick: function () { noSample(false); draw(); } }, 'Show sample numbers')));
      function cv(k) { return c ? String(c[k] || 0) : '\u2026'; }
      cards.textContent = '';
      add(cards, [
        kpi({ title: 'Enquiries today', icon: 'inbox', color: 'c1', href: '#enquiries', onclick: function () { S.ui.enqStatus = 'all'; S.ui.enqQ = ''; }, value: num(function () { return String(today.length); }), extra: statRows ? delta(today.length, yest.length, 'than yesterday') : null,
          sub: [['7 days', num(function () { return String(week.length); })], ['30 days', num(function () { return String(month.length); })], ['Per day', num(function () { return String(Math.round(month.length / 3) / 10); })]] }),
        kpi({ title: 'Estimate today', icon: 'rupee', color: 'c6', value: num(function () { return rupee(worth(today)); }), extra: statRows ? delta(worth(today), worth(yest), 'than yesterday. Not sales.', true) : null,
          sub: [['7 days', num(function () { return rupee(worth(week)); })], ['30 days', num(function () { return rupee(worth(month)); })]] }),
        kpi({ title: 'Waiting for a reply', icon: 'clock', color: 'c2', href: '#enquiries', onclick: function () { S.ui.enqStatus = 'new'; S.ui.enqQ = ''; }, value: cv('new'), extra: old ? h('small', null, 'Oldest: ' + when(old)) : null,
          sub: [['Contacted', cv('contacted')], ['Ready', cv('ready')], ['Done', cv('done')]] }),
        kpi({ title: 'Customers, 7 days', icon: 'users', color: 'c7', value: num(function () { return String(ps.length); }), extra: statRows ? delta(ps.length, people(prev).length, 'than 7 days before') : null,
          sub: [['New', num(function () { return String(ps.length - back); })], ['Came back', num(function () { return String(back); })]] }),
        kpi({ title: 'Products on the website', icon: 'box', color: 'c3', href: '#products', value: String(cnt('active')), sub: [['Sold out', String(cnt('soldout'))], ['Hidden', String(cnt('hidden'))], ['Combos', String(d.combos.filter(function (x) { return x.status === 'active'; }).length)]] })
      ]);
    }
    function perDay(n, skip) { var a = [], i; for (i = n - 1; i >= 0; i--) a.push(between(dayStart(i + skip), dayStart(i + skip - 1)).length); return a; }
    function drawChart() {
      var n = S.ui.span, now = perDay(n, 0), before = perDay(n, n), days = now.map(function (_, i) { return new Date(dayStart(n - 1 - i)); });
      if (!statRows) { plot.textContent = ''; add(plot, statErr ? h('div', { class: 'alert', role: 'alert' }, h('p', null, 'Could not load the numbers. ' + statErr), h('button', { type: 'button', class: 'btn', onclick: function () { statErr = ''; fetchHome(); drawChart(); } }, 'Try again')) : h('p', { class: 'empty', role: 'status' }, 'Loading\u2026')); return; }
      lineChart(plot, now, before, days);
      var a = now.reduce(function (s, v) { return s + v; }, 0), b = before.reduce(function (s, v) { return s + v; }, 0);
      sums.textContent = ''; add(sums, [h('dl', null, h('div', null, h('dt', null, 'Last ' + n + ' days'), h('dd', null, String(a))), h('div', null, h('dt', null, n + ' days before'), h('dd', null, String(b))), h('div', null, h('dt', null, 'Change'), h('dd', null, b ? (a >= b ? '+' : '\u2212') + Math.abs(Math.round(100 * (a - b) / b)) + '%' : '\u2013'))),
        h('div', { class: 'legend' }, h('span', null, h('i'), 'Last ' + n + ' days'), h('span', null, h('i', { class: 'pv' }), n + ' days before'))]);
      var open = tbl.open; tbl.textContent = ''; tbl.open = open;
      add(tbl, [h('summary', null, 'Show as a table'), h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Day'), h('th', { scope: 'col' }, 'Enquiries'), h('th', { scope: 'col' }, n + ' days before'))), h('tbody', null, now.map(function (v, i) { return h('tr', null, h('th', { scope: 'row' }, days[i].toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })), h('td', null, String(v)), h('td', null, String(before[i]))); }).reverse()))]);
    }
    function drawRing() { ringChart(ring, asked(lastDays(S.ui.ring))); }
    function drawCalls() {
      callList.textContent = '';
      if (!homeData) { add(callList, h('p', { class: 'empty', role: 'status' }, 'Loading enquiries\u2026')); return; }
      if (homeData.error) { add(callList, h('div', { class: 'alert', role: 'alert' }, h('p', null, 'Could not load enquiries. ' + homeData.error), h('button', { type: 'button', class: 'btn', onclick: function () { homeData = null; drawCalls(); fetchHome(); } }, 'Try again'))); return; }
      var n = homeData.counts.new || 0;
      if (!homeData.list.length) add(callList, h('p', { class: 'empty' }, 'No new enquiries. Nobody is waiting for a reply.'));
      else add(callList, [h('ul', { class: 'list' }, homeData.list.slice(0, 6).map(enqRow)), n > 6 ? h('p', { style: 'margin-top:8px' }, h('a', { class: 'linkbtn', href: '#enquiries' }, 'See all ' + n + ' new enquiries')) : null]);
    }
    function draw() { drawCards(); drawChart(); drawRing(); drawCalls(); }
    function fetchHome() {
      function here() { return route() === 'home' && main.contains(cards); }
      api.enquiries({ status: 'new', q: '' }).then(function (r) { var l = r.list || []; homeData = { list: l, counts: r.counts || {}, oldest: l.length && !r.next ? l[l.length - 1].createdAt : null }; setNewCount(homeData.counts); },
        function (e) { homeData = { error: e.message, list: [], counts: {} }; }).then(function () { if (here()) draw(); });
      api.stats().then(function (r) { statRows = r.rows || []; statErr = ''; }, function (e) { statErr = e.message; }).then(function () { if (here()) { drawCards(); drawChart(); drawRing(); } });
    }
    var spans = h('div', { class: 'pick2', role: 'group', 'aria-label': 'Time shown' }, [[7, '7 days'], [30, '30 days']].map(function (x) {
      return h('button', { type: 'button', 'aria-pressed': S.ui.span === x[0] ? 'true' : 'false', 'data-fk': 'span-' + x[0], onclick: function (e) { S.ui.span = x[0]; [].forEach.call(spans.children, function (b) { b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); }); drawChart(); } }, x[1]); }));
    var ringPick = h('select', { class: 'when2', 'aria-label': 'Time for what people ask for', onchange: function () { S.ui.ring = Number(ringPick.value); drawRing(); } }, [[1, 'Today'], [7, '7 days'], [30, '30 days']].map(function (x) { return h('option', { value: x[0], selected: S.ui.ring === x[0] }, x[1]); }));
    var todo = [];
    if (!d.shop.phone) todo.push('The shop phone number is not set.');
    if (!d.shop.whatsapp) todo.push('The WhatsApp number is not set. Customers cannot send their list until you add it.');
    if (!d.shop.address) todo.push('The shop address is not set.');
    add(main, [h('h1', { class: 'vh' }, 'Dashboard'), note, cards,
      h('div', { class: 'dash' },
        h('section', { class: 'card', 'aria-labelledby': 'h-ch' }, h('div', { class: 'card-head' }, h('div', null, h('h2', { id: 'h-ch' }, 'Enquiries a day'), h('p', null, 'Compared with the days before')), spans), plot, sums, tbl),
        h('section', { class: 'card', 'aria-labelledby': 'h-as' }, h('div', { class: 'card-head' }, h('h2', { id: 'h-as' }, 'What people ask for'), ringPick), ring),
        h('section', { class: 'card', 'aria-labelledby': 'h-call' }, h('div', { class: 'card-head' }, h('h2', { id: 'h-call' }, 'Waiting for a reply'), h('a', { class: 'linkbtn', href: '#enquiries' }, 'All enquiries')), callList),
        h('section', { class: 'card', 'aria-labelledby': 'h-add' }, h('h2', { id: 'h-add' }, 'Quick add'),
          h('div', { class: 'quick' },
            h('button', { type: 'button', class: 'btn', 'data-fk': 'qa-p', onclick: function () { editProduct(null); } }, icon('plus'), 'Add a product'),
            h('button', { type: 'button', class: 'btn', 'data-fk': 'qa-c', onclick: function () { editCombo(null); } }, icon('plus'), 'Add a combo'),
            h('button', { type: 'button', class: 'btn', 'data-fk': 'qa-m', onclick: function () { editModifier(null); } }, icon('plus'), 'Add a modifier')),
          todo.length ? h('div', { style: 'margin-top:20px' }, h('h2', null, 'To finish'), h('ul', { class: 'uselist' }, todo.map(function (t) { return h('li', null, t); })), h('p', { style: 'margin-top:6px' }, h('a', { class: 'linkbtn', style: 'padding-left:0', href: '#shop' }, 'Open shop details'))) : null))
    ]);
    draw();
    if (homeSize) homeSize.disconnect();
    if (window.ResizeObserver) { var w0 = plot.clientWidth; homeSize = new ResizeObserver(function () { if (!main.contains(plot)) { homeSize.disconnect(); return; } if (Math.abs(plot.clientWidth - w0) > 3) { w0 = plot.clientWidth; if (statRows) drawChart(); } }); homeSize.observe(plot); }
    if (!homeData || !statRows || reload) fetchHome();
  }

  /* search everything */
  function findAll() {
    if (!S.doc || document.querySelector('dialog.find')) return;
    var list = h('ul'), timer, turn = 0, input = h('input', { type: 'search', placeholder: 'Search products, combos or customers', 'aria-label': 'Search', maxlength: 60, onkeydown: function (e) { if (e.key === 'Escape') { e.preventDefault(); drop(d); } }, oninput: function () { draw([]); clearTimeout(timer); timer = setTimeout(ask2, 300); } });
    var d = h('dialog', { class: 'ask find', 'aria-label': 'Search' }, h('div', { class: 'find-top' }, h('div', { class: 'search' }, icon('search'), input), h('button', { type: 'button', class: 'ib', 'aria-label': 'Close search', onclick: function () { drop(d); } }, icon('x'))), list);
    function line(name, kind, run) { return h('li', null, h('button', { type: 'button', onclick: function () { drop(d); run(); } }, h('b', null, name), h('span', null, kind))); }
    function draw(found) {
      var q = input.value.trim().toLowerCase(), out = []; list.textContent = ''; if (!q) return;
      function hit(x) { return (x.name + ' ' + (x.nameMl || '')).toLowerCase().indexOf(q) > -1; }
      S.doc.items.filter(hit).slice(0, 6).forEach(function (x) { out.push(line(x.name, 'Product', function () { location.hash = '#products'; editProduct(x.id); })); });
      S.doc.combos.filter(hit).slice(0, 4).forEach(function (x) { out.push(line(x.name, 'Combo', function () { location.hash = '#combos'; editCombo(x.id); })); });
      S.doc.modifiers.filter(hit).slice(0, 3).forEach(function (x) { out.push(line(x.name, 'Modifier', function () { location.hash = '#modifiers'; editModifier(x.id); })); });
      found.slice(0, 6).forEach(function (e) { out.push(line(e.name || 'No name', ELAB[e.status] + ', ' + when(e.createdAt), function () { openEnquiry(e); })); });
      add(list, out.length ? out : h('li', { class: 'empty', role: 'status' }, 'Nothing found yet.'));
    }
    function ask2() { var q = input.value.trim(), my = ++turn; if (q.length < 2) return; api.enquiries({ status: 'all', q: q }).then(function (r) { if (my === turn && d.open) draw(r.list || []); }, function () { /* products are still listed */ }); }
    d.addEventListener('cancel', function (e) { e.preventDefault(); drop(d); }); d.addEventListener('click', function (e) { if (e.target === d) drop(d); });
    document.body.appendChild(d); d.showModal(); input.focus();
  }

  function pageEnquiries(main, first) {
    var listBox = h('div'), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by status' }), timer;
    function drawChips() {
      chips.textContent = '';
      var c = S.enq.counts, all = c ? EST.reduce(function (s, k) { return s + (c[k] || 0); }, 0) : null;
      [['all', 'All', all]].concat(EST.map(function (s) { return [s, ELAB[s], c ? c[s] || 0 : null]; })).forEach(function (x) {
        chips.appendChild(h('button', { type: 'button', class: 'chip', 'aria-pressed': S.ui.enqStatus === x[0] ? 'true' : 'false', 'data-fk': 'chip-' + x[0], onclick: function () { S.ui.enqStatus = x[0]; drawChips(); go(); } },
          x[1], x[2] != null ? h('span', { class: 'n' }, String(x[2])) : null));
      });
    }
    function drawList() {
      var q = S.enq; listBox.textContent = '';
      if (q.error) { add(listBox, h('div', { class: 'alert', role: 'alert' }, h('p', null, 'Could not load enquiries. ' + q.error), h('button', { type: 'button', class: 'btn', onclick: go }, 'Try again'))); return; }
      if (q.loading && !q.list.length) { add(listBox, h('p', { class: 'empty', role: 'status' }, 'Loading\u2026')); return; }
      if (!q.list.length) { add(listBox, h('p', { class: 'empty' }, S.ui.enqQ ? 'Nothing matches \u201C' + S.ui.enqQ + '\u201D.' : S.ui.enqStatus === 'all' ? 'No enquiries yet. They appear here when someone sends a list from the website.' : 'No enquiries with this status.')); return; }
      add(listBox, [h('ul', { class: 'list' }, q.list.map(enqRow)),
        q.next ? h('div', { style: 'text-align:center;margin-top:12px' }, h('button', { type: 'button', class: 'btn', disabled: q.loading, onclick: function () { loadEnquiries(true).then(function () { drawList(); }); drawList(); } }, q.loading ? 'Loading\u2026' : 'Show older enquiries')) : null]);
    }
    function go() { var p = loadEnquiries(false); drawList(); p.then(function () { if (route() === 'enquiries') { drawChips(); drawList(); } }); }
    var search = h('input', { type: 'search', value: S.ui.enqQ, placeholder: 'Search name or product', 'aria-label': 'Search enquiries', maxlength: 80, 'data-fk': 'enq-q',
      oninput: function (e) { S.ui.enqQ = e.target.value.trim(); clearTimeout(timer); timer = setTimeout(go, 280); } });
    add(main, [pageHead('Enquiries', 'Copies of the lists sent to you on WhatsApp. Reply there, then move the enquiry along.'),
      h('div', { class: 'filters' }, chips, h('div', { class: 'search' }, icon('search'), search)),
      h('div', { class: 'card' }, listBox)]);
    drawChips();
    if (first) go(); else drawList();
  }

  function statusSelect(obj, label, fk, save) {
    var s = h('select', { 'aria-label': 'Status of ' + label, 'data-fk': fk, onchange: function () { save(s.value); } },
      ['active', 'soldout', 'hidden'].map(function (k) { return h('option', { value: k }, ILAB[k]); }));
    s.value = obj.status; return s;
  }
  function moveIn(listKey, id, otherId) {
    quickSave(function (doc) {
      var l = doc[listKey], a = -1, b = -1;
      l.forEach(function (x, i) { if (x.id === id) a = i; if (x.id === otherId) b = i; });
      if (a < 0 || b < 0) return;
      var t = l[a]; l[a] = l[b]; l[b] = t;
    }, 'Order saved');
  }
  function listRow(o) {
    /* o: obj, listKey, visible (ids in view order), i, sub, onedit, thumb */
    var x = o.obj, prev = o.visible[o.i - 1], next = o.visible[o.i + 1];
    return h('li', null, h('div', { class: 'prow' + (o.thumb === false ? ' nothumb' : '') },
      o.thumb === false ? null : thumb(x.image, x.name),
      h('div', null, h('p', { class: 'ttl' }, x.name), h('p', { class: 'sub' }, o.sub)),
      h('div', { class: 'ctl' },
        o.status ? statusSelect(x, x.name, o.listKey + '-st-' + x.id, function (v) { quickSave(function (doc) { var y = byId(doc[o.listKey], x.id); if (y) y.status = v; }, x.name + ': ' + ILAB[v]); }) : null,
        h('span', { class: 'sp' }),
        o.still ? null : h('button', { type: 'button', class: 'ib', 'aria-label': 'Move ' + x.name + ' up', 'data-fk': o.listKey + '-up-' + x.id, disabled: !prev, onclick: function () { moveIn(o.listKey, x.id, prev); } }, icon('up')),
        o.still ? null : h('button', { type: 'button', class: 'ib', 'aria-label': 'Move ' + x.name + ' down', 'data-fk': o.listKey + '-dn-' + x.id, disabled: !next, onclick: function () { moveIn(o.listKey, x.id, next); } }, icon('down')),
        h('button', { type: 'button', class: 'btn', 'aria-label': 'Edit ' + x.name, 'data-fk': o.listKey + '-ed-' + x.id, onclick: o.onedit }, 'Edit'))));
  }

  /* The order of the website: categories, and the products inside each. Taps are gathered and saved once. */
  var FRONT = 4, order = null, orderTimer = 0;
  function orderSave() {
    clearTimeout(orderTimer); orderTimer = 0; if (!order || !order.dirty) return; var o = order; o.dirty = false;
    function put(list, ids) { var pos = {}; ids.forEach(function (id, i) { pos[id] = i + 1; }); return list.map(function (x, i) { return [pos[x.id] || 1e6 + i, x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); }
    o.busy = true; orderState();
    commit(function (doc) { doc.categories = put(doc.categories, o.categories); doc.items = put(doc.items, o.items); doc.combos = put(doc.combos, o.combos); }, true)
      .then(function () { o.busy = false; o.text = 'Order saved'; if ($('order-state')) orderState(); else { toast('Order saved'); refresh(); } }, function (e) { o.busy = false; order = null; if (e.status !== 409) toast('Order not saved. ' + e.message, true); refresh(); });
  }
  function orderState() { var n = $('order-state'); if (n && order) { n.textContent = order.busy ? 'Saving\u2026' : order.dirty ? 'Changed' : order.text || ''; n.className = 'state' + (!order.busy && !order.dirty && order.text ? ' ok' : ''); } }
  window.addEventListener('pagehide', orderSave);
  function drawOrder(box) {
    var d = S.doc, ids = function (l) { return l.map(function (x) { return x.id; }); };
    if (!order || (!order.dirty && !order.busy)) order = { categories: ids(d.categories), items: ids(d.items), combos: ids(d.combos), text: order ? order.text : '' };
    var O = order, y;
    function touched(fk) { O.dirty = true; O.text = ''; y = window.pageYOffset; drawOrder(box); window.scrollTo(0, y); var f = box.querySelector('[data-fk="' + fk + '"]'); if (f && f.disabled) f = f.closest('.ord-t').querySelector('button:not([disabled]),select'); if (f) f.focus({ preventScroll: true }); clearTimeout(orderTimer); orderTimer = setTimeout(orderSave, 900); }
    /* puts the members of one group in a new order without touching the others */
    function place(key, now, next) { var slots = now.map(function (id) { return O[key].indexOf(id); }).sort(function (a, b) { return a - b; }); next.forEach(function (id, i) { O[key][slots[i]] = id; }); }
    function shift(key, now, i, j, fk) { var n = now.slice(); n.splice(j, 0, n.splice(i, 1)[0]); place(key, now, n); touched(fk); }
    function tools(key, now, i, name) {
      var id = now[i], pos = h('select', { 'aria-label': 'Place of ' + name, 'data-fk': 'pos-' + key + id, onchange: function () { shift(key, now, i, Number(pos.value), 'pos-' + key + id); } }, now.map(function (_, k) { return h('option', { value: k, selected: k === i }, String(k + 1)); }));
      return h('div', { class: 'ord-t' }, pos,
        h('button', { type: 'button', class: 'ib', 'aria-label': 'Move ' + name + ' up', 'data-fk': 'oup-' + key + id, disabled: i === 0, onclick: function () { shift(key, now, i, i - 1, 'oup-' + key + id); } }, icon('up')),
        h('button', { type: 'button', class: 'ib', 'aria-label': 'Move ' + name + ' down', 'data-fk': 'odn-' + key + id, disabled: i === now.length - 1, onclick: function () { shift(key, now, i, i + 1, 'odn-' + key + id); } }, icon('down')));
    }
    function low(x) { var p = (x.variants || []).map(function (v) { return v.price; }).concat(x.variants && x.variants.length ? [] : [x.price]).filter(function (v) { return typeof v === 'number'; }); return p.length ? Math.min.apply(null, p) : null; }
    var SORT = { az: function (a, b) { return a.name.localeCompare(b.name, 'en', { numeric: true }); }, lo: function (a, b) { var x = low(a), z = low(b); return (x == null) - (z == null) || x - z; }, hi: function (a, b) { var x = low(a), z = low(b); return (x == null) - (z == null) || z - x; },
      out: function (a, b) { return (a.status !== 'active') - (b.status !== 'active'); } };
    function group(o) {
      var now = O[o.key].filter(function (id) { var x = byId(d[o.key], id); return x && o.has(x); }), seen = 0;
      if (!now.length && !o.cat) return null;
      var sort = h('select', { class: 'when2', 'aria-label': 'Sort ' + o.name, 'data-fk': 'srt-' + o.id, onchange: function () { place(o.key, now, now.map(function (id) { return byId(d[o.key], id); }).sort(SORT[sort.value]).map(function (x) { return x.id; })); touched('srt-' + o.id); } },
        [['', 'Sort\u2026'], ['az', 'Name, A to Z'], ['lo', 'Price, low first'], ['hi', 'Price, high first'], ['out', 'Sold out last']].map(function (x) { return h('option', { value: x[0], disabled: !x[0], selected: !x[0] }, x[1]); }));
      return h('section', { class: 'card ord' }, h('div', { class: 'ord-h' }, h('h2', null, o.name), now.length > 1 ? sort : null, o.cat != null ? h('div', { class: 'ord-c' }, h('span', null, 'Category place'), tools('categories', O.categories, o.cat, o.name)) : null),
        now.length ? h('ol', null, now.map(function (id, i) {
          var x = byId(d[o.key], id), hid = x.status === 'hidden', front = !hid && ++seen <= FRONT;
          return h('li', { class: hid ? 'dim' : null }, !hid && seen === FRONT + 1 ? h('p', { class: 'cut' }, 'Below here: after \u201CMore\u201D') : null,
            h('div', { class: 'ord-r' }, thumb(x.image, x.name), h('div', null, h('p', { class: 'ttl' }, x.name), h('p', { class: 'sub' }, hid ? 'Hidden' : (front ? 'On the front' : 'After More') + (x.status === 'soldout' ? ', sold out' : ''))), tools(o.key, now, i, x.name)));
        })) : h('p', { class: 'empty' }, 'No products, so the website does not show it.'));
    }
    box.textContent = '';
    add(box, O.categories.map(function (id, i) { var c = byId(d.categories, id); return c ? group({ id: id, name: c.name, key: 'items', cat: i, has: function (x) { return x.category === id; } }) : null; })
      .concat([group({ id: '~other', name: 'No category', key: 'items', has: function (x) { return !byId(d.categories, x.category); } }), group({ id: '~combos', name: 'Combo packs', key: 'combos', has: function () { return true; } })]));
    orderState();
  }

  function pageProducts(main) {
    if (S.ui.prodView === 'order') {
      var ob = h('div', { class: 'ords' });
      add(main, [pageHead('Products', 'The website shows ' + FRONT + ' from each category, then a More button. Set what comes first.', h('span', { class: 'state', id: 'order-state', role: 'status' })), viewPick('order'), ob]);
      drawOrder(ob); return;
    }
    var d = S.doc, listBox = h('div'), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by category' });
    if (S.ui.prodCat !== 'all' && S.ui.prodCat !== '' && !byId(d.categories, S.ui.prodCat)) S.ui.prodCat = 'all';
    function drawChips() {
      chips.textContent = '';
      var cats = [['all', 'All', d.items.length]].concat(d.categories.map(function (c) { return [c.id, c.name, d.items.filter(function (i) { return i.category === c.id; }).length]; }));
      var none = d.items.filter(function (i) { return !byId(d.categories, i.category); }).length;
      if (none) cats.push(['', 'No category', none]);
      cats.forEach(function (x) {
        chips.appendChild(h('button', { type: 'button', class: 'chip', 'aria-pressed': S.ui.prodCat === x[0] ? 'true' : 'false', 'data-fk': 'pc-' + x[0], onclick: function () { S.ui.prodCat = x[0]; drawChips(); drawList(); } }, x[1], h('span', { class: 'n' }, String(x[2]))));
      });
    }
    function drawList() {
      listBox.textContent = '';
      var q = S.ui.prodQ.toLowerCase();
      var vis = d.items.filter(function (i) {
        if (S.ui.prodCat === '' ? byId(d.categories, i.category) : (S.ui.prodCat !== 'all' && i.category !== S.ui.prodCat)) return false;
        return !q || i.name.toLowerCase().indexOf(q) !== -1;
      });
      if (!d.items.length) { add(listBox, h('div', { class: 'empty' }, h('p', null, 'No products yet.'), h('button', { type: 'button', class: 'btn pri', onclick: function () { editProduct(null); } }, 'Add the first product'))); return; }
      if (!vis.length) { add(listBox, h('p', { class: 'empty' }, q ? 'Nothing matches \u201C' + S.ui.prodQ + '\u201D.' : 'No products in this category.')); return; }
      var ids = vis.map(function (i) { return i.id; });
      add(listBox, h('ul', { class: 'list' }, vis.map(function (it, i) {
        return listRow({ obj: it, listKey: 'items', visible: ids, i: i, status: true, still: true, sub: catName(it.category) + ' \u00B7 ' + itemPriceText(it) + (it.modifiers.length ? ' \u00B7 ' + plural(it.modifiers.length, 'modifier') : ''), onedit: function () { editProduct(it.id); } });
      })));
    }
    add(main, [pageHead('Products', 'What the website shows.', h('button', { type: 'button', class: 'btn pri', 'data-fk': 'add-p', onclick: function () { editProduct(null); } }, icon('plus'), 'Add product')),
      viewPick('list'),
      h('div', { class: 'filters' }, chips, h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', value: S.ui.prodQ, placeholder: 'Search products', 'aria-label': 'Search products', maxlength: 80, 'data-fk': 'prod-q', oninput: function (e) { S.ui.prodQ = e.target.value.trim(); drawList(); } }))),
      h('div', { class: 'card' }, listBox)]);
    drawChips(); drawList();
  }

  function viewPick(cur) {
    return h('div', { class: 'pick2 wide', role: 'group', 'aria-label': 'View' }, [['list', 'All products'], ['order', 'Website order']].map(function (x) {
      return h('button', { type: 'button', 'aria-pressed': cur === x[0] ? 'true' : 'false', 'data-fk': 'pv-' + x[0], onclick: function () { if (cur === x[0]) return; orderSave(); S.ui.prodView = x[0]; refresh(); } }, x[1]);
    }));
  }

  function pageCombos(main) {
    var d = S.doc, ids = d.combos.map(function (c) { return c.id; });
    add(main, [pageHead('Combos', 'Ready-made sets of your products, offered together.', h('button', { type: 'button', class: 'btn pri', 'data-fk': 'add-c', onclick: function () { editCombo(null); } }, icon('plus'), 'Add combo')),
      h('div', { class: 'card' }, d.combos.length ? h('ul', { class: 'list' }, d.combos.map(function (c, i) {
        var s = comboSum(d, c.lines);
        var sub = plural(c.lines.reduce(function (n, l) { return n + (l.qty || 1); }, 0), 'piece') + ' from ' + plural(c.lines.length, 'product') + ' \u00B7 ' + (c.price != null ? rupee(c.price) : 'No price') + (s.known ? ' (parts ' + rupee(s.sum) + ')' : '');
        return listRow({ obj: c, listKey: 'combos', visible: ids, i: i, status: true, sub: sub, onedit: function () { editCombo(c.id); } });
      })) : h('div', { class: 'empty' }, h('p', null, 'No combos yet. A combo is a set of products offered together.'), h('button', { type: 'button', class: 'btn pri', onclick: function () { editCombo(null); } }, 'Make the first combo')))]);
  }

  function pageModifiers(main) {
    var d = S.doc, ids = d.modifiers.map(function (m) { return m.id; });
    add(main, [pageHead('Modifiers', 'Choices a customer can add to a product, such as gift packing.', h('button', { type: 'button', class: 'btn pri', 'data-fk': 'add-m', onclick: function () { editModifier(null); } }, icon('plus'), 'Add modifier')),
      h('div', { class: 'card' }, d.modifiers.length ? h('ul', { class: 'list' }, d.modifiers.map(function (m, i) {
        var n = d.items.filter(function (it) { return it.modifiers.indexOf(m.id) !== -1; }).length;
        var sub = (m.min > 0 ? 'Required' : 'Optional') + ' \u00B7 ' + (m.max > 1 ? 'Pick up to ' + m.max : 'Pick one') + ' \u00B7 ' + plural(m.options.length, 'choice') + ' \u00B7 ' + (n ? 'on ' + plural(n, 'product') : 'not on any product');
        return listRow({ obj: m, listKey: 'modifiers', visible: ids, i: i, thumb: false, sub: sub, onedit: function () { editModifier(m.id); } });
      })) : h('div', { class: 'empty' }, h('p', null, 'No modifiers yet. Make one, then attach it to the products that offer it.'), h('button', { type: 'button', class: 'btn pri', onclick: function () { editModifier(null); } }, 'Make the first modifier')))]);
  }

  function saveCard(key, btnLabel, run) {
    /* the page is drawn again after a save, so the state line and button are found again by id */
    var state = h('span', { class: 'state', role: 'status', id: 'state-' + key });
    function show(cls, text) { var n = $('state-' + key) || state; n.className = 'state' + (cls ? ' ' + cls : ''); n.textContent = text; var b = $('save-' + key); if (b) b.disabled = text === 'Saving\u2026'; }
    var btn = h('button', { type: 'button', class: 'btn pri', id: 'save-' + key, 'data-fk': 'save-' + key, onclick: function () {
      var p; try { p = run(); } catch (e) { p = Promise.reject(e); }
      if (!p) return;
      show('', 'Saving\u2026');
      p.then(function () { show('ok', 'Saved'); }, function (e) { show('bad', 'Not saved. ' + e.message); });
    } }, btnLabel);
    return { node: h('div', { class: 'card-foot' }, btn, state), state: state };
  }
  var shopDraft = null;
  function pageShop(main, first) {
    var d = S.doc;
    if (first || !shopDraft) shopDraft = { shop: clone(d.shop), cats: clone(d.categories), baseShop: clone(d.shop), baseCats: clone(d.categories), removed: [] };
    var D = shopDraft;
    S.shopDirty = function () { return !same(D.shop, D.baseShop) || !same(D.cats, D.baseCats); };
    var shopSave = saveCard('shop', 'Save shop details', function () {
      ['phone', 'whatsapp', 'address', 'hours'].forEach(function (k) { D.shop[k] = String(D.shop[k] || '').trim(); });
      return commit(function (doc) { doc.shop = clone(D.shop); }).then(function () { D.baseShop = clone(D.shop); });
    });
    var catWrap = h('div');
    var catSave = saveCard('cats', 'Save categories', function () {
      var blank = null; D.cats.forEach(function (c, i) { c.name = c.name.trim(); if (!c.name && blank == null) blank = i; });
      if (blank != null) return invalid(catWrap.querySelector('.rowlist').children[blank].querySelector('input'), 'Give this category a name, or delete it.');
      var taken = D.cats.map(function (c) { return c.id; }).filter(Boolean);
      D.cats.forEach(function (c) { if (!c.id) { c.id = slug(c.name, taken.concat(S.doc.categories.map(function (x) { return x.id; })), 'category'); taken.push(c.id); } });
      return commit(function (doc) {
        doc.categories = clone(D.cats);
        var ok = D.cats.map(function (c) { return c.id; });
        doc.items.forEach(function (i) { if (i.category && ok.indexOf(i.category) === -1) i.category = ''; });
      }).then(function () { D.baseCats = clone(D.cats); });
    });
    add(catWrap, rowsEditor({
      list: D.cats, max: LIM.cats, noun: 'category', addLabel: 'Add a category', empty: 'No categories yet.',
      nameOf: function (c) { return c.name; }, make: function () { return { id: '', name: '' }; },
      touch: function () { catSave.state.className = 'state'; catSave.state.textContent = S.shopDirty() ? 'Changes not saved yet' : ''; },
      row: function (c) { return h('div', { class: 'row-main one' }, rf('Category name', h('input', { type: 'text', maxlength: LIM.name, autocomplete: 'off', value: c.name, oninput: function (e) { c.name = e.target.value; } })), rf('In Malayalam (optional)', mlInput(c, 'nameMl'))); },
      beforeRemove: function (c) {
        var used = c.id ? S.doc.items.filter(function (i) { return i.category === c.id; }) : [];
        if (!used.length) return true;
        return ask({ title: 'This category has products', body: [h('p', null, '\u201C' + c.name + '\u201D is used by:'), useList(used.map(function (i) { return i.name; })), h('p', null, 'If you delete it and save, those products will have no category. The products stay.')],
          actions: [{ label: 'Delete the category', kind: 'danger', value: 1 }, { label: 'Keep it', value: null }] });
      }
    }));
    var cur = h('input', { type: 'password', autocomplete: 'current-password' }), nxt = h('input', { type: 'password', autocomplete: 'new-password', minlength: 12 }), again = h('input', { type: 'password', autocomplete: 'new-password' });
    var pwSave = saveCard('pw', 'Change password', function () {
      if (!cur.value) return invalid(cur, 'Type your current password.');
      if (nxt.value.length < 12) return invalid(nxt, 'Use at least 12 characters.');
      if (again.value !== nxt.value) return invalid(again, 'The two new passwords are not the same.');
      return api.password({ current: cur.value, next: nxt.value }).then(function () { cur.value = nxt.value = again.value = ''; });
    });
    var shopCard = h('section', { class: 'card', 'aria-labelledby': 's-d' }, h('h2', { id: 's-d' }, 'Shop details'), h('p', null, 'Shown on the website so customers can reach you. Leave a box empty to show nothing.'),
      h('div', { class: 'two' }, field('Phone', textInput(D.shop, 'phone', { type: 'tel', max: 30, inputmode: 'tel' })), field('WhatsApp number', textInput(D.shop, 'whatsapp', { type: 'tel', max: 30, inputmode: 'tel' }), 'Customers send their list to this number.')),
      field('Address', textInput(D.shop, 'address', { area: true, max: 300 })),
      field('Opening hours', textInput(D.shop, 'hours', { max: 160, placeholder: 'Such as 10 am to 9 pm, every day' })),
      shopSave.node);
    shopCard.addEventListener('input', function () { shopSave.state.className = 'state'; shopSave.state.textContent = !same(D.shop, D.baseShop) ? 'Changes not saved yet' : ''; });
    add(main, [pageHead('Shop', null),
      shopCard,
      h('section', { class: 'card', 'aria-labelledby': 's-c' }, h('h2', { id: 's-c' }, 'Categories'), h('p', null, 'Groups for your products, in the order the website shows them.'), catWrap, catSave.node),
      S.mode === 'demo' ?
        h('section', { class: 'card', 'aria-labelledby': 's-a' }, h('h2', { id: 's-a' }, 'Account'), h('p', null, 'The demo has no account or password. Changes stay in this browser.'),
          h('div', { class: 'card-foot', style: 'margin-top:0' }, h('a', { class: 'btn', href: './?demo=1' }, 'See the website'), h('button', { type: 'button', class: 'btn', onclick: leaveDemo }, 'Leave the demo'))) :
        [h('section', { class: 'card', 'aria-labelledby': 's-p' }, h('h2', { id: 's-p' }, 'Change password'), h('p', null, 'At least 12 characters.'),
          field('Current password', cur), h('div', { class: 'two' }, field('New password', nxt), field('New password again', again)), pwSave.node),
        h('section', { class: 'card', 'aria-labelledby': 's-a' }, h('h2', { id: 's-a' }, 'Account'), h('p', null, S.email ? 'Signed in as ' + S.email + '.' : 'Signed in.'),
          h('div', { class: 'card-foot', style: 'margin-top:0' }, h('a', { class: 'btn', href: './' }, 'See the website'), h('button', { type: 'button', class: 'btn', onclick: signOut }, 'Sign out')))]
    ]);
  }

  /* ---------- routing and drawing ---------- */
  function route() { var r = location.hash.replace('#', ''); return PAGES.some(function (p) { return p.id === r; }) ? r : 'home'; }
  function drawNav() {
    var r = route();
    var nav = $('tabs'), views = $('views'), n = S.newCount ? String(S.newCount > 99 ? '99+' : S.newCount) : ''; nav.textContent = ''; views.textContent = '';
    PAGES.forEach(function (p) {
      var cur = p.id === r ? 'page' : null;
      nav.appendChild(h('a', { href: '#' + p.id, 'aria-current': cur }, icon(p.icon), h('span', null, p.id === 'home' ? [h('span', { class: 'nm-l' }, 'Dashboard'), h('span', { class: 'nm-s' }, 'Home')] : p.label), p.id === 'enquiries' && n ? h('span', { class: 'badge' }, n, h('span', { class: 'vh' }, ' new')) : null));
      if (['home', 'enquiries', 'products'].indexOf(p.id) > -1) views.appendChild(h('a', { href: '#' + p.id, 'aria-current': cur }, p.label));
    });
    var bb = $('bell-badge'); bb.textContent = n; bb.hidden = !n; $('bell').setAttribute('aria-label', n ? n + ' new enquiries' : 'New enquiries: none');
  }
  var shown = null;
  function refresh(reload) {
    if (!S.doc) return;
    var r = route(), main = $('main'), first = shown !== r;
    var act = document.activeElement, fk = act && main.contains(act) ? act.getAttribute('data-fk') : null, y = window.scrollY;
    main.style.minHeight = main.offsetHeight + 'px';
    main.textContent = '';
    if (r !== 'shop') { S.shopDirty = null; shopDraft = null; }
    ({ home: pageHome, enquiries: pageEnquiries, products: pageProducts, combos: pageCombos, modifiers: pageModifiers, shop: pageShop })[r](main, r === 'home' ? reload === true : first);
    main.style.minHeight = '';
    shown = r; drawNav();
    document.title = PAGES.filter(function (p) { return p.id === r; })[0].label + ' \u00B7 PopperzIn shop desk';
    if (first) { window.scrollTo(0, 0); }
    else { window.scrollTo(0, y); if (fk) { var el = main.querySelector('[data-fk="' + fk.replace(/[^\w-]/g, '') + '"]'); if (el && !el.disabled) el.focus({ preventScroll: true }); } }
    S.sheets.forEach(function (s) { if (s.openerKey) { var o = main.querySelector('[data-fk="' + s.openerKey.replace(/[^\w-]/g, '') + '"]'); if (o) s.opener = o; } });
  }
  var skipHash = false;
  window.addEventListener('hashchange', function () {
    if (!S.doc) return;
    if (skipHash) { skipHash = false; return; }
    var target = route();
    if (shown === 'shop' && target !== 'shop' && S.shopDirty && S.shopDirty()) {
      skipHash = true; location.hash = '#shop';
      ask({ title: 'Leave without saving?', body: 'Your changes to the shop details or categories are not saved yet.', actions: [{ label: 'Stay here', kind: 'pri', value: null }, { label: 'Leave without saving', kind: 'danger', value: 1 }] }).then(function (v) {
        if (v) { S.shopDirty = null; shopDraft = null; location.hash = '#' + target; }
      });
      return;
    }
    orderSave();
    refresh(target === 'home');
    $('main').focus({ preventScroll: true });
  });
  window.addEventListener('beforeunload', function (e) {
    var dirty = S.sheets.some(function (s) { return s.dirty(); }) || (S.shopDirty && S.shopDirty());
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- theme ---------- */
  function theme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('popperzin-theme', t); } catch (e) { /* fine */ }
    var k = t === 'dark'; 
    [].forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.setAttribute('aria-pressed', k ? 'true' : 'false'); b.title = k ? 'Use the white theme' : 'Use the dark theme'; });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = k ? '#090a09' : '#f2f5f1';
  }

  /* ---------- sign in, setup, demo ---------- */
  function gate(nodes) { var b = $('gate-body'); b.textContent = ''; add(b, nodes); if (!S.doc) { $('main').textContent = ''; shown = null; } $('gate').hidden = false; $('app').hidden = true; }
  function formCard(title, intro, fields, btnLabel, run, extra) {
    var err = h('p', { class: 'alert', role: 'alert', hidden: true });
    var btn = h('button', { type: 'submit', class: 'btn pri' }, btnLabel);
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault(); err.hidden = true;
      var p = run(); if (!p) return;
      btn.disabled = true;
      p.then(function () { btn.disabled = false; }, function (x) { btn.disabled = false; err.textContent = x.message; err.hidden = false; });
    } }, h('h2', null, title), intro ? h('p', { class: 'muted' }, intro) : null, fields, err, btn, extra || null);
    return form;
  }
  function loginFields(o) {
    var email = h('input', { type: 'email', autocomplete: 'username', value: o.email || '', inputmode: 'email', autocapitalize: 'none', spellcheck: 'false' });
    var pass = h('input', { type: 'password', autocomplete: o.fresh ? 'new-password' : 'current-password' });
    return { email: email, pass: pass, nodes: [field('Email', email), field('Password', pass, o.fresh ? 'At least 12 characters.' : null)] };
  }
  function showLogin() {
    var f = loginFields({ email: S.email });
    gate(formCard('Sign in', null, f.nodes, 'Sign in', function () {
      if (!f.email.value.trim()) return invalid(f.email, 'Type your email.');
      if (!f.pass.value) return invalid(f.pass, 'Type your password.');
      return server.login({ email: f.email.value.trim(), password: f.pass.value }).then(function (r) { S.email = r.email || f.email.value.trim(); return enter('server'); });
    }));
    f.email.focus();
  }
  function showSetup(s) {
    if (s.setupReady === false) {
      gate([h('h2', null, 'The server is not ready yet'), h('p', { class: 'alert', role: 'alert' }, s.message || 'The server is missing its setup code or its database.'), h('button', { type: 'button', class: 'btn', onclick: boot }, 'Check again')]);
      return;
    }
    var f = loginFields({ fresh: true }), code = h('input', { type: 'password', autocomplete: 'off' });
    gate(formCard('Make the owner account', 'This is done once. After that you sign in with this email and password.', f.nodes.concat([field('Setup code', code, 'The ADMIN_SETUP_CODE chosen in Vercel.')]), 'Make the account', function () {
      if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) return invalid(f.email, 'Type a full email address.');
      if (f.pass.value.length < 12) return invalid(f.pass, 'Use at least 12 characters.');
      if (!code.value) return invalid(code, 'Type the setup code.');
      return server.setup({ email: f.email.value.trim(), password: f.pass.value, code: code.value }).then(function (r) { S.email = r.email || f.email.value.trim(); return enter('server'); });
    }));
    f.email.focus();
  }
  function showNoServer() {
    var b = h('button', { type: 'button', class: 'btn pri', onclick: function () { b.disabled = true; enterDemo().catch(function (e) { b.disabled = false; toast(e.message, true); }); } }, 'Open the demo');
    gate([h('p', null, 'This copy has no server yet. In the demo, changes stay in this browser.'), b, h('button', { type: 'button', class: 'btn', onclick: boot }, 'Check for the server again')]);
    b.focus();
  }
  function showServerError(msg) {
    gate([h('h2', null, 'The shop desk could not open'), h('p', { class: 'alert', role: 'alert' }, msg), h('button', { type: 'button', class: 'btn pri', onclick: boot }, 'Try again')]);
  }
  function localHost() { return location.protocol === 'file:' || /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$|^\[::1\]$/.test(location.hostname); }
  function demoFlag(v) { try { if (v === undefined) return sessionStorage.getItem('popperzin-demo-on') === '1'; if (v) sessionStorage.setItem('popperzin-demo-on', '1'); else sessionStorage.removeItem('popperzin-demo-on'); } catch (e) { /* fine */ } return false; }
  function boot() {
    gate(h('p', { class: 'muted', role: 'status' }, 'Opening\u2026'));
    server.session().then(function (s) {
      S.email = s.email || '';
      if (s.signedIn) return enter('server');
      if (s.needsSetup) return showSetup(s);
      showLogin();
    }).catch(function (e) {
      var none = e.status === 404 || (e.status === 0 && localHost()) || (e.status > 0 && e.status < 500 && e.status !== 401 && e.status !== 403 && !e.isJson) || (e.status >= 200 && e.status < 300);
      if (e.status >= 500 || !none) return showServerError(e.message);
      if (demoFlag()) return enterDemo().catch(showNoServer);
      showNoServer();
    });
  }
  function enter(mode) {
    S.mode = mode; api = mode === 'demo' ? demo : server;
    return api.getCatalogue().then(function (doc) {
      S.doc = normalise(doc); homeData = null; statRows = null; sampleRows = null; statErr = ''; S.newCount = null; shown = null;
      $('gate').hidden = true; $('app').hidden = false; $('demo-strip').hidden = mode !== 'demo';
      $('site-link').setAttribute('href', mode === 'demo' ? './?demo=1' : './');
      refresh(true);
    }, function (e) { if (mode === 'server' && e.status !== 401) showServerError('Could not load the catalogue. ' + e.message); else if (mode === 'server') showLogin(); else throw e; });
  }
  function enterDemo() {
    var p = demoRead() ? Promise.resolve() : demoSeed();
    return p.then(function () { demoFlag(true); return enter('demo'); });
  }
  function leaveDemo() { demoFlag(false); S.doc = null; S.mode = null; $('demo-strip').hidden = true; boot(); }
  function signOut() {
    function go() { server.logout().then(function () { S.doc = null; showLogin(); }, function (e) { if (e.status === 401) { S.doc = null; showLogin(); } else toast('Could not sign out. ' + e.message, true); }); }
    if (S.shopDirty && S.shopDirty()) ask({ title: 'Sign out without saving?', body: 'Your changes on this page are not saved yet.', actions: [{ label: 'Stay here', kind: 'pri', value: null }, { label: 'Sign out', kind: 'danger', value: 1 }] }).then(function (v) { if (v) { S.shopDirty = null; go(); } });
    else go();
  }
  var reauthOpen = false;
  function reauth() {
    if (reauthOpen || S.mode !== 'server') return; reauthOpen = true;
    var f = loginFields({ email: S.email }), tid = uid();
    var d = h('dialog', { class: 'ask', 'aria-labelledby': tid });
    var form = formCard('Sign in again', 'You were signed out. What you typed is still here; sign in, then save again.', f.nodes, 'Sign in', function () {
      if (!f.email.value.trim()) return invalid(f.email, 'Type your email.');
      if (!f.pass.value) return invalid(f.pass, 'Type your password.');
      return server.login({ email: f.email.value.trim(), password: f.pass.value }).then(function (r) {
        S.email = r.email || S.email; reauthOpen = false; drop(d); toast('Signed in. You can save again.');
        if (route() === 'enquiries') loadEnquiries(false).then(refresh); else if (route() === 'home') refresh(true);
      });
    });
    form.querySelector('h2').id = tid; form.querySelector('.btn').style.width = '100%'; form.querySelector('.btn').style.marginTop = '18px';
    d.appendChild(form);
    d.addEventListener('cancel', function (e) { e.preventDefault(); });
    d.addEventListener('close', function () { if (reauthOpen) d.showModal(); });
    document.body.appendChild(d); d.showModal(); (S.email ? f.pass : f.email).focus();
  }

  /* ---------- start ---------- */
  (function () {
    var t = 'light'; try { t = localStorage.getItem('popperzin-theme') || 'light'; } catch (e) { /* fine */ }
    setTheme(t === 'dark' ? 'dark' : 'light');
    [].forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.addEventListener('click', function () { setTheme(theme() === 'dark' ? 'light' : 'dark'); }); });
    $('add-main').addEventListener('click', function () { if (S.doc) editProduct(null); });
    $('find-btn').addEventListener('click', findAll);
    $('bell').addEventListener('click', function () { S.ui.enqStatus = S.newCount ? 'new' : 'all'; S.ui.enqQ = ''; if (route() === 'enquiries') loadEnquiries(false).then(function () { refresh(); }); });
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.doc && !$('app').hidden && !document.querySelector('dialog[open]')) { e.preventDefault(); findAll(); } });
    $('demo-reset').addEventListener('click', function () {
      ask({ title: 'Start the demo again?', body: 'Everything you changed in the demo will be put back to the examples.', actions: [{ label: 'Start again', kind: 'pri', value: 1 }, { label: 'Keep my changes', value: null }] }).then(function (v) {
        if (!v) return;
        demoSeed().then(function () { S.ui = { prodCat: 'all', prodQ: '', enqStatus: 'all', enqQ: '' }; S.enq = { list: [], next: null, counts: null, loading: false, error: '' }; shopDraft = null; return enter('demo'); }).then(function () { toast('Demo started again'); });
      });
    });
    boot();
  })();
})();
