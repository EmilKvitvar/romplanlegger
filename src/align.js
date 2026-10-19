// «Align»: sentrer det valgte møbelet langs en vegg eller midt på et annet møbel.
// Regner ut ny posisjon og tegner forhåndsvisningen (mållinjer mot veggendene, eller en linje mellom midtpunktene).
import * as THREE from 'three';
import { M } from './materials.js';
import { contentBox, dimLine, disposeGroup } from './meshes.js';
import { T_WALL } from './project.js';
import { wallSegments } from './collide.js';
import { scene } from './scene.js';

const prev = new THREE.Group(); scene.add(prev);
const _bx = new THREE.Box3();
// halve utstrekningen til møbelet langs retningen (ux, uz) i planen
function halfAlong(g, ux, uz) {
  contentBox(g, _bx);
  return Math.abs(ux) * (_bx.max.x - _bx.min.x) / 2 + Math.abs(uz) * (_bx.max.z - _bx.min.z) / 2;
}
function line(a, b, y) { // tynn strek mellom to punkter i planen
  const A = new THREE.Vector3(a[0], y, a[1]), B = new THREE.Vector3(b[0], y, b[1]), len = A.distanceTo(B);
  if (len < 0.01) return;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, 0.012), M.mark); m.renderOrder = 9;
  m.position.copy(A).add(B).multiplyScalar(0.5); m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); prev.add(m);
}

// midt på veggen: møbelet glir langs veggen og beholder avstanden ut fra den.
// gap = avstanden fra hvert hjørne (innsiden av veggen) til møbelkanten.
// Har veggen dør, vindu eller åpning, sentreres møbelet på stykket det står på (f.eks. mellom døra og hjørnet).
function toWall(g, w) {
  const ax = w.a[0], az = w.a[1], dx = w.b[0] - ax, dz = w.b[1] - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const cx = g.position.x, cz = g.position.z, t = (cx - ax) * ux + (cz - az) * uz;
  const half = halfAlong(g, ux, uz), inset = (w.t || T_WALL) / 2;
  // stykket som midten av møbelet er på (eller nærmest), og som møbelet får plass på; ellers hele veggen
  let seg = null, best = Infinity;
  wallSegments(w).forEach(([s0, s1]) => {
    if (s1 - s0 < 2 * half) return;
    const dist = t < s0 ? s0 - t : t > s1 ? t - s1 : 0;
    if (dist < best) { best = dist; seg = [s0, s1]; }
  });
  if (!seg) seg = [0, L];
  const mid = (seg[0] + seg[1]) / 2, d = mid - t, gap = (seg[1] - seg[0]) / 2 - half;
  const nx = -uz, nz = ux, s = Math.sign((cx - ax) * nx + (cz - az) * nz) || 1, off = inset + 0.12;
  const at = tt => [ax + ux * tt + nx * s * off, az + uz * tt + nz * s * off];
  if (gap > 0.02) {
    const txt = Math.round(gap * 100) + ' cm';
    dimLine(prev, at(seg[0]), at(mid - half), 0.05, txt);
    dimLine(prev, at(mid + half), at(seg[1]), 0.05, txt);
  }
  return { x: cx + ux * d, z: cz + uz * d, gap };
}

// veggen møbelet står inntil (innen maxGap, og ved siden av den), nærmeste først; ellers null
function touchingWall(g, walls, maxGap = 0.08) { return nearestWall(g, walls, maxGap)?.w || null; }
function nearestWall(g, walls, maxGap) {
  contentBox(g, _bx);
  const hx = (_bx.max.x - _bx.min.x) / 2, hz = (_bx.max.z - _bx.min.z) / 2, cx = g.position.x, cz = g.position.z;
  let best = null, bg = maxGap;
  walls.forEach(w => {
    if (w.kind) return;
    const ax = w.a[0], az = w.a[1], dx = w.b[0] - ax, dz = w.b[1] - az, L = Math.hypot(dx, dz);
    if (L < 0.3) return;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, t = (cx - ax) * ux + (cz - az) * uz;
    if (t < 0 || t > L) return;
    const hn = Math.abs(nx) * hx + Math.abs(nz) * hz, gap = Math.abs((cx - ax) * nx + (cz - az) * nz) - hn - (w.t || T_WALL) / 2;
    if (gap > -0.05 && gap < bg) { bg = gap; best = { w, gap: Math.max(0, gap) }; }
  });
  return best;
}

/* ---------- mål for valgt møbel (når «Measure» er på): avstand til venstre og høyre langs nærmeste vegg, og ut til veggen ---------- */
const meas = new THREE.Group(); meas.userData.dim = true; scene.add(meas);
let measKey = '';
function itemMeasure(g, walls) {
  const nw = g ? nearestWall(g, walls, 1.2) : null;
  if (!nw) { if (measKey) { disposeGroup(meas); measKey = ''; } return; }
  const w = nw.w, ax = w.a[0], az = w.a[1], dx = w.b[0] - ax, dz = w.b[1] - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const cx = g.position.x, cz = g.position.z, t = (cx - ax) * ux + (cz - az) * uz, half = halfAlong(g, ux, uz);
  // stykket av veggen møbelet står ved (mellom hjørner, dører og vinduer)
  const segs = wallSegments(w);
  let seg = segs.find(([s0, s1]) => t >= s0 && t <= s1) || segs.reduce((b, s) => (!b || Math.min(Math.abs(t - s[0]), Math.abs(t - s[1])) < Math.min(Math.abs(t - b[0]), Math.abs(t - b[1])) ? s : b), null);
  if (!seg) seg = [0, L];
  const left = t - half - seg[0], right = seg[1] - (t + half);
  const key = [w.id, Math.round(left * 100), Math.round(right * 100), Math.round(nw.gap * 100), Math.round(cx * 100), Math.round(cz * 100)].join('|');
  if (key === measKey) return;
  measKey = key; disposeGroup(meas);
  const inset = (w.t || T_WALL) / 2, nx = -uz, nz = ux, s = Math.sign((cx - ax) * nx + (cz - az) * nz) || 1, off = inset + Math.min(0.12, nw.gap / 2 + 0.03);
  const at = (tt, o) => [ax + ux * tt + nx * s * o, az + uz * tt + nz * s * o];
  const cm = v => Math.round(v * 100) + ' cm';
  if (left > 0.015) dimLine(meas, at(seg[0], off), at(t - half, off), 0.06, cm(left));
  if (right > 0.015) dimLine(meas, at(t + half, off), at(seg[1], off), 0.06, cm(right));
  if (nw.gap > 0.02) dimLine(meas, at(t, inset), at(t, inset + nw.gap), 0.06, cm(nw.gap)); // ut fra veggen
}

// midt på et annet møbel: flytt langs bredden til det andre møbelet (dets lokale z-akse), f.eks. bordet midt foran sofaen
function toItem(g, other) {
  const r = other.rotation.y, ux = Math.sin(r), uz = Math.cos(r);
  const cx = g.position.x, cz = g.position.z, d = (other.position.x - cx) * ux + (other.position.z - cz) * uz;
  const x = cx + ux * d, z = cz + uz * d;
  line([other.position.x, other.position.z], [x, z], 0.05);
  return { x, z };
}

function alignPreview(g, target) {
  disposeGroup(prev);
  return target.wall ? toWall(g, target.wall) : toItem(g, target.item);
}
function clearAlignPreview() { disposeGroup(prev); }

export { alignPreview, clearAlignPreview, touchingWall, itemMeasure };
