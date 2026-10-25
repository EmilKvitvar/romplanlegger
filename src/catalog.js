import { CUSTOM, buildChaise, buildChaise250, buildCoffee, buildCorner32, buildCustom, buildDining, buildHood, buildKBase, buildKTall, buildKUpper, buildLamp, buildNeck, buildOpenEnd, buildPall, buildPlant, buildRug, buildShelf, buildStraight, buildTV, buildTvBench, ck } from './furniture.js';
import { buildSpeaker, buildDiningRect, buildOttoman, buildPlantSized, buildPouf, buildRoundRug, buildSideTable, buildSofa, buildStandTV, buildTableLamp } from './furniture-generic.js';
import { t as tr } from './i18n.js';
import { M } from './materials.js';
import { buildBathtub, buildCoatHooks, buildCoatStand, buildConsole, buildHallBench, buildMirrorCabinet, buildShoeRack, buildShower, buildTallMirror, buildToilet, buildTowelRail, buildVanity, buildWasher } from './furniture-rooms.js';
import { buildModel } from './models.js';
import { IKEA } from './ikea.js';
import { buildMattressSofa, buildAkari, buildCheckerRug, buildCloudSofa, buildFluted, buildMushroomLamp, buildPacha, buildSkirtSofa, buildTogo, buildTravCoffee, buildTravSide, buildWavyMirror } from './furniture-trend.js';
import { buildArcLamp, buildBarCart, buildBarStool, buildBeanBag, buildBunkBed, buildCrib, buildEasel, buildFireplace, buildGuitar, buildHeatPump, buildIsland, buildKidBed, buildKidsTable, buildPiano, buildRadiator, buildTeepee, buildToyChest, buildWoodStove } from './furniture-extra.js';
import { buildDeskArm, buildWallArm, buildGameConsole, buildDeskL, buildDesk, buildDeskLamp, buildDualMonitors, buildGamingChair, buildKeyboard, buildLaptop, buildMonitor27, buildOfficeChair, buildPcTower, buildPedestal, buildUltrawide } from './furniture-office.js';

const itemColors=(t,o)=>!!(TYPES[t]&&TYPES[t].colors)||(t==='custom'&&!!CUSTOM[ck(o)].colors);
const S=(w,d,h)=>h?`${w} × ${d} × ${h} cm`:`${w} × ${d} cm`,O=d=>`Ø ${d} cm`;
// mål i cm til buildCustom (bredde langs z, dybde langs x)
const C=(k,w,d,h)=>g=>buildCustom(g,{k,w,d,h});
// ekte 3D-modell (models.js): mål i meter som modellen har; rot snur fronten mot −x. Fotomodellene (Poly Haven) passet ikke
// stilen til resten (Emil 2026-10-22), så de er legacy: rom som har dem, viser dem fortsatt, men de er ikke i katalogen
const MD=(id,w,d,h,rot=-Math.PI/2,extra)=>({model:id,legacy:true,build:g=>buildModel(g,Object.assign({id,w,d,h,rot},extra))});
const sofa=(style,w,d,seats,extra)=>g=>buildSofa(g,Object.assign({style,w:w/100,d:d/100,seats},extra));
/* group: kategorien i katalogen (ikea, trend, sofas, chairs, tables, storage, beds, kids, media, office, hobby, decor, heat, kitchen, bath, hall).
   partsBox: rammen løse deler (parts.js) må holde seg inne i under «Rediger deler», i byggerens koordinater; uten den: delene + 30 cm.
   shop: ekte produkt (ikea.js): {b: butikk, n: produktnavn, p: pris i kr eller null, url}; ui/shop.js viser Kjøp-knapp og handleliste.
   wall: står inntil eller henger på veggen (følger veggen når den flyttes, skjules med den når den kuttes og henger over 30 cm).
   legacy: finnes bare så eldre prosjekter kan lastes (Hanami-modellene var eksempler, og fotomodellene fra MD()), vises ikke i katalogen.
   stack: står oppå det møbelet som er under (TV på fot, bordlampe, liten plante); høyden finnes automatisk.
   model: bygges av en ekte 3D-modell (models.js) i stedet for av bokser.
   speaker: høyttaler til lydmodusen (sound.js): main, bar eller sub. */
const TYPES={
  // sofaer
  sofa2c:{group:'sofas',size:S(170,90),sofa:true,colors:true,build:sofa('classic',170,90,2)},
  sofa3c:{group:'sofas',size:S(215,92),sofa:true,home:true,colors:true,build:sofa('classic',215,92,3)},
  sofa3m:{group:'sofas',size:S(220,95),sofa:true,home:true,colors:true,build:sofa('modern',220,95,3)},
  sofa4m:{group:'sofas',size:S(270,95),sofa:true,colors:true,build:sofa('modern',270,95,4)},
  sofa3r:{group:'sofas',size:S(230,100),sofa:true,home:true,colors:true,build:sofa('round',230,100)},
  loveseat:{group:'sofas',size:S(150,88),sofa:true,colors:true,build:sofa('round',150,88)},
  cornerm:{group:'sofas',size:S(270,160),sofa:true,home:true,colors:true,vh:true,build:sofa('modern',270,95,2,{chaise:{cl:1.6,cw:0.9}})},
  cornerc:{group:'sofas',size:S(245,155),sofa:true,home:true,colors:true,vh:true,build:sofa('classic',245,92,2,{chaise:{cl:1.55,cw:0.85}})},
  cornerr:{group:'sofas',size:S(290,170),sofa:true,colors:true,vh:true,build:sofa('round',290,100,undefined,{chaise:{cl:1.7,cw:1.0}})},
  // stoler
  lounge:{group:'chairs',size:S(101,119),...MD('mid_century_lounge_chair',1.01,1.19,1.17)},
  ottomanl:{group:'chairs',size:S(88,62),...MD('Ottoman_01',0.88,0.62,0.62)},
  dchair2:{group:'chairs',size:S(43,58,97),...MD('dining_chair_02',0.43,0.58,0.97)},
  armc:{group:'chairs',size:S(88,88),colors:true,build:sofa('classic',88,88,1,{sofa:false})},
  armm:{group:'chairs',size:S(75,80),colors:true,build:sofa('modern',75,80,1,{sofa:false})},
  armr:{group:'chairs',size:S(92,90),colors:true,build:sofa('round',92,90,1,{sofa:false})},
  dchair:{group:'chairs',size:S(45,52,85),build:C('chair',45,52,85)},
  pouf:{group:'chairs',size:O(55),colors:true,build:g=>buildPouf(g,{w:0.55,h:0.42})},
  ottoman:{group:'chairs',size:S(90,60),colors:true,build:g=>buildOttoman(g,{w:0.9,d:0.6,h:0.42})},
  // bord
  coffeew:{group:'tables',size:S(120,60),...MD('modern_coffee_table_01',1.2,0.6,0.39,0)},
  coffeem:{group:'tables',size:O(130),...MD('coffee_table_round_01',1.3,1.3,0.49)},
  sidew:{group:'tables',size:S(55,45),...MD('side_table_01',0.55,0.45,0.55)},
  coffee:{group:'tables',size:O(66),home:true,build:buildCoffee},
  coffeer:{group:'tables',size:S(110,60),build:C('table',110,60,42)},
  sidet:{group:'tables',size:O(45),build:g=>buildSideTable(g,{w:0.45,h:0.52})},
  dining:{group:'tables',size:O(100),home:true,build:buildDining},
  dining6:{group:'tables',size:S(180,90),build:g=>buildDiningRect(g,{w:1.8,d:0.9,n:6})},
  dining4r:{group:'tables',size:S(140,80),build:g=>buildDiningRect(g,{w:1.4,d:0.8,n:4})},
  tablet:{group:'tables',size:S(160,90,75),build:C('table',160,90,75)},
  desk:{group:'tables',size:S(120,60,75),build:C('table',120,60,75)},
  // oppbevaring
  shelfw:{group:'storage',size:S(108,37,156),...MD('wooden_display_shelves_01',1.08,0.37,1.56,0)},
  drawerw:{group:'storage',size:S(114,49,188),...MD('drawer_cabinet',1.14,0.49,1.88)},
  tvbench:{group:'storage',size:S(160,40),home:true,build:buildTvBench},
  tvbenchl:{group:'storage',size:S(200,45,45),build:C('bench',200,45,45)},
  shelf:{group:'storage',size:S(80,30,200),build:buildShelf},
  shelflow:{group:'storage',size:S(120,35,90),build:C('shelf',120,35,90)},
  sideboard:{group:'storage',size:S(160,45,75),build:C('dresser',160,45,75)},
  dresser:{group:'storage',size:S(100,45,80),build:C('dresser',100,45,80)},
  bedside:{group:'storage',size:S(45,40,50),build:C('dresser',45,40,50)},
  wardrobe:{group:'storage',size:S(100,60,200),build:C('wardrobe',100,60,200)},
  wardrobe2:{group:'storage',size:S(150,60,210),build:C('wardrobe',150,60,210)},
  // senger (bredde × lengde)
  bed90:{group:'beds',size:S(90,200),colors:true,build:C('bed',90,200,45)},
  bed140:{group:'beds',size:S(140,200),colors:true,build:C('bed',140,200,45)},
  bed160:{group:'beds',size:S(160,200),colors:true,build:C('bed',160,200,45)},
  bed180:{group:'beds',size:S(180,200),colors:true,build:C('bed',180,200,45)},
  // TV og medier
  tvs43:{group:'media',size:S(97,57),tv:true,stack:true,build:g=>buildStandTV(g,{w:0.95,h:0.54})},
  tvs55:{group:'media',size:S(123,71),tv:true,stack:true,build:g=>buildStandTV(g,{w:1.21,h:0.68})},
  tvs65:{group:'media',size:S(146,84),tv:true,stack:true,build:g=>buildStandTV(g,{w:1.43,h:0.81})},
  tvs75:{group:'media',size:S(168,97),tv:true,stack:true,build:g=>buildStandTV(g,{w:1.66,h:0.94})},
  tv55:{group:'media',size:S(123,71),home:true,tv:true,build:g=>buildTV(g,1.21,0.68)},
  // høyttalere (speaker: main = stereo, bar = soundbar, sub = subwoofer); fronten mot +x
  spkfloor:{group:'media',size:S(22,30,100),speaker:'main',build:g=>buildSpeaker(g,{w:0.22,d:0.3,h:1.0,drivers:3})},
  spkshelf:{group:'media',size:S(18,24,30),speaker:'main',stack:true,build:g=>buildSpeaker(g,{w:0.18,d:0.24,h:0.3,drivers:2})},
  soundbar:{group:'media',size:S(100,10,7),speaker:'bar',stack:true,build:g=>buildSpeaker(g,{w:1.0,d:0.1,h:0.07,kind:'bar'})},
  subwoofer:{group:'media',size:S(35,35,38),speaker:'sub',build:g=>buildSpeaker(g,{w:0.35,d:0.35,h:0.38,kind:'sub'})},
  tv65:{group:'media',size:S(146,84),home:true,tv:true,build:g=>buildTV(g,1.43,0.81)},
  // pynt
  plantp:{group:'decor',size:O(70),...MD('potted_plant_02',0.7,0.66,0.84)},
  plantsm:{group:'decor',size:O(18),stack:true,...MD('potted_plant_04',0.17,0.18,0.27)},
  vase:{group:'decor',size:O(20),stack:true,...MD('ceramic_vase_01',0.2,0.2,0.4)},
  rug:{group:'decor',size:S(285,325),home:true,build:buildRug},
  rugm:{group:'decor',size:S(200,300),build:C('rug',200,300,1)},
  rugr:{group:'decor',size:O(200),build:g=>buildRoundRug(g,{w:2.0})},
  plant:{group:'decor',size:O(35),home:true,build:buildPlant},
  plants:{group:'decor',size:O(20),stack:true,build:g=>buildPlantSized(g,{h:0.35})},
  plantl:{group:'decor',size:O(50),build:g=>buildPlantSized(g,{h:1.5})},
  lamp:{group:'decor',size:O(38),build:buildLamp},
  tlamp:{group:'decor',size:O(24),stack:true,build:buildTableLamp},
  // kjøkken
  kb40:{group:'kitchen',size:S(40,60),build:g=>buildKBase(g,0.4)},
  kb60:{group:'kitchen',size:S(60,60),build:g=>buildKBase(g,0.6)},
  ksink:{group:'kitchen',size:S(80,60),build:g=>buildKBase(g,0.8,'sink')},
  kstove:{group:'kitchen',size:S(60,60),build:g=>buildKBase(g,0.6,'stove')},
  kfridge:{group:'kitchen',size:S(60,60,220),build:g=>buildKTall(g,true)},
  ktall:{group:'kitchen',size:S(60,60,220),build:g=>buildKTall(g,false)},
  kupper:{group:'kitchen',size:S(60,35),build:g=>buildKUpper(g,0.6)},
  khood:{group:'kitchen',size:S(60,46),build:buildHood},
  // kontor og gaming (furniture-office.js); skjermer, PC, laptop, tastatur og lampe står oppå pulten (stack)
  desk120:{group:'office',size:S(120,60,75),wall:true,build:g=>buildDesk(g,{w:1.2,d:0.6})},
  desk160:{group:'office',size:S(160,80,75),wall:true,build:g=>buildDesk(g,{w:1.6,d:0.8})},
  deskstand:{group:'office',size:S(140,70,110),wall:true,build:g=>buildDesk(g,{w:1.4,d:0.7,h:1.1,sit:true,top:M.white,leg:M.steel})},
  deskgaming:{group:'office',size:S(160,80,75),wall:true,build:g=>buildDesk(g,{w:1.6,d:0.8,top:M.black,pad:true,led:true})},
  deskl:{group:'office',size:S(160,120,75),wall:true,build:g=>buildDeskL(g,{w:1.6,d:0.6,w2:1.2,d2:0.6})},
  officechair:{group:'office',size:S(65,65,110),build:buildOfficeChair},
  gamingchair:{group:'office',size:S(70,70,130),colors:true,build:buildGamingChair},
  monitor27:{group:'office',size:S(61,25,46),stack:true,build:buildMonitor27},
  ultrawide:{group:'office',size:S(80,25,47),stack:true,build:buildUltrawide},
  dualmon:{group:'office',size:S(125,25,46),stack:true,build:buildDualMonitors},
  // skjermarmer: pultfeste står oppå pulten med klemma bak (stack), veggfeste henger på veggen (wall)
  armdesk27:{group:'office',size:S(61,30,46),stack:true,build:g=>buildDeskArm(g,{w:0.61,h:0.36})},
  armdeskuw:{group:'office',size:S(80,30,47),stack:true,build:g=>buildDeskArm(g,{w:0.8,h:0.37})},
  armdesk2:{group:'office',size:S(125,30,46),stack:true,build:g=>buildDeskArm(g,{w:0.61,h:0.36,n:2})},
  armwall27:{group:'office',size:S(61,20,36),wall:true,build:g=>buildWallArm(g,{w:0.61,h:0.36})},
  armwalluw:{group:'office',size:S(80,20,37),wall:true,build:g=>buildWallArm(g,{w:0.8,h:0.37})},
  armwall2:{group:'office',size:S(125,20,36),wall:true,build:g=>buildWallArm(g,{w:0.61,h:0.36,n:2})},
  pctower:{group:'office',size:S(22,45,45),stack:true,build:buildPcTower},
  laptop:{group:'office',size:S(32,22),stack:true,build:buildLaptop},
  keyboard:{group:'office',size:S(70,30),stack:true,build:buildKeyboard},
  desklamp:{group:'office',size:S(18,40),stack:true,build:buildDeskLamp},
  pedestal:{group:'office',size:S(42,50,60),build:buildPedestal},
  gconsole:{group:'office',size:S(26,39,10),stack:true,build:buildGameConsole},
  // TikTok-favoritter (furniture-trend.js)
  cloudsofa:{group:'trend',size:S(300,110,78),sofa:true,colors:true,build:buildCloudSofa},
  skirtsofa:{group:'trend',size:S(210,92,82),sofa:true,colors:true,build:buildSkirtSofa},
  matsofa:{group:'trend',size:S(200,100,70),sofa:true,colors:true,fabric:'corduroy',partsBox:{x0:-1.6,x1:0.55,z0:-1.1,z1:1.1},wall:true,build:g=>buildMattressSofa(g,false),shop:{b:'OMHU',n:'OMHU Teddy sofa',p:null,url:'https://omhucph.com/search?q=teddy'}},
  matsofaopen:{group:'trend',size:S(200,200,53),colors:true,fabric:'corduroy',partsBox:{x0:-1.6,x1:0.55,z0:-1.1,z1:1.1},wall:true,build:g=>buildMattressSofa(g,true),shop:{b:'OMHU',n:'OMHU Teddy sofa',p:null,url:'https://omhucph.com/search?q=teddy'}},
  togo:{group:'trend',size:S(130,100,70),sofa:true,colors:true,build:buildTogo},
  pacha:{group:'trend',size:S(80,90,62),colors:true,build:buildPacha},
  mushroom:{group:'trend',size:S(30,30,43),stack:true,build:buildMushroomLamp},
  wavymirror:{group:'trend',size:S(76,6,180),wall:true,build:buildWavyMirror},
  checkerrug:{group:'trend',size:S(140,200),build:buildCheckerRug},
  akari:{group:'trend',size:S(55,55,150),build:buildAkari},
  travcoffee:{group:'trend',size:S(120,60,35),build:buildTravCoffee},
  travside:{group:'trend',size:O(44),build:buildTravSide},
  fluted:{group:'trend',size:S(160,45,75),wall:true,build:buildFluted},
  // barnerom, peis og varme, hobby (furniture-extra.js)
  kidbed:{group:'kids',size:S(97,206,85),colors:true,wall:true,build:buildKidBed},
  bunkbed:{group:'kids',size:S(97,206,160),colors:true,wall:true,build:buildBunkBed},
  crib:{group:'kids',size:S(65,125,90),wall:true,build:buildCrib},
  toychest:{group:'kids',size:S(70,40,45),build:buildToyChest},
  kidstable:{group:'kids',size:S(130,60,55),build:buildKidsTable},
  teepee:{group:'kids',size:S(120,120,170),build:buildTeepee},
  woodstove:{group:'heat',size:S(48,45,100),build:buildWoodStove},
  fireplace:{group:'heat',size:S(156,60,115),wall:true,build:buildFireplace},
  heatpump:{group:'heat',size:S(80,22,30),wall:true,build:buildHeatPump},
  radiator:{group:'heat',size:S(100,10,60),wall:true,build:buildRadiator},
  piano:{group:'hobby',size:S(150,110,125),wall:true,build:buildPiano},
  guitar:{group:'hobby',size:S(40,30,130),build:buildGuitar},
  barcart:{group:'hobby',size:S(70,40,90),build:buildBarCart},
  easel:{group:'hobby',size:S(70,60,175),build:buildEasel},
  island:{group:'kitchen',size:S(184,102,92),build:buildIsland},
  barstool:{group:'kitchen',size:O(36),build:buildBarStool},
  beanbag:{group:'chairs',size:O(90),colors:true,build:buildBeanBag},
  arclamp:{group:'decor',size:S(30,165,200),build:buildArcLamp},
  // bad
  toilet:{group:'bath',size:S(38,65,80),wall:true,build:buildToilet},
  vanity60:{group:'bath',size:S(60,46),wall:true,build:g=>buildVanity(g,0.6)},
  vanity80:{group:'bath',size:S(80,46),wall:true,build:g=>buildVanity(g,0.8)},
  shower:{group:'bath',size:S(90,90,200),build:buildShower},
  bathtub:{group:'bath',size:S(170,75,55),wall:true,build:buildBathtub},
  washer:{group:'bath',size:S(60,60,85),wall:true,build:g=>buildWasher(g,false)},
  dryer:{group:'bath',size:S(60,60,85),stack:true,build:g=>buildWasher(g,true)},
  towelrail:{group:'bath',size:S(50,6,80),wall:true,build:buildTowelRail},
  mirrorcab:{group:'bath',size:S(60,15,70),wall:true,build:buildMirrorCabinet},
  bathmat:{group:'bath',size:S(80,50),build:C('rug',80,50,1)},
  // gang
  shoerack:{group:'hall',size:S(80,30,50),wall:true,build:buildShoeRack},
  coathooks:{group:'hall',size:S(80,15),wall:true,build:buildCoatHooks},
  hallbench:{group:'hall',size:S(100,35,48),wall:true,build:buildHallBench},
  tallmirror:{group:'hall',size:S(50,3,170),wall:true,build:buildTallMirror},
  console:{group:'hall',size:S(100,30,80),wall:true,build:buildConsole},
  coatstand:{group:'hall',size:O(40),build:buildCoatStand},
  // ekte IKEA-møbler med riktige mål, butikk og pris (ikea.js)
  ...IKEA,
  // eldre (vises ikke i katalogen)
  chaise:{group:'hanami',legacy:true,size:S(308,157),sofa:true,home:true,colors:true,vh:true,build:buildChaise},
  corner:{group:'hanami',legacy:true,size:S(295,215),sofa:true,home:true,colors:true,vh:true,build:buildOpenEnd},
  corner32:{group:'hanami',legacy:true,size:S(295,275),sofa:true,home:true,colors:true,vh:true,build:buildCorner32},
  sofa3:{group:'hanami',legacy:true,size:S(218,100),sofa:true,home:true,colors:true,build:g=>buildStraight(g,2.18,2,true)},
  sofa25:{group:'hanami',legacy:true,size:S(198,100),sofa:true,home:true,colors:true,build:g=>buildStraight(g,1.98,2,true)},
  seat1:{group:'hanami',legacy:true,size:S(108,100),colors:true,build:g=>buildStraight(g,1.08,1,true)},
  chairup:{group:'hanami',legacy:true,size:S(80,100),colors:true,build:g=>buildStraight(g,0.8,1,false)},
  pall:{group:'hanami',legacy:true,colors:true,build:buildPall},
  neck:{group:'hanami',legacy:true,colors:true,build:buildNeck},
  chaise250:{group:'sofa2',legacy:true,size:S(250,162),sofa:true,home:true,colors:true,vh:true,build:buildChaise250},
  custom:{build:buildCustom},
};
// navn (og mål med ord i) kommer fra språkfila: type.<nøkkel> og size.<nøkkel>
Object.entries(TYPES).forEach(([k,T])=>{T.name=tr('type.'+k);if(k==='pall'||k==='neck')T.size=tr('size.'+k);});
// rekkefølgen på kategoriene i katalogen
const GROUPS=['ikea','trend','sofas','chairs','tables','storage','beds','kids','media','office','hobby','decor','heat','kitchen','bath','hall'];
// ting som henger på eller står inntil veggen: TV, kjøkken, overskap, bokhylle, TV-benk og det som har wall (bad og gang)
const isWallItem=(t,o)=>{const T=TYPES[t];return !!T&&(T.wall||(T.tv&&!T.stack)||T.group==='kitchen'||t==='shelf'||t==='tvbench'||(t==='custom'&&!!CUSTOM[ck(o)].wall));};

export { itemColors, TYPES, GROUPS, isWallItem };
