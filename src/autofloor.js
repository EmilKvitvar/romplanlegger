// Gulv av seg selv: når veggene lukker et område som ikke har gulv, legges det inn gulv der (etter at du har tegnet
// eller flyttet vegger). Veggene tegnes som tynne linjer (midtlinjen) i et rutenett på 5 cm, og alt som ikke kan nås
// utenfra, er lukket. Dører og vinduer teller som lukket (et rom med dør er fortsatt et rom); rekkverk teller ikke.
// Områder som allerede har litt gulv, røres ikke (gulvet kan være tegnet litt innenfor veggene med vilje).
import { largestFloor } from './room.js';
import { P } from './project.js';
import { nid } from './util.js';

const CELL = 0.05, MIN_AREA = 0.5;

function autoFloors() {
  const walls = P.walls.filter(w => !w.kind);
  if (walls.length < 3) return 0;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  walls.forEach(w => [w.a, w.b].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }));
  x0 -= 0.5; z0 -= 0.5; x1 += 0.5; z1 += 0.5;
  const W = Math.ceil((x1 - x0) / CELL) + 1, Hn = Math.ceil((z1 - z0) / CELL) + 1;
  if (W * Hn > 4e6) return 0; // urimelig stort
  const at = (i, j) => j * W + i, grid = new Uint8Array(W * Hn); // 1 vegg, 2 utenfor, 3 har gulv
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
  // hvert lukket område for seg; hopp over dem som har gulv fra før
  const has = (i, j) => { const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL; return P.floors.some(f => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1); };
  const seen = new Uint8Array(W * Hn), made = [];
  for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) {
    const c = at(i, j); if (grid[c] || seen[c]) continue;
    const cells = [], st = [[i, j]]; let covered = 0;
    while (st.length) {
      const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= W || b >= Hn) continue;
      const k = at(a, b); if (grid[k] || seen[k]) continue; seen[k] = 1; cells.push([a, b]); if (has(a, b)) covered++;
      st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
    if (cells.length * CELL * CELL < MIN_AREA || covered > cells.length * 0.1) continue;
    made.push(...toRects(cells));
  }
  if (!made.length) return 0;
  // kantene legges på veggenes midtlinjer (rutenettet er bare 5 cm nøyaktig)
  const xs = [], zs = [];
  walls.forEach(w => { if (Math.abs(w.a[0] - w.b[0]) < 0.01) xs.push(w.a[0]); if (Math.abs(w.a[1] - w.b[1]) < 0.01) zs.push(w.a[1]); });
  const snap = (v, list) => { let best = v, bd = CELL * 1.5; list.forEach(q => { const d = Math.abs(q - v); if (d < bd) { bd = d; best = q; } }); return Math.round(best * 1000) / 1000; };
  const mat = (largestFloor() || {}).mat || 'lys';
  made.forEach(([i0, j0, i1, j1]) => {
    const f = { id: nid(), x0: snap(x0 + i0 * CELL, xs), x1: snap(x0 + (i1 + 1) * CELL, xs), z0: snap(z0 + j0 * CELL, zs), z1: snap(z0 + (j1 + 1) * CELL, zs), mat };
    if (f.x1 - f.x0 > 0.05 && f.z1 - f.z0 > 0.05) P.floors.push(f);
  });
  return made.length;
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
