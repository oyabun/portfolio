(function () {
  "use strict";
  // resume-export.js: adds a "Download" pill (TXT / MD / RTF / JSON / PDF) to the resume actions.
  // Each file is built in the browser from data/resume.json at click time, so
  // the downloads never drift from the page.

  var host = document.querySelector(".cv-pills");
  if (!host) return;

  var FORMATS = [
    { ext: "txt", label: "Plain text", mime: "text/plain;charset=utf-8", build: toText },
    { ext: "md", label: "Markdown", mime: "text/markdown;charset=utf-8", build: toMarkdown },
    { ext: "rtf", label: "Rich text", mime: "application/rtf", build: toRtf },
    { ext: "json", label: "JSON Resume", mime: "application/json;charset=utf-8", build: toJson }, /* jsonresume.org schema */
    { ext: "pdf", label: "PDF", href: "assets/javier-alonso-resume.pdf" } /* printed from resume-print.html */
  ];

  // A "Download" pill in the same row as the other actions, opening a small menu.
  var dl = document.createElement("details");
  dl.className = "cv-dl";
  var sum = document.createElement("summary");
  sum.className = "pill pill-open";
  sum.innerHTML =
    '<svg class="brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>Download' +
    '<svg class="cv-dl-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var menu = document.createElement("div");
  menu.className = "cv-dl-menu";
  FORMATS.forEach(function (f) {
    var a = document.createElement("a");
    a.href = "#";
    a.innerHTML = "<span></span><small></small>";
    a.firstChild.textContent = f.label;
    a.lastChild.textContent = "." + f.ext;
    if (f.href) {
      a.href = f.href;
      a.setAttribute("download", "javier-alonso-resume." + f.ext);
      a.addEventListener("click", function () { dl.open = false; });
      menu.appendChild(a);
      return;
    }
    a.addEventListener("click", function (e) {
      e.preventDefault();
      dl.open = false;
      load().then(function (data) { save(f, f.build(data)); }).catch(function () {
        a.lastChild.textContent = "unavailable";
      });
    });
    menu.appendChild(a);
  });
  dl.appendChild(sum);
  dl.appendChild(menu);
  host.appendChild(dl);
  document.addEventListener("click", function (e) { if (dl.open && !dl.contains(e.target)) dl.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") dl.open = false; });

  var cache = null;
  function load() {
    if (!cache) {
      cache = fetch("data/resume.json", { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    }
    return cache;
  }

  function save(f, text) {
    var url = URL.createObjectURL(new Blob([text], { type: f.mime }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "javier-alonso-resume." + f.ext;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function dates(j) {
    var s = (j.startDate || "").trim(), e = (j.endDate || "").trim();
    if (s && e) return s + " - " + e;
    if (s) return s + " - Present";
    return "";
  }

  // One neutral outline, rendered three ways.
  // Items: {h1}, {h2}, {h3, meta}, {p}, {li}
  function outline(d) {
    var b = d.basics || {}, out = [];
    out.push({ h1: b.name || "" });
    if (b.label) out.push({ p: b.label });
    var mail = b.email ? String(b.email).replace(' [at] ', '@').replace(' [dot] ', '.') : '';
    var contact = [b.location, mail, b.url].filter(Boolean);
    (b.profiles || []).forEach(function (p) { if (p.url) contact.push(p.network + ": " + p.url); });
    contact.forEach(function (c) { out.push({ li: c }); });
    if (b.summary) { out.push({ h2: "Summary" }); out.push({ p: b.summary }); }

    if ((d.work || []).length) out.push({ h2: "Experience" });
    (d.work || []).forEach(function (j) {
      out.push({ h3: [j.name, j.position].filter(Boolean).join(" · "), meta: [dates(j), j.location].filter(Boolean).join(" · ") });
      if (j.summary) out.push({ p: j.summary });
      (j.highlights || []).forEach(function (h) { out.push({ li: h }); });
    });

    if ((d.skills || []).length) out.push({ h2: "Skills" });
    (d.skills || []).forEach(function (s) {
      out.push({ li: s.name + ": " + (s.keywords || []).join(", ") });
    });

    if ((d.education || []).length) out.push({ h2: "Education" });
    (d.education || []).forEach(function (e) {
      out.push({ li: [e.institution, [e.studyType, e.area].filter(Boolean).join(", "), dates(e)].filter(Boolean).join(" · ") });
    });

    if ((d.volunteer || []).length) out.push({ h2: "Community" });
    (d.volunteer || []).forEach(function (v) {
      out.push({ li: [v.organization, v.position, dates(v)].filter(Boolean).join(" · ") });
      if (v.summary) out.push({ p: v.summary });
    });
    return out;
  }

  function toText(d) {
    var lines = [];
    outline(d).forEach(function (it) {
      if (it.h1 != null) lines.push(it.h1.toUpperCase());
      else if (it.h2) lines.push("", "", it.h2.toUpperCase(), new Array(it.h2.length + 1).join("-"));
      else if (it.h3) { lines.push("", it.h3); if (it.meta) lines.push(it.meta); }
      else if (it.p) lines.push(it.p);
      else if (it.li) lines.push("- " + it.li);
    });
    return lines.join("\n") + "\n";
  }

  function toMarkdown(d) {
    var lines = [];
    outline(d).forEach(function (it) {
      if (it.h1 != null) lines.push("# " + it.h1, "");
      else if (it.h2) lines.push("", "## " + it.h2, "");
      else if (it.h3) { lines.push("", "### " + it.h3); if (it.meta) lines.push("*" + it.meta + "*"); lines.push(""); }
      else if (it.p) lines.push(it.p, "");
      else if (it.li) lines.push("- " + it.li);
    });
    return lines.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
  }

  // data/resume.json is close to the JSON Resume schema (jsonresume.org). The download
  // tidies the few places where it differs: the real address instead of
  // "name [at] domain [dot] tld", location as an object, no empty fields, and
  // without the site's own "tailoring" block.
  var COUNTRY = { Spain: "ES" };
  function toJson(d) {
    var copy = JSON.parse(JSON.stringify(d));
    delete copy.tailoring;
    var b = copy.basics || {};
    if (b.email) b.email = String(b.email).replace(' [at] ', '@').replace(' [dot] ', '.');
    if (typeof b.location === "string") {
      var place = b.location.split(" · ")[0].split(",");
      var country = (place[1] || "").trim();
      // only a real "City, Country" is split into parts; "100% remote, EU/US" stays a plain address
      if (COUNTRY[country]) b.location = { address: b.location, city: place[0].trim(), countryCode: COUNTRY[country] };
      else b.location = { address: b.location };
    }
    (function prune(o) {
      Object.keys(o).forEach(function (k) {
        if (o[k] === "" || o[k] == null) delete o[k];
        else if (typeof o[k] === "object") prune(o[k]);
      });
    })(copy);
    return JSON.stringify(copy, null, 2) + "\n";
  }

  function rtfEsc(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i), ch = s.charAt(i);
      if (ch === "\\" || ch === "{" || ch === "}") out += "\\" + ch;
      else if (c > 127) out += "\\u" + (c > 32767 ? c - 65536 : c) + "?";
      else out += ch;
    }
    return out;
  }

  function toRtf(d) {
    var body = "";
    outline(d).forEach(function (it) {
      if (it.h1 != null) body += "{\\pard\\sa120\\b\\fs40 " + rtfEsc(it.h1) + "\\par}\n";
      else if (it.h2) body += "{\\pard\\sb360\\sa120\\b\\fs28 " + rtfEsc(it.h2) + "\\par}\n";
      else if (it.h3) {
        body += "{\\pard\\sb200\\sa40\\b\\fs22 " + rtfEsc(it.h3) + "\\par}\n";
        if (it.meta) body += "{\\pard\\sa80\\i\\fs20 " + rtfEsc(it.meta) + "\\par}\n";
      }
      else if (it.p) body += "{\\pard\\sa120\\fs22 " + rtfEsc(it.p) + "\\par}\n";
      else if (it.li) body += "{\\pard\\li360\\fi-200\\sa60\\fs22 \\bullet  " + rtfEsc(it.li) + "\\par}\n";
    });
    return "{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fswiss Helvetica;}}\\f0\\fs22\n" + body + "}\n";
  }

  window.ResumeExport = { text: toText, markdown: toMarkdown, rtf: toRtf, json: toJson };
})();
