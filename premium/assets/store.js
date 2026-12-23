/*
 * store.js — Torta Pâtisserie (OrderBase Basic design).
 * Builds window.OB_STORE from TortaData once ../shared/torta-live.js has filled it from the
 * Orderbase admin: prices, sold-out flags, the flash sale, delivery fees and the announcement
 * are the admin's. The demo control layer (../shared/torta-control.js) only switches features.
 * app.js reads OB_STORE before it renders anything; store-media.js puts the images in.
 *   config      brand, logo, currency, delivery fee, contact (merged into app.js CONFIG)
 *   categories  [{ slug, name, icon, subs, menu, img, line }]
 *   products    [{ id, name, cat, sub, price, old, rating, reviews, badge, sizes?, sizeX?, desc, short,
 *                  allergens, kcal, layers, soldOut, flash, img, images }]
 *   promoCodes  {CODE: {type, value}} (replaces app.js PROMO_CODES)
 *   banners     hero / promo / brand images (TortaData.BANNERS, TortaData.BRAND_IMAGES) · reviews
 *   branches    {City: {Area: [{ name, addr, hours }]}}
 * Every image comes from TortaData (paths there are relative to shared/); nothing here names a file.
 * Missing images fall back: category → its first product photo; banners → product photos.
 */
// Starts once torta-live.js has the admin's catalogue (and the shopper's account)
TortaLive.ready(function () {
  "use strict";
  var D = window.TortaData;
  if (!D) return;
  var SHARED = "../shared/";
  // TortaData paths are relative to shared/ ("img/products/c01.jpg"); absolute URLs pass through
  function src(x) {
    if (!x) return "";
    if (typeof x === "object") x = x.src || x.img || x.url || "";
    if (!x) return "";
    return /^(https?:|data:|\/|\.\.\/)/.test(x) ? x : SHARED + x;
  }
  function srcs(a) { return (a || []).map(src).filter(Boolean); }
  var cfg = D.CONFIG;
  var list = D.PRODUCTS;
  var ICONS = { cakes: "star", jars: "sparkle", biscuits: "box", petits: "heart", gifts: "gift" };
  var catName = {};
  D.CATEGORIES.forEach(function (c) { catName[c.slug] = c.name; });

  var products = list.map(function (p) {
    var img = src(p.img), images = srcs(p.images);
    if (!images.length && img) images = [img];
    var q = {
      id: p.id, name: p.name, cat: p.cat, sub: p.sub, price: p.price, old: p.old || 0,
      rating: p.rating, reviews: p.reviews, badge: p.badge || "",
      desc: p.desc, descHtml: p.descHtml || "", short: p.short, allergens: p.allergens || [], kcal: p.kcal || 0, layers: p.layers || [],
      soldOut: !!p.soldOut, flash: !!p.flash, featured: !!p.featured,
      img: img || images[0] || "", images: images,
      tone: p.tone || "", cutout: p.cleanCut ? src(p.cutout) : "",
      apiId: p.apiId, sku: p.sku, art: p.art, subSlug: p.subSlug || "",
      related: p.related, extras: p.extras, options: p.options,
      aiImages: srcs(p.aiImages), benefits: p.benefits || [], howToStore: p.howToStore || [], faqs: p.faqs || [], facts: p.facts || [],
      badgeStyle: p.badgeStyle || null, dietary: p.dietary || [], nutrition: p.nutrition || null, ratingCounts: p.ratingCounts || null
    };
    if (p.sizes) { q.sizes = p.sizes.slice(); q.sizeX = (p.sizeX || []).slice(); q.sizeIds = (p.sizeIds || []).slice(); }
    return q;
  });
  // Featured products (dashboard) lead every list
  products.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });

  var reviews = (D.REVIEWS || []).map(function (r) {
    var p = D.PRODUCTS.filter(function (x) { return x.id === r.product; })[0];
    return { name: r.name, text: r.text, rating: r.rating, meta: r.meta || (p ? p.name : "") };
  });

  // Banners: TortaData.BANNERS as a list (strings or { src, kind: "hero"|"promo", link, alt })
  // or as { hero: [...], promo: [...] }. Brand / lifestyle images: TortaData.BRAND_IMAGES.
  var B = D.BANNERS || [], hero = [], promo = [], info = [];
  function kindOf(b) { return typeof b === "object" && b ? String(b.kind || b.type || "") : ""; }
  if (Array.isArray(B)) {
    B.forEach(function (b) { (/promo/i.test(kindOf(b)) ? promo : hero).push(b); });
  } else { hero = B.hero || B.banners || []; promo = B.promo || B.promos || []; }
  if (!promo.length) promo = hero;
  if (!hero.length) hero = promo;
  hero.concat(promo).forEach(function (b) { if (b && typeof b === "object" && (b.link || b.alt)) info.push({ src: src(b), link: b.link || "", alt: b.alt || "", art: !!b.art }); });
  var banners = srcs(hero), promos = srcs(promo), brandImages = srcs(D.BRAND_IMAGES);
  if (!brandImages.length) brandImages = promos.length ? promos : banners;
  function catImg(c) {
    var own = src(c.img || c.image);
    if (own) return own;
    for (var i = 0; i < products.length; i++) if (products[i].cat === c.slug && products[i].img) return products[i].img;
    return "";
  }

  var branches = {};
  Object.keys(D.BRANCHES).forEach(function (city) {
    branches[city] = {};
    Object.keys(D.BRANCHES[city]).forEach(function (area) {
      branches[city][area] = D.BRANCHES[city][area].map(function (b) { return { id: b.id, name: b.name, addr: b.addr, hours: b.hours, phone: b.phone, lat: b.lat, lng: b.lng, pickup: b.pickup, delivery: b.delivery, openNow: b.openNow, type: "branch" }; });
    });
  });

  // Homepage "About us / Explore branches" story band (vertical scroll drives the panels sideways)
  var BR = (D.BRANCH_LIST || []).slice().sort(function (a, b) { return b.isMain - a.isMain; }), BN = BR.slice(0, 5).map(function (b) { return b.name; });
  var branchesSay = BR.length === 1 ? "One branch, one kitchen." : BR.length + " branches, one kitchen.";
  var STORY = {
    eyebrow: "Our story",
    title: "Baked by hand in Cairo since 2012.",
    text: "Torta started as one counter in Zamalek with three cakes on the menu. Today we bake every morning for our branches and same-day delivery.",
    chapters: [
      { kind: "photo", image: "../shared/img/brand/brand-kitchen.jpg", eyebrow: "How we bake", title: "Small batches, finished by hand.",
        text: "Sponges come out of the oven before sunrise, creams are whipped to order and every cake is decorated by a pâtissier.",
        badges: ["Real butter", "Belgian chocolate", "No preservatives", "Seasonal fruit"] },
      { kind: "stats", eyebrow: "In numbers", title: "Loved across Cairo.", image: "../shared/img/cutouts/c01.webp",
        stats: [{ value: 12, label: "Years of baking" }, { value: BR.length, label: "Branches", live: true }, { value: products.length, label: "Products", live: true }, { value: 96, suffix: "%", label: "Recommend us" }] },
      { kind: "photo", image: "../shared/img/brand/brand-shop.jpg", eyebrow: "Visit us", title: branchesSay, live: true,
        text: "Order online and collect in store, or let us deliver to your door.",
        badges: BN.slice(0, 4) },
      { kind: "cta", eyebrow: "Come say hi", title: "Taste it fresh.",
        links: [{ label: "About us", href: "about.html" }, { label: "Explore branches", href: "branches.html" }],
        badges: BN }
    ]
  };

  window.OB_STORE = {
    story: STORY,
    config: {
      brand: cfg.brand || "Torta",
      tagline: cfg.tagline || "Pâtisserie · Cairo",
      // The admin's logos (Settings → General); none set and the header writes the brand's name
      logo: cfg.logo || null,
      logoDark: cfg.logoDark || null,
      currency: cfg.currency || "EGP",
      deliveryFee: cfg.deliveryFee,
      freeShippingAt: cfg.freeShippingAt,
      announcement: cfg.announcement,
      phone: cfg.phone,
      email: cfg.email,
      walletStart: 0,
      pointsStart: 0,
      pointsPerCurrency: 10,
      askLocation: true
    },
    categories: D.CATEGORIES.map(function (c) {
      return { slug: c.slug, name: c.name, line: c.line, subs: c.subs.slice(), subList: (c.subList || []).slice(), n: c.n || 0, menu: c.subs.length > 1, icon: ICONS[c.slug] || "tag", img: catImg(c) };
    }),
    products: products,
    promoCodes: D.PROMO_CODES,
    // Hero slides take the hero banners; promo tiles and sign-in art take the promo ones
    banners: banners,
    promos: promos,
    bannerInfo: info,
    brandImages: brandImages,
    reviews: reviews,
    branches: branches,
    pageImages: { contact: brandImages[0] || banners[0] || "" },
    catName: catName
  };
});
