import { C3D } from './brand.js';
import { t as tr } from './i18n.js';
import * as THREE from 'three';
import { renderer } from './scene.js';
import { clamp } from './util.js';

/* ---------- teksturer ---------- */
function canvasTex(w,h,draw,rep){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; if(rep)t.repeat.set(rep[0],rep[1]);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=renderer.capabilities.getMaxAnisotropy();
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
  wall:new THREE.MeshStandardMaterial({color:0xf0ece3,roughness:0.92}),
  floor:new THREE.MeshStandardMaterial({map:floorTex,roughness:0.55}),
  ceil:new THREE.MeshStandardMaterial({color:0xf4f0e8,roughness:1}),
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
  // bad: blankt porselen, og mørkere inni vasken og badekaret så det ser dypt ut
  porcelain:new THREE.MeshStandardMaterial({color:0xf7f7f5,roughness:0.22}),
  basin:new THREE.MeshStandardMaterial({color:0xbfc5c6,roughness:0.15}),
  // speil: et blankt metall ble svart der det ikke er noe å speile (katalogbildene), så det er en lys, kjølig glans i stedet
  mirror:new THREE.MeshStandardMaterial({map:canvasTex(64,256,(g,w,h)=>{const s=g.createLinearGradient(0,0,w*0.7,h);
    [[0,'#eef3f5'],[0.42,'#bccad0'],[0.5,'#dde6e9'],[0.58,'#bccad0'],[1,'#a2b3ba']].forEach(([t,c])=>s.addColorStop(t,c));g.fillStyle=s;g.fillRect(0,0,w,h);}),roughness:0.06,metalness:0.3}),
});
const BOOKS=[0x7d4e3a,0x3e5a6e,0xc9b48a,0x5c6b4e,0x9a3f36,0xd9d2c3].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.8}));
// stoffene på produktarket (fargene er anslått fra bildet) og de tre bentypene
function fabMat(ui,f){const c=new THREE.Color(ui).convertSRGBToLinear().multiplyScalar(f/0.75);c.r=Math.min(1,c.r);c.g=Math.min(1,c.g);c.b=Math.min(1,c.b);
  return new THREE.MeshStandardMaterial({color:c,map:fabricTexLight,roughness:0.97});}
const COLORS={};
[['sand','#d9d4cb'],['brun','#5f514d'],['rust','#a85c36'],['gra','#8f8f8d'],['krem','#f3f0e1'],
 ['mork','#575c60'],['lysgra','#c3c4c4'],['plomme','#6f6367'],['oliven','#71735a'],['oker','#b28c50']]
 .forEach(([k,ui])=>COLORS[k]={name:tr('fabric.'+k),ui,main:fabMat(ui,1),dark:fabMat(ui,0.82)});
const LEGS={};
[['lyseik','#d9c6a3'],['roykt','#6a4a34'],['sort','#1e1e1e']]
 .forEach(([k,ui])=>LEGS[k]={name:tr('leg.'+k),ui,mat:new THREE.MeshStandardMaterial({color:new THREE.Color(ui).convertSRGBToLinear(),roughness:k==='sort'?0.45:0.6})});
function paintItem(g,c,l){
  const C=COLORS[c]||COLORS.mork,L=LEGS[l]||LEGS.roykt;
  g.traverse(m=>{if(!m.isMesh)return;let role=m.userData.fab;
    if(!role){if(m.material===M.fabric)role='main';else if(m.material===M.fabricDark)role='dark';else if(m.material===M.sofaLeg)role='leg';else return;m.userData.fab=role;}
    m.material=role==='leg'?L.mat:C[role];});
}
/* ================= materialer for bygg ================= */
floorTex.repeat.set(1,1);
/* ---------- fototeksturer (CC0 fra Poly Haven, i public/textures) ---------- */
const TEX=(import.meta.env.BASE_URL||'/')+'textures/',texLoader=new THREE.TextureLoader();
function photo(name,srgb){const t=texLoader.load(TEX+name+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;}
// tregulvet: et foto av laminat (1,7 × 1,7 m) erstatter det tegnede bildet i floorTex. Fargen jevnes til snittet av det tegnede,
// så fargevalgene (lys eik, valnøtt …) blir som før. Plankene i fotoet går på tvers, så teksturen roteres (gjelder alle kartene).
const FLOOR_UV=[1.7,1.7];
floorTex.center.set(0.5,0.5);floorTex.rotation=Math.PI/2;
{const img=new Image();img.onload=()=>{
  const c0=floorTex.image,g0=c0.getContext('2d'),a=g0.getImageData(0,0,c0.width,c0.height).data,m0=[0,0,0];
  for(let i=0;i<a.length;i+=4){m0[0]+=a[i];m0[1]+=a[i+1];m0[2]+=a[i+2];}
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.drawImage(img,0,0,1024,1024);
  const d=g.getImageData(0,0,1024,1024),b=d.data,m1=[0,0,0];for(let i=0;i<b.length;i+=4){m1[0]+=b[i];m1[1]+=b[i+1];m1[2]+=b[i+2];}
  const k=m0.map((v,j)=>(v/(a.length/4))/(m1[j]/(b.length/4)));
  for(let i=0;i<b.length;i+=4){b[i]=Math.min(255,b[i]*k[0]);b[i+1]=Math.min(255,b[i+1]*k[1]);b[i+2]=Math.min(255,b[i+2]*k[2]);}
  g.putImageData(d,0,0);floorTex.image=c;floorTex.needsUpdate=true;};img.src=TEX+'laminate_floor_02_diff.jpg';}
// relieff (normalkart) og ruhet brukes bare med grafikk «Pen» (graphics.js); de følger fargekartets uv-oppsett
const floorNor=photo('laminate_floor_02_nor'),floorRough=photo('laminate_floor_02_rough');
const parquetTex=photo('herringbone_parquet_diff',true),parquetNor=photo('herringbone_parquet_nor'),parquetRough=photo('herringbone_parquet_rough');
const linenNor=photo('rough_linen_nor'),woolNor=photo('poly_wool_herringbone_nor');
const tileTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#e7e5e0';g.fillRect(0,0,w,h);
  const d=g.getImageData(0,0,w,h);for(let i=0;i<w*h;i++){const n=(Math.random()-.5)*14;d.data[i*4]+=n;d.data[i*4+1]+=n;d.data[i*4+2]+=n;}g.putImageData(d,0,0);
  g.strokeStyle='rgba(110,110,104,.55)';g.lineWidth=4;g.strokeRect(0,0,w,h);
},[1,1]);
const FLOORMATS={};
[['lys','#e9d7bd','#ffffff'],['hvit','#f1e9de','#fff6ee'],['eik','#c9a274','#e2cdb4'],['valnott','#8a6448','#9c8778'],['gra','#bdb8ae','#d3d1cc']]
  .forEach(([k,ui,tint])=>FLOORMATS[k]={name:tr('floor.'+k),ui,uv:FLOOR_UV,mat:new THREE.MeshStandardMaterial({map:floorTex,color:new THREE.Color(tint).convertSRGBToLinear(),roughness:0.55})});
FLOORMATS.parkett={name:tr('floor.parkett'),ui:'#b88a5e',uv:[3.4,3.4],mat:new THREE.MeshStandardMaterial({map:parquetTex,roughness:0.5})};
FLOORMATS.flis={name:tr('floor.flis'),ui:'#dcdad4',uv:[0.3,0.3],mat:new THREE.MeshStandardMaterial({map:tileTex,roughness:0.4})};
FLOORMATS.betong={name:tr('floor.betong'),ui:'#b8b9b6',uv:[1,1],mat:M.slab,outdoor:true};
const wallMatCache={};
function wallMatFor(hex){return wallMatCache[hex]||(wallMatCache[hex]=new THREE.MeshStandardMaterial({color:new THREE.Color(hex).convertSRGBToLinear(),roughness:0.92}));}
const DOORARC=new THREE.MeshBasicMaterial({color:C3D.doorArc,side:THREE.DoubleSide});
const PREV=new THREE.MeshBasicMaterial({color:C3D.active,transparent:true,opacity:0.55,depthWrite:false});
const HANDLE=new THREE.MeshBasicMaterial({color:C3D.active,depthTest:false});
const mk=a=>Object.fromEntries(a.map(([k,n,ui])=>[k,{name:tr('col.'+n),ui}]));
const PAINT=mk([['#f2f0eb','white','#f2f0eb'],['#ece3d4','warmWhite','#ece3d4'],['#d8d9d5','lightGrey','#d8d9d5'],['#cbbfad','greige','#cbbfad'],['#b8c1ad','sage','#b8c1ad'],['#a8b7c1','dove','#a8b7c1'],['#c98c6d','terracotta','#c98c6d'],['#4f5f53','darkGreen','#4f5f53'],['#3d4a5c','darkBlue','#3d4a5c']]);
const FRONTS=mk([['#f4f4f2','white','#f4f4f2'],['#cfd1cf','lightGrey','#cfd1cf'],['#9fab97','sage','#9fab97'],['#34405a','darkBlue','#34405a'],['#262728','black','#262728'],['#c9a57a','oak','#c9a57a']]);
const FLOORSET=Object.fromEntries(Object.entries(FLOORMATS).map(([k,v])=>[k,{name:v.name,ui:v.ui}]));
const INDOORSET=Object.fromEntries(Object.entries(FLOORSET).filter(([k])=>!FLOORMATS[k].outdoor));

export { canvasTex, floorTex, floorNor, floorRough, parquetTex, parquetNor, parquetRough, linenNor, woolNor, fabricTexLight, fabricTex, rugTex, M, BOOKS, fabMat, COLORS, LEGS, paintItem, tileTex, FLOORMATS, wallMatCache, wallMatFor, DOORARC, PREV, HANDLE, mk, PAINT, FRONTS, FLOORSET, INDOORSET };
