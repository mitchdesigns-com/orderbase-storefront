/* =====================================================================
   OrderBase Storefront Template — app.js
   One file powers every page:
     1. CONFIG + DATA       swap these for your store / your API
     2. STORE (state)       cart, favourites, wallet, points, addresses
     3. UI HELPERS          icons, placeholders, money, toasts, overlays
     4. SHELL               header, footer, drawers, search, theme panel
     5. PAGES               init functions keyed by <body data-page="…">
   Torta Pâtisserie · OrderBase Basic design. Data comes from ../shared/torta-data.js
   through assets/store.js; ../shared/torta-control.js (window.TortaCtl) switches features.
   Page gates, blog articles, store copy and live updates live in assets/torta-glue.js.
   ===================================================================== */
// Starts once torta-live.js has the admin's catalogue (and the shopper's account)
TortaLive.ready(function () {
  "use strict";

  /* ================================================================
     1. CONFIG + DATA
     ================================================================ */
  var CONFIG = {
    brand: "Torta",
    tagline: "Pâtisserie · Cairo",
    logo: "../shared/logo.svg",          // image logo; set null to use the text logo
    logoDark: "../shared/logo-light.svg", // light-coloured version for dark mode
    currency: "EGP",
    countryCode: "+20",
    deliveryFee: 60,
    freeShippingAt: 1500,
    walletStart: 250,          // demo wallet balance on first visit
    pointsStart: 1240,
    pointsPerCurrency: 10,     // 10 points = 1 currency unit when converting
    announcement: 'Free delivery on orders over 1,500 EGP — use code <b>TORTA10</b> for 10% off your first order',
    phone: "+20 100 555 8686",
    email: "hello@torta.demo"
  };

  // Promo codes: {CODE: {type: "percent"|"amount", value}}. Keep in sync with CONFIG.announcement.
  var PROMO_CODES = {
    TORTA10: { type: "percent", value: 10 },
    SWEET50: { type: "amount", value: 50 },
    BIRTHDAY20: { type: "percent", value: 20 }
  };

  var CATEGORIES = [
    { slug: "new", name: "New Arrivals", icon: "sparkle", subs: ["This week", "Back in stock", "Limited drops", "Coming soon"] },
    { slug: "best", name: "Best Sellers", icon: "star", subs: ["Top rated", "Most gifted", "Staff picks", "Under EGP 500"] },
    { slug: "gifts", name: "Gift Boxes", icon: "gift", menu: true, subs: ["Gift boxes", "Hampers", "Corporate gifts", "Personalised", "Gift cards", "Add-ons & cards"] },
    { slug: "essentials", name: "Essentials", icon: "box", subs: ["Everyday", "Bundles & packs", "Refills", "Travel size"] },
    { slug: "seasonal", name: "Seasonal", icon: "leaf", menu: true, subs: ["Winter edit", "Ramadan & Eid", "Holidays", "Valentine’s", "Mother’s Day"] },
    { slug: "accessories", name: "Accessories", icon: "tag", subs: ["Bags", "Packaging", "Candles", "Cards & notes"] }
  ];

  var SIZES = ["Small", "Medium", "Large"];
  var COLORS = [
    { name: "Natural", hex: "#E9DFD0" },
    { name: "Charcoal", hex: "#3A3B40" },
    { name: "Sage", hex: "#A9B9A0" },
    { name: "Clay", hex: "#C98B6B" }
  ];

  function P(id, name, cat, price, old, rating, reviews, badge, extra) {
    var p = { id: id, name: name, cat: cat, price: price, old: old || 0, rating: rating, reviews: reviews, badge: badge || "" };
    if (extra) for (var k in extra) p[k] = extra[k];
    return p;
  }
  // A product with sizes or colors is VARIABLE: its card shows a chevron that
  // opens the product page. Anything else is SIMPLE: its card shows "+",
  // which adds straight to the cart and expands into a qty counter.
  var PRODUCTS = [
    P("p01", "Signature Product Name", "best", 850, 0, 4.9, 214, "Best seller", { sizes: SIZES, colors: COLORS }),
    P("p02", "Classic Item — Large", "essentials", 420, 520, 4.7, 98, "Sale"),
    P("p03", "Premium Gift Box", "gifts", 1250, 0, 5.0, 61, "New", { sizes: ["6 pcs", "12 pcs", "24 pcs"] }),
    P("p04", "Everyday Essential", "essentials", 180, 0, 4.6, 340, ""),
    P("p05", "Seasonal Limited Edition", "seasonal", 690, 0, 4.8, 47, "Limited", { sizes: SIZES }),
    P("p06", "Accessory Product Title", "accessories", 240, 300, 4.5, 75, "Sale"),
    P("p07", "New Collection Piece", "new", 560, 0, 4.7, 22, "New", { sizes: SIZES, colors: COLORS }),
    P("p08", "Bundle of Three", "gifts", 980, 1150, 4.9, 130, "Sale", { sizes: ["Set A", "Set B"] }),
    P("p09", "Mini Product Sample", "essentials", 95, 0, 4.4, 410, ""),
    P("p10", "Deluxe Item Name", "best", 1490, 0, 4.9, 88, "Best seller", { sizes: SIZES }),
    P("p11", "Holiday Special", "seasonal", 470, 0, 4.6, 39, ""),
    P("p12", "Travel Accessory", "accessories", 320, 0, 4.3, 56, ""),
    P("p13", "Fresh Arrival Product", "new", 380, 0, 4.8, 12, "New"),
    P("p14", "Customer Favourite", "best", 640, 760, 4.9, 502, "Sale", { sizes: SIZES }),
    P("p15", "Corporate Gift Set", "gifts", 2200, 0, 5.0, 18, "", { sizes: ["10 boxes", "25 boxes", "50 boxes"] }),
    P("p16", "Starter Kit", "essentials", 299, 0, 4.5, 143, "")
  ];

  // Branch tree for the store picker: {City: {Area: [branches]}}
  var STORE_TREE = {
    Cairo: {
      "New Cairo": [
        { name: "Branch Name — Fifth Settlement", addr: "90th Street, Building 12", hours: "9 AM – 11 PM" },
        { name: "Branch Name — Mall Kiosk", addr: "Mall name, Ground floor", hours: "10 AM – 12 AM" }
      ],
      Maadi: [{ name: "Branch Name — Maadi", addr: "Road 9, Building 30", hours: "9 AM – 11 PM" }],
      Zamalek: [],
      Heliopolis: [{ name: "Branch Name — Korba", addr: "Baghdad Street, Building 5", hours: "9 AM – 10 PM" }]
    },
    Giza: {
      "Sheikh Zayed": [{ name: "Branch Name — Zayed", addr: "Central Axis, Mall name", hours: "10 AM – 12 AM" }],
      "6th of October": [{ name: "Branch Name — October", addr: "Main Street, Building 2", hours: "9 AM – 11 PM" }]
    },
    Alexandria: {
      Smouha: [{ name: "Branch Name — Smouha", addr: "Victor Emmanuel Sq.", hours: "9 AM – 11 PM" }],
      Gleem: []
    }
  };
  // City → Area → District for delivery addresses: the admin's (LIVE.places(), read in
  // initShell), by English name; these stand in until it answers. PLACES keeps the admin's
  // tree, which knows the name each place is shown by (Arabic on the Arabic store).
  var PLACES = null;
  var GEO = {
    Cairo: { "New Cairo": ["Fifth Settlement", "First Settlement", "Rehab"], Maadi: ["Degla", "Sarayat", "Old Maadi"], Zamalek: ["North Zamalek", "South Zamalek"], Heliopolis: ["Korba", "Almaza"] },
    Giza: { "Sheikh Zayed": ["District 1", "District 2", "Beverly Hills"], "6th of October": ["District 1", "Hosary"] },
    Alexandria: { Smouha: ["Smouha"], Gleem: ["Gleem", "San Stefano"] }
  };
  // Approximate centre of each district, used by "Use my current location" to snap the
  // device position to the nearest area we deliver to. Replace with your own zones.
  var GEO_POINTS = [
    ["Cairo", "New Cairo", "Fifth Settlement", 30.008, 31.428], ["Cairo", "New Cairo", "First Settlement", 30.059, 31.450], ["Cairo", "New Cairo", "Rehab", 30.058, 31.491],
    ["Cairo", "Maadi", "Degla", 29.960, 31.262], ["Cairo", "Maadi", "Sarayat", 29.963, 31.249], ["Cairo", "Maadi", "Old Maadi", 29.957, 31.256],
    ["Cairo", "Zamalek", "North Zamalek", 30.069, 31.220], ["Cairo", "Zamalek", "South Zamalek", 30.057, 31.223],
    ["Cairo", "Heliopolis", "Korba", 30.090, 31.322], ["Cairo", "Heliopolis", "Almaza", 30.084, 31.343],
    ["Giza", "Sheikh Zayed", "District 1", 30.044, 30.982], ["Giza", "Sheikh Zayed", "District 2", 30.050, 30.975], ["Giza", "Sheikh Zayed", "Beverly Hills", 30.064, 30.986],
    ["Giza", "6th of October", "District 1", 29.957, 30.928], ["Giza", "6th of October", "Hosary", 29.974, 30.946],
    ["Alexandria", "Smouha", "Smouha", 31.214, 29.944], ["Alexandria", "Gleem", "Gleem", 31.240, 29.963], ["Alexandria", "Gleem", "San Stefano", 31.245, 29.967]
  ];
  var SERVICE_RADIUS_KM = 30;

  var ORDER_STATUSES = ["Placed", "Preparing", "On the way", "Delivered"];
  // The shopper's own orders, vouchers, tiers and details come from the Orderbase admin
  // (shared/torta-live.js); a visitor who is not signed in has none.
  var LIVE = window.TortaLive, ACCT = LIVE.account;
  var ORDERS = ACCT.orders || [];
  function shortDate(iso) { return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : ""; }
  // Vouchers are wallet credit the shop sent this shopper (Loyalty → Vouchers in the admin)
  function voucherList() {
    return (ACCT.vouchers || []).map(function (v) {
      return { code: v.code, title: "Wallet credit", value: v.amount, until: shortDate(v.expiresAt), used: v.status !== "available", status: v.status };
    });
  }
  function activeVouchers() { return voucherList().filter(function (v) { return !v.used; }).length; }
  var TIERS = ((ACCT.points && ACCT.points.tiers) || []).map(function (t) {
    var per = Math.round(100 / t.currencyPerPoint) / 100;
    return { name: t.name, from: t.minPoints, perk: per + " point" + (per === 1 ? "" : "s") + " per 1 " + CONFIG.currency };
  });
  // Points earned on a spend, at the shopper's tier (a visitor's: the first): spend ÷ the tier's
  // currencyPerPoint, as the admin earns them (docs/api/loyalty.md, "Earning")
  function earnOn(amount) {
    var tiers = (ACCT.points && ACCT.points.tiers) || (window.TortaData.LOYALTY && window.TortaData.LOYALTY.tiers) || [];
    // SAMPLE DATA: no tiers from the dashboard still earns, at 1 point per EGP 0.665 (Silver)
    if (!tiers.length) tiers = [{ name: "Silver", minPoints: 0, currencyPerPoint: 0.665, pointsPerCurrencyUnit: 50 }];
    var t = (ACCT.points && ACCT.points.tier) || tiers[0];
    return t && t.currencyPerPoint ? Math.floor(amount / t.currencyPerPoint) : 0;
  }
  if (!TIERS.length) TIERS = [{ name: "Member", from: 0, perk: "" }];
  var ME = ACCT.me;
  var USER = ME ? { first: ME.name || "", last: ME.lastName || "", email: ME.email || "", phone: ME.phone || "", birthday: ME.birthdate || "", gender: ME.gender || "" } : { first: "", last: "", email: "", phone: "", birthday: "", gender: "" };

  /* ---- Store data: assets/store.js (OrderBase Generator) ---- */
  // Demo content (orders, demo cart, favourites, thank-you page) only ever uses products with real photos,
  // spread across categories; product lists still show the whole catalogue
  var SHOWCASE = [];
  (function () {
    var S = window.OB_STORE;
    if (!S) return;
    if (S.config) for (var k in S.config) CONFIG[k] = S.config[k];
    if (S.categories && S.categories.length) CATEGORIES = S.categories;
    if (S.branches) STORE_TREE = S.branches;
    if (S.promoCodes) PROMO_CODES = S.promoCodes;
    if (S.products && S.products.length) {
      PRODUCTS = S.products;
      var withImg = PRODUCTS.filter(function (p) { return p.img; }), by = {}, cats = [];
      (withImg.length ? withImg : PRODUCTS).forEach(function (p) { if (!by[p.cat]) { by[p.cat] = []; cats.push(p.cat); } by[p.cat].push(p); });
      for (var r = 0; SHOWCASE.length < (withImg.length || PRODUCTS.length); r++) cats.forEach(function (c) { if (by[c][r]) SHOWCASE.push(by[c][r]); });
    }
  })();

  /* ================================================================
     2. STORE — tiny localStorage-backed state with safe fallbacks
     ================================================================ */
  var mem = {};
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem("ob-torta-" + key);
      if (raw != null) return JSON.parse(raw);
    } catch (e) {
      if (key in mem) return mem[key];
    }
    return typeof fallback === "function" ? fallback() : fallback;
  }
  function persist(key, val) {
    mem[key] = val;
    try { localStorage.setItem("ob-torta-" + key, JSON.stringify(val)); } catch (e) {}
  }
  // The basket lives in the browser until checkout, and is fed to the admin's Open carts on every
  // change. Everything else is the shopper's account in the admin (shared/torta-live.js).
  var Store = {
    cart: function () { return load("cart", []); },
    // Bundles and gift cards are not products: each keeps what the cart shows, the quote prices it
    bundles: function () { return load("bundles", []); },
    setBundles: function (b) { persist("bundles", b); emit("cart"); },
    // Custom cakes (Build your own): each keeps its design; the quote and the order price it from that
    cakes: function () { return load("cakes", []); },
    setCakes: function (c) { persist("cakes", c); emit("cart"); },
    // Boxes and trays built (Build your own): each keeps its design; the quote and the order price it from that
    builds: function () { return load("builds", []); },
    setBuilds: function (b) { persist("builds", b); emit("cart"); },
    giftCards: function () { return load("giftcards", []); },
    setGiftCards: function (g) { persist("giftcards", g); emit("cart"); },
    setCart: function (c) { persist("cart", c); emit("cart"); LIVE.feedCart(c); },
    favs: function () { return LIVE.signedIn() ? ACCT.favourites.slice() : load("favs", []); },
    viewed: function () { return load("viewed", []); },
    setFavs: function (f) {
      if (!LIVE.signedIn()) { persist("favs", f); emit("favs"); return; }
      var before = ACCT.favourites.slice();
      ACCT.favourites = f.slice();
      emit("favs");
      var add = f.filter(function (id) { return before.indexOf(id) < 0; }), drop = before.filter(function (id) { return f.indexOf(id) < 0; });
      Promise.all(add.map(function (id) { return LIVE.api("PUT", "shop/me/favourites/" + byId(id).apiId); })
        .concat(drop.map(function (id) { var pr = byId(id); return pr ? LIVE.api("DELETE", "shop/me/favourites/" + pr.apiId) : null; })))
        .catch(function (e) { ACCT.favourites = before; emit("favs"); toast(e.message, "error"); });
    },
    wallet: function () { return ACCT.wallet ? ACCT.wallet.balance : 0; },
    walletTx: function () {
      return ((ACCT.wallet && ACCT.wallet.history) || []).map(function (h) {
        return { t: h.reason || (h.orderId ? "Order #" + h.orderId : h.type.charAt(0).toUpperCase() + h.type.slice(1)), a: h.amount, d: shortDate(h.date) };
      });
    },
    points: function () { return ACCT.points ? ACCT.points.points : 0; },
    addresses: function () { return ACCT.addresses || []; },
    lastOrder: function () { return load("last-order", null); },
    setLastOrder: function (o) { persist("last-order", o); },
    pendingOrder: function () { return load("pending-order", null); },
    setPendingOrder: function (o) { persist("pending-order", o); }
  };
  var listeners = {};
  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  function emit(evt) { (listeners[evt] || []).forEach(function (fn) { fn(); }); }

  /* ================================================================
     3. UI HELPERS
     ================================================================ */
  // OrderBase line kit: 24px grid, 1.5px rounded stroke, one tinted shape per icon (class "t")
  // drawn underneath. The tint is currentColor at low opacity, so every icon follows the theme.
  var ICONS = {
    search: '<circle class="t" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/>',
    user: '<circle class="t" cx="12" cy="8.5" r="3.75"/><circle cx="12" cy="8.5" r="3.75"/><path d="M4.75 20.25c.9-3.7 3.7-5.75 7.25-5.75s6.35 2.05 7.25 5.75"/>',
    heart: '<path class="t" d="M12 19.75s-7.25-4.4-8.75-8.9C2.3 7.9 4.3 5 7.3 5c1.95 0 3.4 1.05 4.7 2.75C13.3 6.05 14.75 5 16.7 5c3 0 5 2.9 4.05 5.85-1.5 4.5-8.75 8.9-8.75 8.9z"/><path d="M12 19.75s-7.25-4.4-8.75-8.9C2.3 7.9 4.3 5 7.3 5c1.95 0 3.4 1.05 4.7 2.75C13.3 6.05 14.75 5 16.7 5c3 0 5 2.9 4.05 5.85-1.5 4.5-8.75 8.9-8.75 8.9z"/>',
    menu: '<path d="M4 8.5h16M4 15.5h10"/>',
    spoon: '<ellipse class="t" cx="8" cy="7.25" rx="2.75" ry="3.5"/><ellipse cx="8" cy="7.25" rx="2.75" ry="3.5"/><path d="M8 10.75v9.5M14 3.75v4.5a2 2 0 0 0 4 0v-4.5M16 3.75v4.5M16 10.25v10"/>',
    sauce: '<path class="t" d="M7 10h10v8.25a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M7 10h10v8.25a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM6.25 10h11.5M8.5 10V8.25h7V10"/><path d="M12 2.75c-1 1.35-1.5 2.2-1.5 2.9a1.5 1.5 0 0 0 3 0c0-.7-.5-1.55-1.5-2.9z"/>',
    candle: '<rect class="t" x="9" y="10" width="6" height="10.25" rx="1"/><rect x="9" y="10" width="6" height="10.25" rx="1"/><path d="M12 10V8.25M6 20.25h12"/><path d="M12 2.75c-1.2 1.6-1.75 2.6-1.75 3.4a1.75 1.75 0 0 0 3.5 0c0-.8-.55-1.8-1.75-3.4z"/>',
    cake: '<path class="t" d="M4.75 13h14.5v7.25H4.75z"/><path d="M4.75 13h14.5v7.25H4.75zM4.75 16.5c1.2 0 1.8-1 3-1s1.8 1 3 1 1.8-1 3-1 1.8 1 3 1 1.8-1 2.5-1M7 13v-2.25h10V13M12 10.75V8.75"/><circle cx="12" cy="6.75" r="1.5"/>',
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    right: '<path d="m10 6.5 5.5 5.5-5.5 5.5"/>',
    left: '<path d="M14 6.5 8.5 12l5.5 5.5"/>',
    down: '<path d="m6.5 10 5.5 5.5 5.5-5.5"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    minus: '<path d="M5.5 12h13"/>',
    homeSolid: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M11.05 3.3a1.5 1.5 0 0 1 1.9 0l7.6 6.2a.9.9 0 0 1-1.13 1.4l-.42-.34v8.69a1.75 1.75 0 0 1-1.75 1.75H14.5v-5.25a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1V21H6.75A1.75 1.75 0 0 1 5 19.25v-8.69l-.42.34a.9.9 0 0 1-1.13-1.4z"/>',
    briefcase: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M9.5 3.5h5a2 2 0 0 1 2 2V7h2.75A2.25 2.25 0 0 1 21.5 9.25v2.6a1.2 1.2 0 0 1-.82 1.14l-6.68 2.2V14.5a.75.75 0 0 0-.75-.75h-2.5a.75.75 0 0 0-.75.75v.69l-6.68-2.2a1.2 1.2 0 0 1-.82-1.14v-2.6A2.25 2.25 0 0 1 4.75 7H7.5V5.5a2 2 0 0 1 2-2zm0 1.75a.25.25 0 0 0-.25.25V7h5.5V5.5a.25.25 0 0 0-.25-.25zM2.5 14.95l7.5 2.45v.35c0 .41.34.75.75.75h2.5c.41 0 .75-.34.75-.75v-.35l7.5-2.45v3.8a2.25 2.25 0 0 1-2.25 2.25H4.75A2.25 2.25 0 0 1 2.5 18.75z"/>',
    trash: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M9.25 3.25h5.5c.69 0 1.25.56 1.25 1.25v1h3.4a.85.85 0 0 1 0 1.7H4.6a.85.85 0 0 1 0-1.7H8v-1c0-.69.56-1.25 1.25-1.25zM5.85 8.9h12.3l-.8 10.4a2.3 2.3 0 0 1-2.3 2.1H8.95a2.3 2.3 0 0 1-2.3-2.1zM9.7 11.4a.7.7 0 0 0-.7.7v5.2a.7.7 0 0 0 1.4 0v-5.2a.7.7 0 0 0-.7-.7zm4.6 0a.7.7 0 0 0-.7.7v5.2a.7.7 0 0 0 1.4 0v-5.2a.7.7 0 0 0-.7-.7z"/>',
    truck: '<path class="t" d="M3 6.75h10.75v9.5H3z"/><path d="M3 6.75h10.75v9.5H3zM13.75 9.5h3.6l3.4 3.4v3.35h-7"/><circle cx="7" cy="17.75" r="1.75"/><circle cx="17" cy="17.75" r="1.75"/>',
    store: '<path class="t" d="M4.75 10.5v9h14.5v-9"/><path d="M4 9.5 5.6 4.5h12.8L20 9.5a2.65 2.65 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.65 2.65 0 0 1 4 9.5zM4.75 11.5v8h14.5v-8M10 19.5v-4.75h4v4.75"/>',
    clock: '<circle class="t" cx="12" cy="12" r="8.25"/><circle cx="12" cy="12" r="8.25"/><path d="M12 7.75V12l2.75 1.75"/>',
    bolt: '<path class="t" d="M13.25 3.5 5.5 13.5h6l-1 7 8-10h-6z"/><path d="M13.25 3.5 5.5 13.5h6l-1 7 8-10h-6z"/>',
    calendar: '<path class="t" d="M4 9.5h16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 9.5h16M8.5 3.5v3M15.5 3.5v3M8 13.5h2M14 13.5h2M8 16.75h2"/>',
    card: '<path class="t" d="M3 10h18V7.5a2.5 2.5 0 0 0-2.5-2.5h-13A2.5 2.5 0 0 0 3 7.5z"/><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M6.5 15h3.5"/>',
    cash: '<circle class="t" cx="12" cy="12" r="2.75"/><rect x="2.75" y="6" width="18.5" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.75"/><path d="M6 10v4M18 10v4"/>',
    wallet: '<rect class="t" x="3.25" y="6.5" width="17.5" height="13" rx="2.5"/><rect x="3.25" y="6.5" width="17.5" height="13" rx="2.5"/><path d="M6 6.5 15.25 3.9a1.5 1.5 0 0 1 1.9 1.45V6.5M20.75 11h-4a2 2 0 0 0 0 4h4"/><circle cx="16.9" cy="13" r=".6" fill="currentColor" stroke="none"/>',
    gift: '<rect class="t" x="3.75" y="8" width="16.5" height="4" rx="1.25"/><rect x="3.75" y="8" width="16.5" height="4" rx="1.25"/><path d="M5.25 12v6.75a1.5 1.5 0 0 0 1.5 1.5h10.5a1.5 1.5 0 0 0 1.5-1.5V12M12 8v12.25M12 8c-1.4-2.9-4.75-3.4-4.75-1.4S10.1 8 12 8zm0 0c1.4-2.9 4.75-3.4 4.75-1.4S13.9 8 12 8z"/>',
    tag: '<path class="t" d="M3.5 4.75v6.6c0 .5.2 1 .55 1.35l8 8a1.5 1.5 0 0 0 2.1 0l6.1-6.1a1.5 1.5 0 0 0 0-2.1l-8-8a1.9 1.9 0 0 0-1.35-.55H4.75c-.7 0-1.25.55-1.25 1.25z"/><path d="M3.5 4.75v6.6c0 .5.2 1 .55 1.35l8 8a1.5 1.5 0 0 0 2.1 0l6.1-6.1a1.5 1.5 0 0 0 0-2.1l-8-8a1.9 1.9 0 0 0-1.35-.55H4.75c-.7 0-1.25.55-1.25 1.25z"/><circle cx="8" cy="8" r="1.25"/>',
    check: '<path d="m5.5 12.5 4.25 4.25L18.5 8"/>',
    checkc: '<circle class="t" cx="12" cy="12" r="8.75"/><circle cx="12" cy="12" r="8.75"/><path d="m8.25 12.25 2.6 2.6 4.9-5.35"/>',
    star: '<path d="m12 3.75 2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.55 7 19.2l.95-5.6L3.9 9.65l5.6-.8z" fill="currentColor" stroke="none"/>',
    staro: '<path class="t" d="m12 3.75 2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.55 7 19.2l.95-5.6L3.9 9.65l5.6-.8z"/><path d="m12 3.75 2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.55 7 19.2l.95-5.6L3.9 9.65l5.6-.8z"/>',
    pin: '<path class="t" d="M12 20.75s-6.75-5.85-6.75-11A6.75 6.75 0 0 1 12 3a6.75 6.75 0 0 1 6.75 6.75c0 5.15-6.75 11-6.75 11z"/><path d="M12 20.75s-6.75-5.85-6.75-11A6.75 6.75 0 0 1 12 3a6.75 6.75 0 0 1 6.75 6.75c0 5.15-6.75 11-6.75 11z"/><circle cx="12" cy="9.75" r="2.5"/>',
    phone: '<path class="t" d="M5.25 3.75h3.2l1.75 4.4-2.2 1.45a10.8 10.8 0 0 0 6.4 6.4l1.45-2.2 4.4 1.75v3.2a1.5 1.5 0 0 1-1.6 1.5C10.6 19.75 4.25 13.4 3.75 5.35a1.5 1.5 0 0 1 1.5-1.6z"/><path d="M5.25 3.75h3.2l1.75 4.4-2.2 1.45a10.8 10.8 0 0 0 6.4 6.4l1.45-2.2 4.4 1.75v3.2a1.5 1.5 0 0 1-1.6 1.5C10.6 19.75 4.25 13.4 3.75 5.35a1.5 1.5 0 0 1 1.5-1.6z"/>',
    mail: '<rect class="t" x="3.25" y="5.25" width="17.5" height="13.5" rx="2.5"/><rect x="3.25" y="5.25" width="17.5" height="13.5" rx="2.5"/><path d="m4 7 8 6.25L20 7"/>',
    box: '<path class="t" d="m3.75 7.75 8.25 4.5v8.5l-8.25-4.5z"/><path d="m12 3.25 8.25 4.5v8.5L12 20.75l-8.25-4.5v-8.5z"/><path d="m3.75 7.75 8.25 4.5 8.25-4.5M12 12.25v8.5M7.9 5.5l8.25 4.5"/>',
    logout: '<path d="M14 4.25h3.75a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2H14M10.25 16 6.25 12l4-4M6.5 12h9.75"/>',
    home: '<path class="t" d="M4.75 10.25 12 4.5l7.25 5.75v9.25H4.75z"/><path d="M3.75 11 12 4.5l8.25 6.5M5.25 9.75v9.75h13.5V9.75M10 19.5v-5.25h4v5.25"/>',
    grid: '<rect class="t" x="4" y="4" width="7" height="7" rx="2"/><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    edit: '<path class="t" d="M4.5 19.5h3.75L18.9 8.85l-3.75-3.75L4.5 15.75z"/><path d="M4.5 19.5h3.75L18.9 8.85a1.5 1.5 0 0 0 0-2.1L17.25 5.1a1.5 1.5 0 0 0-2.1 0L4.5 15.75zM13.5 6.75l3.75 3.75"/>',
    coins: '<ellipse class="t" cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v9.5C3.5 17.9 6 19 9 19s5.5-1.1 5.5-2.5V7M3.5 10.2c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5M3.5 13.4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5"/><ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><circle class="t" cx="16.5" cy="15.5" r="4"/><circle cx="16.5" cy="15.5" r="4"/>',
    ticket: '<path class="t" d="M3.5 8.25a2 2 0 0 0 2-2h13a2 2 0 0 0 2 2v1.5a2.25 2.25 0 0 0 0 4.5v1.5a2 2 0 0 0-2 2h-13a2 2 0 0 0-2-2v-1.5a2.25 2.25 0 0 0 0-4.5z"/><path d="M3.5 8.25a2 2 0 0 0 2-2h13a2 2 0 0 0 2 2v1.5a2.25 2.25 0 0 0 0 4.5v1.5a2 2 0 0 0-2 2h-13a2 2 0 0 0-2-2v-1.5a2.25 2.25 0 0 0 0-4.5z"/><path d="M14.25 6.75v10.5" stroke-dasharray="1.5 2.25"/>',
    palette: '<path class="t" d="M12 3.75a8.25 8.25 0 1 0 0 16.5c1.15 0 1.75-.85 1.75-1.75 0-1.15-1-1.55-1-2.65 0-1 .8-1.6 1.75-1.6h2.1a3.6 3.6 0 0 0 3.6-3.6c0-3.65-3.65-6.9-8.2-6.9z"/><path d="M12 3.75a8.25 8.25 0 1 0 0 16.5c1.15 0 1.75-.85 1.75-1.75 0-1.15-1-1.55-1-2.65 0-1 .8-1.6 1.75-1.6h2.1a3.6 3.6 0 0 0 3.6-3.6c0-3.65-3.65-6.9-8.2-6.9z"/><circle cx="7.75" cy="11" r="1.1"/><circle cx="10.25" cy="7.5" r="1.1"/><circle cx="14.5" cy="7.5" r="1.1"/>',
    sun: '<circle class="t" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="4"/><path d="M12 3v1.75M12 19.25V21M3 12h1.75M19.25 12H21M5.65 5.65l1.25 1.25M17.1 17.1l1.25 1.25M5.65 18.35l1.25-1.25M17.1 6.9l1.25-1.25"/>',
    moon: '<path class="t" d="M19.75 14.25A7.75 7.75 0 0 1 9.75 4.25a8 8 0 1 0 10 10z"/><path d="M19.75 14.25A7.75 7.75 0 0 1 9.75 4.25a8 8 0 1 0 10 10z"/>',
    arrow: '<path d="M4.75 12h14.5M13.75 6.5 19.25 12l-5.5 5.5"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    sort: '<path d="M7.5 5v14M7.5 19l-3.25-3.25M7.5 19l3.25-3.25M16.5 19V5M16.5 5l-3.25 3.25M16.5 5l3.25 3.25"/>',
    eye: '<circle class="t" cx="12" cy="12" r="3"/><path d="M2.75 12S6.25 5.75 12 5.75 21.25 12 21.25 12 17.75 18.25 12 18.25 2.75 12 2.75 12z"/><circle cx="12" cy="12" r="3"/>',
    image: '<path class="t" d="m3.5 17 5-5 4.25 4.25 2.5-2.5 5.25 5.25H5.5a2 2 0 0 1-2-2z"/><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="15.25" cy="9" r="1.5"/><path d="m3.5 17 5-5 4.25 4.25M12.75 16.25l2.5-2.5 5.25 5.25"/>',
    basket: '<g transform="translate(.5 1.2) scale(.058)"><path fill="currentColor" stroke="none" d="M368.813 227.556C364.537 261.171 356.735 296.823 343.769 342.188C338.38 357.995 322.932 369.405 306.373 370.004H90.4033C73.6901 369.405 58.2603 357.978 52.8545 342.188C39.9044 296.836 32.1034 261.187 27.8096 227.556C29.0583 227.693 30.2903 227.795 31.5391 227.812C86.8803 228.753 142.594 229.215 198.329 229.215C254.047 229.215 309.777 228.736 365.101 227.812C366.332 227.795 367.582 227.693 368.813 227.556ZM338.364 293.896C335.987 293.331 333.608 294.803 333.044 297.181L325.141 330.606C323.96 335.601 321.292 340.46 317.392 344.634C315.732 346.413 315.835 349.201 317.614 350.878C318.47 351.665 319.547 352.059 320.625 352.059C321.805 352.059 323.003 351.597 323.858 350.656C328.802 345.353 332.207 339.126 333.746 332.643L341.666 299.216C342.23 296.855 340.759 294.46 338.364 293.896ZM104.636 245.979C103.661 245.98 102.686 246.065 101.729 246.219C92.1147 247.741 85.0149 256.619 85.9043 266.011C88.1793 289.996 91.9774 314.081 97.2461 337.586C99.0937 345.78 106.757 351.733 115.499 351.733C116.474 351.733 117.449 351.648 118.407 351.494C128.004 349.972 135.103 341.093 134.23 331.702C131.955 307.717 128.158 283.631 122.89 260.127C121.059 251.933 113.377 245.979 104.636 245.979ZM198.328 245.124C188.595 245.124 180.195 252.788 179.596 262.196C178.073 286.23 178.073 310.626 179.596 334.661C180.194 344.087 188.594 351.733 198.328 351.733C208.044 351.733 216.443 344.069 217.042 334.661C218.564 310.61 218.564 286.231 217.042 262.196C216.46 252.788 208.061 245.124 198.328 245.124ZM292.022 245.979C283.281 245.979 275.617 251.915 273.77 260.126C268.501 283.63 264.686 307.718 262.428 331.702C261.556 341.076 268.655 349.955 278.252 351.478C279.21 351.631 280.185 351.717 281.16 351.717C289.902 351.717 297.583 345.763 299.413 337.569C304.665 314.083 308.479 289.994 310.754 266.011C311.643 256.619 304.544 247.741 294.931 246.219C293.973 246.065 292.998 245.979 292.022 245.979ZM138.795 139.32C178.349 139.081 218.361 139.081 257.86 139.32C265.062 150.747 272.47 162.089 280.15 173.396C284.821 180.136 292.758 184.157 301.414 184.174C306.05 184.174 310.583 182.976 314.5 180.718C326.03 174.063 330.906 159.078 325.329 147.274C324.149 144.811 322.934 142.364 321.736 139.918C336.174 140.089 350.665 140.295 364.966 140.552C378.822 140.809 393.055 150.798 394.834 161.541C397.263 176.184 397.262 183.336 394.833 197.979C393.054 208.722 378.821 218.73 364.965 218.986C254.387 220.851 142.25 220.851 31.6904 218.986C17.8341 218.713 3.60173 208.722 1.82227 197.979C-0.606888 183.336 -0.606874 176.185 1.82227 161.542C3.60114 150.799 17.8338 140.791 31.6904 140.552C46.0256 140.312 60.5321 140.107 74.9189 139.919C73.7215 142.382 72.507 144.845 71.3096 147.309C65.75 159.061 70.6084 174.063 82.1553 180.718C86.0726 182.976 90.5892 184.174 95.2422 184.174C103.881 184.174 111.853 180.137 116.54 173.362C124.204 162.072 131.61 150.73 138.795 139.32ZM22.6943 194.335C20.7274 192.915 17.9561 193.36 16.5361 195.327C15.0992 197.294 15.5611 200.065 17.5283 201.485C24.85 206.788 33.9332 209.936 42.418 210.073C65.3042 210.45 88.4861 210.758 111.375 210.997H111.427C113.856 210.997 115.821 209.047 115.821 206.635C115.855 204.189 113.905 202.187 111.459 202.17C88.6077 201.93 65.427 201.64 42.5723 201.246C35.8492 201.127 28.5963 198.612 22.6943 194.335ZM220.158 0.0195312C225.906 0.0195312 231.141 2.61984 234.151 6.96484C265.696 53.4074 292.914 100.573 317.376 151.088C320.951 158.666 317.616 168.742 310.089 173.087C307.506 174.575 304.511 175.362 301.415 175.362C295.667 175.362 290.433 172.745 287.422 168.417C255.895 121.939 228.66 74.7917 204.215 24.2939C200.622 16.716 203.958 6.64003 211.485 2.29492C214.069 0.806714 217.062 0.0195859 220.158 0.0195312ZM176.499 0C179.596 0 182.589 0.787199 185.172 2.27539C192.699 6.62054 196.018 16.696 192.46 24.2402C167.997 74.773 140.763 121.934 109.253 168.363C106.242 172.743 100.991 175.343 95.2432 175.343C92.1466 175.343 89.1524 174.556 86.5693 173.067C79.0424 168.722 75.7065 158.647 79.2646 151.12C103.745 100.57 130.979 53.4089 162.489 6.97949C165.5 2.60018 170.751 1.33384e-05 176.499 0Z"/></g>',
    share: '<circle class="t" cx="17.5" cy="5.75" r="2.5"/><circle class="t" cx="6.5" cy="12" r="2.5"/><circle class="t" cx="17.5" cy="18.25" r="2.5"/><circle cx="17.5" cy="5.75" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.25" r="2.5"/><path d="m8.7 10.8 6.6-3.85M8.7 13.2l6.6 3.85"/>',
    alert: '<path class="t" d="M12 3.75 21 19.5H3z"/><path d="M10.7 4.5a1.5 1.5 0 0 1 2.6 0l7.9 13.75a1.5 1.5 0 0 1-1.3 2.25H4.1a1.5 1.5 0 0 1-1.3-2.25zM12 9.5v4.25M12 16.75v.01"/>',
    sparkle: '<path class="t" d="M11 3.5c.55 4.45 2.05 5.95 6.5 6.5-4.45.55-5.95 2.05-6.5 6.5-.55-4.45-2.05-5.95-6.5-6.5 4.45-.55 5.95-2.05 6.5-6.5z"/><path d="M11 3.5c.55 4.45 2.05 5.95 6.5 6.5-4.45.55-5.95 2.05-6.5 6.5-.55-4.45-2.05-5.95-6.5-6.5 4.45-.55 5.95-2.05 6.5-6.5zM18.5 15c.25 1.75.85 2.35 2.5 2.5-1.65.25-2.25.85-2.5 2.5-.25-1.65-.85-2.25-2.5-2.5 1.65-.15 2.25-.75 2.5-2.5z"/>',
    leaf: '<path class="t" d="M5.25 18.75C5.25 11 10 5.25 19.75 5.25c0 9.75-5.75 14.5-13.5 14.5z"/><path d="M5.25 18.75C5.25 11 10 5.25 19.75 5.25c0 9.75-5.75 14.5-13.5 14.5zM5.25 18.75l7.5-7.5"/>',
    shield: '<path class="t" d="M12 3.25 4.75 6v5.5c0 4.4 3.1 8 7.25 9.25 4.15-1.25 7.25-4.85 7.25-9.25V6z"/><path d="M12 3.25 4.75 6v5.5c0 4.4 3.1 8 7.25 9.25 4.15-1.25 7.25-4.85 7.25-9.25V6z"/><path d="m9.25 12 2 2 3.75-3.85"/>',
    refresh: '<path d="M4.75 12a7.25 7.25 0 0 1 12.6-4.9L19.5 9.5M19.5 4.75V9.5h-4.75M19.25 12a7.25 7.25 0 0 1-12.6 4.9L4.5 14.5M4.5 19.25V14.5h4.75"/>',
    chat: '<path class="t" d="M4.25 6.25a2 2 0 0 1 2-2h11.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5l-5.25 4z"/><path d="M4.25 6.25a2 2 0 0 1 2-2h11.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5l-5.25 4zM8.5 9.25h7M8.5 12.25h4.5"/>',
    copy: '<rect class="t" x="8.25" y="8.25" width="11.5" height="11.5" rx="2.25"/><rect x="8.25" y="8.25" width="11.5" height="11.5" rx="2.25"/><path d="M15.75 8.25V6.5a2.25 2.25 0 0 0-2.25-2.25h-7A2.25 2.25 0 0 0 4.25 6.5v7a2.25 2.25 0 0 0 2.25 2.25h1.75"/>',
    note: '<path class="t" d="M14.75 3.75v4.5h4.5"/><path d="M5.25 5.75a2 2 0 0 1 2-2h7.5l4.5 4.5v10a2 2 0 0 1-2 2H7.25a2 2 0 0 1-2-2z"/><path d="M14.75 3.75v4.5h4.5M8.75 12.5h6.5M8.75 16h4.5"/>',
    lock: '<rect class="t" x="5" y="10.25" width="14" height="10" rx="2.5"/><rect x="5" y="10.25" width="14" height="10" rx="2.5"/><path d="M8 10.25V7.75a4 4 0 0 1 8 0v2.5M12 14.25v2"/>',
    insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor"/>',
    fb: '<path d="M14.5 8.5H16V5h-2.5C11 5 10 6.6 10 9v2H8v3.5h2V21h3.5v-6.5H16l.5-3.5h-3V9.2c0-.5.3-.7 1-.7z"/>',
    tiktok: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.5 2.7 2.3 4.3 5 4.5"/>',
    xsoc: '<path d="M5 4.5 19 19.5M19 4.5l-5.6 6.1M10.6 13.4 5 19.5"/>',
    youtube: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor"/>',
    snapchat: '<path d="M12 4c2.8 0 4.5 2 4.5 4.6v2.2l1.8-.6.4 1.3-2.2 1c.6 1.8 1.9 3 3.5 3.5l-.3 1.2c-.8.2-1.5.3-2 .6-.3.4-.3 1.1-.7 1.3-.5.2-1.3-.3-2.4 0-1 .3-1.6 1.4-2.6 1.4s-1.6-1.1-2.6-1.4c-1.1-.3-1.9.2-2.4 0-.4-.2-.4-.9-.7-1.3-.5-.3-1.2-.4-2-.6L3.8 16c1.6-.5 2.9-1.7 3.5-3.5l-2.2-1 .4-1.3 1.8.6V8.6C7.5 6 9.2 4 12 4z"/>',
    linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V17M8 7.5v.01M11.5 17v-6.5M11.5 13.2c0-1.6 1-2.7 2.4-2.7s2.1 1 2.1 2.6V17"/>',
    whatsapp: '<path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6z"/><path d="M9.2 8.6c.2-.4.6-.4.8 0l.6 1.4c.1.3 0 .5-.2.7l-.4.4c.5 1 1.3 1.8 2.3 2.3l.4-.4c.2-.2.5-.3.7-.2l1.4.6c.4.2.4.6 0 .8-.6.6-1.5.8-2.3.5a7 7 0 0 1-3.8-3.8c-.3-.8-.1-1.7.5-2.3z"/>',
    web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.5 5.2 3.5 8.5s-1.1 6.2-3.5 8.5c-2.4-2.3-3.5-5.2-3.5-8.5S9.6 5.8 12 3.5z"/>',
    google: '<path d="M20.5 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h4.8a4.2 4.2 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.6-3.9 2.6-6.6z"/><path d="M12 21c2.4 0 4.5-.8 5.9-2.2L15 16.6c-.8.6-1.8.9-3 .9-2.3 0-4.3-1.6-5-3.7H4v2.3A9 9 0 0 0 12 21z"/><path d="M7 13.8a5.4 5.4 0 0 1 0-3.6V7.9H4a9 9 0 0 0 0 8.2z"/><path d="M12 6.5c1.3 0 2.5.5 3.4 1.3L18 5.3A9 9 0 0 0 4 7.9l3 2.3c.7-2.1 2.7-3.7 5-3.7z"/>',
    apple: '<path d="M16.4 12.6c0-2.2 1.8-3.2 1.9-3.3-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8-.7 0-1.7-.8-2.9-.8-1.5 0-2.9.9-3.6 2.2-1.6 2.7-.4 6.7 1.1 8.9.8 1.1 1.6 2.3 2.8 2.2 1.1 0 1.6-.7 2.9-.7s1.7.7 2.9.7 2-1.1 2.7-2.2c.9-1.2 1.2-2.4 1.2-2.5-.1 0-2.5-.9-2.5-3.6zM14.2 6c.6-.8 1-1.8.9-2.8-.9 0-2 .6-2.6 1.4-.6.6-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.3z"/>'
  };
  // Brand "pop" icons: chunky, rounded, sticker-like, with a filled accent (.a) and a tinted body (.t).
  // Used for shopping and account icons when the theme switch "brandicons" is on.
  var POP_ICONS = {
    ticket: '<path class="t" d="M4.25 6.5h15.5c.7 0 1.25.55 1.25 1.25v2a2.25 2.25 0 0 0 0 4.5v2c0 .7-.55 1.25-1.25 1.25H4.25C3.55 17.5 3 16.95 3 16.25v-2a2.25 2.25 0 0 0 0-4.5v-2c0-.7.55-1.25 1.25-1.25z"/><path d="M4.25 6.5h15.5c.7 0 1.25.55 1.25 1.25v2a2.25 2.25 0 0 0 0 4.5v2c0 .7-.55 1.25-1.25 1.25H4.25C3.55 17.5 3 16.95 3 16.25v-2a2.25 2.25 0 0 0 0-4.5v-2c0-.7.55-1.25 1.25-1.25z"/><path d="M15.25 7.25v9.5" stroke-dasharray="1.4 2"/><path class="a" d="m9.25 8.9.95 1.95 2.15.3-1.55 1.5.37 2.13-1.92-1-1.92 1 .37-2.13-1.55-1.5 2.15-.3z"/>',
    tag: '<path class="t" d="M3.5 5v6.2c0 .55.2 1.05.6 1.45l7.55 7.55a1.6 1.6 0 0 0 2.3 0l6.1-6.1a1.6 1.6 0 0 0 0-2.3L12.5 4.25a2 2 0 0 0-1.4-.6H4.85c-.75 0-1.35.6-1.35 1.35z"/><path d="M3.5 5v6.2c0 .55.2 1.05.6 1.45l7.55 7.55a1.6 1.6 0 0 0 2.3 0l6.1-6.1a1.6 1.6 0 0 0 0-2.3L12.5 4.25a2 2 0 0 0-1.4-.6H4.85c-.75 0-1.35.6-1.35 1.35z"/><circle cx="7.6" cy="7.6" r="1.25"/><path d="m10.6 15.6 4.6-4.6"/><circle class="a" cx="11.2" cy="11.6" r="1.05"/><circle class="a" cx="14.6" cy="15" r="1.05"/>',
    box: '<path class="t" d="M4.25 10.25h15.5v8.25a2 2 0 0 1-2 2H6.25a2 2 0 0 1-2-2z"/><path d="M4.25 10.25h15.5v8.25a2 2 0 0 1-2 2H6.25a2 2 0 0 1-2-2zM3 7.75c0-.55.45-1 1-1h16c.55 0 1 .45 1 1v2.5H3zM12 6.75v13.75"/><path class="a" d="M12 6.75C10.9 4.4 7.6 3.9 7.6 5.6c0 1.2 2.2 1.15 4.4 1.15zm0 0c1.1-2.35 4.4-2.85 4.4-1.15 0 1.2-2.2 1.15-4.4 1.15z"/>'
  };
  // Basket (cart) icon, a solid shape in currentColor
  function basketIcon(cls) {
    return '<span class="i i--basket ' + (cls || "") + '" aria-hidden="true"><svg viewBox="0 0 397 371" fill="currentColor"><path d="M368.813 227.556C364.537 261.171 356.735 296.823 343.769 342.188C338.38 357.995 322.932 369.405 306.373 370.004H90.4033C73.6901 369.405 58.2603 357.978 52.8545 342.188C39.9044 296.836 32.1034 261.187 27.8096 227.556C29.0583 227.693 30.2903 227.795 31.5391 227.812C86.8803 228.753 142.594 229.215 198.329 229.215C254.047 229.215 309.777 228.736 365.101 227.812C366.332 227.795 367.582 227.693 368.813 227.556ZM338.364 293.896C335.987 293.331 333.608 294.803 333.044 297.181L325.141 330.606C323.96 335.601 321.292 340.46 317.392 344.634C315.732 346.413 315.835 349.201 317.614 350.878C318.47 351.665 319.547 352.059 320.625 352.059C321.805 352.059 323.003 351.597 323.858 350.656C328.802 345.353 332.207 339.126 333.746 332.643L341.666 299.216C342.23 296.855 340.759 294.46 338.364 293.896ZM104.636 245.979C103.661 245.98 102.686 246.065 101.729 246.219C92.1147 247.741 85.0149 256.619 85.9043 266.011C88.1793 289.996 91.9774 314.081 97.2461 337.586C99.0937 345.78 106.757 351.733 115.499 351.733C116.474 351.733 117.449 351.648 118.407 351.494C128.004 349.972 135.103 341.093 134.23 331.702C131.955 307.717 128.158 283.631 122.89 260.127C121.059 251.933 113.377 245.979 104.636 245.979ZM198.328 245.124C188.595 245.124 180.195 252.788 179.596 262.196C178.073 286.23 178.073 310.626 179.596 334.661C180.194 344.087 188.594 351.733 198.328 351.733C208.044 351.733 216.443 344.069 217.042 334.661C218.564 310.61 218.564 286.231 217.042 262.196C216.46 252.788 208.061 245.124 198.328 245.124ZM292.022 245.979C283.281 245.979 275.617 251.915 273.77 260.126C268.501 283.63 264.686 307.718 262.428 331.702C261.556 341.076 268.655 349.955 278.252 351.478C279.21 351.631 280.185 351.717 281.16 351.717C289.902 351.717 297.583 345.763 299.413 337.569C304.665 314.083 308.479 289.994 310.754 266.011C311.643 256.619 304.544 247.741 294.931 246.219C293.973 246.065 292.998 245.979 292.022 245.979ZM138.795 139.32C178.349 139.081 218.361 139.081 257.86 139.32C265.062 150.747 272.47 162.089 280.15 173.396C284.821 180.136 292.758 184.157 301.414 184.174C306.05 184.174 310.583 182.976 314.5 180.718C326.03 174.063 330.906 159.078 325.329 147.274C324.149 144.811 322.934 142.364 321.736 139.918C336.174 140.089 350.665 140.295 364.966 140.552C378.822 140.809 393.055 150.798 394.834 161.541C397.263 176.184 397.262 183.336 394.833 197.979C393.054 208.722 378.821 218.73 364.965 218.986C254.387 220.851 142.25 220.851 31.6904 218.986C17.8341 218.713 3.60173 208.722 1.82227 197.979C-0.606888 183.336 -0.606874 176.185 1.82227 161.542C3.60114 150.799 17.8338 140.791 31.6904 140.552C46.0256 140.312 60.5321 140.107 74.9189 139.919C73.7215 142.382 72.507 144.845 71.3096 147.309C65.75 159.061 70.6084 174.063 82.1553 180.718C86.0726 182.976 90.5892 184.174 95.2422 184.174C103.881 184.174 111.853 180.137 116.54 173.362C124.204 162.072 131.61 150.73 138.795 139.32ZM22.6943 194.335C20.7274 192.915 17.9561 193.36 16.5361 195.327C15.0992 197.294 15.5611 200.065 17.5283 201.485C24.85 206.788 33.9332 209.936 42.418 210.073C65.3042 210.45 88.4861 210.758 111.375 210.997H111.427C113.856 210.997 115.821 209.047 115.821 206.635C115.855 204.189 113.905 202.187 111.459 202.17C88.6077 201.93 65.427 201.64 42.5723 201.246C35.8492 201.127 28.5963 198.612 22.6943 194.335ZM220.158 0.0195312C225.906 0.0195312 231.141 2.61984 234.151 6.96484C265.696 53.4074 292.914 100.573 317.376 151.088C320.951 158.666 317.616 168.742 310.089 173.087C307.506 174.575 304.511 175.362 301.415 175.362C295.667 175.362 290.433 172.745 287.422 168.417C255.895 121.939 228.66 74.7917 204.215 24.2939C200.622 16.716 203.958 6.64003 211.485 2.29492C214.069 0.806714 217.062 0.0195859 220.158 0.0195312ZM176.499 0C179.596 0 182.589 0.787199 185.172 2.27539C192.699 6.62054 196.018 16.696 192.46 24.2402C167.997 74.773 140.763 121.934 109.253 168.363C106.242 172.743 100.991 175.343 95.2432 175.343C92.1466 175.343 89.1524 174.556 86.5693 173.067C79.0424 168.722 75.7065 158.647 79.2646 151.12C103.745 100.57 130.979 53.4089 162.489 6.97949C165.5 2.60018 170.751 1.33384e-05 176.499 0Z"/></svg></span>';
  }
  // Brand illustration kit (used only when the theme switch "brandicons" is on): navy outline, #7BC4BE cyan, cream, orange and raspberry
  var KIT_ICONS = {
      "box": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M4 10h16v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z\"/><path fill=\"#FCEBD9\" d=\"M3 7.5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1V10H3z\"/><path fill=\"#E0094F\" d=\"M12 6.5c-1.2-2.6-4.6-3.1-4.6-1.2 0 1.3 2.4 1.2 4.6 1.2zm0 0c1.2-2.6 4.6-3.1 4.6-1.2 0 1.3-2.4 1.2-4.6 1.2z\"/><circle fill=\"#FCEBD9\" cx=\"12\" cy=\"15.2\" r=\"2.6\"/></g><g stroke=\"none\"><circle fill=\"#E0094F\" cx=\"12\" cy=\"15.2\" r=\"1.15\"/></g>",
      "pin": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#FCEBD9\" d=\"M2.5 20 8 17.5l8 2.5 5.5-2.5V12L16 14.5 8 12l-5.5 2.5z\"/><path fill=\"#E0094F\" d=\"M12 16.5s-5-4.3-5-8.3a5 5 0 0 1 10 0c0 4-5 8.3-5 8.3z\"/><circle fill=\"#FCEBD9\" cx=\"12\" cy=\"8.2\" r=\"2\"/></g>",
      "fav": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#E0094F\" d=\"M12 20s-7.5-4.6-9-9.2C2 7.8 4.1 5 7.2 5c2 0 3.5 1.1 4.8 2.8C13.3 6.1 14.8 5 16.8 5c3.1 0 5.2 2.8 4.2 5.8-1.5 4.6-9 9.2-9 9.2z\"/></g><g stroke=\"none\"><ellipse fill=\"#FCEBD9\" cx=\"7.4\" cy=\"9\" rx=\"1.4\" ry=\".8\" transform=\"rotate(-38 7.4 9)\"/></g>",
      "profile": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M4.5 20.5c.6-4 3.6-6.3 7.5-6.3s6.9 2.3 7.5 6.3z\"/><circle fill=\"#FCEBD9\" cx=\"12\" cy=\"8\" r=\"4.1\"/></g>",
      "grid": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#7BC4BE\" x=\"3.5\" y=\"3.5\" width=\"7.5\" height=\"7.5\" rx=\"2\"/><rect fill=\"#F7913A\" x=\"13\" y=\"3.5\" width=\"7.5\" height=\"7.5\" rx=\"2\"/><rect fill=\"#FCEBD9\" x=\"3.5\" y=\"13\" width=\"7.5\" height=\"7.5\" rx=\"2\"/><rect fill=\"#E0094F\" x=\"13\" y=\"13\" width=\"7.5\" height=\"7.5\" rx=\"2\"/></g>",
      "logout": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M4.5 3.5h9a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-9z\"/><circle fill=\"#FCEBD9\" cx=\"11.6\" cy=\"12.2\" r=\".9\"/></g><g stroke=\"none\"><path fill=\"#E0094F\" stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" d=\"M13.8 10.3h3.6V7.7l4.3 4.4-4.3 4.4v-2.6h-3.6z\"/></g>",
      "truck": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#FCEBD9\" x=\"2.5\" y=\"6\" width=\"11.5\" height=\"10\" rx=\"1.5\"/><path fill=\"#7BC4BE\" d=\"M14 9h3.6l3.4 3.5V16h-7z\"/><path fill=\"#FCEBD9\" d=\"M15.3 10.3h2l1.8 1.9h-3.8z\"/><circle fill=\"#1B2F6E\" cx=\"7\" cy=\"17.4\" r=\"2.1\"/><circle fill=\"#1B2F6E\" cx=\"17\" cy=\"17.4\" r=\"2.1\"/></g><g stroke=\"none\"><circle fill=\"#FCEBD9\" cx=\"7\" cy=\"17.4\" r=\".8\"/><circle fill=\"#FCEBD9\" cx=\"17\" cy=\"17.4\" r=\".8\"/><circle fill=\"#E0094F\" cx=\"8.2\" cy=\"11\" r=\"1.8\"/></g>",
      "instant": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#E0094F\" x=\"4\" y=\"10.3\" width=\"5.4\" height=\"1.65\" rx=\".82\"/><rect fill=\"#E0094F\" x=\"1.9\" y=\"12.9\" width=\"5.4\" height=\"1.65\" rx=\".82\"/><rect fill=\"#E0094F\" x=\"4\" y=\"15.5\" width=\"5.4\" height=\"1.65\" rx=\".82\"/><circle fill=\"#7BC4BE\" cx=\"14.6\" cy=\"12\" r=\"7.6\"/><circle fill=\"#FCEBD9\" cx=\"14.6\" cy=\"12\" r=\"5.25\"/><path fill=\"none\" stroke-width=\"1\" d=\"M14.60 8.20L14.60 7.30M17.43 9.17L17.85 8.75M18.40 12.00L19.30 12.00M17.43 14.83L17.85 15.25M14.60 15.80L14.60 16.70M11.77 14.83L11.35 15.25M10.80 12.00L9.90 12.00M11.77 9.17L11.35 8.75\"/><path fill=\"none\" stroke-width=\"1.25\" d=\"M14.6 12L17.00 9.60\"/><circle fill=\"#E0094F\" cx=\"14.6\" cy=\"12\" r=\"1.05\"/></g>",
      "calendar": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#7BC4BE\" x=\"2.5\" y=\"5\" width=\"15.5\" height=\"14\" rx=\"2.2\"/><rect fill=\"#E0094F\" x=\"5.6\" y=\"3\" width=\"1.8\" height=\"4\" rx=\".9\"/><rect fill=\"#E0094F\" x=\"13.1\" y=\"3\" width=\"1.8\" height=\"4\" rx=\".9\"/><circle fill=\"#F7913A\" cx=\"17.6\" cy=\"17\" r=\"4.7\"/><circle fill=\"#FCEBD9\" cx=\"17.6\" cy=\"17\" r=\"3.1\"/><path fill=\"none\" d=\"M17.6 15.2V17l1.3.9\"/></g><g stroke=\"none\"><g fill=\"#FCEBD9\"><rect x=\"5\" y=\"9.4\" width=\"2.4\" height=\"2\" rx=\".5\"/><rect x=\"9\" y=\"9.4\" width=\"2.4\" height=\"2\" rx=\".5\"/><rect x=\"13\" y=\"9.4\" width=\"2.4\" height=\"2\" rx=\".5\"/><rect x=\"5\" y=\"13.2\" width=\"2.4\" height=\"2\" rx=\".5\"/><rect x=\"9\" y=\"13.2\" width=\"2.4\" height=\"2\" rx=\".5\"/></g></g>",
      "store": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M4.5 11h15v8.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1z\"/><rect fill=\"#FCEBD9\" x=\"6.5\" y=\"13.3\" width=\"5\" height=\"3.6\" rx=\".8\"/><rect fill=\"#F7913A\" x=\"13.4\" y=\"13.3\" width=\"3.9\" height=\"7.2\"/><path fill=\"#E0094F\" d=\"M3.5 7 5 3.5h14L20.5 7v1.4a2 2 0 0 1-4 0 2 2 0 0 1-4.5 0 2 2 0 0 1-4.5 0 2 2 0 0 1-4 0z\"/><path fill=\"none\" d=\"M7.6 3.5 7 8.5M12 3.5v5M16.4 3.5l.6 5\"/></g>",
      "refresh": "<path fill=\"none\" stroke=\"#1B2F6E\" stroke-width=\"4.4\" stroke-linecap=\"round\" d=\"M5.62 10.29A6.6 6.6 0 0 1 17.41 8.21M18.38 13.71A6.6 6.6 0 0 1 6.59 15.79\"/><path fill=\"none\" stroke=\"#7BC4BE\" stroke-width=\"2.2\" stroke-linecap=\"round\" d=\"M5.62 10.29A6.6 6.6 0 0 1 17.41 8.21\"/><path fill=\"none\" stroke=\"#E0094F\" stroke-width=\"2.2\" stroke-linecap=\"round\" d=\"M18.38 13.71A6.6 6.6 0 0 1 6.59 15.79\"/><path fill=\"#7BC4BE\" stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" d=\"M19.95 6.44L19.64 11.41L14.87 9.99z\"/><path fill=\"#E0094F\" stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" d=\"M4.05 17.56L4.36 12.59L9.13 14.01z\"/>",
      "gift": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#7BC4BE\" x=\"4.5\" y=\"11\" width=\"15\" height=\"9.5\" rx=\"1.5\"/><rect fill=\"#FCEBD9\" x=\"3.5\" y=\"7.5\" width=\"17\" height=\"3.5\" rx=\"1\"/><path fill=\"#E0094F\" d=\"M10.8 7.5h2.4v13h-2.4z\"/><path fill=\"#E0094F\" d=\"M12 7.5C10.8 5 7.3 4.5 7.3 6.3c0 1.3 2.5 1.2 4.7 1.2zm0 0c1.2-2.5 4.7-3 4.7-1.2 0 1.3-2.5 1.2-4.7 1.2z\"/></g>",
      "tag": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M3.5 5v6.2c0 .55.2 1.05.6 1.45l7.55 7.55a1.6 1.6 0 0 0 2.3 0l6.1-6.1a1.6 1.6 0 0 0 0-2.3L12.5 4.25a2 2 0 0 0-1.4-.6H4.85c-.75 0-1.35.6-1.35 1.35z\"/><circle fill=\"#FCEBD9\" cx=\"7.6\" cy=\"7.6\" r=\"1.4\"/></g><g stroke=\"none\"><g fill=\"#E0094F\"><circle cx=\"11\" cy=\"11.6\" r=\"1.1\"/><circle cx=\"14.6\" cy=\"15.2\" r=\"1.1\"/></g><path fill=\"none\" stroke=\"#E0094F\" stroke-width=\"1.4\" stroke-linecap=\"round\" d=\"m10.5 15.9 4.6-4.6\"/></g>",
      "route": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"none\" stroke-dasharray=\"1.6 1.8\" d=\"M5.5 19.5c3 0 2.5-4.5 6-4.5s4.5 3 7.5 3\"/><circle fill=\"#F7913A\" cx=\"19\" cy=\"18\" r=\"1.7\"/><path fill=\"#E0094F\" d=\"M7.5 13s-3.9-3.2-3.9-6.1a3.9 3.9 0 0 1 7.8 0c0 2.9-3.9 6.1-3.9 6.1z\"/><circle fill=\"#FCEBD9\" cx=\"7.5\" cy=\"6.9\" r=\"1.5\"/></g>",
      "cash": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#7BC4BE\" x=\"2.5\" y=\"6\" width=\"19\" height=\"12\" rx=\"1.8\"/><path fill=\"#F7913A\" d=\"M2.5 9.6A3.6 3.6 0 0 0 6.1 6H4.3a1.8 1.8 0 0 0-1.8 1.8zM21.5 9.6A3.6 3.6 0 0 1 17.9 6h1.8a1.8 1.8 0 0 1 1.8 1.8zM2.5 14.4A3.6 3.6 0 0 1 6.1 18H4.3a1.8 1.8 0 0 1-1.8-1.8zM21.5 14.4A3.6 3.6 0 0 0 17.9 18h1.8a1.8 1.8 0 0 0 1.8-1.8z\"/><circle fill=\"#FCEBD9\" cx=\"12\" cy=\"12\" r=\"3.7\"/></g><g stroke=\"none\"><path fill=\"none\" stroke=\"#E0094F\" stroke-width=\"1.3\" stroke-linecap=\"round\" d=\"M13.2 10.6c-.3-.5-.8-.7-1.3-.7-.7 0-1.3.4-1.3 1s.6.8 1.3 1 1.4.4 1.4 1.1-.6 1.1-1.4 1.1c-.6 0-1.1-.3-1.4-.8M11.95 9.1v.8M11.95 14.2v.8\"/></g>",
      "card": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><rect fill=\"#7BC4BE\" x=\"2.5\" y=\"5.5\" width=\"19\" height=\"13\" rx=\"2\"/><rect fill=\"#F7913A\" x=\"5\" y=\"8.4\" width=\"4\" height=\"3.2\" rx=\".7\"/><path fill=\"none\" d=\"M5 15.4h2.5M9 15.4h2.5M16.8 9a2 2 0 0 1 0 2.6M18.4 8a3.5 3.5 0 0 1 0 4.6\"/></g><g stroke=\"none\"><circle fill=\"#E0094F\" cx=\"17.6\" cy=\"15.3\" r=\"1.4\"/></g>",
      "chat": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M19 9.5h1a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-.5v2.6L16.4 18H12a1.5 1.5 0 0 1-1.5-1.5V15\"/><path fill=\"#FCEBD9\" d=\"M4.5 3.8h12a2.5 2.5 0 0 1 2.5 2.5v6a2.5 2.5 0 0 1-2.5 2.5H9.2L5.8 17.7v-2.9H4.5A2.5 2.5 0 0 1 2 12.3v-6a2.5 2.5 0 0 1 2.5-2.5z\"/></g><g stroke=\"none\"><g fill=\"#E0094F\"><circle cx=\"7\" cy=\"9.3\" r=\"1.05\"/><circle cx=\"10.5\" cy=\"9.3\" r=\"1.05\"/><circle cx=\"14\" cy=\"9.3\" r=\"1.05\"/></g></g>",
      "bell": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#FCEBD9\" d=\"M5.5 16.5c1.2-1 1.5-2.4 1.5-4.5V10a5 5 0 0 1 10 0v2c0 2.1.3 3.5 1.5 4.5z\"/><path fill=\"#F7913A\" d=\"M4.5 16.5h15v1.4a.7.7 0 0 1-.7.7H5.2a.7.7 0 0 1-.7-.7z\"/><path fill=\"#FCEBD9\" d=\"M10 18.6a2 2 0 0 0 4 0\"/><circle fill=\"#E0094F\" cx=\"16.9\" cy=\"5.6\" r=\"2.3\"/></g>",
      "clock": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><circle fill=\"#7BC4BE\" cx=\"12\" cy=\"12\" r=\"9\"/><circle fill=\"#FCEBD9\" cx=\"12\" cy=\"12\" r=\"6.5\"/><path fill=\"none\" d=\"M12 8.2V12l2.6 1.6\"/></g><g stroke=\"none\"><circle fill=\"#E0094F\" cx=\"12\" cy=\"12\" r=\"1\"/></g>",
      "phone": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#7BC4BE\" d=\"M6.6 3.5h2.6l1.6 4.2-2 1.5a10.5 10.5 0 0 0 6 6l1.5-2 4.2 1.6v2.6a2 2 0 0 1-2.1 2A16 16 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1z\"/></g><g stroke=\"none\"><path fill=\"none\" stroke=\"#E0094F\" stroke-width=\"1.5\" stroke-linecap=\"round\" d=\"M14.5 3.6a6 6 0 0 1 5.9 5.9M14.5 6.7a2.9 2.9 0 0 1 2.8 2.8\"/></g>",
      "ticket": "<g stroke=\"#1B2F6E\" stroke-width=\"1.15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#FCEBD9\" transform=\"rotate(-12 12 9)\" d=\"M5 4.5h14a1 1 0 0 1 1 1v1.8a1.7 1.7 0 0 0 0 3.4v1.8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-1.8a1.7 1.7 0 0 0 0-3.4V5.5a1 1 0 0 1 1-1z\"/><path fill=\"#7BC4BE\" d=\"M4.5 9h15a1 1 0 0 1 1 1v2.2a2 2 0 0 0 0 4v2.3a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2.3a2 2 0 0 0 0-4V10a1 1 0 0 1 1-1z\"/><path fill=\"none\" stroke=\"#FCEBD9\" stroke-width=\"1.3\" stroke-dasharray=\"1.2 1.5\" d=\"M15.5 10.6v7.3\"/></g><g stroke=\"none\"><path fill=\"#E0094F\" d=\"m9.4 11 .9 1.85 2.05.3-1.48 1.44.35 2.03-1.82-.96-1.82.96.35-2.03-1.48-1.44 2.05-.3z\"/></g>"
  };
  // Line versions for names the kit adds, so every icon has the same single-colour style
  if (!ICONS.fav) ICONS.fav = ICONS.heart;
  if (!ICONS.profile) ICONS.profile = ICONS.user;
  if (!ICONS.instant) ICONS.instant = ICONS.bolt;
  if (!ICONS.route) ICONS.route = '<path d="M5.5 19.5c3 0 2.5-4.5 6-4.5s4.5 3 7-1"/><circle class="t" cx="18.5" cy="7" r="2.75"/><circle cx="18.5" cy="7" r="2.75"/><circle cx="5.5" cy="19.5" r="1.5"/>';
  if (!ICONS.bell) ICONS.bell = '<path class="t" d="M6 16.5c1-1 1.25-2.4 1.25-4.5V10a4.75 4.75 0 0 1 9.5 0v2c0 2.1.25 3.5 1.25 4.5z"/><path d="M6 16.5c1-1 1.25-2.4 1.25-4.5V10a4.75 4.75 0 0 1 9.5 0v2c0 2.1.25 3.5 1.25 4.5zM10 19.25a2.1 2.1 0 0 0 4 0"/>';
  // The coloured illustration kit only applies when the theme switch "brandicons" is on
  if (document.documentElement.getAttribute("data-ly-brandicons") === "on") Object.keys(KIT_ICONS).forEach(function (k) { ICONS[k] = KIT_ICONS[k]; delete POP_ICONS[k]; });
  function icon(name, cls) {
    var pop = POP_ICONS[name] && document.documentElement.getAttribute("data-ly-brandicons") === "on";
    return '<span class="i ' + (pop ? "i--pop " : "") + (cls || "") + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (pop ? "1.7" : "1.5") + '" stroke-linecap="round" stroke-linejoin="round">' + ((pop ? POP_ICONS[name] : ICONS[name]) || ICONS.image) + "</svg></span>";
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll("[data-i]").forEach(function (el) {
      if (el.dataset.iDone) return;
      el.dataset.iDone = "1";
      el.outerHTML = icon(el.dataset.i, el.className);
    });
  }
  // Theme-tinted image placeholder. ar = CSS aspect-ratio, e.g. "4 / 5"
  function ph(label, opts) {
    opts = opts || {};
    var style = opts.ar ? ' style="--ar:' + opts.ar + '"' : "";
    return '<div class="ph ' + (opts.cls || "") + '"' + style + ">" + (label === false ? "" : '<span class="ph__label">' + icon(opts.icon || "image") + (label ? "<span>" + label + "</span>" : "") + "</span>") + "</div>";
  }
  function hydratePlaceholders(root) {
    (root || document).querySelectorAll("[data-ph]").forEach(function (el) {
      var label = el.getAttribute("data-ph");
      var html = ph(label === "-" ? false : label, { ar: el.dataset.ar, icon: el.dataset.icon, cls: el.className });
      // A real photo: <div data-ph="…" data-src="photo.jpg" data-alt="…"> → lazy <img> that fades in
      if (el.dataset.src) html = html.replace(/<\/div>$/, '<img src="' + el.dataset.src + '" alt="' + esc(el.dataset.alt || "") + '" loading="lazy" decoding="async" onload="this.classList.add(\'is-loaded\')"></div>');
      el.outerHTML = html;
    });
  }
  // Lazy reveal ─ placeholders shimmer until they scroll into view, then settle ("develop");
  // sections and page heads rise in once. Nothing is hidden without JS or under reduced motion.
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lazyIO = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      lazyIO.unobserve(e.target);
      var el = e.target;
      if (el.classList.contains("ph")) setTimeout(function () { el.classList.add("is-in"); }, 120 + Math.random() * 260);
      else el.classList.add("rv-in");
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  function watchLazy(root) {
    if (!lazyIO || REDUCED) { $$(".ph", root).forEach(function (p) { p.classList.add("is-in"); }); return; }
    $$(".ph:not(.is-in):not([data-lz])", root).forEach(function (p) { p.dataset.lz = "1"; lazyIO.observe(p); });
  }
  function initReveal() {
    if (!lazyIO || REDUCED) return;
    document.documentElement.classList.add("reveal-on");
    $$("main > section:not(.hero-v), main > .about-v > section, main > .about-v > .section, main .page-head, main > .container:not(.acct)").forEach(function (sec) {
      if (sec.classList.contains("rv")) return;
      sec.classList.add("rv");
      var kids = sec.querySelectorAll(":scope > .container > *, :scope > *:not(.container)");
      Array.prototype.slice.call(kids, 0, 8).forEach(function (k, i) { k.style.setProperty("--rv-i", i); });
      lazyIO.observe(sec);
    });
    // safety net: anything still waiting after 4 s is shown
    setTimeout(function () { $$(".rv:not(.rv-in)").forEach(function (s) { if (s.getBoundingClientRect().top < innerHeight) s.classList.add("rv-in"); }); }, 4000);
  }
  // re-scan for placeholders that scripts render later (product grids, menus, drawers)
  if ("MutationObserver" in window) {
    var lzTimer;
    new MutationObserver(function () { clearTimeout(lzTimer); lzTimer = setTimeout(function () { watchLazy(document); }, 60); }).observe(document.documentElement, { childList: true, subtree: true });
  }

  function money(n) {
    var v = Math.round(n * 100) / 100;
    return CONFIG.currency + " " + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function byId(id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i]; return null; }
  function catName(slug) { for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].slug === slug) return CATEGORIES[i].name; return slug; }
  function today() { return new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }); }
  function param(k) { return new URLSearchParams(location.search).get(k); }
  function initials() { return ((USER.first || "")[0] || "").concat((USER.last || "")[0] || "").toUpperCase() || "?"; }

  function toast(msg, type) {
    var wrap = $(".toast-wrap");
    if (!wrap) return;
    var t = document.createElement("div");
    t.className = "toast toast--" + (type || "success");
    t.setAttribute("role", "status");
    t.innerHTML = icon(type === "error" ? "close" : "checkc") + "<span>" + msg + "</span>";
    wrap.appendChild(t);
    setTimeout(function () { t.classList.add("is-leaving"); setTimeout(function () { t.remove(); }, 260); }, 2600);
  }
  function confetti(x, y) {
    var colors = ["var(--brand)", "var(--accent)", "var(--success)", "#FFD166"];
    for (var i = 0; i < 26; i++) {
      var c = document.createElement("span");
      c.className = "confetti";
      c.style.left = x + "px";
      c.style.top = y + "px";
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--dx", (Math.random() * 240 - 120) + "px");
      c.style.setProperty("--dy", (Math.random() * -160 - 30) + "px");
      c.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
      document.body.appendChild(c);
      setTimeout(c.remove.bind(c), 1200);
    }
  }

  // ---------- Overlay plumbing (one backdrop, one open overlay) ----------
  var openEl = null;
  function openOverlay(key) {
    var el = $('[data-overlay="' + key + '"]') || $('[data-modal="' + key + '"]');
    if (!el) return;
    if (openEl && openEl !== el) openEl.classList.remove("is-open");
    openEl = el;
    if (key === "menu") {
      // the sheet hangs from the bottom edge of the header, wherever the header is right now
      var hd = $(".header"); if (hd) el.style.setProperty("--msheet-top", Math.max(0, Math.round(hd.getBoundingClientRect().bottom)) + "px");
      el.scrollTop = 0;
    }
    document.body.classList.toggle("menu-open", key === "menu");
    $$("[data-menu-toggle]").forEach(function (t) { t.setAttribute("aria-expanded", key === "menu" ? "true" : "false"); t.setAttribute("aria-label", key === "menu" ? "Close menu" : "Open menu"); });
    el.classList.add("is-open");
    $(".backdrop").classList.add("is-open");
    document.body.classList.add("no-scroll");
    var f = el.querySelector("[autofocus], input:not([type=hidden])");
    if (f && key === "search") setTimeout(function () { f.focus(); }, 60);
    el.dispatchEvent(new CustomEvent("overlay:open"));
  }
  function isPhone() { return window.matchMedia && matchMedia("(max-width: 767px)").matches; }
  // Fill the shared bottom sheet and open it. `ready(body, sheet)` wires up whatever was put inside.
  function openSheet(title, html, ready) {
    var sh = $('[data-overlay="sheet"]'); if (!sh) return;
    $("[data-sheet-title]", sh).textContent = title;
    var body = $("[data-sheet-body]", sh);
    body.innerHTML = html;
    openOverlay("sheet");
    if (ready) ready(body, sh);
  }
  // Phones: drag a sheet down by its handle or title to dismiss it; keep sheets above the on-screen keyboard
  function initSheets() {
    var drag = null;
    document.addEventListener("touchstart", function (e) {
      if (!isPhone()) return;
      var grip = e.target.closest(".modal .sheet-handle, .modal .modal__head");
      var m = grip && grip.closest(".modal.is-open");
      if (!m || e.target.closest("button, a, input, select, textarea")) return;
      drag = { m: m, y: e.touches[0].clientY, dy: 0 };
      m.style.transition = "none";
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!drag) return;
      drag.dy = Math.max(0, e.touches[0].clientY - drag.y);
      drag.m.style.transform = "translateY(" + drag.dy + "px)";
    }, { passive: true });
    document.addEventListener("touchend", function () {
      if (!drag) return;
      var d = drag; drag = null;
      d.m.style.transition = ""; d.m.style.transform = "";
      if (d.dy > 90) closeOverlay();
    });
    if (window.visualViewport) {
      var vv = window.visualViewport, setKb = function () { document.documentElement.style.setProperty("--kb", Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + "px"); };
      vv.addEventListener("resize", setKb); vv.addEventListener("scroll", setKb);
    }
  }
  function closeOverlay() {
    if (openEl) openEl.classList.remove("is-open");
    openEl = null;
    document.body.classList.remove("menu-open");
    $$("[data-menu-toggle]").forEach(function (t) { t.setAttribute("aria-expanded", "false"); t.setAttribute("aria-label", "Open menu"); });
    var b = $(".backdrop");
    if (b) b.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
  }

  /* ================================================================
     4. SHELL — header, footer, drawers, search, theme panel
     ================================================================ */
  // Main row = All products, then the admin's Category menu (Settings → General), chosen by
  // TortaLive.categoryTabs for both designs. Info pages sit small in the top bar.
  function subHref(c, sub) { return "shop.html?cat=" + c.slug + "&sub=" + encodeURIComponent(sub.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }
  function catNav() {
    var safe = function (t) { return { href: t.href && safeUrl(t.href), label: t.label, cat: t.cat, children: t.children.map(safe).filter(function (c) { return c.href; }) }; };
    return TortaLive.categoryTabs(CATEGORIES).map(safe).filter(function (t) { return t.href || t.children.length; });
  }
  // A group's dropdown, in the category dropdowns' design; its button is current while one of its categories is
  function groupDrop(n, here) {
    return '<div class="navdrop" data-navdrop data-group-cats="' + esc(n.children.map(function (c) { return c.cat || ""; }).join(" ")) + '">' +
      '<button type="button" class="navdrop__link" aria-haspopup="true" aria-expanded="false">' + esc(n.label) + icon("down", "i-16") + "</button>" +
      '<div class="navdrop__panel"><div class="navdrop__list">' + n.children.map(function (c) { return '<a href="' + esc(c.href) + '"' + (c.href === here ? ' class="is-active" aria-current="page"' : "") + ">" + esc(c.label) + "</a>"; }).join("") + "</div></div></div>";
  }
  // Settings → General in the admin: the header's links, the footer, the logos (torta-live.js D.CONFIG).
  // A link to one of the store's own pages is hidden with its dashboard feature (data-feat, torta-control.js).
  var FEAT_OF = { "branches.html": "branches", "blog.html": "blog", "blog-post.html": "blog", "my-account.html": "accounts", "my-account-orders.html": "accounts",
    "my-account-wallet.html": "wallet", "my-account-points.html": "points", "my-account-favorites.html": "wishlist", "my-account-vouchers.html": "accounts" };
  // The admin types a link as it likes: one of the store's pages, a full web address, mail or phone. Anything
  // else (a script, a stray word) is not a link at all.
  function safeUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || /^\/\//.test(u)) return "";
    return u;
  }
  function isExternal(u) { return /^https?:/i.test(u) && u.indexOf(location.origin + "/") !== 0; }
  function navLink(item, extra, inner) {
    var u = safeUrl(item.url), page = (u.split(/[?#]/)[0].split("/").pop() || "");
    var attrs = (u ? ' href="' + esc(u) + '"' : "") + (u && isExternal(u) ? ' target="_blank" rel="noopener"' : "") + feat(FEAT_OF[page]) + (extra || "");
    return u ? "<a" + attrs + ">" + (inner != null ? inner : esc(item.label)) + "</a>" : "<span" + attrs + ">" + (inner != null ? inner : esc(item.label)) + "</span>";
  }
  var MENU = ((window.TortaData.CONFIG || {}).menu || []).map(function (m) { return { label: m.label, url: m.url, children: (m.children || []).filter(function (c) { return c && c.label; }) }; });
  // The menu as one list, each link once: a parent, then its children
  function menuFlat() { var out = []; MENU.forEach(function (m) { out.push(m); m.children.forEach(function (c) { out.push({ label: c.label, url: c.url, child: true }); }); }); return out; }
  function isHere(u, here) { u = safeUrl(u); return !!u && !isExternal(u) && (here === u || (u.indexOf("?") < 0 && here.split("?")[0] === u)); }
  function feat(k) { return k ? ' data-feat="' + k + '"' : ""; }
  // Footer social accounts: the admin's platform key → the name read aloud and the icon
  var SOCIAL = { instagram: ["Instagram", "insta"], facebook: ["Facebook", "fb"], tiktok: ["TikTok", "tiktok"], x: ["X", "xsoc"], youtube: ["YouTube", "youtube"],
    snapchat: ["Snapchat", "snapchat"], linkedin: ["LinkedIn", "linkedin"], whatsapp: ["WhatsApp", "whatsapp"], web: ["Website", "web"] };
  // Is a dashboard feature switched on? (true when the control layer isn't loaded)
  function on_(k) { return !window.TortaCtl || TortaCtl.feature(k); }
  function flashInfo() { return window.TortaCtl ? TortaCtl.flash() : null; }
  // The admin's logo (Settings → General), its dark-mode one beside it; the footer may name its own.
  // With no logo set, the brand's name is the logo.
  function logoHTML(own) {
    var main = own || CONFIG.logo, dark = own ? null : CONFIG.logoDark;
    if (main) {
      return '<a href="index.html" class="logo" aria-label="' + esc(CONFIG.brand) + ' home"><img class="logo-img' + (dark ? " logo-img--light" : "") + '" src="' + esc(main) + '" alt="' + esc(CONFIG.brand) + '">' +
        (dark ? '<img class="logo-img logo-img--dark" src="' + esc(dark) + '" alt="" aria-hidden="true">' : "") + "</a>";
    }
    return '<a href="index.html" class="logo" aria-label="' + CONFIG.brand + ' home"><span class="logo__mark">' + CONFIG.brand[0] + "</span><span>" + CONFIG.brand + "<small>" + CONFIG.tagline + "</small></span></a>";
  }
  // Which category the visitor is in: the shop's ?cat=, or the product's own category on a product page
  function currentCat() {
    var c = param("cat");
    if (!c && document.body.dataset.page === "product") { var pr = byId(param("id")); if (pr) c = pr.cat; }
    return c || "";
  }
  function markCurrentCat() {
    var c = currentCat();
    if (!c) return;
    $$('.header__nav a[href^="shop.html?cat="], .hdr-inline a[href^="shop.html?cat="]').forEach(function (a) {
      var hc = (a.getAttribute("href").match(/cat=([^&]+)/) || [])[1];
      if (hc !== c || a.closest(".navdrop__panel, [data-mega]")) return;
      a.classList.add("is-current"); a.setAttribute("aria-current", "page");
    });
    $$(".header__nav [data-group-cats]").forEach(function (d) {
      if ((" " + d.getAttribute("data-group-cats") + " ").indexOf(" " + c + " ") >= 0) $(".navdrop__link", d).classList.add("is-current");
    });
  }
  /* Animated dropdown: every <select class="select"> gets a branded trigger + a panel whose options slide in one after another.
     The real <select> stays in the form (visually hidden) so values, validation and change events keep working. */
  var openDD = null;
  function closeDD() { if (!openDD) return; var d = openDD; openDD = null; clearTimeout(d._settle); d.classList.remove("is-open", "is-settled"); $(".dd__btn", d).setAttribute("aria-expanded", "false"); }
  function enhanceSelect(sel) {
    if (sel.dataset.dd || sel.multiple || sel.closest(".tp")) return;
    sel.dataset.dd = "1";
    var wrap = document.createElement("div");
    wrap.className = "dd" + (sel.closest(".toolbar") ? " dd--inline" : "");
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true"); sel.classList.add("dd__native");
    var id = "dd" + Math.random().toString(36).slice(2, 8);
    wrap.insertAdjacentHTML("beforeend", '<button type="button" class="dd__btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + id + '"><span class="dd__label"></span><span class="dd__chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg></span></button><div class="dd__panel"><ul class="dd__list" role="listbox" id="' + id + '"></ul></div>');
    var btn = $(".dd__btn", wrap), list = $(".dd__list", wrap), lab = $(".dd__label", wrap);
    var lbl = sel.getAttribute("aria-label") || (sel.closest("label") && $(".field__label, span", sel.closest("label")) ? $(".field__label, span", sel.closest("label")).textContent : "");
    if (lbl) btn.setAttribute("aria-label", lbl);
    function sync() {
      var o = sel.options[sel.selectedIndex];
      lab.textContent = o ? o.textContent : "Select";
      wrap.classList.toggle("is-disabled", sel.disabled || !sel.options.length);
    }
    function build() {
      list.innerHTML = Array.prototype.map.call(sel.options, function (o, i) {
        return '<li role="option" class="dd__opt' + (i === sel.selectedIndex ? " is-selected" : "") + '" data-i="' + i + '" aria-selected="' + (i === sel.selectedIndex) + '" style="--k:' + i + '">' + esc(o.textContent) + '<svg class="dd__check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.25 4.25L18.5 8"/></svg></li>';
      }).join("");
    }
    function choose(i) {
      if (i !== sel.selectedIndex) { sel.selectedIndex = i; sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }
      sync(); closeDD(); btn.focus();
    }
    function open() {
      if (wrap.classList.contains("is-disabled")) return;
      closeDD(); build();
      var r = btn.getBoundingClientRect(), up = innerHeight - r.bottom < Math.min(320, sel.options.length * 46 + 16) && r.top > innerHeight - r.bottom;
      wrap.classList.toggle("dd--up", up);
      wrap.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); openDD = wrap;
      // only allow scrolling once the open animation has finished (no scrollbar flash)
      clearTimeout(wrap._settle); wrap._settle = setTimeout(function () { if (openDD === wrap) wrap.classList.add("is-settled"); }, 420);
      var cur = $(".dd__opt.is-selected", list) || $(".dd__opt", list); if (cur) { cur.classList.add("is-hover"); cur.scrollIntoView({ block: "nearest" }); }
    }
    btn.addEventListener("click", function (e) { e.stopPropagation(); if (wrap.classList.contains("is-open")) closeDD(); else open(); });
    list.addEventListener("click", function (e) { var o = e.target.closest(".dd__opt"); if (o) { e.stopPropagation(); choose(+o.dataset.i); } });
    list.addEventListener("mousemove", function (e) { var o = e.target.closest(".dd__opt"); if (!o || o.classList.contains("is-hover")) return; $$(".dd__opt.is-hover", list).forEach(function (x) { x.classList.remove("is-hover"); }); o.classList.add("is-hover"); });
    btn.addEventListener("keydown", function (e) {
      var isOpen = wrap.classList.contains("is-open");
      if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(); return; }
      if (!isOpen) return;
      var opts = $$(".dd__opt", list), cur = opts.indexOf($(".dd__opt.is-hover", list));
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); var n = Math.max(0, Math.min(opts.length - 1, cur + (e.key === "ArrowDown" ? 1 : -1))); opts.forEach(function (x) { x.classList.remove("is-hover"); }); opts[n].classList.add("is-hover"); opts[n].scrollIntoView({ block: "nearest" }); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (cur > -1) choose(cur); }
      else if (e.key === "Escape" || e.key === "Tab") { closeDD(); }
    });
    sel.addEventListener("change", sync);
    // options rebuilt by code (city → area → district), or a value set from script
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
    var proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value"), protoI = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
    Object.defineProperty(sel, "value", { get: function () { return proto.get.call(sel); }, set: function (v) { proto.set.call(sel, v); sync(); }, configurable: true });
    Object.defineProperty(sel, "selectedIndex", { get: function () { return protoI.get.call(sel); }, set: function (v) { protoI.set.call(sel, v); sync(); }, configurable: true });
    var form = sel.form; if (form) form.addEventListener("reset", function () { setTimeout(sync, 0); });
    sync();
  }
  function enhanceSelects(root) { $$("select.select", root).forEach(enhanceSelect); }
  document.addEventListener("click", function (e) { if (openDD && !openDD.contains(e.target)) closeDD(); });
  addEventListener("resize", closeDD);

  /* Make Your Own: the admin's Build Your Own as it lists it, the Cake builder first, then each
     builder in the admin's order. A type shows while it is on: the cake while it has shapes and
     prices, a builder while it is offered and has a size. Its line and picture are its Settings'. */
  function cakeLine(c) {
    // Written in the page's language here, since it is built from the API's (already translated) names
    var T = function (x) { return window.TortaI18n ? window.TortaI18n.t(x) : x; };
    var sh = c.shapes || [], names = sh.length > 1 ? sh.slice(0, -1).join(T(", ")) + " " + T("or") + " " + sh[sh.length - 1] : sh.join("");
    return [names, isFinite(c.from) ? T("From " + money(c.from)) : ""].filter(Boolean).join(" · ");
  }
  function makeTypes() {
    var D = window.TortaData || {}, out = [];
    // The cake builder has no name, line or picture of its own in the admin: its card says what
    // the builder offers (its shapes and lowest price) and shows its first decoration's picture
    if (D.CAKE) out.push({ key: "cake", href: "build-cake.html", name: "Cake Builder", intro: cakeLine(D.CAKE),
      image: D.CAKE.image || "", lead: D.CAKE.leadTimeHours || 0 });
    (D.BUILDERS || []).forEach(function (b) {
      out.push({ key: b.key, href: "builder.html?key=" + encodeURIComponent(b.key), name: b.name, intro: b.intro || "", image: b.image || "", lead: b.leadTimeHours || 0 });
    });
    return out;
  }
  function renderHeader() {
    var mount = $("#site-header");
    if (!mount) return;
    var page = document.body.dataset.page;
    if (page === "checkout" || page === "payment") {
      // checkout header: the logo alone, centred; "Secure checkout" sits under the pay button as a badge
      mount.outerHTML = '<header class="header header--minimal"><div class="container header__bar header__bar--center"><span aria-hidden="true"></span>' + logoHTML() + '<span class="header__end">' + langLink("lang-link", "") + "</span></div></header>";
      return;
    }
    var here = (location.pathname.split("/").pop() || "index.html") + location.search;
    var tabs = catNav();
    // Make Your Own: a cake, or a box the shopper fills. It shows while there is something to make,
    // and takes one category's place in the row (that category stays under All products).
    var makeHere = /^(make|build-cake|builder)\.html/.test(here);
    var makes = makeTypes();
    var makeTab = !makes.length ? "" : '<div class="navdrop navdrop--make" data-navdrop><a href="make.html" class="navdrop__link navdrop__link--make' + (makeHere ? " is-active" : "") + '" aria-haspopup="true" aria-expanded="false"' + (makeHere ? ' aria-current="page"' : "") + ">" + icon("sparkle", "i-16") + "<span>Make Your Own</span>" + icon("down", "i-16") + "</a>" +
      '<div class="navdrop__panel"><div class="navdrop__list">' + makes.map(function (t) { return '<a href="' + esc(t.href) + '">' + esc(t.name) + icon("arrow", "i-16") + "</a>"; }).join("") + "</div></div></div>";
    if (makeTab) tabs = tabs.filter(function (n) { return !/^(build-cake|builder)\.html/.test(n.href || ""); });
    // A gift box is made under Make Your Own, so the Gift Boxes category leaves the row to avoid two
    // "gift box" doors (its products stay under All products and in the shop)
    if (makeTab && makes.some(function (t) { return /gift/i.test(t.href + " " + t.name); })) tabs = tabs.filter(function (n) { return !/[?&]cat=gifts\b/.test(n.href || ""); });
    var nav = tabs.map(function (n) {
      if (!n.href) return groupDrop(n, here);
      var link = '<a href="' + esc(n.href) + '"' + (n.href === here ? ' class="is-active" aria-current="page"' : "") + ">" + esc(n.label) + "</a>";
      var c = n.cat ? CATEGORIES.filter(function (x) { return x.slug === n.cat; })[0] : null;
      if (!c || !c.menu || !c.subs || !c.subs.length) return link;
      return '<div class="navdrop" data-navdrop><a href="' + esc(n.href) + '" class="navdrop__link' + (n.href === here ? " is-active" : "") + '" aria-haspopup="true" aria-expanded="false">' + esc(n.label) + icon("down", "i-16") + "</a>" +
        '<div class="navdrop__panel"><div class="navdrop__list">' + c.subs.map(function (sb) { return '<a href="' + subHref(c, sb) + '">' + sb + "</a>"; }).join("") + "</div>" +
        '<a class="navdrop__all" href="' + esc(n.href) + '">Shop all ' + c.name.toLowerCase() + icon("arrow", "i-16") + "</a></div></div>";
    });
    // Make Your Own sits right after All products
    nav.splice(1, 0, makeTab); nav = nav.join("");
    // The admin's header links; a link with links under it opens them as a small list
    // The shop already has its own bar of categories below, so the header's Shop link is left out here
    var info = MENU.filter(function (m) { return safeUrl(m.url) !== "shop.html"; }).map(function (m) {
      var on = isHere(m.url, here) || (safeUrl(m.url) === "blog.html" && here.indexOf("blog-post.html") === 0);
      var top = navLink(m, on ? ' class="is-active" aria-current="page"' : "");
      if (!m.children.length) return top;
      return '<span class="topdrop" data-topdrop>' + navLink(m, ' class="topdrop__link' + (on ? " is-active" : "") + '" aria-haspopup="true"', esc(m.label) + icon("down", "i-16")) +
        '<span class="navdrop__panel"><span class="navdrop__list">' + m.children.map(function (c) { return navLink(c); }).join("") + "</span></span></span>";
    }).join("");
    var locMenu = '<div class="locmenu" data-locmenu>' +
      '<button type="button" class="locmenu__toggle" data-loc-toggle aria-haspopup="true" aria-expanded="false"><span class="locmenu__tag">Location</span>' + icon("truck", "i-18") +
      '<span class="locmenu__text"><span data-loc-street>Street 9</span> <b data-loc-place>| New Cairo, Cairo</b></span></button>' +
      '<form class="locmenu__panel" data-loc-form>' +
      '<p class="locmenu__title">Choose your delivery location</p>' +
      '<p class="loc-gate-only locmenu__copy">Stock differs by branch: pick your area and we’ll only show what we can deliver to you.</p>' +
      '<p class="loc-hint" data-loc-hint hidden></p>' + geoRows(false) +
      '<button type="submit" class="btn btn--primary btn--block">Confirm location</button></form></div>';
    var locBar = '<div class="header__locbar"><div class="container"><button type="button" class="locbar" data-open="location">' + icon("truck", "i-18") +
      '<span class="locbar__text"><small>Location</small> <b><span data-loc-street>Street 9</span> <span data-loc-place>| New Cairo, Cairo</span></b></span>' + icon("down", "i-16") + "</button></div></div>";
    // The inline layout's row clips what does not fit, a dropdown's panel with it, so a group's categories stand in a line
    var cats = tabs.slice(1).reduce(function (all, n) { return all.concat(n.href ? [n] : n.children); }, []).map(function (n) { return '<a href="' + esc(n.href) + '"' + (n.href === here ? ' class="is-active"' : "") + ">" + esc(n.label) + "</a>"; }).join("");
    var quick = '<div class="quickmenu" data-quickmenu><button type="button" class="icon-btn" data-quick-toggle aria-haspopup="true" aria-expanded="false" aria-label="Quick links">' + icon("menu") + "</button>" +
      '<div class="quickmenu__panel"><p class="quickmenu__title">Quick links</p>' + menuFlat().map(function (n) { return navLink(n, n.child ? ' class="is-child"' : "", esc(n.label) + icon("right", "i-16")); }).join("") +
      '<hr data-feat="accounts"><a href="my-account-orders.html" data-feat="accounts">Track my order' + icon("right", "i-16") + '</a><a href="my-account.html" data-feat="accounts">My account' + icon("right", "i-16") + "</a></div></div>";
    var fl = flashInfo();
    mount.outerHTML =
      '<div class="topbar"><div class="container topbar__inner"><p class="topbar__promo" data-feat="announcement"><span>' + CONFIG.announcement + '</span><span aria-hidden="true">' + CONFIG.announcement + "</span></p>" +
      (fl ? '<a class="topbar__flash" data-feat="flashSale" href="shop.html?cat=' + fl.cat + '">' + icon("bolt", "i-16") + "<b>Flash sale</b><span>" + fl.percent + "% off " + esc(fl.catName.toLowerCase()) + " · ends in</span>" + '<span class="countdown" data-countdown></span><u>Shop now</u></a>' : "") +
      '<nav class="topbar__links" aria-label="Information">' + info + "</nav></div></div>" +
      '<header class="header"><div class="container header__bar">' +
      '<button type="button" class="icon-btn hamburger mtoggle" data-menu-toggle aria-label="Open menu" aria-expanded="false" aria-controls="msheet">' +
      '<svg class="mtoggle__svg" viewBox="0 0 24 24" aria-hidden="true"><path class="mtoggle__l mtoggle__l--1" d="M4 12h16"/><path class="mtoggle__l mtoggle__l--2" d="M4 12h16"/></svg></button>' +
      logoHTML() + locMenu +
      '<nav class="hdr-inline" aria-label="Shop categories">' + cats + "</nav>" +
      '<div class="header__actions">' +
      langLink("lang-link", "") +
      '<button class="icon-btn" data-open="search" data-feat="search" aria-label="Search">' + icon("search") + "</button>" +
      '<a class="icon-btn hide-xs" href="my-account-favorites.html" data-feat="wishlist" aria-label="Favourites">' + icon("heart") + '<span class="badge-count" data-fav-count></span></a>' +
      '<a class="icon-btn" href="my-account.html" data-feat="accounts" aria-label="My account">' + icon("user") + "</a>" +
      '<button class="icon-btn cartbtn" data-open="cart" aria-label="Cart">' + basketIcon() + '<span class="badge-count badge-hot" data-cart-count></span></button>' +
      quick + "</div></div>" +
      '<nav class="header__nav" aria-label="Shop categories"><div class="container nav">' + megaHTML() + nav + "</div></nav>" +
      locBar +
      "</header>";
  }
  // Abu Auf–style "All products" mega menu: categories on the left, the hovered
  // category's products + a promo tile on the right.
  function megaHTML() {
    var side = CATEGORIES.map(function (c, i) { return '<button type="button" class="mega__cat' + (i ? "" : " is-active") + '" data-mega-cat="' + c.slug + '">' + "<span>" + c.name + "</span>" + icon("right", "i-16") + "</button>"; }).join("");
    var panes = CATEGORIES.map(function (c, i) {
      var items = PRODUCTS.filter(function (p) { return p.cat === c.slug; }), subs = c.subs || [];
      // No sub-categories: list the category's products instead, so the pane is never empty
      var links = subs.length
        ? subs.map(function (sb) { return '<a class="mega__sub" href="' + subHref(c, sb) + '"><span>' + sb + "</span>" + icon("arrow", "i-16") + "</a>"; })
        : items.slice(0, 6).map(function (p) { return '<a class="mega__sub" href="product.html?id=' + p.id + '"><span>' + p.name + "</span>" + icon("arrow", "i-16") + "</a>"; });
      return '<div class="mega__pane' + (i ? "" : " is-active") + '" data-mega-pane="' + c.slug + '"><div class="mega__head"><span><b>' + c.name + "</b><small>" + (subs.length ? subs.length + (subs.length === 1 ? " collection · " : " collections · ") : "") + items.length + (items.length === 1 ? " product" : " products") + '</small></span><a class="link" href="shop.html?cat=' + c.slug + '">Shop all ' + c.name.toLowerCase() + "</a></div>" +
        '<div class="mega__body"><div class="mega__subs">' + links.join("") + "</div>" +
        '<a class="mega__promo" href="shop.html?cat=' + c.slug + '">' + (c.img ? '<div class="ph ph--photo" data-obm="1"><img src="' + esc(c.img) + '" alt="" loading="lazy" decoding="async" class="is-loaded"></div>' : ph(false, { cls: "ph--dark", ar: "3 / 4" })) +
        "<span><small>Shop the range</small><b>" + c.name + " " + icon("arrow", "i-16") + "</b></span></a></div></div>";
    }).join("");
    return '<div class="mega" data-mega><button type="button" class="mega__btn" data-mega-toggle aria-expanded="false">' + '<span class="i i-18 mega__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg></span>' + "All products" + icon("down", "i-16") + "</button>" +
      '<div class="mega__panel"><div class="mega__side">' + side + '<a class="mega__all" href="shop.html">View all products' + icon("arrow", "i-16") + "</a></div>" + panes + "</div></div>";
  }
  // Header over hero: the page measures the header so the hero can slide under it,
  // and the header turns solid once the page scrolls.
  // Floating cart: appears under the sticky category row when the header bar (and its cart) scrolls away
  function initCartDock() {
    var hdr = $(".header:not(.header--minimal)"); if (!hdr) return;
    document.body.insertAdjacentHTML("beforeend", '<button type="button" class="cart-dock" data-open="cart" aria-label="Open cart"><span class="cart-dock__icon">' + basketIcon() + '<span class="badge-count badge-hot" data-cart-count></span></span><span data-cart-total></span></button>');
    var dock = $(".cart-dock");
    function sync() { var hidden = hdr.getBoundingClientRect().top < -(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 72) + 2; dock.classList.toggle("is-shown", hidden && scrollY > 80); }
    addEventListener("scroll", sync, { passive: true }); addEventListener("resize", sync); sync();
    renderCart();
  }
  // Every page: mark the header once the page has scrolled (phones tuck the location row away), close the menu when leaving phone widths
  function initHeaderScroll() {
    var hdr = $(".header:not(.header--minimal)"); if (!hdr) return;
    var on = false;
    function sync() { var s = scrollY > (on ? 12 : 56); if (s !== on) { on = s; hdr.classList.toggle("is-scrolled", on); } }
    addEventListener("scroll", sync, { passive: true }); sync();
    addEventListener("resize", function () { if (innerWidth > 1023 && document.body.classList.contains("menu-open")) closeOverlay(); });
  }
  function initHeaderOverlay() {
    var hdr = $(".header"); if (!hdr || document.body.dataset.page !== "home") return;
    var root = document.documentElement;
    function measure() { root.style.setProperty("--hdr-real", hdr.offsetHeight + "px"); }
    function onScroll() { hdr.classList.toggle("is-solid", scrollY > 24 || document.body.classList.contains("menu-open") || !!$(".header [data-locmenu].is-open, .header [data-mega].is-open, .header [data-quickmenu].is-open")); }
    measure(); onScroll();
    addEventListener("resize", measure);
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", function () { setTimeout(onScroll, 0); });
    document.addEventListener("ob:layout", function () { setTimeout(function () { measure(); onScroll(); }, 30); });
  }
  function initNavDrops() {
    $$("[data-navdrop]").forEach(function (d) {
      var link = $(".navdrop__link", d), t;
      function set(open) { d.classList.toggle("is-open", open); link.setAttribute("aria-expanded", String(open)); }
      d.addEventListener("mouseenter", function () { clearTimeout(t); set(true); });
      d.addEventListener("mouseleave", function () { t = setTimeout(function () { set(false); }, 120); });
      d.addEventListener("focusin", function () { set(true); });
      d.addEventListener("focusout", function (e) { if (!d.contains(e.relatedTarget)) set(false); });
      // A group's button opens nothing but its list: a tap or a click keeps it open
      if (link.tagName === "BUTTON") link.addEventListener("click", function () { set(true); });
      link.addEventListener("keydown", function (e) { if (e.key === "ArrowDown") { e.preventDefault(); set(true); var f = $(".navdrop__list a", d); if (f) f.focus(); } });
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") { set(false); link.focus(); } });
    });
    // The category row shows what fits: the last tabs give way, and stay under All products
    var navRow = $(".header__nav .nav");
    if (navRow) {
      var fitNav = function () {
        var kids = [].slice.call(navRow.children), lo = 12, hi = document.documentElement.clientWidth - 12;
        kids.forEach(function (k) { k.style.display = ""; });
        // Measured by the tabs themselves: a closed dropdown's panel reaches past the row and is not a reason to hide one
        function spills() { return kids.some(function (k) { var r = k.getBoundingClientRect(); return r.width && (r.left < lo || r.right > hi); }); }
        for (var i = kids.length - 1; i > 2 && spills(); i--) kids[i].style.display = "none";
      };
      fitNav(); window.addEventListener("resize", fitNav);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);
    }
  }
  // The link to the other language, written in that language
  function langLink(cls, extra) {
    var ar = TortaI18n.lang === "ar";
    return '<a class="' + cls + '" href="#" data-lang-switch ' + extra +
      (ar ? 'lang="en" dir="ltr" hreflang="en" data-no-i18n aria-label="Switch to English">English' : 'lang="ar" dir="rtl" hreflang="ar" aria-label="Switch to Arabic">العربية') + "</a>";
  }
  function initLangSwitch() {
    $$("[data-lang-switch]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); TortaI18n.set(TortaI18n.lang === "ar" ? "en" : "ar"); }); });
  }
  function initHeaderMenus() {
    function wire(rootSel, toggleSel) {
      var root = $(rootSel); if (!root) return;
      var btn = $(toggleSel, root);
      btn.addEventListener("click", function (e) { e.stopPropagation(); var open = !root.classList.contains("is-open"); closeMenus(); root.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); });
    }
    function closeMenus() { $$("[data-mega], [data-quickmenu]").forEach(function (m) { m.classList.remove("is-open"); var b = $("[aria-expanded]", m); if (b) b.setAttribute("aria-expanded", "false"); }); }
    wire("[data-mega]", "[data-mega-toggle]");
    wire("[data-quickmenu]", "[data-quick-toggle]");
    document.addEventListener("click", function (e) { if (!e.target.closest("[data-mega]") && !e.target.closest("[data-quickmenu]")) closeMenus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenus(); });
    $$("[data-mega-cat]").forEach(function (b) {
      var show = function () { $$("[data-mega-cat]").forEach(function (x) { x.classList.toggle("is-active", x === b); }); $$("[data-mega-pane]").forEach(function (p) { p.classList.toggle("is-active", p.dataset.megaPane === b.dataset.megaCat); }); };
      b.addEventListener("mouseenter", show); b.addEventListener("focus", show); b.addEventListener("click", function () { location.href = "shop.html?cat=" + b.dataset.megaCat; });
    });
  }
  // Flash sale countdown: runs to the dashboard's flash-sale end (TortaCtl.flash().endsAt), shown wherever
  // [data-countdown] sits (top bar, product page). When it reaches zero the control layer starts a new round.
  function initCountdowns() {
    var els = $$("[data-countdown]"); if (!els.length) return;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function tick() {
      var fl = flashInfo(), now = new Date(), end;
      if (fl) end = new Date(fl.endsAt); else { end = new Date(now); end.setHours(23, 59, 59, 999); }
      var s = Math.max(0, Math.floor((end - now) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      els.forEach(function (el) {
        el.innerHTML = el.hasAttribute("data-countdown-boxes")
          ? "<span><b>" + pad(h) + "</b><small>Hours</small></span><i>:</i><span><b>" + pad(m) + "</b><small>Mins</small></span><i>:</i><span><b>" + pad(sec) + "</b><small>Secs</small></span>"
          : pad(h) + ":" + pad(m) + ":" + pad(sec);
      });
    }
    tick(); setInterval(tick, 1000);
  }

  // Payment marks: any <span class="pay-logos"><span>VISA</span>…</span> becomes small card icons
  var PAY_MARKS = {
    VISA: '<svg viewBox="0 0 40 26" role="img" aria-label="Visa"><rect width="40" height="26" rx="4" fill="#fff"/><text x="20" y="17.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="12.5" font-weight="900" font-style="italic" letter-spacing="-.3" fill="#1A1F71">VISA</text></svg>',
    MC: '<svg viewBox="0 0 40 26" role="img" aria-label="Mastercard"><rect width="40" height="26" rx="4" fill="#fff"/><circle cx="16" cy="13" r="7.5" fill="#EB001B"/><circle cx="24" cy="13" r="7.5" fill="#F79E1B"/><path d="M20 6.65a7.5 7.5 0 0 1 0 12.7 7.5 7.5 0 0 1 0-12.7z" fill="#FF5F00"/></svg>',
    MEEZA: '<svg viewBox="0 0 40 26" role="img" aria-label="Meeza"><rect width="40" height="26" rx="4" fill="#fff"/><image href="assets/pay-meeza.png" x="6" y="2.5" width="28" height="21" preserveAspectRatio="xMidYMid meet"/></svg>',
    COD: '<svg viewBox="0 0 40 26" role="img" aria-label="Cash on delivery"><rect width="40" height="26" rx="4" fill="#fff"/><rect x="5" y="7" width="15" height="12" rx="2" fill="#2E9E5B"/><circle cx="12.5" cy="13" r="2.6" fill="#fff"/><text x="29" y="16.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="8.5" font-weight="900" fill="#1D1B26">COD</text></svg>'
  };
  function payMarks(root) {
    $$(".pay-logos > span", root || document).forEach(function (sp) {
      var k = sp.textContent.trim().toUpperCase();
      if (PAY_MARKS[k]) { sp.innerHTML = PAY_MARKS[k]; sp.className = "pay-mark"; }
    });
  }
  // The footer's wave takes the background of the last section above it, so the edge always blends
  function matchFooterWave() {
    var wave = $(".footer__wave"), main = $("main");
    if (!wave || !main) return;
    // walk down the last visible branch of <main>; the deepest painted background on that path wins
    var vis = function (el) { return el && el.tagName !== "STYLE" && el.tagName !== "SCRIPT" && getComputedStyle(el).display !== "none"; };
    var painted = function (el) { var c = getComputedStyle(el).backgroundColor; return c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent" ? c : ""; };
    var lastVisible = function (el) { var k = el.lastElementChild; while (k && !vis(k)) k = k.previousElementSibling; return k; };
    // only full-width blocks count: a card at the end of the page must not lend its colour to the wave
    var full = function (el) { return el.getBoundingClientRect().width >= document.documentElement.clientWidth - 2; };
    var bg = painted(main), el = lastVisible(main), depth = 0;
    while (el && depth++ < 4 && full(el)) {
      bg = painted(el) || bg;
      if (el.tagName === "SECTION" || el.tagName === "FOOTER" || el.classList.contains("container")) break;
      el = lastVisible(el);
    }
    wave.parentElement.style.setProperty("--wave-bg", bg || getComputedStyle(document.body).backgroundColor);
  }
  function renderFooter() {
    var mount = $("#site-footer");
    if (!mount) return;
    if (document.body.dataset.page === "checkout" || document.body.dataset.page === "payment") {
      mount.outerHTML = '<footer class="footer"><div class="container footer__bottom"><span>© 2026 ' + CONFIG.brand + '. All rights reserved.</span><span class="row"><a href="terms.html">Terms</a><a href="privacy.html">Privacy</a><a href="returns.html">Returns</a></span></div></footer>';
      return;
    }
    // Settings → General → Footer: its text, logo, columns of links and social accounts, as the admin set them
    var FOOT = (window.TortaData.CONFIG || {}).footer || {};
    function col(title, links) { return links.length ? "<div><h4>" + esc(title || "") + "</h4><ul>" + links.map(function (l) { return "<li>" + navLink(l) + "</li>"; }).join("") + "</ul></div>" : ""; }
    var social = (FOOT.social || []).map(function (x) {
      var u = safeUrl(x.url); if (!/^https?:/i.test(u)) return "";
      var k = SOCIAL[x.platform] || SOCIAL.web;
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="' + k[0] + '">' + icon(k[1], "i-18") + "</a>";
    }).filter(Boolean);
    mount.outerHTML =
      '<footer class="footer footer--plain">' +
      '<div class="container">' +
      '<div class="footer__cols"><div class="footer__brand">' + logoHTML(FOOT.logo) +
      (FOOT.about ? '<p class="footer__about">' + esc(FOOT.about) + "</p>" : "") +
      (social.length ? '<div class="socials">' + social.join("") + "</div>" : "") + "</div>" +
      (FOOT.columns || []).map(function (c) { return col(c.title, (c.links || []).filter(function (l) { return l && l.label; })); }).join("") +
      '<div class="footer__news-col" data-feat="newsletter"><h4>Newsletter</h4><p>Offers and new desserts, once a week.</p><form data-newsletter-form><input class="input" type="email" required placeholder="Email address" aria-label="Email" /><button class="btn btn--primary">Subscribe</button></form></div>' +
      '</div><div class="footer__bottom"><span>© 2026 ' + CONFIG.brand + '. All rights reserved.</span><span class="pay-logos"><span data-feat="card">VISA</span><span data-feat="card">MC</span><span data-feat="card">MEEZA</span><span data-feat="cod">COD</span></span><span class="footer__credit">Powered by <b>OrderBase</b></span></div></div>' +
      "</footer>";
  }
  function renderOverlays() {
    document.body.insertAdjacentHTML("beforeend",
      '<div class="backdrop" data-close></div>' +
      // Cart drawer
      '<aside class="drawer" data-overlay="cart" aria-label="Cart"><div class="drawer__head"><h3>Your cart <span class="muted" data-cart-items-label></span></h3><a href="cart.html" class="link drawer__head-link">View cart</a><button class="icon-btn" data-close aria-label="Close">' + icon("close") + '</button></div>' +
      '<div class="drawer__body" data-cart-drawer></div><div class="drawer__foot" data-cart-foot></div></aside>' +
      // Mobile menu
      '<aside class="msheet" id="msheet" data-overlay="menu" aria-label="Menu"><div class="msheet__inner">' +
      '<div class="msheet__quick" data-mi style="--i:0">' +
      '<button type="button" data-open="search" data-feat="search">' + icon("search") + "<span>Search</span></button>" +
      '<a href="my-account.html" data-feat="accounts">' + icon("user") + "<span>Account</span></a>" +
      '<a href="my-account-favorites.html" data-feat="wishlist">' + icon("heart") + '<span>Favourites</span><span class="badge-count" data-fav-count></span></a>' +
      "</div>" +
      '<button type="button" class="msheet__loc" data-open="location" data-mi style="--i:1">' + icon("truck", "i-20") + '<span class="msheet__loctext"><small>Deliver to</small><b><span data-loc-street>Street 9</span> <span data-loc-place>| New Cairo, Cairo</span></b></span>' + icon("right", "i-16") + "</button>" +
      '<nav class="msheet__nav" aria-label="Shop"><ul class="msheet__cats">' +
      (makeTypes().length ? '<li class="msheet__make" data-mi style="--i:2"><a href="make.html">' + icon("sparkle", "i-18") + "<span>Make Your Own</span>" + icon("arrow", "i-18") + "</a></li>" : "") +
      catNav().map(function (n, k) {
        if (!n.href) return '<li class="msheet__group" data-mi style="--i:' + (k + 2) + '"><span class="msheet__group-name">' + esc(n.label) + "</span><ul>" + n.children.map(function (c) { return '<li><a href="' + esc(c.href) + '">' + esc(c.label) + icon("arrow", "i-16") + "</a></li>"; }).join("") + "</ul></li>";
        return '<li data-mi style="--i:' + (k + 2) + '"><a href="' + esc(n.href) + '">' + esc(n.label) + icon("arrow", "i-18") + "</a></li>";
      }).join("") + "</ul>" +
      '<ul class="msheet__pages">' + menuFlat().concat([{ label: "Track my order", url: "my-account-orders.html" }]).map(function (n, k) { return '<li data-mi style="--i:' + (k + 13) + '"' + (n.child ? ' class="is-child"' : "") + ">" + navLink(n) + "</li>"; }).join("") + "</ul></nav>" +
      '<div class="msheet__auth" data-feat="accounts" data-mi style="--i:19">' + (LIVE.signedIn() ? '<a class="btn btn--primary btn--block btn--lg" href="my-account.html">My account</a><a class="btn btn--secondary btn--block btn--lg" href="login.html" data-sign-out>Log out</a>' : '<a class="btn btn--primary btn--block btn--lg" href="login.html">Log in</a><a class="btn btn--secondary btn--block btn--lg" href="register.html">Create account</a>') + '</div>' +
      langLink("msheet__lang", 'data-mi style="--i:20" ') +
      "</div></aside>" +
      // Search
      '<div class="modal search-modal" data-overlay="search" role="dialog" aria-label="Search"><div class="search-box">' + icon("search") + '<input type="search" placeholder="Search products…" data-search-input aria-label="Search products" /><button class="icon-btn" data-close aria-label="Close">' + icon("close") + '</button></div><div class="search-results" data-search-results></div></div>' +
      // Location: bottom sheet on phones (the desktop picker is the header dropdown)
      '<form class="modal modal--sheet" data-overlay="location" data-loc-form role="dialog" aria-label="Choose your location"><span class="sheet-handle" aria-hidden="true"></span>' +
      '<div class="modal__head"><h3>Choose your location</h3><button type="button" class="icon-btn" data-close aria-label="Close">' + icon("close") + "</button></div>" +
      '<div class="modal__body stack"><p class="loc-gate-only locmenu__copy">Stock differs by branch: pick your area and we’ll only show what we can deliver to you.</p><p class="loc-hint" data-loc-hint hidden></p>' +
      geoRows(true) + '<button type="submit" class="btn btn--primary btn--block btn--lg">Confirm location</button></div></form>' +
      // First visit: ask for location once, then fall back to the picker
      '<div class="modal modal--welcome" data-overlay="welcome" role="dialog" aria-label="Allow location"><div class="wc">' +
      '<span class="wc__art" aria-hidden="true"><i></i><i></i>' + icon("pin", "i-28") + "</span>" +
      "<h2>Allow location for a better experience</h2>" +
      "<p>We deliver from the branch nearest to you, and the delivery fee depends on your area. Share your location once and we’ll set it for you.</p>" +
      '<button type="button" class="btn btn--primary btn--block btn--lg" data-wc-allow>Allow location</button>' +
      '<button type="button" class="wc__skip" data-wc-skip>Choose on the map instead</button></div></div>' +
      // Shared bottom sheet: sort options, promo code, order note… (phones)
      '<div class="modal modal--sheet asheet" data-overlay="sheet" role="dialog" aria-modal="true" aria-labelledby="asheet-title"><span class="sheet-handle" aria-hidden="true"></span>' +
      '<div class="modal__head"><h3 id="asheet-title" data-sheet-title></h3><button type="button" class="icon-btn" data-close aria-label="Close">' + icon("close") + '</button></div><div class="modal__body" data-sheet-body></div></div>' +
      '<div class="toast-wrap" aria-live="polite"></div>'
    );
  }

  function geoRows(stacked) {
    var row = function (label, attr, opts) { return '<label class="locrow' + (stacked ? " locrow--stack" : "") + '"><span>' + label + '</span><select class="select" ' + attr + ">" + opts + "</select></label>"; };
    return row("City", "data-geo-city", cityOptions()) + row("Area", "data-geo-area", "") + row("District", "data-geo-district", "");
  }

  /* ---------- Delivery location on the map (shared/torta-map.js) ----------
     The pin decides the delivery area and the fee; only building details are typed. */
  function locFromSaved(a) {
    if (!a || !window.TortaMap) return null;
    var z = TortaMap.zoneFor(a);
    if (!z) return null;
    // The fee is the admin's: the checkout quote reads it from the pin (null until it has)
    return { lat: a.lat != null ? +a.lat : z.lat, lng: a.lng != null ? +a.lng : z.lng, city: z.city, area: z.area, district: z.district, fee: null, zone: z.id, street: a.road || "" };
  }
  // The header location counts only once it was set on the map (it then has coordinates)
  function mapLocation() { var v = load("location", null); return v && v.lat != null ? locFromSaved(v) && Object.assign(locFromSaved(v), { street: v.street || "" }) : null; }
  function paintLocCard(card, loc) {
    if (!card) return;
    if (!loc) {
      card.className = "locard locard--empty";
      card.innerHTML = '<span class="locard__ico">' + icon("pin", "i-24") + '</span><div class="locard__body"><b>Where should we deliver?</b><small>Pin your building on the map. The pin sets your delivery area and fee.</small></div>' +
        '<div class="locard__ctas"><button type="button" class="locard__primary" data-loc-gps>' + icon("pin", "i-18") + 'Use my current location</button><button type="button" class="locard__btn" data-loc-map>Choose on map</button></div>';
      return;
    }
    card.className = "locard";
    card.innerHTML = '<span class="locard__ico">' + icon("pin", "i-22") + '</span><div class="locard__body"><b>' + esc(loc.district + ", " + loc.area) + "</b><small>" + esc(loc.street || loc.city) + "</small>" +
      '<span class="locard__fee">' + icon("truck", "i-16") + "We deliver here" + (loc.fee != null ? " · " + money(loc.fee) + " delivery" : "") + "</span></div>" +
      '<button type="button" class="locard__btn" data-loc-map>Change on map</button>';
  }
  // Wires a location card: opens the map, then hands the confirmed pin to onPick
  function bindLocCard(card, getLoc, onPick) {
    if (!card) return;
    card.addEventListener("click", function (e) {
      var gps = !!e.target.closest("[data-loc-gps]");
      if (!gps && !e.target.closest("[data-loc-map]")) return;
      if (!window.TortaMap) { toast("The map couldn’t load. Check your connection.", "error"); return; }
      var cur = getLoc() || mapLocation();
      TortaMap.open({ start: cur || load("location", null) || undefined, locate: gps, cta: "Deliver here",
        note: gps ? "Finding you… then fine-tune the pin so it sits on your building." : "Move the map so the pin sits on your building. The pin sets your delivery area and fee.",
        onConfirm: function (loc) { card.classList.remove("is-error"); onPick(loc); } });
    });
  }
  // A location's city, area and district as the shopper reads them: the admin's own names in
  // the store's language, else the store's dictionary, else as given
  function placeText(v) {
    var l = PLACES ? LIVE.placeLabels(v, PLACES) : v, t = function (s) { return s ? TortaI18n.t(s) : ""; };
    return { city: t(l.city), area: t(l.area), district: t(l.district) };
  }
  var PLACE_SEP = TortaI18n.lang === "ar" ? "، " : ", ";
  // An option keeps the English name as its value (what the location saves) and shows the shopper's
  function placeOption(value, label, keep) { return '<option value="' + esc(value) + '"' + (value === keep ? " selected" : "") + ">" + esc(label) + "</option>"; }
  function cityOptions() { return Object.keys(GEO).map(function (c) { return placeOption(c, placeText({ city: c }).city); }).join(""); }
  // Cascading City → Area → District selects. Works for any container holding the three data attributes.
  function bindGeo(root, onChange) {
    var c = $("[data-geo-city]", root), a = $("[data-geo-area]", root), d = $("[data-geo-district]", root);
    if (!c || !a) return;
    function fillAreas(keep) {
      var areas = Object.keys(GEO[c.value] || {});
      a.innerHTML = areas.map(function (x) { return placeOption(x, placeText({ city: c.value, area: x }).area, keep); }).join("");
      fillDistricts();
    }
    function fillDistricts(keep) {
      if (!d) return;
      var ds = (GEO[c.value] || {})[a.value] || [];
      d.innerHTML = ds.map(function (x) { return placeOption(x, placeText({ city: c.value, area: a.value, district: x }).district, keep); }).join("");
    }
    c.addEventListener("change", function () { fillAreas(); onChange && onChange(); });
    a.addEventListener("change", function () { fillDistricts(); onChange && onChange(); });
    if (d) d.addEventListener("change", function () { onChange && onChange(); });
    return {
      set: function (city, area, district) { c.value = city; fillAreas(area); a.value = area; fillDistricts(district); if (d && district) d.value = district; },
      init: function () { fillAreas(); }
    };
  }

  function initShell() {
    document.addEventListener("click", function (e) {
      var mt = e.target.closest("[data-menu-toggle]");
      if (mt) { e.preventDefault(); if (document.body.classList.contains("menu-open")) closeOverlay(); else openOverlay("menu"); return; }
      var ml = e.target.closest(".msheet [data-lang-switch]");
      if (ml) { e.preventDefault(); TortaI18n.set(TortaI18n.lang === "ar" ? "en" : "ar"); return; }
      var o = e.target.closest("[data-open]");
      if (o) { e.preventDefault(); openOverlay(o.dataset.open); return; }
      if (e.target.closest("[data-close]")) { closeOverlay(); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeOverlay(); });

    // Location — Exception pattern.
    // Desktop: the header pill toggles a dropdown. Phones: the location card opens a bottom sheet.
    // First visit: a one-time "Allow location" prompt. Detection snaps to the nearest district in
    // GEO_POINTS (no map API); every failure lands on the manual picker, and dismissing the picker
    // during that first visit accepts the default area, so an area is always resolved.
    var DEFAULT_LOC = { city: "Cairo", area: "New Cairo", district: "Fifth Settlement" };
    var locForms = $$("[data-loc-form]"), menu = $("[data-locmenu]");
    var geos = locForms.map(function (f) { return bindGeo(f); });
    function current() { return load("location", null) || DEFAULT_LOC; }
    function paintLoc(v) {
      var l = placeText(v);
      $$("[data-loc-place]").forEach(function (el) { el.textContent = "| " + l.area + PLACE_SEP + l.city; });
      $$("[data-loc-street]").forEach(function (el) { el.textContent = l.district; });
      $$("[data-loc-label]").forEach(function (el) { el.textContent = l.area; });
    }
    function fillForms(v) { geos.forEach(function (g) { if (g) g.set(v.city, v.area, v.district); }); }
    function hint(msg) { $$("[data-loc-hint]").forEach(function (el) { el.textContent = msg || ""; el.hidden = !msg; }); }
    function closeMenu() { if (menu) { menu.classList.remove("is-open"); $("[data-loc-toggle]", menu).setAttribute("aria-expanded", "false"); } }
    function endGate() { document.body.classList.remove("loc-gate"); $(".backdrop").classList.remove("is-open"); document.body.classList.remove("no-scroll"); }
    function commit(v, quiet) {
      persist("location", v); paintLoc(v); fillForms(v); closeMenu(); endGate(); closeOverlay();
      var l = placeText(v);
      if (!quiet) toast("Delivering to " + (l.district ? l.district + PLACE_SEP : "") + l.area);
    }
    function openPicker() {
      var desktop = menu && menu.offsetParent && matchMedia("(min-width: 768px)").matches;
      if (desktop) { menu.classList.add("is-open"); $("[data-loc-toggle]", menu).setAttribute("aria-expanded", "true"); } else openOverlay("location");
      if (document.body.classList.contains("loc-gate")) { $(".backdrop").classList.add("is-open"); document.body.classList.add("no-scroll"); }
    }
    function dismissGate() { if (document.body.classList.contains("loc-gate")) commit(current(), true); }
    paintLoc(current()); fillForms(current());
    // The admin's cities, areas and districts replace the stand-ins, named in the store's language
    LIVE.places().then(function (cities) {
      var tree = {};
      cities.forEach(function (c) {
        if (!c.areas.length) return;
        tree[c.name] = {};
        c.areas.forEach(function (a) { tree[c.name][a.name] = a.districts.map(function (d) { return d.name; }); });
      });
      PLACES = cities;
      if (Object.keys(tree).length) GEO = tree;
      $$("[data-geo-city]").forEach(function (s) { s.innerHTML = cityOptions(); });
      paintLoc(current()); fillForms(current());
    }, function () { /* the stand-ins stay; the map still sets the location */ });
    // The header location is set on the map: the pin decides the delivery area
    function openMap(o) {
      o = o || {};
      if (!window.TortaMap) { openPicker(); return; }
      endGate(); closeMenu();
      TortaMap.open({ start: o.start || current(), note: o.note, locate: o.locate, onConfirm: function (loc) { commit(loc); } });
    }
    document.addEventListener("click", function (e) {
      var t = e.target.closest('[data-loc-toggle], [data-open="location"]');
      if (!t || !window.TortaMap) return;
      e.preventDefault(); e.stopImmediatePropagation();
      openMap();
    }, true);
    locForms.forEach(function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        commit({ city: $("[data-geo-city]", f).value, area: $("[data-geo-area]", f).value, district: $("[data-geo-district]", f).value });
      });
    });
    if (menu) {
      $("[data-loc-toggle]", menu).addEventListener("click", function () {
        if (menu.classList.contains("is-open")) { if (!document.body.classList.contains("loc-gate")) closeMenu(); return; }
        hint(""); fillForms(current()); openPicker();
      });
      document.addEventListener("click", function (e) {
        if (!menu.classList.contains("is-open") || e.target.closest("[data-locmenu]") || e.target.closest("[data-overlay]")) return;
        if (document.body.classList.contains("loc-gate")) dismissGate(); else closeMenu();
      });
    }
    $('[data-overlay="location"]') && $('[data-overlay="location"]').addEventListener("overlay:open", function () { fillForms(current()); });
    $(".backdrop").addEventListener("click", dismissGate);
    document.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; if (document.body.classList.contains("loc-gate")) dismissGate(); else closeMenu(); });

    // First-visit prompt
    function km(a1, o1, a2, o2) {
      var rad = Math.PI / 180, dA = (a2 - a1) * rad, dO = (o2 - o1) * rad;
      var x = Math.sin(dA / 2) * Math.sin(dA / 2) + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin(dO / 2) * Math.sin(dO / 2);
      return 12742 * Math.asin(Math.sqrt(x));
    }
    function toPicker(v, msg) {
      closeOverlay();
      setTimeout(function () { if (v) fillForms(v); document.body.classList.add("loc-gate"); hint(msg); openPicker(); }, 0);
    }
    var wc = $('[data-overlay="welcome"]');
    // Torta demo: no first-visit location prompt (it would pop up on every design switch in a sales demo);
    // the header picker stays. Remove CONFIG.askLocation = false to bring the prompt back.
    if (wc && CONFIG.askLocation !== false && load("location", null) === null && !load("loc-asked", false) && document.body.dataset.page !== "checkout" && document.body.dataset.page !== "payment") {
      persist("loc-asked", true);
      var allow = $("[data-wc-allow]", wc);
      allow.addEventListener("click", function () {
        if (!window.TortaMap) return toPicker(null, "");
        if (!navigator.geolocation) { closeOverlay(); return openMap({ note: "This browser can’t share a location. Search for your area or move the map to your building." }); }
        allow.disabled = true; allow.textContent = "Finding you…";
        navigator.geolocation.getCurrentPosition(function (pos) {
          closeOverlay(); openMap({ start: { lat: pos.coords.latitude, lng: pos.coords.longitude }, note: "We found you. Fine-tune the pin so it sits on your building." });
        }, function (err) {
          closeOverlay(); openMap({ note: err && err.code === 1 ? "Location is off, no problem. Search for your area or move the map to your building." : "We couldn’t find you. Search for your area or move the map to your building." });
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 });
      });
      $("[data-wc-skip]", wc).addEventListener("click", function () { closeOverlay(); if (window.TortaMap) openMap({ note: "Search for your area or move the map so the pin sits on your building." }); else toPicker(null, ""); });
      setTimeout(function () { openOverlay("welcome"); }, 500);
    }

    // Search
    var input = $("[data-search-input]");
    var results = $("[data-search-results]");
    // The admin's search (name, short description and SKU, both languages, every word must match)
    var searchSeq = 0, searchTimer = null;
    function hitHTML(p) {
      return '<a class="search-hit" href="product.html?id=' + p.id + '">' + ph(false, { ar: "1 / 1" }) + '<span style="flex:1"><b style="font-size:14px;display:block">' + esc(p.name) + '</b><small class="muted">' + catName(p.cat) + '</small></span><span class="price">' + money(p.price) + "</span></a>";
    }
    function runSearch() {
      var q = input.value.trim(), seq = ++searchSeq;
      clearTimeout(searchTimer);
      if (!q) { results.innerHTML = '<p class="muted" style="font-size:12px;padding:6px 10px;text-transform:uppercase;letter-spacing:.08em">Popular right now</p>' + PRODUCTS.slice(0, 6).map(hitHTML).join(""); return; }
      results.innerHTML = '<div class="empty" role="status"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">Searching…</p></div>';
      searchTimer = setTimeout(function () {
        LIVE.search({ q: q, perPage: 6 }).then(function (r) {
          if (seq !== searchSeq) return;
          var hits = r.list.map(function (x) { return byId(x.id) || x; });
          results.innerHTML = hits.length ? hits.map(hitHTML).join("") + (r.meta.total > hits.length ? '<a class="search-hit search-hit--all" href="shop.html?q=' + encodeURIComponent(q) + '"><b style="flex:1">See all ' + r.meta.total + " results</b>" + icon("arrow", "i-18") + "</a>" : "")
            : '<div class="empty"><p class="muted">No products match “' + esc(q) + "”.</p></div>";
        }, function (e) {
          if (seq !== searchSeq) return;
          results.innerHTML = '<div class="empty" role="alert"><p class="muted">' + esc(e.message) + "</p></div>";
        });
      }, 250);
    }
    if (input) {
      input.addEventListener("input", runSearch);
      input.addEventListener("keydown", function (e) { if (e.key === "Enter" && input.value.trim()) location.href = "shop.html?q=" + encodeURIComponent(input.value.trim()); });
      runSearch();
    }

    // Demo forms: intercept, toast, optional redirect
    document.addEventListener("submit", function (e) {
      var f = e.target.closest("[data-demo-form]");
      if (!f) return;
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      toast(f.dataset.demoForm || "Saved");
      if (f.dataset.reset !== "false") f.reset();
      if (f.dataset.redirect) setTimeout(function () { location.href = f.dataset.redirect; }, 450);
    });

    document.addEventListener("click", function (e) { if (e.target.closest("[data-sign-out]")) LIVE.signOut(); });
    // Favourites (delegated)
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-fav]");
      if (!b) return;
      e.preventDefault();
      var id = b.dataset.fav, favs = Store.favs(), i = favs.indexOf(id);
      if (i > -1) favs.splice(i, 1); else favs.push(id);
      Store.setFavs(favs);
      // bounce the heart (and a little ring burst when saving)
      b.classList.remove("is-pop", "is-unpop"); void b.offsetWidth; b.classList.add(i > -1 ? "is-unpop" : "is-pop");
      setTimeout(function () { b.classList.remove("is-pop", "is-unpop"); }, 700);
      toast(i > -1 ? "Removed from favourites" : "Saved to favourites");
    });
    on("favs", paintFavs);
    paintFavs();

    // Quick add (delegated)
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]");
      if (!b) return;
      e.preventDefault();
      var p = byId(b.dataset.add);
      if (!p) return;
      var v = b.dataset.variant || [p.sizes && p.sizes[0], p.colors && p.colors[0].name].filter(Boolean).join(" · ");
      addToCart(p.id, +(b.dataset.qty || 1), v);
    });

    // Password eye toggles
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pass-toggle]");
      if (!b) return;
      var inp = b.parentNode.querySelector("input");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    initCart();
    initWidgets();
    initHeaderMenus();
    initLangSwitch();
    initNavDrops();
    initCartDock();
    initHeaderOverlay();
    initCountdowns();
  }
  function paintFavs() {
    var favs = Store.favs();
    $$("[data-fav]").forEach(function (b) { var on = favs.indexOf(b.dataset.fav) > -1; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on); });
    $$("[data-fav-count]").forEach(function (el) { el.textContent = favs.length || ""; });
  }

  /* ---------- Cart ----------
     A line is {id, qty, v} (key "ob-torta-cart", shared with the Premium design). v is the variant:
     the size label first (cake sizes contain " · " themselves), then optional " · Message: …".
     Sized products cost round(price × sizeX[i]) for size i, so every total follows the size. */
  function sizeIndex(p, v) {
    if (!p || !p.sizes || !v) return -1;
    for (var i = 0; i < p.sizes.length; i++) if (v === p.sizes[i] || v.indexOf(p.sizes[i] + " · ") === 0) return i;
    return -1;
  }
  function sizeMult(p, v) { var i = sizeIndex(p, v); return i > -1 && p.sizeX && p.sizeX[i] ? p.sizeX[i] : 1; }
  function unitPrice(p, v) { return Math.round(p.price * sizeMult(p, v)); }
  function unitOld(p, v) { return p.old ? Math.round(p.old * sizeMult(p, v)) : 0; }
  // Variant chips: the size label stays whole, the rest splits on " · "
  function vTags(p, v) {
    if (!v) return [];
    var i = sizeIndex(p, v), out = [];
    if (i > -1) { out.push(p.sizes[i]); v = v.slice(p.sizes[i].length).replace(/^ · /, ""); }
    return out.concat(v ? v.split(" · ") : []);
  }
  function vTagsHTML(p, v) { return vTags(p, v).map(function (t) { return '<span class="vtag' + (/^Message: /.test(t) ? " vtag--msg" : "") + '">' + esc(t) + "</span>"; }).join(""); }
  // A line's extras (x: [{ id, n, p }], one of each per unit) and whether it is paid with points (pts)
  function extrasSum(x) { return (x || []).reduce(function (s, e) { return s + e.p; }, 0); }
  function extrasKey(x) { return (x || []).map(function (e) { return e.id; }).sort().join(","); }
  function lineMoney(p, l) { return (l.pts ? 0 : unitPrice(p, l.v)) + extrasSum(l.x); }
  // Switched off at the branch the checkout last found for this basket (shared/torta-slots.js, on cart and checkout)
  function offAtBranch(l) { return !!window.TortaSlots && TortaSlots.off({ id: l.p.id, v: l.v, qty: l.qty, x: l.x }); }
  function cartLines() {
    return Store.cart().map(function (l) {
      var p = byId(l.id); if (!p) return null;
      var pts = LIVE.pointsOf(p, l.v), x = extrasSum(l.x), old = unitOld(p, l.v);
      return { p: p, qty: l.qty, v: l.v, x: l.x || [], pts: !!l.pts && pts > 0, ptsEach: pts, price: lineMoney(p, l), old: l.pts || !old ? 0 : old + x };
    }).filter(Boolean);
  }
  // Bundles and gift cards, in the cart's shape
  function otherLines() {
    return Store.bundles().map(function (b, i) {
      return { kind: "bundle", i: i, name: b.name, qty: b.qty, price: b.price, img: b.img, tags: b.picks.map(function (k) { return k.quantity + " × " + k.name; }) };
    }).concat(Store.cakes().map(function (c, i) {
      return { kind: "cake", i: i, name: "Custom cake", qty: c.qty, price: c.price, img: c.img, tags: c.tags || [] };
    })).concat(Store.builds().map(function (b, i) {
      return { kind: "build", i: i, name: b.name, qty: b.qty, price: b.price, img: b.img, tags: b.tags || [] };
    })).concat(Store.giftCards().map(function (g, i) {
      return { kind: "gc", i: i, name: g.name + " gift card", qty: 1, price: g.amount, img: g.img, tags: ["For " + g.recipientName] };
    }));
  }
  function cartSubtotal() { return cartLines().concat(otherLines()).reduce(function (s, l) { return s + l.price * l.qty; }, 0); }
  function cartCount() { return cartLines().concat(otherLines()).reduce(function (s, l) { return s + l.qty; }, 0); }
  function cartPoints() { return cartLines().reduce(function (s, l) { return s + (l.pts ? l.ptsEach * l.qty : 0); }, 0); }
  function addToCart(id, qty, v, silent, x) {
    var pr = byId(id);
    if (!pr) return;
    if (pr.soldOut) { toast(esc(pr.name) + " is sold out today", "error"); return; }
    var c = Store.cart(), found = null;
    c.forEach(function (l) { if (l.id === id && (l.v || "") === (v || "") && extrasKey(l.x) === extrasKey(x)) found = l; });
    if (found) found.qty += qty; else c.push(x && x.length ? { id: id, qty: qty, v: v || "", x: x } : { id: id, qty: qty, v: v || "" });
    Store.setCart(c);
    if (!silent) openOverlay("cart");
  }
  function setQty(index, qty) {
    var c = Store.cart();
    if (qty <= 0) c.splice(index, 1); else c[index].qty = qty;
    Store.setCart(c);
  }
  function extrasTagsHTML(x) { return (x || []).map(function (e) { return '<span class="vtag vtag--extra">' + esc(e.n) + "</span>"; }).join(""); }
  // "Pay with points" on a line that has a points price; a guest is told to sign in (a guest has none)
  function ptsToggleHTML(l, i) {
    if (!l.ptsEach || !on_("points")) return "";
    if (!LIVE.signedIn()) return '<a class="vtag vtag--pts" href="login.html?next=cart.html">Sign in to pay ' + l.ptsEach.toLocaleString("en-US") + " points each</a>";
    return '<label class="vtag vtag--pts"><input type="checkbox" data-line-pts="' + i + '"' + (l.pts ? " checked" : "") + "> Pay with " + (l.ptsEach * l.qty).toLocaleString("en-US") + " points</label>";
  }
  function otherLineHTML(o) {
    var img = o.img ? '<div class="ph ph--photo" data-obm="1" style="aspect-ratio:1/1"><img class="is-loaded" src="' + esc(o.img) + '" alt=""></div>' : '<div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon("gift", "i-28") + "</div>";
    var ref = o.kind + ":" + o.i;
    return '<div class="line line--' + o.kind + '">' + img + "<div>" +
      '<span class="line__name">' + esc(o.name) + '</span><div class="line__meta">' + o.tags.map(function (t) { return '<span class="vtag">' + esc(t) + "</span>"; }).join("") + '<span class="vtag">' + o.qty + " × " + o.price.toLocaleString("en-US") + "</span></div>" +
      (o.kind === "bundle" || o.kind === "cake" || o.kind === "build" ? '<div class="qty qty--sm"><button data-other-dec="' + ref + '" aria-label="' + (o.qty > 1 ? "Decrease" : "Remove") + '"' + (o.qty > 1 ? "" : ' class="is-trash"') + '>' + icon(o.qty > 1 ? "minus" : "trash", "i-16") + "</button><span>" + o.qty + '</span><button data-other-inc="' + ref + '" aria-label="Increase">' + icon("plus", "i-16") + "</button></div>" : "") +
      '</div><div class="line__price"><span class="price">' + money(o.price * o.qty) + "</span>" + (o.kind === "bundle" || o.kind === "cake" || o.kind === "build" ? "" : '<div><button class="line__remove line__remove--icon" data-other-remove="' + ref + '" aria-label="Remove">' + icon("trash", "i-16") + "</button></div>") + "</div></div>";
  }
  function otherQty(ref, d) {
    var k = ref.split(":"), i = +k[1];
    if (k[0] === "gc") { var g = Store.giftCards(); g.splice(i, 1); Store.setGiftCards(g); return; }
    if (k[0] === "cake") {
      var c = Store.cakes(); c[i].qty = Math.min(20, c[i].qty + d);
      if (d === 0 || c[i].qty <= 0) c.splice(i, 1);
      Store.setCakes(c); return;
    }
    if (k[0] === "build") {
      var bd = Store.builds(); bd[i].qty = Math.min(20, bd[i].qty + d);
      if (d === 0 || bd[i].qty <= 0) bd.splice(i, 1);
      Store.setBuilds(bd); return;
    }
    var b = Store.bundles(); b[i].qty += d;
    if (d === 0 || b[i].qty <= 0) b.splice(i, 1);
    Store.setBundles(b);
  }
  function lineHTML(l, i, big) {
    var tags = vTagsHTML(l.p, l.v) + extrasTagsHTML(l.x) + ptsToggleHTML(l, i) + (l.p.soldOut ? '<span class="vtag vtag--soldout">Sold out</span>' : "") + (offAtBranch(l) ? '<span class="vtag vtag--soldout">Not available at this branch</span>' : "");
    var price = l.pts ? '<span class="price">' + (l.ptsEach * l.qty).toLocaleString("en-US") + " pts" + (l.price ? " + " + money(l.price * l.qty) : "") + "</span>" : l.old ? '<span class="price price--sale">' + money(l.price * l.qty) + '</span><div class="price__old" style="margin:0">' + money(l.old * l.qty) + "</div>" : '<span class="price">' + money(l.price * l.qty) + "</span>";
    return '<div class="line" data-line-id="' + l.p.id + '"><a href="product.html?id=' + l.p.id + '">' + ph(false, { ar: "1 / 1" }) + "</a><div>" +
      '<a class="line__name" href="product.html?id=' + l.p.id + '">' + esc(l.p.name) + '</a><div class="line__meta">' + tags + '<span class="vtag">' + l.qty + " × " + l.price.toLocaleString("en-US") + "</span></div>" +
      '<div class="qty qty--sm"><button data-qty-dec="' + i + '" aria-label="' + (l.qty > 1 ? "Decrease" : "Remove") + '"' + (l.qty > 1 ? "" : ' class="is-trash"') + '>' + icon(l.qty > 1 ? "minus" : "trash", "i-16") + "</button><span>" + l.qty + '</span><button data-qty-inc="' + i + '" aria-label="Increase">' + icon("plus", "i-16") + "</button></div>" +
      '</div><div class="line__price">' + price + "</div></div>";
  }
  // Compact free-delivery meter. Lives in the drawer footer / cart summary,
  // directly above the subtotal, so it stays visible while the list scrolls.
  // Crossing the threshold (not landing on a page already above it) plays a short celebration:
  // the meter turns festive, the icon pops and a burst of confetti comes off it.
  var shipWasFree = null;
  // freeNow: the checkout quote already gives free delivery (an offer below the store's threshold)
  function shipMeterHTML(sub, freeNow) {
    var left = CONFIG.freeShippingAt - sub, pct = freeNow ? 100 : Math.min(100, (sub / CONFIG.freeShippingAt) * 100), done = freeNow || left <= 0;
    var celebrate = false;   // Basic (free) template: no celebration effect
    setTimeout(function () { shipWasFree = done; if (celebrate) shipConfetti(); }, 0);
    return '<div class="ship-meter' + (done ? " is-done" : "") + (celebrate ? " is-celebrate" : "") + '" role="status" data-feat="freeShipBar">' +
      '<span class="ship-meter__icon">' + icon(done ? "check" : "truck", "i-16") + "</span>" +
      '<div class="ship-meter__main"><span class="ship-meter__text">' + (done ? "Your order gets <b>free delivery</b>" : "<b>" + money(left) + "</b> away from free delivery") + "</span>" +
      '<span class="ship-meter__bar"><span style="width:' + pct + '%"></span></span></div></div>';
  }
  function shipConfetti() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var colors = ["var(--brand)", "var(--accent)", "var(--heading, var(--ink))", "#FFD166", "#D7E8BD"];
    $$(".ship-meter.is-celebrate").forEach(function (m) {
      if (!m.offsetParent) return;
      var box = document.createElement("span"); box.className = "ship-confetti"; box.setAttribute("aria-hidden", "true");
      for (var k = 0; k < 26; k++) {
        var c = document.createElement("i"), a = -Math.PI * (0.1 + 0.8 * Math.random()), d = 50 + Math.random() * 70;
        c.style.cssText = "--x:" + Math.round(Math.cos(a) * d * 1.6) + "px;--y:" + Math.round(Math.sin(a) * d) + "px;--r:" + Math.round(Math.random() * 540 - 270) + "deg;--d:" + Math.round(Math.random() * 120) + "ms;background:" + colors[k % colors.length] + (k % 3 ? "" : ";border-radius:50%");
        box.appendChild(c);
      }
      m.appendChild(box);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); m.classList.remove("is-celebrate"); }, 1600);
    });
  }
  function emptyCartHTML() {
    return '<div class="empty"><div class="empty__icon">' + icon("box", "i-28") + '</div><h3>Your cart is empty</h3><p class="muted">Browse the shop and add something you love.</p><a href="shop.html" class="btn btn--primary">Start shopping</a></div>';
  }
  function renderCart() {
    var lines = cartLines(), sub = cartSubtotal(), count = cartCount();
    $$("[data-cart-count]").forEach(function (el) { el.textContent = count || ""; });
    $$("[data-cart-total]").forEach(function (el) { el.textContent = count ? money(sub) : "Cart"; });
    var body = $("[data-cart-drawer]"), foot = $("[data-cart-foot]");
    if (body) {
      $("[data-cart-items-label]").textContent = count ? "(" + count + ")" : "";
      var others = otherLines();
      body.innerHTML = lines.length || others.length ? lines.map(function (l, i) { return lineHTML(l, i); }).join("") + others.map(otherLineHTML).join("") : emptyCartHTML();
      foot.hidden = !count;
      foot.innerHTML = shipMeterHTML(sub) + '<div class="totals"><div class="grand" style="border:0;padding:0"><span>Subtotal</span><span>' + money(sub) + '</span></div></div><p class="muted" style="font-size:12px;margin-top:-4px">Delivery and discounts are calculated at checkout.</p>' +
        '<a href="checkout.html" class="btn btn--primary btn--lg btn--block">Checkout</a><button type="button" class="btn btn--secondary btn--block" data-close>Continue shopping</button>';
    }
    emit("cart-rendered");
  }
  function initCart() {
    document.addEventListener("click", function (e) {
      var inc = e.target.closest("[data-qty-inc]"), dec = e.target.closest("[data-qty-dec]"), rm = e.target.closest("[data-qty-remove]");
      var c = Store.cart();
      var oi = e.target.closest("[data-other-inc]"), od = e.target.closest("[data-other-dec]"), orm = e.target.closest("[data-other-remove]");
      if (oi) return otherQty(oi.dataset.otherInc, 1);
      if (od) return otherQty(od.dataset.otherDec, -1);
      if (orm) { otherQty(orm.dataset.otherRemove, 0); toast("Item removed"); return; }
      if (inc) setQty(+inc.dataset.qtyInc, c[+inc.dataset.qtyInc].qty + 1);
      else if (dec) setQty(+dec.dataset.qtyDec, c[+dec.dataset.qtyDec].qty - 1);
      else if (rm) { setQty(+rm.dataset.qtyRemove, 0); toast("Item removed"); }
    });
    // Pay a line with points, or with money again
    document.addEventListener("change", function (e) {
      var t = e.target.closest("[data-line-pts]"); if (!t) return;
      var c = Store.cart(), l = c[+t.dataset.linePts];
      if (t.checked) l.pts = true; else delete l.pts;
      Store.setCart(c);
    });
    on("cart", renderCart);
    renderCart();
  }

  /* ---------- Product card (Exception pattern) ----------
     Square image · heart top-left · badge top-right · price first, then name.
     The bottom-right widget depends on the product type:
       simple   → "+" button that elastically expands into trash/minus · qty · plus
       variable → chevron that opens the product page to pick options
     The counter mirrors the real cart line (same id, no variant).          */
  function isVariable(p) { return !!(p.sizes || p.colors); }
  function simpleLineIndex(id) {
    var c = Store.cart();
    for (var i = 0; i < c.length; i++) if (c[i].id === id && !c[i].v) return i;
    return -1;
  }
  function simpleQty(id) { var i = simpleLineIndex(id); return i > -1 ? Store.cart()[i].qty : 0; }
  function priceHTML(p) {
    // Whole prices read cleaner without ".00"; only real piastres are shown
    var whole = Math.floor(p.price), dec = p.price === whole ? "" : (p.price - whole).toFixed(2).slice(1);
    return '<div class="pcard__price"><span class="pcard__amt"><b>' + whole.toLocaleString("en-US") + "</b>" + (dec ? "<small>" + dec + "</small>" : "") + "<small>" + CONFIG.currency + "</small></span>" +
      (p.old ? '<s class="pcard__old">' + money(p.old) + "</s>" : "") + "</div>";
  }
  function widgetHTML(p) {
    if (isVariable(p)) {
      return '<a class="pw pw--go" data-feat="quickAdd" href="product.html?id=' + p.id + '" aria-label="Choose options for ' + esc(p.name) + '">' + icon("right", "i-24") + '<span class="pw__label">Choose options</span></a>';
    }
    var q = simpleQty(p.id);
    return '<span class="pw" data-feat="quickAdd" data-pw="' + p.id + '">' +
      '<button type="button" class="pw__add" data-pw-add aria-label="Add ' + esc(p.name) + ' to cart"' + (q ? " hidden" : "") + ">" + icon("plus", "i-24") + '<span class="pw__label">Add to cart</span></button>' +
      '<span class="pw__counter" data-pw-counter' + (q ? "" : " hidden") + ">" +
      '<button type="button" class="pw__dec" data-pw-dec data-icon="' + (q > 1 ? "minus" : "trash") + '" aria-label="Remove one">' + icon(q > 1 ? "minus" : "trash", "i-18") + "</button>" +
      '<span class="pw__qty" data-pw-qty aria-live="polite">' + (q || 1) + "</span>" +
      '<button type="button" class="pw__inc" data-pw-inc aria-label="Add one more">' + icon("plus", "i-16") + "</button></span></span>";
  }
  // Dashboard hooks: heart → wishlist, badge → badges, stars → reviews, +/chevron → quickAdd (data-feat);
  // a sold-out product shows a label instead of the add widget
  // The admin's colours for its badge (Catalog → Callouts); a flash sale's "-20%" keeps the store's own
  function badgeCss(p) {
    var c = p.badgeStyle;
    if (!c || /^-\d+%$/.test(p.badge)) return "";
    // !important: the designs paint card badges with !important rules of their own
    // Standard: a light tint of the dashboard's badge colour, with the colour itself as the text
    return "background:color-mix(in srgb, " + c.bg + " 12%, #fff) !important;color:color-mix(in srgb, " + c.bg + " 88%, #000) !important";
  }
  function badgeClass(b) { return b === "Sale" || /^-\d+%$/.test(b) ? "pill--error" : b === "New" ? "pill--brand" : "pill--warn"; }
  function cardHTML(p) {
    var badgeCls = badgeClass(p.badge);
    return '<article class="pcard' + (isVariable(p) ? " pcard--variable" : "") + (p.soldOut ? " pcard--soldout" : "") + '">' +
      '<div class="pcard__media">' +
      '<a href="product.html?id=' + p.id + '" class="pcard__img" tabindex="-1" aria-hidden="true">' + ph(false, { ar: "1 / 1" }) + "</a>" +
      '<button type="button" class="pcard__fav card__fav" data-fav="' + p.id + '" data-feat="wishlist" aria-label="Save ' + esc(p.name) + '">' + icon("heart", "i-18") + "</button>" +
      (p.badge ? '<span class="pcard__badge pill ' + badgeCls + " callout callout--" + String(p.badge).toLowerCase().replace(/[^a-z]+/g, "") + '"' + ""   /* one calm badge style (admin badge colours set aside on this branch) */ + ' data-feat="badges">' + p.badge + "</span>" : "") +
      (p.soldOut ? '<span class="pcard__soldout">Sold out</span>' : widgetHTML(p)) + "</div>" +
      '<div class="pcard__body">' + priceHTML(p) +
      '<a class="pcard__name" href="product.html?id=' + p.id + '">' + esc(p.name) + "</a>" +
      (p.rating ? '<span class="pcard__rating" data-feat="reviews">' + icon("star", "i-16") + p.rating.toFixed(1) + " <small>(" + p.reviews + ")</small></span>" : "") +
      '<span class="pcard__meta">' + (isVariable(p) ? (p.sizes ? p.sizes.length + " sizes" : p.colors.length + " colours") : catName(p.cat)) + "</span></div></article>";
  }
  // Repaint every simple-product widget from the cart (no animation).
  function paintWidgets() {
    $$("[data-pw]").forEach(function (w) {
      var q = simpleQty(w.dataset.pw);
      $("[data-pw-add]", w).hidden = !!q;
      $("[data-pw-counter]", w).hidden = !q;
      if (q) {
        $("[data-pw-qty]", w).textContent = q;
        var dec = $("[data-pw-dec]", w), want = q > 1 ? "minus" : "trash";
        if (dec.dataset.icon !== want) { dec.dataset.icon = want; dec.innerHTML = icon(want, "i-18"); }
      }
    });
  }
  // A brand-coloured dot arcs from the button into the header cart, then the badge bumps.
  function flyToCart(fromEl, done) {
    var cart = $$('[data-open="cart"]').filter(function (b) { return b.offsetParent; })[0];
    if (!cart || !fromEl || !fromEl.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (done) done(); return; }
    var a = fromEl.getBoundingClientRect(), b = cart.getBoundingClientRect();
    var sx = a.left + a.width / 2, sy = a.top + a.height / 2, ex = b.left + b.width / 2, ey = b.top + b.height / 2;
    var dot = document.createElement("div");
    dot.className = "fly-dot";
    dot.style.left = sx + "px"; dot.style.top = sy + "px";
    document.body.appendChild(dot);
    var midX = (ex - sx) / 2, midY = Math.min(sy, ey) - 90 - sy;
    var anim = dot.animate([
      { transform: "translate(-50%,-50%) translate(0,0) scale(1)", offset: 0 },
      { transform: "translate(-50%,-50%) translate(" + midX + "px," + midY + "px) scale(1.35)", borderRadius: "60% 40% 55% 45%", offset: .5 },
      { transform: "translate(-50%,-50%) translate(" + (ex - sx) + "px," + (ey - sy) + "px) scale(.35)", opacity: .5, offset: 1 }
    ], { duration: 750, easing: "cubic-bezier(.5,0,.35,1)" });
    anim.onfinish = function () {
      dot.parentNode.removeChild(dot);
      cart.classList.toggle("cart-bump", false); void cart.offsetWidth; cart.classList.add("cart-bump");
      if (done) done();
    };
  }
  function initWidgets() {
    document.addEventListener("click", function (e) {
      var add = e.target.closest("[data-pw-add]"), inc = e.target.closest("[data-pw-inc]"), dec = e.target.closest("[data-pw-dec]");
      if (!add && !inc && !dec) return;
      e.preventDefault();
      var w = e.target.closest("[data-pw]"), id = w.dataset.pw;
      if (add) {
        var counter = $("[data-pw-counter]", w);
        add.hidden = true; counter.hidden = false;
        $("[data-pw-qty]", w).textContent = 1;
        counter.classList.toggle("is-pop", false); void counter.offsetWidth; counter.classList.add("is-pop");
        flyToCart(counter, function () { addToCart(id, 1, "", true); });
        return;
      }
      var i = simpleLineIndex(id);
      if (inc) { if (i > -1) setQty(i, Store.cart()[i].qty + 1); else addToCart(id, 1, "", true); }
      if (dec && i > -1) setQty(i, Store.cart()[i].qty - 1);
    });
    on("cart", paintWidgets);
  }
  // Computed shelves for the home tabs. Products with photos lead; categories are mixed so one doesn't fill the row.
  //   s-new  New Arrivals: "New" badge first, then the latest added
  //   s-best Best Selling: most reviewed, best rated
  //   s-rec  Recommended for you: the categories of the shopper's favourites and cart, then top rated
  function smartShelf(key) {
    var pics = function (a, b) { return (b.img ? 1 : 0) - (a.img ? 1 : 0); };
    var list = PRODUCTS.slice(), score;
    if (key === "s-new") score = function (p, i) { return (/new/i.test(p.badge || "") ? 1e6 : 0) + i; };
    else if (key === "s-best") score = function (p) { return (p.reviews || 0) * (p.rating || 4); };
    else {
      var cats = {};
      Store.favs().concat(Store.cart().map(function (l) { return l.id; })).forEach(function (id) { var p = byId(String(id).split(":")[0]); if (p) cats[p.cat] = (cats[p.cat] || 0) + 1; });
      score = function (p) { return (cats[p.cat] || 0) * 1000 + (p.rating || 4) * 100 + ((p.reviews || 0) % 37); };
    }
    var ranked = list.map(function (p, i) { return { p: p, s: score(p, i) }; }).sort(function (a, b) { return pics(a.p, b.p) || b.s - a.s; }).map(function (x) { return x.p; });
    // round-robin by category so the row shows variety
    var by = {}, order = [], out = [];
    ranked.forEach(function (p) { if (!by[p.cat]) { by[p.cat] = []; order.push(p.cat); } by[p.cat].push(p); });
    for (var r = 0; out.length < ranked.length; r++) order.forEach(function (c) { if (by[c][r]) out.push(by[c][r]); });
    return out.sort(pics);
  }
  // <div data-shelf="best|all|cat|p01,p02" data-limit="4">
  function fillShelves(root) {
    $$("[data-shelf]", root).forEach(function (el) {
      var key = el.dataset.shelf, limit = +(el.dataset.limit || 8), list;
      if (key === "all") list = PRODUCTS.slice();
      else if (key === "favs") list = Store.favs().map(byId).filter(Boolean);
      else if (key === "viewed") list = Store.viewed().map(byId).filter(Boolean);
      else if (key.indexOf(",") > -1 || /^[a-z]\d+$/.test(key)) list = key.split(",").map(byId).filter(Boolean);
      else if (key === "sale") list = PRODUCTS.filter(function (p) { return p.old; });
      else if (key === "s-new" || key === "s-best" || key === "s-rec") list = smartShelf(key);
      else list = PRODUCTS.filter(function (p) { return p.cat === key; });
      // showcase shelves only use products that have a photo (saved favourites always show)
      var pics = key !== "favs" && PRODUCTS.some(function (p) { return p.img; });
      if (pics) list = list.filter(function (p) { return p.img; });
      // Recently viewed: once something has been viewed, top the row up with photo products from the same
      // categories (then any with photos) so it never sits half-empty
      // On a product page: only what the shopper really viewed, minus the product open now
      var only = el.hasAttribute("data-viewed-only");
      if (only) list = list.filter(function (p) { return p.id !== param("id"); });
      if (key === "viewed" && !only && list.length && list.length < limit) {
        var vcats = list.map(function (p) { return p.cat; });
        PRODUCTS.filter(function (p) { return p.img && vcats.indexOf(p.cat) > -1 && list.indexOf(p) < 0; })
          .concat(PRODUCTS.filter(function (p) { return p.img && vcats.indexOf(p.cat) < 0; }))
          .forEach(function (p) { if (list.length < limit && list.indexOf(p) < 0) list.push(p); });
      }
      var ex = (el.dataset.exclude || "").split(",");
      list = list.filter(function (p) { return ex.indexOf(p.id) < 0; });
      if (list.length < limit && key !== "favs" && key !== "viewed") PRODUCTS.forEach(function (p) { if (list.length < limit && list.indexOf(p) < 0 && ex.indexOf(p.id) < 0 && (!pics || p.img)) list.push(p); });
      el.innerHTML = list.slice(0, limit).map(cardHTML).join("");
      if (key === "viewed") { var vs = el.closest("[data-viewed-sec]"); if (vs) vs.hidden = !list.length; }
    });
    paintFavs();
  }

  /* ---------- Theme panel (the sellable feature) ---------- */
  // Layout section of the Customize panel: one option group per area + where to see it
  var LAYOUT_META = {
    nav: ["Navigation", "index.html"], hero: ["Hero banner", "index.html"], cats: ["Home categories", "index.html#cats"],
    dots: ["Slider dots", "index.html"], card: ["Product card", "shop.html"], filters: ["Shop filters", "shop.html"], nutrition: ["Nutrition facts", "product.html?id=p01#nutrition"], about: ["About page", "about.html"]
  };
  function layoutControls() {
    var T = window.OBTheme;
    return '<div class="tp__layout"><h5>Layout styles</h5><p class="tp__note">Switch any area live. “View” opens the page where it shows.</p>' +
      Object.keys(LAYOUT_META).map(function (k) {
        return '<div class="tp__group"><div class="tp__group-head"><b>' + LAYOUT_META[k][0] + '</b><a href="' + LAYOUT_META[k][1] + '" class="link">View</a></div><div class="tp__opts">' +
          T.LAYOUTS[k].map(function (o) { return '<button type="button" data-tp-layout="' + k + '" data-v="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>" +
          (k === "hero" ? '<label class="tp__switch"><span><b>Header over hero</b><small>Transparent header on the banner, white once you scroll. Full width and Full + 2 below.</small></span><span class="switch"><input type="checkbox" data-tp-overlay><span class="switch__track"></span></span></label>' : "") + "</div>";
      }).join("") +
      '<label class="tp__flash"><span class="tp__flash-icon">' + icon("bolt", "i-18") + '</span><span><b>Flash sale</b><small>Countdown in the top bar and on product pages</small></span><span class="switch"><input type="checkbox" data-tp-flash><span class="switch__track"></span></span></label>' +
      '<button type="button" class="btn btn--secondary btn--sm" data-tp-layout-reset>Reset layout</button></div>';
  }

  // English pairing + Arabic font, from theme.js (FONTS_EN / FONTS_AR)
  function fontControls() {
    var T = window.OBTheme;
    function opts(list) { return Object.keys(list).map(function (k) { return '<option value="' + k + '">' + list[k].label + "</option>"; }).join(""); }
    return '<div class="tp__fonts"><h5>Fonts</h5>' +
      '<label class="tp__font"><span>English <small>Headings + text</small></span><select class="input select" data-tp-font="fontEn">' + opts(T.FONTS_EN) + "</select></label>" +
      '<label class="tp__font"><span>Arabic <small>Every Arabic character</small></span><select class="input select" data-tp-font="fontAr">' + opts(T.FONTS_AR) + "</select></label>" +
      '<label class="tp__font"><span>Eyebrow <small>Label above headings</small></span><select class="input select" data-tp-font="fontEyebrow">' + opts(T.FONTS_EYEBROW) + "</select></label>" +
      '<p class="tp__font-sample"><span class="eyebrow">New this week</span><b>Fresh every morning</b><span lang="ar" dir="rtl">طازج كل صباح</span></p></div>';
  }
  function initThemePanel() {
    var T = window.OBTheme;
    if (!T) return;
    var state = T.read();
    var presets = Object.keys(T.PRESETS).map(function (k) {
      var p = T.PRESETS[k];
      return '<button class="tp__preset" data-tp-preset="' + k + '" style="--p-brand:' + p.brand + ";--p-accent:" + p.accent + '"><i></i>' + p.label + "</button>";
    }).join("");
    function seg(name, opts) {
      return '<div class="tp__seg" role="group">' + opts.map(function (o) { return '<button data-tp-' + name + '="' + o[0] + '">' + (o[2] ? icon(o[2], "i-16") : "") + o[1] + "</button>"; }).join("") + "</div>";
    }
    document.body.insertAdjacentHTML("beforeend",
      '<button class="tp-fab" data-tp-open aria-label="Customize theme"><span class="tp-fab__dots"><span style="background:var(--brand)"></span><span style="background:var(--accent)"></span><span style="background:var(--paper)"></span></span>Customize</button>' +
      '<aside class="tp" data-tp aria-label="Theme customizer"><div class="drawer__head"><div><h3 style="font-size:18px">Customize theme</h3><p class="muted" style="font-size:12.5px">Every colour on the site follows these tokens.</p></div><div class="tp__head-actions"><div class="tp__seg tp__seg--icons" role="group" aria-label="Colour mode"><button data-tp-mode="light" aria-label="Light mode" title="Light">' + icon("sun", "i-18") + '</button><button data-tp-mode="dark" aria-label="Dark mode" title="Dark">' + icon("moon", "i-18") + '</button></div><button class="icon-btn" data-tp-close aria-label="Close">' + icon("close") + "</button></div></div>" +
      '<div class="tp__body">' +
      "<div><h5>Brand colours</h5>" +
      '<label class="tp__color"><input type="color" data-tp-color="brand" aria-label="Brand colour" /><div>Brand<small>Buttons, links, highlights</small></div><input type="text" data-tp-hex="brand" maxlength="7" aria-label="Brand hex" /></label>' +
      '<label class="tp__color"><input type="color" data-tp-color="accent" aria-label="Accent colour" /><div>Accent<small>Badges, ratings, decoration</small></div><input type="text" data-tp-hex="accent" maxlength="7" aria-label="Accent hex" /></label><div class="tp__contrast" data-tp-contrast aria-live="polite"></div></div>' +
      fontControls() +
      layoutControls() +
      "</div></aside>"
    );
    var panel = $("[data-tp]");
    function paint() {
      $$("[data-tp-preset]", panel).forEach(function (b) { b.classList.toggle("is-active", b.dataset.tpPreset === state.preset); });
      ["mode"].forEach(function (k) { $$("[data-tp-" + k + "]", panel).forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-tp-" + k) === state[k]); }); });
      ["brand", "accent"].forEach(function (k) { $('[data-tp-color="' + k + '"]', panel).value = state[k]; $('[data-tp-hex="' + k + '"]', panel).value = state[k].toUpperCase(); });
      $$("[data-tp-layout]", panel).forEach(function (b) { b.classList.toggle("is-active", (state[b.dataset.tpLayout] || T.DEFAULT[b.dataset.tpLayout]) === b.dataset.v); });
      $("[data-tp-flash]", panel).checked = state.flash === "on";
      $$("[data-tp-font]", panel).forEach(function (sel) { sel.value = state[sel.dataset.tpFont] || T.DEFAULT[sel.dataset.tpFont]; });
      // Live WCAG readout: what the page will actually use, and whether anything was corrected
      var sc = T.scheme(state), notes = [];
      $("[data-tp-contrast]", panel).innerHTML = '<div class="tp__contrast-head">Readability<small>WCAG contrast</small></div>' + sc.report.map(function (r) {
        if (r.adjusted) notes.push(r.label.toLowerCase() + " adjusted from " + r.raw.toFixed(1) + ":1");
        return '<div class="tp__cr"><span class="tp__cr-sample" style="background:' + r.bg + ";color:" + r.fg + '">Aa</span><span>' + r.label + (r.adjusted ? "<small>Auto-adjusted for readability</small>" : "") + '</span><span class="tp__cr-grade" data-g="' + r.grade + '">' + r.ratio.toFixed(1) + ":1 " + r.grade + "</span></div>";
      }).join("") + (notes.length || sc.liftedBrand ? '<p class="tp__contrast-note">' + (sc.liftedBrand ? "Brand lifted in dark mode so buttons stand out. " : "") + (notes.length ? "Your colours are kept for buttons and fills; only text uses the readable shade." : "") + "</p>" : "");
      $("[data-tp-overlay]", panel).checked = state.overlay === "on";
    }
    function commit() { state.radius = T.DEFAULT.radius; T.save(state); T.apply(state); paint(); document.dispatchEvent(new CustomEvent("ob:theme-changed")); }
    panel.addEventListener("click", function (e) {
      var lb = e.target.closest("[data-tp-layout]");
      if (lb) { state[lb.dataset.tpLayout] = lb.dataset.v; commit(); document.dispatchEvent(new CustomEvent("ob:layout", { detail: { key: lb.dataset.tpLayout } })); return; }
      if (e.target.closest("[data-tp-layout-reset]")) { Object.keys(T.LAYOUTS).concat(["flash", "overlay"]).forEach(function (k) { state[k] = T.DEFAULT[k]; }); commit(); document.dispatchEvent(new CustomEvent("ob:layout")); toast("Layout reset"); return; }
      var pr = e.target.closest("[data-tp-preset]");
      if (pr) { var p = T.PRESETS[pr.dataset.tpPreset]; state.preset = pr.dataset.tpPreset; state.brand = p.brand; state.accent = p.accent; commit(); return; }
      ["mode"].forEach(function (k) { var b = e.target.closest("[data-tp-" + k + "]"); if (b) { state[k] = b.getAttribute("data-tp-" + k); commit(); } });
    });
    $("[data-tp-overlay]", panel).addEventListener("change", function (e) { state.overlay = e.target.checked ? "on" : "off"; commit(); document.dispatchEvent(new CustomEvent("ob:layout", { detail: { key: "overlay" } })); });
    $$("[data-tp-font]", panel).forEach(function (sel) { sel.addEventListener("change", function () { state[sel.dataset.tpFont] = sel.value; commit(); }); });
    $("[data-tp-flash]", panel).addEventListener("change", function (e) { state.flash = e.target.checked ? "on" : "off"; commit(); document.dispatchEvent(new CustomEvent("ob:layout", { detail: { key: "flash" } })); });
    $$("[data-tp-color]", panel).forEach(function (inp) {
      inp.addEventListener("input", function () { state[inp.dataset.tpColor] = inp.value; state.preset = "custom"; commit(); });
    });
    $$("[data-tp-hex]", panel).forEach(function (inp) {
      inp.addEventListener("change", function () {
        var v = inp.value.trim(); if (v[0] !== "#") v = "#" + v;
        if (/^#[0-9a-f]{6}$/i.test(v)) { state[inp.dataset.tpHex] = v; state.preset = "custom"; commit(); } else { paint(); toast("Use a 6-digit hex like #4F46E5", "error"); }
      });
    });
    function open() { state = T.read(); paint(); panel.classList.add("is-open"); }
    // Other UI can change the theme and fire "ob:theme" to keep this panel in sync
    document.addEventListener("ob:theme", function () { state = T.read(); paint(); });
    function close() { panel.classList.remove("is-open"); }
    $("[data-tp-open]").addEventListener("click", open);
    $("[data-tp-close]", panel).addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    document.addEventListener("click", function (e) { if (panel.classList.contains("is-open") && !e.target.closest("[data-tp]") && !e.target.closest("[data-tp-open]")) close(); });
    $$("[data-open-theme]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(); }); });
    paint();
  }

  /* ================================================================
     5. PAGES
     ================================================================ */
  var Pages = {};

  // Generic slider for every hero style.
  //   data-slider="fade"  → [data-slide] items toggle .is-active (items sharing an index move together)
  //   data-slider="track" → [data-track] slides sideways so the active slide is centred and neighbours peek
  // Dots ([data-dots]) get a progress fill, autoplay pauses on hover/focus, swipe + arrow keys work.
  function initSlider(root) {
    var all = $$("[data-slide]", root), track = $("[data-track]", root), dots = $("[data-dots]", root), DELAY = 6000, timer;
    var groups = [];
    if (track) groups = all.map(function (el) { return [el]; });
    else {
      // a slide index = position among siblings of the same parent
      var byParent = new Map();
      all.forEach(function (el) { var l = byParent.get(el.parentNode) || []; l.push(el); byParent.set(el.parentNode, l); });
      byParent.forEach(function (list) { list.forEach(function (el, i) { (groups[i] = groups[i] || []).push(el); }); });
    }
    var n = groups.length, idx = 0;
    if (!n) return;
    idx = track ? Math.min(1, n - 1) : 0;
    root.style.setProperty("--hero-delay", DELAY / 1000 + "s");
    if (dots) dots.innerHTML = groups.map(function (_, i) { return '<button type="button" aria-label="Go to slide ' + (i + 1) + '"></button>'; }).join("");
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function place() {
      if (!track) return;
      var vp = track.parentNode, sl = groups[idx][0], gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var x = sl.offsetLeft - (vp.clientWidth - sl.offsetWidth) / 2;
      track.style.transform = "translateX(" + -x + "px)";
      void gap;
    }
    function go(i) {
      idx = (i + n) % n;
      groups.forEach(function (g, k) { g.forEach(function (el) { el.classList.toggle("is-active", k === idx); el.setAttribute("aria-hidden", k === idx ? "false" : "true"); if (!track) el.inert = k !== idx; }); });
      if (dots) $$("button", dots).forEach(function (d, k) { d.classList.remove("is-active"); if (k === idx) { void d.offsetWidth; d.classList.add("is-active"); d.setAttribute("aria-current", "true"); } else d.removeAttribute("aria-current"); });
      place(); restart();
    }
    function restart() { clearInterval(timer); if (!reduce && !root.classList.contains("is-paused")) timer = setInterval(function () { if (root.offsetParent) go(idx + 1); }, DELAY); }
    if (dots) $$("button", dots).forEach(function (d, k) { d.addEventListener("click", function () { go(k); }); });
    var prev = $("[data-prev]", root), next = $("[data-next]", root);
    if (prev) prev.addEventListener("click", function () { go(idx - 1); });
    if (next) next.addEventListener("click", function () { go(idx + 1); });
    // Touch: swipe left / right to change slide (vertical scrolling is left alone)
    var sx = null, sy = 0;
    root.addEventListener("touchstart", function (e) { if (e.target.closest("a.btn, button, input")) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });
    if (track) groups.forEach(function (g, k) { g[0].addEventListener("click", function (e) { if (k !== idx) { e.preventDefault(); go(k); } }); });
    root.addEventListener("mouseenter", function () { root.classList.add("is-paused"); clearInterval(timer); });
    root.addEventListener("mouseleave", function () { root.classList.remove("is-paused"); restart(); });
    root.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") go(idx - 1); if (e.key === "ArrowRight") go(idx + 1); });
    var x0 = null;
    root.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); });
    addEventListener("resize", place);
    document.addEventListener("ob:layout", function () { setTimeout(function () { go(idx); }, 30); });
    go(idx);
  }
  // 3D product stage: tilts toward the pointer
  function initTilt() {
    $$("[data-tilt]").forEach(function (st) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      st.addEventListener("pointermove", function (e) {
        var r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        st.style.setProperty("--ry", (x * 18).toFixed(2) + "deg"); st.style.setProperty("--rx", (-y * 14).toFixed(2) + "deg");
      });
      st.addEventListener("pointerleave", function () { st.style.setProperty("--ry", "0deg"); st.style.setProperty("--rx", "0deg"); });
    });
  }

  /* ---------- About story: vertical scroll drives a horizontal row of panels ---------- */
  function storyData() {
    var st = (window.OB_STORE && window.OB_STORE.story) || null;
    if (st) return st;
    return { eyebrow: "Our story", title: "Made by people who love food.", text: "Everything at " + CONFIG.brand + " is made in small batches, with ingredients we are proud of.",
      chapters: [{ kind: "stats", title: "In numbers", stats: [{ value: PRODUCTS.length, suffix: "+", label: "Items on the menu" }, { value: CATEGORIES.length, label: "Categories" }] },
        { kind: "cta", title: "Come and taste it.", links: [{ label: "Shop now", href: "shop.html" }, { label: "About us", href: "about.html" }] }] };
  }
  function storyHTML(st) {
    var badge = function (b, k) { return '<span class="story__badge story__badge--' + (k % 4) + '" style="--k:' + k + '">' + esc(b) + "</span>"; };
    var panels = ['<div class="story__panel story__panel--intro"><div class="story__intro">' + (st.eyebrow ? '<span class="eyebrow">' + esc(st.eyebrow) + "</span>" : "") +
      "<h2>" + esc(st.title) + "</h2>" + (st.text ? "<p>" + esc(st.text) + "</p>" : "") +
      '<span class="story__hint">Keep scrolling ' + icon("arrow", "i-18") + "</span></div></div>"];
    (st.chapters || []).forEach(function (c, i) {
      var head = (c.eyebrow ? '<span class="eyebrow">' + esc(c.eyebrow) + "</span>" : "") + (c.title ? "<h3>" + esc(c.title) + "</h3>" : "") + (c.text ? "<p>" + esc(c.text) + "</p>" : "");
      if (c.kind === "stats") {
        panels.push('<div class="story__panel story__panel--stats">' + (c.image ? '<figure class="story__cup"><img src="' + esc(c.image) + '" alt="" loading="lazy" decoding="async" data-story-parallax></figure>' : '<div class="story__copy">' + head + '</div>') + '<div class="story__stats">' + (c.stats || []).map(function (n, k) {
          return '<div class="story__stat" style="--k:' + k + '"><b><span data-count="' + n.value + '">0</span>' + esc(n.suffix || "") + "</b><small>" + esc(n.label) + "</small></div>";
        }).join("") + "</div></div>");
      } else if (c.kind === "cta") {
        panels.push('<div class="story__panel story__panel--cta"><div class="story__copy">' + head + (c.badges ? '<div class="story__chips">' + c.badges.map(badge).join("") + "</div>" : "") + "</div></div>");
      } else {
        panels.push('<div class="story__panel story__panel--photo' + (i % 2 ? " is-flip" : "") + '"><figure class="story__fig">' +
          (c.image ? '<img src="' + esc(c.image) + '" alt="" loading="lazy" decoding="async">' : "") +
          (c.badges || []).map(badge).join("") + '</figure><div class="story__copy">' + head + "</div></div>");
      }
    });
    return panels.join("");
  }
  function initStory() {
    var sec = $("[data-story]"); if (!sec) return;
    var track = $("[data-story-track]", sec), bar = $("[data-story-bar]", sec), word = $("[data-story-word]", sec);
    var stData = storyData();
    track.innerHTML = storyHTML(stData);
    var ctaLinks = [];
    (stData.chapters || []).forEach(function (c) { if (c.links) ctaLinks = ctaLinks.concat(c.links); });
    if (ctaLinks.length) {
      var ctas = document.createElement("div"); ctas.className = "story__ctas";
      ctas.innerHTML = ctaLinks.map(function (l, k) { return '<a class="btn btn--pop' + (k ? " btn--pop-light" : "") + '" href="' + esc(l.href) + '">' + esc(l.label) + " " + icon("arrow", "i-18") + "</a>"; }).join("");
      $(".story__pin", sec).appendChild(ctas);
    }
    word.textContent = CONFIG.brand;
    var panels = $$(".story__panel", sec), counted = false;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function countUp() {
      if (counted) return; counted = true;
      $$("[data-count]", sec).forEach(function (el) {
        var to = +el.dataset.count, t0 = null;
        if (reduce) { el.textContent = to.toLocaleString("en-US"); return; }
        (function step(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e).toLocaleString("en-US"); if (k < 1) requestAnimationFrame(step); })(performance.now());
      });
    }
    function reveal() {
      var vw = window.innerWidth;
      panels.forEach(function (p) {
        var r = p.getBoundingClientRect();
        if (r.left < vw * 0.78 && r.right > vw * 0.1 && r.top < window.innerHeight && r.bottom > 0) { p.classList.add("is-in"); if (p.classList.contains("story__panel--stats")) countUp(); }
      });
    }
    // Hand-drawn arrow: leaves the numbers, loops once, passes behind the next photo and lands on its copy.
    // Its stroke is drawn in as the pen tip crosses the right side of the screen.
    var arrow = null;
    function buildArrow() {
      var stats = $(".story__stats", sec), panel = stats && stats.closest(".story__panel"), next = panel && panel.nextElementSibling;
      var fig = next && $(".story__fig", next), copy = next && $(".story__copy", next);
      if (arrow) { arrow.svg.remove(); arrow = null; }
      if (!stats || !fig || !copy) return;
      var tr = track.getBoundingClientRect(), a = stats.getBoundingClientRect(), f = fig.getBoundingClientRect(), c = copy.getBoundingClientRect();
      var ox = -tr.left, oy = -tr.top;
      // longer journey: big loop under the numbers, a dip behind the photo, a wide swing out past the copy,
      // then it curls back and points up at the copy from its bottom-right corner
      var S = { x: a.left + a.width * 0.3 + ox, y: a.bottom + 30 + oy };
      var L = { x: f.left + f.width * 0.45 + ox, y: f.bottom - f.height * 0.18 + oy };
      var E = { x: c.right + 18 + ox, y: c.bottom + 14 + oy };
      var R = { x: c.right + 190 + ox, y: c.bottom + 150 + oy };
      var C2 = { x: E.x + 70, y: E.y + 58 };
      var d = "M" + S.x + "," + S.y +
        " C" + (S.x + 50) + "," + (S.y + 160) + " " + (S.x + 300) + "," + (S.y + 130) + " " + (S.x + 240) + "," + (S.y + 25) +
        " C" + (S.x + 190) + "," + (S.y - 60) + " " + (S.x + 80) + "," + (S.y + 40) + " " + (S.x + 210) + "," + (S.y + 120) +
        " C" + (S.x + 380) + "," + (S.y + 220) + " " + (L.x - 320) + "," + (L.y + 140) + " " + L.x + "," + L.y +
        " C" + (L.x + 300) + "," + (L.y - 150) + " " + (R.x - 260) + "," + (R.y + 150) + " " + R.x + "," + R.y +
        " C" + (R.x + 110) + "," + (R.y - 70) + " " + C2.x + "," + C2.y + " " + E.x + "," + E.y;
      // arrow head follows the final direction of travel
      var dx = E.x - C2.x, dy = E.y - C2.y, dl = Math.sqrt(dx * dx + dy * dy) || 1; dx /= dl; dy /= dl;
      var hp = function (ang) { var c0 = Math.cos(ang), s0 = Math.sin(ang); return (E.x - 20 * (dx * c0 - dy * s0)).toFixed(1) + "," + (E.y - 20 * (dx * s0 + dy * c0)).toFixed(1); };
      var head = "M" + hp(0.5) + " L" + E.x + "," + E.y + " L" + hp(-0.5);
      var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
      svg.setAttribute("class", "story__arrow"); svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", track.scrollWidth); svg.setAttribute("height", track.offsetHeight);
      svg.innerHTML = '<path class="story__arrow-line" d="' + d + '"/><path class="story__arrow-head" d="' + head + '"/>';
      track.insertBefore(svg, track.firstChild);
      var line = svg.firstChild, len = line.getTotalLength();
      line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
      arrow = { svg: svg, line: line, head: svg.lastChild, len: len, x0: S.x, x1: R.x + 60 };
    }
    function drawArrow() {
      if (!arrow) return;
      var tr = track.getBoundingClientRect(), pen = window.innerWidth * 0.72 - tr.left;
      var p = reduce ? 1 : Math.max(0, Math.min(1, (pen - arrow.x0) / (arrow.x1 - arrow.x0)));
      arrow.line.style.strokeDashoffset = (arrow.len * (1 - p)).toFixed(1);
      arrow.head.classList.toggle("is-on", p > 0.97);
    }
    var pinned = false, dist = 0;
    function layout() {
      pinned = !reduce && window.innerWidth > 900;
      sec.classList.toggle("is-pinned", pinned);
      if (pinned) { dist = Math.max(0, track.scrollWidth - window.innerWidth); sec.style.height = (dist + window.innerHeight) + "px"; }
      else { sec.style.height = ""; track.style.transform = ""; }
      var keep = track.style.transform; track.style.transform = ""; buildArrow(); track.style.transform = keep;
      tick();
    }
    var ticking = false;
    function tick() {
      ticking = false;
      if (pinned) {
        var top = sec.getBoundingClientRect().top, k = Math.min(1, Math.max(0, -top / Math.max(1, dist)));
        track.style.transform = "translate3d(" + (-k * dist).toFixed(1) + "px,0,0)";
        word.style.transform = "translate3d(" + (-k * dist * 0.35).toFixed(1) + "px,0,0)";
        bar.style.transform = "scaleX(" + k.toFixed(3) + ")";
      } else {
        var m = track.scrollWidth - track.clientWidth;
        bar.style.transform = "scaleX(" + (m > 0 ? track.scrollLeft / m : 0).toFixed(3) + ")";
      }
      // parallax: the cup drifts against the scroll and turns as its panel crosses the screen
      if (!reduce) $$("[data-story-parallax]", sec).forEach(function (im) {
        var r = im.parentNode.getBoundingClientRect(), k = ((r.left + r.width / 2) - window.innerWidth / 2) / window.innerWidth;
        k = Math.max(-1.2, Math.min(1.2, k));
        // enters tucked against the text on its left, then glides right toward the numbers while it turns
        var x = k > 0 ? k * -120 : k * -110;
        im.style.transform = "translate3d(" + x.toFixed(1) + "px," + (k * 40).toFixed(1) + "px,0) rotate(" + (-6 + k * -26).toFixed(1) + "deg)";
      });
      drawArrow();
      reveal();
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", layout);
    $$("img", track).forEach(function (im) { im.addEventListener("load", function () { im.classList.add("is-loaded"); layout(); }); if (im.complete) im.classList.add("is-loaded"); });
    layout();
  }

  /* ---------- Testimonials: looping carousel, centre card largest, each card a solid brand colour ---------- */
  function initReviews() {
    var grid = $("[data-reviews]"); if (!grid) return;
    var list = (window.OB_STORE && window.OB_STORE.reviews) || $$(".review", grid).map(function (r) {
      var b = $(".review__who b", r); return { text: $("p", r).textContent.replace(/^[“"]|[”"]$/g, ""), name: b ? b.textContent : "" };
    });
    if (!list.length) return;
    /* Basic (free) template: a plain static row of three reviews, no carousel */
    var star = icon("star");
    // The stars the reviewer gave; none when the admin has no rating for it
    var starRow = function (r) { var n = Math.round(r.rating || 0), out = ""; for (var k = 1; k <= 5 && n; k++) out += k <= n ? star : icon("staro"); return out; };
    grid.classList.add("reviews-plain");
    grid.innerHTML = list.slice(0, 3).map(function (r) {
      return '<figure class="review"><span class="stars">' + starRow(r) + "</span><p>“" + esc(r.text) + "”</p>" +
        '<figcaption class="review__who"><b>' + esc(r.name || "") + "</b>" + (r.meta ? "<small>" + esc(r.meta) + "</small>" : "") + "</figcaption></figure>";
    }).join("");
    if (grid) return;
    var wrap = document.createElement("div"); wrap.className = "tcar"; wrap.setAttribute("aria-roledescription", "carousel");
    wrap.innerHTML = '<div class="tcar__stage">' + list.map(function (r, i) {
      var col = i % 6; if (i === list.length - 1 && col === 0) col = 3;   // never two of the same colour side by side when it wraps
      return '<figure class="tcar__card tcar__card--' + col + '" aria-hidden="true"><span class="tcar__stars">' + starRow(r) + "</span>" +
        "<blockquote>“" + esc(r.text) + "”</blockquote><figcaption>" + esc(r.name || "") + (r.meta ? "<small>" + esc(r.meta) + "</small>" : "") + "</figcaption></figure>";
    }).join("") + '</div><div class="tcar__nav"><button type="button" class="pop-arrow" data-tcar-prev aria-label="Previous review">' + icon("left", "i-18") + '</button><button type="button" class="pop-arrow" data-tcar-next aria-label="Next review">' + icon("right", "i-18") + "</button></div>";
    grid.replaceWith(wrap);
    var stage = $(".tcar__stage", wrap), cards = $$(".tcar__card", wrap), n = cards.length, at = 0, timer = null;
    function place() {
      var h = 0;
      cards.forEach(function (c, i) {
        var o = ((i - at) % n + n) % n; if (o > n / 2) o -= n;   // signed distance from the centre card, wrapping both ways
        c.dataset.o = Math.max(-3, Math.min(3, o));
        c.setAttribute("aria-hidden", o === 0 ? "false" : "true");
        h = Math.max(h, c.offsetHeight);
      });
      stage.style.height = Math.round(h * 1.08 + 24) + "px";
    }
    function go(d) { at = ((at + d) % n + n) % n; place(); }
    $("[data-tcar-prev]", wrap).addEventListener("click", function () { go(-1); restart(); });
    $("[data-tcar-next]", wrap).addEventListener("click", function () { go(1); restart(); });
    cards.forEach(function (c, i) { c.addEventListener("click", function () { var o = +c.dataset.o; if (o) { go(o); restart(); } }); });
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function restart() { clearInterval(timer); if (!reduce) timer = setInterval(function () { go(1); }, 6000); }
    var tx = null;
    wrap.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; clearInterval(timer); }, { passive: true });
    wrap.addEventListener("touchend", function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); restart(); }, { passive: true });
    wrap.addEventListener("mouseenter", function () { clearInterval(timer); });
    wrap.addEventListener("mouseleave", restart);
    window.addEventListener("resize", place);
    place(); restart();
  }

  // Home: "Build your own", a tile for each builder the admin has switched on
  function buildBand() {
    var band = $("[data-build-band]"), D = window.TortaData;
    if (!band) return;
    var cakes = CATEGORIES.filter(function (c) { return c.slug === "cakes"; })[0];
    var tiles = (D.CAKE ? [{ href: "build-cake.html", img: (cakes && cakes.img) || D.CAKE.image, tag: "Build your own", title: "Design your cake, step by step.", cta: "Build your cake" }] : []).concat((D.BUILDERS || []).map(function (b) {
      return { href: "builder.html?key=" + encodeURIComponent(b.key), img: b.image, tag: "Build your own", title: b.intro || b.name, cta: "Build your " + b.name.toLowerCase() };
    }));
    if (!tiles.length) { band.remove(); return; }
    $("[data-build-tiles]", band).innerHTML = tiles.map(function (t) {
      return '<a class="promo-tile promo-tile--light" href="' + esc(t.href) + '">' + (t.img ? '<div class="ph ph--photo" data-obm="1"><img src="' + esc(t.img) + '" alt="" loading="lazy" decoding="async" class="is-loaded"></div>' : ph(false, { cls: "ph--dark" })) +
        '<div class="promo-tile__body"><span class="pill pill--brand">' + esc(t.tag) + "</span><h3>" + esc(t.title) + '</h3><span class="btn btn--primary btn--sm">' + esc(t.cta) + "</span></div></a>";
    }).join("");
    band.hidden = false;
  }
  // Standard home: only what the admin holds. Hero slides are Marketing → Banners → Homepage
  // "Top slider" (title, picture, link); the side tiles and the promo band are its "Offers grid".
  // The highlights, About us and branches come from Store settings, Payments and Branches.
  function liveHome() {
    var D = window.TortaData || {}, spots = D.HOME_BANNERS || [];
    var drop = function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); };
    var spot = function (k) { var x = spots.filter(function (s) { return s.spot === k; })[0]; return x ? x.banners : []; };
    var H = spot("hero_slider"), P = spot("promo_grid");
    var cta = function (b) { return b.kind === "product" ? "View product" : "Shop now"; };
    var pic = function (b, lazy, cls) { return '<picture' + (cls ? ' class="' + cls + '"' : "") + '><source media="(max-width: 767px)" srcset="' + esc(b.mobileImage) + '"><img class="tb-photo" src="' + esc(b.image) + '" alt="' + esc(b.title) + '"' + (lazy ? ' loading="lazy"' : ' fetchpriority="high"') + "></picture>"; };
    var go = function (b, cls) { return b.link ? '<a href="' + esc(b.link) + '" class="' + cls + '">' + cta(b) + ' <span data-i="arrow" class="i-18"></span></a>' : ""; };
    var head = function (b, tag) { return b.title ? "<" + tag + ">" + esc(b.title) + "</" + tag + ">" : ""; };
    var tile = function (b) { return '<a class="promo-tile tb-tile" href="' + esc(b.link || "shop.html") + '"><div class="promo-tile__body">' + head(b, "h3") + '<span class="link">' + cta(b) + "</span></div>" + pic(b, true, "promo-tile__pic") + "</a>"; };
    var ovSlide = function (b, i) { return '<div class="ov-slide' + (i ? "" : " is-active") + '" data-slide><div class="ov-slide__body">' + head(b, "h2") + go(b, "btn btn--primary btn--lg") + "</div>" + pic(b, i) + "</div>"; };
    $$("[data-hero-v]").forEach(function (sec) {
      var v = sec.dataset.heroV;
      if (!H.length) { drop(sec); return; }
      if (v === "full") $(".hero__slides", sec).innerHTML = H.map(function (b, i) { return '<div class="hero__slide' + (i ? "" : " is-active") + '" role="group" aria-roledescription="slide" data-slide><div class="hero__bg">' + pic(b, i) + '</div><div class="container hero__content">' + head(b, "h2") + '<div class="row wrap">' + go(b, "btn btn--primary btn--lg") + "</div></div></div>"; }).join("");
      if (v === "peek") $("[data-track]", sec).innerHTML = H.concat(P).map(function (b, i) { return '<div class="peek__slide' + (i ? "" : " is-active") + '" data-slide><div class="ov-slide__bg">' + pic(b, i) + '</div><div class="ov-slide__body">' + head(b, "h2") + go(b, "btn btn--primary btn--lg") + "</div></div>"; }).join("");
      if (v === "stacked" || v === "split") {
        var main = $("[data-slider]", sec);
        $$("[data-slide]", main).forEach(drop);
        main.insertAdjacentHTML("afterbegin", H.map(ovSlide).join(""));
        var holder = v === "stacked" ? $(".hero-stacked__row", sec) : $(".hero-split__grid", sec);
        $$(".promo-tile", holder).forEach(drop);
        if (P.length) holder.insertAdjacentHTML("beforeend", P.slice(0, 2).map(tile).join(""));
        else sec.classList.add("is-solo");
      }
      if (H.length < 2) $$("[data-prev], [data-next], [data-dots]", sec).forEach(function (x) { x.hidden = true; });
    });
    // The Offers grid under the categories (left out where the hero already shows it as side tiles)
    var band = $(".promo-band"), heroV = $$("[data-hero-v]").filter(function (x) { return x.getClientRects().length; })[0];
    if (band) {
      if (!P.length || (heroV && /stacked|split/.test(heroV.dataset.heroV))) drop(band.closest("section"));
      else band.innerHTML = P.map(function (b) { return '<a class="promo-tile promo-tile--light" href="' + esc(b.link || "shop.html") + '">' + pic(b, true, "promo-tile__pic") + '<div class="promo-tile__body">' + head(b, "h3") + '<span class="btn btn--primary btn--sm">' + cta(b) + "</span></div></a>"; }).join("");
    }
    // Highlights: delivery (Store settings), ways to pay (Payments), pickup (Branches); loyalty and
    // gifting stay behind their own switches
    var hl = $("[data-highlights]");
    if (hl) {
      var B = D.BRANCH_LIST || [], pickups = B.filter(function (b) { return b.pickup; }).length, pays = (D.PAYMENTS || []).filter(function (m) { return m.code === "cod" || m.code === "card"; }).map(function (m) { return m.name; });
      var free = isFinite(CONFIG.freeShippingAt) && CONFIG.freeShippingAt > 0;
      var items = [
        CONFIG.deliveryFee != null ? ["truck", free ? "Free delivery over " + money(CONFIG.freeShippingAt) : "Delivery " + money(CONFIG.deliveryFee), free ? money(CONFIG.deliveryFee) + " below that" : ""] : null,
        pickups ? ["pin", "Pickup from " + pickups + " branches", "Order online, collect in store"] : null,
        pays.length ? ["shield", "Ways to pay", pays.join(" · ")] : null
      ].filter(Boolean);
      $$(".highlight:not([data-feat])", hl).forEach(drop);
      hl.insertAdjacentHTML("afterbegin", items.map(function (h) { return '<div class="highlight"><span class="highlight__icon">' + icon(h[0], "i-24") + "</span><span><b>" + esc(h[1]) + "</b>" + (h[2] ? "<small>" + esc(h[2]) + "</small>" : "") + "</span></div>"; }).join(""));
    }
    // About us: the store's own line (Settings → General → footer "about"), with counts from the catalogue
    var ab = $("[data-home-about]");
    if (ab) {
      var about = ((D.CONFIG || {}).footer || {}).about || "";
      if (!about) drop(ab);
      else {
        $("[data-about-title]", ab).textContent = CONFIG.brand + (CONFIG.tagline ? " · " + CONFIG.tagline : "");
        $("[data-about-text]", ab).textContent = about;
        var nB = (D.BRANCH_LIST || []).length, nC = CATEGORIES.filter(function (c) { return PRODUCTS.some(function (p) { return p.cat === c.slug; }); }).length;
        $("[data-about-stats]", ab).innerHTML = [[nB, nB === 1 ? "Branch" : "Branches"], [PRODUCTS.length, "Products"], [nC, "Categories"]].filter(function (x) { return x[0]; })
          .map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; }).join("");
      }
    }
    // Our branches: the main one first, then the next two as the admin lists them
    var hb = $("[data-home-branches]");
    if (hb) {
      var all = (D.BRANCH_LIST || []).slice().sort(function (a, b) { return b.isMain - a.isMain; });
      if (!all.length) drop(hb);
      else {
        $("[data-home-branch-list]", hb).innerHTML = all.slice(0, 3).map(function (b) {
          var place = [b.area, b.city].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(" · ");
          return '<article class="home-branch"><span class="home-branch__ico">' + icon("pin", "i-20") + '</span><div class="home-branch__body"><b>' + esc(b.name) + "</b>" +
            '<span class="home-branch__city">' + esc(place) + "</span><p>" + esc(b.addr) + (b.hours ? "<br>" + esc(/Closed/.test(b.hours) ? b.hours : "Today " + b.hours) : "") + "</p></div></article>";
        }).join("");
        $("[data-home-branch-all]", hb).textContent = "View all " + all.length + " branches";
      }
    }
  }
  Pages.home = function () {
    liveHome();
    buildBand();
    // Flash sale band (dashboard "flashSale"): its category, percent and products
    var fb = $("[data-home-flash]"), fl = flashInfo();
    if (fb) {
      var flashIds = PRODUCTS.filter(function (p) { return p.flash; }).map(function (p) { return p.id; });
      if (!fl || !flashIds.length) fb.remove();
      else {
        $("[data-flash-label]", fb).textContent = fl.percent + "% off " + fl.catName.toLowerCase();
        $("[data-flash-link]", fb).href = "shop.html?cat=" + fl.cat;
        $("[data-flash-shelf]", fb).dataset.shelf = flashIds.join(",");
      }
    }
    initStory();
    initReviews();
    $$("[data-slider]").forEach(initSlider);
    initTilt();
    // Category styles (grid / compact slider / tiles); circles are rendered just below
    var count = function (c) { return PRODUCTS.filter(function (p) { return p.cat === c.slug; }).length; };
    var cg = $("[data-cats-grid]"), cr = $("[data-cats-rail]"), ct = $("[data-cats-tiles]");
    // Categories with nothing in them are left out of every category style
    var LIVE_CATS = CATEGORIES.filter(function (c) { return count(c); });
    if (cg) cg.innerHTML = LIVE_CATS.map(function (c) { return '<a class="catcard" href="shop.html?cat=' + c.slug + '">' + ph(c.name + " 600×450", { ar: "4 / 3", icon: c.icon }) + '<span class="catcard__body"><b>' + c.name + "</b></span>" + icon("arrow", "i-18") + "</a>"; }).join("");
    if (cr) cr.innerHTML = LIVE_CATS.concat(LIVE_CATS).map(function (c) { return '<a class="catpill" href="shop.html?cat=' + c.slug + '"><span class="catpill__icon">' + icon(c.icon, "i-24") + "</span><span><b>" + c.name + "</b><small>" + count(c) + " items</small></span></a>"; }).join("");
    if (ct) ct.innerHTML = LIVE_CATS.map(function (c, i) { return '<a class="cattile cattile--' + i + '" href="shop.html?cat=' + c.slug + '">' + ph(c.name, { cls: "ph--dark", ar: "auto", icon: c.icon }) + '<span class="cattile__body"><b>' + c.name + "</b><span class=\"cattile__cta\">Shop now" + icon("arrow", "i-16") + "</span></span></a>"; }).join("");
    // Category circles
    var cats = $("[data-cats]");
    if (cats) cats.innerHTML = CATEGORIES.map(function (c) { return '<a class="cat" href="shop.html?cat=' + c.slug + '"' + (count(c) ? "" : " hidden") + '>' + ph(false, { cls: "ph--round", icon: c.icon }).replace('class="ph__label"', 'class="ph__label"') + "<span>" + c.name + "</span></a>"; }).join("");
    $$("[data-cats] .ph").forEach(function (el, i) { el.innerHTML = '<span class="ph__label">' + icon(CATEGORIES[i].icon) + "</span>"; });
    // Product tabs
    var tabs = $("[data-tabs]"), grid = $("[data-tab-grid]");
    if (tabs) {
      tabs.addEventListener("click", function (e) {
        var b = e.target.closest("[data-tab]");
        if (!b) return;
        $$("[data-tab]", tabs).forEach(function (x) { x.classList.toggle("is-active", x === b); });
        grid.dataset.shelf = b.dataset.tab;
        fillShelves(grid.parentNode);
      });
    }
    bindRails();
  };
  function bindRails() {
    $$("[data-rail-prev],[data-rail-next]").forEach(function (b) {
      b.addEventListener("click", function () {
        var rail = $(b.dataset.railPrev || b.dataset.railNext);
        rail.scrollBy({ left: (b.dataset.railNext ? 1 : -1) * rail.clientWidth * 0.8, behavior: "smooth" });
      });
    });
  }

  // All categories page: every category as a photo tile with its collections listed under the name
  Pages.categories = function () {
    var grid = $("[data-catpage]");
    if (!grid) return;
    grid.innerHTML = CATEGORIES.map(function (c) {
      var subs = (c.subs || []).slice(0, 4).join(" · ");
      return '<a class="cattile catpage__tile" href="shop.html?cat=' + c.slug + '">' + ph(c.name, { cls: "ph--dark", ar: "auto", icon: c.icon }) +
        '<span class="cattile__body"><b>' + c.name + "</b>" + (subs ? "<small>" + subs + "</small>" : "") +
        '<span class="cattile__cta">Shop now' + icon("arrow", "i-16") + "</span></span></a>";
    }).join("");
  };

  Pages.shop = function () {
    var cat = param("cat"), QUERY = (param("q") || "").trim();
    var grid = $("[data-shop-grid]"), countEl = $("[data-shop-count]"), sort = $("[data-sort]");
    var title = $("[data-shop-title]");
    if (cat && title) { title.textContent = catName(cat); $("[data-crumb-cat]").textContent = catName(cat); $("[data-crumb-cat]").hidden = false; }
    if (QUERY && title) { title.textContent = "Results for “" + QUERY + "”"; document.title = title.textContent + " — " + CONFIG.brand; }
    var catBox = $("[data-filter-cats]");
    var slugify = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
    // Sub-categories of the open category, in the admin's order, with the admin's counts
    var catObj = CATEGORIES.filter(function (c) { return c.slug === cat; })[0];
    var SUBS = catObj ? (catObj.subList || []).filter(function (x) { return x.n; }) : [];
    var subParam = param("sub");
    SUBS.forEach(function (x) { if (subParam && subParam === slugify(x.name)) subParam = x.slug; });
    var subMode = SUBS.length > 1;
    document.body.classList.toggle("shop--in-cat", !!cat);
    var catBtn = $('[data-fgroup="cat"]');
    if (subMode) {
      if (catBtn) catBtn.firstChild.textContent = "Type";
      catBox.innerHTML = SUBS.map(function (x) { return '<label class="check"><input type="checkbox" data-sub value="' + x.slug + '"' + (subParam === x.slug ? " checked" : "") + "><span>" + esc(x.name) + "</span><span>" + x.n + "</span></label>"; }).join("");
    } else catBox.innerHTML = CATEGORIES.map(function (c) {
      var n = c.n;
      return '<label class="check"' + (n || c.slug === cat ? "" : " hidden") + '><input type="checkbox" value="' + c.slug + '"' + (c.slug === cat ? " checked" : "") + "><span>" + c.name + "</span><span>" + n + "</span></label>";
    }).join("");
    // The admin filters by one category or subcategory at a time: ticking one unticks the others
    catBox.addEventListener("input", function (e) { if (e.target.checked) $$("input", catBox).forEach(function (i) { if (i !== e.target) i.checked = false; }); });
    var chips = $("[data-cat-chips]");
    function paintSubChips() {
      if (!chips || !subMode) return;
      var on = $$("input[data-sub]:checked", catBox).map(function (i) { return i.value; });
      $$("[data-sub-chip]", chips).forEach(function (b) { var v = b.dataset.subChip; var act = v ? on.indexOf(v) > -1 : !on.length; b.classList.toggle("is-active", act); b.setAttribute("aria-pressed", act); });
      var crumb = $("[data-crumb-cat]");
      if (crumb) crumb.innerHTML = on.length === 1 ? '<a href="shop.html?cat=' + cat + '">' + catName(cat) + '</a>' + icon("right") + esc(SUBS.filter(function (x) { return x.slug === on[0]; })[0].name) : catName(cat);
      var u = new URL(location.href); if (on.length === 1) u.searchParams.set("sub", on[0]); else u.searchParams.delete("sub"); history.replaceState(null, "", u);
    }
    var tick = '<span class="chip__tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5.5 12.5 4.25 4.25L18.5 8"/></svg></span>';
    if (chips && subMode) {
      chips.classList.add("tabs--subs");
      chips.innerHTML = '<button type="button" class="chip" data-sub-chip="">' + tick + "All " + esc(catName(cat).toLowerCase()) + "</button>" + SUBS.map(function (x) { return '<button type="button" class="chip" data-sub-chip="' + x.slug + '">' + tick + esc(x.name) + "<small>" + x.n + "</small></button>"; }).join("");
      chips.addEventListener("click", function (e) {
        var b = e.target.closest("[data-sub-chip]"); if (!b) return;
        var v = b.dataset.subChip;
        // "All" clears; any other chip toggles on/off, several can be on at once
        $$("input[data-sub]", catBox).forEach(function (i) { i.checked = !!v && i.value === v && !i.checked; });
        apply(); counts();
      });
    } else if (chips && cat) { chips.innerHTML = ""; chips.hidden = true; }
    else if (chips) {
      // All products: category chips are toggles, several can be on at once; "All" clears them
      chips.classList.add("tabs--subs");
      chips.innerHTML = '<button type="button" class="chip" data-cat-chip="">' + tick + "All</button>" + CATEGORIES.map(function (c) { return '<button type="button" class="chip" data-cat-chip="' + c.slug + '"' + (c.n ? "" : " hidden") + '>' + tick + c.name + "</button>"; }).join("");
      chips.addEventListener("click", function (e) {
        var b = e.target.closest("[data-cat-chip]"); if (!b) return;
        var v = b.dataset.catChip;
        $$("input", catBox).forEach(function (i) { i.checked = !!v && i.value === v && !i.checked; });
        apply(); counts();
      });
    }
    function paintCatChips() {
      if (!chips || subMode || cat) return;
      var on = $$("input:checked", catBox).map(function (i) { return i.value; });
      $$("[data-cat-chip]", chips).forEach(function (b) { var v = b.dataset.catChip; var act = v ? on.indexOf(v) > -1 : !on.length; b.classList.toggle("is-active", act); b.setAttribute("aria-pressed", act); });
      if (title) title.textContent = on.length === 1 ? catName(on[0]) : "All products";
    }
    // The chip row scrolls sideways when it does not fit; a soft fade marks the side that has more
    function clipChips() {
      if (!chips || chips.hidden) return;
      var more = chips.scrollWidth - chips.clientWidth;
      chips.classList.toggle("is-clip-end", more - chips.scrollLeft > 4);
      chips.classList.toggle("is-clip-start", chips.scrollLeft > 4);
    }
    if (chips) { chips.addEventListener("scroll", clipChips, { passive: true }); addEventListener("resize", clipChips); setTimeout(clipChips, 60); }
    var tbar = $(".toolbar"); if (tbar) tbar.classList.toggle("toolbar--chips", !!chips && !chips.hidden);
    // The admin searches, filters, sorts and pages (docs/api/storefront.md §3): one category or
    // subcategory, the size and flavour values, a price range, "On sale only" and the sort, a page at a time.
    var SORTS = { featured: "featured", low: "price-asc", high: "price-desc", rating: "rating", newest: "newest" };
    var PAGE = 12, shopQuery = {}, shopSeq = 0, shopPage = 0, shopLast = 0, shopTotal = 0, lm = $("[data-loadmore]"), loading = false;
    function apply() {
      var subs = $$("input[data-sub]:checked", catBox).map(function (i) { return i.value; });
      var cats = subMode ? [] : $$("input:checked", catBox).map(function (i) { return i.value; });
      shopQuery = {
        category: subs[0] || cats[0] || cat || "", q: QUERY,
        values: $$(".filters input[data-val]:checked").map(function (i) { return i.value; }),
        minPrice: $("[data-min]").value, maxPrice: $("[data-max]").value, onSale: $("[data-sale-only]").checked ? 1 : "",
        sort: SORTS[sort.value] || "featured", perPage: PAGE
      };
      fetchPage(1);
    }
    // A card the catalogue already holds is that one (the cart and favourites know it by id)
    function known(list) { return list.map(function (x) { var p = byId(x.id); if (!p) { PRODUCTS.push(x); p = x; } return p; }); }
    function fetchPage(page) {
      var seq = ++shopSeq, fresh = page === 1;
      loading = true;
      if (fresh) { grid.setAttribute("aria-busy", "true"); grid.classList.add("is-busy"); if (!grid.children.length) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">Finding products…</p></div>'; }
      else if (lm) lm.classList.add("is-loading");
      LIVE.search(Object.assign({ page: page }, shopQuery)).then(function (r) {
        if (seq !== shopSeq) return;
        var cards = known(r.list);
        shopPage = r.meta.currentPage; shopLast = r.meta.lastPage; shopTotal = r.meta.total;
        if (fresh) grid.innerHTML = cards.length ? cards.map(cardHTML).join("") : '<div class="empty" style="grid-column:1/-1"><div class="empty__icon">' + icon("search", "i-28") + '</div><h3>No products found</h3><p class="muted">' + (QUERY ? "Try another word, or remove a filter." : "Try removing a filter.") + "</p></div>";
        else {
          var tmp = document.createElement("div"); tmp.innerHTML = cards.map(cardHTML).join("");
          Array.prototype.slice.call(tmp.children).forEach(function (c, i) { c.classList.add("is-more"); c.style.setProperty("--d", i * 40 + "ms"); grid.appendChild(c); });
        }
        countEl.textContent = shopTotal + " products";
        done();
        // still on screen (short page)? keep going
        requestAnimationFrame(function () { if (!lm) return; var b = lm.getBoundingClientRect(); if (!lm.hidden && b.top < innerHeight + 200) loadMore(); });
      }, function (e) {
        if (seq !== shopSeq) return;
        if (fresh) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1" role="alert"><div class="empty__icon">' + icon("alert", "i-28") + "</div><h3>We couldn’t load the products</h3><p class=\"muted\">" + esc(e.message) + '</p><button type="button" class="btn btn--secondary" data-shop-retry>Try again</button></div>'; countEl.textContent = ""; }
        else toast(e.message, "error");
        done();
      });
      function done() {
        loading = false; grid.classList.remove("is-busy"); grid.removeAttribute("aria-busy"); if (lm) lm.classList.remove("is-loading");
        hydrateIcons(grid); watchLazy(grid); paintFavs(); paintMore();
      }
    }
    grid.addEventListener("click", function (e) { if (e.target.closest("[data-shop-retry]")) fetchPage(1); });
    // Infinite scroll: when the loader at the end of the grid comes into view, the next page loads in
    function paintMore() {
      if (!lm) return;
      lm.hidden = !shopPage || shopPage >= shopLast;
      $("[data-lm-text]", lm).textContent = "Showing " + grid.querySelectorAll(".pcard").length + " of " + shopTotal + " products";
    }
    function loadMore() {
      if (loading || !shopPage || shopPage >= shopLast) return;
      fetchPage(shopPage + 1);
    }
    // Size and flavour filters: the values the product pages in view list (there is no filter-panel
    // endpoint), one group per option, added once they have been read
    (function () {
      var ids = PRODUCTS.filter(function (p) { return p.sizes && p.apiId && (!cat || p.cat === cat); }).slice(0, 16).map(function (p) { return p.apiId; });
      var after = $('[data-fgroup="price"]');
      if (!ids.length || !after) return;
      LIVE.optionsOf(ids).then(function (opts) {
        opts.filter(function (o) { return o.values.length > 1; }).reverse().forEach(function (o, k) {
          var g = document.createElement("div");
          g.className = "fgroup";
          g.innerHTML = '<button type="button" class="fgroup__btn" data-fgroup="opt-' + k + '">' + esc(o.name) + icon("down", "i-16") + '</button><div class="fgroup__body">' +
            o.values.map(function (v) { return '<label class="check"><input type="checkbox" data-val value="' + v.id + '"><span>' + esc(v.label) + "</span></label>"; }).join("") + "</div>";
          after.parentNode.parentNode.insertBefore(g, after.parentNode.nextSibling);
          $(".fgroup__btn", g).addEventListener("click", function (e) {
            e.stopPropagation();
            var open = !g.classList.contains("is-open");
            $$(".fgroup.is-open").forEach(function (x) { x.classList.remove("is-open"); });
            g.classList.toggle("is-open", open);
          });
        });
      }, function () { /* the size filter is extra: without it the shop still searches and filters */ });
    })();
    if (lm && "IntersectionObserver" in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) loadMore(); }, { rootMargin: "0px 0px 200px 0px" }).observe(lm);
    // Active-filter counts on the group buttons (visible in the top-bar style)
    function counts() {
      var nCat = $$("input:checked", catBox).length, nPrice = ($("[data-min]").value ? 1 : 0) + ($("[data-max]").value ? 1 : 0), nVal = $$(".filters input[data-val]:checked").length, nSale = $("[data-sale-only]").checked ? 1 : 0;
      [["cat", nCat], ["price", nPrice], ["offers", nSale]].forEach(function (x) { var b = $('[data-fgroup="' + x[0] + '"]'); if (b) b.dataset.count = x[1] || ""; });
      // Every menu (sizes and packs too) shows how many of its choices are on, and is marked as in use
      $$(".filters .fgroup").forEach(function (g) {
        var b = $(".fgroup__btn", g); if (!b) return;
        var n = b.getAttribute("data-fgroup") === "cat" ? nCat : b.getAttribute("data-fgroup") === "price" ? nPrice : $$("input[type=checkbox]:checked", g).length;
        b.dataset.count = n || "";
        g.classList.toggle("is-active", n > 0);
      });
      $$(".filter-btn[data-filters-toggle] [data-fcount]").forEach(function (el) { el.remove(); });
      var nAll = nCat + nPrice + nVal + nSale - (cat && !subMode && nCat ? 1 : 0);
      $$(".toolbar [data-filters-toggle]").forEach(function (b) { if (nAll > 0) b.insertAdjacentHTML("beforeend", '<span class="fcount" data-fcount>' + nAll + "</span>"); });
      paintChips(); paintSubChips(); paintCatChips(); clipChips();
    }
    // Quick chips (chips style): drive the same inputs as the sidebar
    var qf = $("[data-quickfilters]");
    var PRICE_BUCKETS = [["Under 300", "", "299"], ["300 – 600", "300", "600"], ["Over 600", "601", ""]];
    if (qf) {
      qf.innerHTML = (subMode ? "" : '<div class="qf__row">' + CATEGORIES.map(function (c) { return '<button type="button" class="chip" data-qf-cat="' + c.slug + '"' + (c.n ? "" : " hidden") + '>' + icon(c.icon, "i-16") + c.name + "</button>"; }).join("") + "</div>") +
        '<div class="qf__row">' + PRICE_BUCKETS.map(function (b, i) { return '<button type="button" class="chip" data-qf-price="' + i + '">' + b[0] + "</button>"; }).join("") +
        '<button type="button" class="chip" data-qf-sale>' + icon("tag", "i-16") + 'On sale</button><button type="button" class="link qf__clear" data-clear-filters-2>Clear all</button></div>';
      qf.addEventListener("click", function (e) {
        var c = e.target.closest("[data-qf-cat]"), pr = e.target.closest("[data-qf-price]"), sa = e.target.closest("[data-qf-sale]");
        if (c) { var box = $('input[value="' + c.dataset.qfCat + '"]', catBox), was = box.checked; $$("input", catBox).forEach(function (i) { i.checked = false; }); box.checked = !was; }
        if (pr) { var b = PRICE_BUCKETS[+pr.dataset.qfPrice], on = pr.classList.contains("is-active"); $("[data-min]").value = on ? "" : b[1]; $("[data-max]").value = on ? "" : b[2]; }
        if (sa) $("[data-sale-only]").checked = !$("[data-sale-only]").checked;
        if (e.target.closest("[data-clear-filters-2]")) { $("[data-clear-filters]").click(); return; }
        if (c || pr || sa) { apply(); counts(); }
      });
    }
    function paintChips() {
      if (!qf) return;
      $$("[data-qf-cat]", qf).forEach(function (b) { b.classList.toggle("is-active", !!$('input[value="' + b.dataset.qfCat + '"]:checked', catBox)); });
      $$("[data-qf-price]", qf).forEach(function (b) { var x = PRICE_BUCKETS[+b.dataset.qfPrice]; b.classList.toggle("is-active", $("[data-min]").value === x[1] && $("[data-max]").value === x[2] && (x[1] || x[2])); });
      var sb = $("[data-qf-sale]", qf); if (sb) sb.classList.toggle("is-active", $("[data-sale-only]").checked);
    }
    $$("[data-fgroup]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var g = b.parentNode, open = !g.classList.contains("is-open");
        $$(".fgroup.is-open").forEach(function (x) { x.classList.remove("is-open"); });
        g.classList.toggle("is-open", open);
      });
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".fgroup")) $$(".fgroup.is-open").forEach(function (x) { x.classList.remove("is-open"); }); });
    $(".filters").addEventListener("input", counts);
    // Typing a price waits for a pause before asking the admin again
    var applyTimer = null;
    $(".filters").addEventListener("input", function (e) { clearTimeout(applyTimer); if (e.target.matches("[data-min], [data-max]")) applyTimer = setTimeout(apply, 450); else apply(); });
    sort.addEventListener("change", apply);
    // Phones: the sort select becomes a small button that opens a bottom sheet of options
    var sortNow = $("[data-sort-now]"), sortOpen = $("[data-sort-open]");
    function sortLabel() { if (sortNow) sortNow.textContent = sort.options[sort.selectedIndex].text; }
    sort.addEventListener("change", sortLabel); sortLabel();
    if (sortOpen) sortOpen.addEventListener("click", function () {
      openSheet("Sort by", '<div class="sheet-opts" role="radiogroup">' + Array.prototype.map.call(sort.options, function (o) {
        return '<button type="button" class="sheet-opt' + (o.value === sort.value ? " is-active" : "") + '" role="radio" aria-checked="' + (o.value === sort.value) + '" data-v="' + esc(o.value) + '"><span>' + esc(o.text) + "</span>" + icon("check", "i-20") + "</button>";
      }).join("") + "</div>", function (body) {
        body.onclick = function (e) {
          var b = e.target.closest("[data-v]"); if (!b) return;
          $$(".sheet-opt", body).forEach(function (x) { x.classList.toggle("is-active", x === b); });
          sort.value = b.dataset.v; sort.dispatchEvent(new Event("change"));
          setTimeout(closeOverlay, 180);
        };
      });
    });
    $("[data-clear-filters]").addEventListener("click", function () { $$(".filters input").forEach(function (i) { if (i.type === "checkbox") i.checked = !subMode && i.value === cat; else i.value = ""; }); apply(); counts(); });
    $$("[data-filters-toggle]").forEach(function (b) { b.addEventListener("click", function () { $(".filters").classList.toggle("is-open"); $(".backdrop").classList.toggle("is-open"); }); });
    $(".backdrop").addEventListener("click", function () { $(".filters").classList.remove("is-open"); });
    apply(); counts();
  };

  Pages.product = function () {
    var p = byId(param("id")) || PRODUCTS[0];
    document.title = p.name + " — " + CONFIG.brand + " Pâtisserie";
    // remember it for "Recently viewed" (newest first, 12 max)
    var seen = Store.viewed().filter(function (id) { return id !== p.id; }); seen.unshift(p.id); persist("viewed", seen.slice(0, 12));
    $$("[data-p-name]").forEach(function (el) { el.textContent = p.name; });
    $("[data-p-cat]").textContent = catName(p.cat);
    $("[data-p-cat]").href = "shop.html?cat=" + p.cat;
    $("[data-p-rating]").innerHTML = p.reviews ? icon("star") + p.rating.toFixed(1) + " · " + p.reviews + " review" + (p.reviews > 1 ? "s" : "") : "No reviews yet";
    var desc = $("[data-p-short]"); if (desc) desc.textContent = p.short || p.desc || "";
    $("[data-p-fav]").dataset.fav = p.id;
    if (p.badge) { var b = $("[data-p-badge]"); b.textContent = p.badge; b.className = "pill " + badgeClass(p.badge); b.hidden = false; b.style.cssText = badgeCss(p); }
    // Flash sale: the discount is already in the price (TortaCtl.products()); label it with its category and percent
    var fl = flashInfo(), fBox = $(".pdp-flash");
    if (fBox) {
      if (fl && p.flash) { $("[data-flash-label]", fBox).textContent = fl.percent + "% off " + fl.catName.toLowerCase(); }
      else fBox.remove();
    }
    var shareBtn = $("[data-p-share]");
    if (shareBtn) shareBtn.addEventListener("click", function () {
      var data = { title: p.name, text: p.name + " at " + CONFIG.brand, url: location.href };
      if (navigator.share) navigator.share(data).catch(function () {});
      else (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () { toast("Link copied"); }, function () { toast(location.href); });
    });
    // Ingredients & allergens (dashboard feature "nutrition"): the product's layers, allergens and calories
    var ingBox = $("[data-ingredients]");
    if (ingBox) {
      var layers = p.layers || [], alg = p.allergens || [];
      // Ingredients are items, never the description's prose: the backend's layers, or else the list
      // under the description's "What's inside" heading (bold name + its note); with neither, no card
      var items = layers.slice();
      if (!items.length && p.descHtml) {
        var dd = document.createElement("div"); dd.innerHTML = p.descHtml;
        var pick = null;
        $$("ul, ol", dd).forEach(function (u) { var h = u.previousElementSibling; if (!pick && h && /^H[1-6]$/.test(h.tagName) && /inside|ingredient|مكون|بداخل|جوا/i.test(h.textContent)) pick = u; });
        if (pick) items = $$("li", pick).map(function (li) { return li.textContent.replace(/\s+/g, " ").trim(); });
      }
      ingBox.innerHTML =
        (items.length ? '<div class="tn__block"><h3 class="tn__h">' + "Ingredients" + '</h3><ol class="tn__layers">' + items.map(function (l, i) { return '<li><span class="tn__n">' + (i + 1) + "</span>" + esc(l) + "</li>"; }).join("") + "</ol></div>" : "") +
        '<div class="tn__block"><h3 class="tn__h">Allergens</h3>' + (alg.length ? '<div class="tn__chips">' + alg.map(function (a) { return '<span class="tn__chip">' + icon("alert", "i-16") + esc(a) + "</span>"; }).join("") + "</div>" : '<p class="muted">No major allergens.</p>') +
        '<p class="tn__note">Made in a kitchen that also handles nuts, milk, eggs, soy and wheat.</p></div>' +
        '<div class="tn__block tn__kcal"><h3 class="tn__h">Energy</h3>' + (p.kcal ? "<b>" + p.kcal + '</b><span>kcal per serving</span>' : '<span class="muted">Varies with the treats in the box</span>') + "</div>";
      // Dietary flags and the nutrition panel from Food labels (shared/torta-reviews.js)
      if (window.TortaReviews) TortaReviews.labels(ingBox, p);
    }
    // Reviews: summary + cards (this product's reviews first)
    var revSum = $("[data-rev-sum]"), revList = $("[data-rev-list]");
    if (revSum && revList) {
      var rc = p.ratingCounts || {}, dist = [5, 4, 3, 2, 1].map(function (st) { return [st, rc[st] || 0]; });
      revSum.innerHTML = '<b class="previews__avg">' + p.rating.toFixed(1) + '</b><span class="stars">' + [1, 2, 3, 4, 5].map(function (k) { return icon(k <= Math.round(p.rating) ? "star" : "staro", "i-18"); }).join("") + '</span><small>Based on ' + p.reviews + " reviews</small>" +
        '<div class="previews__bars">' + dist.map(function (d) { return '<div class="previews__bar"><span>' + d[0] + icon("star", "i-16") + '</span><span class="previews__track"><span style="width:' + (p.reviews ? d[1] / p.reviews * 100 : 0) + '%"></span></span><small>' + d[1] + "</small></div>"; }).join("") + "</div>";
      var R = ((window.OB_STORE && window.OB_STORE.reviews) || []).slice().sort(function (x, y) { return (y.meta === p.name ? 1 : 0) - (x.meta === p.name ? 1 : 0); });
      revList.innerHTML = R.slice(0, 4).map(function (r, i) {
        var nm = r.name || "Customer", tx = r.text || "";
        return '<figure class="previews__card previews__card--' + (i % 4) + '"><span class="stars">' + [1, 2, 3, 4, 5].map(function (k) { return icon(k <= (r.rating || 5) ? "star" : "staro", "i-16"); }).join("") + "</span><blockquote>“" + esc(tx) + '”</blockquote><figcaption><span class="previews__av">' + esc(nm.charAt(0)) + "</span><span><b>" + esc(nm) + "</b><small>" + esc(r.meta ? "Ordered " + r.meta : "Verified buyer") + "</small></span></figcaption></figure>";
      }).join("");
      var wr = $("[data-write-review]"); if (wr) wr.addEventListener("click", function () { if (window.TortaReviews) TortaReviews.write(p); });
    }

    // Gallery: one illustration per product
    var main = $("[data-gallery-main]");
    $$("[data-gallery-thumbs] button").forEach(function (t, i) {
      t.addEventListener("click", function () {
        $$("[data-gallery-thumbs] button").forEach(function (x) { x.classList.toggle("is-active", x === t); });
        var lab = main.querySelector(".ph__label span"); if (lab) lab.textContent = "Product image " + (i + 1);
      });
    });

    // Sizes: the price follows the size (round(price × sizeX[i]))
    var sel = { size: p.sizes ? p.sizes[0] : null, color: p.colors ? p.colors[0].name : null }, qty = 1;
    var opts = $("[data-p-opts]");
    var html = "";
    if (p.colors) html += '<div><div class="opt-label">Colour: <span data-sel-color>' + sel.color + '</span></div><div class="swatches">' + p.colors.map(function (c, i) { return '<button class="swatch' + (i ? "" : " is-active") + '" style="background:' + c.hex + '" data-color="' + c.name + '" aria-label="' + c.name + '"></button>'; }).join("") + "</div></div>";
    if (p.sizes) html += '<div><div class="opt-label row between">' + (p.cat === "cakes" ? "Size" : "Box") + ': <span data-sel-size>' + esc(sel.size) + '</span></div><div class="seg seg--sizes">' + p.sizes.map(function (s, i) { return '<button type="button" class="' + (i ? "" : "is-active") + '" data-size="' + esc(s) + '"><span>' + esc(s) + "</span><small>" + money(Math.round(p.price * ((p.sizeX && p.sizeX[i]) || 1))) + "</small></button>"; }).join("") + "</div></div>";
    // Choices on the page: a required group (a minimum) as boxes with its first pick(s) chosen, and an
    // optional one-pick group as boxes with "Without" chosen. Every other add-on lives in the add-ons
    // drawer, which opens by itself on Add to cart and from the "Add more add-ons" row.
    var XG = p.extras || [], need = "", OPT = [], OPT_IDS = {};
    function boxHTML(g, gi) {
      var c = g.category || {}, mn = c.minPicks || 0;
      return '<div class="pdp-xreq" data-xg="' + gi + '"><div class="opt-label row between">' + esc(c.name || "Extras") + ': <span data-xg-sel>' + esc(mn ? g.extras.slice(0, mn).map(function (e) { return e.name; }).join(", ") : "Without") + '</span></div><div class="seg seg--sizes">' +
        (mn ? "" : '<button type="button" class="is-active" data-xpick data-none aria-pressed="true"><span>Without</span><small>' + money(0) + "</small></button>") +
        g.extras.map(function (e, i) { var on = i < mn; return '<button type="button" class="' + (on ? "is-active" : "") + '" data-xpick aria-pressed="' + on + '"><span>' + esc(e.name) + "</span><small>+ " + money(e.price) + '</small><input type="checkbox" data-extra="' + e.id + '" hidden' + (on ? " checked" : "") + "></button>"; }).join("") + "</div></div>";
    }
    function optHTML(g, gi) {
      var c = g.category || {}, mx = c.maxPicks || 0;
      return '<fieldset class="pdp-extras__group" data-xg="' + gi + '"><legend class="opt-label">' + esc(c.name || "Extras") + ' <small class="muted">· <span>' + (mx ? "Up to " + mx : "Optional") + "</span></small></legend><div class=\"pdp-extras__chips\">" +
        g.extras.map(function (e) { return '<label class="pdp-chip"><input type="checkbox" data-xo="' + e.id + '"><span>' + esc(e.name) + '</span><small>+ ' + money(e.price) + "</small></label>"; }).join("") + "</div></fieldset>";
    }
    XG.forEach(function (g, gi) {
      var gc = g.category || {};
      if (gc.minPicks || gc.maxPicks === 1) need += boxHTML(g, gi);
      else { OPT.push(gi); g.extras.forEach(function (e) { OPT_IDS[e.id] = e; }); }
    });
    if (need) html += '<div class="pdp-extras pdp-extras--need" data-extras>' + need + "</div>";
    // Cake personalisation (dashboard feature "personalize"): the message is a tab in the add-ons popup
    // and travels in the cart line's variant
    var HASMSG = p.cat === "cakes";
    // Add-ons, as on Exception: a tile per group (its picture, name, lowest price, a count once picked)
    // opening one popup with a tab for every group, so all add-ons are chosen in one go
    // Each add-on group gets its own icon, picked by its name; a name no rule knows takes the next
    // icon nobody on this page uses yet, so two groups never share one
    var GICON = {}, usedIc = {};
    var ICON_RULES = [[/gift|wrap|card|message/i, "gift"], [/serv|spoon|cutler|plate/i, "spoon"], [/topping|sauce|drizzl|syrup/i, "sauce"], [/candle/i, "candle"], [/cake|finish|decor|berr/i, "cake"], [/cold|cool|ice/i, "leaf"]];
    OPT.forEach(function (gi) {
      var n = (XG[gi].category || {}).name || "", hit = ICON_RULES.filter(function (r) { return r[0].test(n) && !usedIc[r[1]]; })[0];
      var ic = hit ? hit[1] : ["sparkle", "star", "heart", "tag", "box", "leaf", "bolt"].filter(function (x) { return !usedIc[x]; })[0] || "sparkle";
      usedIc[ic] = 1; GICON[gi] = ic;
    });
    GICON.msg = "edit";
    function xImg(e, cls, gi) { return e && e.image ? '<img class="' + cls + '" src="' + esc(e.image) + '" alt="" loading="lazy" decoding="async">' : '<span class="' + cls + ' is-ph" aria-hidden="true">' + icon(GICON[gi] || "sparkle", "i-20") + "</span>"; }
    if (OPT.length || HASMSG) html += '<div class="pdp-addons"><div class="pdp-addons__head"><b>Add-ons</b><small class="muted">Optional</small></div><div class="pdp-addons__strip">' +
      OPT.map(function (gi) {
        var g = XG[gi], c = g.category || {}, low = Math.min.apply(null, g.extras.map(function (e) { return e.price; })), pic = g.extras.filter(function (e) { return e.image; })[0];
        return '<button type="button" class="pdp-acat" data-pdp-more="' + gi + '" aria-haspopup="dialog">' + xImg(pic, "pdp-acat__img", gi) + '<span class="pdp-acat__name">' + esc(c.name || "Extras") + '</span><span class="pdp-acat__from"><span>From</span> ' + money(low) + '</span><span class="pdp-acat__n" data-acat-n="' + gi + '" hidden></span></button>';
      }).join("") + (HASMSG ? '<button type="button" class="pdp-acat" data-pdp-more="msg" data-feat="personalize" aria-haspopup="dialog">' + xImg(null, "pdp-acat__img", "msg") + '<span class="pdp-acat__name">Message on the cake</span><span class="pdp-acat__from">Free</span><span class="pdp-acat__n" data-acat-n="msg" hidden>1</span></button>' : "") +
      '</div><p class="pdp-addons__picked" data-addons-sub hidden></p></div>';
    opts.innerHTML = html;
    function xq(s) { return $(s, opts); }
    // The page's own picks (the boxes); the drawer's add-ons are added to them
    function pickedExtras() {
      var out = [];
      XG.forEach(function (g) { g.extras.forEach(function (e) { var b = xq('[data-extra="' + e.id + '"]'); if (b && b.checked) out.push({ id: e.id, n: e.name, p: e.price }); }); });
      return out.concat(drawerPicks());
    }
    opts.addEventListener("input", function (e) { if (e.target.matches("[data-p-message]")) paintBuy(); });
    // A box: one-pick groups switch like the sizes; "Without" clears; a pick never drops below the minimum
    opts.addEventListener("click", function (e) {
      var mo = e.target.closest("[data-pdp-more]"); if (mo) { openDrawer(gKey(mo.dataset.pdpMore)); return; }
      var b = e.target.closest("[data-xpick]"); if (!b) return;
      var box = b.closest("[data-xg]"), c = XG[+box.dataset.xg].category || {}, mn = c.minPicks || 0, mx = c.maxPicks || 0;
      var inp = $("[data-extra]", b), on = $$("[data-extra]:checked", box);
      if (b.hasAttribute("data-none")) on.forEach(function (x) { x.checked = false; });
      else if (inp.checked) { if (on.length <= mn) return; inp.checked = false; }
      else if (mx === 1) { on.forEach(function (x) { x.checked = false; }); inp.checked = true; }
      else if (mx && on.length >= mx) return;
      else inp.checked = true;
      var names = [], none = !$$("[data-extra]:checked", box).length;
      $$("[data-xpick]", box).forEach(function (x) { var i2 = $("[data-extra]", x), y = i2 ? i2.checked : none; x.classList.toggle("is-active", y); x.setAttribute("aria-pressed", y); if (y && i2) names.push($("span", x).textContent); });
      $("[data-xg-sel]", box).textContent = names.length ? names.join(", ") : "Without";
      paintPrice(); paintBuy();
    });
    // A required group is never left empty (its first pick is chosen), so this only guards odd data
    function extrasShort() {
      for (var gi = 0; gi < XG.length; gi++) {
        var mn = (XG[gi].category || {}).minPicks || 0, fs = xq('[data-xg="' + gi + '"]');
        if (mn && fs && $$("[data-extra]:checked", fs).length < mn) { fs.scrollIntoView({ behavior: "smooth", block: "center" }); return true; }
      }
      return false;
    }
    function variant() {
      var v = [sel.size, sel.color].filter(Boolean).join(" · ");
      var m = $("[data-p-message]");
      var msg = m && window.TortaCtl && TortaCtl.feature("personalize") ? m.value.trim() : "";
      if (msg) v = (v ? v + " · " : "") + "Message: " + msg;
      return v;
    }
    function paintPrice() {
      var xs = XG.length ? extrasSum(pickedExtras()) : 0;
      var now = unitPrice(p, sel.size) + xs, was = unitOld(p, sel.size) ? unitOld(p, sel.size) + xs : 0;
      $("[data-p-price]").innerHTML = was ? '<span class="price--sale">' + money(now) + '</span><span class="price__old" style="font-size:18px">' + money(was) + '</span><span class="pill pill--error">Save ' + Math.round((1 - now / was) * 100) + "%</span>" : money(now);
      $$("[data-sticky-price]").forEach(function (el) { el.textContent = money(now); });
      $$("[data-p-points]").forEach(function (el) { el.textContent = earnOn(now).toLocaleString(); });
      // Products priced in points: the points price beside the money one (chosen per line in the cart)
      var pts = LIVE.pointsOf(p, sel.size), pp = $("[data-p-ptsprice]");
      if (pts && on_("points")) {
        if (!pp) { pp = document.createElement("p"); pp.className = "pdp__ptsprice"; pp.setAttribute("data-p-ptsprice", ""); ($("[data-p-price]").closest(".pdp__pricerow") || $("[data-p-price]")).insertAdjacentElement("afterend", pp); }
        pp.innerHTML = icon("coins", "i-16") + "<span>or <b>" + pts.toLocaleString("en-US") + " points</b>" + (xs ? " + " + money(xs) + " for the extras" : "") + " · choose at checkout</span>";
      } else if (pp) pp.remove();
    }
    opts.addEventListener("click", function (e) {
      var c = e.target.closest("[data-color]"), s = e.target.closest("[data-size]");
      if (c) { sel.color = c.dataset.color; $$("[data-color]", opts).forEach(function (x) { x.classList.toggle("is-active", x === c); }); $("[data-sel-color]").textContent = sel.color; }
      if (s) { sel.size = s.dataset.size; $$("[data-size]", opts).forEach(function (x) { x.classList.toggle("is-active", x === s); }); $("[data-sel-size]").textContent = sel.size; paintPrice(); }
      if (c || s) paintBuy();
    });
    var qtyEl = $("[data-p-qty]");
    function stepQty(d) {
      var i = lineIndex();
      if (i >= 0) { setQty(i, Store.cart()[i].qty + d); return; } // the cart event repaints
      qty = Math.max(1, qty + d); qtyEl.textContent = qty;
    }
    $("[data-p-dec]").addEventListener("click", function () { stepQty(-1); });
    $("[data-p-inc]").addEventListener("click", function () { stepQty(1); });
    // Desktop: compact sticky header (photo, name, price, Add to cart) once the main Add to cart scrolls away.
    // Off in the Basic (free) template; the Premium design has it.
    var STICKY_BAR = false;
    if (STICKY_BAR) document.body.insertAdjacentHTML("beforeend",
      '<div class="pdp-bar" aria-hidden="true"><div class="container pdp-bar__in">' +
      '<span class="pdp-bar__img">' + (p.img ? '<img src="' + esc(p.img) + '" alt="">' : "") + "</span>" +
      '<div class="pdp-bar__text"><b>' + esc(p.name) + '</b><span data-sticky-price></span></div>' +
      '<button type="button" class="pdp-bar__top" data-pdp-top aria-label="Back to product">' + icon("down", "i-18") + "</button>" +
      '<button class="btn btn--primary pdp-bar__add" data-p-add tabindex="-1">' + icon("plus", "i-18") + "Add to cart</button></div></div>");
    paintPrice();
    var pbar = $(".pdp-bar");
    if (pbar) {
    $("[data-pdp-top]", pbar).addEventListener("click", function () { scrollTo({ top: 0, behavior: "smooth" }); });
    // dock it right under whatever part of the header is still stuck to the top
    function dockBar() {
      var stuck = 0;
      $$(".header, .header__nav, .header__bar").forEach(function (el) { var r = el.getBoundingClientRect(); if (r.height && r.top <= 1 && r.bottom > stuck) stuck = r.bottom; });
      pbar.style.top = Math.max(0, Math.round(stuck)) + "px";
      document.documentElement.style.setProperty("--pdp-bar-bottom", (Math.round(stuck) + pbar.offsetHeight) + "px");
    }
    var dockRaf; addEventListener("scroll", function () { cancelAnimationFrame(dockRaf); dockRaf = requestAnimationFrame(dockBar); }, { passive: true }); addEventListener("resize", dockBar);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) {
      var on = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
      dockBar();
      pbar.classList.toggle("is-on", on); pbar.setAttribute("aria-hidden", !on);
      document.body.classList.toggle("pdp-bar-on", on);
      $$("button", pbar).forEach(function (b) { b.tabIndex = on ? 0 : -1; });
    }).observe($(".pdp__buy"));
    }
    // Sold out (dashboard): every add button is disabled and says so
    if (p.soldOut) {
      document.body.classList.add("is-soldout");
      $$("[data-p-add]").forEach(function (b) { b.disabled = true; b.setAttribute("aria-disabled", "true"); b.innerHTML = "Sold out"; });
      var so = $("[data-p-soldout]"); if (so) so.hidden = false;
    }
    // Adding. The add-ons are a title on the page that opens a popup list; what is ticked there is part
    // of this item, like the boxes. Add to cart adds it; the counter and Proceed to cart then show. A
    // change to the boxes or the add-ons makes another item: the counter hides and Add to cart is back.
    var addBtns = $$("[data-p-add]"), addHTML = addBtns.map(function (b) { return b.innerHTML; });
    function lineIndex() {
      var v = variant(), k = extrasKey(pickedExtras()), c = Store.cart();
      for (var i = 0; i < c.length; i++) if (c[i].id === p.id && (c[i].v || "") === v && extrasKey(c[i].x) === k) return i;
      return -1;
    }
    var oldPop = $('[data-overlay="personalise"]'); if (oldPop) oldPop.remove();
    function gKey(v) { return v === "msg" ? "msg" : +v; }
    var pop = null, tabNow = OPT.length ? OPT[0] : "msg";
    if (OPT.length || HASMSG) {
      document.body.insertAdjacentHTML("beforeend", '<div class="modal modal--sheet pdp-xmodal" data-overlay="personalise" role="dialog" aria-modal="true" aria-labelledby="pdp-xd-title"><span class="sheet-handle" aria-hidden="true"></span>' +
        '<div class="modal__head"><div><h3 id="pdp-xd-title">Add-ons</h3><p class="modal__sub"><span>Pick what you like with your</span> ' + esc(p.name) + '</p></div><button type="button" class="icon-btn" data-close aria-label="Close">' + icon("close") + "</button></div>" +
        '<div class="pdp-xtabs" role="tablist">' + OPT.map(function (gi) { return '<button type="button" role="tab" class="pdp-xtab" data-xtab="' + gi + '">' + icon(GICON[gi] || "sparkle", "i-16") + '<span>' + esc((XG[gi].category || {}).name || "Extras") + '</span><span class="pdp-xtab__n" data-xtab-n="' + gi + '" hidden></span></button>'; }).join("") +
        (HASMSG ? '<button type="button" role="tab" class="pdp-xtab" data-xtab="msg" data-feat="personalize">' + icon("edit", "i-16") + '<span>Message</span><span class="pdp-xtab__n" data-xtab-n="msg" hidden>1</span></button>' : "") + "</div>" +
        '<div class="modal__body">' + OPT.map(function (gi) {
          var g = XG[gi], mx = (g.category || {}).maxPicks || 0;
          return '<div class="pdp-xpanel" data-xg="' + gi + '" role="tabpanel" hidden><p class="pdp-xpanel__rule"><span>' + (mx ? "Up to " + mx : "Optional") + '</span></p><div class="pdp-xgrid">' +
            g.extras.map(function (e) { return '<div class="pdp-xcard">' + xImg(e, "pdp-xcard__img", gi) + '<b class="pdp-xcard__name">' + esc(e.name) + '</b><span class="pdp-xcard__price">+ ' + money(e.price) + '</span><button type="button" class="pdp-xcard__btn" data-xcard></button><input type="checkbox" data-xo="' + e.id + '" hidden></div>'; }).join("") + "</div></div>";
        }).join("") +
        (HASMSG ? '<div class="pdp-xpanel" data-xmsg role="tabpanel" hidden><label class="field pdp__msg"><span class="field__label">Message on the cake</span><input class="input" maxlength="40" data-p-message placeholder="e.g. Happy birthday, Salma!" autocomplete="off"><small class="muted">Piped in chocolate on top · up to 40 characters · free</small></label></div>' : "") + "</div>" +
        '<div class="modal__foot"><button type="button" class="btn btn--primary btn--lg btn--block" data-xd-done></button></div></div>');
      pop = $('[data-overlay="personalise"]');
      pop.addEventListener("input", function (e) { if (e.target.matches("[data-p-message]")) { paintPrice(); paintBuy(); } });
      pop.addEventListener("click", function (e) {
        var t = e.target.closest("[data-xtab]"); if (t) { tabNow = gKey(t.dataset.xtab); paintAddons(); if (tabNow === "msg") { var mi = $("[data-p-message]", pop); if (mi) mi.focus(); } return; }
        var b = e.target.closest("[data-xcard]");
        if (b) {
          var inp = $("[data-xo]", b.parentNode), fs = b.closest("[data-xg]"), mx = (XG[+fs.dataset.xg].category || {}).maxPicks || 0;
          if (!inp.checked && mx === 1) $$("[data-xo]", fs).forEach(function (x) { x.checked = false; });
          else if (!inp.checked && mx && $$("[data-xo]:checked", fs).length >= mx) return;
          inp.checked = !inp.checked;
          paintPrice(); paintBuy();
          return;
        }
        if (e.target.closest("[data-xd-done]")) closeOverlay();
      });
    }
    function drawerPicks() {
      return pop ? $$("[data-xo]:checked", pop).map(function (b) { var e = OPT_IDS[b.dataset.xo]; return { id: e.id, n: e.name, p: e.price }; }) : [];
    }
    function openDrawer(gi) { if (!pop) return; if (OPT.indexOf(gi) >= 0 || (gi === "msg" && HASMSG)) tabNow = gi; paintAddons(); openOverlay("personalise"); if (tabNow === "msg") setTimeout(function () { var mi = $("[data-p-message]", pop); if (mi) mi.focus(); }, 250); }
    // Counts on the tiles and tabs, each card's Add / Added, the groups' limits and the summary line
    function paintAddons() {
      if (!pop) return;
      var xs = drawerPicks(), sum = extrasSum(xs), tr = function (s) { return window.TortaI18n ? window.TortaI18n.t(s) : s; };
      OPT.forEach(function (gi) {
        var fs = $('[data-xg="' + gi + '"]', pop), mx = (XG[gi].category || {}).maxPicks || 0, n = $$("[data-xo]:checked", fs).length;
        fs.hidden = gi !== tabNow;
        var tab = $('[data-xtab="' + gi + '"]', pop); tab.setAttribute("aria-selected", gi === tabNow); tab.classList.toggle("is-active", gi === tabNow);
        [$('[data-xtab-n="' + gi + '"]', pop), $('[data-acat-n="' + gi + '"]', opts)].forEach(function (el) { if (el) { el.hidden = !n; el.textContent = n; } });
        var tile = $('[data-pdp-more="' + gi + '"]', opts); if (tile) tile.classList.toggle("has-picks", !!n);
        $$(".pdp-xcard", fs).forEach(function (card) {
          var on = $("[data-xo]", card).checked, full = !on && mx > 1 && n >= mx, b = $("[data-xcard]", card);
          card.classList.toggle("is-added", on); card.classList.toggle("is-full", full);
          b.disabled = full; b.setAttribute("aria-pressed", on);
          b.innerHTML = on ? icon("check", "i-16") + "<span>" + tr("Added") + "</span>" : icon("plus", "i-16") + "<span>" + tr("Add") + "</span>";
        });
      });
      if (HASMSG) {
        var mv = ($("[data-p-message]", pop) || {}).value || "", mp = $("[data-xmsg]", pop), mt = $('[data-xtab="msg"]', pop);
        mp.hidden = tabNow !== "msg"; mt.setAttribute("aria-selected", tabNow === "msg"); mt.classList.toggle("is-active", tabNow === "msg");
        [$('[data-xtab-n="msg"]', pop), $('[data-acat-n="msg"]', opts)].forEach(function (el) { if (el) el.hidden = !mv.trim(); });
        var mtile = $('[data-pdp-more="msg"]', opts); if (mtile) mtile.classList.toggle("has-picks", !!mv.trim());
      }
      $("[data-xd-done]", pop).innerHTML = "<span>" + tr("Add to product") + "</span>" + (sum ? "<span>·</span><span>+ " + money(sum) + "</span>" : "");
      var sub = $("[data-addons-sub]", opts), msgv = HASMSG ? (($("[data-p-message]", pop) || {}).value || "").trim() : "";
      var bits = xs.map(function (e) { return tr(e.n); }).concat(msgv ? ["“" + msgv + "”"] : []);
      sub.hidden = !bits.length;
      sub.innerHTML = bits.length ? icon("check", "i-16") + "<span>" + esc(bits.join(", ")) + "</span>" + (sum ? "<b>+ " + money(sum) + "</b>" : "") : "";
    }
    function paintBuy(justAdded) {
      paintAddons();
      if (p.soldOut) return;
      var i = lineIndex(), inCart = i >= 0 ? Store.cart()[i].qty : 0;
      document.body.classList.toggle("pdp-in-cart", !!inCart);
      qtyEl.innerHTML = inCart ? "<b>" + inCart + '</b><small class="qty__note">in cart</small>' : String(qty);
      $("[data-p-dec]").setAttribute("aria-label", inCart ? "One less in the cart" : "Decrease");
      $("[data-p-inc]").setAttribute("aria-label", inCart ? "One more in the cart" : "Increase");
      addBtns.forEach(function (b, k) {
        if (!!inCart === b.classList.contains("is-in-cart") && !justAdded) return;
        b.classList.toggle("is-in-cart", !!inCart);
        b.innerHTML = inCart ? '<span class="pdp-added">Proceed to cart</span>' + icon("arrow", "i-18") : addHTML[k];
        if (justAdded) { b.classList.remove("is-pop"); void b.offsetWidth; b.classList.add("is-pop"); }
      });
      if (!inCart && typeof paintTotal === "function") paintTotal();
    }
    on("cart", function () { paintBuy(); });
    addBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.classList.contains("is-in-cart")) { openOverlay("cart"); return; }
        if (extrasShort()) return;
        addToCart(p.id, qty, variant(), true, pickedExtras());
        qty = 1; paintBuy(true);
        // Add to cart opens the cart drawer, so the shopper sees what went in and can check out from there
        openOverlay("cart");
      });
    });
    paintBuy();

    // Tabs
    var tabs = $$("[data-ptab]");
    function showTab(i) { tabs.forEach(function (t, j) { t.classList.toggle("is-active", j === i); }); $$("[data-ptab-panel]").forEach(function (pn, j) { pn.hidden = j !== i; }); }
    tabs.forEach(function (t, i) { t.addEventListener("click", function () { showTab(i); }); });
    $$("[data-ptab-link]").forEach(function (a) { a.addEventListener("click", function () { showTab(+a.dataset.ptabLink); }); });
    // links to #nutrition / #faq / #reviews open their tab (Basic shows the details as tabs)
    function tabFor(hash) { var pn = hash && $$("[data-ptab-panel]").filter(function (x) { return "#" + x.id === hash; })[0]; return pn ? $$("[data-ptab-panel]").indexOf(pn) : -1; }
    function openHash(h) { var i = tabFor(h); if (i < 0) return; showTab(i); var d = $("#details"); if (d) d.scrollIntoView({ behavior: "smooth", block: "start" }); }
    document.addEventListener("click", function (e) { var a = e.target.closest('a[href^="#"]'); if (a && tabFor(a.getAttribute("href")) >= 0) { e.preventDefault(); openHash(a.getAttribute("href")); } });
    if (location.hash) setTimeout(function () { openHash(location.hash); }, 300);

    // Sticky mobile buy bar
    var bar = $(".sticky-buy"), anchor = $(".pdp__buy");
    if (bar && "IntersectionObserver" in window) new IntersectionObserver(function (en) { var v = !en[0].isIntersecting && en[0].boundingClientRect.top < 0; bar.classList.toggle("is-visible", v); document.body.classList.toggle("sticky-buy-on", v); }).observe(anchor);

    // "You may also like": the products the admin chose for this one (else its subcategory's)
    var rel = (p.related || []).filter(byId);
    $("[data-related]").dataset.shelf = rel.length ? rel.join(",") : p.cat;
    if (rel.length) $("[data-related]").dataset.limit = rel.length;
    $("[data-related]").dataset.exclude = p.id; // the product itself is not "also liked"
    fillShelves();
    bindRails();
  };

  // Make your own: a cake (docs/api/custom-cake.md), or a box, tray or platter the shopper fills
  // (docs/api/builders.md). Both are one short step at a time, in shared/torta-make.js.
  Pages.cake = function () { window.TortaMake.cake($("[data-cake]")); };
  Pages.builder = function () { window.TortaMake.builder($("[data-builder]")); };
  Pages.make = function () { window.TortaMake.hub($("[data-make]")); };

  // Bundles (Offers → Bundles, docs/api/bundles.md): the list, and one bundle with its picks.
  // A fixed set is its own items; a pick bundle needs exactly its number, each item within its limit.
  Pages.bundles = function () {
    var box = $("[data-bundles]"), slug = param("slug");
    var T = LIVE.txt;
    function wait() { box.innerHTML = '<div class="empty" role="status"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">Loading bundles…</p></div>'; }
    function fail(e) { box.innerHTML = '<div class="empty" role="alert"><div class="empty__icon">' + icon("alert", "i-28") + "</div><h3>We couldn’t load the bundles</h3><p class=\"muted\">" + esc(e.message) + '</p><button type="button" class="btn btn--secondary" data-retry>Try again</button></div>'; $("[data-retry]", box).addEventListener("click", go); }
    function img(b) { return b.image ? '<div class="ph ph--photo" data-obm="1" style="aspect-ratio:1/1"><img class="is-loaded" src="' + esc(b.image) + '" alt=""></div>' : '<div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon("box", "i-28") + "</div>"; }
    function priceOf(b, picks) {
      if (b.type !== "percentage-bundle") return b.price;
      var sum = 0;
      b.items.forEach(function (it) { sum += it.price * (picks[it.id] || 0); });
      return Math.round(sum * (100 - b.discountPercentage)) / 100;
    }
    function ruleOf(b) { return b.type === "fixed-bundle" ? "A set of " + b.requiredQuantity : "Pick any " + b.requiredQuantity + (b.type === "percentage-bundle" ? ", " + b.discountPercentage + "% off their prices" : ""); }
    function list(all) {
      if (!all.length) { box.innerHTML = '<div class="empty"><div class="empty__icon">' + icon("box", "i-28") + '</div><h3>No bundles right now</h3><p class="muted">New boxes come often. Have a look at the shop meanwhile.</p><a class="btn btn--primary" href="shop.html">Shop all products</a></div>'; return; }
      box.innerHTML = '<div class="grid g-3">' + all.map(function (b) {
        return '<article class="pcard' + (b.soldOut ? " pcard--soldout" : "") + '"><div class="pcard__media"><a href="bundles.html?slug=' + encodeURIComponent(b.slug) + '" class="pcard__img" tabindex="-1" aria-hidden="true">' + img(b) + "</a>" + (b.soldOut ? '<span class="pcard__soldout">Sold out</span>' : "") + "</div>" +
          '<div class="pcard__body"><div class="pcard__price"><span class="pcard__amt"><b>' + (b.type === "percentage-bundle" ? "−" + b.discountPercentage + "%" : money(b.price)) + "</b></span>" + (b.separatePrice && b.price ? '<s class="pcard__old">' + money(b.separatePrice) + "</s>" : "") + "</div>" +
          '<a class="pcard__name" href="bundles.html?slug=' + encodeURIComponent(b.slug) + '">' + esc(T(b.name)) + '</a><span class="pcard__meta">' + esc(ruleOf(b)) + "</span></div></article>";
      }).join("") + "</div>";
    }
    function one(b) {
      var name = T(b.name), fixed = b.type === "fixed-bundle", picks = {};
      document.title = name + " — " + CONFIG.brand;
      $("[data-page-title]").textContent = name;
      var here = $("[data-crumb-here]"); if (here) here.innerHTML = '<a href="bundles.html">Bundles</a>' + icon("right") + esc(name);
      $("[data-page-lede]").textContent = ruleOf(b) + (b.separatePrice && b.price ? " · " + money(b.separatePrice) + " bought one by one" : "");
      if (fixed) b.items.forEach(function (it) { picks[it.id] = it.maxQuantity || 1; });
      function total() { var n = 0; Object.keys(picks).forEach(function (k) { n += picks[k]; }); return n; }
      function paint() {
        var n = total(), need = b.requiredQuantity, ok = !b.soldOut && n === need;
        box.innerHTML = '<div class="pdp"><div class="gallery gallery--single"><div class="gallery__main">' + img(b) + "</div></div><div>" +
          '<div class="pdp__price">' + money(priceOf(b, picks)) + (b.type === "percentage-bundle" && !n ? ' <small class="muted">for what you pick</small>' : "") + "</div>" +
          (b.soldOut ? '<p class="pdp__soldout">' + icon("clock", "i-18") + "<span><b>Sold out.</b> " + esc(b.soldOut) + "</span></p>" : "") +
          '<div class="opt-label">' + (fixed ? "In the box" : "Your picks <b>" + n + " of " + need + "</b>") + "</div>" +
          '<div class="stack bundle-picks">' + b.items.map(function (it) {
            var q = picks[it.id] || 0, max = it.maxQuantity || need;
            return '<div class="row between bundle-pick' + (it.available === false ? " is-off" : "") + '"><span><b>' + esc(T(it.name)) + "</b><small class=\"muted\" style=\"display:block\">" + money(it.price) + (it.available === false ? " · not available" : !fixed && it.maxQuantity ? " · up to " + it.maxQuantity : "") + "</small></span>" +
              (fixed ? "<span>× " + q + "</span>" : '<div class="qty qty--sm"><button type="button" data-pick-dec="' + it.id + '" aria-label="One less"' + (q ? "" : " disabled") + ">" + icon("minus", "i-16") + "</button><span>" + q + '</span><button type="button" data-pick-inc="' + it.id + '" aria-label="One more"' + (q >= max || n >= need || it.available === false ? " disabled" : "") + ">" + icon("plus", "i-16") + "</button></div>") + "</div>";
          }).join("") + "</div>" +
          '<button type="button" class="btn btn--primary btn--lg btn--block" data-bundle-add' + (ok ? "" : " disabled") + ">" + (b.soldOut ? "Sold out" : ok ? "Add to cart" : "Pick " + (need - n) + " more") + "</button></div></div>";
      }
      box.addEventListener("click", function (e) {
        var inc = e.target.closest("[data-pick-inc]"), dec = e.target.closest("[data-pick-dec]"), add = e.target.closest("[data-bundle-add]");
        if (inc) { picks[inc.dataset.pickInc] = (picks[inc.dataset.pickInc] || 0) + 1; paint(); }
        if (dec) { picks[dec.dataset.pickDec] = Math.max(0, (picks[dec.dataset.pickDec] || 0) - 1); paint(); }
        if (add && !add.disabled) {
          var chosen = b.items.filter(function (it) { return picks[it.id]; }).map(function (it) { return { itemId: it.id, quantity: picks[it.id], name: T(it.name) }; });
          var all = Store.bundles(), key = JSON.stringify(chosen), same = all.filter(function (x) { return x.bundleId === b.id && JSON.stringify(x.picks) === key; })[0];
          if (same) same.qty++; else all.push({ bundleId: b.id, slug: b.slug, name: name, price: priceOf(b, picks), img: b.image || "", qty: 1, picks: chosen });
          Store.setBundles(all);
          openOverlay("cart");
          if (!fixed) { picks = {}; paint(); }
        }
      });
      paint();
    }
    function go() {
      wait();
      LIVE.get("public/bundles" + (slug ? "/" + encodeURIComponent(slug) : "")).then(function (r) { if (slug) one(LIVE.bundle(r.data)); else list(r.data.map(LIVE.bundle)); }, function (e) {
        if (slug && e.status === 404) { box.innerHTML = '<div class="empty"><h3>This bundle has ended</h3><p class="muted">It isn’t on sale any more.</p><a class="btn btn--primary" href="bundles.html">See the bundles on sale</a></div>'; return; }
        fail(e);
      });
    }
    go();
  };

  // Buy a gift card (docs/api/gift-cards.md §3): a design, an amount, who it is for and a message.
  // It goes in the cart as a gift-card line; nothing is on sale while the plugin is off.
  Pages["gift-card"] = function () {
    var box = $("[data-giftcard]"), T = LIVE.txt;
    $("[data-page-lede]").textContent = "Sent by email or WhatsApp to the person you choose, once your order is paid.";
    box.innerHTML = '<div class="empty" role="status"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">Loading gift cards…</p></div>';
    LIVE.get("public/gift-cards").then(function (r) {
      var designs = r.data;
      if (!designs.length) { box.innerHTML = '<div class="empty"><div class="empty__icon">' + icon("gift", "i-28") + '</div><h3>Gift cards aren’t on sale right now</h3><p class="muted">Send a cake as a gift instead: turn on “Send as a gift” at checkout.</p><a class="btn btn--primary" href="shop.html">Shop the cakes</a></div>'; return; }
      var d = designs[0], amount = null;
      var gcb = $("[data-gcb]"); if (gcb) TortaLoyalty.balance(gcb, money);
      function range(x) { return x.minAmount != null && x.maxAmount != null; }
      function paint() {
        box.innerHTML = '<form class="pdp" data-gc-form novalidate><div class="gallery gallery--single"><div class="gallery__main">' +
          (d.imageUrl ? '<div class="ph ph--photo" data-obm="1" style="aspect-ratio:3/2"><img class="is-loaded" src="' + esc(d.imageUrl) + '" alt=""></div>' : '<div class="ph" data-obm="1" style="aspect-ratio:3/2;display:grid;place-items:center">' + icon("gift", "i-28") + "</div>") +
          '</div></div><div class="stack">' +
          (designs.length > 1 ? '<div><div class="opt-label">Design</div><div class="seg">' + designs.map(function (x, k) { return '<button type="button" data-gc-design="' + k + '"' + (x === d ? ' class="is-active"' : "") + ">" + esc(T(x.name)) + "</button>"; }).join("") + "</div></div>" : '<h2 style="margin:0">' + esc(T(d.name)) + "</h2>") +
          '<div><div class="opt-label">Amount</div>' + (d.amounts.length ? '<div class="seg">' + d.amounts.map(function (a) { return '<button type="button" data-gc-amount="' + a + '"' + (amount === a ? ' class="is-active"' : "") + ">" + money(a) + "</button>"; }).join("") + "</div>" : "") +
          (range(d) ? '<label class="field" style="margin-top:10px"><span class="field__label">' + (d.amounts.length ? "Or another amount" : "Amount") + " (" + money(d.minAmount) + " – " + money(d.maxAmount) + ')</span><input class="input" type="number" name="amount" min="' + d.minAmount + '" max="' + d.maxAmount + '" step="1"' + (amount != null && d.amounts.indexOf(amount) < 0 ? ' value="' + amount + '"' : "") + "></label>" : "") + "</div>" +
          '<div class="form-row"><label class="field"><span class="field__label">Their name</span><input class="input" name="recipientName" required maxlength="80"></label>' +
          '<label class="field"><span class="field__label">Their email</span><input class="input" type="email" name="recipientEmail"></label></div>' +
          '<label class="field"><span class="field__label">Or their phone <span class="field__opt">(for WhatsApp)</span></span><div class="phone"><span class="phone__code">🇪🇬 +20</span><input class="input" type="tel" name="recipientPhone" pattern="[0-9]{10}"></div></label>' +
          '<label class="field"><span class="field__label">Message <span class="field__opt">(optional)</span></span><textarea class="textarea" name="message" rows="3" maxlength="250"></textarea></label>' +
          (d.validDays ? '<p class="muted" style="font-size:13px">Valid for ' + d.validDays + " days from when it’s sent.</p>" : "") +
          '<p class="text-error" data-gc-err role="alert" hidden></p><button type="submit" class="btn btn--primary btn--lg btn--block">Add to cart</button></div></form>';
      }
      box.addEventListener("click", function (e) {
        var ds = e.target.closest("[data-gc-design]"), am = e.target.closest("[data-gc-amount]");
        if (ds) { d = designs[+ds.dataset.gcDesign]; amount = null; paint(); }
        if (am) { amount = +am.dataset.gcAmount; $$("[data-gc-amount]", box).forEach(function (b) { b.classList.toggle("is-active", b === am); }); var f = $('[name="amount"]', box); if (f) f.value = ""; }
      });
      box.addEventListener("input", function (e) { if (e.target.name === "amount") { amount = e.target.value ? +e.target.value : null; $$("[data-gc-amount]", box).forEach(function (b) { b.classList.remove("is-active"); }); } });
      box.addEventListener("submit", function (e) {
        e.preventDefault();
        var f = e.target, el = f.elements, err = $("[data-gc-err]", f);
        var bad = function (m) { err.hidden = false; err.textContent = m; };
        err.hidden = true;
        if (amount == null) return bad("Choose an amount.");
        if (d.amounts.indexOf(amount) < 0 && !(range(d) && amount >= d.minAmount && amount <= d.maxAmount)) return bad("Choose one of the amounts, or one between " + money(d.minAmount) + " and " + money(d.maxAmount) + ".");
        if (!f.checkValidity()) { f.reportValidity(); return; }
        var email = el.recipientEmail.value.trim(), phone = el.recipientPhone.value.replace(/\D/g, "").replace(/^0/, "");
        if (!email && !phone) return bad("Add their email or their phone, so the card reaches them.");
        var g = Store.giftCards();
        g.push({ designId: d.id, name: T(d.name), img: d.imageUrl || "", amount: amount, recipientName: el.recipientName.value.trim(), recipientEmail: email || null, recipientPhone: phone ? "0" + phone : null, message: el.message.value.trim() || null });
        Store.setGiftCards(g);
        openOverlay("cart");
        amount = null; paint();
      });
      paint();
    }, function (e) {
      box.innerHTML = '<div class="empty" role="alert"><div class="empty__icon">' + icon("alert", "i-28") + "</div><h3>We couldn’t load the gift cards</h3><p class=\"muted\">" + esc(e.message) + '</p><button type="button" class="btn btn--secondary" onclick="location.reload()">Try again</button></div>';
    });
  };

  Pages.cart = function () {
    var list = $("[data-cart-page]"), sum = $("[data-cart-summary]");
    function paint() {
      var lines = cartLines(), sub = cartSubtotal(), any = cartCount() > 0, pts = cartPoints();
      $("[data-cart-layout]").hidden = !any;
      $("[data-cart-empty]").hidden = any;
      $("[data-cart-empty]").innerHTML = emptyCartHTML();
      list.innerHTML = lines.map(function (l, i) { return lineHTML(l, i, true); }).join("") + otherLines().map(otherLineHTML).join("");
      // Delivery is priced at checkout by the admin's quote, from where it goes
      var delivery = 0;
      var saved = lines.reduce(function (s, l) { return s + (l.old ? (l.old - l.price) * l.qty : 0); }, 0);
      $("[data-cart-meter]").innerHTML = shipMeterHTML(sub);
      sum.innerHTML = '<div><span>Subtotal (' + cartCount() + ' items)</span><span>' + money(sub) + "</span></div>" +
        (saved ? '<div><span>You save</span><span class="neg">− ' + money(saved) + "</span></div>" : "") +
        (pts ? "<div><span>Paid with points</span><span>" + pts.toLocaleString("en-US") + " pts</span></div>" : "") +
        "<div><span>Delivery</span><span>" + (sub >= CONFIG.freeShippingAt ? '<b class="text-success">Free</b>' : '<span class="muted">At checkout</span>') + "</span></div>" +
        '<div class="grand"><span>Total<small>Including VAT</small></span><span>' + money(sub + delivery) + "</span></div>";
    }
    on("cart", paint);
    paint();
    fillShelves();
  };

  /* ---------- CHECKOUT (OrderBase blueprint) ---------- */
  Pages.checkout = function () {
    var form = $("[data-checkout-form]");
    var state = { step: 1, promo: null, promoDiscount: 0, gift: false, giftWrap: false, giftCard: null, cards: [], giftPicks: {} };
    // A signed-in shopper's details are their account's; a guest types their own
    if (LIVE.signedIn()) {
      ["first", "last", "email"].forEach(function (k, i) { if (form.elements[k]) form.elements[k].value = [USER.first, USER.last, USER.email][i]; });
      if (form.elements.full) form.elements.full.value = [USER.first, USER.last].filter(Boolean).join(" ");
      if (form.elements.phone) form.elements.phone.value = String(USER.phone || "").replace(/\D/g, "").replace(/^0/, "");
      var login = $('a[href="login.html"]', form); if (login) login.hidden = true;
    }

    // ---- Summary: lines + ONE owner of money math ----
    function renderLines() {
      var lines = cartLines();
      if (!cartCount()) { location.href = "cart.html"; return; }
      $("[data-summary-lines]").innerHTML = lines.map(function (l) {
        var tags = vTagsHTML(l.p, l.v) + extrasTagsHTML(l.x) + (l.pts ? '<span class="vtag vtag--pts">' + (l.ptsEach * l.qty).toLocaleString("en-US") + " points</span>" : "") + (l.p.soldOut ? '<span class="vtag vtag--soldout">Sold out</span>' : "") + (offAtBranch(l) ? '<span class="vtag vtag--soldout">Not available at this branch</span>' : "");
        return '<div class="line" data-line-id="' + l.p.id + '" style="grid-template-columns:64px 1fr auto">' + ph(false, { ar: "1 / 1" }) + '<div><div class="line__name">' + esc(l.p.name) + '</div><div class="line__meta" style="margin-bottom:0">' + tags + '<span class="vtag">x' + l.qty + '</span><span class="vtag vtag--each">' + money(l.price) + ' each</span></div></div><div class="line__price">' +
          (l.old ? '<span class="price price--sale">' + money(l.price * l.qty) + '</span><div class="price__old" style="margin:0">' + money(l.old * l.qty) + "</div>" : '<span class="price">' + money(l.price * l.qty) + "</span>") + "</div></div>";
      }).join("") + otherLines().map(function (o) {
        var img = o.img ? '<div class="ph ph--photo" data-obm="1" style="aspect-ratio:1/1"><img class="is-loaded" src="' + esc(o.img) + '" alt=""></div>' : '<div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon(o.kind === "gc" ? "gift" : "box", "i-24") + "</div>";
        return '<div class="line" style="grid-template-columns:64px 1fr auto">' + img + '<div><div class="line__name">' + esc(o.name) + '</div><div class="line__meta" style="margin-bottom:0">' + o.tags.map(function (t) { return '<span class="vtag">' + esc(t) + "</span>"; }).join("") + '<span class="vtag">x' + o.qty + '</span></div></div><div class="line__price"><span class="price">' + money(o.price * o.qty) + "</span></div></div>";
      }).join("");
      $("[data-summary-count]").textContent = "(" + cartCount() + ")";
    }
    // ONE owner of the money: the admin's checkout quote (coupons, the zone's fee, free delivery,
    // offers). Until it answers, the summary shows the catalogue subtotal and nothing else.
    var quote = null, quoteSeq = 0, quoteTimer = null;
    // What the quote and the order both price: the cart's lines (extras, money or points), gift
    // cards bought, bundles, the gifts picked, the gift-card codes and the wallet paying, and a gift's
    // wrap and card (docs/api/checkout-quote.md)
    function basket(withMessages) {
      var b = { lines: [] };
      Store.cart().forEach(function (l) {
        var x = LIVE.quoteLine(l); if (!x) return;
        if (x.payWith && !LIVE.signedIn()) delete x.payWith;
        var m = withMessages && /(?:^| · )Message: (.*)$/.exec(l.v || "");
        if (m) x.cakeMessage = m[1];
        b.lines.push(x);
      });
      Store.giftCards().forEach(function (g) {
        b.lines.push({ quantity: 1, giftCard: { designId: g.designId, amount: g.amount, recipientName: g.recipientName, recipientEmail: g.recipientEmail || null, recipientPhone: g.recipientPhone || null, message: g.message || null } });
      });
      var bs = Store.bundles();
      if (bs.length) b.bundles = bs.map(function (x) { return { bundleId: x.bundleId, quantity: x.qty, picks: x.picks.map(function (k) { return { itemId: k.itemId, quantity: k.quantity }; }) }; });
      var cs = Store.cakes();
      if (cs.length) b.cakes = cs.map(function (c) { return { design: c.design, quantity: c.qty }; });
      var bds = Store.builds();
      if (bds.length) b.builds = bds.map(function (x) { return { design: x.design, quantity: x.qty }; });
      if (Object.keys(state.giftPicks).length) b.giftPicks = state.giftPicks;
      // One way to pay (checkout-orders.md): the wallet or a gift card only when it is the method chosen
      var pay = selected("payment");
      if (pay === "gift-card" && state.cards.length) b.giftCardCodes = state.cards.slice();
      if (state.useWallet && LIVE.signedIn() && !(LIVE.isPreview && LIVE.isPreview())) b.wallet = true;
      if (giftPriced()) b.gift = { wrap: state.giftWrap, cardId: state.giftCard };
      return b;
    }
    function deliveryOf() {
      if (selected("shiptype") === "pickup") return state.branchId ? { type: "pickup", branchId: state.branchId } : null;
      return delivLoc ? { type: "delivery", lat: delivLoc.lat, lng: delivLoc.lng } : null;
    }
    // PREVIEW ONLY: a sample price for a preview shopper, so nothing it does is checked against the
    // dashboard (stock, zones, branches) and the purchase always goes through
    function previewOn() { return !!(LIVE.isPreview && LIVE.isPreview()); }
    function localQuote() {
      var sub = cartSubtotal(), fee = selected("shiptype") === "pickup" || !delivLoc ? 0 : sub >= 1500 ? 0 : 60, total = sub + fee;
      var use = state.useWallet ? Math.min(Store.wallet(), total) : 0;
      return { subtotal: sub, shippingFee: fee, shippingSaved: fee ? 0 : 60, discount: 0, total: total, wallet: use, due: total - use, points: cartPoints(), giftCards: [], lines: [], gifts: [], preview: true };
    }
    function requestQuote(then) {
      clearTimeout(quoteTimer);
      quoteTimer = setTimeout(function () {
        var d = deliveryOf(), seq = ++quoteSeq, bk = basket(false);
        var empty = !bk.lines.length && !bk.bundles && !bk.cakes && !bk.builds;
        if (previewOn() && !empty && !d) { quote = localQuote(); state.quoteError = null; paintSummary(); if (then) then(quote); return; }
        if (!d || empty) { quote = null; paintSummary(); if (then) then(null); return; }
        var body = Object.assign({ channel: "web", delivery: d }, bk);
        if (state.promo) body.couponCode = state.promo;
        $("[data-summary-total]").classList.add("is-busy");
        LIVE.api("POST", "checkout/quote", body).then(function (r) {
          if (seq !== quoteSeq) return;
          quote = r.data; state.quoteError = null;
          // A preview shopper has no account on the server: its sample wallet comes off the total here
          if (LIVE.isPreview && LIVE.isPreview()) { var base = quote.due != null ? quote.due : quote.total, use = state.useWallet ? Math.min(Store.wallet(), base) : 0; quote.wallet = use; quote.due = base - use; }
          cakeTimes(madeToOrder(quote)); paintSummary(); if (then) then(quote);
        }, function (e) {
          if (seq !== quoteSeq) return;
          if (previewOn()) { quote = localQuote(); state.quoteError = null; paintSummary(); if (then) then(quote); return; }
          if (state.useWallet && !then) { state.useWallet = false; var wt = $("[data-wallet-toggle]"); if (wt) wt.checked = false; toast(e.message, "error"); requestQuote(); return; }
          quote = null; state.quoteError = whyOf(e.message); paintSummary(); if (then) then(null, e);
        });
      }, then ? 0 : 250);
    }
    function syncSummary() { paintSummary(); requestQuote(); checkStock(); }
    // What the branch serving this order has switched off (shared/torta-slots.js): the lines say so
    // before the order is refused for them. When the read fails, the quote and the order still refuse.
    var stockFor = null;
    function checkStock() {
      var d = deliveryOf(), key = d ? JSON.stringify(d) : null;
      if (!d || key === stockFor || previewOn()) return;
      stockFor = key;
      TortaSlots.check(d.type === "pickup" ? { branchId: d.branchId } : d).then(renderLines, renderLines);
    }
    // ---- Custom cakes: made only at the branches that make them, and only with the lead time's notice ----
    // ---- and boxes built (builders.md §5): the same rules, with each builder's own branches and notice ----
    var CAKE_WHY = { Product_is_not_available_in_the_selected_branch: "This branch doesn’t make custom cakes. Choose another branch.", Custom_cake_lead_time: "A custom cake needs more notice. Pick a later time." };
    var BUILD_WHY = {
      Product_is_not_available_in_the_selected_branch: "This branch doesn’t make your box. Choose another branch.", build_lead_time: "Your box needs more notice. Pick a later time.",
      builder_off: "One of the boxes in your cart can’t be ordered right now. Remove it to carry on.", builder_unknown: "One of the boxes in your cart can’t be ordered right now. Remove it to carry on.",
      build_quantity_invalid: "That’s too many boxes for one order."
    };
    function whyOf(code) {
      if (code === "Product_is_not_available_in_the_selected_branch" && hasCake() && hasBuild()) return "This branch can’t make everything in your cart. Choose another branch.";
      if (hasBuild() && BUILD_WHY[code] && !(hasCake() && CAKE_WHY[code])) return BUILD_WHY[code];
      if (CAKE_WHY[code]) return CAKE_WHY[code];
      // a build the builder no longer takes as it is (a kind gone, a size changed)
      if (hasBuild() && /^(size_required|portions_required|item_unknown|portion_not_step|kind_repeated|not_full|over_full|ribbon_required)$/.test(code)) return "One of your boxes has changed since you built it. Remove it and build it again.";
      return code;
    }
    var cakeBranches = null;
    function hasCake() { return Store.cakes().length > 0; }
    function hasBuild() { return Store.builds().length > 0; }
    function madeToOrder(q) {
      // The later of the cake's notice and the boxes' notice is the order's
      var c = q.customCake, b = q.builds;
      if (!c || !c.earliestAt) return b && b.earliestAt ? b : null;
      if (!b || !b.earliestAt) return c;
      return new Date(b.earliestAt) > new Date(c.earliestAt) ? b : c;
    }
    // The quote's earliest moment a cake may be collected or delivered; a pickup is collected at the
    // first whole hour from 10:00 to 20:00 after it (with half an hour's margin for placing the order)
    function cakePickupAt() {
      if (!state.cakeEarliest) return null;
      var t = new Date(state.cakeEarliest.getTime() + 30 * 60e3);
      if (t.getMinutes() || t.getSeconds()) { t.setHours(t.getHours() + 1, 0, 0, 0); }
      if (t.getHours() < 10) t.setHours(10, 0, 0, 0);
      if (t.getHours() > 20) { t.setDate(t.getDate() + 1); t.setHours(10, 0, 0, 0); }
      return t;
    }
    function whenText(t) { var loc = TortaI18n.lang === "ar" ? "ar-EG" : "en-US"; return t.toLocaleDateString(loc, { weekday: "short", month: "short", day: "numeric" }) + " · " + t.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" }); }
    function cakeTimes(cc) {
      var was = state.cakeEarliest ? state.cakeEarliest.getTime() : 0;
      state.cakeEarliest = cc && cc.earliestAt ? new Date(cc.earliestAt) : null;
      state.cakeLead = cc ? cc.leadTimeHours : null;
      var asap = $('[data-optgroup="date"] [data-opt="asap"]');
      if (asap) {
        asap.classList.toggle("is-disabled", !!state.cakeEarliest);
        if (state.cakeEarliest) { setMeta("asap", hasCake() ? "Not for custom cakes" : "Not for made-to-order boxes", true); if (selected("date") === "asap") select("date", "later"); }
        else setMeta("asap", "Today", false);
      }
      if (selected("shiptype") === "pickup" && state.storeName && !state.pickupSlotsOn) setMeta("pickup", state.cakeEarliest ? state.storeName + " · " + whenText(cakePickupAt()) : state.storeName + " branch");
      if ((state.cakeEarliest ? state.cakeEarliest.getTime() : 0) !== was && typeof renderSlots === "function") {
        // a slot chosen before the cake's notice was known may now be too soon
        if (state.slot && state.cakeEarliest && new Date(state.slot.start) < state.cakeEarliest) { state.slot = null; setMeta("later", "Pick a date & time", true); }
        if (state.pickupAt && state.cakeEarliest && new Date(state.pickupAt) < state.cakeEarliest) { state.pickupAt = null; setMeta("pickup", storeLabel() + " · Pick a pickup time", true); }
        renderSlots();
      }
    }
    function paintSummary() {
      var sub = quote ? quote.subtotal : cartSubtotal();
      var delivery = quote ? quote.shippingFee : 0;
      var discount = quote ? quote.discount : 0;
      var walletBal = Store.wallet();
      var walletUsed = quote ? quote.wallet || 0 : 0;
      var total = quote ? quote.total : sub;
      $("[data-summary-total]").classList.remove("is-busy");
      if (delivLoc) delivLoc.fee = quote && selected("shiptype") !== "pickup" ? quote.shippingFee : null;
      $("[data-summary-sub]").textContent = money(sub);
      $("[data-summary-delivery]").innerHTML = selected("shiptype") === "pickup" ? '<b class="text-success">Free</b>' : !delivLoc ? '<span class="muted">Pin your location</span>' : !quote ? '<span class="muted">' + (state.quoteError ? esc(state.quoteError) : "Working it out…") + "</span>" : delivery ? money(delivery) : '<b class="text-success">Free</b>';
      $("[data-summary-discount-row]").hidden = !discount;
      if (state.promo && typeof paintBadge === "function" && quote) paintBadge(discount);
      $("[data-summary-discount]").textContent = "− " + money(discount);
      var gq = quote && quote.gift;
      $("[data-summary-wrap-row]").hidden = !(gq && gq.wrap);
      $("[data-summary-wrap]").textContent = gq && gq.wrap ? money(gq.wrapFee) : "";
      $("[data-summary-card-row]").hidden = !(gq && gq.card);
      $("[data-summary-card]").textContent = gq && gq.card ? money(gq.card.price) : "";
      $("[data-summary-total]").textContent = money(total);
      // Points spent (never part of the total), gift-card and wallet payments and what is left to pay
      var pts = quote ? quote.points : cartPoints(), cards = quote ? quote.giftCards || [] : [], due = quote ? quote.due : total;
      $("[data-summary-points-row]").hidden = !pts;
      $("[data-summary-points]").textContent = pts.toLocaleString("en-US") + " pts";
      // Drawn as rows of the totals themselves, after the grand total, so they take its row layout
      var cb = $("[data-summary-cards]");
      $$("[data-pay-row]").forEach(function (r) { r.remove(); });
      cb.insertAdjacentHTML("beforebegin", (cards.map(function (c) { return '<div><span>Gift card ' + esc(c.code) + '</span><span class="neg">− ' + money(c.amount) + "</span></div>"; }).join("") +
        (walletUsed ? '<div><span>Wallet</span><span class="neg">− ' + money(walletUsed) + "</span></div>" : "") +
        (cards.length || walletUsed ? '<div class="grand"><span>Left to pay</span><span>' + money(due) + "</span></div>" : "")).replace(/<div/g, "<div data-pay-row"));
      paintGifts();
      $$("[data-earn-points]").forEach(function (el) { el.textContent = earnOn(total).toLocaleString(); });
      var meter = $("[data-co-meter]"); if (meter) meter.innerHTML = selected("shiptype") === "pickup" ? "" : shipMeterHTML(sub, !!(quote && quote.shippingFee === 0 && quote.shippingSaved > 0));
      $$("[data-wallet-balance]").forEach(function (el) { el.textContent = money(walletBal); });
      paintWalletRow(walletBal, total);
      state.totals = { sub: sub, delivery: delivery, discount: discount, walletUsed: walletUsed, total: total, priced: !!quote, points: pts, giftCards: cards, due: due,
        gifts: quote ? quote.lines.filter(function (l) { return l.giftId; }).map(function (l) { return { name: giftName(l), qty: l.quantity }; }) : [] };
      if ($("[data-cta-label]")) syncCta();
    }

    // ---- Gifts the order earns: shown as lines; a pick-your-gift lets the shopper choose ----
    // The quote names a gift in both languages (names); the admin's English stands in for a missing Arabic
    function giftName(x) { return LIVE.txt(x.names) || x.name || ""; }
    function paintGifts() {
      var box = $("[data-summary-gifts]"); if (!box) return;
      var gl = quote ? quote.lines.filter(function (l) { return l.giftId; }) : [], picks = quote ? (quote.gifts || []).filter(function (g) { return g.choices && g.choices.length; }) : [];
      // A gift product the branch cannot give says why; free delivery on a pickup needs no note
      var off = quote ? (quote.gifts || []).filter(function (g) { return !g.given && g.reason && g.kind !== "free_shipping"; }) : [];
      box.hidden = !gl.length && !picks.length && !off.length;
      // One card per gift offer: a head (gift icon, "Your free gift", the offer's name, Free) and the gift
      // itself as photo tiles; an offer that lets the shopper choose makes the tiles selectable
      function gProd(id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].apiId === id) return PRODUCTS[i]; return null; }
      function gTile(name, id, qty, input, chosen) {
        var pr = gProd(id), img = pr && pr.img;
        return '<label class="gtile' + (chosen ? " is-on" : "") + (input ? "" : " is-static") + '">' + (input || "") +
          '<span class="gtile__img">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : icon("gift", "i-24")) + '</span>' +
          '<span class="gtile__name">' + esc(name) + (qty > 1 ? " × " + qty : "") + '</span>' +
          (pr && pr.price ? '<s class="gtile__was">' + money(pr.price * (qty || 1)) + '</s>' : "") +
          (input ? '<span class="gtile__tick" aria-hidden="true">' + icon("check", "") + '</span>' : "") + "</label>";
      }
      function gHead(sub, hint) {
        return '<div class="gcard__head"><span class="gcard__icon">' + icon("gift", "i-20") + '</span><span class="gcard__txt"><b><span>Your free gift</span></b>' +
          (sub ? "<small>" + esc(sub) + "</small>" : "") + '</span><span class="gcard__free">' + (hint || "<span>Free</span>") + "</span></div>";
      }
      var pickIds = picks.map(function (g) { return String(g.id); });
      var loose = gl.filter(function (l) { return pickIds.indexOf(String(l.giftId)) < 0; });
      box.innerHTML = (loose.length ? '<div class="gcard">' + gHead("", "") + '<div class="gcard__tiles">' + loose.map(function (l) {
        return gTile(giftName(l), l.productId, l.quantity, "", true);
      }).join("") + "</div></div>" : "") + picks.map(function (g) {
        var n = g.pickCount || 1, mine = state.giftPicks[g.id];
        return '<fieldset class="gcard" data-pick-n="' + n + '"><legend class="sr-only">' + esc(giftName(g)) + "</legend>" +
          gHead(giftName(g), n > 1 ? "<span>Choose " + n + "</span>" : "<span>Choose one</span>") + '<div class="gcard__tiles">' + g.choices.map(function (c, k) {
          var id = c.productId != null ? c.productId : c.id, chosen = mine ? mine.indexOf(id) > -1 : k < n;
          var inp = '<input class="sr-only" type="' + (n > 1 ? "checkbox" : "radio") + '" name="gp-' + g.id + '" data-gift-pick="' + g.id + '" value="' + id + '"' + (chosen ? " checked" : "") + ">";
          return gTile(giftName(c) || ("Product " + id), id, 1, inp, chosen);
        }).join("") + "</div></fieldset>";
      }).join("") + off.map(function (g) { return '<p class="muted co-gift-off">' + esc(giftName(g)) + ": " + esc(g.reason) + "</p>"; }).join("");
    }
    $("[data-summary-gifts]").addEventListener("change", function (e) {
      var r = e.target.closest("[data-gift-pick]"); if (!r) return;
      var fs = r.closest("[data-pick-n]"), n = +fs.dataset.pickN, ids = $$("[data-gift-pick]:checked", fs).map(function (x) { return +x.value; });
      if (ids.length > n) { r.checked = false; toast("Pick up to " + n, "error"); return; }
      state.giftPicks[r.dataset.giftPick] = ids;
      requestQuote();
    });
    // ---- The wallet and a gift card: ways to pay of their own, each only for an order it covers in full ----
    // (checkout-orders.md § Payment and status). Each row shows while its method and feature are on.
    var payCodes = window.TortaData.PAYMENTS ? window.TortaData.PAYMENTS.map(function (m) { return m.code; }) : null;
    function payOn(code) { return !payCodes || payCodes.indexOf(code) > -1; }
    // The wallet is not a way to pay of its own: a switch in the summary takes its balance off the
    // total, and cash or a card pays the rest. The rider collects a whole order, so cash cannot pay
    // what the wallet leaves (checkout-orders.md): with the wallet on and something left, it is a card.
    var wUse = $("[data-wallet-use]"), wTog = $("[data-wallet-toggle]");
    if (wUse) {
      // SAMPLE DATA: always shown; someone who logged out is asked to log in to use it
      wUse.hidden = false;
      wTog.addEventListener("change", function () {
        if (!LIVE.signedIn()) { wTog.checked = false; openAuth("login"); return; }
        state.useWallet = wTog.checked; wUse.classList.toggle("is-on", wTog.checked); syncSummary(); });
    }
    function paintWalletRow() {
      var cod = $('[data-optgroup="payment"] [data-opt="cod"]'); if (!cod || state.gift) return;
      var block = !!state.useWallet && !!quote && quote.due > 0;
      if (block) {
        cod.classList.add("is-disabled"); cod.dataset.why = "wallet"; setMeta("cod", "Not with wallet balance", true);
        if (selected("payment") === "cod") { var alt = $('[data-optgroup="payment"] .optrow:not(.is-disabled):not([hidden])'); select("payment", alt ? alt.dataset.opt : null); }
      } else if (cod.dataset.why === "wallet") {
        delete cod.dataset.why; cod.classList.remove("is-disabled"); setMeta("cod", "Pay when it arrives", false);
      }
      var none = state.useWallet && quote && quote.due === 0;
      $$('[data-optgroup="payment"]').forEach(function (g) { g.classList.toggle("is-covered", !!none); });
    }
    var gcBox = $("[data-gc-box]"), gcRow = $("[data-pay-gc]");
    if (gcRow && payOn("gift-card") && (window.TortaData.GIFT_CARDS || []).length) {
      gcRow.hidden = false;
      var gcIn = $("[data-gc-input]", gcBox), gcMsg = $("[data-gc-msg]", gcBox), gcBtn = $("[data-gc-apply]", gcBox), gcList = $("[data-gc-list]", gcBox);
      var paintCards = function () {
        gcList.innerHTML = state.cards.map(function (c, k) { return '<span class="vtag">' + esc(c) + ' <button type="button" class="link" data-gc-remove="' + k + '" aria-label="Remove ' + esc(c) + '">' + icon("close", "i-16") + "</button></span>"; }).join("");
        setMeta("gift-card", state.cards.length ? state.cards[0] : "", false);
      };
      var gcSay = function (text, ok) { gcMsg.hidden = !text; gcMsg.className = "promo__msg " + (ok ? "text-success" : "text-error"); gcMsg.textContent = text; };
      var applyCard = function () {
        var code = gcIn.value.trim().toUpperCase();
        gcSay("");
        if (!code) { gcSay("Enter the gift card’s code first."); return; }
        if (!deliveryOf()) { gcSay("Choose delivery or pickup first, so we can price the order."); return; }
        var was = state.cards; state.cards = [code]; gcBtn.disabled = true;
        requestQuote(function (q, err) {
          gcBtn.disabled = false;
          if (!q) { state.cards = was; gcSay(err ? err.message : "We couldn’t check that card."); requestQuote(); return; }
          var hit = (q.giftCards || []).filter(function (c) { return c.code.toUpperCase() === code; })[0];
          if (q.due > 0) {
            state.cards = was; requestQuote();
            gcSay("This card has " + money(hit ? hit.amount : 0) + ", not enough for this order (" + money(q.total) + "). Choose another way to pay.");
            return;
          }
          gcIn.value = ""; paintCards();
          gcSay("Your gift card covers this order.", true);
        });
      };
      gcBtn.addEventListener("click", applyCard);
      gcIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); applyCard(); } });
      gcList.addEventListener("click", function (e) { var b = e.target.closest("[data-gc-remove]"); if (!b) return; state.cards.splice(+b.dataset.gcRemove, 1); paintCards(); gcSay(""); syncSummary(); });
    }

    // ---- Option rows ----
    function selected(group) { var r = $('[data-optgroup="' + group + '"] .optrow.is-selected'); return r ? r.dataset.opt : null; }
    function select(group, key) {
      $$('[data-optgroup="' + group + '"] .optrow').forEach(function (r) {
        var on = r.dataset.opt === key;
        r.classList.toggle("is-selected", on);
        var radio = r.querySelector("input[type=radio]");
        if (radio) radio.checked = on;
      });
      form.dispatchEvent(new CustomEvent("opt:change", { detail: { group: group, key: key } }));
    }
    function setMeta(key, text, prompt) {
      var m = $('[data-opt-meta="' + key + '"]');
      if (!m) return;
      m.textContent = text;
      m.classList.toggle("optrow__meta--prompt", !!prompt);
    }
    form.addEventListener("click", function (e) {
      var row = e.target.closest(".optrow");
      if (!row || row.classList.contains("is-disabled")) return;
      var group = row.closest("[data-optgroup]").dataset.optgroup;
      if (row.tagName === "LABEL") e.preventDefault();
      select(group, row.dataset.opt);
      if (row.dataset.opens) { var k = row.dataset.opens; setTimeout(function () { openOverlay(k); }, 30); }
    });
    // The links beside the section titles switch delivery <-> pickup and now <-> scheduled; the chosen
    // option's own row stays on screen (store picked, slot picked), the other one hides
    form.addEventListener("click", function (e) {
      var l = e.target.closest("[data-ship-to], [data-date-to]"); if (!l) return;
      e.preventDefault();
      var g = l.dataset.shipTo ? "shiptype" : "date", k = l.dataset.shipTo || l.dataset.dateTo, row = $('[data-optgroup="' + g + '"] [data-opt="' + k + '"]');
      if (!row) return;
      if (row.classList.contains("is-disabled")) { var mm = $('[data-opt-meta="' + k + '"]'); toast(mm ? mm.textContent : "Not available", "error"); return; }
      // Pickup and a scheduled time only take over once confirmed in their popup: closing it without a
      // branch or a slot leaves delivery / instant as they were
      if (row.dataset.opens && !(k === "pickup" && state.branchId) && !(k === "later" && state.slot)) { openOverlay(row.dataset.opens); return; }
      row.click();
    });
    form.addEventListener("opt:change", function (e) {
      var g = e.detail.group, k = e.detail.key;
      if (g === "shiptype") form.classList.toggle("is-pickup", k === "pickup");
      if (g === "date") form.classList.toggle("is-later", k === "later");
      if (g === "shiptype") {
        $("[data-address-block]").hidden = k === "pickup";
        $$("[data-address-block] [data-req]").forEach(function (i) { i.required = k !== "pickup"; });
        syncSummary();
      }
      if (g === "payment") {
        if (gcBox) gcBox.hidden = k !== "gift-card";
        syncSummary();
      }
      if (g === "shiptype" || g === "date") syncSummary();
    });

    // ---- Delivery location: set on the map. The pin decides the area and the fee ----
    var blk = $("[data-address-block]"), locCard = $("[data-loc-card]", blk), delivLoc = null;
    function setDelivLoc(loc) {
      delivLoc = loc; paintLocCard(locCard, loc); mirrorAddress(); syncSummary();
      state.districtId = null;
      // a window belongs to the branch that serves the pin: a new pin asks again
      if (state.slot) { state.slot = null; setMeta("later", "Pick a date & time", true); }
      if (loc) LIVE.placesFor(loc).then(function (id) { if (delivLoc === loc) state.districtId = id; });
    }
    bindLocCard(locCard, function () { return delivLoc; }, function (loc) {
      setDelivLoc(loc);
      var st = $('[name="street"]', blk); if (st) st.value = loc.street || "";
      var b = $('[name="building"]', blk); if (b && !b.value) setTimeout(function () { b.focus(); }, 80);
    });
    function mirrorAddress() { setMeta("deliver", delivLoc ? delivLoc.district + ", " + delivLoc.area : "Set your location on the map", !delivLoc); }
    // Saved address chips
    var chips = $("[data-saved-addresses]");
    chips.innerHTML = Store.addresses().map(function (a, i) {
      var line1 = [a.street, a.building && "Bldg " + a.building, a.floor && "Floor " + a.floor, a.apt && "Apt " + a.apt].filter(Boolean).join(", ");
      var z = locFromSaved(a);
      return '<button type="button" class="addr-opt' + (a.def ? " is-active" : "") + '" data-addr="' + i + '"><span class="addr-opt__icon">' + icon(a.type === "office" || a.label === "Work" ? "briefcase" : "homeSolid", "i-18") + '</span>' +
        '<span class="addr-opt__body"><span class="addr-opt__title">' + esc(a.label) + (a.def ? '<span class="addr-opt__def">Default</span>' : "") + '</span>' +
        '<span class="addr-opt__line">' + esc(line1) + '</span><span class="addr-opt__line">' + esc([a.district, a.area, a.city].filter(Boolean).join(", ")) + (z ? "" : " · outside delivery") + '</span></span><span class="addr-opt__radio"></span></button>';
    }).join("") + '<button type="button" class="addr-opt addr-opt--new" data-addr="new"><span class="addr-opt__icon">' + icon("plus", "i-18") + '</span><span class="addr-opt__body"><span class="addr-opt__title">Add new address</span></span></button>';
    function fillAddress(a, isNew) {
      $('[name="street"]', blk).value = isNew ? "" : a.street || "";
      $('[name="building"]', blk).value = isNew ? "" : a.building || "";
      $('[name="floor"]', blk).value = isNew ? "" : a.floor || "";
      $('[name="apt"]', blk).value = isNew ? "" : a.apt || "";
      setDelivLoc(isNew ? mapLocation() : locFromSaved(a));
      if (isNew && delivLoc && delivLoc.street) $('[name="street"]', blk).value = delivLoc.street;
    }
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-addr]");
      if (!b) return;
      $$("[data-addr]", chips).forEach(function (x) { x.classList.toggle("is-active", x === b); });
      var isNew = b.dataset.addr === "new", lbl = $("[data-addr-label]");
      $("[data-addr-form]").hidden = !isNew;
      if (isNew) { $("input", lbl).value = ""; }
      state.addressId = isNew ? null : Store.addresses()[+b.dataset.addr].id;
      fillAddress(isNew ? {} : Store.addresses()[+b.dataset.addr], isNew);
    });
    var def = Store.addresses().filter(function (a) { return a.def; })[0];
    if (def) { state.addressId = def.id; fillAddress(def); }
    else { $("[data-addr-form]").hidden = false; var nb = $('[data-addr="new"]', chips); if (nb) nb.classList.add("is-active"); fillAddress({}, true); }

    // ---- Store picker ----
    var sp = $('[data-modal="storepicker"]'), spCity = $("[data-sp-city]", sp), spArea = $("[data-sp-area]", sp), spList = $("[data-sp-list]", sp), spConfirm = $("[data-sp-confirm]", sp), pickedStore = null;
    // Pickup is only possible at our own branches: retailers are left out of the picker
    var PICK_TREE = {};
    Object.keys(STORE_TREE).forEach(function (c) { Object.keys(STORE_TREE[c]).forEach(function (a) {
      var own = STORE_TREE[c][a].filter(function (s) { return s.type !== "retailer" && s.pickup !== false && (!cakeBranches || cakeBranches.indexOf(s.id) > -1); });
      if (own.length) { PICK_TREE[c] = PICK_TREE[c] || {}; PICK_TREE[c][a] = own; }
    }); });
    spCity.innerHTML = Object.keys(PICK_TREE).map(function (c) { return "<option>" + c + "</option>"; }).join("");
    function spAreas() { spArea.innerHTML = Object.keys(PICK_TREE[spCity.value]).map(function (a) { return "<option>" + a + "</option>"; }).join(""); spStores(); }
    function spStores() {
      var list = PICK_TREE[spCity.value][spArea.value] || [];
      pickedStore = null;
      spConfirm.disabled = true;
      spList.innerHTML = list.length ? list.map(function (s, i) {
        return '<button type="button" class="store-item" data-sp-store="' + i + '"><span class="optrow__icon">' + icon("store") + "</span><span><b>" + esc(s.name) + "</b><small>" + esc(s.addr) + (s.hours ? "<br>" + esc(s.hours) : "") + '</small></span><span class="pill pill--success">Open</span></button>';
      }).join("") : '<div class="empty" style="padding:28px"><p class="muted">No stores in this area yet.</p></div>';
    }
    spCity.addEventListener("change", spAreas);
    spArea.addEventListener("change", spStores);
    spList.addEventListener("click", function (e) {
      var b = e.target.closest("[data-sp-store]");
      if (!b) return;
      $$("[data-sp-store]", spList).forEach(function (x) { x.classList.toggle("is-selected", x === b); });
      pickedStore = PICK_TREE[spCity.value][spArea.value][+b.dataset.spStore];
      spConfirm.disabled = false;
    });
    spConfirm.addEventListener("click", function () { if (!pickedStore) return; setMeta("pickup", pickedStore.name.replace("Branch Name — ", "") + " branch"); state.storeName = pickedStore.name; state.branchId = pickedStore.id; closeOverlay(); if (selected("shiptype") !== "pickup") select("shiptype", "pickup"); syncSummary(); pickupTimes(); });
    function spFill() {
      var cities = Object.keys(PICK_TREE);
      spCity.innerHTML = cities.map(function (c) { return "<option>" + c + "</option>"; }).join("");
      if (cities.length) spAreas(); else { spArea.innerHTML = ""; spList.innerHTML = '<div class="empty" style="padding:28px"><p class="muted">' + (hasBuild() ? "No branch makes everything in your cart for pickup. Choose delivery." : "No branch makes custom cakes for pickup. Choose delivery.") + '</p></div>'; }
    }
    if (hasCake() || hasBuild()) {
      // The branches that make cakes (custom-cake.md §3) and every box in the basket (builders.md §2); the picker offers only those
      var keys = [];
      Store.builds().forEach(function (x) { if (keys.indexOf(x.design.builder) < 0) keys.push(x.design.builder); });
      Promise.all((hasCake() ? [LIVE.api("GET", "public/custom-cake/branches")] : []).concat(keys.map(function (k) {
        return LIVE.api("GET", "public/builders/" + encodeURIComponent(k)).then(function (r) { return { data: (r.data && r.data.branches) || [] }; });
      }))).then(function (all) {
        cakeBranches = null;
        all.forEach(function (r) {
          var ids = (r.data || []).map(function (b) { return b.id; });
          cakeBranches = cakeBranches ? cakeBranches.filter(function (id) { return ids.indexOf(id) > -1; }) : ids;
        });
        cakeBranches = cakeBranches || [];
        Object.keys(PICK_TREE).forEach(function (c) { Object.keys(PICK_TREE[c]).forEach(function (a) {
          PICK_TREE[c][a] = PICK_TREE[c][a].filter(function (s) { return cakeBranches.indexOf(s.id) > -1; });
          if (!PICK_TREE[c][a].length) delete PICK_TREE[c][a];
        }); if (!Object.keys(PICK_TREE[c]).length) delete PICK_TREE[c]; });
        if (state.branchId && cakeBranches.indexOf(state.branchId) < 0) { state.branchId = null; state.storeName = null; setMeta("pickup", "Choose store", true); }
        spFill();
      }, function () { /* the quote refuses a branch that makes no cakes, and says so */ });
    }
    spAreas();

    // ---- Schedule picker: the admin's own times (shared/torta-slots.js) ----
    // A delivery window for the pin, or a pickup time at a branch that takes pickups at set times.
    // The order is checked against the same list, so a time offered here is a time it accepts.
    var sch = $('[data-modal="schedule"]'), strip = $("[data-days]", sch), slotsEl = $("[data-slots]", sch), schConfirm = $("[data-sch-confirm]", sch);
    var shown = null, pickDay = 0, pickSlot = null, schFor = null, schLoad = null;
    function storeLabel() { return state.storeName.replace("Branch Name — ", ""); }
    function fetchSchedule(pick) {
      var key = pick ? (state.branchId ? "p" + state.branchId : null) : (delivLoc ? "d" + delivLoc.lat + "," + delivLoc.lng : null);
      if (!key) return Promise.reject(new Error(pick ? "Choose the branch you’ll collect from" : "Set your delivery location on the map"));
      if (key !== schFor) {
        schFor = key;
        schLoad = (pick ? TortaSlots.pickup(state.branchId) : TortaSlots.delivery(delivLoc)).catch(function (e) { if (schFor === key) schFor = null; throw e; });
      }
      return schLoad;
    }
    function noteCard(text) { return '<div class="note-card" style="grid-column:1/-1">' + icon("clock", "i-18") + "<p>" + esc(text) + "</p></div>"; }
    function loadSchedule() {
      var pick = selected("shiptype") === "pickup", title = pick ? "Schedule pickup" : "Schedule delivery";
      $(".modal__head h3", sch).textContent = title; sch.setAttribute("aria-label", title);
      shown = null; pickSlot = null; schConfirm.disabled = true; strip.innerHTML = "";
      slotsEl.innerHTML = '<div class="empty" style="grid-column:1/-1"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span></div>';
      fetchSchedule(pick).then(function (s) {
        shown = s; pickDay = 0;
        // the strip opens on the first day with a time left (no day full of nothing first)
        for (var i = 0; i < s.days.length; i++) { if (s.days[i].slots.length) { pickDay = i; break; } }
        strip.innerHTML = s.days.map(function (d, i) { return TortaSlots.chip(d, i, pickDay); }).join("");
        renderSlots(); arrows();
        var on = $(".day-chip.is-selected", strip); if (on) on.scrollIntoView({ block: "nearest", inline: "nearest" });
      }, function (e) { slotsEl.innerHTML = noteCard(e.message); });
    }
    function renderSlots() {
      pickSlot = null; schConfirm.disabled = true;
      if (!shown) return;
      var day = shown.days[pickDay], why = TortaSlots.why(day);
      slotsEl.innerHTML = (why ? noteCard(why) : "") + day.slots.map(function (s, i) {
        var soon = state.cakeEarliest && new Date(s.start) < state.cakeEarliest;
        return '<button type="button" class="slot' + (soon ? " is-full" : "") + '" data-slot="' + i + '"' + (soon ? " disabled" : "") + ">" + TortaSlots.label(s, shown.timeZone) + (soon ? "<small>" + (hasCake() ? " · Too soon for a custom cake" : " · Too soon for a made-to-order box") + "</small>" : "") + "</button>";
      }).join("");
    }
    strip.addEventListener("click", function (e) {
      var b = e.target.closest("[data-day]"); if (!b) return;
      pickDay = +b.dataset.day;
      $$("[data-day]", strip).forEach(function (x) { x.classList.toggle("is-selected", x === b); });
      renderSlots();
    });
    slotsEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-slot]"); if (!b || b.disabled) return;
      pickSlot = shown.days[pickDay].slots[+b.dataset.slot];
      $$("[data-slot]", slotsEl).forEach(function (x) { x.classList.toggle("is-selected", x === b); });
      schConfirm.disabled = false;
    });
    schConfirm.addEventListener("click", function () {
      if (!pickSlot) return;
      var text = TortaSlots.when(shown.days[pickDay], pickSlot, shown.timeZone);
      if (selected("shiptype") === "pickup") { state.pickupAt = pickSlot.start; setMeta("pickup", storeLabel() + " · " + text); }
      else { state.slot = { start: pickSlot.start, end: pickSlot.end }; setMeta("later", text); if (selected("date") !== "later") select("date", "later"); }
      closeOverlay();
    });
    // A branch that takes pickups at set times asks for one; one that does not keeps "ready in 30 minutes"
    function pickupTimes() {
      state.pickupAt = null; state.pickupSlotsOn = false;
      var id = state.branchId; if (!id) return;
      fetchSchedule(true).then(function (s) {
        if (state.branchId !== id || !s.slotsOn) return;
        state.pickupSlotsOn = true;
        setMeta("pickup", storeLabel() + " · Pick a pickup time", true);
        openOverlay("schedule");
      }, function (e) { toast(e.message, "error"); });
    }
    var prev = $("[data-days-prev]", sch), next = $("[data-days-next]", sch);
    function arrows() { prev.disabled = strip.scrollLeft <= 2; next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2; }
    prev.addEventListener("click", function () { strip.scrollBy({ left: -strip.clientWidth }); });
    next.addEventListener("click", function () { strip.scrollBy({ left: strip.clientWidth }); });
    strip.addEventListener("scroll", arrows);
    sch.addEventListener("overlay:open", function () { loadSchedule(); setTimeout(arrows, 30); });
    renderSlots();

    // ---- Gift order rules ----
    var savedPickupMeta = null, savedPickupPrompt = true;
    $("[data-gift-toggle]").addEventListener("change", function (e) {
      state.gift = e.target.checked;
      var fields = $("[data-gift-fields]");
      fields.hidden = !state.gift;
      if (state.gift) fields.classList.add("reveal");
      $$("[data-gift-fields] input").forEach(function (i) { i.required = state.gift; });
      var pickup = $('[data-optgroup="shiptype"] [data-opt="pickup"]'), cod = $('[data-optgroup="payment"] [data-opt="cod"]');
      var pm = $('[data-opt-meta="pickup"]');
      if (state.gift) {
        savedPickupMeta = pm.textContent; savedPickupPrompt = pm.classList.contains("optrow__meta--prompt");
        pickup.classList.add("is-disabled"); setMeta("pickup", "Not available for gift orders", true);
        cod.classList.add("is-disabled"); setMeta("cod", "Not available for gift orders", true);
        if (selected("shiptype") === "pickup") select("shiptype", "deliver");
        if (selected("payment") === "cod") { var alt = $('[data-optgroup="payment"] .optrow:not(.is-disabled):not([hidden])'); select("payment", alt ? alt.dataset.opt : null); }
      } else {
        if (on_("pickup")) { pickup.classList.remove("is-disabled"); setMeta("pickup", savedPickupMeta || "Choose store", savedPickupPrompt); }
        if (on_("cod")) { cod.classList.remove("is-disabled"); setMeta("cod", "Pay when it arrives", false); if (!selected("payment")) select("payment", "cod"); }
      }
      if (gx) gx.hidden = !state.gift || !gifting;
      syncSummary();
    });

    // ---- Gift wrap and greeting cards: the Gifting plugin's, priced by the quote (gift-orders.md) ----
    var gx = $("[data-gift-extras]"), gifting = null;
    function paintGreetingCards() { $("[data-gift-cards]").innerHTML = TortaLoyalty.cardsHTML(gifting, state.giftCard, money, icon); }
    // The quote is sent the gift only once it can price it: a store that asks for a card has one picked
    function giftPriced() { return state.gift && !!gifting && (state.giftWrap || state.giftCard != null) && (gifting.cardRule !== "required" || state.giftCard != null); }
    if (gx) TortaLoyalty.gifting().then(function (g) {
      if (!g.enabled) return;
      gifting = g;
      $("[data-gift-wrap-fee]").textContent = g.wrapFee ? money(g.wrapFee) : "Free";
      $("[data-gift-cards-field]").hidden = !g.cards.length;
      $("[data-gift-card-optional]").hidden = g.cardRule === "required";
      paintGreetingCards();
      gx.hidden = !state.gift;
    });
    if (gx) {
      $("[data-gift-wrap]").addEventListener("change", function (e) { state.giftWrap = e.target.checked; syncSummary(); });
      $("[data-gift-cards]").addEventListener("click", function (e) {
        var b = e.target.closest("[data-gift-card]"); if (!b || b.disabled) return;
        state.giftCard = b.dataset.giftCard ? +b.dataset.giftCard : null; paintGreetingCards(); syncSummary();
      });
    }

    // ---- Promo ----
    var promo = $("[data-promo]"), pInput = $("[data-promo-input]", promo), pMsg = $("[data-promo-msg]", promo), pBtn = $("[data-promo-apply]", promo);
    var pOpen = $("[data-promo-open]", promo), pBox = $("[data-promo-box]", promo), pLabel = $("[data-promo-badge]", promo), pEnd = $("[data-promo-end]", promo);
    var pHead = $("[data-promo-head]", promo), pClose = $("[data-promo-close]", promo);
    if (pClose) pClose.addEventListener("click", function () { pBox.hidden = true; pMsg.hidden = true; paintBadge(); pOpen.focus(); });
    function paintBadge(saved) {
      var on = !!state.promo;
      promo.classList.toggle("is-applied", on);
      pLabel.textContent = on ? state.promo + " · − " + money(saved || 0) : "Have a promo code?";
      // closed: a small solid button; open: the labelled field with Apply and a close X; applied: the green chip
      pEnd.innerHTML = on ? icon("close", "i-16") : ""; pEnd.hidden = !on;
      pOpen.hidden = !on && !pBox.hidden;
      if (pHead) pHead.hidden = on || pBox.hidden;
      pOpen.setAttribute("aria-label", on ? "Remove promo code " + state.promo : "Add a promo code");
      pOpen.setAttribute("aria-expanded", String(!pBox.hidden));
    }
    pOpen.addEventListener("click", function () {
      if (state.promo) { applyPromo(); return; }
      pBox.hidden = !pBox.hidden; if (pBox.hidden) pMsg.hidden = true; paintBadge();
      if (!pBox.hidden) setTimeout(function () { pInput.focus(); }, 30);
    });
    function applyPromo() {
      if (state.promo) { state.promo = null; pInput.disabled = false; pInput.value = ""; pBtn.textContent = "Apply"; pMsg.hidden = true; pBox.hidden = true; paintBadge(); syncSummary(); return; }
      var code = pInput.value.trim().toUpperCase();
      var refuse = function (msg) {
        state.promo = null;
        promo.classList.remove("shake"); void promo.offsetWidth; promo.classList.add("shake");
        pMsg.hidden = false; pMsg.className = "promo__msg text-error"; pMsg.innerHTML = msg;
      };
      if (!code) return refuse("Enter a promo code first.");
      if (!deliveryOf()) return refuse(selected("shiptype") === "pickup" ? "Choose the branch you’ll collect from first." : "Pin your delivery location first, so we can price the order.");
      state.promo = code;
      pBtn.disabled = true;
      requestQuote(function (q, err) {
        pBtn.disabled = false;
        var c = q && q.coupon;
        if (!q) return refuse(esc(err ? err.message : "We couldn’t check that code."));
        if (!c) return refuse("“" + esc(code) + "” isn’t a valid code.");
        if (!c.met || !c.applied) { var why = c.reason || "This code doesn’t apply to this order."; refuse(esc(why)); requestQuote(); return; }
        pInput.value = ""; pBox.hidden = true; paintBadge(q.discount);
        pMsg.hidden = false; pMsg.className = "promo__msg text-success"; pMsg.textContent = "Code applied — you save " + money(q.discount) + ".";
        var r = pOpen.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top);
      });
    }
    // Phones: tapping the promo box opens a bottom sheet with the field, instead of typing inline in the summary
    var promoDirect = false;
    promo.addEventListener("click", function (e) {
      if (promoDirect || !isPhone() || state.promo) return;
      e.preventDefault(); e.stopImmediatePropagation(); pInput.blur();
      openSheet("Promo code", '<p class="muted sheet-lead">Enter your code and we’ll take it off your total.</p>' +
        '<div class="promo__box sheet-field">' + icon("tag", "i-20") + '<input class="input" placeholder="e.g. ' + (Object.keys(PROMO_CODES)[0] || "TORTA10") + '" data-ps-input autocapitalize="characters" autocomplete="off" autocorrect="off" aria-label="Promo code"></div>' +
        '<p class="promo__msg text-error" data-ps-msg hidden></p>' +
        '<button type="button" class="btn btn--primary btn--lg btn--block" data-ps-apply>Apply code</button>', function (body) {
        var inp = $("[data-ps-input]", body), msg = $("[data-ps-msg]", body);
        var go = function () {
          pInput.value = inp.value; promoDirect = true; pBtn.click(); promoDirect = false;
          if (state.promo) { closeOverlay(); toast(pMsg.textContent); }
          else { msg.hidden = false; msg.innerHTML = pMsg.innerHTML; var bx = $(".sheet-field", body); bx.classList.remove("shake"); void bx.offsetWidth; bx.classList.add("shake"); }
        };
        $("[data-ps-apply]", body).addEventListener("click", go);
        inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); go(); } });
        setTimeout(function () { inp.focus(); }, 260);
      });
    }, true);
    pBtn.addEventListener("click", applyPromo);
    pInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); applyPromo(); } });

    // ---- Order note ----
    var note = $("[data-order-note]"), noteText = "";
    function paintNote() {
      note.innerHTML = noteText ? '<div class="note-card">' + icon("note", "i-18") + "<p>" + esc(noteText) + '</p><button type="button" class="link" style="font-size:13px" data-note-edit>Edit</button><button type="button" class="icon-btn" style="width:28px;height:28px" data-note-remove aria-label="Remove note">' + icon("close", "i-16") + "</button></div>"
        : '<button type="button" class="link row" style="gap:6px;font-size:14px" data-note-add>' + icon("plus", "i-16") + "Add an order note</button>";
    }
    // Phones: the note is written in a bottom sheet
    note.addEventListener("click", function (e) {
      if (!isPhone() || !(e.target.closest("[data-note-add]") || e.target.closest("[data-note-edit]"))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      openSheet("Order note", '<p class="muted sheet-lead">Anything we should know about this order?</p>' +
        '<textarea class="textarea sheet-textarea" rows="4" maxlength="250" placeholder="e.g. Ring the bell twice." data-ns-input>' + esc(noteText) + "</textarea>" +
        '<button type="button" class="btn btn--primary btn--lg btn--block" data-ns-save>Save note</button>', function (body) {
        var ta = $("[data-ns-input]", body);
        $("[data-ns-save]", body).addEventListener("click", function () { noteText = ta.value.trim(); paintNote(); closeOverlay(); });
        setTimeout(function () { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 260);
      });
    }, true);
    note.addEventListener("click", function (e) {
      if (e.target.closest("[data-note-add]") || e.target.closest("[data-note-edit]")) {
        note.innerHTML = '<textarea class="textarea" maxlength="250" placeholder="Anything we should know? e.g. Ring the bell twice." data-note-input>' + esc(noteText) + '</textarea><div class="row" style="margin-top:8px;justify-content:flex-end"><button type="button" class="btn btn--secondary btn--sm" data-note-cancel>Cancel</button><button type="button" class="btn btn--ink btn--sm" data-note-save>Save note</button></div>';
        $("[data-note-input]", note).focus();
      } else if (e.target.closest("[data-note-save]")) { noteText = $("[data-note-input]", note).value.trim(); paintNote(); }
      else if (e.target.closest("[data-note-cancel]")) paintNote();
      else if (e.target.closest("[data-note-remove]")) { noteText = ""; paintNote(); }
    });
    paintNote();

    // ---- One page: the CTA depends on the payment method ----
    // Card (with something left to pay) → "Continue to payment" → payment.html
    // Cash on delivery / bank transfer / the wallet or a gift card → "Place order" right here
    function needsCardPage() { return selected("payment") === "card" && (!state.totals || state.totals.due > 0); }
    // Nothing left to pay with: no payment method switched on (or COD off for a gift) and the wallet doesn't cover it
    function noWayToPay() { return !selected("payment") && (!state.totals || state.totals.due > 0); }
    function syncCta() {
      var card = needsCardPage(), stuck = noWayToPay();
      $("[data-cta-label]").textContent = card ? "Continue to payment" : stuck ? "No payment method available" : "Place order";
      $("[data-pay-hint]").hidden = !card;
      $("[data-checkout-submit]").disabled = stuck;
      var none = $("[data-pay-none]");
      if (none) {
        none.hidden = selected("payment") !== null;
        none.innerHTML = icon("alert", "i-18") + "<span>" + (stuck
          ? (state.gift && on_("cod") ? "Gift orders must be prepaid, and card payments are switched off for this store. " : "No payment method is switched on for this store. ") + (on_("wallet") ? "Use your wallet balance to pay, or turn on cash on delivery or card in the dashboard." : "Turn on cash on delivery or card in the dashboard.")
          : "Your wallet covers the whole order.") + "</span>";
      }
    }
    function validate() {
      if (selected("shiptype") === "pickup" && !state.branchId) { toast("Choose the branch you’ll collect from", "error"); return false; }
      if (selected("shiptype") !== "pickup" && delivLoc && !state.addressId && !state.districtId) { toast("We don’t deliver to that pin yet — move it or choose pickup", "error"); return false; }
      if (selected("shiptype") !== "pickup" && !delivLoc) {
        toast("Set your delivery location on the map", "error");
        if (locCard && !locCard.closest("[hidden]")) { locCard.classList.add("is-error"); locCard.scrollIntoView({ block: "center", behavior: "smooth" }); }
        return false;
      }
      var fields = $$("input, select, textarea", form);
      for (var i = 0; i < fields.length; i++) {
        if (fields[i].closest("[hidden]") || fields[i].closest("[data-promo]")) continue;
        if (!fields[i].checkValidity()) { fields[i].scrollIntoView({ block: "center", behavior: "smooth" }); fields[i].reportValidity(); fields[i].focus({ preventScroll: true }); return false; }
      }
      if (selected("shiptype") === "pickup" && !state.storeName) { toast("Choose a store for pickup", "error"); openOverlay("storepicker"); return false; }
      if (selected("shiptype") === "pickup" && state.pickupSlotsOn && !state.pickupAt) { toast("Pick a pickup time", "error"); openOverlay("schedule"); return false; }
      if (cartLines().some(offAtBranch)) { toast("Something in your cart isn’t available at this branch. Remove it or choose another branch.", "error"); return false; }
      if (selected("shiptype") !== "pickup" && selected("date") === "later" && $('[data-opt-meta="later"]').classList.contains("optrow__meta--prompt")) { toast("Pick a delivery date & time", "error"); openOverlay("schedule"); return false; }
      if (cartLines().some(function (l) { return l.p.soldOut; })) { toast("Something in your cart just sold out — remove it to continue", "error"); return false; }
      if ((hasCake() || hasBuild()) && selected("shiptype") !== "pickup" && state.cakeEarliest && (selected("date") !== "later" || !state.slot || new Date(state.slot.start) < state.cakeEarliest)) {
        toast(hasCake() ? "A custom cake needs " + (state.cakeLead || 48) + " hours’ notice. Pick a later delivery time." : "Your box needs " + (state.cakeLead || 24) + " hours’ notice. Pick a later delivery time.", "error");
        if (on_("schedule")) { select("date", "later"); openOverlay("schedule"); }
        return false;
      }
      if (noWayToPay()) { toast("Choose a way to pay", "error"); return false; }
      // The rider collects the whole order, so cash cannot pay what a gift card or the wallet leaves (checkout-orders.md)
      // The wallet and a gift card pay only an order they cover in full (checkout-orders.md)
      if (selected("payment") === "gift-card" && !state.cards.length) { toast("Enter your gift card’s code", "error"); gcIn.focus(); return false; }
      if ((selected("payment") === "gift-card" || selected("payment") === "wallet") && state.totals && state.totals.due > 0) { toast(selected("payment") === "wallet" ? "Your wallet balance doesn’t cover this order. Choose another way to pay." : "Your gift card doesn’t cover this order. Choose another way to pay.", "error"); return false; }
      if (state.gift && gifting && gifting.cardRule === "required" && gifting.cards.length && state.giftCard == null) { toast("Pick a greeting card for your gift", "error"); return false; }
      return true;
    }

    // ---- Submit ----
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) return;
      var t = state.totals, ship = selected("shiptype"), pay = selected("payment");
      if (!t || !t.priced) { toast(state.quoteError || "We’re still pricing your order — try again in a moment", "error"); requestQuote(); return; }
      var order = {
        body: orderBody(ship, pay), totals: t, method: pay, gift: state.gift, promo: state.promo,
        ship: ship === "pickup" ? "Pickup — " + $('[data-opt-meta="pickup"]').textContent : "Delivery — " + $('[data-opt-meta="deliver"]').textContent,
        when: ship === "pickup" ? (state.pickupAt ? whenText(new Date(state.pickupAt)) : (hasCake() || hasBuild()) && cakePickupAt() ? whenText(cakePickupAt()) : "Ready in 30 minutes") : selected("date") === "asap" ? "Instant delivery" : $('[data-opt-meta="later"]').textContent,
        lines: Store.cart(), bundles: Store.bundles(), cakes: Store.cakes(), builds: Store.builds(), giftcards: Store.giftCards(), email: $('[name="email"]') ? $('[name="email"]').value : USER.email
      };
      var btn = $("[data-checkout-submit]");
      btn.disabled = true;
      if (needsCardPage()) {
        Store.setPendingOrder(order);
        $("[data-cta-label]").textContent = "Opening secure payment…";
        setTimeout(function () { location.href = "payment.html"; }, 350);
        return;
      }
      $("[data-cta-label]").textContent = "Placing order…";
      placeOrder(order).catch(function (err) {
        btn.disabled = false; syncCta();
        // The time picked has gone since (a holiday set, the window filled): say so, and show the times as they are now
        var time = /^(?:pickupAt|deliverySlot): (.)(.*)$/.exec(err.message);
        if (time) { schFor = null; toast(time[1].toUpperCase() + time[2], "error"); openOverlay("schedule"); return; }
        toast(err.message, "error");
      });
    });
    // What the admin is sent: lines (with the cake message), who, where, when, how they pay
    function orderBody(ship, pay) {
      var el = form.elements, val = function (n) { return el[n] ? String(el[n].value || "").trim() : ""; };
      var body = {
        channel: "web", paymentMethod: state.useWallet && state.totals && state.totals.due === 0 ? "wallet" : pay, deliveryType: ship === "pickup" ? "pickup" : "delivery"
      };
      Object.assign(body, basket(true));
      if (state.promo) body.couponCode = state.promo;
      if (noteText) body.note = noteText;
      if (!LIVE.signedIn()) {
        // one Full name field; split into first and last only for the API
        var nm = (val("full") || [val("first"), val("last")].join(" ")).trim().split(/\s+/);
        body.guest = { name: nm[0] || "", lastName: nm.slice(1).join(" ") || undefined, phone: "0" + val("phone").replace(/\D/g, "").replace(/^0/, ""), email: val("email") };
      }
      if (ship === "pickup") {
        body.branchId = state.branchId;
        body.pickupAt = state.pickupAt || ((hasCake() || hasBuild()) && cakePickupAt() ? cakePickupAt() : new Date(Date.now() + 60 * 60e3)).toISOString();
      } else {
        var saved = state.addressId && LIVE.signedIn() ? state.addressId : null;
        if (saved) body.addressId = saved;
        else body.address = { districtId: state.districtId, street: val("street") || delivLoc.street || delivLoc.district, buildingNumber: val("building") || undefined, floor: val("floor") || undefined, apartmentNumber: val("apt") || undefined, lat: delivLoc.lat, lng: delivLoc.lng };
        if (selected("date") !== "asap" && state.slot) body.deliverySlot = state.slot;
      }
      if (state.gift) {
        body.gift = { recipient: { name: val("recipient"), phone: "0" + val("recipient_phone").replace(/\D/g, "").replace(/^0/, "") }, message: val("gift_message") || undefined, wrap: state.giftWrap, cardId: state.giftCard };
      }
      return body;
    }

    renderLines();
    on("cart", function () { renderLines(); syncSummary(); });
    // Dashboard: options that are switched off can't be chosen (they're hidden by data-feat and marked
    // disabled here so no fallback ever lands on them); the page reloads when one of them changes.
    $$('[data-optgroup] .optrow[data-feat]').forEach(function (r) { if (!on_(r.dataset.feat)) r.classList.add("is-disabled"); });
    if (!on_("giftOrder")) { state.gift = false; }
    select("shiptype", "deliver"); select("date", "asap");
    var firstPay = $('[data-optgroup="payment"] .optrow:not(.is-disabled):not([hidden])');
    select("payment", firstPay ? firstPay.dataset.opt : null);

    syncSummary();
    syncCta();
  };

  // Places the order in the admin (checkout for cash, the card page after its form): the answer
  // is the admin's order, kept for the thank-you page; the basket empties and starts afresh.
  var PAY_LABELS = { cod: "Cash on delivery", card: "Credit / debit card", instapay: "Mobile wallet", wallet: "Wallet", "gift-card": "Gift card" };
  // A gift's wrap and card, as rows of a total they are part of (the order's `gift`, gift-orders.md)
  function giftFeesHTML(g) {
    return (g && g.wrap ? "<div><span>Gift wrap</span><span>" + money(g.wrapFee) + "</span></div>" : "") +
      (g && g.card ? "<div><span>Greeting card</span><span>" + money(g.card.price) + "</span></div>" : "");
  }
  // PREVIEW ONLY: a preview shopper (no account on the server) completes the purchase in this
  // browser session: the order shows in My orders, the wallet pays what it covered, points are added
  function placePreviewOrder(o) {
    var t = o.totals, n = String(10500 + Math.floor(Math.random() * 450));
    var placed = {
      id: n, apiId: n, date: today(), status: "Placed", step: 0, cancelled: false, placedAt: Date.now(), pointsEarned: earnOn(t.total) || 0,
      items: (o.lines || []).map(function (l) {
        var pr = byId(l.id) || {}, unit = pr.price || 0;
        return [l.id, l.qty, l.v || "", { name: pr.name || "", image: pr.img || "", unitPrice: unit, total: unit * l.qty, build: null, x: (l.x || []).map(function (e) { return e && (e.n || e.name) || String(e); }) }];
      }),
      payment: t.walletUsed && !t.due ? "Wallet" : (o.method === "card" && o.cardLast4 ? "Card •••• " + o.cardLast4 + " · paid" : PAY_LABELS[o.method] || o.method),
      ship: o.ship, when: o.when,
      totals: { sub: t.sub, delivery: t.delivery, discount: t.discount, walletUsed: t.walletUsed || 0, gift: null, total: t.total, points: t.points || 0, giftCards: t.giftCards || [], gifts: t.gifts || [], due: t.due != null ? t.due : t.total }
    };
    placed.lines = o.lines; placed.bundles = o.bundles || []; placed.cakes = o.cakes || []; placed.builds = o.builds || []; placed.giftcards = o.giftcards || []; placed.email = o.email;
    return LIVE.previewOrder(JSON.parse(JSON.stringify(placed))).then(function () {
      Store.setLastOrder(placed);
      Store.setPendingOrder(null);
      persist("cart", []); persist("bundles", []); persist("cakes", []); persist("builds", []); persist("giftcards", []);
      setTimeout(function () { location.href = "thank-you.html"; }, 500);
    });
  }
  function placeOrder(o) {
    if (LIVE.isPreview && LIVE.isPreview()) return placePreviewOrder(o);
    return LIVE.api("POST", "checkout/orders", o.body).then(function (r) {
      var placed = LIVE.orderView(r.data);
      placed.lines = o.lines; placed.bundles = o.bundles || []; placed.cakes = o.cakes || []; placed.builds = o.builds || []; placed.giftcards = o.giftcards || []; placed.email = o.email; placed.when = o.when; placed.placedAt = Date.now();
      placed.totals.points = o.totals.points || 0; placed.totals.giftCards = o.totals.giftCards || []; placed.totals.gifts = o.totals.gifts || [];
      placed.totals.due = (o.totals.giftCards && o.totals.giftCards.length) || placed.totals.walletUsed ? o.totals.due : placed.totals.total;
      if (o.method === "card" && o.cardLast4) placed.payment = "Card •••• " + o.cardLast4 + (r.data.paymentStatus === "paid" ? " · paid" : "");
      else placed.payment = PAY_LABELS[o.method] || placed.payment;
      Store.setLastOrder(placed);
      Store.setPendingOrder(null);
      var closing = LIVE.converted(r.data.id);
      LIVE.newCartRef();
      persist("cart", []); persist("bundles", []); persist("cakes", []); persist("builds", []); persist("giftcards", []);
      return Promise.all([closing, LIVE.attribute(r.data.id)]).then(function () { location.href = "thank-you.html"; });
    });
  }

  Pages.payment = function () {
    var o = Store.pendingOrder();
    if (!o || !((o.lines || []).length || (o.bundles || []).length || (o.cakes || []).length || (o.builds || []).length || (o.giftcards || []).length)) { location.replace("checkout.html"); return; }
    var t = o.totals;
    // A simulated hosted payment page (MPGS-style): no gateway, nothing is charged, and the card
    // number never leaves this page. The admin records the order as paid by card with a demo note.
    var payNow = t.due != null ? t.due : t.total;
    $("[data-pay-label]").textContent = "Pay " + money(payNow);
    $("[data-gw-amount]").textContent = money(payNow);
    // The admin numbers the order when it is placed, after this page
    $("[data-gw-order]").textContent = "Numbered when paid";
    $("[data-gw-merchant]").textContent = CONFIG.brand;
    $("[data-gw-logo]").innerHTML = CONFIG.logo ? '<img src="' + CONFIG.logo + '" alt="">' : esc(CONFIG.brand[0]);
    document.title = "Secure payment — " + CONFIG.brand;

    var num = $("[data-cc-number]"), name = $("[data-cc-name]"), exp = $("[data-cc-exp]"), cvc = $("[data-cc-cvc]");
    function brandOf(d) { return /^4/.test(d) ? "VISA" : /^(5[1-5]|2[2-7])/.test(d) ? "MASTERCARD" : /^3[47]/.test(d) ? "AMEX" : "CARD"; }
    num.addEventListener("input", function () {
      var d = num.value.replace(/\D/g, "").slice(0, 16);
      num.value = d.replace(/(.{4})/g, "$1 ").trim();
            $("[data-pc-brand]").textContent = brandOf(d);
      num.setCustomValidity(d.length === 16 ? "" : "Enter the 16-digit card number");
    });
        exp.addEventListener("input", function (e) {
      var d = exp.value.replace(/\D/g, "").slice(0, 4);
      if (d.length === 1 && +d > 1) d = "0" + d;
      exp.value = d.length > 2 || (d.length === 2 && e.inputType !== "deleteContentBackward") ? d.slice(0, 2) + "/" + d.slice(2) : d;
      var m = +d.slice(0, 2), y = 2000 + +d.slice(2), now = new Date();
      var ok = d.length === 4 && m >= 1 && m <= 12 && (y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth() + 1));
      exp.setCustomValidity(ok ? "" : "Enter a valid future date (MM/YY)");
    });
    cvc.addEventListener("input", function () { cvc.value = cvc.value.replace(/\D/g, "").slice(0, 4); cvc.setCustomValidity(cvc.value.length >= 3 ? "" : "Enter the 3 or 4 digits on the back"); });
    [num, exp, cvc].forEach(function (i) { i.dispatchEvent(new Event("input")); });

    $("[data-gw-fill]").addEventListener("click", function () {
      num.value = "5123450000000008"; name.value = "Test Card"; exp.value = "1239"; cvc.value = "100";
      [num, name, exp, cvc].forEach(function (i) { i.dispatchEvent(new Event("input")); });
    });
    var payForm = $("[data-pay-form]");
    payForm.addEventListener("submit", function (e) {
      e.preventDefault();
      // Dummy gateway: any input (or none) goes through
      var btn = $("[data-pay-submit]");
      btn.disabled = true; $("[data-pay-label]").textContent = "Processing payment…";
      o.cardLast4 = (num.value.replace(/\D/g, "") || "0008").slice(-4).padStart(4, "0");
      // fake 3-D Secure round trip, then back to the store's success page
      var veil = $("[data-gw-3ds]"), step = $("[data-gw-step]");
      veil.hidden = false;
      setTimeout(function () { step.textContent = "Verifying with 3-D Secure…"; }, 900);
      setTimeout(function () { step.textContent = "Placing your order with " + CONFIG.brand + "…"; }, 1600);
      // The prototype simulates the card (no gateway): the admin marks the order paid by card
      setTimeout(function () {
        placeOrder(o).catch(function (err) {
          veil.hidden = true; veil.classList.remove("is-ok"); btn.disabled = false;
          $("[data-pay-label]").textContent = "Pay " + money(payNow);
          toast(err.message, "error");
        });
      }, 1900);
    });
  };

  // Thank-you receipt: the order summary feeds out of a printer slot in steps, lines inking in as they pass
  function printReceipt(o) {
    var feed = $("[data-receipt]");
    if (!feed) return;
    var d = o && o.placedAt ? new Date(o.placedAt) : new Date();
    $$("[data-receipt-brand]").forEach(function (el) { el.textContent = CONFIG.brand; });
    $("[data-receipt-time]").textContent = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) + " · " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    // Standard shows the order as a plain card: no printing (Premium keeps the receipt feed)
    feed.classList.add("is-printed"); return;
    $$(".receipt > *", feed).forEach(function (k, i) { k.style.setProperty("--ri", i); });
    var paper = $(".receipt", feed);
    paper.addEventListener("animationend", function (e) {
      if (e.target !== paper || e.animationName !== "receiptPrint") return;
      feed.classList.toggle("is-printing", false); feed.classList.add("is-printed");
    });
    feed.classList.add("is-printing");
  }

  Pages.thankyou = function () {
    var o = Store.lastOrder();
    if (!o) { location.replace("my-account-orders.html"); return; }
    if (o.when === "As soon" + " as possible") o.when = "Instant delivery"; // orders saved before the rename
    $$("[data-ty-id]").forEach(function (el) { el.textContent = "#" + o.id; });
    $("[data-ty-email]").textContent = o.email || USER.email;
    $("[data-ty-grid]").innerHTML = "<div><small>Shipping</small><b>" + esc(o.ship) + "</b></div><div><small>When</small><b>" + esc(o.when) + "</b></div><div><small>Payment</small><b>" + esc(o.payment) + "</b></div>";
    var lines = o.lines.map(function (l) { var p = byId(l.id); return p ? { p: p, qty: l.qty, v: l.v, x: l.x || [], pts: l.pts ? LIVE.pointsOf(p, l.v) : 0, price: lineMoney(p, l) } : null; }).filter(Boolean);
    $("[data-ty-lines]").innerHTML = lines.map(function (l) {
      return '<div class="line" data-line-id="' + l.p.id + '" style="grid-template-columns:56px 1fr auto">' + ph(false, { ar: "1 / 1" }) + '<div><div class="line__name">' + esc(l.p.name) + '</div><div class="line__meta" style="margin:4px 0 0">' + vTagsHTML(l.p, l.v) + extrasTagsHTML(l.x) + (l.pts ? '<span class="vtag vtag--pts">' + (l.pts * l.qty).toLocaleString("en-US") + " points</span>" : "") + '<span class="vtag">x' + l.qty + '</span><span class="vtag vtag--each">' + money(l.price) + ' each</span></div></div><span class="price">' + money(l.price * l.qty) + "</span></div>";
    }).join("") + (o.bundles || []).map(function (b) {
      return '<div class="line" style="grid-template-columns:56px 1fr auto"><div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon("box", "i-24") + '</div><div><div class="line__name">' + esc(b.name) + '</div><div class="line__meta" style="margin:4px 0 0">' + b.picks.map(function (k) { return '<span class="vtag">' + k.quantity + " × " + esc(k.name) + "</span>"; }).join("") + '<span class="vtag">x' + b.qty + '</span></div></div><span class="price">' + money(b.price * b.qty) + "</span></div>";
    }).join("") + (o.cakes || []).map(function (c) {
      return '<div class="line" style="grid-template-columns:56px 1fr auto"><div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + (c.img ? '<img class="is-loaded" src="' + esc(c.img) + '" alt="">' : icon("star", "i-24")) + '</div><div><div class="line__name">Custom cake</div><div class="line__meta" style="margin:4px 0 0">' + (c.tags || []).map(function (t) { return '<span class="vtag">' + esc(t) + "</span>"; }).join("") + '<span class="vtag">x' + c.qty + '</span></div></div><span class="price">' + money(c.price * c.qty) + "</span></div>";
    }).join("") + (o.builds || []).map(function (c) {
      return '<div class="line" style="grid-template-columns:56px 1fr auto"><div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + (c.img ? '<img class="is-loaded" src="' + esc(c.img) + '" alt="">' : icon("box", "i-24")) + '</div><div><div class="line__name">' + esc(c.name) + '</div><div class="line__meta" style="margin:4px 0 0">' + (c.tags || []).map(function (t) { return '<span class="vtag">' + esc(t) + "</span>"; }).join("") + '<span class="vtag">x' + c.qty + '</span></div></div><span class="price">' + money(c.price * c.qty) + "</span></div>";
    }).join("") + (o.giftcards || []).map(function (g) {
      return '<div class="line" style="grid-template-columns:56px 1fr auto"><div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon("gift", "i-24") + '</div><div><div class="line__name">' + esc(g.name) + ' gift card</div><div class="line__meta" style="margin:4px 0 0"><span class="vtag">For ' + esc(g.recipientName) + '</span></div></div><span class="price">' + money(g.amount) + "</span></div>";
    }).join("") + ((o.totals && o.totals.gifts) || []).map(function (g) {
      return '<div class="line" style="grid-template-columns:56px 1fr auto"><div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon("gift", "i-24") + '</div><div><div class="line__name">' + esc(g.name) + '</div><div class="line__meta" style="margin:4px 0 0"><span class="vtag">x' + g.qty + '</span></div></div><span class="pill pill--success">Gift</span></div>';
    }).join("");
    var t = o.totals;
    $("[data-ty-totals]").innerHTML = "<div><span>Subtotal</span><span>" + money(t.sub) + "</span></div><div><span>Delivery</span><span>" + (t.delivery ? money(t.delivery) : "Free") + "</span></div>" +
      (t.discount ? '<div><span>Discount</span><span class="neg">− ' + money(t.discount) + "</span></div>" : "") +
      giftFeesHTML(t.gift) +
      (t.points ? "<div><span>Paid with points</span><span>" + t.points.toLocaleString("en-US") + " pts</span></div>" : "") +
      '<div class="grand"><span>' + (o.raw && o.raw.paymentStatus === "paid" ? "Total paid" : "Total to pay") + '</span><span>' + money(t.total) + "</span></div>" +
      (t.giftCards || []).map(function (c) { return "<div><span>Gift card " + esc(c.code) + '</span><span class="neg">− ' + money(c.amount) + "</span></div>"; }).join("") +
      (t.walletUsed ? '<div><span>Wallet</span><span class="neg">− ' + money(t.walletUsed) + "</span></div>" : "") +
      ((t.giftCards && t.giftCards.length) || t.walletUsed ? '<div class="grand"><span>Left to pay</span><span>' + money(t.due) + "</span></div>" : "");
    $("[data-ty-points]").textContent = earnOn(t.total - t.delivery);
    var tyPts = $("[data-ty-points]").closest("[data-feat]"); if (tyPts && !LIVE.signedIn()) tyPts.hidden = true;
    printReceipt(o);
    // The purchase event for the store's pixels (Performance Marketing → Tracking)
    LIVE.purchase({ id: o.id, value: t.total, items: lines.map(function (l) { return { id: l.p.sku || l.p.id, name: l.p.name, quantity: l.qty, price: l.price }; }) });
    fillShelves();
  };

  /* ---------- AUTH ---------- */
  // Mobile sign-in (every OrderBase shop): name + mobile to join, mobile to log in, and a
  // 6-digit WhatsApp code to verify the number. Email and birthday come later, from My account.
  //   POST shop/auth/otp/send   { phone, countryCode, purpose: "login" | "register", name?, lastName? }
  //   POST shop/auth/otp/verify { phone, countryCode, code, purpose, name?, lastName? } → { data: { token, customer } }
  // Until the shop answers those (404), the flow runs as a preview on this browser only.
  function phoneFlow(form, onDone) {
    var intent = form.dataset.intent, el = form.elements, preview = false, sent = null, timer;
    var stepPhone = $('[data-otp-step="phone"]', form), stepCode = $('[data-otp-step="code"]', form);
    var boxes = $$(".otp6__box", form), wrap = $("[data-otp-boxes]", form), resend = $("[data-otp-resend]", form);
    function errOf(step) { return $("[data-auth-error]", step); }
    function fail(step, msg) { var e = errOf(step); e.textContent = msg; e.hidden = false; var b = $("[data-auth-submit]", step); b.disabled = false; b.textContent = b.dataset.label; }
    $$("[data-auth-submit]", form).forEach(function (b) { b.dataset.label = b.textContent; });
    // 010 1234 5678, 10 1234 5678, 0020 10…: the number as the shop keeps it (with its 0 for Egypt)
    function number() {
      var cc = el.cc.value, d = String(el.phone.value || "").replace(/\D/g, "").replace(new RegExp("^(00)?" + cc.slice(1) + "(?=\\d{8})"), "");
      if (cc === "+20") { d = d.replace(/^0(?=1\d{9}$)/, ""); return /^1\d{9}$/.test(d) ? { cc: cc, local: "0" + d, shown: cc + " " + d.slice(0, 2) + " " + d.slice(2, 6) + " " + d.slice(6) } : null; }
      d = d.replace(/^0+/, ""); return d.length >= 7 && d.length <= 12 ? { cc: cc, local: d, shown: cc + " " + d } : null;
    }
    function names() { var n = el["full-name"] ? el["full-name"].value.trim().replace(/\s+/g, " ") : ""; var i = n.indexOf(" "); return n ? { name: i < 0 ? n : n.slice(0, i), lastName: i < 0 ? undefined : n.slice(i + 1) } : {}; }
    function body(extra) { return Object.assign({ phone: sent.local, countryCode: sent.cc, purpose: intent }, intent === "register" ? names() : {}, extra || {}); }
    function countdown() {
      var t = 30;
      function tick() { resend.disabled = t > 0; resend.textContent = t > 0 ? TortaI18n.t("Resend code in") + " " + t + "s" : TortaI18n.t("Resend code"); if (t-- <= 0) clearInterval(timer); }
      clearInterval(timer); tick(); timer = setInterval(tick, 1000);
    }
    function send() {
      return LIVE.api("POST", "shop/auth/otp/send", body()).then(function () { preview = false; }, function (e) { if (e.status === 404) { preview = true; return; } throw e; });
    }
    function showCode() {
      stepPhone.hidden = true; stepCode.hidden = false; stepCode.classList.add("is-in");
      $("[data-otp-to]", form).textContent = sent.shown;
      $("[data-otp-preview]", form).hidden = !preview;
      boxes.forEach(function (b) { b.value = ""; b.classList.remove("is-filled"); }); wrap.classList.remove("is-ok", "is-error");
      errOf(stepCode).hidden = true;
      boxes[0].focus(); countdown();
    }
    function code() { return boxes.map(function (b) { return b.value; }).join(""); }
    boxes.forEach(function (b, i) {
      b.addEventListener("input", function () {
        var d = b.value.replace(/\D/g, "");
        if (d.length > 1) { d.split("").slice(0, 6 - i).forEach(function (c, j) { boxes[i + j].value = c; boxes[i + j].classList.add("is-filled"); }); }
        else b.value = d;
        b.classList.toggle("is-filled", !!b.value); wrap.classList.remove("is-error");
        var nx = boxes.filter(function (x) { return !x.value; })[0];
        if (nx && b.value) nx.focus();
        if (code().length === 6) form.requestSubmit();
      });
      b.addEventListener("keydown", function (e) { if (e.key === "Backspace" && !b.value && boxes[i - 1]) { boxes[i - 1].value = ""; boxes[i - 1].classList.remove("is-filled"); boxes[i - 1].focus(); } });
    });
    $("[data-otp-change]", form).addEventListener("click", function () { clearInterval(timer); stepCode.hidden = true; stepPhone.hidden = false; el.phone.focus(); });
    resend.addEventListener("click", function () { send().then(function () { toast(TortaI18n.t("A new code is on its way on WhatsApp")); countdown(); }, function (e) { toast(e.message, "error"); }); });
    el.phone.addEventListener("input", function () { el.phone.setCustomValidity(""); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var onPhone = !stepPhone.hidden, step = onPhone ? stepPhone : stepCode, btn = $("[data-auth-submit]", step);
      errOf(step).hidden = true;
      if (onPhone) {
        var n = number();
        el.phone.setCustomValidity(n ? "" : TortaI18n.t("Enter a mobile number, like 010 1234 5678"));
        if (!form.checkValidity()) { $$("input, select", stepPhone).filter(function (x) { return !x.checkValidity(); })[0].reportValidity(); return; }
        sent = n; btn.disabled = true; btn.textContent = TortaI18n.t("Sending…");
        send().then(function () { btn.disabled = false; btn.textContent = btn.dataset.label; showCode(); }, function (er) { fail(stepPhone, er.message); });
        return;
      }
      if (code().length < 6) { wrap.classList.add("is-error"); fail(stepCode, TortaI18n.t("Enter the 6-digit code from WhatsApp.")); return; }
      btn.disabled = true; btn.textContent = TortaI18n.t("Checking…");
      var go = preview ? LIVE.previewSignIn(sent.local, intent === "register" ? Object.assign({ name: "", lastName: "" }, names()) : null)
        : LIVE.api("POST", "shop/auth/otp/verify", body({ code: code() })).then(LIVE.signIn);
      go.then(function () { wrap.classList.add("is-ok"); clearInterval(timer); setTimeout(function () { onDone(); }, 350); },
        function (er) { wrap.classList.add("is-error"); fail(stepCode, er.message); });
    });
  }
  // Log in / Create account in a popup, from any page: links to login.html, register.html, or an
  // account page while signed out open it here, and a good code keeps the shopper where they were.
  function authFormHTML(intent) {
    var reg = intent === "register";
    var WA = '<svg class="otp-wa__logo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 14.95L2 22l5.2-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.88.9-3-.2-.31a8.2 8.2 0 1 1 6.88 3.76Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.79.97-.14.16-.29.18-.54.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.71-1.33.08-.16.04-.3-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.48a.92.92 0 0 0-.66.31 2.8 2.8 0 0 0-.87 2.08 4.85 4.85 0 0 0 1.02 2.58 11.1 11.1 0 0 0 4.25 3.75c1.58.68 2.2.74 2.99.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>';
    var cc = ["+20|🇪🇬", "+966|🇸🇦", "+971|🇦🇪", "+974|🇶🇦", "+44|🇬🇧", "+1|🇺🇸"].map(function (c) { c = c.split("|"); return '<option value="' + c[0] + '">' + c[1] + " " + c[0] + "</option>"; }).join("");
    var boxes = ""; for (var i = 0; i < 6; i++) boxes += '<input class="otp6__box" inputmode="numeric" maxlength="1" aria-label="Digit ' + (i + 1) + '"' + (i ? "" : ' autocomplete="one-time-code"') + ">";
    return '<form class="auth-pop" data-auth-form="phone" data-intent="' + intent + '" novalidate>' +
      '<h2 class="auth-pop__title" id="auth-pop-title">' + (reg ? "Create account" : "Log in") + "</h2>" +
      '<p class="auth-pop__lead">' + (reg ? "Your name and mobile number. That’s all it takes." : "Just your mobile number. No password needed.") + "</p>" +
      '<div class="otp-step" data-otp-step="phone">' +
        (reg ? '<label class="field"><span class="field__label">Full name</span><input class="input" name="full-name" autocomplete="name" required placeholder="e.g. Nour Hassan"></label>' : "") +
        '<label class="field"><span class="field__label">Mobile number</span><div class="otp-phone"><select class="otp-phone__select" aria-label="Country code" name="cc">' + cc + '</select><input type="tel" name="phone" inputmode="numeric" autocomplete="tel-national" placeholder="10 1234 5678" required aria-label="Mobile number"></div></label>' +
        '<p class="otp-wa">' + WA + "<span>We’ll verify this number with a code on WhatsApp.</span></p>" +
        (reg ? '<label class="check"><input type="checkbox" required data-otp-terms><span>I agree to the <a class="link" href="terms.html" target="_blank">Terms</a> and <a class="link" href="privacy.html" target="_blank">Privacy policy</a>.</span></label>' : "") +
        '<p class="otp-error" data-auth-error hidden></p>' +
        '<button type="submit" class="btn btn--primary btn--lg btn--block" data-auth-submit>Send code</button>' +
      "</div>" +
      '<div class="otp-step" data-otp-step="code" hidden>' +
        '<div class="otp-sent"><span class="otp-sent__icon otp-wa">' + WA + '</span><p>We sent a code on WhatsApp to <b data-otp-to></b>. <button type="button" class="link" data-otp-change>Change</button></p></div>' +
        '<div class="otp6" data-otp-boxes>' + boxes + "</div>" +
        '<p class="otp-hint" data-otp-preview hidden>Preview: WhatsApp codes aren’t connected to this shop yet, so any 6 digits will do.</p>' +
        '<p class="otp-error" data-auth-error hidden></p>' +
        '<button type="submit" class="btn btn--primary btn--lg btn--block" data-auth-submit>Verify and continue</button>' +
        '<p class="otp-row"><span class="otp-row__muted">Didn’t get it?</span><button type="button" class="link" data-otp-resend>Resend code</button></p>' +
      "</div>" +
      '<p class="otp-switch">' + (reg ? 'Already have an account? <a class="link" href="login.html" data-auth-swap="login">Log in</a>' : 'New here? <a class="link" href="register.html" data-auth-swap="register">Create an account</a>') + "</p>" +
      "</form>";
  }
  function openAuth(intent, next) {
    var m = $('[data-modal="auth"]');
    if (!m) {
      document.body.insertAdjacentHTML("beforeend", '<div class="modal modal--sm auth-modal" data-modal="auth" role="dialog" aria-modal="true" aria-labelledby="auth-pop-title"><button type="button" class="icon-btn auth-modal__x" data-close aria-label="Close">' + icon("close") + '</button><div class="modal__body" data-auth-body></div></div>');
      m = $('[data-modal="auth"]');
    }
    var body = $("[data-auth-body]", m);
    body.innerHTML = authFormHTML(intent);
    var form = $("form", body);
    $("[data-auth-swap]", form).addEventListener("click", function (e) { e.preventDefault(); openAuth(this.dataset.authSwap, next); });
    phoneFlow(form, function () {
      if (next) location.href = next; else location.reload();
    });
    openOverlay("auth");
    setTimeout(function () { var i = $('input[name="full-name"], input[name="phone"]', form); if (i) i.focus(); }, 80);
  }
  function initAuthPopup() {
    if (document.body.dataset.page === "auth") return;
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest("a[href]");
      if (!a || a.hasAttribute("data-sign-out") || a.target === "_blank") return;
      var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (x) { return; }
      if (u.origin !== location.origin) return;
      var file = u.pathname.split("/").pop(), intent, next = null;
      if (file === "login.html" || file === "register.html") {
        intent = file === "register.html" ? "register" : "login";
        var n = u.searchParams.get("next"); if (n && /^[\w.-]+\.html(\?[^#]*)?$/.test(n)) next = n;
      } else if (/^my-account/.test(file) && !LIVE.signedIn()) { intent = "login"; next = file + u.search; }
      else return;
      e.preventDefault();
      if (openEl && openEl.getAttribute("data-modal") !== "auth") closeOverlay();
      openAuth(intent, next);
    });
  }

  Pages.auth = function () {
    // Email and password (the admin's shopper accounts, docs/api/shopper-accounts.md)
    var next = function () { var n = param("next"); return n && /^[\w.-]+\.html(\?[^#]*)?$/.test(n) ? n : "my-account.html"; };
    var busy = function (btn, on, label) { if (!btn) return; btn.disabled = on; if (label) btn.textContent = label; };
    $$("[data-auth-form]").forEach(function (form) {
      if (form.dataset.authForm === "phone") return phoneFlow(form, function () { location.href = next(); });
      var kind = form.dataset.authForm, err = $("[data-auth-error]", form), btn = $("[data-auth-submit]", form), label = btn ? btn.textContent : "";
      var fail = function (msg) { err.textContent = msg; err.hidden = false; busy(btn, false, label); };
      if (kind === "reset" && !param("token")) fail("This page needs the link from your email. Ask for a new one below.");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        err.hidden = true;
        if (!form.checkValidity()) { form.reportValidity(); return; }
        var el = form.elements, v = function (n) { return el[n] ? String(el[n].value || "").trim() : ""; };
        busy(btn, true, "One moment…");
        var call;
        if (kind === "login") call = LIVE.api("POST", "shop/auth/login", { email: v("email"), password: el.password.value }).then(LIVE.signIn).then(function () { location.href = next(); });
        else if (kind === "register") {
          if (el["password-confirm"] && el["password-confirm"].value !== el.password.value) return fail("The two passwords don’t match.");
          var g = form.querySelector('[name="gender"]:checked');
          var mon = el["dob-month"] ? el["dob-month"].selectedIndex : 0;
          var dob = v("dob-year") && mon && v("dob-day") ? v("dob-year") + "-" + String(mon).padStart(2, "0") + "-" + String(v("dob-day")).padStart(2, "0") : undefined;
          call = LIVE.api("POST", "shop/auth/register", { name: v("first-name"), lastName: v("last-name") || undefined, email: v("email"), phone: v("phone").replace(/\D/g, "").replace(/^(?!0)/, "0"), password: el.password.value, birthdate: dob })
            .then(LIVE.signIn).then(function () { if (g) return LIVE.api("PATCH", "shop/me", { gender: g.value }).catch(function () {}); }).then(function () { location.href = next(); });
        } else if (kind === "forgot") call = LIVE.api("POST", "shop/auth/forgot-password", { email: v("email"), returnPath: location.pathname.replace(/^.*?(\/(standard|premium)\/)/, "/$2/").replace(/[^/]*$/, "reset-password.html") }).then(function () {
          form.hidden = true; var done = $("[data-auth-done]"); if (done) done.hidden = false;
        });
        else if (kind === "reset") {
          if (el["password-confirm"] && el["password-confirm"].value !== el.password.value) return fail("The two passwords don’t match.");
          call = LIVE.api("POST", "shop/auth/reset-password", { token: param("token"), password: el.password.value }).then(function () { toast("Password updated — please log in"); setTimeout(function () { location.href = "login.html"; }, 600); });
        }
        call.then(null, function (er) { fail(er.message); });
      });
    });
    // Register extras: birthday selects, gender chips
    var dd = $("[data-dob-day]"), dy = $("[data-dob-year]");
    if (dd) { for (var di = 1; di <= 31; di++) dd.insertAdjacentHTML("beforeend", "<option>" + di + "</option>"); }
    if (dy) { var yy = new Date().getFullYear(); for (var yi = yy - 13; yi >= yy - 90; yi--) dy.insertAdjacentHTML("beforeend", "<option>" + yi + "</option>"); }
    $$("[data-gender-chips]").forEach(function (g) { g.addEventListener("change", function () { $$(".chip", g).forEach(function (c) { c.classList.toggle("is-active", c.querySelector("input").checked); }); }); });
    $$("[data-demo-toast]").forEach(function (b) { b.addEventListener("click", function () { toast(b.dataset.demoToast); }); });
    var promoImg = $("[data-otp-promo-img]");
    if (promoImg) { var OSx = window.OB_STORE || {}; var pi = (OSx.pageImages && (OSx.pageImages.aboutProduct2 || OSx.pageImages.aboutProduct)) || ""; if (pi) promoImg.src = pi; else promoImg.remove(); }
    // OTP inputs auto-advance
    $$(".otp").forEach(function (wrap) {
      var ins = $$("input", wrap);
      ins.forEach(function (inp, i) {
        inp.addEventListener("input", function () { inp.value = inp.value.replace(/\D/g, "").slice(-1); if (inp.value && ins[i + 1]) ins[i + 1].focus(); });
        inp.addEventListener("keydown", function (e) { if (e.key === "Backspace" && !inp.value && ins[i - 1]) ins[i - 1].focus(); });
        inp.addEventListener("paste", function (e) { var t = (e.clipboardData.getData("text") || "").replace(/\D/g, ""); if (t.length > 1) { e.preventDefault(); ins.forEach(function (x, j) { x.value = t[j] || ""; }); ins[Math.min(t.length, ins.length) - 1].focus(); } });
      });
    });
    // Multi-step forms: [data-flow] with [data-flow-step]
    $$("[data-flow]").forEach(function (flow) {
      var steps = $$("[data-flow-step]", flow);
      function show(n) { steps.forEach(function (s, i) { s.hidden = i !== n; }); }
      flow.addEventListener("submit", function (e) {
        e.preventDefault();
        var cur = steps.filter(function (s) { return !s.hidden; })[0], i = steps.indexOf(cur);
        var bad = $$("input", cur).filter(function (x) { return !x.checkValidity(); })[0];
        if (bad) { bad.reportValidity(); return; }
        if (i < steps.length - 1) { show(i + 1); var f = $("input", steps[i + 1]); if (f) f.focus(); toast(cur.dataset.flowToast || "Done"); }
        else { toast(cur.dataset.flowToast || "Done"); setTimeout(function () { location.href = flow.dataset.flow; }, 600); }
      });
      $$("[data-flow-back]", flow).forEach(function (b) { b.addEventListener("click", function () { show(0); }); });
      show(0);
    });
    // Password strength
    $$("[data-strength-for]").forEach(function (bar) {
      var inp = $(bar.dataset.strengthFor), spans = $$("span", bar);
      inp.addEventListener("input", function () {
        var v = inp.value, s = 0;
        if (v.length >= 8) s++; if (/[A-Z]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
        var col = ["var(--error)", "var(--accent)", "var(--accent)", "var(--success)"][s - 1];
        spans.forEach(function (sp, i) { sp.style.background = i < s ? col : ""; });
      });
    });
    // Resend countdown
    $$("[data-resend]").forEach(function (b) {
      var t = 30, iv;
      function tick() { b.disabled = t > 0; b.textContent = t > 0 ? "Resend code in " + t + "s" : "Resend code"; if (t-- <= 0) clearInterval(iv); }
      b.addEventListener("click", function () { toast("A new code is on its way"); t = 30; iv = setInterval(tick, 1000); tick(); });
      iv = setInterval(tick, 1000); tick();
    });
  };

  /* ---------- ACCOUNT ---------- */
  var ACCT_NAV = [
    ["dashboard", "my-account.html", "Dashboard", "grid"],
    ["orders", "my-account-orders.html", "My orders", "box"],
    ["addresses", "my-account-addresses.html", "Addresses", "pin"],
    ["favorites", "my-account-favorites.html", "Favourites", "fav", "wishlist"],
    ["wallet", "my-account-wallet.html", "Wallet", "wallet", "wallet"],
    ["points", "my-account-points.html", "Loyalty points", "coins", "points"],
    ["vouchers", "my-account-vouchers.html", "Vouchers", "ticket", "vouchers"],
    ["profile", "my-account-profile.html", "Profile & security", "profile"]
  ];
  // A box built, as the order keeps it (builders.md §5): its size, what filled it, ribbon, card and note
  function buildLineHTML(it) {
    var bd = it[3].build, T = LIVE.txt;
    // The order writes amounts in English ("12 pieces", "1.5 kg"); Arabic pages say them in Arabic
    function amountAr(t) {
      var m = TortaI18n.lang === "ar" && /^([\d.,]+) (pieces?|scoops?|g|kg)$/.exec(t || "");
      if (!m) return t;
      var n = parseFloat(m[1].replace(/,/g, "")), u = m[2];
      return m[1] + (u === "g" ? " جم" : u === "kg" ? " كجم" : /^scoop/.test(u) ? (n === 1 ? " بولة" : " بولات") : " قطعة");
    }
    var tags = [T(bd.size.name)].concat(bd.lines.map(function (l) { return amountAr(l.amountText) + " " + T(l.name); }), bd.ribbon ? [T(bd.ribbon.name)] : [], bd.card ? ["“" + bd.card + "”"] : [], bd.note ? [bd.note] : []);
    return '<div class="line" style="grid-template-columns:64px 1fr auto">' + (bd.image || it[3].image ? '<div class="ph ph--photo" style="--ar:1 / 1" data-obm="1"><img src="' + esc(bd.image || it[3].image) + '" alt="" class="is-loaded" loading="lazy" decoding="async"></div>' : '<div class="ph" data-obm="1" style="aspect-ratio:1/1;display:grid;place-items:center">' + icon("box", "i-24") + "</div>") +
      '<div><span class="line__name">' + esc(T(bd.name)) + '</span><div class="line__meta" style="margin-bottom:0">' + tags.map(function (t) { return '<span class="vtag">' + esc(t) + "</span>"; }).join("") + '<span class="vtag">x' + it[1] + '</span><span class="vtag vtag--each">' + money(it[3].unitPrice) + ' each</span></div></div><span class="price">' + money(it[3].total != null ? it[3].total : it[3].unitPrice * it[1]) + "</span></div>";
  }
  function orderTotal(o) { return o.totals ? o.totals.sub : 0; }
  function statusPill(s) { var c = s === "Delivered" || s === "Collected" ? "pill--success" : s === "Cancelled" || s === "Refunded" ? "pill--error" : "pill--brand"; return '<span class="pill ' + c + '">' + s + "</span>"; }
  function orderRowHTML(o) {
    var count = o.items.reduce(function (s, it) { return s + it[1]; }, 0);
    return '<div class="order-row"><div><b>Order #' + o.id + "</b><small>" + o.date + '</small></div><div class="order-thumbs hide-sm">' + o.items.slice(0, 3).map(function (it) { var p = byId(it[0]) || (it[3] && it[3].image ? { img: it[3].image, name: it[3].name } : null); return p && p.img ? '<div class="ph ph--photo" style="--ar:1 / 1" data-obm="1"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" class="is-loaded" loading="lazy" decoding="async"></div>' : ph(false, { ar: "1 / 1" }); }).join("") +
      '</div><div class="hide-sm"><b>' + money(o.totals.total) + "</b><small>" + count + " item" + (count > 1 ? "s" : "") + "</small></div>" + statusPill(o.status) + '<a class="btn btn--secondary btn--sm" href="my-account-order.html?id=' + o.id + '">Details</a></div>';
  }
  function renderAccountShell() {
    var sec = document.body.dataset.account;
    var main = $("[data-account-main]");
    if (!main) return;
    var nav = ACCT_NAV.map(function (n) {
      var extra = navExtra(n[0]);
      return '<a href="' + n[1] + '" data-nav="' + n[0] + '"' + feat(n[4]) + (n[0] === sec ? ' class="is-active" aria-current="page"' : "") + ">" + icon(n[3], "i-18") + n[2] + extra + "</a>";
    }).join("");
    var wrap = document.createElement("div");
    wrap.className = "container acct";
    var tr = tierOf();
    wrap.innerHTML = '<aside class="acct__side"><div class="acct__user"><span class="avatar">' + initials() + "</span><div><b>" + USER.first + " " + USER.last + "</b><small>" + esc(USER.email || USER.phone) + '</small><span data-feat="points">' + tierBadge(tr.cur) + '</span></div></div>' +
      '<a class="acct__club" href="my-account-points.html" data-feat="points"><span class="mcard__bar"><span data-tier-bar style="width:' + tr.pct + '%"></span></span><small data-tier-next-short>' + tierNextShort(tr) + '</small></a>' +
      '<nav class="acct__nav">' + nav + '<hr><a href="login.html" class="acct__logout" data-sign-out>' + icon("logout", "i-18") + "Log out</a></nav></aside>";
    var tabs = '<nav class="acct-tabs" aria-label="Account sections">' + ACCT_NAV.map(function (n) { return '<a class="chip' + (n[0] === sec ? " is-active" : "") + '" href="' + n[1] + '" data-nav="' + n[0] + '"' + feat(n[4]) + ">" + icon(n[3], "i-16") + n[2] + navExtra(n[0]) + "</a>"; }).join("") + "</nav>";
    main.parentNode.insertBefore(wrap, main);
    main.insertAdjacentHTML("afterbegin", tabs);
    wrap.appendChild(main);
    main.classList.add("acct__main");
    // Every page title gets the same handwritten eyebrow + display headline pair as the rest of the site
    var h1 = $(".acct__title h1", main), eb = ACCT_EYEBROW[document.body.dataset.section || sec];
    if (h1 && eb && !h1.previousElementSibling) { var head = document.createElement("div"); head.className = "acct__head"; h1.parentNode.insertBefore(head, h1); head.innerHTML = '<span class="eyebrow">' + eb + "</span>"; head.appendChild(h1); }
    on("points", paintTier);

  }
  var ACCT_EYEBROW = { dashboard: "Welcome back", orders: "Your treats", order: "Order details", addresses: "Deliver to", favorites: "Saved for later", wallet: "Your balance", points: "Torta Club", vouchers: "Save more", profile: "Your details" };
  // Tiers follow the points a shopper has earned, so redeeming never drops them a tier
  function lifetimePts() { return ACCT.points ? ACCT.points.lifetimePoints || ACCT.points.points : 0; }
  function tierOf(pts) {
    if (pts === undefined) pts = lifetimePts();
    var cur = TIERS[0], nxt = null;
    TIERS.forEach(function (t, i) { if (pts >= t.from) { cur = t; nxt = TIERS[i + 1] || null; } });
    return { cur: cur, nxt: nxt, pts: pts, pct: nxt ? Math.max(4, ((pts - cur.from) / (nxt.from - cur.from)) * 100) : 100 };
  }
  function tierBadge(t, suffix) { return '<span class="tier-badge tier-badge--' + t.name.toLowerCase() + '">' + icon("star", "i-16") + t.name + (suffix === false ? "" : " member") + "</span>"; }
  function tierNextShort(tr) { return tr.nxt ? "<b>" + (tr.nxt.from - tr.pts).toLocaleString() + "</b> points to " + tr.nxt.name : "Top tier reached"; }
  function paintTier() {
    var tr = tierOf();
    $$("[data-tier-badge]").forEach(function (el) { el.innerHTML = tierBadge(tr.cur); });
    $$("[data-tier-next-badge]").forEach(function (el) { el.innerHTML = tr.nxt ? tierBadge(tr.nxt, false) : ""; });
    $$("[data-tier-bar]").forEach(function (el) { el.style.width = tr.pct + "%"; });
    $$("[data-tier-next]").forEach(function (el) { el.innerHTML = tr.nxt ? "<b>" + (tr.nxt.from - tr.pts).toLocaleString() + " points</b> to reach " + tr.nxt.name + " · " + tr.nxt.perk : "You’re in the top tier. Enjoy every perk."; });
    $$("[data-tier-next-short]").forEach(function (el) { el.innerHTML = tierNextShort(tr); });
    $$("[data-points-life]").forEach(function (el) { el.textContent = lifetimePts().toLocaleString(); });
  }
  // Wallet credit: every balance on the page counts up, glows, and a +amount floats out of it (Exception pattern)
  function creditWallet(from, to) {
    var spot = $(".spotlight"), els = $$("[data-wallet-amt], [data-side-wallet]").filter(function (el) { return el.offsetParent !== null && (!spot || spot.contains(el) || !el.closest("[data-nav]")); });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || to === from) { $$("[data-wallet-amt], [data-side-wallet]").forEach(function (el) { el.textContent = money(to); }); return; }
    els.forEach(function (el) {
      var r = el.getBoundingClientRect(), pill = document.createElement("span");
      pill.className = "credit-delta";
      pill.textContent = (to > from ? "+ " : "− ") + money(Math.abs(to - from));
      pill.style.left = r.left + r.width / 2 + "px";
      pill.style.top = r.top - 8 + "px";
      document.body.appendChild(pill);
      setTimeout(function () { pill.remove(); }, 1700);
      el.classList.remove("is-credit"); void el.offsetWidth; el.classList.add("is-credit");
    });
    var t0 = null, dur = 1100;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      $$("[data-wallet-amt], [data-side-wallet]").forEach(function (el) { el.textContent = money(k < 1 ? Math.round(v) : to); });
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  // Spotlight: dim the page, lift the Wallet menu item and explain where the credit went (Exception pattern)
  function spotlightWallet(title, text, onDone) {
    var target = $$('[data-nav="wallet"]').filter(function (el) { return el.offsetParent !== null; })[0];
    if (!target) { if (onDone) onDone(); return; }
    target.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    var wrap = document.createElement("div");
    wrap.className = "spotlight";
    wrap.innerHTML = '<div class="spotlight__veil"></div><div class="spotlight__tip" role="dialog" aria-live="polite"><span class="spotlight__icon">' + icon("wallet", "i-24") + "</span><b>" + title + "</b><p>" + text + '</p><div class="row"><button type="button" class="btn btn--primary btn--sm" data-spot-ok>Got it</button><a class="btn btn--ghost btn--sm" href="my-account-wallet.html">Open wallet</a></div></div>';
    document.body.appendChild(wrap);
    var clone = target.cloneNode(true);
    clone.className += " is-spotlit"; clone.removeAttribute("href"); clone.setAttribute("aria-hidden", "true");
    wrap.appendChild(clone);
    var tip = $(".spotlight__tip", wrap);
    function place() {
      var t = target.getBoundingClientRect();
      clone.style.cssText = "top:" + t.top + "px;left:" + t.left + "px;width:" + t.width + "px;height:" + t.height + "px";
      var side = t.right + 16 + tip.offsetWidth < innerWidth;
      tip.style.top = Math.max(12, Math.min(side ? t.top - 10 : t.bottom + 12, innerHeight - tip.offsetHeight - 12)) + "px";
      tip.style.left = (side ? t.right + 16 : Math.max(12, Math.min(t.left, innerWidth - tip.offsetWidth - 12))) + "px";
      tip.classList.toggle("is-side", side);
    }
    place();
    var raf; function onMove() { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); }
    addEventListener("scroll", onMove, true); addEventListener("resize", onMove);
    requestAnimationFrame(function () { wrap.classList.add("is-in"); });
    setTimeout(function () { if (onDone) onDone(); }, 380);
    function close() { removeEventListener("scroll", onMove, true); removeEventListener("resize", onMove); wrap.classList.remove("is-in"); setTimeout(function () { wrap.remove(); }, 250); document.removeEventListener("keydown", esc2); }
    function esc2(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", esc2);
    $(".spotlight__veil", wrap).addEventListener("click", close);
    $("[data-spot-ok]", wrap).addEventListener("click", close);
    setTimeout(function () { $("[data-spot-ok]", wrap).focus({ preventScroll: true }); }, 60);
  }
  // "Apply voucher" works from the dashboard and the wallet page
  function bindWalletVoucher(after) {
    $$('[data-open-voucher="wallet"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        voucherModal("wallet", function (code) {
          var from = Store.wallet();
          return LIVE.api("POST", "shop/me/vouchers/redeem", { code: code }).then(LIVE.reloadAccount).then(function () {
            var to = Store.wallet();
            if (after) after();
            setTimeout(function () {
              creditWallet(from, to);
              var hero = $(".wallet-hero, .wcard"); if (hero) { var r = hero.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + 40); }
              toast(money(to - from) + " added to your wallet");
            }, 280);
          });
        });
      });
    });
  }
  function navExtra(key) {
    if (key === "wallet") return '<span class="pill" data-side-wallet>' + money(Store.wallet()) + "</span>";
    if (key === "points") return '<span class="pill" data-side-points>' + Store.points().toLocaleString() + "</span>";
    if (key === "vouchers") return '<span class="pill pill--brand" data-side-vouchers>' + activeVouchers() + "</span>";
    return "";
  }
  // Count a number up/down inside every matching element (used after redeeming)
  function countTo(sel, from, to, fmt) {
    var els = $$(sel), t0 = null, dur = 900;
    if (!els.length) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach(function (el) { el.textContent = fmt(to); }); return; }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = from + (to - from) * e;
      els.forEach(function (el) { el.textContent = fmt(k < 1 ? Math.round(v) : to); });
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function flashNav(key) {
    $$('[data-nav="' + key + '"]').forEach(function (el) { el.classList.remove("is-flash"); void el.offsetWidth; el.classList.add("is-flash"); });
  }

  Pages.account = function () {
    if (!LIVE.signedIn()) { location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search)); return; }
    renderAccountShell();
    var sec = document.body.dataset.account;
    $$("[data-user-first]").forEach(function (el) { el.textContent = USER.first; });
    $$("[data-wallet-amt]").forEach(function (el) { el.textContent = money(Store.wallet()); });
    $$("[data-points-amt]").forEach(function (el) { el.textContent = Store.points().toLocaleString(); });
    $$("[data-orders-count]").forEach(function (el) { el.textContent = ORDERS.length; });
    $$("[data-vouchers-count]").forEach(function (el) { el.textContent = activeVouchers(); });
    $$("[data-favs-count]").forEach(function (el) { el.textContent = Store.favs().length; });
    $$("[data-addr-count]").forEach(function (el) { el.textContent = Store.addresses().length; });
    paintTier();
    profileTip(sec);
    bindWalletVoucher(sec === "wallet" ? function () { AccountSections.walletPaint && AccountSections.walletPaint(); } : null);
    (AccountSections[document.body.dataset.section || sec] || function () {})();
  };
  // Sign-up asks only for a name and a mobile: email and birthday are asked for here, later
  function profileMissing() { return [!USER.email && "email", !USER.birthday && "birthday"].filter(Boolean); }
  function profileTip(sec) {
    var miss = profileMissing();
    $$('[data-nav="profile"]').forEach(function (a) { a.classList.toggle("has-dot", miss.length > 0); });
    if (!miss.length || sec === "profile") return;
    var hideKey = "ob-torta-profile-tip";
    try { if (sessionStorage.getItem(hideKey)) return; } catch (e) {}
    var done = 4 - miss.length, words = miss.map(function (m) { return m === "email" ? TortaI18n.t("your email") : TortaI18n.t("your birthday"); }).join(" " + TortaI18n.t("and") + " ");
    var tip = document.createElement("div");
    tip.className = "profile-tip"; tip.setAttribute("role", "note");
    tip.innerHTML = '<span class="profile-tip__ring" style="--p:' + done * 25 + '%"><b>' + done + "/4</b></span>" +
      '<div class="profile-tip__text"><b>' + TortaI18n.t("Complete your profile") + "</b><p>" + TortaI18n.t("Add") + " " + words + " " + TortaI18n.t("for order receipts and a birthday treat.") + "</p></div>" +
      '<a class="btn btn--primary btn--sm" href="my-account-profile.html">' + TortaI18n.t("Complete profile") + "</a>" +
      '<button type="button" class="profile-tip__x" aria-label="' + TortaI18n.t("Hide") + '">' + icon("close", "i-16") + "</button>";
    var main = $("[data-account-main]"), title = main && $(".acct__title", main);
    if (!main) return;
    if (title) title.insertAdjacentElement("afterend", tip); else main.insertBefore(tip, main.firstChild);
    $(".profile-tip__x", tip).addEventListener("click", function () { try { sessionStorage.setItem(hideKey, "1"); } catch (e) {} tip.remove(); });
  }
  var AccountSections = {
    dashboard: function () {
      $("[data-recent-orders]").innerHTML = ORDERS.slice(0, 3).map(orderRowHTML).join("");
      var a = Store.addresses().filter(function (x) { return x.def; })[0] || Store.addresses()[0];
      $("[data-default-address]").innerHTML = a ? '<div class="addr__head">' + icon(a.type === "office" ? "briefcase" : "homeSolid", "i-18") + "<b>" + esc(a.label) + '</b></div><p class="muted" style="font-size:14px;margin-top:6px">' + esc(a.street) + ", " + esc(a.district) + ", " + esc(a.area) + ", " + esc(a.city) + "</p>" : '<p class="muted">No address saved yet.</p>';
      var active = ORDERS.filter(function (o) { return o.step >= 0 && o.step < 3; })[0];
      var card = $("[data-active-card]");
      if (active && card) {
        card.href = "my-account-order.html?id=" + active.id;
        card.setAttribute("aria-label", "Order #" + active.id + ", " + active.status);
        card.innerHTML = '<span class="aorder__icon">' + icon(["box", "box", "truck", "home"][active.step] || "truck", "i-24") + '</span><span class="aorder__text"><b>Order #' + active.id + "</b><small>" + active.date + '</small></span><span class="aorder__sticker">' + esc(active.status) + '</span><span class="w-go" data-i="right"></span>';
        card.hidden = false;
        hydrateIcons(card);
      }
      fillShelves();
    },
    orders: function () {
      var list = $("[data-orders-list]"), tabs = $("[data-order-tabs]");
      function paint(f) {
        var l = ORDERS.filter(function (o) { return f === "all" || (f === "active" ? o.step >= 0 && o.step < 3 : f === "delivered" ? o.step === 3 : f === "cancelled" ? o.step < 0 : o.status.toLowerCase() === f); });
        list.innerHTML = l.length ? l.map(orderRowHTML).join("") : '<div class="empty"><div class="empty__icon">' + icon("box", "i-28") + '</div><h3>No orders here</h3><a class="btn btn--primary" href="shop.html">Start shopping</a></div>';
      }
      tabs.addEventListener("click", function (e) { var b = e.target.closest("[data-f]"); if (!b) return; $$("[data-f]", tabs).forEach(function (x) { x.classList.toggle("is-active", x === b); }); paint(b.dataset.f); });
      paint("all");
    },
    order: function (fetched) {
      // ?id= is the number (WEB-2534), the number without its prefix (2534) or the order's id
      var ref = String(param("id") || "").trim().toUpperCase();
      var o = fetched || ORDERS.filter(function (x) { return x.id.toUpperCase() === ref || String(x.apiId) === ref || x.id.replace(/^[A-Z]+-/, "") === ref; })[0];
      if (!o) {
        // An order further back than the first page, or one just placed: ask for it once, then show what came back
        LIVE.api("GET", "shop/me/orders/" + encodeURIComponent(ref)).then(function (r) { var got = LIVE.orderView(r.data); ORDERS.push(got); AccountSections.order(got); },
          function (e) { $("[data-o-lines]").innerHTML = '<p class="muted">' + esc(e.status === 404 ? "We couldn’t find that order on your account." : e.message) + "</p>"; });
        return;
      }
      $$("[data-o-id]").forEach(function (el) { el.textContent = "#" + o.id; });
      $("[data-o-date]").textContent = "Placed on " + o.date;
      $("[data-o-status]").innerHTML = statusPill(o.status);
      $("[data-o-track]").innerHTML = o.step < 0 ? '<div class="info-card" style="background:var(--error-bg)">' + icon("close") + "<div><b>This order was " + esc(o.status.toLowerCase()) + '</b><p class="muted" style="font-size:14px">Contact us if you have a question about it.</p></div></div>' : trackHTML(o);
      var tt = o.totals;
      $("[data-o-lines]").innerHTML = o.items.map(function (it) {
        if (it[3] && it[3].build) return buildLineHTML(it);
        var extras = extrasTagsHTML(it[3] && it[3].x);
        var known = byId(it[0]), p = known || { id: it[0], name: it[3].name, img: it[3].image }, each = known ? unitPrice(p, it[2]) : it[3].unitPrice;
        return '<div class="line" style="grid-template-columns:64px 1fr auto">' + (p.img ? '<div class="ph ph--photo" style="--ar:1 / 1" data-obm="1"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" class="is-loaded" loading="lazy" decoding="async"></div>' : ph(false, { ar: "1 / 1" })) + '<div>' + (known ? '<a class="line__name" href="product.html?id=' + p.id + '">' + esc(p.name) + "</a>" : '<span class="line__name">' + esc(p.name) + "</span>") + '<div class="line__meta" style="margin-bottom:0">' + (it[2] ? '<span class="vtag">' + esc(it[2]) + "</span>" : "") + extras + '<span class="vtag">x' + it[1] + '</span><span class="vtag vtag--each">' + money(each) + ' each</span></div></div><span class="price">' + money(it[3].total != null ? it[3].total : each * it[1]) + "</span></div>";
      }).join("");
      $("[data-o-totals]").innerHTML = "<div><span>Subtotal</span><span>" + money(tt.sub) + "</span></div>" + (tt.discount ? '<div><span>Discount</span><span class="neg">− ' + money(tt.discount) + "</span></div>" : "") + "<div><span>Delivery</span><span>" + (tt.delivery ? money(tt.delivery) : "Free") + "</span></div>" + giftFeesHTML(tt.gift) + '<div class="grand"><span>Total</span><span>' + money(tt.total) + "</span></div>" +
        (tt.walletUsed ? '<div><span>Paid from wallet</span><span class="neg">− ' + money(tt.walletUsed) + "</span></div>" : "");
      $("[data-o-payment]").textContent = o.payment;
      $("[data-o-ship]").textContent = o.ship;
      // Hidden until ../shared/torta-after.js finds the order still inside its cancel window
      $("[data-o-cancel]").hidden = true;
      $("[data-o-reorder]").addEventListener("click", function () {
        o.items.forEach(function (it) { if (byId(it[0])) addToCart(it[0], it[1], it[2], true); });
        // a box built is kept as it was made, not as a design the builder can take again
        if (o.items.some(function (it) { return it[3] && it[3].build; })) toast("Build your boxes again to add them."); openOverlay("cart");
      });

    },
    addresses: function () {
      var grid = $("[data-addr-grid]"), modal = $('[data-modal="address"]'), form = $("form", modal), editing = null;
      var mcard = $("[data-loc-card]", modal), mloc = null;
      function setMloc(loc) { mloc = loc; paintLocCard(mcard, loc); }
      bindLocCard(mcard, function () { return mloc; }, function (loc) { setMloc(loc); form.elements.street.value = loc.street || ""; });
      function paint() {
        var list = Store.addresses();
        grid.innerHTML = list.map(function (a, i) {
          return '<div class="addr' + (a.def ? " is-default" : "") + '"><div class="addr__head">' + icon(a.type === "office" ? "briefcase" : "homeSolid", "i-18") + "<b>" + esc(a.label) + "</b>" + (a.def ? '<span class="pill pill--success" style="margin-left:auto">Default</span>' : "") + "</div>" +
            "<div>" + esc(a.name) + " · " + CONFIG.countryCode + " " + esc(a.phone) + '</div><div class="muted">' + esc(a.street) + (a.floor ? ", Floor " + esc(a.floor) : "") + (a.apt ? ", Apt " + esc(a.apt) : "") + "<br>" + esc(a.district) + ", " + esc(a.area) + ", " + esc(a.city) + "</div>" +
            '<div class="addr__actions"><button class="btn btn--secondary btn--sm" data-edit="' + i + '">' + icon("edit", "i-16") + "Edit</button>" + (a.def ? "" : '<button class="btn btn--ghost btn--sm" data-default="' + i + '">Set as default</button>') + '<button class="btn btn--ghost btn--sm text-error" style="margin-left:auto" data-del="' + i + '" aria-label="Delete">' + icon("trash", "i-16") + "</button></div></div>";
        }).join("") + '<button class="add-tile" data-new>' + icon("plus", "i-24") + "Add new address</button>";
      }
      grid.addEventListener("click", function (e) {
        var list = Store.addresses(), t;
        if ((t = e.target.closest("[data-new]"))) { editing = null; form.reset(); setMloc(mapLocation()); if (mloc && mloc.street) form.elements.street.value = mloc.street; $("[data-modal-title]", modal).textContent = "Add new address"; openOverlay("address"); }
        else if ((t = e.target.closest("[data-edit]"))) {
          editing = +t.dataset.edit; var a = list[editing];
          $("[data-modal-title]", modal).textContent = "Edit address";
          ["label", "name", "phone", "street", "building", "floor", "apt"].forEach(function (k) { form.elements[k].value = a[k] || ""; });
          setMloc(locFromSaved(a));
          form.elements.def.checked = a.def;
          openOverlay("address");
        } else if ((t = e.target.closest("[data-default]"))) {
          LIVE.api("PATCH", "shop/me/addresses/" + list[+t.dataset.default].id, { isDefault: true }).then(LIVE.reloadAccount).then(function () { paint(); toast("Default address updated"); }, function (err) { toast(err.message, "error"); });
        }
        else if ((t = e.target.closest("[data-del]"))) {
          if (confirm("Delete this address?")) LIVE.api("DELETE", "shop/me/addresses/" + list[+t.dataset.del].id).then(LIVE.reloadAccount).then(function () { paint(); toast("Address deleted"); }, function (err) { toast(err.message, "error"); });
        }
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!mloc) { mcard.classList.add("is-error"); toast("Set the location on the map", "error"); return; }
        if (!form.checkValidity()) { form.reportValidity(); return; }
        var list = Store.addresses(), el = form.elements;
        var a = { id: editing != null ? list[editing].id : "a" + Date.now(), label: el.label.value, name: el.name.value, phone: el.phone.value, city: mloc.city, area: mloc.area, district: mloc.district, lat: mloc.lat, lng: mloc.lng, road: mloc.street, street: el.street.value, building: el.building.value, floor: el.floor.value, apt: el.apt.value, type: el.label.value.toLowerCase() === "work" ? "office" : "apartment", def: el.def.checked || !list.length };
        var btn = $("button[type=submit], button:not([type])", form); if (btn) btn.disabled = true;
        LIVE.placesFor(mloc).then(function (districtId) {
          if (!districtId) throw new Error("We don’t deliver to that pin yet. Move it onto your building.");
          var body = LIVE.addressToApi(a, districtId);
          return editing != null ? LIVE.api("PATCH", "shop/me/addresses/" + list[editing].id, body) : LIVE.api("POST", "shop/me/addresses", body);
        }).then(LIVE.reloadAccount).then(function () {
          if (btn) btn.disabled = false;
          paint(); closeOverlay(); toast(editing != null ? "Address updated" : "Address added");
        }, function (err) { if (btn) btn.disabled = false; toast(err.message, "error"); });
      });
      paint();
    },
    favorites: function () {
      function paint() {
        var favs = Store.favs();
        $("[data-fav-empty]").hidden = !!favs.length;
        $("[data-fav-grid]").hidden = !favs.length;
        $("[data-fav-total]").textContent = favs.length + " saved";
        fillShelves();
      }
      on("favs", paint);
      paint();
    },
    wallet: function () {
      var f = "all";
      function paint() {
        var l = Store.walletTx().filter(function (x) { return f === "all" || (f === "in" ? x.a > 0 : x.a < 0); });
        $("[data-tx]").innerHTML = l.length ? l.map(txHTML).join("") : '<p class="muted" style="padding:14px 0">Nothing here yet.</p>';
      }
      AccountSections.walletPaint = paint;
      // The admin's wallet rules and points rate, in the words the page already uses (wallet.md)
      var rules = $("[data-wallet-rules]"); if (rules) rules.textContent = TortaLoyalty.rulesText(ACCT.wallet && ACCT.wallet.rules, money);
      var pr = TortaLoyalty.rate(), way = $("[data-wallet-points-way]");
      if (way) { if (pr) way.textContent = "Every " + pr + " points you redeem becomes " + money(1) + " of credit."; else way.closest(".way").hidden = true; }
      $("[data-tx-tabs]").addEventListener("click", function (e) { var b = e.target.closest("[data-f]"); if (!b) return; f = b.dataset.f; $$("[data-f]", this).forEach(function (x) { x.classList.toggle("is-active", x === b); }); paint(); });
      paint();
    },
    points: function () {
      function paint() {
        var pts = Store.points();
        $$("[data-points-amt]").forEach(function (el) { el.textContent = pts.toLocaleString(); });
        var r = TortaLoyalty.rate();
        $("[data-points-value]").parentNode.hidden = !r;
        if (r) $("[data-points-value]").textContent = money(Math.floor(pts / r * 100) / 100);
        $("[data-points-history]").innerHTML = TortaLoyalty.historyHTML(ACCT.points && ACCT.points.history, icon) || '<p class="muted" style="padding:14px 0">Nothing here yet.</p>';
        paintTier();
        var cur = tierOf().cur;
        $("[data-tiers]").innerHTML = TIERS.map(function (t) { var on = t === cur, done = t.from < cur.from || on; return '<div class="tier-card tier-card--' + t.name.toLowerCase() + (on ? " is-current" : "") + (done ? " is-done" : "") + '"><span class="tier-card__medal">' + icon("star", "i-24") + "</span><b>" + t.name + '</b><span class="tier-card__from">' + (on ? "Your tier" : t.from ? "From " + t.from.toLocaleString() + " points" : "Starting tier") + '</span><span class="tier-card__perk">' + t.perk + "</span></div>"; }).join("");
      }
      // ---- Redeem points → wallet, at the shopper's tier rate (shop/me/points/convert) ----
      var STEP = 100, rate = TortaLoyalty.rate(), modal = $('[data-modal="redeem"]');
      var inp = $("[data-rd-input]", modal), err = $("[data-rd-error]", modal), confirmBtn = $("[data-rd-confirm]", modal);
      function maxPts() { return Math.floor(Store.points() / STEP) * STEP; }
      function parse() { return parseInt(String(inp.value).replace(/[^\d]/g, ""), 10) || 0; }
      function sync() {
        var max = maxPts(), n = parse(), msg = "";
        if (!max) msg = "You need at least " + STEP + " points to redeem.";
        else if (n > Store.points()) msg = "You only have " + Store.points().toLocaleString() + " points.";
        else if (n && n % STEP) msg = "Redeem in steps of " + STEP + " points.";
        err.textContent = msg; err.hidden = !msg;
        $("[data-rd-value]", modal).textContent = money((msg ? 0 : n) / rate);
        $("[data-rd-value]", modal).parentNode.classList.toggle("is-zero", !!msg || !n);
        var ok = !msg && n >= STEP;
        confirmBtn.disabled = !ok;
        return ok ? n : 0;
      }
      function openRedeem() {
        var max = maxPts();
        $("[data-rd-bal]", modal).textContent = Store.points().toLocaleString();
        $("[data-rd-rate]", modal).textContent = money(STEP / rate);
        inp.value = max ? Math.min(500, max).toLocaleString() : "";
        sync(); openOverlay("redeem");
        setTimeout(function () { inp.focus(); inp.select(); }, 80);
      }
      // Offered only where points turn into wallet credit (the brand's "Points to wallet" model)
      $("[data-redeem-open]").hidden = !rate;
      $("[data-redeem-open]").addEventListener("click", openRedeem);
      confirmBtn.addEventListener("click", function () {
        var n = sync(); if (!n) return;
        confirmBtn.disabled = true;
        TortaLoyalty.convert(n).then(function (d) {
          closeOverlay("redeem"); toast(money(d.credited) + " added to your wallet"); paint();
        }, function (e) { err.textContent = e.message; err.hidden = false; confirmBtn.disabled = false; });
      });
      inp.addEventListener("input", function () { var n = parse(); inp.value = n ? n.toLocaleString() : ""; sync(); });
      $("[data-rd-all]", modal).addEventListener("click", function () { inp.value = maxPts().toLocaleString(); sync(); inp.focus(); });
      $("[data-redeem-form]").addEventListener("submit", function (e) { e.preventDefault(); confirmBtn.click(); });
      paint();

    },
    vouchers: function () {
      var vf = "active", vtabs = $("[data-v-tabs]");
      function paint() {
        var all = voucherList(), l = all.filter(function (v) { return vf === "used" ? v.used : !v.used; });
        $$("[data-v-n]").forEach(function (el) { el.textContent = all.filter(function (v) { return el.dataset.vN === "used" ? v.used : !v.used; }).length; });
        $$("[data-side-vouchers], [data-vouchers-count]").forEach(function (el) { el.textContent = activeVouchers(); });
        $("[data-vouchers]").innerHTML = l.length ? l.map(function (v, i) {
          return '<div class="voucher voucher--' + (i % 4) + (v.used ? " is-used" : "") + (v.fresh ? " is-new" : "") + '" data-v="' + v.code + '"><div class="voucher__amt"><small>' + CONFIG.currency + "</small><b>" + v.value + '</b><small>credit</small></div><div class="voucher__body"><b class="voucher__title">' + esc(v.title) + '</b><span class="voucher__until">' + icon("clock", "i-16") + (v.used ? "Applied or expired" : "Valid until " + v.until) + '</span><div class="voucher__row"><span class="voucher__code">' + v.code + "</span>" + (v.used ? "" : '<button type="button" class="btn btn--sm voucher__apply" data-apply="' + v.code + '">Apply</button>') + "</div></div></div>";
        }).join("") : '<div class="empty panel" style="grid-column:1/-1"><div class="empty__icon">' + icon("ticket", "i-28") + '</div><h3>Nothing here</h3><p class="muted">' + (vf === "used" ? "Vouchers you apply or that expire show up here." : "Add a voucher code to save it to your account.") + "</p></div>";
      }
      vtabs.addEventListener("click", function (e) { var b = e.target.closest("[data-f]"); if (!b) return; vf = b.dataset.f; $$("[data-f]", vtabs).forEach(function (x) { x.classList.toggle("is-active", x === b); }); paint(); });
      paint();
      // Apply → confirm popup → wallet is credited (count-up + spotlight), voucher moves to "Used"
      var cm = null, pending = null;
      function confirmApply(v) {
        pending = v;
        if (!cm) {
          document.body.insertAdjacentHTML("beforeend", '<div class="modal modal--sm vmodal" data-modal="voucher-apply" role="dialog" aria-label="Apply voucher"><div class="modal__head"><div><h3>Apply voucher</h3><p class="modal__sub">It goes straight to your wallet.</p></div><button type="button" class="icon-btn" data-close aria-label="Close">' + icon("close") + '</button></div><div class="modal__body vmodal__body"><span class="vmodal__icon">' + icon("wallet", "i-40") + '</span><p class="vapply__amt" data-va-amt></p><p class="muted" data-va-copy></p></div><div class="modal__foot"><button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-va-ok>Add to wallet</button></div></div>');
          cm = $('[data-modal="voucher-apply"]');
          $("[data-va-ok]", cm).addEventListener("click", function () {
            var v = pending; if (!v) return;
            var okBtn = this, from = Store.wallet();
            okBtn.disabled = true;
            LIVE.api("POST", "shop/me/vouchers/redeem", { code: v.code }).then(LIVE.reloadAccount).then(function () {
            okBtn.disabled = false;
            var to = Store.wallet();
            var r = this.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top);
            closeOverlay(); paint();
            setTimeout(function () { spotlightWallet("Voucher added to your wallet", money(v.value) + " is in your wallet.", function () { creditWallet(from, to); flashNav("wallet"); }); }, 380);
            }, function (err) { okBtn.disabled = false; toast(err.message, "error"); });
          });
        }
        $("[data-va-amt]", cm).textContent = money(v.value);
        $("[data-va-copy]", cm).textContent = "Voucher " + v.code + " will be added to your wallet balance. You can use it on any order.";
        openOverlay("voucher-apply");
      }
      $("[data-vouchers]").addEventListener("click", function (e) {
        var b = e.target.closest("[data-apply]"); if (!b) return;
        var v = voucherList().filter(function (x) { return x.code === b.dataset.apply; })[0]; if (v && !v.used) confirmApply(v);
      });
      // Vouchers are sent by the shop; there is no code to add from here
      var add = $('[data-open-voucher="add"]');
      if (add) add.hidden = true;
    },
    profile: function () {
      var f = $("[data-profile-form]");
      f.elements["full-name"].value = (USER.first + " " + USER.last).trim(); f.elements.email.value = USER.email; f.elements.phone.value = USER.phone; f.elements.birthday.value = USER.birthday;
      if (f.elements.gender) f.elements.gender.value = USER.gender || "";
      // What sign-up skipped: marked until it is filled in
      $$("[data-need]", f).forEach(function (fl) { var inp = $("input", fl); function mark() { fl.classList.toggle("is-missing", !inp.value); } inp.addEventListener("input", mark); mark(); });
      if (profileMissing().length && !location.hash) { var first = $(".is-missing input", f); if (first) setTimeout(function () { first.focus(); }, 300); }
      // Any way an Egyptian mobile is written: 010…, 10…, +20 10…, 0020 10…, with or without spaces
      function mobile(v) { var d = String(v || "").replace(/\D/g, "").replace(/^(00)?20(?=1\d{9}$)/, "").replace(/^0(?=1\d{9}$)/, ""); return /^1\d{9}$/.test(d) ? "0" + d : null; }
      function checkPhone() { f.elements.phone.setCustomValidity(mobile(f.elements.phone.value) ? "" : TortaI18n.t("Enter a mobile number, like 010 1234 5678")); }
      f.elements.phone.addEventListener("input", checkPhone); checkPhone();
      f.removeAttribute("data-demo-form");
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!f.checkValidity()) { f.reportValidity(); return; }
        var el = f.elements, btn = $("button[type=submit], button:not([type])", f);
        if (btn) btn.disabled = true;
        var full = el["full-name"].value.trim().replace(/\s+/g, " "), sp = full.indexOf(" ");
        var patch = { name: sp < 0 ? full : full.slice(0, sp), lastName: sp < 0 ? null : full.slice(sp + 1), email: el.email.value.trim() || null, phone: mobile(el.phone.value), birthdate: el.birthday.value || null, gender: el.gender ? el.gender.value || null : undefined };
        (LIVE.isPreview() ? LIVE.previewSave(patch) : LIVE.api("PATCH", "shop/me", patch).then(LIVE.reloadAccount))
          .then(function () { var me = LIVE.account.me || {}; USER.first = me.name || ""; USER.last = me.lastName || ""; USER.email = me.email || ""; USER.birthday = me.birthdate || ""; USER.gender = me.gender || ""; }).then(function () { if (btn) btn.disabled = false; toast("Profile updated"); }, function (err) { if (btn) btn.disabled = false; toast(err.message, "error"); });
      });
      $("[data-avatar-lg]").textContent = initials();
      // Change password: the admin checks the current one (docs/api/shopper-accounts.md §2)
      var pf = $("[data-password-form]");
      if (pf) pf.addEventListener("submit", function (e) {
        e.preventDefault();
        var el = pf.elements, msg = $("[data-password-msg]", pf), btn = $("button[type=submit]", pf);
        el.confirm.setCustomValidity(el.confirm.value === el.password.value ? "" : "The two new passwords don’t match");
        if (!pf.checkValidity()) { pf.reportValidity(); return; }
        btn.disabled = true; msg.hidden = true;
        LIVE.api("PUT", "shop/me/password", { currentPassword: el.current.value, password: el.password.value }).then(function () {
          btn.disabled = false; pf.reset(); toast("Password changed");
        }, function (err) {
          btn.disabled = false; msg.hidden = false; msg.textContent = err.message;
        });
      });
    }
  };
  // One popup for both voucher flows: "wallet" tops up the balance, "add" saves a discount voucher
  function voucherModal(kind, onDone) {
    var key = "voucher-" + kind, m = $('[data-modal="' + key + '"]');
    if (!m) {
      var wallet = kind === "wallet";
      document.body.insertAdjacentHTML("beforeend",
        '<div class="modal modal--sm vmodal" data-modal="' + key + '" role="dialog" aria-label="' + (wallet ? "Apply voucher" : "Add voucher") + '">' +
        '<div class="modal__head"><div><h3>' + (wallet ? "Apply voucher" : "Add a voucher") + '</h3><p class="modal__sub">' + (wallet ? "Top up your wallet with a gift code." : "Save a code to use at checkout.") + '</p></div><button type="button" class="icon-btn" data-close aria-label="Close">' + icon("close") + "</button></div>" +
        '<form class="modal__body vmodal__body" novalidate><span class="vmodal__icon">' + icon("ticket", "i-40") + "</span>" +
        "<p class=\"muted\">" + (wallet ? "Got a gift card or credit voucher? Enter the code and the amount goes straight to your wallet." : "Enter a voucher code to save it to your account, then apply it to your wallet.") + "</p>" +
        '<div class="promo__box">' + icon("ticket", "i-18") + '<input class="input" required placeholder="Voucher code" aria-label="Voucher code" autocomplete="off" style="text-transform:uppercase"></div>' +
        '<small class="muted vmodal__hint">The code is on the voucher the shop sent you.</small>' +
        '<div class="row vmodal__actions"><button type="button" class="btn btn--secondary" data-close>Cancel</button><button class="btn btn--primary">' + (wallet ? "Apply" : "Add voucher") + "</button></div></form></div>");
      m = $('[data-modal="' + key + '"]');
      $("form", m).addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = $("input", m), code = inp.value.trim().toUpperCase(), box = inp.parentNode;
        var fail = function (msg) { toast(msg, "error"); box.classList.add("shake"); setTimeout(function () { box.classList.remove("shake"); }, 400); };
        if (!code) return fail("Enter a voucher code");
        var btn = $(".btn--primary", m); btn.disabled = true;
        Promise.resolve(onDone(code)).then(function () { btn.disabled = false; inp.value = ""; closeOverlay(); }, function (err) { btn.disabled = false; fail(err.message || String(err)); });
      });
    }
    openOverlay(key);
    setTimeout(function () { var i = $("input", m); if (i) i.focus(); }, 60);
  }
  function trackHTML(o) {
    var steps = o.steps || ORDER_STATUSES;
    return '<div class="track">' + steps.map(function (s, i) {
      var cls = i < o.step || o.step === steps.length - 1 ? "is-done" : i === o.step ? "is-current" : "";
      var ic = ["check", "box", "truck", "home"][i];
      return '<div class="track__step ' + cls + '"><span class="track__dot">' + icon(cls === "is-done" ? "check" : ic) + "</span>" + esc(s) + "<small>" + (i < o.step || o.step === steps.length - 1 ? "Done" : i === o.step ? "Now" : "Pending") + "</small></div>";
    }).join("") + "</div>";
  }
  function txHTML(x) {
    var ic = /voucher/i.test(x.t) ? "ticket" : /point/i.test(x.t) ? "coins" : /refund/i.test(x.t) ? "refresh" : x.a < 0 ? "box" : "plus";
    return '<div class="tx"><span class="tx__icon ' + (x.a > 0 ? "tx__icon--in" : "tx__icon--out") + '">' + icon(ic, "i-20") + '</span><div class="tx__body">' + esc(x.t) + "<small>" + x.d + '</small></div><span class="tx__amt ' + (x.a > 0 ? "text-success" : "text-error") + '">' + (x.a > 0 ? "+ " : "− ") + money(Math.abs(x.a)) + "</span></div>";
  }

  /* ---------- ABOUT · POP: sticker headline, 3D scroll product, sticker statement, fanned value cards ---------- */
  var AB_VALUE_COPY = {
    "baked daily": "Every sponge and cookie is baked the morning it leaves us.",
    "hand finished": "Layered, piped and decorated by a pâtissier, never a machine.",
    "real butter": "Real butter, Belgian chocolate and seasonal fruit.",
    "made to order": "Cakes are finished after you order, with your message on top."
  };
  function aboutPop() {
    var root = $("[data-ab-pop]"), OS = window.OB_STORE || {}, st = OS.story || null;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var chapters = (st && st.chapters) || [];
    var badges = [];
    chapters.forEach(function (c) { (c.kind === "photo" ? c.badges || [] : []).forEach(function (b) { if (badges.indexOf(b) < 0) badges.push(b); }); });
    if (!badges.length) badges = ["Quality first", "Made fresh", "Local favourite", "Small batches"];
    var stickerCls = ["pink", "teal", "cream", "green", "navy"];
    var sticker = function (txt, k) { return '<span class="ab-sticker ab-sticker--' + stickerCls[k % stickerCls.length] + '" style="--k:' + k + '">' + esc(txt) + "</span>"; };

    // Hero copy: the story title with its middle word turned into a sticker
    if (st) {
      if (st.eyebrow) $("[data-ab-eyebrow]", root).textContent = "Meet " + CONFIG.brand;
      if (st.title) {
        var w = st.title.replace(/[.!]$/, "").split(" "), mid = Math.max(1, Math.floor(w.length / 2) - (w.length > 3 ? 1 : 0));
        $("[data-ab-title]", root).innerHTML = w.map(function (x, i) { return i === mid ? sticker(x, 0) : "<span>" + esc(x) + "</span>"; }).join(" ") + ".";
      }
      if (st.text) $("[data-ab-lead]", root).textContent = st.text;
    }
    // Ribbon marquees: brand + tagline on one, the badges on the other (repeated to fill the loop twice)
    var ribA = (CONFIG.brand + " ✦ " + (CONFIG.tagline && CONFIG.tagline !== "Storefront" ? CONFIG.tagline + " ✦ " : "")).toUpperCase();
    var ribB = badges.map(function (b) { return b.toUpperCase(); }).join(" ● ") + " ● ";
    var ribUnits = { a: ribA, b: ribB };

    // Product cutout: pageImages.aboutProduct, else the story's stats image
    var prodSrc = (OS.pageImages && OS.pageImages.aboutProduct) || (chapters.filter(function (c) { return c.kind === "stats" && c.image; })[0] || {}).image || "";
    var stage = $("[data-ab-stage]", root);
    if (prodSrc) $("[data-ab-product-img]", root).src = prodSrc; else stage.classList.add("is-empty");
    var prod2Src = OS.pageImages && OS.pageImages.aboutProduct2;
    if (prod2Src) $("[data-ab-product-img2]", root).src = prod2Src; else stage.classList.add("is-single");

    // Statement: the about text, with stickers and round product photos dropped between the words
    var text = (st && st.chapters && st.chapters[0] && st.chapters[0].text) || (st && st.text) || "";
    var pics = (OS.products || []).map(function (pp) { return pp.img; }).filter(Boolean);
    if (text) {
      // stickers that would just repeat a word already in the sentence are skipped
      var lowText = text.toLowerCase();
      var fresh = badges.filter(function (b) { return lowText.indexOf(b.toLowerCase()) < 0; });
      if (fresh.length < 2) fresh = badges.slice();
      var words = text.split(/\s+/), slots = Math.min(fresh.length, 4), every = Math.max(3, Math.floor(words.length / (slots + 2)));
      var out = [], bi = 0, pi = 0;
      words.forEach(function (wd, i) {
        out.push('<span class="ab-word">' + esc(wd) + "</span>");
        if (i < words.length - 2 && (i + 1) % every === 0) {
          if ((i + 1) / every % 2 === 0 && pics[pi * 7]) { out.push('<span class="ab-dot" style="--k:' + (bi + pi) + '"><img src="' + esc(pics[pi * 7]) + '" alt=""></span>'); pi++; }
          else if (bi < slots) { out.push(sticker(fresh[bi], bi + 1)); bi++; }
        }
      });
      $("[data-ab-statement-text]", root).innerHTML = out.join(" ");
    }

    // Values: fanned stacked cards
    var cards = badges.slice(0, 5);
    $("[data-ab-cards]", root).innerHTML = cards.map(function (b, k) {
      var copy = AB_VALUE_COPY[b.toLowerCase()] || "A promise we keep in everything we make.";
      return '<article class="ab-card ab-card--' + (k % 5) + '" style="--k:' + k + ';--r:' + [-7, 5, -3, 8, -5][k % 5] + 'deg" tabindex="0"><span class="ab-card__n">0' + (k + 1) + "</span><h3>" + esc(b) + "</h3><p>" + esc(copy) + "</p></article>";
    }).join("");

    // Stats from the story (count up when they show)
    var stats = (chapters.filter(function (c) { return c.kind === "stats"; })[0] || {});
    if (stats.stats && stats.stats.length) {
      var sec = $("[data-ab-stats-sec]", root); sec.hidden = false;
      if (stats.title) $("[data-ab-stats-title]", root).innerHTML = esc(stats.title.replace(/\.$/, "")) + " " + sticker(stats.eyebrow || "In numbers", 1);
      $("[data-ab-stats]", root).innerHTML = stats.stats.map(function (n, k) { return '<div class="ab-stat" style="--k:' + k + '"><b><span data-ab-count="' + n.value + '">0</span>' + esc(n.suffix || "") + "</b><small>" + esc(n.label) + "</small></div>"; }).join("");
    }

    // Reveal: stickers pop, cards deal in, numbers count up
    var countUp = function (el) {
      var to = +el.dataset.abCount, t0 = performance.now(), dur = 1200;
      (function tick(now) { var p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US"); if (p < 1) requestAnimationFrame(tick); })(t0);
    };
    var reveal = function (el) { el.classList.add("is-in"); if (el.matches("[data-ab-stats-sec]")) $$("[data-ab-count]", el).forEach(still ? function (c) { c.textContent = (+c.dataset.abCount).toLocaleString("en-US"); } : countUp); };
    var targets = $$("[data-ab-hero], [data-ab-statement], [data-ab-values-sec], [data-ab-stats-sec]", root);
    if (still || !("IntersectionObserver" in window)) targets.forEach(reveal);
    else { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }); }, { threshold: .25 }); targets.forEach(function (x) { io.observe(x); }); }

    // 3D scroll: the products turn and lift as the hero scrolls away; the ribbons run around them,
    // drifting on their own and speeding along with the scroll
    var ribPaths = { a: $("#abRibA", root), b: $("#abRibB", root) }, hasRib = !!(ribPaths.a && ribPaths.b);
    var ribLen = hasRib ? { a: ribPaths.a.getTotalLength(), b: ribPaths.b.getTotalLength() } : { a: 1, b: 1 };
    var ribEls = { a: $$('[data-ab-rib="a"]', root), b: $$('[data-ab-rib="b"]', root) };
    // Seamless loop: repeat the phrase a whole number of times to cover the loop, then stretch it to exactly
    // two loop lengths, so sliding the offset by one loop length lands on identical text (no seam, no overlap)
    (hasRib ? ["a", "b"] : []).forEach(function (k) {
      var probe = ribEls[k][0];
      probe.textContent = ribUnits[k];
      var w = probe.getComputedTextLength() || 1, n = Math.max(1, Math.round(ribLen[k] / w));
      ribEls[k].forEach(function (el) {
        el.textContent = ribUnits[k].repeat(n * 2);
        el.setAttribute("textLength", (ribLen[k] * 2).toFixed(1));
        el.setAttribute("lengthAdjust", "spacing");
      });
    });
    if (still) { ribEls.a.concat(ribEls.b).forEach(function (el) { el.setAttribute("startOffset", "0"); }); return; }
    var prod = $("[data-ab-product]", root), prod2 = $("[data-ab-product2]", root), shadow = $("[data-ab-shadow]", root), hero = $("[data-ab-hero]", root);
    var mx = 0, my = 0, t0 = performance.now(), visible = true;
    var loop = function (now) {
      if (visible) {
        var r = hero.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
        // products stay upright: a gentle lift with the scroll and a small drift with the pointer, no tilt
        prod.style.transform = "translate3d(" + (mx * 10).toFixed(1) + "px," + (p * -70 + my * 6).toFixed(1) + "px,0)";
        prod2.style.transform = "translate3d(" + (mx * -8).toFixed(1) + "px," + (p * -34 + my * -5).toFixed(1) + "px,0)";
        shadow.style.transform = "translateX(-50%) scale(" + (1 - p * .35).toFixed(3) + ")";
        shadow.style.opacity = (0.55 - p * .35).toFixed(2);
        if (!hasRib) { requestAnimationFrame(loop); return; }
        var secs = (now - t0) / 1000, sy = scrollY;
        var oa = -((secs * 28 + sy * 0.9) % ribLen.a), ob = -(ribLen.b - ((secs * 22 + sy * 0.7) % ribLen.b));
        ribEls.a.forEach(function (el) { el.setAttribute("startOffset", oa.toFixed(1)); });
        ribEls.b.forEach(function (el) { el.setAttribute("startOffset", ob.toFixed(1)); });
      }
      requestAnimationFrame(loop);
    };
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(hero);
    stage.addEventListener("pointermove", function (e) { var bx = stage.getBoundingClientRect(); mx = (e.clientX - bx.left) / bx.width - .5; my = (e.clientY - bx.top) / bx.height - .5; });
    stage.addEventListener("pointerleave", function () { mx = my = 0; });
    requestAnimationFrame(loop);
  }

  Pages.branches = function () {
    var grid = $("[data-branches]"), city = $("[data-branch-city]"), area = $("[data-branch-area]");
    city.innerHTML = '<option value="">All cities</option>' + Object.keys(STORE_TREE).map(function (c) { return "<option>" + c + "</option>"; }).join("");
    // Area list follows the chosen city (all areas of every city when no city is picked)
    function fillAreas() {
      var list = [];
      Object.keys(STORE_TREE).forEach(function (c) { if (city.value && c !== city.value) return; Object.keys(STORE_TREE[c]).forEach(function (a) { if (list.indexOf(a) < 0) list.push(a); }); });
      list.sort();
      area.innerHTML = '<option value="">All areas</option>' + list.map(function (a) { return "<option>" + a + "</option>"; }).join("");
      area.dispatchEvent(new Event("ob:options"));
    }
    function card(x) {
      var retail = x.s.type === "retailer", where = x.s.addr + ", " + x.a + ", " + x.c;
      var maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x.s.name + ", " + where);
      var badge = '<span class="branch-badge branch-badge--' + (retail ? "retailer" : "branch") + '">' + (retail ? "In supermarkets" : "Branch") + "</span>";
      // Retailers have no photo of their own: a neutral placeholder with their name stands in
      var media = x.s.img
        ? '<div class="ph ph--photo" style="--ar:16 / 9" data-obm="1"><img src="' + esc(x.s.img) + '" alt="' + esc(x.s.name) + '" class="is-loaded"' + (x.s.imgPos ? ' style="object-position:' + esc(x.s.imgPos) + '"' : "") + ' loading="lazy" decoding="async"></div>'
        : retail
        ? '<div class="retailer-art">' + icon("store", "i-28") + "<b>" + esc(x.s.name) + "</b></div>"
        : ph("Branch photo", { ar: "16 / 9", cls: "ph--flat", icon: "store" });
      return '<div class="panel branch-card' + (retail ? " branch-card--retailer" : "") + '" style="padding:0;overflow:hidden"><div class="branch-card__media">' + media + badge + "</div>" +
        '<div style="padding:18px;display:grid;gap:8px"><div class="row between"><b>' + esc(retail ? x.s.name + " — " + x.a : x.s.name) + "</b>" + (retail ? "" : x.s.closed ? '<span class="pill pill--closed">Closed</span>' : '<span class="pill pill--success">Open</span>') + "</div>" +
        '<span class="muted" style="font-size:14px">' + esc(where) + "</span>" +
        (x.s.hours ? '<span class="row muted" style="font-size:13px;gap:6px">' + icon("clock", "i-16") + esc(x.s.hours) + "</span>" : "") +
        '<div class="row" style="margin-top:6px">' + (retail ? "" : '<a class="btn btn--secondary btn--sm" href="tel:' + CONFIG.phone + '">' + icon("phone", "i-16") + "Call</a>") +
        '<a class="btn btn--ghost btn--sm" href="' + maps + '" target="_blank" rel="noopener">' + icon("pin", "i-16") + "Directions</a></div></div></div>";
    }
    function paint() {
      var out = [];
      Object.keys(STORE_TREE).forEach(function (c) { if (city.value && c !== city.value) return; Object.keys(STORE_TREE[c]).forEach(function (a) { if (area.value && a !== area.value) return; STORE_TREE[c][a].forEach(function (s) { out.push({ s: s, c: c, a: a }); }); }); });
      out.sort(function (p, q) { return (p.s.type === "retailer") - (q.s.type === "retailer"); });
      grid.innerHTML = out.map(card).join("");
    }
    city.addEventListener("change", function () { fillAreas(); paint(); });
    area.addEventListener("change", paint);
    fillAreas();
    paint();
  };

  /* ================================================================
     BOOT
     ================================================================ */
  // Floating bites (Theme → "Floating bites"): each drifts up at its own speed and turns a little as you scroll
  (function () {
    var bites = $$(".floaty");
    if (!bites.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var queued = false;
    function move() {
      queued = false;
      var y = window.scrollY;
      bites.forEach(function (b) { var sp = parseFloat(b.style.getPropertyValue("--speed")) || .3; b.style.translate = "0 " + (-y * sp).toFixed(1) + "px"; b.style.rotate = (parseFloat(b.style.getPropertyValue("--rot")) + y * sp * .06).toFixed(1) + "deg"; });
    }
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  })();
  // Claim pills scroll by -50%: repeat each row once so the loop is seamless
  $$("[data-claims]").forEach(function (r) { if (!r.dataset.looped) { r.dataset.looped = "1"; r.innerHTML += r.innerHTML; } });
  window.OB = { CONFIG: CONFIG, PRODUCTS: PRODUCTS, Store: Store, money: money, toast: toast, icon: icon, openOverlay: openOverlay, closeOverlay: closeOverlay, cardHTML: cardHTML, makeTypes: makeTypes };
  // For the shared modules drawn after this one (shared/torta-content.js)
  window.TortaUI = { toast: toast, hydrateIcons: hydrateIcons };
  function boot() {
    renderHeader();
    markCurrentCat();
    renderFooter();
    matchFooterWave();
    payMarks();
    if ($("[data-ab-pop]")) aboutPop();
    matchFooterWave(); setTimeout(matchFooterWave, 300);
    initHeaderScroll();
    initSheets();
    initAuthPopup();
    // Contact page: photo (project.pageImages.contact, else the first non-artwork banner) drifting inside its frame
    var cHero = $("[data-contact-hero]");
    if (cHero) {
      var OS = window.OB_STORE || {}, art = {};
      (OS.bannerInfo || []).forEach(function (bi) { if (bi.art) art[bi.src] = 1; });
      var bgSrc = (OS.pageImages && OS.pageImages.contact) || (OS.banners || []).filter(function (s) { return !art[s]; })[0] || "";
      var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      var bgEl = $("[data-contact-bg]");
      if (bgEl && bgSrc) { bgEl.style.backgroundImage = 'url("' + bgSrc + '")'; bgEl.classList.add("has-photo"); }
      // Contact pop: stickers pop when each section shows; "say hi" lists every branch and supermarket as a sticker
      var places = $("[data-c-places]");
      if (places) {
        var seen = {}, list = [];
        Object.keys(STORE_TREE).forEach(function (cc) { Object.keys(STORE_TREE[cc]).forEach(function (ca) { STORE_TREE[cc][ca].forEach(function (s) {
          var name = String(s.name).replace(/^.*?—\s*/, "");
          if (!seen[name]) { seen[name] = 1; list.push({ n: name, retail: s.type === "retailer" }); }
        }); }); });
        var cols = ["teal", "cream", "green", "navy-light", "pink"];
        places.innerHTML = list.map(function (pl, k) {
          return '<a class="ab-sticker ab-sticker--' + cols[k % cols.length] + ' c-place" href="branches.html" style="--k:' + (k + 1) + ';--r:' + [-5, 4, -2, 6, -4, 3, -6, 2][k % 8] + 'deg">' + esc(pl.n) + "</a>";
        }).join("");
      }
      var cReveal = $$("[data-c-reveal]");
      if (still || !("IntersectionObserver" in window)) cReveal.forEach(function (x) { x.classList.add("is-in"); });
      else { var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); cio.unobserve(e.target); } }); }, { threshold: .2 }); cReveal.forEach(function (x) { cio.observe(x); }); }
      var band = $("[data-contact-band]", cHero);
      if (band) {
        if (still || !("IntersectionObserver" in window)) band.classList.add("is-in");
        else new IntersectionObserver(function (es, io) { es.forEach(function (e) { if (e.isIntersecting) { band.classList.add("is-in"); io.disconnect(); } }); }, { threshold: .35 }).observe(band);
      }
    }
    // Contact form (forms/contact): name, email, mobile and the message, nothing the API does not take
    var cForm = $("[data-contact-form]");
    if (cForm) {
      cForm.removeAttribute("data-demo-form");
      cForm.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!cForm.checkValidity()) { cForm.reportValidity(); return; }
        var el = cForm.elements, v = function (n) { return el[n] && !el[n].disabled ? String(el[n].value || "").trim() : ""; };
        var btn = $("button[type=submit], button:not([type])", cForm); if (btn) btn.disabled = true;
        LIVE.api("POST", "forms/contact", { name: v("name"), email: v("email"), phone: v("phone") || undefined, message: v("message"), lang: document.documentElement.lang === "ar" ? "ar" : "en" })
          .then(function () { if (btn) btn.disabled = false; cForm.reset(); toast("Message sent — we’ll be in touch soon"); }, function (err) { if (btn) btn.disabled = false; toast(err.message, "error"); });
      });
    }
    // Contact page: the phone and email of Settings → General, the main branch and the branch count of Branches
    var cAddr = $("[data-contact-address]");
    if (cAddr) {
      var TD = window.TortaData || {}, BL = (TD.BRANCH_LIST || []).slice().sort(function (x, y) { return y.isMain - x.isMain; });
      var cPh = $("[data-contact-phone]"), cEm = $("[data-contact-email]"), cSay = $("[data-contact-branches]");
      if (cPh) { if (CONFIG.phone) { cPh.href = "tel:" + CONFIG.phone.replace(/[^+\d]/g, ""); $("b", cPh).textContent = CONFIG.phone; } else cPh.hidden = true; }
      if (cEm) { if (CONFIG.email) { cEm.href = "mailto:" + CONFIG.email; $("b", cEm).textContent = CONFIG.email; } else cEm.hidden = true; }
      if (BL.length) cAddr.textContent = [BL[0].addr, BL[0].city].filter(Boolean).join(", "); else cAddr.closest("a").hidden = true;
      if (cSay) cSay.textContent = BL.length ? (BL.length === 1 ? "Visit our branch, or order online." : "Visit one of our " + BL.length + " branches, or order online.") : "";
    }
    renderOverlays();
    hydratePlaceholders();
    hydrateIcons();
    initShell();
    var page = document.body.dataset.page;
    var fn = Pages[page];
    if (document.body.dataset.account) fn = Pages.account;
    if (fn) fn();
    fillShelves();
    hydrateIcons();
    watchLazy(document);
    initReveal();
    // animated dropdowns everywhere, including selects added later (modals, pickers)
    enhanceSelects(document);
    if ("MutationObserver" in window) new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches("select.select")) enhanceSelect(n); else enhanceSelects(n); } }); }); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
});
