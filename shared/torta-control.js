/* =====================================================================
   Torta — OrderBase control layer
   One state object (design, features, store settings); both storefront designs read it
   and react live (localStorage `storage` events + BroadcastChannel).

   Load it first in <head>:
     <script src="../shared/torta-control.js" data-design="premium" data-page="product"></script>
   It then:
     • sets data-f-<feature>="on|off" on <html> and hides any [data-feat~="<feature>"] that is off
     • sends the visitor to the other design when the dashboard switches it
     • shows a small Standard | Premium switcher for sales demos (not inside the dashboard)
   API: window.TortaCtl  (get · set · setFeature · setProduct · reset · on · feature · products · config · urlFor · adminFeatures)

   On the live store the admin has the last word: torta-live.js passes what Setup → Payments and
   Settings → Plugins switched off to adminFeatures(), and feature() answers false for it whatever
   the demo switches say. That word is never saved here, so the next page asks the admin again.
   ===================================================================== */
(function () {
  "use strict";
  var KEY = "torta-ctl-v1";
  var me = document.currentScript;
  var BASE = me ? new URL("../", me.src).href : location.origin + "/";
  var DESIGN = me && me.getAttribute("data-design");
  var PAGE = me && me.getAttribute("data-page");

  /* ---------------- feature registry ---------------- */
  var FEATURES = [
    // Shopping
    { key: "search", group: "Shopping", label: "Product search", desc: "Search bar and instant results in the header.", where: ["Header"] },
    { key: "wishlist", group: "Shopping", label: "Wishlist", desc: "Heart products and keep a favourites list.", where: ["Cards", "Product", "Account"] },
    { key: "reviews", group: "Shopping", label: "Ratings & reviews", desc: "Star ratings on cards and customer reviews.", where: ["Cards", "Product", "Home"] },
    { key: "quickAdd", group: "Shopping", label: "Quick add to cart", desc: "Add straight from the product card.", where: ["Cards"] },
    { key: "badges", group: "Shopping", label: "Product badges", desc: "Best seller, New, Sale and Limited labels.", where: ["Cards", "Product"] },
    { key: "personalize", group: "Shopping", label: "Cake personalisation", desc: "Customers write a message we pipe on the cake.", where: ["Product"] },
    { key: "nutrition", group: "Shopping", label: "Ingredients & allergens", desc: "Layers, allergens and calories on the product page.", where: ["Product"] },
    { key: "related", group: "Shopping", label: "You may also like", desc: "Cross-sell row on product and cart.", where: ["Product", "Cart"] },
    // Marketing
    { key: "announcement", group: "Marketing", label: "Announcement bar", desc: "Top strip for offers and delivery news.", where: ["Every page"] },
    { key: "flashSale", group: "Marketing", label: "Flash sale", desc: "Countdown and a timed discount on one category.", where: ["Home", "Product", "Cards"] },
    { key: "freeShipBar", group: "Marketing", label: "Free-delivery progress", desc: "Shows how much is left to free delivery.", where: ["Cart", "Checkout"] },
    { key: "newsletter", group: "Marketing", label: "Newsletter signup", desc: "Email capture in the footer and home page.", where: ["Home", "Footer"] },
    // Checkout
    { key: "pickup", group: "Checkout", label: "Pickup from branch", desc: "Collect the order from a chosen branch.", where: ["Checkout"] },
    { key: "schedule", group: "Checkout", label: "Schedule for later", desc: "Pick a delivery day and time slot.", where: ["Checkout"] },
    { key: "giftOrder", group: "Checkout", label: "Send as a gift", desc: "Recipient details and a gift card message.", where: ["Checkout"] },
    { key: "promo", group: "Checkout", label: "Promo codes", desc: "Discount codes in the cart and checkout.", where: ["Cart", "Checkout"] },
    { key: "cod", group: "Checkout", label: "Cash on delivery", desc: "Pay the courier in cash.", where: ["Checkout"] },
    { key: "card", group: "Checkout", label: "Card payments", desc: "Visa, Mastercard and Meeza online.", where: ["Checkout"] },
    // Loyalty & account
    { key: "accounts", group: "Loyalty & account", label: "Customer accounts", desc: "Sign in, order history and saved addresses.", where: ["Header", "Account"] },
    { key: "wallet", group: "Loyalty & account", label: "Wallet", desc: "Store credit customers can pay with.", where: ["Checkout", "Account"] },
    { key: "points", group: "Loyalty & account", label: "Loyalty points", desc: "Earn on every order, redeem at checkout.", where: ["Product", "Checkout", "Account"] },
    { key: "vouchers", group: "Loyalty & account", label: "Vouchers", desc: "Gift and reward vouchers in the account.", where: ["Account"] },
    // Content
    { key: "branches", group: "Content", label: "Branch locator", desc: "Branches page with hours and directions.", where: ["Footer", "Branches"] },
    { key: "blog", group: "Content", label: "Blog & recipes", desc: "Stories and recipes from the kitchen.", where: ["Header", "Footer"] }
  ];
  var PLANS = {
    starter: { label: "Starter", note: "What every store gets", on: ["search", "quickAdd", "badges", "nutrition", "announcement", "promo", "cod", "card", "accounts"] },
    growth: { label: "Growth", note: "For brands selling every day", on: ["search", "quickAdd", "badges", "nutrition", "announcement", "promo", "cod", "card", "accounts", "wishlist", "reviews", "related", "freeShipBar", "newsletter", "pickup", "schedule", "branches", "points"] },
    enterprise: { label: "Enterprise", note: "Everything switched on", on: FEATURES.map(function (f) { return f.key; }) }
  };

  function defaults() {
    var feats = {};
    FEATURES.forEach(function (f) { feats[f.key] = true; });
    return {
      design: "standard",
      features: feats,
      store: { announcement: "", deliveryFee: null, freeShippingAt: null, flashCat: "jars", flashPercent: 20, flashHours: 8, flashStart: Date.now() },
      products: {},
      demoBar: true,
      v: 1
    };
  }

  /* ---------------- state ---------------- */
  var mem = null;
  function read() {
    try { var raw = localStorage.getItem(KEY); if (raw) return renamed(merge(defaults(), JSON.parse(raw))); } catch (e) {}
    return mem || defaults();
  }
  // The Standard design used to be called "basic": carry old saved settings over
  function renamed(s) { if (s && s.design === "basic") s.design = "standard"; return s; }
  function merge(a, b) {
    for (var k in b) {
      if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") a[k] = merge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }
  var state = read(), listeners = [];
  var chan = null;
  try { chan = new BroadcastChannel("torta-ctl"); } catch (e) {}

  function commit(next, origin) {
    var prev = state;
    state = next;
    mem = next;
    if (origin !== "remote") {
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
      if (chan) chan.postMessage({ t: "state", s: next });
    }
    var changed = diff(prev, next);
    apply(prev, changed);
    listeners.forEach(function (fn) { try { fn(state, prev, changed); } catch (e) { console.error(e); } });
  }
  function diff(a, b) {
    var out = [];
    if (a.design !== b.design) out.push("design");
    if (a.demoBar !== b.demoBar) out.push("demoBar");
    FEATURES.forEach(function (f) { if (!!a.features[f.key] !== !!b.features[f.key]) out.push("f:" + f.key); });
    if (JSON.stringify(a.store) !== JSON.stringify(b.store)) out.push("store");
    if (JSON.stringify(a.products) !== JSON.stringify(b.products)) out.push("products");
    return out;
  }
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    commit(e.newValue ? renamed(merge(defaults(), JSON.parse(e.newValue))) : defaults(), "remote");
  });
  if (chan) chan.onmessage = function (e) { if (e.data && e.data.t === "state" && JSON.stringify(e.data.s) !== JSON.stringify(state)) commit(renamed(merge(defaults(), e.data.s)), "remote"); };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------- derived data ---------------- */
  function config() {
    var D = window.TortaData, c = clone(D ? D.CONFIG : {}), s = state.store;
    if (s.announcement) c.announcement = s.announcement;
    if (s.deliveryFee != null && s.deliveryFee !== "") c.deliveryFee = +s.deliveryFee;
    if (s.freeShippingAt != null && s.freeShippingAt !== "") c.freeShippingAt = +s.freeShippingAt;
    return c;
  }
  function flash() {
    var s = state.store, D = window.TortaData;
    if (!state.features.flashSale) return null;
    // On the live store the sale is the admin's (torta-live.js): its prices already carry the discount
    if (D && D.LIVE) {
      var f = D.FLASH;
      if (!f) return null;
      var pct = f.discount && f.discount.type === "percent_discount" ? f.discount.value : 0;
      var first = D.PRODUCTS.filter(function (p) { return f.productIds.indexOf(p.apiId) > -1; })[0];
      return { live: true, cat: first ? first.cat : "", catName: f.headline, percent: pct, endsAt: Date.now() + f.secondsLeft * 1000, left: f.secondsLeft * 1000, productIds: f.productIds,
        // How much of the sale's cap is gone, 0 to 100; null when the sale has no cap
        claimed: f.unitsTotal ? Math.round((1 - f.unitsLeft / f.unitsTotal) * 100) : null };
    }
    var hours = +s.flashHours || 8, start = +s.flashStart || Date.now(), period = hours * 3600e3;
    // keeps counting down; when it hits zero it quietly restarts so the demo never ends
    var left = period - ((Date.now() - start) % period);
    var cat = D && D.CATEGORIES.filter(function (c) { return c.slug === s.flashCat; })[0];
    return { cat: s.flashCat, catName: cat ? cat.name : s.flashCat, percent: +s.flashPercent || 20, endsAt: Date.now() + left, left: left };
  }
  /* products with the dashboard's overrides and the flash discount applied */
  function products(opts) {
    opts = opts || {};
    var D = window.TortaData; if (!D) return [];
    var fl = flash();
    if (D.LIVE) return D.PRODUCTS.map(function (p) { var q = clone(p); q.art = p.art; return q; });
    return D.PRODUCTS.map(function (p) {
      var o = state.products[p.id] || {}, q = clone(p);
      q.art = p.art; // keep reference
      if (o.price != null && o.price !== "") q.price = +o.price;
      q.soldOut = !!o.soldOut;
      q.hidden = !!o.hidden;
      q.featured = !!o.featured;
      if (fl && q.cat === fl.cat) { q.old = q.old && q.old > q.price ? q.old : q.price; q.price = Math.round(q.price * (1 - fl.percent / 100)); q.flash = true; if (!q.badge || q.badge === "Sale") q.badge = "-" + fl.percent + "%"; }
      return q;
    }).filter(function (q) { return opts.all || !q.hidden; });
  }
  // What the admin switched off ({ cod: false, giftOrder: false, … }), from torta-live.js
  var admin = {};
  function feature(k) { return !!state.features[k] && admin[k] !== false; }

  /* ---------------- applying to the page ---------------- */
  var styleEl = null;
  function css() {
    var r = FEATURES.map(function (f) { return 'html[data-f-' + f.key + '="off"] [data-feat~="' + f.key + '"]'; }).join(",") + "{display:none!important}";
    r += "@keyframes tcFlash{0%{box-shadow:0 0 0 0 rgba(194,42,58,.0);outline-color:rgba(194,42,58,.9)}40%{box-shadow:0 0 0 10px rgba(194,42,58,.18)}100%{box-shadow:0 0 0 0 rgba(194,42,58,0);outline-color:rgba(194,42,58,0)}}" +
      ".tc-flash{outline:2px solid rgba(194,42,58,.9);outline-offset:3px;animation:tcFlash 1.8s ease-out both;border-radius:inherit}";
    return r;
  }
  function apply(prev, changed) {
    var html = document.documentElement;
    FEATURES.forEach(function (f) { html.setAttribute("data-f-" + f.key, feature(f.key) ? "on" : "off"); });
    html.setAttribute("data-design", DESIGN || "");
    if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "torta-ctl-css"; styleEl.textContent = css(); (document.head || html).appendChild(styleEl); }
    if (!prev) return;
    // switched design → follow it
    if (changed.indexOf("design") > -1 && DESIGN && state.design !== DESIGN) { go(state.design); return; }
    // newly switched-on features: point at them so the change is visible
    var turnedOn = changed.filter(function (c) { return c.indexOf("f:") === 0 && feature(c.slice(2)); }).map(function (c) { return c.slice(2); });
    if (turnedOn.length) setTimeout(function () { highlight(turnedOn); }, 60);
    if (changed.indexOf("demoBar") > -1) demoBar();
  }
  function highlight(keys) {
    var first = null;
    keys.forEach(function (k) {
      document.querySelectorAll('[data-feat~="' + k + '"]').forEach(function (el) {
        if (!el.offsetParent && getComputedStyle(el).position !== "fixed") return;
        if (!first) first = el;
        el.classList.remove("tc-flash"); void el.offsetWidth; el.classList.add("tc-flash");
        setTimeout(function () { el.classList.remove("tc-flash"); }, 1900);
      });
    });
    if (first && inFrame()) {
      var r = first.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 20) first.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  function inFrame() { try { return window.self !== window.top; } catch (e) { return true; } }

  /* ---------------- routing between designs ---------------- */
  var ROUTES = {
    standard: { home: "index.html", shop: "shop.html", product: "product.html", cart: "cart.html", checkout: "checkout.html", account: "my-account.html", branches: "branches.html", blog: "blog.html", recipes: "recipes.html", other: "index.html" },
    premium: { home: "index.html", shop: "shop.html", product: "product.html", cart: "cart.html", checkout: "checkout.html", account: "my-account.html", branches: "branches.html", blog: "blog.html", recipes: "recipes.html", other: "index.html" }
  };
  function urlFor(design, page, params) {
    var path = ROUTES[design][page] || ROUTES[design].other, u = new URL(design + "/" + path, BASE);
    if (params) Object.keys(params).forEach(function (k) { if (params[k] != null && params[k] !== "") u.searchParams.set(k, params[k]); });
    return u.href;
  }
  function currentParams() {
    var q = new URLSearchParams(location.search), o = {};
    ["id", "cat", "q"].forEach(function (k) { if (q.get(k)) o[k] = q.get(k); });
    return o;
  }
  // Both designs share the same pages, so switching keeps you on the same page and query
  function go(design) {
    var m = location.pathname.match(/\/(standard|basic|premium)\/([^\/]*)$/);
    if (m) { location.replace(location.pathname.replace(/\/(standard|basic|premium)\/([^\/]*)$/, "/" + design + "/" + (m[2] || "index.html")) + location.search.replace(/[?&]stay=1/, "") + location.hash); return; }
    location.replace(urlFor(design, PAGE || "other", currentParams()));
  }

  /* ---------------- demo switcher (for meetings) ---------------- */
  var bar = null;
  function demoBar() {
    // hidden inside the dashboard's frames; shown in the local viewport preview, which frames the site too
    var preview = false; try { preview = inFrame() && /_viewport\.html$/.test(window.top.location.pathname); } catch (e) {}
    if ((inFrame() && !preview) || !DESIGN) return;
    if (!state.demoBar) { if (bar) { bar.remove(); bar = null; } return; }
    if (bar) { sync(); return; }
    bar = document.createElement("div");
    bar.id = "torta-demo-bar";
    var sh = bar.attachShadow({ mode: "open" });
    sh.innerHTML = '<style>:host{position:fixed;left:16px;bottom:16px;z-index:2147483000;font:600 12px/1 system-ui,-apple-system,Segoe UI,sans-serif}' +
      '.w{display:flex;align-items:center;gap:6px;padding:4px;background:rgba(255,255,255,.9);backdrop-filter:blur(12px) saturate(1.4);-webkit-backdrop-filter:blur(12px) saturate(1.4);border-radius:999px;box-shadow:0 8px 24px rgba(24,24,27,.10),0 0 0 1px rgba(24,24,27,.08);color:#52525B}' +
      '.lb{padding:0 6px 0 10px;opacity:.65;letter-spacing:.06em;text-transform:uppercase;font-size:10px}.seg{display:flex;background:#F1F1F3;border-radius:999px;padding:3px}' +
      'button{all:unset;cursor:pointer;padding:8px 13px;border-radius:999px;transition:background .2s,color .2s}button:hover{color:#18181B}button[aria-pressed=true]{background:#fff;color:#18181B;font-weight:600;box-shadow:0 1px 3px rgba(24,24,27,.12),0 0 0 1px rgba(24,24,27,.05)}button:focus-visible{outline:2px solid #A1A1AA}' +
      'a{color:inherit;text-decoration:none;padding:8px 12px;border-radius:999px;opacity:.85}a:hover{background:#F1F1F3;opacity:1}</style>' +
      '<div class="w" role="group" aria-label="Demo design switcher"><div class="seg"><button data-d="standard">Standard</button><button data-d="premium">Premium</button></div></div>';
    sh.querySelectorAll("button").forEach(function (b) { b.onclick = function () { set({ design: b.getAttribute("data-d") }); }; });
    function sync() { bar.shadowRoot.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-d") === state.design ? "true" : "false"); }); }
    bar._sync = sync;
    sync();
    (document.body || document.documentElement).appendChild(bar);
  }
  function sync() { if (bar && bar._sync) bar._sync(); }

  /* ---------------- public API ---------------- */
  function set(patch) { var n = merge(clone(state), clone(patch)); commit(n); }
  var api = {
    FEATURES: FEATURES, PLANS: PLANS, BASE: BASE, DESIGN: DESIGN, PAGE: PAGE,
    get: function () { return clone(state); },
    set: set,
    setFeature: function (k, v) { var p = { features: {} }; p.features[k] = !!v; set(p); },
    setFeatures: function (map) { set({ features: map }); },
    setPlan: function (plan) { var on = PLANS[plan].on, m = {}; FEATURES.forEach(function (f) { m[f.key] = on.indexOf(f.key) > -1; }); set({ features: m, plan: plan }); },
    setProduct: function (id, patch) { var p = { products: {} }; p.products[id] = patch; set(p); },
    setStore: function (patch) { set({ store: patch }); },
    reset: function () { commit(defaults()); },
    adminFeatures: function (map) { admin = clone(map || {}); apply(null, []); },
    on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; },
    feature: feature, products: products, config: config, flash: flash, urlFor: urlFor, inFrame: inFrame,
    money: function (v) { return (config().currency || "EGP") + " " + Math.round(v).toLocaleString("en-US"); }
  };
  window.TortaCtl = api;

  // first paint: attributes now, then make sure we're on the right design
  apply(null, []);
  if (DESIGN && state.design !== DESIGN && !/[?&]stay=1/.test(location.search)) { go(state.design); return; }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demoBar); else demoBar();
})();
