// Barnerom, peis og varme, hobby og noen ekstra (Emil 2026-10-25): køyeseng, barneseng, sprinkelseng, lekekasse, barnebord,
// tipi; vedovn, peis, varmepumpe, radiator; piano, gitar, barvogn, staffeli; kjøkkenøy og barkrakk; saccosekk og buelampe.
// Samme regler som ellers: bygd rundt origo, dybden langs x med fronten mot −x (ryggen mot veggen på +x), bredden langs z.
import * as THREE from 'three';
import { BOOKS, M } from './materials.js';
import { boxR, cyl, mesh, softBox } from './meshes.js';

const FIRE = new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0xff6a1a, emissiveIntensity: 2.2, roughness: 1 }); // flammer og glør
const SMOKED = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55 }); // sotet glass i ovnsdøra
const PASTEL = [0xa9c6d8, 0xe9c3b5, 0xc9d8b5, 0xf0dca0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
const CANVAS = new THREE.MeshStandardMaterial({ color: 0xf1e9db, roughness: 0.95, side: THREE.DoubleSide });
const GOLD = new THREE.MeshStandardMaterial({ color: 0xc8a25a, roughness: 0.35, metalness: 0.85 });
const GLOSS = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.12, metalness: 0.1 }); // pianolakk
const legs4 = (g, x, z, h, s, mat) => [[-x, -z], [x, -z], [-x, z], [x, z]].forEach(([a, b]) => boxR(a - s, a + s, 0, h, b - s, b + s, mat, g));

/* ---------- barnerom ---------- */
function bedding(g, x0, x1, y, w, mat, pillow = true) { // madrass, dyne (stoffarge) og pute; hodeenden mot +x
  boxR(x0, x1, y, y + 0.14, -w / 2, w / 2, M.white, g, 0.03);
  boxR(x0 - 0.01, x1 - 0.35, y + 0.14, y + 0.2, -w / 2 - 0.01, w / 2 + 0.01, mat, g, 0.04, 0.02);
  if (pillow) boxR(x1 - 0.32, x1 - 0.04, y + 0.14, y + 0.24, -w / 2 + 0.12, w / 2 - 0.12, M.white, g, 0.05, 0.02);
}
function buildKidBed(g) { // barneseng 90 × 200 med hodegavl og sengehest
  legs4(g, 0.96, 0.41, 0.12, 0.025, M.sofaLeg);
  boxR(-1.0, 1.0, 0.12, 0.3, -0.45, 0.45, M.white, g, 0.015);
  bedding(g, -0.98, 0.98, 0.3, 0.86, M.fabric);
  boxR(0.98, 1.03, 0.12, 0.85, -0.46, 0.46, M.white, g, 0.02); // hodegavl
  boxR(-1.03, -0.98, 0.12, 0.55, -0.46, 0.46, M.white, g, 0.02); // fotgavl
  boxR(-0.2, 0.98, 0.5, 0.56, -0.47, -0.43, M.white, g, 0.01); [-0.2, 0.39, 0.98].forEach(x => boxR(x - 0.02, x + 0.02, 0.3, 0.56, -0.47, -0.43, M.white, g)); // sengehest
}
function buildBunkBed(g) { // køyeseng 97 × 206 × 160 i eik, stige på langsiden
  [[-1.0, -0.46], [1.0, -0.46], [-1.0, 0.46], [1.0, 0.46]].forEach(([x, z]) => boxR(x - 0.03, x + 0.03, 0, 1.6, z - 0.03, z + 0.03, M.oak, g, 0.008));
  [0.18, 1.12].forEach((y, i) => {
    boxR(-1.0, 1.0, y - 0.06, y, -0.46, 0.46, M.oak, g, 0.008);
    bedding(g, -0.96, 0.96, y, 0.86, i ? M.fabric : M.fabricDark);
  });
  boxR(-1.0, 1.0, 1.42, 1.48, 0.43, 0.49, M.oak, g, 0.008); boxR(-0.35, 1.0, 1.42, 1.48, -0.49, -0.43, M.oak, g, 0.008); // rekkverk oppe
  boxR(-1.03, -0.97, 1.12, 1.48, -0.46, 0.46, M.oak, g, 0.008); boxR(0.97, 1.03, 1.12, 1.48, -0.46, 0.46, M.oak, g, 0.008);
  [-0.7, -0.4].forEach(x => boxR(x - 0.02, x + 0.02, 0, 1.5, -0.52, -0.48, M.oak, g)); // stigen
  for (let i = 0; i < 5; i++) boxR(-0.7, -0.4, 0.3 + i * 0.27, 0.33 + i * 0.27, -0.52, -0.48, M.oak, g);
}
function buildCrib(g) { // sprinkelseng 60 × 120 × 90
  [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].forEach(([x, z]) => boxR(x - 0.025, x + 0.025, 0, 0.9, z - 0.025, z + 0.025, M.white, g, 0.008));
  boxR(-0.58, 0.58, 0.22, 0.26, -0.28, 0.28, M.white, g);
  boxR(-0.57, 0.57, 0.26, 0.36, -0.27, 0.27, M.white, g, 0.03); boxR(-0.3, 0.45, 0.36, 0.4, -0.25, 0.25, PASTEL[0], g, 0.03, 0.01);
  [-0.3, 0.3].forEach(z => { boxR(-0.6, 0.6, 0.85, 0.9, z - 0.02, z + 0.02, M.white, g, 0.008); for (let x = -0.52; x <= 0.53; x += 0.08) cyl(0.009, 0.009, 0.6, x, 0.56, z, M.white, g, 8); });
  [-0.6, 0.6].forEach(x => { boxR(x - 0.02, x + 0.02, 0.85, 0.9, -0.3, 0.3, M.white, g, 0.008); for (let z = -0.22; z <= 0.23; z += 0.08) cyl(0.009, 0.009, 0.6, x, 0.56, z, M.white, g, 8); });
}
function buildToyChest(g) { // lekekasse 70 × 40 × 45 med klosser oppå
  boxR(-0.2, 0.2, 0.03, 0.42, -0.35, 0.35, PASTEL[0], g, 0.02);
  boxR(-0.21, 0.21, 0.42, 0.46, -0.36, 0.36, M.white, g, 0.015);
  boxR(-0.205, -0.2, 0.3, 0.34, -0.06, 0.06, M.black, g, 0.008);
  [[-0.08, -0.2, 0], [0.05, -0.05, 1], [-0.05, 0.12, 2], [-0.04, -0.03, 3]].forEach(([x, z, i], k) => { const y = 0.46 + (k === 3 ? 0.07 : 0); boxR(x - 0.035, x + 0.035, y, y + 0.07, z - 0.035, z + 0.035, i === 3 ? PASTEL[3] : BOOKS[i + 1], g, 0.008); });
}
function buildKidsTable(g) { // barnebord 60 × 60 med to små stoler
  boxR(-0.3, 0.3, 0.46, 0.49, -0.3, 0.3, M.white, g, 0.01); legs4(g, 0.25, 0.25, 0.46, 0.02, M.oak);
  [[-0.5, 0, PASTEL[1]], [0.5, 0, PASTEL[2]]].forEach(([x, z, mat]) => {
    boxR(x - 0.15, x + 0.15, 0.28, 0.31, z - 0.15, z + 0.15, mat, g, 0.01);
    [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].forEach(([a, b]) => boxR(x + a - 0.015, x + a + 0.015, 0, 0.28, z + b - 0.015, z + b + 0.015, M.oak, g));
    const bx = x < 0 ? x - 0.14 : x + 0.14; boxR(bx - 0.015, bx + 0.015, 0.31, 0.55, z - 0.14, z + 0.14, mat, g, 0.01); // ryggen vekk fra bordet
  });
}
function buildTeepee(g) { // tipi 120 × 120 × 170 med åpning foran og pute
  const tent = mesh(new THREE.ConeGeometry(0.6, 1.5, 5, 1, true, Math.PI * 0.62, Math.PI * 1.6), CANVAS, g, true, true); tent.position.y = 0.75;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, p = cyl(0.012, 0.012, 1.8, Math.sin(a) * 0.27, 0.9, Math.cos(a) * 0.27, M.oak, g, 8); p.rotation.set(Math.cos(a) * -0.38, 0, Math.sin(a) * 0.38); }
  boxR(-0.35, 0.3, 0, 0.08, -0.35, 0.35, PASTEL[1], g, 0.04, 0.02);
}

/* ---------- peis og varme ---------- */
function fireLogs(g, x, y, w) { // ved og flammer
  [-0.05, 0.05].forEach((dx, i) => { const l = cyl(0.04, 0.04, w, x + dx, y + 0.04, 0, M.sofaLeg, g, 10); l.rotation.x = Math.PI / 2; l.rotation.y = i ? 0.2 : -0.2; });
  const f = mesh(new THREE.ConeGeometry(w * 0.32, 0.22, 7), FIRE, g, false, false); f.position.set(x, y + 0.18, 0); f.scale.z = 1.6;
}
function buildWoodStove(g) { // vedovn 48 × 45 × 100 på stålplate, med røykrør til taket
  boxR(-0.62, 0.24, 0, 0.01, -0.42, 0.42, M.slab, g, 0.005); // gulvplate
  legs4(g, 0.17, 0.19, 0.16, 0.02, M.black);
  boxR(-0.225, 0.225, 0.16, 0.96, -0.24, 0.24, M.black, g, 0.025);
  boxR(-0.235, -0.225, 0.3, 0.8, -0.19, 0.19, M.black, g, 0.01); // dørramma
  boxR(-0.24, -0.234, 0.34, 0.76, -0.16, 0.16, SMOKED, g); // glasset
  boxR(-0.2, -0.05, 0.34, 0.37, -0.15, 0.15, M.black, g); fireLogs(g, -0.12, 0.37, 0.26);
  boxR(-0.25, -0.235, 0.52, 0.6, 0.17, 0.19, M.steel, g, 0.004); // håndtak
  cyl(0.075, 0.075, 1.44, 0.04, 0.96 + 0.72, 0, M.black, g, 24); // røykrør
}
function buildFireplace(g) { // innebygd peis 150 × 45 × 115 med hylle
  boxR(-0.38, 0.22, 0, 0.03, -0.75, 0.75, M.slab, g, 0.006); // ildfast plate foran
  boxR(-0.2, 0.22, 0.03, 1.1, -0.72, -0.4, M.white, g, 0.01); boxR(-0.2, 0.22, 0.03, 1.1, 0.4, 0.72, M.white, g, 0.01);
  boxR(-0.2, 0.22, 0.74, 1.1, -0.4, 0.4, M.white, g, 0.01);
  boxR(0.1, 0.22, 0.03, 0.74, -0.4, 0.4, M.black, g); boxR(-0.2, 0.22, 0.03, 0.06, -0.4, 0.4, M.black, g);
  fireLogs(g, -0.02, 0.06, 0.5);
  boxR(-0.27, 0.22, 1.1, 1.15, -0.78, 0.78, M.oak, g, 0.008); // peishylle
  boxR(-0.12, -0.02, 1.15, 1.37, 0.45, 0.55, M.ceramic, g, 0.04); boxR(-0.1, 0.0, 1.15, 1.3, -0.6, -0.42, BOOKS[3], g); // pynt
}
function buildHeatPump(g) { // varmepumpe (innedel) 80 × 22 × 30, høyt på veggen
  boxR(-0.11, 0.11, 2.0, 2.3, -0.4, 0.4, M.white, g, 0.04);
  boxR(-0.115, -0.09, 2.02, 2.06, -0.36, 0.36, M.black, g, 0.01); // luftspjeldet
  boxR(-0.112, -0.108, 2.2, 2.215, 0.28, 0.31, FIRE, g); // lampa
}
function buildRadiator(g) { // panelovn 100 × 10 × 60 på veggen
  boxR(-0.045, 0.045, 0.15, 0.75, -0.5, 0.5, M.white, g, 0.01);
  for (let i = 0; i < 24; i++) boxR(-0.05, -0.045, 0.17, 0.73, -0.47 + i * 0.04, -0.455 + i * 0.04, M.white, g);
  boxR(-0.06, -0.02, 0.62, 0.7, 0.47, 0.52, M.steel, g, 0.01); // termostat
}

/* ---------- hobby ---------- */
function buildPiano(g) { // piano 150 × 58 × 125 med krakk foran
  boxR(-0.14, 0.29, 0, 1.25, -0.75, 0.75, GLOSS, g, 0.012);
  boxR(-0.3, -0.14, 0.7, 0.76, -0.71, 0.71, GLOSS, g, 0.006); // tangentbunnen
  boxR(-0.29, -0.14, 0.76, 0.78, -0.66, 0.66, M.white, g);
  for (let i = 0; i < 36; i++) { const k = i % 7; if (k === 2 || k === 6) continue; boxR(-0.24, -0.14, 0.78, 0.8, -0.645 + i * 0.0364, -0.632 + i * 0.0364, GLOSS, g); }
  boxR(-0.3, -0.14, 0.78, 0.92, -0.72, -0.67, GLOSS, g); boxR(-0.3, -0.14, 0.78, 0.92, 0.67, 0.72, GLOSS, g); // kinnene
  boxR(-0.3, -0.24, 0, 0.7, -0.72, -0.66, GLOSS, g); boxR(-0.3, -0.24, 0, 0.7, 0.66, 0.72, GLOSS, g); // beina
  boxR(-0.17, -0.14, 0.95, 1.15, -0.25, 0.25, GLOSS, g); // noteholder
  boxR(-0.8, -0.5, 0.44, 0.5, -0.38, 0.38, GLOSS, g, 0.01); boxR(-0.79, -0.51, 0.5, 0.54, -0.37, 0.37, M.fabricDark, g, 0.02, 0.006);
  [[-0.77, -0.35], [-0.53, -0.35], [-0.77, 0.35], [-0.53, 0.35]].forEach(([x, z]) => boxR(x - 0.015, x + 0.015, 0, 0.44, z - 0.015, z + 0.015, GLOSS, g));
}
function buildGuitar(g) { // akustisk gitar på stativ
  [[0.18, 0.38], [0.14, 0.66]].forEach(([r, y]) => { const b = cyl(r, r, 0.1, 0, y, 0, M.oak, g, 32); b.rotation.z = Math.PI / 2; });
  const hole = cyl(0.05, 0.05, 0.004, -0.052, 0.55, 0, M.black, g, 24); hole.rotation.z = Math.PI / 2;
  boxR(-0.02, 0.02, 0.78, 1.18, -0.025, 0.025, M.sofaLeg, g); boxR(-0.025, 0.025, 1.18, 1.3, -0.04, 0.04, M.sofaLeg, g, 0.01);
  boxR(-0.06, -0.05, 0.3, 0.32, -0.08, 0.08, M.black, g); // stol
  [[0.12, -0.12], [0.12, 0.12], [-0.12, 0]].forEach(([x, z]) => { const l = cyl(0.008, 0.008, 0.4, x * 0.5, 0.18, z * 0.5, M.black, g, 6); l.rotation.set(z * 1.6, 0, -x * 1.6); });
}
function buildBarCart(g) { // barvogn 70 × 40 × 80 i messing, med flasker
  [[-0.18, -0.33], [0.18, -0.33], [-0.18, 0.33], [0.18, 0.33]].forEach(([x, z]) => cyl(0.01, 0.01, 0.8, x, 0.42, z, GOLD, g, 8));
  [0.15, 0.6].forEach(y => boxR(-0.19, 0.19, y, y + 0.015, -0.34, 0.34, M.glass, g));
  [0.15, 0.6].forEach(y => boxR(-0.2, 0.2, y - 0.01, y + 0.005, -0.35, 0.35, GOLD, g));
  [[-0.05, -0.22, 0], [0.06, -0.12, 1], [-0.04, 0.0, 4]].forEach(([x, z, i]) => { cyl(0.04, 0.04, 0.22, x, 0.73, z, BOOKS[i], g, 16); cyl(0.012, 0.012, 0.08, x, 0.88, z, BOOKS[i], g, 8); });
  [0.15, 0.25].forEach(z => cyl(0.03, 0.025, 0.08, 0.05, 0.655, z, M.glass, g, 16));
  [[-0.18, -0.33], [-0.18, 0.33]].forEach(([x, z]) => { const w = cyl(0.04, 0.04, 0.02, x, 0.04, z, M.black, g, 16); w.rotation.x = Math.PI / 2; });
}
function buildEasel(g) { // staffeli med lerret
  // to bein foran som samles øverst (rotation.x > 0 vipper toppen mot +z), og ett bein bak som lener seg inn mot dem
  [[-0.24, 0.12], [0.24, -0.12]].forEach(([z, t]) => { const l = cyl(0.015, 0.015, 1.75, -0.02, 0.86, z, M.oak, g, 8); l.rotation.set(t, 0, -0.06); });
  const b = cyl(0.015, 0.015, 1.6, 0.18, 0.78, 0, M.oak, g, 8); b.rotation.z = 0.24;
  boxR(-0.12, -0.04, 0.72, 0.76, -0.34, 0.34, M.oak, g); // hylla
  boxR(-0.09, -0.07, 0.76, 1.56, -0.3, 0.3, CANVAS, g); boxR(-0.092, -0.09, 0.95, 1.3, -0.22, 0.14, PASTEL[2], g); boxR(-0.093, -0.091, 1.1, 1.45, -0.04, 0.24, PASTEL[1], g);
}

/* ---------- kjøkken og stue ---------- */
function buildIsland(g) { // kjøkkenøy 180 × 100 med overheng for barkrakker (fronten med skap mot +x, sitteplass mot −x)
  boxR(-0.2, 0.5, 0, 0.08, -0.88, 0.88, M.black, g);
  boxR(-0.2, 0.5, 0.08, 0.88, -0.9, 0.9, M.kitchen, g, 0.004);
  [-0.6, 0, 0.6].forEach(z => boxR(0.5, 0.505, 0.75, 0.77, z - 0.1, z + 0.1, M.steel, g));
  [-0.3, 0.3].forEach(z => boxR(0.499, 0.503, 0.1, 0.86, z - 0.002, z + 0.002, M.black, g));
  boxR(-0.5, 0.52, 0.88, 0.92, -0.92, 0.92, M.worktop, g, 0.006);
}
function buildBarStool(g) { // barkrakk, sete i 65 cm
  cyl(0.18, 0.17, 0.05, 0, 0.64, 0, M.oak, g, 32);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const l = cyl(0.012, 0.012, 0.66, a * 0.15, 0.31, b * 0.15, M.black, g, 8); l.rotation.set(-b * 0.12, 0, a * 0.12); });
  const ring = mesh(new THREE.TorusGeometry(0.17, 0.008, 6, 32), M.black, g); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
}
function buildBeanBag(g) { // saccosekk Ø 90 (stoffarge)
  const s = mesh(new THREE.SphereGeometry(0.45, 32, 20), M.fabric, g); s.scale.set(1, 0.6, 1); s.position.y = 0.27;
  const d = mesh(softBox(0.5, 0.2, 0.55, 0.1, 0), M.fabricDark, g); d.position.set(0.12, 0.5, 0); d.rotation.z = -0.5; // ryggen
}
function buildArcLamp(g) { // buelampe: tung fot ved +x, buen over sofaen mot −x
  boxR(0.05, 0.35, 0, 0.06, -0.15, 0.15, M.slab, g, 0.01);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, 0.06, 0), new THREE.Vector3(0.2, 2.4, 0), new THREE.Vector3(-1.3, 1.85, 0));
  mesh(new THREE.TubeGeometry(curve, 40, 0.012, 8), M.steel, g);
  const sh = mesh(new THREE.SphereGeometry(0.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.pendant, g, true, false); sh.position.set(-1.3, 1.62, 0);
  cyl(0.05, 0.05, 0.02, -1.3, 1.63, 0, M.shade, g, 16);
}

export { buildKidBed, buildBunkBed, buildCrib, buildToyChest, buildKidsTable, buildTeepee, buildWoodStove, buildFireplace, buildHeatPump, buildRadiator, buildPiano, buildGuitar, buildBarCart, buildEasel, buildIsland, buildBarStool, buildBeanBag, buildArcLamp };
