/* =====================================================================
   torta-live.js — Torta reads the Orderbase admin (FRD wave 6)
   Loaded in <head> right after torta-data.js, before torta-control.js.

   torta-data.js still holds what the admin has no home for: each product's
   `art` recipe, its `tone` and layer names, the category colours and the
   banner copy (docs/api/storefront.md §7, "Design data … keep them in the
   storefront keyed by sku"). Everything a shopper is told as fact — names,
   prices, sizes, stock, categories, branches, delivery fee, announcement,
   banners — is replaced here by what the admin says, before any page script
   reads TortaData.

   Every call goes to the store's own origin, /torta-store/api/*: the worker
   (worker/api.mjs) forwards it to the API and adds the storefront key on
   the checkout's calls, so the key never reaches the browser.

   The page scripts (store.js, torta-glue.js, app.js, store-media.js,
   torta-premium.js) start inside TortaLive.ready(fn): fn runs once the
   catalogue — and, for a signed-in shopper, their account — has arrived.
   Until then the page shows a loading veil; if the shop cannot be reached
   it says so with a retry, and nothing pretends to have loaded.

   API: window.TortaLive
     ready(fn) · api(method, path, body) · page(path) · signedIn() · signIn(res) · signOut() · previewSignIn(phone, profile) · previewSave(patch) · isPreview()
     account  { me, addresses, favourites, wallet, points, vouchers, orders }
     reloadAccount() · places() · placesFor(loc) · placeLabels(loc, cities) · placeKey(name) · orderView(apiOrder) · feedCart(cart)
     addressFromApi(a) · addressToApi(a, districtId) · country()
   ===================================================================== */
(function () {
  "use strict";
  var D = window.TortaData;
  var me = document.currentScript;
  var API = new URL("../api/", me ? me.src : location.href).href;
  var TOKEN = "ob-torta-token";
  var CART_REF = "ob-torta-cart-ref";
  var LANDING = "ob-torta-landing";
  var LANG = "ob-torta-lang";
  var COUNTRY = "ob-torta-country";
  // The shopper's language: English unless they chose Arabic (remembered in this browser)
  function lang() { try { return localStorage.getItem(LANG) === "ar" ? "ar" : "en"; } catch (e) { return "en"; } }

  /* ---------------- HTTP ---------------- */
  function token() { try { return localStorage.getItem(TOKEN); } catch (e) { return null; } }
  // The shopper's country, when they chose one (shared/torta-content.js); the store's server
  // reads it from X-Store-Country, and without it the store is the worker's own country
  function country() { try { return localStorage.getItem(COUNTRY) || null; } catch (e) { return null; } }
  function api(method, path, body) {
    var headers = { accept: "application/json" }, t = token(), cc = country();
    if (t) headers.authorization = "Bearer " + t;
    if (cc) headers["x-store-country"] = cc;
    if (body !== undefined) headers["content-type"] = "application/json";
    return fetch(API + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body) })
      .then(function (res) {
        if (res.status === 204) return null;
        return res.json().catch(function () { return {}; }).then(function (json) {
          if (res.ok) return json;
          // A token the API no longer accepts (expired, account on hold) ends the session here too
          if (res.status === 401 && t) clearSession();
          var err = new Error(json.message || "Something went wrong. Please try again.");
          err.status = res.status;
          throw err;
        });
      }, function () {
        var err = new Error("We couldn’t reach the shop. Check your connection and try again.");
        err.status = 0;
        throw err;
      });
  }
  // A page the API answers as HTML rather than JSON (the order's invoice), with the shopper's token
  function page(path) {
    var t = token();
    return fetch(API + path, { headers: t ? { authorization: "Bearer " + t } : {} }).then(function (res) {
      return res.text().then(function (body) {
        if (res.ok) return body;
        var err = new Error("Something went wrong. Please try again.");
        err.status = res.status;
        throw err;
      });
    });
  }
  // Public reads come back in the shopper's language (names, descriptions, banners, categories)
  var get = function (path) {
    if (lang() === "ar" && /^public\//.test(path)) path += (path.indexOf("?") < 0 ? "?" : "&") + "lang=ar";
    return api("GET", path);
  };

  /* ---------------- session ---------------- */
  var account = { me: null, addresses: [], favourites: [], wallet: null, points: null, vouchers: [], orders: [] };
  function signedIn() { return !!account.me && (!!token() || !!previewPhone()); }
  function clearSession() {
    try { localStorage.removeItem(TOKEN); localStorage.removeItem(PREVIEW); } catch (e) {}
    account.me = null;
  }
  // Mobile sign-in before the shop can send WhatsApp codes (POST shop/auth/otp/send answers 404):
  // the shopper is kept on this browser only, by number, so the flow and My account can be shown.
  // A real sign-in (signIn) always replaces it.
  var PREVIEW = "ob-torta-preview-me", PEOPLE = "ob-torta-preview-people";
  // PREVIEW ONLY: orders a preview shopper places are kept for this browser session, not sent anywhere
  var PSESSION = "ob-torta-preview-session";
  function previewSession() { try { return JSON.parse(sessionStorage.getItem(PSESSION)) || { orders: [] }; } catch (e) { return { orders: [] }; } }
  function previewOrder(view) {
    var ses = previewSession(); ses.orders.push(view);
    try { sessionStorage.setItem(PSESSION, JSON.stringify(ses)); } catch (e) {}
    return reloadAccount();
  }
  // SAMPLE DATA: every visitor starts logged in as the sample shopper; logging out lasts this browser session
  var SAMPLE = { phone: "01155556666", name: "Omar", lastName: "Said" }, LOGGED_OUT = "ob-torta-preview-out";
  function previewPhone() {
    try {
      var ph = localStorage.getItem(PREVIEW);
      if (ph) return ph;
      if (localStorage.getItem(TOKEN) || sessionStorage.getItem(LOGGED_OUT)) return null;
      var all = people(); if (!all[SAMPLE.phone]) { all[SAMPLE.phone] = Object.assign({}, SAMPLE); localStorage.setItem(PEOPLE, JSON.stringify(all)); }
      localStorage.setItem(PREVIEW, SAMPLE.phone);
      return SAMPLE.phone;
    } catch (e) { return null; }
  }
  function people() { try { return JSON.parse(localStorage.getItem(PEOPLE)) || {}; } catch (e) { return {}; } }
  function previewSave(patch) {
    var ph = (patch && patch.phone) || previewPhone(), all = people();
    all[ph] = Object.assign(all[ph] || { phone: ph, name: "", lastName: "" }, patch || {});
    try { localStorage.setItem(PEOPLE, JSON.stringify(all)); localStorage.setItem(PREVIEW, ph); } catch (e) {}
    return reloadAccount();
  }
  function previewSignIn(phone, profile) {
    try { localStorage.removeItem(TOKEN); sessionStorage.removeItem(LOGGED_OUT); } catch (e) {}
    return previewSave(Object.assign({}, profile || {}, { phone: phone }));
  }
  function signIn(res) {
    try { localStorage.setItem(TOKEN, res.data.token); localStorage.removeItem(PREVIEW); } catch (e) {}
    account.me = res.data.customer;
    return reloadAccount();
  }
  function signOut() { try { sessionStorage.setItem(LOGGED_OUT, "1"); } catch (e) {} clearSession(); }

  /* ---------------- products ---------------- */
  var DESIGN = {}, CAT_DESIGN = {}, BANNER_DESIGN = {};
  (D.PRODUCTS || []).forEach(function (p) { DESIGN[p.id] = p; });
  (D.CATEGORIES || []).forEach(function (c) { CAT_DESIGN[c.slug] = c; });
  (D.BANNERS || []).forEach(function (b) { BANNER_DESIGN[String(b.src).split("/").pop()] = b; });
  // The storefront's id is the SKU's tail: TORTA-C02 → c02 (docs/api/storefront.md §7)
  function storeId(sku, fallback) { return sku && /^TORTA-/i.test(sku) ? sku.slice(6).toLowerCase() : String(fallback); }
  function plain(html) {
    if (!html) return "";
    var doc = new DOMParser().parseFromString(String(html), "text/html");
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  }
  // The admin's description as HTML a page may insert: only p, h2–h4, ul/ol/li, strong, em and br
  // are kept, each without attributes; other tags are dropped (their text stays), and script,
  // style and the like go with everything inside them. Text is re-escaped, so no tag can come back.
  var RICH = { p: 1, h2: 1, h3: 1, h4: 1, ul: 1, ol: 1, li: 1, strong: 1, em: 1, br: 1 };
  function richText(html) {
    if (!html) return "";
    var s = String(html)
      .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
      .replace(/<(script|style|iframe|object|embed|template|noscript|svg|math|textarea|title)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, "");
    var out = "", open = [], re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, last = 0, m;
    var text = function (t) { out += t.replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    while ((m = re.exec(s))) {
      text(s.slice(last, m.index));
      last = re.lastIndex;
      var tag = m[2].toLowerCase();
      if (!RICH[tag]) continue;
      if (tag === "br") { if (!m[1]) out += "<br>"; continue; }
      if (!m[1]) { out += "<" + tag + ">"; open.push(tag); continue; }
      var at = open.lastIndexOf(tag);
      if (at < 0) continue;
      while (open.length > at) out += "</" + open.pop() + ">";
    }
    text(s.slice(last));
    while (open.length) out += "</" + open.pop() + ">";
    return out.trim();
  }
  function product(a) {
    var id = storeId(a.sku, a.slug || a.id), d = DESIGN[id] || {};
    var q = {
      id: id, apiId: a.id, sku: a.sku, slug: a.slug, name: a.name,
      cat: a.category ? a.category.slug : "", sub: a.subcategory ? a.subcategory.name : "", subSlug: a.subcategory ? a.subcategory.slug : "",
      price: a.price, old: a.oldPrice || 0, rating: a.rating || 0, reviews: a.reviewCount || 0,
      badge: a.badge ? a.badge.name : "", short: a.short || "", desc: "", allergens: [], kcal: 0,
      // The badge's colours as the admin set them (Catalog → Callouts), not the store's own rule
      badgeStyle: a.badge && a.badge.backgroundColor ? { bg: a.badge.backgroundColor, text: a.badge.textColor || "" } : null,
      tone: d.tone || "", art: d.art, layers: d.layers || [],
      img: a.image || "", cutout: a.cutout || "", cleanCut: !!a.cutout,
      soldOut: !a.inStock, flash: !!a.flashSaleId
    };
    if (a.sizes && a.sizes.length) {
      q.sizes = a.sizes.map(function (s) { return s.label; });
      q.sizeIds = a.sizes.map(function (s) { return s.id; });
      q.sizeX = a.sizes.map(function (s) { return a.price ? s.price / a.price : 1; });
    }
    return q;
  }
  function withDetail(q, a) {
    q.desc = plain(a.description) || q.short;
    // The same description with its headings, paragraphs and lists, for the Description tab
    q.descHtml = richText(a.description);
    // Every photo, the main one first, and which of them AI made (the admin labels those)
    q.images = (a.gallery || []).filter(Boolean);
    if (!q.images.length && q.img) q.images = [q.img];
    q.aiImages = (a.aiImageUrls || []).filter(Boolean);
    // What the admin says about the product, already in the shopper's language (docs/api/storefront.md §4)
    q.benefits = (a.benefits || []).filter(function (b) { return b && b.title; })
      .map(function (b) { return { title: b.title, tagline: b.tagline || "", icon: b.icon || "" }; });
    q.howToStore = (a.howToStore || []).filter(function (s) { return typeof s === "string" && s.trim(); });
    q.faqs = (a.faqs || []).filter(function (f) { return f && f.question && f.answer; })
      .map(function (f) { return { question: f.question, answerHtml: richText(f.answer) }; });
    // Options the shopper does not pick (Flavour: Orange): told as facts, never offered as a choice
    q.facts = (a.facts || []).map(function (f) {
      return { name: f.name, values: (f.values || []).map(function (v) { return v.label; }).filter(Boolean) };
    }).filter(function (f) { return f.name && f.values.length; });
    q.allergens = a.allergenStatus === "declared" ? (a.allergens || []).map(function (x) { return x.name; }) : [];
    q.kcal = a.kcal || 0;
    // Food labels: the dietary flags a person declared, and the nutrition panel as typed (null: none)
    q.dietary = (a.dietary || []).filter(function (f) { return f && f.name; });
    q.nutrition = a.nutrition && (a.nutrition.rows || []).length ? a.nutrition : null;
    // Every approved review by its stars, for the bars beside the reviews
    q.ratingCounts = a.ratingCounts || null;
    // The four the admin chose for "You may also like" (else the same subcategory's), and the
    // extras a shopper can add to each unit, grouped with their minimum and maximum picks
    q.related = (a.related || []).map(function (r) { return storeId(r.sku, r.slug || r.id); });
    q.extras = (a.extras || []).filter(function (g) { return g.extras && g.extras.length; });
    q.options = a.options || [];
    return q;
  }
  // A line added without a size (a shop card's quick add) is the first size: the one whose price
  // the card showed. The admin refuses a sized product with no size at all.
  function sizeId(p, v) {
    if (!p.sizes) return null;
    for (var i = 0; v && i < p.sizes.length; i++) if (v === p.sizes[i] || v.indexOf(p.sizes[i] + " · ") === 0) return p.sizeIds[i];
    return p.sizeIds[0];
  }

  /* ---------------- branches ---------------- */
  function hoursToday(b) {
    var day = b.weeklyHours && b.weeklyHours[new Date().getDay()];
    if (!b.weeklyHours) return "";
    if (!day || !day.length) return "Closed today";
    return day.map(function (w) { return w.opensAt + " – " + w.closesAt; }).join(", ");
  }
  function branchTree(list) {
    var tree = {};
    list.forEach(function (b) {
      var city = b.city || "Other", area = b.area || b.city || "Other";
      tree[city] = tree[city] || {};
      (tree[city][area] = tree[city][area] || []).push({
        id: b.id, name: b.name, addr: b.address || "", hours: hoursToday(b), phone: b.phone || "",
        lat: b.latitude, lng: b.longitude, pickup: !!b.pickup, delivery: !!b.delivery, openNow: !!b.openNow, type: "branch"
      });
    });
    return tree;
  }

  /* ---------------- banners ---------------- */
  function linkOf(l) {
    if (!l || !l.value) return "";
    if (l.type === "category") return "shop.html?cat=" + encodeURIComponent(l.value);
    if (l.type === "product") return "product.html?id=" + encodeURIComponent(storeId(l.value, l.value));
    return String(l.value);
  }
  function banners(spots) {
    var out = [];
    spots.forEach(function (spot) {
      var kind = spot.spot === "hero_slider" ? "hero" : "promo";
      spot.banners.forEach(function (b) {
        var d = BANNER_DESIGN[String(b.image).split("/").pop()] || {};
        out.push({ src: b.image, kind: kind, tone: d.tone, link: linkOf(b.link) || d.link || "", alt: d.alt || b.title || "", title: b.title || d.title || "", text: d.text || "" });
      });
    });
    return out;
  }

  // A tab is a category, a group of categories (a dropdown) or one of the store's pages; a group
  // with no category left, or a tab with no label, is not drawn
  function categoryMenu(raw) {
    if (!Array.isArray(raw)) return null;
    var link = function (c) { return c && c.label && c.url ? { label: c.label, url: c.url, category: c.category || null } : null; };
    var tabs = raw.map(function (t) {
      if (!t || !t.label) return null;
      if (t.kind === "group") {
        var children = (t.children || []).map(link).filter(Boolean);
        return children.length ? { kind: "group", label: t.label, url: null, category: null, page: null, children: children } : null;
      }
      if (!t.url) return null;
      return { kind: t.kind === "page" ? "page" : "category", label: t.label, url: t.url, category: t.category || null, page: t.page || null, children: [] };
    }).filter(Boolean);
    return tabs.length ? tabs : null;
  }

  // The header's category row, for both designs: All products, then the admin's menu, at most nine
  // tabs after it. A page tab shows only while it has something to offer. With no menu (an older
  // API, or none saved): the first nine categories, and none of the store's pages.
  // Each tab: { href, label, cat, children }; a group has no href, only its categories.
  var CATEGORY_TABS = 9;
  function categoryTabs(categories) {
    var on = { "build-cake": !!D.CAKE, "build-box": (D.BUILDERS || []).length > 0, bundles: (D.BUNDLES || []).length > 0,
      "gift-cards": (D.GIFT_CARDS || []).length > 0, recipes: !!(D.PLUGINS && D.PLUGINS.recipes) };
    var tabs = D.CATEGORY_MENU ? D.CATEGORY_MENU.map(function (t) {
      if (t.kind === "group") return { href: "", label: t.label, cat: null, children: t.children.map(function (c) { return { href: c.url, label: c.label, cat: c.category, children: [] }; }) };
      if (t.kind === "page" && on[t.page] !== true) return null;
      return { href: t.url, label: t.label, cat: t.category, children: [] };
    }).filter(Boolean) : (categories || []).map(function (c) { return { href: "shop.html?cat=" + c.slug, label: c.name, cat: c.slug, children: [] }; });
    return [{ href: "shop.html", label: "All products", cat: null, children: [] }].concat(tabs.slice(0, CATEGORY_TABS));
  }

  /* ---------------- catalogue into TortaData ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function applyCatalogue(r) {
    var store = r.store.data;
    var ann = store.announcement || {}, code = ann.couponCode;
    var text = esc(ann.text || "");
    if (code) text = text.replace(new RegExp(code.replace(/[^A-Za-z0-9]/g, ""), "g"), "<b>" + esc(code) + "</b>");
    D.CONFIG = {
      brand: store.name, tagline: store.tagLine || "", currency: store.currency || "EGP",
      deliveryFee: store.delivery ? store.delivery.fee : 0,
      freeShippingAt: store.delivery && store.delivery.freeAbove != null ? store.delivery.freeAbove : Infinity,
      announcement: text,
      phone: (store.contacts || {}).phone || "", email: (store.contacts || {}).email || "",
      // Settings → General: the logos, the header's links and the footer (docs/api/storefront.md §1).
      // What the admin leaves empty stays empty: the store draws no links of its own in their place.
      // mark-edits: the branch's own logo (shared/logo.svg) stands in for the admin's while the design is reworked
      logo: "../shared/logo.svg", logoDark: "../shared/logo-light.svg", favicon: null,
      menu: (store.menu || []).filter(function (m) { return m && m.label; }),
      footer: Object.assign({ about: "", columns: [], social: [] }, store.footer, { logo: null })
    };
    // Setup → Payments and Settings → Plugins (docs/api/storefront.md §1): what the shop may offer.
    // null when the API is older than these fields, and then nothing is switched off for it.
    D.PAYMENTS = Array.isArray(store.payments) ? store.payments : null;
    // Settings → General → Category menu (docs/api/storefront.md §1): the tabs under the header, after
    // All products. null when the API is older than the field or no menu is saved: the header then
    // draws the first nine categories, as it did before the admin could choose.
    D.CATEGORY_MENU = categoryMenu(store.categoryMenu);
    D.PLUGINS = store.plugins || null;
    // Codes are checked by the checkout quote; this only names the one the announcement offers
    D.PROMO_CODES = {};
    if (code) D.PROMO_CODES[code] = {};
    D.CATEGORIES = r.categories.data.map(function (c) {
      var d = CAT_DESIGN[c.slug] || {};
      return {
        slug: c.slug, id: c.id, name: c.name, line: c.description || d.line || "", image: c.image || "", desc: c.description || "", tone: d.tone || "", tint: d.tint || "", img: c.image || d.img || "",
        subs: (c.subcategories || []).map(function (s) { return s.name; }), n: c.productCount || 0,
        subList: (c.subcategories || []).map(function (s) { return { name: s.name, slug: s.slug, n: s.productCount || 0 }; })
      };
    });
    D.PRODUCTS = r.products.data.map(product);
    D.BRANCHES = branchTree(r.branches.data);
    var live = banners(r.banners.data || []);
    if (live.length) D.BANNERS = live;
    // Exactly what Marketing → Banners → Homepage holds (Standard draws only these): title, picture, link
    D.HOME_BANNERS = (r.banners.data || []).map(function (spot) {
      return { spot: spot.spot, layout: spot.layout, banners: (spot.banners || []).filter(function (b) { return b && b.image; }).map(function (b) {
        return { id: b.id, title: b.title || "", image: b.image, mobileImage: b.mobileImage || b.image, link: linkOf(b.link), kind: b.link ? b.link.type : "" };
      }) };
    });
    // Branches as the admin lists them (Branches & Delivery), for counts and the home page
    D.BRANCH_LIST = (r.branches.data || []).map(function (b) {
      return { id: b.id, name: b.name, addr: b.address || "", city: b.city || "", area: b.area || "", hours: hoursToday(b), isMain: !!b.isMain, pickup: !!b.pickup, delivery: !!b.delivery, map: b.mapLink || "" };
    });
    D.FLASH = r.flash.data;
    // Without the admin's word the store shows no quotes of its own: the home page reads the
    // approved UGC reviews (testimonials), a product page its approved reviews
    D.REVIEWS = (r.testimonials || []).map(function (t) { return { name: t.name, text: t.comment, rating: t.rating, meta: t.handle || "" }; });
    if (r.detail) {
      var id = storeId(r.detail.data.sku, r.detail.data.slug);
      D.PRODUCTS.forEach(function (p) { if (p.id === id) withDetail(p, r.detail.data); });
      D.REVIEWS = (r.detail.data.reviews || []).map(function (x) { return { name: x.author, text: x.comment || x.title || "", rating: x.rating, product: id }; });
    }
    // The admin's favicon (Settings → General) replaces the store's own in the tab
    if (D.CONFIG.favicon && document.querySelectorAll) {  // mark-edits: null, the branch keeps its own
      Array.prototype.forEach.call(document.querySelectorAll('link[rel~="icon"]'), function (l) { l.parentNode.removeChild(l); });
      var fav = document.createElement("link");
      fav.rel = "icon"; fav.href = store.favicon;
      if (/\.svg(\?|$)/i.test(store.favicon)) fav.type = "image/svg+xml";
      document.head.appendChild(fav);
    }
    D.LIVE = true;
  }

  function pluginOff(key) { return !!D.PLUGINS && D.PLUGINS[key] === false; }
  // The store's own switches the admin overrules: a payment method that isn't listed is off,
  // Gifting off hides the gift step, Food labels off hides allergens and calories.
  function adminSwitches() {
    var off = {}, codes = (D.PAYMENTS || []).map(function (m) { return m.code; });
    if (D.PAYMENTS) { if (codes.indexOf("cod") < 0) off.cod = false; if (codes.indexOf("card") < 0) off.card = false; }
    if (pluginOff("gifting")) off.giftOrder = false;
    if (pluginOff("food-labels")) off.nutrition = false;
    return off;
  }
  function productParam() {
    if (!/\/product\.html$/.test(location.pathname)) return null;
    var id = new URLSearchParams(location.search).get("id");
    return id ? (/^[a-z]\d{2}$/i.test(id) ? "TORTA-" + id.toUpperCase() : id) : null;
  }
  function onHome() { return /\/(index\.html)?$/.test(location.pathname); }
  function loadCatalogue() {
    var detail = productParam(), home = onHome();
    return Promise.all([
      get("public/store"), get("public/categories"), get("public/products?perPage=100"),
      get("public/branches"), get("public/banners"), get("public/flash-sale"),
      detail ? get("public/products/" + encodeURIComponent(detail)).catch(function (e) { if (e.status === 404) return null; throw e; }) : null,
      // The earn rate a visitor is told; without it the store still sells, it just names no points
      get("loyalty").catch(function () { return null; }),
      // Offers → Bundles, and the gift-card designs on sale (an empty list: the plugin is off).
      // Either failing only hides its link; its own page asks again and says what went wrong.
      get("public/bundles").catch(function () { return null; }),
      get("public/gift-cards").catch(function () { return null; }),
      // Banners → Popups: a popup that cannot be read is simply not shown (shared/torta-popup.js)
      get("public/popups").catch(function () { return null; }),
      // Build your own cake: linked from the menu and home only while the builder has something to build
      get("public/custom-cake/options").catch(function () { return null; }),
      // The box and tray builders the admin has switched on (docs/api/builders.md §1)
      get("public/builders").catch(function () { return null; }),
      // Home only: Reviews → UGC Reviews as testimonials, and Catalog → Collections as shelves.
      // Either failing leaves its section out; the rest of the page still works.
      home ? get("public/testimonials").catch(function () { return null; }) : null,
      home ? get("public/collections").catch(function () { return null; }) : null
    ]).then(function (x) {
      applyCatalogue({ store: x[0], categories: x[1], products: x[2], branches: x[3], banners: x[4], flash: x[5], detail: x[6], testimonials: x[13] ? x[13].data : [] });
      // Each collection's products by the store's own ids, those the catalogue holds
      var byApi = {};
      D.PRODUCTS.forEach(function (p) { byApi[p.apiId] = p.id; });
      D.COLLECTIONS = (x[14] ? x[14].data || [] : []).map(function (c) {
        return { id: c.id, slug: c.slug, name: c.name, description: c.description || "", products: (c.productIds || []).map(function (i) { return byApi[i]; }).filter(Boolean) };
      }).filter(function (c) { return c.products.length; });
      D.LOYALTY = x[7] ? x[7].data : null;
      D.BUNDLES = (x[8] ? x[8].data : []).map(bundle);
      D.GIFT_CARDS = x[9] && !pluginOff("gift-cards") ? x[9].data : [];
      if (window.TortaCtl && window.TortaCtl.adminFeatures) window.TortaCtl.adminFeatures(adminSwitches());
      D.POPUPS = x[10] ? x[10].data || [] : [];
      D.BUILDERS = x[12] ? (x[12].data || []).filter(function (b) { return b && b.key && b.sizeCount; }) : [];
      var cake = x[11] && x[11].data;
      D.CAKE = cake && (cake.shapes || []).length && (cake.prices || []).length ? { leadTimeHours: cake.leadTimeHours, image: ((cake.styles || []).filter(function (s) { return s.image; })[0] || {}).image || null,
        shapes: cake.shapes.map(function (s) { return s.name; }), from: Math.min.apply(null, cake.prices.map(function (p) { return p.price; })) } : null;
      D.POINTS = {};
      // Under "Products priced in points", the products with a points price (docs/api/loyalty.md)
      if (!D.LOYALTY || D.LOYALTY.model !== "points_price") return;
      return get("loyalty/products").then(function (r) {
        r.data.forEach(function (p) {
          var v = {};
          (p.variations || []).forEach(function (x) { v[x.variationId] = x.points; });
          D.POINTS[p.productId] = { points: p.points, variations: v, sized: (p.variations || []).length > 0 };
        });
      }, function () { /* without the list nothing is offered for points; money still works */ });
    });
  }

  /* ---------------- search and filters: the admin's own (docs/api/storefront.md §3) ---------------- */
  // query { category, q, values: [ids], minPrice, maxPrice, sort, page, perPage } → { list, meta }.
  // Cards come back in the store's shape; one the catalogue never loaded is mapped here.
  function search(query) {
    var qs = [];
    Object.keys(query).forEach(function (k) {
      var v = query[k];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) return;
      qs.push(k + "=" + encodeURIComponent(Array.isArray(v) ? v.join(",") : v));
    });
    return get("public/products?" + qs.join("&")).then(function (r) {
      return { list: r.data.map(product), meta: r.meta };
    });
  }
  // The size and flavour values a product page lists, merged by option name for a filter panel.
  // There is no filter-panel endpoint, so they are read from the pages of the products given.
  function optionsOf(apiIds) {
    return Promise.all(apiIds.map(function (id) { return get("public/products/" + id).then(function (r) { return r.data.options || []; }); }))
      .then(function (all) {
        var by = {}, order = [];
        all.forEach(function (opts) {
          opts.forEach(function (o) {
            if (!by[o.name]) { by[o.name] = { name: o.name, values: [], seen: {} }; order.push(o.name); }
            o.values.forEach(function (v) { if (!by[o.name].seen[v.id]) { by[o.name].seen[v.id] = 1; by[o.name].values.push({ id: v.id, label: v.label }); } });
          });
        });
        return order.map(function (n) { return { name: n, values: by[n].values }; });
      });
  }

  /* ---------------- basket lines for the checkout ---------------- */
  // Text the API sends in both languages ({ en, ar }) as the shopper's
  function txt(t) { return t && typeof t === "object" ? t[lang()] || t.en || "" : t || ""; }
  // A line's points price, or 0 when it cannot be paid with points (docs/api/loyalty.md)
  function pointsOf(p, v) {
    var x = p && (D.POINTS || {})[p.apiId];
    if (!x) return 0;
    if (!x.sized) return p.sizes ? 0 : x.points;
    return x.variations[sizeId(p, v)] || 0;
  }
  // The cart line as the quote and the order take it: extras per unit, money or points
  function quoteLine(l) {
    var base = lineOf(l);
    if (!base) return null;
    var out = { productId: base.productId, variationId: base.variationId, quantity: base.quantity };
    if (l.x && l.x.length) out.extras = l.x.map(function (e) { return { extraId: e.id, quantity: 1 }; });
    if (l.pts) out.payWith = "points";
    return out;
  }

  /* ---------------- the shopper's account ---------------- */
  function addressFromApi(a) {
    var who = account.me ? [account.me.name, account.me.lastName].filter(Boolean).join(" ") : "";
    return {
      id: a.id, label: a.name || "Address", name: who, phone: a.phone || (account.me && account.me.phone) || "",
      city: a.city ? a.city.name : "", area: a.area ? a.area.name : "", district: a.district ? a.district.name : "",
      districtId: a.district ? a.district.id : null,
      lat: a.latitude, lng: a.longitude, road: a.street || "", street: a.street || "",
      building: a.buildingNumber || "", floor: a.floor || "", apt: a.apartmentNumber || "",
      type: String(a.name || "").toLowerCase() === "work" ? "office" : "apartment", def: !!a.isDefault
    };
  }
  function addressToApi(a, districtId) {
    return {
      name: a.label, districtId: districtId, latitude: a.lat, longitude: a.lng, street: a.street || a.road || "",
      buildingType: a.type === "office" ? "office" : "apartment", buildingNumber: a.building || "",
      floor: a.floor || "", apartmentNumber: a.apt || "", phone: a.phone || "", isDefault: !!a.def
    };
  }
  var PAY = { cod: "Cash on delivery", card: "Card", wallet: "Wallet", "gift-card": "Gift card" };
  function day(iso) { return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : ""; }
  // An extra on an order line, as the cart tags it: its name, and how many each unit carries when more than one
  function extraTag(it) {
    return function (e) { var each = it.quantity ? e.quantity / it.quantity : e.quantity; return { n: txt(e.name) + (each > 1 ? " x" + each : "") }; };
  }
  function orderView(o) {
    var byApi = {};
    (D.PRODUCTS || []).forEach(function (p) { byApi[p.apiId] = p; });
    var addr = o.address ? [o.address.street, o.address.area, o.address.city].filter(Boolean).join(", ") : "";
    var payment = PAY[o.paymentMethod] || o.paymentMethod || "";
    if (o.paymentMethod === "card" && o.paymentStatus === "paid") payment = "Card · paid";
    return {
      id: o.number || String(o.id), apiId: o.id, date: day(o.placedAt), status: o.statusLabel, step: o.stage == null ? -1 : o.stage,
      steps: o.steps, cancelled: o.stage == null,
      items: (o.items || []).map(function (it) {
        var p = byApi[it.productId];
        return [p ? p.id : storeId(it.sku, it.productId), it.quantity, "", { name: it.name, image: it.image, unitPrice: it.unitPrice, total: it.total, build: it.build || null, x: (it.extras || []).map(extraTag(it)) }];
      }),
      payment: payment,
      ship: o.deliveryType === "pickup" ? "Pickup — " + (o.branchName || "branch") + (o.pickupCode ? " · code " + o.pickupCode : "") : "Delivery — " + addr,
      when: o.slotStart ? o.slotStart + (o.slotEnd ? " – " + o.slotEnd.slice(-5) : "") : "As soon as possible",
      totals: { sub: o.subtotal, delivery: o.shippingFee, discount: o.discount, walletUsed: o.walletDiscount || o.walletPaid || 0, gift: o.gift || null, total: o.total },
      raw: o
    };
  }
  function reloadAccount() {
    if (!token()) {
      var ph = previewPhone();
      if (ph) {
        account.me = Object.assign({ phone: ph, name: "", lastName: "" }, people()[ph] || {});
        account.addresses = []; account.favourites = []; account.vouchers = []; account.orders = [];
        // PREVIEW SAMPLE: a preview shopper has a wallet balance and points by default, so the wallet
        // switch at checkout, the points page and the tiers all show. A real account reads its own.
        var LOY = (window.TortaData && window.TortaData.LOYALTY) || {}, tiers = LOY.tiers || [], ago = function (d) { return new Date(Date.now() - d * 864e5).toISOString(); };
        account.wallet = { balance: 350, history: [
          { type: "credit", reason: "Refund for a late delivery", amount: 150, date: ago(6) },
          { type: "credit", reason: "Gift from Torta", amount: 200, date: ago(20) }
        ] };
        account.points = { model: LOY.model || "points_price", points: 4200, lifetimePoints: 4200, tier: tiers[0] || null, tiers: tiers, history: [
          { type: "earn", reason: "Order #10482", points: 2650, date: ago(9) },
          { type: "earn", reason: "Order #10377", points: 1550, date: ago(31) }
        ] };
        // What this shopper bought in this session (previewOrder): orders, wallet spent, points earned
        var ses = previewSession();
        ses.orders.forEach(function (o) {
          var w = o.totals.walletUsed || 0, pts = o.pointsEarned || 0, when = new Date(o.placedAt || Date.now()).toISOString();
          if (w) { account.wallet.balance = Math.max(0, account.wallet.balance - w); account.wallet.history.unshift({ type: "debit", reason: "Order #" + o.id, amount: -w, date: when }); }
          if (pts) { account.points.points += pts; account.points.lifetimePoints += pts; account.points.history.unshift({ type: "earn", reason: "Order #" + o.id, points: pts, date: when }); }
        });
        account.orders = ses.orders.slice().reverse();
      }
      return Promise.resolve();
    }
    return Promise.all([
      get("shop/me"), get("shop/me/addresses"), get("shop/me/favourites"),
      get("shop/me/wallet"), get("shop/me/points"), get("shop/me/vouchers"), get("shop/me/orders?page=1")
    ]).then(function (x) {
      account.me = x[0].data;
      account.addresses = x[1].data.map(addressFromApi);
      account.favourites = x[2].data.map(function (f) { return storeId(f.sku, f.productId); });
      account.wallet = x[3].data;
      account.points = x[4].data;
      account.vouchers = x[5].data;
      account.orders = x[6].data.map(orderView);
    }, function (e) {
      // A token that stopped working is a signed-out visitor, not a broken shop
      if (e.status === 401) { clearSession(); return; }
      throw e;
    });
  }

  /* ---------------- places: the admin's cities, areas and districts ---------------- */
  // Each place keeps its English name (`name`, what the map and the saved location use) and
  // the shopper's (`label`): the Arabic one the admin gave it, else the English. The two reads
  // share ids, so the Arabic one only lends its names.
  var places = null;
  function loadPlaces() {
    if (places) return places;
    var en = api("GET", "public/places"), ar = lang() === "ar" ? get("public/places").catch(function () { return null; }) : Promise.resolve(null);
    places = Promise.all([en, ar]).then(function (x) {
      var arOf = {};
      ((x[1] && x[1].data) || []).forEach(function (c) {
        arOf["c" + c.id] = c.name;
        (c.areas || []).forEach(function (a) {
          arOf["a" + a.id] = a.name;
          (a.districts || []).forEach(function (d) { arOf["d" + d.id] = d.name; });
        });
      });
      function withLabel(p, k) { var ar = arOf[k + p.id]; return { id: p.id, name: p.name, label: ar && ar !== p.name ? ar : p.name }; }
      return (x[0].data || []).map(function (c) {
        var city = withLabel(c, "c");
        city.areas = (c.areas || []).map(function (a) {
          var area = withLabel(a, "a");
          area.districts = (a.districts || []).map(function (d) { return withLabel(d, "d"); });
          return area;
        });
        return city;
      });
    });
    places.catch(function () { places = null; });
    return places;
  }
  // A name as it compares: any script, ignoring case, spaces, punctuation, Arabic short vowels
  // and tatweel, the hamza forms of alef, ta marbuta / ha, alef maqsura / ya, and Arabic digits
  function placeKey(s) {
    return String(s || "").normalize("NFKD").toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627").replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647")
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x660); })
      .replace(/[^\p{L}\p{N}]/gu, "");
  }
  function same(a, b) { var k = placeKey(a); return !!k && k === placeKey(b); }
  // The place a name means: its English or its Arabic name
  function named(list, name) { return (list || []).filter(function (p) { return same(p.name, name) || same(p.label, name); })[0] || null; }
  // The map names a city, area and district; the admin's districts are its own list. The district
  // of the same name wins, else the area's first: the fee is the pin's either way (the quote reads
  // the pin), the district only files the address.
  function placesFor(loc) {
    return loadPlaces().then(function (cities) {
      var city = named(cities, loc.city);
      var area = city && named(city.areas, loc.area);
      if (!area || !area.districts.length) return null;
      return (named(area.districts, loc.district) || area.districts[0]).id;
    });
  }
  // A location's city, area and district as the shopper reads them; a name the admin doesn't
  // have stays as it was given
  function placeLabels(loc, cities) {
    var city = named(cities, loc.city), area = city && named(city.areas, loc.area), dist = area && named(area.districts, loc.district);
    return { city: city ? city.label : loc.city, area: area ? area.label : loc.area, district: dist ? dist.label : loc.district };
  }

  /* ---------------- the basket feed (Open carts) ---------------- */
  function cartRef() {
    var r = null;
    try { r = localStorage.getItem(CART_REF); } catch (e) {}
    if (!r) {
      r = "TRT-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
      try { localStorage.setItem(CART_REF, r); } catch (e) {}
    }
    return r;
  }
  function newCartRef() { try { localStorage.removeItem(CART_REF); } catch (e) {} }
  var feedTimer = null, guestContact = null;
  function lineOf(l) {
    var p = (D.PRODUCTS || []).filter(function (x) { return x.id === l.id; })[0];
    if (!p) return null;
    var msg = /(?:^| · )Message: (.*)$/.exec(l.v || "");
    return { productId: p.apiId, variationId: sizeId(p, l.v), quantity: l.qty, note: msg ? "Cake message: \"" + msg[1] + "\"" : null };
  }
  function feedCart(cart, contact) {
    if (contact) guestContact = contact;
    clearTimeout(feedTimer);
    var lines = (cart || []).map(lineOf).filter(Boolean);
    if (!lines.length) return;
    feedTimer = setTimeout(function () {
      var body = { channel: "web", device: matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop", lines: lines };
      if (guestContact && !signedIn()) body.guest = guestContact;
      api("PUT", "carts/" + cartRef(), body).catch(function (e) {
        // The basket became an order elsewhere (another tab): carry on under a new reference
        if (e.status === 409) { newCartRef(); feedCart(cart); }
      });
    }, 1200);
  }

  /* ---------------- ad attribution ---------------- */
  // The last tagged visit: a page opened from an ad link (utm_source, utm_campaign or a click
  // id). It is kept in this browser with its time, because the admin gives a click credit for
  // seven days (docs/api/performance-marketing.md) — not only in the tab the ad opened. An
  // untagged visit leaves it alone: an organic page view never overtakes an ad click.
  var TAGS = /[?&](utm_source|utm_campaign|fbclid|gclid|ttclid|sccid|msclkid)=[^&]/;
  try {
    if (TAGS.test(location.search || "")) localStorage.setItem(LANDING, JSON.stringify({ landing_page: location.href, clicked_at: new Date().toISOString() }));
  } catch (e) {}
  // The API reads the touch as `last` and its UTM and click id off landing_page's own query
  // string. An order with no tagged visit sends nothing: the API would refuse an empty touch.
  function attribute(orderId) {
    var last = null;
    try { last = JSON.parse(localStorage.getItem(LANDING) || "null"); } catch (e) {}
    if (!last || !last.landing_page) return Promise.resolve();
    return api("POST", "attribution", { orderId: orderId, last: last }).catch(function () { /* attribution never blocks a thank-you page */ });
  }

  // The basket became this order: the admin closes its open cart and credits a recovery
  // send from the last seven days. Read before newCartRef() starts the next basket.
  function converted(orderId) {
    var ref = null;
    try { ref = localStorage.getItem(CART_REF); } catch (e) {}
    if (!ref) return Promise.resolve();
    return api("POST", "carts/converted", { cartReference: ref, orderId: orderId }).catch(function () { /* like attribution, never blocks a thank-you page */ });
  }

  // A sized bundle item is named "Tiramisu Jar (TORTA-J01-1)": the shopper is shown the name alone
  function bundle(b) {
    var bare = function (s) { return typeof s === "string" ? s.replace(/\s*\([A-Z0-9]+(?:-[A-Z0-9]+)+\)$/, "") : s; };
    (b.items || []).forEach(function (it) {
      it.name = it.name && typeof it.name === "object" ? { en: bare(it.name.en), ar: bare(it.name.ar) } : bare(it.name);
    });
    return b;
  }

  /* ---------------- tracking pixels (Performance Marketing → Tracking) ---------------- */
  // The IDs saved in the admin (docs/api/performance-marketing.md §2.3): Meta, TikTok, Google
  // Analytics 4 and Tag Manager, each only when it has an ID. Every page counts a page view;
  // the thank-you page adds the purchase (purchase() below).
  var pixels = null;
  function script(src, inline) {
    var s = document.createElement("script");
    if (src) { s.async = true; s.src = src; } else s.text = inline;
    document.head.appendChild(s);
  }
  function loadPixels() {
    return get("public/marketing/tracking").then(function (r) {
      var t = r.data || {}, w = window;
      pixels = t;
      if (t.metaPixelId) {
        script(null, "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');");
        w.fbq("init", String(t.metaPixelId)); w.fbq("track", "PageView");
      }
      if (t.tiktokPixelId) {
        script(null, "!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie'];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i='https://analytics.tiktok.com/i18n/pixel/events.js';ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement('script');o.type='text/javascript';o.async=!0;o.src=i+'?sdkid='+e+'&lib='+t;var a=d.getElementsByTagName('script')[0];a.parentNode.insertBefore(o,a)};}(window,document,'ttq');");
        w.ttq.load(String(t.tiktokPixelId)); w.ttq.page();
      }
      if (t.ga4MeasurementId || t.gtmContainerId) {
        w.dataLayer = w.dataLayer || [];
        w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
      }
      if (t.ga4MeasurementId) {
        script("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(t.ga4MeasurementId));
        w.gtag("js", new Date()); w.gtag("config", String(t.ga4MeasurementId));
      }
      if (t.gtmContainerId) {
        w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
        script("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(t.gtmContainerId));
      }
    }, function () { pixels = {}; /* no pixel IDs: the store sells the same, it just reports nothing */ });
  }
  // The purchase, once per order (a reload of the thank-you page does not count it again)
  function purchase(order) {
    var key = "ob-torta-tracked-" + order.id;
    try { if (sessionStorage.getItem(key) || localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch (e) {}
    var w = window, cur = (D.CONFIG && D.CONFIG.currency) || "EGP", value = order.value;
    var ids = order.items.map(function (i) { return i.id; });
    if (w.fbq) w.fbq("track", "Purchase", { value: value, currency: cur, content_ids: ids, content_type: "product", num_items: order.items.length }, { eventID: String(order.id) });
    if (w.ttq) w.ttq.track("CompletePayment", { value: value, currency: cur, content_type: "product", contents: order.items.map(function (i) { return { content_id: i.id, content_name: i.name, quantity: i.quantity, price: i.price }; }) });
    if (w.gtag && pixels && pixels.ga4MeasurementId) w.gtag("event", "purchase", { transaction_id: String(order.id), value: value, currency: cur, items: order.items.map(function (i) { return { item_id: i.id, item_name: i.name, quantity: i.quantity, price: i.price }; }) });
    if (w.dataLayer && pixels && pixels.gtmContainerId) w.dataLayer.push({ event: "purchase", ecommerce: { transaction_id: String(order.id), value: value, currency: cur } });
  }

  /* ---------------- the gate ---------------- */
  var queue = [], done = false;
  function run() { done = true; veil(false); queue.splice(0).forEach(function (fn) { fn(); }); }
  function ready(fn) { if (done) fn(); else queue.push(fn); }
  // The veil is CSS on <html>: this script runs in <head>, before there is a body to put a spinner in
  var veilCss = document.createElement("style");
  veilCss.textContent = "html.tl-loading body{visibility:hidden}" +
    "html.tl-loading::after{content:'';position:fixed;top:50%;left:50%;width:28px;height:28px;margin:-14px;border-radius:50%;border:3px solid #B3122B;border-right-color:transparent;animation:tlspin .8s linear infinite}" +
    "@keyframes tlspin{to{transform:rotate(360deg)}}" +
    "#tl-veil{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:var(--bg,#fff);color:var(--text,#222);font:500 15px/1.5 system-ui,sans-serif;text-align:center;padding:24px;visibility:visible}";
  (document.head || document.documentElement).appendChild(veilCss);
  function veil(on, err) {
    var html = document.documentElement;
    if (!on) { html.classList.remove("tl-loading"); return; }
    html.classList.add("tl-loading");
    if (!err) return;
    // The shop could not be reached: say so where the page would be, with a way to try again
    var show = function () {
      html.classList.remove("tl-loading");
      var v = document.createElement("div");
      v.id = "tl-veil";
      v.setAttribute("role", "alert");
      v.innerHTML = '<div><p style="margin:0 0 12px">' + esc(err.message) + '</p><button type="button" style="font:inherit;padding:10px 22px;border-radius:999px;border:0;background:var(--brand,#B3122B);color:#fff;cursor:pointer">Try again</button></div>';
      v.querySelector("button").addEventListener("click", function () { location.reload(); });
      document.body.appendChild(v);
    };
    if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
  }
  veil(true);
  loadCatalogue()
    .then(reloadAccount)
    .then(function () {
      loadPixels();
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
    }, function (e) {
      // A country the admin no longer has: forget the choice and open the store's own country
      if (e.status === 404 && country()) { try { localStorage.removeItem(COUNTRY); } catch (x) {} location.reload(); return; }
      veil(true, e);
    });

  window.TortaLive = {
    ready: ready, api: api, categoryTabs: categoryTabs, account: account, signedIn: signedIn, signIn: signIn, signOut: signOut, previewSignIn: previewSignIn, previewSave: previewSave, previewOrder: previewOrder, isPreview: function () { return !token() && !!previewPhone(); },
    reloadAccount: reloadAccount, places: loadPlaces, placesFor: placesFor, placeLabels: placeLabels, placeKey: placeKey, orderView: orderView, feedCart: feedCart,
    newCartRef: newCartRef, cartRef: cartRef, converted: converted, lineOf: lineOf, sizeId: sizeId, attribute: attribute,
    addressFromApi: addressFromApi, addressToApi: addressToApi, storeId: storeId,
    search: search, optionsOf: optionsOf, txt: txt, pointsOf: pointsOf, quoteLine: quoteLine, purchase: purchase,
    get: get, bundle: bundle, country: country, page: page, richText: richText
  };
})();
