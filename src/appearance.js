import * as THREE from 'three';
import { items } from './items.js';
import { sel } from './editor.js';
import { itemColors } from './catalog.js';
import { COLORS, LEGS, M, paintItem } from './materials.js';
import { commit } from './history.js';
import { editorEl } from './session.js';

const fabrics = {
  woven: { name: 'Woven textile', roughness: 0.93, bump: 0.0007 },
  linen: { name: 'Linen', roughness: 0.96, bump: 0.0012 },
  boucle: { name: 'Boucle', roughness: 1, bump: 0.0028 },
  velvet: { name: 'Velvet', roughness: 0.72, bump: 0.0003 },
  leather: { name: 'Leather', roughness: 0.4, bump: 0.0007 },
};
const textures = new Map(), materials = new Map(), applied = new WeakMap();
let panel, title, fabricInput, colourInput, tintInput, legInput, tvInput, sofaFields, tvFields, panelKey = '';
let screenOn, screenOff;
function texture(draw, srgb = false) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  draw(c.getContext('2d'), 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.encoding = THREE.sRGBEncoding;
  return t;
}
function fabricTexture(type) {
  if (textures.has(type)) return textures.get(type);
  let seed = 619;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const bump = texture((g, n) => {
    const image = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let v = 128 + (random() - 0.5) * 26;
      if (type === 'woven') v += (x % 6 < 2 ? 32 : -12) + (y % 6 < 2 ? 24 : -10);
      if (type === 'linen') v += Math.sin(x * 1.3 + Math.sin(y * 0.05)) * 29 + Math.sin(y * 1.1) * 20;
      if (type === 'boucle') v += Math.sin(x * 0.55) * Math.sin(y * 0.55) * 85;
      if (type === 'velvet') v = 128 + (random() - 0.5) * 12;
      if (type === 'leather') v += Math.sin(x * 0.7 + Math.sin(y * 0.3)) * 20;
      const i = (y * n + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.max(0, Math.min(255, v)); image.data[i + 3] = 255;
    }
    g.putImageData(image, 0, 0);
  });
  bump.repeat.set(type === 'boucle' ? 4 : 7, type === 'boucle' ? 4 : 7);
  const colour = texture((g, n) => {
    g.fillStyle = '#f8f8f8'; g.fillRect(0, 0, n, n);
    g.globalAlpha = type === 'boucle' ? 0.16 : 0.07; g.drawImage(bump.image, 0, 0);
  }, true);
  colour.repeat.copy(bump.repeat);
  const result = { bump, colour }; textures.set(type, result); return result;
}
function upholstery(o, role) {
  const type = fabrics[o.fabricType] ? o.fabricType : 'woven';
  const colourKey = COLORS[o.c] ? o.c : 'mork';
  const tint = /^#[0-9a-f]{6}$/i.test(o.upholsteryColor || '') ? o.upholsteryColor : '';
  const key = [type, colourKey, tint, role].join('|');
  if (materials.has(key)) return materials.get(key);
  const mat = COLORS[colourKey][role].clone(), spec = fabrics[type], maps = fabricTexture(type);
  if (tint) {
    mat.color.set(tint).convertSRGBToLinear();
    if (role === 'dark') mat.color.multiplyScalar(0.82);
  }
  mat.map = maps.colour; mat.normalMap = null; mat.roughnessMap = null;
  mat.bumpMap = maps.bump; mat.bumpScale = spec.bump;
  mat.roughness = spec.roughness; mat.metalness = 0; mat.envMapIntensity = 0.5;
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
      if (m.isMesh && (m.userData.fab === 'main' || m.userData.fab === 'dark')) m.material = upholstery(o, m.userData.fab);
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
function edit(values) {
  if (!sel || sel.userData.locked || !items.includes(sel)) return;
  sel.userData.opts = Object.assign({}, sel.userData.opts, values);
  applied.delete(sel); apply(sel); commit(); panelKey = '';
}
function makePanel() {
  const style = document.createElement('style');
  style.textContent = '.appearance-panel{position:fixed;left:88px;bottom:105px;z-index:35;width:290px;max-height:55vh;overflow:auto;background:#302720;color:#f7f0e7;border:1px solid #736253;border-radius:16px;padding:16px;box-shadow:0 8px 30px #0003;font:14px system-ui}.appearance-panel[hidden]{display:none}.appearance-panel h3{margin:0 0 12px;font:22px Georgia}.appearance-panel label{display:block;margin:10px 0 5px}.appearance-panel select,.appearance-panel input[type=color]{width:100%;min-height:36px;border-radius:7px;background:#f5eee4;color:#302720;border:1px solid #b9aa99;padding:4px}.appearance-panel button{margin-top:12px;padding:8px 12px;border-radius:8px;border:1px solid #a98b73;background:#df946d;color:#201911}.appearance-panel p{font-size:12px;line-height:1.4;color:#d8c8b8}@media(max-width:700px){.appearance-panel{left:12px;bottom:110px;width:min(290px,calc(100vw - 24px));max-height:42vh}}';
  document.head.appendChild(style);
  panel = document.createElement('section'); panel.className = 'appearance-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Furniture appearance');
  title = document.createElement('h3'); panel.appendChild(title);
  sofaFields = document.createElement('div'); panel.appendChild(sofaFields);
  function selectField(parent, name, options, change) {
    const id = 'appearance-' + name.toLowerCase().replace(/[^a-z]/g, '');
    const label = document.createElement('label'); label.htmlFor = id; label.textContent = name;
    const input = document.createElement('select'); input.id = id;
    options.forEach(([value, text]) => { const option = document.createElement('option'); option.value = value; option.textContent = text; input.appendChild(option); });
    input.onchange = () => change(input.value); parent.append(label, input); return input;
  }
  fabricInput = selectField(sofaFields, 'Fabric type', Object.entries(fabrics).map(([k, v]) => [k, v.name]), v => edit({ fabricType: v }));
  colourInput = selectField(sofaFields, 'Colour', Object.entries(COLORS).map(([k, v]) => [k, v.name]), v => edit({ c: v, upholsteryColor: null }));
  const customLabel = document.createElement('label'); customLabel.htmlFor = 'appearance-custom'; customLabel.textContent = 'Custom colour';
  tintInput = document.createElement('input'); tintInput.id = 'appearance-custom'; tintInput.type = 'color';
  tintInput.onchange = () => edit({ upholsteryColor: tintInput.value }); sofaFields.append(customLabel, tintInput);
  legInput = selectField(sofaFields, 'Leg finish', Object.entries(LEGS).map(([k, v]) => [k, v.name]), v => edit({ l: v }));
  const note = document.createElement('p'); note.textContent = 'Material previews are approximate. Changes apply only to this item.'; sofaFields.appendChild(note);
  tvFields = document.createElement('div'); panel.appendChild(tvFields);
  tvInput = selectField(tvFields, 'TV screen', [['on', 'On — landscape'], ['off', 'Off — dark glass']], v => edit({ screenOn: v === 'on' }));
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Reset appearance'; reset.onclick = () => {
    if (canDress(sel)) edit({ c: 'mork', l: 'roykt', fabricType: 'woven', upholsteryColor: null });
    else edit({ screenOn: true });
  }; panel.appendChild(reset);
  panel.addEventListener('keydown', e => e.stopPropagation());
  editorEl.appendChild(panel);
}
export function appearanceFrame() {
  items.forEach(g => { if (canDress(g) || g.userData.tv) apply(g); });
  if (!panel) makePanel();
  const eligible = !!sel && items.includes(sel) && !sel.userData.locked && (canDress(sel) || sel.userData.tv);
  panel.hidden = !eligible;
  if (!eligible) { panelKey = ''; return; }
  const o = sel.userData.opts || {}, key = sel.userData.id + '|' + JSON.stringify(o);
  if (key === panelKey) return; panelKey = key;
  title.textContent = sel.userData.name;
  sofaFields.hidden = !canDress(sel); tvFields.hidden = !sel.userData.tv;
  fabricInput.value = fabrics[o.fabricType] ? o.fabricType : 'woven';
  colourInput.value = COLORS[o.c] ? o.c : 'mork';
  tintInput.value = /^#[0-9a-f]{6}$/i.test(o.upholsteryColor || '') ? o.upholsteryColor : (COLORS[o.c] || COLORS.mork).ui;
  legInput.value = LEGS[o.l] ? o.l : 'roykt'; tvInput.value = o.screenOn === false ? 'off' : 'on';
}
