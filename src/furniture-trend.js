// TikTok-favoritter (Emil 2026-10-25): møblene som går viralt nå, i Settles egen enkle stil. Skysofa («cloud couch»), sofa
// med skjørt, Togo-aktig loungesofa, rund Pacha-aktig loungestol, sopplampe, bølgespeil, sjakkbrettteppe, travertinbord
// (salongbord og sidebord på sokkel), rillet skjenk og papirlykt som gulvlampe. Ingen merkevarer: formene er generiske.
// Samme regler som ellers: rundt origo, fronten mot −x (ryggen mot +x), bredden langs z. Stoff bruker M.fabric (stoffarge).
import * as THREE from 'three';
import { M, canvasTex } from './materials.js';
import { boxR, cyl, mesh } from './meshes.js';

// travertin: varm beige stein med fine årer på langs
const TRAV = new THREE.MeshStandardMaterial({ roughness: 0.75, map: canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9c8ad'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${150 + Math.random() * 40},${120 + Math.random() * 30},${90 + Math.random() * 20},${0.12 + Math.random() * 0.2})`; g.lineWidth = 0.5 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 12, w * 0.6, y + (Math.random() - 0.5) * 12, w, y + (Math.random() - 0.5) * 8); g.stroke(); }
  const d = g.getImageData(0, 0, w, h); for (let i = 0; i < 400; i++) { const x = (Math.random() * w) | 0, y = (Math.random() * h) | 0, k = (y * w + x) * 4; d.data[k] -= 40; d.data[k + 1] -= 40; d.data[k + 2] -= 40; } g.putImageData(d, 0, 0); // små porer
}, [1, 1]) });
const CHECK = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(512, 512, (g, w, h) => { // sjakkbrett i to myke farger
  const n = 6, c = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#efe6d6' : '#b7c4a5'; g.fillRect(i * c, j * c, c, c); }
  const d = g.getImageData(0, 0, w, h); for (let i = 0; i < w * h; i++) { const r = (Math.random() - 0.5) * 18; d.data[i * 4] += r; d.data[i * 4 + 1] += r; d.data[i * 4 + 2] += r; } g.putImageData(d, 0, 0); // ulltekstur
}, [1, 1]) });
const PINK = new THREE.MeshStandardMaterial({ color: 0xf2b8c6, roughness: 0.45 });
const PAPER = new THREE.MeshStandardMaterial({ color: 0xfaf3e6, emissive: 0xffe4b8, emissiveIntensity: 0.5, roughness: 0.95, side: THREE.DoubleSide });
const GLOW = new THREE.MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xffd9a0, emissiveIntensity: 0.6, roughness: 0.6 });
const pad = (x0, x1, y0, y1, z0, z1, mat, g, r = 0.12, puff = 0.03) => boxR(x0, x1, y0, y1, z0, z1, mat, g, r, puff); // en myk pute

/* ---------- sofaer og stoler ---------- */
function buildCloudSofa(g) { // skysofa 300 × 110 × 70: lav og dyp, store oppblåste puter, armlener like brede som setet
  pad(-0.55, 0.55, 0, 0.26, -1.5, 1.5, M.fabricDark, g, 0.1, 0.02); // sokkel
  [-1.5, 1.5].forEach(z => pad(-0.55, 0.55, 0.0, 0.62, z - (z < 0 ? 0 : 0.38), z + (z < 0 ? 0.38 : 0), M.fabric, g, 0.17, 0.04)); // armer
  [[-1.1, -0.02], [0.02, 1.1]].forEach(([z0, z1]) => pad(-0.53, 0.2, 0.24, 0.45, z0, z1, M.fabric, g, 0.13, 0.05)); // seteputer
  [[-1.1, -0.02], [0.02, 1.1]].forEach(([z0, z1]) => { const b = pad(0.08, 0.53, 0.3, 0.78, z0, z1, M.fabric, g, 0.17, 0.04); b.rotation.z = 0.12; }); // ryggputer
}
function buildSkirtSofa(g) { // sofa med skjørt 210 × 92 × 82: stoffet går helt ned, rullearmer
  boxR(-0.44, 0.44, 0.0, 0.42, -1.0, 1.0, M.fabric, g, 0.04); // med skjørtet
  boxR(-0.46, 0.46, 0.0, 0.16, -1.02, 1.02, M.fabric, g, 0.02); // skjørtekanten
  for (let z = -0.95; z <= 0.96; z += 0.95) boxR(-0.465, -0.455, 0.02, 0.16, z - 0.004, z + 0.004, M.fabricDark, g); // folder
  [-1, 1].forEach(s => { boxR(-0.44, 0.44, 0.0, 0.6, s * 0.86 - 0.14, s * 0.86 + 0.14, M.fabric, g, 0.06); const roll = cyl(0.11, 0.11, 0.88, 0, 0.62, s * 0.88, M.fabric, g, 24); roll.rotation.z = Math.PI / 2; }); // rullearmer
  [[-0.72, -0.01], [0.01, 0.72]].forEach(([z0, z1]) => pad(-0.42, 0.22, 0.42, 0.56, z0, z1, M.fabric, g, 0.06, 0.02));
  boxR(0.22, 0.44, 0.42, 0.82, -0.74, 0.74, M.fabric, g, 0.08, 0.02); // rygg
}
function buildTogo(g) { // lav loungesofa med rynker 130 × 100 × 70, uten bein (Togo-aktig)
  pad(-0.5, 0.5, 0, 0.36, -0.65, 0.65, M.fabric, g, 0.16, 0.05);
  for (let i = 0; i < 4; i++) { const b = pad(0.05 + i * 0.1, 0.5, 0.3 + i * 0.1, 0.52 + i * 0.1, -0.66, 0.66, M.fabric, g, 0.12, 0.03); b.rotation.z = 0.25; } // rygg i rynker
  [-0.66, 0.66].forEach(z => pad(-0.45, 0.45, 0.25, 0.48, z - 0.12, z + 0.12, M.fabric, g, 0.11, 0.03)); // armer
}
function buildPacha(g) { // rund lav loungestol 80 × 90 × 65 i bouclé (Pacha-aktig)
  const seat = mesh(new THREE.SphereGeometry(0.42, 32, 16), M.fabric, g); seat.scale.set(1.05, 0.42, 1); seat.position.set(-0.05, 0.17, 0);
  const back = mesh(new THREE.TorusGeometry(0.33, 0.13, 16, 40, Math.PI * 1.1), M.fabric, g); back.rotation.set(-Math.PI / 2, 0, Math.PI * 0.45); back.position.set(0.04, 0.33, 0); back.scale.set(1, 1, 1.15);
}

/* ---------- lys og pynt ---------- */
function buildMushroomLamp(g) { // sopplampe 30 × 30 × 40 i glans
  cyl(0.11, 0.13, 0.03, 0, 0.015, 0, PINK, g, 40);
  cyl(0.035, 0.05, 0.28, 0, 0.17, 0, PINK, g, 24);
  const cap = mesh(new THREE.SphereGeometry(0.16, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), PINK, g); cap.position.y = 0.27;
  cyl(0.15, 0.15, 0.01, 0, 0.27, 0, GLOW, g, 40); // lyset under hatten
}
function buildWavyMirror(g) { // bølgespeil 70 × 170 i rosa ramme, står mot veggen
  const shape = new THREE.Shape(), N = 160, hw = 0.35, hh = 0.85;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 + 0.05 * Math.sin(a * 9); const x = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * hw * k, y = Math.sign(s) * Math.pow(Math.abs(s), 0.6) * hh * k; if (i) shape.lineTo(x, y); else shape.moveTo(x, y); }
  const frame = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 3 }), PINK, g);
  frame.rotation.y = Math.PI / 2; frame.position.set(0.0, 0.92, 0);
  boxR(-0.012, -0.008, 0.25, 1.59, -0.27, 0.27, M.mirror, g); // speilflaten
  (g.userData.mirrors = g.userData.mirrors || []).push({ x: -0.012, y0: 0.25, y1: 1.59, z0: -0.27, z1: 0.27 }); // ekte speil i Pen (mirrors.js)
}
function buildCheckerRug(g) { boxR(-1.0, 1.0, 0, 0.014, -0.7, 0.7, CHECK, g); } // sjakkbrettteppe 140 × 200
function buildAkari(g) { // papirlykt på tre bein, 55 × 55 × 150
  // tre bein som sprer seg ut nederst og møtes under lykta (rotation.z > 0 vipper toppen mot −x, rotation.x > 0 mot +z)
  [0, 2.1, 4.2].forEach(a => { const l = cyl(0.008, 0.008, 0.95, Math.cos(a) * 0.12, 0.47, Math.sin(a) * 0.12, M.black, g, 6); l.rotation.set(-Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22); });
  const lamp = mesh(new THREE.SphereGeometry(0.27, 32, 24), PAPER, g, false, false); lamp.scale.set(1, 1.15, 1); lamp.position.y = 1.15;
  for (let i = -3; i <= 3; i++) { const y = i * 0.08, r = 0.27 * Math.sqrt(1 - (y / 0.31) ** 2); const ring = mesh(new THREE.TorusGeometry(r + 0.002, 0.003, 4, 40), M.black, g, false, false); ring.rotation.x = Math.PI / 2; ring.position.y = 1.15 + y; }
}

/* ---------- travertin og rillet tre ---------- */
function buildTravCoffee(g) { // travertinbord 120 × 60 × 35 med to runde sokler
  boxR(-0.3, 0.3, 0.29, 0.35, -0.6, 0.6, TRAV, g, 0.06);
  [-0.32, 0.32].forEach(z => cyl(0.16, 0.16, 0.29, 0, 0.145, z, TRAV, g, 40));
}
function buildTravSide(g) { cyl(0.22, 0.22, 0.04, 0, 0.5, 0, TRAV, g, 40); cyl(0.12, 0.15, 0.48, 0, 0.24, 0, TRAV, g, 40); } // sidebord på sokkel Ø 44
function buildFluted(g) { // rillet skjenk 160 × 45 × 75 i eik
  boxR(-0.2, 0.225, 0.08, 0.75, -0.8, 0.8, M.oak, g, 0.012);
  for (let z = -0.77; z <= 0.771; z += 0.035) cyl(0.012, 0.012, 0.6, -0.2, 0.42, z, M.oak, g, 8); // rillene foran
  boxR(-0.203, -0.196, 0.12, 0.72, -0.002, 0.002, M.black, g); // dørfuge
  [[-0.15, -0.7], [0.15, -0.7], [-0.15, 0.7], [0.15, 0.7]].forEach(([x, z]) => cyl(0.025, 0.02, 0.08, x, 0.04, z, M.black, g, 12));
}

// madrass-sofa i OMHU Teddy-stil, med målene fra omhucph.com: 200 × 100 × 70 cm, setehøyde 34, sete 130 × 65.
// To madrasslag på 17 cm (100 dype, 200 lange) med kromrør rundt endene, og oppå dem to store, tunge L-formede puter som
// sammen er rygg og armlener (35 brede bak og i hver ende, 36 høye, møtes midt bak) og kan flyttes (Emil 2026-10-25). Utbrettet (open):
// det øverste laget ligger på gulvet foran, og puta ligger på det nederste laget som en hodegavl rundt senga.
function corduroy(g, x0, x1, y, z0, z1) { for (let z = z0 + 0.04; z < z1 - 0.02; z += 0.05) boxR(x0, x1, y - 0.004, y + 0.002, z - 0.006, z + 0.006, M.fabricDark, g); }
function chromeSide(g, z, h) { // kromrør som en ramme rundt endene av madrasslagene
  [-0.47, 0.47].forEach(x => cyl(0.012, 0.012, h, x, h / 2, z, M.steel, g, 12));
  [0.012, h].forEach(y => { const b = cyl(0.012, 0.012, 0.94, 0, y, z, M.steel, g, 12); b.rotation.z = Math.PI / 2; });
}
// rygg- og armputa er to tunge L-formede puter som møtes midt bak (hver er halve ryggen og ett armlene).
// (x0..x1) dybde, (z0..z1) bredden til denne halvdelen, t tykkelse, armen i enden ved zArm (z0 eller z1), høyde h fra y.
function lCushion(g, x0, x1, z0, z1, t, armAtStart, y, h) {
  const r = 0.07, a = x0 + r, b = x1 - r, c = z0 + r, d = z1 - r, ti = t - 2 * r, s = new THREE.Shape(); // formen krympes med fasen
  if (armAtStart) { s.moveTo(a, c); s.lineTo(b, c); s.lineTo(b, d); s.lineTo(b - ti, d); s.lineTo(b - ti, c + ti); s.lineTo(a, c + ti); }
  else { s.moveTo(b, c); s.lineTo(b, d); s.lineTo(a, d); s.lineTo(a, d - ti); s.lineTo(b - ti, d - ti); s.lineTo(b - ti, c); }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 5, curveSegments: 8 });
  geo.rotateX(Math.PI / 2); // formen ligger i (x, y) og trekkes ut langs z: snu den så den står og trekkes nedover
  const m = mesh(geo, M.fabric, g); m.position.y = y + h - r; return m;
}
function uCushion(g, x0, x1, z0, z1, t, y, h) { // to L-puter med en liten fuge midt bak
  lCushion(g, x0, x1, z0, -0.005, t, true, y, h); lCushion(g, x0, x1, 0.005, z1, t, false, y, h);
}
function buildMattressSofa(g, open) {
  const L = 0.17; // et madrasslag
  pad(-0.5, 0.5, 0, L, -0.985, 0.985, M.fabricDark, g, 0.05, 0.01); corduroy(g, -0.46, 0.46, L, -0.985, 0.985); // nederste lag
  if (!open) {
    pad(-0.5, 0.5, L, 2 * L, -0.985, 0.985, M.fabric, g, 0.05, 0.015); corduroy(g, -0.46, 0.46, 2 * L, -0.985, 0.985); // øverste lag
    uCushion(g, -0.5, 0.5, -0.985, 0.985, 0.35, 2 * L, 0.7 - 2 * L); // rygg og armer i ett
    chromeSide(g, -0.988, 2 * L); chromeSide(g, 0.988, 2 * L);
  } else {
    pad(-1.5, -0.5, 0, L, -0.985, 0.985, M.fabric, g, 0.05, 0.015); corduroy(g, -1.46, -0.54, L, -0.985, 0.985); // øverste lag på gulvet foran
    uCushion(g, -0.5, 0.5, -0.985, 0.985, 0.35, L, 0.36); // puta ligger rundt senga
    chromeSide(g, -0.988, L); chromeSide(g, 0.988, L);
  }
}
export { buildMattressSofa, buildCloudSofa, buildSkirtSofa, buildTogo, buildPacha, buildMushroomLamp, buildWavyMirror, buildCheckerRug, buildAkari, buildTravCoffee, buildTravSide, buildFluted };
