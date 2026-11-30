/* Nan skins: swaps the whole visual design of the site.
   Prefs live in the same 'cryz-prefs' bag as the CRYZ switches (key: skin).
   This runs synchronously from <head> right after style.css, so the skin
   paints with zero flash; cryz.js calls window.nanSkin.set() on change. */
(function () {
  'use strict';
  var ALLOWED = ['bento', 'minimal']; /* the designs offered in CRYZ; os / terminal / halftone stay parked */
  var src = document.currentScript && document.currentScript.src;
  var base = src ? src.slice(0, src.lastIndexOf('/')) : 'themes';
  var link = null;
  var osScript = null;

  function apply(id) {
    var h = document.documentElement;
    if (ALLOWED.indexOf(id) < 0) id = 'bento';
    if (!id || id === 'bento') {
      h.removeAttribute('data-skin');
      if (link) { link.remove(); link = null; }
    } else {
      h.setAttribute('data-skin', id);
      if (!link) {
        link = document.createElement('link');
        link.rel = 'stylesheet';
        link.id = 'nan-skin-css';
        document.head.appendChild(link);
      }
      link.href = base + '/' + id + '.css?v=41';
    }
    if (id === 'os' && !osScript) {
      osScript = document.createElement('script');
      osScript.src = base + '/os.js';
      document.head.appendChild(osScript);
    }
    document.dispatchEvent(new CustomEvent('nanskin', { detail: { skin: id || 'bento' } }));
  }

  /* sticky header: flag the moment the bar pins so its backdrop can fade in */
  var topEl = null, ticking = false;
  function stuck() {
    ticking = false;
    topEl = topEl || document.querySelector('header.top');
    if (!topEl) return;
    var pin = parseFloat(getComputedStyle(topEl).top);
    var on = !isNaN(pin) && window.scrollY > 0 && topEl.getBoundingClientRect().top <= pin + 0.5;
    document.documentElement.classList.toggle('top-stuck', on);
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(stuck); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  document.addEventListener('DOMContentLoaded', stuck);
  document.addEventListener('nanskin', queue);

  var cur = 'bento';
  try {
    var p = JSON.parse(localStorage.getItem('cryz-prefs')) || {};
    if (p.skin && p.skin !== 'bento') cur = p.skin;
  } catch (e) {}
  apply(cur);

  window.nanSkin = {
    set: function (id) { cur = id; apply(id); },
    get: function () { return cur; }
  };
})();
