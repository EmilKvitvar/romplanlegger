// Eksempelrom til «Get inspired» på forsiden (Emil 2026-10-25): ferdig møblerte rom som viser hva Settle kan, fra gamingrom
// til hytte. Hvert rom åpnes som en kopi i «Your rooms». Bildene i public/showcase/<id>.webp er tatt av appen selv
// (dukkehus-vinkelen, se CLAUDE.md for hvordan de lages på nytt). «house» er et helt hus med seks rom.
// Rotasjon (r) for ting med ryggen mot en vegg: østveggen (x = X) 0, vestveggen π, nordveggen (z = 0) π/2, sørveggen (z = Z) −π/2.
// Skap, hyller og TV-er med fronten mot +x (FRONT i ui/thumbs.js) snus motsatt: øst π, vest 0, nord −π/2, sør π/2.
import { t as tr } from './i18n.js';
import { T_WALL } from './project.js';
import { nid } from './util.js';

const PI = Math.PI, h = T_WALL / 2;
const op = (type, pos, w, hh, sill) => ({ id: nid(), type, pos, w, h: hh, sill });
// rektangulært rom X × Z med åpninger på hver vegg (pos måles fra veggens start: N fra vest, Ø fra nord, S fra øst, V fra sør)
function room(X, Z, o = {}) {
  const W = (a, b, open = [], color) => Object.assign({ id: nid(), a, b, t: T_WALL, h: 2.5, open }, color ? { color } : {});
  return [
    W([-h, -h], [X + h, -h], o.n, o.cn), W([X + h, -h], [X + h, Z + h], o.e, o.ce),
    W([X + h, Z + h], [-h, Z + h], o.s, o.cs), W([-h, Z + h], [-h, -h], o.w, o.cw),
  ];
}
const floor = (X, Z, mat) => [{ id: nid(), x0: 0, z0: 0, x1: X, z1: Z, mat }];
const I = (t, x, z, r = 0, o) => Object.assign({ t, x, z, r }, o ? { o } : {});

const ROOMS = {
  gaming: () => { // gamingrom 3,6 × 3,4: pult med to skjermer på arm, gamingstol, seng og sacco
    const X = 3.6, Z = 3.4;
    return {
      walls: room(X, Z, { w: [op('window', 1.0, 1.2, 1.2, 0.9)], s: [op('door', 0.3, 0.9, 2.1, 0)], ce: '#3d4a5c' }),
      floors: floor(X, Z, 'valnott'), colors: { wall: '#d8d9d5', front: '#f4f4f2' },
      items: [
        I('ikLohals', 2.3, 1.4, 0), I('deskgaming', X - 0.4, 1.4, 0), I('armdesk2', X - 0.25, 1.4, 0), I('keyboard', X - 0.6, 1.4, 0), I('pctower', X - 0.3, 2.05, 0),
        I('gamingchair', 2.45, 1.4, PI, { c: 'rust', l: 'sort' }), I('bed90', 1.05, 0.5, PI, { c: 'mork', l: 'sort' }), I('heatpump', 2.6, 0.11, PI / 2),
        I('beanbag', 0.7, 2.75, 0, { c: 'oliven', l: 'sort' }), I('ikKallax24', 1.6, Z - 0.2, PI / 2), I('plantl', 0.55, Z - 0.55), I('desklamp', X - 0.3, 0.8, 0),
      ],
    };
  },
  kids: () => { // barnerom 3,4 × 3,0: køyeseng, tipi, barnebord og lekekasse
    const X = 3.4, Z = 3.0;
    return {
      walls: room(X, Z, { e: [op('window', 1.0, 1.0, 1.2, 0.9)], s: [op('door', 2.3, 0.8, 2.1, 0)], cn: '#b8c1ad' }),
      floors: floor(X, Z, 'lys'), colors: { wall: '#ece3d4', front: '#f4f4f2' },
      items: [
        I('bunkbed', X - 1.05, 0.52, 0, { c: 'oker', l: 'lyseik' }), I('teepee', 0.85, 0.85, 0.6), I('rugr', 1.75, 1.95), I('kidstable', 1.75, 1.95, PI / 2),
        I('toychest', 2.75, Z - 0.22, -PI / 2), I('shelflow', 0.2, 2.2, 0), I('plants', 0.2, 2.5), I('radiator', X - 0.05, 2.0, 0),
      ],
    };
  },
  cabin: () => { // hyttestue 6,0 × 4,5: vedovn, hjørnesofa, piano, spisebord og buelampe
    const X = 6.0, Z = 4.5;
    return {
      walls: room(X, Z, { s: [op('bigwin', 1.4, 2.4, 1.75, 0.45)], e: [op('window', 2.0, 1.0, 1.2, 0.9)], w: [op('door', 0.4, 0.9, 2.1, 0)] }),
      floors: floor(X, Z, 'valnott'), colors: { wall: '#cbbfad', front: '#f4f4f2' },
      items: [
        I('woodstove', X - 0.45, 0.55, 0), I('rugm', 2.5, 2.3, PI / 2), I('cornerc', 1.15, 2.2, PI, { c: 'brun', l: 'roykt' }), I('coffeer', 2.55, 2.2, 0),
        I('armc', 3.7, 3.5, PI * 0.8, { c: 'oker', l: 'roykt' }), I('arclamp', 1.0, 3.6, PI), I('piano', 2.6, 0.56, PI / 2), I('guitar', 4.0, 0.3, PI / 2),
        I('dining6', 4.7, 3.3, PI / 2), I('heatpump', 2.0, Z - 0.11, -PI / 2), I('ikBilly', 0.5, Z - 0.18, PI / 2), I('plantl', X - 0.55, Z - 0.55),
      ],
    };
  },
  bath: () => { // bad 2,6 × 2,4: dusjhjørne, servant med speilskap, toalett og vaskesøyle
    const X = 2.6, Z = 2.4;
    return {
      walls: room(X, Z, { s: [op('door', 1.0, 0.8, 2.1, 0)] }),
      floors: floor(X, Z, 'flis'), colors: { wall: '#f2f0eb', front: '#f4f4f2' },
      items: [
        I('shower', X - 0.45, Z - 0.45, 0), I('toilet', X - 0.33, 0.9, 0), I('vanity80', 1.0, 0.23, PI / 2), I('mirrorcab', 1.0, 0.075, PI / 2),
        I('towelrail', 0.03, 1.0, PI), I('washer', 0.3, Z - 0.3, PI), I('dryer', 0.3, Z - 0.3, PI), I('bathmat', 1.0, 0.75, PI / 2),
      ],
    };
  },
  studio: () => { // hybel 6,4 × 4,6: kjøkken med øy, stue med TV, seng og arbeidsplass i ett rom
    const X = 6.4, Z = 4.6;
    const k = [['kfridge', 0.3], ['kb60', 0.9], ['ksink', 1.6], ['kb60', 2.3], ['kstove', 2.9], ['kb60', 3.5]].map(([t, x]) => I(t, x, 0.3, PI / 2));
    const up = [0.9, 2.3, 3.5].map(x => I('kupper', x, 0.175, PI / 2));
    return {
      walls: room(X, Z, { n: [op('door', 5.35, 0.9, 2.1, 0)], s: [op('bigwin', 0.8, 2.2, 1.75, 0.45)], w: [op('window', 1.6, 1.2, 1.2, 0.9)] }),
      floors: floor(X, Z, 'eik'), colors: { wall: '#ece3d4', front: '#9fab97' },
      items: k.concat(up, [
        I('khood', 2.9, 0.23, PI / 2), I('island', 2.2, 1.75, PI / 2), ...[1.6, 2.2, 2.8].map(x => I('barstool', x, 2.45)),
        I('tvbench', X - 0.22, 2.7, PI), I('tv55', X - 0.03, 2.7, PI), I('rugm', 5.0, 2.7, PI / 2), I('sofa3m', 4.0, 2.7, PI, { c: 'lysgra', l: 'lyseik' }), I('coffee', 5.0, 2.7),
        I('bed140', 1.05, Z - 0.75, PI, { c: 'krem', l: 'lyseik' }), I('bedside', 0.22, Z - 1.7, 0), I('desk120', 3.1, Z - 0.3, -PI / 2), I('monitor27', 3.1, Z - 0.42, -PI / 2),
        I('officechair', 3.1, Z - 0.95, PI / 2), I('coatstand', 6.0, 0.55), I('plantl', X - 0.55, Z - 0.55), I('arclamp', 3.4, 3.4, -PI / 2),
      ]),
    };
  },
};
// et helt hus (11 × 8 m): soverom og bad mot nord, stue med åpent kjøkken mot sør, gang i midten med inngangsdør,
// og barnerom og kontor/gamingrom mot øst. Innerveggene har dører og en bred åpning fra gangen til stua.
ROOMS.house = () => {
  const X = 11, Z = 8, w = (a, b, open = [], extra) => Object.assign({ id: nid(), a, b, t: T_WALL, h: 2.5, open }, extra || {});
  const walls = [
    w([-h, -h], [X + h, -h], [op('window', 1.0 + h, 1.2, 1.2, 0.9), op('window', 4.4 + h, 0.8, 0.6, 1.4), op('door', 6.25 + h, 0.9, 2.1, 0)]),
    w([X + h, -h], [X + h, Z + h], [op('window', 1.4 + h, 1.2, 1.2, 0.9), op('window', 5.4 + h, 1.2, 1.2, 0.9)]),
    w([X + h, Z + h], [-h, Z + h], [op('window', 1.2 + h, 1.2, 1.2, 0.9), op('bigwin', 6.6 + h, 2.4, 1.75, 0.45), op('glassdoor', 9.2 + h, 0.9, 2.2, 0)]),
    w([-h, Z + h], [-h, -h], [op('window', 6.2 + h, 1.2, 1.2, 0.9)]),
    w([0, 3.5], [6, 3.5], [op('door', 2.5, 0.85, 2.1, 0)]), // soverom ↔ stue
    w([3.5, 0], [3.5, 3.5]), // soverom ↔ bad
    w([6, 0], [6, 8], [op('door', 1.0, 0.8, 2.1, 0), op('open', 4.6, 1.4, 2.1, 0)]), // bad og stue ↔ gang
    w([7.4, 0], [7.4, 8], [op('door', 2.6, 0.85, 2.1, 0), op('door', 5.0, 0.85, 2.1, 0)]), // gang ↔ barnerom og kontor
    w([7.4, 4], [X, 4]),
  ];
  const F = (x0, z0, x1, z1, mat) => ({ id: nid(), x0, z0, x1, z1, mat });
  const floors = [F(0, 0, 3.5, 3.5, 'eik'), F(3.5, 0, 6, 3.5, 'flis'), F(0, 3.5, 6, 8, 'eik'), F(6, 0, 7.4, 8, 'gra'), F(7.4, 0, X, 4, 'lys'), F(7.4, 4, X, 8, 'valnott')];
  const t = 0.075; // halv innervegg
  const kit = [['kfridge', 3.95], ['kb60', 4.55], ['ksink', 5.25], ['kb60', 5.95], ['kstove', 6.55], ['kb60', 7.15]].map(([k, z]) => I(k, 0.3, z, PI));
  return {
    walls, floors, colors: { wall: '#ece3d4', front: '#9fab97' },
    items: kit.concat([4.55, 5.95, 7.15].map(z => I('kupper', 0.175, z, PI)), [
      // soverom
      I('rugm', 2.0, 1.7, 0), I('bed160', 3.5 - t - 1.0, 1.7, 0, { c: 'krem', l: 'lyseik' }), I('bedside', 3.5 - t - 0.2, 0.55, PI), I('bedside', 3.5 - t - 0.2, 2.85, PI),
      I('wardrobe', 0.3, 2.75, 0), I('plants', 3.5 - t - 0.2, 0.55),
      // bad
      I('shower', 3.5 + t + 0.45, 0.45, PI), I('toilet', 5.1, 0.33, PI / 2), I('vanity80', 4.75, 3.5 - t - 0.23, -PI / 2), I('mirrorcab', 4.75, 3.5 - t - 0.075, -PI / 2),
      I('washer', 3.5 + t + 0.3, 2.3, PI), I('dryer', 3.5 + t + 0.3, 2.3, PI), I('towelrail', 6 - t - 0.03, 2.6, 0), I('bathmat', 4.75, 2.75, -PI / 2),
      // stue og kjøkken
      I('khood', 0.23, 6.55, PI), I('island', 1.9, 5.55, PI), ...[4.95, 5.55, 6.15].map(z => I('barstool', 2.65, z)),
      I('rugm', 4.6, 6.4, PI / 2), I('sofa3m', 3.9, 6.6, PI, { c: 'lysgra', l: 'lyseik' }), I('coffee', 4.9, 6.6), I('tvbench', 6 - t - 0.22, 6.6, PI), I('tv55', 6 - t - 0.03, 6.6, PI),
      I('arclamp', 3.1, 6.95, -PI / 2), I('plantl', 5.45, 7.35), I('woodstove', 5.55, 4.0, 0),
      // gang
      I('coatstand', 6.95, 0.5), I('shoerack', 7.4 - t - 0.15, 1.4, 0), I('hallbench', 6 + t + 0.18, 2.6, PI), I('tallmirror', 6 + t + 0.015, 3.5, PI), I('plantp', 6.7, 7.6),
      // barnerom
      I('bunkbed', X - 1.05, 0.52, 0, { c: 'oker', l: 'lyseik' }), I('rugr', 9.3, 2.5), I('kidstable', 9.3, 2.5, PI / 2), I('teepee', 8.15, 3.2, 0.6), I('toychest', 10.3, 4 - t - 0.22, -PI / 2),
      // kontor og gaming
      I('deskgaming', X - 0.4, 5.9, 0), I('armdesk2', X - 0.25, 5.9, 0), I('keyboard', X - 0.6, 5.9, 0), I('pctower', X - 0.3, 6.55, 0),
      I('gamingchair', 9.85, 5.9, PI, { c: 'rust', l: 'sort' }), I('ikKallax24', 8.7, Z - 0.2, PI / 2), I('beanbag', 8.2, 7.2, 0, { c: 'oliven', l: 'sort' }),
    ]),
  };
};
const SHOWCASE = ['house', 'studio', 'cabin', 'gaming', 'kids', 'bath']; // rekkefølgen på forsiden: det største først
function showcaseProject(id) {
  const r = ROOMS[id]();
  return { id: nid(), name: tr('show.' + id), updated: Date.now(), walls: r.walls, floors: r.floors, items: r.items, colors: r.colors };
}

export { SHOWCASE, showcaseProject };
