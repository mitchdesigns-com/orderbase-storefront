/* =====================================================================
   Torta · Premium home stage
   One dessert jar carries the top of the page:
   - the hero: the jar stands on a soft disc, with one wavy ribbon of words
     running behind it across the section
   - on scroll the same jar glides down with a gentle tilt (no flip) and
     lands in the middle of the Dessert Jars section, between two other
     flavours that slide in beside it, with a "Shop all" call to action
   - the counter: one colour card per category, the product standing out of it
   - a gift moment: the real gift box standing out of its photograph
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
  function byId(id) { return OB.PRODUCTS.filter(function (p) { return p.id === id && !p.soldOut; })[0]; }
  // Products whose dashboard image is a photograph: Torta's own transparent cut-out lives in shared/img/cutouts
  var LOCAL_CUT = /^[okmp]\d\d$/;
  // cut-outs that are cropped at the photo's edge, or brought a board or scrap along: never shown as cut-outs
  var BAD_CUT = {};
  "k01 k02 k04 k05 k06 m01 m04 m06 o04 o05 o06 o07 o08 o09 p02 p04 p05 p06".split(" ").forEach(function (k) { BAD_CUT[k] = 1; });
  function clean(p) { return (LOCAL_CUT.test(p.id) && !BAD_CUT[p.id]) || /\/cutouts\//.test(p.cutout || ""); }
  function cutOf(p) { return LOCAL_CUT.test(p.id) ? "../shared/img/cutouts/" + p.id + ".webp" : (p.cutout || "../shared/img/cutouts/" + p.id + ".webp"); }
  function from(p) { return ((p.sizes && p.sizes.length > 1) ? T("From") + " " : "") + OB.money(p.price); }

  /* ---------------- the jars ---------------- */
  var inJars = OB.PRODUCTS.filter(function (p) { return p.cat === "jars" && !p.soldOut && clean(p); });
  var star = byId("j02") || inJars[0];
  if (!star) return;
  var sides = ["j06", "j03"].map(byId).filter(function (p) { return p && p !== star; });
  inJars.forEach(function (p) { if (sides.length < 2 && p !== star && sides.indexOf(p) < 0) sides.push(p); });
  var trio = [sides[0], star, sides[1]].filter(Boolean);

  /* ---------------- hero: the jar, and one wavy ribbon behind it ---------------- */
  var heroStage = $("[data-st-hero-stage]");
  heroStage.innerHTML =
    '<span class="st-disc" aria-hidden="true"></span><span class="st-plate" aria-hidden="true"></span>' +
    '<a class="st-slot st-slot--hero" data-st-hero-slot href="product.html?id=' + star.id + '" aria-label="' + esc(star.name) + '"><img src="' + esc(cutOf(star)) + '" alt="' + esc(star.name) + '" fetchpriority="high" draggable="false"></a>' +
    '<a class="st-tag" href="product.html?id=' + star.id + '"><span class="st-tag__img"><img src="' + esc(cutOf(star)) + '" alt=""></span><span class="st-tag__text"><b>' + esc(star.name) + "</b><small>" + esc(from(star)) + '</small></span><span class="st-tag__go" aria-hidden="true">' + OB.icon("arrow", "i-18") + "</span></a>";

  // Pieces flying around the jar: Lotus biscuits, caramel drops and crumbs (drawn, so they stay crisp)
  var BIT = {
    biscuit: '<img src="../shared/img/cutouts/lotus-piece.webp" alt="" draggable="false">',
    drop: '<svg viewBox="0 0 60 84"><defs><radialGradient id="std-g" cx=".38" cy=".55" r=".7"><stop offset="0" stop-color="#F2B25E"/><stop offset=".6" stop-color="#C8731F"/><stop offset="1" stop-color="#8F4A12"/></radialGradient></defs>' +
      '<path d="M30 4C30 4 6 40 6 56a24 24 0 0 0 48 0C54 40 30 4 30 4z" fill="url(#std-g)"/><ellipse cx="21" cy="52" rx="6" ry="10" fill="#fff" opacity=".55" transform="rotate(-18 21 52)"/></svg>',
    crumb: '<svg viewBox="0 0 40 34"><path d="M6 10 18 3l15 5 4 12-9 11-15 1L3 22z" fill="#B8702C"/><path d="M6 10 18 3l15 5-6 6-14-1z" fill="#E0A45E"/></svg>'
  };
  var BITS = [
    { k: "biscuit", x: 12, y: 20, s: 22, r: -24, dx: -40, t: 6.5, front: 0 },
    { k: "biscuit", x: 90, y: 34, s: 15, r: 28, dx: 40, t: 7.5, d: -2, b: 1.5, front: 0 },
    { k: "biscuit", x: 84, y: 80, s: 18, r: -12, dx: 40, t: 8, d: -4, b: 2.5, front: 1 },
    { k: "drop", x: 18, y: 64, s: 8, r: 14, dx: -50, t: 5.5, d: -1, front: 1 },
    { k: "drop", x: 76, y: 12, s: 6, r: -20, dx: 30, t: 6, d: -3, b: 1, front: 0 },
    { k: "drop", x: 94, y: 58, s: 5, r: 10, dx: 50, t: 5, front: 1 },
    { k: "crumb", x: 30, y: 8, s: 5, r: 20, dx: -20, t: 4.5, d: -2, front: 0 },
    { k: "crumb", x: 6, y: 44, s: 6, r: -30, dx: -60, t: 5.2, front: 0 },
    { k: "crumb", x: 64, y: 92, s: 4.5, r: 40, dx: 20, t: 4.8, d: -1, front: 1 },
    { k: "crumb", x: 96, y: 14, s: 4, r: 0, dx: 60, t: 5.8, d: -3, b: 1, front: 0 }
  ];
  function bitsHTML(front) {
    return '<div class="st-bits' + (front ? " st-bits--front" : "") + '" aria-hidden="true">' + BITS.filter(function (b) { return !!b.front === front; }).map(function (b) {
      var x = RTL ? 100 - b.x : b.x;
      return '<span class="st-bit" style="--x:' + x + "%;--y:" + b.y + "%;--s:" + b.s + "%;--r:" + (RTL ? -b.r : b.r) + "deg;--dx:" + (RTL ? -b.dx : b.dx) + ";--t:" + b.t + "s;--d:" + (b.d || 0) + "s" + (b.b ? ";--b:" + b.b + "px" : "") + '">' + BIT[b.k] + "</span>";
    }).join("") + "</div>";
  }
  heroStage.insertAdjacentHTML("afterbegin", bitsHTML(false));
  heroStage.insertAdjacentHTML("beforeend", bitsHTML(true));

  // The ribbon: one band on a gentle curve, drawn from the real layout so it starts under the buttons
  // and passes behind the jar. Its words are written several times and slid by one repeat, so the loop never jumps.
  function Wave(host) {
    host.insertAdjacentHTML("afterbegin",
      '<svg class="st-wave" aria-hidden="true" focusable="false"><defs><path id="st-wave-path"/></defs>' +
      '<use href="#st-wave-path" class="st-wave__band"/>' +
      '<text class="st-wave__text" dominant-baseline="central" direction="ltr"><textPath href="#st-wave-path"></textPath></text></svg>');
    var svg = $(".st-wave", host), path = $("path", svg), tp = $("textPath", svg), text = $("text", svg);
    var L = 1, phase = 0, unit = 1, str = "";
    function P(x, y) { return x.toFixed(1) + "," + y.toFixed(1); }
    function layout() {
      var hr = host.getBoundingClientRect(), W = hr.width, H = hr.height;
      var jr = heroStage.querySelector(".st-slot").getBoundingClientRect(), cr = host.querySelector(".st-hero__ctas").getBoundingClientRect();
      svg.setAttribute("viewBox", "0 0 " + W.toFixed(0) + " " + H.toFixed(0));
      var jx = jr.left - hr.left + jr.width / 2, jy = jr.top - hr.top + jr.height * .66, below = cr.bottom - hr.top;
      var stacked = matchMedia("(max-width: 960px)").matches, f = RTL && !stacked ? -1 : 1, X = function (x) { return f > 0 ? x : W - x; };
      var x0 = -60, y0 = stacked ? jy + 70 : Math.max(below + 56, H - 52), x2 = W + 60, y2 = stacked ? jy - 50 : jy - jr.height * .32;
      if (RTL && !stacked) jx = W - jx;
      // stacked (phones): a gentle wave along the foot of the hero, under the jar
      var amp = stacked ? 22 : 70;
      if (stacked) { jx = W / 2; jy = H - 52; y0 = H - 30; y2 = H - 78; }
      // start → jar → end, as two cubic curves (written left to right in the reading direction)
      var a = [X(x0), y0], c1 = [X(W * .34), y0 + 8], c2 = [X(jx - W * .14), jy + amp], J = [X(jx), jy],
          c3 = [X(jx + W * .14), jy - amp], c4 = [X(W * .92), y2 + 30], b = [X(x2), y2];
      var d = RTL && !stacked
        ? "M" + P(b[0], b[1]) + " C" + P(c4[0], c4[1]) + " " + P(c3[0], c3[1]) + " " + P(J[0], J[1]) + " C" + P(c2[0], c2[1]) + " " + P(c1[0], c1[1]) + " " + P(a[0], a[1])
        : "M" + P(a[0], a[1]) + " C" + P(c1[0], c1[1]) + " " + P(c2[0], c2[1]) + " " + P(J[0], J[1]) + " C" + P(c3[0], c3[1]) + " " + P(c4[0], c4[1]) + " " + P(b[0], b[1]);
      path.setAttribute("d", d);
      L = path.getTotalLength();
      if (str) set(str);
    }
    function set(s) {
      str = s;
      tp.textContent = s;
      unit = text.getComputedTextLength() || L;
      tp.textContent = new Array(Math.ceil(L / unit) + 2).join(s);
    }
    function tick(dt) {
      phase = (phase + dt * 34) % unit;
      tp.setAttribute("startOffset", (-phase).toFixed(2));
    }
    layout();
    return { set: set, tick: tick, layout: layout };
  }
  var wave = Wave(heroEl);

  /* ---------------- dessert jars: the star lands between two other flavours ---------------- */
  var jarsRow = $("[data-st-jars-row]"), landSlot = null;
  if (jarsRow) {
    jarsRow.innerHTML = trio.map(function (p, i) {
      var mid = p === star, side = mid ? "mid" : (i === 0 ? "start" : "end");
      return '<article class="st-jar st-jar--' + side + '">' +
        '<a class="st-jar__img" href="product.html?id=' + p.id + '"' + (mid ? " data-st-land" : "") + ' aria-label="' + esc(p.name) + '"><img src="' + esc(cutOf(p)) + '" alt="' + esc(p.name) + '" loading="lazy" draggable="false"></a>' +
        '<h3 class="st-jar__name"><a href="product.html?id=' + p.id + '">' + esc(p.name) + "</a></h3>" +
        (mid ? '<p class="st-jar__desc">' + esc(p.short || p.desc || "") + "</p>" : "") +
        '<p class="st-jar__price">' + esc(from(p)) + "</p></article>";
    }).join("");
    landSlot = $("[data-st-land]", jarsRow);
  }

  /* ---------------- the travelling jar ---------------- */
  var trav = document.createElement("div");
  trav.className = "st-traveller";
  trav.setAttribute("aria-hidden", "true");
  trav.innerHTML = '<img src="' + esc(cutOf(star)) + '" alt="" draggable="false">';
  document.body.appendChild(trav);
  var travImg = $("img", trav);

  /* ---------------- counter: one colour card per category ---------------- */
  var CARD = {
    cakes: { id: "c08", tone: "#FFB8CB" }, jars: { id: "j02", tone: "#FFD772" }, biscuits: { id: "b01", tone: "#F6C9A3" },
    petits: { id: "d05", tone: "#CDBBFF" }, gifts: { id: "g01", tone: "#A8E5CB" },
    "oriental-sweets": { id: "o01", tone: "#FFC4A0" }, "kahk-eid-cookies": { id: "b05", tone: "#F3DDB0" },
    "dairy-desserts": { id: "m02", tone: "#BFE0FF" }, pastries: { id: "p01", tone: "#FFE3A6" }
  };
  var TONES = ["#F2D3EA", "#D6E9B8", "#FFC4A0", "#BFE0FF", "#FFE3A6"];
  var cards = $("[data-st-cards]");
  if (cards) {
    var cats = (D.CATEGORIES || []).map(function (c) {
      var inCat = OB.PRODUCTS.filter(function (p) { return p.cat === c.slug; });
      if (!inCat.length) return null;
      var want = CARD[c.slug] && byId(CARD[c.slug].id);
      var p = (want && want.cat === c.slug && clean(want)) ? want : inCat.filter(clean)[0];
      return p ? { c: c, p: p } : null;
    }).filter(Boolean);
    var spare = 0;
    cards.innerHTML = cats.map(function (k, i) {
      var tone = (CARD[k.c.slug] && CARD[k.c.slug].tone) || TONES[spare++ % TONES.length];
      return '<a class="st-card" href="shop.html?cat=' + k.c.slug + '" style="--tone:' + tone + ";--i:" + i + '" data-st-deal>' +
        '<span class="st-card__img"><img src="' + esc(cutOf(k.p)) + '" alt="" loading="lazy"></span>' +
        '<span class="st-card__text"><b>' + esc(T(k.c.name)) + '</b></span><span class="st-card__go" aria-hidden="true">' + OB.icon("arrow", "i-18") + "</span></a>";
    }).join("");
  }

  /* ---------------- gift: the box stands out of its photograph ---------------- */
  var gift = byId("g01") || OB.PRODUCTS.filter(function (p) { return p.cat === "gifts" && !p.soldOut; })[0];
  var giftCut = $("[data-st-gift-cut]");
  if (giftCut && gift) { giftCut.src = cutOf(gift); giftCut.alt = gift.name; }
  else if (giftCut) giftCut.remove();

  /* ---------------- featured collection: three of its products on the banner ---------------- */
  function featureArt() {
    var art = $(".cfeat__art"), rail = $(".cfeat__rail");
    if (!art || !rail || art.children.length) return !!art;
    var ids = (rail.getAttribute("data-shelf") || "").split(",").filter(Boolean);
    var srcs = ids.map(function (id) { return clean(byIdAny(id)) ? cutOf(byIdAny(id)) : ""; }).filter(Boolean).slice(0, 3);
    art.innerHTML = srcs.map(function (src) { return '<img src="' + esc(src) + '" alt="" loading="lazy">'; }).join("");
    return true;
  }
  function byIdAny(id) { return OB.PRODUCTS.filter(function (p) { return p.id === id; })[0] || { id: id }; }
  if (!featureArt()) { var tries = 0, ft = setInterval(function () { if (featureArt() || ++tries > 40) clearInterval(ft); }, 250); }

  /* ---------------- reveal on entry ---------------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px" }) : null;
  $$("[data-st-in], [data-st-deal]").forEach(function (el) { if (io && !REDUCED) io.observe(el); else el.classList.add("is-in"); });

  /* ---------------- the scroll engine ---------------- */
  var vh = innerHeight;
  addEventListener("resize", function () { vh = innerHeight; wave.layout(); frame(); });
  doc.classList.add("st-on");
  if (REDUCED) doc.classList.add("st-calm");

  var heroSlot = $("[data-st-hero-slot]"), jarsSec = $("[data-st-jars]");
  function docTop(el) { return el.getBoundingClientRect().top + scrollY; }
  function frame() {
    var y = scrollY;
    if (landSlot && !REDUCED) {
      // starts as soon as the page moves; lands when the middle jar sits in the middle of the screen
      var a = vh * .04, r = landSlot.getBoundingClientRect();
      var b = docTop(landSlot) + r.height / 2 - vh * .52;
      var t = clamp((y - a) / Math.max(1, b - a), 0, 1), flying = t > 0 && t < 1;
      heroSlot.style.visibility = t > 0 ? "hidden" : "";
      landSlot.style.visibility = t < 1 ? "hidden" : "";
      trav.style.display = flying ? "block" : "none";
      heroStage.style.setProperty("--leave", t.toFixed(3));
      jarsSec.style.setProperty("--arrive", smooth(.55, 1, t).toFixed(3));
      if (flying) {
        var r0 = heroSlot.getBoundingClientRect(), e = ease(t), arc = Math.sin(Math.PI * e), dir = RTL ? -1 : 1;
        var w = lerp(r0.width, r.width, e), h = lerp(r0.height, r.height, e);
        var x = lerp(r0.left, r.left, e) - dir * arc * Math.min(120, innerWidth * .06);
        var yy = lerp(r0.top, r.top, e);
        trav.style.width = w + "px"; trav.style.height = h + "px";
        trav.style.transform = "translate3d(" + x.toFixed(1) + "px," + yy.toFixed(1) + "px,0)";
        // a small, settling tilt: leans while it moves, upright when it lands
        travImg.style.transform = "rotate(" + (-dir * (5.5 * (1 - e) + arc * 7)).toFixed(2) + "deg)";
      }
    }
    // the gift box floats against its photograph
    var gc = giftCut && giftCut.isConnected ? giftCut : null;
    if (gc && !REDUCED) { var gr = gc.parentNode.getBoundingClientRect(); gc.style.setProperty("--float", ((gr.top + gr.height / 2 - vh / 2) * -.12).toFixed(1) + "px"); }
  }

  var then = performance.now();
  function loop(now) {
    var dt = Math.min(.05, (now - then) / 1000); then = now;
    if (!REDUCED) wave.tick(dt);
    frame();
    requestAnimationFrame(loop);
  }
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    var words = [T("Baked this morning"), T("Layered by hand"), T("At your door in 90 minutes")];
    wave.layout();
    wave.set(words.map(function (s) { return RTL ? s : s.toUpperCase(); }).join("  ✦  ") + "  ✦  ");
    frame();
    doc.classList.add("st-ready");
    requestAnimationFrame(loop);
  });
});
