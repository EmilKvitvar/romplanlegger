// Generelle møbler til katalogen: sofaer i flere stiler, hjørnesofa med sjeselong, stående TV, puff,
// bordlampe, planter, runde tepper og spisebord med stoler. Samme regler som i furniture.js:
// bygd rundt origo, bredde langs z og dybde langs x; sofaer har fronten mot −x, TV-er mot +x.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, fabricTexLight } from './materials.js';
import { boxR, cyl, mesh, softBox } from './meshes.js';
import { seatPoint } from './furniture.js';

/* ---------- sofaer ---------- */
// stilene: klassisk (polstrede armlener, lave ben), moderne (smale armlener, høye ben, kantet), avrundet (myke former, ingen synlige ben, én lang pute)
const STYLE = {
  classic: { arm: 0.15, armH: 0.2, back: 0.22, leg: 0.05, r: 0.05, seatH: 0.45, h: 0.85, cushion: 0.75, tilt: -0.13 },
  modern: { arm: 0.09, armH: 0.13, back: 0.16, leg: 0.14, r: 0.012, seatH: 0.44, h: 0.76, cushion: 0.85, tilt: -0.06 },
  round: { arm: 0.22, armH: 0.15, back: 0.24, leg: 0, r: 0.11, seatH: 0.42, h: 0.78, cushion: 99, tilt: -0.1 },
};
function sofaLegs(g, pts, h) { if (h > 0.001) pts.forEach(([x, z]) => boxR(x - 0.022, x + 0.022, 0, h, z - 0.022, z + 0.022, M.sofaLeg, g)); }

/* ---------- myke puter (den moderne sofaen) ---------- */
const rnd = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
// glatte normaler: slå sammen hjørnepunktene (uten uv), regn normaler, og legg til en tom uv (appearance.js regner uv i meter)
function smooth(g) {
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = mergeVertices(g); m.computeVertexNormals();
  m.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m.attributes.position.count * 2), 2));
  return m;
}
// pute: avrundet boks (dybde w langs x, høyde h, bredde d langs z) som buler på toppen og foran, synker litt der man sitter,
// og har små tilfeldige ujevnheter så ikke alle putene er like
function cushionGeo(w, h, d, o = {}) {
  const r = o.r ?? 0.04, g = smooth(softBox(w, h, d, r, 0)), p = g.attributes.position, R = rnd(o.seed || 7), ph = [R() * 9, R() * 9, R() * 9];
  const hx = w / 2, hy = h / 2, hz = d / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i);
    const z = p.getZ(i);
    const fx = Math.max(0, 1 - (x / hx) ** 2), fy = Math.max(0, 1 - (y / hy) ** 2), fz = Math.max(0, 1 - (z / hz) ** 2);
    if (y > 0) y += (y / hy) * fx * fz * (o.top || 0) - (y / hy) * (o.sag || 0) * Math.exp(-(((x / hx) + 0.15) ** 2 + (z / hz) ** 2) * 2.5);
    if (x < 0) x -= (-x / hx) * fy * fz * (o.front || 0);
    if (x > 0) x += (x / hx) * fy * fz * (o.back || 0);
    const n = 0.0025 * Math.sin(x * 9 + ph[0]) * Math.sin(z * 7 + ph[1]) + 0.0015 * Math.sin(y * 11 + z * 5 + ph[2]);
    const l = Math.hypot(x / hx, y / hy, z / hz) || 1;
    p.setXYZ(i, x + n * (x / hx) / l, y + n * (y / hy) / l, z + n * (z / hz) / l);
  }
  g.computeVertexNormals(); return g;
}
// kanting (piping) langs sømmen der toppen eller bunnen møter siden
function pipingGeo(w, d, r, y) {
  const ex = w / 2 - r + r * 0.72, ez = d / 2 - r + r * 0.72, cr = r * 0.72, pts = [];
  [[ex - cr, ez - cr, 0], [-(ex - cr), ez - cr, Math.PI / 2], [-(ex - cr), -(ez - cr), Math.PI], [ex - cr, -(ez - cr), Math.PI * 1.5]].forEach(([cx, cz, a0]) => {
    for (let k = 0; k <= 4; k++) { const a = a0 + (k / 4) * Math.PI / 2; pts.push(new THREE.Vector3(cx + Math.cos(a) * cr, y, cz + Math.sin(a) * cr)); }
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 160, 0.0055, 6, true);
}
// ett putestykke på plass: x0..x1, y0..y1, z0..z1, med kanting oppe og nede når pipe er satt
function cushion(x0, x1, y0, y1, z0, z1, mat, g, o = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, r = o.r ?? 0.04;
  const m = mesh(cushionGeo(w, h, d, o), mat, g); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (o.pipe) [h / 2 - r * 0.28, -h / 2 + r * 0.28].forEach(y => mesh(pipingGeo(w, d, r, y), M.fabricDark, m, false, true));
  return m;
}
// pynteputer: firkantet pute med «klemte» hjørner, fyllig på midten. Egen lys linfarge (følger ikke sofafargen)
const PILLOW = new THREE.MeshStandardMaterial({ color: 0xcdbba0, map: fabricTexLight, roughness: 1 });
function pillowGeo(sz, t) {
  const g = smooth(new THREE.BoxGeometry(t, sz, sz, 2, 18, 18)), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = (2 * p.getY(i)) / sz, v = (2 * p.getZ(i)) / sz, f = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4)));
    p.setXYZ(i, Math.sign(p.getX(i)) * (t / 2) * (0.05 + 0.95 * Math.pow(f, 0.7)), p.getY(i) * (1 - 0.09 * v * v), p.getZ(i) * (1 - 0.09 * u * u));
    uv.setXY(i, u / 2 + 0.5, v / 2 + 0.5);
  }
  g.computeVertexNormals(); return g;
}
function pillow(x, y, z, sz, lean, turn, g) {
  const m = mesh(pillowGeo(sz, 0.19), PILLOW, g); m.position.set(x, y, z);
  m.rotation.set(0, turn, lean, 'YZX'); return m;
}

// den moderne sofaen, laget for å se ekte ut: tynne armlener, avsmalnende trebein, myke puter med kanting og pynteputer
function buildSofaModern(g, o) {
  const w = o.w, d = o.d, h = o.h || 0.8, L = 0.12, sh = 0.45, a = Math.min(0.12, w * 0.2), bt = Math.min(0.22, d * 0.3), ah = sh + 0.16;
  const ch = o.chaise, zi0 = -w / 2 + a, zi1 = ch ? w / 2 - ch.cw : w / 2 - a, zEnd = ch ? w / 2 : zi1, R = rnd(Math.round(w * 1000 + d * 7));
  // avsmalnende rundbein i tre
  const lp = [[-d / 2 + 0.07, -w / 2 + 0.06], [d / 2 - 0.07, -w / 2 + 0.06], [d / 2 - 0.07, w / 2 - 0.06], [-d / 2 + 0.07, ch ? zi1 - 0.03 : w / 2 - 0.06]];
  if (ch) lp.push([d / 2 - ch.cl + 0.07, w / 2 - 0.06], [d / 2 - ch.cl + 0.07, zi1 + 0.06]);
  lp.forEach(([x, z]) => cyl(0.021, 0.013, L, x, L / 2, z, M.sofaLeg, g, 16));
  // sokkel (litt tilbaketrukket foran, så det blir en skyggefuge under putene), lav ryggramme og armlener
  boxR(-d / 2 + 0.02, d / 2, L, sh - 0.15, zi0, zEnd, M.fabricDark, g, 0.02);
  boxR(d / 2 - 0.1, d / 2, L, sh + 0.14, zi0, zEnd, M.fabricDark, g, 0.03);
  const arm = z0 => cushion(-d / 2, d / 2, L, ah, z0, z0 + a, M.fabricDark, g, { r: 0.035, top: 0.006, front: 0.004, seed: 3 + Math.round(z0 * 10) });
  arm(-w / 2); if (!ch) arm(zi1);
  // seteputer og ryggputer, ett par per sitteplass
  const n = o.seats || Math.max(1, Math.round((zi1 - zi0) / 0.85)), cw = (zi1 - zi0) / n;
  const seat = (x0, x1, z0, z1) => cushion(x0, x1, sh - 0.15, sh + 0.005, z0, z1, M.fabric, g, { r: 0.045, top: 0.022, front: 0.014, sag: 0.012, pipe: true, seed: Math.floor(R() * 1e6) });
  const back = (z0, z1) => {
    const m = cushion(d / 2 - bt - 0.04, d / 2 - 0.03, sh - 0.01, h + 0.02, z0, z1, M.fabric, g, { r: 0.07, top: 0.035, front: 0.035, back: 0.012, pipe: true, seed: Math.floor(R() * 1e6) });
    m.rotation.z = -0.1 - R() * 0.04; m.rotation.x = (R() - 0.5) * 0.03; return m;
  };
  for (let i = 0; i < n; i++) {
    const z0 = zi0 + i * cw + 0.004, z1 = zi0 + (i + 1) * cw - 0.004;
    seat(-d / 2 + 0.005, d / 2 - bt + 0.02, z0, z1); back(z0, z1);
  }
  if (ch) { // sjeselongen: sokkel som stikker fram, lang setepute og ryggpute
    boxR(d / 2 - ch.cl + 0.02, -d / 2 + 0.02, L, sh - 0.15, zi1, w / 2, M.fabricDark, g, 0.02);
    seat(d / 2 - ch.cl + 0.005, d / 2 - bt + 0.02, zi1 + 0.004, w / 2 - 0.004); back(zi1 + 0.004, w / 2 - 0.004);
  }
  // pynteputer: én lener seg mot ryggen i hver ende
  const ps = 0.45, py = sh + ps / 2 - 0.03, px = d / 2 - bt - 0.17;
  if (zi1 - zi0 > 1.0) {
    pillow(px, py, zi0 + 0.24, ps, -0.28, 0.3, g);
    pillow(px, py, (ch ? w / 2 : zi1) - 0.24, ps, -0.24, -0.35, g);
  }
  if (o.sofa !== false) seatPoint(g, -d / 2 + Math.min(0.5, (d - bt) * 0.8), (zi0 + zi1) / 2);
}

// o: { w, d (m), style, seats (antall puter), chaise: { cl (total dybde), cw (bredde) } }  — sjeselongen ligger på +z-siden
function buildSofa(g, o) {
  if (o.style === 'modern') { buildSofaModern(g, o); return; }
  const s = STYLE[o.style] || STYLE.classic, w = o.w, d = o.d, h = o.h || s.h, L = s.leg, sh = s.seatH;
  const a = Math.min(s.arm, w * 0.2), bt = Math.min(s.back, d * 0.3), ah = Math.min(h - 0.05, sh + s.armH);
  const ch = o.chaise, zi0 = -w / 2 + a, zi1 = ch ? w / 2 - ch.cw : w / 2 - a;
  const lp = [[-d / 2 + 0.05, -w / 2 + 0.05], [d / 2 - 0.05, -w / 2 + 0.05], [d / 2 - 0.05, w / 2 - 0.05], [-d / 2 + 0.05, ch ? zi1 : w / 2 - 0.05]];
  if (ch) lp.push([d / 2 - ch.cl + 0.05, w / 2 - 0.05], [d / 2 - ch.cl + 0.05, zi1 + 0.05]);
  sofaLegs(g, lp, L);
  const rb = Math.min(0.03, s.r);
  boxR(-d / 2, d / 2, L, sh - 0.13, zi0, ch ? w / 2 : zi1, M.fabricDark, g, rb);                          // sokkel
  boxR(d / 2 - bt, d / 2, L, h - 0.1, zi0, ch ? w / 2 : zi1, M.fabricDark, g, s.r * 0.8);                // rygg
  boxR(-d / 2, d / 2, L, ah, -w / 2, zi0, M.fabricDark, g, s.r, 0.008);                                  // armlen
  if (!ch) boxR(-d / 2, d / 2, L, ah, zi1, w / 2, M.fabricDark, g, s.r, 0.008);
  const n = o.seats || Math.max(1, Math.round((zi1 - zi0) / s.cushion)), cw = (zi1 - zi0) / n;
  for (let i = 0; i < n; i++) {
    const z0 = zi0 + i * cw + 0.005, z1 = zi0 + (i + 1) * cw - 0.005;
    boxR(-d / 2 + 0.01, d / 2 - bt, sh - 0.13, sh, z0, z1, M.fabric, g, Math.max(0.04, s.r * 0.6), 0.016);
    const bc = boxR(d / 2 - bt - 0.02, d / 2 - bt + 0.18, sh + 0.01, h - 0.02, z0, z1, M.fabric, g, Math.max(0.05, s.r * 0.7), 0.012); bc.rotation.z = s.tilt;
  }
  if (ch) { // sjeselongen: sokkel som stikker fram, lang pute og ryggpute
    boxR(d / 2 - ch.cl, -d / 2 + 0.01, L, sh - 0.13, zi1, w / 2, M.fabricDark, g, rb);
    boxR(d / 2 - ch.cl + 0.01, d / 2 - bt, sh - 0.13, sh, zi1 + 0.005, w / 2 - 0.005, M.fabric, g, Math.max(0.04, s.r * 0.6), 0.016);
    const bc = boxR(d / 2 - bt - 0.02, d / 2 - bt + 0.18, sh + 0.01, h - 0.02, zi1 + 0.005, w / 2 - 0.005, M.fabric, g, Math.max(0.05, s.r * 0.7), 0.012); bc.rotation.z = s.tilt;
  }
  if (o.sofa !== false) seatPoint(g, -d / 2 + Math.min(0.5, (d - bt) * 0.8), (zi0 + zi1) / 2 - (ch ? 0 : 0));
}

function buildPouf(g, o) { // rund puff
  const r = o.w / 2, h = o.h;
  cyl(r, r * 0.96, h - 0.02, 0, (h - 0.02) / 2 + 0.02, 0, M.fabric, g, 40);
  cyl(r * 0.9, r * 0.9, 0.02, 0, 0.01, 0, M.fabricDark, g, 40);
}
function buildOttoman(g, o) { // firkantet fotskammel
  const w = o.w, d = o.d, h = o.h;
  sofaLegs(g, [[-d / 2 + 0.05, -w / 2 + 0.05], [d / 2 - 0.05, -w / 2 + 0.05], [-d / 2 + 0.05, w / 2 - 0.05], [d / 2 - 0.05, w / 2 - 0.05]], 0.08);
  boxR(-d / 2, d / 2, 0.08, h - 0.1, -w / 2, w / 2, M.fabricDark, g, 0.03);
  boxR(-d / 2 + 0.005, d / 2 - 0.005, h - 0.11, h, -w / 2 + 0.005, w / 2 - 0.005, M.fabric, g, 0.05, 0.015);
}

/* ---------- TV på fot (står oppå et møbel; høyden finnes automatisk) ---------- */
function buildStandTV(g, o) {
  const w = o.w, h = o.h, lift = 0.075;
  boxR(-0.12, 0.12, 0, 0.012, -Math.min(0.3, w * 0.22), Math.min(0.3, w * 0.22), M.black, g, 0.004);   // fotplate
  boxR(-0.035, -0.005, 0.012, lift + 0.12, -0.04, 0.04, M.black, g);                                   // hals
  boxR(-0.025, 0.025, lift, lift + h + 0.03, -w / 2 - 0.015, w / 2 + 0.015, M.black, g);               // ramme
  const yc = lift + 0.015 + h / 2;
  const sc = mesh(new THREE.PlaneGeometry(w, h), M.screen, g, false, false); sc.rotation.y = Math.PI / 2; sc.position.set(0.027, yc, 0);
  const p = new THREE.Object3D(); p.position.set(0.03, yc, 0); p.userData.screen = true; g.add(p);
}

/* ---------- høyttalere (fronten mot +x, som TV-ene) ---------- */
// o: { w (bredde), d (dybde), h, drivers: elementer under hverandre (eller kind: 'bar' / 'sub') }
const SPK = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.55 }), CONE = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 }), RIM = new THREE.MeshStandardMaterial({ color: 0x8c8a86, roughness: 0.35, metalness: 0.6 });
function driver(g, x, y, z, r) { // et høyttalerelement på fronten: kant og membran
  const rim = cyl(r, r, 0.01, x, y, z, RIM, g, 28); rim.rotation.z = Math.PI / 2;
  const c = cyl(r * 0.82, r * 0.82, 0.012, x + 0.002, y, z, CONE, g, 28); c.rotation.z = Math.PI / 2;
}
function buildSpeaker(g, o) {
  const w = o.w, d = o.d, h = o.h, x = d / 2;
  if (o.kind === 'bar') { // soundbar: lang og lav, med stoff foran
    boxR(-d / 2, d / 2, 0, h, -w / 2, w / 2, SPK, g, 0.02);
    boxR(x - 0.004, x + 0.002, 0.01, h - 0.01, -w / 2 + 0.03, w / 2 - 0.03, M.fabricDark, g, 0.004); return;
  }
  const lift = o.kind === 'sub' ? 0.02 : h > 0.6 ? 0.03 : 0;
  if (lift) [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => cyl(0.012, 0.012, lift, a * (d / 2 - 0.04), lift / 2, b * (w / 2 - 0.04), RIM, g, 10));
  boxR(-d / 2, d / 2, lift, h, -w / 2, w / 2, SPK, g, 0.012);
  if (o.kind === 'sub') { driver(g, x + 0.004, lift + (h - lift) / 2, 0, Math.min(w, h) * 0.38); return; }
  const n = o.drivers || 2, top = h - 0.06;
  driver(g, x + 0.004, top - 0.02, 0, 0.022); // diskant øverst
  for (let i = 1; i < n; i++) driver(g, x + 0.004, top - 0.03 - i * Math.min(0.2, (h - lift - 0.12) / n), 0, Math.min(w * 0.36, 0.075));
}

/* ---------- pynt ---------- */
function buildTableLamp(g) {
  cyl(0.07, 0.08, 0.025, 0, 0.0125, 0, M.ceramic, g, 32);
  cyl(0.01, 0.01, 0.3, 0, 0.17, 0, M.steel, g, 10);
  const s = mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 36, 1, true), M.shade, g, true, false); s.position.set(0, 0.36, 0);
}
function buildPlantSized(g, o) { // plante i potte; o.h = høyde i meter
  const h = o.h, r = Math.max(0.07, h * 0.18);
  cyl(r, r * 0.78, h * 0.32, 0, h * 0.16, 0, M.pot, g, 28);
  const n = Math.round(5 + h * 5), rnd = i => ((Math.sin(i * 12.9898 + h * 78.233) * 43758.5453) % 1 + 1) % 1; // samme utseende hver gang
  for (let i = 0; i < n; i++) {
    const s = mesh(new THREE.IcosahedronGeometry(r * (0.75 + rnd(i) * 0.5), 1), M.leaf, g);
    s.position.set((rnd(i + 7) - 0.5) * r * 1.8, h * 0.38 + rnd(i + 3) * h * 0.55, (rnd(i + 11) - 0.5) * r * 1.8);
  }
}
function buildRoundRug(g, o) { const r = o.w / 2; cyl(r, r, 0.012, 0, 0.006, 0, M.rug, g, 64); }
function buildSideTable(g, o) {
  const r = o.w / 2, h = o.h;
  cyl(r, r, 0.025, 0, h - 0.0125, 0, M.oak, g, 48);
  cyl(0.02, 0.02, h - 0.025, 0, (h - 0.025) / 2, 0, M.black, g, 12);
  cyl(r * 0.6, r * 0.6, 0.015, 0, 0.0075, 0, M.black, g, 40);
}

/* ---------- spisebord med stoler ---------- */
function chairAt(g, x, z, rot) {
  const c = new THREE.Group(); g.add(c); c.position.set(x, 0, z); c.rotation.y = rot;
  boxR(-0.22, 0.22, 0.43, 0.47, -0.21, 0.21, M.oak, c, 0.015);
  for (const [a, b] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) boxR(a - 0.015, a + 0.015, 0, 0.43, b - 0.015, b + 0.015, M.black, c);
  boxR(-0.2, 0.2, 0.62, 0.82, 0.17, 0.2, M.oak, c, 0.012);
  boxR(-0.18, -0.155, 0.47, 0.66, 0.17, 0.195, M.black, c); boxR(0.155, 0.18, 0.47, 0.66, 0.17, 0.195, M.black, c);
}
function buildDiningRect(g, o) { // o.w langs z, o.d langs x; stoler langs langsidene (og i endene ved 6+)
  const w = o.w, d = o.d, h = 0.75;
  boxR(-d / 2, d / 2, h - 0.035, h, -w / 2, w / 2, M.oak, g, 0.008);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => boxR(a * (d / 2 - 0.07) - 0.025, a * (d / 2 - 0.07) + 0.025, 0, h - 0.035, b * (w / 2 - 0.07) - 0.025, b * (w / 2 - 0.07) + 0.025, M.black, g));
  const side = o.n >= 6 ? (o.n - 2) / 2 : o.n / 2;
  for (let i = 0; i < side; i++) {
    const z = -w / 2 + (i + 0.5) * w / side;
    chairAt(g, -d / 2 - 0.12, z, -Math.PI / 2); chairAt(g, d / 2 + 0.12, z, Math.PI / 2);
  }
  if (o.n >= 6) { chairAt(g, 0, -w / 2 - 0.12, Math.PI); chairAt(g, 0, w / 2 + 0.12, 0); }
}

export { buildSpeaker, buildSofa, buildPouf, buildOttoman, buildStandTV, buildTableLamp, buildPlantSized, buildRoundRug, buildSideTable, buildDiningRect };
