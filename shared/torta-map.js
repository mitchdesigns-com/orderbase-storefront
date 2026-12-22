/* =====================================================================
   torta-map.js: the delivery-location map picker (both designs)

   • The shopper sets the delivery point on a map: search, "use my current
     location", or drag the map under the fixed pin.
   • The pin decides the delivery zone and its fee. Typed text never does,
     so nobody can pick a cheap area and type an address somewhere else.
   • Only the building, floor and apartment are typed by hand.

   window.TortaMap.open({ start, note, title, cta, onConfirm(loc) })
     start: { lat, lng } or { district } (optional)
     loc:   { lat, lng, city, area, district, fee, zone, street }
     On the live store (torta-live.js) fee is null: the admin's checkout quote
     prices delivery from the pin, and these circles only name the area.
   window.TortaMap.zoneAt(lat, lng)   → { zone, km } | { zone: null, nearest, km }
   window.TortaMap.zoneFor(location)  → the zone of a saved location
   ===================================================================== */
(function () {
  "use strict";

  var LIVE = function () { return !!(window.TortaData && window.TortaData.LIVE); };
  /* Delivery zones: centre, radius (km) and fee (the fee is the demo's; see LIVE above). Each matches a City → Area → District
     the storefront already uses. A pin outside every circle is outside delivery. */
  var ZONES = [
    { city: "Cairo", area: "New Cairo", district: "Fifth Settlement", lat: 30.0080, lng: 31.4280, km: 3.6, fee: 45 },
    { city: "Cairo", area: "New Cairo", district: "First Settlement", lat: 30.0590, lng: 31.4500, km: 2.6, fee: 55 },
    { city: "Cairo", area: "New Cairo", district: "Rehab", lat: 30.0580, lng: 31.4910, km: 2.4, fee: 45 },
    { city: "Cairo", area: "Maadi", district: "Degla", lat: 29.9600, lng: 31.2620, km: 1.4, fee: 45 },
    { city: "Cairo", area: "Maadi", district: "Sarayat", lat: 29.9630, lng: 31.2490, km: 1.1, fee: 45 },
    { city: "Cairo", area: "Maadi", district: "Old Maadi", lat: 29.9570, lng: 31.2560, km: 1.1, fee: 45 },
    { city: "Cairo", area: "Zamalek", district: "North Zamalek", lat: 30.0690, lng: 31.2200, km: 1.0, fee: 35 },
    { city: "Cairo", area: "Zamalek", district: "South Zamalek", lat: 30.0570, lng: 31.2230, km: 1.0, fee: 35 },
    { city: "Cairo", area: "Heliopolis", district: "Korba", lat: 30.0900, lng: 31.3220, km: 1.6, fee: 70 },
    { city: "Cairo", area: "Heliopolis", district: "Almaza", lat: 30.0840, lng: 31.3430, km: 1.6, fee: 70 },
    { city: "Giza", area: "Sheikh Zayed", district: "District 1", lat: 30.0440, lng: 30.9820, km: 1.8, fee: 55 },
    { city: "Giza", area: "Sheikh Zayed", district: "District 2", lat: 30.0500, lng: 30.9700, km: 1.8, fee: 55 },
    { city: "Giza", area: "Sheikh Zayed", district: "Beverly Hills", lat: 30.0640, lng: 30.9860, km: 1.8, fee: 55 },
    { city: "Giza", area: "6th of October", district: "District 1", lat: 29.9570, lng: 30.9280, km: 2.6, fee: 85 },
    { city: "Giza", area: "6th of October", district: "Hosary", lat: 29.9740, lng: 30.9460, km: 2.2, fee: 85 }
  ];
  ZONES.forEach(function (z, i) { z.id = "z" + i; });
  var DEFAULT = { lat: 30.0080, lng: 31.4280 };
  var CUR = (window.OB_STORE && window.OB_STORE.config && window.OB_STORE.config.currency) || "EGP";
  var LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
  var LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
  var TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  var NOMINATIM = "https://nominatim.openstreetmap.org/";

  function km(a1, o1, a2, o2) {
    var r = Math.PI / 180, dA = (a2 - a1) * r, dO = (o2 - o1) * r;
    var x = Math.sin(dA / 2) * Math.sin(dA / 2) + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dO / 2) * Math.sin(dO / 2);
    return 12742 * Math.asin(Math.sqrt(x));
  }
  // The zone whose centre is closest, as long as the point is inside its circle
  function zoneAt(lat, lng) {
    var best = null, inside = null;
    ZONES.forEach(function (z) {
      var d = km(lat, lng, z.lat, z.lng);
      if (!best || d < best.km) best = { zone: z, km: d };
      if (d <= z.km && (!inside || d < inside.km)) inside = { zone: z, km: d };
    });
    return inside || { zone: null, nearest: best.zone, km: best.km - best.zone.km };
  }
  function zoneFor(loc) {
    if (!loc) return null;
    if (loc.lat != null && loc.lng != null) return zoneAt(+loc.lat, +loc.lng).zone;
    return ZONES.filter(function (z) { return z.district === loc.district && z.area === loc.area; })[0] || null;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function money(n) { return CUR + " " + Number(n).toLocaleString("en-US"); }
  function svg(d, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; }
  var I = {
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', 18),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    gps: svg('<circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/>', 18),
    pin: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>', 18),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 16),
    alert: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>', 16),
    truck: svg('<path d="M3 6.75h10.75v9.5H3zM13.75 9.5h3.6l3.4 3.4v3.35h-7"/><circle cx="7" cy="17.75" r="1.75"/><circle cx="17" cy="17.75" r="1.75"/>', 16)
  };

  /* ---------- lazy-load Leaflet ---------- */
  var leafletReady = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletReady) return leafletReady;
    leafletReady = new Promise(function (ok, fail) {
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = LEAFLET_CSS; document.head.appendChild(css);
      var s = document.createElement("script"); s.src = LEAFLET_JS; s.async = true;
      s.onload = function () { ok(window.L); }; s.onerror = function () { leafletReady = null; fail(new Error("map")); };
      document.head.appendChild(s);
    });
    return leafletReady;
  }

  /* ---------- the dialog ---------- */
  var el = null, map = null, opts = null, picked = null, revTimer = null, searchTimer = null, lastFocus = null, circles = null;
  function build() {
    el = document.createElement("div");
    el.className = "tmap";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "tmap-title");
    el.innerHTML =
      '<div class="tmap__scrim" data-tmap-close></div>' +
      '<div class="tmap__panel">' +
        '<div class="tmap__head"><div><h3 id="tmap-title" data-tmap-title>Set your delivery location</h3><p data-tmap-note>Move the map so the pin sits on your building.</p></div>' +
          '<button type="button" class="tmap__x" data-tmap-close aria-label="Close">' + I.close + "</button></div>" +
        '<div class="tmap__search"><span class="tmap__sico">' + I.search + '</span><input type="search" data-tmap-q placeholder="Search for a street, compound or landmark" aria-label="Search for a place" autocomplete="off">' +
          '<button type="button" class="tmap__gps" data-tmap-gps>' + I.gps + "<span>Use my location</span></button>" +
          '<div class="tmap__results" data-tmap-results hidden></div></div>' +
        '<div class="tmap__map"><div class="tmap__canvas" data-tmap-canvas></div>' +
          '<div class="tmap__pin" aria-hidden="true"><span class="tmap__pin-head">' + I.pin + '</span><span class="tmap__pin-shadow"></span></div>' +
          '<div class="tmap__legend"><i></i>We deliver inside the shaded areas</div>' +
          '<p class="tmap__fail" data-tmap-fail hidden>The map couldn’t load. Check your connection and try again.</p></div>' +
        '<div class="tmap__foot">' +
          '<div class="tmap__status" data-tmap-status></div>' +
          '<button type="button" class="tmap__cta" data-tmap-ok disabled>Confirm location</button>' +
        "</div></div>";
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-tmap-close]")) close();
      var r = e.target.closest("[data-tmap-go]");
      if (r) { var p = r.dataset.tmapGo.split(","); hideResults(); $q().value = r.dataset.label || ""; flyTo(+p[0], +p[1], 17); }
      if (e.target.closest("[data-tmap-notify]")) notifyForm();
    });
    el.addEventListener("submit", function (e) { if (e.target.matches("[data-tmap-ask]")) { e.preventDefault(); askForArea(e.target); } });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (!results().hidden) hideResults(); else close(); }
      if (e.key === "Tab") { // keep focus inside the dialog
        var f = [].slice.call(el.querySelectorAll("button:not([disabled]), input, [data-tmap-go]")), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    $q().addEventListener("input", function () { clearTimeout(searchTimer); searchTimer = setTimeout(search, 450); });
    $q().addEventListener("focus", function () { if (!$q().value.trim()) showSuggestions(); });
    el.querySelector("[data-tmap-gps]").addEventListener("click", locate);
    el.querySelector("[data-tmap-ok]").addEventListener("click", confirm);
  }
  function $q() { return el.querySelector("[data-tmap-q]"); }
  function results() { return el.querySelector("[data-tmap-results]"); }
  function hideResults() { results().hidden = true; }
  function resultRow(lat, lng, title, sub) {
    return '<button type="button" class="tmap__hit" data-tmap-go="' + lat + "," + lng + '" data-label="' + esc(title) + '">' + I.pin + '<span><b>' + esc(title) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span></button>";
  }
  function showSuggestions() {
    var r = results();
    r.innerHTML = '<p class="tmap__rh">Areas we deliver to</p>' + ZONES.map(function (z) { return resultRow(z.lat, z.lng, z.district, z.area + ", " + z.city + (LIVE() ? "" : " · " + money(z.fee))); }).join("");
    r.hidden = false;
  }
  function search() {
    var q = $q().value.trim(), r = results();
    if (q.length < 3) { if (!q) showSuggestions(); else hideResults(); return; }
    var local = ZONES.filter(function (z) { return (z.district + " " + z.area).toLowerCase().indexOf(q.toLowerCase()) > -1; });
    r.innerHTML = '<p class="tmap__rh">Searching…</p>'; r.hidden = false;
    var url = NOMINATIM + "search?format=json&limit=6&countrycodes=eg&accept-language=en&viewbox=30.70,30.25,31.75,29.80&q=" + encodeURIComponent(q);
    fetch(url, { headers: { Accept: "application/json" } }).then(function (x) { return x.json(); }).then(function (list) {
      if ($q().value.trim() !== q) return;
      var rows = local.map(function (z) { return resultRow(z.lat, z.lng, z.district, z.area + ", " + z.city); }).concat((list || []).map(function (h) {
        var parts = String(h.display_name).split(", ");
        return resultRow(h.lat, h.lon, parts[0], parts.slice(1, 4).join(", "));
      }));
      r.innerHTML = rows.length ? rows.join("") : '<p class="tmap__rh">No places found. Try a street or compound name, or move the map.</p>';
    }).catch(function () {
      r.innerHTML = local.length ? local.map(function (z) { return resultRow(z.lat, z.lng, z.district, z.area + ", " + z.city); }).join("") : '<p class="tmap__rh">Search isn’t available right now. Move the map to your building instead.</p>';
    });
  }
  function flyTo(lat, lng, z) { if (map) map.setView([lat, lng], z || 17, { animate: true }); }
  function locate() {
    var b = el.querySelector("[data-tmap-gps]"), label = b.querySelector("span");
    if (!navigator.geolocation) { status("warn", "This browser can’t share a location. Search or move the map instead."); return; }
    b.disabled = true; label.textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(function (pos) {
      b.disabled = false; label.textContent = "Use my location";
      flyTo(pos.coords.latitude, pos.coords.longitude, 17);
    }, function (err) {
      b.disabled = false; label.textContent = "Use my location";
      status("warn", err && err.code === 1 ? "Location access is off. Allow it in your browser settings, or search and move the map instead." : "We couldn’t find you. Search or move the map instead.");
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 120000 });
  }
  function status(kind, html) { var s = el.querySelector("[data-tmap-status]"); s.className = "tmap__status tmap__status--" + kind; s.innerHTML = (kind === "ok" ? I.check : kind === "busy" ? "" : I.alert) + "<div>" + html + "</div>"; }

  // "Tell me when you deliver here" (Deliver to my area): the pin goes to the admin's Dispatch →
  // Expansion Requests. A signed-in shopper is known by their session; a guest leaves a name and a number.
  function notifyForm() {
    var guest = !window.TortaLive.signedIn();
    status("no", "<b>Tell me when you deliver here</b><small>We’ll let you know when we start delivering near this pin.</small>" +
      '<form class="field" data-tmap-ask>' +
      (guest ? '<input class="input" name="name" placeholder="Your name" autocomplete="name" required><input class="input" name="phone" type="tel" placeholder="Mobile number" autocomplete="tel" required>' : "") +
      '<div><button type="submit" class="btn btn--sm btn--primary">Notify me</button></div></form>');
  }
  function askForArea(form) {
    var c = map.getCenter(), lat = +c.lat.toFixed(6), lng = +c.lng.toFixed(6), btn = form.querySelector("button");
    var body = { latitude: lat, longitude: lng };
    if (form.elements.name) { body.name = form.elements.name.value.trim(); body.phone = form.elements.phone.value.trim(); }
    btn.disabled = true;
    // The area is named the way the map names it, so requests for one place count together
    fetch(NOMINATIM + "reverse?format=json&zoom=14&accept-language=en&lat=" + lat + "&lon=" + lng, { headers: { Accept: "application/json" } })
      .then(function (x) { return x.json(); }).catch(function () { return {}; })
      .then(function (j) {
        var a = (j && j.address) || {};
        body.areaName = a.suburb || a.city_district || a.neighbourhood || a.town || a.city || a.state || lat.toFixed(3) + ", " + lng.toFixed(3);
        return window.TortaLive.api("POST", "expansion-requests", body);
      })
      .then(function () {
        status("ok", "<b>Thanks — we’ll let you know</b><small>We’ve noted " + esc(body.areaName) + ". Move the pin into a shaded area to order now.</small>");
      }, function (err) { btn.disabled = false; status("warn", esc(err.message)); });
  }

  // Every time the map stops moving: work out the zone, then look up the street name
  function onMove() {
    var c = map.getCenter(), r = zoneAt(c.lat, c.lng), ok = el.querySelector("[data-tmap-ok]");
    el.classList.remove("is-moving");
    if (!r.zone) {
      picked = null; ok.disabled = true;
      var away = r.km < 1 ? Math.max(100, Math.round(r.km * 1000 / 100) * 100) + " m" : r.km.toFixed(1) + " km";
      status("no", "<b>We don’t deliver here yet</b><small>The nearest delivery area is " + esc(r.nearest.district) + ", " + esc(r.nearest.area) + ", " + away + " away. Move the pin into a shaded area.</small>" +
        '<div><button type="button" class="tmap__jump" data-tmap-go="' + r.nearest.lat + "," + r.nearest.lng + '" data-label="' + esc(r.nearest.district) + '">Go to ' + esc(r.nearest.district) + "</button></div>" +
        (LIVE() && window.TortaLive ? '<div><button type="button" class="tmap__jump" data-tmap-notify>Tell me when you deliver here</button></div>' : ""));
      return;
    }
    var z = r.zone;
    picked = { lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6), city: z.city, area: z.area, district: z.district, fee: LIVE() ? null : z.fee, zone: z.id, street: "" };
    ok.disabled = false;
    paintOk("Finding the street…");
    clearTimeout(revTimer);
    var mine = picked;
    revTimer = setTimeout(function () {
      fetch(NOMINATIM + "reverse?format=json&zoom=18&accept-language=en&lat=" + mine.lat + "&lon=" + mine.lng, { headers: { Accept: "application/json" } })
        .then(function (x) { return x.json(); }).then(function (j) {
          if (picked !== mine) return;
          var a = (j && j.address) || {};
          mine.street = [a.road || a.pedestrian || a.residential || a.neighbourhood, a.suburb && a.suburb !== mine.district ? a.suburb : ""].filter(Boolean).join(", ");
          paintOk(mine.street || "Street name not on the map");
        }).catch(function () { if (picked === mine) paintOk("Street name not available"); });
    }, 500);
  }
  function paintOk(street) {
    if (!picked) return;
    status("ok", "<b>We deliver here · " + esc(picked.district) + ", " + esc(picked.area) + "</b><small>" + esc(street) + "</small>" +
      '<span class="tmap__fee">' + I.truck + (picked.fee != null ? "Delivery " + money(picked.fee) : "Delivery") + "</span>");
  }

  function open(o) {
    opts = o || {};
    if (!el) build();
    lastFocus = document.activeElement;
    el.querySelector("[data-tmap-title]").textContent = opts.title || "Set your delivery location";
    el.querySelector("[data-tmap-note]").textContent = opts.note || "Move the map so the pin sits on your building. The pin sets your delivery area and fee.";
    el.querySelector("[data-tmap-ok]").textContent = opts.cta || "Confirm location";
    $q().value = ""; hideResults(); picked = null;
    status("busy", "<small>Loading the map…</small>");
    el.classList.add("is-open"); document.documentElement.classList.add("tmap-lock");
    setTimeout(function () { el.querySelector(".tmap__x").focus(); }, 30);
    var s = opts.start || {}, z0 = s.lat != null ? null : zoneFor(s), start = s.lat != null ? s : z0 || DEFAULT;
    loadLeaflet().then(function (L) {
      el.querySelector("[data-tmap-fail]").hidden = true;
      if (!map) {
        map = L.map(el.querySelector("[data-tmap-canvas]"), { zoomControl: false, attributionControl: true }).setView([start.lat, start.lng], 16);
        L.control.zoom({ position: "bottomright" }).addTo(map);
        L.tileLayer(TILES, { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
        circles = ZONES.map(function (z) { return L.circle([z.lat, z.lng], { radius: z.km * 1000, className: "tmap-zone", weight: 1.2, interactive: false }).addTo(map); });
        map.on("movestart", function () { el.classList.add("is-moving"); hideResults(); });
        map.on("moveend", onMove);
      } else map.setView([start.lat, start.lng], s.lat != null ? 17 : 16, { animate: false });
      setTimeout(function () { map.invalidateSize(); onMove(); }, 60);
      if (opts.locate) locate();
    }).catch(function () {
      el.querySelector("[data-tmap-fail]").hidden = false;
      status("no", "<b>The map couldn’t load</b><small>Check your connection, then close and open it again.</small>");
    });
  }
  function close() {
    if (!el || !el.classList.contains("is-open")) return;
    el.classList.remove("is-open"); document.documentElement.classList.remove("tmap-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    if (opts && opts.onCancel) opts.onCancel();
  }
  function confirm() {
    if (!picked) return;
    var loc = picked, cb = opts && opts.onConfirm;
    opts.onCancel = null; close();
    if (cb) cb(loc);
  }

  window.TortaMap = { open: open, close: close, zoneAt: zoneAt, zoneFor: zoneFor, ZONES: ZONES, money: money, leaflet: loadLeaflet, TILES: TILES };
})();
