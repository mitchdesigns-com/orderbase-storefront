/* =====================================================================
   torta-make3d.js — Premium's live 3D scene for "Make your own"
   shared/torta-make.js asks the questions; on every pick it puts what the
   build looks like on the stage (stage.__mk) and fires "mk:state". This
   file draws that: a cake that takes its shape, size, height, finish,
   flavour (a cut slice), nuts, fruits, decoration, colour, toppers and
   message. (A box is drawn flat, from the top: torta-makebox.js.)
   A choice marked data-mk-thumb gets a small render of what it would do.

   Calm on purpose: the model sways a little, turns when dragged, and pops
   once when it changes. Reduced motion stops the sway and the pop.
   With no WebGL the stage is taken away and the page works as Standard's.
   ===================================================================== */
import * as THREE from "./vendor/three.module.min.js";

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;
const CREAM = "#F7EAD3", CHOC = "#4A2A1B", WHITE = "#FFFDF8", GOLD = "#D9A93E";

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
    ms.forEach((m) => { if (m.userData.keep) return; if (m.map) m.map.dispose(); if (m.bumpMap && !m.bumpMap.userData.keep) m.bumpMap.dispose(); m.dispose(); });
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
function canvasTex(w, h, draw, data) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Surface relief, drawn once and kept: palette-knife strokes in buttercream, a few soft dimples in fondant
const RELIEF = {};
function relief(kind) {
  if (RELIEF[kind]) return RELIEF[kind];
  const t = canvasTex(1024, 512, (g, w, h) => {
    const rnd = rng(kind === "cream" ? 3 : 9); g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
    if (kind === "cream") {
      g.lineCap = "round";
      for (let i = 0; i < 520; i++) {
        const y = rnd() * h, x = rnd() * w, len = 60 + rnd() * 420, tilt = (rnd() - 0.5) * 18;
        g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255," + (0.05 + rnd() * 0.12) + ")" : "rgba(0,0,0," + (0.05 + rnd() * 0.12) + ")";
        g.lineWidth = 2 + rnd() * 14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + tilt, x + len, y + tilt * 0.3); g.stroke();
      }
    } else {
      for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(0,0,0,.10)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    }
    g.filter = "blur(1.6px)"; g.drawImage(g.canvas, 0, 0); g.filter = "none";
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)"; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  }, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.keep = true;
  return (RELIEF[kind] = t);
}
// Frosting: soft, a little velvety (sheen), with the knife's marks in it; fondant is smoother and faintly glossy
function frosting(color, sugar, map) {
  const bump = relief(sugar ? "fondant" : "cream").clone(); bump.userData = {}; bump.needsUpdate = true; bump.repeat.set(sugar ? 2 : 3, 1);
  return new THREE.MeshPhysicalMaterial({
    color: map ? 0xffffff : col(color), map: map || null, roughness: sugar ? 0.42 : 0.62, bumpMap: bump, bumpScale: sugar ? 0.6 : 2.2,
    sheen: sugar ? 0.35 : 0.7, sheenRoughness: 0.75, sheenColor: col("#FFFFFF"), clearcoat: sugar ? 0.18 : 0, clearcoatRoughness: 0.55
  });
}
function glossy(color, extra) { return new THREE.MeshPhysicalMaterial(Object.assign({ color: col(color), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }, extra || {})); }
const PORCELAIN = () => { const m = new THREE.MeshPhysicalMaterial({ color: col("#FBFAF7"), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12 }); return m; };

/* ---------------- the pieces of a cake ---------------- */
// The inside of a slice: sponge and cream in layers, the same from top or bottom
function layersTex(flavour, layers, relief) {
  const sponge = { chocolate: ["#4E2B1A"], vanilla: ["#E9C47E"], half: ["#4E2B1A", "#E9C47E"] }[flavour] || ["#E9C47E"];
  return canvasTex(512, 512, (g, w, h) => {
    const cream = h * 0.075, band = (h - cream * (layers - 1)) / layers; let y = 0; const rnd = rng(7);
    for (let i = 0; i < layers; i++) {
      const base = sponge[i % sponge.length];
      g.fillStyle = relief ? "#909090" : base; g.fillRect(0, y, w, band + 1);
      // crumb: open pores, darker at the crust edges
      for (let k = 0; k < 1400; k++) {
        const r = 0.8 + rnd() * rnd() * 4.2;
        g.fillStyle = relief ? "rgba(0,0,0," + (0.25 + rnd() * 0.4) + ")" : (rnd() > 0.35 ? "rgba(0,0,0," + (0.06 + rnd() * 0.12) + ")" : "rgba(255,240,210," + (0.06 + rnd() * 0.1) + ")");
        g.beginPath(); g.ellipse(rnd() * w, y + rnd() * band, r * (1 + rnd()), r, 0, 0, TAU); g.fill();
      }
      if (!relief) { const gr = g.createLinearGradient(0, y, 0, y + band); gr.addColorStop(0, "rgba(60,30,10,.16)"); gr.addColorStop(0.12, "rgba(0,0,0,0)"); gr.addColorStop(0.88, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(60,30,10,.16)"); g.fillStyle = gr; g.fillRect(0, y, w, band); }
      y += band;
      if (i < layers - 1) {
        g.fillStyle = relief ? "#A8A8A8" : (flavour === "chocolate" ? "#EBD3B4" : "#FFF6E6"); g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 2.2);
        for (let x = w; x >= 0; x -= 16) g.lineTo(x, y + cream + Math.sin(x * 0.04 + i * 2) * 2.2);
        g.fill(); y += cream;
      }
    }
  }, relief);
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
const strawberryGeo = () => geo("strawberry", () => new THREE.LatheGeometry([[0, 0], [0.05, 0.004], [0.084, 0.026], [0.096, 0.06], [0.086, 0.11], [0.058, 0.16], [0.026, 0.195], [0, 0.208]].map((p) => new THREE.Vector2(p[0], p[1])), 28));
const berryGeo = () => geo("berry", () => { const g = new THREE.SphereGeometry(0.05, 24, 18); g.scale(1, 0.9, 1); return g; });
// a raspberry: a little dome of drupelets (bumps around evenly spread points)
const raspGeo = () => geo("rasp", () => {
  const g = new THREE.IcosahedronGeometry(0.06, 4), p = g.attributes.position, v = new THREE.Vector3(), pts = [];
  for (let i = 0; i < 46; i++) { const y = 1 - (i / 45) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let best = 9; pts.forEach((q) => { best = Math.min(best, v.distanceTo(q)); });
    const k = 1 + 0.16 * Math.max(0, 1 - Math.pow(best / 0.3, 2)); v.multiplyScalar(0.06 * k); v.y *= 1.12; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
});
const STRAW = () => canvasTex(256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#F2E3C6"); gr.addColorStop(0.1, "#E7484F"); gr.addColorStop(0.35, "#C8102E"); gr.addColorStop(1, "#A50E26"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const rnd = rng(4); for (let y = 14; y < h; y += 15) for (let x = (y / 15) % 2 ? 0 : 8; x < w; x += 16) { const px = x + (rnd() - 0.5) * 4, py = y + (rnd() - 0.5) * 4; g.fillStyle = "rgba(120,0,10,.5)"; g.beginPath(); g.ellipse(px, py, 3.4, 4.2, 0, 0, TAU); g.fill(); g.fillStyle = "#E8C44A"; g.beginPath(); g.ellipse(px, py, 1.4, 2.2, 0, 0, TAU); g.fill(); }
});
const MATF = {};
function fruitMat(kind) {
  if (MATF[kind]) return MATF[kind];
  let m;
  if (kind === "strawberry") m = new THREE.MeshPhysicalMaterial({ map: STRAW(), roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15 });
  else if (kind === "raspberry") m = new THREE.MeshPhysicalMaterial({ color: col("#B0123F"), roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: col("#FF7FA0") });
  else if (kind === "blueberry") m = new THREE.MeshPhysicalMaterial({ color: col("#27305A"), roughness: 0.72, sheen: 1, sheenRoughness: 0.5, sheenColor: col("#8C9CC8") });
  else m = new THREE.MeshPhysicalMaterial({ color: col("#3F8A3A"), roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  m.userData.keep = true; return (MATF[kind] = m);
}
const leafGeo = () => geo("leaf", () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.03, 0.025, 0.06, 0.03, 0.1, 0); s.bezierCurveTo(0.06, -0.03, 0.03, -0.025, 0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g; });
const calyxGeo = () => geo("calyx", () => { const g = new THREE.ExtrudeGeometry(starShape(0.06, 0.022), { depth: 0.004, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; });
function fruit(kind, rnd) {
  if (kind === "strawberry") {
    const g = new THREE.Group(), m = mesh(strawberryGeo(), fruitMat("strawberry")); g.add(m);
    const c = mesh(calyxGeo(), fruitMat("leaf")); c.position.y = 0.006; c.rotation.y = rnd(); g.add(c);
    g.rotation.set((rnd() - 0.5) * 0.5, rnd() * TAU, (rnd() - 0.5) * 0.5); g.scale.setScalar(0.9 + rnd() * 0.3); return g;
  }
  if (kind === "raspberry") { const m = mesh(raspGeo(), fruitMat("raspberry")); m.position.y = 0.06; m.rotation.set(rnd() * 0.4, rnd() * TAU, 0); return m; }
  if (kind === "mint") { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const l = mesh(leafGeo(), fruitMat("leaf")); l.rotation.set(-0.25, i * 2.1 + rnd(), 0.15); l.position.y = 0.012 + i * 0.004; g.add(l); } return g; }
  const b = mesh(berryGeo(), fruitMat("blueberry")); b.position.y = 0.045; b.scale.setScalar(0.85 + rnd() * 0.3);
  const crown = mesh(geo("crown", () => new THREE.TorusGeometry(0.012, 0.004, 6, 12)), mat("#1A1D33", 0.9)); crown.rotation.x = Math.PI / 2; crown.position.y = 0.045; b.add(crown);
  return b;
}
// A drip of ganache, hanging from y = 0: wide where it leaves the top, narrowing, then a drop at the end
function dripGeo(n) {
  return geo("drip" + n, () => {
    const L = 0.08 + n * 0.07, rb = 0.038, yc = -L + rb, pts = [new THREE.Vector2(0, 0.02), new THREE.Vector2(0.054, 0.02), new THREE.Vector2(0.05, -0.012)];
    // the run narrows to a neck, then swells into the drop
    for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.05 - 0.022 * Math.sin(t * Math.PI / 2), -0.012 + t * (yc + 0.02 + 0.012))); }
    for (let i = 0; i <= 10; i++) { const a = 0.3 * Math.PI + (i / 10) * 0.7 * Math.PI; pts.push(new THREE.Vector2(Math.max(0.0001, rb * Math.sin(a)), yc + rb * Math.cos(a) * 0.9)); }
    return new THREE.LatheGeometry(pts.reverse(), 20);
  });
}
// A star-tip piping: a ridged swirl that rises to a soft point, as a pastry bag leaves it
function pipedGeo(R, H, ridges, twist) {
  const T = 18, A = 64, pos = [], idx = [];
  for (let j = 0; j <= T; j++) {
    const t = j / T, r = R * Math.pow(Math.cos(t * Math.PI / 2), 0.7) * (1 - 0.3 * t) + R * 0.04 * (1 - t), y = H * Math.sin(t * Math.PI / 2) * (0.35 + 0.65 * t);
    for (let i = 0; i <= A; i++) { const a = (i / A) * TAU, ridge = Math.pow(Math.max(0, Math.cos(ridges * a + twist * t)), 0.6), rr = r * (0.84 + 0.2 * ridge); pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); }
  }
  for (let j = 0; j < T; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const kissGeo = () => geo("kiss", () => pipedGeo(0.09, 0.13, 7, 2.2));
const shellGeo = () => geo("shell", () => pipedGeo(0.05, 0.07, 8, 3));
let GOLDC = null;
function GOLDM() { if (!GOLDC) { GOLDC = new THREE.MeshPhysicalMaterial({ color: col("#E2B04A"), metalness: 1, roughness: 0.22 }); GOLDC.userData.keep = true; } return GOLDC; }
function stick(h) { const m = mesh(geo("stick", () => new THREE.CylinderGeometry(0.009, 0.009, 1, 6)), mat("#FFFFFF", 0.6)); m.scale.y = h; m.position.y = h / 2; return m; }
function topper(kind, i, k) {
  const g = new THREE.Group(), h = (0.5 + (i % 3) * 0.16) * k;
  g.add(stick(h));
  if (kind === "stars") {
    const s = mesh(geo("star", () => { const x = new THREE.ExtrudeGeometry(starShape(0.17, 0.075), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); x.translate(0, 0, -0.018); return x; }), GOLDM());
    s.scale.setScalar(k * (i === 1 ? 1.25 : 0.95)); s.position.y = h + 0.1 * k; s.rotation.z = (i - 1) * 0.2; g.add(s);
  } else {
    const b = mesh(geo("balloon", () => new THREE.SphereGeometry(0.16, 40, 28)), glossy(["#F2709C", "#F4C542", "#79C9A8"][i % 3], { roughness: 0.28, clearcoatRoughness: 0.05 }));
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

  // a white porcelain cake stand, wide enough for any shape
  const R = (round ? hx : Math.hypot(hx, hz)) + 0.24, foot = Math.max(0.55, R * 0.42), lift = 0.42;
  const stand = mesh(new THREE.LatheGeometry([[0, 0], [foot, 0], [foot, 0.02], [foot * 0.92, 0.045], [foot * 0.35, 0.09], [0.16, 0.16], [0.13, lift - 0.12], [0.2, lift - 0.06], [R * 0.55, lift - 0.035], [R - 0.02, lift - 0.03], [R, lift - 0.015], [R + 0.01, lift + 0.012], [R - 0.03, lift + 0.02], [0, lift + 0.02]].map((p) => new THREE.Vector2(p[0], p[1])), 96), PORCELAIN());
  root.add(stand); cake.position.y = lift + 0.02;

  // body
  const bodyMat = frosting(frost, sugar, s.style === "painted" ? paintTex(frost, 5) : null);
  if (s.style === "painted" && !round) { bodyMat.map.wrapS = bodyMat.map.wrapT = THREE.RepeatWrapping; bodyMat.map.repeat.set(0.3, 0.6); }
  if (!round) { bodyMat.bumpMap.repeat.set(0.5, 0.5); bodyMat.bumpScale *= 0.45; }
  cake.add(mesh(round ? drum(hx, H, bevel) : slab(hx, hz, 0.16, H, bevel), bodyMat));

  // the finish: piped kisses on a sponge cake, a ribbon and pearls on a fondant one
  if (sugar) {
    if (round) { const band = mesh(new THREE.CylinderGeometry(hx + 0.012, hx + 0.012, 0.11, 72, 1, true), mat(pale ? shade(frost, -0.22).getStyle() : GOLD, 0.5)); band.position.y = 0.075; cake.add(band); }
    const n = Math.round(E.per / 0.085);
    cake.add(scatter(geo("pearl", () => new THREE.SphereGeometry(0.036, 20, 14)), new THREE.MeshPhysicalMaterial({ color: col("#F7F1E8"), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.7, iridescenceIOR: 1.5, sheen: 0.5, sheenColor: col("#FFE9F0") }), n, (m, i) => { const p = E.at(i / n, -0.03); m.position.set(p.x, 0.036, p.z); }));
  } else if (s.shape) {
    // a piped border on top, and a smaller shell border at the foot
    const pm = frosting(pale ? shade(frost, 0.03).getStyle() : "#F6E8D2", false); pm.bumpScale = 0.4;
    const n = Math.round(E.per / 0.19);
    cake.add(scatter(kissGeo(), pm, n, (m, i) => { const p = E.at(i / n, 0.115); m.position.set(p.x, H - 0.012, p.z); m.rotation.y = i * 0.7; m.scale.setScalar(0.92 + ((i * 37) % 10) / 60); }));
    const nb = Math.round(E.per / 0.09);
    cake.add(scatter(shellGeo(), pm, nb, (m, i) => { const p = E.at(i / nb, -0.025); m.position.set(p.x, 0, p.z); m.rotation.y = i; }));
  }

  // decoration
  if (s.style === "classic") {
    const glaze = pale ? "#3B1D10" : "#F6E6CC", gm = glossy(glaze, { roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.2 });
    const lid = mesh(round ? drum(hx - 0.005, 0.03, 0.02) : slab(hx - 0.005, hz - 0.005, 0.15, 0.03, 0.012), gm); lid.position.y = H - 0.004; cake.add(lid); top = H + 0.03;
    const n = Math.round(E.per / 0.16);
    for (let i = 0; i < n; i++) {
      const len = 0.1 + rnd() * rnd() * 0.42, p = E.at((i + rnd() * 0.5) / n, -0.012);
      const wd = 0.75 + rnd() * 0.5, bucket = Math.min(5, Math.round(len * 10)), drip = mesh(dripGeo(bucket), gm);
      drip.scale.set(wd, 1, wd * 0.5); drip.position.set(p.x - p.nx * 0.012, H + 0.012, p.z - p.nz * 0.012); drip.rotation.y = Math.atan2(p.nx, p.nz); cake.add(drip);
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
    cake.add(scatter(g, new THREE.MeshPhysicalMaterial({ roughness: almond ? 0.55 : 0.75, sheen: 0.3, flatShading: !almond }), n, (m) => {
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
    const L = Math.min(hx, hz, 1.15) * 0.9, a = 0.68, sl = new THREE.Group(), nl = (s.h || 8) > 10 ? 4 : 3, lt = layersTex(s.flavour, nl), lb = layersTex(s.flavour, nl, true);
    [lt, lb].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1 / H); t.offset.y = 1 - 1 / H; });
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(Math.cos(a / 2) * L, -Math.sin(a / 2) * L); shape.absarc(0, 0, L, -a / 2, a / 2, false); shape.lineTo(0, 0);
    const wedge = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false, curveSegments: 14 }); wedge.rotateX(-Math.PI / 2);
    const fm = frosting(frost, sugar);
    sl.add(mesh(wedge, [fm, new THREE.MeshStandardMaterial({ map: lt, bumpMap: lb, bumpScale: 3, roughness: 0.92 })]));
    const skin = mesh(new THREE.CylinderGeometry(L + 0.004, L + 0.004, H, 24, 1, true, Math.PI / 2 - a / 2, a), fm); skin.position.y = H / 2; sl.add(skin);
    const k = Math.max(0.8, L / 0.9), dish = mesh(geo("dish", () => new THREE.LatheGeometry([[0, 0], [0.46, 0], [0.48, 0.008], [0.5, 0.016], [0.58, 0.028], [0.66, 0.046], [0.705, 0.058], [0.722, 0.066], [0.728, 0.074], [0.72, 0.08], [0.7, 0.078], [0.64, 0.062], [0.56, 0.044], [0.5, 0.036], [0.3, 0.034], [0, 0.034]].map((p) => new THREE.Vector2(p[0], p[1])), 96)), PORCELAIN()); dish.scale.set(k, 1, k);
    // in front and to the right: clear of the board, and the cut face turned to the eye
    const px = round ? (hx + 0.98 * k) * 0.62 : hx * 0.8, pz = round ? (hx + 0.98 * k) * 0.79 : hz + 0.98 * k, turn = -0.62;
    dish.position.set(px, 0, pz);
    sl.rotation.y = turn; sl.position.set(px - Math.cos(turn) * L * 0.6, 0.035, pz + Math.sin(turn) * L * 0.6);
    root.add(dish, sl);
  }
  return Object.assign(settle(root), { setMessage });
}

/* ---------------- light, ground, camera ---------------- */
// A photo studio, used only for what surfaces reflect: a warm room with two softboxes and a window
function studio(renderer) {
  const env = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
  const pos = room.geometry.attributes.position, cols = [], top = col("#FFF8F0"), low = col("#E9D6CF");
  for (let i = 0; i < pos.count; i++) { const k = (pos.getY(i) / 20 + 1) / 2, c = low.clone().lerp(top, Math.pow(k, 0.8)).multiplyScalar(0.55); cols.push(c.r, c.g, c.b); }
  room.geometry.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); env.add(room);
  const box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.97, k * 0.93), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(9, 6, 8, 10, 9, 3.2); box(6, 8, -12, 5, 4, 1.4); box(14, 3, 0, 14, -8, 1.1);
  const t = pm.fromScene(env, 0.035).texture; pm.dispose(); return t;
}
function makeScene(renderer) {
  const scene = new THREE.Scene();
  if (renderer) scene.environment = studio(renderer);
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xe6d2cf, 0.35));
  const key = new THREE.DirectionalLight(0xfff4e8, 2.1); key.position.set(4, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 20; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  const c = key.shadow.camera; c.left = c.bottom = -5; c.right = c.top = 5; c.near = 1; c.far = 24;
  const rim = new THREE.DirectionalLight(0xffe6ef, 0.7); rim.position.set(-5, 4, -4);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.18 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  // a soft contact shadow right under the stand, as a lens sees it
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(60,30,30,.38)"); gr.addColorStop(1, "rgba(60,30,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; blob.name = "contact";
  scene.add(key, rim, ground, blob);
  return scene;
}
function tone(r) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.type = THREE.VSMShadowMap; }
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
function build(s, o) { return buildCake(s, o); }

/* ---------------- the stage ---------------- */
class Stage {
  constructor(el) {
    this.el = el; this.key = ""; this.model = null; this.t0 = performance.now(); this.pop = 0; this.fresh = []; this.had = 0; this.kindKey = "";
    this.drag = null; this.vel = 0; this.angle = 0; this.idle = 0; this.visible = true; this.dirty = true;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; tone(r);
    r.domElement.className = "mk-stage__canvas"; this.view = el.querySelector("[data-mk-view]") || el; this.view.prepend(r.domElement);
    this.scene = makeScene(r); this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100); this.turn = new THREE.Group(); this.scene.add(this.turn);
    new ResizeObserver(() => this.size()).observe(this.view); this.size();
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
    const w = this.view.clientWidth, h = this.view.clientHeight; if (!w || !h) return;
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
    const blob = this.scene.getObjectByName("contact"); if (blob) { const k = Math.max(m.size.x, m.size.z) * 0.62; blob.scale.set(k, k, 1); }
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
    r.setPixelRatio(1); r.setSize(264, 220, false); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; tone(r);
    thumbGL = { r, scene: makeScene(r), cam: new THREE.PerspectiveCamera(26, 1.2, 0.1, 100) };
  }
  const m = build(s, { thumb: true }); m.group.rotation.y = -0.35; thumbGL.scene.add(m.group);
  const blob = thumbGL.scene.getObjectByName("contact"); if (blob) { const k = Math.max(m.size.x, m.size.z) * 0.62; blob.scale.set(k, k, 1); }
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
  if (el.__mk && el.__mk.kind !== "cake") return;
  if (broken) { flat(el); return; }
  let st = STAGES.get(el);
  if (!st) { try { st = new Stage(el); STAGES.set(el, st); } catch (e) { flat(el); return; } }
  st.set(el.__mk);
}
document.addEventListener("mk:state", (e) => show(e.target));
document.addEventListener("mk:painted", (e) => { if (!broken) thumbs(e.target); });
document.querySelectorAll("[data-mk-stage]").forEach((el) => { if (el.__mk) { show(el); const mk = el.closest("[data-mk-3d]"); if (mk && !broken) thumbs(mk); } });
