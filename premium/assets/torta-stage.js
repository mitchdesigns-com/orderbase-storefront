/* =====================================================================
   Torta · Premium home stage
   One dessert jar carries the top of the page:
   - the hero: the jar stands on a soft disc, with one wavy ribbon of words
     running behind it across the section
   - which dessert that is, the title and the button come from the homepage's "Top slider"
     banners, one after the other while the top of the page is on screen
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

  /* ---------------- the "Top slider" banners, and the desserts each is about ---------------- */
  // Marketing → Banners → Homepage: the hero shows each banner in turn (its title and link).
  // Its product stands on the disc, or its category's; the section below shows that category.
  function spot(k) { var x = (D.HOME_BANNERS || []).filter(function (s) { return s.spot === k; })[0]; return x ? x.banners : []; }
  function cta(b) { return b.kind === "product" ? "View product" : "Shop now"; }
  function linked(b, page, key) { var u = new URL(b.link || "", location.href); return u.pathname.split("/").pop() === page ? u.searchParams.get(key) : null; }
  function standing(slug) { return OB.PRODUCTS.filter(function (p) { return p.cat === slug && !p.soldOut && clean(p); }); }
  // The product that stands best in a category's cut-outs, and the two beside it
  var CARD = {
    cakes: { id: "c08", tone: "#FFB8CB" }, jars: { id: "j02", tone: "#FFD772" }, biscuits: { id: "b01", tone: "#F6C9A3" },
    petits: { id: "d05", tone: "#CDBBFF" }, gifts: { id: "g01", tone: "#A8E5CB" },
    "oriental-sweets": { id: "o01", tone: "#FFC4A0" }, "kahk-eid-cookies": { id: "b05", tone: "#F3DDB0" },
    "dairy-desserts": { id: "m02", tone: "#BFE0FF" }, pastries: { id: "p01", tone: "#FFE3A6" }
  };
  function bestOf(slug) { var want = CARD[slug] && byId(CARD[slug].id); return want && want.cat === slug && clean(want) ? want : standing(slug)[0]; }
  function starOf(b) {
    var pid = linked(b, "product.html", "id"), own = pid && byId(pid);
    return own && clean(own) ? own : bestOf(own ? own.cat : linked(b, "shop.html", "cat"));
  }
  // A banner about nothing that can stand on the disc keeps its title and link, with a jar beside them
  var spareStar = bestOf("jars");
  var slides = spot("hero_slider").map(function (b) { return { banner: b, star: starOf(b) || spareStar }; })
    .filter(function (s) { return s.star; });
  if (!slides.length) {
    if (!spareStar) return;
    slides = [{ banner: null, star: spareStar }];
    $("#st-h1").setAttribute("data-static", "");
  }
  var at = 0, star = slides[0].star;

  // The title and button of the banner on show
  function paintCopy(b) {
    if (!b) return;
    var words = b.title.split(/\s+/).filter(Boolean), half = Math.ceil(words.length / 2);
    if (words.length) $("#st-h1").innerHTML = [words.slice(0, half), words.slice(half)].filter(function (w) { return w.length; })
      .map(function (w) { return '<span class="st-line"><span>' + esc(w.join(" ")) + "</span></span>"; }).join(" ");
    var go = $(".st-hero__ctas a");
    go.hidden = !b.link;
    if (b.link) { go.href = b.link; go.textContent = cta(b); }
  }
  // The section below: the category of the dessert on show
  function paintCategory() {
    var c = (D.CATEGORIES || []).filter(function (c) { return c.slug === star.cat; })[0];
    if (!c) return;
    $("[data-st-jars-title]").textContent = c.name;
    $("[data-st-jars-lead]").textContent = c.line;
    $("[data-st-jars-all]").textContent = "Shop all " + c.name;
    $("[data-st-jars-all]").href = "shop.html?cat=" + star.cat;
  }
  paintCopy(slides[0].banner);
  paintCategory();

  /* ---------------- hero: the jar, and one wavy ribbon behind it ---------------- */
  var heroStage = $("[data-st-hero-stage]");
  heroStage.innerHTML =
    '<span class="st-disc" aria-hidden="true"></span><span class="st-plate" aria-hidden="true"></span>' +
    '<a class="st-slot st-slot--hero" data-st-hero-slot><img alt="" fetchpriority="high" draggable="false"></a>' +
    '<a class="st-tag"><span class="st-tag__img"><img alt=""></span><span class="st-tag__text"><b></b><small></small></span><span class="st-tag__go" aria-hidden="true">' + OB.icon("arrow", "i-18") + "</span></a>";
  function paintStage() {
    var slot = $(".st-slot", heroStage), tag = $(".st-tag", heroStage), img = $("img", slot);
    slot.href = tag.href = "product.html?id=" + star.id;
    slot.setAttribute("aria-label", star.name);
    img.src = $("img", tag).src = cutOf(star);
    img.alt = star.name;
    $("b", tag).textContent = star.name;
    $("small", tag).textContent = from(star);
  }
  paintStage();

  // The ribbon: one band on a gentle curve, drawn from the real layout so it starts under the buttons
  // and passes behind the jar. A few short phrases with room between them and the Torta mark in each gap;
  // every piece is placed along the curve, and the run slides by one repeat so the loop never jumps.
  var MARK = '<path d="M120.013 105.518C140.407 103.205 192.351 104.533 213.878 107.66C249.206 114.163 306.213 115.772 333.325 140.998C347.86 153.597 344.999 225.744 318.117 216.586C293.147 208.076 266.158 197.672 240.133 190.364C176.026 176.228 116.922 170.413 52.0961 182.365C40.866 184.437 15.3149 190.94 5.69127 185.894C-5.2635 174.423 1.40745 140.938 10.4956 131.585C31.2118 110.28 92.6868 107.225 120.013 105.518Z"/>' +
    '<path d="M222.353 0.0195361C278.948 -0.601544 325.261 13.3284 332.207 78.8325C333.951 89.9523 326.653 103.998 313.526 100.732C258.568 87.0595 210.067 80.5228 152.937 80.4968C132.144 80.2567 107.052 82.8389 86.2139 85.0218C72.75 86.4307 58.475 89.6555 44.8275 90.4632C42.8385 90.4708 36.6727 90.5596 35.5099 88.626C15.4058 55.2819 82.3891 29.0543 94.8739 24.7572C139.626 9.36938 177.815 2.05411 222.353 0.0195361Z"/>';
  function Wave(host) {
    host.insertAdjacentHTML("afterbegin",
      '<svg class="st-wave" aria-hidden="true" focusable="false"><defs><path id="st-wave-path"/><g id="st-wave-mark">' + MARK + "</g></defs>" +
      '<use href="#st-wave-path" class="st-wave__band"/><g class="st-wave__run"></g></svg>');
    var svg = $(".st-wave", host), path = $("path", svg), run = $(".st-wave__run", svg), NS = "http://www.w3.org/2000/svg";
    var L = 1, phase = 0, unit = 1, phrases = [], pieces = [];
    var GAP = 56, MW = 34, MH = 22; // room each side of the mark, and the mark's size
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
      if (phrases.length) set(phrases);
    }
    // one pass: phrase, gap, mark, gap, next phrase…; then enough passes to cover the ribbon twice over
    function set(list) {
      phrases = list;
      run.textContent = "";
      var seq = [], x = 0;
      list.forEach(function (w) {
        var t = document.createElementNS(NS, "text");
        t.setAttribute("class", "st-wave__text"); t.setAttribute("dominant-baseline", "central"); t.setAttribute("direction", "ltr");
        var tp = document.createElementNS(NS, "textPath"); tp.setAttribute("href", "#st-wave-path"); tp.textContent = w; t.appendChild(tp);
        run.appendChild(t);
        var wl = t.getComputedTextLength(); run.removeChild(t);
        seq.push({ w: w, at: x }); x += wl + GAP;
        seq.push({ mark: true, at: x + MW / 2 }); x += MW + GAP;
      });
      unit = x || L;
      pieces = [];
      for (var k = 0; k * unit < L + unit; k++) seq.forEach(function (it) {
        var el;
        if (it.mark) { el = document.createElementNS(NS, "use"); el.setAttribute("href", "#st-wave-mark"); el.setAttribute("class", "st-wave__mark"); }
        else {
          el = document.createElementNS(NS, "text"); el.setAttribute("class", "st-wave__text"); el.setAttribute("dominant-baseline", "central"); el.setAttribute("direction", "ltr");
          var tp2 = document.createElementNS(NS, "textPath"); tp2.setAttribute("href", "#st-wave-path"); tp2.textContent = it.w; el.appendChild(tp2); el._tp = tp2;
        }
        run.appendChild(el);
        pieces.push({ el: el, at: k * unit + it.at, mark: !!it.mark });
      });
      tick(0);
    }
    function tick(dt) {
      phase = (phase + dt * 34) % unit;
      pieces.forEach(function (pc) {
        var sPos = pc.at - phase;
        if (!pc.mark) { pc.el._tp.setAttribute("startOffset", sPos.toFixed(2)); return; }
        if (sPos < -MW || sPos > L + MW) { pc.el.setAttribute("visibility", "hidden"); return; }
        var q = Math.max(0, Math.min(L, sPos)), p0 = path.getPointAtLength(Math.max(0, q - 1)), p1 = path.getPointAtLength(Math.min(L, q + 1)), pt = path.getPointAtLength(q);
        var ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI, sc = MH / 218;
        pc.el.setAttribute("visibility", "visible");
        pc.el.setAttribute("transform", "translate(" + pt.x.toFixed(1) + "," + pt.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ") scale(" + sc.toFixed(4) + ") translate(-171,-109)");
      });
    }
    layout();
    return { set: set, tick: tick, layout: layout };
  }
  var wave = Wave(heroEl);

  /* ---------------- dessert jars: the star lands between two other flavours ---------------- */
  var jarsRow = $("[data-st-jars-row]"), landSlot = null;
  function paintRow() {
    if (!jarsRow) return;
    var sides = standing(star.cat).filter(function (p) { return p !== star; }).slice(0, 2);
    jarsRow.innerHTML = [sides[0], star, sides[1]].filter(Boolean).map(function (p, i) {
      var mid = p === star, side = mid ? "mid" : (i === 0 ? "start" : "end");
      return '<article class="st-jar st-jar--' + side + '">' +
        '<a class="st-jar__img" href="product.html?id=' + p.id + '"' + (mid ? " data-st-land" : "") + ' aria-label="' + esc(p.name) + '"><img src="' + esc(cutOf(p)) + '" alt="' + esc(p.name) + '" loading="lazy" draggable="false"></a>' +
        '<h3 class="st-jar__name"><a href="product.html?id=' + p.id + '">' + esc(p.name) + "</a></h3>" +
        (mid ? '<p class="st-jar__desc">' + esc(p.short || p.desc || "") + "</p>" : "") +
        '<p class="st-jar__price">' + esc(from(p)) + "</p></article>";
    }).join("");
    landSlot = $("[data-st-land]", jarsRow);
  }
  paintRow();

  /* ---------------- the travelling jar ---------------- */
  var trav = document.createElement("div");
  trav.className = "st-traveller";
  trav.setAttribute("aria-hidden", "true");
  trav.innerHTML = '<img src="' + esc(cutOf(star)) + '" alt="" draggable="false">';
  document.body.appendChild(trav);
  var travImg = $("img", trav);

  /* ---------------- counter: one colour card per category ---------------- */
  var TONES = ["#F2D3EA", "#D6E9B8", "#FFC4A0", "#BFE0FF", "#FFE3A6"];
  var cards = $("[data-st-cards]");
  if (cards) {
    var cats = (D.CATEGORIES || []).map(function (c) {
      // The admin's picture of the category. When it is a product's own photo, that product stands
      // out of the card; any other picture is shown as a photo; with none, one of its products
      var shown = c.image && OB.PRODUCTS.filter(function (p) { return clean(p) && (p.img === c.image || c.image.split("/").pop().split(".")[0] === p.id); })[0];
      var p = shown || (c.image ? null : bestOf(c.slug));
      return p ? { c: c, src: cutOf(p) } : c.image ? { c: c, src: c.image, photo: true } : null;
    }).filter(Boolean);
    var spare = 0;
    cards.innerHTML = cats.map(function (k, i) {
      var tone = (CARD[k.c.slug] && CARD[k.c.slug].tone) || TONES[spare++ % TONES.length];
      return '<a class="st-card" href="shop.html?cat=' + k.c.slug + '" style="--tone:' + tone + ";--i:" + i + '" data-st-deal>' +
        '<span class="st-card__img' + (k.photo ? " st-card__img--photo" : "") + '"><img src="' + esc(k.src) + '" alt="" loading="lazy"></span>' +
        '<span class="st-card__text"><b>' + esc(T(k.c.name)) + '</b></span><span class="st-card__go" aria-hidden="true">' + OB.icon("arrow", "i-18") + "</span></a>";
    }).join("");
  }

  /* ---------------- one band per "Offers grid" banner: its picture, title and link ---------------- */
  var band = $("[data-st-gift]"), offers = spot("promo_grid");
  if (band) {
    offers.forEach(function (b, i) {
      var el = band.cloneNode(true), a = $(".st-btn", el), text = $(".st-gift__copy p", el), h = $("h2", el);
      el.removeAttribute("aria-labelledby"); el.setAttribute("aria-label", b.title); h.removeAttribute("id");
      // app.js reveals sections it has seen; it has not seen this copy, which has its own reveal below
      el.classList.remove("rv", "rv-in");
      el.classList.toggle("st-gift--flip", i % 2 === 1);
      h.textContent = b.title;
      $(".st-gift__media", el).innerHTML = '<picture><source media="(max-width: 767px)" srcset="' + esc(b.mobileImage) + '"><img class="st-gift__photo" src="' + esc(b.image) + '" alt="' + esc(b.title) + '" loading="lazy"></picture>';
      // The line under the title has no field; it is about gift boxes, so only their banner keeps it
      if (linked(b, "shop.html", "cat") !== "gifts") text.remove();
      if (b.link) { a.href = b.link; a.textContent = cta(b); } else a.remove();
      band.parentNode.insertBefore(el, band);
    });
    band.remove();
  }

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
  }

  var then = performance.now();
  function loop(now) {
    var dt = Math.min(.05, (now - then) / 1000); then = now;
    if (!REDUCED) wave.tick(dt);
    frame();
    requestAnimationFrame(loop);
  }
  /* ---------------- the next banner ---------------- */
  // Every 6 seconds, as the other sliders do, and only while the whole hero is on show: the dessert
  // that has started to glide down is the one that lands. Pointing at the hero or tabbing into it
  // holds it; choosing a banner by hand stops it for good.
  function rotate() {
    var SWAP = 320, busy = false, held = false, auto = !REDUCED, timer = 0;
    var dots = document.createElement("div");
    dots.className = "slider-dots slider-dots--ink st-dots";
    dots.innerHTML = slides.map(function (_, i) { return '<button type="button" aria-label="Go to slide ' + (i + 1) + '"></button>'; }).join("");
    dots.classList.toggle("is-still", !auto);
    $(".st-hero__ctas").appendChild(dots);
    function mark() {
      $$("button", dots).forEach(function (d, i) {
        d.classList.toggle("is-active", i === at);
        if (i === at) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
    }
    function atTop() { return scrollY <= vh * .04; }
    function show(i) {
      i = (i + slides.length) % slides.length;
      if (busy || i === at) return;
      busy = true;
      // The next dessert's picture first, so nothing leaves before its place can be taken;
      // a picture that is slow or missing holds the change up only so long
      new Promise(function (ok) {
        var pic = new Image();
        pic.onload = pic.onerror = ok;
        pic.src = cutOf(slides[i].star);
        setTimeout(ok, 2500);
      }).then(function () {
        heroEl.classList.add("st-swap");
        return new Promise(function (ok) { setTimeout(ok, REDUCED ? 0 : SWAP); });
      }).then(function () {
        // Scrolled away in the meantime: the dessert on its way down stays the one that lands
        if (REDUCED || atTop()) {
          at = i; star = slides[i].star;
          paintCopy(slides[i].banner); paintCategory(); paintStage(); paintRow();
          travImg.src = cutOf(star);
          mark(); wave.layout(); frame();
        }
        heroEl.classList.remove("st-swap");
        busy = false;
        wait();
      });
    }
    function wait() {
      clearTimeout(timer);
      new Image().src = cutOf(slides[(at + 1) % slides.length].star); // ready before its turn
      if (auto) timer = setTimeout(function () { if (held || document.hidden || !atTop()) wait(); else show(at + 1); }, 6000);
    }
    function hold(on) { held = on; heroEl.classList.toggle("is-paused", on); if (!on) wait(); }
    function choose(i) { auto = false; clearTimeout(timer); dots.classList.add("is-still"); show(i); }
    $$("button", dots).forEach(function (d, i) { d.addEventListener("click", function () { choose(i); }); });
    heroEl.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hold(true); });
    heroEl.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hold(false); });
    heroEl.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) hold(true); });
    heroEl.addEventListener("focusout", function () { if (held && !heroEl.matches(":hover")) hold(false); });
    var x0 = null, y0 = 0;
    heroEl.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    heroEl.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) choose(at + ((dx < 0) !== RTL ? 1 : -1));
    }, { passive: true });
    mark(); wait();
  }
  if (slides.length > 1) rotate();

  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    var words = [T("Baked this morning"), T("At your door in 90 minutes")];
    wave.layout();
    wave.set(words.map(function (s) { return RTL ? s : s.toUpperCase(); }));
    frame();
    doc.classList.add("st-ready");
    requestAnimationFrame(loop);
  });
});
