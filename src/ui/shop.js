// Kjøp og handleliste (Emil 2026-10-22): et møbel kan ha en lenke til butikken, enten fra katalogen (`shop` på typen,
// ikea.js: butikk, produktnavn, pris, lenke) eller limt inn selv i møbelkortet (`opts.link`, lagres med rommet og følger
// med i delingskoden). Møbelkortet får en «Kjøp»-knapp med butikk og pris, og et lenkefelt. Handlelista (knappen øverst
// i møbelpanelet) viser alle møbler med lenke, antall, pris og sum, og kan kopieres som tekst.
import { TYPES } from '../catalog.js';
import { sel } from '../editor.js';
import { commit } from '../history.js';
import { locale, t as tr } from '../i18n.js';
import { items } from '../items.js';
import { toast } from '../toast.js';

const $ = id => document.getElementById(id);
const shopOf = g => (TYPES[g.userData.type] || {}).shop || null;
const linkOf = g => (g.userData.opts && g.userData.opts.link) || (shopOf(g) || {}).url || '';
const kr = v => v.toLocaleString(locale, { maximumFractionDigits: 0 }) + ' kr'; // 5 495 kr
const price = p => p == null ? tr('shop.noPrice') : kr(p);
const okUrl = s => /^https?:\/\/\S+$/i.test(s);

/* ---------- møbelkortet: Kjøp-knapp og lenkefelt (index.html #shopRow) ---------- */
const row = $('shopRow'), buy = $('buyLink'), linkBtn = $('linkBtn'), linkIn = $('linkIn');
linkBtn.textContent = tr('shop.link'); linkIn.placeholder = tr('shop.linkPh');
let key = '';
linkBtn.onclick = () => { linkIn.hidden = !linkIn.hidden; if (!linkIn.hidden) linkIn.focus(); };
linkIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') linkIn.blur(); });
linkIn.addEventListener('change', () => {
  if (!sel || sel.userData.locked) return;
  const v = linkIn.value.trim(), o = Object.assign({}, sel.userData.opts);
  if (v && !okUrl(v)) { toast(tr('shop.badLink')); return; }
  if (v) o.link = v; else delete o.link;
  sel.userData.opts = Object.keys(o).length ? o : null; commit(); key = '';
});
function cardFrame() {
  const on = !!sel && items.includes(sel);
  row.hidden = !on; if (!on) { key = ''; linkIn.hidden = true; return; }
  const link = linkOf(sel), shop = shopOf(sel), k = sel.userData.id + '|' + link + '|' + !!sel.userData.locked;
  if (k === key) return; key = k; linkIn.hidden = true;
  buy.hidden = !link; buy.href = link || '#';
  buy.textContent = shop ? `${tr('shop.buy')} · ${shop.b} · ${price(shop.p)}` : tr('shop.open');
  linkIn.value = (sel.userData.opts && sel.userData.opts.link) || ''; linkIn.disabled = linkBtn.disabled = !!sel.userData.locked;
}

/* ---------- handlelista ---------- */
// radene: ett møbel per lenke (samme produkt flere ganger telles sammen)
function rows() {
  const map = new Map();
  items.forEach(g => {
    const link = linkOf(g); if (!link) return;
    const shop = shopOf(g), name = g.userData.name, k = link + '|' + name; // navnet fra språkfila, ikke butikkens
    const r = map.get(k) || { name, link, p: shop ? shop.p : null, shop: shop ? shop.b : '', n: 0 };
    r.n++; map.set(k, r);
  });
  return [...map.values()];
}
const total = rs => rs.reduce((s, r) => s + (r.p || 0) * r.n, 0);
const btn = $('shopListBtn');
let listKey = '';
function listFrame() {
  const rs = rows(), k = rs.map(r => r.name + r.n).join('|');
  if (k === listKey) return; listKey = k;
  const n = rs.reduce((s, r) => s + r.n, 0);
  btn.hidden = !n;
  btn.textContent = `${tr('shop.list')} · ${n} · ${kr(total(rs))}`;
}
function asText(rs) {
  return rs.map(r => `${r.n} × ${r.name}${r.p != null ? ` – ${kr(r.p * r.n)}` : ''}\n${r.link}`).join('\n') + `\n\n${tr('shop.total')}: ${kr(total(rs))}`;
}
function openList() {
  const rs = rows(), box = document.createElement('div');
  box.className = 'codebox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'shopTitle');
  box.innerHTML = `<div class="card shop-card"><h2 id="shopTitle"></h2><ul class="shop-rows"></ul><p class="shop-total"></p><p class="shop-note"></p>
    <div class="acts"><button class="btn" type="button" data-act="copy"></button><button class="btn primary" type="button" data-act="close"></button></div></div>`;
  box.querySelector('#shopTitle').textContent = tr('shop.list');
  const ul = box.querySelector('.shop-rows');
  rs.forEach(r => {
    const li = document.createElement('li');
    const a = document.createElement('a'); a.href = r.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = (r.n > 1 ? r.n + ' × ' : '') + r.name;
    const s = document.createElement('span'); s.textContent = (r.shop ? r.shop + ' · ' : '') + (r.p != null ? kr(r.p * r.n) : tr('shop.noPrice'));
    li.append(a, s); ul.appendChild(li);
  });
  if (!rs.length) { const li = document.createElement('li'); li.className = 'muted'; li.textContent = tr('shop.empty'); ul.appendChild(li); }
  box.querySelector('.shop-total').textContent = `${tr('shop.total')}: ${kr(total(rs))}`;
  box.querySelector('.shop-note').textContent = tr('shop.note');
  const copy = box.querySelector('[data-act=copy]'), close = box.querySelector('[data-act=close]');
  copy.textContent = tr('shop.copy'); close.textContent = tr('shop.close'); copy.hidden = !rs.length;
  copy.onclick = () => navigator.clipboard.writeText(asText(rs)).then(() => toast(tr('shop.copied'))).catch(() => {});
  const end = () => box.remove();
  close.onclick = end;
  box.addEventListener('click', e => { if (e.target === box) end(); });
  box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') end(); });
  document.body.appendChild(box); close.focus();
}
btn.onclick = openList;

function shopFrame() { cardFrame(); listFrame(); }

export { shopFrame, shopOf, linkOf, price };
