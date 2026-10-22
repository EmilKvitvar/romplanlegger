// Bad og gang: bygd rundt origo som kjøkkenet, med dybden langs x (fronten mot −x, ryggen mot veggen på +x) og bredden
// langs z. Mål i meter; samme enkle stil som resten (myke bokser og sylindere i hvitt porselen, eik, svart og stål).
import { M, BOOKS } from './materials.js';
import { boxR, cyl } from './meshes.js';

// en sylinder som ligger langs x (dører, knotter) eller langs z (stenger)
const cylX = (r, len, x, y, z, mat, g, seg = 32) => { const m = cyl(r, r, len, x, y, z, mat, g, seg); m.rotation.z = Math.PI / 2; return m; };
const cylZ = (r, len, x, y, z, mat, g, seg = 16) => { const m = cyl(r, r, len, x, y, z, mat, g, seg); m.rotation.x = Math.PI / 2; return m; };
// speilflaten foran (lokal −x, i x): mirrors.js legger et ekte speil der med grafikk «Pen» når du er nær nok; ellers vises glansen i M.mirror
const mirrorArea = (g, x, y0, y1, z0, z1) => { (g.userData.mirrors = g.userData.mirrors || []).push({ x, y0, y1, z0, z1 }); };

/* ---------- bad ---------- */
function buildToilet(g) { // gulvstående, 38 × 65, 80 høy med sisternen mot veggen
  boxR(0.15, 0.325, 0.4, 0.8, -0.18, 0.18, M.porcelain, g, 0.035);
  cyl(0.03, 0.03, 0.012, 0.24, 0.806, 0, M.steel, g, 24);
  const foot = cyl(0.12, 0.14, 0.36, 0.02, 0.18, 0, M.porcelain, g, 40); foot.scale.x = 1.25;
  const bowl = cyl(0.185, 0.15, 0.1, -0.06, 0.34, 0, M.porcelain, g, 48); bowl.scale.x = 1.38;
  const seat = cyl(0.19, 0.19, 0.022, -0.06, 0.401, 0, M.white, g, 48); seat.scale.x = 1.36;
  const lid = cyl(0.18, 0.18, 0.016, -0.065, 0.42, 0, M.white, g, 48); lid.scale.x = 1.32;
  boxR(0.1, 0.16, 0.39, 0.43, -0.16, 0.16, M.white, g, 0.01); // hengsler
}
// bunnen er under 30 cm, så skapet vises på plantegningen og ikke skjules med en kuttet vegg (hideHanging i room.js)
function buildVanity(g, w) { // vegghengt servantskap med vask oppå, 46 dypt, 86 til overkanten
  boxR(-0.22, 0.23, 0.28, 0.8, -w / 2, w / 2, M.oak, g, 0.008);
  boxR(-0.222, -0.218, 0.535, 0.54, -w / 2 + 0.01, w / 2 - 0.01, M.black, g); // skuffeskille
  [0.67, 0.41].forEach(y => boxR(-0.235, -0.222, y - 0.008, y + 0.008, -0.08, 0.08, M.steel, g));
  boxR(-0.23, 0.23, 0.8, 0.86, -w / 2, w / 2, M.porcelain, g, 0.02);
  boxR(-0.17, 0.12, 0.843, 0.862, -w / 2 + 0.08, w / 2 - 0.08, M.basin, g, 0.04); // vaskeskålen
  cyl(0.018, 0.022, 0.12, 0.17, 0.92, 0, M.steel, g, 20);
  boxR(0.07, 0.17, 0.965, 0.98, -0.012, 0.012, M.steel, g, 0.006); // tuten
  cylX(0.012, 0.06, 0.16, 0.99, 0.0, M.steel, g, 12);
}
function buildShower(g) { // dusjhjørne 90 × 90 med to glassvegger, dusjstang og takdusj
  boxR(-0.45, 0.45, 0, 0.04, -0.45, 0.45, M.porcelain, g, 0.01);
  cyl(0.05, 0.05, 0.004, 0, 0.042, 0, M.steel, g, 24);
  boxR(-0.454, -0.446, 0.04, 2.0, -0.45, 0.45, M.glass, g); // front
  boxR(-0.45, 0.45, 0.04, 2.0, -0.454, -0.446, M.glass, g); // side
  boxR(-0.458, -0.442, 0.04, 2.0, -0.458, -0.442, M.steel, g); // hjørnelist
  boxR(-0.458, -0.442, 1.98, 2.0, -0.45, 0.45, M.steel, g); boxR(-0.45, 0.45, 1.98, 2.0, -0.458, -0.442, M.steel, g);
  cyl(0.012, 0.012, 1.15, 0.43, 1.55, 0.25, M.steel, g, 12); // stang langs veggen
  boxR(0.39, 0.45, 1.0, 1.08, 0.2, 0.3, M.steel, g, 0.01); // blandebatteri
  boxR(0.12, 0.43, 2.12, 2.135, 0.24, 0.26, M.steel, g); // arm
  cyl(0.12, 0.12, 0.018, 0.12, 2.11, 0.25, M.steel, g, 40); // takdusj
}
function buildBathtub(g) { // 170 × 75, 55 høyt, langsiden mot veggen
  boxR(-0.375, 0.375, 0, 0.55, -0.85, 0.85, M.porcelain, g, 0.04);
  boxR(-0.3, 0.3, 0.3, 0.553, -0.78, 0.78, M.basin, g, 0.12); // innsiden
  cyl(0.02, 0.02, 0.14, 0.32, 0.62, 0.72, M.steel, g, 16);
  boxR(0.22, 0.33, 0.68, 0.7, 0.705, 0.735, M.steel, g, 0.008);
}
function buildWasher(g, dryer) { // 60 × 60 × 85; tørketrommelen kan stå oppå vaskemaskinen
  boxR(-0.3, 0.3, 0, 0.85, -0.3, 0.3, M.porcelain, g, 0.02);
  boxR(-0.303, -0.295, 0.74, 0.83, -0.28, 0.28, M.basin, g, 0.006); // panelet
  boxR(-0.306, -0.3, 0.765, 0.805, -0.24, -0.08, M.black, g, 0.004); // skjermen
  cylX(0.028, 0.02, -0.31, 0.785, 0.18, M.steel, g);
  cylX(0.2, 0.03, -0.31, 0.4, 0, M.steel, g, 48); // døra
  cylX(0.155, 0.034, -0.312, 0.4, 0, dryer ? M.black : M.screen, g, 48);
  if (!dryer) boxR(-0.302, -0.296, 0.06, 0.12, 0.18, 0.28, M.basin, g, 0.006); // filterluka
}
function buildTowelRail(g) { // håndkletørker 50 × 80 på veggen
  [-0.23, 0.23].forEach(z => cyl(0.014, 0.014, 0.82, -0.01, 0.8, z, M.white, g, 12));
  for (let i = 0; i < 8; i++) cylZ(0.01, 0.46, -0.01, 0.44 + i * 0.105, 0, M.white, g, 10);
  [-0.23, 0.23].forEach(z => boxR(0.0, 0.03, 1.12, 1.15, z - 0.012, z + 0.012, M.white, g)); // fester
}
function buildMirrorCabinet(g) { // speilskap 60 × 15 × 70 med lys oppe
  boxR(-0.075, 0.075, 1.2, 1.9, -0.3, 0.3, M.white, g, 0.008);
  boxR(-0.078, -0.074, 1.22, 1.88, -0.293, -0.002, M.mirror, g);
  boxR(-0.078, -0.074, 1.22, 1.88, 0.002, 0.293, M.mirror, g);
  mirrorArea(g, -0.078, 1.22, 1.88, -0.293, 0.293); // ett speil over begge dørene
  boxR(-0.075, 0.0, 1.9, 1.915, -0.27, 0.27, M.shade, g);
}

/* ---------- gang ---------- */
const SHOES = [M.black, M.sofaLeg, M.white, BOOKS[1], BOOKS[0]];
function shoes(g, x0, y, z0, z1, seed) { // par med sko på en hylle: tåa fram (lav), hælen bak (høyere)
  let z = z0 + 0.02, i = seed;
  while (z < z1 - 0.12) {
    const mat = SHOES[i % SHOES.length], len = 0.24 + (i % 3) * 0.02, h = 0.08 + (i % 2) * 0.03;
    [0, 0.055].forEach(dz => {
      boxR(x0, x0 + len, y, y + 0.035, z + dz, z + dz + 0.045, mat, g, 0.014);
      boxR(x0 + len * 0.4, x0 + len, y, y + h, z + dz, z + dz + 0.045, mat, g, 0.018);
    });
    z += 0.16; i++;
  }
}
function buildShoeRack(g) { // skohylle 80 × 30 × 50, to hyller
  [-0.39, 0.39].forEach(z => boxR(-0.15, 0.15, 0, 0.5, z - 0.01, z + 0.01, M.black, g));
  [0.06, 0.27, 0.48].forEach(y => boxR(-0.15, 0.15, y, y + 0.02, -0.38, 0.38, M.oak, g, 0.004));
  shoes(g, -0.13, 0.08, -0.38, 0.38, 0); shoes(g, -0.13, 0.29, -0.38, 0.38, 2);
}
function buildCoatHooks(g) { // knagger 80 bred på veggen, med to jakker og en veske
  boxR(0.045, 0.075, 1.62, 1.72, -0.4, 0.4, M.oak, g, 0.006);
  for (let i = 0; i < 5; i++) { const z = -0.32 + i * 0.16; cylX(0.012, 0.07, 0.015, 1.67, z, M.black, g, 12); }
  boxR(-0.075, 0.035, 0.95, 1.64, -0.33, -0.01, M.fabricDark, g, 0.05, 0.01);
  boxR(-0.065, 0.035, 1.05, 1.64, 0.03, 0.28, M.fabric, g, 0.05, 0.01);
  boxR(-0.09, -0.02, 1.2, 1.45, 0.27, 0.38, M.sofaLeg, g, 0.03); // veske
}
function buildHallBench(g) { // gangbenk 100 × 35 × 48 med skohylle under og en pute
  [-0.48, 0.48].forEach(z => boxR(-0.175, 0.175, 0, 0.44, z - 0.02, z + 0.02, M.black, g));
  boxR(-0.175, 0.175, 0.42, 0.46, -0.5, 0.5, M.oak, g, 0.006);
  boxR(-0.175, 0.175, 0.1, 0.12, -0.46, 0.46, M.oak, g, 0.004);
  boxR(-0.16, 0.16, 0.46, 0.51, -0.46, 0.1, M.fabric, g, 0.03, 0.01);
  shoes(g, -0.16, 0.12, -0.46, 0.46, 1);
}
function buildTallMirror(g) { // helfigurspeil 50 × 170 på veggen
  boxR(-0.015, 0.015, 0.2, 1.9, -0.25, 0.25, M.oak, g, 0.006);
  boxR(-0.019, -0.015, 0.23, 1.87, -0.22, 0.22, M.mirror, g);
  mirrorArea(g, -0.019, 0.23, 1.87, -0.22, 0.22);
}
function buildConsole(g) { // smalt bord 100 × 30 × 80 med en skål og bøker
  boxR(-0.15, 0.15, 0.77, 0.8, -0.5, 0.5, M.oak, g, 0.006);
  [[-0.12, -0.46], [0.12, -0.46], [-0.12, 0.46], [0.12, 0.46]].forEach(([x, z]) => boxR(x - 0.012, x + 0.012, 0, 0.77, z - 0.012, z + 0.012, M.black, g));
  cyl(0.11, 0.06, 0.06, -0.02, 0.83, -0.22, M.ceramic, g, 32); // skål
  [0, 1, 2].forEach(i => boxR(-0.1, 0.08, 0.8 + i * 0.03, 0.83 + i * 0.03, 0.15 + i * 0.01, 0.38 - i * 0.02, BOOKS[(i + 2) % BOOKS.length], g));
}
function buildCoatStand(g) { // stumtjener Ø 40, 175 høy, med en veske på kroken foran
  cyl(0.2, 0.2, 0.025, 0, 0.0125, 0, M.black, g, 40);
  cyl(0.018, 0.018, 1.72, 0, 0.87, 0, M.oak, g, 14);
  cyl(0.03, 0.03, 0.03, 0, 1.74, 0, M.oak, g, 16);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = cyl(0.011, 0.011, 0.2, Math.cos(a) * 0.075, 1.64, Math.sin(a) * 0.075, M.black, g, 8); m.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
  boxR(-0.19, -0.11, 1.3, 1.56, -0.13, 0.13, M.sofaLeg, g, 0.03);
  boxR(-0.16, -0.14, 1.56, 1.7, -0.08, -0.06, M.sofaLeg, g); boxR(-0.16, -0.14, 1.56, 1.7, 0.06, 0.08, M.sofaLeg, g); // hankene
}

export { buildToilet, buildVanity, buildShower, buildBathtub, buildWasher, buildTowelRail, buildMirrorCabinet, buildShoeRack, buildCoatHooks, buildHallBench, buildTallMirror, buildConsole, buildCoatStand };
