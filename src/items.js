import * as THREE from 'three';
import { TYPES, itemColors } from './catalog.js';
import { CUSTOM, ck } from './furniture.js';
import { COLORS, LEGS, paintItem } from './materials.js';
import { _box, contentBox } from './meshes.js';
import { bounds } from './room.js';
import { controls, scene } from './scene.js';
import { clamp } from './util.js';
import { applyParts } from './parts.js';

const dimToggle=document.getElementById('dimToggle');
const items=[];let uid=0;
function applyDims(g){g.traverse(o=>{if(o.userData.dim)o.visible=dimToggle.checked;});}
function makeItem(t,o){
  const T=TYPES[t],outer=new THREE.Group(),mir=new THREE.Group(),inner=new THREE.Group();outer.add(mir);mir.add(inner);
  T.build(inner,o||{});
  contentBox(outer,_box);const c=_box.getCenter(new THREE.Vector3());inner.position.set(-c.x,0,-c.z);
  applyParts(inner,o); // løse deler som er flyttet (parts.js); etter midtstillingen, så møbelet ikke hopper når en del flyttes
  if(itemColors(t,o)){o=Object.assign({},o||{});o.c=COLORS[o.c]?o.c:'mork';o.l=LEGS[o.l]?o.l:'roykt';paintItem(outer,o.c,o.l);}
  if(T.vh&&o&&o.f)mir.scale.z=-1;
  outer.userData={movable:true,type:t,name:(o&&o.n)||T.name,sofa:!!T.sofa||(t==='custom'&&!!CUSTOM[ck(o)].sofa),tv:!!T.tv||(t==='custom'&&!!CUSTOM[ck(o)].tv),speaker:T.speaker||null,mir,opts:o||null,home:{x:c.x,z:c.z},id:++uid};
  return outer;
}
function addItem(t,o,place,atView){
  const g=makeItem(t,o);let x,z,r=0;
  if(place&&place.x!=null){x=place.x;z=place.z;r=place.r||0;}
  else if(atView){const b=bounds();x=clamp(controls.target.x,b.x0+0.4,b.x1-0.4);z=clamp(-controls.target.z,b.z0+0.4,b.z1-0.4);}
  else{x=g.userData.home.x;z=g.userData.home.z;}
  g.position.set(x,0,z);g.rotation.y=r;scene.add(g);
  if(atView&&(g.userData.sofa||g.userData.tv)){ // ikke oppå en annen sofa eller TV
    const flag=g.userData.sofa?'sofa':'tv',others=items.filter(o=>o.userData[flag]).map(o=>contentBox(o,new THREE.Box3()).expandByScalar(-0.02));
    for(let i=0;i<50;i++){contentBox(g,_box);if(!others.some(b=>b.intersectsBox(_box)))break;if(flag==='sofa')g.position.x+=0.1;else g.position.z+=0.1;}
  }
  if(place&&place.k)g.userData.locked=true;
  items.push(g);applyDims(g);return g;
}
// ting som står oppå andre møbler (TV på fot, bordlampe, liten plante): høyden blir toppen av møbelet
// som står under midtpunktet. Hengende ting (overskap, vegg-TV) og andre «oppå»-ting teller ikke.
const _sb=new THREE.Box3();
function settleStacked(){
  items.forEach(g=>{const T=TYPES[g.userData.type];if(!T||!T.stack)return;
    const x=g.position.x,wz=-g.position.z;let top=0;
    items.forEach(o=>{if(o===g)return;const To=TYPES[o.userData.type];if(To&&To.stack)return;
      contentBox(o,_sb);if(_sb.min.y>0.3)return;
      if(x>=_sb.min.x&&x<=_sb.max.x&&wz>=_sb.min.z&&wz<=_sb.max.z)top=Math.max(top,_sb.max.y);});
    if(Math.abs(g.position.y-top)>0.0005)g.position.y=top;});
}
function removeItem(g){scene.remove(g);items.splice(items.indexOf(g),1);g.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose();}else if(o.geometry)o.geometry.dispose();});}
const serItems=()=>items.map(g=>({t:g.userData.type,o:g.userData.opts,x:+g.position.x.toFixed(3),z:+g.position.z.toFixed(3),r:+g.rotation.y.toFixed(4),k:g.userData.locked?1:0}));

export { dimToggle, items, uid, applyDims, makeItem, addItem, removeItem, serItems, settleStacked };
