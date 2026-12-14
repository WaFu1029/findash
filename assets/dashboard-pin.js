// MOCKUP: home-page dashboard preview ("Firm command center"). The section pins in the viewport
// below the navbar; while it's held, scroll position drives a count-up — every figure runs from 0
// to its real value and the pipeline bars fill — then the page moves on. Scrolling back reverses it.
// When the dashboard is taller than the screen (phones), it doesn't pin; the count-up follows the
// section's pass through the viewport instead.
(function () {
  var stage = document.querySelector('section._advisorHeroStage_irvmp_93');
  if (!stage) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOLD_IN = 0.15, RUN = 0.55; // pinned-scroll fractions: still, counting, (rest) still

  // Wrap the dashboard so it can pin: wrapper is tall, dashboard sticks inside it
  var pin = document.createElement('div');
  pin.className = 'dash-pin';
  stage.parentNode.insertBefore(pin, stage);
  pin.appendChild(stage);

  // Figures: "$84.2M", "50%", "612", "↑ 6.4%", "3 urgent"… (not clock times like "9:30 AM")
  var NUM = /^(\$|↑\s?)?(\d+(?:\.\d+)?)(M|B|K|%|\s+urgent)?$/;
  var figs = [], bars = [], cols = [];
  function scan() {
    figs = []; bars = []; cols = [];
    var w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      var n = w.currentNode, t = n.nodeValue.trim(), m = t.match(NUM);
      if (!m) continue;
      var dec = (m[2].split('.')[1] || '').length;
      figs.push({ node: n, text: n.nodeValue, pre: m[1] || '', val: parseFloat(m[2]), dec: dec, suf: m[3] || '',
                  lead: n.nodeValue.match(/^\s*/)[0], trail: n.nodeValue.match(/\s*$/)[0] });
    }
    [].forEach.call(stage.querySelectorAll('span[style*="width"]'), function (el) {
      var m = el.style.width.match(/^([\d.]+)%$/);
      if (m) bars.push({ el: el, w: parseFloat(m[1]) });
    });
    [].forEach.call(stage.querySelectorAll('[data-grow-h]'), function (el) {
      cols.push({ el: el, h: parseFloat(el.getAttribute('data-grow-h')) });
    });
  }
  scan();

  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function render(t) {
    if (figs.length && !figs[0].node.isConnected) scan(); // tab switch replaced the content
    var k = ease(t);
    figs.forEach(function (f) {
      // finished = exact original text; while counting, show the running value with the same format
      f.node.nodeValue = t >= 1 ? f.text : f.lead + f.pre + (f.val * k).toFixed(f.dec) + f.suf + f.trail;
    });
    bars.forEach(function (b, i) {
      var bt = Math.min(1, Math.max(0, t * 1.15 - i * 0.05)); // bars fill slightly staggered
      b.el.style.width = (b.w * ease(bt)).toFixed(2) + '%';
    });
    cols.forEach(function (c, i) { // bar-chart columns rise left to right
      var ct = Math.min(1, Math.max(0, t * 1.3 - i * 0.06));
      c.el.style.height = (c.h * ease(ct)).toFixed(2) + '%';
    });
  }

  var top = 0, travel = 0, pinned = false;
  function layout() {
    // sticky needs every ancestor to be non-scrolling; 'clip' keeps clipping without that
    for (var e = pin.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      var o = getComputedStyle(e);
      if (o.overflowX !== 'visible' || o.overflowY !== 'visible') e.style.setProperty('overflow', 'clip', 'important');
    }
    var vh = window.innerHeight;
    var bar = document.querySelector('nav[aria-label="Primary navigation"]');
    var barBox = bar && (bar.closest('div.z-30') || bar.parentElement);
    var navH = barBox ? Math.max(0, barBox.getBoundingClientRect().bottom) : 0;
    // Shorter screens: shrink the dashboard (down to 78%) so it still fits and pins
    stage.style.zoom = '';
    var h = stage.offsetHeight, room = vh - navH - 24;
    if (h > room && window.innerWidth >= 1024) {
      var z = Math.max(0.78, room / h);
      stage.style.zoom = z.toFixed(3);
      h = stage.getBoundingClientRect().height;
    }
    pinned = h + navH + 24 <= vh + 1;
    if (pinned) {
      // a bit below centre, but never past the bottom edge
      top = Math.round(Math.min(navH + (vh - navH - h) / 2 + 36, vh - h - 12));
      travel = Math.round(vh * 2.1);
      stage.style.position = 'sticky'; stage.style.top = top + 'px';
      pin.style.height = (h + travel) + 'px';
    } else {
      stage.style.position = ''; stage.style.top = ''; pin.style.height = '';
    }
  }

  var ticking = false;
  function update() {
    ticking = false;
    if (reduce) { render(1); return; }
    var r = pin.getBoundingClientRect(), vh = window.innerHeight, q;
    if (pinned) q = (top - r.top) / travel;                     // 0 pin starts -> 1 pin ends
    else q = (vh * 0.85 - r.top) / (r.height * 0.6 + vh * 0.2); // unpinned: run as it scrolls into view
    q = Math.min(1, Math.max(0, q));
    render(Math.min(1, Math.max(0, (q - HOLD_IN) / RUN)));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { layout(); update(); });
  layout(); update();
})();
