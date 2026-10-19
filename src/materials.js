import { C3D } from './brand.js';
import * as THREE from 'three';
import { renderer } from './scene.js';
import { clamp } from './util.js';

/* ---------- teksturer ---------- */
function canvasTex(w,h,draw,rep){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; if(rep)t.repeat.set(rep[0],rep[1]);
  t.encoding=THREE.sRGBEncoding; t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  return t;
}
const floorTex=canvasTex(512,1024,(g,w,h)=>{
  const n=4,pw=w/n;
  for(let i=0;i<n;i++){
    let y=-Math.random()*h;
    while(y<h){
      const len=h*(0.4+Math.random()*0.5);
      g.fillStyle=`hsl(${30+Math.random()*6},${32+Math.random()*10}%,${70+Math.random()*8}%)`;
      g.fillRect(i*pw,y,pw,len);
      for(let k=0;k<40;k++){g.strokeStyle=`rgba(110,70,35,${Math.random()*0.09})`;g.lineWidth=1+Math.random();g.beginPath();const x=i*pw+Math.random()*pw;g.moveTo(x,y);g.bezierCurveTo(x+4,y+len*0.3,x-4,y+len*0.6,x+(Math.random()-.5)*8,y+len);g.stroke();}
      g.fillStyle='rgba(70,45,20,0.35)';g.fillRect(i*pw,y,pw,2);
      y+=len;
    }
    g.fillStyle='rgba(70,45,20,0.3)';g.fillRect(i*pw,0,2,h);
  }
},[6.46/0.76,6.85/1.52]);
const fabricTexLight=canvasTex(256,256,(g,w,h)=>{
  const d=g.createImageData(w,h);
  for(let i=0;i<w*h;i++){const x=i%w,y=(i/w)|0;
    const v=228+(Math.random()-.5)*26+((x%3===0)?-5:0)+((y%3===0)?-4:0);
    d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=clamp(v,0,255);d.data[i*4+3]=255;}
  g.putImageData(d,0,0);
},[7,7]);
const fabricTex=canvasTex(256,256,(g,w,h)=>{
  const d=g.createImageData(w,h);
  for(let i=0;i<w*h;i++){const x=i%w,y=(i/w)|0;
    const v=150+(Math.random()-.5)*34+((x%3===0)?-5:0)+((y%3===0)?-4:0);
    d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=clamp(v,0,255);d.data[i*4+3]=255;}
  g.putImageData(d,0,0);
},[7,7]);
const rugTex=canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#8c847a';g.fillRect(0,0,w,h);
  const d=g.getImageData(0,0,w,h);
  for(let i=0;i<w*h;i++){const n=(Math.random()-.5)*36;d.data[i*4]+=n;d.data[i*4+1]+=n;d.data[i*4+2]+=n;}
  g.putImageData(d,0,0);
  g.strokeStyle='rgba(40,35,30,0.35)';g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);
},[1,1]);

/* ---------- materialer ---------- */
const M={
  wall:new THREE.MeshStandardMaterial({color:0xf2f0eb,roughness:0.92}),
  floor:new THREE.MeshStandardMaterial({map:floorTex,roughness:0.55}),
  ceil:new THREE.MeshStandardMaterial({color:0xf7f6f3,roughness:1}),
  fabric:new THREE.MeshStandardMaterial({color:0x6c6d71,map:fabricTex,roughness:0.97}),
  fabricDark:new THREE.MeshStandardMaterial({color:0x58595d,map:fabricTex,roughness:0.97}),
  oak:new THREE.MeshStandardMaterial({color:0xc9a57a,roughness:0.55}),
  black:new THREE.MeshStandardMaterial({color:0x1d1f21,roughness:0.45,metalness:0.1}),
  screen:new THREE.MeshStandardMaterial({color:0x0b0c0e,roughness:0.15,metalness:0.4}),
  white:new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:0.6}),
  worktop:new THREE.MeshStandardMaterial({color:0x3a3c3e,roughness:0.5}),
  steel:new THREE.MeshStandardMaterial({color:0xb9bcbf,roughness:0.3,metalness:0.8}),
  glass:new THREE.MeshStandardMaterial({color:0xcfe3ee,roughness:0.05,metalness:0.1,transparent:true,opacity:0.18}),
  frame:new THREE.MeshStandardMaterial({color:0xfafafa,roughness:0.5}),
  rug:new THREE.MeshStandardMaterial({map:rugTex,roughness:1}),
  ceramic:new THREE.MeshStandardMaterial({color:0xe8e1d6,roughness:0.7}),
  leaf:new THREE.MeshStandardMaterial({color:0x4d7a4a,roughness:0.8}),
  pot:new THREE.MeshStandardMaterial({color:0x8a8178,roughness:0.9}),
  slab:new THREE.MeshStandardMaterial({color:0xb8b9b6,roughness:0.95}),
  mark:new THREE.MeshBasicMaterial({color:C3D.mark,depthTest:false}),
  kitchen:new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:0.6}),
};
Object.assign(M,{
  sofaLeg:new THREE.MeshStandardMaterial({color:0x6a4a34,roughness:0.6}),
  custom:new THREE.MeshStandardMaterial({color:0xa9b6b1,roughness:0.8}),
  shade:new THREE.MeshStandardMaterial({color:0xf3ead9,roughness:0.9,emissive:0xffe2b0,emissiveIntensity:0.35,side:THREE.DoubleSide}),
  pendant:new THREE.MeshStandardMaterial({color:0x2a2d2f,roughness:0.5,side:THREE.DoubleSide}),
});
const BOOKS=[0x7d4e3a,0x3e5a6e,0xc9b48a,0x5c6b4e,0x9a3f36,0xd9d2c3].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.8}));
// stoffene på produktarket (fargene er anslått fra bildet) og de tre bentypene
function fabMat(ui,f){const c=new THREE.Color(ui).convertSRGBToLinear().multiplyScalar(f/0.75);c.r=Math.min(1,c.r);c.g=Math.min(1,c.g);c.b=Math.min(1,c.b);
  return new THREE.MeshStandardMaterial({color:c,map:fabricTexLight,roughness:0.97});}
const COLORS={};
[['sand','Lys sand','#d9d4cb'],['brun','Mørk brun','#5f514d'],['rust','Rust','#a85c36'],['gra','Grå','#8f8f8d'],['krem','Krem','#f3f0e1'],
 ['mork','Mørk grå','#575c60'],['lysgra','Lys grå','#c3c4c4'],['plomme','Plommegrå','#6f6367'],['oliven','Oliven','#71735a'],['oker','Oker','#b28c50']]
 .forEach(([k,n,ui])=>COLORS[k]={name:n,ui,main:fabMat(ui,1),dark:fabMat(ui,0.82)});
const LEGS={};
[['lyseik','Oak white (lys eik)','#d9c6a3'],['roykt','Smoked oak (røkt eik)','#6a4a34'],['sort','Painted black (sortmalt)','#1e1e1e']]
 .forEach(([k,n,ui])=>LEGS[k]={name:n,ui,mat:new THREE.MeshStandardMaterial({color:new THREE.Color(ui).convertSRGBToLinear(),roughness:k==='sort'?0.45:0.6})});
function paintItem(g,c,l){
  const C=COLORS[c]||COLORS.mork,L=LEGS[l]||LEGS.roykt;
  g.traverse(m=>{if(!m.isMesh)return;let role=m.userData.fab;
    if(!role){if(m.material===M.fabric)role='main';else if(m.material===M.fabricDark)role='dark';else if(m.material===M.sofaLeg)role='leg';else return;m.userData.fab=role;}
    m.material=role==='leg'?L.mat:C[role];});
}
/* ================= materialer for bygg ================= */
floorTex.repeat.set(1,1);
const tileTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#e7e5e0';g.fillRect(0,0,w,h);
  const d=g.getImageData(0,0,w,h);for(let i=0;i<w*h;i++){const n=(Math.random()-.5)*14;d.data[i*4]+=n;d.data[i*4+1]+=n;d.data[i*4+2]+=n;}g.putImageData(d,0,0);
  g.strokeStyle='rgba(110,110,104,.55)';g.lineWidth=4;g.strokeRect(0,0,w,h);
},[1,1]);
const FLOORMATS={};
[['lys','Lys eik','#e9d7bd','#ffffff'],['hvit','Hvitpigmentert eik','#f1e9de','#fff6ee'],['eik','Eik','#c9a274','#e2cdb4'],['valnott','Valnøtt','#8a6448','#9c8778'],['gra','Grå eik','#bdb8ae','#d3d1cc']]
  .forEach(([k,n,ui,tint])=>FLOORMATS[k]={name:n,ui,uv:[0.76,1.52],mat:new THREE.MeshStandardMaterial({map:floorTex,color:new THREE.Color(tint).convertSRGBToLinear(),roughness:0.55})});
FLOORMATS.flis={name:'Fliser 30 × 30',ui:'#dcdad4',uv:[0.3,0.3],mat:new THREE.MeshStandardMaterial({map:tileTex,roughness:0.4})};
FLOORMATS.betong={name:'Betong (ute)',ui:'#b8b9b6',uv:[1,1],mat:M.slab,outdoor:true};
const wallMatCache={};
function wallMatFor(hex){return wallMatCache[hex]||(wallMatCache[hex]=new THREE.MeshStandardMaterial({color:new THREE.Color(hex).convertSRGBToLinear(),roughness:0.92}));}
const DOORARC=new THREE.MeshBasicMaterial({color:C3D.doorArc,side:THREE.DoubleSide});
const PREV=new THREE.MeshBasicMaterial({color:C3D.active,transparent:true,opacity:0.55,depthWrite:false});
const HANDLE=new THREE.MeshBasicMaterial({color:C3D.active,depthTest:false});
const mk=a=>Object.fromEntries(a.map(([k,n,ui])=>[k,{name:n,ui}]));
const PAINT=mk([['#f2f0eb','Hvit','#f2f0eb'],['#ece3d4','Varm hvit','#ece3d4'],['#d8d9d5','Lys grå','#d8d9d5'],['#cbbfad','Greige','#cbbfad'],['#b8c1ad','Salvie','#b8c1ad'],['#a8b7c1','Dueblå','#a8b7c1'],['#c98c6d','Terrakotta','#c98c6d'],['#4f5f53','Mørk grønn','#4f5f53'],['#3d4a5c','Mørk blå','#3d4a5c']]);
const FRONTS=mk([['#f4f4f2','Hvit','#f4f4f2'],['#cfd1cf','Lys grå','#cfd1cf'],['#9fab97','Salvie','#9fab97'],['#34405a','Mørk blå','#34405a'],['#262728','Sort','#262728'],['#c9a57a','Eik','#c9a57a']]);
const FLOORSET=Object.fromEntries(Object.entries(FLOORMATS).map(([k,v])=>[k,{name:v.name,ui:v.ui}]));
const INDOORSET=Object.fromEntries(Object.entries(FLOORSET).filter(([k])=>!FLOORMATS[k].outdoor));

export { canvasTex, floorTex, fabricTexLight, fabricTex, rugTex, M, BOOKS, fabMat, COLORS, LEGS, paintItem, tileTex, FLOORMATS, wallMatCache, wallMatFor, DOORARC, PREV, HANDLE, mk, PAINT, FRONTS, FLOORSET, INDOORSET };
