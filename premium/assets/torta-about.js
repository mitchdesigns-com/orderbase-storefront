/* =====================================================================
   Torta · Premium "About us"
   Kept light on purpose: the shop's goal is quick buying decisions, so
   nothing here is driven by scroll. Things settle in once as they
   appear (a short fade and a small turn) and numbers count up once.
   - the home page: [data-ab] is one compact band written from the shop's
     story (window.OB_STORE.story)
   - the About page: its sections are in the HTML; products named with
     data-ab-cut get their live cut-out, name and price
   ===================================================================== */
TortaLive.ready(function () {
  "use strict";
  var OB = window.OB;
  if (!OB) return;
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var T = function (s) { return window.TortaI18n ? TortaI18n.t(s) : s; };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  // a clean cut-out: the dashboard's own, or Torta's local ones that are not cropped
  var LOCAL = /^[okmp]\d\d$/, BAD = /^(k0[124-6]|m0[146]|o0[4-9]|p0[2456])$/;
  function clean(p) { return p && !p.soldOut && (LOCAL.test(p.id) ? !BAD.test(p.id) : /\/cutouts\//.test(p.cutout || "")); }
  function cut(p) { return LOCAL.test(p.id) ? "../shared/img/cutouts/" + p.id + ".webp" : p.cutout; }
  function pick(id, cat) {
    var p = OB.PRODUCTS.filter(function (x) { return x.id === id; })[0];
    return clean(p) ? p : OB.PRODUCTS.filter(function (x) { return x.cat === cat && clean(x); })[0];
  }

  /* ---------------- home: one compact band ---------------- */
  var home = document.querySelector("[data-ab]"), ST = (window.OB_STORE && OB_STORE.story) || null;
  if (home && !ST) home.hidden = true;
  if (home && ST) {
    var ch = ST.chapters || [];
    var nums = ch.filter(function (c) { return c.kind === "stats"; })[0] || {};
    var bake = ch.filter(function (c) { return c.kind === "photo"; })[0] || {};
    var cta = ch.filter(function (c) { return c.kind === "cta"; })[0] || {};
    var cake = pick("c08", "cakes");
    home.innerHTML = '<div class="container"><div class="abh" data-ab-in>' +
      '<div class="abh__copy">' + (ST.eyebrow ? '<span class="eyebrow">' + esc(T(ST.eyebrow)) + "</span>" : "") + "<h2>" + esc(T(ST.title)) + "</h2>" +
        (ST.text ? "<p>" + esc(T(ST.text)) + "</p>" : "") +
        '<dl class="abh__stats">' + (nums.stats || []).slice(0, 3).map(function (n) {
          return "<div><dt><span data-ab-count=\"" + n.value + "\">" + n.value + "</span>" + esc(n.suffix || "") + "</dt><dd>" + esc(T(n.label)) + "</dd></div>";
        }).join("") + "</dl>" +
        '<div class="abh__ctas">' + (cta.links || []).map(function (l, k) {
          return '<a class="ab-btn' + (k ? " ab-btn--line" : "") + '" href="' + esc(l.href) + '">' + esc(T(l.label)) + " " + OB.icon("arrow", "i-18") + "</a>";
        }).join("") + "</div></div>" +
      '<div class="abh__art" aria-hidden="true">' + (bake.image ? '<img class="abh__photo" src="' + esc(bake.image) + '" alt="" loading="lazy" decoding="async">' : "") +
        (cake ? '<img class="abh__cut" src="' + esc(cut(cake)) + '" alt="" loading="lazy" decoding="async">' : "") +
        '<span class="abh__since">' + esc(T("Since")) + " <b>2012</b></span></div>" +
      "</div></div>";
  }

  /* ---------------- About page: live cut-outs where the page names a product ---------------- */
  $$("[data-ab-cut]").forEach(function (el) {
    var p = pick(el.getAttribute("data-ab-cut"), el.getAttribute("data-ab-cat"));
    if (!p) { el.remove(); return; }
    el.innerHTML = '<img src="' + esc(cut(p)) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' +
      (el.hasAttribute("data-ab-tag") ? '<span class="abp-cut__tag"><b>' + esc(p.name) + "</b><small>" + esc(OB.money(p.price)) + "</small></span>" : "");
    if (el.tagName === "A") el.setAttribute("href", "product.html?id=" + p.id);
  });

  /* ---------------- once, as things appear: settle in, count up ---------------- */
  function countUp(root) {
    $$("[data-ab-count]", root).forEach(function (el) {
      if (el._done) return; el._done = 1;
      var to = +el.getAttribute("data-ab-count"), t0 = null;
      if (REDUCED) return;
      (function step(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); })(performance.now());
    });
  }
  var items = $$("[data-ab-in]");
  if (!("IntersectionObserver" in window) || REDUCED) { items.forEach(function (el) { el.classList.add("is-in"); }); return; }
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (!e.isIntersecting) return; e.target.classList.add("is-in"); countUp(e.target); io.unobserve(e.target); });
  }, { rootMargin: "0px 0px -12% 0px" });
  items.forEach(function (el) { io.observe(el); });
});
