// Gåmodus: gå rundt i rommet i øyehøyde. Mus (låst peker) eller dra for å se, WASD/piler for å gå,
// Q/E eller ← → på pad-en for å snu, Shift for å løpe. Vegger stopper deg; dører og åpninger kan du gå gjennom.
// Startes med «Walk»-vinkelen og avsluttes når du velger en annen vinkel eller slår på Select/Build.
import { held, onGoTo, views } from './camera.js';
import { moveAgainstWalls, startBody } from './collide.js';
import { setBuildMode, setMoveMode } from './editor.js';
import { t as tr } from './i18n.js';
import { P } from './project.js';
import { largestFloor, setWallsUp } from './room.js';
import { camera, controls, renderer } from './scene.js';
import { toast } from './toast.js';

const EYE = 1.6, BODY = 0.2, WALK = 1.4, RUN = 2.6, TURN = 1.8, LOOK = 0.0022, TOUCH_LOOK = 0.005;
const editorEl = document.getElementById('editor'), hintEl = document.getElementById('walkHint'), cv = renderer.domElement;
const coarse = window.matchMedia('(pointer: coarse)').matches;
let on = false, yaw = 0, pitch = 0, body = null, run = false, drag = null;

const locked = () => document.pointerLockElement === cv;
function hint() {
  if (!on) { hintEl.hidden = true; return; }
  hintEl.textContent = tr(coarse ? 'walk.touch' : locked() ? 'walk.locked' : 'walk.click');
  hintEl.hidden = false;
  editorEl.classList.toggle('locked', locked());
}
function apply() { camera.rotation.set(pitch, yaw, 0, 'YXZ'); }

// hvor du starter: der kameraet er, hvis det står lavt inne i et rom; ellers ved kanten av det største rommet og ser over det
function startPos() {
  const cx = camera.position.x, cz = -camera.position.z;
  if (camera.position.y < 2.4 && P.floors.some(f => cx > f.x0 + 0.3 && cx < f.x1 - 0.3 && cz > f.z0 + 0.3 && cz < f.z1 - 0.3)) {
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
  on = true; pitch = -0.08;
  setMoveMode(false); setBuildMode(false);
  controls.enabled = false; setWallsUp(true);
  body = startBody(s[0], s[1], BODY);
  camera.position.set(s[0], EYE, -s[1]); apply();
  editorEl.classList.add('fp');
  views.forEach(v => v.btn.setAttribute('aria-pressed', v.id === 'inne' ? 'true' : 'false'));
  hint();
}
function exit() {
  if (!on) return;
  on = false; drag = null;
  if (locked()) document.exitPointerLock();
  // orbit-kameraet fortsetter der du står, og ser samme vei
  const fx = -Math.sin(yaw) * Math.cos(pitch), fy = Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
  controls.target.set(camera.position.x + fx * 1.5, camera.position.y + fy * 1.5, camera.position.z + fz * 1.5);
  controls.enabled = true; controls.update(); setWallsUp(false);
  editorEl.classList.remove('fp', 'locked');
  hint();
}
// «Walk»-vinkelen starter gåmodus; alle andre vinkler avslutter den
onGoTo(v => { if (v.id === 'inne') { enter(); return true; } exit(); return false; });
document.addEventListener('settle:mode', () => {
  if (on && (document.getElementById('moveToggle').checked || document.getElementById('buildToggle').checked)) exit();
});

// én bildeoppdatering: snu, gå og se; returnerer true når gåmodus styrer kameraet
function walkFrame(dt) {
  if (!on) return false;
  yaw += ((held.tl ? 1 : 0) - (held.tr ? 1 : 0)) * TURN * dt;
  const f = (held.fwd ? 1 : 0) - (held.back ? 1 : 0), s = (held.sr ? 1 : 0) - (held.sl ? 1 : 0);
  if (f || s) {
    const sp = (run ? RUN : WALK) * dt / (f && s ? Math.SQRT2 : 1);
    const wx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, wz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;
    const cx = camera.position.x, cz = -camera.position.z;
    const [nx, nz] = moveAgainstWalls(body, cx, cz, cx + wx, cz - wz, false); // planen har z speilet
    camera.position.set(nx, EYE, -nz);
  }
  apply();
  return true;
}

/* ---------- se rundt: låst musepeker på PC, ellers dra (mus uten låsing og berøring) ---------- */
cv.addEventListener('pointerdown', e => {
  if (!on) return;
  if (e.pointerType === 'mouse' && !coarse && cv.requestPointerLock && !locked()) { cv.requestPointerLock(); return; }
  if (locked()) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
window.addEventListener('pointermove', e => {
  if (!on || !drag || e.pointerId !== drag.id) return;
  yaw -= (e.clientX - drag.x) * TOUCH_LOOK; pitch = Math.max(-1.35, Math.min(1.35, pitch - (e.clientY - drag.y) * TOUCH_LOOK));
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
document.addEventListener('mousemove', e => {
  if (!on || !locked()) return;
  yaw -= e.movementX * LOOK; pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * LOOK));
});
document.addEventListener('pointerlockchange', hint);
window.addEventListener('keydown', e => { if (e.key === 'Shift') run = true; });
window.addEventListener('keyup', e => { if (e.key === 'Shift') run = false; });
window.addEventListener('blur', () => { run = false; });

const isWalking = () => on;
export { walkFrame, isWalking, enter as enterWalk, exit as exitWalk };
