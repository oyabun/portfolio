/* Case-study galleries.
   Markup: <div class="gallery"> <figure><img><figcaption>…</figcaption></figure> … </div>
   Each gallery shows one figure at a time inside a bordered frame, with chevrons to
   switch and a button to open the image larger. Without JS the figures simply stack. */
(function () {
  var ICON = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    grow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  function button(cls, label, icon) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'gal-btn ' + cls;
    b.setAttribute('aria-label', label);
    b.innerHTML = icon;
    return b;
  }

  /* ----- one shared lightbox ----- */
  var box, boxImg, boxCap, boxCount, boxPrev, boxNext, current = null;

  function buildBox() {
    box = document.createElement('dialog');
    box.className = 'gal-box';
    box.setAttribute('aria-label', 'Image viewer');
    var close = button('gal-close', 'Close', ICON.close);
    boxPrev = button('gal-prev', 'Previous image', ICON.prev);
    boxNext = button('gal-next', 'Next image', ICON.next);
    boxImg = document.createElement('img');
    var foot = document.createElement('p');
    foot.className = 'gal-box-foot';
    boxCount = document.createElement('span');
    boxCount.className = 'gal-count';
    boxCap = document.createElement('span');
    foot.append(boxCount, boxCap);
    /* the image sits in a frame that scrolls, for the full version of a tall image */
    var frame = document.createElement('div');
    frame.className = 'gal-frame';
    frame.tabIndex = 0;
    frame.appendChild(boxImg);
    box.append(close, boxPrev, frame, boxNext, foot);
    document.body.appendChild(box);

    close.addEventListener('click', function () { box.close(); });
    boxPrev.addEventListener('click', function () { current && current.step(-1); });
    boxNext.addEventListener('click', function () { current && current.step(1); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('keydown', function (e) {
      if (!current) return;
      if (e.key === 'ArrowLeft') current.step(-1);
      if (e.key === 'ArrowRight') current.step(1);
    });
    box.addEventListener('close', function () { current = null; });
  }

  function fillBox(g) {
    var fig = g.figs[g.i], img = fig.querySelector('img'), cap = fig.querySelector('figcaption');
    /* a figure that shows a crop opens its full version here, in a frame that scrolls */
    boxImg.src = fig.dataset.full || img.currentSrc || img.src;
    boxImg.classList.toggle('is-tall', !!fig.dataset.full);
    boxImg.parentNode.scrollTop = 0;
    boxImg.alt = img.alt;
    boxCap.innerHTML = cap ? cap.innerHTML : '';
    boxCount.textContent = g.figs.length > 1 ? (g.i + 1) + ' / ' + g.figs.length : '';
    boxPrev.hidden = boxNext.hidden = g.figs.length < 2;
  }

  /* ----- pixel dissolve: the same 8x8 Bayer ordered dither and 4px cell as the dusk field ----- */
  var CELL = 4, DISSOLVE_MS = 240;
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function dissolver(el, stage) {
    var canvas = document.createElement('canvas');
    canvas.className = 'gal-dither';
    canvas.setAttribute('aria-hidden', 'true');
    stage.appendChild(canvas);
    var ctx = canvas.getContext('2d'), raf = 0, rgb = [255, 255, 255];

    function paint(t) {
      /* t = 0 shows the image, t = 1 covers it; cells switch on in Bayer order */
      var w = canvas.width, h = canvas.height, img = ctx.createImageData(w, h), d = img.data, n = t * 64;
      for (var y = 0, i = 0; y < h; y++) {
        for (var x = 0; x < w; x++, i += 4) {
          d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2];
          d[i + 3] = BAYER[(y & 7) * 8 + (x & 7)] < n ? 255 : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    function size() {
      canvas.width = Math.max(1, Math.ceil(stage.clientWidth / CELL));
      canvas.height = Math.max(1, Math.ceil(stage.clientHeight / CELL));
      var m = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (m.length >= 3) rgb = m;
    }
    var runId = 0, timer = 0;
    function run(from, to, done) {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      size();
      var id = ++runId, t0 = performance.now(), finished = false;
      function finish() {
        if (finished || id !== runId) return;
        finished = true;
        cancelAnimationFrame(raf);
        paint(to);
        if (done) done();
      }
      (function frame(now) {
        if (finished || id !== runId) return;
        var k = Math.min(1, (now - t0) / DISSOLVE_MS);
        if (k >= 1) return finish();
        paint(from + (to - from) * k);
        raf = requestAnimationFrame(frame);
      })(t0);
      /* never leave an image covered: if animation frames stall (a background tab, a throttled
         page), a timer still lands on the final state */
      timer = setTimeout(finish, DISSOLVE_MS + 150);
    }
    return {
      cover: function (done) { run(0, 1, done); },
      uncover: function () { run(1, 0); },
      hold: function () { size(); paint(1); }
    };
  }

  /* ----- each gallery ----- */
  function setup(el) {
    var figs = Array.prototype.slice.call(el.querySelectorAll(':scope > figure'));
    if (!figs.length) return;
    var many = figs.length > 1;
    var g = { figs: figs, i: 0 };

    var stage = document.createElement('div');
    stage.className = 'gal-stage';
    figs.forEach(function (f) { stage.appendChild(f); });

    var bar = document.createElement('div');
    bar.className = 'gal-bar';
    var cap = document.createElement('p');
    cap.className = 'gal-cap';
    cap.setAttribute('aria-live', 'polite');
    var count = document.createElement('span');
    count.className = 'gal-count';
    var prev = button('gal-prev', 'Previous image', ICON.prev);
    var next = button('gal-next', 'Next image', ICON.next);
    var grow = button('gal-grow', 'View larger', ICON.grow);
    if (many) bar.append(prev, count, next);
    bar.append(cap, grow);

    el.append(stage, bar);
    el.classList.add('is-ready');
    if (many) {
      el.classList.add('is-many');
      el.setAttribute('role', 'group');
      el.setAttribute('aria-roledescription', 'carousel');
    }

    function show() {
      figs.forEach(function (f, n) {
        f.hidden = n !== g.i;
        var img = f.querySelector('img');
        if (img && Math.abs(n - g.i) <= 1) img.loading = 'eager';
      });
      /* the frame takes the shape of the image on show, so there is never empty space around it */
      var cur = figs[g.i].querySelector('img');
      if (many && cur) {
        var w = +cur.getAttribute('width') || cur.naturalWidth, h = +cur.getAttribute('height') || cur.naturalHeight;
        if (w && h) stage.style.aspectRatio = w + ' / ' + h;
      }
      var fc = figs[g.i].querySelector('figcaption');
      cap.innerHTML = fc ? fc.innerHTML : '';
      count.textContent = (g.i + 1) + ' / ' + figs.length;
      if (current === g) fillBox(g);
    }
    var fx = reduce || !stage.getContext && !document.createElement('canvas').getContext ? null : dissolver(el, stage);
    g.step = function (d) {
      var go = function () { g.i = (g.i + d + figs.length) % figs.length; show(); };
      if (!fx) return go();
      /* dissolve the image out, switch, dissolve the next one in */
      fx.cover(function () { go(); fx.uncover(); });
    };

    prev.addEventListener('click', function () { g.step(-1); });
    next.addEventListener('click', function () { g.step(1); });
    function open() {
      /* a gallery that shows a crop of a very tall image opens the full file instead */
      if (el.dataset.full) { window.open(el.dataset.full, '_blank', 'noopener'); return; }
      if (!box) buildBox();
      current = g;
      fillBox(g);
      box.showModal();
    }
    grow.addEventListener('click', open);
    stage.addEventListener('click', open);
    el.addEventListener('keydown', function (e) {
      if (!many) return;
      if (e.key === 'ArrowLeft') { g.step(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { g.step(1); e.preventDefault(); }
    });
    show();
    /* each gallery dissolves in the first time it scrolls into view */
    if (fx && 'IntersectionObserver' in window) {
      fx.hold();
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fx.uncover(); }
      }, { threshold: 0.25 });
      io.observe(stage);
    }
  }

  function init() { document.querySelectorAll('.gallery').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
