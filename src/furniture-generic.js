// Generelle møbler til katalogen: sofaer i flere stiler, hjørnesofa med sjeselong, stående TV, puff,
// bordlampe, planter, runde tepper og spisebord med stoler. Samme regler som i furniture.js:
// bygd rundt origo, bredde langs z og dybde langs x; sofaer har fronten mot −x, TV-er mot +x.
import * as THREE from 'three';
import { M } from './materials.js';
import { boxR, cyl, mesh } from './meshes.js';
import { seatPoint } from './furniture.js';

/* ---------- sofaer ---------- */
// stilene: klassisk (polstrede armlener, lave ben), moderne (smale armlener, høye ben, kantet), avrundet (myke former, ingen synlige ben, én lang pute)
const STYLE = {
  classic: { arm: 0.15, armH: 0.2, back: 0.22, leg: 0.05, r: 0.05, seatH: 0.45, h: 0.85, cushion: 0.75, tilt: -0.13 },
  modern: { arm: 0.09, armH: 0.13, back: 0.16, leg: 0.14, r: 0.012, seatH: 0.44, h: 0.76, cushion: 0.85, tilt: -0.06 },
  round: { arm: 0.22, armH: 0.15, back: 0.24, leg: 0, r: 0.11, seatH: 0.42, h: 0.78, cushion: 99, tilt: -0.1 },
};
function sofaLegs(g, pts, h) { if (h > 0.001) pts.forEach(([x, z]) => boxR(x - 0.022, x + 0.022, 0, h, z - 0.022, z + 0.022, M.sofaLeg, g)); }

// o: { w, d (m), style, seats (antall puter), chaise: { cl (total dybde), cw (bredde) } }  — sjeselongen ligger på +z-siden
function buildSofa(g, o) {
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

export { buildSofa, buildPouf, buildOttoman, buildStandTV, buildTableLamp, buildPlantSized, buildRoundRug, buildSideTable, buildDiningRect };
