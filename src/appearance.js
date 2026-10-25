import * as THREE from 'three';
import { items } from './items.js';
import { markSel, sel } from './editor.js';
import { t as tr } from './i18n.js';
import { TYPES, itemColors } from './catalog.js';
import { COLORS, M, paintItem } from './materials.js';
import { commit } from './history.js';

// hver stofftype er et foto (CC0 fra Poly Haven, i public/textures) med ekte størrelse i meter (tile), relieff (nor) og
// ruhet. Fargebildet gjøres grått (bare mønsteret) så fargevalget styrer fargen. sheen: den myke glansen stoff får i kantene.
// navnene står i språkfila som look.<nøkkel>
const fabrics = {
  woven: { photo: 'poly_wool_herringbone', tile: 0.27, roughness: 1, nor: 0.9, sheen: 0.35, contrast: 0.7 },
  linen: { photo: 'rough_linen', tile: 0.27, roughness: 1, nor: 1, sheen: 0.25, contrast: 0.6 },
  boucle: { photo: 'curly_teddy_natural', tile: 0.33, roughness: 1, nor: 1.4, sheen: 0.5, contrast: 0.8 },
  check: { photo: 'wool_boucle', tile: 0.33, roughness: 1, nor: 1, sheen: 0.35, contrast: 0.9 },
  velvet: { photo: 'velour_velvet', tile: 0.28, roughness: 0.85, nor: 0.6, sheen: 0.9, contrast: 0.5 },
  leather: { photo: 'leather_white', tile: 0.3, roughness: 0.7, nor: 1, sheen: 0, contrast: 0.5, clearcoat: 0.25, roughMap: true },
  // kordfløyel: tegnet her (ingen foto), brede riller på ca. 7 mm (32 riller over 0,22 m) med dype fuger og myk glans
  corduroy: { cord: 32, tile: 0.22, roughness: 0.9, nor: 1.6, sheen: 0.6, contrast: 1 },
};
// stoffet et møbel har når du ikke har valgt noe (fabric i TYPES, f.eks. kordfløyel på Teddy-sofaen); ellers vevd
const defaultFabric = g => (g && (TYPES[g.userData.type] || {}).fabric) || 'woven';
const TEX = (import.meta.env.BASE_URL || '/') + 'textures/', loader = new THREE.TextureLoader();
const textures = new Map(), materials = new Map(), applied = new WeakMap();
let row, fabricsEl, screenEl, fabricBtns, screenBtns, tintInput, panelKey = '';
let screenOn, screenOff;
function texture(draw, srgb = false) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  draw(c.getContext('2d'), 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// kordfløyel: rillene som et høydekart (cos-formet rygg, smal fuge), fargekart fra høyden og normalkart fra stigningen
function cordTexture(spec, rep) {
  const n = 256, hgt = new Float32Array(n), w = n / spec.cord;
  for (let x = 0; x < n; x++) { const p = (x % w) / w; hgt[x] = Math.pow(Math.max(0, Math.sin(p * Math.PI)), 0.6); }
  const draw = fn => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4, v = fn(x, y); d.data[k] = v[0]; d.data[k + 1] = v[1]; d.data[k + 2] = v[2]; d.data[k + 3] = 255; }
    g.putImageData(d, 0, 0); return rep(new THREE.CanvasTexture(c)); };
  const fuzz = (x, y) => ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1; // litt lo
  const colour = draw((x, y) => { const v = 150 + hgt[x] * 95 + (fuzz(x, y) - 0.5) * 14; return [v, v, v]; }); colour.colorSpace = THREE.SRGBColorSpace;
  const normal = draw(x => { const dx = (hgt[(x + 1) % n] - hgt[(x + n - 1) % n]) * 3; const l = Math.hypot(dx, 1); return [128 - dx / l * 127, 128, 128 + 127 / l]; });
  return { colour, normal, rough: null };
}
function fabricTexture(type) {
  if (textures.has(type)) return textures.get(type);
  const spec = fabrics[type], rep = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / spec.tile, 1 / spec.tile); t.anisotropy = 8; return t; };
  if (spec.cord) { const r = cordTexture(spec, rep); textures.set(type, r); return r; }
  // fargekartet: lysstyrken fra fotoet rundt et lyst snitt, uten fotoets egen farge (contrast demper mønsteret)
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const colour = rep(new THREE.CanvasTexture(c)); colour.colorSpace = THREE.SRGBColorSpace;
  const g = c.getContext('2d'); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 512, 512);
  const img = new Image();
  img.onload = () => {
    g.drawImage(img, 0, 0, 512, 512);
    const d = g.getImageData(0, 0, 512, 512), px = d.data; let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
    const mean = sum / (px.length / 4);
    for (let i = 0; i < px.length; i += 4) {
      const l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11, v = Math.max(0, Math.min(255, 228 + (l - mean) * spec.contrast));
      px[i] = px[i + 1] = px[i + 2] = v;
    }
    g.putImageData(d, 0, 0); colour.needsUpdate = true;
  };
  img.src = TEX + spec.photo + '_diff.jpg';
  // ruhetskart bare for skinn; stoff er matt overalt (ruhetskartene til stoffene gjør dem blanke i flekker)
  const normal = rep(loader.load(TEX + spec.photo + '_nor.jpg')), rough = spec.roughMap ? rep(loader.load(TEX + spec.photo + '_rough.jpg')) : null;
  const result = { colour, normal, rough }; textures.set(type, result); return result;
}
// uv i meter, projisert fra den siden flaten vender mot (ellers strekkes stoffet ulikt på hver side av puta)
function metricUV(geo) {
  if (geo.userData.metricUV || !geo.attributes.normal || !geo.attributes.uv) return;
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i)), x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (ay >= ax && ay >= az) uv.setXY(i, x, z); else if (ax >= az) uv.setXY(i, z, y); else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true; geo.userData.metricUV = true;
}
function upholstery(o, role, def = 'woven') {
  const type = fabrics[o.fabricType] ? o.fabricType : def;
  const colourKey = COLORS[o.c] ? o.c : 'mork';
  const tint = /^#[0-9a-f]{6}$/i.test(o.upholsteryColor || '') ? o.upholsteryColor : '';
  const key = [type, colourKey, tint, role].join('|');
  if (materials.has(key)) return materials.get(key);
  const spec = fabrics[type], maps = fabricTexture(type), base = COLORS[colourKey][role];
  const mat = new THREE.MeshPhysicalMaterial({ color: base.color.clone(), map: maps.colour, normalMap: maps.normal, roughnessMap: maps.rough, roughness: spec.roughness, metalness: 0 });
  if (tint) {
    mat.color.set(tint).convertSRGBToLinear();
    if (role === 'dark') mat.color.multiplyScalar(0.82);
  }
  mat.normalScale.set(spec.nor, spec.nor);
  if (spec.sheen) { mat.sheen = spec.sheen; mat.sheenRoughness = 0.8; mat.sheenColor = mat.color.clone().lerp(new THREE.Color(1, 1, 1), 0.4); } // lysere glans i fargen til stoffet
  if (spec.clearcoat) { mat.clearcoat = spec.clearcoat; mat.clearcoatRoughness = 0.5; }
  mat.userData = {}; materials.set(key, mat); return mat;
}
function tvMaterials() {
  if (screenOn) return;
  const picture = texture((g, n) => {
    const sky = g.createLinearGradient(0, 0, 0, n);
    sky.addColorStop(0, '#6c9db0'); sky.addColorStop(0.52, '#e9c8a0'); sky.addColorStop(1, '#324d57');
    g.fillStyle = sky; g.fillRect(0, 0, n, n);
    g.fillStyle = '#f2dcb6'; g.beginPath(); g.arc(183, 70, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#697e7c'; g.beginPath(); g.moveTo(0, 146); g.lineTo(55, 86); g.lineTo(106, 148); g.lineTo(164, 105); g.lineTo(256, 166); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
    g.fillStyle = '#2c4d4c'; g.beginPath(); g.moveTo(0, 190); g.lineTo(78, 150); g.lineTo(145, 202); g.lineTo(225, 147); g.lineTo(256, 171); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
  }, true);
  picture.wrapS = picture.wrapT = THREE.ClampToEdgeWrapping;
  const reflection = texture((g, n) => {
    const grad = g.createLinearGradient(0, 0, n, n);
    grad.addColorStop(0, '#20272c'); grad.addColorStop(0.4, '#10161b'); grad.addColorStop(0.45, '#1e252b'); grad.addColorStop(1, '#080c10');
    g.fillStyle = grad; g.fillRect(0, 0, n, n);
  }, true);
  screenOn = new THREE.MeshStandardMaterial({ map: picture, emissiveMap: picture, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.05, envMapIntensity: 0.45 });
  screenOff = new THREE.MeshStandardMaterial({ map: reflection, roughness: 0.16, metalness: 0.12, envMapIntensity: 0.65 });
}
function canDress(g) { return !!g && itemColors(g.userData.type, g.userData.opts); }
function apply(g) {
  const o = g.userData.opts || {}, key = JSON.stringify([o.c, o.l, o.fabricType, o.upholsteryColor, o.screenOn]);
  if (applied.get(g) === key) return;
  if (canDress(g)) {
    paintItem(g, o.c, o.l);
    g.traverse(m => {
      if (m.isMesh && (m.userData.fab === 'main' || m.userData.fab === 'dark')) { metricUV(m.geometry); m.material = upholstery(o, m.userData.fab, defaultFabric(g)); }
    });
  }
  if (g.userData.tv) {
    tvMaterials();
    g.traverse(m => {
      if (!m.isMesh || !(m.userData.appearanceScreen || m.material === M.screen)) return;
      m.userData.appearanceScreen = true; m.material = o.screenOn === false ? screenOff : screenOn;
    });
  }
  applied.set(g, key);
}
function edit(values, live) { // live: mens fargevelgeren dras; angresteget lagres når den slippes
  if (!sel || sel.userData.locked || !items.includes(sel)) return;
  sel.userData.opts = Object.assign({}, sel.userData.opts, values);
  applied.delete(sel); apply(sel); if (!live) commit(); panelKey = '';
}
/* ---------- knappene i møbelkortet (index.html #lookRow): stofftype og TV-skjerm som brikker, egen farge som en fargevelger
   etter stoffargene, og tilbakestill. Resten av kortet (farger, bein, snu, lås …) er i editor.js ---------- */
function chip(parent, text, on) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = text; b.setAttribute('aria-pressed', 'false');
  b.onclick = on; parent.appendChild(b); return b;
}
const pressed = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false');
function makeControls() {
  row = document.getElementById('lookRow');
  fabricsEl = document.getElementById('selFabrics'); fabricsEl.setAttribute('aria-label', tr('look.fabric'));
  fabricBtns = Object.fromEntries(Object.keys(fabrics).map(k => [k, chip(fabricsEl, tr('look.' + k), () => edit({ fabricType: k }))]));
  screenEl = document.getElementById('selScreen'); screenEl.setAttribute('aria-label', tr('look.screen'));
  screenBtns = { on: chip(screenEl, tr('look.screenOn'), () => edit({ screenOn: true })), off: chip(screenEl, tr('look.screenOff'), () => edit({ screenOn: false })) };
  tintInput = document.createElement('input'); tintInput.type = 'color'; tintInput.title = tr('swatch.custom'); tintInput.setAttribute('aria-label', tr('swatch.custom'));
  tintInput.addEventListener('input', () => edit({ upholsteryColor: tintInput.value }, true));
  tintInput.addEventListener('change', () => commit());
  document.getElementById('selSwatches').appendChild(tintInput);
  const reset = document.getElementById('lookReset'); reset.textContent = tr('look.reset');
  reset.onclick = () => edit(canDress(sel) ? { c: 'mork', l: 'roykt', fabricType: null, upholsteryColor: null } : { screenOn: true }); // null: møbelets eget stoff
}
export function appearanceFrame() {
  items.forEach(g => { if (canDress(g) || g.userData.tv) apply(g); });
  if (!row) makeControls();
  const eligible = !!sel && items.includes(sel) && !sel.userData.locked && (canDress(sel) || sel.userData.tv);
  row.hidden = !eligible; tintInput.hidden = !eligible || !canDress(sel);
  if (!eligible) { panelKey = ''; return; }
  const o = sel.userData.opts || {}, key = sel.userData.id + '|' + JSON.stringify(o);
  if (key === panelKey) return; panelKey = key;
  const dress = canDress(sel), type = fabrics[o.fabricType] ? o.fabricType : defaultFabric(sel), tint = /^#[0-9a-f]{6}$/i.test(o.upholsteryColor || '') ? o.upholsteryColor : '';
  fabricsEl.hidden = !dress; screenEl.hidden = !sel.userData.tv;
  Object.entries(fabricBtns).forEach(([k, b]) => pressed(b, k === type));
  pressed(screenBtns.on, o.screenOn !== false); pressed(screenBtns.off, o.screenOn === false);
  tintInput.value = tint || (COLORS[o.c] || COLORS.mork).ui; tintInput.classList.toggle('on', !!tint);
  if (dress) markSel(tint ? null : (COLORS[o.c] ? o.c : 'mork')); // med egen farge er ingen av stoffargene valgt
}

