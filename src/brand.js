// Navn, slagord og merkefarger på ett sted. Navnet er ikke bestemt ennå (se CLAUDE.md).
export const BRAND = {
  name: 'Settle',
  tagline: 'Plan the room. Then settle in.',
  domain: '', // f.eks. settlein.app når det er avklart
};

// three.js tolker fargekoder som lineære og lysner dem i utdata; lin() gjør en vanlig (sRGB) fargekode om
// så den vises slik den ser ut i skissen
const lin = hex => [16, 8, 0].reduce((sum, s) => {
  const c = ((hex >> s) & 255) / 255, l = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return sum + (Math.round(l * 255) << s);
}, 0);

// farger i 3D-visningen (CSS-fargene ligger i style.css)
export const C3D = {
  mark: lin(0xc2643f),   // mållinjer og sitteplass
  markCss: '#c2643f',    // kant på målelapper (canvas bruker vanlige fargekoder)
  markText: '#a9502f',
  wallLabel: '#4e5236',  // vegglengder i byggemodus
  active: lin(0x73862f), // valgt ting, roteringsring, håndtak, magneter
  locked: lin(0xe0a33a), // låst møbel, hjørnemagnet
  sky: lin(0xece3d2),
  ground: lin(0xd8cdb9),
  grid: lin(0x6e5f56),
  gridFine: lin(0x9c8d7f),
  doorArc: lin(0x9c8d7f),
};

const LOGO = '<svg width="36" height="36" viewBox="0 0 44 44" aria-hidden="true"><path d="M6 22 L22 8 L38 22 V36 a4 4 0 0 1 -4 4 H10 a4 4 0 0 1 -4 -4 Z" fill="#C2643F"/><rect x="12" y="25" width="20" height="9" rx="4.5" fill="#FAF6EE"/><rect x="10" y="22" width="5" height="12" rx="2.5" fill="#FAF6EE"/><rect x="29" y="22" width="5" height="12" rx="2.5" fill="#FAF6EE"/></svg>';

// fyller inn [data-brand="name|tagline|logo"] i HTML-en
export function applyBrand() {
  document.title = BRAND.name;
  document.querySelectorAll('[data-brand]').forEach(el => {
    const k = el.dataset.brand;
    if (k === 'logo') el.innerHTML = LOGO;
    else if (k === 'wordmark') { el.textContent = BRAND.name; const dot = document.createElement('span'); dot.className = 'dot'; dot.textContent = '.'; el.appendChild(dot); }
    else if (k === 'tagline') { // én linje per setning: «Plan the room.» / «Then settle in.»
      el.textContent = '';
      BRAND.tagline.split(/(?<=\.)\s+/).forEach(s => { const line = document.createElement('span'); line.className = 'line'; line.textContent = s; el.appendChild(line); el.append(' '); });
    }
    else el.textContent = BRAND[k];
  });
}
