import { t as tr } from '../i18n.js';
import { persist } from '../history.js';
import { serItems } from '../items.js';
import { P, T_WALL, WALLNAMES } from '../project.js';
import { openProject, sceneOf } from '../session.js';
import { fromB64, projects, toB64, writeProjects } from '../storage.js';
import { H, nid } from '../util.js';

/* --- deling med kode ---
   STUA2 (nå): prosjektet som kompakt JSON (tall rundet til millimeter, vegger/gulv/møbler som korte lister, ingen tilfeldige
   id-er, ingen standardverdier), komprimert med deflate og skrevet som base64url. Rundt fem ganger kortere enn STUA1, med
   det samme innholdet (pluss sitteplassen). STUA1 (ren base64 av JSON) kan fortsatt åpnes, og lages hvis nettleseren mangler
   CompressionStream. */
const COLORS0 = { wall: '#f2f0eb', front: '#f4f4f2' };
const mm = v => Math.round(v * 1000) / 1000;
const rest = (o, known) => { const e = {}; Object.keys(o).forEach(k => { if (!known.includes(k)) e[k] = o[k]; }); return Object.keys(e).length ? e : null; };

function compact(d) {
  const c = { n: d.name };
  if (d.colors && (d.colors.wall !== COLORS0.wall || d.colors.front !== COLORS0.front)) c.c = d.colors;
  if (d.seat) c.s = [mm(d.seat.x), mm(d.seat.z), mm(d.seat.y)];
  // vegg: [ax, az, bx, bz, {t, h, k: kind, c: farge, i: navn-id, o: åpninger, e: andre felt}]
  c.w = d.walls.map(w => {
    const a = [mm(w.a[0]), mm(w.a[1]), mm(w.b[0]), mm(w.b[1])], x = {};
    if (w.t && w.t !== T_WALL) x.t = mm(w.t);
    if (w.h && w.h !== H) x.h = mm(w.h);
    if (w.kind) x.k = w.kind;
    if (w.color) x.c = w.color;
    if (WALLNAMES[w.id]) x.i = w.id; // bare id-er som gir veggen et navn; resten lages på nytt
    if (w.open && w.open.length) x.o = w.open.map(o => { const q = [o.type, mm(o.pos), mm(o.w), mm(o.h), mm(o.sill)], e = rest(o, ['id', 'type', 'pos', 'w', 'h', 'sill']); if (e) q.push(e); return q; });
    const e = rest(w, ['id', 'a', 'b', 't', 'h', 'kind', 'color', 'open']); if (e) x.e = e;
    if (Object.keys(x).length) a.push(x);
    return a;
  });
  // gulv: [x0, z0, x1, z1, materiale, hjørner?, andre felt?]
  c.f = d.floors.map(f => {
    const a = [mm(f.x0), mm(f.z0), mm(f.x1), mm(f.z1), f.mat], e = rest(f, ['id', 'x0', 'z0', 'x1', 'z1', 'mat', 'pts']);
    if (f.pts || e) a.push(f.pts ? f.pts.map(p => [mm(p[0]), mm(p[1])]) : 0);
    if (e) a.push(e);
    return a;
  });
  // møbel: [type, x, z, vinkel, valg?, låst?]
  c.i = d.items.map(g => { const a = [g.t, mm(g.x), mm(g.z), mm(g.r)]; if (g.o || g.k) a.push(g.o || 0); if (g.k) a.push(1); return a; });
  return c;
}
function expand(c) {
  const walls = (c.w || []).map(a => {
    const x = a[4] || {}, w = Object.assign({}, x.e || {}, { id: x.i || nid(), a: [a[0], a[1]], b: [a[2], a[3]] });
    if (x.t != null) w.t = x.t;
    if (x.h != null) w.h = x.h;
    if (x.k) w.kind = x.k;
    if (x.c) w.color = x.c;
    w.open = (x.o || []).map(q => Object.assign({}, q[5] || {}, { id: nid(), type: q[0], pos: q[1], w: q[2], h: q[3], sill: q[4] }));
    return w;
  });
  const floors = (c.f || []).map(a => { const f = Object.assign({}, a[6] || {}, { id: nid(), x0: a[0], z0: a[1], x1: a[2], z1: a[3], mat: a[4] }); if (a[5]) f.pts = a[5]; return f; });
  const items = (c.i || []).map(a => ({ t: a[0], x: a[1], z: a[2], r: a[3], o: a[4] || null, k: a[5] ? 1 : 0 }));
  return { name: c.n, colors: c.c, seat: c.s ? { x: c.s[0], z: c.s[1], y: c.s[2] } : null, walls, floors, items };
}

// deflate og base64url (bare tegn som tåler å stå i en lenke)
const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
function toB64u(u) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function fromB64u(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

async function projectCode(p) {
  const d = { name: p.name, walls: p.walls, floors: p.floors, colors: p.colors, seat: p.seat || null, items: p === P && sceneOf() === P ? serItems() : p.items };
  if (!canZip) return 'STUA1:' + toB64(JSON.stringify(d));
  return 'STUA2:' + toB64u(await pipe(new TextEncoder().encode(JSON.stringify(compact(d))), new CompressionStream('deflate-raw')));
}
async function readCode(raw) {
  if (raw.startsWith('STUA2:')) return expand(JSON.parse(new TextDecoder().decode(await pipe(fromB64u(raw.slice(6)), new DecompressionStream('deflate-raw')))));
  if (raw.startsWith('STUA1:')) return JSON.parse(fromB64(raw.slice(6)));
  throw new Error('ukjent kode');
}

/* --- kort lenke: rommet lagres på serveren (worker/index.js), og koden er en hash av det --- */
// koden: 12 tegn i Crockford base32 (worker/index.js), vist i grupper på fire; store/små bokstaver, mellomrom og
// bindestreker spiller ingen rolle, og O/I/L leses som 0/1/1
const ROOM_ID = /^[0-9A-HJKMNP-TV-Z]{12}$/;
const linkFor = id => location.origin + '/#r=' + id;
const pretty = id => id.match(/.{1,4}/g).join('-');
const normId = s => s.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
async function withTimeout(promise, ms) { let t; try { return await Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('tidsavbrudd')), ms); })]); } finally { clearTimeout(t); } }
async function saveShared(code) {
  if (!code.startsWith('STUA2:')) return null;
  try { const r = await withTimeout(fetch('/api/rooms', { method: 'POST', body: code }), 8000); if (!r.ok) return null; const j = await r.json(); return ROOM_ID.test(j.id) ? j.id : null; } catch (_) { return null; }
}
async function fetchShared(id) {
  const r = await withTimeout(fetch('/api/rooms/' + id), 10000);
  if (r.status === 404) throw new Error('fant ikke');
  if (!r.ok) throw new Error('server');
  return readCode((await r.text()).trim());
}
// det du limer inn: en lenke med #r=, en kort kode (10 tegn) eller en lang kode
function sharedIdIn(raw) {
  const m = raw.match(/[#?&]r=([0-9A-Za-z]{12})/); if (m) return ROOM_ID.test(normId(m[1])) ? normId(m[1]) : null;
  if (/^STUA[12]:/.test(raw)) return null;
  const id = normId(raw); return ROOM_ID.test(id) ? id : null;
}
async function readInput(raw) { const id = sharedIdIn(raw); return id ? Object.assign(await fetchShared(id), { from: id }) : readCode(raw.replace(/\s+/g, '')); }

/* --- delingsdialogen --- */
const $ = id => document.getElementById(id);
const codeBox = $('codeBox'), codeText = $('codeText'), codeMsg = $('codeMsg'), status = $('shareStatus');
let shareRun = 0;
async function showCode(p) {
  if (p === P) persist();
  const run = ++shareRun;
  codeText.value = ''; codeMsg.textContent = ''; $('shareShort').hidden = true; $('shareLong').open = false;
  status.textContent = tr('share.making'); codeBox.hidden = false;
  const code = await projectCode(p); if (run !== shareRun) return;
  codeText.value = code;
  const id = await saveShared(code); if (run !== shareRun) return;
  if (id) {
    status.textContent = ''; $('shareLink').value = linkFor(id); $('shareId').textContent = pretty(id); $('shareShort').hidden = false;
    $('shareNative').hidden = typeof navigator.share !== 'function';
    $('linkCopy').focus();
  } else { // ingen server eller ikke nett: den lange koden virker alltid
    status.textContent = tr('share.noLink'); $('shareLong').open = true; codeText.focus(); codeText.select();
  }
}
function copy(text, input) {
  if (input) { input.focus(); input.select(); }
  const ok = () => codeMsg.textContent = tr('share.copied'), fail = () => codeMsg.textContent = tr('share.copyFailed');
  try { navigator.clipboard.writeText(text).then(ok, fail); } catch (_) { fail(); }
}
$('shareBtn').onclick = () => showCode(P);
$('codeClose').onclick = () => { codeBox.hidden = true; shareRun++; };
codeBox.addEventListener('click', e => { if (e.target === codeBox) { codeBox.hidden = true; shareRun++; } });
$('codeCopy').onclick = () => copy(codeText.value, codeText);
$('linkCopy').onclick = () => copy($('shareLink').value, $('shareLink'));
$('shareNative').onclick = () => { navigator.share({ title: P ? P.name : 'Settle', url: $('shareLink').value }).catch(() => {}); };

/* --- åpne et delt rom: fra dialogen på forsiden, eller rett fra en lenke (#r=…) --- */
function importRoom(d) {
  if (!Array.isArray(d.walls) || !Array.isArray(d.floors)) throw new Error('mangler vegger eller gulv');
  // samme lenke åpnet igjen: åpne kopien du allerede har (med endringene dine) i stedet for å lage en ny
  const had = d.from && projects.find(q => q.from === d.from);
  if (had) { openProject(had); return; }
  const p = { id: nid(), name: (d.name || tr('proj.shared')).slice(0, 40), updated: Date.now(), walls: d.walls, floors: d.floors, colors: Object.assign({}, COLORS0, d.colors || {}), items: Array.isArray(d.items) ? d.items : [] };
  if (d.seat) p.seat = d.seat;
  if (d.from) p.from = d.from;
  projects.unshift(p); writeProjects(); openProject(p);
}
const importBox = $('importBox');
$('openShared').onclick = () => { $('importErr').textContent = ''; importBox.hidden = false; $('importCode').focus(); };
$('importClose').onclick = () => { importBox.hidden = true; };
importBox.addEventListener('click', e => { if (e.target === importBox) importBox.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { importBox.hidden = true; codeBox.hidden = true; } });
$('importBtn').onclick = async () => {
  const err = $('importErr'), raw = $('importCode').value.trim(); err.textContent = '';
  try { importRoom(await readInput(raw)); $('importCode').value = ''; importBox.hidden = true; }
  catch (e) { err.textContent = e && e.message === 'fant ikke' ? tr('share.notFound') : tr('share.badCode'); }
};
// lenken: etter oppstarten (forsiden må være på plass), og når adressen endres mens appen er åpen.
// #r=… fjernes så en ny innlasting ikke åpner rommet igjen
async function openFromHash() {
  const id = sharedIdIn(location.hash); if (!id) return;
  history.replaceState(null, '', location.pathname + location.search);
  try { importRoom(Object.assign(await fetchShared(id), { from: id })); }
  catch (e) { // vises i dialogen på forsiden, med lenken ferdig utfylt så du kan prøve igjen
    $('importCode').value = linkFor(id); importBox.hidden = false;
    $('importErr').textContent = e && e.message === 'fant ikke' ? tr('share.notFound') : tr('share.openFailed');
  }
}
setTimeout(openFromHash, 0);
window.addEventListener('hashchange', openFromHash);

export { projectCode, readCode, codeBox, codeText, codeMsg, showCode };
