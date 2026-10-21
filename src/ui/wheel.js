// Hjulmenyen (oppsettet «Wheel», valgfritt ved siden av det klassiske): verktøykanten, vinkelknappene og møbelkortet tas
// bort, og en kakemeny (som i Blender og The Sims) gir resten: Møbler, Bygg, Visning, Mål, Lyd og Farger. Hvert valg er et
// kakestykke med ikon og tekst, alltid på samme plass, og retningen fra midten bestemmer valget, så hele stykket er
// treffområdet. Åpnes med høyreklikk på et tomt sted (pek og klikk), ved å holde inne høyreknappen (pek og slipp), ved å
// holde fingeren inne på telefon (dra og slipp), eller med den runde knappen nederst. På et møbel åpner høyreklikk kronen
// (ui/crown.js). Vegger, trinn, grafikk og skygger står som knapper øverst som før. Hjulet trykker på de vanlige
// (skjulte) knappene, så logikken er den samme.
import { t as tr } from '../i18n.js';
import { buildToggle, moveToggle, pick, sel, setBuildMode, setMoveMode } from '../editor.js';
import { controls, renderer } from '../scene.js';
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
  measure: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  colours: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  dukke: '<path d="M4 10l8-6 8 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9 20v-6h6v6"/>',
  oven: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  inne: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6l-3 6M12 14l3 6M8 11h8"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  wheel: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="1.7"/><circle cx="19" cy="9.5" r="1.7"/><circle cx="16.5" cy="18.5" r="1.7"/><circle cx="7.5" cy="18.5" r="1.7"/><circle cx="5" cy="9.5" r="1.7"/>',
};
const svg = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

/* ---------- selve hjulet: kakestykker rundt et nav ---------- */
const R = 112, R0 = 36, REACH = R * 1.9; // ytre og indre radius, og hvor langt ut retningen fortsatt gjelder
const root = document.createElement('div'); root.className = 'wheel'; root.hidden = true; root.setAttribute('role', 'menu');
editorEl.appendChild(root);
let stack = [], ox = 0, oy = 0, cx = 0, cy = 0, hi = -1, held = null; // held: pekeren som holdes inne (dra og slipp)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// valget i retningen fra midten (-1 i navet eller langt utenfor)
function dirIndex(x, y) {
  const n = stack[stack.length - 1].items.length, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
  if (d < R0 - 4 || d > REACH) return -1;
  const a = Math.atan2(dy, dx) * 180 / Math.PI + 90;
  return ((Math.round(a / (360 / n)) % n) + n) % n;
}
function render() {
  const { items, label } = stack[stack.length - 1], n = items.length, size = 2 * R + 12, half = size / 2, sub = stack.length > 1;
  cx = clamp(ox, half + 8, innerWidth - half - 8); cy = clamp(oy, half + 8, innerHeight - half - 8);
  root.style.left = cx + 'px'; root.style.top = cy + 'px'; root.style.width = root.style.height = size + 'px';
  const P = (r, deg) => [half + r * Math.cos(deg * Math.PI / 180), half + r * Math.sin(deg * Math.PI / 180)];
  let g = '';
  items.forEach((it, i) => {
    const c = -90 + i * 360 / n, a0 = c - 180 / n + 1, a1 = c + 180 / n - 1, big = a1 - a0 > 180 ? 1 : 0;
    const [x0, y0] = P(R, a0), [x1, y1] = P(R, a1), [x2, y2] = P(R0, a1), [x3, y3] = P(R0, a0), [lx, ly] = P((R + R0) / 2 + 2, c);
    g += `<g class="wg${it.active ? ' on' : ''}" data-i="${i}" role="menuitem" aria-label="${esc(it.label)}">`
      + `<path class="wedge" d="M${x0} ${y0}A${R} ${R} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${R0} ${R0} 0 ${big} 0 ${x3} ${y3}Z"/>`
      + `<g class="wicon" transform="translate(${lx - 11} ${ly - 21})">${svg(it.icon)}</g>`
      + `<text class="wlabel" x="${lx}" y="${ly + 16}">${esc(it.label)}</text></g>`;
  });
  const hub = sub
    ? `<g class="hub back" role="button" aria-label="${esc(tr('wheel.back'))}"><circle cx="${half}" cy="${half}" r="${R0 - 3}"/><g class="wicon" transform="translate(${half - 11} ${half - 19})">${svg(I.back)}</g><text x="${half}" y="${half + 14}">${esc(label)}</text></g>`
    : `<g class="hub"><circle cx="${half}" cy="${half}" r="${R0 - 3}"/><text x="${half}" y="${half + 4}">${esc(label)}</text></g>`;
  root.innerHTML = `<svg class="pie" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g class="spin">${g}${hub}</g></svg>`;
  root.setAttribute('aria-label', label);
  hi = -1;
}
function setHi(i) {
  if (i === hi) return; hi = i;
  root.querySelectorAll('.wg').forEach((w, k) => w.classList.toggle('hi', k === i));
}
function activate(i) {
  const it = stack[stack.length - 1].items[i]; if (!it) return;
  if (it.sub) { stack.push({ items: it.sub(), label: it.label }); render(); return; }
  close(); it.on();
}
function back() { if (stack.length > 1) { stack.pop(); render(); } }

function open(x, y, items, label, holdId) {
  ox = x; oy = y; stack = [{ items, label }]; held = holdId == null ? null : holdId;
  root.hidden = false; render();
  root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
}
function close() { if (root.hidden) return; root.hidden = true; stack = []; held = null; hi = -1; }
const isOpen = () => !root.hidden;

// mens hjulet er åpent: retningen fra midten lyser opp et stykke; et trykk innenfor rekkevidden velger det (navet går
// tilbake fra et under-hjul), et trykk lenger ute eller på en annen knapp lukker hjulet og går videre
let fabClose = false;
window.addEventListener('pointermove', e => { if (isOpen()) setHi(dirIndex(e.clientX, e.clientY)); });
window.addEventListener('pointerdown', e => {
  if (!isOpen() || e.pointerId === held) return;
  const d = Math.hypot(e.clientX - cx, e.clientY - cy), onFab = !!e.target.closest?.('.wheel-fab');
  if (d > REACH || onFab || (e.target !== cv && !root.contains(e.target))) { fabClose = onFab; close(); return; }
  e.preventDefault(); e.stopPropagation();
  if (d < R0 - 4) { back(); return; }
  const i = dirIndex(e.clientX, e.clientY); if (i >= 0) activate(i);
}, true);
// dra og slipp: når knappen eller fingeren som åpnet hjulet slippes over et stykke, velges det; ellers blir hjulet stående
window.addEventListener('pointerup', e => {
  if (!isOpen() || e.pointerId !== held) return;
  held = null;
  const i = dirIndex(e.clientX, e.clientY);
  if (i >= 0) activate(i);
}, true);
window.addEventListener('keydown', e => {
  if (!isOpen()) return;
  const n = stack[stack.length - 1].items.length;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); return; }
  if (e.key === 'Backspace' && stack.length > 1) { e.preventDefault(); back(); return; }
  if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
    e.preventDefault(); e.stopImmediatePropagation();
    setHi(((hi < 0 ? -1 : hi) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + n) % n);
  }
  if ((e.key === 'Enter' || e.key === ' ') && hi >= 0) { e.preventDefault(); e.stopImmediatePropagation(); activate(hi); }
}, true);
window.addEventListener('resize', close);
cv.addEventListener('wheel', close, { passive: true });

/* ---------- innholdet: seks valg, alltid på samme plass (med klokka fra toppen) ---------- */
function mainItems() {
  return [
    { icon: I.furniture, label: tr('rail.furniture'), active: pressed(rail('furniture')), on: () => rail('furniture').click() },
    { icon: I.build, label: tr('rail.build'), active: buildToggle.checked, on: () => { if (buildToggle.checked) { setBuildMode(false); setMoveMode(true); } else { setMoveMode(false); setBuildMode(true); } } },
    { icon: I.view, label: tr('wheel.view'), sub: () => [...$('camChips').querySelectorAll('button')].map(b => ({ icon: I[b.id.replace('cam-', '')] || I.view, label: b.title || b.textContent.trim(), active: pressed(b), on: () => b.click() })) },
    { icon: I.measure, label: tr('rail.measure'), active: pressed(rail('measure')), on: () => rail('measure').click() },
    { icon: I.sound, label: tr('rail.sound'), active: pressed(rail('sound')), on: () => { rail('sound').click(); if (!buildToggle.checked) setMoveMode(true); } },
    { icon: I.colours, label: tr('rail.colours'), active: pressed(rail('colours')), on: () => rail('colours').click() },
  ];
}
const openMain = (x, y, holdId) => open(x, y, mainItems(), tr('wheel.open'), holdId);

/* ---------- hvordan hjulet åpnes (møbler har kronen i ui/crown.js, så hjulet er for alt annet) ---------- */
const wheelUi = () => editorEl.classList.contains('wheel-ui');
// det som ligger under pekeren: et møbel (utenom byggemodus) eller ingenting
function hitItem(e) { if (buildToggle.checked) return null; const h = pick(e); return h && h.obj ? h.obj : null; }
let down = null, longT = 0, rdown = null, rholdT = 0, rheld = false;
window.addEventListener('pointerdown', e => {
  if (!wheelUi() || e.target !== cv || isOpen()) return;
  // høyreknappen holdt i ro et øyeblikk på et tomt sted: hjulet for dra og slipp (kameraet står stille så lenge)
  if (e.button === 2) {
    rdown = { x: e.clientX, y: e.clientY, id: e.pointerId }; rheld = false; clearTimeout(rholdT);
    rholdT = setTimeout(() => {
      if (!rdown || hitItem({ clientX: rdown.x, clientY: rdown.y })) return;
      rheld = true; controls.enabled = false; openMain(rdown.x, rdown.y, rdown.id);
    }, 260);
    return;
  }
  if (e.button !== 0) return;
  down = { x: e.clientX, y: e.clientY, id: e.pointerId };
  clearTimeout(longT);
  // (fangefasen på window: editor.js stopper trykk på møbler før de når lerretet)
  if (e.pointerType === 'touch') longT = setTimeout(() => { // fingeren holdt inne på et tomt sted: hjulet, dra og slipp
    if (!down || hitItem({ clientX: down.x, clientY: down.y })) return;
    openMain(down.x, down.y, down.id);
  }, 500);
}, true);
window.addEventListener('pointermove', e => {
  if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { clearTimeout(longT); down = null; }
  if (rdown && !rheld && e.pointerId === rdown.id && Math.hypot(e.clientX - rdown.x, e.clientY - rdown.y) > 6) { clearTimeout(rholdT); rdown = null; } // høyre-dra: kameraet
});
const endRight = () => { clearTimeout(rholdT); if (rheld) setTimeout(() => { controls.enabled = true; }, 0); };
window.addEventListener('pointerup', () => { clearTimeout(longT); down = null; endRight(); });
window.addEventListener('pointercancel', () => { clearTimeout(longT); down = null; endRight(); rdown = null; rheld = false; });
cv.addEventListener('contextmenu', e => {
  if (!wheelUi()) return;
  e.preventDefault();
  const d = rdown, wasHeld = rheld; rdown = null; rheld = false;
  if (wasHeld || !d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return; // holdt (allerede åpent) eller høyre-dra
  if (hitItem(e)) return; // møbel: kronen
  openMain(e.clientX, e.clientY);
});

/* ---------- valget mellom oppsettene ---------- */
const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'wheel-fab'; fab.innerHTML = svg(I.wheel);
fab.setAttribute('aria-label', tr('wheel.open')); fab.title = tr('wheel.open');
fab.onclick = () => { if (fabClose) { fabClose = false; return; } const r = fab.getBoundingClientRect(); openMain(r.left + r.width / 2, r.top - 130); };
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
// stoff/skjerm-panelet (appearance.js) vises bare etter «Fabric and look» i kronen, og forsvinner når møbelet ikke lenger er valgt
document.addEventListener('settle:mode', () => { if (!sel) editorEl.classList.remove('wheel-look'); });
window.addEventListener('pointerup', () => setTimeout(() => { if (!sel) editorEl.classList.remove('wheel-look'); }, 0));

let start = 'classic'; try { start = localStorage.getItem(KEY) === 'wheel' ? 'wheel' : 'classic'; } catch (_) {}
editorEl.classList.toggle('wheel-ui', start === 'wheel'); labelUiBtn(start === 'wheel');

export { openMain, close as closeWheel };
