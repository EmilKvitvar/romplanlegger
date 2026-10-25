// «Rediger deler» (Emil 2026-10-25): for møbler med løse deler (parts.js), som putene og madrassene i Teddy-sofaen.
// Knappen i møbelkortet slår redigeringen på; da kan du dra en del bortover (den følger gulvplanet i den høyden du tok tak),
// og når du slipper, faller den ned på det som er under (en annen del eller gulvet) eller legger seg oppå. R eller
// Mellomrom snur delen du sist tok i 90°. Esc, «Ferdig» eller et annet valg avslutter. Alt lagres i opts.parts.
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import { ray, sel, setNdc } from '../editor.js';
import { commit } from '../history.js';
import { partOffset, partsOf } from '../parts.js';
import { changed } from '../readout.js';
import { controls, renderer } from '../scene.js';
import { toastEl } from '../toast.js';

const $ = id => document.getElementById(id);
const editorEl = $('editor'), cv = renderer.domElement, btn = $('partsBtn');
let editing = null, last = null, drag = null;
const plane = new THREE.Plane(), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _b = new THREE.Box3(), _down = new THREE.Vector3(0, -1, 0), _ray = new THREE.Raycaster();

function show(text) { toastEl.textContent = text; toastEl.hidden = false; }
function enter() { if (!sel || sel.userData.locked) return; editing = sel; last = null; editorEl.classList.add('parts-edit'); btn.textContent = tr('parts.done'); btn.setAttribute('aria-pressed', 'true'); show(tr('parts.hint')); }
function exit() { if (!editing) return; editing = null; drag = null; controls.enabled = true; editorEl.classList.remove('parts-edit'); btn.textContent = tr('parts.edit'); btn.setAttribute('aria-pressed', 'false'); toastEl.hidden = true; }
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
  const h = drag.p.userData.home, dx = _v.x - h[0], dz = _v.z - h[2], d = Math.hypot(dx, dz), k = d > 2.2 ? 2.2 / d : 1; // høyst 2,2 m fra der delen hørte til
  drag.p.position.x = h[0] + dx * k; drag.p.position.z = h[2] + dz * k;
}, true);
const end = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const p = drag.p; drag = null; controls.enabled = true; settle(p); save(p);
};
window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
window.addEventListener('keydown', e => {
  if (!editing) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); exit(); return; }
  if ((e.key === 'r' || e.key === 'R' || e.code === 'Space') && last) { e.preventDefault(); e.stopImmediatePropagation(); last.rotation.y += Math.PI / 2; settle(last); save(last); }
}, true);

// hver frame (main.js): knappen vises for møbler med deler; redigeringen slutter når et annet møbel blir valgt
function partsFrame() {
  const has = !!sel && !sel.userData.locked && partsOf(sel).length > 0;
  btn.hidden = !has;
  if (editing && sel !== editing) exit();
}

export { partsFrame };
