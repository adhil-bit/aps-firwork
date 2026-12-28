/* Popperz: design gallery. Hash routing (#design-07), arrow keys, no dependencies. */
(function () {
  var links = [].slice.call(document.querySelectorAll('.fam a'));
  var names = links.map(function (a) { return a.getAttribute('data-name'); });
  var N = names.length;
  var stage = document.getElementById('stage');
  var view = document.getElementById('view');
  var cur = stage.querySelector('.cur');
  var prev = stage.querySelector('.prev');
  var next = stage.querySelector('.next');
  var back = stage.querySelector('.back');
  var shown = 0, galleryY = 0;
  if (/[?&]clean/.test(location.search)) document.documentElement.classList.add('clean');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function wrap(n) { return ((n - 1 + N) % N) + 1; }
  function route() {
    var m = /^#design-(\d\d?)$/.exec(location.hash);
    var n = m ? parseInt(m[1], 10) : 0;
    if (n < 1 || n > N) n = 0;
    if (!n) {
      if (shown) {
        stage.hidden = true; document.body.classList.remove('open'); view.textContent = '';
        var a = links[shown - 1]; shown = 0;
        window.scrollTo(0, galleryY); if (a) a.focus({ preventScroll: true });
      }
      return;
    }
    if (!shown) galleryY = window.pageYOffset;
    var t = document.getElementById('t-' + pad(n));
    view.textContent = '';
    view.appendChild(t.content.cloneNode(true));
    view.scrollTop = 0;
    shown = n;
    stage.hidden = false; document.body.classList.add('open');
    cur.textContent = pad(n) + '  ' + names[n - 1];
    prev.href = '#design-' + pad(wrap(n - 1));
    next.href = '#design-' + pad(wrap(n + 1));
    document.title = pad(n) + ' ' + names[n - 1] + ' | Popperz designs';
    view.focus({ preventScroll: true });
  }
  back.addEventListener('click', function (e) { e.preventDefault(); location.hash = ''; });
  view.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var to = view.querySelector(b.hasAttribute('data-go') ? '[data-p]' : '.en');
    if (to) view.scrollTo({ top: to.offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  });
  document.addEventListener('keydown', function (e) {
    if (!shown || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { location.hash = 'design-' + pad(wrap(shown + 1)); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { location.hash = 'design-' + pad(wrap(shown - 1)); e.preventDefault(); }
    else if (e.key === 'Escape') { location.hash = ''; }
  });
  window.addEventListener('hashchange', route);
  route();
})();
