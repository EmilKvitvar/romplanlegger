// Imported models keep their geometry, dimensions and orientation.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { boxR } from './meshes.js';

const loader = new GLTFLoader();
const pending = new Map(), ready = new Map();
const base = import.meta.env.BASE_URL || '/';

// Average diffuse textures once per texture, without changing shared originals.
const textureColours = new WeakMap();
function averageColour(texture) {
  if (!texture || !texture.image) return null;
  if (textureColours.has(texture)) return textureColours.get(texture);
  let colour = null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(texture.image, 0, 0, 24, 24);
    const data = ctx.getImageData(0, 0, 24, 24).data;
    let r = 0, g = 0, b = 0, weight = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255;
      r += data[i] * a; g += data[i + 1] * a; b += data[i + 2] * a; weight += a;
    }
    if (weight) {
      colour = new THREE.Color(r / weight / 255, g / weight / 255, b / weight / 255);
      if (texture.encoding === THREE.sRGBEncoding) colour.convertSRGBToLinear();
    }
  } catch (_) { /* Keep original diffuse texture if its pixels cannot be read. */ }
  textureColours.set(texture, colour);
  return colour;
}

function softMaterial(source, cache) {
  if (!source) return source;
  if (cache.has(source)) return cache.get(source);
  const material = source.clone();
  cache.set(source, material);
  // Cutout foliage and transparent surfaces still need their texture alpha.
  const cutout = source.alphaTest > 0 || source.transparent || source.alphaMap;
  if (source.map && !cutout && material.color) {
    const average = averageColour(source.map);
    if (average) { material.color.multiply(average); material.map = null; }
  }
  if (material.color && !cutout && !material.map) {
    const hsl = {};
    material.color.getHSL(hsl);
    material.color.setHSL(hsl.h, hsl.s * 0.78, Math.max(hsl.l, 0.035));
    material.color.lerp(new THREE.Color(0xf1e6d5).convertSRGBToLinear(), 0.045);
  }
  if ('roughness' in material) material.roughness = 0.92;
  if ('metalness' in material) material.metalness = Math.min(source.metalness || 0, 0.08);
  if ('clearcoat' in material) material.clearcoat = 0;
  if ('envMapIntensity' in material) material.envMapIntensity = 0.25;
  if ('emissive' in material) material.emissive.setHex(0x000000);
  ['normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap'].forEach(key => {
    if (key in material) material[key] = null;
  });
  material.needsUpdate = true;
  return material;
}

function loadModel(id) {
  if (!pending.has(id)) pending.set(id, new Promise((res, rej) => loader.load(`${base}models/${id}/model.gltf`, gl => {
    const materials = new Map();
    gl.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      o.material = Array.isArray(o.material)
        ? o.material.map(m => softMaterial(m, materials))
        : softMaterial(o.material, materials);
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
