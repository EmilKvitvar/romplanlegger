// Rammen rundt 3D-vinduet i fullskjerm: verktøykanten til venstre, panelet til høyre,
// nedtrekkene øverst (vegger og trinn), kameravinklene nederst, zoom og hjelp.
import { t as tr } from '../i18n.js';
import { freeView, views } from '../camera.js';
import { setBuildMode, setMoveMode } from '../editor.js';
import { persist } from '../history.js';
import { P } from '../project.js';
import { camera, controls } from '../scene.js';
import { writeProjects } from '../storage.js';
import { clamp } from '../util.js';
import { ensureThumbs } from './catalog-panel.js';

const $ = id => document.getElementById(id);
const moveToggle = $('moveToggle'), buildToggle = $('buildToggle'), dimToggle = $('dimToggle');
const panel = $('edPanel'), panelTitle = $('panelTitle');
const narrow = window.matchMedia('(max-width:700px)');
const rail = Object.fromEntries([...document.querySelectorAll('.rail-btn')].map(b => [b.dataset.rail, b]));

/* --- panelet: møbler eller farger --- */
const KEY = 'settle-panel-v1';
let state = { open: !narrow.matches, tab: 'furniture' };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && !narrow.matches) state = Object.assign(state, s); } catch (_) {}
function showPanel(open, tab) {
  if (tab) state.tab = tab;
  state.open = open;
  panel.hidden = !open;
  $('editor').classList.toggle('panel-open', open); // mål, zoom og gå-knapper flytter seg til venstre for panelet
  panel.querySelectorAll('.panel-body').forEach(b => { b.hidden = b.dataset.tab !== state.tab; });
  panelTitle.textContent = tr(state.tab === 'colours' ? 'rc.title' : 'cat.furniture');
  if (open && state.tab === 'furniture') ensureThumbs();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  syncRail();
}
$('panelClose').onclick = () => showPanel(false);
document.addEventListener('settle:showstage', () => { if (narrow.matches) showPanel(false); });

/* --- verktøykanten --- */
function syncRail() {
  const press = (k, on) => rail[k].setAttribute('aria-pressed', on ? 'true' : 'false');
  press('select', moveToggle.checked && !buildToggle.checked);
  press('build', buildToggle.checked);
  press('furniture', state.open && state.tab === 'furniture');
  press('colours', state.open && state.tab === 'colours');
  press('measure', dimToggle.checked);
}
document.addEventListener('settle:mode', syncRail);
rail.select.onclick = () => {
  if (moveToggle.checked && !buildToggle.checked) setMoveMode(false); // av igjen: bare se og gå rundt
  else { setBuildMode(false); setMoveMode(true); }
};
rail.build.onclick = () => {
  if (buildToggle.checked) setBuildMode(false);
  else { setMoveMode(false); setBuildMode(true); }
};
rail.furniture.onclick = () => showPanel(!(state.open && state.tab === 'furniture'), 'furniture');
rail.colours.onclick = () => showPanel(!(state.open && state.tab === 'colours'), 'colours');
rail.measure.onclick = () => { dimToggle.checked = !dimToggle.checked; dimToggle.dispatchEvent(new Event('change')); syncRail(); };

/* --- nedtrekk: vegger (Oppe/Kuttet/Nede) og trinn (Fritt/1/5/10 cm) --- */
const dds = [...document.querySelectorAll('.dd')];
function closeDDs(except) { dds.forEach(d => { if (d === except) return; d.querySelector('.dd-menu').hidden = true; d.querySelector('.dd-btn').setAttribute('aria-expanded', 'false'); }); }
function syncDD(d) { const on = d.querySelector('.dd-menu [aria-pressed="true"]'); d.querySelector('.dd-val').textContent = on ? on.textContent : ''; }
dds.forEach(d => {
  const btn = d.querySelector('.dd-btn'), menu = d.querySelector('.dd-menu');
  btn.onclick = () => { const open = menu.hidden; closeDDs(d); menu.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
  menu.addEventListener('click', e => { if (e.target.closest('button')) { syncDD(d); closeDDs(); } });
});
setTimeout(() => dds.forEach(syncDD), 0); // etter at vegg- og trinnknappene har fått startverdiene sine

/* --- zoom og hjelp --- */
function zoom(f) {
  freeView();
  const off = camera.position.clone().sub(controls.target);
  off.setLength(clamp(off.length() * f, controls.minDistance, controls.maxDistance));
  camera.position.copy(controls.target).add(off); controls.update();
}
$('zoomIn').onclick = () => zoom(0.8);
$('zoomOut').onclick = () => zoom(1.25);
const helpBtn = $('helpBtn'), helpBox = $('helpBox');
helpBtn.onclick = () => { helpBox.hidden = !helpBox.hidden; helpBtn.setAttribute('aria-expanded', helpBox.hidden ? 'false' : 'true'); };

document.addEventListener('click', e => {
  if (!e.target.closest('.dd')) closeDDs();
  if (!helpBox.hidden && !e.target.closest('#helpBox,#helpBtn')) { helpBox.hidden = true; helpBtn.setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDDs(); helpBox.hidden = true; } });

/* --- romnavnet øverst: klikk for å gi nytt navn --- */
$('projName').onclick = () => {
  const btn = $('projName'), h1 = $('projTitle');
  const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 40; inp.className = 'name-in'; inp.value = P.name;
  inp.setAttribute('aria-label', tr('home.newName'));
  btn.hidden = true; btn.after(inp); inp.focus(); inp.select();
  let done = false;
  const finish = ok => {
    if (done) return; done = true;
    const v = inp.value.trim();
    if (ok && v) { P.name = v.slice(0, 40); h1.textContent = P.name; persist(); writeProjects(); }
    inp.remove(); btn.hidden = false;
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); e.stopPropagation(); });
  inp.addEventListener('blur', () => finish(true));
};

/* --- ikoner på kameraknappene --- */
const ICON = {
  dukke: '<path d="M4 10l8-6 8 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9 20v-6h6v6"/>',
  oven: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  inne: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6l-3 6M12 14l3 6M8 11h8"/>',
  sofa: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/>',
  mot: '<rect x="3" y="5" width="18" height="11" rx="1.5"/><path d="M9 20h6M12 16v4"/>',
};
views.forEach(v => {
  if (!v.btn || !ICON[v.id]) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('width', '22'); s.setAttribute('height', '22'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.7'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.innerHTML = ICON[v.id];
  const label = document.createElement('span'); label.textContent = v.btn.textContent;
  v.btn.title = label.textContent; // på små skjermer vises bare ikonet
  v.btn.textContent = ''; v.btn.append(s, label);
});
document.querySelectorAll('.rail-btn').forEach(b => { b.title = b.querySelector('span').textContent; });

/* --- gå-pilene vises bare i vinklene der du står inne i rommet --- */
// (dukkehus og ovenfra: skjult; fri vinkel etter at du har dratt: som før)
const WALK = new Set(['inne', 'sofa', 'mot']);
new MutationObserver(() => {
  const on = document.querySelector('#camChips button[aria-pressed="true"]');
  if (on) $('editor').classList.toggle('walking', WALK.has(on.id.replace('cam-', '')));
}).observe($('camChips'), { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });

showPanel(state.open, state.tab);
export { showPanel };
