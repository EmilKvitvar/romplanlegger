// Grafikk: «Pen» (standard) eller «Rask», og en egen bryter for skygger (av som standard, husket i settle-shadows-v1).
// Pen gir miljølys med myke refleksjoner og relieff i gulv, stoff og tepper
// (normalkart fra fototeksturene), skarpere skygger og full oppløsning.
// Rask slår alt dette av og tegner med vanlig oppløsning, for eldre telefoner. Valget huskes i settle-gfx-v1.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { fabricTex, fabricTexLight, floorNor, floorRough, floorTex, linenNor, parquetNor, parquetRough, parquetTex, rugTex, woolNor } from './materials.js';
import { inFloor } from './floorshape.js';
import { items } from './items.js';
import { contentBox } from './meshes.js';
import { mirrorFrame, mirrorsOff } from './mirrors.js';
import { P, T_WALL } from './project.js';
import { shadowProxies } from './room.js';
import { camera, renderer, resize, scene, stageScene, sun } from './scene.js';
import { LIGHT } from './three-setup.js';

const KEY = 'settle-gfx-v1';
let mode = 'pretty';
try { if (localStorage.getItem(KEY) === 'fast') mode = 'fast'; } catch (_) {}
const pretty = () => mode === 'pretty';
const SKEY = 'settle-shadows-v1';
let shadows = true;
try { shadows = localStorage.getItem(SKEY) !== 'off'; } catch (_) {}
const shadowBtn = document.getElementById('shadowBtn');

const hemi = stageScene.children.find(o => o.isHemisphereLight), HEMI = hemi ? hemi.intensity : 0.5, SUN = sun.intensity, EXPO = renderer.toneMappingExposure;
let env = null;
function envMap() {
  if (!env) { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  return env;
}

/* ---------- mørke flekker: under møblene og langs veggene ---------- */
function shadowTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}
// alphaMap leser fargen (hvit = synlig), ikke gjennomsiktigheten
// et uskarpt avrundet rektangel: kanten av teksturen tilsvarer 15 cm utenfor møbelet
const blobTex = shadowTex(128, 128, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(10px)'; g.fillStyle = '#fff'; g.beginPath();
  if (g.roundRect) g.roundRect(22, 22, w - 44, h - 44, 10); else g.rect(22, 22, w - 44, h - 44);
  g.fill();
});
// fra mørkt inntil veggen til ingenting 30 cm ut
const edgeTex = shadowTex(4, 64, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#595959'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: blobTex, transparent: true, opacity: 0.48, depthWrite: false });
const edgeMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: edgeTex, transparent: true, opacity: 0.22, depthWrite: false });
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const aoGroup = new THREE.Group(); aoGroup.name = 'ao'; scene.add(aoGroup);
const blobs = new Map();
const _bx = new THREE.Box3();

// størrelsen på skyggen under hvert møbel (målt uten rotasjon); tepper, ting på andre møbler og ting på veggen får ingen
function measure(g, b) {
  const r0 = g.rotation.y; g.rotation.y = 0; contentBox(g, _bx); g.rotation.y = r0; g.updateMatrixWorld(true);
  const on = !_bx.isEmpty() && _bx.min.y < 0.05 && _bx.max.y > 0.06;
  b.visible = on; if (!on) return;
  const w = _bx.max.x - _bx.min.x, d = _bx.max.z - _bx.min.z, m = b.children[0];
  m.scale.set((w + 0.3) / (1 - 44 / 128), 1, (d + 0.3) / (1 - 44 / 128));
  m.position.set((_bx.min.x + _bx.max.x) / 2 - g.position.x, 0.004, -(_bx.min.z + _bx.max.z) / 2 - g.position.z);
}
function syncBlobs(remeasure) {
  blobs.forEach((b, g) => { if (!items.includes(g)) { aoGroup.remove(b); blobs.delete(g); } });
  items.forEach(g => {
    let b = blobs.get(g);
    if (!b) { b = new THREE.Group(); const m = new THREE.Mesh(flat, blobMat); m.renderOrder = -1; b.add(m); aoGroup.add(b); blobs.set(g, b); measure(g, b); }
    else if (remeasure) measure(g, b);
    b.position.set(g.position.x, 0, g.position.z); b.rotation.y = g.rotation.y;
  });
}

// langs foten av veggene, på siden der det er gulv; ikke over dører og åpninger
const edgeGroup = new THREE.Group(); aoGroup.add(edgeGroup);
const PASS = new Set(['door', 'open', 'glassdoor']);
const onFloor = (x, z) => P.floors.some(f => inFloor(f, x, z));
let edgeKey = '';
function syncEdges() {
  const key = JSON.stringify([P.walls, P.floors]); if (key === edgeKey) return; edgeKey = key;
  edgeGroup.clear();
  P.walls.forEach(w => {
    if (w.kind) return;
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz); if (L < 0.1) return;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, h = (w.t || T_WALL) / 2, W = 0.3;
    let s = 0; const parts = [];
    (w.open || []).filter(o => PASS.has(o.type)).sort((p, q) => p.pos - q.pos).forEach(o => { if (o.pos > s) parts.push([s, o.pos]); s = Math.max(s, o.pos + o.w); });
    if (L > s) parts.push([s, L]);
    parts.forEach(([s0, s1]) => {
      if (s1 - s0 < 0.05) return;
      const mx = w.a[0] + ux * (s0 + s1) / 2, mz = w.a[1] + uz * (s0 + s1) / 2;
      [1, -1].forEach(side => {
        const cx = mx + nx * side * (h + W / 2), cz = mz + nz * side * (h + W / 2);
        if (!onFloor(cx, cz)) return;
        const m = new THREE.Mesh(flat, edgeMat); m.renderOrder = -1;
        m.scale.set(s1 - s0, 1, W); m.position.set(cx, 0.003, cz);
        // lokal x langs veggen; teksturen er mørkest i v = 1 (lokal −z etter rotateX), som da peker mot veggen (−n)
        m.rotation.y = Math.atan2(-uz, ux) + (side < 0 ? Math.PI : 0);
        edgeGroup.add(m);
      });
    });
  });
}

/* ---------- relieff og ruhet fra fototeksturene: gulv, stoff og tepper ---------- */
const ENV = 0.5; // hvor mye miljølyset bidrar (1 gjør alt for lyst)
const PBR = new Map([
  [floorTex, { n: floorNor, r: floorRough, s: 0.6 }], [parquetTex, { n: parquetNor, r: parquetRough, s: 0.6 }],
  [fabricTex, { n: linenNor, s: 0.9 }], [fabricTexLight, { n: linenNor, s: 0.9 }], [rugTex, { n: woolNor, s: 0.8 }],
]);
function dressMaterials() {
  stageScene.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || !m.isMeshStandardMaterial || m.userData.gfx === mode) return;
      m.userData.gfx = mode; m.envMapIntensity = m.map === floorTex ? ENV * 0.4 : ENV; // blankt gulv blir fort hvitt på skrå
      const pb = m.map && PBR.get(m.map);
      if (!pb) return;
      const p = pretty();
      m.normalMap = p ? pb.n : null; m.normalScale.set(pb.s, pb.s);
      if (pb.r) { m.roughnessMap = p ? pb.r : null; m.roughness = p ? 1 : 0.55; }
      m.needsUpdate = true;
    });
  });
}

/* ---------- bytte modus ---------- */
function apply() {
  const p = pretty();
  stageScene.environment = p ? envMap() : null;
  // RoomEnvironment ble sterkere i r155+ (fysiske lys); 1/LIGHT gir samme nivå som i r128. Det usynlige skyggetaket (room.js)
  // stenger sola ute bortsett fra gjennom vinduer og dører, så miljølyset og himmellyset er skrudd litt opp som fyllys
  stageScene.environmentIntensity = 1.35 / LIGHT;
  if (hemi) hemi.intensity = p ? HEMI * 0.55 : HEMI * 1.15;
  sun.intensity = p ? SUN * 1.1 : SUN;
  renderer.toneMappingExposure = p ? EXPO * 0.93 : EXPO;
  const size = p ? 4096 : 1024;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  renderer.setPixelRatio(p ? Math.min(window.devicePixelRatio || 1, 2) : 1); resize();
  // skygger: solskygger og de myke flekkene under møbler og langs veggene
  // med Pen gir GTAO ekte skygge i kroker, så de falske flekkene trengs bare med Rask
  sun.castShadow = shadows; aoGroup.visible = shadows && !p;
  if (shadowBtn) shadowBtn.setAttribute('aria-pressed', shadows ? 'true' : 'false');
  dressMaterials();
  document.querySelectorAll('#gfxSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === mode ? 'true' : 'false'));
}
function setMode(m) { mode = m; try { localStorage.setItem(KEY, m); } catch (_) {} apply(); }
document.querySelectorAll('#gfxSeg button').forEach(b => { b.onclick = () => setMode(b.dataset.g); });
function setShadows(on) { shadows = on; try { localStorage.setItem(SKEY, on ? 'on' : 'off'); } catch (_) {} apply(); }
if (shadowBtn) shadowBtn.onclick = () => setShadows(!shadows);

// én gang per bilde: skyggene følger møblene; størrelser, vegger og nye materialer sjekkes et par ganger i sekundet
let t = 0;
/* ---------- GTAO (Pen): skygge i kroker, fuger og der møbler møter gulv og vegg ----------
   Bildet tegnes via en EffectComposer: vanlig bilde, så GTAO, så OutputPass (tonemapping og sRGB som renderer-en ellers gjør). */
let composer = null, gtao = null;
const _sz = new THREE.Vector2();
let plan = false;
const setPlanRender = v => { plan = v; }; // 2D-planen tegnes uten GTAO
function renderFrame() {
  if (!pretty() || plan) { mirrorsOff(); renderer.render(stageScene, camera); return; }
  renderer.getSize(_sz); const pr = renderer.getPixelRatio();
  if (!composer) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(stageScene, camera));
    gtao = new GTAOPass(stageScene, camera, _sz.x, _sz.y);
    gtao.updateGtaoMaterial({ radius: 0.4, distanceExponent: 1, thickness: 1, scale: 1.1, samples: 16 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    gtao.blendIntensity = 0.9;
    // skyggeveggene (usynlige, men med i dybde/normaler) og alt som tegnes oppå (måletall, mållinjer, lydstrekene)
    // skal ikke gi AO, ellers får tallene en mørk skygge bak seg: skjul dem mens GTAO tegner
    const r0 = gtao.render.bind(gtao), hid = [];
    gtao.render = (...a) => {
      stageScene.traverseVisible(o => { if (o.isSprite || (o.material && o.material.depthTest === false)) hid.push(o); });
      shadowProxies.forEach(o => { if (o.visible) hid.push(o); });
      hid.forEach(o => { o.visible = false; }); r0(...a); hid.forEach(o => { o.visible = true; }); hid.length = 0;
    };
    composer.addPass(gtao); composer.addPass(new OutputPass());
    composer._w = 0;
  }
  if (composer._w !== _sz.x || composer._h !== _sz.y || composer._pr !== pr) { composer.setPixelRatio(pr); composer.setSize(_sz.x, _sz.y); composer._w = _sz.x; composer._h = _sz.y; composer._pr = pr; }
  mirrorFrame(); // ekte speil (mirrors.js) før selve bildet
  composer.render();
}

function gfxFrame(dt) {
  if (!P) return;
  t += dt; const slow = t > 0.4; if (slow) t = 0;
  if (shadows) syncBlobs(slow);
  if (slow) { if (shadows) syncEdges(); dressMaterials(); }
}
apply();

export { gfxFrame, renderFrame, setPlanRender, apply as refreshGraphics, setMode as setGfxMode, setShadows };
