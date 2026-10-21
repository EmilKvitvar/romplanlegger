// Gulvets form. Et gulv er et rektangel (x0..x1, z0..z1). Gulv som følger skrå vegger har i tillegg pts: hjørnene rundt
// gulvet i rekkefølge (plan-koordinater [x, z]); da er x0..z1 rammen rundt hjørnene, så kode som bare trenger
// omtrentlig plassering (kamera, grenser) kan bruke dem som før. Rette rektangler lagres alltid uten pts.
const R = v => Math.round(v * 1000) / 1000;

const floorPts = f => f.pts || [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]];

function polyArea(pts) { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; }
const floorArea = f => (f.pts ? Math.abs(polyArea(f.pts)) : (f.x1 - f.x0) * (f.z1 - f.z0));

function floorCentre(f) {
  if (!f.pts) return [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2];
  const a = polyArea(f.pts); if (Math.abs(a) < 1e-9) return [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2];
  let cx = 0, cz = 0;
  f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length], c = p[0] * q[1] - q[0] * p[1]; cx += (p[0] + q[0]) * c; cz += (p[1] + q[1]) * c; });
  return [cx / (6 * a), cz / (6 * a)];
}

function inPoly(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}
// punktet ligger på gulvet, minst m fra kanten
function inFloor(f, x, z, m = 0) {
  if (x <= f.x0 + m || x >= f.x1 - m || z <= f.z0 + m || z >= f.z1 - m) return false;
  if (!f.pts) return true;
  if (!inPoly(f.pts, x, z)) return false;
  return !m || f.pts.every((p, i) => segDist(x, z, p, f.pts[(i + 1) % f.pts.length]) > m);
}
// punktet ligger på kanten av gulvet (innen tol)
const onFloorEdge = (f, x, z, tol) => { const p = floorPts(f); return p.some((a, i) => segDist(x, z, a, p[(i + 1) % p.length]) <= tol); };

// gi gulvet nye hjørner: like punkter og punkter midt på en rett kant tas bort, og et rett rektangel blir et vanlig gulv igjen
function setFloorPts(f, pts) {
  let p = pts.map(q => [R(q[0]), R(q[1])]);
  for (let changed = true; changed && p.length > 3;) {
    changed = false;
    for (let i = 0; i < p.length && p.length > 3; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      // punkt som (nesten) ligger på streken mellom naboene: under 1 cm fra den
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.01 || Math.abs(cross) / ac < 0.01) { p.splice(i, 1); changed = true; i--; }
    }
  }
  const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
  f.x0 = Math.min(...xs); f.x1 = Math.max(...xs); f.z0 = Math.min(...zs); f.z1 = Math.max(...zs);
  const rect = p.length === 4 && p.every(q => (Math.abs(q[0] - f.x0) < 1e-3 || Math.abs(q[0] - f.x1) < 1e-3) && (Math.abs(q[1] - f.z0) < 1e-3 || Math.abs(q[1] - f.z1) < 1e-3));
  if (rect) delete f.pts; else f.pts = p;
}
function moveFloor(f, dx, dz) {
  f.x0 += dx; f.x1 += dx; f.z0 += dz; f.z1 += dz;
  if (f.pts) f.pts = f.pts.map(p => [R(p[0] + dx), R(p[1] + dz)]);
}
// har gulvet en skrå kant?
const slanted = pts => pts.some((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.abs(p[0] - q[0]) > 0.005 && Math.abs(p[1] - q[1]) > 0.005; });

export { floorPts, polyArea, floorArea, floorCentre, inFloor, inPoly, segDist, onFloorEdge, setFloorPts, moveFloor, slanted };
