// Plantegning («Floor plan»-vinkelen, id 'tegning', Emil 2026-10-25): rommet ovenfra som en 3D-plantegning i en
// boligannonse. Kameraet ser rett ned med smal synsvinkel (camera.js tar seg av turen dit), veggene kuttes i 1,2 m høyde
// med mørke topper (room.js, setPlanCut), og lyset blir mykt og lyst: sola står nesten rett over så skyggene blir korte,
// skyggetaket tas bort, himmellyset skrus opp og bakgrunnen blir lys. Møblene kan flyttes som vanlig, og du kan zoome,
// snu og vippe litt. Alt settes tilbake når du velger en annen vinkel.
import * as THREE from 'three';
import { onGoTo, setFreeGuard } from './camera.js';
import { refreshGraphics } from './graphics.js';
import { bounds, ground, rebuildWallsOnly, setPlanCut, shadowProxies } from './room.js';
import { camera, controls, renderer, resize, stageScene, sun } from './scene.js';

const FOV = 24, BG = new THREE.Color().setRGB(2.4, 2.37, 2.3); // over 1: tonemappingen (ACES) gjør ellers hvitt grått
const hemi = stageScene.children.find(o => o.isHemisphereLight);
let on = false, saved = null, light = null;
const isPlanView = () => on;

function enter() {
  on = true;
  saved = { min: controls.minDistance, max: controls.maxDistance, maxP: controls.maxPolarAngle, bg: stageScene.background };
  camera.userData.planFov = FOV; resize();
  const b = bounds(); controls.minDistance = 1.5; controls.maxDistance = Math.max(18, b.s * 6);
  controls.maxPolarAngle = 0.5; // bare litt på skrå, ellers ser du rett inn i de kuttede veggene
  stageScene.background = BG; ground.visible = false; setPlanCut(true);
  light = { hemi: hemi ? hemi.intensity * 1.35 : 0, expo: renderer.toneMappingExposure };
}
function exit() {
  if (!on) return; on = false;
  delete camera.userData.planFov; resize();
  Object.assign(controls, { minDistance: saved.min, maxDistance: saved.max, maxPolarAngle: saved.maxP });
  stageScene.background = saved.bg; ground.visible = true; setPlanCut(false);
  rebuildWallsOnly(); refreshGraphics(); // sola, skyggetaket og lyset tilbake som før
}
// 2D-planen registrerer sin krok først (main.js importerer plan2d.js før denne), så den har satt tilbake sine innstillinger
// før vi går inn her. Kameraturen tar camera.js seg av (kroken svarer false)
onGoTo(v => { if (v.id === 'tegning') { if (!on) enter(); } else exit(); return false; });
setFreeGuard(isPlanView); // å panorere og snu i plantegningen er ikke «fri vinkel»

// én gang per bilde: hold lyset og sola på plass (de settes tilbake av graphics.js og room.js ved endringer)
function planViewFrame() {
  if (!on) return;
  if (camera.fov !== FOV) { camera.userData.planFov = FOV; resize(); }
  const b = bounds(); sun.position.set(b.cx - 0.8, 14, b.cz + 1.4); sun.target.position.set(b.cx, 0, b.cz);
  shadowProxies.forEach(o => { o.visible = false; }); // ingen skyggetak: sola skinner rett ned i rommene
  if (hemi) hemi.intensity = light.hemi; renderer.toneMappingExposure = light.expo;
}

export { planViewFrame, isPlanView };
