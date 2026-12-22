/* =====================================================================
   torta-make.js — "Make your own": a cake, or a box you fill yourself
   One short step at a time, for both designs. The options, what may go
   with what, and every price come from the admin (docs/api/custom-cake.md,
   docs/api/builders.md); this file only asks the questions in order.

   Standard shows the choices and a summary. Premium adds a live 3D scene:
   on every pick the wizard puts what the build looks like on the stage
   (stage.__mk) and fires "mk:state"; premium/assets/torta-make3d.js draws
   it. A choice with data-mk-thumb can be drawn as a small render too.

   API: window.TortaMake { cake(box), builder(box) }
   ===================================================================== */
(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function byId(list, id) { return (list || []).filter(function (x) { return x.id === id; })[0] || null; }
  function isAr() { return !!(window.TortaI18n && window.TortaI18n.lang === "ar"); }
  function q() { return isAr() ? "?lang=ar" : ""; }
  function param(k) { return new URLSearchParams(location.search).get(k); }

  // A colour for a name (a flavour, a ribbon, a sweet), so a dot in the list and the piece in the
  // 3D scene agree. Names arrive in the page's language, so both are matched.
  var TINTS = [
    [/half|نص/i, "linear-gradient(90deg,#5B3420 50%,#F3E2BE 50%)"],
    [/gold|ذهب/i, "#D4A93C"], [/silver|فض/i, "#C4CAD3"], [/emerald|green|أخضر|زمرد/i, "#1F8A5B"], [/blush|pink|ورد|زهر/i, "#F4A6C0"],
    [/choc|cocoa|dark|brownie|شوكول|كاكاو|براون/i, "#5B3420"], [/straw|rasp|linzer|berry|فراول|توت أحمر/i, "#E4405F"], [/blue|توت/i, "#3F4C9A"],
    [/pistach|فستق/i, "#9BBF5A"], [/almond|nut|لوز|مكسرات|عين جمل/i, "#C99A63"], [/mango|مانج/i, "#F6A823"], [/lemon|ليمون/i, "#F4E285"],
    [/lotus|caramel|لوتس|كراميل/i, "#C8843C"], [/macaron|ماكارون/i, "#F4A6C0"],
    [/kunafa|basbousa|baklava|goulash|fried|كنافة|بسبوسة|بقلاوة|جلاش|زلابية|بلح/i, "#D99A3A"],
    [/date|maamoul|kahk|ghoray|biscuit|petit|agameya|تمر|معمول|كحك|غريبة|بسكو|بيتي|عجمية/i, "#E0BE8A"],
    [/vanil|cream|sabl|plain|eclair|éclair|meringue|فانيل|ساد|كريم|إكلير/i, "#F3E2BE"]
  ];
  var SPARE = ["#E2125B", "#FFB52F", "#3E8E68", "#7A4EA3", "#F08A4B", "#3F8FD2", "#C8843C", "#F4A6C0"];
  function tint(name, i) {
    for (var k = 0; k < TINTS.length; k++) if (TINTS[k][0].test(name || "")) return TINTS[k][1];
    return SPARE[(i || 0) % SPARE.length];
  }
  // The same, as one flat colour (the 3D scene cannot use a gradient)
  function flat(name, i) { var c = tint(name, i); return c.charAt(0) === "#" ? c : "#F3E2BE"; }
  // Which of a few known things a name means ("Pistachio" → pistachio), or the i-th when unknown
  function kind(name, table, i) {
    for (var k = 0; k < table.length; k++) if (table[k][0].test(name || "")) return table[k][1];
    return table[(i || 0) % table.length][1];
  }
  var NUTS = [[/almond|لوز/i, "almond"], [/pistach|فستق/i, "pistachio"]];
  var FRUITS = [[/straw|فراول/i, "strawberry"], [/blue|توت/i, "blueberry"]];
  var THEMES = [[/star|نجم|نجوم/i, "stars"], [/balloon|بالون/i, "balloons"]];

  var NONE = '<span class="mk-dot mk-dot--none"></span>';
  // A price written as the product cards write it: the currency small, the amount bold
  function amt(text) {
    var m = /^(\D*?)\s?(-?[\d,]+)(\.\d+)?$/.exec(String(text || ""));
    if (!m) return '<span class="pcard__amt"><b>' + esc(text) + "</b></span>";
    return '<span class="pcard__amt">' + (m[1] ? '<small class="pcard__cur">' + esc(m[1]) + "</small>" : "") + "<b>" + esc(m[2]) + "</b>" + (m[3] && m[3] !== ".00" ? "<small>" + esc(m[3]) + "</small>" : "") + "</span>";
  }
  function dot(colour) { return '<span class="mk-dot" style="background:' + esc(colour) + '"></span>'; }
  // The three cake shapes, drawn simply for Standard (Premium replaces them with renders)
  function shapeArt(code) {
    var body = code === "circle" ? '<path d="M8 22v14c0 5 11 9 24 9s24-4 24-9V22"/><ellipse cx="32" cy="22" rx="24" ry="9"/>'
      : code === "rectangle" ? '<path d="M4 24 36 14l24 8v14L28 48 4 38z"/><path d="M4 24l24 10 32-12M28 34v14"/>'
      : '<path d="M8 24 32 14l24 10v14L32 48 8 38z"/><path d="M8 24l24 10 24-10M32 34v14"/>';
    return '<svg viewBox="0 0 64 60" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + body + "</svg>";
  }

  /* ---------------- the frame every wizard shares ---------------- */
  // w: { cls, steps() → [{ nav, title, lede, html, need }], summary() → html, total() → { label, value },
  //      look() → what the 3D scene draws, canAdd() → bool, add(), qty(), setQty(n), addWord }
  function wizard(box, w) {
    var OB = window.OB, icon = OB.icon, at = 0, three = box.hasAttribute("data-mk-3d");
    box.innerHTML = '<div class="mk ' + w.cls + (three ? " mk--3d" : "") + '">' +
      '<div class="mk__main"><ol class="mk-rail" data-mk-rail></ol>' +
      '<section class="mk-step" data-mk-step></section><div class="mk-bar" data-mk-bar></div></div>' +
      '<aside class="mk__side"><div class="mk-stage" data-mk-stage' + (three ? "" : " hidden") + '><div class="mk-stage__view" data-mk-view></div><p class="mk-stage__hint">' + icon("sparkle", "i-16") + '<span>Drag to turn it around</span></p><div class="mk-ov" data-mk-ov aria-live="polite"></div></div>' +
      '<div class="' + (three ? "mk-sum mk-sum--note" : "summary mk-sum") + '" data-mk-sum aria-live="polite"></div></aside></div>';
    var rail = $("[data-mk-rail]", box), step = $("[data-mk-step]", box), bar = $("[data-mk-bar]", box), sum = $("[data-mk-sum]", box), stage = $("[data-mk-stage]", box), ov = $("[data-mk-ov]", box);
    function open(all, i) { for (var k = 0; k < i; k++) if (all[k].need) return false; return true; }
    function paintBar(all) {
      all = all || w.steps();
      var s = all[at], last = at === all.length - 1, t = w.total(), n = w.qty();
      bar.classList.toggle("mk-bar--last", last);
      bar.innerHTML = (at > 0 ? '<button type="button" class="btn btn--secondary mk-bar__back" data-mk-back>' + icon("left", "i-18") + "<span>Back</span></button>" : "") +
        '<div class="mk-bar__price">' + (t.value ? "<small>" + esc(t.label) + "</small>" + amt(t.value) : "") + "</div>" +
        (s.need ? '<p class="mk-bar__need">' + esc(s.need + " to continue.") + "</p>" : "") +
        (last ? '<div class="qty mk-bar__qty"><button type="button" data-mk-qty="-1" aria-label="Decrease"' + (n > 1 ? "" : " disabled") + ">" + icon("minus", "i-16") + "</button><span>" + n + '</span><button type="button" data-mk-qty="1" aria-label="Increase"' + (n < 20 ? "" : " disabled") + ">" + icon("plus", "i-16") + "</button></div>" +
          '<button type="button" class="btn btn--primary btn--lg mk-bar__go" data-mk-add' + (w.canAdd() ? "" : " disabled") + "><span>Add to cart</span></button>"
        : '<button type="button" class="btn btn--primary btn--lg mk-bar__go" data-mk-next' + (s.need ? " disabled" : "") + "><span>Next</span>" + icon("arrow", "i-18") + "</button>");
    }
    // The summary: on the stage, compact, in Premium; beside the steps in Standard. Never a buy button:
    // the cart is the last step's.
    function paintSum() {
      var m = w.summary(), t = w.total();
      var status = m.status ? '<p class="mk-status' + (m.status.kind === "err" ? " text-error" : "") + '"' + (m.status.kind === "err" ? ' role="alert"' : "") + ">" + (m.status.kind === "busy" ? '<span class="loader" aria-hidden="true"><i></i><i></i><i></i></span> ' : "") + esc(m.status.text) + "</p>" : "";
      if (three) {
        ov.innerHTML = '<div class="mk-ov__head"><b>' + esc(m.title) + "</b></div>" +
          (m.rows.length ? '<div class="mk-ov__chips">' + m.rows.map(function (r) { return '<span class="mk-chip"><i>' + esc(r[0]) + "</i>" + esc(r[1]) + "</span>"; }).join("") + "</div>" : "") +
          (m.status && m.status.kind !== "need" ? status : "");
        stage.style.setProperty("--ov", ov.offsetHeight + "px");
        sum.innerHTML = m.note;
        return;
      }
      sum.innerHTML = "<h3>" + esc(m.title) + "</h3>" +
        (m.rows.length ? '<div class="totals">' + m.rows.map(function (r) { return '<div class="row between"><span><small class="muted">' + esc(r[0]) + "</small><b>" + esc(r[1]) + "</b></span><span>" + (r[2] || "") + "</span></div>"; }).join("") +
          (m.total ? '<div class="grand"><span>' + esc(t.label) + "</span><span>" + esc(t.value) + "</span></div>" : "") + "</div>" : "") +
        status + m.note;
    }
    function emit() { stage.__mk = w.look(); stage.dispatchEvent(new CustomEvent("mk:state", { bubbles: true })); }
    function paint(moved) {
      var all = w.steps();
      if (at > all.length - 1) at = all.length - 1;
      var s = all[at];
      // Many short steps: numbers, with the name of the one you are on
      rail.classList.toggle("mk-rail--many", all.length > 5);
      rail.innerHTML = all.map(function (x, i) {
        var done = !x.need && i < at, can = open(all, i);
        return '<li class="' + (i === at ? "is-current" : done ? "is-done" : "") + '"><button type="button" data-mk-go="' + i + '"' + (can ? "" : " disabled") + (i === at ? ' aria-current="step"' : "") + '><span class="mk-rail__n">' + (done ? icon("check", "i-16") : i + 1) + '</span><span class="mk-rail__t">' + esc(x.nav) + "</span></button></li>";
      }).join("");
      step.innerHTML = '<p class="mk-step__count">' + esc("Step " + (at + 1) + " of " + all.length) + "</p><h2>" + esc(s.title) + "</h2>" + (s.lede ? '<p class="mk-step__lede muted">' + esc(s.lede) + "</p>" : "") + s.html;
      if (moved) { step.classList.remove("is-in"); void step.offsetWidth; step.classList.add("is-in"); }
      paintBar(all); paintSum(); emit();
      box.dispatchEvent(new CustomEvent("mk:painted", { bubbles: true }));
    }
    function go(n) {
      var all = w.steps();
      n = Math.max(0, Math.min(all.length - 1, n));
      if (n > at && !open(all, n)) return;
      at = n; paint(true);
      // Keep the new step in view: a phone has scrolled past its top by now
      var top = box.getBoundingClientRect().top, head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-stack")) || 0;
      if (top < 0 || top > innerHeight * 0.6) window.scrollTo({ top: scrollY + top - head - 16, behavior: "smooth" });
    }
    box.addEventListener("click", function (e) {
      var g = e.target.closest("[data-mk-go]"), qy = e.target.closest("[data-mk-qty]");
      if (g && !g.disabled) go(+g.dataset.mkGo);
      if (e.target.closest("[data-mk-back]")) go(at - 1);
      var nx = e.target.closest("[data-mk-next]"); if (nx && !nx.disabled) go(at + 1);
      if (qy) { w.setQty(Math.min(20, Math.max(1, w.qty() + +qy.dataset.mkQty))); paintBar(); paintSum(); }
      var add = e.target.closest("[data-mk-add]"); if (add && !add.disabled && w.canAdd()) w.add();
    });
    paint(true);
    return { paint: function () { paint(false); }, bar: function () { paintBar(); }, sum: paintSum, emit: emit, next: function () { go(at + 1); }, at: function () { return at; }, three: three };
  }

  function group(title, body, note) {
    return '<div class="mk-group"><div class="mk-group__head"><h3>' + esc(title) + "</h3>" + (note ? '<span class="mk-tag">' + esc(note) + "</span>" : "") + "</div>" + body + "</div>";
  }
  // One choice. o: { title, sub, on, art, thumb, cls }
  function tile(attr, id, o) {
    return '<button type="button" class="mk-opt' + (o.on ? " is-active" : "") + (o.cls ? " " + o.cls : "") + '" ' + attr + '="' + (id == null ? "" : id) + '" aria-pressed="' + !!o.on + '"' +
      (o.thumb ? ' data-mk-thumb="' + esc(JSON.stringify(o.thumb)) + '"' : "") + ">" +
      (o.art ? '<span class="mk-opt__art">' + o.art + "</span>" : "") +
      '<span class="mk-opt__txt"><b>' + esc(o.title) + "</b>" + (o.sub ? "<small>" + o.sub + "</small>" : "") + '</span><span class="mk-opt__tick" aria-hidden="true">' + window.OB.icon("check", "i-16") + "</span></button>";
  }
  function opts(cls, list) { return '<div class="mk-opts ' + cls + '">' + list.join("") + "</div>"; }
  function empty(box, ic, title, text, href, cta) {
    box.innerHTML = '<div class="empty"><div class="empty__icon">' + window.OB.icon(ic, "i-28") + "</div><h3>" + esc(title) + '</h3><p class="muted">' + esc(text) + '</p><a class="btn btn--primary" href="' + href + '">' + esc(cta) + "</a></div>";
  }
  function waiting(box, text) { box.innerHTML = '<div class="empty" role="status"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">' + esc(text) + "</p></div>"; }
  function failed(box, title, e, again) {
    box.innerHTML = '<div class="empty" role="alert"><div class="empty__icon">' + window.OB.icon("alert", "i-28") + "</div><h3>" + esc(title) + '</h3><p class="muted">' + esc(e.message) + '</p><button type="button" class="btn btn--secondary" data-retry>Try again</button></div>';
    $("[data-retry]", box).addEventListener("click", again);
  }
  function note(hours, branches) {
    if (!hours && !(branches || []).length) return "";
    return '<p class="muted cake-sum__note">' + window.OB.icon("clock", "i-16") + "<span>" + (hours ? "<span>Made to order: " + hours + " hours’ notice.</span> " : "") +
      ((branches || []).length ? "<span>" + (branches.length <= 4 ? "Collect from " + esc(branches.map(function (x) { return x.name; }).join(", ")) + ", or have it delivered." : "Collect from " + branches.length + " branches, or have it delivered.") + "</span>" : "") + "</span></p>";
  }

  /* ---------------- a cake ---------------- */
  function cake(box) {
    var OB = window.OB, LIVE = window.TortaLive, money = OB.money, icon = OB.icon;
    var O = null, d = { themeIds: [] }, priced = null, priceErr = null, seq = 0, timer = null, qty = 1, wz = null;
    // An empty lede takes the line the hub card gives (shapes and lowest price, from the API)
    var lede0 = $("[data-page-lede]"), ct = (OB.makeTypes ? OB.makeTypes() : []).filter(function (t) { return t.key === "cake"; })[0];
    if (lede0 && !lede0.textContent.trim() && ct) lede0.textContent = ct.intro || "";
    // The API's refusals (custom-cake.md §5), said plainly
    var WHY = {
      Custom_cake_option_unavailable: "One of your picks is no longer available. Choose again.",
      Custom_cake_size_shape_mismatch: "That size isn’t made in this shape.",
      Custom_cake_combination_unavailable: "That size, cake and height can’t be made together.",
      Custom_cake_style_unavailable: "That decoration isn’t made in this size.",
      Custom_cake_colour_required: "Pick a colour for this decoration.",
      Custom_cake_colour_not_allowed: "This decoration comes in one colour only.",
      Custom_cake_themes_required: "Pick a theme for this decoration.",
      Custom_cake_themes_not_allowed: "This decoration takes no theme.",
      Custom_cake_too_many_themes: "That’s too many themes for one cake.",
      Custom_cake_message_too_long: "The message is too long."
    };
    function closed() { empty(box, "star", "The cake builder is closed right now", "Have a look at our ready-made cakes meanwhile.", "shop.html?cat=cakes", "Shop cakes"); }
    function cell(x, sizeId, typeId, heightId) { return O.prices.filter(function (p) { return p.sizeId === sizeId && (typeId == null || p.typeId === typeId) && (heightId == null || p.heightId === heightId); }); }
    function stylePrice(st, sizeId) { var c = (st.prices || []).filter(function (p) { return p.sizeId === sizeId; })[0]; return c ? c.price : null; }
    // What each question may offer now, given the answers before it
    function sizes(x) { return x.shapeId ? O.sizes.filter(function (s) { return s.shapeId === x.shapeId && cell(x, s.id, x.typeId || null).length; }) : []; }
    function types(x) { return x.shapeId ? O.types.filter(function (t) { return O.sizes.some(function (s) { return s.shapeId === x.shapeId && cell(x, s.id, t.id).length; }); }) : []; }
    function heights(x) { return x.sizeId && x.typeId ? O.heights.filter(function (h) { return cell(x, x.sizeId, x.typeId, h.id).length; }) : []; }
    function styles(x) { return x.sizeId ? O.styles.filter(function (st) { return stylePrice(st, x.sizeId) != null; }) : []; }
    // A pick the answers before it no longer allow is taken back, never sent; a question with one answer answers itself
    function settle(x) {
      if (x.typeId && !types(x).some(function (t) { return t.id === x.typeId; })) x.typeId = null;
      if (x.shapeId && !x.typeId && types(x).length === 1) x.typeId = types(x)[0].id;
      if (x.sizeId && !sizes(x).some(function (s) { return s.id === x.sizeId; })) x.sizeId = null;
      if (x.typeId && !x.sizeId && sizes(x).length === 1) x.sizeId = sizes(x)[0].id;
      if (x.heightId && !heights(x).some(function (h) { return h.id === x.heightId; })) x.heightId = null;
      if (!x.heightId && heights(x).length === 1) x.heightId = heights(x)[0].id;
      if (x.styleId && !styles(x).some(function (st) { return st.id === x.styleId; })) x.styleId = null;
      var st = byId(O.styles, x.styleId);
      if (!st || !st.usesColour) x.colourId = null;
      if (!st || !st.usesThemes) x.themeIds = [];
      x.themeIds = (x.themeIds || []).slice(0, O.themeMax || 1);
      x.message = String(x.message || "").slice(0, O.messageMax || 30);
      return x;
    }
    function missing() {
      var st = byId(O.styles, d.styleId);
      if (!d.shapeId) return "Pick a shape";
      if (!d.typeId) return "Pick the cake";
      if (!d.sizeId) return "Pick a size";
      if (!d.heightId) return "Pick a height";
      if (!d.flavourId) return "Pick a flavour";
      if (st && st.usesColour && !d.colourId) return "Pick a colour";
      if (st && st.usesThemes && !(d.themeIds || []).length) return "Pick a theme";
      return "";
    }
    function design() {
      return { shapeId: d.shapeId, typeId: d.typeId, sizeId: d.sizeId, heightId: d.heightId, flavourId: d.flavourId,
        nutsId: d.nutsId || null, fruitsId: d.fruitsId || null, styleId: d.styleId || null, colourId: d.colourId || null,
        themeIds: (d.themeIds || []).slice(), message: d.message ? d.message : null };
    }
    // What a design looks like, for the 3D scene: codes and sizes, never ids
    function look(x) {
      var sh = byId(O.shapes, x.shapeId), sz = byId(O.sizes, x.sizeId), ty = byId(O.types, x.typeId), hg = byId(O.heights, x.heightId),
        fl = byId(O.flavours, x.flavourId), st = byId(O.styles, x.styleId), co = byId(O.colours, x.colourId), nu = byId(O.nuts, x.nutsId), fr = byId(O.fruits, x.fruitsId);
      return { kind: "cake", shape: sh ? sh.code : null, w: sz ? (sz.diameterCm || sz.widthCm) : null, d: sz ? (sz.diameterCm || sz.depthCm) : null, h: hg ? hg.cm : null,
        type: ty ? ty.code : null, flavour: fl ? fl.code : null, nuts: nu ? kind(nu.name, NUTS, O.nuts.indexOf(nu)) : null, fruits: fr ? kind(fr.name, FRUITS, O.fruits.indexOf(fr)) : null,
        style: st ? st.code : null, colour: co && /^#[0-9a-f]{3,8}$/i.test(co.hex || "") ? co.hex : null,
        themes: (x.themeIds || []).map(function (id) { var t = byId(O.themes, id); return t ? kind(t.name, THEMES, O.themes.indexOf(t)) : null; }).filter(Boolean),
        message: x.message || "", rtl: isAr() };
    }
    function thumb(patch) { if (!wz || !wz.three) return null; var x = Object.assign({}, d, { message: "" }, patch); x.themeIds = (patch.themeIds || d.themeIds || []).slice(); return look(settle(x)); }
    // The admin prices the design; until it answers, no price is shown as if it were one
    function price() {
      clearTimeout(timer); priced = null; priceErr = null;
      var s = ++seq;
      if (missing()) return;
      var want = design();
      timer = setTimeout(function () {
        LIVE.api("POST", "public/custom-cake/price" + q(), { design: want }).then(function (r) {
          if (s !== seq) return; priced = { design: want, data: r.data }; wz.bar(); wz.sum();
        }, function (e) {
          if (s !== seq) return; priceErr = WHY[e.message] || e.message; wz.bar(); wz.sum();
        });
      }, 250);
    }
    function plus(n) { return n ? "+ " + money(n) : "Included"; }
    function base() { var c = d.sizeId ? cell(d, d.sizeId, d.typeId || null, d.heightId || null) : []; return c.length ? Math.min.apply(null, c.map(function (p) { return p.price; })) : null; }
    function steps() {
      var st = byId(O.styles, d.styleId), sz = byId(O.sizes, d.sizeId), mp = sz ? sz.messagePrice : 0, max = O.messageMax || 30, sts = styles(d);
      var shape = opts("mk-opts--3", O.shapes.map(function (x) { return tile('data-mk-pick="shapeId" data-id', x.id, { title: x.name, on: d.shapeId === x.id, art: x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : shapeArt(x.code), thumb: thumb({ shapeId: x.id, typeId: null, sizeId: null }), cls: "mk-opt--tall" }); }));
      var type = opts("mk-opts--2", types(d).map(function (x) { return tile('data-mk-pick="typeId" data-id', x.id, { title: x.name, sub: x.subtitle ? esc(x.subtitle) : "", on: d.typeId === x.id, thumb: thumb({ typeId: x.id }), cls: wz && wz.three ? "mk-opt--tall" : "" }); }));
      var size = opts("mk-opts--2", sizes(d).map(function (x) { var from = cell(d, x.id, d.typeId).map(function (c) { return c.price; }); return tile('data-mk-pick="sizeId" data-id', x.id, { title: x.name, sub: esc([x.serves ? "Serves " + x.serves : "", from.length ? "From " + money(Math.min.apply(null, from)) : ""].filter(Boolean).join(" · ")), on: d.sizeId === x.id, thumb: thumb({ sizeId: x.id }), cls: wz && wz.three ? "mk-opt--tall" : "" }); }));
      var height = opts("mk-opts--2", heights(d).map(function (x) { var c = cell(d, d.sizeId, d.typeId, x.id)[0]; return tile('data-mk-pick="heightId" data-id', x.id, { title: x.name, sub: c ? money(c.price) : "", on: d.heightId === x.id, thumb: thumb({ heightId: x.id }), cls: wz && wz.three ? "mk-opt--tall" : "" }); }));
      var flavour = opts("mk-opts--3", O.flavours.map(function (x, i) { return tile('data-mk-pick="flavourId" data-id', x.id, { title: x.name, sub: plus(x.price), on: d.flavourId === x.id, cls: "mk-opt--row" }); }));
      function extra(k, list) { return opts("mk-opts--3", [tile('data-mk-pick="' + k + '" data-id', null, { title: "None", on: !d[k], cls: "mk-opt--row" })].concat(list.map(function (x) { return tile('data-mk-pick="' + k + '" data-id', x.id, { title: x.name, sub: esc([x.grams ? x.grams + " g" : ""].filter(Boolean).join("")) + (x.grams ? " · " : "") + plus(x.price), on: d[k] === x.id, cls: "mk-opt--row" }); }))); }
      var style = opts("mk-opts--3", [tile('data-mk-pick="styleId" data-id', null, { title: "Plain", sub: "Included", on: !d.styleId, thumb: thumb({ styleId: null, colourId: null, themeIds: [] }), cls: "mk-opt--tall" })].concat(sts.map(function (x) {
        return tile('data-mk-pick="styleId" data-id', x.id, { title: x.name, sub: plus(stylePrice(x, d.sizeId)), on: d.styleId === x.id, art: x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : "", thumb: thumb({ styleId: x.id }), cls: "mk-opt--tall" });
      })));
      var colour = opts("mk-opts--3", O.colours.map(function (x) { return tile('data-mk-pick="colourId" data-id', x.id, { title: x.name, sub: plus(x.price), on: d.colourId === x.id, art: dot(/^#[0-9a-f]{3,8}$/i.test(x.hex || "") ? x.hex : "#ddd"), cls: "mk-opt--row" }); }));
      var theme = opts("mk-opts--3", O.themes.map(function (x) {
        return tile('data-mk-pick="themeIds" data-id', x.id, { title: x.name, sub: (x.tier ? esc(x.tier === "large" ? "Large" : x.tier === "small" ? "Small" : x.tier) + " · " : "") + plus(x.price), on: (d.themeIds || []).indexOf(x.id) > -1, art: x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : "", thumb: thumb({ themeIds: [x.id] }), cls: "mk-opt--tall" });
      }));
      var message = '<label class="field mk-msg"><input class="input" type="text" data-mk-msg maxlength="' + max + '" value="' + esc(d.message || "") + '" placeholder="Happy birthday!" aria-label="Message on the cake"><small class="muted">' + esc("Up to " + max + " characters") + (mp ? " · + " + money(mp) : "") + "</small></label>";
      // One question a step, in the order and under the names of the admin's Cake builder:
      // Shapes, Types, Sizes, Heights, Flavours, Nuts, Fruits, Styles, Colours, Themes, then the message
      var all = [
        { nav: "Shape", title: "Pick a shape", html: shape, need: d.shapeId ? "" : "Pick a shape" },
        { nav: "Type", title: "Choose the cake", html: type, need: d.typeId ? "" : "Pick the cake" },
        { nav: "Size", title: "Pick a size", html: size, need: d.sizeId ? "" : "Pick a size" },
        { nav: "Height", title: "Pick a height", html: height, need: d.heightId ? "" : "Pick a height" },
        { nav: "Flavour", title: "Choose the flavour", html: flavour, need: d.flavourId ? "" : "Pick a flavour" }
      ];
      if (O.nuts.length) all.push({ nav: "Nuts", title: "Add nuts", lede: "An extra: add some or leave them out.", html: extra("nutsId", O.nuts), need: "" });
      if (O.fruits.length) all.push({ nav: "Fruits", title: "Add fruits", lede: "An extra: add some or leave them out.", html: extra("fruitsId", O.fruits), need: "" });
      all.push({ nav: "Style", title: "Decorate it", lede: "Leave it plain, or pick a style.", html: style, need: "" });
      if (st && st.usesColour) all.push({ nav: "Colour", title: "Pick a colour", html: colour, need: d.colourId ? "" : "Pick a colour" });
      if (st && st.usesThemes) all.push({ nav: "Theme", title: "Pick a theme", lede: (O.themeMax || 1) > 1 ? "Up to " + O.themeMax : "", html: theme, need: (d.themeIds || []).length ? "" : "Pick a theme" });
      all.push({ nav: "Message", title: "Add a message", lede: "Written on the cake by hand. Leave it empty for none.", html: message, need: "" });
      return all;
    }
    function local() {
      var rows = [], sh = byId(O.shapes, d.shapeId), sz = byId(O.sizes, d.sizeId), ty = byId(O.types, d.typeId), hg = byId(O.heights, d.heightId), fl = byId(O.flavours, d.flavourId);
      var nu = byId(O.nuts, d.nutsId), fr = byId(O.fruits, d.fruitsId), st = byId(O.styles, d.styleId), co = byId(O.colours, d.colourId);
      if (sz) rows.push(["Size", sz.name]); else if (sh) rows.push(["Shape", sh.name]);
      if (ty) rows.push(["Cake", ty.name + (hg ? " · " + hg.name : "")]);
      if (fl) rows.push(["Flavour", fl.name]);
      if (nu) rows.push(["Nuts", nu.name]);
      if (fr) rows.push(["Fruits", fr.name]);
      if (st) rows.push(["Decoration", st.name]);
      if (co) rows.push(["Colour", co.name]);
      (d.themeIds || []).forEach(function (id) { var t = byId(O.themes, id); if (t) rows.push(["Theme", t.name]); });
      if (d.message) rows.push(["Message", "“" + d.message + "”"]);
      return rows;
    }
    function summary() {
      var need = missing(), data = priced && priced.data;
      return { title: "Your cake", total: data ? money(data.unitPrice * qty) : "",
        rows: data ? data.lines.map(function (l) { return [l.label, l.step === "message" ? "“" + l.value + "”" : String(l.value).replace(/^(\S+) \1\b/, "$1"), l.price ? money(l.price) : ""]; }) : local(),
        status: data ? null : need ? { kind: "need", text: need + " to see the price." } : priceErr ? { kind: "err", text: priceErr } : { kind: "busy", text: "Pricing your cake…" },
        note: note(O.leadTimeHours || 48, O.branches) };
    }
    function total() {
      if (priced) return { label: qty > 1 ? "Total" : "Price", value: money(priced.data.unitPrice * qty) };
      var b = base(); return b == null ? { label: "", value: "" } : { label: "From", value: money(b) };
    }
    function add() {
      var all = OB.Store.cakes(), key = JSON.stringify(priced.design), same = all.filter(function (x) { return JSON.stringify(x.design) === key; })[0];
      var line = { design: priced.design, price: priced.data.unitPrice, img: priced.data.image || "", qty: qty,
        tags: priced.data.lines.map(function (l) { return l.step === "message" ? "“" + l.value + "”" : l.value; }) };
      if (same) { same.qty = Math.min(20, same.qty + qty); same.price = line.price; } else all.push(line);
      OB.Store.setCakes(all);
      OB.openOverlay("cart");
    }
    function build(o) {
      O = o;
      ["shapes", "types", "sizes", "heights", "prices", "flavours", "nuts", "fruits", "styles", "colours", "themes"].forEach(function (k) { O[k] = O[k] || []; });
      if (!O.shapes.length || !O.prices.length) { closed(); return; }
      if (O.shapes.length === 1) d.shapeId = O.shapes[0].id;
      settle(d);
      wz = wizard(box, { cls: "mk--cake", steps: steps, summary: summary, total: total, look: function () { return look(d); },
        canAdd: function () { return !!priced; }, add: add, qty: function () { return qty; }, setQty: function (n) { qty = n; } });
      // The first paint ran before the wizard knew it draws in 3D, so the renders are asked for now
      wz.paint(); price();
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-mk-pick]"); if (!b) return;
        var k = b.dataset.mkPick, id = b.dataset.id ? +b.dataset.id : null;
        if (k === "themeIds") {
          var t = d.themeIds || [], at = t.indexOf(id), max = O.themeMax || 1;
          if (at > -1) t.splice(at, 1); else if (max === 1) t = [id]; else if (t.length < max) t.push(id); else { OB.toast("Pick up to " + max + " themes", "error"); return; }
          d.themeIds = t;
        } else d[k] = id;
        settle(d); wz.paint(); price();
      });
      box.addEventListener("input", function (e) {
        if (!e.target.matches("[data-mk-msg]")) return;
        d.message = e.target.value.slice(0, O.messageMax || 30);
        wz.emit(); price(); wz.bar(); wz.sum();
      });
    }
    function go() {
      waiting(box, "Loading the cake builder…");
      Promise.all([LIVE.api("GET", "public/custom-cake/options" + q()), LIVE.api("GET", "public/custom-cake/branches" + q()).catch(function () { return { data: [] }; })])
        .then(function (x) { var o = x[0].data; o.branches = x[1].data || []; build(o); }, function (e) {
          if (e.status === 403 || e.status === 404) { closed(); return; }
          failed(box, "We couldn’t load the cake builder", e, go);
        });
    }
    go();
  }

  /* ---------------- a box, a tray, a platter ---------------- */
  function builder(box) {
    var OB = window.OB, LIVE = window.TortaLive, money = OB.money, icon = OB.icon, key = param("key");
    var WHY = {
      size_required: "Pick a size first.", portions_required: "Add something to fill it.", item_unknown: "One of your picks is no longer sold. Choose again.",
      portion_not_step: "Each amount must be a whole step.", kind_repeated: "Each kind can be picked once.", not_full: "It isn’t full yet.", over_full: "That’s more than it holds.",
      ribbon_required: "Pick a ribbon."
    };
    function closed() { empty(box, "box", "This builder is closed right now", "Have a look at the shop meanwhile.", "builder.html", "See what you can build"); }
    function pic(src) { return src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : icon("box", "i-28"); }
    // 250 → "250 g", 1500 → "1.5 kg"; pieces as they are
    function amount(b, n) { return b.unit === "g" ? (n >= 1000 ? (n / 1000).toLocaleString("en-US") + " kg" : n + " g") : b.unit === "scoop" ? n + (n === 1 ? " scoop" : " scoops") : n + (n === 1 ? " piece" : " pieces"); }
    // A cart tag is kept as written, so its amount is written in the page's language
    function tagAmount(b, n) {
      if (!isAr()) return amount(b, n);
      return b.unit === "g" ? (n >= 1000 ? (n / 1000).toLocaleString("en-US") + " كجم" : n + " جم") : b.unit === "scoop" ? n + (n === 1 ? " بولة" : " بولات") : n + " قطعة";
    }
    function each(b, it) { return money(it.price) + (b.unit === "g" ? " / kg" : b.unit === "scoop" ? " a scoop" : " each"); }
    // With no key: what can be made
    function list(all) {
      if (!all.length) { empty(box, "box", "Nothing to build right now", "Have a look at the shop meanwhile.", "shop.html", "Shop all products"); return; }
      box.innerHTML = '<div class="mk-hub">' + all.map(function (b) {
        return '<a class="mk-card" href="builder.html?key=' + encodeURIComponent(b.key) + '"><span class="mk-card__pic">' + pic(b.image) + '</span><span class="mk-card__body"><b>' + esc(b.name) + "</b><small>" + esc(b.intro || "") + '</small><span class="mk-card__cta"><span>Start</span>' + icon("arrow", "i-16") + "</span></span></a>";
      }).join("") + "</div>";
    }
    function one(b) {
      document.title = b.name + " — " + OB.CONFIG.brand;
      var title = $("[data-page-title]"), here = $("[data-crumb-here]"), lede = $("[data-page-lede]");
      if (title) title.textContent = b.name;
      if (here) here.textContent = b.name;
      if (lede) lede.textContent = b.intro || "";
      if (!b.sizes.length || !b.items.length) { closed(); return; }
      var st = { sizeId: b.sizes.length === 1 ? b.sizes[0].id : null, picks: {}, ribbonId: null, card: "", note: "" }, priced = null, pricedDesign = null, priceErr = null, seq = 0, timer = null, qty = 1, wz = null;
      function size() { return byId(b.sizes, st.sizeId); }
      function filled() { var n = 0; Object.keys(st.picks).forEach(function (k) { n += st.picks[k]; }); return n; }
      function need() {
        var s = size(), n = filled();
        if (!s) return "Pick a size";
        if (n < s.capacity) return "Add " + amount(b, s.capacity - n) + " more";
        if (b.ribbons.length && !st.ribbonId) return "Pick a ribbon";
        return "";
      }
      function body() {
        var out = { sizeId: st.sizeId, portions: b.items.filter(function (it) { return st.picks[it.id]; }).map(function (it) { return { itemId: it.id, amount: st.picks[it.id] }; }) };
        if (b.ribbons.length) out.ribbonId = st.ribbonId;
        if (b.card && st.card.trim()) out.card = st.card.trim();
        if (b.note && st.note.trim()) out.note = st.note.trim();
        return out;
      }
      function price() {
        clearTimeout(timer); priced = null; priceErr = null;
        var s = ++seq;
        if (need()) return;
        var want = body();
        timer = setTimeout(function () {
          LIVE.api("POST", "public/builders/" + encodeURIComponent(b.key) + "/price" + q(), want).then(function (r) {
            if (s !== seq) return; priced = r.data; pricedDesign = Object.assign({ builder: b.key }, want); wz.bar(); wz.sum();
          }, function (e) {
            if (s !== seq) return; priceErr = WHY[e.message] || e.message; wz.bar(); wz.sum();
          });
        }, 250);
      }
      // What the build looks like, for the 3D scene: one entry per step of an amount
      function look() {
        var s = size(), rb = byId(b.ribbons, st.ribbonId), sn = s ? s.name : "";
        var variant = b.unit === "scoop" ? (/cone|كون|بسكوت/i.test(sn) ? "cone" : "cup") : /tray|صينية/i.test(b.key + " " + b.name) ? "tray" : /platter|طبق/i.test(b.key + " " + b.name) ? "platter" : "box";
        return { kind: "box", variant: variant, unit: b.unit, slots: s ? Math.round(s.capacity / b.step) : 0, per: b.unit === "g" ? 3 : Math.min(b.step, 3), sizes: b.sizes.map(function (x) { return Math.round(x.capacity / b.step); }),
          pieces: b.items.filter(function (it) { return st.picks[it.id]; }).map(function (it) { return { name: it.name, group: it.group || "", id: it.id, n: Math.round(st.picks[it.id] / b.step), image: it.image || "", colour: flat(it.name, b.items.indexOf(it)) }; }),
          ribbon: rb ? flat(rb.name, b.ribbons.indexOf(rb)) : null, lid: !!b.ribbons.length };
      }
      function meter() {
        var s = size(), n = filled(), cap = s ? s.capacity : 0;
        return '<div class="ship-meter bld-meter mk-meter' + (n >= cap ? " is-done" : "") + '"><span class="ship-meter__icon">' + icon(n >= cap ? "check" : "box", "i-16") + '</span><div class="ship-meter__main"><span class="ship-meter__text">' + esc(amount(b, n) + " of " + amount(b, cap)) + '</span><div class="ship-meter__bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + cap + '" aria-valuenow="' + n + '"><span style="width:' + Math.min(100, Math.round(n / cap * 100)) + '%"></span></div></div></div>';
      }
      function steps() {
        var s = size(), n = filled(), cap = s ? s.capacity : 0, groups = [], by = {}, scoops = b.unit === "scoop";
        b.items.forEach(function (it) { var g = it.group || ""; if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(it); });
        var s1 = opts("mk-opts--3", b.sizes.map(function (x) {
          return tile("data-b-size", x.id, { title: x.name, sub: esc((b.guests && x.guests ? "For " + x.guests + " guests · " : "") + amount(b, x.capacity)) + " · " + money(x.price), on: x.id === st.sizeId, art: x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : "", cls: "mk-opt--tall" });
        }));
        var s2 = !s ? "" : meter() + groups.map(function (g) {
          return (g && groups.length > 1 ? '<h3 class="mk-fill__group">' + esc(g) + "</h3>" : "") + '<div class="mk-fill">' + by[g].map(function (it) {
            var have = st.picks[it.id] || 0;
            return '<div class="mk-item' + (have ? " is-on" : "") + '"><span class="mk-item__pic">' + pic(it.image) + '</span><span class="mk-item__txt"><b>' + esc(it.name) + "</b><small>" + each(b, it) + "</small></span>" +
              '<span class="qty qty--sm"><button type="button" data-b-dec="' + it.id + '" aria-label="' + esc("Less " + it.name) + '"' + (have ? "" : " disabled") + ">" + icon("minus", "i-16") + "</button><span>" + esc(have ? amount(b, have) : "0") + '</span><button type="button" data-b-inc="' + it.id + '" aria-label="' + esc("More " + it.name) + '"' + (n + b.step <= cap ? "" : " disabled") + ">" + icon("plus", "i-16") + "</button></span></div>";
          }).join("") + "</div>";
        }).join("");
        var s3 = (b.ribbons.length ? group("Ribbons", opts("mk-opts--2", b.ribbons.map(function (x, i) { return tile("data-b-ribbon", x.id, { title: x.name, sub: x.price ? "+ " + money(x.price) : "Included", on: x.id === st.ribbonId, art: dot(tint(x.name, i)), cls: "mk-opt--row" }); }))) : "") +
          (b.card ? group("Card message", '<label class="field"><textarea class="input" rows="2" maxlength="200" data-b-text="card" aria-label="Card message" placeholder="Happy Eid!">' + esc(st.card) + "</textarea></label>", "Optional") : "") +
          (b.note ? group("A note for us", '<label class="field"><textarea class="input" rows="2" maxlength="200" data-b-text="note" aria-label="A note for us" placeholder="Less syrup, please">' + esc(st.note) + "</textarea></label>", "Optional") : "");
        var all = [
          { nav: "Size", title: "Pick a size", html: s1, need: s ? "" : "Pick a size" },
          { nav: scoops ? "Flavours" : "Kinds", title: scoops ? "Pick the flavours" : "Fill it", lede: scoops ? "A flavour for every scoop." : "Mix as you like until it is full.", html: s2 + (b.ribbons.length ? "" : s3), need: s && n < cap ? "Add " + amount(b, cap - n) + " more" : "" }
        ];
        if (b.ribbons.length) all.push({ nav: "Ribbon", title: "Pick a ribbon", html: s3, need: st.ribbonId ? "" : "Pick a ribbon" });
        return all;
      }
      function summary() {
        var wantMore = need(), s = size(), mine = b.items.filter(function (it) { return st.picks[it.id]; });
        var rows = priced ? (priced.size ? [["Size", priced.size.name, money(priced.size.price)]] : []).concat(priced.lines.map(function (l) { return [amount(b, l.amount), l.name, money(l.price)]; }), priced.ribbon ? [["Ribbon", priced.ribbon.name, priced.ribbon.price ? money(priced.ribbon.price) : ""]] : [])
          : (s ? [["Size", s.name, money(s.price)]] : []).concat(mine.map(function (it) { return [amount(b, st.picks[it.id]), it.name, ""]; }));
        return { title: priced ? priced.name : b.name, total: priced ? money(priced.unitPrice * qty) : "", rows: rows,
          status: priced ? null : wantMore ? { kind: "need", text: wantMore + " to see the price." } : priceErr ? { kind: "err", text: priceErr } : { kind: "busy", text: "Working out the price…" },
          note: note(b.leadTimeHours, b.branches) };
      }
      function total() {
        if (priced) return { label: qty > 1 ? "Total" : "Price", value: money(priced.unitPrice * qty) };
        var s = size(); return s ? { label: "From", value: money(s.price) } : { label: "", value: "" };
      }
      function add() {
        var all = OB.Store.builds(), k = JSON.stringify(pricedDesign), same = all.filter(function (x) { return JSON.stringify(x.design) === k; })[0], s = size();
        var line = { design: pricedDesign, name: priced.name, price: priced.unitPrice, img: (s && s.image) || b.image || "", qty: qty,
          tags: priced.lines.map(function (l) { return tagAmount(b, l.amount) + " " + l.name; }).concat(priced.ribbon ? [priced.ribbon.name] : [], priced.card ? ["“" + priced.card + "”"] : []) };
        if (same) { same.qty = Math.min(20, same.qty + qty); same.price = line.price; } else all.push(line);
        OB.Store.setBuilds(all);
        OB.openOverlay("cart");
      }
      wz = wizard(box, { cls: "mk--box", steps: steps, summary: summary, total: total, look: look,
        canAdd: function () { return !!(priced && pricedDesign); }, add: add, qty: function () { return qty; }, setQty: function (n) { qty = n; } });
      wz.paint(); price();
      box.addEventListener("click", function (e) {
        var sz = e.target.closest("[data-b-size]"), inc = e.target.closest("[data-b-inc]"), dec = e.target.closest("[data-b-dec]"), rb = e.target.closest("[data-b-ribbon]");
        if (!(sz || inc || dec || rb)) return;
        if (sz) {
          st.sizeId = +sz.dataset.bSize;
          // A smaller size keeps what still fits, from the first pick on
          var cap = size().capacity, used = 0;
          b.items.forEach(function (it) { var a = st.picks[it.id] || 0; if (!a) return; var keep = Math.min(a, Math.floor((cap - used) / b.step) * b.step); if (keep > 0) { st.picks[it.id] = keep; used += keep; } else delete st.picks[it.id]; });
        }
        if (inc) { var id = +inc.dataset.bInc; if (filled() + b.step <= size().capacity) st.picks[id] = (st.picks[id] || 0) + b.step; }
        if (dec) { var di = +dec.dataset.bDec; st.picks[di] = Math.max(0, (st.picks[di] || 0) - b.step); if (!st.picks[di]) delete st.picks[di]; }
        if (rb) st.ribbonId = +rb.dataset.bRibbon;
        // Repainting the list would lose the button under the finger, so focus goes back to it
        var again = inc ? '[data-b-inc="' + inc.dataset.bInc + '"]' : dec ? '[data-b-dec="' + dec.dataset.bDec + '"]' : "";
        wz.paint(); price();
        if (again) { var f = $(again, box); if (f && !f.disabled) f.focus({ preventScroll: true }); }
      });
      box.addEventListener("input", function (e) {
        var f = e.target.closest("[data-b-text]"); if (!f) return;
        st[f.dataset.bText] = f.value.slice(0, 200);
        price(); wz.bar(); wz.sum();
      });
    }
    function go() {
      // Every type has its own page; the list of them is Make Your Own
      if (!key) { location.replace("make.html"); return; }
      waiting(box, "Loading…");
      LIVE.api("GET", "public/builders" + (key ? "/" + encodeURIComponent(key) : "") + q()).then(function (r) {
        if (key) { var b = r.data; b.sizes = b.sizes || []; b.items = b.items || []; b.ribbons = b.ribbons || []; one(b); } else list(r.data || []);
      }, function (e) { if (key && e.status === 404) { closed(); return; } failed(box, "We couldn’t load this page", e, go); });
    }
    go();
  }

  /* ---------------- what can be made ----------------
     The admin's Build Your Own, as it lists it: the Cake builder first, then each
     builder in the admin's order. A type shows while it is on (the cake while it has
     shapes and prices, a builder while it is offered and has a size). Each card
     carries the builder's own line and picture from its Settings, and how far ahead
     it must be ordered. */
  function types() { return window.OB && window.OB.makeTypes ? window.OB.makeTypes() : []; }
  function hub(box) {
    if (!box) return;
    var all = types(), icon = window.OB.icon;
    if (!all.length) { empty(box, "box", "Nothing to make right now", "Have a look at the shop meanwhile.", "shop.html", "Shop all products"); return; }
    box.innerHTML = '<div class="mk-hub mk-types">' + all.map(function (t, i) {
      return '<a class="mk-card mk-card--' + esc(t.key) + '" href="' + esc(t.href) + '" style="--i:' + i + '"><span class="mk-card__pic">' + (t.image ? '<img src="' + esc(t.image) + '" alt="" loading="lazy" decoding="async">' : icon("sparkle", "i-28")) + "</span>" +
        '<span class="mk-card__body"><b>' + esc(t.name) + "</b>" + (t.intro ? "<small>" + esc(t.intro) + "</small>" : "") +
        '<span class="mk-card__foot"><span class="mk-card__cta"><span>Start</span>' + icon("arrow", "i-16") + "</span>" +
        (t.lead ? '<span class="mk-card__lead">' + icon("clock", "i-16") + "<span>" + esc(t.lead >= 48 && t.lead % 24 === 0 ? "Order " + (t.lead / 24) + " days ahead" : "Order " + t.lead + " hours ahead") + "</span></span>" : "") + "</span></span></a>";
    }).join("") + "</div>";
  }

  window.TortaMake = { cake: cake, builder: builder, hub: hub, types: types };
})();
