// Bilde av 3D-visningen: miniatyrbilder til rom-kortene på forsiden (og hero-bildet).
import { camera, renderer, stageScene } from './scene.js';
import { goTo, views } from './camera.js';
import { select, setBuildMode, setMoveMode } from './editor.js';
import { applyDims, dimToggle, items } from './items.js';
import { tvDim, tvVisible } from './readout.js';
import { applyCutaway } from './room.js';

// tegner scenen og klipper den til w × h (som CSS «cover»)
function snapshot(w, h, type = 'image/jpeg', quality = 0.82) {
  renderer.render(stageScene, camera);
  const src = renderer.domElement, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const s = Math.max(w / src.width, h / src.height), sw = w / s, sh = h / s;
  c.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
  return c.toDataURL(type, quality);
}

// miniatyrbilde av rommet sett som dukkehus, uten mål, markering og byggehjelp
function roomThumb() {
  if (!renderer.domElement.width) return null;
  select(null); setMoveMode(false); setBuildMode(false);
  const dims = dimToggle.checked;
  dimToggle.checked = false; items.forEach(applyDims); tvDim.visible = false;
  goTo(views[0], true); applyCutaway();
  let url = null;
  try { url = snapshot(480, 300); } catch (_) {}
  dimToggle.checked = dims; items.forEach(applyDims); tvDim.visible = tvVisible();
  return url;
}

export { snapshot, roomThumb };
