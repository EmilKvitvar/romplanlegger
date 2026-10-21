// Lydmodus («Sound» i verktøykanten): sjekker hvor stereohøyttalerne står i forhold til der du sitter.
// Panelet nede til venstre har TV-avstand og «Change seat» (flyttet hit fra verktøylinjen) og en sjekkliste;
// i rommet tegnes trekanten mellom deg og høyttalerne (grønn/gul/rød), hvor de sikter, og ringer der de ideelt bør stå
// (likesidet trekant: 60° mellom høyttalerne, like langt fra deg). Select er på, så du kan flytte høyttalerne og se det endre seg.
import * as THREE from 'three';
import { setBuildMode, setMoveMode } from './editor.js';
import { num, t as tr } from './i18n.js';
import { items } from './items.js';
import { P, T_WALL } from './project.js';
import { seatAndScreen } from './readout.js';
import { scene } from './scene.js';

const $ = id => document.getElementById(id);
const panel = $('soundPanel'), list = $('soundList'), railBtn = document.querySelector('.rail-btn[data-rail="sound"]');
const group = new THREE.Group(); group.visible = false; scene.add(group);
const mat = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false });
const COL = { good: mat(0x4f9d63), ok: mat(0xe0a43a), bad: mat(0xd0553f), ideal: mat(0x6f86c9) };
const EAR = 1.0; // omtrent der diskanten sitter og ørene er når du sitter
let on = false, lastHtml = '';

function setOn(v) {
  on = v; panel.hidden = !on; group.visible = on; railBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (on) { setBuildMode(false); setMoveMode(true); } // flytt høyttalerne mens du ser sjekken
  document.dispatchEvent(new Event('settle:rail')); // verktøykanten: Lyd lyser, ikke Velg
}
railBtn.onclick = () => setOn(!on);
document.addEventListener('settle:mode', () => { if (on && $('buildToggle').checked) setOn(false); });

/* ---------- tegning: staver mellom punkter og ringer på gulvet (plan-koordinater) ---------- */
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function bar(a, b, y, m, r = 0.014) {
  const A = new THREE.Vector3(a[0], y, a[1]), B = new THREE.Vector3(b[0], y, b[1]); _d.subVectors(B, A); const L = _d.length(); if (L < 0.01) return;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m); c.position.copy(A).addScaledVector(_d, 0.5);
  c.quaternion.setFromUnitVectors(UP, _d.normalize()); c.renderOrder = 20; group.add(c);
}
function ring(p, r, m) { const g = new THREE.Mesh(new THREE.RingGeometry(r - 0.035, r, 40), m); g.rotation.x = -Math.PI / 2; g.position.set(p[0], 0.02, p[1]); g.renderOrder = 20; group.add(g); }
function clear() { group.children.slice().forEach(o => { group.remove(o); o.geometry.dispose(); }); }

/* ---------- regningen ---------- */
const grade = (v, good, ok) => (v <= good ? 'good' : v <= ok ? 'ok' : 'bad');
const worst = (...g) => (g.includes('bad') ? 'bad' : g.includes('ok') ? 'ok' : 'good');
const deg = r => r * 180 / Math.PI;
function angleBetween(u, v) { const d = (u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1); return deg(Math.acos(Math.max(-1, Math.min(1, d)))); }
// avstand fra et punkt til nærmeste vegg (overflaten), i plan-koordinater
function wallGap(p) {
  let best = Infinity;
  P.walls.forEach(w => {
    if (w.kind) return;
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - w.a[0]) * dx + (p[1] - w.a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(p[0] - w.a[0] - t * dx, p[1] - w.a[1] - t * dz) - (w.t || T_WALL) / 2);
  });
  return best;
}
function analyse() {
  const seat = seatAndScreen().best, spk = items.filter(g => g.userData.speaker === 'main');
  if (!seat) return { rows: [['info', tr('sound.noSeat')]] };
  const L = [seat.x, seat.z];
  if (spk.length < 2) return { L, rows: [['info', tr('sound.addSpeakers')]] };
  // paret som ligger nærmest 60° (har du flere høyttalere)
  let A = null, B = null, bestErr = Infinity;
  for (let i = 0; i < spk.length; i++) for (let j = i + 1; j < spk.length; j++) {
    const a = [spk[i].position.x, spk[i].position.z], b = [spk[j].position.x, spk[j].position.z], e = Math.abs(angleBetween([a[0] - L[0], a[1] - L[1]], [b[0] - L[0], b[1] - L[1]]) - 60);
    if (e < bestErr) { bestErr = e; A = spk[i]; B = spk[j]; }
  }
  const pa = [A.position.x, A.position.z], pb = [B.position.x, B.position.z], M = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
  // venstre/høyre sett fra der du sitter (planen er speilet i z når den tegnes)
  const f = [M[0] - L[0], M[1] - L[1]], side = p => (p[0] - L[0]) * f[1] - (p[1] - L[1]) * f[0];
  const [lg, rg] = side(pa) > 0 ? [B, A] : [A, B], pl = [lg.position.x, lg.position.z], pr = [rg.position.x, rg.position.z];
  const dl = Math.hypot(pl[0] - L[0], pl[1] - L[1]), dr = Math.hypot(pr[0] - L[0], pr[1] - L[1]), avg = (dl + dr) / 2;
  const ang = angleBetween([pl[0] - L[0], pl[1] - L[1]], [pr[0] - L[0], pr[1] - L[1]]);
  // hvor høyttaleren sikter: fronten er +x lokalt
  const aim = g => { const r = g.rotation.y, p = [g.position.x, g.position.z]; return angleBetween([Math.cos(r), -Math.sin(r)], [L[0] - p[0], L[1] - p[1]]); };
  const tl = aim(lg), trr = aim(rg), wl = wallGap(pl) - 0.12, wr = wallGap(pr) - 0.12;
  const gA = grade(Math.abs(ang - 60), 8, 18), gB = grade(Math.abs(dl - dr) / avg, 0.05, 0.12), gT = worst(grade(tl, 15, 35), grade(trr, 15, 35)), gW = worst(grade(-wl, -0.5, -0.25), grade(-wr, -0.5, -0.25));
  // ideell plass: like langt som nå, 30° ut til hver side av linjen mot midten mellom høyttalerne
  const fl = Math.hypot(...f) || 1, u = [f[0] / fl, f[1] / fl], rot = a => [u[0] * Math.cos(a) - u[1] * Math.sin(a), u[0] * Math.sin(a) + u[1] * Math.cos(a)];
  const ideal = [rot(Math.PI / 6), rot(-Math.PI / 6)].map(v => [L[0] + v[0] * avg, L[1] + v[1] * avg]);
  const m = v => num(v, 1), cm = v => Math.max(0, Math.round(v * 100));
  return {
    L, pl, pr, ideal, tri: worst(gA, gB), aims: [[lg, grade(tl, 15, 35)], [rg, grade(trr, 15, 35)]],
    rows: [
      [gA, tr('sound.angle', { a: Math.round(ang) })],
      [gB, tr('sound.balance', { l: m(dl), r: m(dr) })],
      [gT, tr('sound.toe', { l: Math.round(tl), r: Math.round(trr) })],
      [gW, tr('sound.walls', { l: cm(wl), r: cm(wr) })],
      ['ideal', tr('sound.ideal')],
    ],
  };
}

// én gang per bilde mens lydmodusen er på
function soundFrame() {
  if (!on) return;
  const r = analyse();
  clear();
  if (r.L) ring(r.L, 0.28, COL[r.tri || 'ideal']);
  if (r.pl) {
    const T = COL[r.tri];
    bar(r.L, r.pl, EAR, T); bar(r.L, r.pr, EAR, T); bar(r.pl, r.pr, EAR, T, 0.009);
    r.ideal.forEach(p => { ring(p, 0.2, COL.ideal); ring(p, 0.1, COL.ideal); });
    r.aims.forEach(([g, gr]) => { const a = g.rotation.y, p = [g.position.x, g.position.z]; bar(p, [p[0] + Math.cos(a) * 0.9, p[1] - Math.sin(a) * 0.9], EAR + 0.03, COL[gr], 0.01); });
  }
  const html = r.rows.map(([g, t]) => `<div class="srow"><i class="sdot ${g}"></i><span>${t}</span></div>`).join('');
  if (html !== lastHtml) { list.innerHTML = html; lastHtml = html; }
}

export { soundFrame };
