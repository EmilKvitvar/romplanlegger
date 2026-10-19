import * as THREE from 'three';
import { BOOKS, M } from './materials.js';
import { boxR, cyl, dimGroup, dimLine, label, mesh } from './meshes.js';
import { H } from './util.js';

/* ---------- møbelbyggere ---------- */
/* Hanami (produktark): høyde 87, sittehøyde 48, sittedybde 58, dybde 100, armlene 65 høyt og 14 bredt, ben W55 5 cm.
   Sofaene bygges med ryggen mot kjøkkenet (x = 2,9), fronten mot TV-veggen og lengden langs z. */
const LEG=0.05,ARM=0.14;
function legs(g,pts){pts.forEach(([x,z])=>boxR(x-0.0275,x+0.0275,0,LEG,z-0.0275,z+0.0275,M.sofaLeg,g));}
function backCushionX(g,x0,x1,z0,z1){const m=boxR(x0,x1,0.46,0.88,z0,z1,M.fabric,g,0.07,0.012);m.rotation.z=-0.13;return m;}
function backCushionZ(g,x0,x1,z0,z1){const m=boxR(x0,x1,0.46,0.88,z0,z1,M.fabric,g,0.07,0.012);m.rotation.x=-0.13;return m;}
// sitteplass: omtrent der hodet er når du sitter midt i hovedsetet med ryggen mot puta
function seatPoint(g,x,z){const p=new THREE.Object3D();p.position.set(x,1.1,z);p.userData.seat=true;g.add(p);}
const hBase=(g,x0,x1,z0,z1)=>boxR(x0,x1,LEG,0.31,z0,z1,M.fabricDark,g,0.03);
const hBackX=(g,z0,z1)=>boxR(2.68,2.9,LEG,0.72,z0,z1,M.fabricDark,g,0.05);
const hBackZ=(g,x0,x1,z0)=>boxR(x0,x1,LEG,0.72,z0,z0+0.22,M.fabricDark,g,0.05);
const hArm=(g,x0,x1,z0,z1)=>boxR(x0,x1,LEG,0.65,z0,z1,M.fabricDark,g,0.05,0.008);
const seatBox=(g,x0,x1,z0,z1)=>boxR(x0,x1,0.31,0.48,z0,z1,M.fabric,g,0.06,0.016);
function hSeats(g,x0,x1,z0,z1,n){const w=(z1-z0)/n;for(let i=0;i<n;i++)seatBox(g,x0,x1,z0+i*w+0.005,z0+(i+1)*w-0.005);}
function hBacksX(g,z0,z1,n){const w=(z1-z0)/n;for(let i=0;i<n;i++)backCushionX(g,2.48,2.7,z0+i*w+0.005,z0+(i+1)*w-0.005);}
function hDims(g,len,lenTxt,depthA,depthB,depthZ,depthTxt){const d=dimGroup(g);dimLine(d,[3.02,len[0]],[3.02,len[1]],0.05,lenTxt);dimLine(d,[depthA,depthZ],[depthB,depthZ],0.05,depthTxt);}
function buildStraight(g,W,n,arms){ // 1-seter, stol, 2,5-seter, 3-seter
  const zc=1.65,z0=zc-W/2,z1=zc+W/2,a=arms?ARM:0,zi0=z0+a,zi1=z1-a;
  legs(g,[[1.93,z0+0.04],[2.87,z0+0.04],[1.93,z1-0.04],[2.87,z1-0.04]]);
  hBase(g,1.9,2.9,zi0,zi1);hBackX(g,zi0,zi1);
  if(arms){hArm(g,1.9,2.9,z0,zi0);hArm(g,1.9,2.9,zi1,z1);}
  hSeats(g,1.91,2.68,zi0,zi1,n);hBacksX(g,zi0,zi1,n);
  seatPoint(g,2.40,zc);
  hDims(g,[z0,z1],Math.round(W*100)+' cm',1.9,2.9,z1+0.12,'100 cm');
}
function buildChaise(g){ // 3-seter sjeselong 308 × 157: sjeselong uten armlene, armlene i motsatt ende
  legs(g,[[1.36,0.14],[1.36,1.02],[2.87,0.14],[1.93,3.14],[2.87,3.14]]);
  hBase(g,1.9,2.9,0.1,3.04);hBase(g,1.33,1.92,0.1,1.06);
  hBackX(g,0.1,3.04);hArm(g,1.9,2.9,3.04,3.18);
  seatBox(g,1.34,2.68,0.105,1.055);hSeats(g,1.91,2.68,1.06,3.04,2);
  backCushionX(g,2.48,2.7,0.105,1.055);hBacksX(g,1.06,3.04,2);
  seatPoint(g,2.40,2.05);
  hDims(g,[0.1,3.18],'308 cm',1.33,2.9,3.30,'157 cm');
}
function buildOpenEnd(g){ // 3-seter åpen ende 295 × 215
  legs(g,[[0.79,0.14],[0.79,1.06],[1.93,1.06],[2.87,0.14],[1.93,3.01],[2.87,3.01]]);
  hBase(g,1.9,2.9,0.1,2.91);hBase(g,0.75,1.92,0.1,1.1);
  hBackX(g,0.32,2.91);hBackZ(g,0.75,2.9,0.1);hArm(g,1.9,2.9,2.91,3.05);
  seatBox(g,1.91,2.68,0.325,1.1);hSeats(g,1.91,2.68,1.1,2.91,2);seatBox(g,0.76,1.9,0.325,1.095);
  backCushionX(g,2.48,2.7,0.33,1.1);hBacksX(g,1.1,2.91,2);
  backCushionZ(g,1.9,2.47,0.32,0.54);backCushionZ(g,0.77,1.89,0.32,0.54);
  seatPoint(g,2.40,2.0);
  hDims(g,[0.1,3.05],'295 cm',0.75,2.9,1.22,'215 cm');
}
function buildCorner32(g){ // 32/23 hjørnesofa 295 × 275, armlene i begge ender
  legs(g,[[0.19,0.14],[0.19,1.06],[1.93,1.06],[2.87,0.14],[1.93,3.01],[2.87,3.01]]);
  hBase(g,1.9,2.9,0.1,2.91);hBase(g,0.29,1.92,0.1,1.1);
  hBackX(g,0.32,2.91);hBackZ(g,0.29,2.9,0.1);
  hArm(g,1.9,2.9,2.91,3.05);hArm(g,0.15,0.29,0.1,1.1);
  seatBox(g,1.91,2.68,0.325,1.1);hSeats(g,1.91,2.68,1.1,2.91,2);
  seatBox(g,0.295,1.095,0.325,1.1);seatBox(g,1.105,1.9,0.325,1.1);
  backCushionX(g,2.48,2.7,0.33,1.1);hBacksX(g,1.1,2.91,2);
  backCushionZ(g,1.9,2.47,0.32,0.54);backCushionZ(g,1.1,1.89,0.32,0.54);backCushionZ(g,0.3,1.09,0.32,0.54);
  seatPoint(g,2.40,2.0);
  hDims(g,[0.1,3.05],'295 cm',0.15,2.9,1.22,'275 cm');
}
function buildChaise250(g){ // sjeselongsofa 250 × 162: høyde 85, sittehøyde 45, sittedybde 52, sjeselong til venstre
  const L=0.06,F=1.95,B=2.9,C=1.28,z0=0.1,z1=2.6,za=2.43;
  for(const [x,z] of [[1.33,0.15],[1.33,0.95],[2.85,0.15],[2.0,2.55],[2.85,2.55]])cyl(0.022,0.018,L,x,L/2,z,M.sofaLeg,g,14);
  boxR(F,B,L,0.28,z0,z1,M.fabricDark,g,0.04);boxR(C,F+0.02,L,0.28,z0,1.0,M.fabricDark,g,0.04);
  boxR(2.7,B,L,0.68,z0,za,M.fabricDark,g,0.06);
  boxR(2.22,B,L,0.62,z0,z0+0.17,M.fabricDark,g,0.07,0.01);                  // kort armlene bak på sjeselongsiden
  const ra=boxR(F,B,L,0.62,za,z1,M.fabricDark,g,0.08,0.012);ra.rotation.x=0.05; // svakt utsvingt armlene
  boxR(C+0.01,2.69,0.28,0.45,z0+0.01,0.995,M.fabric,g,0.07,0.02);           // sjeselongpute
  const w=(za-1.0)/2;for(let i=0;i<2;i++)boxR(F+0.01,2.69,0.28,0.45,1.0+i*w+0.005,1.0+(i+1)*w-0.005,M.fabric,g,0.07,0.02);
  const backs=[[z0+0.17,1.0],[1.0,1.0+w],[1.0+w,za]];
  backs.forEach(([a,b])=>{const m=boxR(2.47,2.7,0.43,0.86,a+0.005,b-0.005,M.fabric,g,0.08,0.015);m.rotation.z=-0.12;});
  backs.forEach(([a,b])=>{const c=(a+b)/2,m=boxR(2.34,2.5,0.5,0.84,c-0.27,c+0.27,M.fabric,g,0.08,0.02);m.rotation.z=-0.32;}); // pyntputer
  seatPoint(g,2.39,1.0+w);
  hDims(g,[z0,z1],'250 cm',C,B,z1+0.12,'162 cm');
}
function buildPall(g){ // 90 × 70, høyde 48
  legs(g,[[-0.41,-0.31],[0.41,-0.31],[-0.41,0.31],[0.41,0.31]]);
  boxR(-0.45,0.45,LEG,0.31,-0.35,0.35,M.fabricDark,g,0.03);seatBox(g,-0.445,0.445,-0.345,0.345);
}
function buildNeck(g){ // nakkestøtte, bredde 57: henger over ryggputa
  boxR(-0.285,0.285,0.8,1.02,-0.07,0.07,M.fabric,g,0.05,0.006);
}
function buildTV(g,w,h){ // på veggen, skjermen vender mot +x
  const zc=2.0,yc=1.145;
  boxR(0,0.05,yc-h/2-0.02,yc+h/2+0.02,zc-w/2-0.015,zc+w/2+0.015,M.black,g);
  const sc=mesh(new THREE.PlaneGeometry(w,h),M.screen,g,false,false);sc.rotation.y=Math.PI/2;sc.position.set(0.052,yc,zc);
  const p=new THREE.Object3D();p.position.set(0.06,yc,zc);p.userData.screen=true;g.add(p);
}
function buildCoffee(g){
  const x=1.03,z=2.1;
  cyl(0.33,0.33,0.03,x,0.44,z,M.black,g,48);cyl(0.29,0.29,0.02,x,0.14,z,M.black,g,48);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;cyl(0.015,0.015,0.43,x+Math.cos(a)*0.27,0.215,z+Math.sin(a)*0.27,M.black,g,12);}
  const bowl=mesh(new THREE.SphereGeometry(0.09,32,16,0,Math.PI*2,Math.PI/2,Math.PI/2),M.ceramic,g);bowl.rotation.x=Math.PI;bowl.position.set(x+0.06,0.545,z-0.05);bowl.scale.y=0.5;
  boxR(x-0.2,x+0.02,0.455,0.49,z+0.02,z+0.18,M.ceramic,g);
}
function buildDining(g){
  const tx=1.26,tz=4.02;
  cyl(0.5,0.5,0.035,tx,0.74,tz,M.oak,g,64);cyl(0.05,0.07,0.7,tx,0.37,tz,M.black,g);cyl(0.28,0.28,0.025,tx,0.012,tz,M.black,g,48);
  [[0,-0.7],[0,0.7],[-0.7,0],[0.7,0]].forEach(([dx,dz])=>{
    const c=new THREE.Group();g.add(c);c.position.set(tx+dx,0,tz+dz);c.rotation.y=Math.atan2(dx,dz);
    boxR(-0.22,0.22,0.43,0.47,-0.21,0.21,M.oak,c,0.015);
    for(const [a,b] of [[-0.18,-0.17],[0.18,-0.17],[-0.18,0.17],[0.18,0.17]])boxR(a-0.015,a+0.015,0,0.43,b-0.015,b+0.015,M.black,c);
    boxR(-0.2,0.2,0.62,0.82,0.17,0.2,M.oak,c,0.012);
    boxR(-0.18,-0.155,0.47,0.66,0.17,0.195,M.black,c);boxR(0.155,0.18,0.47,0.66,0.17,0.195,M.black,c);
  });
  cyl(0.004,0.004,0.75,tx,H-0.375,tz,M.black,g,6);
  const sh=mesh(new THREE.ConeGeometry(0.2,0.18,48,1,true),M.pendant,g,false,false);sh.position.set(tx,1.66,tz);
  const bulb=new THREE.PointLight(0xffd7a6,0.55,6,2);bulb.position.set(tx,1.58,tz);g.add(bulb);
}
function buildPlant(g){
  const x=0.25,z=4.82;
  cyl(0.16,0.12,0.36,x,0.18,z,M.pot,g);
  for(let i=0;i<9;i++){const s=mesh(new THREE.IcosahedronGeometry(0.13+Math.random()*0.07,1),M.leaf,g);s.position.set(x+(Math.random()-.5)*0.28,0.5+Math.random()*0.55,z+(Math.random()-.5)*0.28);}
}
function buildRug(g){boxR(0.15,3.0,0,0.012,0.1,3.35,M.rug,g);}
function buildTvBench(g){ // 160 × 40 × 45, mot TV-veggen
  boxR(0.02,0.42,0.12,0.43,1.2,2.8,M.white,g,0.008);
  boxR(0.02,0.42,0.43,0.46,1.2,2.8,M.oak,g,0.006);
  for(const [x,z] of [[0.07,1.26],[0.37,1.26],[0.07,2.74],[0.37,2.74]])cyl(0.018,0.014,0.12,x,0.06,z,M.oak,g,12);
  boxR(0.415,0.425,0.15,0.4,1.995,2.005,M.oak,g);
}
function buildShelf(g){ // 80 × 30 × 200
  boxR(-0.4,-0.38,0,2.0,-0.15,0.15,M.oak,g);boxR(0.38,0.4,0,2.0,-0.15,0.15,M.oak,g);
  boxR(-0.38,0.38,0,2.0,-0.15,-0.14,M.white,g);
  [0.02,0.42,0.82,1.22,1.62,1.98].forEach(y=>boxR(-0.38,0.38,y,y+0.02,-0.14,0.15,M.oak,g));
  [0.04,0.44,0.84,1.24,1.64].forEach((y,row)=>{let x=-0.36;let i=row;while(x<0.3-row*0.06){const w=0.025+((i*37)%5)*0.008,h=0.22+((i*13)%4)*0.03;boxR(x,x+w,y,y+h,-0.12,0.1,BOOKS[i%BOOKS.length],g);x+=w+0.003;i++;}});
}
function buildLamp(g){
  cyl(0.15,0.15,0.03,0,0.015,0,M.black,g,32);cyl(0.012,0.012,1.4,0,0.72,0,M.black,g,10);
  const s=mesh(new THREE.CylinderGeometry(0.15,0.19,0.28,40,1,true),M.shade,g,true,false);s.position.set(0,1.5,0);
}
/* ---------- egne møbler: type + mål. Bredde langs z, dybde langs x; sofaer har fronten mot -x, ting mot veggen har fronten mot +x ---------- */
const CUSTOM={
  table:{name:'Bord, firkantet',w:140,d:80,h:75},
  round:{name:'Bord, rundt',w:100,d:100,h:75,round:true},
  ctable:{name:'Salongbord, firkantet',w:100,d:60,h:45,kind:'table'},
  cround:{name:'Salongbord, rundt',w:70,d:70,h:45,round:true,kind:'round'},
  desk:{name:'Skrivebord',w:120,d:60,h:75,kind:'table'},
  chair:{name:'Stol',w:45,d:52,h:85},
  armchair:{name:'Lenestol',w:85,d:85,h:85,colors:true},
  sofa:{name:'Sofa',w:200,d:90,h:85,colors:true,sofa:true},
  bench:{name:'TV-benk',w:160,d:40,h:45,wall:true},
  shelf:{name:'Hylle',w:80,d:30,h:180,wall:true},
  dresser:{name:'Kommode',w:100,d:45,h:80,wall:true},
  wardrobe:{name:'Skap',w:100,d:60,h:200,wall:true},
  bed:{name:'Seng',w:160,d:200,h:45,colors:true},
  tv:{name:'TV',w:123,d:6,h:71,noD:true,tv:true,wall:true},
  rug:{name:'Teppe',w:200,d:300,h:1,noH:true},
  box:{name:'Boks',w:100,d:50,h:75},
};
const ck=o=>CUSTOM[o&&o.k]?o.k:'box',ckind=o=>CUSTOM[ck(o)].kind||ck(o);
function cLegs(g,w,d,h,mat,inset=0.05,sz=0.04){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>boxR(a*(d/2-inset)-sz/2,a*(d/2-inset)+sz/2,0,h,b*(w/2-inset)-sz/2,b*(w/2-inset)+sz/2,mat,g));}
function cBooks(g,x0,x1,y,z0,z1,maxH){let z=z0+0.01,i=0;while(z<z1-0.06){const bw=0.025+((i*37)%5)*0.008,bh=Math.min(maxH,0.2+((i*13)%4)*0.03);if(i%7===5){z+=0.08;i++;continue;}boxR(x0,x1,y,y+bh,z,z+bw,BOOKS[i%BOOKS.length],g);z+=bw+0.003;i++;}}
function buildCustom(g,o){
  const k=ckind(o),w=o.w/100,d=(CUSTOM[ck(o)].round?o.w:o.d)/100,h=o.h/100;
  if(k==='table'){boxR(-d/2,d/2,h-0.03,h,-w/2,w/2,M.oak,g,0.006);cLegs(g,w,d,h-0.03,M.black);return;}
  if(k==='round'){const r=w/2;cyl(r,r,0.03,0,h-0.015,0,M.oak,g,64);cyl(0.04,0.06,h-0.03,0,(h-0.03)/2,0,M.black,g);cyl(Math.min(0.28,r*0.6),Math.min(0.28,r*0.6),0.025,0,0.012,0,M.black,g,40);return;}
  if(k==='chair'){const sh=Math.min(0.45,h*0.55);boxR(-d/2,d/2,sh-0.04,sh,-w/2,w/2,M.oak,g,0.012);cLegs(g,w,d,sh-0.04,M.black,0.04,0.03);
    boxR(d/2-0.04,d/2,sh,h,-w/2+0.02,w/2-0.02,M.oak,g,0.012);return;}
  if(k==='armchair'||k==='sofa'){
    const sh=Math.min(0.45,h*0.55),a=Math.min(0.15,w*0.18),bt=Math.min(0.22,d*0.25),zi0=-w/2+a,zi1=w/2-a,ah=Math.min(h-0.05,sh+0.2);
    legs(g,[[-d/2+0.04,-w/2+0.04],[d/2-0.04,-w/2+0.04],[-d/2+0.04,w/2-0.04],[d/2-0.04,w/2-0.04]]);
    boxR(-d/2,d/2,LEG,sh-0.15,zi0,zi1,M.fabricDark,g,0.03);boxR(d/2-bt,d/2,LEG,h-0.12,zi0,zi1,M.fabricDark,g,0.05);
    boxR(-d/2,d/2,LEG,ah,-w/2,zi0,M.fabricDark,g,0.05,0.008);boxR(-d/2,d/2,LEG,ah,zi1,w/2,M.fabricDark,g,0.05,0.008);
    const n=k==='armchair'?1:Math.max(1,Math.round((zi1-zi0)/0.75)),cw=(zi1-zi0)/n;
    for(let i=0;i<n;i++){const z0=zi0+i*cw+0.005,z1=zi0+(i+1)*cw-0.005;boxR(-d/2+0.01,d/2-bt,sh-0.15,sh,z0,z1,M.fabric,g,0.06,0.016);
      const bc=boxR(d/2-bt-0.02,d/2-bt+0.2,sh+0.01,h,z0,z1,M.fabric,g,0.07,0.012);bc.rotation.z=-0.13;}
    if(k==='sofa')seatPoint(g,-d/2+Math.min(0.5,(d-bt)*0.8),0);return;}
  if(k==='bench'){boxR(-d/2,d/2,0.1,h-0.03,-w/2,w/2,M.white,g,0.008);boxR(-d/2,d/2,h-0.03,h,-w/2,w/2,M.oak,g,0.006);cLegs(g,w,d,0.1,M.oak,0.04,0.035);
    const n=Math.max(1,Math.round(w/0.6));for(let i=1;i<n;i++)boxR(d/2-0.002,d/2+0.003,0.13,h-0.06,-w/2+i*w/n-0.002,-w/2+i*w/n+0.002,M.black,g);return;}
  if(k==='shelf'){boxR(-d/2,d/2,0,h,-w/2,-w/2+0.02,M.oak,g);boxR(-d/2,d/2,0,h,w/2-0.02,w/2,M.oak,g);boxR(-d/2,-d/2+0.01,0,h,-w/2+0.02,w/2-0.02,M.white,g);
    const n=Math.max(1,Math.round(h/0.38));for(let i=0;i<=n;i++){const y=Math.min(h-0.02,i*(h-0.02)/n);boxR(-d/2+0.01,d/2,y,y+0.02,-w/2+0.02,w/2-0.02,M.oak,g);
      if(i<n&&d>0.15)cBooks(g,-d/2+0.02,d/2-0.03,y+0.02,-w/2+0.02,w/2-0.02,(h-0.02)/n-0.04);}return;}
  if(k==='dresser'||k==='wardrobe'){boxR(-d/2,d/2,0.06,h,-w/2,w/2,M.white,g,0.008);cLegs(g,w,d,0.06,M.oak,0.04,0.035);
    if(k==='dresser'){const n=Math.max(1,Math.round((h-0.08)/0.22)),rh=(h-0.08)/n;for(let i=0;i<n;i++){const y=0.08+i*rh;
      boxR(d/2,d/2+0.004,y-0.003,y+0.003,-w/2+0.01,w/2-0.01,M.black,g);boxR(d/2,d/2+0.02,y+rh/2-0.01,y+rh/2+0.01,-0.08,0.08,M.steel,g);}}
    else{const n=w>0.7?2:1;for(let i=1;i<n;i++)boxR(d/2,d/2+0.004,0.08,h-0.02,-0.002,0.002,M.black,g);
      for(let i=0;i<n;i++){const zc=-w/2+(i+0.5)*w/n+(n>1?(i?-1:1)*(w/n/2-0.06):0);boxR(d/2,d/2+0.02,h*0.45,h*0.6,zc-0.01,zc+0.01,M.steel,g);}}
    return;}
  if(k==='bed'){boxR(-d/2,d/2,0.08,Math.max(0.15,h-0.2),-w/2,w/2,M.fabricDark,g,0.03);cLegs(g,w,d,0.08,M.sofaLeg,0.06,0.05);
    boxR(-d/2+0.02,d/2-0.06,Math.max(0.15,h-0.2),h,-w/2+0.02,w/2-0.02,M.white,g,0.05,0.01);
    boxR(d/2-0.08,d/2,0.08,Math.max(h+0.5,1.0),-w/2,w/2,M.fabric,g,0.04);
    const np=w>1.1?2:1;for(let i=0;i<np;i++){const zc=-w/2+(i+0.5)*w/np;boxR(d/2-0.5,d/2-0.12,h,h+0.12,zc-Math.min(0.32,w/np/2-0.05),zc+Math.min(0.32,w/np/2-0.05),M.white,g,0.05,0.02);}
    boxR(-d/2+0.02,-d/2+0.02+Math.min(0.9,d*0.45),h,h+0.02,-w/2+0.01,w/2-0.01,M.fabric,g,0.01);return;}
  if(k==='tv'){const yc=1.145;boxR(-0.025,0.025,yc-h/2-0.02,yc+h/2+0.02,-w/2-0.015,w/2+0.015,M.black,g);
    const sc=mesh(new THREE.PlaneGeometry(w,h),M.screen,g,false,false);sc.rotation.y=Math.PI/2;sc.position.set(0.027,yc,0);
    const p=new THREE.Object3D();p.position.set(0.03,yc,0);p.userData.screen=true;g.add(p);return;}
  if(k==='rug'){boxR(-d/2,d/2,0,0.012,-w/2,w/2,M.rug,g);return;}
  boxR(-d/2,d/2,0,h,-w/2,w/2,M.custom,g,Math.min(0.025,w/4,d/4,h/4));
  const dg=dimGroup(g);const l=label(o.n||'Boks');l.position.set(0,h+0.16,0);dg.add(l);
}
/* kjøkkenmoduler: bygd rundt origo, dybde langs x med fronten mot -x og bredden langs z */
function buildKBase(g,w,kind){
  boxR(-0.297,0.3,0.1,0.86,-w/2+0.003,w/2-0.003,M.kitchen,g);
  boxR(-0.27,0.3,0,0.1,-w/2+0.03,w/2-0.03,M.black,g);
  boxR(-0.3,0.3,0.86,0.9,-w/2,w/2,M.worktop,g);
  const doors=w>0.65?2:1,dw=w/doors;
  for(let i=0;i<doors;i++){const z0=-w/2+i*dw;boxR(-0.306,-0.297,0.74,0.76,z0+0.05,z0+dw-0.05,M.steel,g);}
  if(doors>1)boxR(-0.299,-0.296,0.12,0.84,-0.002,0.002,M.black,g);
  if(kind==='sink'){boxR(-0.22,0.2,0.84,0.905,-Math.min(0.24,w/2-0.06),Math.min(0.24,w/2-0.06),M.steel,g);cyl(0.015,0.015,0.28,0.24,1.04,0,M.steel,g);}
  if(kind==='stove')boxR(-0.27,0.27,0.901,0.906,-w/2+0.03,w/2-0.03,M.black,g);
}
function buildKTall(g,fridge){
  boxR(-0.3,0.3,0,2.2,-0.295,0.295,M.kitchen,g);
  if(fridge){boxR(-0.302,-0.299,1.3,1.32,-0.29,0.29,M.black,g);boxR(-0.32,-0.3,0.95,1.25,0.22,0.24,M.steel,g);boxR(-0.32,-0.3,1.4,1.75,0.22,0.24,M.steel,g);}
  else boxR(-0.32,-0.3,0.95,1.6,0.22,0.24,M.steel,g);
}
function buildKUpper(g,w){boxR(-0.175,0.175,1.45,2.2,-w/2+0.003,w/2-0.003,M.kitchen,g);boxR(-0.186,-0.175,1.48,1.5,-w/2+0.08,w/2-0.08,M.steel,g);}
function buildHood(g){boxR(-0.23,0.23,1.6,2.2,-0.27,0.27,M.steel,g);}

export { LEG, ARM, legs, backCushionX, backCushionZ, seatPoint, hBase, hBackX, hBackZ, hArm, seatBox, hSeats, hBacksX, hDims, buildStraight, buildChaise, buildOpenEnd, buildCorner32, buildChaise250, buildPall, buildNeck, buildTV, buildCoffee, buildDining, buildPlant, buildRug, buildTvBench, buildShelf, buildLamp, CUSTOM, ck, ckind, cLegs, cBooks, buildCustom, buildKBase, buildKTall, buildKUpper, buildHood };
