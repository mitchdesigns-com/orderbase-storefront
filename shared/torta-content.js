/* =====================================================================
   torta-content.js — site content and settings from the admin, both designs
   Loaded with defer on every page, after assets/app.js.

   - Newsletter: the footer's sign-up form ([data-newsletter-form]) lands in
     the admin's Inbox → Subscriptions (POST forms/subscribe, docs/api/
     storefront.md §9). Signing up twice is fine: the shopper is told they
     already are.
   - FAQ page: faqs.html's [data-faq-live] is drawn from the Knowledge Base
     (GET public/aeo/faq/topics, docs/api/aeo.md §3), one heading per topic,
     in the designer's .acc accordions, with the same answers as FAQPage
     structured data. What the admin has not published is not on the page.
   - Country: when the admin sells in more than one country
     (GET public/countries, docs/api/storefront.md §11), a link to each other
     country sits beside the language link, styled like it. Choosing one
     empties the basket and signs out: the catalogue, prices, currency and
     accounts belong to a country. The choice rides on every API call
     (torta-live.js, X-Store-Country). With one country nothing is shown.

   Uses window.TortaUI (assets/app.js) for the toast and the icons.
   ===================================================================== */
(function () {
  "use strict";
  var LIVE = window.TortaLive;
  if (!LIVE) return;
  var COUNTRY = "ob-torta-country";
  // The basket and the session: what belongs to one country (assets/app.js Store, torta-live.js)
  var COUNTRY_BOUND = ["cart", "bundles", "cakes", "giftcards", "builds", "cart-ref", "token"];

  function ui() { return window.TortaUI || { toast: function () {}, hydrateIcons: function () {} }; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ar() { return window.TortaI18n && TortaI18n.lang === "ar"; }

  /* ---------------- newsletter ---------------- */
  document.addEventListener("submit", function (e) {
    var form = e.target.closest && e.target.closest("[data-newsletter-form]");
    if (!form) return;
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var input = form.querySelector('input[type="email"]'), btn = form.querySelector("button");
    if (btn) btn.disabled = true;
    LIVE.api("POST", "forms/subscribe", { email: input.value.trim(), lang: ar() ? "ar" : "en" }).then(function (r) {
      if (btn) btn.disabled = false;
      form.reset();
      ui().toast(r && r.data && r.data.alreadySubscribed ? "You’re already subscribed — thank you!" : "Thanks — you are subscribed!");
    }, function (err) {
      if (btn) btn.disabled = false;
      ui().toast(esc(err.message), "error");
    });
  });

  /* ---------------- FAQ page ---------------- */
  function faqPage(box) {
    box.innerHTML = '<div class="empty" role="status"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">Loading…</p></div>';
    LIVE.get("public/aeo/faq/topics").then(function (r) {
      var topics = (r.data || []).filter(function (t) { return t.questions && t.questions.length; });
      if (!topics.length) {
        box.innerHTML = '<div class="empty"><p class="muted">No questions answered here yet.</p><a class="btn btn--primary" href="contact.html">Contact us</a></div>';
        return;
      }
      box.innerHTML = topics.map(function (t) {
        return '<h2 style="font-size:20px;margin:32px 0 14px">' + esc(t.name || "More questions") + "</h2>" +
          t.questions.map(function (q) {
            return '<details class="acc"><summary>' + esc(q.question) + '<span data-i="plus" class="i-18"></span></summary><p>' + esc(q.answer) + "</p></details>";
          }).join("");
      }).join("");
      ui().hydrateIcons(box);
      if (r.structuredData) {
        var ld = document.createElement("script");
        ld.type = "application/ld+json";
        ld.textContent = JSON.stringify(r.structuredData).replace(/</g, "\\u003c");
        document.head.appendChild(ld);
      }
    }, function (err) {
      box.innerHTML = '<div class="empty" role="alert"><p class="muted">' + esc(err.message) + '</p><button type="button" class="btn btn--ghost" data-faq-retry>Try again</button></div>';
      box.querySelector("[data-faq-retry]").addEventListener("click", function () { faqPage(box); });
    });
  }

  /* ---------------- a product page's store-wide questions ---------------- */
  // The published Knowledge Base topics, one question from each in turn, after the product's own
  // (assets/store-media.js). With nothing published and none of its own, the section is left out.
  var PRODUCT_FAQS = 6;
  function productFaq(list) {
    var draw = function (qs) {
      list.insertAdjacentHTML("beforeend", qs.map(function (q) {
        return '<details class="acc"><summary>' + esc(q.question) + '<span data-i="plus" class="i-18"></span></summary><p>' + esc(q.answer) + "</p></details>";
      }).join(""));
      ui().hydrateIcons(list);
      var none = !list.querySelector("details"), sec = list.closest("section.pfaq"), panel = list.closest("[data-ptab-panel]");
      if (none && sec) sec.hidden = true;
      if (none && panel) list.innerHTML = '<p class="muted">No questions answered here yet.</p>';
    };
    LIVE.get("public/aeo/faq/topics").then(function (r) {
      var topics = (r.data || []).map(function (t) { return (t.questions || []).slice(); }), qs = [];
      while (qs.length < PRODUCT_FAQS && topics.some(function (t) { return t.length; }))
        topics.forEach(function (t) { if (t.length && qs.length < PRODUCT_FAQS) qs.push(t.shift()); });
      draw(qs);
    }, function () { draw([]); });
  }

  /* ---------------- country ---------------- */
  function chooseCountry(code, isDefault) {
    try {
      COUNTRY_BOUND.forEach(function (k) { localStorage.removeItem("ob-torta-" + k); });
      if (isDefault) localStorage.removeItem(COUNTRY); else localStorage.setItem(COUNTRY, code);
    } catch (e) {}
    location.reload();
  }
  function countrySwitch() {
    LIVE.get("public/countries").then(function (r) {
      var list = r.data || [];
      if (list.length < 2) return;
      var mine = LIVE.country() || (list.filter(function (c) { return c.isDefault; })[0] || list[0]).code;
      var others = list.filter(function (c) { return c.code !== mine; });
      document.querySelectorAll(".lang-link[data-lang-switch], .msheet__lang[data-lang-switch]").forEach(function (lang) {
        others.forEach(function (c) {
          var a = document.createElement("a");
          a.className = lang.className.split(" ")[0];
          a.href = "#";
          a.setAttribute("data-country-switch", c.code);
          a.setAttribute("aria-label", "Shop in " + c.name + " (" + c.currency + ")");
          a.textContent = c.name;
          a.addEventListener("click", function (e) { e.preventDefault(); chooseCountry(c.code, c.isDefault); });
          lang.parentNode.insertBefore(a, lang.nextSibling);
        });
      });
    }, function () { /* no list: the store stays in its own country */ });
  }

  LIVE.ready(function () {
    var box = document.querySelector("[data-faq-live]");
    if (box) faqPage(box);
    var asked = document.querySelector("#faq .pfaq__list");
    if (asked) productFaq(asked);
    countrySwitch();
  });
})();
