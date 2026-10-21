// Gulv av seg selv: når veggene lukker et område som ikke har gulv, legges det inn gulv der (etter at du har tegnet
// eller flyttet vegger). Veggene tegnes som tynne linjer (midtlinjen) i et rutenett på 5 cm, og alt som ikke kan nås
// utenfra, er lukket. Dører og vinduer teller som lukket (et rom med dør er fortsatt et rom); rekkverk teller ikke.
// Områder som allerede har litt gulv, får ikke nytt gulv (gulvet kan være tegnet litt innenfor veggene med vilje).
// Skrå vegger: omrisset av området følges rundt, rettes ut til streker og festes i veggenes hjørner, og gulvet i
// området får den formen (et gulv med hjørner, se floorshape.js). Rette rom med rette gulv røres ikke.
import { floorArea, floorCentre, inFloor, polyArea, setFloorPts, slanted } from './floorshape.js';
import { FLOORMATS } from './materials.js';
import { largestFloor } from './room.js';
import { P } from './project.js';
import { nid } from './util.js';

const CELL = 0.05, MIN_AREA = 0.5, SIMPLIFY = 0.08, SNAP = 0.16;
const outdoor = f => (FLOORMATS[f.mat] || {}).outdoor;

// fit: bare tilpass formen på gulvene som finnes (brukes mens du drar); ellers legges også nytt gulv inn.
// Gir { made: nye gulv, fit: gulv som fikk ny form }.
function autoFloors(fitOnly = false) {
  const res = { made: 0, fit: 0 };
  const walls = P.walls.filter(w => !w.kind);
  if (walls.length < 3) return res;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  walls.forEach(w => [w.a, w.b].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }));
  x0 -= 0.5; z0 -= 0.5; x1 += 0.5; z1 += 0.5;
  const W = Math.ceil((x1 - x0) / CELL) + 1, Hn = Math.ceil((z1 - z0) / CELL) + 1;
  if (W * Hn > 4e6) return res; // urimelig stort
  const at = (i, j) => j * W + i, grid = new Uint8Array(W * Hn); // 1 vegg, 2 utenfor
  const cellOf = (x, z) => [Math.floor((x - x0) / CELL), Math.floor((z - z0) / CELL)];
  // veggenes midtlinjer, i små steg så linjen blir sammenhengende
  walls.forEach(w => {
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = Math.max(1, Math.ceil(L / (CELL * 0.4)));
    for (let k = 0; k <= n; k++) { const [i, j] = cellOf(w.a[0] + (w.b[0] - w.a[0]) * k / n, w.a[1] + (w.b[1] - w.a[1]) * k / n); if (i >= 0 && j >= 0 && i < W && j < Hn) grid[at(i, j)] = 1; }
  });
  // fyll fra kanten: alt som nås (fire retninger), er utenfor
  const stack = [];
  for (let i = 0; i < W; i++) stack.push([i, 0], [i, Hn - 1]);
  for (let j = 0; j < Hn; j++) stack.push([0, j], [W - 1, j]);
  while (stack.length) {
    const [i, j] = stack.pop(); if (i < 0 || j < 0 || i >= W || j >= Hn) continue;
    const c = at(i, j); if (grid[c]) continue; grid[c] = 2;
    stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  // hvert lukket område for seg (region-nummer per rute)
  const region = new Int32Array(W * Hn), areas = [];
  for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) {
    const c = at(i, j); if (grid[c] || region[c]) continue;
    const id = areas.length + 1, cells = [], st = [[i, j]];
    while (st.length) {
      const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= W || b >= Hn) continue;
      const k = at(a, b); if (grid[k] || region[k]) continue; region[k] = id; cells.push([a, b]);
      st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    areas.push({ id, cells, floors: [] });
  }
  const regionAt = (x, z) => { const [i, j] = cellOf(x, z); return i >= 0 && j >= 0 && i < W && j < Hn ? region[at(i, j)] : 0; };
  // gulvene i hvert område (etter midtpunktet); utegulv hører ikke til noe rom
  P.floors.forEach(f => { if (outdoor(f)) return; const r = regionAt(...floorCentre(f)); if (r) areas[r - 1].floors.push(f); });

  const corners = wallCorners(walls), mat = (largestFloor() || {}).mat || 'lys';
  const toXZ = ([i, j]) => [x0 + i * CELL, z0 + j * CELL];
  areas.forEach(A => {
    if (A.cells.length * CELL * CELL < MIN_AREA) return;
    // ingen gulv her ennå: legg inn (rette rom som før, skrå rom med hjørner)
    if (!A.floors.length) {
      if (fitOnly) return;
      const covered = A.cells.filter(([i, j]) => { const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL; return P.floors.some(f => inFloor(f, x, z)); }).length;
      if (covered > A.cells.length * 0.1) return;
      const poly = outline(A, region, W, toXZ, walls, corners);
      if (poly && slanted(poly)) { const f = { id: nid(), mat }; setFloorPts(f, poly); P.floors.push(f); res.made++; return; }
      toRects(A.cells).forEach(([i0, j0, i1, j1]) => {
        const f = { id: nid(), x0: snapLine(x0 + i0 * CELL, walls, 0), x1: snapLine(x0 + (i1 + 1) * CELL, walls, 0), z0: snapLine(z0 + j0 * CELL, walls, 1), z1: snapLine(z0 + (j1 + 1) * CELL, walls, 1), mat };
        if (f.x1 - f.x0 > 0.05 && f.z1 - f.z0 > 0.05) { P.floors.push(f); res.made++; }
      });
      return;
    }
    // gulv finnes: gi det formen til området når området (eller gulvet) er skrått og formen ikke stemmer
    const raw = outline(A, region, W, toXZ, walls, corners); if (!raw) return;
    const shape = {}; setFloorPts(shape, raw); const poly = floorPtsOf(shape); // ryddet: uten punkter midt på en kant
    if (!slanted(poly) && !A.floors.some(f => f.pts)) return;
    const have = A.floors.reduce((s, f) => s + floorArea(f), 0), want = Math.abs(polyArea(poly));
    const big = A.floors.reduce((b, f) => (floorArea(f) > floorArea(b) ? f : b));
    if (A.floors.length === 1 && Math.abs(have - want) < Math.max(0.02, want * 0.005) && samePoly(floorPtsOf(big), poly)) return;
    setFloorPts(big, poly);
    P.floors = P.floors.filter(f => f === big || !A.floors.includes(f)); res.fit++;
  });
  return res;
}
const floorPtsOf = f => f.pts || [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]];
const samePoly = (a, b) => a.length === b.length && a.every(p => b.some(q => Math.abs(p[0] - q[0]) < 0.01 && Math.abs(p[1] - q[1]) < 0.01));

// rett gulvkant: legg den på midtlinjen til en rett vegg like ved (rutenettet er bare 5 cm nøyaktig)
function snapLine(v, walls, ax) {
  let best = v, bd = CELL * 1.5;
  walls.forEach(w => { if (Math.abs(w.a[ax] - w.b[ax]) < 0.01) { const d = Math.abs(w.a[ax] - v); if (d < bd) { bd = d; best = w.a[ax]; } } });
  return Math.round(best * 1000) / 1000;
}

// punktene der vegger slutter eller krysser hverandre: her ligger hjørnene i gulvet
function wallCorners(walls) {
  const out = [];
  walls.forEach(w => out.push(w.a, w.b));
  for (let i = 0; i < walls.length; i++) for (let j = i + 1; j < walls.length; j++) {
    const p = walls[i].a, r = [walls[i].b[0] - p[0], walls[i].b[1] - p[1]], q = walls[j].a, s = [walls[j].b[0] - q[0], walls[j].b[1] - q[1]];
    const den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) continue;
    const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den, u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
    if (t > -0.01 && t < 1.01 && u > -0.01 && u < 1.01) out.push([p[0] + t * r[0], p[1] + t * r[1]]);
  }
  return out;
}

// omrisset av et område: kantene mellom rutene i området og rutene utenfor følges rundt (det lengste løpet er ytterkanten),
// trappetrinnene rettes ut til streker, og hvert hjørne festes i nærmeste veggpunkt (eller legges på nærmeste vegg)
function outline(A, region, W, toXZ, walls, corners) {
  const id = A.id, inR = (i, j) => i >= 0 && j >= 0 && i < W && region[j * W + i] === id;
  const next = new Map(), key = (i, j) => i + ',' + j;
  const add = (a, b) => { const k = key(...a); if (!next.has(k)) next.set(k, []); next.get(k).push(b); };
  A.cells.forEach(([i, j]) => { // mot klokka med området på venstre side
    if (!inR(i, j - 1)) add([i, j], [i + 1, j]);
    if (!inR(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
    if (!inR(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
    if (!inR(i - 1, j)) add([i, j + 1], [i, j]);
  });
  let best = null;
  for (const [k0, outs] of next) {
    while (outs.length) {
      const loop = [k0.split(',').map(Number)]; let cur = outs.pop();
      for (let guard = 0; guard < 1e6; guard++) {
        const k = key(...cur); if (k === k0) break; loop.push(cur);
        const o = next.get(k); if (!o || !o.length) break; cur = o.pop();
      }
      if (!best || loop.length > best.length) best = loop;
    }
  }
  if (!best || best.length < 4) return null;
  let pts = simplify(best.map(toXZ));
  pts = pts.map(p => fasten(p, walls, corners));
  pts = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; });
  return pts.length >= 3 ? pts : null;
}
function fasten(p, walls, corners) {
  let best = null, bd = SNAP;
  corners.forEach(c => { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < bd) { bd = d; best = c; } });
  if (best) return [best[0], best[1]];
  let q = p; bd = SNAP;
  walls.forEach(w => {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - w.a[0]) * dx + (p[1] - w.a[1]) * dz) / L2));
    const x = w.a[0] + t * dx, z = w.a[1] + t * dz, d = Math.hypot(x - p[0], z - p[1]); if (d < bd) { bd = d; q = [x, z]; }
  });
  return q;
}
// Douglas–Peucker på en lukket linje: del den i to ved punktet lengst fra start, rett ut hver halvdel
function simplify(pts) {
  let far = 0, fd = -1;
  pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (d > fd) { fd = d; far = i; } });
  const a = dp(pts.slice(0, far + 1)), b = dp(pts.slice(far).concat([pts[0]]));
  return a.slice(0, -1).concat(b.slice(0, -1));
}
function dp(pts) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  let idx = 0, md = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((pts[i][0] - a[0]) * dz - (pts[i][1] - a[1]) * dx) / L; if (d > md) { md = d; idx = i; } }
  if (md <= SIMPLIFY) return [a, b];
  return dp(pts.slice(0, idx + 1)).slice(0, -1).concat(dp(pts.slice(idx)));
}

// et område (celler) som rektangler: like strekninger i rader etter hverandre slås sammen
function toRects(cells) {
  const rows = new Map();
  cells.forEach(([i, j]) => { if (!rows.has(j)) rows.set(j, []); rows.get(j).push(i); });
  const open = new Map(), out = [];
  [...rows.keys()].sort((a, b) => a - b).forEach(j => {
    const xs = rows.get(j).sort((a, b) => a - b), runs = [];
    xs.forEach(i => { const r = runs[runs.length - 1]; if (r && r[1] === i - 1) r[1] = i; else runs.push([i, i]); });
    const next = new Map();
    runs.forEach(([a, b]) => { const k = a + ':' + b, o = open.get(k); if (o && o[3] === j - 1) { o[3] = j; next.set(k, o); open.delete(k); } else next.set(k, [a, j, b, j]); });
    open.forEach(o => out.push(o)); open.clear(); next.forEach((v, k) => open.set(k, v));
  });
  open.forEach(o => out.push(o));
  return out;
}

export { autoFloors };
