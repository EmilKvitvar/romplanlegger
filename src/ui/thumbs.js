// Bilder av møblene i katalogen, tegnet av appen selv med en egen liten renderer.
// Hvert møbel bygges, fotograferes forfra på skrå og kastes igjen; bildene lages når nettleseren har tid, og lagres
// i localStorage (settle-thumbs-v1) så de er der med en gang neste besøk. Lageret forkastes når appen er bygd på nytt
// (__BUILD__ fra vite.config.js), siden møblene kan ha endret seg.
import * as THREE from 'three';
import { LIGHT } from '../three-setup.js';
import { TYPES } from '../catalog.js';
import { makeItem } from '../items.js';
import { contentBox } from '../meshes.js';
import { loadModel } from '../models.js';

const W = 320, H = 224, FOV = 24;
// hvilken vei fronten peker (plan-koordinater); de fleste møbler vender mot −x
const FRONT = { shelf: [0, 1] };
['spkfloor', 'spkshelf', 'soundbar', 'subwoofer', 'tv55', 'tv65', 'tvs43', 'tvs55', 'tvs65', 'tvs75', 'tvbench', 'tvbenchl', 'shelflow', 'sideboard', 'dresser', 'bedside', 'wardrobe', 'wardrobe2']
  .forEach(t => { FRONT[t] = [1, 0]; }); // skap, kommoder og TV-er har fronten mot +x
['ikBilly', 'ikKallax24', 'ikKallax44', 'ikBesta', 'ikLackTv', 'ikTonstad', 'ikHemnes8', 'ikStoremolla', 'ikPax'].forEach(t => { FRONT[t] = [1, 0]; });
let r = null, scene = null, root = null, cam = null;
const cache = new Map(), queue = [];
let busy = false;

const KEY = 'settle-thumbs-v1';
let stored = {};
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === __BUILD__ && s.t) stored = s.t; } catch (_) {}
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ v: __BUILD__, t: stored })); } catch (_) {} }, 800); }

function setup() {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf4f7fb, 0xb39b80, 0.85 * LIGHT));
  const sun = new THREE.DirectionalLight(0xfff1dc, 0.9 * LIGHT); sun.position.set(-4, 7, 5); scene.add(sun);
  root = new THREE.Group(); root.scale.z = -1; scene.add(root); // samme speiling som i rommet
  cam = new THREE.PerspectiveCamera(FOV, W / H, 0.02, 100);
}

async function render(t) {
  if (!r) setup();
  const T = TYPES[t];
  const g = makeItem(t, T.colors ? { c: 'sand', l: 'lyseik' } : undefined);
  g.traverse(o => { if (o.userData.dim) o.visible = false; });
  root.add(g);
  const box = contentBox(g, new THREE.Box3()), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const [fx, fz] = FRONT[t] || [-1, 0];
  const front = new THREE.Vector3(fx, 0, -fz), side = new THREE.Vector3(fz, 0, fx); // verden: z er speilet
  const dir = front.multiplyScalar(Math.cos(0.6)).add(side.multiplyScalar(Math.sin(0.6))).normalize();
  const radius = size.length() / 2, dist = radius / Math.sin((FOV / 2) * Math.PI / 180) * 0.82;
  cam.position.copy(c).addScaledVector(dir, dist * Math.cos(0.5)); cam.position.y += dist * Math.sin(0.5);
  cam.lookAt(c);
  await r.compileAsync(scene, cam); // skyggeleggerne kompileres uten å stoppe appen (ellers fryser 3D-visningen nesten et sekund per sofa)
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/webp', 0.85);
  root.remove(g);
  g.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else if (o.geometry) o.geometry.dispose(); });
  return url;
}

function pump() {
  if (busy || !queue.length) return;
  busy = true;
  const idle = window.requestIdleCallback || (f => setTimeout(f, 16));
  idle(async () => {
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 14) { // flere små bilder per pause, men aldri mye lenger enn et bilde
      const { t, resolve } = queue.shift();
      let url = null;
      try { if (TYPES[t].model) await loadModel(TYPES[t].model); url = await render(t); } catch (_) {} // ekte modeller: vent til de er lastet
      cache.set(t, url); resolve(url);
      if (url) { stored[t] = url; save(); }
    }
    busy = false; pump();
  });
}

export function thumbFor(t) {
  if (!cache.has(t) && stored[t]) cache.set(t, stored[t]);
  if (cache.has(t)) return Promise.resolve(cache.get(t));
  return new Promise(resolve => { queue.push({ t, resolve }); pump(); });
}
