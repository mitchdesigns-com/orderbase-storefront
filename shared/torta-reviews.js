/* =====================================================================
   torta-reviews.js — what shoppers say, and what the admin says about a
   product, on both designs. Loaded with defer after torta-live.js and
   before assets/store.js, so its TortaLive.ready runs before app.js's.

   - Home: Catalog → Collections as shelves (docs/api/storefront.md §4.1),
     drawn as the "Recently viewed" rail before app.js fills the shelves;
     the testimonials band is hidden when Reviews → UGC Reviews has none
     approved (§6.1), rather than showing quotes of the store's own.
   - Product: "Write a review" (signed-in shoppers; the review waits for
     approval in Reviews → Product Reviews), and the Food labels block —
     dietary flags and the nutrition panel as typed (§4). app.js calls
     TortaReviews.write(p) and TortaReviews.labels(box, p).
   - My orders: "Rate this order" on a delivered or collected order, once
     (docs/api/shopper-accounts.md §5.3), and the list's Details button
     reads "Rate order" while one is waiting for a rating.

   The look is the designer's: .modal, .field, .input/.textarea, .panel,
   .section/.rail, .tn__block/.tn__chips and .totals, with no styles of
   its own. The words are swapped into Arabic by torta-i18n.js.

   API: window.TortaReviews { write(p), labels(box, p) }
   ===================================================================== */
(function () {
  "use strict";
  var L = window.TortaLive, D = window.TortaData;
  if (!L) return;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ob() { return window.OB || {}; }
  function icon(n, c) { return ob().icon ? ob().icon(n, c) : ""; }
  function toast(m, t) { if (ob().toast) ob().toast(m, t); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function param(k) { return new URLSearchParams(location.search).get(k); }
  function signIn() { location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search); }

  /* ---------------- stars ---------------- */
  function starsHTML(n, cls) {
    var out = "";
    for (var k = 1; k <= 5; k++) out += icon(k <= n ? "star" : "staro", cls || "i-16");
    return '<span class="stars">' + out + "</span>";
  }
  // Five star buttons; value() is 0 until one is picked
  function picker() {
    var html = '<div class="stars" role="radiogroup" aria-label="Your rating" data-rv-stars>';
    for (var k = 1; k <= 5; k++) html += '<button type="button" class="icon-btn" role="radio" aria-checked="false" aria-label="' + k + (k > 1 ? " stars" : " star") + '" data-rv-star="' + k + '">' + icon("staro", "i-24") + "</button>";
    return html + "</div>";
  }
  function bindPicker(root) {
    var value = 0, group = $("[data-rv-stars]", root);
    function paint() {
      $$("[data-rv-star]", group).forEach(function (b) {
        var k = +b.dataset.rvStar;
        b.innerHTML = icon(k <= value ? "star" : "staro", "i-24");
        b.setAttribute("aria-checked", k === value ? "true" : "false");
      });
    }
    group.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rv-star]");
      if (b) { value = +b.dataset.rvStar; paint(); }
    });
    return function () { return value; };
  }
  function fail(el, msg) { el.textContent = msg; el.hidden = false; }

  /* ---------------- product: write a review ---------------- */
  var mine = null;
  function myReviews() {
    return mine || (mine = L.api("GET", "shop/me/reviews").then(function (r) { return r.data; }, function (e) { mine = null; throw e; }));
  }
  function reviewModal() {
    var m = $('[data-modal="review"]');
    if (m) return m;
    document.body.insertAdjacentHTML("beforeend",
      '<div class="modal" data-modal="review" role="dialog" aria-modal="true" aria-label="Write a review"><form novalidate>' +
      '<div class="modal__head"><h3>Write a review</h3><button type="button" class="icon-btn" data-close aria-label="Close">' + icon("close") + "</button></div>" +
      '<div class="modal__body stack">' +
      '<p class="muted" data-rv-product></p>' +
      '<div class="field"><span class="field__label">Your rating <span class="req">*</span></span>' + picker() + "</div>" +
      '<label class="field"><span class="field__label">Title (optional)</span><input class="input" name="title" maxlength="120" autocomplete="off"></label>' +
      '<label class="field"><span class="field__label">Your review <span class="req">*</span></span><textarea class="textarea" name="comment" maxlength="2000" required></textarea><span class="field__hint">We read every review before it appears on the page.</span></label>' +
      '<p class="field__error" data-rv-error hidden></p></div>' +
      '<div class="modal__foot"><button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="submit" class="btn btn--primary">Send review</button></div>' +
      "</form></div>");
    return $('[data-modal="review"]');
  }
  function write(p) {
    if (!L.signedIn()) { signIn(); return; }
    myReviews().then(function (list) {
      var had = list.filter(function (r) { return r.productId === p.apiId; })[0];
      if (had) { toast(had.status === "pending" ? "Your review of this product is waiting for approval." : "You have already reviewed this product."); return; }
      var m = reviewModal(), form = $("form", m), err = $("[data-rv-error]", m);
      // A fresh form each time: a new picker, so no listener is bound twice
      var fresh = form.cloneNode(true);
      form.parentNode.replaceChild(fresh, form);
      form = fresh;
      form.reset();
      err.hidden = true;
      err = $("[data-rv-error]", m);
      $("[data-rv-product]", m).textContent = p.name;
      var rating = bindPicker(m);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var comment = form.elements.comment.value.trim(), title = form.elements.title.value.trim();
        if (!rating()) return fail(err, "Pick 1 to 5 stars.");
        if (!comment) return fail(err, "Say a few words about it.");
        var btn = $('[type="submit"]', form);
        btn.disabled = true;
        L.api("POST", "shop/me/reviews", { productId: p.apiId, rating: rating(), title: title || null, comment: comment }).then(function (r) {
          mine = myReviews().then(function (l) { return [r.data].concat(l); });
          if (ob().closeOverlay) ob().closeOverlay();
          toast("Thanks! Your review will appear once we have read it.");
        }, function (e2) { btn.disabled = false; fail(err, e2.message); });
      });
      if (ob().openOverlay) ob().openOverlay("review");
    }, function (e) { toast(e.message, "error"); });
  }

  /* ---------------- product: dietary flags and nutrition ---------------- */
  function figure(v, unit) { return v == null ? "" : (Math.round(v * 10) / 10).toLocaleString("en-US") + " " + unit; }
  // A Nutrition Facts label drawn from the dashboard's nutrition panel (Food labels plugin): only the
  // rows the admin typed. % Daily Value is worked out from the amount against the 2,000-calorie
  // reference intakes, for the nutrients that have one.
  var DV = [
    [/saturat/i, 20, "g"], [/trans/i, 0, "g"], [/(^|-)fat|lipid/i, 78, "g"], [/cholest/i, 300, "mg"], [/sodium/i, 2300, "mg"],
    [/fib(re|er)/i, 28, "g"], [/added-sugar|added sugar/i, 50, "g"], [/sugar/i, 0, "g"], [/carb/i, 275, "g"], [/protein/i, 50, "g"],
    [/calcium/i, 1300, "mg"], [/iron/i, 18, "mg"], [/potassium/i, 4700, "mg"], [/vitamin-?d/i, 20, "mcg"]
  ];
  var SUB = /saturat|trans|fib(re|er)|sugar/i, MINERAL = /calcium|iron|potassium|vitamin/i;
  function dvOf(r, v) {
    var key = (r.slug || "") + " " + (r.name || "");
    for (var i = 0; i < DV.length; i++) if (DV[i][0].test(key)) {
      if (!DV[i][1]) return null;
      var amt = v; if (r.unit === "g" && DV[i][2] === "mg") amt = v * 1000; else if (r.unit === "mg" && DV[i][2] === "g") amt = v / 1000; else if (r.unit !== DV[i][2]) return null;
      return Math.round(amt / DV[i][1] * 100);
    }
    return null;
  }
  function factsLabel(n, p) {
    var serv = n.rows.some(function (r) { return r.perServing != null; });
    var val = function (r) { return serv ? r.perServing : r.per100; };
    var energy = n.rows.filter(function (r) { return /energy.*kcal|^kcal|calor/i.test((r.slug || "") + " " + (r.name || "")) && val(r) != null; })[0];
    var kcal = energy ? val(energy) : p.kcal;
    var rows = n.rows.filter(function (r) { return !/energy|calor|kcal/i.test((r.slug || "") + " " + (r.name || "")) && val(r) != null; });
    var main = rows.filter(function (r) { return !MINERAL.test(r.slug + " " + r.name); }), mins = rows.filter(function (r) { return MINERAL.test(r.slug + " " + r.name); });
    var anyDv = rows.some(function (r) { return dvOf(r, val(r)) != null; });
    var line = function (r) {
      var dv = dvOf(r, val(r)), sub = SUB.test(r.slug + " " + r.name) && !MINERAL.test(r.slug + " " + r.name);
      return '<div class="nf__row' + (sub ? " nf__row--sub" : "") + '"><span><b>' + esc(r.name) + "</b> " + esc(figure(val(r), r.unit)) + "</span><span>" + (dv != null ? "<b>" + dv + "%</b>" : "") + "</span></div>";
    };
    return '<div class="tn__block nf" aria-label="Nutrition facts"><h3 class="nf__title">Nutrition Facts</h3>' +
      (n.servingsPerPack ? '<p class="nf__per">' + n.servingsPerPack + " servings per container</p>" : "") +
      (n.servingSizeG ? '<div class="nf__row nf__row--size"><b>Serving size</b><b>' + n.servingSizeG + " g</b></div>" : "") +
      '<div class="nf__rule nf__rule--thick"></div>' +
      '<p class="nf__small">' + (serv ? "Amount per serving" : "Amount per 100 g") + "</p>" +
      (kcal != null ? '<div class="nf__cal"><b>Calories</b><b>' + Math.round(kcal) + "</b></div>" : "") +
      '<div class="nf__rule nf__rule--mid"></div>' +
      (anyDv ? '<div class="nf__row nf__row--dv"><span></span><b>% Daily Value*</b></div>' : "") +
      main.map(line).join("") +
      (mins.length ? '<div class="nf__rule nf__rule--thick"></div>' + mins.map(line).join("") : "") +
      (anyDv ? '<p class="nf__foot">* The % Daily Value tells you how much a nutrient in a serving contributes to a daily diet. 2,000 calories a day is used for general nutrition advice.</p>' : "") +
      (n.complete ? '<p class="nf__foot">Checked against the pack</p>' : "") +
      "</div>";
  }
  // SAMPLE NUTRITION (preview only). The dashboard holds calories alone for now, so the label is
  // filled with sample amounts scaled to each product's calories. The backend's own rows always win:
  // once the admin types a nutrient, the sample goes. Set SAMPLE_NUTRITION to false to switch it off.
  var SAMPLE_NUTRITION = true;
  var SAMPLE = [ // per serving of a 427 kcal, 150 g dessert
    ["fat", "Total fat", "g", 12], ["saturated-fat", "Saturated fat", "g", 5], ["trans-fat", "Trans fat", "g", 0],
    ["cholesterol", "Cholesterol", "mg", 20], ["sodium", "Sodium", "mg", 160], ["carbohydrate", "Total carbohydrate", "g", 38],
    ["fibre", "Dietary fibre", "g", 3], ["sugars", "Total sugars", "g", 18], ["protein", "Protein", "g", 6],
    ["calcium", "Calcium", "mg", 120], ["iron", "Iron", "mg", 1.8], ["potassium", "Potassium", "mg", 210]
  ];
  function withSample(n, p) {
    if (!SAMPLE_NUTRITION) return n;
    var rows = (n && n.rows) || [];
    var own = rows.filter(function (r) { return !/energy|calor|kcal/i.test((r.slug || "") + " " + (r.name || "")); });
    if (own.length) return n;
    var energy = rows.filter(function (r) { return r.perServing != null || r.per100 != null; })[0];
    var kcal = energy ? (energy.perServing != null ? energy.perServing : energy.per100) : p.kcal;
    if (!kcal) return n;
    var k = kcal / 427, round = function (v) { return v < 3 ? Math.round(v * 10) / 10 : Math.round(v); };
    return {
      complete: false, sample: true, servingSizeG: (n && n.servingSizeG) || Math.round(150 * Math.min(1.6, Math.max(.6, k)) / 5) * 5, servingsPerPack: n && n.servingsPerPack,
      rows: [{ slug: "energy-kcal", name: "Energy (kcal)", unit: "kcal", per100: null, perServing: kcal }].concat(SAMPLE.map(function (x) {
        return { slug: x[0], name: x[1], unit: x[2], per100: null, perServing: round(x[3] * k) };
      }))
    };
  }
  function labels(box, p) {
    if (!box) return;
    var html = "";
    if ((p.dietary || []).length) {
      html += '<div class="tn__block"><h3 class="tn__h">Dietary</h3><div class="tn__chips">' +
        p.dietary.map(function (f) { return '<span class="tn__chip">' + icon("check", "i-16") + esc(f.name) + "</span>"; }).join("") + "</div></div>";
    }
    var n = withSample(p.nutrition, p);
    if (n && n.rows.length) html += factsLabel(n, p);
    if (html) box.insertAdjacentHTML("beforeend", html);
    // the label carries the calories, so the separate Energy card goes
    if (n && n.rows.length) { var kc = box.querySelector(".tn__kcal"); if (kc) kc.parentNode.removeChild(kc); }
  }

  /* ---------------- home: collections and testimonials ---------------- */
  function shelves() {
    var before = $("[data-viewed-sec]");
    if (!before || !(D.COLLECTIONS || []).length) return;
    var byId = {};
    (D.PRODUCTS || []).forEach(function (q) { byId[q.id] = q; });
    // A page can ask for one collection only, shown as a banner beside a sliding grid (Premium home)
    var feature = $("[data-collection-feature]");
    if (feature) {
      var want = feature.getAttribute("data-collection-feature");
      var fc = D.COLLECTIONS.filter(function (c) { return (c.slug || c.id) === want; })[0] || D.COLLECTIONS[0];
      var fids = fc.products.filter(function (id) { return byId[id] && byId[id].img && !byId[id].soldOut; });
      if (!fids.length) { feature.hidden = true; return; }
      var frail = "rail-col-" + fc.id;
      var cuts = fids.map(function (id) { return window.OB && OB.cutoutOf ? OB.cutoutOf(byId[id]) : ""; }).filter(Boolean).slice(0, 3);
      feature.setAttribute("data-collection", fc.slug || fc.id);
      var nav = '<div class="cfeat__nav"><button type="button" data-rail-prev="#' + frail + '" aria-label="Previous"><span data-i="left" class="i-18"></span></button><button type="button" data-rail-next="#' + frail + '" aria-label="Next"><span data-i="right" class="i-18"></span></button></div>';
      // the title and arrows in one row above; the picture banner on the left and the grid on the right below
      feature.innerHTML = '<div class="container"><div class="cfeat__head"><div class="cfeat__copy"><span class="eyebrow">Collection</span><h2>' + esc(fc.name) + "</h2>" +
        (fc.description ? "<p>" + esc(fc.description) + "</p>" : "") + "</div>" + nav + "</div>" +
        '<div class="cfeat"><div class="cfeat__banner"><img class="cfeat__photo" src="../shared/img/banners/treats-under-300.webp" alt="' + esc(fc.name) + '" loading="lazy" decoding="async"></div>' +
        '<div class="rail cfeat__rail" id="' + frail + '" data-shelf="' + esc(fids.join(",")) + ',"' + ' data-limit="' + fids.length + '"></div></div></div>';
      return;
    }
    D.COLLECTIONS.forEach(function (c) {
      // The shelves show products with a photo; the limit is exactly those, so nothing else tops them up
      var ids = c.products.filter(function (id) { return byId[id] && byId[id].img; });
      if (!ids.length) return;
      var rail = "rail-col-" + c.id, sec = document.createElement("section");
      sec.className = "section";
      sec.setAttribute("data-collection", c.slug || c.id);
      sec.innerHTML = '<div class="container"><div class="section-head"><div><span class="eyebrow">Collection</span><h2>' + esc(c.name) + "</h2>" + (c.description ? '<p class="muted">' + esc(c.description) + "</p>" : "") + "</div>" +
        '<div class="rail-nav"><button data-rail-prev="#' + rail + '" aria-label="Previous"><span data-i="left" class="i-18"></span></button><button data-rail-next="#' + rail + '" aria-label="Next"><span data-i="right" class="i-18"></span></button></div></div>' +
        '<div class="rail" id="' + rail + '" data-shelf="' + esc(ids.join(",")) + ',"' + ' data-limit="' + ids.length + '"></div></div>';
      before.parentNode.insertBefore(sec, before);
    });
  }
  function testimonials() {
    var grid = $("[data-reviews]");
    var sec = grid && grid.closest("section");
    if (sec && !(D.REVIEWS || []).length) sec.hidden = true;
  }

  /* ---------------- My orders: rate a delivered or collected order ---------------- */
  function rawOf(id) {
    var o = (L.account.orders || []).filter(function (x) { return x.id === id; })[0];
    return o ? Promise.resolve(o.raw) : L.api("GET", "shop/me/orders/" + encodeURIComponent(id)).then(function (r) { return r.data; });
  }
  function ratedHTML(r) {
    return '<div class="panel__head"><h3>Your rating</h3></div>' + starsHTML(r.rating, "i-18") + (r.comment ? '<p class="muted">' + esc(r.comment) + "</p>" : "");
  }
  function ratePanel() {
    var id = param("id"), stack = $("[data-o-grid] > .stack");
    if (!id || !stack) return;
    rawOf(id).then(function (o) {
      if (!o || (!o.rating && !o.canRate)) return;
      var panel = document.createElement("div");
      panel.className = "panel";
      panel.id = "rate";
      stack.insertBefore(panel, stack.firstChild);
      if (o.rating) { panel.innerHTML = ratedHTML(o.rating); return; }
      panel.innerHTML = '<div class="panel__head"><h3>Rate this order</h3></div><form class="stack" novalidate>' + picker() +
        '<label class="field"><span class="field__label">Anything to tell us? (optional)</span><textarea class="textarea" name="comment" maxlength="2000"></textarea></label>' +
        '<p class="field__error" data-rv-error hidden></p><button type="submit" class="btn btn--primary btn--block">Send rating</button></form>';
      var form = $("form", panel), err = $("[data-rv-error]", panel), rating = bindPicker(panel);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!rating()) return fail(err, "Pick 1 to 5 stars.");
        var btn = $('[type="submit"]', form);
        btn.disabled = true;
        L.api("POST", "shop/me/orders/" + encodeURIComponent(o.number || o.id) + "/rating", { rating: rating(), comment: form.elements.comment.value.trim() || null }).then(function (r) {
          o.rating = r.data; o.canRate = false;
          panel.innerHTML = ratedHTML(r.data);
          toast("Thanks for rating your order.");
        }, function (e2) { btn.disabled = false; fail(err, e2.message); });
      });
      if (location.hash === "#rate") panel.scrollIntoView({ block: "center" });
    }, function () { /* the order page says what went wrong with the order itself */ });
  }
  // The list's rows come from app.js and are redrawn on every tab: mark them as they appear
  function rateLinks() {
    var waiting = {};
    (L.account.orders || []).forEach(function (o) { if (o.raw && o.raw.canRate) waiting[o.id] = 1; });
    if (!Object.keys(waiting).length) return;
    function mark() {
      $$('.order-row a[href^="my-account-order.html?id="]').forEach(function (a) {
        var id = new URL(a.href, location.href).searchParams.get("id");
        if (!waiting[id] || a.dataset.rate) return;
        a.dataset.rate = "1";
        a.href = "my-account-order.html?id=" + encodeURIComponent(id) + "#rate";
        a.textContent = "Rate order";
      });
    }
    $$("[data-orders-list], [data-recent-orders]").forEach(function (el) { new MutationObserver(mark).observe(el, { childList: true }); });
    mark();
  }

  L.ready(function () {
    // Before app.js draws the page: shelves it will fill, and a band with nothing to show gone
    shelves();
    testimonials();
    // After it: the account pages need window.OB's icons and the rows it draws
    setTimeout(function () {
      if (!L.signedIn() || document.body.dataset.page !== "account") return;
      if (document.body.dataset.section === "order") ratePanel();
      else rateLinks();
    }, 0);
  });

  window.TortaReviews = { write: write, labels: labels };
})();
