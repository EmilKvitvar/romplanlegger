import { num, t as tr } from './i18n.js';
import { C3D } from './brand.js';
import * as THREE from 'three';
import { freeView, stopTween } from './camera.js';
import { TYPES, itemColors } from './catalog.js';
import { commit, redo, undo } from './history.js';
import { items, removeItem } from './items.js';
import { COLORS, FLOORSET, HANDLE, LEGS, PAINT, PREV, paintItem } from './materials.js';
import { _b, contentBox, disposeGroup, label } from './meshes.js';
import { OPEN_TYPES, P, T_WALL, WALLNAMES } from './project.js';
import { changed, onChanged, setTvOn, tvOn } from './readout.js';
import { grid1, grid2, labelGroup, largestFloor, pickFloors, pickOpens, pickWalls, rebuild, rebuildWallsOnly, wallViews } from './room.js';
import { camera, controls, renderer, scene, stage, stageScene } from './scene.js';
import { editorEl } from './session.js';
import { STEP, alignCoord, angleSnap, noMagnet, setNoMagnet, showSnap, snapF, snapPoint } from './snap.js';
import { toast, toastEl } from './toast.js';
import { codeBox } from './ui/share.js';
import { colorRow, makeSwatches } from './ui/swatches.js';
import { H, clamp, esc, fmtCm, isTyping, nid, same, wallLen } from './util.js';
import { centreSnap, centreTargets, fits, moveAgainstWalls, pushOutAfterRotate, startWallDrag } from './collide.js';
import { autoFloors } from './autofloor.js';
import { floorArea, inFloor } from './floorshape.js';
import { alignPreview, clearAlignPreview, itemMeasure, touchingWall } from './align.js';
import { addWall, findFloor, findOpen, findWall, floorEdgesNear, moveEndpoint, movePoints, movePointsOnly, detachRoom, edgeShift, mergeOverlaps, moveRoom, resizeFloor, resizeWall, roomWalls, shiftFloorEdges, wallAxis, wallItemsNear, wallMagnet } from './wallops.js';

/* ================= valg, flytting og bygging ================= */
const moveToggle=document.getElementById('moveToggle'),buildToggle=document.getElementById('buildToggle'),moveBar=document.getElementById('moveBar'),buildPanel=document.getElementById('buildPanel'),buildBar=document.getElementById('buildBar');
const selName=document.getElementById('selName'),rotBtn=document.getElementById('rotBtn'),delBtn=document.getElementById('delBtn'),lockBtn=document.getElementById('lockBtn'),hintEl=document.getElementById('hint');
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const selBox=new THREE.Box3(),selHelper=new THREE.Box3Helper(selBox,C3D.active);selHelper.material.depthTest=false;selHelper.renderOrder=11;selHelper.visible=false;stageScene.add(selHelper);
const handleGroup=new THREE.Group();scene.add(handleGroup);
const prevGroup=new THREE.Group();scene.add(prevGroup);
let moveMode=false,buildMode=false,tool='select',sel=null,bsel=null,drag=null,draw=null,hdrag=null,wdrag=null,rdrag=null;
// rom (gulv) i byggemodus: fdrag flytter hele rommet, cdrag drar i et hjørne og endrer størrelsen
let fdrag=null,cdrag=null;
// et nytt møbel fra katalogen følger musa til du klikker (placing); PUSH: så langt forbi veggen må du dra før møbelet hopper over
let placing=null;const PUSH=0.35,finePointer=window.matchMedia('(hover: hover) and (pointer: fine)').matches;
// trykk på et møbel som ikke er valgt (eller på et tomt sted): velges (eller valget fjernes) først når du slipper uten å ha
// dratt; drar du, snur kameraet i stedet. Bare møbelet som allerede er valgt, kan dras, så kameradrag flytter ikke ting ved et uhell
let tapSel=null;
function visibleChain(o){for(;o;o=o.parent)if(!o.visible)return false;return true;}
function setNdc(e){const r=renderer.domElement.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);}
function floorPoint(e){setNdc(e);const p=new THREE.Vector3();if(!ray.ray.intersectPlane(floorPlane,p))return null;return [p.x,-p.z];}
function pick(e){setNdc(e);
  // håndtakene (hjørner og vegg-ender) vinner over veggen de sitter i, også når veggen er nærmere kameraet
  if(buildMode&&tool==='select'){const h=ray.intersectObjects(handleGroup.children,false).find(h=>visibleChain(h.object));
    if(h){const u=h.object.userData;if(u.corner)return{corner:u.corner,point:h.point};return{handle:u.handle,pt:u.pt,point:h.point};}}
  const targets=[];
  if(moveMode&&rotRing.visible)targets.push(...rotRing.children);
  if(buildMode&&tool==='select')targets.push(...handleGroup.children);
  if(moveMode)targets.push(...items);
  if(buildMode&&tool==='select')targets.push(...pickOpens,...pickWalls,...pickFloors);
  const hits=ray.intersectObjects(targets,true);
  for(const h of hits){const o0=h.object;if(o0.isSprite||!visibleChain(o0))continue;
    if(o0.userData.rotRing)return{rot:true,point:h.point};
    if(o0.userData.corner)return{corner:o0.userData.corner,point:h.point};
    if(o0.userData.handle)return{handle:o0.userData.handle,pt:o0.userData.pt,point:h.point};
    if(o0.userData.openId)return{open:o0.userData.openId,wall:o0.userData.wallId,point:h.point};
    if(o0.userData.wallId)return{wall:o0.userData.wallId,point:h.point};
    if(o0.userData.floorId)return{floor:o0.userData.floorId,point:h.point};
    let o=o0;while(o&&!o.userData.movable)o=o.parent;if(o)return{obj:o,point:h.point};}
  return null;}

/* --- møbelvalg --- */
const selSwatchesEl=document.getElementById('selSwatches'),selLegsEl=document.getElementById('selLegs'),flipBtn=document.getElementById('flipBtn');
function setOpt(k,v){if(!sel||sel.userData.locked||!itemColors(sel.userData.type,sel.userData.opts))return;sel.userData.opts=Object.assign({},sel.userData.opts,{[k]:v},k==='c'?{upholsteryColor:null}:null); // en stoffarge fra paletten slår av egen farge (appearance.js)
  paintItem(sel,sel.userData.opts.c,sel.userData.opts.l);commit();}
const markSel=makeSwatches(selSwatchesEl,COLORS,k=>{setOpt('c',k);markSel(k);});
const markSelLeg=makeSwatches(selLegsEl,LEGS,k=>{setOpt('l',k);markSelLeg(k);},'leg');
flipBtn.onclick=()=>{if(!sel||sel.userData.locked)return;const m=sel.userData.mir;m.scale.z*=-1;sel.userData.opts=Object.assign({},sel.userData.opts,{f:m.scale.z<0});changed();commit();};
/* --- «Align»: trykk på knappen, så på en vegg eller et møbel; møbelet sentreres og du ser målene før du trykker «Apply» --- */
const alignBtn=document.getElementById('alignBtn'),alignBar=document.getElementById('alignBar'),alignText=document.getElementById('alignText'),alignApply=document.getElementById('alignApply');
let align=null; // {obj, x0, z0, moved}
function showAlignBar(text,canApply){alignText.textContent=text;alignApply.hidden=!canApply;alignBar.hidden=false;}
function endAlign(apply){if(!align)return;const a=align;align=null;clearAlignPreview();alignBar.hidden=true;stage.classList.remove('aligning');
  if(a.moved){if(apply)commit();else{a.obj.position.x=a.x0;a.obj.position.z=a.z0;changed();}}updateRing();}
function startAlign(){if(!sel||sel.userData.locked)return;endAlign(false);align={obj:sel,x0:sel.position.x,z0:sel.position.z,moved:false};stage.classList.add('aligning');showAlignBar(tr('align.pick'),false);
  const w=touchingWall(sel,P.walls);if(w)alignTo({wall:w});} // står det inntil en vegg, sentreres det på den med en gang (trykk et annet sted for å velge noe annet)
// et nytt mål regnes alltid fra der møbelet stod da du trykket «Align»
function alignTo(target){const g=align.obj;g.position.x=align.x0;g.position.z=align.z0;
  const r=alignPreview(g,target),[x,z]=moveAgainstWalls(startWallDrag(g),g.position.x,g.position.z,r.x,r.z,false);
  g.position.x=x;g.position.z=z;align.moved=true;changed();updateRing();
  showAlignBar(target.wall?tr('align.wall',{gap:r.gap>0.02?Math.round(r.gap*100)+' cm':'–'}):tr('align.item',{name:target.item.userData.name}),true);}
alignBtn.onclick=startAlign;alignApply.onclick=()=>endAlign(true);document.getElementById('alignCancel').onclick=()=>endAlign(false);

/* --- TV-avstand (slås på selv) og sitteplassen den måles fra --- */
const tvBtn=document.getElementById('tvBtn'),seatBtn=document.getElementById('seatBtn'),seatBar=document.getElementById('seatBar'),seatAuto=document.getElementById('seatAuto');
let seatPick=false; // venter på at du trykker der du sitter
function syncTvBtns(){tvBtn.setAttribute('aria-pressed',tvOn?'true':'false');seatBtn.hidden=false; // i lydpanelet: sitteplassen brukes også til lyden
  seatBtn.setAttribute('aria-pressed',seatPick?'true':'false');}
function startSeatPick(){endAlign(false);seatPick=true;seatAuto.hidden=!(P&&P.seat);seatBar.hidden=false;stage.classList.add('aligning');syncTvBtns();}
function endSeatPick(){if(!seatPick)return;seatPick=false;seatBar.hidden=true;stage.classList.remove('aligning');syncTvBtns();}
tvBtn.onclick=()=>{setTvOn(!tvOn);if(!tvOn)endSeatPick();syncTvBtns();};
seatBtn.onclick=()=>{if(seatPick)endSeatPick();else startSeatPick();};
document.getElementById('seatCancel').onclick=endSeatPick;
seatAuto.onclick=()=>{if(P)P.seat=null;endSeatPick();changed();commit();toast(tr('seat.autoSet'));};
// sitteplassen: et trykk på et sete gir hodehøyde over setet; på gulv, rygg eller armlene brukes vanlig hodehøyde (110 cm)
function placeSeat(h){const hy=h.point.y,y=hy<0.2||hy>0.65?1.1:hy+0.65;
  P.seat={x:+h.point.x.toFixed(3),z:+(-h.point.z).toFixed(3),y:+y.toFixed(3)};endSeatPick();changed();commit();toast(tr('seat.set'));}
setTimeout(syncTvBtns,0); // etter at alle modulene er lastet
// med «Measure» på: avstand til venstre/høyre langs nærmeste vegg (og ut til den) for valgt møbel
function refreshMeasure(){itemMeasure(sel&&moveMode&&document.getElementById('dimToggle').checked?sel:null,P.walls);}
onChanged(refreshMeasure);
function select(o){if(align&&o!==align.obj)endAlign(false);sel=o;if(o)selectBuild(null,true);const lk=!!(o&&o.userData.locked);
  moveBar.classList.toggle('empty',!o); // ingenting valgt: bare teksten, ikke grå knapper
  alignBtn.disabled=!o||lk;refreshMeasure();
  selName.textContent=o?o.userData.name+(lk?' · '+tr('sel.locked'):''):tr('sel.none');rotBtn.disabled=rotL.disabled=angIn.disabled=delBtn.disabled=!o||lk;updateAngle();setupRing();
  lockBtn.disabled=!o;lockBtn.textContent=lk?tr('sel.unlock'):tr('sel.lock');lockBtn.setAttribute('aria-pressed',lk?'true':'false');
  const T=o&&TYPES[o.userData.type],col=!!o&&itemColors(o.userData.type,o.userData.opts)&&!lk;selSwatchesEl.hidden=selLegsEl.hidden=!col;flipBtn.hidden=!(T&&T.vh)||lk;
  if(col){markSel(o.userData.opts.c);markSelLeg(o.userData.opts.l);}
  updateSelHelper();}
function toggleLock(){if(!sel)return;sel.userData.locked=!sel.userData.locked;select(sel);commit();}
lockBtn.onclick=toggleLock;
// vinkel: 0–359°, med klokka sett ovenfra
const rotL=document.getElementById('rotL'),angIn=document.getElementById('angIn');
const TAU=Math.PI*2,normA=a=>((a%TAU)+TAU)%TAU,degOf=g=>Math.round(normA(g.rotation.y)*180/Math.PI*10)/10%360;
function updateAngle(){if(document.activeElement!==angIn)angIn.value=sel?String(degOf(sel)).replace(/\.0$/,''):'';}
// roter; stikker møbelet da inn i en vegg (f.eks. i et hjørne), skyves det ut. Under drag med ringen regnes det fra der draget startet,
// så møbelet går tilbake når du roterer tilbake
function setAngle(rad,save){if(!sel||sel.userData.locked)return;
  const r0=rdrag?rdrag.r0:sel.rotation.y;if(rdrag)sel.position.set(rdrag.x0,sel.position.y,rdrag.z0);
  sel.rotation.y=normA(rad);const [x,z]=pushOutAfterRotate(sel,r0);sel.position.x=x;sel.position.z=z;
  updateAngle();changed();if(save)commit();}
function rotateSel(dir=1){if(!sel||sel.userData.locked)return;
  // fra en skjev vinkel går 90°-knappene til nærmeste rette vinkel i den retningen
  const q=Math.PI/2,cur=normA(sel.rotation.y),k=cur/q,nk=dir>0?Math.floor(k+1e-6)+1:Math.ceil(k-1e-6)-1;setAngle(nk*q,true);}
rotL.onclick=()=>rotateSel(-1);
angIn.addEventListener('keydown',e=>{if(e.key==='Enter'){const v=parseFloat(angIn.value);if(isFinite(v))setAngle(v*Math.PI/180,true);angIn.blur();}});
angIn.addEventListener('change',()=>{const v=parseFloat(angIn.value);if(isFinite(v))setAngle(v*Math.PI/180,true);});
// roteringsring rundt valgt møbel: dra i den for å snu møbelet fritt
// Ringen er håndtaket (ingen egen kule). Størrelsen regnes fra møbelet når det står rett, så den ikke endrer seg når du snur det.
// Trykkflaten er en bred, usynlig flat ring, mest på utsiden, så du ikke griper ringen når du vil flytte møbelet.
const RINGMAT=new THREE.MeshBasicMaterial({color:C3D.active,depthTest:false,transparent:true,opacity:0.9});
const RING_HOT=new THREE.Color(0xc2643f).convertSRGBToLinear(),RING_COL=new THREE.Color(C3D.active);
function ringHot(on){RINGMAT.color.copy(on?RING_HOT:RING_COL);}
const rotRing=new THREE.Group();rotRing.visible=false;scene.add(rotRing);let ringR=1;
function setupRing(){disposeGroup(rotRing);rotRing.visible=false;if(!sel||sel.userData.locked||!moveMode)return;
  const r0=sel.rotation.y;sel.rotation.y=0;const sz=contentBox(sel,new THREE.Box3()).getSize(new THREE.Vector3());sel.rotation.y=r0;sel.updateMatrixWorld(true);
  ringR=Math.max(0.4,Math.hypot(sz.x,sz.z)/2+0.2);
  const t=new THREE.Mesh(new THREE.TorusGeometry(ringR,0.045,10,96),RINGMAT);t.rotation.x=Math.PI/2;t.renderOrder=12;t.userData.rotRing=true;rotRing.add(t);
  const hit=new THREE.Mesh(new THREE.RingGeometry(ringR-0.1,ringR+0.3,72),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,depthTest:false,side:THREE.DoubleSide}));
  hit.rotation.x=-Math.PI/2;hit.userData.rotRing=true;rotRing.add(hit);
  ringHot(false);updateRing();rotRing.visible=true;}
function updateRing(){if(!rotRing.visible&&!rotRing.children.length)return;if(!sel){rotRing.visible=false;return;}
  rotRing.position.set(sel.position.x,sel.position.y+0.04,sel.position.z);} // følger møbelet, også oppå andre møbler
function deleteSel(){if(!sel||sel.userData.locked)return;const g=sel;select(null);removeItem(g);changed();commit();}
rotBtn.onclick=()=>rotateSel(1);delBtn.onclick=deleteSel;

/* --- byggvalg (vegg, åpning, gulv) --- */
function selectBuild(s,quiet){bsel=s;if(s&&!quiet)select(null);refreshBuildSel();}
function refreshBuildSel(){
  // gyldig fortsatt?
  if(bsel&&((bsel.wall&&!bsel.open&&!findWall(bsel.wall))||(bsel.open&&!findOpen(bsel.open))||(bsel.floor&&!findFloor(bsel.floor))))bsel=null;
  disposeGroup(handleGroup);
  if(bsel&&bsel.wall&&!bsel.open){const w=findWall(bsel.wall);if(w&&!w.kind)['a','b'].forEach(k=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.11,20,14),HANDLE);m.position.set(w[k][0],0.12,w[k][1]);m.renderOrder=12;m.userData.handle=k;handleGroup.add(m);});}
  // valgt rom: et håndtak i hvert hjørne av gulvet
  // skrått gulv: et håndtak i hvert hjørne, som flytter hjørnet med veggene i det (som enden av en vegg)
  if(bsel&&bsel.floor){const f=findFloor(bsel.floor);if(f&&f.pts)f.pts.forEach(p=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.13,20,14),HANDLE);m.position.set(p[0],0.14,p[1]);m.renderOrder=12;m.userData.handle='vtx';m.userData.pt=p.slice();handleGroup.add(m);});}
  if(bsel&&bsel.floor){const f=findFloor(bsel.floor);if(f&&!f.pts)[['x0','z0'],['x1','z0'],['x1','z1'],['x0','z1']].forEach(c=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.13,20,14),HANDLE);m.position.set(f[c[0]],0.14,f[c[1]]);m.renderOrder=12;m.userData.corner=c;handleGroup.add(m);});}
  renderBuildPanel();updateSelHelper();
}
function updateSelHelper(){
  selHelper.visible=false;
  if(sel){selHelper.material.color.setHex(sel.userData.locked?C3D.locked:C3D.active);selHelper.visible=true;return;}
  if(!bsel)return;selHelper.material.color.setHex(C3D.active);selHelper.visible=true;
}
function computeBuildBox(){
  selBox.makeEmpty();
  if(bsel.open){pickOpens.forEach(m=>{if(m.userData.openId===bsel.open){m.updateMatrixWorld(true);m.geometry.boundingBox||m.geometry.computeBoundingBox();_b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);selBox.union(_b);}});}
  else if(bsel.wall){const v=wallViews.find(v=>v.w.id===bsel.wall);if(v)contentBox(v.g,selBox);}
  else if(bsel.floor){pickFloors.forEach(m=>{if(m.userData.floorId===bsel.floor){m.updateMatrixWorld(true);m.geometry.boundingBox||m.geometry.computeBoundingBox();_b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);selBox.union(_b);selBox.max.y+=0.03;}});
    // markeringen tar med veggene rundt, så det er tydelig at hele rommet er valgt
    const f=findFloor(bsel.floor);if(f)roomWalls(f).forEach(w=>{const v=wallViews.find(v=>v.w.id===w.id);if(v){contentBox(v.g,_b);selBox.union(_b);}});}
}
const TOOLHINT=Object.fromEntries(['select','wall','room','floor'].map(k=>[k,tr('tool.hint.'+k)]));
function renderBuildPanel(){
  if(!buildMode){buildPanel.hidden=true;return;}
  buildPanel.hidden=false;
  if(!bsel){const ot=OPEN_TYPES[tool];buildPanel.innerHTML=`<span class="muted">${ot?tr('build.placeOpen',{what:ot.what,w:fmtCm(ot.w)}):TOOLHINT[tool]}</span>`;return;}
  if(bsel.open){const f=findOpen(bsel.open);if(!f)return;const {w,o}=f;
    buildPanel.innerHTML=`<b>${OPEN_TYPES[o.type].name}</b><span class="muted">${tr('bp.width')}</span><input id="bpW" type="number" inputmode="numeric" value="${Math.round(o.w*100)}" aria-label="${tr('bp.widthCm')}"><span class="muted">${tr('bp.fromStart')}</span><input id="bpP" type="number" inputmode="numeric" value="${Math.round(o.pos*100)}" aria-label="${tr('bp.fromStartCm')}"><span class="muted">cm</span><button id="bpApply">${tr('bp.apply')}</button><button id="bpDel" class="danger">${tr('bp.delete')}</button><span class="err" id="bpErr"></span>`;
    const apply=()=>{const nw=parseFloat(document.getElementById('bpW').value)/100,np=parseFloat(document.getElementById('bpP').value)/100,L=wallLen(w);
      if(!(nw>=0.3)||!(np>=0)||np+nw>L+1e-6){document.getElementById('bpErr').textContent=tr('bp.mustFit',{len:fmtCm(L)});return;}
      if((w.open||[]).some(q=>q!==o&&np<q.pos+q.w+0.02&&np+nw>q.pos-0.02)){document.getElementById('bpErr').textContent=tr('bp.overlap');return;}
      o.w=nw;o.pos=np;rebuild();commit();};
    document.getElementById('bpApply').onclick=apply;['bpW','bpP'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){apply();e.target.blur();}}));
    document.getElementById('bpDel').onclick=()=>{w.open=w.open.filter(q=>q!==o);bsel=null;rebuild();commit();};return;}
  if(bsel.wall){const w=findWall(bsel.wall);if(!w)return;const L=wallLen(w);
    if(w.kind==='rail'){buildPanel.innerHTML=`<b>${tr('bp.rail')}</b><span class="muted">${fmtCm(L)}</span><button id="bpDel" class="danger">${tr('bp.delete')}</button>`;
      document.getElementById('bpDel').onclick=()=>{P.walls=P.walls.filter(x=>x!==w);bsel=null;rebuild();commit();};return;}
    buildPanel.innerHTML=`<b>${esc(WALLNAMES[w.id]||tr('bp.wall'))}</b><span class="muted">${tr('bp.dragToMove')}</span><input id="bpL" type="number" inputmode="numeric" value="${Math.round(L*100)}" aria-label="${tr('bp.lengthCm')}"><span class="muted">cm</span><button id="bpApply">${tr('bp.apply')}</button><button id="bpDel" class="danger">${tr('bp.deleteWall')}</button><span class="err" id="bpErr"></span><span class="row"><span class="muted">${tr('bp.height')}</span><input id="bpH" type="number" inputmode="numeric" value="${Math.round((w.h||H)*100)}" aria-label="${tr('bp.heightCm')}"><span class="muted">cm</span><button id="bpHAll">${tr('bp.allWalls')}</button></span><span class="row"><span class="muted">${tr('bp.colour')}</span><span class="swatches" id="bpCol"></span><button id="bpColReset">${tr('bp.likeRest')}</button></span>`;
    // vegghøyde: 1–5 m; «Alle vegger» gir hele rommet samme høyde (taket følger den høyeste veggen)
    const readH=()=>{const nh=parseFloat(document.getElementById('bpH').value)/100;if(!(nh>=1&&nh<=5)){document.getElementById('bpErr').textContent=tr('bp.heightRange');return null;}return nh;};
    const apply=()=>{const nl=parseFloat(document.getElementById('bpL').value)/100;
      if(!(nl>=0.2&&nl<=40)){document.getElementById('bpErr').textContent=tr('bp.lengthRange');return;}
      const nh=readH();if(nh==null)return;w.h=nh;
      if(Math.abs(nl-L)>0.0005){const ux=(w.b[0]-w.a[0])/L,uz=(w.b[1]-w.a[1])/L,old=w.b.slice(),nb=[w.a[0]+ux*nl,w.a[1]+uz*nl];
        resizeWall(w,old,nb);w.open=(w.open||[]).filter(o=>o.pos+o.w<=nl-0.02);}
      rebuild();commit();};
    document.getElementById('bpApply').onclick=apply;['bpL','bpH'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){apply();e.target.blur();}}));
    document.getElementById('bpHAll').onclick=()=>{const nh=readH();if(nh==null)return;P.walls.forEach(x=>{if(!x.kind)x.h=nh;});rebuild();commit();toast(tr('toast.allWallsHeight',{h:Math.round(nh*100)}));};
    document.getElementById('bpDel').onclick=()=>{P.walls=P.walls.filter(x=>x!==w);bsel=null;rebuild();commit();};
    colorRow(document.getElementById('bpCol'),PAINT,w.color||P.colors.wall,(k,live)=>{w.color=k;rebuildWallsOnly();if(!live)commit();},true,'sq');
    document.getElementById('bpColReset').onclick=()=>{delete w.color;rebuildWallsOnly();commit();renderBuildPanel();};return;}
  if(bsel.floor){const f=findFloor(bsel.floor);if(!f)return;const w=f.x1-f.x0,d=f.z1-f.z0;
    if(f.pts){ // skrått gulv: ingen bredde/dybde, hjørnene dras i stedet
      buildPanel.innerHTML=`<b>${tr('bp.floor')}</b><span class="muted">${num(floorArea(f))} m²</span><button id="bpDel" class="danger">${tr('bp.deleteFloor')}</button><span class="row muted">${tr('bp.floorNoteSlant')}</span><span class="row"><span class="swatches" id="bpFloor"></span></span>`;
      const mark=makeSwatches(document.getElementById('bpFloor'),FLOORSET,k=>{f.mat=k;mark(k);rebuild();commit();},'sq');mark(f.mat);
      document.getElementById('bpDel').onclick=()=>{P.floors=P.floors.filter(x=>x!==f);bsel=null;rebuild();commit();};return;}
    buildPanel.innerHTML=`<b>${tr('bp.floor')}</b><span class="muted">${tr('bp.width')}</span><input id="bpFW" type="number" inputmode="numeric" value="${Math.round(w*100)}" aria-label="${tr('bp.widthCm')}"><span class="muted">${tr('bp.depth')}</span><input id="bpFD" type="number" inputmode="numeric" value="${Math.round(d*100)}" aria-label="${tr('bp.depthCm')}"><span class="muted">cm</span><button id="bpApply">${tr('bp.apply')}</button><button id="bpDel" class="danger">${tr('bp.deleteFloor')}</button><span class="muted">${num(w*d)} m²</span><span class="err" id="bpErr"></span><span class="row muted">${tr('bp.floorNote')}</span><span class="row"><span class="swatches" id="bpFloor"></span></span>`;
    const applyF=()=>{const nw=parseFloat(document.getElementById('bpFW').value)/100,nd=parseFloat(document.getElementById('bpFD').value)/100;
      if(!(nw>=0.4&&nd>=0.4&&nw<=40&&nd<=40)){document.getElementById('bpErr').textContent=tr('bp.floorRange');return;}
      resizeFloor(f,'x',nw-w);resizeFloor(f,'z',nd-d);rebuild();commit();};
    document.getElementById('bpApply').onclick=applyF;['bpFW','bpFD'].forEach(id=>document.getElementById(id).addEventListener('keydown',e=>{if(e.key==='Enter'){applyF();e.target.blur();}}));
    const mark=makeSwatches(document.getElementById('bpFloor'),FLOORSET,k=>{f.mat=k;mark(k);rebuild();commit();},'sq');mark(f.mat);
    document.getElementById('bpDel').onclick=()=>{P.floors=P.floors.filter(x=>x!==f);bsel=null;rebuild();commit();};}
}
/* --- tegning --- */
let prevLabel=null;
function clearPreview(){disposeGroup(prevGroup);prevLabel=null;}
function prevWall(a,b,t){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.01)return;const g=new THREE.Group();g.position.set(a[0],0,a[1]);g.rotation.y=Math.atan2(-dz,dx);prevGroup.add(g);
  const m=new THREE.Mesh(new THREE.BoxGeometry(L+t,H,t),PREV);m.position.set(L/2,H/2,0);g.add(m);}
function prevText(txt,x,z){const l=label(txt,C3D.wallLabel);l.scale.set(0.7,0.24,1);l.position.set(x,H+0.4,z);prevGroup.add(l);}
function startDraw(p){const s=snapPoint(p);draw={tool,a:s.p,b:s.p};}
function updateDraw(p){
  if(!draw)return;clearPreview();
  if(draw.tool==='wall'){const s=snapPoint(p,draw.a);let sh=s;
    if(s.corner)draw.b=s.p;
    else{const b=angleSnap(draw.a,p),g=[];
      if(Math.abs(b[1]-draw.a[1])<1e-6){const a=alignCoord(0,b[0],[draw.a]);b[0]=a.v;if(a.g)g.push(['x',a.v]);}
      else if(Math.abs(b[0]-draw.a[0])<1e-6){const a=alignCoord(1,b[1],[draw.a]);b[1]=a.v;if(a.g)g.push(['z',a.v]);}
      draw.b=b;sh={p:b,snapped:g.length>0,corner:false,guides:g};}
    showSnap(sh);
    prevWall(draw.a,draw.b,T_WALL);const L=Math.hypot(draw.b[0]-draw.a[0],draw.b[1]-draw.a[1]);if(L>0.05)prevText(fmtCm(L),(draw.a[0]+draw.b[0])/2,(draw.a[1]+draw.b[1])/2);}
  else{const s=snapPoint(p);draw.b=s.p;showSnap(s);const [x0,z0]=draw.a,[x1,z1]=draw.b,w=Math.abs(x1-x0),d=Math.abs(z1-z0);
    if(draw.tool==='room'){prevWall([x0,z0],[x1,z0],T_WALL);prevWall([x1,z0],[x1,z1],T_WALL);prevWall([x1,z1],[x0,z1],T_WALL);prevWall([x0,z1],[x0,z0],T_WALL);}
    else{const m=new THREE.Mesh(new THREE.BoxGeometry(Math.max(w,0.01),0.02,Math.max(d,0.01)),PREV);m.position.set((x0+x1)/2,0.01,(z0+z1)/2);prevGroup.add(m);}
    if(w>0.05&&d>0.05)prevText(`${Math.round(w*100)} × ${Math.round(d*100)} cm`,(x0+x1)/2,(z0+z1)/2);}
}
function finishDraw(){
  if(!draw)return;const d=draw;draw=null;clearPreview();showSnap(null);
  if(d.tool==='wall'){const w=addWall(d.a,d.b);if(!w){toast(tr('toast.wallTooShort'));return;}floorsAfterWalls();rebuild();commit();selectBuild({wall:w.id});return;}
  const x0=Math.min(d.a[0],d.b[0]),x1=Math.max(d.a[0],d.b[0]),z0=Math.min(d.a[1],d.b[1]),z1=Math.max(d.a[1],d.b[1]);
  if(x1-x0<0.4||z1-z0<0.4){toast(tr('toast.rectTooSmall'));return;}
  if(d.tool==='room'){addWall([x0,z0],[x1,z0]);addWall([x1,z0],[x1,z1]);addWall([x1,z1],[x0,z1]);addWall([x0,z1],[x0,z0]);}
  const def=(largestFloor()||{}).mat||'lys';const f={id:nid(),x0,z0,x1,z1,mat:def};P.floors.push(f);
  rebuild();commit();if(d.tool==='floor')selectBuild({floor:f.id});
}
function placeOpening(hit){
  const w=findWall(hit.wall);if(!w||w.kind)return;const ot=OPEN_TYPES[tool],L=wallLen(w);
  if(L<ot.w+0.1){toast(tr('toast.wallTooShortFor',{what:ot.what,w:fmtCm(ot.w)}));return;}
  const px=hit.point.x,pz=-hit.point.z,ux=(w.b[0]-w.a[0])/L,uz=(w.b[1]-w.a[1])/L,s=(px-w.a[0])*ux+(pz-w.a[1])*uz;
  const pos=clamp(snapF(s-ot.w/2),0.05,L-ot.w-0.05);
  if((w.open||[]).some(q=>pos<q.pos+q.w+0.02&&pos+ot.w>q.pos-0.02)){toast(tr('toast.openingTaken'));return;}
  const o={id:nid(),type:tool,pos,w:ot.w,h:ot.h,sill:ot.sill};(w.open=w.open||[]).push(o);rebuild();commit();selectBuild({open:o.id,wall:w.id});
}
/* --- modus og verktøy --- */
function refreshModeUI(){
  stage.classList.toggle('busy',moveMode||buildMode);stage.classList.toggle('drawing',buildMode&&tool!=='select');
  hintEl.textContent=tr(buildMode?(tool==='select'?'hint.buildSelect':'hint.buildDraw'):moveMode?'hint.move':'hint.view');
  controls.rightNormal=buildMode?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN; // brukes av camera.js (toppvisning bytter om)
  if(!moveMode&&!buildMode)renderer.domElement.style.cursor='';
  document.dispatchEvent(new Event('settle:mode')); // verktøykanten viser hvilken modus som er på
}
function setMoveMode(on){moveMode=on;moveToggle.checked=on;moveBar.hidden=!on;if(!on)select(null);else setupRing();refreshModeUI();}
function setBuildMode(on){buildMode=on;showSnap(null);buildToggle.checked=on;buildBar.hidden=!on;labelGroup.visible=on;grid1.visible=grid2.visible=on;if(!on){bsel=null;draw=null;clearPreview();}refreshBuildSel();refreshModeUI();}
function setTool(t){tool=t;showSnap(null);buildBar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t?'true':'false'));if(t!=='select')bsel=null;refreshBuildSel();refreshModeUI();}
moveToggle.onchange=()=>setMoveMode(moveToggle.checked);
buildToggle.onchange=()=>setBuildMode(buildToggle.checked);
buildBar.querySelectorAll('button').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
// høyreklikk mens et nytt møbel følger musa: fjern det (Emil 2026-10-22); et høyre-dra panorerer kameraet som før
let placeR=null;
renderer.domElement.addEventListener('contextmenu',e=>{
  if(placing){e.preventDefault();if(placeR&&Math.hypot(e.clientX-placeR.x,e.clientY-placeR.y)<6){e.stopImmediatePropagation();cancelPlacing();}placeR=null;return;} // stopImmediatePropagation: ikke hjulet eller kronen (ui/wheel.js, ui/crown.js)
  if(buildMode)e.preventDefault();});
/* ---------- telefon: to fingre styrer kameraet ---------- */
// når et møbel er lagt inn fra katalogen: på telefon lukkes katalog-arket så du ser det (se ui/chrome.js)
function showStage(){document.dispatchEvent(new Event('settle:showstage'));}
// ett finger tegner, flytter eller snur; kommer en finger nummer to, avbrytes det og to fingre snur (dra) og zoomer (klyp) kameraet
const touches=new Map();let gesture=null;const _off=new THREE.Vector3(),_sph=new THREE.Spherical();
function cancelOneFinger(){
  tapSel=null;
  if(fdrag||cdrag){const d=fdrag||cdrag;restoreRoom(d);mergeOverlaps(d.ids);rebuild();fdrag=cdrag=null;}
  if(draw){draw=null;clearPreview();showSnap(null);}
  if(drag){drag.obj.position.copy(drag.pos0);drag=null;changed();}
  if(rdrag&&sel){sel.rotation.y=rdrag.r0;sel.position.x=rdrag.x0;sel.position.z=rdrag.z0;rdrag=null;ringHot(false);updateAngle();changed();toastEl.hidden=true;}
  if(hdrag){const m=hdrag.moved;hdrag=null;showSnap(null);if(m)commit();}
  if(wdrag){const m=wdrag.moved;wdrag=null;showSnap(null);toastEl.hidden=true;if(m){commit();refreshBuildSel();}}
}
function twoTouch(){const t=[...touches.values()];return {x:(t[0].x+t[1].x)/2,y:(t[0].y+t[1].y)/2,d:Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y)};}
const walkingNow=()=>document.getElementById('editor').classList.contains('fp'); // gåmodus (walkmode.js) styrer selv
stage.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.target!==renderer.domElement||walkingNow())return;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===2&&(draw||drag||rdrag||hdrag||wdrag||fdrag||cdrag||gesture===false)){cancelOneFinger();gesture=twoTouch();freeView();e.stopImmediatePropagation();e.preventDefault();}
  else if(touches.size>=2&&gesture){e.stopImmediatePropagation();e.preventDefault();}
},true);
window.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return;touches.get(e.pointerId).x=e.clientX;touches.get(e.pointerId).y=e.clientY;
  if(!gesture||touches.size<2)return;e.stopImmediatePropagation();
  const g=twoTouch(),dx=g.x-gesture.x,dy=g.y-gesture.y,ratio=g.d>10&&gesture.d>10?gesture.d/g.d:1;gesture=g;
  _off.copy(camera.position).sub(controls.target);_sph.setFromVector3(_off);
  _sph.theta-=dx*0.008;_sph.phi=clamp(_sph.phi-dy*0.008,0.05,controls.maxPolarAngle);_sph.radius=clamp(_sph.radius*ratio,controls.minDistance,controls.maxDistance);
  _off.setFromSpherical(_sph);camera.position.copy(controls.target).add(_off);camera.lookAt(controls.target);
},true);
const touchEnd=e=>{if(!touches.has(e.pointerId))return;touches.delete(e.pointerId);if(touches.size<2&&gesture){gesture=null;e.stopImmediatePropagation();}};
window.addEventListener('pointerup',touchEnd,true);window.addEventListener('pointercancel',touchEnd,true);

stage.addEventListener('pointerdown',e=>{
  if(walkingNow())return;
  setNoMagnet(e.altKey);
  if(placing){if(e.button===0&&e.target===renderer.domElement){e.stopPropagation();e.preventDefault();finishPlacing();}else if(e.button===2)placeR={x:e.clientX,y:e.clientY};return;} // klikk setter møbelet ned, høyreklikk fjerner det (contextmenu over)
  if(e.pointerType==='touch'&&touches.size>1)return; // andre finger: la kamerastyringen ta den
  if(e.button>0||e.target!==renderer.domElement)return;
  if(seatPick){setNdc(e); // trykk der du sitter (et møbel eller gulvet); trykk utenfor snur bare kameraet
    const hit=ray.intersectObjects([...items,...pickFloors],true).find(h=>!h.object.isSprite&&visibleChain(h.object));
    if(hit){e.stopPropagation();e.preventDefault();placeSeat(hit);}return;}
  if(align){setNdc(e); // velg vegg eller møbel å sentrere mot; trykk utenfor snur bare kameraet
    const hit=ray.intersectObjects([...pickWalls,...items],true).find(h=>!h.object.isSprite&&visibleChain(h.object));
    if(hit){let o=hit.object;while(o&&!o.userData.movable&&!o.userData.wallId)o=o.parent;
      const w=o&&o.userData.wallId&&findWall(o.userData.wallId);
      if(w||(o&&o.userData.movable&&o!==align.obj)){e.stopPropagation();e.preventDefault();alignTo(w?{wall:w}:{item:o});}}
    return;}
  if(buildMode&&(tool==='wall'||tool==='room'||tool==='floor')){const p=floorPoint(e);if(!p)return;e.stopPropagation();e.preventDefault();stopTween();startDraw(p);updateDraw(p);try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}draw.id=e.pointerId;return;}
  if(buildMode&&OPEN_TYPES[tool]){setNdc(e);const hits=ray.intersectObjects(pickWalls,false).filter(h=>visibleChain(h.object));if(hits.length){e.stopPropagation();e.preventDefault();placeOpening({wall:hits[0].object.userData.wallId,point:hits[0].point});}return;}
  if(!moveMode&&!(buildMode&&tool==='select'))return;
  const hit=pick(e);if(!hit){if(buildMode&&bsel){selectBuild(null);}else if(sel&&moveMode)tapSel={obj:null,id:e.pointerId,x:e.clientX,y:e.clientY};return;} // kort trykk på et tomt sted: fjern valget
  if(hit.rot){e.stopPropagation();e.preventDefault();stopTween();const p=floorPoint(e);if(!p||!sel)return;
    rdrag={id:e.pointerId,r0:sel.rotation.y,x0:sel.position.x,z0:sel.position.z,a0:Math.atan2(p[1]-sel.position.z,p[0]-sel.position.x),moved:false};ringHot(true);try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}renderer.domElement.style.cursor='grabbing';return;}
  if(hit.handle&&hit.pt){e.stopPropagation();e.preventDefault();stopTween();hdrag={from:hit.pt.slice(),cur:hit.pt.slice(),id:e.pointerId,moved:false};try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}return;}
  if(hit.handle){e.stopPropagation();e.preventDefault();const w=findWall(bsel.wall);hdrag={from:w[hit.handle].slice(),cur:w[hit.handle].slice(),id:e.pointerId,moved:false};try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}return;}
  if(hit.open){e.stopPropagation();e.preventDefault();selectBuild({open:hit.open,wall:hit.wall});return;}
  if(hit.wall){e.stopPropagation();e.preventDefault();selectBuild({wall:hit.wall});const w=findWall(hit.wall),p=floorPoint(e);
    if(w&&!w.kind&&p){const L=wallLen(w);wdrag={a0:w.a.slice(),b0:w.b.slice(),n:[-(w.b[1]-w.a[1])/L,(w.b[0]-w.a[0])/L],start:p,orig:JSON.stringify({walls:P.walls,floors:P.floors}),s:0,moved:false,pid:e.pointerId};
      const line=[[w.a.slice(),w.b.slice(),w.t]];wdrag.edges=floorEdgesNear(line).map(([f,k,ax])=>[P.floors.indexOf(f),k,ax]);wdrag.items=wallItemsNear(line).map(g=>[g,g.position.x,g.position.z]);try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}}
    return;}
  // rom: første trykk velger (og kameraet kan fortsatt dras); i et valgt rom flytter du rommet ved å dra
  if(hit.corner){e.stopPropagation();e.preventDefault();stopTween();const f=findFloor(bsel.floor);if(!f)return;const s=roomSnapshot(f);cdrag=Object.assign(s,{c:hit.corner,id:e.pointerId,xIds:s.edge(hit.corner[0]),zIds:s.edge(hit.corner[1])});try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}return;}
  if(hit.floor){if(!(bsel&&bsel.floor===hit.floor)){selectBuild({floor:hit.floor});return;}
    const p=floorPoint(e),f=findFloor(hit.floor);if(!p||!f)return;e.stopPropagation();e.preventDefault();stopTween();
    fdrag=Object.assign(roomSnapshot(f),{start:p,id:e.pointerId});try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}return;}
  // et annet møbel enn det som er valgt: velges bare med et trykk (uten å dra), så du ikke griper feil møbel
  // mens du jobber med et annet; drar du, snur kameraet i stedet
  if(hit.obj!==sel){tapSel={obj:hit.obj,id:e.pointerId,x:e.clientX,y:e.clientY};return;}
  if(hit.obj.userData.locked){select(hit.obj);return;}
  e.stopPropagation();e.preventDefault();stopTween();select(hit.obj);
  dragPlane.constant=-hit.point.y;const p=new THREE.Vector3();if(!ray.ray.intersectPlane(dragPlane,p))return;
  drag={obj:hit.obj,start:p,pos0:hit.obj.position.clone(),id:e.pointerId,moved:false,walls:startWallDrag(hit.obj)};drag.centres=centreTargets(drag.walls.fp);
  try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}
  renderer.domElement.style.cursor='grabbing';
},true);
window.addEventListener('pointermove',e=>{
  setNoMagnet(e.altKey);
  if(placing&&e.pointerType==='mouse'){const p=floorPoint(e);if(p){const o=placing.obj,[x,z]=throughWalls(placing.walls,o,snapF(p[0]),snapF(p[1]));o.position.x=x;o.position.z=z;changed();}}
  if(tapSel&&e.pointerId===tapSel.id&&Math.hypot(e.clientX-tapSel.x,e.clientY-tapSel.y)>6)tapSel=null; // ble et drag: kameraet snur
  if(draw&&e.pointerId===draw.id){const p=floorPoint(e);if(p)updateDraw(p);return;}
  if(rdrag&&e.pointerId===rdrag.id&&sel){const p=floorPoint(e);if(!p)return;
    let a=rdrag.r0-(Math.atan2(p[1]-sel.position.z,p[0]-sel.position.x)-rdrag.a0);
    const free=!STEP||e.altKey,st=Math.PI/12;if(!free)a=Math.round(a/st)*st;
    rdrag.moved=true;setAngle(a,false);updateRing();toastEl.textContent=num(degOf(sel),1).replace(/[.,]0$/,'')+'°'+(free?'':' · '+tr('toast.angleSteps'));toastEl.hidden=false;return;}
  if(wdrag&&e.pointerId===wdrag.pid){const p=floorPoint(e);if(!p)return;
    const d=(p[0]-wdrag.start[0])*wdrag.n[0]+(p[1]-wdrag.start[1])*wdrag.n[1];if(!wdrag.moved&&Math.abs(d)<0.06)return;
    let s=snapF(d),guide=null;const ax=Math.abs(wdrag.n[0])>0.999?0:Math.abs(wdrag.n[1])>0.999?1:-1;
    if(ax>=0&&!noMagnet){const o=JSON.parse(wdrag.orig),base=wdrag.a0[ax],target=base+wdrag.n[ax]*d;let best=null,bd=0.15;
      o.walls.forEach(w=>{if(w.kind)return;[w.a,w.b].forEach(q=>{if(same(q,wdrag.a0)||same(q,wdrag.b0))return;const dd=Math.abs(q[ax]-target);if(dd<bd){bd=dd;best=q[ax];}});});
      if(best!=null){s=(best-base)/wdrag.n[ax];guide=[ax?'z':'x',best];}}
    if(wdrag.moved&&Math.abs(s-wdrag.s)<1e-6)return;wdrag.s=s;wdrag.moved=true;
    const o=JSON.parse(wdrag.orig),D=[wdrag.n[0]*s,wdrag.n[1]*s];P.walls=o.walls;P.floors=o.floors;
    if(ax>=0){movePointsOnly([wdrag.a0,wdrag.b0],D);shiftFloorEdges(wdrag.edges.map(([i,k,a])=>[P.floors[i],k,a]).filter(x=>x[0]),D);}
    else movePoints([wdrag.a0,wdrag.b0],D);
    autoFloors(true); // skrå gulv følger veggen mens du drar
    wdrag.items.forEach(([g,x,z])=>{g.position.x=x+D[0];g.position.z=z+D[1];});rebuild();
    const mid=[(wdrag.a0[0]+wdrag.b0[0])/2+wdrag.n[0]*s,(wdrag.a0[1]+wdrag.b0[1])/2+wdrag.n[1]*s];showSnap({p:mid,snapped:!!guide,guides:guide?[guide]:[]},false);
    toastEl.textContent=(s>=0?'+':'')+(STEP&&STEP<0.05||!STEP?num(s*100,STEP?0:1):Math.round(s*100))+' cm';toastEl.hidden=false;return;}
  if(buildMode&&!draw&&(tool==='wall'||tool==='room'||tool==='floor')&&e.target===renderer.domElement&&!e.buttons){const p=floorPoint(e);showSnap(p?snapPoint(p):null);}
  if(fdrag&&e.pointerId===fdrag.id){const p=floorPoint(e);if(!p)return;
    let d=[snapF(p[0]-fdrag.start[0]),snapF(p[1]-fdrag.start[1])];if(!fdrag.moved&&Math.hypot(d[0],d[1])<0.05)return;
    restoreRoom(fdrag);
    // veggene smetter inntil veggene i et annet rom (Alt slår av magneten)
    const mg=noMagnet?{d,hit:[false,false]}:wallMagnet(fdrag.ids,d);d=mg.d;fdrag.joins=mg.hit[0]||mg.hit[1];
    toastEl.hidden=!fdrag.joins;if(fdrag.joins)toastEl.textContent=tr('toast.wallsJoin');
    // flytt alltid på nytt etter restoreRoom (ellers blir rommet liggende tilbake når pekeren står i samme trinn); tegn bare på nytt når noe endret seg
    const same0=fdrag.moved&&same(d,fdrag.d||[NaN,NaN],1e-6);fdrag.d=d;fdrag.moved=true;
    const f=findFloor(fdrag.fid);moveRoom(f,d,fdrag.ids);
    fdrag.inside.forEach(([g,x,z])=>{g.position.x=x+d[0];g.position.z=z+d[1];});if(!same0){rebuild();changed();}return;}
  if(cdrag&&e.pointerId===cdrag.id){const p=floorPoint(e);if(!p)return;
    const [xk,zk]=cdrag.c,F=cdrag.f0,MIN=0.4;
    // hjørnet følger pekeren (i trinn), men rommet blir aldri smalere enn 40 cm
    let nx=snapF(p[0]),nz=snapF(p[1]);
    restoreRoom(cdrag);
    // kantene smetter inntil vegger i andre rom som går samme vei
    cdrag.cjoin=false;
    if(!noMagnet){const mx=wallMagnet(cdrag.xIds,[nx-F[xk],0]),mz=wallMagnet(cdrag.zIds,[0,nz-F[zk]]);nx=F[xk]+mx.d[0];nz=F[zk]+mz.d[1];cdrag.cjoin=mx.hit[0]||mz.hit[1];}
    nx=xk==='x0'?Math.min(nx,F.x1-MIN):Math.max(nx,F.x0+MIN);nz=zk==='z0'?Math.min(nz,F.z1-MIN):Math.max(nz,F.z0+MIN);
    const same0=cdrag.moved&&same([nx,nz],cdrag.last,1e-6);cdrag.last=[nx,nz];cdrag.moved=true;const f=findFloor(cdrag.fid);edgeShift(f,xk,nx-F[xk],cdrag.ids);edgeShift(f,zk,nz-F[zk],cdrag.ids);if(!same0)rebuild();
    toastEl.textContent=Math.round((f.x1-f.x0)*100)+' × '+fmtCm(f.z1-f.z0);toastEl.hidden=false;return;}
  if(hdrag&&e.pointerId===hdrag.id){const p=floorPoint(e);if(!p)return;const s=snapPoint(p,hdrag.cur);showSnap(s);if(same(s.p,hdrag.cur,0.001))return;
    moveEndpoint(hdrag.cur,s.p);autoFloors(true);hdrag.cur=s.p.slice();hdrag.moved=true;rebuild();return;}
  if(drag&&e.pointerId===drag.id){setNdc(e);const p=new THREE.Vector3();if(!ray.ray.intersectPlane(dragPlane,p))return;
    // vegger stopper møbelet, og nær en vegg legger det seg inntil (Alt slår av magneten)
    // midten smetter bare til midten av veggstykket møbelet står ved; da står det «Midt på veggen» øverst
    const o=drag.obj;let tx=snapF(drag.pos0.x+(p.x-drag.start.x)),tz=snapF(drag.pos0.z-(p.z-drag.start.z)),cs=null;
    if(!noMagnet){cs=centreSnap(drag.centres,tx,tz);tx=cs.x;tz=cs.z;}
    const [x,z]=throughWalls(drag.walls,o,tx,tz);
    o.position.x=x;o.position.z=z;drag.moved=true;changed();
    const centred=!!(cs&&cs.hit&&(cs.ax?Math.abs(z-cs.z):Math.abs(x-cs.x))<1e-4); // bare langs veggen; inntil-magneten kan flytte på tvers
    if(centred){toastEl.textContent=tr('toast.centred');toastEl.hidden=false;}else if(drag.centred)toastEl.hidden=true;
    drag.centred=centred;return;}
  if((moveMode||buildMode&&tool==='select')&&e.target===renderer.domElement&&e.pointerType==='mouse'&&!e.buttons){const h=pick(e);
    ringHot(!!(h&&h.rot)); // ringen skifter farge når du peker på den
    renderer.domElement.style.cursor=h?(h.rot||h.handle||h.corner?'grab':h.floor&&bsel&&bsel.floor===h.floor?'move':h.obj?(h.obj.userData.locked||h.obj!==sel?'pointer':'move'):(h.wall&&!h.open)?'move':'pointer'):'';}
});
const endPointer=e=>{
  if(tapSel&&e.pointerId===tapSel.id){const t=tapSel;tapSel=null;if(e.type==='pointerup')select(t.obj);return;}
  if(rdrag&&e.pointerId===rdrag.id){const m=rdrag.moved;rdrag=null;ringHot(false);toastEl.hidden=true;renderer.domElement.style.cursor='';if(m){commit();setupRing();}return;}
  if(draw&&e.pointerId===draw.id){finishDraw();return;}
  if(wdrag&&e.pointerId===wdrag.pid){const m=wdrag.moved;wdrag=null;showSnap(null);toastEl.hidden=true;if(m){if(floorsAfterWalls())rebuild();commit();refreshBuildSel();}return;}
  if(hdrag&&e.pointerId===hdrag.id){const m=hdrag.moved;hdrag=null;showSnap(null);if(m){if(floorsAfterWalls())rebuild();commit();refreshBuildSel();}return;}
  if((fdrag&&e.pointerId===fdrag.id)||(cdrag&&e.pointerId===cdrag.id)){const d=fdrag&&e.pointerId===fdrag.id?fdrag:cdrag;fdrag=cdrag=null;toastEl.hidden=true;
    // to vegger oppå hverandre blir én (også kopiene fra detachRoom når rommet ikke ble flyttet)
    const joined=mergeOverlaps(d.ids);if(d.moved){floorsAfterWalls();rebuild();if(d.joins||d.cjoin)toast(tr('toast.wallsJoined'));commit();refreshBuildSel();}else if(joined)rebuild();return;}
  if(drag&&e.pointerId===drag.id){if(drag.moved)commit();if(drag.centred)toastEl.hidden=true;drag=null;renderer.domElement.style.cursor='move';}
};
window.addEventListener('pointerup',endPointer);window.addEventListener('pointercancel',endPointer);

stage.addEventListener('pointerdown',()=>{const a=document.activeElement;if(isTyping(a))a.blur();},true);
window.addEventListener('keydown',e=>{
  if(editorEl.hidden||!codeBox.hidden)return;
  // Ctrl+Z angrer i hele programmet, også fra tallfeltene; bare tekstfelt beholder sin egen angring
  const textField=e.target.tagName==='TEXTAREA'||(e.target.tagName==='INPUT'&&e.target.type==='text');
  if((e.ctrlKey||e.metaKey)&&!textField&&(e.code==='KeyZ'||e.code==='KeyY')){e.preventDefault();if(e.code==='KeyY'||e.shiftKey)redo();else undo();if(isTyping(e.target))e.target.blur();return;}
  if(isTyping(e.target))return;
  if(e.code==='Space'&&(sel||moveMode)){e.preventDefault();const a=document.activeElement;if(a&&a!==document.body)a.blur();if(sel)rotateSel(e.shiftKey?-1:1);else toast(tr('toast.selectFirst'));return;}
  if(e.key==='Escape'&&placing){cancelPlacing();return;} // avbryt det nye møbelet
  if(e.key==='Escape'){if(seatPick)endSeatPick();else if(align)endAlign(false);else if(draw){draw=null;clearPreview();}else if(bsel)selectBuild(null);else select(null);return;}
  if(e.key==='Delete'||e.key==='Backspace'){
    if(sel&&moveMode){e.preventDefault();deleteSel();return;}
    if(bsel&&buildMode){e.preventDefault();const b=document.getElementById('bpDel');if(b)b.click();return;}}
  if(!moveMode)return;
  if(e.code==='KeyR')rotateSel(e.shiftKey?-1:1);else if(e.code==='KeyL')toggleLock();
});
function resetBuildState(){bsel=null;draw=null;}
// vegger stopper møbelet, men drar du langt nok forbi (PUSH), og det får plass på den andre siden, hopper det over.
// Da kan et møbel som har havnet utenfor rommet, hentes inn igjen.
function throughWalls(st,o,tx,tz){const [x,z]=moveAgainstWalls(st,o.position.x,o.position.z,tx,tz,!noMagnet);
  return Math.hypot(tx-x,tz-z)>PUSH&&fits(st,tx,tz)?[tx,tz]:[x,z];}
// nytt møbel fra katalogen: følger musa til du klikker (bare med mus; på berøringsskjerm står det der det havnet)
function startPlacing(g){if(placing)finishPlacing();if(!finePointer)return false;
  placing={obj:g,walls:startWallDrag(g)};toastEl.textContent=tr('toast.placing');toastEl.hidden=false;return true;}
function finishPlacing(){placing=null;toastEl.hidden=true;commit();}
function cancelPlacing(){const o=placing.obj;placing=null;toastEl.hidden=true;select(null);removeItem(o);changed();} // Esc eller høyreklikk: det nye møbelet fjernes
const isPlacing=()=>!!placing; // et nytt møbel følger fortsatt musa (ui/crown.js venter med kronen)
// etter at vegger er endret: lukker de et område uten gulv, får det gulv (autofloor.js)
function floorsAfterWalls(){const r=autoFloors();if(r.made)toast(tr('toast.floorAdded'));return r.made+r.fit;}
// før et rom flyttes eller endres: ta vare på vegger, gulv og møbler, så hvert steg i draget regnes fra start
function roomSnapshot(f){
  const ids=detachRoom(f),rw=P.walls.filter(w=>ids.has(w.id)),onEdge=k=>new Set(rw.filter(w=>wallAxis(w.a,w.b)===(k[0]==='z'?1:0)&&Math.abs(w.a[k[0]==='z'?1:0]-f[k])<=(w.t||T_WALL)/2+0.03).map(w=>w.id));
  return {fid:f.id,f0:Object.assign({},f),orig:JSON.stringify({walls:P.walls,floors:P.floors}),moved:false,ids,
    all:items.map(g=>[g,g.position.x,g.position.z]),edge:onEdge,
    inside:items.filter(g=>!g.userData.locked&&inFloor(f,g.position.x,g.position.z)).map(g=>[g,g.position.x,g.position.z])};}
function restoreRoom(s){const o=JSON.parse(s.orig);P.walls=o.walls;P.floors=o.floors;s.all.forEach(([g,x,z])=>{g.position.x=x;g.position.z=z;});}

export { startPlacing, isPlacing, moveToggle, buildToggle, moveBar, buildPanel, buildBar, selName, rotBtn, delBtn, lockBtn, hintEl, ray, ndc, dragPlane, floorPlane, selBox, selHelper, handleGroup, prevGroup, moveMode, buildMode, tool, sel, bsel, drag, draw, hdrag, wdrag, rdrag, visibleChain, setNdc, floorPoint, pick, selSwatchesEl, selLegsEl, flipBtn, setOpt, markSel, markSelLeg, select, toggleLock, rotL, angIn, TAU, normA, degOf, updateAngle, setAngle, rotateSel, RINGMAT, rotRing, ringR, setupRing, updateRing, deleteSel, selectBuild, refreshBuildSel, updateSelHelper, computeBuildBox, TOOLHINT, renderBuildPanel, prevLabel, clearPreview, prevWall, prevText, startDraw, updateDraw, finishDraw, placeOpening, refreshModeUI, setMoveMode, setBuildMode, setTool, showStage, touches, gesture, _off, _sph, cancelOneFinger, twoTouch, touchEnd, endPointer, resetBuildState };
