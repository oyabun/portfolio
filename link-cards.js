/* Mini cards for links.
   A link with data-card="…" shows a small tilted preview card when hovered or focused:
     data-card         "photo" (image on top) or "profile" (banner, avatar, name, handle)
     data-card-img     the photo or the avatar
     data-card-title   the title, or the name on a profile
     data-card-handle  profile only: the handle under the name
     data-card-text    one or two lines of description
     data-card-cta     the button label, e.g. "Visit site"
     data-card-brand   profile only: "x" or "linkedin", for the banner colour and mark
   The card is a link to the same address. It is switched off with "Link cards" in the
   theme panel, on touch devices and on narrow screens. */
(function () {
  'use strict';
  if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;

  var MARK = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>'
  };
  var card = null, owner = null, hideTimer = 0, flip = 1;

  function enabled() {
    return !document.documentElement.classList.contains('cryz-no-cards') && window.innerWidth > 760;
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }

  function build(a) {
    var d = a.dataset, el = document.createElement('a');
    el.className = 'lc' + (d.card === 'profile' ? ' lc-profile' : '') + (d.cardBrand ? ' lc-' + d.cardBrand : '');
    el.href = a.href; el.tabIndex = -1;
    if (a.target) { el.target = a.target; el.rel = 'noopener'; } /* internal links open in the same tab, like the link itself */
    el.setAttribute('aria-hidden', 'true');
    var h = '';
    if (d.card === 'profile') {
      h += '<span class="lc-banner">' + (MARK[d.cardBrand] || '') + '</span>';
      h += '<span class="lc-head">' + (d.cardImg ? '<img src="' + esc(d.cardImg) + '" alt="">' : '') +
           '<span class="lc-id"><b>' + esc(d.cardTitle) + '</b><small>' + esc(d.cardHandle) + '</small></span></span>';
    } else {
      if (d.cardImg) h += '<img class="lc-photo" src="' + esc(d.cardImg) + '" alt="">';
      if (d.cardTitle) h += '<b class="lc-title">' + esc(d.cardTitle) + '</b>';
    }
    if (d.cardText) h += '<span class="lc-text">' + esc(d.cardText) + '</span>';
    h += '<span class="lc-cta">' + esc(d.cardCta || 'Open') + ' <span aria-hidden="true">→</span></span>';
    el.innerHTML = h;
    el.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    el.addEventListener('mouseleave', hideSoon);
    return el;
  }

  function show(a) {
    if (!enabled()) return;
    clearTimeout(hideTimer);
    if (owner === a && card) return;
    hide(true);
    owner = a;
    card = build(a);
    document.body.appendChild(card);
    /* place it above the link, kept inside the window; below if there is no room above */
    var r = a.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, gap = 10;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    var above = r.top - h - gap >= 8;
    card.style.left = left + 'px';
    card.style.top = (above ? r.top - h - gap : r.bottom + gap) + 'px';
    card.style.transformOrigin = (r.left + r.width / 2 - left) + 'px ' + (above ? '100%' : '0%');
    flip = -flip; /* alternate the tilt, like the cards on the home page */
    card.style.setProperty('--lc-tilt', (flip * 3.5) + 'deg');
    card.style.setProperty('--lc-from', (above ? 18 : -18) + 'px');
    requestAnimationFrame(function () { if (card) card.classList.add('on'); });
  }
  function hide(now) {
    if (!card) return;
    var c = card; card = null; owner = null;
    if (now) { c.remove(); return; }
    c.classList.remove('on');
    setTimeout(function () { c.remove(); }, 220);
  }
  function hideSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(function () { hide(false); }, 140); }

  function init() {
    document.querySelectorAll('a[data-card]').forEach(function (a) {
      a.addEventListener('mouseenter', function () { show(a); });
      a.addEventListener('focus', function () { show(a); });
      a.addEventListener('mouseleave', hideSoon);
      a.addEventListener('blur', hideSoon);
    });
    window.addEventListener('scroll', function () { hide(true); }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(true); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
