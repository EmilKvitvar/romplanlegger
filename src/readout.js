import { C3D } from './brand.js';
import * as THREE from 'three';
import { TYPES } from './catalog.js';
import { floorArea } from './floorshape.js';
import { applyDims, items, settleStacked } from './items.js';
import { FLOORMATS } from './materials.js';
import { dimLine, disposeGroup } from './meshes.js';
import { P } from './project.js';
import { scene } from './scene.js';
import { num, t as tr, tn } from './i18n.js';

/* ================= TV-avstand og måltavle ================= */
// TV-avstanden (linjen, hodet og tallet) er noe du slår på selv; valget huskes i settle-tv-v1
const tvDim=new THREE.Group();tvDim.userData.dim=true;scene.add(tvDim);
const seatMat=new THREE.MeshBasicMaterial({color:C3D.mark,transparent:true,opacity:0.55,depthTest:false});
let lastDim='',tvOn=false;try{tvOn=localStorage.getItem('settle-tv-v1')==='1';}catch(_){}
function setTvOn(on){tvOn=on;try{localStorage.setItem('settle-tv-v1',on?'1':'0');}catch(_){}updateReadout();}
const tvVisible=()=>tvOn;
// sitteplassen: den du har valgt selv (P.seat = {x, z, y} i planen), ellers hodet på nærmeste sofaplass
function seatAndScreen(){
  const wp=new THREE.Vector3();let scr=null,best=null;
  items.filter(g=>g.userData.tv).forEach(t=>{t.updateMatrixWorld(true);t.traverse(o=>{if(o.userData.screen&&!scr){o.getWorldPosition(wp);scr={x:wp.x,y:wp.y,z:-wp.z};}});});
  if(P&&P.seat){const s=P.seat;best={x:s.x,z:s.z,y:s.y||1.1,d:scr?Math.hypot(s.x-scr.x,s.z-scr.z):0,name:tr('readout.yourSeat'),custom:true};return {scr,best};}
  items.filter(g=>g.userData.sofa).forEach(s=>{s.updateMatrixWorld(true);s.traverse(o=>{if(!o.userData.seat)return;o.getWorldPosition(wp);
    const x=wp.x,z=-wp.z,d=scr?Math.hypot(x-scr.x,z-scr.z):0;if(!best||d<best.d)best={d,x,z,y:wp.y,name:s.userData.name};});});
  return {scr,best};
}
function updateReadout(){
  const {scr,best}=seatAndScreen(),rDist=document.getElementById('rDist'),rSofa=document.getElementById('rSofa');
  document.querySelector('.readout .cell.tv').hidden=!tvOn;
  let key='none';
  if(best&&scr){best.cm=Math.round(best.d*100);rDist.textContent=best.cm+' cm';rSofa.textContent=tr('readout.seatFrom',{name:best.name});
    key=[best.cm,best.x,best.z,best.y,scr.x,scr.z].map(v=>Math.round(v*50)).join('|');}
  else{rDist.textContent='–';rSofa.textContent=!best?tr('readout.noSofa'):tr('readout.noTv');}
  if(key!==lastDim){lastDim=key;disposeGroup(tvDim);
    if(key!=='none'&&best.cm>2){dimLine(tvDim,[scr.x,scr.z],[best.x,best.z],best.y,best.cm+' cm');
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.09,24,16),seatMat);head.position.set(best.x,best.y,best.z);head.renderOrder=9;tvDim.add(head);}}
  tvDim.visible=tvVisible();
  let area=0;P.floors.forEach(f=>{if(!(FLOORMATS[f.mat]||{}).outdoor)area+=floorArea(f);});
  document.getElementById('rArea').textContent=area?num(area)+' m²':'–';
  document.getElementById('rAreaNote').textContent=P.floors.length?tn('count.floors',P.floors.length)+' · '+tn('count.walls',P.walls.filter(w=>!w.kind).length):tr('readout.drawRoom');
  const furn=items.filter(g=>TYPES[g.userData.type].group!=='kitchen'),kit=items.length-furn.length;
  document.getElementById('rCount').textContent=furn.length;
  const counts={};furn.forEach(g=>{counts[g.userData.name]=(counts[g.userData.name]||0)+1;});
  document.getElementById('rList').textContent=(Object.entries(counts).map(([n,c])=>c>1?`${n} ×${c}`:n).join(' · ')||tr('readout.empty'))+(kit?' · '+tn('count.kitchen',kit):'');
}
// afterChange: editor.js henger på målene for valgt møbel (avstand til veggene) her
// en ekte 3D-modell er ferdig lastet (models.js): størrelsen kan ha endret seg litt
document.addEventListener('settle:model',()=>changed());
let afterChange=null;function onChanged(f){afterChange=f;}
function changed(){settleStacked();updateReadout();if(afterChange)afterChange();} // først høyden på ting som står oppå andre møbler, så målene
document.getElementById('dimToggle').onchange=()=>{items.forEach(applyDims);if(afterChange)afterChange();};
function resetDim(){lastDim='';}

export { tvDim, seatMat, lastDim, seatAndScreen, updateReadout, changed, resetDim, onChanged, tvOn, setTvOn, tvVisible };
