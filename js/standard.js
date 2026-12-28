/* Popperz standard designs 11 to 14: shows one design at a time from its <template>. No libraries, nothing stored. */
(function () {
  'use strict';
  var FIRST = 11, LAST = 14;
  var TITLE = document.title;
  var gallery = document.getElementById('gallery');
  var stage = document.getElementById('stage');
  var view = document.getElementById('view');
  var bar = stage.querySelector('.rbar');
  var clean = /[?&]clean\b/.test(location.search);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (clean) { bar.hidden = true; } else { document.body.classList.add('has-rbar'); }

  function current() {
    var m = /^#design-(\d+)$/.exec(location.hash);
    var n = m ? +m[1] : 0;
    return n >= FIRST && n <= LAST ? n : 0;
  }
  function route() {
    var n = current();
    if (!n && clean) { n = FIRST; }
    view.textContent = '';
    if (!n) { stage.hidden = true; gallery.hidden = false; document.title = TITLE; return; }
    var t = document.getElementById('t-' + n);
    gallery.hidden = true; stage.hidden = false;
    view.appendChild(t.content.cloneNode(true));
    var name = t.getAttribute('data-name');
    document.title = 'Popperz design ' + n + ': ' + name;
    bar.querySelector('.rb-cur').textContent = n + '. ' + name;
    bar.querySelector('.rb-prev').href = '#design-' + (n === FIRST ? LAST : n - 1);
    bar.querySelector('.rb-next').href = '#design-' + (n === LAST ? FIRST : n + 1);
    window.scrollTo(0, 0);
    setup(view.querySelector('.sd'));
  }
  bar.querySelector('.rb-all').addEventListener('click', function (e) {
    e.preventDefault(); history.pushState(null, '', location.pathname + location.search); route();
  });
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', function (e) {
    if (clean || stage.hidden || e.altKey || e.ctrlKey || e.metaKey) { return; }
    if (/^(INPUT|TEXTAREA|VIDEO|BUTTON|SUMMARY)$/.test(e.target.tagName)) { return; }
    if (e.key === 'ArrowLeft') { location.hash = bar.querySelector('.rb-prev').getAttribute('href'); }
    if (e.key === 'ArrowRight') { location.hash = bar.querySelector('.rb-next').getAttribute('href'); }
  });

  function setup(root) {
    var picked = [];
    var burger = root.querySelector('.burger');
    var nav = root.querySelector('.nav');
    var toast = root.querySelector('.toast');
    var toastTimer;

    function closeMenu() { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); } });

    function say(text) {
      toast.textContent = text; toast.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.hidden = true; }, 3500);
    }

    /* in-page links scroll without touching the address, which names the design */
    root.addEventListener('click', function (e) {
      var a = e.target.closest('[data-to]');
      if (a) {
        e.preventDefault(); closeMenu();
        var id = a.getAttribute('data-to');
        var el = id === 'top' ? root : root.querySelector('#' + id);
        if (el) {
          if (id === 'top') { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
          else { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
          if (a.classList.contains('skip')) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
        }
        return;
      }
      var blank = e.target.closest('[data-blank]');
      if (blank) { say(blank.getAttribute('data-blank')); return; }
      var add = e.target.closest('.add');
      if (add) { toggle(add.getAttribute('data-add'), add.getAttribute('data-name')); }
    });

    function toggle(id, name) {
      var i = picked.findIndex(function (p) { return p.id === id; });
      if (i < 0) { picked.push({ id: id, name: name }); } else { picked.splice(i, 1); }
      render();
    }
    function render() {
      root.querySelectorAll('.add').forEach(function (b) {
        var on = picked.some(function (p) { return p.id === b.getAttribute('data-add'); });
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.querySelector('span').textContent = on ? 'Added to enquiry' : 'Add to enquiry';
      });
      root.querySelectorAll('.cnt').forEach(function (c) {
        c.hidden = !picked.length; c.textContent = picked.length;
        c.setAttribute('aria-label', picked.length + ' in your enquiry');
      });
      var line = root.querySelector('.picked');
      line.hidden = !picked.length;
      line.querySelector('span').textContent = picked.map(function (p) { return p.name; }).join(', ');
      var list = root.querySelector('.cat-picked');
      if (list) {
        list.textContent = '';
        picked.forEach(function (p) { var li = document.createElement('li'); li.textContent = p.name; list.appendChild(li); });
        root.querySelector('.cat-empty').hidden = !!picked.length;
      }
    }

    /* enquiry form: shows a message only. Nothing is sent or stored. */
    var form = root.querySelector('.ct-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = form.querySelector('.form-msg');
      var name = form.elements.name.value.trim();
      var phone = form.elements.phone.value.trim();
      msg.hidden = false;
      if (!name || !phone) {
        msg.textContent = 'Please fill in your name and phone number.';
        (name ? form.elements.phone : form.elements.name).focus();
        return;
      }
      msg.textContent = 'Thank you, ' + name + '. The shop’s WhatsApp number is still to be added, so this sample form has not sent or saved anything.';
    });

    /* catalogue filters */
    var chips = root.querySelectorAll('.chip'), kinds = root.querySelectorAll('.cat-k');
    function filter(fn) {
      var rows = root.querySelectorAll('.sec-cat .pc'), shown = 0;
      rows.forEach(function (r) { var ok = fn(r); r.hidden = !ok; if (ok) { shown++; } });
      root.querySelector('.cat-count').textContent = 'Showing ' + shown + ' of ' + rows.length;
    }
    function press(group, el) {
      group.forEach(function (b) { var on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var cat = c.getAttribute('data-cat');
        press(chips, c); press(kinds, kinds[0]);
        filter(function (r) { return cat === 'all' || r.getAttribute('data-cat') === cat; });
      });
    });
    kinds.forEach(function (k) {
      k.addEventListener('click', function () {
        var id = k.getAttribute('data-kind');
        press(kinds, k); press(chips, chips[0]);
        filter(function (r) { return id === 'all' || r.getAttribute('data-id') === id; });
      });
    });

    /* product clips */
    var tabs = root.querySelectorAll('.clip-t'), clip = root.querySelector('.clip-v');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var id = t.getAttribute('data-clip');
        press(tabs, t);
        clip.pause();
        clip.poster = 'media/' + id + '.jpg';
        clip.querySelector('source').src = 'media/' + id + '.mp4';
        clip.load();
        if (!reduce) { var p = clip.play(); if (p && p.catch) { p.catch(function () {}); } }
      });
    });
  }
  route();
})();
