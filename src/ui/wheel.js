// Hjulmenyen (oppsettet «Wheel», valgfritt ved siden av det klassiske): det meste av knappene tas bort, og et hjul rundt
// pekeren gir det du kan gjøre der. Høyreklikk (eller hold inne på telefon) åpner hovedhjulet; klikk på et møbel åpner
// møbelhjulet. Den runde knappen nederst åpner hovedhjulet også (for tastatur og for dem som ikke vet om høyreklikket).
// Hjulet trykker på de vanlige knappene i det klassiske oppsettet (de finnes fortsatt, bare skjult), så logikken er den samme.
// Byggeverktøyene, møbelkatalogen og panelene som hører til bygging og plassering, vises som før når de er i bruk.
import { t as tr } from '../i18n.js';
import { buildToggle, moveToggle, pick, sel, select, setBuildMode, setMoveMode } from '../editor.js';
import { renderer } from '../scene.js';
import { toast } from '../toast.js';

const $ = id => document.getElementById(id);
const editorEl = $('editor'), cv = renderer.domElement, rail = k => document.querySelector(`.rail-btn[data-rail="${k}"]`);
const KEY = 'settle-ui-v1';
const pressed = el => !!el && el.getAttribute('aria-pressed') === 'true';

/* ---------- ikoner (24×24, strek) ---------- */
const I = {
  furniture: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M5 17v2M19 17v2"/>',
  build: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  view: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  walls: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 14.5h18M9 5v5M15 10v4.5M9 14.5V19"/>',
  measure: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  colours: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  dukke: '<path d="M4 10l8-6 8 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9 20v-6h6v6"/>',
  oven: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  inne: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6l-3 6M12 14l3 6M8 11h8"/>',
  opp: '<path d="M6 4h12v16H6z"/>',
  kuttet: '<path d="M6 11h12v9H6z"/><path d="M6 4h12" stroke-dasharray="2 2.5"/>',
  nede: '<path d="M6 16h12v4H6z"/><path d="M6 4h12" stroke-dasharray="2 2.5"/>',
  rotR: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
  rotL: '<path d="M4 12a8 8 0 1 0 2.34-5.66"/><path d="M4 4v5h5"/>',
  legs: '<path d="M5 8h14M7 8v12M17 8v12M9 4h6"/>',
  material: '<path d="M4 6c3-2 5 2 8 0s5-2 8 0v12c-3-2-5 2-8 0s-5-2-8 0z"/>',
  flip: '<path d="M12 3v18"/><path d="M8 7l-4 5 4 5M16 7l4 5-4 5"/>',
  align: '<path d="M12 3v18M7 8H4v8h3M17 8h3v8h-3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  snap: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4"/>',
  gfx: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
  classic: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="11" height="4" rx="1.5"/><rect x="10" y="16" width="11" height="4" rx="1.5"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  wheel: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="1.7"/><circle cx="19" cy="9.5" r="1.7"/><circle cx="16.5" cy="18.5" r="1.7"/><circle cx="7.5" cy="18.5" r="1.7"/><circle cx="5" cy="9.5" r="1.7"/>',
};
const svg = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

/* ---------- selve hjulet ---------- */
const root = document.createElement('div'); root.className = 'wheel'; root.hidden = true; root.setAttribute('role', 'menu');
const centre = document.createElement('button'); centre.type = 'button'; centre.className = 'wheel-centre';
root.appendChild(centre); editorEl.appendChild(root);
let stack = [], cx = 0, cy = 0, title = '';

// en knapp per valg rundt en sirkel (første øverst, med klokka); sub åpner et nytt hjul, keep lar hjulet stå (f.eks. snu flere ganger)
function render() {
  const { items, label } = stack[stack.length - 1];
  root.querySelectorAll('.wheel-item').forEach(b => b.remove());
  const n = items.length, r = Math.max(78, (n * 58) / (2 * Math.PI)), size = 2 * r + 64;
  root.style.width = root.style.height = size + 'px'; root.style.setProperty('--r', r + 'px');
  const pad = 8, half = size / 2;
  root.style.left = Math.min(Math.max(cx, half + pad), innerWidth - half - pad) + 'px';
  root.style.top = Math.min(Math.max(cy, half + pad), innerHeight - half - pad) + 'px';
  title = label;
  setCentre(label, stack.length > 1);
  items.forEach((it, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2, b = document.createElement('button');
    b.type = 'button'; b.className = 'wheel-item' + (it.active ? ' on' : '') + (it.swatch ? ' swatch' : '');
    b.setAttribute('role', 'menuitem'); b.setAttribute('aria-label', it.label); b.title = it.label;
    if (it.swatch) b.style.setProperty('--sw', it.swatch); else b.innerHTML = svg(it.icon);
    if (it.active) b.setAttribute('aria-pressed', 'true');
    b.style.left = half + Math.cos(a) * r + 'px'; b.style.top = half + Math.sin(a) * r + 'px';
    b.style.setProperty('--d', i * 14 + 'ms');
    const show = () => setCentre(it.label, false), hide = () => setCentre(title, stack.length > 1);
    b.addEventListener('pointerenter', show); b.addEventListener('focus', show);
    b.addEventListener('pointerleave', hide); b.addEventListener('blur', hide);
    b.onclick = () => {
      if (it.sub) { stack.push({ items: it.sub(), label: it.label, refresh: it.sub }); render(); focusFirst(); return; }
      it.on();
      if (it.keep) { const top = stack[stack.length - 1]; if (top.refresh) top.items = top.refresh(); render(); root.querySelectorAll('.wheel-item')[i]?.focus(); }
      else close();
    };
    root.appendChild(b);
  });
}
function setCentre(text, back) {
  centre.innerHTML = back ? svg(I.back) + `<span>${esc(text)}</span>` : `<span>${esc(text)}</span>`;
  centre.disabled = !back; centre.setAttribute('aria-label', back ? tr('wheel.back') : text);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
centre.onclick = () => { if (stack.length > 1) { stack.pop(); render(); focusFirst(); } };
const focusFirst = () => root.querySelector('.wheel-item')?.focus({ preventScroll: true });

function open(x, y, items, label, refresh) {
  cx = x; cy = y; stack = [{ items, label, refresh }];
  root.hidden = false; root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
  render(); focusFirst();
}
function close() { if (root.hidden) return; root.hidden = true; stack = []; }
const isOpen = () => !root.hidden;

// lukkes av et trykk utenfor (som går videre, så du kan dra med en gang), Esc, rulling og ny størrelse
let fabClose = false;
window.addEventListener('pointerdown', e => { if (isOpen() && !root.contains(e.target)) { fabClose = !!e.target.closest?.('.wheel-fab'); close(); } }, true);
window.addEventListener('keydown', e => {
  if (!isOpen()) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); return; } // bare hjulet lukkes, møbelet er fortsatt valgt
  if (e.key === 'Backspace' && stack.length > 1) { e.preventDefault(); centre.click(); return; }
  const btns = [...root.querySelectorAll('.wheel-item')], i = btns.indexOf(document.activeElement);
  if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
    e.preventDefault(); e.stopImmediatePropagation();
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    btns[(i + d + btns.length) % btns.length]?.focus();
  }
}, true);
window.addEventListener('resize', close);
cv.addEventListener('wheel', close, { passive: true });

/* ---------- innholdet ---------- */
function segItems(segId, icons) { return [...$(segId).querySelectorAll('button')].map(b => ({ icon: icons[b.dataset.m || b.dataset.g || b.dataset.s] || I.snap, label: b.textContent.trim(), active: pressed(b), on: () => b.click() })); }

function mainItems() {
  return [
    { icon: I.furniture, label: tr('rail.furniture'), active: pressed(rail('furniture')), on: () => rail('furniture').click() },
    { icon: I.build, label: tr('rail.build'), active: buildToggle.checked, on: () => { if (buildToggle.checked) { setBuildMode(false); setMoveMode(true); } else { setMoveMode(false); setBuildMode(true); } } },
    { icon: I.view, label: tr('wheel.view'), sub: () => [...$('camChips').querySelectorAll('button')].map(b => ({ icon: I[b.id.replace('cam-', '')] || I.view, label: b.title || b.textContent.trim(), active: pressed(b), on: () => b.click() })) },
    { icon: I.walls, label: tr('ed.walls'), sub: () => segItems('wallSeg', { opp: I.opp, kuttet: I.kuttet, nede: I.nede }) },
    { icon: I.measure, label: tr('rail.measure'), active: pressed(rail('measure')), on: () => rail('measure').click() },
    { icon: I.sound, label: tr('rail.sound'), active: pressed(rail('sound')), on: () => { rail('sound').click(); if (!buildToggle.checked) setMoveMode(true); } },
    { icon: I.colours, label: tr('rail.colours'), active: pressed(rail('colours')), on: () => rail('colours').click() },
    { icon: I.more, label: tr('wheel.more'), sub: () => [
      { icon: I.snap, label: tr('ed.snap'), sub: () => segItems('stepSeg', {}) },
      { icon: I.gfx, label: tr('gfx.label'), sub: () => segItems('gfxSeg', { fast: I.gfx, pretty: I.gfx }) },
      { icon: I.sun, label: tr('gfx.shadows'), active: pressed($('shadowBtn')), on: () => $('shadowBtn').click() },
      { icon: I.help, label: tr('ed.help.label'), on: () => setTimeout(() => $('helpBtn').click(), 0) },
      { icon: I.classic, label: tr('wheel.classic'), on: () => setUi('classic') },
    ] },
  ];
}
function itemItems() {
  if (!sel) return [];
  const o = sel, lock = $('lockBtn');
  if (o.userData.locked) return [{ icon: I.lock, label: tr('sel.unlock'), active: true, on: () => lock.click() }];
  const swatchSub = elId => () => [...$(elId).querySelectorAll('button.swatch')].map(b => ({ swatch: getComputedStyle(b).getPropertyValue('--sw'), label: b.title, active: pressed(b), keep: true, on: () => b.click() }));
  const out = [
    { icon: I.rotR, label: tr('sel.rotR'), keep: true, on: () => $('rotBtn').click() },
    { icon: I.rotL, label: tr('sel.rotL'), keep: true, on: () => $('rotL').click() },
  ];
  if (!$('selSwatches').hidden) {
    out.push({ icon: I.colours, label: tr('wheel.colour'), sub: swatchSub('selSwatches') });
    out.push({ icon: I.legs, label: tr('cat.legs'), sub: swatchSub('selLegs') });
  }
  if (!$('selSwatches').hidden || o.userData.tv) out.push({ icon: I.material, label: tr('wheel.material'), on: () => editorEl.classList.add('wheel-look') });
  if (!$('flipBtn').hidden) out.push({ icon: I.flip, label: tr('sel.flip'), on: () => $('flipBtn').click() });
  out.push({ icon: I.align, label: tr('align.btn'), on: () => $('alignBtn').click() });
  out.push({ icon: I.lock, label: tr('sel.lock'), on: () => lock.click() });
  out.push({ icon: I.trash, label: tr('sel.delete'), on: () => $('delBtn').click() });
  return out;
}
const openMain = (x, y) => open(x, y, mainItems(), tr('wheel.open'), mainItems);
const openItem = (x, y) => { if (sel) open(x, y, itemItems(), sel.userData.name, itemItems); };

/* ---------- hvordan hjulet åpnes ---------- */
const wheelUi = () => editorEl.classList.contains('wheel-ui');
// det som ligger under pekeren: et møbel (utenom byggemodus) eller ingenting
function hitItem(e) { if (buildToggle.checked) return null; const h = pick(e); return h && h.obj ? h.obj : null; }
let down = null, rdown = null, longT = 0, longFired = false;
window.addEventListener('pointerdown', e => {
  if (!wheelUi() || e.target !== cv) return;
  if (e.button === 2) { rdown = { x: e.clientX, y: e.clientY }; return; }
  if (e.button !== 0) return;
  down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; longFired = false;
  clearTimeout(longT);
  // (fangefasen på window: editor.js stopper trykk på møbler før de når lerretet)
  if (e.pointerType === 'touch') longT = setTimeout(() => { // hold inne: hjulet (møbelhjulet på et møbel)
    if (!down) return; longFired = true;
    const g = hitItem({ clientX: down.x, clientY: down.y });
    if (g) { select(g); openItem(down.x, down.y); } else openMain(down.x, down.y);
  }, 500);
}, true);
window.addEventListener('pointermove', e => { if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { clearTimeout(longT); down = null; } });
window.addEventListener('pointerup', e => {
  clearTimeout(longT);
  if (!down || e.pointerId !== down.id) return;
  const d = down; down = null;
  if (longFired || performance.now() - d.t > 450) return;
  // et kort trykk på et møbel (uten å dra): møbelhjulet ved pekeren, etter at editor.js har valgt møbelet
  const g = hitItem(e); if (!g) return;
  setTimeout(() => { if (sel === g) openItem(e.clientX, e.clientY); }, 0);
});
window.addEventListener('pointercancel', () => { clearTimeout(longT); down = null; });
cv.addEventListener('contextmenu', e => {
  if (!wheelUi()) return;
  e.preventDefault();
  if (!rdown || Math.hypot(e.clientX - rdown.x, e.clientY - rdown.y) > 6) return; // høyre-dra snur eller flytter kameraet
  rdown = null;
  const g = hitItem(e);
  if (g) { select(g); openItem(e.clientX, e.clientY); } else openMain(e.clientX, e.clientY);
});

/* ---------- valget mellom oppsettene ---------- */
const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'wheel-fab'; fab.innerHTML = svg(I.wheel);
fab.setAttribute('aria-label', tr('wheel.open')); fab.title = tr('wheel.open');
fab.onclick = () => { if (fabClose) { fabClose = false; return; } const r = fab.getBoundingClientRect(); openMain(r.left + r.width / 2, r.top - 110); };
editorEl.appendChild(fab);
const uiBtn = $('uiBtn');
function setUi(mode) {
  const on = mode === 'wheel';
  editorEl.classList.toggle('wheel-ui', on); editorEl.classList.remove('wheel-look'); close();
  labelUiBtn(on); keepSelect();
  try { localStorage.setItem(KEY, mode); } catch (_) {}
  if (on) toast(matchMedia('(pointer: coarse)').matches ? tr('wheel.hintTouch') : tr('wheel.hint'));
}
function labelUiBtn(on) { const t = on ? tr('wheel.classic') : tr('wheel.try'); uiBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); uiBtn.title = t; uiBtn.setAttribute('aria-label', t); }
// i hjul-oppsettet er Velg alltid på (møblene kan klikkes rett på), unntatt mens du bygger eller går rundt i rommet
let keeping = false;
function keepSelect() {
  if (keeping || !wheelUi() || editorEl.classList.contains('fp')) return;
  keeping = true;
  const m = moveToggle.checked, b = buildToggle.checked;
  if (!m && !b) setMoveMode(true); else if (m && b) setMoveMode(false);
  keeping = false;
}
document.addEventListener('settle:mode', keepSelect);
new MutationObserver(keepSelect).observe(editorEl, { attributes: true, attributeFilter: ['class'] });
uiBtn.onclick = () => setUi(wheelUi() ? 'classic' : 'wheel');
// stoff/skjerm-panelet (appearance.js) vises bare etter «Material» i hjulet, og forsvinner når møbelet ikke lenger er valgt
document.addEventListener('settle:mode', () => { if (!sel) editorEl.classList.remove('wheel-look'); });
window.addEventListener('pointerup', () => setTimeout(() => { if (!sel) editorEl.classList.remove('wheel-look'); }, 0));

let start = 'classic'; try { start = localStorage.getItem(KEY) === 'wheel' ? 'wheel' : 'classic'; } catch (_) {}
editorEl.classList.toggle('wheel-ui', start === 'wheel'); labelUiBtn(start === 'wheel');

export { openMain, openItem, close as closeWheel };
