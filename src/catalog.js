import { CUSTOM, buildChaise, buildChaise250, buildCoffee, buildCorner32, buildCustom, buildDining, buildHood, buildKBase, buildKTall, buildKUpper, buildLamp, buildNeck, buildOpenEnd, buildPall, buildPlant, buildRug, buildShelf, buildStraight, buildTV, buildTvBench, ck } from './furniture.js';

const itemColors=(t,o)=>!!(TYPES[t]&&TYPES[t].colors)||(t==='custom'&&!!CUSTOM[ck(o)].colors);
const TYPES={
  chaise:{group:'hanami',name:'3-seter sjeselong',size:'308 × 157 cm',sofa:true,home:true,colors:true,vh:true,build:buildChaise},
  corner:{group:'hanami',name:'3-seter åpen ende',size:'295 × 215 cm',sofa:true,home:true,colors:true,vh:true,build:buildOpenEnd},
  corner32:{group:'hanami',name:'32/23 hjørnesofa',size:'295 × 275 cm',sofa:true,home:true,colors:true,vh:true,build:buildCorner32},
  sofa3:{group:'hanami',name:'3-seter',size:'218 × 100 cm',sofa:true,home:true,colors:true,build:g=>buildStraight(g,2.18,2,true)},
  sofa25:{group:'hanami',name:'2,5-seter',size:'198 × 100 cm',sofa:true,home:true,colors:true,build:g=>buildStraight(g,1.98,2,true)},
  seat1:{group:'hanami',name:'1-seter',size:'108 × 100 cm',colors:true,build:g=>buildStraight(g,1.08,1,true)},
  chairup:{group:'hanami',name:'Stol hekledd',size:'80 × 100 cm',colors:true,build:g=>buildStraight(g,0.8,1,false)},
  pall:{group:'hanami',name:'Pall',size:'90 × 70 cm, høyde 48',colors:true,build:buildPall},
  neck:{group:'hanami',name:'Nakkestøtte',size:'Bredde 57 cm',colors:true,build:buildNeck},
  chaise250:{group:'sofa2',name:'Sjeselongsofa 250',size:'250 × 162 cm',sofa:true,home:true,colors:true,vh:true,build:buildChaise250},
  tv55:{name:'TV 55″',size:'123 × 71 cm',home:true,tv:true,build:g=>buildTV(g,1.21,0.68)},
  tv65:{name:'TV 65″',size:'146 × 84 cm',home:true,tv:true,build:g=>buildTV(g,1.43,0.81)},
  coffee:{name:'Salongbord, rundt',size:'Ø 66 cm',home:true,build:buildCoffee},
  dining:{name:'Spisebord med 4 stoler',size:'Ø 100 cm',home:true,build:buildDining},
  tvbench:{name:'TV-benk',size:'160 × 40 cm',home:true,build:buildTvBench},
  shelf:{name:'Bokhylle',size:'80 × 30 × 200 cm',build:buildShelf},
  lamp:{name:'Gulvlampe',size:'Ø 38 cm',build:buildLamp},
  plant:{name:'Plante',size:'Ø 35 cm',home:true,build:buildPlant},
  rug:{name:'Teppe',size:'285 × 325 cm',home:true,build:buildRug},
  kb40:{group:'kitchen',name:'Benkeskap 40',size:'40 × 60 cm',build:g=>buildKBase(g,0.4)},
  kb60:{group:'kitchen',name:'Benkeskap 60',size:'60 × 60 cm',build:g=>buildKBase(g,0.6)},
  ksink:{group:'kitchen',name:'Benk med vask 80',size:'80 × 60 cm',build:g=>buildKBase(g,0.8,'sink')},
  kstove:{group:'kitchen',name:'Benk med koketopp 60',size:'60 × 60 cm',build:g=>buildKBase(g,0.6,'stove')},
  kfridge:{group:'kitchen',name:'Kjøleskap 60',size:'60 × 60 × 220 cm',build:g=>buildKTall(g,true)},
  ktall:{group:'kitchen',name:'Høyskap 60',size:'60 × 60 × 220 cm',build:g=>buildKTall(g,false)},
  kupper:{group:'kitchen',name:'Overskap 60',size:'60 × 35 cm',build:g=>buildKUpper(g,0.6)},
  khood:{group:'kitchen',name:'Ventilator 60',size:'60 × 46 cm',build:buildHood},
  custom:{name:'Eget møbel',build:buildCustom},
};
// ting som henger på eller står inntil veggen: TV, kjøkken, overskap, bokhylle og TV-benk
const isWallItem=(t,o)=>{const T=TYPES[t];return !!T&&(T.tv||T.group==='kitchen'||t==='shelf'||t==='tvbench'||(t==='custom'&&!!CUSTOM[ck(o)].wall));};

export { itemColors, TYPES, isWallItem };
