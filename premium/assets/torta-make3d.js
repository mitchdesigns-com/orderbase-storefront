/* =====================================================================
   torta-make3d.js — Premium's live 3D scene for "Make your own"
   shared/torta-make.js asks the questions; on every pick it puts what the
   build looks like on the stage (stage.__mk) and fires "mk:state". This
   file draws that: a cake that takes its shape, size, height, finish,
   flavour (a cut slice), nuts, fruits, decoration, colour, toppers and
   message, or a box, tray, platter, cup or cone filling up piece by piece.
   A choice marked data-mk-thumb gets a small render of what it would do.

   Calm on purpose: the model sways a little, turns when dragged, and pops
   once when it changes. Reduced motion stops the sway and the pop.
   With no WebGL the stage is taken away and the page works as Standard's.
   ===================================================================== */
import * as THREE from "./vendor/three.module.min.js";

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;
const CREAM = "#FBF0DC", CHOC = "#5A3523", WHITE = "#FFFDF8", GOLD = "#E9B93E";

/* ---------------- small helpers ---------------- */
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function col(c) { return new THREE.Color(c); }
function light(c) { const h = {}; col(c).getHSL(h); return h.l > 0.55; }
function shade(c, by) { const k = col(c), h = {}; k.getHSL(h); k.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + by))); return k; }
const MATS = new Map();
function mat(color, rough = 0.6, extra) {
  if (extra) return new THREE.MeshStandardMaterial(Object.assign({ color: col(color), roughness: rough }, extra));
  const k = color + "|" + rough;
  if (!MATS.has(k)) { const m = new THREE.MeshStandardMaterial({ color: col(color), roughness: rough }); m.userData.keep = true; MATS.set(k, m); }
  return MATS.get(k);
}
const GEO = {};
function geo(name, make) { if (!GEO[name]) { GEO[name] = make(); GEO[name].userData.keep = true; } return GEO[name]; }
function mesh(g, m, shadow = true) { const x = new THREE.Mesh(g, m); x.castShadow = shadow; x.receiveShadow = true; return x; }
function scatter(g, m, n, place) {
  const im = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); const tint = place(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (tint) im.setColorAt(i, c.set(tint)); }
  im.castShadow = true; im.receiveShadow = true; return im;
}
function dispose(root) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { if (m.userData.keep) return; if (m.map) m.map.dispose(); m.dispose(); });
  });
}
function rrect(hx, hz, c) {
  const s = new THREE.Shape(); c = Math.min(c, hx, hz);
  s.moveTo(-hx + c, -hz); s.lineTo(hx - c, -hz); s.quadraticCurveTo(hx, -hz, hx, -hz + c); s.lineTo(hx, hz - c); s.quadraticCurveTo(hx, hz, hx - c, hz);
  s.lineTo(-hx + c, hz); s.quadraticCurveTo(-hx, hz, -hx, hz - c); s.lineTo(-hx, -hz + c); s.quadraticCurveTo(-hx, -hz, -hx + c, -hz);
  return s;
}
// A rounded slab standing on y = 0
function slab(hx, hz, c, h, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(rrect(hx - bevel, hz - bevel, c), { depth: h - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 10 });
  g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2); return g;
}
// A round cake's body: a profile turned around, with a soft top edge
function drum(r, h, bevel) {
  const p = [new THREE.Vector2(0, 0), new THREE.Vector2(r - 0.02, 0), new THREE.Vector2(r, 0.02), new THREE.Vector2(r, h - bevel)];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, h - bevel + Math.sin(a) * bevel)); }
  p.push(new THREE.Vector2(0, h));
  return new THREE.LatheGeometry(p, 80);
}
// Points along a cake's edge (t from 0 to 1, pulled in by inset) and at random on its top
function edger(round, hx, hz) {
  if (round) return {
    per: TAU * hx,
    at(t, inset = 0) { const a = t * TAU, r = hx - inset; return { x: Math.cos(a) * r, z: Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) }; },
    rand(rnd, inset = 0) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * (hx - inset); return { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
  };
  return {
    per: 4 * (hx + hz),
    at(t, inset = 0) {
      const X = hx - inset, Z = hz - inset; let l = (((t % 1) + 1) % 1) * 4 * (X + Z);
      if (l < 2 * X) return { x: -X + l, z: Z, nx: 0, nz: 1 }; l -= 2 * X;
      if (l < 2 * Z) return { x: X, z: Z - l, nx: 1, nz: 0 }; l -= 2 * Z;
      if (l < 2 * X) return { x: X - l, z: -Z, nx: 0, nz: -1 }; l -= 2 * X;
      return { x: -X, z: -Z + l, nx: -1, nz: 0 };
    },
    rand(rnd, inset = 0) { return { x: (rnd() * 2 - 1) * (hx - inset), z: (rnd() * 2 - 1) * (hz - inset) }; }
  };
}
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------------- the pieces of a cake ---------------- */
// The inside of a slice: sponge and cream in layers, the same from top or bottom
function layersTex(flavour, layers) {
  const sponge = { chocolate: ["#5B331F"], vanilla: ["#F2D08A"], half: ["#5B331F", "#F2D08A"] }[flavour] || ["#F2D08A"];
  return canvasTex(256, 256, (g, w, h) => {
    const cream = h * 0.07, band = (h - cream * (layers - 1)) / layers; let y = 0; const rnd = rng(7);
    for (let i = 0; i < layers; i++) {
      g.fillStyle = sponge[i % sponge.length]; g.fillRect(0, y, w, band + 1);
      for (let k = 0; k < 260; k++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.10)"; g.beginPath(); g.arc(rnd() * w, y + rnd() * band, 0.8 + rnd() * 1.6, 0, TAU); g.fill(); }
      y += band;
      if (i < layers - 1) { g.fillStyle = flavour === "chocolate" ? "#F1DCC0" : "#FFF9EE"; g.fillRect(0, y, w, cream + 1); y += cream; }
    }
  });
}
// Loose brush strokes over the cake's own colour
function paintTex(base, seed) {
  const pal = light(base) ? ["#E2125B", "#FF8FB1", "#FFD36B", "#553661", "#A8E0BE"] : ["#FFD36B", "#FF8FB1", "#FFF5EA", "#A8E0BE", "#E2125B"];
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const rnd = rng(seed); g.lineCap = "round";
    for (let i = 0; i < 30; i++) {
      const x = rnd() * w, y = h * (0.05 + rnd() * 0.62), len = 70 + rnd() * 190, tilt = (rnd() - 0.5) * 90;
      g.strokeStyle = pal[i % pal.length]; g.globalAlpha = 0.32 + rnd() * 0.4; g.lineWidth = 16 + rnd() * 40;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + tilt, x + len, y + tilt * 0.4); g.stroke();
      if (x + len > w) { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w + len / 2, y + tilt, x - w + len, y + tilt * 0.4); g.stroke(); }
    }
    g.globalAlpha = 0.9; g.fillStyle = "#E9B93E";
    for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(rnd() * w, h * (0.05 + rnd() * 0.6), 1.5 + rnd() * 3.5, 0, TAU); g.fill(); }
  });
}
function drawMessage(g, w, h, text, colour, rtl) {
  g.clearRect(0, 0, w, h);
  if (!text) return;
  const ar = /[\u0600-\u06FF]/.test(text), face = ar ? '"Cairo", sans-serif' : '"Caveat", "Segoe Script", cursive'; let size = ar ? 150 : 190;
  g.textAlign = "center"; g.textBaseline = "middle"; g.direction = ar || rtl ? "rtl" : "ltr";
  const font = (n) => { g.font = (ar ? "700 " : "600 ") + n + "px " + face; };
  let lines = [text]; font(size);
  // a long message reads better on two lines than squeezed onto one
  if (g.measureText(text).width > w * 0.9 && text.trim().indexOf(" ") > 0) {
    const words = text.trim().split(/\s+/); let best = 1, gap = Infinity;
    for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length); if (d < gap) { gap = d; best = i; } }
    lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")]; size = ar ? 130 : 160;
  }
  font(size);
  while (Math.max.apply(null, lines.map((l) => g.measureText(l).width)) > w * 0.92 && size > 40) { size -= 6; font(size); }
  g.fillStyle = colour;
  const lh = size * 0.92, y0 = h / 2 - (lines.length - 1) * lh / 2 + 6;
  lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh));
}
function starShape(R, r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R, x = Math.cos(a) * q, y = -Math.sin(a) * q; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  s.closePath(); return s;
}
function heartShape(k) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9 * k); s.bezierCurveTo(-1.5 * k, 0.1 * k, -0.8 * k, 1.1 * k, 0, 0.45 * k); s.bezierCurveTo(0.8 * k, 1.1 * k, 1.5 * k, 0.1 * k, 0, -0.9 * k);
  return s;
}
const strawberryGeo = () => geo("strawberry", () => new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.095, 0.04], [0.088, 0.1], [0.055, 0.165], [0.02, 0.2], [0, 0.205]].map((p) => new THREE.Vector2(p[0], p[1])), 20));
const berryGeo = () => geo("berry", () => new THREE.SphereGeometry(0.05, 16, 12));
const raspGeo = () => geo("rasp", () => new THREE.IcosahedronGeometry(0.06, 1));
const kissGeo = () => geo("kiss", () => new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.085, 0.03], [0.07, 0.075], [0.03, 0.12], [0, 0.15]].map((p) => new THREE.Vector2(p[0], p[1])), 14));
function fruit(kind, rnd) {
  if (kind === "strawberry") { const m = mesh(strawberryGeo(), mat("#D7263D", 0.38)); m.rotation.set((rnd() - 0.5) * 0.7, rnd() * TAU, (rnd() - 0.5) * 0.7); const k = 0.9 + rnd() * 0.3; m.scale.setScalar(k); return m; }
  if (kind === "raspberry") { const m = mesh(raspGeo(), mat("#C2185B", 0.5, { flatShading: true })); m.position.y = 0.05; m.rotation.y = rnd() * TAU; return m; }
  if (kind === "mint") { const m = mesh(berryGeo(), mat("#4FA85A", 0.6)); m.scale.set(1.5, 0.22, 0.9); m.position.y = 0.02; m.rotation.set(0.3, rnd() * TAU, 0.2); return m; }
  const b = mesh(berryGeo(), mat("#34407F", 0.45)); b.position.y = 0.045; b.scale.setScalar(0.85 + rnd() * 0.3); return b;
}
function stick(h) { const m = mesh(geo("stick", () => new THREE.CylinderGeometry(0.009, 0.009, 1, 6)), mat("#FFFFFF", 0.6)); m.scale.y = h; m.position.y = h / 2; return m; }
function topper(kind, i, k) {
  const g = new THREE.Group(), h = (0.5 + (i % 3) * 0.16) * k;
  g.add(stick(h));
  if (kind === "stars") {
    const s = mesh(geo("star", () => { const x = new THREE.ExtrudeGeometry(starShape(0.17, 0.075), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); x.translate(0, 0, -0.018); return x; }), mat(GOLD, 0.3, { metalness: 0.35, emissive: col("#5a3d00"), emissiveIntensity: 0.35 }));
    s.scale.setScalar(k * (i === 1 ? 1.25 : 0.95)); s.position.y = h + 0.1 * k; s.rotation.z = (i - 1) * 0.2; g.add(s);
  } else {
    const b = mesh(geo("balloon", () => new THREE.SphereGeometry(0.16, 28, 20)), mat(["#FF6FA5", "#FFD23F", "#7DD3B0"][i % 3], 0.22));
    b.scale.set(k, k * 1.18, k); b.position.y = h + 0.17 * k; g.add(b);
    const knot = mesh(geo("knot", () => new THREE.ConeGeometry(0.03, 0.05, 10)), b.material); knot.scale.setScalar(k); knot.position.y = h - 0.01; g.add(knot);
  }
  return g;
}

/* ---------------- a cake ---------------- */
// s: what shared/torta-make.js says the design looks like. Returns { group, radius, height, setMessage }.
function buildCake(s, o = {}) {
  const root = new THREE.Group(), cake = new THREE.Group(); root.add(cake);
  const round = (s.shape || "circle") === "circle", rnd = rng(11);
  const w = s.w || 22, d = s.d || w;
  const hx = round ? w / 20 : Math.max(w, d) / 20, hz = round ? hx : Math.min(w, d) / 20, H = ((s.h || 8) / 10) * 1.25;
  const sugar = s.type === "sugar", E = edger(round, hx, hz);
  const frost = s.colour || (s.flavour === "chocolate" ? CHOC : sugar ? "#FFF6EC" : CREAM), pale = light(frost);
  const bevel = sugar ? 0.05 : 0.09;
  let top = H;

  // board
  const board = round ? mesh(geo("board" + hx, () => new THREE.CylinderGeometry(hx + 0.22, hx + 0.22, 0.05, 64)), mat(WHITE, 0.5)) : mesh(slab(hx + 0.2, hz + 0.2, 0.2, 0.05), mat(WHITE, 0.5));
  if (round) board.position.y = 0.025;
  const rim = round ? mesh(new THREE.TorusGeometry(hx + 0.22, 0.022, 8, 72), mat(GOLD, 0.35, { metalness: 0.3 })) : null;
  if (rim) { rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; root.add(rim); }
  root.add(board); cake.position.y = 0.05;

  // body
  const bodyMat = s.style === "painted" ? new THREE.MeshStandardMaterial({ map: paintTex(frost, 5), roughness: sugar ? 0.85 : 0.62 }) : mat(frost, sugar ? 0.85 : 0.6);
  if (s.style === "painted" && !round) { bodyMat.map.wrapS = bodyMat.map.wrapT = THREE.RepeatWrapping; bodyMat.map.repeat.set(0.3, 0.6); }
  cake.add(mesh(round ? drum(hx, H, bevel) : slab(hx, hz, 0.16, H, bevel), bodyMat));

  // the finish: piped kisses on a sponge cake, a ribbon and pearls on a fondant one
  if (sugar) {
    if (round) { const band = mesh(new THREE.CylinderGeometry(hx + 0.012, hx + 0.012, 0.11, 72, 1, true), mat(pale ? shade(frost, -0.22).getStyle() : GOLD, 0.5)); band.position.y = 0.075; cake.add(band); }
    const n = Math.round(E.per / 0.085);
    cake.add(scatter(geo("pearl", () => new THREE.SphereGeometry(0.036, 12, 10)), mat("#FFFDF6", 0.25), n, (m, i) => { const p = E.at(i / n, -0.03); m.position.set(p.x, 0.036, p.z); }));
  } else if (s.shape) {
    const n = Math.round(E.per / 0.2);
    cake.add(scatter(kissGeo(), mat(pale ? "#FFFFFF" : "#FFF3DC", 0.55), n, (m, i) => { const p = E.at(i / n, 0.115); m.position.set(p.x, H - 0.01, p.z); m.rotation.y = i; }));
  }

  // decoration
  if (s.style === "classic") {
    const glaze = pale ? "#4A2716" : "#FFF1D6", gm = mat(glaze, 0.22);
    const lid = mesh(round ? drum(hx - 0.005, 0.03, 0.02) : slab(hx - 0.005, hz - 0.005, 0.15, 0.03, 0.012), gm); lid.position.y = H - 0.004; cake.add(lid); top = H + 0.03;
    const n = Math.round(E.per / 0.16);
    for (let i = 0; i < n; i++) {
      const len = 0.1 + rnd() * rnd() * 0.42, p = E.at((i + rnd() * 0.5) / n, -0.012);
      const drip = mesh(geo("drip", () => new THREE.CapsuleGeometry(0.04, 1, 4, 10)), gm); drip.scale.set(1, len, 1); drip.position.set(p.x, H - len / 2 - 0.02, p.z); cake.add(drip);
    }
  }
  if (s.style === "fruits") {
    const n = Math.round(E.per / 0.19), kinds = s.fruits === "blueberry" ? ["blueberry", "raspberry", "blueberry", "strawberry"] : ["strawberry", "blueberry", "raspberry", "strawberry"];
    for (let i = 0; i < n; i++) {
      const p = E.at(i / n, 0.3 + (i % 2) * 0.09), f = fruit(kinds[i % kinds.length], rnd); f.position.x += p.x; f.position.z += p.z; f.position.y += top; cake.add(f);
      if (i % 3 === 0) { const leaf = fruit("mint", rnd), q = E.at((i + 0.5) / n, 0.36); leaf.position.x += q.x; leaf.position.z += q.z; leaf.position.y += top; cake.add(leaf); }
    }
  }
  const themes = s.themes || [];
  if (themes.length) {
    const k = Math.min(hx, hz) * (s.style === "painted" ? 0.8 : 1.05), spots = [[-0.02, -0.5], [0.3, -0.42], [0.52, -0.2], [0.14, -0.3], [-0.3, -0.4]];
    spots.slice(0, themes.length > 1 ? 5 : 3).forEach((p, i) => { const t = topper(themes[i % themes.length], i, k); t.position.set(p[0] * hx, top, p[1] * hz); cake.add(t); });
    // a little confetti in the theme's spirit
    const n = 46, stars = themes[0] === "stars";
    cake.add(scatter(stars ? geo("fleck", () => new THREE.OctahedronGeometry(0.022)) : geo("dotc", () => new THREE.SphereGeometry(0.018, 8, 6)), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n, (m) => {
      const p = E.rand(rnd, 0.22); m.position.set(p.x, top + 0.012, p.z); m.scale.y = 0.4; m.rotation.y = rnd() * 3; return stars ? GOLD : ["#FF6FA5", "#FFD23F", "#7DD3B0", "#8E6BD9"][Math.floor(rnd() * 4)];
    }));
  }

  // extras
  if (s.fruits && s.style !== "fruits") {
    const n = s.fruits === "strawberry" ? 7 : 16, cx = -hx * 0.44, cz = -hz * 0.46, spread = Math.min(hx, hz) * 0.26;
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = spread * Math.sqrt((i + 0.4) / n), f = fruit(s.fruits, rnd); f.position.x += cx + Math.cos(a) * r; f.position.z += cz + Math.sin(a) * r; f.position.y += top; cake.add(f); }
    const leaf = fruit("mint", rnd); leaf.position.x += cx + spread; leaf.position.z += cz - spread * 0.4; leaf.position.y += top; cake.add(leaf);
  }
  if (s.nuts) {
    const almond = s.nuts === "almond", n = Math.round(E.per * (almond ? 26 : 44)), bandH = H * 0.42;
    const g = almond ? geo("almond", () => { const x = new THREE.SphereGeometry(0.05, 10, 8); x.scale(1, 0.62, 0.2); return x; }) : geo("pist", () => new THREE.IcosahedronGeometry(0.026, 0));
    cake.add(scatter(g, new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: !almond }), n, (m) => {
      const p = E.at(rnd(), -0.012), y = 0.04 + Math.pow(rnd(), 1.6) * bandH;
      m.position.set(p.x, y, p.z); m.rotation.y = Math.atan2(p.nx, p.nz); m.rotateZ(rnd() * Math.PI); const k = 0.7 + rnd() * 0.6; m.scale.setScalar(k);
      return almond ? ["#E7CDA0", "#D9B480", "#F0DDB8"][Math.floor(rnd() * 3)] : ["#9BBF5A", "#7FA844", "#B7D67A", "#8C6B3F"][Math.floor(rnd() * 4)];
    }));
  }

  // the message, written on top
  const cw = 1024, ch = 440, canvas = document.createElement("canvas"); canvas.width = cw; canvas.height = ch;
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const pw = (round ? hx * 1.5 : Math.min(hx * 1.6, hz * 2.6)), plate = new THREE.Mesh(new THREE.PlaneGeometry(pw, pw * ch / cw), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, depthWrite: false }));
  plate.rotation.x = -Math.PI / 2; plate.position.set(0, top + 0.012, hz * 0.2); plate.renderOrder = 2; cake.add(plate);
  const ink = s.style === "classic" ? (pale ? "#FFF1D6" : "#5A2A1A") : pale ? "#8E2449" : "#FFF3DC";
  function setMessage(text) {
    drawMessage(canvas.getContext("2d"), cw, ch, text, ink, s.rtl); tex.needsUpdate = true; plate.visible = !!text;
    if (text && document.fonts && document.fonts.load) document.fonts.load('600 190px "Caveat"', text).then(() => { drawMessage(canvas.getContext("2d"), cw, ch, text, ink, s.rtl); tex.needsUpdate = true; if (o.redraw) o.redraw(); }, () => {});
  }
  setMessage(s.message || "");

  // a slice beside it shows the flavour
  if (s.flavour && !o.thumb) {
    const L = Math.min(hx, hz, 1.15) * 0.9, a = 0.68, sl = new THREE.Group(), lt = layersTex(s.flavour, (s.h || 8) > 10 ? 4 : 3);
    lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(1, 1 / H); lt.offset.y = 1 - 1 / H;
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(Math.cos(a / 2) * L, -Math.sin(a / 2) * L); shape.absarc(0, 0, L, -a / 2, a / 2, false); shape.lineTo(0, 0);
    const wedge = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false, curveSegments: 14 }); wedge.rotateX(-Math.PI / 2);
    sl.add(mesh(wedge, [mat(frost, 0.6), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85 })]));
    const skin = mesh(new THREE.CylinderGeometry(L + 0.004, L + 0.004, H, 16, 1, true, Math.PI / 2 - a / 2, a), mat(frost, 0.6)); skin.position.y = H / 2; sl.add(skin);
    const k = Math.max(0.8, L / 0.9), dish = mesh(geo("dish", () => new THREE.CylinderGeometry(0.72, 0.58, 0.045, 48)), mat("#FFFFFF", 0.35)); dish.scale.set(k, 1, k);
    // in front and to the right: clear of the board, and the cut face turned to the eye
    const px = round ? (hx + 0.98 * k) * 0.62 : hx * 0.8, pz = round ? (hx + 0.98 * k) * 0.79 : hz + 0.98 * k, turn = -0.62;
    dish.position.set(px, 0.022, pz);
    sl.rotation.y = turn; sl.position.set(px - Math.cos(turn) * L * 0.6, 0.045, pz + Math.sin(turn) * L * 0.6);
    root.add(dish, sl);
  }
  return Object.assign(settle(root), { setMessage });
}

/* ---------------- the small sweets a box holds ---------------- */
function pieceKind(name) {
  const n = name || "";
  if (/macaron|ماكارون/i.test(n)) return "macaron";
  if (/heart|linzer|قلب/i.test(n)) return "heart";
  if (/clair|إكلير|اكلير/i.test(n)) return "eclair";
  if (/tart|تارت/i.test(n)) return "tart";
  if (/cupcake|كب ?كيك/i.test(n)) return "cupcake";
  if (/brownie|basbousa|baklava|goulash|kunafa|fudge|براون|بسبوسة|بقلاوة|جلاش|كنافة/i.test(n)) return "bar";
  if (/cookie|sabl|sandwich|biscuit|كوكي|سابليه|بسكو/i.test(n)) return "cookie";
  return "dome";
}
function piece(name, colour, rnd) {
  const g = new THREE.Group(), k = pieceKind(name), c = colour || "#E0BE8A";
  if (k === "macaron") {
    const shell = geo("mshell", () => { const x = new THREE.SphereGeometry(0.15, 24, 12, 0, TAU, 0, Math.PI / 2); x.scale(1, 0.55, 1); return x; }), m = mat(c, 0.55);
    const a = mesh(shell, m), b = mesh(shell, m); a.position.y = 0.095; b.rotation.x = Math.PI; b.position.y = 0.075;
    const fill = mesh(geo("mfill", () => new THREE.CylinderGeometry(0.135, 0.135, 0.035, 24)), mat("#FFF7EA", 0.6)); fill.position.y = 0.085; g.add(a, b, fill);
  } else if (k === "heart") {
    const h = mesh(geo("heart", () => { const x = new THREE.ExtrudeGeometry(heartShape(0.13), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); x.rotateX(-Math.PI / 2); return x; }), mat("#EBC98F", 0.7)); h.position.y = 0.012;
    const jam = mesh(geo("jam", () => { const x = new THREE.ExtrudeGeometry(heartShape(0.06), { depth: 0.012, bevelEnabled: false }); x.rotateX(-Math.PI / 2); return x; }), mat("#C2183E", 0.2)); jam.position.y = 0.068; g.add(h, jam);
  } else if (k === "eclair") {
    const body = mesh(geo("eclair", () => { const x = new THREE.CapsuleGeometry(0.07, 0.2, 6, 14); x.rotateZ(Math.PI / 2); return x; }), mat("#E2B878", 0.7)); body.position.y = 0.07;
    const ice = mesh(geo("eclairTop", () => { const x = new THREE.CapsuleGeometry(0.06, 0.19, 6, 14); x.rotateZ(Math.PI / 2); x.scale(1, 0.5, 0.9); return x; }), mat(c === "#F3E2BE" ? "#5B3420" : c, 0.25)); ice.position.y = 0.118; g.add(body, ice);
  } else if (k === "tart") {
    const shell = mesh(geo("tart", () => new THREE.CylinderGeometry(0.15, 0.12, 0.07, 20)), mat("#E0B36E", 0.75)); shell.position.y = 0.035;
    const top = mesh(geo("tartTop", () => new THREE.CylinderGeometry(0.125, 0.125, 0.02, 20)), mat(c, 0.35)); top.position.y = 0.075;
    const b = mesh(berryGeo(), mat(/E4405F/i.test(c) ? "#34407F" : "#D7263D", 0.4)); b.position.y = 0.11; g.add(shell, top, b);
  } else if (k === "cupcake") {
    const cup = mesh(geo("cup", () => new THREE.CylinderGeometry(0.13, 0.095, 0.11, 18)), mat("#FFF5EA", 0.7)); cup.position.y = 0.055;
    const swirl = mesh(geo("swirl", () => new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.13, 0.04], [0.09, 0.09], [0.04, 0.14], [0, 0.17]].map((p) => new THREE.Vector2(p[0], p[1])), 18)), mat(c, 0.5)); swirl.position.y = 0.11; g.add(cup, swirl);
  } else if (k === "bar") {
    const bar = mesh(geo("bar", () => slab(0.12, 0.12, 0.03, 0.09, 0.015)), mat(c, 0.6)); bar.rotation.y = Math.PI / 4;
    const nut = mesh(geo("barNut", () => new THREE.SphereGeometry(0.03, 10, 8)), mat("#9BBF5A", 0.6)); nut.scale.y = 0.6; nut.position.y = 0.098; g.add(bar, nut);
  } else if (k === "cookie") {
    const disc = mesh(geo("cookie", () => { const x = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24); return x; }), mat(c, 0.8)); disc.position.y = 0.025; g.add(disc);
    const dark = light(c);
    for (let i = 0; i < 5; i++) { const chip = mesh(geo("chip", () => new THREE.SphereGeometry(0.02, 8, 6)), mat(dark ? "#4A2716" : "#F3E2BE", 0.5)), a = i * 1.3 + rnd(); chip.position.set(Math.cos(a) * 0.085, 0.052, Math.sin(a) * 0.085); chip.scale.y = 0.6; g.add(chip); }
  } else {
    const dome = mesh(geo("dome", () => { const x = new THREE.SphereGeometry(0.15, 22, 12, 0, TAU, 0, Math.PI / 2); x.scale(1, 0.62, 1); return x; }), mat(c, 0.8));
    const sugar = mesh(geo("domeTop", () => { const x = new THREE.SphereGeometry(0.152, 22, 8, 0, TAU, 0, Math.PI / 4.2); x.scale(1, 0.62, 1); return x; }), mat("#FFFFFF", 0.9)); g.add(dome, sugar);
  }
  g.rotation.y = rnd() * TAU;
  return g;
}
function bow(colour) {
  const g = new THREE.Group(), m = mat(colour, 0.4);
  [-1, 1].forEach((side) => { const loop = mesh(geo("bowLoop", () => new THREE.TorusGeometry(0.16, 0.05, 10, 24)), m); loop.scale.set(1, 0.62, 1.5); loop.rotation.set(Math.PI / 2, 0, 0); loop.position.set(side * 0.19, 0.06, 0); loop.rotation.z = side * 0.35; g.add(loop); });
  const knot = mesh(geo("bowKnot", () => new THREE.SphereGeometry(0.075, 14, 10)), m); knot.position.y = 0.07; g.add(knot);
  return g;
}

/* ---------------- a box, a tray, a platter, a cup or a cone ---------------- */
// Returns { group, radius, height, fresh } — fresh are the pieces added since `had`, to pop in
function buildBox(s, had = 0) {
  const root = new THREE.Group(), rnd = rng(23), fresh = [];
  const n = s.slots || (s.sizes && s.sizes[0]) || 12, per = s.per || 1;
  const list = []; (s.pieces || []).forEach((p) => { for (let i = 0; i < p.n; i++) list.push(p); });
  let radius = 2, height = 0.6;

  if (s.variant === "cup" || s.variant === "cone") {
    const cone = s.variant === "cone";
    if (cone) {
      const waffle = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#D9A25C"; g.fillRect(0, 0, w, h); g.strokeStyle = "#B97F3D"; g.lineWidth = 6; for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } });
      waffle.wrapS = waffle.wrapT = THREE.RepeatWrapping; waffle.repeat.set(3, 1.5);
      const c = mesh(new THREE.ConeGeometry(0.34, 1.15, 40, 1, true), new THREE.MeshStandardMaterial({ map: waffle, roughness: 0.8, side: THREE.DoubleSide })); c.rotation.x = Math.PI; c.position.y = 0.575; root.add(c);
      const stand = mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.5, 32, 1, true), mat("#FFFFFF", 0.4, { side: THREE.DoubleSide })); stand.position.y = 0.25; root.add(stand);
    } else {
      const cup = mesh(new THREE.CylinderGeometry(0.52, 0.36, 0.6, 48, 1, true), mat("#E2125B", 0.5, { side: THREE.DoubleSide })); cup.position.y = 0.3;
      const band = mesh(new THREE.CylinderGeometry(0.505, 0.455, 0.2, 48, 1, true), mat("#FFF5EA", 0.5)); band.position.y = 0.38; band.scale.set(1.004, 1, 1.004);
      const base = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 32), mat("#E2125B", 0.5)); base.position.y = 0.01; root.add(cup, band, base);
    }
    const y0 = cone ? 1.3 : 0.62, spots = cone ? [[0, y0, 0], [0, y0 + 0.4, 0], [0, y0 + 0.78, 0]] : n === 1 ? [[0, y0 + 0.08, 0]] : n === 2 ? [[-0.2, y0 + 0.04, 0.02], [0.2, y0 + 0.06, -0.02]] : [[-0.21, y0 + 0.02, 0.1], [0.21, y0 + 0.02, 0.1], [0, y0 + 0.06, -0.2], [0, y0 + 0.36, 0]];
    const ball = geo("scoop", () => { const g = new THREE.SphereGeometry(0.3, 40, 28), p = g.attributes.position, r2 = rng(3); for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 19) + Math.sin(p.getY(i) * 23 + 1) + Math.sin(p.getZ(i) * 17 + 2)) * 0.012; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; });
    for (let i = 0; i < Math.min(n, spots.length); i++) {
      const p = list[i], m = mesh(ball, p ? mat(p.colour, 0.75) : new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.9, depthWrite: false }), !!p);
      m.position.set(spots[i][0], spots[i][1], spots[i][2]); m.rotation.y = i * 2; if (cone) m.scale.setScalar(1 - i * 0.06);
      root.add(m); if (p && i >= had) fresh.push(m);
      height = spots[i][1] + 0.4;
    }
    return Object.assign(settle(root), { fresh });
  }

  // where each slot sits
  const slots = []; let cell = per > 1 ? 0.62 : 0.4;
  if (s.variant === "tray") {
    const R = Math.max(1.05, Math.sqrt(n) * cell * 0.62);
    for (let i = 0; i < n; i++) { const r = R * 0.84 * Math.sqrt((i + 0.5) / n), a = i * 2.39996; slots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const tray = mesh(new THREE.CylinderGeometry(R + 0.12, R + 0.04, 0.07, 72), mat(GOLD, 0.32, { metalness: 0.4, emissive: col("#4a3200"), emissiveIntensity: 0.3 })); tray.position.y = 0.035;
    const lip = mesh(new THREE.TorusGeometry(R + 0.12, 0.035, 10, 80), tray.material); lip.rotation.x = Math.PI / 2; lip.position.y = 0.08;
    const floor = mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.012, 64), mat("#FFF5EA", 0.8)); floor.position.y = 0.074; root.add(tray, lip, floor);
    radius = R + 0.45; height = 0.5;
    var floorY = 0.08;
  } else {
    const cols = Math.ceil(Math.sqrt(n * 1.5)), rows = Math.ceil(n / cols), W = cols * cell + 0.16, D = rows * cell + 0.16;
    for (let i = 0; i < n; i++) slots.push([(i % cols - (cols - 1) / 2) * cell, (Math.floor(i / cols) - (rows - 1) / 2) * cell]);
    if (s.variant === "platter") {
      const plate = mesh(slab(W / 2 + 0.12, D / 2 + 0.12, 0.22, 0.06, 0.025), mat("#FFFFFF", 0.3)); root.add(plate);
      const well = mesh(slab(W / 2, D / 2, 0.16, 0.012), mat("#F5EFE6", 0.6)); well.position.y = 0.056; root.add(well);
      var floorY = 0.068;
    } else {
      const wall = 0.045, hgt = 0.3, out = mat("#E2125B", 0.55), inn = mat("#FFF5EA", 0.8);
      const base = mesh(new THREE.BoxGeometry(W + wall * 2, 0.04, D + wall * 2), out); base.position.y = 0.02;
      const paper = mesh(new THREE.BoxGeometry(W, 0.012, D), inn); paper.position.y = 0.046;
      [[0, D / 2 + wall / 2, W + wall * 2, wall], [0, -D / 2 - wall / 2, W + wall * 2, wall], [W / 2 + wall / 2, 0, wall, D], [-W / 2 - wall / 2, 0, wall, D]].forEach((q) => {
        const side = mesh(new THREE.BoxGeometry(q[2], hgt, q[3]), [out, out, inn, out, out, out]); side.position.set(q[0], hgt / 2, q[1]); root.add(side);
      });
      root.add(base, paper);
      if (s.lid) {
        const lid = new THREE.Group(), top = mesh(new THREE.BoxGeometry(W + wall * 4, 0.1, D + wall * 4), out); lid.add(top);
        if (s.ribbon) {
          const rm = mat(s.ribbon, 0.4);
          const a = mesh(new THREE.BoxGeometry(W + wall * 4 + 0.01, 0.104, 0.16), rm), b = mesh(new THREE.BoxGeometry(0.16, 0.104, D + wall * 4 + 0.01), rm), bw = bow(s.ribbon); bw.position.y = 0.05; bw.scale.setScalar(Math.min(1.6, W / 1.6)); lid.add(a, b, bw);
        }
        lid.position.set(0, D * 0.34 + 0.1, -D / 2 - 0.34); lid.rotation.x = -1.02; root.add(lid);
        height = Math.max(height, D * 0.72 + 0.3);
      }
      var floorY = 0.052;
    }
    radius = Math.hypot(W / 2, D / 2) + (s.lid ? 0.55 : 0.3); height = Math.max(height, 0.5);
  }
  // an empty slot is a paper case; a filled one holds its sweet (by weight: a little pile of them)
  const caseGeo = geo("case", () => new THREE.CylinderGeometry(0.17, 0.14, 0.04, 20, 1, true)), caseMat = mat("#EADBC8", 0.9, { side: THREE.DoubleSide });
  slots.forEach((p, i) => {
    const it = list[i], g = new THREE.Group(); g.position.set(p[0], floorY, p[1]);
    const liner = mesh(caseGeo, caseMat, false); liner.position.y = 0.02; liner.scale.setScalar(cell / 0.4 * (per > 1 ? 1.25 : 1)); g.add(liner);
    if (it) {
      const hold = new THREE.Group();
      if (per > 1) for (let k = 0; k < per; k++) { const q = piece(it.name, it.colour, rnd), a = k * TAU / per + i; q.scale.setScalar(0.74); q.position.set(Math.cos(a) * 0.13, k === per - 1 && per > 2 ? 0.02 : 0, Math.sin(a) * 0.13); hold.add(q); }
      else hold.add(piece(it.name, it.colour, rnd));
      hold.scale.setScalar(cell / 0.4 * (per > 1 ? 1 : 1));
      g.add(hold); if (i >= had) fresh.push(hold);
    }
    root.add(g);
  });
  return Object.assign(settle(root), { fresh });
}

/* ---------------- light, ground, camera ---------------- */
function makeScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xe9c9d6, 1.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.75); key.position.set(3.5, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  const c = key.shadow.camera; c.left = c.bottom = -5; c.right = c.top = 5; c.near = 1; c.far = 22;
  const fill = new THREE.DirectionalLight(0xffe3ee, 0.55); fill.position.set(-5, 3, 2);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.14 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(key, fill, ground);
  return scene;
}
// Centres a finished model on the turntable and measures it
function settle(root) {
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z;
  const holder = new THREE.Group(); holder.add(root);
  return { group: holder, size };
}
// Fits the camera to a model: wide enough for any turn of it, tall enough for its height seen from above
function frame(cam, size, aspect, pad = 1.16) {
  const vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect), wide = Math.max(size.x, size.z);
  const halfW = wide / 2, halfH = (0.49 * wide + 0.87 * size.y) / 2;
  const dist = Math.max(halfW / Math.tan(hf / 2), halfH / Math.tan(vf / 2)) * pad + wide * 0.25;
  const dir = new THREE.Vector3(0, 0.56, 1).normalize(), y = size.y * 0.42;
  cam.position.copy(dir.multiplyScalar(dist)); cam.position.y += y; cam.lookAt(0, y, 0);
  cam.aspect = aspect; cam.near = 0.1; cam.far = dist * 4; cam.updateProjectionMatrix();
}
function build(s, o) { return s.kind === "box" ? buildBox(s, o && o.had) : buildCake(s, o); }

/* ---------------- the stage ---------------- */
class Stage {
  constructor(el) {
    this.el = el; this.key = ""; this.model = null; this.t0 = performance.now(); this.pop = 0; this.fresh = []; this.had = 0; this.kindKey = "";
    this.drag = null; this.vel = 0; this.angle = 0; this.idle = 0; this.visible = true; this.dirty = true;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.className = "mk-stage__canvas"; el.prepend(r.domElement);
    this.scene = makeScene(); this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100); this.turn = new THREE.Group(); this.scene.add(this.turn);
    new ResizeObserver(() => this.size()).observe(el); this.size();
    new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; if (this.visible) this.loop(); }).observe(el);
    const c = r.domElement;
    c.addEventListener("pointerdown", (e) => { this.drag = { x: e.clientX, a: this.angle }; this.vel = 0; c.setPointerCapture(e.pointerId); el.classList.add("is-held"); });
    c.addEventListener("pointermove", (e) => { if (!this.drag) return; const a = this.drag.a + (e.clientX - this.drag.x) * 0.011; this.vel = a - this.angle; this.angle = a; this.idle = 0; this.dirty = true; });
    const up = () => { this.drag = null; el.classList.remove("is-held"); };
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.loop(); });
    el.hidden = false; el.classList.add("is-live");
    this.loop();
  }
  size() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.aspect = w / h;
    if (this.model) frame(this.camera, this.model.size, this.aspect);
    this.dirty = true;
  }
  set(s) {
    if (!s) return;
    const msg = s.message || "", bare = Object.assign({}, s, { message: "" }), key = JSON.stringify(bare);
    if (key === this.key) { if (this.model && this.model.setMessage && msg !== this.msg) { this.msg = msg; this.model.setMessage(msg); this.faceFront(); this.dirty = true; } return; }
    const kindKey = s.kind + "|" + (s.variant || "") + "|" + (s.slots || 0);
    if (kindKey !== this.kindKey) this.had = 0;
    this.kindKey = kindKey; this.key = key; this.msg = msg;
    if (this.model) { this.turn.remove(this.model.group); dispose(this.model.group); }
    const m = this.model = build(s, { had: this.had, redraw: () => { this.dirty = true; } });
    this.turn.add(m.group);
    if (s.kind === "box") { this.had = (s.pieces || []).reduce((n, p) => n + p.n, 0); this.fresh = REDUCED ? [] : m.fresh; this.freshAt = performance.now(); this.fresh.forEach((f) => { f.userData.to = f.scale.x; f.userData.y0 = f.position.y; f.scale.setScalar(0.001); }); }
    else if (!REDUCED) this.pop = performance.now();
    frame(this.camera, m.size, this.aspect || 1);
    this.el.dataset.kind = s.kind;
    this.dirty = true; this.loop();
  }
  faceFront() { this.idle = 0; this.vel = 0; this.home = true; }
  loop() {
    if (this.raf) return;
    const tick = (now) => {
      this.raf = 0;
      if (!this.visible || document.hidden) return;
      const t = (now - this.t0) / 1000; let moving = false;
      if (!this.drag) {
        if (Math.abs(this.vel) > 0.0004) { this.angle += this.vel; this.vel *= 0.93; moving = true; }
        if (this.home) { this.angle += (0 - this.angle) * 0.12; if (Math.abs(this.angle) < 0.004) { this.angle = 0; this.home = false; } moving = true; }
      }
      // a slow sway, so the eye reads it as a solid thing
      const sway = REDUCED || this.drag ? 0 : Math.sin(t * 0.55) * 0.2;
      this.turn.rotation.y = this.angle + sway;
      if (!REDUCED) moving = true;
      if (this.pop) { const k = Math.min(1, (now - this.pop) / 420), e = 1 - Math.pow(1 - k, 3), back = 1 + Math.sin(k * Math.PI) * 0.035; this.turn.scale.setScalar((0.94 + 0.06 * e) * back); if (k >= 1) { this.pop = 0; this.turn.scale.setScalar(1); } moving = true; }
      if (this.fresh.length) {
        const k = Math.min(1, (now - this.freshAt) / 380), e = 1 - Math.pow(1 - k, 3), s = Math.max(0.001, e * (1 + Math.sin(k * Math.PI) * 0.18));
        this.fresh.forEach((f) => { f.scale.setScalar(s * (f.userData.to || 1)); f.position.y = (f.userData.y0 || 0) + (1 - e) * 0.45; });
        if (k >= 1) this.fresh = []; moving = true;
      }
      if (moving || this.dirty) { this.renderer.render(this.scene, this.camera); this.dirty = false; }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}

/* ---------------- small renders on the choices ---------------- */
const THUMBS = new Map(); let thumbGL = null, thumbQueue = [], thumbBusy = false;
function thumbRender(s) {
  if (!thumbGL) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(264, 220, false); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    thumbGL = { r, scene: makeScene(), cam: new THREE.PerspectiveCamera(26, 1.2, 0.1, 100) };
  }
  const m = build(s, { thumb: true }); m.group.rotation.y = -0.35; thumbGL.scene.add(m.group);
  frame(thumbGL.cam, m.size, 264 / 220, 1.02); thumbGL.r.render(thumbGL.scene, thumbGL.cam);
  const url = thumbGL.r.domElement.toDataURL("image/png");
  thumbGL.scene.remove(m.group); dispose(m.group);
  return url;
}
function putThumb(tile, url) {
  let art = tile.querySelector(".mk-opt__art");
  if (!art) { art = document.createElement("span"); art.className = "mk-opt__art"; tile.prepend(art); }
  art.innerHTML = ""; const img = new Image(); img.src = url; img.alt = ""; img.className = "mk-thumb"; art.append(img); tile.classList.add("has-thumb");
}
function pump() {
  if (thumbBusy) return; thumbBusy = true;
  const step = () => {
    const job = thumbQueue.shift(); if (!job) { thumbBusy = false; return; }
    if (job.tile.isConnected) { try { if (!THUMBS.has(job.key)) THUMBS.set(job.key, thumbRender(job.state)); putThumb(job.tile, THUMBS.get(job.key)); } catch (e) { thumbQueue = []; thumbBusy = false; return; } }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function thumbs(root) {
  thumbQueue = [];
  root.querySelectorAll("[data-mk-thumb]").forEach((tile) => {
    const key = tile.getAttribute("data-mk-thumb");
    if (THUMBS.has(key)) { putThumb(tile, THUMBS.get(key)); return; }
    let state; try { state = JSON.parse(key); } catch (e) { return; }
    thumbQueue.push({ tile, key, state });
  });
  pump();
}

/* ---------------- wiring ---------------- */
const STAGES = new WeakMap(); let broken = false;
function flat(el) { broken = true; el.hidden = true; const mk = el.closest(".mk"); if (mk) mk.classList.remove("mk--3d"); }
function show(el) {
  if (broken) { flat(el); return; }
  let st = STAGES.get(el);
  if (!st) { try { st = new Stage(el); STAGES.set(el, st); } catch (e) { flat(el); return; } }
  st.set(el.__mk);
}
document.addEventListener("mk:state", (e) => show(e.target));
document.addEventListener("mk:painted", (e) => { if (!broken) thumbs(e.target); });
document.querySelectorAll("[data-mk-stage]").forEach((el) => { if (el.__mk) { show(el); const mk = el.closest("[data-mk-3d]"); if (mk && !broken) thumbs(mk); } });
