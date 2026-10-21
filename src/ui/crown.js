// Kronen: valgene for et møbel i en liten bue rett over det (Farge, Snu, Juster, Lås, Slett, Mer), som i Canva og Figma.
// Den åpnes med høyreklikk på et møbel (eller hold inne på berøringsskjerm); venstreklikk er bare for å velge og flytte.
// Den følger møbelet og kameraet hver frame, skjules mens du drar eller snur, og lukkes av neste vanlige klikk eller trykk
// utenfor den, Esc, eller når et annet møbel blir valgt. «Farge» åpner en stripe med stoffarger og bein; «Mer» viser det
// vanlige møbelkortet (vinkel, speilvend …). Knappene trykker på knappene i møbelkortet, så logikken er den samme.
// Høyreklikk på et møbel slår på Velg om det var av, og velger møbelet.
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import { buildToggle, drag, isPlacing, moveToggle, ray, rdrag, sel, select, selBox, setMoveMode, setNdc, visibleChain } from '../editor.js';
import { items as allItems } from '../items.js';
import { camera, renderer } from '../scene.js';

const $ = id => document.getElementById(id);
const editorEl = $('editor'), cv = renderer.domElement;
const I = {
  colour: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  turn: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
  align: '<path d="M12 3v18M7 8H4v8h3M17 8h3v8h-3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};
const svg = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

const root = document.createElement('div'); root.className = 'crown'; root.hidden = true; root.setAttribute('role', 'toolbar');
editorEl.appendChild(root);
let key = '', stripe = null, openFor = null; // openFor: møbelet kronen er åpnet for

// valgene for møbelet som er valgt; et låst møbel har bare «Lås opp» og «Mer»
function items() {
  const locked = !!sel.userData.locked, more = { id: 'more', icon: I.more, label: tr('crown.more'), on: toggleDetails, pressed: editorEl.classList.contains('sel-details') };
  if (locked) return [{ id: 'unlock', icon: I.unlock, label: tr('sel.unlock'), on: () => $('lockBtn').click() }, more];
  const out = [];
  if (!$('selSwatches').hidden) out.push({ id: 'colour', icon: I.colour, label: tr('wheel.colour'), on: toggleStripe, pressed: !!stripe });
  out.push({ id: 'turn', icon: I.turn, label: tr('crown.turn'), on: () => $('rotBtn').click(), keep: true });
  out.push({ id: 'align', icon: I.align, label: tr('align.btn'), on: () => $('alignBtn').click() });
  out.push({ id: 'lock', icon: I.lock, label: tr('sel.lock'), on: () => $('lockBtn').click() });
  out.push({ id: 'delete', icon: I.trash, label: tr('sel.delete'), on: () => $('delBtn').click() });
  out.push(more);
  return out;
}
function toggleDetails() { editorEl.classList.toggle('sel-details'); key = ''; }
function toggleStripe() { if (stripe) { stripe.remove(); stripe = null; } else buildStripe(); key = ''; }

// stripen: stoffarger (og bein på møbler som har det), som kopier av fargeknappene i møbelkortet
function buildStripe() {
  stripe = document.createElement('div'); stripe.className = 'crown-stripe';
  const row = (srcId, label) => {
    const src = [...$(srcId).querySelectorAll('button.swatch')]; if (!src.length || $(srcId).hidden) return;
    const r = document.createElement('div'); r.className = 'crown-row'; r.setAttribute('aria-label', label);
    src.forEach(s => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'crown-sw' + (s.classList.contains('leg') ? ' leg' : '');
      b.style.setProperty('--sw', s.style.getPropertyValue('--sw')); b.title = s.title; b.setAttribute('aria-label', s.title);
      const mark = () => b.classList.toggle('on', s.getAttribute('aria-pressed') === 'true'); mark();
      b.onclick = () => { s.click(); r.querySelectorAll('.crown-sw').forEach(x => x.mark()); };
      b.mark = mark; r.appendChild(b);
    });
    stripe.appendChild(r);
  };
  row('selSwatches', tr('wheel.colour')); row('selLegs', tr('cat.legs'));
  // stoff og utseende (appearance.js): panelet er skjult mens kronen er åpen, til du ber om det her
  const b = document.createElement('button'); b.type = 'button'; b.className = 'crown-look'; b.textContent = tr('wheel.material');
  b.onclick = () => editorEl.classList.add('wheel-look'); stripe.appendChild(b);
  root.appendChild(stripe);
}

// knappene i en bue over et punkt (fra venstre til høyre); bygges på nytt bare når valget eller tilstanden endres
function build() {
  if (sel.userData.locked && stripe) { stripe.remove(); stripe = null; } // låst: ingen farger
  const list = items(), n = list.length;
  root.querySelectorAll('.crown-btn').forEach(b => b.remove());
  root.setAttribute('aria-label', sel.userData.name);
  // jevn avstand sidelengs, og høyest i midten (en flat bue), så knappene aldri ligger oppå hverandre
  const gap = innerWidth <= 700 ? 54 : 62, half = (n - 1) / 2, lift = 26;
  list.forEach((it, i) => {
    const u = half ? (i - half) / half : 0, b = document.createElement('button');
    b.type = 'button'; b.className = 'crown-btn' + (it.pressed ? ' on' : ''); b.innerHTML = svg(it.icon) + `<span>${it.label}</span>`;
    b.style.left = (i - half) * gap + 'px'; b.style.top = -(34 + lift * (1 - u * u)) + 'px';
    if (it.pressed !== undefined) b.setAttribute('aria-pressed', it.pressed ? 'true' : 'false');
    b.onclick = () => { it.on(); key = ''; };
    root.appendChild(b);
  });
  if (stripe) { stripe.style.top = -(34 + lift + 40) + 'px'; root.appendChild(stripe); }
  root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
}

/* ---------- hver frame (main.js): vis, skjul og følg møbelet ---------- */
const _v = new THREE.Vector3();
let last = null;
function crownFrame() {
  const busy = !!drag || !!rdrag || isPlacing() || !$('alignBar').hidden || !$('seatBar').hidden;
  if (openFor && (sel !== openFor || buildToggle.checked)) openFor = null;
  const active = !!openFor && !editorEl.classList.contains('fp');
  editorEl.classList.toggle('crown-on', active);
  if (!active) { if (last) { editorEl.classList.remove('sel-details', 'wheel-look'); if (stripe) { stripe.remove(); stripe = null; } last = null; } root.hidden = true; return; }
  if (sel !== last) { if (stripe) { stripe.remove(); stripe = null; } editorEl.classList.remove('sel-details'); last = sel; key = ''; }
  if (busy) { root.hidden = true; return; }
  const k = sel.uuid + '|' + !!sel.userData.locked + '|' + $('selSwatches').hidden + '|' + !!stripe + '|' + editorEl.classList.contains('sel-details');
  if (k !== key) { key = k; build(); }
  // over midten av toppen av møbelet, på skjermen; ikke oppe i verktøylinjene og ikke utenfor kantene
  _v.set((selBox.min.x + selBox.max.x) / 2, selBox.max.y, (selBox.min.z + selBox.max.z) / 2).project(camera);
  const r = cv.getBoundingClientRect(), w = Math.max(...[...root.querySelectorAll('.crown-btn')].map(b => Math.abs(parseFloat(b.style.left)))) + 34;
  if (_v.z > 1) { root.hidden = true; return; } // bak kameraet
  const x = Math.min(Math.max(r.left + (_v.x + 1) / 2 * r.width, w + 8), innerWidth - w - 8);
  const y = Math.max(r.top + (1 - _v.y) / 2 * r.height, stripe ? 250 : 170);
  root.style.left = x + 'px'; root.style.top = y + 'px'; root.hidden = false;
}

/* ---------- åpne: høyreklikk på et møbel, eller hold inne på berøringsskjerm ---------- */
function itemAt(x, y) {
  setNdc({ clientX: x, clientY: y });
  const h = ray.intersectObjects(allItems, true).find(h => !h.object.isSprite && visibleChain(h.object)); if (!h) return null;
  let o = h.object; while (o && !o.userData.movable) o = o.parent; return o || null;
}
function openCrown(o) { if (!moveToggle.checked) setMoveMode(true); select(o); openFor = o; key = ''; }
const canOpen = () => !buildToggle.checked && !editorEl.classList.contains('fp');
let rdown = null, hold = null;
window.addEventListener('pointerdown', e => {
  // vanlig klikk eller trykk utenfor: lukk (ikke i møbelkortet fra «Mer» eller stoffpanelet, de hører til kronen)
  if (openFor && e.button !== 2 && !root.contains(e.target) && !e.target.closest?.('#moveBar, .appearance-panel')) openFor = null;
  if (e.target !== cv) return;
  if (e.button === 2) { rdown = { x: e.clientX, y: e.clientY }; return; }
  if (e.pointerType === 'touch' && canOpen()) { // hold inne et halvt sekund uten å flytte fingeren
    clearTimeout(hold && hold.t);
    hold = { x: e.clientX, y: e.clientY, id: e.pointerId };
    hold.t = setTimeout(() => { const p = hold; hold = null; const o = p && itemAt(p.x, p.y); if (o) openCrown(o); }, 500);
  }
}, true);
window.addEventListener('pointermove', e => { if (hold && e.pointerId === hold.id && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) { clearTimeout(hold.t); hold = null; } });
window.addEventListener('pointerup', () => { if (hold) { clearTimeout(hold.t); hold = null; } });
window.addEventListener('pointercancel', () => { if (hold) { clearTimeout(hold.t); hold = null; } });
cv.addEventListener('contextmenu', e => {
  const d = rdown; rdown = null;
  if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || !canOpen()) return; // høyre-dra flytter kameraet
  const o = itemAt(e.clientX, e.clientY); if (!o) return;
  e.preventDefault(); openCrown(o);
});

export { crownFrame, openCrown };
