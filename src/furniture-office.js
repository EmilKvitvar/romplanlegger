// Kontor og gaming (Emil 2026-10-22): pulter, kontor- og gamingstol, skjermer, PC, laptop, tastatur, skrivebordslampe,
// skuffeseksjon og spillkonsoll. Samme regler som ellers: bygd rundt origo, dybden langs x med fronten mot −x (der stolen
// står; pultens rygg mot veggen på +x), bredden langs z. Skjermer, PC, laptop og lampe har stack i katalogen, så de
// legger seg oppå pulten de settes på.
import * as THREE from 'three';
import { M } from './materials.js';
import { boxR, cyl, mesh } from './meshes.js';

const LED = new THREE.MeshStandardMaterial({ color: 0x6a3cff, emissive: 0x7a3cff, emissiveIntensity: 1.4, roughness: 0.6 }); // RGB-lys på gamingting
const MESH = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.95 }); // nettingrygg
const PAD = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.98 }); // musematte

/* ---------- pulter ---------- */
function deskLegs(g, w, d, h, mat, inset = 0.06) { // to rammebein i endene (bordplata ligger oppå)
  [-w / 2 + inset, w / 2 - inset].forEach(z => {
    boxR(-d / 2 + 0.04, -d / 2 + 0.07, 0, h, z - 0.015, z + 0.015, mat, g); boxR(d / 2 - 0.07, d / 2 - 0.04, 0, h, z - 0.015, z + 0.015, mat, g);
    boxR(-d / 2 + 0.04, d / 2 - 0.04, h - 0.03, h, z - 0.015, z + 0.015, mat, g); boxR(-d / 2 + 0.03, d / 2 - 0.03, 0, 0.02, z - 0.03, z + 0.03, mat, g);
  });
}
function buildDesk(g, o) { // o: w (bredde, z), d (dybde, x), h; top: eik eller svart; sit: senkbar (høyere, tynnere bein)
  const w = o.w, d = o.d, h = o.h || 0.75, top = o.top || M.oak, leg = o.leg || M.black;
  boxR(-d / 2, d / 2, h - 0.025, h, -w / 2, w / 2, top, g, 0.006);
  if (o.sit) { [-w / 2 + 0.2, w / 2 - 0.2].forEach(z => { boxR(-0.03, 0.03, 0.02, h - 0.025, z - 0.03, z + 0.03, leg, g); boxR(-0.3, 0.3, 0, 0.02, z - 0.04, z + 0.04, leg, g, 0.006); }); boxR(-0.03, 0.03, h - 0.08, h - 0.025, -w / 2 + 0.25, w / 2 - 0.25, leg, g); }
  else deskLegs(g, w, d, h - 0.025, leg);
  if (o.pad) boxR(-d / 2 + 0.05, d / 2 - 0.2, h, h + 0.004, -w / 2 + 0.05, w / 2 - 0.05, PAD, g); // stor musematte over hele pulten
  if (o.led) boxR(-d / 2 + 0.01, -d / 2 + 0.02, h - 0.03, h - 0.02, -w / 2 + 0.02, w / 2 - 0.02, LED, g); // lysstripe under forkanten
}
function buildDeskL(g, o) { // hjørnepult: en lang del og en kortere del i 90° mot +z (det indre hjørnet mot veggen)
  const w = o.w, d = o.d, h = 0.75, d2 = o.d2 || d, w2 = o.w2 || w * 0.75;
  boxR(-d / 2, d / 2, h - 0.025, h, -w / 2, w / 2, M.oak, g, 0.006);
  boxR(-d / 2, -d / 2 + w2, h - 0.025, h, w / 2 - d2, w / 2, M.oak, g, 0.006); // «armen» stikker fram mot −x langs høyre kant
  deskLegs(g, w, d, h - 0.025, M.black);
  boxR(-d / 2 + w2 - 0.07, -d / 2 + w2 - 0.04, 0, h - 0.025, w / 2 - d2 + 0.03, w / 2 - d2 + 0.06, M.black, g);
  boxR(-d / 2 + w2 - 0.07, -d / 2 + w2 - 0.04, 0, h - 0.025, w / 2 - 0.06, w / 2 - 0.03, M.black, g);
}

/* ---------- stoler ---------- */
function starBase(g, y, r, mat) { // fem armer med hjul, og gassfjær
  for (let i = 0; i < 5; i++) { // armen dreies om navet (geometrien er flyttet ut fra origo), hjulet ytterst
    const a = i * Math.PI * 2 / 5, m = mesh(new THREE.BoxGeometry(r, 0.03, 0.04).translate(r / 2, 0, 0), mat, g); m.position.y = y; m.rotation.y = a;
    cyl(0.025, 0.025, 0.03, Math.cos(a) * (r - 0.03), 0.025, -Math.sin(a) * (r - 0.03), M.black, g, 12).rotation.z = Math.PI / 2;
  }
  cyl(0.025, 0.03, 0.3, 0, y + 0.15, 0, M.steel, g, 16);
}
function buildOfficeChair(g) { // kontorstol 65 × 65, nettingrygg, 110 høy
  starBase(g, 0.05, 0.32, M.black);
  boxR(-0.25, 0.23, 0.44, 0.5, -0.24, 0.24, M.fabricDark, g, 0.03, 0.01); // sete
  boxR(0.17, 0.23, 0.5, 1.05, -0.23, 0.23, MESH, g, 0.03); // rygg
  boxR(0.1, 0.23, 1.05, 1.1, -0.2, 0.2, M.black, g, 0.015);
  [-0.26, 0.26].forEach(z => { boxR(-0.06, 0.12, 0.66, 0.69, z - 0.03, z + 0.03, M.black, g, 0.01); boxR(0.05, 0.09, 0.5, 0.66, z - 0.015, z + 0.015, M.black, g); });
  boxR(0.14, 0.2, 0.3, 0.5, -0.04, 0.04, M.black, g); // ryggfeste
}
function buildGamingChair(g) { // gamingstol 70 × 70, høy rygg med «vinger», farge på stripene
  starBase(g, 0.05, 0.34, M.black);
  boxR(-0.28, 0.22, 0.42, 0.52, -0.26, 0.26, M.black, g, 0.04, 0.012);
  boxR(-0.28, -0.1, 0.52, 0.6, -0.26, -0.18, M.black, g, 0.03); boxR(-0.28, -0.1, 0.52, 0.6, 0.18, 0.26, M.black, g, 0.03); // setevinger
  boxR(0.14, 0.24, 0.52, 1.3, -0.26, 0.26, M.black, g, 0.05, 0.012); // rygg
  boxR(0.1, 0.2, 0.55, 1.2, -0.3, -0.24, M.black, g, 0.03); boxR(0.1, 0.2, 0.55, 1.2, 0.24, 0.3, M.black, g, 0.03); // ryggvinger
  boxR(0.135, 0.145, 0.6, 1.15, -0.12, -0.08, M.fabric, g); boxR(0.135, 0.145, 0.6, 1.15, 0.08, 0.12, M.fabric, g); // fargestriper
  boxR(-0.2, -0.05, 0.521, 0.53, -0.1, 0.1, M.fabric, g, 0.004); // stripe på setet
  boxR(0.1, 0.17, 1.05, 1.15, -0.12, 0.12, M.fabricDark, g, 0.04, 0.01); // nakkepute
  [-0.3, 0.3].forEach(z => { boxR(-0.08, 0.12, 0.68, 0.71, z - 0.035, z + 0.035, M.black, g, 0.012); boxR(0.04, 0.09, 0.52, 0.68, z - 0.02, z + 0.02, M.black, g); });
}

/* ---------- skjermer, PC og småting (står oppå pulten; fronten mot −x) ---------- */
function monitor(g, w, h, z, curve) {
  const y0 = 0.1;
  boxR(-0.09, 0.09, 0, 0.012, z - 0.11, z + 0.11, M.black, g, 0.004);
  boxR(0.03, 0.06, 0.012, y0 + h * 0.45, z - 0.03, z + 0.03, M.black, g);
  boxR(0.0, 0.025, y0, y0 + h, z - w / 2, z + w / 2, M.black, g, 0.004);
  const sc = mesh(new THREE.PlaneGeometry(w - 0.01, h - 0.01), M.screen, g, false, false); sc.rotation.y = -Math.PI / 2; sc.position.set(-0.001, y0 + h / 2, z);
  if (curve) sc.scale.x = 0.995;
}
const buildMonitor27 = g => monitor(g, 0.61, 0.36, 0);
const buildUltrawide = g => monitor(g, 0.8, 0.37, 0, true);
function buildDualMonitors(g) { monitor(g, 0.61, 0.36, -0.32); monitor(g, 0.61, 0.36, 0.32); }
// skjermarmer: skjermen henger på en arm fra et feste; o.w/o.h er skjermen, o.n = 1 eller 2 skjermer.
// Pultfeste (buildDeskArm): klemma sitter bak på pultkanten (+x), armen går fram, skjermen henger over pulten (stack i katalogen).
// Veggfeste (buildWallArm): plata på veggen (+x), skjermen på øyehøyde ved et skrivebord (midten ~1,15 m), wall i katalogen.
function armMonitor(g, x, y, z, w, h) { // skjermen uten fot, midt på (x, y, z), fronten mot −x
  boxR(x - 0.012, x + 0.012, y - h / 2, y + h / 2, z - w / 2, z + w / 2, M.black, g, 0.004);
  const sc = mesh(new THREE.PlaneGeometry(w - 0.01, h - 0.01), M.screen, g, false, false); sc.rotation.y = -Math.PI / 2; sc.position.set(x - 0.013, y, z);
  boxR(x + 0.012, x + 0.03, y - 0.05, y + 0.05, z - 0.05, z + 0.05, M.steel, g); // VESA-plate
}
function arm(g, x0, y0, x1, y1, z) { // et armledd fra (x0, y0) til (x1, y1), rundt
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), m = cyl(0.014, 0.014, L, 0, 0, z, M.steel, g, 12);
  m.geometry.translate(0, L / 2, 0); m.position.set(x0, y0, z); m.rotation.z = -Math.atan2(dx, dy);
  cyl(0.02, 0.02, 0.03, x1, y1, z, M.black, g, 14);
}
function buildDeskArm(g, o) {
  const w = o.w, h = o.h, n = o.n || 1, gap = w + 0.03, zs = n === 2 ? [-gap / 2, gap / 2] : [0], top = 0.45;
  boxR(0.1, 0.18, -0.06, 0.1, -0.03, 0.03, M.black, g, 0.004); // klemma rundt pultkanten bak (+x), litt under plata
  cyl(0.016, 0.016, top, 0.14, top / 2, 0, M.steel, g, 14); // stolpe
  // armene holder seg bak skjermen (større x enn skjermen, som står lengst fram)
  zs.forEach(z => { arm(g, 0.14, top - 0.04, 0.05, top - 0.09, z * 0.3); arm(g, 0.05, top - 0.09, -0.02, top - 0.06, z); armMonitor(g, -0.05, top - 0.06, z, w, h); });
}
function buildWallArm(g, o) {
  const w = o.w, h = o.h, n = o.n || 1, gap = w + 0.03, zs = n === 2 ? [-gap / 2, gap / 2] : [0], y = o.y || 1.15;
  boxR(-0.012, 0.0, y - 0.07, y + 0.07, -0.05, 0.05, M.black, g, 0.004); // veggplata
  zs.forEach(z => { arm(g, -0.01, y, -0.05, y + 0.03, z * 0.25); arm(g, -0.05, y + 0.03, -0.08, y, z); armMonitor(g, -0.11, y, z, w, h); }); // albuen ligger mellom veggen og skjermens bakside
}
function buildPcTower(g) { // 22 × 45 × 45 med glass på siden og lys inni
  boxR(-0.225, 0.225, 0, 0.45, -0.11, 0.11, M.black, g, 0.008);
  boxR(-0.2, 0.2, 0.03, 0.42, 0.105, 0.115, M.glass, g);
  boxR(-0.18, 0.18, 0.06, 0.1, 0.09, 0.1, LED, g); boxR(-0.05, 0.05, 0.2, 0.3, 0.09, 0.1, LED, g);
  for (let i = 0; i < 3; i++) cyl(0.045, 0.045, 0.01, -0.23, 0.11 + i * 0.12, 0, LED, g, 24).rotation.z = Math.PI / 2; // vifter foran
}
function buildLaptop(g) { // 32 × 22, åpen
  boxR(-0.11, 0.11, 0, 0.012, -0.16, 0.16, M.steel, g, 0.004);
  boxR(-0.09, 0.06, 0.012, 0.014, -0.14, 0.14, M.black, g);
  const lid = boxR(0.1, 0.112, 0.012, 0.222, -0.16, 0.16, M.steel, g, 0.004); lid.rotation.z = -0.25; lid.position.x += 0.03; // skrått bakover
  const sc = mesh(new THREE.PlaneGeometry(0.3, 0.19), M.screen, lid, false, false); sc.rotation.y = -Math.PI / 2; sc.position.set(-0.0065, 0.01, 0); // skjermen i lokket
}
function buildKeyboard(g) { // tastatur og mus på en musematte, 70 × 30
  boxR(-0.15, 0.15, 0, 0.003, -0.35, 0.35, PAD, g);
  boxR(-0.07, 0.07, 0.003, 0.02, -0.3, 0.14, M.black, g, 0.006);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) boxR(-0.06 + r * 0.03, -0.06 + r * 0.03 + 0.022, 0.02, 0.026, -0.29 + c * 0.03, -0.29 + c * 0.03 + 0.022, M.steel, g, 0.003);
  const m = boxR(-0.03, 0.03, 0.003, 0.035, 0.2, 0.26, M.black, g, 0.02, 0.012); m.scale.y = 0.9;
}
function buildDeskLamp(g) { // arkitektlampe med ledd
  cyl(0.08, 0.09, 0.02, 0, 0.01, 0, M.black, g, 32);
  // to armer med ledd: rotation.z = v dreier +y mot −x, så tuppen av en arm med lengde L ligger på (−L·sin v, L·cos v)
  const a = cyl(0.008, 0.008, 0.35, 0, 0.02, 0, M.black, g, 10); a.geometry.translate(0, 0.175, 0); a.rotation.z = 0.5;
  const ax = -0.35 * Math.sin(0.5), ay = 0.02 + 0.35 * Math.cos(0.5);
  const b = cyl(0.008, 0.008, 0.3, ax, ay, 0, M.black, g, 10); b.geometry.translate(0, 0.15, 0); b.rotation.z = -0.9;
  const hx = ax + 0.3 * Math.sin(0.9), hy = ay + 0.3 * Math.cos(0.9);
  cyl(0.014, 0.014, 0.03, ax, ay, 0, M.black, g, 12).rotation.x = Math.PI / 2; // leddet
  const s = mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.1, 24, 1, true), M.shade, g, true, false); s.position.set(hx - 0.03, hy - 0.03, 0); s.rotation.z = 0.6; // skjermen peker ned og fram
}
function buildPedestal(g) { // skuffeseksjon på hjul 42 × 50 × 60
  boxR(-0.25, 0.25, 0.04, 0.6, -0.21, 0.21, M.white, g, 0.006);
  [0.08, 0.26, 0.44].forEach(y => { boxR(-0.252, -0.248, y, y + 0.14, -0.19, 0.19, M.white, g); boxR(-0.26, -0.25, y + 0.1, y + 0.115, -0.05, 0.05, M.steel, g); boxR(-0.253, -0.25, y + 0.14, y + 0.145, -0.2, 0.2, M.black, g); });
  [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17]].forEach(([x, z]) => cyl(0.02, 0.02, 0.02, x, 0.02, z, M.black, g, 12).rotation.z = Math.PI / 2);
}
function buildGameConsole(g) { // spillkonsoll liggende, 26 × 39 × 10
  boxR(-0.13, 0.13, 0, 0.09, -0.195, 0.195, M.white, g, 0.012);
  boxR(-0.1, 0.1, 0.02, 0.07, -0.17, 0.17, M.black, g, 0.008);
  boxR(-0.131, -0.129, 0.03, 0.06, -0.05, 0.05, LED, g);
}

export { buildDesk, buildDeskL, buildOfficeChair, buildGamingChair, buildMonitor27, buildUltrawide, buildDualMonitors, buildPcTower, buildLaptop, buildKeyboard, buildDeskLamp, buildPedestal, buildGameConsole, buildDeskArm, buildWallArm };
