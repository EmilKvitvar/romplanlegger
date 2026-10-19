// Møbler mot vegger: et møbel som dras, kan ikke gå gjennom en vegg, og legger seg inntil når det er nær.
// Alt regnes i plan-koordinater (x, z) med møbelets fotavtrykk som et rektangel rundt posisjonen.
import * as THREE from 'three';
import { contentBox } from './meshes.js';
import { P, T_WALL } from './project.js';

const EPS = 0.002;      // 2 mm slingringsmonn, så ting som står helt inntil ikke regnes som inne i veggen
const MAGNET = 0.08;    // nærmere enn 8 cm: legg seg helt inntil
const PASSABLE = new Set(['door', 'open', 'glassdoor']); // dører og åpninger kan møbler flyttes gjennom
const _box = new THREE.Box3();

// fotavtrykket til et møbel, relativt til posisjonen (uten mållinjer)
function footprint(g) {
  contentBox(g, _box);
  return { x0: _box.min.x - g.position.x, x1: _box.max.x - g.position.x, z0: -_box.max.z - g.position.z, z1: -_box.min.z - g.position.z };
}

// veggene som hindringer: rette vegger blir rektangler (aabb), skrå vegger rotert rektangel (obb).
// Veggen forlenges med en halv tykkelse i endene så hjørnene er tette; dører og åpninger blir hull.
function obstacles() {
  const out = [];
  P.walls.forEach(w => {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz);
    if (L < 0.05) return;
    const t = w.t || T_WALL, ux = dx / L, uz = dz / L, h = t / 2;
    // stykkene av veggen mellom hullene, målt langs veggen fra a
    const gaps = (w.open || []).filter(o => PASSABLE.has(o.type)).map(o => [o.pos, o.pos + o.w]).sort((p, q) => p[0] - q[0]);
    let s = -h; const parts = [];
    gaps.forEach(([g0, g1]) => { if (g0 > s) parts.push([s, g0]); s = Math.max(s, g1); });
    if (L + h > s) parts.push([s, L + h]);
    parts.forEach(([s0, s1]) => {
      if (s1 - s0 < 0.01) return;
      const ax = w.a[0] + ux * s0, az = w.a[1] + uz * s0, bx = w.a[0] + ux * s1, bz = w.a[1] + uz * s1;
      if (Math.abs(uz) < 1e-6) out.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: az - h, z1: az + h });
      else if (Math.abs(ux) < 1e-6) out.push({ x0: ax - h, x1: ax + h, z0: Math.min(az, bz), z1: Math.max(az, bz) });
      else out.push({ obb: true, cx: (ax + bx) / 2, cz: (az + bz) / 2, ux, uz, hl: (s1 - s0) / 2, hw: h });
    });
  });
  return out;
}

const rectAt = (fp, x, z) => ({ x0: x + fp.x0, x1: x + fp.x1, z0: z + fp.z0, z1: z + fp.z1 });
const overlapAabb = (r, o) => r.x1 > o.x0 + EPS && r.x0 < o.x1 - EPS && r.z1 > o.z0 + EPS && r.z0 < o.z1 - EPS;
// separerende akse mellom et akserettet rektangel og et rotert rektangel
function overlapObb(r, o) {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, hx = (r.x1 - r.x0) / 2, hz = (r.z1 - r.z0) / 2;
  const dx = o.cx - cx, dz = o.cz - cz, vx = -o.uz, vz = o.ux;
  const axes = [[1, 0], [0, 1], [o.ux, o.uz], [vx, vz]];
  return axes.every(([ax, az]) => {
    const rr = hx * Math.abs(ax) + hz * Math.abs(az);
    const ro = o.hl * Math.abs(ax * o.ux + az * o.uz) + o.hw * Math.abs(ax * vx + az * vz);
    return Math.abs(dx * ax + dz * az) < rr + ro - EPS;
  });
}
const overlaps = (r, o) => (o.obb ? overlapObb(r, o) : overlapAabb(r, o));

// gjøres klar når draget starter: veggene endrer seg ikke mens du drar et møbel
function startWallDrag(g) {
  const fp = footprint(g), r = rectAt(fp, g.position.x, g.position.z);
  // en vegg møbelet allerede står inne i, hindrer det ikke (så det kan dras ut igjen)
  const obs = obstacles().filter(o => !overlaps(r, o));
  return { fp, obs };
}

// ny posisjon for et møbel som dras fra (cx, cz) mot (tx, tz): først langs x, så langs z, så det glir langs veggene
function moveAgainstWalls(st, cx, cz, tx, tz, magnet) {
  const { fp, obs } = st, prev = rectAt(fp, cx, cz);
  let nx = tx, nz = tz;
  // langs x
  let r = rectAt(fp, nx, cz);
  obs.forEach(o => {
    if (o.obb || !(r.z1 > o.z0 + EPS && r.z0 < o.z1 - EPS)) return;
    if (prev.x1 <= o.x0 + EPS && r.x1 > o.x0) nx = Math.min(nx, o.x0 - fp.x1);
    else if (prev.x0 >= o.x1 - EPS && r.x0 < o.x1) nx = Math.max(nx, o.x1 - fp.x0);
  });
  // langs z
  r = rectAt(fp, nx, nz);
  const prevZ = rectAt(fp, nx, cz);
  obs.forEach(o => {
    if (o.obb || !(r.x1 > o.x0 + EPS && r.x0 < o.x1 - EPS)) return;
    if (prevZ.z1 <= o.z0 + EPS && r.z1 > o.z0) nz = Math.min(nz, o.z0 - fp.z1);
    else if (prevZ.z0 >= o.z1 - EPS && r.z0 < o.z1) nz = Math.max(nz, o.z1 - fp.z0);
  });
  // skrå vegger: prøv hele flyttet, så bare x, så bare z, ellers bli stående
  const skew = obs.filter(o => o.obb);
  if (skew.length) {
    const free = (x, z) => !skew.some(o => overlaps(rectAt(fp, x, z), o));
    if (!free(nx, nz)) { if (free(nx, cz)) nz = cz; else if (free(cx, nz)) nx = cx; else { nx = cx; nz = cz; } }
  }
  // magnet: nær en rett vegg (og ved siden av den) → helt inntil
  if (magnet) {
    r = rectAt(fp, nx, nz);
    let bx = MAGNET, bz = MAGNET, sx = 0, sz = 0;
    obs.forEach(o => {
      if (o.obb) return;
      if (r.z1 > o.z0 + EPS && r.z0 < o.z1 - EPS) {
        const gl = o.x0 - r.x1, gr = r.x0 - o.x1;
        if (gl >= -EPS && gl < bx) { bx = gl; sx = gl; }
        if (gr >= -EPS && gr < bx) { bx = gr; sx = -gr; }
      }
      if (r.x1 > o.x0 + EPS && r.x0 < o.x1 - EPS) {
        const gb = o.z0 - r.z1, gt = r.z0 - o.z1;
        if (gb >= -EPS && gb < bz) { bz = gb; sz = gb; }
        if (gt >= -EPS && gt < bz) { bz = gt; sz = -gt; }
      }
    });
    nx += sx; nz += sz;
  }
  return [nx, nz];
}

// stykkene av en vegg mellom hjørnene og dører/vinduer/åpninger, målt langs veggen fra a.
// Der en annen vegg møter enden (et hjørne), starter stykket på innsiden av den; en fri ende (f.eks. ved en døråpning mellom to vegger) teller helt ut.
function cornerAt(w, p) {
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, ux = (w.b[0] - w.a[0]) / L, uz = (w.b[1] - w.a[1]) / L;
  return P.walls.some(v => {
    if (v === w || v.kind) return false;
    const hit = q => Math.abs(q[0] - p[0]) < 0.01 && Math.abs(q[1] - p[1]) < 0.01;
    if (!hit(v.a) && !hit(v.b)) return false;
    const vl = Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) || 1;
    return Math.abs(ux * (v.b[1] - v.a[1]) / vl - uz * (v.b[0] - v.a[0]) / vl) > 0.05; // ikke en vegg som bare fortsetter rett fram
  });
}
function wallSegments(w) {
  const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), h = (w.t || T_WALL) / 2, out = [];
  const i0 = cornerAt(w, w.a) ? h : 0, i1 = cornerAt(w, w.b) ? h : 0;
  let s = i0;
  (w.open || []).slice().sort((p, q) => p.pos - q.pos).forEach(o => { if (o.pos - s > 0.05) out.push([s, o.pos]); s = Math.max(s, o.pos + o.w); });
  if (L - i1 - s > 0.05) out.push([s, L - i1]);
  return out;
}

/* ---------- midtmagnet: midten av møbelet smetter til midten av en vegg, et rom eller et annet møbel ---------- */
const CENTRE = 0.06; // nærmere enn 6 cm
// others: midtpunktene [x, z] til de andre møblene
function centreTargets(others) {
  const xs = [], zs = [];
  P.walls.forEach(w => {
    if (w.kind) return;
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1];
    // midten av en vegg teller bare når møbelet er i nærheten av den (innen 2,2 m)
    // både midten av hele veggen og midten av hvert stykke mellom hjørner og dører/vinduer
    const L = Math.hypot(dx, dz), mids = [L / 2];
    const segs = wallSegments(w); if (segs.length > 1 || (w.open || []).length) segs.forEach(([s0, s1]) => mids.push((s0 + s1) / 2));
    if (Math.abs(dz) < 1e-6 && Math.abs(dx) > 0.3) mids.forEach(m => xs.push({ v: w.a[0] + Math.sign(dx) * m, near: (x, z) => Math.abs(z - w.a[1]) < 2.2 }));
    else if (Math.abs(dx) < 1e-6 && Math.abs(dz) > 0.3) mids.forEach(m => zs.push({ v: w.a[1] + Math.sign(dz) * m, near: x => Math.abs(x - w.a[0]) < 2.2 }));
  });
  P.floors.forEach(f => { xs.push({ v: (f.x0 + f.x1) / 2 }); zs.push({ v: (f.z0 + f.z1) / 2 }); });
  others.forEach(([x, z]) => { xs.push({ v: x }); zs.push({ v: z }); });
  return { xs, zs };
}
function centreSnap(ct, x, z) {
  let bx = CENTRE, sx = null, bz = CENTRE, sz = null;
  ct.xs.forEach(c => { if (c.near && !c.near(x, z)) return; const d = Math.abs(c.v - x); if (d < bx) { bx = d; sx = c.v; } });
  ct.zs.forEach(c => { if (c.near && !c.near(x, z)) return; const d = Math.abs(c.v - z); if (d < bz) { bz = d; sz = c.v; } });
  return { x: sx ?? x, z: sz ?? z, gx: sx, gz: sz };
}

export { startWallDrag, moveAgainstWalls, centreTargets, centreSnap, wallSegments };
