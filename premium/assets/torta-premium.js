/* =====================================================================
   Torta · Premium design layer
   The bespoke moments on top of the OrderBase template:
   - the flavour stage hero (colour field + floating cut-out + handwritten callouts)
   - flavour colour on product pages and category tiles
   Everything reads the live catalogue (window.OB), so dashboard changes show here too.
   ===================================================================== */
// Starts once torta-live.js has the admin's catalogue (and the shopper's account)
TortaLive.ready(function () {
  "use strict";
  var D = window.TortaData, OB = window.OB;
  if (!D || !OB) return;
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SHARED = "../shared/";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function byId(id) { return OB.PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  function raw(id) { return D.PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  var POP = D.POP;

  /* ---------------- hero: isolated desserts on the page background ---------------- */
  // Each slide shows three products from one category as cut-outs floating over a soft wash of the
  // slide colour, each with a small name + price label that opens its product page. Two arrows move
  // between slides; it also advances on its own. The header sits clear on top.
  var SLIDES = [
    { cat: "cakes", tone: "#FF4F81", kicker: "Signature cakes", title: "Cakes that steal the table.", text: "Layered, dripped and finished by hand. Add a message and we’ll pipe it on.", cta: "Shop cakes", ids: ["c05", "c03", "c01"] },
    { cat: "jars", tone: "#FFB21E", kicker: "Dessert jars", title: "Layers you can see.", text: "Eight dessert jars, sealed fresh every morning and ready by the spoonful.", cta: "Shop dessert jars", ids: ["j05", "j01", "j06"] },
    { cat: "petits", tone: "#9B7BFF", kicker: "Petits desserts", title: "Small bites, big finish.", text: "Macarons, éclairs and slices for the table, the office or a quiet treat.", cta: "Shop petits desserts", ids: ["d05", "d01", "d08"] },
    { cat: "biscuits", tone: "#2FC79A", kicker: "Biscuits & cookies", title: "Baked this morning.", text: "Cookies, sablés and maamoul, boxed while they are still warm.", cta: "Shop biscuits", ids: ["b01", "b05", "b06"] }
  ];
  var DELAY = 6500;
  function cut(id) { return SHARED + "img/cutouts/" + id + ".webp"; }
  // three products of the slide's category: the chosen ones first, then others from the same category
  function pick(s) {
    var inCat = OB.PRODUCTS.filter(function (p) { return p.cat === s.cat && !p.soldOut; });
    var out = s.ids.map(byId).filter(function (p) { return p && p.cat === s.cat; });
    inCat.forEach(function (p) { if (out.length < 3 && out.indexOf(p) < 0) out.push(p); });
    return out.slice(0, 3);
  }
  function hero() {
    var host = $("[data-tp-hero]");
    if (!host) return;
    var list = SLIDES.map(function (s) { s.items = pick(s); return s; }).filter(function (s) { return s.items.length; });
    if (!list.length) { host.hidden = true; return; }
    document.documentElement.classList.add("tp-has-hero");
    var i = 0, timer = null;
    var ROLES = ["main", "back", "front"];
    function item(p, n, k) {
      var variable = !!(p.sizes || p.colors);
      return '<a class="tp-item tp-item--' + ROLES[n] + '" href="product.html?id=' + p.id + '">' +
        '<img src="' + cut(p.id) + '" alt=""' + (k ? ' loading="lazy"' : (n ? "" : ' fetchpriority="high"')) + ">" +
        '<span class="tp-note"><span class="tp-note__name">' + esc(p.name) + '</span><span class="tp-note__price">' + (variable ? "<small>From</small> " : "") + esc(OB.money(p.price)) + "</span></span></a>";
    }
    host.innerHTML = '<div class="tp-hero__wash" aria-hidden="true"></div><div class="container tp-hero__inner"><div class="tp-hero__slides">' + list.map(function (s, k) {
      return '<div class="tp-slide' + (k ? "" : " is-on") + '" style="--tone:' + s.tone + '" role="group" aria-roledescription="slide" aria-label="' + (k + 1) + " of " + list.length + ": " + esc(s.kicker) + '"' + (k ? ' aria-hidden="true" inert' : "") + ">" +
        '<div class="tp-slide__copy"><span class="tp-slide__kicker">' + esc(s.kicker) + "</span>" +
        (k ? "<h2" : "<h1") + ' class="tp-slide__title">' + esc(s.title) + (k ? "</h2>" : "</h1>") +
        '<p class="tp-slide__text">' + esc(s.text) + "</p>" +
        '<div class="tp-slide__ctas"><a class="tp-btn" href="shop.html?cat=' + s.cat + '">' + esc(s.cta) + '</a></div></div>' +
        '<div class="tp-stage"><span class="tp-stage__disc" aria-hidden="true"></span>' +
        s.items.map(function (p, n) { return item(p, n, k); }).join("") + "</div></div>";
    }).join("") + "</div>" +
      (list.length > 1 ? '<div class="tp-hero__nav"><button type="button" class="tp-arrow" data-prev aria-label="Previous slide">' + chev(-1) + '</button>' +
        '<span class="tp-hero__count" aria-live="polite"><b data-count>1</b> / ' + list.length + '</span>' +
        '<button type="button" class="tp-arrow" data-next aria-label="Next slide">' + chev(1) + "</button></div>" : "") + "</div>";
    var slides = $$(".tp-slide", host), count = $("[data-count]", host);
    function setTone() { host.style.setProperty("--tone", list[i].tone); }
    function go(k) {
      k = (k + slides.length) % slides.length; if (k === i) return;
      slides[i].classList.toggle("is-on", false); slides[i].setAttribute("aria-hidden", "true"); slides[i].inert = true;
      i = k;
      slides[i].classList.toggle("is-on", true); slides[i].removeAttribute("aria-hidden"); slides[i].inert = false;
      if (count) count.textContent = i + 1;
      setTone(); schedule();
    }
    function paused() { return REDUCED || host.matches(":hover, :focus-within"); }
    function schedule() { clearTimeout(timer); if (slides.length > 1 && !paused()) timer = setTimeout(function () { go(i + 1); }, DELAY); }
    if (slides.length > 1) {
      $("[data-prev]", host).onclick = function () { go(i - 1); };
      $("[data-next]", host).onclick = function () { go(i + 1); };
    }
    host.addEventListener("mouseenter", function () { clearTimeout(timer); });
    host.addEventListener("mouseleave", schedule);
    host.addEventListener("focusin", function () { clearTimeout(timer); });
    host.addEventListener("focusout", function () { setTimeout(schedule, 0); });
    // gentle depth on pointer move
    if (!REDUCED && matchMedia("(pointer: fine)").matches) host.addEventListener("pointermove", function (e) {
      var r = host.getBoundingClientRect();
      host.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      host.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    setTone(); schedule();
    // the header sits clear on top of the hero until the page scrolls
    var hdr = $(".header");
    function measure() { if (hdr) document.documentElement.style.setProperty("--tp-hdr", hdr.offsetHeight + "px"); }
    function onScroll() { document.documentElement.classList.toggle("tp-top", scrollY < 12); }
    measure(); onScroll();
    addEventListener("resize", measure); addEventListener("scroll", onScroll, { passive: true });
    if (window.ResizeObserver && hdr) new ResizeObserver(measure).observe(hdr);
  }
  function chev(d) { return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="' + (d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

  /* ---------------- flavour colour on product pages ---------------- */
  function productTone() {
    if (document.body.getAttribute("data-page") !== "product") return;
    var id = new URLSearchParams(location.search).get("id"), r = raw(id) || D.PRODUCTS[0];
    document.documentElement.style.setProperty("--tone", r.tone);
    document.body.classList.add("tp-toned");
    var pdImg = $("[data-tp-pd-img]");
    if (pdImg) {
      var tried = false;
      pdImg.onerror = function () {
        var g = $(".gallery__main img");
        if (!tried && g && g.src) { tried = true; pdImg.parentNode.classList.add("is-photo"); pdImg.src = g.src; return; }
        var sec = pdImg.closest(".tp-pd"); if (sec) sec.classList.add("tp-pd--noimg");
      };
      pdImg.src = SHARED + "img/cutouts/" + r.id + ".webp"; pdImg.alt = r.name || "";
    }
    // what's inside: name each block; without layers the first block only repeats the description, so hide it
    var ing = $("[data-ingredients]"), box = $(".tp-pd__inside");
    if (ing && box) {
      var blocks = $$(".tn__block", ing);
      blocks.forEach(function (bl) {
        if (bl.classList.contains("nf")) bl.classList.add("tp-b-nf");
        else if (bl.querySelector(".tn__layers")) bl.classList.add("tp-b-layers");
        else if (bl.classList.contains("tn__kcal")) bl.classList.add("tp-b-kcal");
        else if (bl.querySelector(".tn__chips, .tn__note")) bl.classList.add("tp-b-alg");
        else { bl.hidden = true; box.classList.add("tp-pd__inside--nolayers"); }
      });
    }
  }

  /* ---------------- category tiles: each counter in its own colour ---------------- */
  function catTones() {
    var map = {}; D.CATEGORIES.forEach(function (c) { map[c.slug] = c; });
    $$('a[href*="shop.html?cat="]').forEach(function (a) {
      var m = a.getAttribute("href").match(/cat=([a-z]+)/), c = m && map[m[1]];
      if (c && !a.classList.contains("tp-catcard") && a.closest(".cats-tiles, .cats-grid, .cats, .cats-rail, .cat-page")) { a.style.setProperty("--tone", c.tone); a.style.setProperty("--tint", c.tint); a.classList.add("tp-cat"); }
    });
  }

  /* ---------------- home categories: cut-outs in soft circles, name centred below ---------------- */
  var CAT_CUT = { cakes: "c01", jars: "j02", biscuits: "b01", petits: "d05", gifts: "g01" };
  function catCards() {
    var box = $("[data-cats-tiles]");
    if (!box || box.classList.contains("tp-cats")) return;
    box.classList.add("tp-cats");
    box.innerHTML = D.CATEGORIES.map(function (c) {
      return '<a class="tp-catcard" href="shop.html?cat=' + c.slug + '"><span class="tp-catcard__img"><img src="' + SHARED + "img/cutouts/" + (CAT_CUT[c.slug] || "c01") + '.webp" alt="" loading="lazy"></span>' +
        '<span class="tp-catcard__name">' + esc(c.name) + "</span></a>";
    }).join("");
  }


  /* ---------- About page: vertical scroll drives the journey sideways ---------- */
  function journey() {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    $$("[data-tp-hscroll]").forEach(function (sec) {
      var track = $("[data-tp-track]", sec), bar = $("[data-tp-bar]", sec), cards = $$(".tp-jcard", sec), pinned = false, dist = 0, ticking = false;
      function layout() {
        pinned = !reduce && window.innerWidth > 900;
        sec.classList.toggle("is-pinned", pinned);
        track.style.transform = "";
        if (pinned) { dist = Math.max(0, track.scrollWidth - window.innerWidth); sec.style.height = (dist + window.innerHeight) + "px"; }
        else sec.style.height = "";
        tick();
      }
      function tick() {
        ticking = false;
        var k;
        if (pinned) {
          k = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / Math.max(1, dist)));
          track.style.transform = "translate3d(" + (-k * dist).toFixed(1) + "px,0,0)";
        } else {
          var m = track.scrollWidth - track.clientWidth; k = m > 0 ? track.scrollLeft / m : 0;
        }
        if (bar) bar.style.transform = "scaleX(" + k.toFixed(3) + ")";
        var vw = window.innerWidth;
        cards.forEach(function (c) { var r = c.getBoundingClientRect(); if (r.left < vw * 0.9 && r.right > 0) c.classList.add("is-in"); });
      }
      function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
      addEventListener("scroll", onScroll, { passive: true });
      track.addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", layout);
      $$("img", track).forEach(function (im) { if (!im.complete) im.addEventListener("load", layout); });
      layout();
    });
    var nums = $$("[data-tp-count]");
    if (!nums.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target);
        var el = e.target, to = +el.dataset.tpCount, t0 = null;
        if (reduce) return;
        (function step(t) { t0 = t0 || t; var q = Math.min(1, (t - t0) / 1300); el.textContent = Math.round(to * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(step); })(performance.now());
      });
    }, { threshold: .6 });
    nums.forEach(function (n) { io.observe(n); });
  }
  function boot() { journey(); hero(); productTone(); catCards(); catTones(); setTimeout(function () { catCards(); catTones(); }, 400); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
});
