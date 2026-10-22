// Ekte IKEA-møbler i katalogen (Emil 2026-10-22): bygd med byggerne våre, men med produktets riktige mål, og med
// butikk, pris og lenke (`shop`) så møbelkortet får en «Kjøp»-knapp og handlelista (ui/shop.js) kan summere.
// Målene er fra ikea.com (bredde × dybde × høyde i cm); prisene er fra ikea.com/no i oktober 2026 og er bare veiledende
// (p: null der prisen ikke var å finne). Lenkene går til søket på ikea.com/no, siden artikkelnumrene varierer.
import { buildCustom } from './furniture.js';
import { buildPlantSized, buildSofa } from './furniture-generic.js';

const url = q => 'https://www.ikea.com/no/no/search/?q=' + encodeURIComponent(q);
const shop = (n, p, q = n) => ({ b: 'IKEA', n, p, url: url(q) });
const S = (w, d, h) => `${w} × ${d}${h ? ` × ${h}` : ''} cm`;
const sofa = (style, w, d, seats, extra) => g => buildSofa(g, Object.assign({ style, w: w / 100, d: d / 100, seats }, extra));
const C = (k, w, d, h) => g => buildCustom(g, { k, w, d, h });

// group er 'ikea' for alle; name kommer fra språkfila som type.<nøkkel>
const IKEA = {
  // sofaer: klassisk = polstrede armlener, moderne = lave og kantete, avrundet = myke former
  ikKivik3: { size: S(228, 95, 83), sofa: true, colors: true, build: sofa('classic', 228, 95, 3), shop: shop('KIVIK 3-seters sofa', 5495, 'KIVIK sofa') },
  ikKivikCh: { size: S(280, 163, 83), sofa: true, colors: true, vh: true, build: sofa('classic', 280, 95, 2, { chaise: { cl: 1.63, cw: 0.9 } }), shop: shop('KIVIK 3-seters sofa med sjeselong', 8690, 'KIVIK sjeselong') },
  ikSoderhamn3: { size: S(198, 99, 83), sofa: true, colors: true, build: sofa('modern', 198, 99, 3), shop: shop('SÖDERHAMN 3-seters sofa', 6495, 'SÖDERHAMN sofa') },
  ikJattebo3: { size: S(240, 95, 71), sofa: true, colors: true, build: sofa('modern', 240, 95, 3), shop: shop('JÄTTEBO 3-seters modulsofa', 12990, 'JÄTTEBO') },
  ikLillesater3: { size: S(201, 90, 69), sofa: true, colors: true, build: sofa('round', 201, 90), shop: shop('LILLESÄTER 3-seters sofa', null, 'LILLESÄTER sofa') },
  ikStockholm3: { size: S(233, 103, 84), sofa: true, colors: true, build: sofa('round', 233, 103), shop: shop('STOCKHOLM 2025 3-seters sofa', 16995, 'STOCKHOLM 2025 sofa') },
  ikGlostad2: { size: S(134, 79, 75), sofa: true, colors: true, build: sofa('modern', 134, 79, 2), shop: shop('GLOSTAD 2-seters sofa', 1495, 'GLOSTAD') },
  // stoler
  ikPoang: { size: S(68, 82, 100), colors: true, build: sofa('modern', 68, 82, 1, { sofa: false }), shop: shop('POÄNG lenestol', 995, 'POÄNG lenestol') },
  ikStrandmon: { size: S(82, 96, 101), colors: true, build: sofa('classic', 82, 96, 1, { sofa: false }), shop: shop('STRANDMON ørelappstol', 3795, 'STRANDMON') },
  ikLillesaterChair: { size: S(70, 79, 71), colors: true, build: sofa('round', 70, 79, 1, { sofa: false }), shop: shop('LILLESÄTER svinglenestol', 2995, 'LILLESÄTER svinglenestol') },
  ikDyvlinge: { size: S(63, 75, 68), colors: true, build: sofa('round', 63, 75, 1, { sofa: false }), shop: shop('DYVLINGE svinglenestol', 2495, 'DYVLINGE') },
  ikLisaboChair: { size: S(46, 49, 83), build: C('chair', 46, 49, 83), shop: shop('LISABO stol', 795, 'LISABO stol') },
  // bord
  ikLack: { size: S(90, 55, 45), build: C('ctable', 90, 55, 45), shop: shop('LACK bord 90×55', 399, 'LACK bord') },
  ikStockholmTable: { size: S(180, 59, 40), build: C('ctable', 180, 59, 40), shop: shop('STOCKHOLM bord 180×59', 2995, 'STOCKHOLM bord') },
  ikKragsta: { size: S(90, 90, 48), build: C('cround', 90, 90, 48), shop: shop('KRAGSTA bord Ø 90', 1695, 'KRAGSTA') },
  ikLisabo: { size: S(140, 78, 74), build: C('table', 140, 78, 74), shop: shop('LISABO bord 140×78', 2595, 'LISABO bord') },
  ikMicke: { size: S(105, 50, 75), build: C('desk', 105, 50, 75), shop: shop('MICKE skrivebord 105×50', 1495, 'MICKE skrivebord') },
  ikLagkapten: { size: S(120, 60, 73), build: C('desk', 120, 60, 73), shop: shop('LAGKAPTEN / ADILS skrivebord 120×60', 795, 'LAGKAPTEN ADILS') },
  // oppbevaring
  ikBilly: { wall: true, size: S(80, 28, 202), build: C('shelf', 80, 28, 202), shop: shop('BILLY bokhylle 80×28×202', 895, 'BILLY bokhylle') },
  ikKallax24: { wall: true, size: S(77, 39, 147), build: C('shelf', 77, 39, 147), shop: shop('KALLAX hylle 77×147', 995, 'KALLAX hylle') },
  ikKallax44: { wall: true, size: S(147, 39, 147), build: C('shelf', 147, 39, 147), shop: shop('KALLAX hylle 147×147', null, 'KALLAX hylle') },
  ikBesta: { wall: true, size: S(180, 40, 38), build: C('bench', 180, 40, 38), shop: shop('BESTÅ TV-benk 180×40×38', 1095, 'BESTÅ TV-benk') },
  ikLackTv: { wall: true, size: S(160, 35, 36), build: C('bench', 160, 35, 36), shop: shop('LACK TV-benk 160×35', 699, 'LACK TV-benk') },
  ikTonstad: { wall: true, size: S(178, 37, 55), build: C('bench', 178, 37, 55), shop: shop('TONSTAD TV-benk 178×37', 3495, 'TONSTAD TV-benk') },
  ikHemnes8: { wall: true, size: S(160, 50, 96), build: C('dresser', 160, 50, 96), shop: shop('HEMNES kommode 8 skuffer', 3695, 'HEMNES kommode 8') },
  ikStoremolla: { wall: true, size: S(171, 50, 91), build: C('dresser', 171, 50, 91), shop: shop('STOREMOLLA kommode 8 skuffer', 4995, 'STOREMOLLA') },
  ikPax: { wall: true, size: S(100, 58, 201), build: C('wardrobe', 100, 58, 201), shop: shop('PAX garderobeskap 100×58×201', null, 'PAX garderobe') },
  // senger (bredde × lengde)
  ikMalm160: { size: S(176, 209, 100), colors: true, build: C('bed', 176, 209, 45), shop: shop('MALM høy seng 160×200', 2895, 'MALM seng') },
  ikSlattum140: { size: S(144, 206, 85), colors: true, build: C('bed', 144, 206, 45), shop: shop('SLATTUM polstret seng 140×200', 1295, 'SLATTUM') },
  // tepper og planter
  ikStoense: { size: S(200, 300), build: C('rug', 200, 300, 1), shop: shop('STOENSE teppe 200×300', 1795, 'STOENSE') },
  ikLohals: { size: S(160, 230), build: C('rug', 160, 230, 1), shop: shop('LOHALS teppe 160×230', 1195, 'LOHALS') },
  ikFejka: { size: 'Ø 21 cm · 170 cm', build: g => buildPlantSized(g, { h: 1.7 }), shop: shop('FEJKA kunstig bjerkefiken', 699, 'FEJKA bjerkefiken') },
};
Object.values(IKEA).forEach(T => { T.group = 'ikea'; });

export { IKEA };
