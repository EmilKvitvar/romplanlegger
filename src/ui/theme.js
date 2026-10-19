// Lys/mørk-bryter. Uten valg følger siden systemet; valget lagres i settle-theme-v1.
// (index.html setter lagret tema i <head> før siden tegnes, så den ikke blinker.)
import { t as tr } from '../i18n.js';

const KEY = 'settle-theme-v1';
const root = document.documentElement, dark = window.matchMedia('(prefers-color-scheme: dark)');
const SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';

const current = () => root.dataset.theme || (dark.matches ? 'dark' : 'light');
function paint() {
  const d = current() === 'dark';
  document.querySelectorAll('.theme-btn').forEach(b => {
    b.innerHTML = d ? SUN : MOON;
    b.setAttribute('aria-label', tr(d ? 'theme.toLight' : 'theme.toDark'));
    b.title = b.getAttribute('aria-label');
  });
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#1F1A17' : '#EFE6D6');
}
document.querySelectorAll('.theme-btn').forEach(b => b.addEventListener('click', () => {
  const next = current() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem(KEY, next); } catch (_) {}
  paint();
}));
try { dark.addEventListener('change', paint); } catch (_) {}
paint();
