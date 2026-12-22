/* =====================================================================
   customize.js — Standard: a "Customize" chip on each section that opens its
   layout options (A / B / C / D), the way the OrderBase generator's Theme step
   lists them, so a demo can show how far one store's design can be changed.

     Header            → html[data-ly-nav]      (every page)
     Hero section      → html[data-ly-hero]     (home)
     Categories        → html[data-ly-cats]     (home)
     Product cards     → html[data-ly-card]     (every product grid / carousel)
     Shop filters      → html[data-ly-filters]  (shop)

   Every option is already drawn by styles.css from that one attribute, so a
   choice applies at once. Choices are kept in this browser (localStorage
   "ob-torta-layout"); theme.js reads them before first paint. A switch at the
   bottom left hides every chip ("ob-torta-cz" = "off") for a clean look.
   All UI lives in shadow roots, so the store's styles and RTL never reach it.
   ===================================================================== */
(function () {
  "use strict";
  // Not inside other pages' frames (the admin's previews); the local _viewport.html review page is fine
  if (window.self !== window.top) { try { if (!/_viewport\.html$/.test(window.top.location.pathname)) return; } catch (e) { return; } }
  var STORE = "ob-torta-layout";
  var root = document.documentElement;
  var AR = root.lang === "ar" || root.dir === "rtl";

  // Wireframe pieces for the option sketches (viewBox 0 0 120 72)
  function r(x, y, w, h, c, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx == null ? 4 : rx) + '" class="' + c + '"/>'; }
  function txt(x, y) { return r(x, y, 30, 5, "t", 2) + r(x, y + 9, 20, 3.5, "t", 1.75) + r(x, y + 17, 15, 6, "b", 3); }
  function card(x, y, w, extra) { return r(x, y, w, w, "s", 3) + r(x, y + w + 3, w * .8, 3, "t", 1.5) + r(x, y + w + 9, w * .45, 3, "t", 1.5) + (extra || ""); }
  function circ(cx, cy, rr) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + rr + '" class="s"/>'; }

  // A header sketch: logo (l), links (t), icons (b), a page below
  function page() { return r(2, 40, 116, 30, "s", 4); }
  function icons(x, y) { return [0, 9, 18].map(function (d) { return '<circle cx="' + (x + d) + '" cy="' + y + '" r="3" class="b"/>'; }).join(""); }
  function links(x, y, n) { var out = ""; for (var i = 0; i < n; i++) out += r(x + i * 15, y, 11, 3, "t", 1.5); return out; }
  var GROUPS = {
    nav: {
      title: "Header", sub: "How the top bar and menu look on every page.",
      options: [
        ["classic", "Classic", r(2, 2, 116, 32, "o", 4) + r(8, 8, 22, 7, "m", 2) + icons(92, 11.5) + r(2, 20, 116, 0.8, "s", 0) + links(8, 25, 6) + page()],
        ["mega", "All-products menu", r(2, 2, 116, 32, "o", 4) + r(8, 8, 22, 7, "m", 2) + icons(92, 11.5) + r(2, 20, 116, 0.8, "s", 0) + r(8, 23.5, 22, 7, "b", 3) + links(36, 25, 5) + page()],
        ["inline", "Inline categories", r(2, 2, 116, 22, "o", 4) + r(8, 9, 18, 7, "m", 2) + links(32, 11, 4) + icons(92, 12.5) + r(2, 28, 116, 40, "s", 4)],
        ["centered", "Centered logo", r(2, 2, 116, 32, "o", 4) + r(8, 9.5, 16, 4, "s", 2) + r(48, 7, 24, 9, "m", 2) + icons(92, 11.5) + r(2, 20, 116, 0.8, "s", 0) + links(23, 25, 5) + page()]
      ]
    },
    hero: {
      title: "Hero section", sub: "How the top of the home page looks.",
      options: [
        ["full", "Full width", r(2, 2, 116, 68, "m", 5) + txt(12, 26)],
        ["peek", "Center + peek", r(2, 10, 10, 52, "s") + r(108, 10, 10, 52, "s") + r(16, 4, 88, 64, "m", 6) + txt(26, 26)],
        ["split", "Banner + 2 side", r(2, 2, 76, 68, "m", 5) + r(82, 2, 36, 32, "s", 5) + r(82, 38, 36, 32, "s", 5) + txt(10, 26)],
        ["stacked", "Full + 2 below", r(2, 2, 116, 42, "m", 5) + r(2, 48, 56, 22, "s", 5) + r(62, 48, 56, 22, "s", 5) + txt(12, 12)]
      ]
    },
    cats: {
      title: "Categories", sub: "How the category shortcuts are shown.",
      options: [
        ["circles", "Circles", [14, 38, 62, 86, 110].map(function (x) { return circ(x - 4, 30, 10) + r(x - 12, 46, 16, 3.5, "t", 1.75); }).join("")],
        ["grid", "Card grid", [4, 44, 84].map(function (x) { return r(x, 6, 32, 24, "s", 4) + r(x + 2, 33, 18, 3.5, "t", 1.75); }).join("") + [4, 44, 84].map(function (x) { return r(x, 42, 32, 24, "s", 4); }).join("")],
        ["slider", "Compact slider", [2, 42, 82].map(function (x) { return r(x, 24, 36, 24, "s", 12) + '<circle cx="' + (x + 12) + '" cy="36" r="7" class="m"/>' + r(x + 22, 32, 10, 3, "t", 1.5) + r(x + 22, 38, 7, 2.5, "t", 1.25); }).join("")],
        ["tiles", "Tiles", r(2, 2, 56, 68, "m", 5) + r(62, 2, 56, 32, "s", 5) + r(62, 38, 26, 32, "s", 5) + r(92, 38, 26, 32, "s", 5) + r(8, 56, 24, 5, "t", 2)]
      ]
    },
    card: {
      title: "Product cards", sub: "Applies to every product card in the store.",
      options: [
        ["classic", "Classic", card(6, 6, 30, '<circle cx="31" cy="31" r="4" class="b"/>') + card(45, 6, 30, '<circle cx="70" cy="31" r="4" class="b"/>') + card(84, 6, 30, '<circle cx="109" cy="31" r="4" class="b"/>')],
        ["boxed", "Boxed button", [4, 44, 84].map(function (x) { return r(x, 4, 32, 64, "m", 4) + r(x + 3, 7, 26, 26, "s", 3) + r(x + 3, 37, 20, 3, "t", 1.5) + r(x + 3, 43, 12, 3, "t", 1.5) + r(x + 3, 54, 26, 9, "b", 3); }).join("")],
        ["hover", "Hover bar", [6, 45, 84].map(function (x, i) { return card(x, 6, 30, i === 1 ? r(x, 28, 30, 8, "b", 0) : ""); }).join("")],
        ["minimal", "Bordered boxes", [4, 44, 84].map(function (x) { return r(x, 3, 32, 66, "o", 4) + r(x + 3, 6, 26, 28, "s", 3) + r(x + 3, 37, 26, 29, "m", 3) + r(x + 6, 42, 14, 3, "t", 1.5) + r(x + 6, 48, 9, 3, "t", 1.5) + r(x + 19, 56, 7, 7, "o", 2); }).join("")]
      ]
    },
    filters: {
      title: "Shop filters", sub: "How shoppers narrow down the product list.",
      options: [
        ["sidebar", "Sidebar", r(2, 4, 28, 64, "m", 4) + [6, 16, 26, 36, 46].map(function (y) { return r(6, y + 2, 18, 3, "t", 1.5); }).join("") + [36, 64, 92].map(function (x) { return r(x, 4, 24, 28, "s", 3) + r(x, 38, 24, 28, "s", 3); }).join("")],
        ["top", "Top bar", [2, 26, 50].map(function (x) { return r(x, 4, 22, 9, "m", 4.5); }).join("") + [2, 32, 62, 92].map(function (x) { return r(x, 20, 26, 22, "s", 3) + r(x, 46, 26, 22, "s", 3); }).join("")],
        ["drawer", "Drawer", r(2, 2, 44, 68, "m", 4) + [10, 20, 30, 40].map(function (y) { return r(8, y, 26, 3, "t", 1.5); }).join("") + r(50, 4, 20, 8, "b", 4) + [50, 85].map(function (x) { return r(x, 18, 31, 24, "s", 3) + r(x, 46, 31, 22, "s", 3); }).join("")],
        ["chips", "Quick chips", [2, 22, 42, 62].map(function (x) { return r(x, 4, 18, 8, "m", 4); }).join("") + [2, 22, 42].map(function (x) { return r(x, 15, 18, 8, "s", 4); }).join("") + [2, 32, 62, 92].map(function (x) { return r(x, 28, 26, 40, "s", 3); }).join("")]
      ]
    }
  };
  // Where the chips go: the section on screen that a group changes. One spot can hold
  // several chips (the shop's heading carries both its filters and its cards).
  var TARGETS = [
    { groups: ["nav"], sel: "body > .topbar", header: true },
    { groups: ["hero"], sel: "[data-hero-v]", hero: true },
    { groups: ["cats"], sel: "#cats" },
    { groups: ["filters", "card"], sel: "body[data-page='shop'] main > .page-head" },
    { groups: ["card"], sel: "main section:has([data-shelf]), main section:has(.pcard)" }
  ];
  var LETTERS = "ABCD";

  function saved() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function current(g) { return root.getAttribute("data-ly-" + g) || GROUPS[g].options[0][0]; }
  function choose(g, key) {
    root.setAttribute("data-ly-" + g, key);
    var s = saved(); s[g] = key;
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
    // Hidden sliders measure themselves on resize (the peek track centres its slide)
    window.dispatchEvent(new Event("resize"));
    refresh();
  }
  function on() { return true; }   // the chips always show (no on/off switch)

  var FONT = "font:500 13px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;";
  var INK = "rgba(255,255,255,.9)";
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';

  /* ---------- the chips on each section ---------- */
  var bars = [];
  function barFor(el, groups, hero, header) {
    var host = document.createElement("div");
    host.className = "cz-chip";
    host.setAttribute("data-cz-group", groups.join(" "));
    var sh = host.attachShadow({ mode: "open" });
    sh.innerHTML = "<style>" + (header ? ":host{top:50%!important;transform:translateY(-50%)}button{height:26px!important;font-size:12px}@media (max-width:1023px){:host{display:none!important}}" : "") + ":host{position:absolute;top:" + (header ? "calc(100% + 10px)" : hero ? "34px" : "18px") + ";inset-inline-end:calc((100% - min(var(--container, 1280px), 100%)) / 2 + var(--gutter, 20px)" + (hero ? " + 14px" : "") + ");z-index:30;display:flex;gap:8px;" + FONT + "}" +
      "button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px 0 10px;border-radius:999px;background:" + INK + ";color:#3F3F46;backdrop-filter:blur(12px) saturate(1.4);-webkit-backdrop-filter:blur(12px) saturate(1.4);box-shadow:0 4px 14px rgba(24,24,27,.10),0 0 0 1px rgba(24,24,27,.08);font-weight:600;font-size:12px;white-space:nowrap;transition:transform .15s,background .15s}" +
      "button:hover{transform:translateY(-1px);background:#fff;color:#18181B}button:focus-visible{outline:2px solid #A1A1AA;outline-offset:2px}" +
      "svg{width:15px;height:15px;flex:none;color:#71717A}.l{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#F1F1F3;color:#27272A;font-size:10.5px;font-weight:700;box-shadow:0 0 0 1px #E4E4E7 inset}" +
      // Phones: icon + letter only, tucked closer to the section's top edge
      "@media (max-width:560px){:host{top:" + (hero ? "12px" : "8px") + "}button{height:28px;padding:0 6px 0 8px;gap:5px}button span:not(.l){display:none}}" +
      "</style>" + groups.map(function (g) { return '<button type="button" aria-haspopup="dialog" data-g="' + g + '">' + ICON + "<span>" + GROUPS[g].title + '</span><span class="l"></span></button>'; }).join("");
    Array.prototype.forEach.call(sh.querySelectorAll("button"), function (b) { b.onclick = function (e) { e.stopPropagation(); openPanel(b.getAttribute("data-g"), host, b); }; });
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.appendChild(host);
    el.__czBar = host;
    bars.push(host);
    paintBar(host);
  }
  function paintBar(host) {
    Array.prototype.forEach.call(host.shadowRoot.querySelectorAll("button"), function (b) {
      var g = b.getAttribute("data-g"), i = idx(g);
      b.querySelector(".l").textContent = LETTERS[i];
      b.setAttribute("aria-label", "Customize " + GROUPS[g].title.toLowerCase() + ", option " + LETTERS[i] + ": " + GROUPS[g].options[i][1]);
    });
    host.style.display = on() ? "" : "none";
  }
  function idx(g) { var c = current(g); for (var i = 0; i < GROUPS[g].options.length; i++) if (GROUPS[g].options[i][0] === c) return i; return 0; }

  function scan() {
    TARGETS.forEach(function (t) {
      var list;
      try { list = document.querySelectorAll(t.sel); } catch (e) { return; }
      Array.prototype.forEach.call(list, function (el) {
        if (el.__czBar && el.__czBar.isConnected) return;   // already there (a script may have redrawn it away)
        if (t.groups[0] === "card") {
          // One chip per product section: not the hero or the categories, not inside a section that has one
          if (el.closest("[data-hero-v]") || el.querySelector("[data-hero-v]") || el.id === "cats") return;
          if (document.body.getAttribute("data-page") === "shop" && el.querySelector("[data-shop-grid]")) return;   // the heading has it
          var up = el.parentElement && el.parentElement.closest("section");
          if (up && up.__czBar) return;
        }
        barFor(el, t.groups, t.hero, t.header);
      });
    });
  }

  /* ---------- the options panel ---------- */
  var panel, psh, openGroup = null, anchor = null;
  function buildPanel() {
    panel = document.createElement("div");
    panel.id = "torta-cz-panel";
    psh = panel.attachShadow({ mode: "open" });
    psh.innerHTML = "<style>:host{position:fixed;z-index:2147483001;top:0;left:0;" + FONT + "color:#27272A;display:none}:host([open]){display:block}" +
      ".card{box-sizing:border-box;width:344px;max-width:calc(100vw - 24px);padding:16px;border-radius:18px;background:rgba(255,255,255,.96);backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);box-shadow:0 20px 50px rgba(24,24,27,.14),0 0 0 1px rgba(24,24,27,.07);animation:in .18s ease-out}" +
      "@keyframes in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}" +
      ".hd{display:flex;align-items:start;justify-content:space-between;gap:12px}.hd b{font-size:15px;display:block}.sub{color:#71717A;font-size:11.5px;margin:3px 0 14px}" +
      ".x{all:unset;cursor:pointer;width:28px;height:28px;flex:none;display:grid;place-items:center;border-radius:50%;opacity:.7}.x:hover{opacity:1;background:#F1F1F3}" +
      ".grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
      ".opt{all:unset;cursor:pointer;position:relative;display:grid;gap:7px;padding:8px 8px 9px;border-radius:12px;background:#F7F7F8;border:1.5px solid #ECECEF;transition:background .15s,border-color .15s}" +
      ".opt:hover{background:#F1F1F3;border-color:#DCDCE0}.opt[aria-pressed=true]{border-color:#3F3F46;background:#fff;box-shadow:0 4px 12px rgba(24,24,27,.08)}" +
      ".opt:focus-visible,.x:focus-visible{outline:2px solid #A1A1AA;outline-offset:2px}" +
      ".opt svg{display:block;width:100%;height:auto;border-radius:6px;background:#EDEDF0}" +
      ".cap{display:flex;align-items:center;gap:7px;font-size:11.5px;color:#52525B}.opt[aria-pressed=true] .cap{color:#18181B;font-weight:600}" +
      ".lt{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:5px;background:#E4E4E7;color:#3F3F46;font-size:10.5px;font-weight:700}.opt[aria-pressed=true] .lt{background:#3F3F46;color:#fff}" +
      ".o{fill:#fff;stroke:#A1A1AA;stroke-width:1}.m{fill:#C8C8CE}.s{fill:#DCDCE1}.t{fill:#71717A}.b{fill:#A1A1AA}.opt[aria-pressed=true] .b{fill:#52525B}" +
      "</style><div class=\"card\" role=\"dialog\" aria-modal=\"false\"></div>";
    document.body.appendChild(panel);
    document.addEventListener("click", function (e) { if (openGroup && !e.composedPath().includes(panel)) closePanel(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openGroup) { var a = anchor; closePanel(); a && a.focus(); } });
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
  }
  function renderPanel() {
    var G = GROUPS[openGroup], cur = current(openGroup);
    var c = psh.querySelector(".card");
    c.setAttribute("aria-label", G.title + " options");
    c.innerHTML = '<div class="hd"><div><b>' + G.title + '</b><p class="sub">' + G.sub + '</p></div><button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="grid">' +
      G.options.map(function (o, i) { return '<button class="opt" data-k="' + o[0] + '" aria-pressed="' + (o[0] === cur) + '"><svg viewBox="0 0 120 72" aria-hidden="true">' + o[2] + '</svg><span class="cap"><span class="lt">' + LETTERS[i] + "</span>" + o[1] + "</span></button>"; }).join("") + "</div>";
    c.querySelector("[data-close]").onclick = function () { var a = anchor; closePanel(); a && a.focus(); };
    Array.prototype.forEach.call(c.querySelectorAll("[data-k]"), function (b) { b.onclick = function () { choose(openGroup, b.getAttribute("data-k")); }; });
  }
  function openPanel(group, host, btn) {
    if (!panel) buildPanel();
    if (openGroup === group && anchor === btn) { closePanel(); return; }
    openGroup = group; anchor = btn;
    renderPanel();
    panel.setAttribute("open", "");
    place();
    var first = psh.querySelector('.opt[aria-pressed="true"]') || psh.querySelector(".opt");
    first && first.focus({ preventScroll: true });
  }
  function closePanel() { openGroup = null; anchor = null; panel && panel.removeAttribute("open"); }
  function place() {
    if (!openGroup || !anchor) return;
    var a = anchor.getBoundingClientRect(), w = Math.min(344, innerWidth - 24), card = psh.querySelector(".card");
    if (!a.width && !a.height) { closePanel(); return; }   // its section was hidden (e.g. another hero chosen)
    var left = a.left + a.width / 2 < innerWidth / 2;   // a chip on the left half opens from its left edge
    var x = AR ? (left ? a.left : a.right - w) : (left ? a.left : a.right - w);
    x = Math.max(12, Math.min(x, innerWidth - w - 12));
    var h = card.offsetHeight || 320, y = a.bottom + 8;
    if (y + h > innerHeight - 12 && a.top - h - 8 > 12) y = a.top - h - 8;
    panel.style.transform = "translate(" + Math.round(x) + "px," + Math.round(Math.max(12, y)) + "px)";
  }

  function refresh() {
    bars.forEach(paintBar);
    if (openGroup) { renderPanel(); place(); }
  }

  function start() {
    root.setAttribute("data-cz", "on");
    scan();
    // Shelves, collections and the shop grid arrive after the catalogue: watch for them
    var t = null;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 120); }).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 120); }).observe(document.body, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
