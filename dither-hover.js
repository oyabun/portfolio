/* Pixel lens that follows the mouse.
   Under the pointer, an image breaks into a mosaic of its own colours, drawn on the
   dusk field's 4px cells. Translucent cells in the colour of the surface behind the
   image are packed through it in the same 8x8 Bayer ordered-dither pattern, in rings
   that travel outward, so the lens keeps
   moving while the pointer rests. The lens eases after the pointer and its edge is
   dithered too.
   Off by default: it is switched on with "Pixel lens" in the theme panel.
   Never runs when reduced motion is requested or on touch-only devices. */
(function () {
  'use strict';
  if (!window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover)').matches) return;

  /* BLOCK: mosaic tile size, in cells. TINT: how far a dot leans toward the surface colour. */
  var CELL = 4, BLOCK = 4, RADIUS = 120, EASE = 0.16, DOT_ALPHA = 215, TINT = 0.4; /* BLOCK: mosaic tile size, in cells */
  var HOSTS = '.tile .tile-art .shot, .tile .tile-preview, .gallery .gal-stage, .xp-card .xp-shot, .snaps figure, .dither-me';
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];

  function rgbOf(value, fallback) {
    var m = (String(value).match(/[\d.]+/g) || []).map(Number);
    if (m.length < 3 || (m.length > 3 && m[3] === 0)) return fallback;
    return m.slice(0, 3);
  }
  /* the nearest painted background behind an element */
  function paperOf(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var c = rgbOf(getComputedStyle(n).backgroundColor, null);
      if (c) return c;
    }
    return [255, 255, 255];
  }
  /* the accent, resolved to rgb whatever notation the stylesheet uses */
  function inkOf() {
    var probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--link, #e0457b)';
    document.body.appendChild(probe);
    var c = rgbOf(getComputedStyle(probe).color, [224, 69, 123]);
    probe.remove();
    return c;
  }

  function setup(host) {
    if (host.dataset.dither === 'on') return;
    if (!host.querySelector('img')) return; /* live previews are iframes: nothing to sample */
    host.dataset.dither = 'on';
    var canvas = document.createElement('canvas');
    canvas.className = 'dither-sweep';
    canvas.setAttribute('aria-hidden', 'true');
    host.classList.add('dither-host');
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var raf = 0, lum = null, pix = null, ink = [224, 69, 123];
    /* tx,ty: the pointer; x,y: the lens, easing toward it; on/a: target and current strength */
    var tx = 0, ty = 0, x = 0, y = 0, on = 0, a = 0, placed = false, t0 = 0;

    function currentImg() {
      var imgs = host.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) if (imgs[i].offsetParent !== null && imgs[i].complete && imgs[i].naturalWidth) return imgs[i];
      return null;
    }

    /* sample the visible image at one value per cell: its brightness, or -1 where there is no picture */
    function sample() {
      var hr = host.getBoundingClientRect();
      var w = Math.max(1, Math.ceil(hr.width / CELL)), h = Math.max(1, Math.ceil(hr.height / CELL));
      canvas.width = w; canvas.height = h;
      lum = null;
      var img = currentImg();
      if (!img) return;
      var r = img.getBoundingClientRect(), cs = getComputedStyle(img);
      var bx = r.left - hr.left, by = r.top - hr.top, bw = r.width, bh = r.height;
      var dx = bx, dy = by, dw = bw, dh = bh, fit = cs.objectFit;
      if (fit === 'cover' || fit === 'contain') {
        var s = fit === 'cover' ? Math.max(bw / img.naturalWidth, bh / img.naturalHeight) : Math.min(bw / img.naturalWidth, bh / img.naturalHeight);
        dw = img.naturalWidth * s; dh = img.naturalHeight * s;
        var pos = (cs.objectPosition || '50% 50%').split(' ');
        var px = parseFloat(pos[0]), py = parseFloat(pos[1]);
        dx = bx + (bw - dw) * (isNaN(px) ? 50 : px) / 100;
        dy = by + (bh - dh) * (isNaN(py) ? 50 : py) / 100;
      }
      var off = document.createElement('canvas');
      off.width = w; off.height = h;
      var octx = off.getContext('2d', { willReadFrequently: true });
      try {
        octx.save();
        octx.beginPath(); octx.rect(bx / CELL, by / CELL, bw / CELL, bh / CELL); octx.clip();
        octx.drawImage(img, dx / CELL, dy / CELL, dw / CELL, dh / CELL);
        octx.restore();
        var d = octx.getImageData(0, 0, w, h).data;
        pix = d;
        lum = new Float32Array(w * h); /* 1 where there is picture, -1 where there is none */
        for (var i = 3, j = 0; j < lum.length; i += 4, j++) lum[j] = d[i] < 24 ? -1 : 1;
      } catch (e) { lum = null; } /* a cross-origin image cannot be read */
      /* the dither cells take the colour of the surface behind the image */
      ink = paperOf(host.closest('.tile-art') || host.closest('.gallery') || host.parentElement || host);
    }

    function paint(now) {
      var w = canvas.width, h = canvas.height, img = ctx.createImageData(w, h), d = img.data;
      var t = (now - t0) / 1000;
      var cx = x / CELL, cy = y / CELL, r = RADIUS / CELL * (1 + 0.05 * Math.sin(t * 2.4));
      var x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
      var y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
      for (var py = y0; py <= y1; py++) {
        for (var px = x0; px <= x1; px++) {
          if (lum[py * w + px] < 0) continue;
          var dist = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
          var k = 1 - dist / r;
          if (k <= 0) continue;
          var b = BAYER[(py & 7) * 8 + (px & 7)];
          /* dithered edge: the lens thins out toward its rim */
          if (b >= k * 1.8 * 64 * a) continue;
          var i = (py * w + px) * 4;
          /* which cells become dots: dense, in ordered-dither rings that travel outward */
          var level = 0.55 + 0.2 * (0.5 + 0.5 * Math.sin(dist * 0.5 - t * 4.5)) + 0.3 * k * k;
          if (b >= level * 64) continue; /* the gaps between dots stay sharp */
          /* each dot is a pixelated piece of the picture (the colour at the centre of its
             mosaic tile), tinted toward the surface behind the image and left translucent */
          var sx = Math.min(w - 1, Math.floor(px / BLOCK) * BLOCK + (BLOCK >> 1));
          var sy = Math.min(h - 1, Math.floor(py / BLOCK) * BLOCK + (BLOCK >> 1));
          var s = (sy * w + sx) * 4;
          if (pix[s + 3] < 24) s = i;
          d[i] = pix[s] * (1 - TINT) + ink[0] * TINT;
          d[i + 1] = pix[s + 1] * (1 - TINT) + ink[1] * TINT;
          d[i + 2] = pix[s + 2] * (1 - TINT) + ink[2] * TINT;
          d[i + 3] = DOT_ALPHA;
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function frame(now) {
      raf = 0;
      if (!lum) return;
      x += (tx - x) * EASE;
      y += (ty - y) * EASE;
      a += (on - a) * EASE;
      if (!on && a < 0.02) { a = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
      paint(now);
      raf = requestAnimationFrame(frame); /* keeps running while hovered, so the ripple moves at rest */
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    /* the lens is off unless it is switched on in the theme panel ("Pixel lens") */
    function enabled() { return document.documentElement.classList.contains('cryz-lens'); }
    host.addEventListener('mouseenter', function () { if (!enabled()) { lum = null; return; } sample(); placed = false; t0 = performance.now(); });
    host.addEventListener('mousemove', function (e) {
      if (!lum || !enabled()) { if (on) { on = 0; kick(); } return; }
      var r = host.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!placed) { x = tx; y = ty; placed = true; }
      on = 1;
      kick();
    });
    host.addEventListener('mouseleave', function () { on = 0; kick(); });
    /* a gallery swaps its picture under the pointer: resample when that happens */
    host.addEventListener('click', function () { setTimeout(function () { if (on) sample(); }, 700); });
  }

  function init() { document.querySelectorAll(HOSTS).forEach(setup); }
  window.ditherHover = { init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})();
