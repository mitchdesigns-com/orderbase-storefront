/* =====================================================================
   torta-makebox.js — Premium "Make your own box": the box from above
   shared/torta-make.js asks the questions; on every pick it puts what the
   box holds on the stage (stage.__mk, kind "box") and fires "mk:state".
   This draws it flat, seen from the top: a box, a tray, a platter or a cup
   with one place per portion. An empty place shows a plus, a filled one
   the photo of what is in it. A new piece settles in once; nothing else
   moves. A plus takes the shopper to the list to fill it.
   ===================================================================== */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function icon(n, c) { return window.OB && window.OB.icon ? window.OB.icon(n, c) : "+"; }
  var PREV = new WeakMap();

  // Columns and rows for n places: few empty cells, a little wider than tall
  function grid(n) {
    var best = null;
    for (var c = 1; c <= n; c++) {
      var r = Math.ceil(n / c), ratio = c / r;
      if (ratio < 0.7 || ratio > 3.2) continue;
      var score = (c * r - n) + Math.abs(ratio - 1.5) * 1.2;
      if (!best || score < best.s) best = { c: c, r: r, s: score };
    }
    return best || { c: n, r: 1 };
  }
  // Places in a round tray or cup, as % of its width: a centre and a ring, or two rings
  function rings(n) {
    if (n <= 1) return { d: 46, pts: [[50, 50]] };
    if (n === 2) return { d: 38, pts: [[29, 50], [71, 50]] };
    if (n === 3) return { d: 34, pts: [[50, 28], [30, 64], [70, 64]] };
    var R2 = 34.5, k = n <= 7 ? 1 : Math.round(n * 0.33), outer = n - k, R1 = k === 1 ? 0 : R2 / (1 + 2 * Math.sin(Math.PI / k));
    var d = 0.97 * Math.min(2 * R2 * Math.sin(Math.PI / outer), k === 1 ? R2 : Math.min(2 * R1 * Math.sin(Math.PI / k), R2 - R1));
    d = Math.min(d, 31); var pts = [];
    if (k === 1) pts.push([50, 50]); else for (var i = 0; i < k; i++) { var a = i / k * 2 * Math.PI - Math.PI / 2; pts.push([50 + Math.cos(a) * R1, 50 + Math.sin(a) * R1]); }
    for (var j = 0; j < outer; j++) { var b = j / outer * 2 * Math.PI - Math.PI / 2 + Math.PI / outer; pts.push([50 + Math.cos(b) * R2, 50 + Math.sin(b) * R2]); }
    return { d: d, pts: pts };
  }
  // The pieces in the order they were added, so adding one never shuffles the rest
  function order(prev, pieces) {
    var left = {}, byId = {}, out = [];
    pieces.forEach(function (p) { left[p.id] = p.n; byId[p.id] = p; });
    prev.forEach(function (id) { if (left[id] > 0) { out.push(byId[id]); left[id]--; } });
    pieces.forEach(function (p) { while (left[p.id] > 0) { out.push(p); left[p.id]--; } });
    return out;
  }
  function slot(p, isNew, style, cls) {
    if (!p) return '<button type="button" class="mkb-slot is-empty' + (cls || "") + '" data-mkb-add style="' + style + '" aria-label="Add a piece">' + icon("plus", "i-18") + "</button>";
    return '<span class="mkb-slot is-full' + (cls || "") + (isNew ? " is-new" : "") + '" style="' + style + '" title="' + esc(p.name) + '">' +
      (p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async">' : '<i style="background:' + esc(p.colour) + '"></i>') + "</span>";
  }
  function bow(colour) {
    return '<svg class="mkb__bow" viewBox="0 0 64 40" aria-hidden="true" style="color:' + esc(colour) + '"><path fill="currentColor" d="M32 20C24 6 8 2 6 10s6 18 26 10zM32 20c8-14 24-18 26-10s-6 18-26 10z"/><path fill="currentColor" opacity=".8" d="M30 21l-8 17 6-2 4 4 2-17zM34 21l8 17-6-2-4 4-2-17z"/><circle cx="32" cy="20" r="5" fill="currentColor"/><circle cx="32" cy="20" r="5" fill="#fff" opacity=".25"/></svg>';
  }

  function draw(stage) {
    var s = stage.__mk, view = stage.querySelector("[data-mk-view]") || stage;
    if (!s || s.kind !== "box") return;
    stage.dataset.kind = "box"; stage.classList.add("is-live");
    var n = s.slots || (s.sizes && s.sizes[0]) || 6, preview = !s.slots;
    var prev = PREV.get(stage) || { ids: [], n: 0 }, list = order(prev.n === n ? prev.ids : [], s.pieces || []);
    PREV.set(stage, { ids: list.map(function (p) { return p.id; }), n: n });
    var isNew = function (i) { return !!list[i] && prev.n === n && prev.ids[i] !== list[i].id; };
    var round = s.variant === "tray" || s.variant === "cup" || s.variant === "cone", html = "";
    if (round) {
      var R = rings(n);
      html = '<div class="mkb mkb--' + s.variant + (preview ? " is-preview" : "") + '"><div class="mkb__in">' + R.pts.map(function (pt, i) {
        return slot(list[i], isNew(i), "left:" + pt[0].toFixed(2) + "%;top:" + pt[1].toFixed(2) + "%;width:" + R.d.toFixed(2) + "%");
      }).join("") + "</div></div>";
    } else {
      var g = grid(n), cells = [];
      for (var i = 0; i < g.c * g.r; i++) cells.push(i < n ? slot(list[i], isNew(i), "", "") : '<span class="mkb-slot is-void"></span>');
      html = '<div class="mkb mkb--' + s.variant + (preview ? " is-preview" : "") + '" style="--c:' + g.c + ";--r:" + g.r + ";--ar:" + ((g.c + 0.5) / (g.r + 0.5)).toFixed(3) + '">' +
        '<div class="mkb__in">' + cells.join("") + "</div>" + (s.ribbon ? bow(s.ribbon) : "") + "</div>";
    }
    view.innerHTML = html;
  }
  // A plus: to the list that fills it
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-mkb-add]")) return;
    var fill = document.querySelector(".mk-fill");
    if (!fill) { var nx = document.querySelector("[data-mk-next]:not(:disabled)"); if (nx) nx.click(); return; }
    var first = fill.querySelector("[data-b-inc]:not(:disabled)");
    var r = fill.getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * 0.7) fill.scrollIntoView({ behavior: "smooth", block: "center" });
    if (first) first.focus({ preventScroll: true });
  });
  document.addEventListener("mk:state", function (e) { draw(e.target); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-mk-stage]"), function (el) { if (el.__mk) draw(el); });
})();
