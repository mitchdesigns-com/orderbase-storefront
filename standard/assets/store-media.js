/*
 * store-media.js — Torta Pâtisserie (OrderBase Basic design).
 * Puts the store's images (../shared/img) into the template's placeholders (.ph boxes) and fills
 * product descriptions. Data comes from assets/store.js (window.OB_STORE).
 * Runs after app.js and keeps watching, so drawers, shelves and re-renders get images too.
 *
 * Where each image comes from:
 *   link to product.html?id=…      → that product's first image
 *   cart / checkout line           → product matched by name
 *   link to shop.html?cat=…        → category image (or its first product's image)
 *   hero slides                    → hero-1..3 (rotating)
 *   promo tiles, auth art          → promo-1..3 (rotating)
 *   other content placeholders     → brand images, then banners
 */
// Starts once torta-live.js has the admin's catalogue (and the shopper's account)
TortaLive.ready(function () {
  "use strict";
  var S = window.OB_STORE;
  if (!S) return;
  var products = S.products || [], cats = S.categories || [];
  var byId = {}, byName = {}, catBySlug = {};
  products.forEach(function (p) { byId[p.id] = p; byName[String(p.name).trim().toLowerCase()] = p; });
  cats.forEach(function (c) { catBySlug[c.slug] = c; });

  function imgOf(p) { return p ? p.img || (p.images && p.images[0]) || "" : ""; }
  function catImg(slug) {
    var c = catBySlug[slug];
    if (c && c.img) return c.img;
    for (var i = 0; i < products.length; i++) if (products[i].cat === slug && imgOf(products[i])) return imgOf(products[i]);
    return "";
  }
  var productPics = products.map(imgOf).filter(Boolean);
  var banners = (S.banners && S.banners.length) ? S.banners : productPics;
  var brand = (S.brandImages && S.brandImages.length) ? S.brandImages : banners;
  var bannerIdx = 0, brandIdx = 0;
  function nextBanner() { return banners.length ? banners[bannerIdx++ % banners.length] : ""; }
  var promos = (S.promos && S.promos.length) ? S.promos : banners, promoIdx = 0;
  function nextPromo() { return promos.length ? promos[promoIdx++ % promos.length] : ""; }
  function bannerFor(ph) { return ph.closest(".promo-tile, .auth__art") ? nextPromo() : nextBanner(); }
  var bannerInfo = {};
  (S.bannerInfo || []).forEach(function (b) { bannerInfo[b.src] = b; });
  // Artwork banners have their own text: hide the tile / slide copy and use the banner's own link
  function dressBanner(ph, src) {
    var info = bannerInfo[src];
    if (!info) return;
    var box = ph.closest(".promo-tile, .ov-slide, .hero__slide, .mega__promo") || ph.parentElement;
    if (info.art && box) box.classList.add("is-art");
    // absolute URL: a relative one in a custom property resolves against the stylesheet, not the page
    if (info.art) ph.style.setProperty("--art-src", 'url("' + new URL(src, location.href).href + '")');
    var a = ph.closest("a[href]") || (box && box.querySelector("a[href]"));
    if (info.link && a) a.setAttribute("href", info.link);
    if (info.art && a && !a.getAttribute("aria-label")) a.setAttribute("aria-label", info.alt || "See the offer");
  }
  function nextBrand() { return brand.length ? brand[brandIdx++ % brand.length] : ""; }

  function put(ph, src, alt) {
    ph.setAttribute("data-obm", "1");
    if (!src || ph.querySelector(":scope > img")) return;
    var img = new Image();
    // The template fades photos in with .is-loaded (styles.css: .ph > img.is-loaded)
    img.onload = function () { img.classList.add("is-loaded"); };
    img.src = src;
    img.alt = alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    ph.appendChild(img);
    ph.classList.add("ph--photo");
  }
  function param(k) { return new URLSearchParams(location.search).get(k); }

  var BANNER_SEL = ".hero__bg, .ov-slide__bg, .promo-tile, .mega__promo, .auth__art";
  // The hero layout on screen gets banners 1, 2, 3… in its own order (slides, then side tiles),
  // so the banner order set in the generator is what visitors see. Hidden hero layouts and the
  // mega menu's promo tiles share the rotation after that.
  function heroFirst() {
    var heroes = document.querySelectorAll("[data-hero-v]");
    for (var i = 0; i < heroes.length; i++) {
      if (!heroes[i].getClientRects().length) continue;
      var spots = heroes[i].querySelectorAll(".ph:not([data-obm])");
      for (var j = 0; j < spots.length; j++) {
        if (spots[j].closest(BANNER_SEL) && !spots[j].closest(".hero-3d__product")) { var bsrc = bannerFor(spots[j]); put(spots[j], bsrc, ""); dressBanner(spots[j], bsrc); spots[j].querySelector("img") && (spots[j].querySelector("img").loading = "eager"); }
      }
      return;
    }
  }
  function fill(root) {
    var list = (root || document).querySelectorAll(".ph:not([data-obm])");
    for (var i = 0; i < list.length; i++) {
      var ph = list[i];
      if (ph.closest("[data-gallery-main], [data-gallery-thumbs], .review__who, .order-thumbs")) { ph.setAttribute("data-obm", "1"); continue; }
      if (ph.closest(".hero-3d__product")) { put(ph, imgOf(hero3dProduct(ph)), ""); continue; }
      if (ph.closest(BANNER_SEL)) { var bs = bannerFor(ph); put(ph, bs, ""); dressBanner(ph, bs); continue; }
      var a = ph.closest("a[href]"), href = a ? a.getAttribute("href") : "";
      var m = href.match(/product\.html\?id=([^&#]+)/);
      if (m) { var p = byId[decodeURIComponent(m[1])]; put(ph, imgOf(p), p && p.name); continue; }
      var c = href.match(/shop\.html\?cat=([^&#]+)/);
      if (c) { put(ph, catImg(decodeURIComponent(c[1])), ""); continue; }
      var line = ph.closest(".line");
      if (line) {
        var n = line.querySelector(".line__name");
        var lp = byId[line.getAttribute("data-line-id")] || (n && byName[n.textContent.trim().toLowerCase()]);
        put(ph, imgOf(lp), lp && lp.name);
        continue;
      }
      if (ph.closest("main")) { put(ph, nextBrand(), ""); continue; }
      ph.setAttribute("data-obm", "1");
    }
  }
  // 3D hero: each product stage matches the copy slide (and its product link) at the same index.
  function hero3dProduct(ph) {
    var stage = ph.closest(".hero-3d__product");
    var all = Array.prototype.slice.call(document.querySelectorAll(".hero-3d__product"));
    var texts = document.querySelectorAll(".hero-3d__text");
    var i = all.indexOf(stage);
    var link = texts[i] && texts[i].querySelector('a[href*="product.html?id="]');
    var id = link && (link.getAttribute("href").match(/id=([^&#]+)/) || [])[1];
    return byId[id] || products[i] || null;
  }

  function productPage() {
    if (document.body.dataset.page !== "product") return;
    var p = byId[param("id")] || products[0];
    if (!p) return;
    var pics = (p.images && p.images.length) ? p.images : (p.img ? [p.img] : []);
    var main = document.querySelector("[data-gallery-main] .ph");
    var wrap = document.querySelector("[data-gallery-thumbs]");
    if (pics.length && main) {
      put(main, pics[0], p.name);
      // One thumbnail per photo: the page has one to start with, the rest are copies of it
      var first = wrap && wrap.querySelector("button");
      for (var n = wrap ? wrap.querySelectorAll("button").length : 0; first && n < pics.length; n++) {
        var copy = first.cloneNode(true);
        copy.classList.remove("is-active");
        copy.setAttribute("aria-label", "Image " + (n + 1));
        copy.querySelectorAll("img").forEach(function (x) { x.remove(); });
        copy.querySelectorAll(".ph").forEach(function (x) { x.classList.add("is-in"); x.removeAttribute("data-obm"); });
        wrap.appendChild(copy);
      }
      var thumbs = wrap ? wrap.querySelectorAll("button") : [];
      thumbs.forEach(function (t, i) {
        var tph = t.querySelector(".ph");
        if (i >= pics.length) { t.hidden = true; return; }
        if (tph) put(tph, pics[i], "");
        t.addEventListener("click", function () {
          thumbs.forEach(function (x) { x.classList.toggle("is-active", x === t); });
          var im = main.querySelector("img"); if (im) im.src = pics[i];
        });
      });
      if (wrap) {
        wrap.hidden = pics.length < 2;
        if (wrap.parentElement) wrap.parentElement.classList.toggle("gallery--single", pics.length < 2);
      }
    }
    facts(p);
    benefits(p);
    if (p.desc) {
      var h1 = document.querySelector("h1[data-p-name]");
      var short = h1 && h1.nextElementSibling;
      if (short && short.tagName === "P") short.textContent = p.desc.length > 220 ? p.desc.slice(0, 217).trim() + "…" : p.desc;
      var panel = document.querySelector("[data-ptab-panel]");
      // The admin's own headings, paragraphs and lists (cleaned in torta-live.js), else the plain text
      if (panel) {
        if (p.descHtml) panel.innerHTML = p.descHtml;
        else panel.innerHTML = "<p></p>", panel.firstChild.textContent = p.desc;
        panel.classList.add("pdesc-rich");
      }
    }
    howToStore(p);
    productFaqs(p);
  }
  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text != null) x.textContent = text;
    return x;
  }
  // Descriptive options (Flavour: Orange) under the choices: told, never picked
  function facts(p) {
    var opts = document.querySelector("[data-p-opts]");
    if (!opts || !p.facts.length) return;
    var dl = el("dl", "pfacts");
    p.facts.forEach(function (f) {
      var row = dl.appendChild(el("div", "pfacts__row"));
      row.appendChild(el("dt", null, f.name));
      row.appendChild(el("dd", null, f.values.join(", ")));
    });
    // Told, not picked: below the button, so the choices and Add to cart stay together
    var buy = opts.parentNode.querySelector(".pdp__buy");
    (buy || opts).parentNode.insertBefore(dl, (buy || opts).nextSibling);
  }
  // Benefits under the buy buttons: icon, title and tagline, in the admin's order
  function benefits(p) {
    var buy = document.querySelector(".pdp__buy");
    if (!buy || !p.benefits.length) return;
    var after = buy.parentNode.querySelector(".pdp-deliver, .tp-deliver") || buy;
    var ul = el("ul", "pbenefits");
    p.benefits.forEach(function (b) {
      var li = ul.appendChild(el("li", "pbenefits__item"));
      if (b.icon) { var im = li.appendChild(el("img", "pbenefits__ico")); im.src = b.icon; im.alt = ""; im.loading = "lazy"; }
      else li.appendChild(el("span", "pbenefits__ico pbenefits__ico--mark")).setAttribute("aria-hidden", "true");
      var txt = li.appendChild(el("span", "pbenefits__text"));
      txt.appendChild(el("b", null, b.title));
      if (b.tagline) txt.appendChild(el("small", null, b.tagline));
    });
    after.parentNode.insertBefore(ul, after.nextSibling);
  }
  // How to store: a list under the description
  function howToStore(p) {
    var panel = document.querySelector("[data-ptab-panel]");
    if (!panel || !p.howToStore.length) return;
    var box = el("div", "pstore");
    box.appendChild(el("h3", "pstore__h", "How to store"));
    var ul = box.appendChild(el("ul"));
    p.howToStore.forEach(function (s) { ul.appendChild(el("li", null, s)); });
    panel.appendChild(box);
  }
  // The product's own questions, above the store-wide delivery ones; the first is open
  function productFaqs(p) {
    var list = document.querySelector("#faq .pfaq__list");
    if (!list || !p.faqs.length) return;
    var sample = list.querySelector("details.acc summary > [data-i], details.acc summary > svg, details.acc summary > span");
    list.querySelectorAll("details[open]").forEach(function (d) { d.open = false; });
    var at = list.firstChild;
    p.faqs.forEach(function (f, i) {
      var d = el("details", "acc acc--product");
      if (!i) d.open = true;
      var sum = d.appendChild(el("summary", null, f.question));
      if (sample) sum.appendChild(sample.cloneNode(true));
      d.insertAdjacentHTML("beforeend", /^<(p|ul|ol|h[2-4])>/.test(f.answerHtml) ? f.answerHtml : "<p>" + f.answerHtml + "</p>");
      list.insertBefore(d, at);
    });
  }

  // Brush highlights: first word from S.config.brush.words found in each headline gets a painted
  // stroke behind it (see .brush in styles.css). Colours alternate brand / alt; one per headline.
  var brushWords = ((S.config && S.config.brush && S.config.brush.words) || []).filter(Boolean);
  var brushRe = brushWords.length ? new RegExp("(^|[^\\w-])(" + brushWords.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"); }).join("|") + ")(?![\\w-])", "i") : null;
  var brushN = 0;
  function brush(root) {
    if (!brushRe) return;
    root.querySelectorAll("h1, h2").forEach(function (h) {
      if (h.dataset.brushed || h.closest(".pcard, .pdp, .modal, .drawer, .pdesc-rich, [data-p-name]") || h.hasAttribute("data-p-name")) return;
      h.dataset.brushed = "1";
      var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), t;
      while ((t = walker.nextNode())) {
        var m = brushRe.exec(t.nodeValue);
        if (!m) continue;
        var start = m.index + m[1].length, word = m[2];
        var after = t.splitText(start); after.nodeValue = after.nodeValue.slice(word.length);
        var span = document.createElement("span");
        span.className = "brush" + (brushN++ % 2 ? " brush--alt" : "");
        span.textContent = word;
        t.parentNode.insertBefore(span, after);
        break;
      }
    });
  }

  // Claim pills: the store's own words (S.config.claims), each row repeated once for a seamless loop
  var claims = (S.config && S.config.claims) || [];
  if (claims.length) {
    document.querySelectorAll("[data-claims]").forEach(function (row, i) {
      var words = i % 2 ? claims.slice().reverse() : claims;
      var html = words.map(function (w) { var s = document.createElement("span"); s.textContent = w; return s.outerHTML; }).join("");
      row.innerHTML = html + html;
      row.dataset.looped = "1";
    });
  }

  productPage();
  brush(document);
  heroFirst();
  fill(document);
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; brush(document); fill(document); });
  }).observe(document.body, { childList: true, subtree: true });
});
