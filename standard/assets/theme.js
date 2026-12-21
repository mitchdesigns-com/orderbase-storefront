/*
 * theme.js — loaded synchronously in <head> on every page, BEFORE styles paint.
 *
 * Torta Pâtisserie · OrderBase Basic design. Every colour on the site comes from a handful
 * of CSS custom properties on :root (see the TOKENS block at the top of styles.css); this
 * file applies the fixed Torta theme (DEFAULT below) before first paint. The Customize
 * panel is removed in this build, so nothing is read from storage: the theme is DEFAULT.
 *
 * The flash-sale layout (countdown in the top bar and on product pages) follows the
 * dashboard: window.TortaCtl.feature("flashSale") (../shared/torta-control.js loads first).
 */
(function () {
  var KEY = "ob-theme-torta";

  var PRESETS = {
    brand:      { label: "Torta", brand: "#E0195A", accent: "#FFB21E" },
    ink:        { label: "Ink & Amber", brand: "#1C1917", accent: "#B45309" },
    teal:       { label: "Teal",       brand: "#0F9B8E", accent: "#E76F51" },
    rose:       { label: "Rose",       brand: "#D22760", accent: "#2A9D8F" },
    forest:     { label: "Forest",     brand: "#2F6B4F", accent: "#D4A373" },
    terracotta: { label: "Terracotta", brand: "#C2541D", accent: "#3D5A80" },
    cocoa:      { label: "Cocoa",      brand: "#6B4226", accent: "#E9A23B" },
    ocean:      { label: "Ocean",      brand: "#1D5FD6", accent: "#FF7A59" },
    midnight:   { label: "Midnight",   brand: "#111827", accent: "#C9A227" }
  };

  // Torta — "Classic" OrderBase template theme: classic nav, full-width hero, classic cards,
  // sidebar filters, category circles, alternating About page, pill slider dots.
  var DEFAULT = {"preset": "brand", "brand": "#E0195A", "accent": "#FFB21E", "mode": "light", "radius": "soft", "fontEn": "fraunces", "fontAr": "cairo", "fontEyebrow": "body", "nav": "classic", "hero": "split", "card": "classic", "filters": "sidebar", "cats": "circles", "about": "split", "nutrition": "label", "dots": "pill", "flash": "off", "overlay": "off", "stickers": "off", "claims": "off", "panel": "off", "floaties": "off", "promos": "on", "features": "on", "story": "off", "brandicons": "off"};
  var LAYOUTS = {
    nav:     [["classic", "Classic"], ["mega", "All-products menu"], ["inline", "Inline categories"], ["centered", "Centered logo"]],
    hero:    [["full", "Full width"], ["peek", "Center + peek"], ["product", "3D product"], ["split", "Banner + 2 side"], ["stacked", "Full + 2 below"], ["pop", "Brand pop"]],
    card:    [["classic", "Classic"], ["boxed", "Boxed button"], ["hover", "Hover bar"], ["minimal", "Bordered boxes"]],
    filters: [["sidebar", "Sidebar"], ["top", "Top bar"], ["drawer", "Drawer"], ["chips", "Quick chips"]],
    cats:    [["circles", "Circles"], ["grid", "Card grid"], ["slider", "Compact slider"], ["tiles", "Tiles"]],
    about:   [["story", "Story"], ["split", "Alternating"], ["timeline", "Timeline"], ["magazine", "Magazine"], ["pop", "Pop (stickers + 3D)"]],
    nutrition: [["label", "Classic label"], ["cards", "Macro cards"], ["bars", "Daily-value bars"], ["table", "Per 100 g table"]],
    dots:    [["pill", "Progress pill"], ["numbers", "Numbered chips"], ["story", "Story bars"]]
  };

  var RADII = { sharp: ["0px", "0px", "0px"], soft: ["6px", "10px", "16px"], round: ["12px", "18px", "28px"] };
  // ---------- Fonts (Google Fonts) ----------
  // English: a heading + body pairing. Arabic: one family for both, used for every Arabic
  // character (it sits right after the English font in each stack, so mixed text just works).
  // q = the Google Fonts css2 query; the page loads exactly the pair in use.
  var FONTS_EN = {
    opensans:  { label: "Open Sans", display: "Open Sans", body: "Open Sans", weight: "700", q: "family=Open+Sans:wght@400;500;600;700;800" },
    fraunces: { label: "Fraunces + Figtree", display: "Fraunces", body: "Figtree", serif: true, weight: "560", q: "family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,400..700" },
    playfair:  { label: "Playfair Display + Inter", display: "Playfair Display", body: "Inter", serif: true, weight: "600", q: "family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700" },
    dmserif:   { label: "DM Serif Display + DM Sans", display: "DM Serif Display", body: "DM Sans", serif: true, weight: "400", q: "family=DM+Sans:opsz,wght@9..40,400..700&family=DM+Serif+Display" },
    cormorant: { label: "Cormorant + Montserrat", display: "Cormorant Garamond", body: "Montserrat", serif: true, weight: "600", q: "family=Montserrat:wght@400;500;600;700&family=Cormorant+Garamond:wght@500;600;700" },
    grotesk:   { label: "Space Grotesk + Inter", display: "Space Grotesk", body: "Inter", weight: "600", q: "family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700" },
    jakarta:   { label: "Plus Jakarta Sans", display: "Plus Jakarta Sans", body: "Plus Jakarta Sans", weight: "700", q: "family=Plus+Jakarta+Sans:wght@400;500;600;700;800" },
    poppins:   { label: "Poppins", display: "Poppins", body: "Poppins", weight: "600", q: "family=Poppins:wght@400;500;600;700" },
    manrope:   { label: "Manrope", display: "Manrope", body: "Manrope", weight: "700", q: "family=Manrope:wght@400;500;600;700;800" },
    outfit:    { label: "Outfit", display: "Outfit", body: "Outfit", weight: "600", q: "family=Outfit:wght@400;500;600;700" },
    blackhan:  { label: "Black Han Sans + Outfit", display: "Black Han Sans", body: "Outfit", weight: "400", upper: true, q: "family=Outfit:wght@400;500;600;700&family=Black+Han+Sans" }
  };
  var FONTS_AR = {
    tajawal:    { label: "Tajawal", family: "Tajawal", q: "family=Tajawal:wght@400;500;700" },
    cairo:      { label: "Cairo", family: "Cairo", q: "family=Cairo:wght@400;500;600;700" },
    plex:       { label: "IBM Plex Sans Arabic", family: "IBM Plex Sans Arabic", q: "family=IBM+Plex+Sans+Arabic:wght@400;500;600;700" },
    almarai:    { label: "Almarai", family: "Almarai", q: "family=Almarai:wght@400;700" },
    readex:     { label: "Readex Pro", family: "Readex Pro", q: "family=Readex+Pro:wght@400;500;600;700" },
    alexandria: { label: "Alexandria", family: "Alexandria", q: "family=Alexandria:wght@400;500;600;700" },
    kufi:       { label: "Noto Kufi Arabic", family: "Noto Kufi Arabic", q: "family=Noto+Kufi+Arabic:wght@400;500;600;700" },
    naskh:      { label: "Noto Naskh Arabic", family: "Noto Naskh Arabic", q: "family=Noto+Naskh+Arabic:wght@400;500;600;700" },
    messiri:    { label: "El Messiri", family: "El Messiri", q: "family=El+Messiri:wght@400;500;600;700" },
    amiri:      { label: "Amiri", family: "Amiri", q: "family=Amiri:wght@400;700" }
  };
  // Eyebrow: the small label above headings ("New at …"). "body"/"display" reuse the pairing; the rest load their own family.
  var FONTS_EYEBROW = {
    body:       { label: "Same as text" },
    display:    { label: "Same as headings" },
    dmmono:     { label: "DM Mono", family: "DM Mono", stack: "ui-monospace, monospace", upper: true, q: "family=DM+Mono:wght@400;500" },
    spacemono:  { label: "Space Mono", family: "Space Mono", stack: "ui-monospace, monospace", upper: true, q: "family=Space+Mono:wght@400;700" },
    instrument: { label: "Instrument Serif (italic)", family: "Instrument Serif", stack: "Georgia, serif", italic: true, size: "17px", q: "family=Instrument+Serif:ital@1" },
    caveat:     { label: "Caveat (handwritten)", family: "Caveat", stack: "cursive", size: "20px", q: "family=Caveat:wght@500;600" },
    dancing:    { label: "Dancing Script", family: "Dancing Script", stack: "cursive", size: "19px", q: "family=Dancing+Script:wght@500;600" },
    jost:       { label: "Jost (spaced caps)", family: "Jost", stack: "system-ui, sans-serif", upper: true, q: "family=Jost:wght@500;600" }
  };
  function fontPair(t) {
    return { en: FONTS_EN[t.fontEn] || FONTS_EN[DEFAULT.fontEn], ar: FONTS_AR[t.fontAr] || FONTS_AR[DEFAULT.fontAr], eb: FONTS_EYEBROW[t.fontEyebrow] || FONTS_EYEBROW[DEFAULT.fontEyebrow] };
  }
  function fontsUrl(t) { var f = fontPair(t); return "https://fonts.googleapis.com/css2?" + f.en.q + "&" + f.ar.q + (f.eb.q ? "&" + f.eb.q : "") + "&display=swap"; }
  // Pages ship a <link> for the store's fonts; this only adds one when the choice differs (e.g. in Customize)
  function loadFonts(t) {
    var url = fontsUrl(t), links = document.querySelectorAll('link[href^="https://fonts.googleapis.com/css2"]');
    for (var i = 0; i < links.length; i++) if (links[i].getAttribute("href") === url) return;
    var l = document.getElementById("ob-fonts");
    if (!l) { l = document.createElement("link"); l.rel = "stylesheet"; l.id = "ob-fonts"; document.head.appendChild(l); }
    if (l.getAttribute("href") !== url) l.setAttribute("href", url);
  }

  // ---------- Colour maths (WCAG 2.x) ----------
  // The page background each mode paints on: keep in sync with --paper in styles.css.
  var PAPER = { light: "#FFFFFF", dark: "#151311" };
  var INK = { light: "#1A1714", dark: "#F3EFE9" };
  function hexToRgb(hex) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, function (c) { return c + c; });
    var n = parseInt(h, 16);
    if (isNaN(n) || h.length !== 6) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(rgb) { return "#" + rgb.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join("").toUpperCase(); }
  function mix(a, b, t) { var x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function luminance(hex) {
    var rgb = hexToRgb(hex); if (!rgb) return 0;
    var l = rgb.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  function contrast(a, b) { var x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // Best text colour on a fill: whichever of light or dark ink reads better (exact ratio, not a threshold)
  function onColor(hex, mode) {
    var light = "#FFFFFF", dark = "#16130F";
    return contrast(hex, light) >= contrast(hex, dark) ? light : dark;
  }
  // Nudge `fg` toward black or white, as little as possible, until it reaches `min` against `bg`
  function ensure(fg, bg, min) {
    if (contrast(fg, bg) >= min) return fg.toUpperCase();
    var target = luminance(bg) > 0.18 ? "#000000" : "#FFFFFF", out = fg;
    for (var t = 0.04; t <= 1.0001; t += 0.04) { out = mix(fg, target, t); if (contrast(out, bg) >= min) return out; }
    return target;
  }
  function grade(r) { return r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large" : "Fail"; }
  // Everything the page needs to stay readable for one brand/accent/mode combination
  function scheme(t) {
    var mode = t.mode === "dark" ? "dark" : "light", paper = PAPER[mode];
    var brand = t.brand, accent = t.accent;
    // In dark mode a near-black brand vanishes into the page: lift it until buttons stand apart (3:1 non-text)
    if (mode === "dark" && contrast(brand, paper) < 3) brand = ensure(brand, paper, 3);
    var onBrand = onColor(brand), onAccent = onColor(accent);
    // Text versions are checked against the tinted chip they sit on (the worst case), which also covers the plain page
    var brandTint = mix(paper, brand, 0.14), accentTint = mix(paper, accent, 0.18);
    var brandText = ensure(brand, brandTint, 4.5), accentText = ensure(accent, accentTint, 4.5);
    var accentOnInk = ensure(accent, INK[mode], 4.5); // the dark top bar is painted with the ink colour
    // Hover moves away from the text colour, so the label never loses contrast
    var hover = mix(brand, onBrand === "#FFFFFF" ? "#000000" : "#FFFFFF", 0.14);
    return {
      mode: mode, paper: paper, brand: brand, accent: accent, onBrand: onBrand, onAccent: onAccent,
      brandText: brandText, accentText: accentText, accentOnInk: accentOnInk, brandHover: hover,
      report: [
        { label: "Text on brand buttons", fg: onBrand, bg: brand, ratio: contrast(onBrand, brand) },
        { label: "Brand as text and links", fg: brandText, bg: paper, ratio: contrast(brandText, brandTint), adjusted: brandText !== t.brand.toUpperCase(), raw: contrast(t.brand, brandTint) },
        { label: "Text on accent badges", fg: onAccent, bg: accent, ratio: contrast(onAccent, accent) },
        { label: "Accent as text", fg: accentText, bg: paper, ratio: contrast(accentText, accentTint), adjusted: accentText !== t.accent.toUpperCase(), raw: contrast(t.accent, accentTint) },
        { label: "Body text on page", fg: INK[mode], bg: paper, ratio: contrast(INK[mode], paper) }
      ].map(function (r) { r.grade = grade(r.ratio); return r; }),
      liftedBrand: brand !== t.brand
    };
  }

  function read() {
    var copy = {};
    for (var d in DEFAULT) copy[d] = DEFAULT[d];
    var C = window.TortaCtl;
    copy.flash = C && C.feature("flashSale") ? "on" : "off";
    // mark-edits: the section Customize chips (customize.js) keep their choices in this browser
    try {
      var picked = JSON.parse(localStorage.getItem("ob-torta-layout")) || {};
      for (var g in picked) if (LAYOUTS[g] && LAYOUTS[g].some(function (o) { return o[0] === picked[g]; })) copy[g] = picked[g];
    } catch (e) {}
    return copy;
  }

  function save(t) {
    try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {}
  }

  function apply(t) {
    t = t || read();
    var root = document.documentElement;
    var s = root.style;
    var c = scheme(t);
    s.setProperty("--brand", c.brand);
    s.setProperty("--on-brand", c.onBrand);
    s.setProperty("--brand-hover", c.brandHover);
    s.setProperty("--brand-text", c.brandText);
    s.setProperty("--accent", c.accent);
    s.setProperty("--on-accent", c.onAccent);
    s.setProperty("--accent-text", c.accentText);
    s.setProperty("--accent-on-ink", c.accentOnInk);
    var r = RADII[t.radius] || RADII.soft;
    s.setProperty("--r-sm", r[0]);
    s.setProperty("--r", r[1]);
    s.setProperty("--r-lg", r[2]);
    var f = fontPair(t), ar = "'" + f.ar.family + "'";
    s.setProperty("--font-body", "'" + f.en.body + "', " + ar + ", system-ui, sans-serif");
    s.setProperty("--font-display", "'" + f.en.display + "', " + ar + ", " + (f.en.serif ? "Georgia, serif" : "system-ui, sans-serif"));
    s.setProperty("--font-ar", ar + ", system-ui, sans-serif");
    s.setProperty("--display-weight", f.en.weight);
    s.setProperty("--display-case", f.en.upper ? "uppercase" : "none");
    // Uppercase display fonts set bigger and wider: tighten tracking and scale hero headlines down
    if (f.en.upper) { s.setProperty("--display-track", ".01em"); s.setProperty("--display-scale", ".76"); }
    else { s.setProperty("--display-track", ""); s.setProperty("--display-scale", ""); }
    s.setProperty("--font-eyebrow", f.eb.family ? "'" + f.eb.family + "', " + ar + ", " + f.eb.stack : "var(--font-" + (t.fontEyebrow === "display" ? "display" : "body") + ")");
    s.setProperty("--eyebrow-case", f.eb.upper ? "uppercase" : "none");
    s.setProperty("--eyebrow-style", f.eb.italic ? "italic" : "normal");
    s.setProperty("--eyebrow-size", f.eb.size || "13px");
    s.setProperty("--eyebrow-track", f.eb.upper ? ".12em" : ".01em");
    loadFonts(t);
    root.setAttribute("data-theme", t.mode === "dark" ? "dark" : "light");
    for (var k in LAYOUTS) root.setAttribute("data-ly-" + k, t[k] || DEFAULT[k]);
    root.setAttribute("data-ly-flash", t.flash === "on" ? "on" : "off");
    root.setAttribute("data-ly-overlay", t.overlay === "on" ? "on" : "off");
    root.setAttribute("data-ly-stickers", t.stickers === "on" ? "on" : "off");
    root.setAttribute("data-ly-claims", t.claims === "on" ? "on" : "off");
    root.setAttribute("data-ly-promos", t.promos === "off" ? "off" : "on");
    root.setAttribute("data-ly-features", t.features === "off" ? "off" : "on");
    root.setAttribute("data-ly-story", t.story === "off" ? "off" : "on");
    root.setAttribute("data-ly-brandicons", t.brandicons === "on" ? "on" : "off");
    root.setAttribute("data-ly-panel", t.panel === "on" ? "on" : "off");
    root.setAttribute("data-ly-floaties", t.floaties === "on" ? "on" : "off");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t.brand);
  }

  window.OBTheme = { KEY: KEY, PRESETS: PRESETS, DEFAULT: DEFAULT, LAYOUTS: LAYOUTS, RADII: RADII, FONTS_EN: FONTS_EN, FONTS_AR: FONTS_AR, FONTS_EYEBROW: FONTS_EYEBROW, fontsUrl: fontsUrl, read: read, save: save, apply: apply, onColor: onColor, contrast: contrast, scheme: scheme };
  apply();
})();
