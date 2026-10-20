// Imported models keep their geometry, dimensions, orientation and authored materials.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { boxR } from './meshes.js';

const loader = new GLTFLoader();
const pending = new Map(), ready = new Map();
const base = import.meta.env.BASE_URL || '/';

// Clone materials without flattening their textures, colours or PBR properties.
// Texture objects remain shared; this function never modifies them.
function preserveMaterial(source, cache) {
  if (!source) return source;
  if (cache.has(source)) return cache.get(source);
  const material = source.clone();
  cache.set(source, material);
  return material;
}

function loadModel(id) {
  if (!pending.has(id)) pending.set(id, new Promise((res, rej) => loader.load(`${base}models/${id}/model.gltf`, gl => {
    const materials = new Map();
    gl.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      o.material = Array.isArray(o.material)
        ? o.material.map(m => preserveMaterial(m, materials))
        : preserveMaterial(o.material, materials);
    });
    ready.set(id, gl.scene); res(gl.scene);
  }, undefined, rej)));
  return pending.get(id);
}

const ghost = new THREE.MeshStandardMaterial({ color: 0xd9d4cb, roughness: 0.9, transparent: true, opacity: 0.55 });
function place(g, src, spec) {
  const m = src.clone(true), wrap = new THREE.Group();
  m.rotation.y = spec.rot || 0; wrap.add(m); wrap.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(wrap);
  m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  wrap.scale.z = -1;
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
    if (!ph.parent) return;
    g.remove(ph); ph.geometry.dispose(); place(g, s, spec);
    document.dispatchEvent(new CustomEvent('settle:model', { detail: spec.id }));
  }, () => {});
}

export { loadModel, buildModel };
