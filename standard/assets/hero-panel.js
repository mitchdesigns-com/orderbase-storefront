/* =====================================================================
   hero-panel.js — Standard home: a small "Customize" panel to switch the hero
   between four layouts, the way the OrderBase generator's Theme step does.

   The choice is html[data-ly-hero] (styles.css shows the matching
   [data-hero-v] section) and is kept in this browser (localStorage
   "ob-torta-hero"); theme.js reads it before first paint so there is no flash.
   Lives in a shadow root so the store's styles and RTL never touch it.
   ===================================================================== */
(function () {
  "use strict";
  var KEY = "ob-torta-hero";
  var OPTIONS = [
    { key: "full", label: "Full width", art: '<rect x="2" y="2" width="116" height="68" rx="5" class="m"/><rect x="12" y="24" width="40" height="6" rx="2" class="t"/><rect x="12" y="35" width="28" height="4" rx="2" class="t"/><rect x="12" y="46" width="20" height="7" rx="3.5" class="b"/>' },
    { key: "peek", label: "Center + peek", art: '<rect x="2" y="10" width="10" height="52" rx="4" class="s"/><rect x="108" y="10" width="10" height="52" rx="4" class="s"/><rect x="16" y="4" width="88" height="64" rx="6" class="m"/><rect x="26" y="26" width="36" height="6" rx="2" class="t"/><rect x="26" y="37" width="24" height="4" rx="2" class="t"/><rect x="26" y="47" width="18" height="7" rx="3.5" class="b"/>' },
    { key: "split", label: "Banner + 2 side", art: '<rect x="2" y="2" width="76" height="68" rx="5" class="m"/><rect x="82" y="2" width="36" height="32" rx="5" class="s"/><rect x="82" y="38" width="36" height="32" rx="5" class="s"/><rect x="10" y="26" width="34" height="6" rx="2" class="t"/><rect x="10" y="37" width="22" height="4" rx="2" class="t"/><rect x="10" y="47" width="18" height="7" rx="3.5" class="b"/>' },
    { key: "stacked", label: "Full + 2 below", art: '<rect x="2" y="2" width="116" height="42" rx="5" class="m"/><rect x="2" y="48" width="56" height="22" rx="5" class="s"/><rect x="62" y="48" width="56" height="22" rx="5" class="s"/><rect x="12" y="14" width="40" height="6" rx="2" class="t"/><rect x="12" y="25" width="26" height="4" rx="2" class="t"/><rect x="12" y="33" width="18" height="6" rx="3" class="b"/>' }
  ];
  var root = document.documentElement;

  function current() { return root.getAttribute("data-ly-hero") || "split"; }
  function choose(key) {
    root.setAttribute("data-ly-hero", key);
    try { localStorage.setItem(KEY, key); } catch (e) {}
    // Sliders that were hidden measure themselves on resize (the peek track centres its slide)
    window.dispatchEvent(new Event("resize"));
    window.scrollTo({ top: 0, behavior: "smooth" });
    sync();
  }

  var host, sh;
  function sync() {
    if (!sh) return;
    var k = current();
    Array.prototype.forEach.call(sh.querySelectorAll("[data-k]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-k") === k ? "true" : "false"); });
  }
  function build() {
    if (window.self !== window.top) return;
    host = document.createElement("div");
    host.id = "torta-hero-panel";
    sh = host.attachShadow({ mode: "open" });
    sh.innerHTML = "<style>" +
      ":host{position:fixed;left:16px;bottom:66px;z-index:2147482999;font:500 13px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;color:#F6EADB}" +
      ".fab{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;padding:10px 16px 10px 12px;border-radius:999px;background:rgba(28,16,10,.86);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 30px rgba(0,0,0,.25);font-weight:600;font-size:12px;letter-spacing:.02em}" +
      ".fab:hover{background:rgba(28,16,10,.94)}.fab:focus-visible,.opt:focus-visible,.x:focus-visible{outline:2px solid #C9A36A;outline-offset:2px}" +
      ".fab svg{width:16px;height:16px}" +
      ".card{position:absolute;left:0;bottom:calc(100% + 10px);width:300px;padding:16px;border-radius:18px;background:rgba(28,16,10,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 20px 50px rgba(0,0,0,.35);opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .2s,transform .2s}" +
      ":host([open]) .card{opacity:1;transform:none;pointer-events:auto}" +
      ".hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}.hd b{font-size:14px}.sub{opacity:.6;font-size:11.5px;margin:0 0 12px}" +
      ".x{all:unset;cursor:pointer;width:26px;height:26px;display:grid;place-items:center;border-radius:50%;opacity:.7}.x:hover{opacity:1;background:rgba(255,255,255,.1)}" +
      ".grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
      ".opt{all:unset;cursor:pointer;display:grid;gap:7px;padding:8px;border-radius:12px;background:rgba(255,255,255,.06);border:1.5px solid transparent;transition:background .15s,border-color .15s}" +
      ".opt:hover{background:rgba(255,255,255,.1)}.opt[aria-pressed=true]{border-color:#F6EADB;background:rgba(246,234,219,.12)}" +
      ".opt svg{display:block;width:100%;height:auto}.opt span{font-size:11.5px;text-align:center;opacity:.85}.opt[aria-pressed=true] span{opacity:1;font-weight:600}" +
      ".m{fill:rgba(246,234,219,.32)}.s{fill:rgba(246,234,219,.16)}.t{fill:rgba(246,234,219,.85)}.b{fill:#E0195A}" +
      "@media (max-width:560px){:host{bottom:64px}.card{width:min(300px,calc(100vw - 32px))}}" +
      "</style>" +
      '<div class="card" role="dialog" aria-label="Hero section layout"><div class="hd"><b>Hero section</b><button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<p class="sub">Pick how the top of the home page looks.</p><div class="grid">' +
      OPTIONS.map(function (o) { return '<button class="opt" data-k="' + o.key + '" aria-pressed="false"><svg viewBox="0 0 120 72" aria-hidden="true">' + o.art + "</svg><span>" + o.label + "</span></button>"; }).join("") +
      "</div></div>" +
      '<button class="fab" data-toggle aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="10" rx="2"/><path d="M3 18h8M15 18h6"/></svg>Hero layout</button>';
    var toggle = sh.querySelector("[data-toggle]");
    function open(v) { v ? host.setAttribute("open", "") : host.removeAttribute("open"); toggle.setAttribute("aria-expanded", v ? "true" : "false"); }
    toggle.onclick = function () { open(!host.hasAttribute("open")); };
    sh.querySelector("[data-close]").onclick = function () { open(false); toggle.focus(); };
    Array.prototype.forEach.call(sh.querySelectorAll("[data-k]"), function (b) { b.onclick = function () { choose(b.getAttribute("data-k")); }; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && host.hasAttribute("open")) { open(false); toggle.focus(); } });
    document.addEventListener("click", function (e) { if (host.hasAttribute("open") && !e.composedPath().includes(host)) open(false); });
    sync();
    document.body.appendChild(host);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
