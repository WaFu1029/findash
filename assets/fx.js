// MOCKUP interaction replay. Generated data comes from record-interactions.mjs (#fx-data on each page).
// Clicking a control tagged data-fx applies what that click did on the live site:
//   p: overlays to add at <body> level (dropdowns, menus, dialogs)
//   r: [regionKey, afterHtml, beforeHtml] in-place swaps for [data-fxr=regionKey]
//   q: [overlayIndex, childPath, afterHtml, beforeHtml] swaps inside an open overlay
//   x: close open overlays first;  u: navigate
// A control with no recorded effect (e.g. the tab that was already active) restores the
// region it sits in. Escape / outside click closes overlays. data-fxs elements swap classes on scroll.
(function () {
  var el = document.getElementById('fx-data');
  if (!el) return;
  var D = JSON.parse(el.textContent);
  var S = D.s, C = D.c;
  var open = [];          // overlay nodes currently shown
  var opener = null;      // control id that opened them
  var changed = {};       // regionKey -> beforeHtml, for regions currently swapped

  function parse(html) { var t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; }
  function swap(node, html) {
    if (!node || html == null) return;
    var n = parse(S[html]); if (!n) return;
    var keep = { 'data-fxr': node.getAttribute('data-fxr'), 'data-fxs': node.getAttribute('data-fxs') };
    [].slice.call(node.attributes).forEach(function (a) { node.removeAttribute(a.name); });
    [].slice.call(n.attributes).forEach(function (a) { node.setAttribute(a.name, a.value); });
    for (var k in keep) if (keep[k] != null) node.setAttribute(k, keep[k]);
    node.innerHTML = n.innerHTML;
  }
  function region(k) { return document.querySelector('[data-fxr="' + k + '"]'); }

  function closeOverlays() {
    open.forEach(function (n) { n.remove(); });
    open = [];
    var rec = opener != null && C[opener];
    opener = null;
    if (rec && rec.r) rec.r.forEach(function (g) { swap(region(g[0]), g[2]); delete changed[g[0]]; });
    document.documentElement.style.overflow = '';
  }
  function showOverlays(id, rec) {
    rec.p.forEach(function (h) {
      var n = parse(S[h[0]]); if (!n) return;
      var par = (h[1] && document.querySelector('[data-fxo="' + h[1] + '"]')) || document.body;
      par.appendChild(n); open.push(n);
      // Dropdown panels: left-align with the button that opened them
      if (/_panel_/.test(n.className)) {
        var btn = document.querySelector('[data-fx="' + id + '"]');
        if (btn) {
          var r = btn.getBoundingClientRect();
          n.classList.add('fx-left');
          n.style.left = Math.max(16, Math.min(r.left, window.innerWidth - n.offsetWidth - 16)) + 'px';
        }
      }
    });
    opener = id;
    if (open.some(function (n) { return /\binset-0\b/.test(n.className) || n.getAttribute('role') === 'dialog' || n.querySelector('[role=dialog]'); }))
      document.documentElement.style.overflow = 'hidden';
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-fx]');
    var inOverlay = open.some(function (n) { return n.contains(e.target); });
    // Clicking a veil/backdrop (overlay element without its own content) or outside closes overlays
    if (open.length && !inOverlay && !(t && t.getAttribute('data-fx') === opener)) {
      closeOverlays();
      if (!t) return;
    }
    if (open.length && inOverlay && !t) {
      var hit = e.target.closest('[data-fxp]');
      if (hit && hit === e.target && !hit.textContent.trim()) { closeOverlays(); return; }
      var a = e.target.closest('a[href]');
      if (a) { closeOverlays(); return; }
    }
    if (!t) {
      // Untagged button inside a swapped overlay section (e.g. a submenu's "Back"): restore that section
      var bq = inOverlay && e.target.closest('button') && e.target.closest('[data-fxq]');
      if (bq && bq.getAttribute('data-fxq') !== '') { e.preventDefault(); var bi = +bq.getAttribute('data-fxq'); bq.removeAttribute('data-fxq'); swap(bq, bi); }
      return;
    }
    var id = t.getAttribute('data-fx'), rec = C[id];
    if (!rec) return;
    e.preventDefault();

    if (rec.p && opener === id) { closeOverlays(); return; } // toggle
    if (rec.x) closeOverlays();
    if (rec.r) rec.r.forEach(function (g) {
      var n = region(g[0]); if (!n) return;
      if (!(g[0] in changed)) changed[g[0]] = g[2];
      swap(n, g[1]);
    });
    if (rec.q) rec.q.forEach(function (g) {
      var root = open.filter(function (n) { return n.getAttribute('data-fxp') == g[0]; })[0];
      var n = root && g[1].reduce(function (x, i) { return x && x.children[i]; }, root);
      if (!n) return;
      // Same control clicked again inside the section it swapped (React reused the element,
      // e.g. "Product" became "Back"): undo instead of re-applying
      if (n.getAttribute('data-fxq-by') === id && n.contains(t) && n.getAttribute('data-fxq') !== '') {
        var b0 = +n.getAttribute('data-fxq'); n.removeAttribute('data-fxq'); n.removeAttribute('data-fxq-by'); swap(n, b0); return;
      }
      swap(n, g[2]);
      n.setAttribute('data-fxq', g[3] == null ? '' : g[3]); n.setAttribute('data-fxq-by', id);
    });
    if (rec.p) { if (open.length) closeOverlays(); showOverlays(id, rec); }
    if (rec.u) { location.href = rec.u; return; }
    if (!rec.p && !rec.r && !rec.q && !rec.x) {
      // No recorded effect: this was the default state. Restore whatever region holds it.
      var r = t.closest('[data-fxr]');
      while (r) { var k = r.getAttribute('data-fxr'); if (k in changed) { swap(r, changed[k]); delete changed[k]; } r = r.parentElement && r.parentElement.closest('[data-fxr]'); }
      var q = t.closest('[data-fxq]');
      if (q && q.getAttribute('data-fxq') !== '') { var b = +q.getAttribute('data-fxq'); q.removeAttribute('data-fxq'); swap(q, b); }
    }
  }, true);

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open.length) closeOverlays(); });

  // Scroll-driven class changes (e.g. sticky nav fading in)
  var sc = (D.scroll || []).map(function (s, i) {
    var n = s && document.querySelector('[data-fxs="' + i + '"]');
    return n && { s: s, n: n, inert: n.hasAttribute('inert'), hidden: n.getAttribute('aria-hidden') };
  }).filter(Boolean);
  function onScroll() {
    var y = window.scrollY;
    sc.forEach(function (x) {
      var on = y >= x.s.y, want = on ? x.s.a : x.s.b;
      if (x.n.getAttribute('class') !== want) x.n.setAttribute('class', want);
      // a hidden bar is inert/aria-hidden until it shows (as on the live site)
      if (x.inert) { if (on) x.n.removeAttribute('inert'); else x.n.setAttribute('inert', ''); }
      if (x.hidden != null) { if (on) x.n.removeAttribute('aria-hidden'); else x.n.setAttribute('aria-hidden', x.hidden); }
    });
  }
  if (sc.length) { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
})();
