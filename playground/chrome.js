/* Shared Playground chrome: a slim fixed top bar injected into every demo, laid out
   as a breadcrumb (Javier Alonso | Playground / App ▾ · description (tags)) with a
   Notes switch on the right. Self-contained (its own scoped styles) so it never
   depends on a demo's CSS. It samples the page background to follow the demo's
   light/dark theme. Notes opens a left side panel pushing the demo aside, with the
   project's story: what it is, why I built it, and what I was trying to learn.
   Include with:
   <script src="../chrome.js" data-root=".." data-name="VCR" defer></script> */
(function () {
  'use strict';
  if (/[?&]bare=1/.test(location.search)) return;
  var sc = document.currentScript || (function () { var s = document.getElementsByTagName('script'); return s[s.length - 1]; })();
  var root = sc.getAttribute('data-root') || '..';
  var name = sc.getAttribute('data-name') || 'Demo';
  var H = 54;
  var P = root + '/';
  var catalog = P;
  var home = root + '/../';

  var DEMOS = [
    { name: 'VCR', type: 'Web', path: 'vcr/',
      desc: 'AI agent replay', tags: ['Claude Code', 'Codex', 'in-browser'],
      what: 'Replay Claude Code and Codex sessions like a tape: every prompt, tool call, token and dollar on a scrubbable timeline.',
      why: 'We let agents run whole sessions and, honestly, review almost none of it, even outside YOLO mode. When you do want to understand what happened, the raw log is no help.',
      learn: 'Whether a familiar video-editor metaphor can bring light to that complexity: are my skills being used, are those MCPs I added earning their keep, and why did it take so long, navigated in a meaningful way.',
      learned: 'That my sandboxed agents were having problems I was not aware of. VCR is a visibility tool, not an everyday tool: you open it when something feels off. So I also built a specific interface for agents in the CLI, so they read the same information for me, take corrective measures and warn me when something is off. And the tape shows how well you prompt: where a vague request cost you time and tokens.',
      thanks: 'The original idea and the inspiration for VCR belong to <a href="https://www.linkedin.com/in/ivanpedrazas" target="_blank" rel="noopener">Ivan Pedrazas</a>.' },
    { name: 'Figx', type: 'Web', path: 'figx/docs/',
      desc: '.fig viewer', tags: ['TypeScript', 'offline', 'SVG rendering'],
      what: 'An offline .fig viewer that decodes Figma’s binary format and renders the scene graph to SVG, with a token inspector.',
      why: 'Designers are moving toward the terminal because of Claude Code and friends. I wanted to give them a way to explore their own Figma files there, without an account, the cloud, or a plugin in between.',
      learn: 'Two questions. Can I build a tool that reduces vendor lock-in, so your design files stay readable without the vendor? And can I render rich UIs from the CLI?',
      learned: 'Yes to both. A .fig file can be opened without an account or the cloud, and I built a browser-based renderer that lets you see Figma files from the command line. Decoding .fig also showed me which parts of a design file designers actually need, and which are tooling baggage.' },
    { name: 'TUI.Studio', type: 'Tool', path: 'tui-studio/',
      desc: 'TUI editor', tags: ['desktop app', 'terminal UX', 'design tooling'],
      what: 'A Figma-like visual editor for terminal UIs, with a neon-glass component kit built for the occasion.',
      why: 'The new wave of CLI tools needs a design surface. I built this both to explore the intersection of design and code tooling and to hand designers a meaningful way to create TUIs.',
      learn: 'How close a browser canvas can get to a true terminal layout, and what a TUI component system needs to feel native.',
      learned: 'The bridge is visual scaffolding. Give designers a drag-and-drop canvas that generates Ink, BubbleTea and Textual code, and they start building TUIs themselves instead of hand-editing.' },
    { name: 'tinyd', type: 'CLI', path: 'tinyd/',
      desc: 'container TUI', tags: ['Go', 'TUI', 'Docker'],
      what: 'A tiny TUI for your containers: manage images, containers and volumes straight from the terminal.',
      why: 'I live in the terminal and wanted Docker under control without leaving it or opening a heavy GUI.',
      learn: 'How to build a TUI that survives harsh environments. The terminal panel inside JetBrains or VS Code is a small window with very few columns and rows, and that limits which patterns you can use at all.',
      learned: 'How to be minimal and still keep the basics of good UX and of a good CLI. When space is that tight, every element has to earn its place, and the keyboard flow and the colors still have to hold in any terminal theme.' },
    { name: 'Dibujandocharlas', type: 'Site', path: '#dibujandocharlas', desc: 'sketchnotes', noPage: true },
    { name: 'Conveyor', type: 'Plugin', path: '#conveyor', desc: 'Figma plugin', noPage: true },
    { name: 'Crane', type: 'Plugin', path: '#crane', desc: 'Figma plugin', noPage: true },
    { name: 'Loom', type: 'Plugin', path: '#loom', desc: 'Figma plugin', noPage: true }
  ];
  var cur = null;
  for (var i = 0; i < DEMOS.length; i++) if (DEMOS[i].name === name) cur = DEMOS[i];
  var PAGES = DEMOS.filter(function (d) { return !d.noPage; });
  var at = PAGES.indexOf(cur), np = PAGES.length;
  var prev = at >= 0 ? PAGES[(at - 1 + np) % np] : null;
  var next = at >= 0 ? PAGES[(at + 1) % np] : null;

  function parseRGB(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s || '');
    if (!m) return null;
    var p = m[1].split(',').map(function (x) { return parseFloat(x); });
    if (p.length < 3 || isNaN(p[0])) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function pageIsDark() {
    var el = document.body, c;
    do {
      c = parseRGB(getComputedStyle(el).backgroundColor);
      if (c && c.a > 0.05) break;
      el = el === document.body ? document.documentElement : el.parentElement;
    } while (el && el !== document.documentElement);
    if (!c || c.a <= 0.05) c = parseRGB(getComputedStyle(document.documentElement).backgroundColor);
    if (c && c.a > 0.05) return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255 < 0.5;
    var scheme = (getComputedStyle(document.documentElement).colorScheme || '').toLowerCase();
    if (scheme.indexOf('dark') >= 0) return true;
    if (scheme.indexOf('light') >= 0) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  var isDark = pageIsDark();

  var style = document.createElement('style');
  style.textContent = [
    '.pgc-root{--spring:cubic-bezier(0.22,1,0.36,1);--sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,monospace;--bg:rgba(18,18,24,.9);--fg:#f4f4f6;--mut:#a7a7b3;--sep:#5c5c68;--line:rgba(255,255,255,.09);--hover:rgba(255,255,255,.09);--chip:rgba(255,255,255,.10);--chipbd:rgba(255,255,255,.16);--menu:#15151c;--menuline:rgba(255,255,255,.12);--shadow:0 24px 60px -20px rgba(0,0,0,.6)}',
    '.pgc-root.pgc-light{--spring:cubic-bezier(0.22,1,0.36,1);--sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,monospace;--bg:rgba(255,255,255,.82);--fg:#1c1c22;--mut:#5a5a66;--sep:#b6b6be;--line:rgba(0,0,0,.10);--hover:rgba(0,0,0,.06);--chip:rgba(0,0,0,.05);--chipbd:rgba(0,0,0,.13);--menu:#ffffff;--menuline:rgba(0,0,0,.10);--shadow:0 24px 60px -24px rgba(0,0,0,.28)}',
    '.pgc{position:fixed;top:0;left:0;right:0;height:' + H + 'px;z-index:2147483000;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 16px;background:var(--bg);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);color:var(--fg);font:500 13.5px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;border-bottom:1px solid var(--line)}',
    '.pgc *{box-sizing:border-box}',
    '.pgc a{color:inherit;text-decoration:none}',
    '.pgc-crumb{display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}',
    '.pgc-wm{font-weight:700;letter-spacing:-.2px;font-size:14px;flex:none}',
    '.pgc-bs{width:1px;height:14px;background:var(--line);flex:none}',
    '.pgc-sub{color:var(--mut);font-weight:500;flex:none}',
    '.pgc-wm:hover,.pgc-sub:hover{color:var(--fg)}',
    '.pgc-sep{color:var(--sep);flex:none}',
    '.pgc-desc{color:var(--mut);overflow:hidden;text-overflow:ellipsis;min-width:0}',
    '.pgc-tags{font:500 11.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--mut);opacity:.8}',
    '.pgc-right{display:flex;align-items:center;gap:9px;flex:none}',
    '.pgc-sw{display:inline-flex;align-items:center;gap:8px;font-weight:500;color:var(--mut);cursor:pointer;user-select:none;padding:6px 9px 6px 10px;border-radius:10px;border:1px solid var(--chipbd);background:var(--chip)}',
    '.pgc-sw:hover{color:var(--fg)}',
    '.pgc-sw input{position:absolute;opacity:0;width:0;height:0}',
    '.pgc-sw i{position:relative;width:30px;height:18px;border-radius:999px;background:var(--chipbd);transition:background .2s ease;flex:none}',
    '.pgc-sw i::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:var(--menu);transition:transform .22s var(--spring)}',
    '.pgc-sw input:checked + i{background:var(--fg)}',
    '.pgc-sw input:checked + i::after{transform:translateX(12px);background:var(--bg)}',
    '.pgc-dd{position:relative;flex:none}',
    '.pgc-ddbtn{display:inline-flex;align-items:center;gap:5px;font:inherit;font-weight:600;color:var(--fg);background:transparent;border:1px solid transparent;border-radius:8px;padding:6px 7px;cursor:pointer;white-space:nowrap}',
    '.pgc-ddbtn:hover{background:var(--hover)}',
    '.pgc-ddbtn svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s ease}',
    '.pgc-dd.open .pgc-ddbtn svg{transform:rotate(180deg)}',
    '.pgc-ddmenu{position:absolute;top:calc(100% + 8px);left:0;min-width:250px;max-height:70vh;overflow:auto;background:var(--menu);border:1px solid var(--menuline);border-radius:14px;padding:6px;box-shadow:var(--shadow);display:none}',
    '.pgc-dd.open .pgc-ddmenu{display:block}',
    '.pgc-item{display:flex;align-items:baseline;justify-content:space-between;gap:18px;padding:9px 12px;border-radius:10px;color:var(--mut);font-weight:500;font-size:14.5px;white-space:nowrap}',
    '.pgc-item:hover{color:var(--fg)}',
    '.pgc-all{border-top:1px dashed var(--menuline);margin-top:4px;border-radius:0 0 10px 10px}',
    '.pgc-item:hover{background:var(--hover)}',
    '.pgc-item .t{font:500 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--mut)}',
    '.pgc-item.cur{background:var(--hover)}',
    '.pgc-item.cur{color:var(--fg);font-weight:600}',
    '.pgc-arrow{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:7px;color:var(--mut);flex:none}',
    '.pgc-arrow:hover{color:var(--fg);background:var(--hover)}',
    '.pgc-arrow svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.pgc-note{position:fixed;top:' + (H + 10) + 'px;left:10px;bottom:10px;z-index:2147482999;width:min(340px,86vw);overflow:auto;background:var(--menu);border:1px solid var(--menuline);border-radius:16px;box-shadow:var(--shadow);color:var(--fg);font-family:var(--sans);padding:24px 24px 32px;opacity:0;transform:translateX(-100%);pointer-events:none;transition:transform .3s cubic-bezier(0.22,1,0.36,1),opacity .22s ease}',
    '.pgc-note.open{opacity:1;transform:none;pointer-events:auto}',
    'html.pgc-has-note body{transition:padding-left .3s cubic-bezier(0.22,1,0.36,1)}',
    'html.pgc-note-open{--pgc-w:calc(min(340px,86vw) + 20px)}',
    'html.pgc-note-open body{padding-left:var(--pgc-w)}',
    'html.pgc-note-open .pgc-side{left:var(--pgc-w) !important;transition:left .3s cubic-bezier(0.22,1,0.36,1)}',
    '.pgc-note .ttl{display:block;font-size:19px;font-weight:700;letter-spacing:-.3px;line-height:1.15;color:var(--fg)}',
    '.pgc-note-head{margin-bottom:20px;padding-right:34px}',
    '.pgc-note section{margin-top:18px;padding-top:18px;border-top:1px solid var(--line)}',
    '.pgc-note section:first-of-type{margin-top:0;padding-top:0;border-top:0}',
    '.pgc-note .role{display:block;font-size:12.5px;font-weight:500;line-height:1.3;color:var(--mut);margin:3px 0 0}',
    '.pgc-note-close{position:fixed;top:' + (H + 22) + 'px;left:calc(min(340px,86vw) - 32px);width:26px;height:26px;border:0;border-radius:8px;background:transparent;color:var(--mut);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:14px;line-height:1;pointer-events:auto}',
    '.pgc-note-close:hover{color:var(--fg);background:var(--hover)}',
    '.pgc-note:not(.open) .pgc-note-close{visibility:hidden}',
    '.pgc-note .lbl{display:block;font-family:var(--mono);font-size:9.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--mut);margin-bottom:10px}',
    '.pgc-note p{margin:0;font-size:14.5px;line-height:1.6;color:var(--fg)}',
    '.pgc-note a{color:inherit;text-decoration:underline;text-underline-offset:2px}',
    '.pgc-spacer{height:' + H + 'px}',
    '@media (max-width:1000px){.pgc-tags{display:none}}',
    /* on a phone the project comes first: the notes are a sheet that slides up from the
       bottom when asked for, and a small pill at the bottom says they are there */
    '.pgc-peek,.pgc-shade{display:none}',
    '@media (max-width:640px){.pgc-wm,.pgc-bs,.pgc-desc,.pgc-dot{display:none}' +
      '.pgc-note{top:auto;left:0;right:0;bottom:0;width:auto;max-height:78vh;border-radius:20px 20px 0 0;border-bottom:0;padding:30px 22px calc(28px + env(safe-area-inset-bottom));transform:translateY(100%)}' +
      '.pgc-note::before{content:"";position:absolute;top:10px;left:50%;width:36px;height:4px;margin-left:-18px;border-radius:2px;background:var(--line)}' +
      '.pgc-note-close{position:absolute;top:18px;right:14px;left:auto}' +
      'html.pgc-note-open body{padding-left:0}html.pgc-note-open .pgc-side{left:0 !important}' +
      '.pgc-shade{display:block;position:fixed;inset:0;z-index:2147482998;background:rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .25s ease}' +
      'html.pgc-note-open .pgc-shade{opacity:1;pointer-events:auto}' +
      '.pgc-peek{display:flex;align-items:center;gap:10px;position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147482997;padding:11px 14px;border:1px solid var(--menuline);border-radius:14px;background:var(--menu);color:var(--fg);box-shadow:var(--shadow);font:500 13.5px/1.35 var(--sans);text-align:left;cursor:pointer;transition:transform .3s var(--spring),opacity .2s ease}' +
      '.pgc-peek b{font-weight:700;flex:none}' +
      '.pgc-peek span{flex:1;min-width:0;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.pgc-peek i{flex:none;font-style:normal;font-weight:600}' +
      'html.pgc-note-open .pgc-peek{transform:translateY(140%);opacity:0;pointer-events:none}}'
  ].join('\n');
  document.head.appendChild(style);

  /* the menu lists only the projects with a page to preview; the rest are reached from "All playground" */
  var menu = PAGES.map(function (d) {
    var on = d === cur;
    return '<a class="pgc-item' + (on ? ' cur' : '') + '" role="menuitem" href="' + P + d.path + '"' + (on ? ' aria-current="page"' : '') + '>' + d.name + '<span class="t">' + d.desc + '</span></a>';
  }).join('') + '<a class="pgc-item pgc-all" role="menuitem" href="' + catalog + '">All playground<span class="t">&rarr;</span></a>';

  function sec(lbl, txt) { return txt ? '<section><span class="lbl">' + lbl + '</span><p>' + txt + '</p></section>' : ''; }
  var hasNote = cur && (cur.what || cur.why || cur.learn);
  var noteHtml = hasNote
    ? '<div class="pgc-note open"><div class="pgc-note-head"><span class="ttl">' + cur.name + '</span>' + (cur.type ? '<span class="role">' + cur.type + ' experiment</span>' : '') + '</div>' +
      sec('What it is', cur.what) + sec('Why I built it', cur.why) + sec('What I wanted to learn', cur.learn) + sec('What I finally learned', cur.learned) + sec('Shoutout', cur.thanks) +
      '<button class="pgc-note-close" aria-label="Close notes">&#10005;</button></div>' +
      '<div class="pgc-shade" aria-hidden="true"></div>' +
      '<button class="pgc-peek" type="button" aria-label="About ' + cur.name + ': open the notes"><b>' + cur.name + '</b><span>' + (cur.desc || '') + '</span><i>Notes &#8593;</i></button>'
    : '';

  var rootEl = document.createElement('div');
  rootEl.className = 'pgc-root' + (isDark ? '' : ' pgc-light');
  rootEl.innerHTML =
    '<div class="pgc">' +
      '<nav class="pgc-crumb" aria-label="Breadcrumb">' +
        '<a class="pgc-wm" href="' + home + '">Javier Alonso</a><span class="pgc-bs" aria-hidden="true"></span>' +
        '<a class="pgc-sub" href="' + catalog + '">Playground</a><span class="pgc-sep" aria-hidden="true">/</span>' +
        (prev ? '<a class="pgc-arrow" href="' + P + prev.path + '" aria-label="Previous: ' + prev.name + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></a>' : '') +
        '<div class="pgc-dd"><button class="pgc-ddbtn" type="button" aria-expanded="false" aria-haspopup="true">' + name + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="pgc-ddmenu" role="menu">' + menu + '</div></div>' +
        (next ? '<a class="pgc-arrow" href="' + P + next.path + '" aria-label="Next: ' + next.name + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></a>' : '') +
        (cur && cur.desc ? '<span class="pgc-sep pgc-dot" aria-hidden="true">·</span><span class="pgc-desc">' + cur.desc + (cur.tags ? ' <span class="pgc-tags">(' + cur.tags.join(', ') + ')</span>' : '') + '</span>' : '') +
      '</nav>' +
      (hasNote ? '<div class="pgc-right"><label class="pgc-sw">Notes<input type="checkbox" checked><i aria-hidden="true"></i></label></div>' : '') +
    '</div>' +
    noteHtml;
  document.body.insertBefore(rootEl, document.body.firstChild);

  var spacer = document.createElement('div');
  spacer.className = 'pgc-spacer';
  document.body.insertBefore(spacer, rootEl.nextSibling);

  // Nudge each demo's own fixed/sticky top header below the chrome bar.
  [].forEach.call(document.querySelectorAll('header,nav,.bar,.nav,.topbar,.masthead,[class*="nav"],[class*="header"],[class*="bar"]'), function (el) {
    if (el.closest('.pgc-root')) return;
    var cs; try { cs = getComputedStyle(el); } catch (e) { return; }
    if ((cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 1) {
      el.style.top = H + 'px';
      if (cs.left === '0px' || cs.left === 'auto') el.classList.add('pgc-side');
    }
  });

  var noteBtn = rootEl.querySelector('.pgc-sw input');
  var note = rootEl.querySelector('.pgc-note');
  if (noteBtn && note) {
    document.documentElement.classList.add('pgc-has-note');
    function syncNote() {
      note.classList.toggle('open', noteBtn.checked);
      document.documentElement.classList.toggle('pgc-note-open', noteBtn.checked);
    }
    /* on a phone the notes start closed, so the project is what you see first */
    if (window.matchMedia('(max-width:640px)').matches) noteBtn.checked = false;
    noteBtn.addEventListener('change', syncNote);
    var peek = rootEl.querySelector('.pgc-peek'), shade = rootEl.querySelector('.pgc-shade');
    if (peek) peek.addEventListener('click', function () { noteBtn.checked = true; syncNote(); });
    if (shade) shade.addEventListener('click', function () { noteBtn.checked = false; syncNote(); });
    var closeBtn = rootEl.querySelector('.pgc-note-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { noteBtn.checked = false; syncNote(); });
    syncNote();
  }

  var dd = rootEl.querySelector('.pgc-dd');
  var btn = rootEl.querySelector('.pgc-ddbtn');
  function close() { dd.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); var o = dd.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  document.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
