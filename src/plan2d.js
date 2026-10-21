// 2D-plan («2D plan»-vinkelen, id 'oven'): rommet sett rett ovenfra som en plantegning, og du bygger med de vanlige verktøyene.
// Kameraet står langt unna med svært smal synsvinkel, så bildet blir praktisk talt uten perspektiv (byggeverktøyene finner
// punkter på gulvet med en stråle fra kameraet, så de virker uendret). Veggene vises som lave, svarte stubber med dørbuer,
// vinduer som doble linjer, hvitt gulv, mål på alle vegger og kvadratmeter i hvert rom. Ingen skygger eller GTAO i 2D.
import * as THREE from 'three';
import { onGoTo, setFreeGuard, views } from './camera.js';
import { buildMode } from './editor.js';
import { refreshGraphics, setPlanRender } from './graphics.js';
import { num } from './i18n.js';
import { floorArea, floorCentre } from './floorshape.js';
import { FLOORMATS } from './materials.js';
import { label } from './meshes.js';
import { dimToggle } from './items.js';
import { P, T_WALL } from './project.js';
import { bounds, labelGroup, roomGroup, setPlanWalls } from './room.js';
import { camera, controls, resize, scene, stageScene, sun } from './scene.js';

const FOV = 3, editorEl = document.getElementById('editor');
// flate farger uten lys og tonemapping, som på en tegning
const flat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), toneMapped: false });
const WALL = flat(0x1f1b19), FLOOR = flat(0xffffff), OUTDOOR = flat(0xebe7df), GLASS = flat(0xffffff), LINE = flat(0x1f1b19);
const LABEL = 2.2; // etikettene (veggmål) er laget for 3D; i 2D trengs de større
const BG = new THREE.Color(0xf1ede6);
let on = false, saved = null;
const group = new THREE.Group(); group.visible = false; scene.add(group);
const areas = new THREE.Group(); group.add(areas); // kvadratmeterne (følger Measure-knappen)
const isPlan = () => on;

/* ---------- vinduer som doble linjer, og kvadratmeter i hvert rom ---------- */
let key = '';
function rebuildMarks() {
  const k = JSON.stringify([P.walls, P.floors]); if (k === key) return; key = k;
  areas.children.slice().forEach(o => { areas.remove(o); o.material.map.dispose(); o.material.dispose(); });
  group.children.slice().forEach(o => { if (o === areas) return; group.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } }); });
  P.walls.forEach(w => {
    if (w.kind) return;
    const ax = w.a[0], az = w.a[1], dx = w.b[0] - ax, dz = w.b[1] - az, L = Math.hypot(dx, dz), t = w.t || T_WALL;
    const g = new THREE.Group(); g.position.set(ax, 0, az); g.rotation.y = Math.atan2(-dz, dx); group.add(g); // som veggene i room.js
    (w.open || []).forEach(o => {
      if (!/window|bigwin|glassdoor/.test(o.type)) return;
      const s = Math.max(0, o.pos), e = Math.min(L, o.pos + o.w), y = 0.215; if (e - s < 0.05) return;
      const box = (z0, z1, mat, yy) => { const m = new THREE.Mesh(new THREE.BoxGeometry(e - s, 0.004, z1 - z0), mat); m.position.set((s + e) / 2, yy, (z0 + z1) / 2); g.add(m); };
      box(-t / 2, t / 2, GLASS, y);                                       // hvitt der veggen er åpen for glass
      [-t / 2 + 0.008, 0, t / 2 - 0.008].forEach(z => box(z - 0.008, z + 0.008, LINE, y + 0.002)); // karm, glass, karm
    });
  });
  P.floors.forEach(f => {
    const a = floorArea(f); if (a < 0.5) return;
    const [cx, cz] = floorCentre(f), l = label(num(a, 1) + ' m²', '#6f675d'); l.position.set(cx, 0.3, cz); l.scale.multiplyScalar(LABEL * 1.15); areas.add(l);
  });
}

/* ---------- plantegningsfarger: svarte vegger, hvitt gulv (de vanlige materialene tas vare på og settes tilbake) ---------- */
function dress() {
  const outdoor = new Set(P.floors.filter(f => (FLOORMATS[f.mat] || {}).outdoor).map(f => f.id));
  roomGroup.traverse(o => {
    if (!o.isMesh || o.userData.planOrig) return;
    if (o.userData.wallId !== undefined && o.userData.openId === undefined) { o.userData.planOrig = o.material; o.material = WALL; }
    else if (o.userData.floorId !== undefined) { o.userData.planOrig = o.material; o.material = outdoor.has(o.userData.floorId) ? OUTDOOR : FLOOR; }
  });
}
function undress() { roomGroup.traverse(o => { if (o.userData.planOrig) { o.material = o.userData.planOrig; delete o.userData.planOrig; } }); }

/* ---------- inn og ut av 2D ---------- */
function place() {
  const b = bounds(), D = (b.s * 1.35) / (2 * Math.tan((FOV / 2) * Math.PI / 180));
  controls.target.set(b.cx, 0, -b.cz); camera.position.set(b.cx, D, -b.cz + D * 0.0005); controls.update();
}
function enter() {
  if (!on) {
    on = true;
    saved = { near: camera.near, far: camera.far, min: controls.minDistance, max: controls.maxDistance, minP: controls.minPolarAngle, maxP: controls.maxPolarAngle, bg: stageScene.background };
    camera.userData.planFov = FOV; camera.near = 1; camera.far = 4000; resize();
    const b = bounds(); controls.minDistance = b.s * 3; controls.maxDistance = b.s * 120;
    controls.minPolarAngle = 0; controls.maxPolarAngle = 0.0005; // rett ned; høyreklikk-dra snur planen
    stageScene.background = BG; setPlanWalls(true); setPlanRender(true); sun.castShadow = false;
    group.visible = true; editorEl.classList.add('plan2d');
  }
  place();
  views.forEach(v => v.btn.setAttribute('aria-pressed', v.id === 'oven' ? 'true' : 'false'));
}
function exit() {
  if (!on) return;
  on = false;
  delete camera.userData.planFov; camera.near = saved.near; camera.far = saved.far; resize();
  Object.assign(controls, { minDistance: saved.min, maxDistance: saved.max, minPolarAngle: saved.minP, maxPolarAngle: saved.maxP });
  stageScene.background = saved.bg; setPlanWalls(false); setPlanRender(false); refreshGraphics();
  group.visible = false; undress(); labelGroup.visible = buildMode;
  labelGroup.children.forEach(l => { if (l.userData.planScale) { l.scale.copy(l.userData.planScale); delete l.userData.planScale; } }); editorEl.classList.remove('plan2d');
}
onGoTo(v => { if (v.id === 'oven') { enter(); return true; } exit(); return false; });
setFreeGuard(isPlan); // å panorere i 2D er ikke «fri vinkel»

// én gang per bilde, rett før tegning: hold fargene og merkene oppdatert, og vis alle veggmål
function planFrame() {
  if (!on) return;
  rebuildMarks(); dress();
  // alle tall (veggmål og kvadratmeter) følger Measure-knappen
  const show = dimToggle.checked; labelGroup.visible = show; areas.visible = show;
  labelGroup.children.forEach(l => { l.visible = true; if (!l.userData.planScale) { l.userData.planScale = l.scale.clone(); l.scale.multiplyScalar(LABEL); } });
}

export { planFrame, isPlan, enter as enterPlan, exit as exitPlan };
