/* =====================================================================
   Torta · Premium "About us", playful chapters
   Chapters run down the page, each on its own colour. Beside them one
   product stays in view and changes with the chapter: the old one spins
   away and the next spins in, so the desserts turn from section to
   section. On phones each chapter carries its own product, which turns
   in as it appears.
   - the home page: [data-ab] is written here from the shop's story
     (window.OB_STORE.story)
   - the About page: [data-ab-page] holds its chapters in the HTML; each
     names its product with data-prod (and a category to fall back on)
   Products, names and prices come from the live catalogue (window.OB).
   ===================================================================== */
TortaLive.ready(function () {
  "use strict";
  var OB = window.OB;
  if (!OB) return;
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = function (s) { return window.TortaI18n ? TortaI18n.t(s) : s; };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  // a clean cut-out for each chapter: the dashboard's own, or Torta's local ones that are not cropped
  var LOCAL = /^[okmp]\d\d$/, BAD = /^(k0[124-6]|m0[146]|o0[4-9]|p0[2456])$/;
  function clean(p) { return p && !p.soldOut && (LOCAL.test(p.id) ? !BAD.test(p.id) : /\/cutouts\//.test(p.cutout || "")); }
  function cut(p) { return LOCAL.test(p.id) ? "../shared/img/cutouts/" + p.id + ".webp" : p.cutout; }
  function pick(id, cat) {
    var p = OB.PRODUCTS.filter(function (x) { return x.id === id; })[0];
    return clean(p) ? p : OB.PRODUCTS.filter(function (x) { return x.cat === cat && clean(x); })[0];
  }

  /* ---------------- the home page section, written from the shop's story ---------------- */
  var home = document.querySelector("[data-ab]");
  var ST = (window.OB_STORE && OB_STORE.story) || null;
  if (home && !ST) home.hidden = true;
  if (home && ST) {
    var ch = ST.chapters || [];
    var bake = ch.filter(function (c) { return c.kind === "photo"; })[0] || {};
    var nums = ch.filter(function (c) { return c.kind === "stats"; })[0] || {};
    var visit = ch.filter(function (c) { return c.kind === "photo"; })[1] || {};
    var cta = ch.filter(function (c) { return c.kind === "cta"; })[0] || {};
    var stickers = function (list, cls) {
      return '<div class="ab__stickers ' + (cls || "") + '">' + (list || []).map(function (b, k) { return '<span class="ab__sticker" style="--k:' + k + '">' + esc(T(b)) + "</span>"; }).join("") + "</div>";
    };
    var polaroid = function (src, tilt) {
      return src ? '<figure class="ab__polaroid" style="--tilt:' + tilt + 'deg"><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></figure>' : "";
    };
    var head = function (e, h, p, tag) {
      return (e ? '<span class="eyebrow">' + esc(T(e)) + "</span>" : "") + "<" + tag + ">" + esc(T(h)) + "</" + tag + ">" + (p ? "<p>" + esc(T(p)) + "</p>" : "");
    };
    var chap = function (tone, prod, cat, inner) {
      return '<article class="ab__ch" data-tone="' + tone + '" data-prod="' + prod + '" data-cat="' + cat + '">' + inner + "</article>";
    };
    home.innerHTML = '<div class="container ab__grid"><div class="ab__chapters">' + [
      chap("pink", "c08", "cakes", '<div class="ab__copy">' + head(ST.eyebrow, ST.title, ST.text, "h2") +
        '<span class="ab__since">' + esc(T("Since")) + " <b>2012</b></span></div>"),
      chap("butter", "d05", "petits", '<div class="ab__copy">' + head(bake.eyebrow, bake.title, bake.text, "h3") + stickers(bake.badges) + "</div>" + polaroid(bake.image, -6)),
      chap("mint", "b01", "biscuits", '<div class="ab__copy">' + head(nums.eyebrow, nums.title, "", "h3") +
        '<div class="ab__stats">' + (nums.stats || []).map(function (n, k) {
          return '<div class="ab__stat" style="--k:' + k + '"><b><span data-ab-count="' + n.value + '">' + (REDUCED ? n.value : 0) + "</span>" + esc(n.suffix || "") + "</b><small>" + esc(T(n.label)) + "</small></div>";
        }).join("") + "</div></div>"),
      chap("plum", "g01", "gifts", '<div class="ab__copy">' + head(visit.eyebrow, visit.title, visit.text, "h3") + stickers(cta.badges || visit.badges, "ab__stickers--chips") +
        '<div class="ab__ctas">' + (cta.links || []).map(function (l, k) {
          return '<a class="ab__btn' + (k ? " ab__btn--line" : "") + '" href="' + esc(l.href) + '">' + esc(T(l.label)) + " " + OB.icon("arrow", "i-18") + "</a>";
        }).join("") + "</div></div>" + polaroid(visit.image, 5))
    ].join("") + '</div><div class="ab__stage"><div class="ab__sticky"></div></div></div>';
    spin(home);
  }

  /* ---------------- the About page: its chapters are already in the HTML ---------------- */
  $$("[data-ab-page]").forEach(spin);

  /* ---------------- the engine: one product per chapter, spinning from one to the next ---------------- */
  function spin(sec) {
    var chs = $$(".ab__ch", sec), sticky = sec.querySelector(".ab__sticky");
    var prods = chs.map(function (c) { return pick(c.getAttribute("data-prod"), c.getAttribute("data-cat")); });
    // phones: each chapter shows its own product above the words
    chs.forEach(function (c, i) {
      var p = prods[i];
      if (p && !c.querySelector(".ab__pic")) c.insertAdjacentHTML("afterbegin", '<figure class="ab__pic" aria-hidden="true"><img src="' + esc(cut(p)) + '" alt="" loading="lazy" decoding="async"></figure>');
    });
    if (sticky) sticky.innerHTML = prods.map(function (p, i) {
      return p ? '<div class="ab__prod" data-ab-prod="' + i + '"><img src="' + esc(cut(p)) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" draggable="false">' +
        '<a class="ab__tag" href="product.html?id=' + p.id + '"><b>' + esc(p.name) + "</b><small>" + esc(OB.money(p.price)) + "</small></a></div>" : "";
    }).join("");
    var prodEls = $$("[data-ab-prod]", sec);
    var desk = matchMedia("(min-width: 961px)");

    // numbers count up the first time they show; chapters bring their words and stickers in
    var counted = false;
    function countUp() {
      if (counted) return; counted = true;
      $$("[data-ab-count]", sec).forEach(function (el) {
        var to = +el.getAttribute("data-ab-count"), t0 = null;
        if (REDUCED) { el.textContent = to; return; }
        (function step(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 1300), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); })(performance.now());
      });
    }
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        if (e.target.querySelector("[data-ab-count]")) countUp();
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -18% 0px" }) : null;
    chs.forEach(function (c) { if (io && !REDUCED) io.observe(c); else { c.classList.add("is-in"); countUp(); } });

    // the chapter in the middle of the screen, as a running number: 0 → the last
    var last = -1;
    function frame() {
      var vc = innerHeight / 2, mids = chs.map(function (c) { var r = c.getBoundingClientRect(); return r.top + r.height / 2; });
      var f = 0;
      if (vc <= mids[0]) f = 0;
      else if (vc >= mids[mids.length - 1]) f = mids.length - 1;
      else for (var i = 0; i < mids.length - 1; i++) if (vc >= mids[i] && vc < mids[i + 1]) { f = i + (vc - mids[i]) / (mids[i + 1] - mids[i]); break; }
      var on = Math.round(f);
      if (on !== last) { last = on; sec.setAttribute("data-on", chs[on].getAttribute("data-tone")); }
      if (!desk.matches) return;
      var dir = document.documentElement.dir === "rtl" ? -1 : 1;
      prodEls.forEach(function (el) {
        var i = +el.getAttribute("data-ab-prod"), d = f - i, a = Math.abs(d);
        // still for most of its chapter; spins out and the next spins in around the change
        var swap = smooth(.12, .6, a);
        el.style.opacity = (1 - smooth(.4, .6, a)).toFixed(3);
        el.style.visibility = a >= .6 ? "hidden" : "";
        if (REDUCED) return;
        var turn = (d > 0 ? -1 : 1) * swap * 150 * dir, lean = Math.sin(f * Math.PI * 2) * 4 * dir;
        el.style.transform = "translate3d(0," + (-Math.sign(d) * swap * 36).toFixed(1) + "%,0) rotate(" + (turn + lean - 4 * dir).toFixed(2) + "deg) scale(" + (1 - swap * .45).toFixed(3) + ")";
      });
    }
    var ticking = false;
    function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); }
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    frame();
  }
});
