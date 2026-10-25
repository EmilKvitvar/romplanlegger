import * as THREE from 'three';
import { bounds, largestFloor } from './room.js';
import { camera, controls } from './scene.js';
import { editorEl } from './session.js';
import { toast } from './toast.js';
import { isTyping, reduce } from './util.js';
import { t as tr } from './i18n.js';

/* ================= kameravinkler ================= */
const views=[
  {id:'dukke',f:()=>{const b=bounds();return {pos:[b.x0-b.s*0.22,b.s*0.62+2.2,b.z0-b.s*0.28],tgt:[b.cx,0.3,b.cz]};}},
  {id:'oven',f:()=>{const b=bounds();return {pos:[b.cx,Math.max(7,b.s*1.45),b.cz-0.07],tgt:[b.cx,0,b.cz]};}}, // 2D-planen (plan2d.js) tar over denne
  // plantegning (planview.js): rett ned med smal synsvinkel (24°), litt på skrå så kameraet kan snus
  {id:'tegning',f:()=>{const b=bounds(),D=b.s*1.3/(2*Math.tan(12*Math.PI/180));return {pos:[b.cx,D,b.cz-D*0.03],tgt:[b.cx,0,b.cz]};}},
  {id:'inne',f:()=>{const f=largestFloor();if(!f)return null;const cx=(f.x0+f.x1)/2,cz=(f.z0+f.z1)/2;
    return (f.x1-f.x0)>=(f.z1-f.z0)?{pos:[f.x1-0.4,1.55,cz],tgt:[f.x0,0.8,cz]}:{pos:[cx,1.55,f.z0+0.4],tgt:[cx,0.8,f.z1]};}},
];
views.forEach(v=>{v.name=tr('view.'+v.id);});
const chipsEl=document.getElementById('camChips'),tagEl=document.getElementById('viewTag');
views.forEach(v=>{const b=document.createElement('button');b.type='button';b.id='cam-'+v.id;b.textContent=v.name;b.setAttribute('aria-pressed','false');b.onclick=()=>goTo(v);chipsEl.appendChild(b);v.btn=b;});
let tween=null;
// gåmodus (walkmode.js) og 2D-planen (plan2d.js) tar over hver sin vinkel og avslutter seg selv når en annen velges.
// Alle krokene kalles (så den forrige modusen får avslutte); svarer én av dem true, har den tatt over kameraet.
const goHooks=[];function onGoTo(f){goHooks.push(f);}
const freeGuards=[];function setFreeGuard(f){freeGuards.push(f);}
function goTo(v,instant){
  let taken=false;goHooks.forEach(h=>{if(h(v))taken=true;});if(taken)return;
  const r=v.f();if(!r){toast(tr('toast.drawRoomFirst'));return;}
  views.forEach(o=>o.btn.setAttribute('aria-pressed',o===v?'true':'false'));tagEl.textContent=v.name;
  const p1=new THREE.Vector3(r.pos[0],r.pos[1],-r.pos[2]),t1=new THREE.Vector3(r.tgt[0],r.tgt[1],-r.tgt[2]);
  if(instant||reduce){camera.position.copy(p1);controls.target.copy(t1);controls.update();tween=null;return;}
  tween={p0:camera.position.clone(),t0:controls.target.clone(),p1,t1,start:performance.now(),dur:1000};
}
function freeView(){tween=null;if(freeGuards.some(g=>g()))return;tagEl.textContent=tr('view.free');views.forEach(o=>o.btn.setAttribute('aria-pressed','false'));}
controls.addEventListener('start',freeView);
/* ================= gå med tastene ================= */
// W/↑ fram, S/↓ bak, A/← og D/→ sidelengs, Q/E snur deg
const held={};const KEYMAP={ArrowUp:'fwd',KeyW:'fwd',ArrowDown:'back',KeyS:'back',ArrowLeft:'sl',KeyA:'sl',ArrowRight:'sr',KeyD:'sr',KeyQ:'tl',KeyE:'tr'};
window.addEventListener('keydown',e=>{const k=KEYMAP[e.code];if(!k||editorEl.hidden||e.ctrlKey||e.metaKey||e.altKey||isTyping(e.target))return;e.preventDefault();held[k]=true;});
window.addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)held[k]=false;});
window.addEventListener('blur',()=>{for(const k in held)held[k]=false;});
document.querySelectorAll('.pad button').forEach(b=>{const d=b.dataset.dir;
  const on=e=>{e.preventDefault();e.stopPropagation();held[d]=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId);}catch(_){}};
  const off=()=>{held[d]=false;b.classList.remove('on');};
  b.addEventListener('pointerdown',on);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,off));});
const UPV=new THREE.Vector3(0,1,0),_fw=new THREE.Vector3(),_st=new THREE.Vector3();
function walk(dt){
  const f=(held.fwd?1:0)-(held.back?1:0),sd=(held.sr?1:0)-(held.sl?1:0),t=(held.tr?1:0)-(held.tl?1:0);if(!f&&!sd&&!t)return false;
  tween=null;_fw.subVectors(controls.target,camera.position);_fw.y=0;if(_fw.lengthSq()<1e-8)_fw.set(0,0,-1);_fw.normalize();
  const sp=1.6*dt;
  if(f){_st.copy(_fw).multiplyScalar(f*sp);camera.position.add(_st);controls.target.add(_st);}
  if(sd){_st.set(-_fw.z,0,_fw.x).multiplyScalar(sd*sp);camera.position.add(_st);controls.target.add(_st);}
  if(t){_st.subVectors(controls.target,camera.position).applyAxisAngle(UPV,-t*1.3*dt);controls.target.copy(camera.position).add(_st);}
  return true;
}
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function stopTween(){tween=null;}
function updateTween(now){
  if(tween){const t=Math.min(1,(now-tween.start)/tween.dur),e=ease(t);
    camera.position.lerpVectors(tween.p0,tween.p1,e);controls.target.lerpVectors(tween.t0,tween.t1,e);if(t>=1)tween=null;}
  syncTopDrag();}
// ser kameraet (nesten) rett ned, flytter dra bildet som et kart, og høyreklikk-dra snur det.
// Ellers: dra snur, og høyre knapp følger modusen (rightNormal settes i editor.js).
// Endres bare mellom drag, så et pågående drag ikke bytter oppførsel.
controls.rightNormal=THREE.MOUSE.PAN;
function syncTopDrag(){
  const top=controls.getPolarAngle()<0.3;
  controls.mouseButtons.LEFT=top?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;
  controls.mouseButtons.RIGHT=top?THREE.MOUSE.ROTATE:controls.rightNormal;
  controls.touches.ONE=top?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;
}

export { onGoTo, setFreeGuard, views, chipsEl, tagEl, tween, goTo, freeView, held, KEYMAP, UPV, _fw, _st, walk, ease, stopTween, updateTween };
