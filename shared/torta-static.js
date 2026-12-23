/* =====================================================================
   torta-static.js — the "Static" chip, both designs

   Whatever the page shows that has no field in the dashboard carries
   data-static, in the HTML or in the template that draws it. This file puts
   a small chip at the end of each one, so anyone looking at the store can
   tell fixed text from what the admin controls. Connecting an element to the
   dashboard means taking its data-static away; nothing here changes.
   ===================================================================== */
(function () {
  "use strict";
  var AR = document.documentElement.lang === "ar" || document.documentElement.dir === "rtl";
  var LABEL = AR ? "ثابت" : "Static", TITLE = AR ? "لا يوجد له حقل في لوحة التحكم" : "Not in the dashboard yet";

  var css = document.createElement("style");
  css.textContent = ".static-chip{display:inline-block;margin-inline-start:8px;padding:3px 8px;border-radius:999px;vertical-align:middle;" +
    "background:color-mix(in srgb,currentColor 12%,transparent);color:inherit;font:600 11px/1.3 var(--font-body,system-ui,sans-serif);" +
    "letter-spacing:0;text-transform:none;white-space:nowrap}" +
    "[dir=rtl] .static-chip{font-family:var(--font-ar,var(--font-body,system-ui,sans-serif))}";
  document.head.appendChild(css);

  function own(el) { return Array.prototype.some.call(el.children, function (c) { return c.classList.contains("static-chip"); }); }
  function mark() {
    document.querySelectorAll("[data-static]").forEach(function (el) {
      if (own(el)) return;
      var chip = document.createElement("span");
      chip.className = "static-chip"; chip.title = TITLE; chip.textContent = LABEL;
      chip.setAttribute("data-no-i18n", "");
      el.appendChild(chip);
    });
  }
  // The pages draw their sections after the shop's data arrives, and redraw some of them
  var due = 0;
  function soon() { if (!due) due = setTimeout(function () { due = 0; mark(); }, 120); }
  mark();
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
})();
