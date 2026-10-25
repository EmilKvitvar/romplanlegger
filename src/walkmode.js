// Gåmodus: gå rundt i rommet i øyehøyde. Mus (låst peker) eller dra for å se, WASD/piler for å gå,
// Q/E eller ← → på pad-en for å snu, Shift for å løpe. Vegger og møbler stopper deg; dører og åpninger kan du gå gjennom.
// Se på en sofa, stol, puff eller seng og trykk Mellomrom (eller trykk på den på telefon) for å sette deg. Se på en dør og trykk
// Mellomrom (eller trykk på den) for å åpne eller lukke den; lukkede dører stopper deg. Alle dører lukkes når du går ut av gåmodus.
// Startes med «Walk»-vinkelen og avsluttes når du velger en annen vinkel eller slår på Select/Build.
import * as THREE from 'three';
import { held, onGoTo, views } from './camera.js';
import { TYPES } from './catalog.js';
import { moveAgainstWalls, startBody } from './collide.js';
import { setBuildMode, setMoveMode } from './editor.js';
import { inFloor } from './floorshape.js';
import { t as tr } from './i18n.js';
import { items } from './items.js';
import { contentBox } from './meshes.js';
import { P } from './project.js';
import { seatAndScreen } from './readout.js';
import { closeDoors, doorFrame, doorHinges, isDoorOpen, largestFloor, pickOpens, setCeilingOn, setWallsUp, toggleDoor } from './room.js';
import { camera, controls, renderer } from './scene.js';
import { toast } from './toast.js';

const EYE = 1.6, BODY = 0.2, WALK = 1.4, RUN = 2.6, TURN = 1.8, LOOK = 0.0022, TOUCH_LOOK = 0.005, REACH = 3.2;
const editorEl = document.getElementById('editor'), hintEl = document.getElementById('walkHint'), cv = renderer.domElement;
const coarse = window.matchMedia('(pointer: coarse)').matches;
let on = false, yaw = 0, pitch = 0, body = null, run = false, drag = null, seated = null, aimSeat = null, aimDoor = null;

const locked = () => document.pointerLockElement === cv;
function hint() {
  if (!on) { hintEl.hidden = true; return; }
  hintEl.textContent = seated ? tr(coarse ? 'walk.standTouch' : 'walk.stand')
    : aimSeat && !coarse ? tr('walk.sit', { name: aimSeat.g.userData.name })
    : aimDoor && !coarse ? (isDoorOpen(aimDoor) ? tr('walk.doorClose') : tr('walk.doorOpen'))
    : tr(coarse ? 'walk.touch' : locked() ? 'walk.locked' : 'walk.click');
  hintEl.hidden = false;
  editorEl.classList.toggle('locked', locked());
}
function apply() { camera.rotation.set(pitch, yaw, 0, 'YXZ'); }

/* ---------- møblene som hindringer: rektangel rundt møbelet slik det står (følger rotasjonen) ----------
   Tepper (lavere enn 6 cm) går du over, og ting som henger over hodet (bunn over 1,75 m) går du under. */
const _bx = new THREE.Box3();
function furnitureObstacles() {
  const out = [];
  items.forEach(g => {
    const r0 = g.rotation.y; g.rotation.y = 0;
    contentBox(g, _bx); g.rotation.y = r0; g.updateMatrixWorld(true);
    if (_bx.max.y < 0.06 || _bx.min.y > 1.75) return;
    const hx = (_bx.max.x - _bx.min.x) / 2, hz = (_bx.max.z - _bx.min.z) / 2, cx = g.position.x, cz = g.position.z;
    const c = Math.cos(r0), s = Math.sin(r0);
    if (Math.abs(s) < 1e-3 || Math.abs(c) < 1e-3) { // står rett: vanlig rektangel (da glir du fint langs det)
      const ex = Math.abs(c) > 0.5 ? hx : hz, ez = Math.abs(c) > 0.5 ? hz : hx;
      out.push({ x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez });
    } else out.push({ obb: true, cx, cz, ux: c, uz: -s, hl: hx, hw: hz }); // står på skrå
  });
  return out;
}

/* ---------- sitte: sofaer, stoler, lenestoler, puffer og senger ---------- */
function isSeat(g) {
  const t = g.userData.type, T = TYPES[t] || {}, k = g.userData.opts && g.userData.opts.k;
  return !!(g.userData.sofa || T.group === 'chairs' || T.group === 'beds' || T.group === 'hanami' || /^(chaise250|dining|dining6|dining4r)$/.test(t)
    || (t === 'custom' && ['chair', 'armchair', 'sofa', 'bed'].includes(k)));
}
const ray = new THREE.Raycaster(), _v2 = new THREE.Vector2();
// møbelet og punktet du ser på (midt i bildet) eller trykker på, innen rekkevidde
function seatAt(ndcX, ndcY) {
  _v2.set(ndcX, ndcY); ray.setFromCamera(_v2, camera); ray.far = REACH;
  const hit = ray.intersectObjects(items, true).find(h => !h.object.isSprite && h.object.visible);
  if (!hit) return null;
  let g = hit.object; while (g && !g.userData.movable) g = g.parent;
  return g && isSeat(g) ? { g, point: hit.point } : null;
}
// døra du ser på eller trykker på, innen rekkevidde (bladet, håndtaket eller karmen)
function doorAt(ndcX, ndcY) {
  _v2.set(ndcX, ndcY); ray.setFromCamera(_v2, camera); ray.far = REACH;
  const hit = ray.intersectObjects(pickOpens, false).find(h => h.object.visible && doorHinges.has(h.object.userData.openId));
  return hit ? hit.object.userData.openId : null;
}
// gå gjennom åpninger og åpne dører; lukkede dører stopper deg
const passOpen = o => o.type === 'open' || o.type === 'glassdoor' || (o.type === 'door' && isDoorOpen(o.id));
const _l = new THREE.Vector3();
function useDoor(id) {
  const h = doorHinges.get(id); if (!h) return;
  _l.copy(camera.position); h.worldToLocal(_l); // svinger vekk fra deg: står du på +z-siden av døra, svinger den mot −z
  toggleDoor(id, _l.z > 0 ? 1 : -1);
  const x = camera.position.x, z = -camera.position.z; body = startBody(x, z, BODY, furnitureObstacles(), passOpen);
  hint();
}
const _down = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3();
function sit(target) {
  const { g, point } = target;
  // se samme vei som møbelet: sofaer og stoler har fronten mot −x (lokalt)
  const r = g.rotation.y, fx = -Math.cos(r), fz = Math.sin(r); // retning i planen
  // sett deg et stykke inn fra forkanten, ut for stedet du siktet på (siktet du på ryggen, havner du likevel på setet)
  const r0 = g.rotation.y; g.rotation.y = 0; contentBox(g, _bx); g.rotation.y = r0; g.updateMatrixWorld(true);
  const front = g.position.x - _bx.min.x, px = point.x, pz = -point.z; // avstanden fra midten til forkanten
  const d = (px - g.position.x) * fx + (pz - g.position.z) * fz, want = Math.max(0, front - 0.42);
  const sx = px + fx * (want - d), sz = pz + fz * (want - d);
  // setehøyden rett under deg
  _o.set(sx, 2.5, -sz); ray.set(_o, _down); ray.far = 3;
  const hit = ray.intersectObject(g, true).find(h => !h.object.isSprite && h.object.visible);
  const y = hit && hit.point.y > 0.2 && hit.point.y < 0.9 ? hit.point.y + 0.65 : 1.1; // hodehøyde over setet
  seated = { g, front };
  yaw = Math.atan2(-fx, fz); pitch = -0.05;
  camera.position.set(sx, y, -sz);
  hint();
}
function stand() {
  if (!seated) return;
  const { g, front } = seated; seated = null;
  // reis deg og ta et skritt ut, så du står helt fri av forkanten (ellers ville møbelet ikke stoppe deg etterpå)
  const r = g.rotation.y, fx = -Math.cos(r), fz = Math.sin(r), cx = camera.position.x, cz = -camera.position.z;
  const step = front + BODY + 0.05 - ((cx - g.position.x) * fx + (cz - g.position.z) * fz);
  const x = cx + fx * step, z = cz + fz * step;
  body = startBody(x, z, BODY, furnitureObstacles(), passOpen);
  camera.position.set(x, EYE, -z);
  hint();
}

// hvor du starter: der kameraet er, hvis det står lavt inne i et rom; ellers ved kanten av det største rommet og ser over det
function startPos() {
  const cx = camera.position.x, cz = -camera.position.z;
  if (camera.position.y < 2.4 && P.floors.some(f => inFloor(f, cx, cz, 0.3))) {
    const fx = controls.target.x - camera.position.x, fz = controls.target.z - camera.position.z;
    yaw = Math.atan2(-fx, -fz); return [cx, cz];
  }
  const f = largestFloor(); if (!f) return null;
  const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2;
  if (f.x1 - f.x0 >= f.z1 - f.z0) { yaw = Math.PI / 2; return [f.x1 - 0.6, mz]; } // ser mot −x
  yaw = 0; return [mx, f.z0 + 0.6];                                                 // ser mot +z i planen
}

function enter() {
  if (on) return;
  const s = startPos();
  if (!s) { toast(tr('toast.drawRoomFirst')); return; }
  on = true; pitch = -0.08; seated = null; aimSeat = null; aimDoor = null; closeDoors();
  setMoveMode(false); setBuildMode(false);
  controls.enabled = false; setWallsUp(true); setCeilingOn(true);
  body = startBody(s[0], s[1], BODY, furnitureObstacles(), passOpen);
  camera.position.set(s[0], EYE, -s[1]); apply();
  editorEl.classList.add('fp');
  views.forEach(v => v.btn.setAttribute('aria-pressed', v.id === 'inne' ? 'true' : 'false'));
  hint();
}
function exit() {
  if (!on) return;
  on = false; drag = null; seated = null; aimSeat = null; aimDoor = null; closeDoors();
  if (locked()) document.exitPointerLock();
  // orbit-kameraet fortsetter der du står, og ser samme vei
  const fx = -Math.sin(yaw) * Math.cos(pitch), fy = Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
  controls.target.set(camera.position.x + fx * 1.5, camera.position.y + fy * 1.5, camera.position.z + fz * 1.5);
  controls.enabled = true; controls.update(); setWallsUp(false); setCeilingOn(false);
  editorEl.classList.remove('fp', 'locked');
  hint();
}
// gåmodus, sittende i sofaen som ser mot TV-en («View from the sofa» på forsiden); uten sofa: bare gåmodus
function walkFromSofa() {
  enter(); if (!on) return;
  const { best, scr } = seatAndScreen(); if (!best) return;
  const sofas = items.filter(o => o.userData.sofa), d = o => Math.hypot(o.position.x - best.x, o.position.z - best.z);
  const g = sofas.sort((p, q) => d(p) - d(q))[0]; if (!g) return;
  sit({ g, point: { x: best.x, y: 0.45, z: -best.z } });
  if (scr) yaw = Math.atan2(-(scr.x - camera.position.x), scr.z + camera.position.z); // se mot TV-en
  apply();
}
document.addEventListener('settle:sofa', walkFromSofa);
// «Walk»-vinkelen starter gåmodus; alle andre vinkler avslutter den
onGoTo(v => { if (v.id === 'inne') { enter(); return true; } exit(); return false; });
document.addEventListener('settle:mode', () => {
  if (on && (document.getElementById('moveToggle').checked || document.getElementById('buildToggle').checked)) exit();
});

// én bildeoppdatering: snu, gå og se; returnerer true når gåmodus styrer kameraet
let aimT = 0, aimDoorKey = null;
function walkFrame(dt) {
  if (!on) return false;
  yaw += ((held.tl ? 1 : 0) - (held.tr ? 1 : 0)) * TURN * dt;
  const f = (held.fwd ? 1 : 0) - (held.back ? 1 : 0), s = (held.sr ? 1 : 0) - (held.sl ? 1 : 0);
  if ((f || s) && seated) stand(); // å begynne å gå får deg opp
  if (f || s) {
    const sp = (run ? RUN : WALK) * dt / (f && s ? Math.SQRT2 : 1);
    const wx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, wz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;
    const cx = camera.position.x, cz = -camera.position.z;
    const [nx, nz] = moveAgainstWalls(body, cx, cz, cx + wx, cz - wz, false); // planen har z speilet
    camera.position.set(nx, EYE, -nz);
  }
  apply(); doorFrame(dt);
  // hva ser du på? (sjekkes noen ganger i sekundet, for hinten «Mellomrom for å sette deg / åpne døra»)
  aimT += dt;
  if (aimT > 0.15 && !coarse) {
    aimT = 0; camera.updateMatrixWorld();
    const a = seated ? null : seatAt(0, 0), d = seated || a ? null : doorAt(0, 0), dk = d && d + isDoorOpen(d);
    if (!!a !== !!aimSeat || (a && aimSeat && a.g !== aimSeat.g) || dk !== aimDoorKey) { aimSeat = a; aimDoor = d; aimDoorKey = dk; hint(); } else { aimSeat = a; aimDoor = d; }
  }
  return true;
}

/* ---------- se rundt: låst musepeker på PC, ellers dra (mus uten låsing og berøring) ---------- */
cv.addEventListener('pointerdown', e => {
  if (!on) return;
  if (e.pointerType === 'mouse' && !coarse && cv.requestPointerLock && !locked()) { // rå musebevegelse (uten akselerasjon) der det finnes
    try { const p = cv.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => cv.requestPointerLock()); } catch (_) { cv.requestPointerLock(); }
    return;
  }
  if (locked()) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
window.addEventListener('pointermove', e => {
  if (!on || !drag || e.pointerId !== drag.id) return;
  yaw -= (e.clientX - drag.x) * TOUCH_LOOK; pitch = Math.max(-1.35, Math.min(1.35, pitch - (e.clientY - drag.y) * TOUCH_LOOK));
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  // et trykk uten å dra (telefon): sett deg i møbelet du trykket på, eller reis deg
  if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) {
    if (seated) { stand(); return; }
    const rc = cv.getBoundingClientRect(); camera.updateMatrixWorld();
    const nx = ((e.clientX - rc.left) / rc.width) * 2 - 1, ny = -((e.clientY - rc.top) / rc.height) * 2 + 1, t = seatAt(nx, ny);
    if (t) sit(t); else { const d = doorAt(nx, ny); if (d) useDoor(d); }
  }
};
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
document.addEventListener('mousemove', e => {
  if (!on || !locked()) return;
  // Chrome sender av og til et kjempehopp (hundrevis av piksler) med låst peker, så bildet rykker fram og tilbake: hopp over dem
  if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
  yaw -= e.movementX * LOOK; pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * LOOK));
});
document.addEventListener('pointerlockchange', hint);
window.addEventListener('keydown', e => {
  if (e.key === 'Shift') run = true;
  if (on && e.code === 'Space' && !e.repeat) { // Mellomrom: sett deg i det du ser på, eller reis deg
    e.preventDefault();
    if (seated) stand(); else { camera.updateMatrixWorld(); const t = seatAt(0, 0); if (t) sit(t); else { const d = doorAt(0, 0); if (d) useDoor(d); } }
  }
});
window.addEventListener('keyup', e => { if (e.key === 'Shift') run = false; });
window.addEventListener('blur', () => { run = false; });

const isWalking = () => on;
export { walkFrame, isWalking, enter as enterWalk, exit as exitWalk };
