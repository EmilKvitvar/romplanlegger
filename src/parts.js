// Deler i et møbel (Emil 2026-10-25): puter, madrasser og andre løse ting i et møbel kan flyttes hver for seg med
// «Rediger deler» i møbelkortet (ui/parts-edit.js). En bygger lager en del med part(g, navn, bygg): en gruppe med
// userData.part = navn, med origo midt i delen (så den snus rundt seg selv). Flyttene lagres i møbelets valg som
// opts.parts = { navn: [dx, dy, dz, dr] } (meter og radianer fra der byggeren la delen) og legges på av applyParts.
import * as THREE from 'three';

const _b = new THREE.Box3(), _c = new THREE.Vector3();
// lag en del: bygg(gruppe) legger maskene med vanlige koordinater i møbelet; så flyttes origo til midt i delen (x, z)
function part(g, name, build) {
  const p = new THREE.Group(); p.userData.part = name; g.add(p); build(p);
  p.updateMatrixWorld(true); _b.makeEmpty(); p.children.forEach(m => _b.expandByObject(m)); _b.getCenter(_c);
  p.children.forEach(m => { m.position.x -= _c.x; m.position.z -= _c.z; });
  p.position.set(_c.x, 0, _c.z); p.userData.home = [_c.x, 0, _c.z, 0]; return p;
}
const partsOf = g => { const out = []; g.traverse(o => { if (o.userData.part) out.push(o); }); return out; };
// legg på flyttene fra opts.parts (kalles etter byggingen i items.js)
function applyParts(g, o) {
  const saved = (o && o.parts) || {};
  partsOf(g).forEach(p => { const h = p.userData.home, d = saved[p.userData.part] || [0, 0, 0, 0]; p.position.set(h[0] + d[0], h[1] + d[1], h[2] + d[2]); p.rotation.y = h[3] + d[3]; });
}
// flyttet til en del, slik det lagres
const partOffset = p => { const h = p.userData.home, r = v => Math.round(v * 1000) / 1000; return [r(p.position.x - h[0]), r(p.position.y - h[1]), r(p.position.z - h[2]), r(p.rotation.y - h[3])]; };

export { part, partsOf, applyParts, partOffset };
