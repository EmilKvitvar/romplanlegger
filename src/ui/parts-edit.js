// «Rediger deler» (Emil 2026-10-25): for møbler med løse deler (parts.js), som putene og madrassene i Teddy-sofaen.
// Mens du redigerer, låses kameraet rundt møbelet (det glir dit, og du kan bare snu og zoome litt rundt det), og delene
// holdes inne i en ramme rundt møbelet (partsBox i TYPES, tegnet på gulvet), så ingenting havner utenfor.
// Knappen i møbelkortet slår redigeringen på; da kan du dra en del bortover (den følger gulvplanet i den høyden du tok tak),
// og når du slipper, faller den ned på det som er under (en annen del eller gulvet) eller legger seg oppå. R eller
// Mellomrom snur delen du sist tok i 90°. Esc, «Ferdig» eller et annet valg avslutter. Alt lagres i opts.parts.
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import { ray, sel, setNdc } from '../editor.js';
import { commit } from '../history.js';
import { TYPES } from '../catalog.js';
import { partOffset, partsOf } from '../parts.js';
import { changed } from '../readout.js';
import { camera, controls, renderer, scene } from '../scene.js';
import { toastEl } from '../toast.js';

const $ = id => document.getElementById(id);
const editorEl = $('editor'), cv = renderer.domElement, btn = $('partsBtn');
let editing = null, last = null, drag = null;
const plane = new THREE.Plane(), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _b = new THREE.Box3(), _down = new THREE.Vector3(0, -1, 0), _ray = new THREE.Raycaster();

function show(text) { toastEl.textContent = text; toastEl.hidden = false; }
/* ---------- rammen delene må holde seg inne i (lokalt i møbelet, samme koordinater som byggeren) ---------- */
let box = null, frame = null; // box: {x0, x1, z0, z1}; frame: streken på gulvet
const HOT = new THREE.MeshBasicMaterial({ color: 0xc2410c, depthTest: false, toneMapped: false, side: THREE.DoubleSide }); // begge sider: scenen er speilet
function partsBox(g) {
  const T = TYPES[g.userData.type] || {}; if (T.partsBox) return T.partsBox;
  const b = new THREE.Box3(); partsOf(g).forEach(p => { p.updateMatrixWorld(true); b.union(localBox(p)); }); // ellers: delene + 30 cm
  return { x0: b.min.x - 0.3, x1: b.max.x + 0.3, z0: b.min.z - 0.3, z1: b.max.z + 0.3 };
}
const _m = new THREE.Matrix4(), _lb = new THREE.Box3(), _q = new THREE.Vector3();
function localBox(p) { // delens ramme i møbelets egne koordinater (forelderen til delen)
  p.updateMatrixWorld(true); _m.copy(p.parent.matrixWorld).invert(); _lb.makeEmpty();
  p.traverse(o => { if (!o.isMesh) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
    for (let i = 0; i < 8; i++) { _q.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(_m); _lb.expandByPoint(_q); } });
  return _lb.clone();
}
function keepInside(p) { // skyv delen inn igjen hvis den stikker ut av rammen
  const b = localBox(p);
  if (b.min.x < box.x0) p.position.x += box.x0 - b.min.x; else if (b.max.x > box.x1) p.position.x -= b.max.x - box.x1;
  if (b.min.z < box.z0) p.position.z += box.z0 - b.min.z; else if (b.max.z > box.z1) p.position.z -= b.max.z - box.z1;
}
function drawFrame(parent) { // et 5 cm bredt bånd på gulvet rundt rammen
  frame = new THREE.Group(); frame.userData.dim = true; parent.add(frame);
  const w = 0.05, y = 0.008, seg = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), HOT); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.renderOrder = 5; m.userData.dim = true; frame.add(m); };
  seg(box.x0, box.x1, box.z0 - w, box.z0); seg(box.x0, box.x1, box.z1, box.z1 + w); seg(box.x0 - w, box.x0, box.z0 - w, box.z1 + w); seg(box.x1, box.x1 + w, box.z0 - w, box.z1 + w);
  parent.updateMatrixWorld(true); scene.attach(frame); // ut av møbelet, ellers farger fargevalget om rammen også
}

/* ---------- kameraet: glir til møbelet og holder seg rundt det ---------- */
let saved = null, glide = null;
function lockCamera(g) {
  saved = { pan: controls.enablePan, min: controls.minDistance, max: controls.maxDistance };
  const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()), size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  const dir = camera.position.clone().sub(controls.target).setY(0).normalize(), r = Math.max(3.2, size.length() * 1.7); // hele rammen i bildet
  const to = c.clone().addScaledVector(dir, r * 0.75); to.y = c.y + r * 0.65;
  glide = { t0: performance.now(), fromP: camera.position.clone(), fromT: controls.target.clone(), toP: to, toT: c };
  controls.enablePan = false; controls.minDistance = 1.2; controls.maxDistance = Math.max(5, r * 1.5);
}
function unlockCamera() { if (!saved) return; controls.enablePan = saved.pan; controls.minDistance = saved.min; controls.maxDistance = saved.max; saved = null; glide = null; }
function glideFrame() {
  if (!glide) return;
  const k = Math.min(1, (performance.now() - glide.t0) / 450), e = 1 - Math.pow(1 - k, 3);
  camera.position.lerpVectors(glide.fromP, glide.toP, e); controls.target.lerpVectors(glide.fromT, glide.toT, e); controls.update();
  if (k >= 1) glide = null;
}

function enter() {
  if (!sel || sel.userData.locked) return; editing = sel; last = null;
  const inner = partsOf(sel)[0].parent; box = partsBox(sel); drawFrame(inner); lockCamera(sel);
  editorEl.classList.add('parts-edit'); btn.textContent = tr('parts.done'); btn.setAttribute('aria-pressed', 'true'); show(tr('parts.hint'));
}
function exit() {
  if (!editing) return; editing = null; drag = null; controls.enabled = true; unlockCamera();
  if (frame) { frame.parent && frame.parent.remove(frame); frame.traverse(o => o.geometry && o.geometry.dispose()); frame = null; }
  editorEl.classList.remove('parts-edit'); btn.textContent = tr('parts.edit'); btn.setAttribute('aria-pressed', 'false'); toastEl.hidden = true;
}
btn.textContent = tr('parts.edit');
btn.onclick = () => (editing ? exit() : enter());

// la delen falle ned på det som er under (andre deler i møbelet), eller ned på gulvet under møbelet
function settle(p) {
  editing.updateMatrixWorld(true); _b.setFromObject(p);
  const others = []; editing.traverse(o => { if (o.isMesh && !o.isSprite && !o.userData.dim) { let q = o; while (q && q !== p) q = q.parent; if (!q) others.push(o); } });
  let top = editing.position.y;
  for (const fx of [0.2, 0.5, 0.8]) for (const fz of [0.2, 0.5, 0.8]) {
    _v.set(_b.min.x + (_b.max.x - _b.min.x) * fx, _b.max.y + 3, _b.min.z + (_b.max.z - _b.min.z) * fz);
    _ray.set(_v, _down); const h = _ray.intersectObjects(others, false)[0]; if (h) top = Math.max(top, h.point.y);
  }
  p.position.y += top - _b.min.y;
}
function save(p) {
  const o = Object.assign({}, editing.userData.opts), parts = Object.assign({}, o.parts);
  parts[p.userData.part] = partOffset(p); o.parts = parts; editing.userData.opts = o;
  changed(); commit();
}
const partOf = o => { while (o && !o.userData.part) o = o.parent; return o; };

window.addEventListener('pointerdown', e => {
  if (!editing || e.target !== cv || e.button !== 0) return;
  setNdc(e); const hit = ray.intersectObjects(partsOf(editing), true).find(h => !h.object.isSprite);
  if (!hit) return; // utenfor delene: kameraet eller et annet valg som vanlig
  e.stopImmediatePropagation(); e.preventDefault();
  const p = partOf(hit.object); last = p; controls.enabled = false;
  plane.set(new THREE.Vector3(0, 1, 0), -hit.point.y);
  p.getWorldPosition(_p); drag = { p, id: e.pointerId, off: _p.clone().sub(hit.point) };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
}, true);
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  setNdc(e); if (!ray.ray.intersectPlane(plane, _p)) return;
  _v.copy(_p).add(drag.off); drag.p.parent.worldToLocal(_v);
  drag.p.position.x = _v.x; drag.p.position.z = _v.z; keepInside(drag.p); // inne i rammen
}, true);
const end = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const p = drag.p; drag = null; controls.enabled = true; settle(p); save(p);
};
window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
window.addEventListener('keydown', e => {
  if (!editing) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); exit(); return; }
  if ((e.key === 'r' || e.key === 'R' || e.code === 'Space') && last) { e.preventDefault(); e.stopImmediatePropagation(); last.rotation.y += Math.PI / 2; keepInside(last); settle(last); save(last); }
}, true);

// hver frame (main.js): knappen vises for møbler med deler; redigeringen slutter når et annet møbel blir valgt
function partsFrame() {
  glideFrame();
  const has = !!sel && !sel.userData.locked && partsOf(sel).length > 0;
  btn.hidden = !has;
  if (editing && sel !== editing) exit();
}

export { partsFrame };
