// Språk: engelsk som standard, norsk som valg. Språket velges ved oppstart; bytte laster siden på nytt.
import en from './i18n/en.json';
import no from './i18n/no.json';

const DICTS = { en, no };
const KEY = 'settle-lang-v1';
export const LANGS = { en: 'English', no: 'Norsk' };

function detect() {
  try { const s = localStorage.getItem(KEY); if (DICTS[s]) return s; } catch (_) {}
  return 'en';
}
export const lang = detect();
export const locale = lang === 'no' ? 'nb-NO' : 'en-GB';
const dict = DICTS[lang];

// t('key', {n: 3}) → teksten med {n} fylt inn; mangler nøkkelen, brukes engelsk og så selve nøkkelen
export function t(key, vars) {
  let s = dict[key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}
// entall/flertall: tn('count.walls', 3) bruker «count.walls.one» eller «count.walls.other» med {n}
export function tn(key, n, vars) {
  return t(key + (n === 1 ? '.one' : '.other'), Object.assign({ n }, vars));
}
// desimaltall med komma på norsk og punktum på engelsk
export function num(v, digits = 1) {
  const s = v.toFixed(digits);
  return lang === 'no' ? s.replace('.', ',') : s;
}
export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch (_) {}
  location.reload();
}
// språkvelgerne (<select class="lang">)
function initLangSelects() {
  document.querySelectorAll('select.lang').forEach(sel => {
    Object.entries(LANGS).forEach(([k, name]) => { const o = document.createElement('option'); o.value = k; o.textContent = name; sel.appendChild(o); });
    sel.value = lang;
    sel.addEventListener('change', () => setLang(sel.value));
  });
}
// data-i18n="key" setter teksten; data-i18n-attr="title:key;aria-label:key" setter attributter
export function applyI18n(root = document) {
  document.documentElement.lang = lang === 'no' ? 'nb' : 'en';
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(';').forEach(pair => { const [a, k] = pair.split(':'); el.setAttribute(a.trim(), t(k.trim())); });
  });
}
// kjøres med en gang: denne modulen lastes før modulene som selv setter tekst i HTML-en
applyI18n();
initLangSelects();
