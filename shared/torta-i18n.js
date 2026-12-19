/* =====================================================================
   torta-i18n.js — the store in Arabic, when the shopper chooses it
   Loaded in <head> right after torta-ar.js (the dictionary), before
   torta-live.js, on every page of both designs.

   The choice is remembered in this browser ("ob-torta-lang"); ?lang=ar or
   ?lang=en in an address sets it too. In Arabic the page is
   <html lang="ar" dir="rtl"> from the first paint, torta-live.js asks the
   admin for every public read with ?lang=ar (names, descriptions, banners,
   categories come back in Arabic), and the store's own words — buttons,
   labels, messages — are swapped from TortaAR as they appear, including
   what the page scripts draw later. A word the dictionary does not have
   stays in English rather than being guessed.

   API: window.TortaI18n { lang, set(lang), t(text) }
   ===================================================================== */
(function () {
  "use strict";
  var KEY = "ob-torta-lang";
  var asked = /[?&]lang=(ar|en)\b/.exec(location.search);
  if (asked) { try { localStorage.setItem(KEY, asked[1]); } catch (e) {} }
  var lang = "en";
  try { lang = localStorage.getItem(KEY) === "ar" ? "ar" : "en"; } catch (e) {}
  var root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  // Arabic reads the mirrored stylesheets (x.rtl.css, made by tools/rtl.mjs)
  // The <link>s sit after this script in <head>, and pages add more later, so each one is
  // swapped as it arrives rather than once now.
  function mirror(l) {
    var href = l.nodeName === "LINK" && l.rel === "stylesheet" && l.getAttribute("href");
    if (href && !/^[a-z-]+:/i.test(href) && /\.css$/.test(href)) l.setAttribute("href", href.replace(/\.css$/, ".rtl.css"));
  }
  if (lang === "ar") {
    Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"]'), mirror);
    new MutationObserver(function (list) {
      list.forEach(function (m) { m.addedNodes.forEach(mirror); });
    }).observe(root, { childList: true, subtree: true });
  }

  function set(next) {
    try { localStorage.setItem(KEY, next === "ar" ? "ar" : "en"); } catch (e) {}
    var url = new URL(location.href);
    url.searchParams.delete("lang");
    location.replace(url.href);
  }

  var DICT = window.TortaAR || {};
  // "Pick any 4 · EGP 236" finds "Pick any {0} · EGP {1}": a key whose numbers the
  // translation repeats becomes a template, so counts and prices still translate
  var NUM = /\d[\d,.]*/g, TPL = {};
  Object.keys(DICT).forEach(function (k) {
    var nk = k.match(NUM);
    if (!nk) return;
    var v = DICT[k], i = 0, ok = true, tk = k.replace(NUM, function () { return "{" + i++ + "}"; });
    var tv = v.replace(NUM, function (n) { var at = nk.indexOf(n); if (at < 0) ok = false; return "{" + at + "}"; });
    if (ok) TPL[tk] = tv;
  });
  // "Shop all {}" matches "Shop all Cakes": the rest of the line is a name, kept as the API gave it.
  // A pattern may hold more than one "{}" ("{}: pick {} gifts"); they fill in the same order.
  // The longest pattern is tried first, or "{} min" would take "Prep 20 min" and leave "Prep" in English.
  var WILD = Object.keys(DICT).filter(function (k) { return k.indexOf("{}") >= 0; })
    .sort(function (a, b) { return b.length - a.length; }).map(function (k) {
      var re = new RegExp("^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\}/g, "(.+)") + "$");
      return [re, DICT[k]];
    });
  var MONEY = /^EGP\s?(-?[\d,.]+)$/;

  function t(text) {
    var s = text.replace(/\s+/g, " ").trim();
    if (!s || !/[A-Za-z]/.test(s)) return null;
    if (Object.prototype.hasOwnProperty.call(DICT, s)) return DICT[s];
    var m = MONEY.exec(s);
    if (m) return m[1] + " ج.م";
    var nums = s.match(NUM);
    if (nums) {
      var i = 0, tk = s.replace(NUM, function () { return "{" + i++ + "}"; });
      if (TPL[tk]) return TPL[tk].replace(/\{(\d+)\}/g, function (_, n) { return nums[+n]; }).replace(/EGP\s?([\d,.]+)/g, "$1 ج.م");
      var money = s.replace(/EGP\s?([\d,.]+)/g, "$1 ج.م");
      if (money !== s && !/[A-Za-z]/.test(money)) return money;
    }
    for (var w = 0; w < WILD.length; w++) {
      var hit = WILD[w][0].exec(s);
      if (hit) { var at = 1; return WILD[w][1].replace(/\{\}/g, function () { var x = hit[at++]; return t(x) || x; }); }
    }
    return null;
  }

  var ATTRS = ["placeholder", "aria-label", "title", "alt"];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };
  function text(node) {
    var p = node.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest("[data-no-i18n],[lang=en]"))) return;
    var out = t(node.nodeValue);
    if (out != null) {
      var lead = /^\s*/.exec(node.nodeValue)[0], tail = /\s*$/.exec(node.nodeValue)[0];
      if (lead + out + tail !== node.nodeValue) node.nodeValue = lead + out + tail;
    }
  }
  function element(el) {
    if (el.closest && el.closest("[data-no-i18n]")) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v) { var out = t(v); if (out != null && out !== v) el.setAttribute(ATTRS[i], out); }
    }
    if ((el.type === "submit" || el.type === "button") && el.nodeName === "INPUT" && el.value) {
      var b = t(el.value); if (b != null && b !== el.value) el.value = b;
    }
  }
  function walk(node) {
    if (node.nodeType === 3) return text(node);
    if (node.nodeType !== 1 || SKIP[node.nodeName]) return;
    element(node);
    var w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (w.nextNode()) (w.currentNode.nodeType === 3 ? text : element)(w.currentNode);
  }

  function start() {
    var title = t(document.title);
    if (title != null) document.title = title;
    walk(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "characterData") text(m.target);
        else if (m.type === "attributes") element(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (lang === "ar") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  }

  window.TortaI18n = { lang: lang, set: set, t: function (s) { return lang === "ar" ? t(s) || s : s; } };
})();
