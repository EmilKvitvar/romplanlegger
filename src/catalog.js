import { CUSTOM, buildChaise, buildChaise250, buildCoffee, buildCorner32, buildCustom, buildDining, buildHood, buildKBase, buildKTall, buildKUpper, buildLamp, buildNeck, buildOpenEnd, buildPall, buildPlant, buildRug, buildShelf, buildStraight, buildTV, buildTvBench, ck } from './furniture.js';
import { t as tr } from './i18n.js';

const itemColors=(t,o)=>!!(TYPES[t]&&TYPES[t].colors)||(t==='custom'&&!!CUSTOM[ck(o)].colors);
const TYPES={
  chaise:{group:'hanami',size:'308 × 157 cm',sofa:true,home:true,colors:true,vh:true,build:buildChaise},
  corner:{group:'hanami',size:'295 × 215 cm',sofa:true,home:true,colors:true,vh:true,build:buildOpenEnd},
  corner32:{group:'hanami',size:'295 × 275 cm',sofa:true,home:true,colors:true,vh:true,build:buildCorner32},
  sofa3:{group:'hanami',size:'218 × 100 cm',sofa:true,home:true,colors:true,build:g=>buildStraight(g,2.18,2,true)},
  sofa25:{group:'hanami',size:'198 × 100 cm',sofa:true,home:true,colors:true,build:g=>buildStraight(g,1.98,2,true)},
  seat1:{group:'hanami',size:'108 × 100 cm',colors:true,build:g=>buildStraight(g,1.08,1,true)},
  chairup:{group:'hanami',size:'80 × 100 cm',colors:true,build:g=>buildStraight(g,0.8,1,false)},
  pall:{group:'hanami',colors:true,build:buildPall},
  neck:{group:'hanami',colors:true,build:buildNeck},
  chaise250:{group:'sofa2',size:'250 × 162 cm',sofa:true,home:true,colors:true,vh:true,build:buildChaise250},
  tv55:{size:'123 × 71 cm',home:true,tv:true,build:g=>buildTV(g,1.21,0.68)},
  tv65:{size:'146 × 84 cm',home:true,tv:true,build:g=>buildTV(g,1.43,0.81)},
  coffee:{size:'Ø 66 cm',home:true,build:buildCoffee},
  dining:{size:'Ø 100 cm',home:true,build:buildDining},
  tvbench:{size:'160 × 40 cm',home:true,build:buildTvBench},
  shelf:{size:'80 × 30 × 200 cm',build:buildShelf},
  lamp:{size:'Ø 38 cm',build:buildLamp},
  plant:{size:'Ø 35 cm',home:true,build:buildPlant},
  rug:{size:'285 × 325 cm',home:true,build:buildRug},
  kb40:{group:'kitchen',size:'40 × 60 cm',build:g=>buildKBase(g,0.4)},
  kb60:{group:'kitchen',size:'60 × 60 cm',build:g=>buildKBase(g,0.6)},
  ksink:{group:'kitchen',size:'80 × 60 cm',build:g=>buildKBase(g,0.8,'sink')},
  kstove:{group:'kitchen',size:'60 × 60 cm',build:g=>buildKBase(g,0.6,'stove')},
  kfridge:{group:'kitchen',size:'60 × 60 × 220 cm',build:g=>buildKTall(g,true)},
  ktall:{group:'kitchen',size:'60 × 60 × 220 cm',build:g=>buildKTall(g,false)},
  kupper:{group:'kitchen',size:'60 × 35 cm',build:g=>buildKUpper(g,0.6)},
  khood:{group:'kitchen',size:'60 × 46 cm',build:buildHood},
  custom:{build:buildCustom},
};
// navn (og mål med ord i) kommer fra språkfila: type.<nøkkel> og size.<nøkkel>
Object.entries(TYPES).forEach(([k,T])=>{T.name=tr('type.'+k);if(k==='pall'||k==='neck')T.size=tr('size.'+k);});
// ting som henger på eller står inntil veggen: TV, kjøkken, overskap, bokhylle og TV-benk
const isWallItem=(t,o)=>{const T=TYPES[t];return !!T&&(T.tv||T.group==='kitchen'||t==='shelf'||t==='tvbench'||(t==='custom'&&!!CUSTOM[ck(o)].wall));};

export { itemColors, TYPES, isWallItem };
