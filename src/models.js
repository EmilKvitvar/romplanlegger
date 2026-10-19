// Ekte 3D-modeller (CC0 fra Poly Haven, i public/models/<id>/model.gltf). De lastes først når et møbel trenger dem;
// til da står en enkel boks i samme størrelse. Modellene har ekte mål i meter og snus så fronten peker mot −x,
// som resten av katalogen (bredde langs z, dybde langs x).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { boxR } from './meshes.js';

const loader = new GLTFLoader();
const pending = new Map(), ready = new Map();
const base = import.meta.env.BASE_URL || '/';

function loadModel(id) {
  if (!pending.has(id)) pending.set(id, new Promise((res, rej) => loader.load(`${base}models/${id}/model.gltf`, gl => {
    gl.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    ready.set(id, gl.scene); res(gl.scene);
  }, undefined, rej)));
  return pending.get(id);
}

const ghost = new THREE.MeshStandardMaterial({ color: 0xd9d4cb, roughness: 0.9, transparent: true, opacity: 0.55 });
// spec: { id, rot (radianer, så fronten peker mot −x), w, d, h (meter: bredde langs z, dybde langs x, høyde), seat (sofa: sitteplass) }
function place(g, src, spec) {
  const m = src.clone(true), wrap = new THREE.Group();
  m.rotation.y = spec.rot || 0; wrap.add(m); wrap.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(wrap);
  m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); // midt på, stående på gulvet
  wrap.scale.z = -1; // rommet er speilet i z (scene.scale.z = −1); speil tilbake så modellen ikke blir speilvendt
  wrap.userData.model = spec.id; g.add(wrap);
  return wrap;
}
function buildModel(g, spec) {
  const { w, d, h } = spec;
  if (spec.seat) { const p = new THREE.Object3D(); p.position.set(-d / 2 + 0.45, 1.1, 0); p.userData.seat = true; g.add(p); }
  const src = ready.get(spec.id);
  if (src) { place(g, src, spec); return; }
  const ph = boxR(-d / 2, d / 2, 0, h, -w / 2, w / 2, ghost, g); ph.userData.placeholder = true;
  loadModel(spec.id).then(s => {
    if (!ph.parent) return; // møbelet er slettet i mellomtiden
    g.remove(ph); ph.geometry.dispose(); place(g, s, spec);
    document.dispatchEvent(new CustomEvent('settle:model', { detail: spec.id }));
  }, () => {});
}

export { loadModel, buildModel };
