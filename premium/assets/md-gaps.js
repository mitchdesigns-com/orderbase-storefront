/* =====================================================================
   MD · backend gaps (Mitch Designs team only)
   A small "MD" button asks for the team password, then pins a note on every section of the
   Premium design that shows something the dashboard / API does not hold yet: what is missing
   and what the backend needs to add. Shoppers never see the notes.

   The password is checked against its SHA-256 hash, so it is not written in this file. This is
   a light gate for a preview, not security: anyone who reads the code can still see the notes.
   Unlocking lasts for the browser tab (sessionStorage).
   ===================================================================== */
(function () {
  "use strict";
  var HASH = "65c4dad71d85e19853e762dade23897b5467d7be8a809fa1aae437c351febac3";
  var KEY = "md-gaps";

  // page → [selector, title, what the page shows today, what the backend needs]
  var GAPS = {
    index: [
      [".st-hero", "Hero copy and featured product",
        "The headline, the lead line (with the “at your door in 90 minutes” promise), the button and the jar in the middle are written in the theme.",
        "Home banners (hero_slider) only hold a title, image, mobile image and link. Add a subtitle, a button label and a featured product (its cut-out) per banner, plus the delivery-time promise in store settings."],
      [".st-jars", "Featured jars",
        "The section title, its line and the three jars shown (Pistachio Kunafa in the middle) are chosen in the theme.",
        "Let the admin assign a collection to this section, with a title and a short line."],
      [".st-counter", "Category colours and pictures",
        "Each category card has a colour and a product photo chosen in the theme.",
        "Categories need an accent colour and a cut-out picture. Today the API's category image is often empty."],
      [".st-gift", "Gift band",
        "The photo, title, text and button are written in the theme.",
        "Add a banner spot for this band (image, title, text, button and link)."],
      ["[data-tabs]", "Best sellers and New in",
        "“Best sellers” is worked out from review counts and ratings, and “New in” from the New badge, because the API has neither.",
        "Products need a sales rank (or units sold) for Best sellers and a date added for New in. Or let the admin pick a collection for each tab."],
      ["[data-build-band]", "Build your own band",
        "The cake tile's title (“Design your cake, step by step.”), its button and its photo (the Cakes category image) are written in the theme.",
        "The cake builder settings need a cover image, a short intro and a button label, as the box builders already have."],
      ["[data-collection-feature]", "Featured collection banner",
        "The tall photo is a file in the theme, and the HTML fixes which collection this section shows (Treats under EGP 300).",
        "Collections only hold a name, a description and a cover product. Add a banner image (portrait, with a mobile version) per collection, and let the admin pick which collection the home page features."],
      ["[data-story]", "Our story",
        "The story text, photos, badges and numbers are written in the theme, including “since 2012” and “five branches” (the API lists 23).",
        "Move the story to Strapi (title, text, photo and badges per chapter), and take the numbers from the backend: branch and product counts."]
    ],
    product: [
      [".gallery", "Flavour colour",
        "The soft colour behind the photo, the stage and the buy area comes from a colour set per product in the theme.",
        "Products need an accent colour field (or one per category the product can inherit)."],
      [".pdp-flash__stock", "Flash sale stock bar",
        "“68% claimed · only a few left” is fixed text.",
        "The flash sale needs units allocated and units sold per product. The flash-sale endpoint returns no data today."],
      [".pfeat", "Pickup and delivery promises",
        "“Ready in 30 minutes” and “a 2-hour slot” are fixed text.",
        "Add the pickup preparation time (per branch or store) and the delivery slot length to the store settings."],
      [".tp-b-layers", "Ingredients",
        "The ingredient list comes from the theme's product file, with Arabic added in the theme.",
        "Products need an ordered ingredients field in English and Arabic."],
      [".tp-b-alg .tn__note", "Kitchen note",
        "“Made in a kitchen that also handles nuts, milk, eggs, soy and wheat” is fixed text.",
        "Add a “may contain” note per store, or per product next to its allergens."],
      [".tp-b-nf", "Nutrition facts",
        "Only calories come from the backend. Every other row is SAMPLE data scaled to the calories.",
        "Fill the nutrition panel per product: serving size, servings per pack, fat, saturated and trans fat, cholesterol, sodium, carbohydrate, fibre, sugars, protein, calcium, iron and potassium."]
    ],
    "build-cake": [
      ["[data-mk-3d]", "3D cake: colours and models",
        "The 3D colours of each flavour, the look of nuts and fruits, and the 3D decorations are drawn by the theme. Shapes have no picture and cake types have no subtitle.",
        "Cake options need: a colour for each flavour (sponge and cream), a colour and a small picture for each nut and fruit, a 3D look (or a top-view picture) for each decoration theme, a picture for each shape, and a subtitle for each type."]
    ],
    about: [
      [".tp-about", "About page content",
        "The chapters, their text and the product spinning beside each chapter are written in the theme.",
        "Corporate pages come from Strapi: the About page needs its chapters there (title, text, photo, badges) and a featured product per chapter."]
    ]
  };

  var m = /([a-z-]+)\.html/.exec(location.pathname), page = m ? m[1] : "index";
  var list = GAPS[page] || [];

  var css = document.createElement("style");
  css.textContent =
    ".mdg-btn{position:fixed;left:16px;bottom:68px;z-index:2147483000;width:44px;height:44px;border:0;border-radius:50%;background:#18181B;color:#fff;font:800 13px/1 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 8px 22px rgba(24,24,27,.28)}" +
    ".mdg-btn.is-on{background:#E11D48}.mdg-btn:focus-visible{outline:2px solid #E11D48;outline-offset:3px}" +
    ".mdg-btn b{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#fff;color:#E11D48;font-size:10.5px;line-height:18px;box-shadow:0 0 0 1px #FECDD3}" +
    ".mdg-pop{position:fixed;left:16px;bottom:122px;z-index:2147483001;width:min(300px,calc(100vw - 32px));padding:16px;border-radius:16px;background:#fff;color:#18181B;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 18px 44px rgba(24,24,27,.22),0 0 0 1px rgba(24,24,27,.08)}" +
    ".mdg-pop h4{margin:0 0 4px;font-size:15px}.mdg-pop p{margin:0 0 10px;color:#52525B;font-size:13px}" +
    ".mdg-pop form{display:flex;gap:8px}.mdg-pop input{flex:1;min-width:0;height:38px;padding:0 10px;border:1px solid #D4D4D8;border-radius:10px;font:inherit}" +
    ".mdg-pop button{height:38px;padding:0 14px;border:0;border-radius:10px;background:#18181B;color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer}" +
    ".mdg-pop .mdg-err{margin:8px 0 0;color:#E11D48;font-size:12.5px}" +
    ".mdg-pin{position:absolute;z-index:2147482000;display:grid;place-items:center;width:28px;height:28px;border:2px solid #fff;border-radius:50%;background:#E11D48;color:#fff;font:800 12px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(225,29,72,.45);animation:mdgPulse 2s ease-out infinite}" +
    "@keyframes mdgPulse{0%{box-shadow:0 0 0 0 rgba(225,29,72,.5)}70%{box-shadow:0 0 0 10px rgba(225,29,72,0)}100%{box-shadow:0 0 0 0 rgba(225,29,72,0)}}" +
    "@media (prefers-reduced-motion:reduce){.mdg-pin{animation:none}}" +
    ".mdg-out{outline:2px dashed rgba(225,29,72,.55);outline-offset:4px;border-radius:inherit}" +
    ".mdg-tip{position:absolute;z-index:2147482001;width:min(320px,calc(100vw - 24px));padding:14px 16px;border-radius:14px;background:#18181B;color:#fff;font:13px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;text-align:left;direction:ltr;box-shadow:0 18px 40px rgba(0,0,0,.3)}" +
    ".mdg-tip h5{margin:0 0 6px;font-size:14px;color:#fff}.mdg-tip p{margin:0 0 8px;color:#D4D4D8}.mdg-tip p:last-child{margin:0}" +
    ".mdg-tip .mdg-k{display:block;margin-bottom:2px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#FDA4AF}";
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "mdg-btn"; btn.setAttribute("data-no-i18n", "");
  btn.setAttribute("aria-label", "Mitch Designs: backend gaps"); btn.textContent = "MD";
  document.body.appendChild(btn);

  var on = false, pins = [], tip = null, pop = null;

  function unlocked() { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function sha(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function ask() {
    if (pop) { closePop(); return; }
    pop = document.createElement("div");
    pop.className = "mdg-pop"; pop.setAttribute("data-no-i18n", ""); pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Team password");
    pop.innerHTML = "<h4>Mitch Designs team</h4><p>Enter the team password to see what the backend is missing on this design.</p>" +
      '<form><input type="password" autocomplete="off" aria-label="Password"><button type="submit">Show</button></form><p class="mdg-err" hidden>That password isn’t right.</p>';
    document.body.appendChild(pop);
    var input = pop.querySelector("input"), err = pop.querySelector(".mdg-err");
    setTimeout(function () { input.focus(); }, 20);
    pop.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      sha(input.value).then(function (h) {
        if (h !== HASH) { err.hidden = false; input.select(); return; }
        try { sessionStorage.setItem(KEY, "1"); } catch (x) {}
        closePop(); show(true);
      });
    });
  }

  function targets() {
    return list.map(function (g) {
      var el = Array.prototype.filter.call(document.querySelectorAll(g[0]), function (x) { return x.offsetParent !== null || x.getClientRects().length; })[0];
      return el ? { el: el, g: g } : null;
    }).filter(Boolean);
  }
  function place() {
    var rtl = document.documentElement.dir === "rtl";
    pins.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      var x = rtl ? r.right - 18 : r.left - 10, w = document.documentElement.clientWidth;
      p.pin.style.top = (Math.max(r.top, 0 - scrollY) + scrollY - 10 + (r.top + scrollY < 20 ? 20 : 0)) + "px";
      p.pin.style.left = (Math.max(8, Math.min(x, w - 36)) + scrollX) + "px";
    });
    if (tip && tip._pin) at(tip, tip._pin);
  }
  function at(t, pin) {
    var r = pin.getBoundingClientRect(), w = t.offsetWidth;
    var left = Math.max(12, Math.min(r.left + scrollX, scrollX + document.documentElement.clientWidth - w - 12));
    t.style.left = left + "px"; t.style.top = (r.bottom + scrollY + 8) + "px";
  }
  function openTip(p) {
    closeTip();
    tip = document.createElement("div");
    tip.className = "mdg-tip"; tip.setAttribute("data-no-i18n", ""); tip.setAttribute("role", "tooltip");
    tip.innerHTML = "<h5>" + p.g[1] + '</h5><p><span class="mdg-k">Shown today</span>' + p.g[2] + '</p><p><span class="mdg-k">Backend needs</span>' + p.g[3] + "</p>";
    tip._pin = p.pin; document.body.appendChild(tip); at(tip, p.pin);
  }
  function closeTip() { if (tip) { tip.remove(); tip = null; } }

  function show(v) {
    on = v; btn.classList.toggle("is-on", on);
    pins.forEach(function (p) { p.pin.remove(); p.el.classList.remove("mdg-out"); }); pins = []; closeTip();
    btn.innerHTML = "MD" + (on ? "<b>" + targets().length + "</b>" : "");
    if (!on) return;
    targets().forEach(function (t, i) {
      var pin = document.createElement("button");
      pin.type = "button"; pin.className = "mdg-pin"; pin.setAttribute("data-no-i18n", "");
      pin.setAttribute("aria-label", "Gap " + (i + 1) + ": " + t.g[1]); pin.textContent = i + 1;
      document.body.appendChild(pin);
      t.el.classList.add("mdg-out");
      var p = { pin: pin, el: t.el, g: t.g };
      pin.addEventListener("mouseenter", function () { openTip(p); });
      pin.addEventListener("focus", function () { openTip(p); });
      pin.addEventListener("click", function (e) { e.stopPropagation(); if (tip && tip._pin === pin) closeTip(); else openTip(p); });
      pins.push(p);
    });
    place();
  }

  btn.addEventListener("click", function () {
    if (!unlocked()) { ask(); return; }
    show(!on);
  });
  document.addEventListener("click", function (e) {
    if (pop && !pop.contains(e.target) && e.target !== btn) closePop();
    if (tip && !tip.contains(e.target) && !(e.target.classList && e.target.classList.contains("mdg-pin"))) closeTip();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closePop(); closeTip(); } });
  addEventListener("resize", place);
  addEventListener("scroll", place, { passive: true });
  // the page builds its sections after the data arrives: show again (and re-measure) once it settles
  if (unlocked()) setTimeout(function () { show(true); }, 1500);
  setInterval(function () { if (on && pins.length < targets().length) show(true); else if (on) place(); }, 2000);
})();
