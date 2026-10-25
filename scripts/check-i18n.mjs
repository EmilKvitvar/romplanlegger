// Sjekker at alle tekstnøkler i koden finnes i både en.json og no.json, og at filene har de samme nøklene.
// Kjør: npm run check:i18n
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const en = JSON.parse(read('src/i18n/en.json')), no = JSON.parse(read('src/i18n/no.json'));

const used = new Set();
const files = ['index.html', ...fs.readdirSync(path.join(root, 'src'), { recursive: true }).filter(f => f.endsWith('.js') && !f.endsWith('i18n.js')).map(f => 'src/' + f.replace(/\\/g, '/'))];
for (const f of files) {
  const s = read(f);
  for (const m of s.matchAll(/\btr\('([\w.]+)'(?!\s*\+)/g)) used.add(m[1]);
  for (const m of s.matchAll(/\btn\('([\w.]+)'(?!\s*\+)/g)) { used.add(m[1] + '.one'); used.add(m[1] + '.other'); }
  for (const m of s.matchAll(/data-i18n="([\w.]+)"/g)) used.add(m[1]);
  for (const m of s.matchAll(/data-i18n-attr="([^"]+)"/g)) m[1].split(';').forEach(p => used.add(p.split(':')[1].trim()));
}
// nøkler som bygges med variabler i koden
const dyn = {
  'fabric.': ['sand', 'brun', 'rust', 'gra', 'krem', 'mork', 'lysgra', 'plomme', 'oliven', 'oker'],
  'leg.': ['lyseik', 'roykt', 'sort'],
  'floor.': ['lys', 'hvit', 'eik', 'valnott', 'gra', 'parkett', 'flis', 'betong'],
  'col.': ['white', 'warmWhite', 'lightGrey', 'greige', 'sage', 'dove', 'terracotta', 'darkGreen', 'darkBlue', 'black', 'oak'],
  'wall.': ['tv', 'balkong', 'sovV', 'sovH', 'kjokken', 'nedre'],
  'view.': ['dukke', 'oven', 'tegning', 'inne'],
  'group.': ['sofas', 'chairs', 'tables', 'storage', 'beds', 'media', 'decor', 'kitchen', 'bath', 'hall', 'ikea', 'office', 'kids', 'heat', 'hobby', 'trend'],
  'tool.hint.': ['select', 'wall', 'room', 'floor'],
  'size.': ['pall', 'neck'],
  'hint.': ['buildSelect', 'buildDraw', 'move', 'view'],
  'custom.': ['diameter', 'screenWidth', 'width', 'screenHeight', 'height'],
  'home.': ['first', 'another'],
  'theme.': ['toLight', 'toDark'],
  'rc.': ['title'],
  'cat.': ['furniture'],
  'walk.': ['click', 'locked', 'touch', 'stand', 'standTouch', 'carry', 'sitPick', 'pick'],
  'show.': ['gaming', 'kids', 'cabin', 'bath', 'studio', 'house', 'house.desc', 'gaming.desc', 'kids.desc', 'cabin.desc', 'bath.desc', 'studio.desc'],
  'look.': ['woven', 'linen', 'boucle', 'check', 'velvet', 'leather', 'corduroy'],
};
for (const [p, ks] of Object.entries(dyn)) ks.forEach(k => used.add(p + k));
// TYPES i catalog.js og CUSTOM i furniture.js: navnene hentes som type.<nøkkel> og custom.<nøkkel>
const keysOf = (file, name) => { const s = read(file), i = s.search(new RegExp(`const ${name} ?= ?\\{`)), body = s.slice(i, s.indexOf('\n};', i));
  return [...body.matchAll(/^\s+(\w+): ?\{/gm)].map(m => m[1]); };
keysOf('src/catalog.js', 'TYPES').forEach(k => used.add('type.' + k));
keysOf('src/ikea.js', 'IKEA').forEach(k => used.add('type.' + k));
keysOf('src/furniture.js', 'CUSTOM').forEach(k => used.add('custom.' + k));
for (const k of ['door', 'open', 'window', 'bigwin', 'glassdoor']) { used.add('open.' + k); used.add('open.' + k + '.what'); }

let bad = 0;
for (const k of used) for (const [n, d] of [['en', en], ['no', no]]) if (!(k in d)) { console.log(`mangler i ${n}.json: ${k}`); bad++; }
for (const k of Object.keys(en)) if (!(k in no)) { console.log(`bare i en.json: ${k}`); bad++; }
for (const k of Object.keys(no)) if (!(k in en)) { console.log(`bare i no.json: ${k}`); bad++; }
for (const k of Object.keys(en)) if (!used.has(k)) console.log(`ubrukt: ${k}`);
console.log(bad ? `${bad} feil` : `OK: ${used.size} nøkler i bruk`);
process.exit(bad ? 1 : 0);
