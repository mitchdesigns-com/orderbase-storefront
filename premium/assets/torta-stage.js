/* =====================================================================
   Torta · Premium home stage
   One cake carries the page:
   - the hero: the cake sits inside a ribbon that wraps around it (a marquee
     on a tilted ring, half behind the cake, half in front)
   - on scroll the same cake lifts out of the ribbon, turns in 3D and lands
     in the lineup, a pinned stage where each scroll step turns the cake on
     its stand to show the next signature cake, with its colour, its name
     set large behind it and its own ingredients on the ribbon
   - the counter: one colour card per category, the product standing out of it
   - two crossing ribbons of product names
   Everything is computed from scroll position, so it plays backwards too.
   Products, prices, names and descriptions come from the live catalogue
   (window.OB), so the shop's dashboard changes show here.
   ===================================================================== */
TortaLive.ready(function () {
  "use strict";
  var OB = window.OB, D = window.TortaData;
  var heroEl = document.querySelector("[data-st-hero]");
  if (!OB || !heroEl) return;
  var doc = document.documentElement;
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var RTL = doc.dir === "rtl";
  var T = function (s) { return window.TortaI18n ? TortaI18n.t(s) : s; };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mix(a, b, t) { a = hex(a); b = hex(b); return "rgb(" + a.map(function (v, i) { return Math.round(lerp(v, b[i], t)); }).join(",") + ")"; }
  function byId(id) { return OB.PRODUCTS.filter(function (p) { return p.id === id && !p.soldOut; })[0]; }
  // A real cutout (transparent background), not a photograph uploaded in its place
  function clean(p) { return /\/cutouts\//.test(p.cutout || ""); }
  function cutOf(p) { return p.cutout || "../shared/img/cutouts/" + p.id + ".webp"; }
  function from(p) { return ((p.sizes && p.sizes.length > 1) ? T("From") + " " : "") + OB.money(p.price); }
  // The ribbon's words: the product's own description, cut at its commas and "and"s
  function phrases(desc) {
    return String(desc || "").replace(/[.。]\s*$/, "").split(/,\s*|\s+and\s+|\s*،\s*/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s.length < 48; }).slice(0, 4);
  }
  function ribbonText(list) { return list.map(function (s) { return RTL ? s : s.toUpperCase(); }).join("  ✦  ") + "  ✦  "; }

  /* ---------------- the cakes ---------------- */
  var LOOKS = {
    c05: { bg: "#FFD6E0", deep: "#F7A3BA", fg: "#3D0D1E", band: "#E0195A", bandText: "#FFF4EA", word: "Strawberry" },
    c01: { bg: "#3B1F1C", deep: "#63372F", fg: "#FFF1E3", band: "#FFB21E", bandText: "#3B1F1C", word: "Chocolate" },
    c03: { bg: "#DDEBC6", deep: "#BDD59A", fg: "#1F310D", band: "#4E7A27", bandText: "#F4FBE8", word: "Pistachio" },
    c04: { bg: "#F8CF96", deep: "#EDB062", fg: "#3C1E06", band: "#7A3F0C", bandText: "#FFF1DE", word: "Lotus" },
    c08: { bg: "#EAD5C0", deep: "#D8B796", fg: "#33200F", band: "#5B3418", bandText: "#FBEFE2", word: "Hazelnut" }
  };
  var SPARE = [
    { bg: "#E4DBFF", deep: "#C7B6FF", fg: "#24154D", band: "#5B3FD1", bandText: "#F4F0FF" },
    { bg: "#FFE3B8", deep: "#FFC871", fg: "#3A2300", band: "#C46A00", bandText: "#FFF6E6" }
  ];
  var lineup = ["c05", "c01", "c03", "c04"].map(byId).filter(Boolean);
  OB.PRODUCTS.forEach(function (p) { if (lineup.length < 4 && p.cat === "cakes" && !p.soldOut && lineup.indexOf(p) < 0) lineup.push(p); });
  if (!lineup.length) lineup = OB.PRODUCTS.filter(function (p) { return !p.soldOut; }).slice(0, 4);
  lineup = lineup.map(function (p, i) {
    var l = LOOKS[p.id] || SPARE[i % SPARE.length];
    return { p: p, look: l, word: T(l.word || p.name.split(" ")[0]) };
  });
  var hero = lineup[0];

  /* ---------------- the ribbon: a marquee on a tilted ring ---------------- */
  // Two SVG layers share one ring: the back half sits behind the cake, the front half in front.
  // The words are sized so a whole number of repeats fills the ring, then written twice and slid
  // by one ring's length, so the loop never jumps.
  var ringSeq = 0;
  function Ring(stage) {
    var id = "st-ring-" + (++ringSeq), CX = 500, CY = 610, RX = 486, RY = 132;
    var d = "M" + (CX - RX) + "," + CY + " A" + RX + "," + RY + " 0 0 0 " + (CX + RX) + "," + CY + " A" + RX + "," + RY + " 0 0 0 " + (CX - RX) + "," + CY;
    function layer(half) {
      var clip = half === "back" ? '<rect x="-200" y="-400" width="1400" height="' + (CY + 400) + '"/>' : '<rect x="-200" y="' + CY + '" width="1400" height="800"/>';
      return '<svg class="st-ring st-ring--' + half + '" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">' +
        '<defs><path id="' + id + "-" + half + '" d="' + d + '"/><clipPath id="' + id + "-" + half + '-c">' + clip + "</clipPath></defs>" +
        '<g transform="rotate(' + (RTL ? 7 : -7) + " " + CX + " " + CY + ')"><g clip-path="url(#' + id + "-" + half + '-c)">' +
        '<use href="#' + id + "-" + half + '" class="st-ring__edge"/><use href="#' + id + "-" + half + '" class="st-ring__band"/>' +
        '<text class="st-ring__text" dominant-baseline="central" direction="ltr"><textPath href="#' + id + "-" + half + '"></textPath></text></g></g></svg>';
    }
    stage.insertAdjacentHTML("afterbegin", layer("back"));
    stage.insertAdjacentHTML("beforeend", layer("front"));
    var svgs = $$(":scope > .st-ring", stage), paths = svgs.map(function (s) { return $("path", s); }), tps = svgs.map(function (s) { return $("textPath", s); }), texts = svgs.map(function (s) { return $("text", s); });
    var L = paths[0].getTotalLength(), phase = 0, size = 30, current = "";
    function set(str) {
      if (str === current) return;
      current = str;
      // one repeat at the base size, then a font size that makes a whole number of repeats fill the ring
      texts.forEach(function (t) { t.style.fontSize = "30px"; });
      tps.forEach(function (tp) { tp.textContent = str; });
      var w = texts[0].getComputedTextLength() || 1, k = Math.max(1, Math.round(L / w));
      size = 30 * L / (k * w);
      var full = new Array(2 * k + 1).join(str);
      texts.forEach(function (t) { t.style.fontSize = size.toFixed(3) + "px"; });
      tps.forEach(function (tp) { tp.textContent = full; });
    }
    function tick(dt, boost) {
      phase = (phase + dt * (46 + boost)) % L;
      var off = (-L + phase).toFixed(2);
      tps.forEach(function (tp) { tp.setAttribute("startOffset", off); });
    }
    function colours(band, text) { svgs.forEach(function (s) { s.style.setProperty("--band", band); s.style.setProperty("--band-text", text); }); }
    return { set: set, tick: tick, colours: colours, els: svgs };
  }

  // A cake with depth: the cutout stacked a few times along Z, so turning it shows its thickness
  function puck(p, eager) {
    var src = esc(cutOf(p)), n = 9, out = "";
    for (var i = n - 1; i >= 0; i--) out += '<img src="' + src + '" alt="' + (i ? "" : esc(p.name)) + '"' + (i ? ' aria-hidden="true" class="st-puck__back"' : "") + (eager ? ' fetchpriority="high"' : ' loading="eager"') + ' style="transform:translateZ(' + ((n / 2 - i) * 1.7).toFixed(1) + 'px)" draggable="false">';
    return '<span class="st-puck">' + out + "</span>";
  }

  /* ---------------- hero ---------------- */
  var heroStage = $("[data-st-hero-stage]");
  heroStage.innerHTML =
    '<span class="st-disc" aria-hidden="true"></span><span class="st-plate" aria-hidden="true"></span>' +
    '<a class="st-slot st-slot--hero" data-st-hero-slot href="product.html?id=' + hero.p.id + '" aria-label="' + esc(hero.p.name) + '">' + puck(hero.p, true) + "</a>" +
    '<a class="st-tag" href="product.html?id=' + hero.p.id + '"><span class="st-tag__img"><img src="' + esc(cutOf(hero.p)) + '" alt=""></span><span class="st-tag__text"><b>' + esc(hero.p.name) + "</b><small>" + esc(from(hero.p)) + '</small></span><span class="st-tag__go" aria-hidden="true">' + OB.icon("arrow", "i-18") + "</span></a>";
  var heroRing = Ring(heroStage);
  heroRing.colours("#E0195A", "#FFF4EA");

  /* ---------------- lineup ---------------- */
  var lin = $("[data-st-lineup]"), pin, stageSlot, linRing, steps = [], words = [], copies = [], dots = [];
  if (lin) {
    lin.style.setProperty("--steps", lineup.length);
    lin.innerHTML =
      '<div class="st-lineup__pin" data-st-pin>' +
        '<div class="st-lineup__words" aria-hidden="true">' + lineup.map(function (c) { return '<span class="st-word">' + esc(c.word) + "</span>"; }).join("") + "</div>" +
        '<div class="container st-lineup__grid">' +
          '<div class="st-lineup__copy">' + lineup.map(function (c, i) {
            return '<article class="st-step"' + (i ? ' aria-hidden="true"' : "") + '>' +
              '<p class="st-step__count"><span>' + T("Signature cakes") + "</span><span>" + String(i + 1).padStart(2, "0") + " / " + String(lineup.length).padStart(2, "0") + "</span></p>" +
              '<h2 class="st-step__name">' + esc(c.p.name) + "</h2>" +
              '<p class="st-step__desc">' + esc(c.p.short || c.p.desc || "") + "</p>" +
              '<div class="st-step__buy"><span class="st-step__price">' + esc(from(c.p)) + '</span><a class="st-btn st-btn--solid" href="product.html?id=' + c.p.id + '"' + (i ? ' tabindex="-1"' : "") + ">" + T("Order this cake") + "</a></div></article>";
          }).join("") + "</div>" +
          '<div class="st-lineup__stage" data-st-lin-stage><span class="st-plate" aria-hidden="true"></span><div class="st-slot st-slot--lineup" data-st-lin-slot>' +
            lineup.map(function (c) { return '<a class="st-turn" href="product.html?id=' + c.p.id + '" tabindex="-1" aria-hidden="true">' + puck(c.p) + "</a>"; }).join("") +
          "</div></div>" +
        "</div>" +
        '<div class="st-dots" role="group" aria-label="' + T("Signature cakes") + '">' + lineup.map(function (c, i) { return '<button type="button" class="st-dot" data-st-dot="' + i + '" aria-label="' + esc(c.p.name) + '"><img src="' + esc(cutOf(c.p)) + '" alt=""></button>'; }).join("") + "</div>" +
      "</div>";
    pin = $("[data-st-pin]", lin);
    stageSlot = $("[data-st-lin-slot]", lin);
    linRing = Ring($("[data-st-lin-stage]", lin));
    steps = $$(".st-turn", lin); words = $$(".st-word", lin); copies = $$(".st-step", lin); dots = $$(".st-dot", lin);
    dots.forEach(function (b, i) {
      b.addEventListener("click", function () { window.scrollTo({ top: linTop() + i * stepPx() + 2, behavior: REDUCED ? "auto" : "smooth" }); });
    });
  }

  /* ---------------- the travelling cake ---------------- */
  var trav = document.createElement("div");
  trav.className = "st-traveller";
  trav.setAttribute("aria-hidden", "true");
  trav.innerHTML = '<span class="st-traveller__shadow"></span><span class="st-traveller__body">' + puck(hero.p) + "</span>";
  document.body.appendChild(trav);
  var travBody = $(".st-traveller__body", trav), travShadow = $(".st-traveller__shadow", trav);
  $$("img", trav).forEach(function (i) { i.alt = ""; });

  /* ---------------- counter: one colour card per category ---------------- */
  var CARD = {
    cakes: { id: "c08", tone: "#FFB8CB" }, jars: { id: "j02", tone: "#FFD772" }, biscuits: { id: "b01", tone: "#F6C9A3" },
    petits: { id: "d05", tone: "#CDBBFF" }, gifts: { id: "g01", tone: "#A8E5CB" }, "kahk-eid-cookies": { id: "b05", tone: "#F3DDB0" }
  };
  var TONES = ["#FFC4A0", "#BFE0FF", "#FFE3A6", "#F2D3EA", "#D6E9B8"];
  var cards = $("[data-st-cards]");
  if (cards) {
    var cats = (D.CATEGORIES || []).map(function (c) {
      var inCat = OB.PRODUCTS.filter(function (p) { return p.cat === c.slug; });
      if (!inCat.length) return null;
      var want = CARD[c.slug] && byId(CARD[c.slug].id);
      var p = (want && want.cat === c.slug) ? want : inCat.filter(clean)[0] || inCat[0];
      return { c: c, p: p, n: inCat.length };
    }).filter(Boolean);
    var spare = 0;
    cards.innerHTML = cats.map(function (k, i) {
      var tone = (CARD[k.c.slug] && CARD[k.c.slug].tone) || TONES[spare++ % TONES.length];
      var cutout = clean(k.p);
      return '<a class="st-card' + (cutout ? "" : " st-card--photo") + '" href="shop.html?cat=' + k.c.slug + '" style="--tone:' + tone + ";--i:" + i + '" data-st-deal>' +
        '<span class="st-card__img"><img src="' + esc(cutout ? cutOf(k.p) : k.p.img) + '" alt="" loading="lazy"></span>' +
        '<span class="st-card__text"><b>' + esc(T(k.c.name)) + "</b><small>" + k.n + " " + T(k.n === 1 ? "item" : "items") + '</small></span><span class="st-card__go" aria-hidden="true">' + OB.icon("arrow", "i-18") + "</span></a>";
    }).join("");
  }

  /* ---------------- crossing ribbons of names ---------------- */
  var names = OB.PRODUCTS.filter(function (p) { return !p.soldOut; }).map(function (p) { return RTL ? p.name : p.name.toUpperCase(); });
  $$("[data-st-band]").forEach(function (band, k) {
    var list = names.filter(function (_, i) { return i % 2 === k; }).slice(0, 10);
    if (!list.length) list = names.slice(0, 10);
    var run = list.map(function (n) { return "<span>" + esc(n) + '</span><i aria-hidden="true">✦</i>'; }).join("");
    band.innerHTML = '<div class="st-band__run">' + run + '</div><div class="st-band__run" aria-hidden="true">' + run + "</div>";
  });

  /* ---------------- gift: the box stands out of its photograph ---------------- */
  var gift = byId("g01") || OB.PRODUCTS.filter(function (p) { return p.cat === "gifts" && !p.soldOut; })[0];
  var giftCut = $("[data-st-gift-cut]");
  if (giftCut && gift) { giftCut.src = cutOf(gift); giftCut.alt = gift.name; }
  else if (giftCut) giftCut.remove();

  /* ---------------- reveal on entry ---------------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px" }) : null;
  $$("[data-st-in], [data-st-deal]").forEach(function (el) { if (io && !REDUCED) io.observe(el); else el.classList.add("is-in"); });

  /* ---------------- the scroll engine ---------------- */
  var header = $(".header"), vh = innerHeight, top = 0;
  function stickyTop() {
    if (!header) return 0;
    var cs = getComputedStyle(header);
    if (cs.position !== "sticky" && cs.position !== "fixed") return 0;
    return Math.max(0, header.offsetHeight + (parseFloat(cs.top) || 0));
  }
  function stepPx() { return lin ? (lin.offsetHeight - pin.offsetHeight) / Math.max(1, lineup.length - 1 + .4) : 1; }
  function linTop() { return lin ? lin.getBoundingClientRect().top + scrollY - top : 0; }
  function measure() {
    vh = innerHeight; top = stickyTop();
    doc.style.setProperty("--st-top", top + "px");
  }
  measure();
  addEventListener("resize", function () { measure(); frame(true); });
  doc.classList.add("st-on");
  if (REDUCED) doc.classList.add("st-calm");

  var lastStep = -1, lastY = scrollY, vel = 0;
  function lineupState(s) {
    var n = lineup.length, k = Math.min(n - 1, Math.floor(s)), f = s - k, u = k < n - 1 ? smooth(.28, .82, f) : 0;
    var a = lineup[k], b = lineup[Math.min(n - 1, k + 1)];
    var ub = smooth(.38, .62, u);
    pin.style.setProperty("--bg", mix(a.look.bg, b.look.bg, ub));
    pin.style.setProperty("--deep", mix(a.look.deep, b.look.deep, ub));
    pin.style.setProperty("--fg", u < .5 ? a.look.fg : b.look.fg);
    var cur = u < .5 ? a : b, ci = u < .5 ? k : Math.min(n - 1, k + 1);
    linRing.colours(mix(a.look.band, b.look.band, u), cur.look.bandText);
    var ph = phrases(cur.p.short || cur.p.desc);
    linRing.set(ribbonText(ph.length ? ph : [cur.p.name]));
    var dir = RTL ? -1 : 1;
    steps.forEach(function (el, i) {
      var vis = false, ang = 0, sc = 1;
      if (i === k && u < .5) { vis = true; ang = (REDUCED ? 0 : u * 2 * 90); }
      else if (i === k + 1 && u >= .5) { vis = true; ang = (REDUCED ? 0 : -90 + (u - .5) * 2 * 90); }
      if (vis) sc = 1 - Math.sin(u * Math.PI) * .1;
      el.style.visibility = vis ? "visible" : "hidden";
      el.style.opacity = REDUCED ? (vis ? 1 : 0) : "";
      el.style.transform = vis ? "rotateX(" + (Math.sin(u * Math.PI) * 10).toFixed(2) + "deg) rotateY(" + (ang * dir).toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")" : "";
    });
    words.forEach(function (el, i) {
      var o = 0, y = 0;
      if (i === k) { o = 1 - smooth(0, .5, u); y = -u * 60; }
      if (i === k + 1 && k < n - 1) { o = smooth(.5, 1, u); y = (1 - u) * 60; }
      el.style.opacity = o.toFixed(3);
      el.style.transform = "translate(-50%, calc(-50% + " + y.toFixed(1) + "px))";
    });
    copies.forEach(function (el, i) {
      var o = 0, y = 0;
      if (i === k) { o = 1 - smooth(.1, .45, u); y = -smooth(0, .5, u) * 24; }
      if (i === k + 1 && k < n - 1) { o = smooth(.55, .9, u); y = (1 - smooth(.5, 1, u)) * 24; }
      el.style.opacity = o.toFixed(3);
      el.style.transform = "translateY(" + y.toFixed(1) + "px)";
      el.style.visibility = o > .01 ? "visible" : "hidden";
    });
    if (ci !== lastStep) {
      lastStep = ci;
      copies.forEach(function (el, i) { el.setAttribute("aria-hidden", i === ci ? "false" : "true"); var l = $("a", el); if (l) l.tabIndex = i === ci ? 0 : -1; });
      dots.forEach(function (d, i) { d.classList.toggle("is-on", i === ci); d.setAttribute("aria-pressed", i === ci ? "true" : "false"); });
    }
  }

  var heroSlot = $("[data-st-hero-slot]");
  function frame(force) {
    var y = scrollY;
    vel = lerp(vel, Math.abs(y - lastY), .2); lastY = y;
    // lineup: one step per stepPx of scroll while the stage is pinned
    var s = 0;
    if (lin) { s = clamp((y - linTop()) / stepPx(), 0, lineup.length - 1); lineupState(s); }
    // the travelling cake: from the hero slot to the lineup slot, measured live at both ends
    if (lin && !REDUCED) {
      var a = vh * .06, b = linTop(), t = clamp((y - a) / Math.max(1, b - a), 0, 1);
      var flying = t > 0 && t < 1;
      heroSlot.style.visibility = t > 0 ? "hidden" : "";
      if (steps[0]) steps[0].style.visibility = t < 1 && s < .5 ? "hidden" : steps[0].style.visibility;
      trav.style.display = flying ? "block" : "none";
      heroStage.style.setProperty("--leave", t.toFixed(3));
      $("[data-st-lin-stage]").style.setProperty("--arrive", smooth(.7, 1, t).toFixed(3));
      if (flying) {
        var r0 = heroSlot.getBoundingClientRect(), r1 = stageSlot.getBoundingClientRect(), e = ease(t), arc = Math.sin(Math.PI * e);
        var w = lerp(r0.width, r1.width, e), h = lerp(r0.height, r1.height, e);
        var x = lerp(r0.left, r1.left, e) + (RTL ? 1 : -1) * arc * innerWidth * .14;
        var yy = lerp(r0.top, r1.top, e) - arc * vh * .04;
        trav.style.width = w + "px"; trav.style.height = h + "px";
        trav.style.transform = "translate3d(" + x.toFixed(1) + "px," + yy.toFixed(1) + "px,0)";
        travBody.style.transform = "rotateX(" + (arc * 24).toFixed(2) + "deg) rotateY(" + ((RTL ? -1 : 1) * e * 360).toFixed(2) + "deg) rotateZ(" + ((RTL ? 1 : -1) * arc * 10).toFixed(2) + "deg) scale(" + (1 + arc * .08).toFixed(3) + ")";
        travShadow.style.opacity = Math.max(0, 1 - arc * 2.2).toFixed(3);
      }
    }
    // the crossing ribbons drift with the scroll
    $$("[data-st-band]").forEach(function (band, k) {
      var r = band.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      band.style.setProperty("--drift", ((k ? 1 : -1) * (r.top - vh / 2) * .25).toFixed(1) + "px");
    });
    // the gift box floats against its photograph
    var gc = $("[data-st-gift-cut]");
    if (gc && !REDUCED) { var gr = gc.parentNode.getBoundingClientRect(); gc.style.setProperty("--float", ((gr.top + gr.height / 2 - vh / 2) * -.12).toFixed(1) + "px"); }
  }

  // the ribbons run on their own clock; scroll speed pushes them a little faster
  var then = performance.now();
  function loop(now) {
    var dt = Math.min(.05, (now - then) / 1000); then = now;
    if (!REDUCED) {
      var boost = Math.min(220, vel * 14);
      heroRing.tick(dt, boost);
      if (linRing) linRing.tick(dt, boost);
    }
    frame();
    requestAnimationFrame(loop);
  }
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    heroRing.set(ribbonText([T("Baked this morning"), T("Finished by hand"), T("At your door in 90 minutes")]));
    lastStep = -1;
    frame(true);
    doc.classList.add("st-ready");
    requestAnimationFrame(loop);
  });
});
