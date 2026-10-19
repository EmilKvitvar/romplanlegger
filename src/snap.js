import { t as tr } from './i18n.js';
import { C3D } from './brand.js';
import * as THREE from 'three';
import { P } from './project.js';
import { scene } from './scene.js';
import { toast } from './toast.js';
import { same } from './util.js';

// trinn: fritt, 1 cm, 5 cm eller 10 cm. Alt holdt inne slår av magnetene (hjørner og linjer)
let STEP=0.05;try{const v=parseFloat(localStorage.getItem('stua-trinn-v1'));if(v===0||v===0.01||v===0.05||v===0.1)STEP=v;}catch(_){}
let noMagnet=false;
const snapF=v=>STEP?Math.round(v/STEP)*STEP:v;
function setNoMagnet(v){noMagnet=v;}
document.querySelectorAll('#stepSeg button').forEach(b=>{const v=parseFloat(b.dataset.s);b.setAttribute('aria-pressed',v===STEP?'true':'false');
  b.onclick=()=>{STEP=v;try{localStorage.setItem('stua-trinn-v1',String(v));}catch(_){}document.querySelectorAll('#stepSeg button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
    toast(v?tr('toast.step',{cm:Math.round(v*100)}):tr('toast.stepFree'));};});
/* --- snapping --- */
// magnetisk snapping: hjørner først, så rett på en vegg, så på linje med andre hjørner, ellers 5 cm-rutenett
function cornerPts(exclude){const pts=[];P.walls.forEach(w=>{if(w.kind)return;[w.a,w.b].forEach(q=>{if(!(exclude&&exclude.some(x=>same(x,q))))pts.push(q);});});return pts;}
function alignCoord(i,v,exclude,r=0.2){if(noMagnet)return {v,g:false};let best=null,bd=r;cornerPts(exclude).forEach(q=>{const d=Math.abs(q[i]-v);if(d<bd){bd=d;best=q[i];}});return best==null?{v,g:false}:{v:best,g:true};}
function snapPoint(p,exclude){
  const ex=exclude?(Array.isArray(exclude[0])?exclude:[exclude]):null;
  if(noMagnet)return {p:[snapF(p[0]),snapF(p[1])],snapped:false,corner:false,guides:[]};
  let best=null,bd=0.25;cornerPts(ex).forEach(q=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<bd){bd=d;best=q;}});
  if(best)return {p:[best[0],best[1]],snapped:true,corner:true,guides:[]};
  let x=p[0],z=p[1],fx=false,fz=false;const guides=[];
  P.walls.forEach(w=>{if(w.kind)return;
    if(!fx&&Math.abs(w.a[0]-w.b[0])<0.01){const lo=Math.min(w.a[1],w.b[1]),hi=Math.max(w.a[1],w.b[1]);if(z>lo-0.05&&z<hi+0.05&&Math.abs(x-w.a[0])<0.2){x=w.a[0];fx=true;}}
    if(!fz&&Math.abs(w.a[1]-w.b[1])<0.01){const lo=Math.min(w.a[0],w.b[0]),hi=Math.max(w.a[0],w.b[0]);if(x>lo-0.05&&x<hi+0.05&&Math.abs(z-w.a[1])<0.2){z=w.a[1];fz=true;}}});
  if(!fx){const a=alignCoord(0,x,ex);if(a.g){x=a.v;fx=true;guides.push(['x',x]);}}
  if(!fz){const a=alignCoord(1,z,ex);if(a.g){z=a.v;fz=true;guides.push(['z',z]);}}
  if(!fx)x=snapF(x);if(!fz)z=snapF(z);
  return {p:[x,z],snapped:fx||fz,corner:false,guides};
}
const SNAPMAT=new THREE.MeshBasicMaterial({color:C3D.active,depthTest:false,transparent:true,opacity:0.95});
const snapRing=new THREE.Mesh(new THREE.TorusGeometry(0.13,0.024,8,32),SNAPMAT);snapRing.rotation.x=Math.PI/2;snapRing.renderOrder=13;snapRing.visible=false;scene.add(snapRing);
const GUIDEMAT=new THREE.MeshBasicMaterial({color:C3D.active,transparent:true,opacity:0.7,depthTest:false});
const guideX=new THREE.Mesh(new THREE.BoxGeometry(0.025,0.005,60),GUIDEMAT),guideZ=new THREE.Mesh(new THREE.BoxGeometry(60,0.005,0.025),GUIDEMAT);
[guideX,guideZ].forEach(m=>{m.renderOrder=12;m.visible=false;scene.add(m);});
function showSnap(sn,ring=true){
  if(!sn){snapRing.visible=guideX.visible=guideZ.visible=false;return;}
  snapRing.visible=ring;snapRing.position.set(sn.p[0],0.03,sn.p[1]);SNAPMAT.color.setHex(sn.corner?C3D.locked:(sn.snapped?C3D.active:0xffffff));
  const gx=(sn.guides||[]).find(g=>g[0]==='x'),gz=(sn.guides||[]).find(g=>g[0]==='z');
  guideX.visible=!!gx;if(gx)guideX.position.set(gx[1],0.02,sn.p[1]);guideZ.visible=!!gz;if(gz)guideZ.position.set(sn.p[0],0.02,gz[1]);
}
function angleSnap(a,p){const dx=p[0]-a[0],dz=p[1]-a[1],L=Math.hypot(dx,dz);if(L<1e-6)return p;const ang=Math.round(Math.atan2(dz,dx)/(Math.PI/4))*(Math.PI/4),l=snapF(L);return [a[0]+Math.cos(ang)*l,a[1]+Math.sin(ang)*l];}

export { STEP, noMagnet, snapF, setNoMagnet, cornerPts, alignCoord, snapPoint, SNAPMAT, snapRing, GUIDEMAT, guideX, guideZ, showSnap, angleSnap };
