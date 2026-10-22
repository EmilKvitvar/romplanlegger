// Ekte speil: et Reflector-plan (three) foran speilflatene i bad og gang (userData.mirrors, se furniture-rooms.js).
// Hvert speil koster en ekstra tegning av rommet per bilde, så det skjer bare med grafikk «Pen» (ikke i 2D-planen og ikke
// med Rask), og for høyst to speil om gangen: de nærmeste som er i bildet, vender mot kameraet og er innen 4 m.
// Speilbildet tegnes i halv oppløsning, uten GTAO og uten måltall og andre overlegg, én gang per bilde fra renderFrame
// (graphics.js) før selve bildet. Andre speil har den lyse glansen i M.mirror.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { items } from './items.js';
import { camera, renderer, stageScene } from './scene.js';

const MAX = 2, REACH = 4, RES = 0.5;
const pool = [];
const plane = new THREE.PlaneGeometry(1, 1);
const _c = new THREE.Vector3(), _n = new THREE.Vector3(), _to = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
const _sz = new THREE.Vector2(), _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _box = new THREE.Box3();
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

function reflector() {
  const r = new Reflector(plane, { multisample: 0, color: 0x777b7c, clipBias: 0.003 });
  r.matrixAutoUpdate = false; r.matrixWorldAutoUpdate = false; r.visible = false;
  // tegnes bare når mirrorFrame ber om det, ikke hver gang scenen tegnes (GTAO tegner den også)
  r.userData.reflect = r.onBeforeRender; r.onBeforeRender = () => {};
  stageScene.add(r); pool.push(r);
  return r;
}

// speilflatene som er i bildet og nær nok, nærmeste først
function candidates() {
  const cam = camera.position, out = [];
  _fr.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  items.forEach(g => {
    const inner = g.userData.mir && g.userData.mir.children[0], list = inner && inner.userData.mirrors;
    if (!list || !shown(inner)) return;
    list.forEach(a => {
      _c.set(a.x - 0.002, (a.y0 + a.y1) / 2, (a.z0 + a.z1) / 2); inner.localToWorld(_c);
      _n.set(-1, 0, 0).transformDirection(inner.matrixWorld);
      const d = _c.distanceTo(cam);
      if (d > REACH || _to.subVectors(cam, _c).dot(_n) <= 0) return; // for langt unna, eller du står bak speilet
      _box.makeEmpty();
      [[a.y0, a.z0], [a.y0, a.z1], [a.y1, a.z0], [a.y1, a.z1]].forEach(([y, z]) => _box.expandByPoint(inner.localToWorld(_to.set(a.x, y, z))));
      if (!_fr.intersectsBox(_box)) return;
      out.push({ d, c: _c.clone(), n: _n.clone(), w: a.z1 - a.z0, h: a.y1 - a.y0 });
    });
  });
  return out.sort((p, q) => p.d - q.d).slice(0, MAX);
}

function mirrorFrame() {
  stageScene.updateMatrixWorld(); camera.updateMatrixWorld();
  const list = candidates();
  if (!list.length) { mirrorsOff(); return; }
  renderer.getDrawingBufferSize(_sz);
  const w = Math.max(64, Math.round(_sz.x * RES)), h = Math.max(64, Math.round(_sz.y * RES));
  // måltall, mållinjer og andre overlegg skal ikke vises i speilet
  const hid = [];
  stageScene.traverseVisible(o => { if (o.isSprite || (o.material && o.material.depthTest === false)) hid.push(o); });
  pool.forEach(r => { r.visible = false; });
  list.forEach((m, i) => {
    const r = pool[i] || reflector(), rt = r.getRenderTarget();
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    // planet står loddrett med forsiden (+z) langs speilets normal, uten speilingen i scenen (scale.z = −1)
    _x.crossVectors(_y, m.n).normalize();
    r.matrixWorld.makeBasis(_x.multiplyScalar(m.w), _to.copy(_y).multiplyScalar(m.h), m.n).setPosition(m.c);
    r.visible = true;
  });
  hid.forEach(o => { o.visible = false; });
  list.forEach((m, i) => pool[i].userData.reflect(renderer, stageScene, camera));
  hid.forEach(o => { o.visible = true; });
}
function mirrorsOff() { pool.forEach(r => { r.visible = false; }); }

export { mirrorFrame, mirrorsOff };
