import { C3D } from './brand.js';
import * as THREE from 'three';
import { dimHidden } from './camera.js';
import { TYPES } from './catalog.js';
import { applyDims, dimToggle, items, settleStacked } from './items.js';
import { FLOORMATS } from './materials.js';
import { dimLine, disposeGroup } from './meshes.js';
import { P } from './project.js';
import { scene } from './scene.js';
import { num, t as tr, tn } from './i18n.js';

/* ================= TV-avstand og måltavle ================= */
const tvDim=new THREE.Group();tvDim.userData.dim=true;scene.add(tvDim);
const seatMat=new THREE.MeshBasicMaterial({color:C3D.mark,transparent:true,opacity:0.55,depthTest:false});
let lastDim='';
function seatAndScreen(){
  const wp=new THREE.Vector3();let scr=null,best=null;
  items.filter(g=>g.userData.tv).forEach(t=>{t.updateMatrixWorld(true);t.traverse(o=>{if(o.userData.screen&&!scr){o.getWorldPosition(wp);scr={x:wp.x,y:wp.y,z:-wp.z};}});});
  items.filter(g=>g.userData.sofa).forEach(s=>{s.updateMatrixWorld(true);s.traverse(o=>{if(!o.userData.seat)return;o.getWorldPosition(wp);
    const x=wp.x,z=-wp.z,d=scr?Math.hypot(x-scr.x,z-scr.z):0;if(!best||d<best.d)best={d,x,z,name:s.userData.name};});});
  return {scr,best};
}
function updateReadout(){
  const {scr,best}=seatAndScreen(),rDist=document.getElementById('rDist'),rSofa=document.getElementById('rSofa');
  let key='none';
  if(best&&scr){best.cm=Math.round(best.d*100);rDist.textContent=best.cm+' cm';rSofa.textContent=tr('readout.seatFrom',{name:best.name});
    key=[best.cm,best.x,best.z,scr.x,scr.z].map(v=>Math.round(v*50)).join('|');}
  else{rDist.textContent='–';rSofa.textContent=!best?tr('readout.noSofa'):tr('readout.noTv');}
  if(key!==lastDim){lastDim=key;disposeGroup(tvDim);
    if(key!=='none'&&best.cm>2){dimLine(tvDim,[scr.x,scr.z],[best.x,best.z],1.1,best.cm+' cm');
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.09,24,16),seatMat);head.position.set(best.x,1.1,best.z);head.renderOrder=9;tvDim.add(head);}}
  tvDim.visible=dimToggle.checked&&!dimHidden;
  let area=0;P.floors.forEach(f=>{if(!(FLOORMATS[f.mat]||{}).outdoor)area+=(f.x1-f.x0)*(f.z1-f.z0);});
  document.getElementById('rArea').textContent=area?num(area)+' m²':'–';
  document.getElementById('rAreaNote').textContent=P.floors.length?tn('count.floors',P.floors.length)+' · '+tn('count.walls',P.walls.filter(w=>!w.kind).length):tr('readout.drawRoom');
  const furn=items.filter(g=>TYPES[g.userData.type].group!=='kitchen'),kit=items.length-furn.length;
  document.getElementById('rCount').textContent=furn.length;
  const counts={};furn.forEach(g=>{counts[g.userData.name]=(counts[g.userData.name]||0)+1;});
  document.getElementById('rList').textContent=(Object.entries(counts).map(([n,c])=>c>1?`${n} ×${c}`:n).join(' · ')||tr('readout.empty'))+(kit?' · '+tn('count.kitchen',kit):'');
}
// afterChange: editor.js henger på målene for valgt møbel (avstand til veggene) her
let afterChange=null;function onChanged(f){afterChange=f;}
function changed(){settleStacked();updateReadout();if(afterChange)afterChange();} // først høyden på ting som står oppå andre møbler, så målene
document.getElementById('dimToggle').onchange=()=>{items.forEach(applyDims);tvDim.visible=dimToggle.checked;if(afterChange)afterChange();};
function resetDim(){lastDim='';}

export { tvDim, seatMat, lastDim, seatAndScreen, updateReadout, changed, resetDim, onChanged };
