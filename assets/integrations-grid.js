// MOCKUP: integration logo grid (home page, "Works with the tools your firm already uses").
// 18 logos, 12 cells: the first 12 logos show to start; while the section is pinned in the
// viewport, 6 of the cells flip once (rotateX) to reveal the remaining 6 logos. Scrolling back
// flips them back. Nothing ever repeats or changes position. Logos drift a few px per column
// inside their fixed cells (parallax). The section pins below the navbar until all 6 have flipped.
(function () {
  var grid = document.querySelector('.ig-grid');
  var data = document.getElementById('ig-logos');
  if (!grid || !data) return;
  var pool = JSON.parse(data.textContent);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cells = [].slice.call(grid.querySelectorAll('.ig-cell'));

  // Which cells flip, in what order (spread across the grid), and which logo each reveals
  var FLIP_ORDER = [5, 2, 8, 11, 0, 7];
  var HOLD_IN = 0.25, FLIP_SPAN = 0.45; // pinned-scroll fractions: still at start, flipping, still at end

  function fill(face, n) {
    var img = face.querySelector('img'), name = face.querySelector('.ig-name');
    img.src = pool[n].src; img.decoding = 'async'; name.textContent = pool[n].name;
    face.classList.toggle('ig-wordmark', !!pool[n].wm); // logo already spells the name
    // Equal visual weight: icons share one height; wordmarks share one area (wide marks get shorter)
    var ar = pool[n].ar || 1, w, h;
    if (pool[n].wm) { var A = 2600; w = Math.sqrt(A * ar); h = w / ar; }
    else { h = ar > 1.2 ? 36 : 40; w = h * ar; }
    img.style.width = 'calc(' + w.toFixed(1) + 'px * var(--ig-s, 1))';
    img.style.height = 'calc(' + h.toFixed(1) + 'px * var(--ig-s, 1))';
  }

  // Fill every face up front so flip-in logos are already loaded (no decode mid-flip)
  var cards = cells.map(function (cell, i) {
    var inner = cell.querySelector('.ig-inner');
    var front = inner.querySelector('.ig-front'), back = inner.querySelector('.ig-back');
    fill(front, i);
    var k = FLIP_ORDER.indexOf(i);
    if (k >= 0) fill(back, 12 + k); else back.style.display = 'none';
    return { cell: cell, inner: inner, front: front, back: back, k: k, flipped: false };
  });

  function setFlipped(c, on) {
    if (c.flipped === on) return;
    c.flipped = on;
    c.inner.style.transform = on ? 'rotateX(180deg)' : '';
    if (on) { c.front.setAttribute('aria-hidden', 'true'); c.back.removeAttribute('aria-hidden'); }
    else { c.back.setAttribute('aria-hidden', 'true'); c.front.removeAttribute('aria-hidden'); }
  }

  // Pin: section is made tall; its content sticks below the navbar while scroll drives the flips
  var section = grid.closest('section'), sticky = grid.closest('.ig-sticky');
  var travel = 0, top = 0, padTop = 0;
  function layout() {
    // Sticky only pins against the page scroll if no ancestor is its own scroll container;
    // 'clip' keeps any clipping without creating one (some wrappers get overflow:auto on phones)
    for (var e = section.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      var o = getComputedStyle(e);
      if (o.overflowX !== 'visible' || o.overflowY !== 'visible') e.style.setProperty('overflow', 'clip', 'important');
    }
    var vh = window.innerHeight;
    var bar = document.querySelector('nav[aria-label="Primary navigation"]');
    var barBox = bar && (bar.closest('div.z-30') || bar.parentElement);
    var navH = barBox ? Math.max(0, barBox.getBoundingClientRect().bottom) : 0;
    var h = sticky.offsetHeight;
    top = Math.max(navH + 16, Math.round((vh - h) / 2 + navH / 2));
    sticky.style.top = top + 'px';
    travel = Math.round(vh * 2.2);
    var cs = getComputedStyle(section);
    padTop = parseFloat(cs.paddingTop);
    section.style.height = (padTop + h + travel + parseFloat(cs.paddingBottom)) + 'px';
  }

  var cols = 4, ticking = false;
  function update() {
    ticking = false;
    var r = section.getBoundingClientRect();
    var q = Math.min(1, Math.max(0, (top - (r.top + padTop)) / travel)); // 0 pin starts -> 1 pin ends
    cards.forEach(function (c, i) {
      // Hold still for the first ~quarter of the pin, flip the 6 between 25% and 70%,
      // then hold the finished grid for the last ~30% before releasing
      if (c.k >= 0) setFlipped(c, q >= HOLD_IN + c.k * (FLIP_SPAN / 5));
      if (!reduce) {
        var col = i % cols, mid = (cols - 1) / 2;
        c.cell.style.setProperty('--ig-y', ((0.5 - q) * (col - mid) * 6).toFixed(1) + 'px');
      }
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function onResize() { cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length; layout(); update(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  onResize();
})();
