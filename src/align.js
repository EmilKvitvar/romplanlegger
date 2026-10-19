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
  if (!seg) seg = [inset, L - inset];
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

// veggen møbelet står inntil (innen 8 cm, og ved siden av den), nærmeste først; ellers null
function touchingWall(g, walls) {
  contentBox(g, _bx);
  const hx = (_bx.max.x - _bx.min.x) / 2, hz = (_bx.max.z - _bx.min.z) / 2, cx = g.position.x, cz = g.position.z;
  let best = null, bg = 0.08;
  walls.forEach(w => {
    if (w.kind) return;
    const ax = w.a[0], az = w.a[1], dx = w.b[0] - ax, dz = w.b[1] - az, L = Math.hypot(dx, dz);
    if (L < 0.3) return;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, t = (cx - ax) * ux + (cz - az) * uz;
    if (t < 0 || t > L) return;
    const hn = Math.abs(nx) * hx + Math.abs(nz) * hz, gap = Math.abs((cx - ax) * nx + (cz - az) * nz) - hn - (w.t || T_WALL) / 2;
    if (gap > -0.05 && gap < bg) { bg = gap; best = w; }
  });
  return best;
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

export { alignPreview, clearAlignPreview, touchingWall };
