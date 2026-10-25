import { C3D } from './brand.js';
import * as THREE from 'three';
import { refreshBuildSel } from './editor.js';
import { floorArea, inFloor } from './floorshape.js';
import { DOORARC, FLOORMATS, M, wallMatFor } from './materials.js';
import { boxR, cyl, disposeGroup, label, mesh } from './meshes.js';
import { P, T_WALL } from './project.js';
import { changed } from './readout.js';
import { camera, controls, scene, stageScene, sun } from './scene.js';
import { H, clamp, same, wallLen } from './util.js';

const ground=mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:C3D.ground,roughness:1}),stageScene,false,true);
ground.rotation.x=-Math.PI/2;ground.position.y=-0.015;
const grid1=new THREE.GridHelper(40,40,C3D.grid,C3D.grid),grid2=new THREE.GridHelper(40,400,C3D.gridFine,C3D.gridFine);
[grid1,grid2].forEach((g,i)=>{g.material.transparent=true;g.material.opacity=i?0.12:0.35;g.material.depthWrite=false;g.position.y=0.004;g.visible=false;stageScene.add(g);});
/* ================= geometri: vegger, gulv, tak ================= */
const roomGroup=new THREE.Group();scene.add(roomGroup);
const labelGroup=new THREE.Group();labelGroup.visible=false;scene.add(labelGroup);
let wallViews=[],pickWalls=[],pickFloors=[],pickOpens=[];
// dører som står åpne i gåmodus: id → {cur, target} (vinkel på hengselet); hengslene bygges på nytt med veggene
const doorState=new Map(),doorHinges=new Map();
const isDoorOpen=id=>{const s=doorState.get(id);return !!s&&s.target!==0;};
// åpne eller lukk døra; side (+1/−1) er hvilken vei den svinger (vekk fra den som åpner)
function toggleDoor(id,side){const s=doorState.get(id)||{cur:0,target:0};s.target=s.target?0:side*Math.PI*0.48;doorState.set(id,s);}
function doorFrame(dt){doorState.forEach((s,id)=>{const d=s.target-s.cur;if(Math.abs(d)<1e-3)s.cur=s.target;else s.cur+=Math.sign(d)*Math.min(Math.abs(d),dt*3.2);const h=doorHinges.get(id);if(h)h.rotation.y=s.cur;});}
function closeDoors(){doorState.clear();doorHinges.forEach(h=>{h.rotation.y=0;});}
function extendAt(w,p){
  const ux=(w.b[0]-w.a[0])/(wallLen(w)||1),uz=(w.b[1]-w.a[1])/(wallLen(w)||1);
  return P.walls.some(v=>{if(v===w||v.kind)return false;if(!same(v.a,p)&&!same(v.b,p))return false;
    const L=wallLen(v)||1,vx=(v.b[0]-v.a[0])/L,vz=(v.b[1]-v.a[1])/L;return Math.abs(ux*vz-uz*vx)>0.05;});
}
function floorMesh(f,y,ceilingSide){
  const w=f.x1-f.x0,d=f.z1-f.z0;if(w<0.02||d<0.02)return null;
  const FM=FLOORMATS[f.mat]||FLOORMATS.lys;
  if(f.pts){ // skrått gulv: flaten lages av hjørnene (y i formen blir −z for gulvet og z for taket etter vridningen)
    const sg=ceilingSide?1:-1,geo=new THREE.ShapeGeometry(new THREE.Shape(f.pts.map(p=>new THREE.Vector2(p[0],sg*p[1]))));
    const pos=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/FM.uv[0],sg*pos.getY(i)/FM.uv[1]);
    const m=mesh(geo,ceilingSide?M.ceil:FM.mat,roomGroup,false,!ceilingSide);
    m.rotation.x=ceilingSide?Math.PI/2:-Math.PI/2;m.position.set(0,y,0);return m;}
  const geo=new THREE.PlaneGeometry(w,d);
  const pos=geo.attributes.position,uv=geo.attributes.uv,cx=(f.x0+f.x1)/2,cz=(f.z0+f.z1)/2;
  for(let i=0;i<pos.count;i++)uv.setXY(i,(cx+pos.getX(i))/FM.uv[0],(cz-pos.getY(i))/FM.uv[1]);
  const m=mesh(geo,ceilingSide?M.ceil:FM.mat,roomGroup,false,!ceilingSide);
  m.rotation.x=ceilingSide?Math.PI/2:-Math.PI/2;m.position.set(cx,y,cz);return m;
}
function buildOpening(o,s,en,t,parent,w,wallH){
  const tag=m=>{m.userData.openId=o.id;m.userData.wallId=w.id;pickOpens.push(m);return m;};
  const y0=o.sill,y1=Math.min(wallH,o.sill+o.h),f=0.05,zd=Math.min(0.035,t/2);
  if(o.type==='open'){
    tag(boxR(s,s+0.02,0,y1,-t/2-0.005,t/2+0.005,M.frame,parent));tag(boxR(en-0.02,en,0,y1,-t/2-0.005,t/2+0.005,M.frame,parent));tag(boxR(s,en,y1-0.02,y1,-t/2-0.005,t/2+0.005,M.frame,parent));return;}
  if(o.type==='door'){
    tag(boxR(s,s+0.04,0,y1,-t/2-0.01,t/2+0.01,M.frame,parent));tag(boxR(en-0.04,en,0,y1,-t/2-0.01,t/2+0.01,M.frame,parent));tag(boxR(s,en,y1-0.04,y1,-t/2-0.01,t/2+0.01,M.frame,parent));
    // dørbladet og håndtakene henger på et hengsel ved s, så døra kan åpnes i gåmodus (toggleDoor, doorFrame)
    const hinge=new THREE.Group();hinge.position.set(s+0.04,0,0);parent.add(hinge);doorHinges.set(o.id,hinge);
    const lw=en-s-0.08,st=doorState.get(o.id);hinge.rotation.y=st?st.cur:0;
    tag(boxR(0,lw,0.01,y1-0.04,-0.02,0.02,M.white,hinge));
    tag(cyl(0.012,0.012,0.12,lw-0.08,1.02,-0.06,M.steel,hinge)).rotation.x=Math.PI/2;tag(cyl(0.012,0.012,0.12,lw-0.08,1.02,0.06,M.steel,hinge)).rotation.x=Math.PI/2;return;}
  // vindu og balkongdør: karm og glass
  tag(boxR(s,en,y0,y0+f,-zd,zd,M.frame,parent));tag(boxR(s,en,y1-f,y1,-zd,zd,M.frame,parent));
  tag(boxR(s,s+f,y0,y1,-zd,zd,M.frame,parent));tag(boxR(en-f,en,y0,y1,-zd,zd,M.frame,parent));
  const panes=(o.type==='bigwin'&&en-s>1.3)||(o.type==='window'&&en-s>1.4)?2:1,pw=(en-s)/panes;
  if(panes>1)tag(boxR(s+pw-f/2,s+pw+f/2,y0,y1,-zd,zd,M.frame,parent));
  const gl=mesh(new THREE.PlaneGeometry(en-s-2*f,y1-y0-2*f),M.glass,parent,false,false);gl.position.set((s+en)/2,(y0+y1)/2,0);tag(gl);
  if(o.type==='glassdoor')tag(boxR(en-0.12,en-0.1,1.0,1.2,-0.05,0.05,M.steel,parent));
}
// skyggevegger: usynlige kopier av veggene (colorWrite av) som alltid står fullt oppe og kaster skygge. Da slipper ikke
// sola gjennom en vegg bare fordi den er kuttet eller senket i visningen. Over hvert innegulv ligger et usynlig skyggetak
// (roofProxy), så sola bare kommer inn gjennom vinduer og dører, som i en ekte leilighet; litt mer fyllys (graphics.js)
// hindrer at resten av rommet blir grått. shadowProxies: listen, så GTAO kan skjule dem.
let shadowProxies=[];
const SHADOW_ONLY=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
function shadowBox(x0,x1,y0,y1,z0,z1,parent){const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),SHADOW_ONLY);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=true;m.receiveShadow=false;m.userData.shadowOnly=true;shadowProxies.push(m);parent.add(m);return m;}
// skyggetaket over et gulv, på takhøyden: rette gulv som en tynn boks litt inn over veggene, skrå gulv med gulvets form
function roofProxy(f,y){
  if(!f.pts)return shadowBox(f.x0-0.1,f.x1+0.1,y,y+0.05,f.z0-0.1,f.z1+0.1,roomGroup);
  const m=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(f.pts.map(p=>new THREE.Vector2(p[0],p[1])))),SHADOW_ONLY);
  m.rotation.x=Math.PI/2;m.position.y=y;m.castShadow=true;m.receiveShadow=false;m.userData.shadowOnly=true;shadowProxies.push(m);roomGroup.add(m);return m;}
// plantegningen (planview.js): veggene kuttes i CUT høyde med en mørk topp, vinduer får glass og hvit karm på toppen
// og dører står åpne, som på en 3D-plantegning i en boligannonse
const CUT=1.2,CAP=new THREE.MeshBasicMaterial({color:0x262422,toneMapped:false}); // flat mørk, uavhengig av lyset
function buildWall(w){
  const ax=w.a[0],az=w.a[1],dx=w.b[0]-ax,dz=w.b[1]-az,L=Math.hypot(dx,dz);if(L<0.05)return;
  const t=w.t||T_WALL,hh=w.h||H,rail=w.kind==='rail';
  const e0=!rail&&extendAt(w,w.a)?t/2:0,e1=!rail&&extendAt(w,w.b)?t/2:0;
  const g=new THREE.Group();g.position.set(ax,0,az);g.rotation.y=Math.atan2(-dz,dx);roomGroup.add(g);
  const full=new THREE.Group(),stub=new THREE.Group();g.add(full,stub);stub.visible=false;
  const view={w,g,full,stub:rail?null:stub,a:[ax,az],b:[w.b[0],w.b[1]]};
  if(rail){
    const pm=mesh(new THREE.PlaneGeometry(L,0.85),M.glass,full,false,false);pm.position.set(L/2,0.5,0);pm.userData.wallId=w.id;pickWalls.push(pm);
    const top=boxR(-0.02,L+0.02,0.95,1.0,-0.025,0.025,M.frame,full);top.userData.wallId=w.id;pickWalls.push(top);
    for(let x=0;x<=L+0.001;x+=Math.max(0.3,L/Math.max(1,Math.round(L/1.2))))boxR(x-0.02,x+0.02,0,0.95,-0.02,0.02,M.frame,full);
  }else{
    const mat=wallMatFor(w.color||P.colors.wall),seg=(x0,x1,y0,y1)=>{if(x1-x0<0.005||y1-y0<0.005)return;const m=boxR(x0,x1,y0,y1,-t/2,t/2,mat,full);m.castShadow=false;m.userData.wallId=w.id;pickWalls.push(m);shadowBox(x0,x1,y0,y1,-t/2,t/2,g);};
    let x=-e0;
    (w.open||[]).slice().sort((p,q)=>p.pos-q.pos).forEach(o=>{
      const s=clamp(o.pos,0,L),en=clamp(o.pos+o.w,0,L);if(en-s<0.05)return;
      seg(x,s,0,hh);seg(s,en,0,o.sill);seg(s,en,Math.min(hh,o.sill+o.h),hh);buildOpening(o,s,en,t,full,w,hh);x=Math.max(x,en);});
    seg(x,L+e1,0,hh);
    // senket vegg: dører, åpninger og balkongdører lager hakk, med terskel og slagretning på gulvet
    let sx=-e0;
    (w.open||[]).filter(o=>o.sill<0.2).slice().sort((p,q)=>p.pos-q.pos).forEach(o=>{
      const s0=clamp(o.pos,0,L),s1=clamp(o.pos+o.w,0,L);if(s1-s0<0.05)return;
      if(s0-sx>0.005){const sm=boxR(sx,s0,0,0.2,-t/2,t/2,mat,stub);sm.userData.wallId=w.id;pickWalls.push(sm);}
      const th=boxR(s0,s1,0,0.012,-t/2,t/2,o.type==='open'?mat:M.oak,stub);th.userData.openId=o.id;th.userData.wallId=w.id;pickOpens.push(th);
      if(o.type==='door'||o.type==='glassdoor'){const rr=s1-s0,arc=new THREE.Mesh(new THREE.RingGeometry(rr-0.012,rr,40,1,0,Math.PI/2),DOORARC);arc.rotation.x=-Math.PI/2;arc.position.set(s0,0.006,-t/2);stub.add(arc);
        const leaf=boxR(s0,s0+0.03,0,0.02,-t/2-rr,-t/2,M.white,stub);leaf.userData.openId=o.id;leaf.userData.wallId=w.id;pickOpens.push(leaf);}
      sx=s1;});
    if(L+e1-sx>0.005){const sm=boxR(sx,L+e1,0,0.2,-t/2,t/2,mat,stub);sm.userData.wallId=w.id;pickWalls.push(sm);}
    const cut=new THREE.Group();cut.visible=false;g.add(cut);view.cut=cut;
    const cs=(x0,x1,y1,cap=true)=>{if(x1-x0<0.005)return;const y=Math.min(y1,CUT);if(y<0.005)return;
      const m=boxR(x0,x1,0,y,-t/2,t/2,mat,cut);m.userData.wallId=w.id;pickWalls.push(m);
      if(cap)boxR(x0-0.001,x1+0.001,y,y+0.01,-t/2-0.001,t/2+0.001,CAP,cut);};
    let cx=-e0;
    (w.open||[]).slice().sort((p,q)=>p.pos-q.pos).forEach(o=>{
      const s=clamp(o.pos,0,L),en=clamp(o.pos+o.w,0,L);if(en-s<0.05)return;
      cs(cx,s,hh);cx=Math.max(cx,en);
      if(o.sill>=CUT){cs(s,en,hh);return;}
      cs(s,en,o.sill,false);const top=Math.min(CUT,o.sill+o.h);
      if(o.type==='door'){const rr=en-s,leaf=boxR(s,s+0.04,0,top,-t/2-rr+0.04,-t/2,M.white,cut);leaf.userData.openId=o.id;leaf.userData.wallId=w.id;pickOpens.push(leaf);return;}
      if(o.type==='open')return;
      const gl=boxR(s,en,o.sill,top,-0.006,0.006,M.glass,cut);gl.castShadow=false;
      const fr=boxR(s,en,top-0.03,top,-t/2,t/2,M.frame,cut);fr.userData.openId=o.id;fr.userData.wallId=w.id;pickOpens.push(fr);});
    cs(cx,L+e1,hh);
    const l=label(Math.round(L*100)+' cm',C3D.wallLabel);l.position.set(ax+dx/2,hh+0.25,az+dz/2);l.userData.view=view;labelGroup.add(l);
  }
  wallViews.push(view);
}
function bounds(){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  const add=(x,z)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);};
  P.walls.forEach(w=>{add(...w.a);add(...w.b);});P.floors.forEach(f=>{add(f.x0,f.z0);add(f.x1,f.z1);});
  if(!isFinite(x0)){x0=-3;x1=3;z0=-3;z1=3;}
  return {x0,x1,z0,z1,cx:(x0+x1)/2,cz:(z0+z1)/2,s:Math.max(x1-x0,z1-z0,3)};
}
function buildGeometry(){
  disposeGroup(roomGroup);disposeGroup(labelGroup);
  wallViews=[];pickWalls=[];ceilings=[];shadowProxies=[];pickFloors=[];pickOpens=[];doorHinges.clear();
  const ceil=Math.max(0,...P.walls.filter(w=>!w.kind).map(w=>w.h||H))||H; // taket ligger på høyden til den høyeste veggen
  P.floors.forEach(f=>{const m=floorMesh(f,0.001,false);if(m){m.userData.floorId=f.id;pickFloors.push(m);}
    if(!(FLOORMATS[f.mat]||{}).outdoor){const c=floorMesh(f,ceil,true);if(c){c.visible=ceilOn;ceilings.push(c);}roofProxy(f,ceil);}});
  P.walls.forEach(buildWall);
  M.kitchen.color.set(P.colors.front).convertSRGBToLinear();
  const b=bounds(),k=Math.max(1,b.s/6);curBounds=b;
  sun.target.position.set(b.cx,0,b.cz);sun.position.set(b.cx-1.6*k,5*k,b.cz+8.1*k);
  const sc=sun.shadow.camera,r=b.s/2+3;sc.left=-r;sc.right=r;sc.top=r;sc.bottom=-r;sc.far=30*k;sc.updateProjectionMatrix();
  grid1.position.set(Math.round(b.cx),0.004,-Math.round(b.cz));grid2.position.copy(grid1.position);
  applyCutaway(true);refreshBuildSel();
}
// veggvisning som i The Sims: vegger mellom kameraet og det du ser på, blir senket
let wallMode='kuttet',curBounds=null;
function segX(ax,az,bx,bz,cx,cz,dx,dz){const d=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(Math.abs(d)<1e-9)return false;
  const t=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/d,u=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/d;return t>0&&t<1&&u>=0&&u<=1;}
// i gåmodus står alle veggene oppe (ellers ville veggen foran deg bli senket)
let wallsUp=false;function setWallsUp(on){wallsUp=on;}
// taket vises bare i gåmodus (walkmode.js); ellers er det bare i veien
let ceilings=[],ceilOn=false;function setCeilingOn(on){ceilOn=on;ceilings.forEach(c=>{c.visible=on;});}
// i 2D-planen (plan2d.js) vises alle vegger som lave stubber, med åpninger og dørbuer som på en plantegning
let planWalls=false;function setPlanWalls(on){planWalls=on;applyCutaway();}
let planCut=false;function setPlanCut(on){planCut=on;applyCutaway();}
function applyCutaway(){
  wallViews.forEach(v=>{if(v.cut)v.cut.visible=planCut&&!planWalls;});
  if(planCut&&!planWalls){wallViews.forEach(v=>{if(v.cut){v.full.visible=false;v.stub.visible=false;}});return;}
  if(planWalls){wallViews.forEach(v=>{if(v.stub){v.full.visible=false;v.stub.visible=true;}});return;}
  if(wallsUp){wallViews.forEach(v=>{if(v.stub){v.full.visible=true;v.stub.visible=false;}});return;}
  const cx=camera.position.x,cz=-camera.position.z,tx=controls.target.x,tz=-controls.target.z;
  const dx=tx-cx,dz=tz-cz,len=Math.hypot(dx,dz)||1,px=-dz/len,pz=dx/len;
  const B=curBounds,outside=B&&(cx<B.x0-0.2||cx>B.x1+0.2||cz<B.z0-0.2||cz>B.z1+0.2);
  wallViews.forEach(v=>{if(!v.stub)return;let cut=wallMode==='nede';
    // utenfra: vegger som vender mot kameraet (kameraet står på motsatt side av veggen fra midten av huset) senkes
    if(wallMode==='kuttet'&&outside){const mx=(v.a[0]+v.b[0])/2,mz=(v.a[1]+v.b[1])/2,nx=-(v.b[1]-v.a[1]),nz=v.b[0]-v.a[0];
      const sc=(cx-mx)*nx+(cz-mz)*nz,sm=(B.cx-mx)*nx+(B.cz-mz)*nz;if(sc*sm<0&&Math.abs(sm)>0.05*Math.hypot(nx,nz))cut=true;
      // også innervegger: vender veggen mot kameraet og det ligger gulv rett bak den, skjuler den et rom (som i The Sims).
      // Bare vegger foran punktet kameraet ser på: bakveggen i rommet blir stående selv om det ligger en gang eller et rom bak den
      const ahead=((mx-cx)*dx+(mz-cz)*dz)/len<len;
      if(!cut&&ahead&&Math.abs(sc)>1e-6){const nl=Math.hypot(nx,nz)||1,sg=sc>0?-1:1,off=(v.w.t||T_WALL)/2+0.3;
        for(const f of [0.25,0.5,0.75]){const qx=v.a[0]+(v.b[0]-v.a[0])*f+sg*nx/nl*off,qz=v.a[1]+(v.b[1]-v.a[1])*f+sg*nz/nl*off;
          if(P.floors.some(g=>inFloor(g,qx,qz))){cut=true;break;}}}}
    if(wallMode==='kuttet'&&len>0.3){for(const k of [-2.4,-1.2,0,1.2,2.4]){if(segX(cx,cz,tx+px*k,tz+pz*k,v.a[0],v.a[1],v.b[0],v.b[1])){cut=true;break;}}}
    v.full.visible=!cut;v.stub.visible=cut;});
}
// ting som henger på en vegg (vegg-TV, overskap: bunnen over 30 cm) skjules når veggen de henger på er kuttet eller senket,
// ellers ville de svevd i lufta over den lave veggen. Veggen de henger på: nærmeste vegg innen 35 cm fra midten.
const _hb=new THREE.Box3();
function hideHanging(list,isWallItem,contentBox){
  list.forEach(g=>{
    if(!isWallItem(g.userData.type,g.userData.opts)){if(g.userData.cutHidden){g.visible=true;g.userData.cutHidden=false;}return;}
    g.visible=true;contentBox(g,_hb);let hide=false;
    if(_hb.min.y>0.3){const x=g.position.x,z=g.position.z;let best=null,bd=0.35;
      wallViews.forEach(v=>{if(!v.stub)return;const dx=v.b[0]-v.a[0],dz=v.b[1]-v.a[1],L2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-v.a[0])*dx+(z-v.a[1])*dz)/L2)),d=Math.hypot(x-v.a[0]-t*dx,z-v.a[1]-t*dz);if(d<bd){bd=d;best=v;}});
      hide=!!(best&&!best.full.visible);}
    g.visible=!hide;g.userData.cutHidden=hide;});
}
function largestFloor(){let best=null;P.floors.forEach(f=>{if((FLOORMATS[f.mat]||{}).outdoor)return;const a=floorArea(f);if(!best||a>best.a)best={f,a};});return best&&best.f;}
document.querySelectorAll('#wallSeg button').forEach(b=>b.onclick=()=>{wallMode=b.dataset.m;document.querySelectorAll('#wallSeg button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));applyCutaway();});
function rebuild(){buildGeometry();changed();}
function rebuildWallsOnly(){buildGeometry();}

export { toggleDoor, doorFrame, closeDoors, isDoorOpen, doorHinges, ground, grid1, grid2, roomGroup, labelGroup, wallViews, pickWalls, pickFloors, pickOpens, extendAt, floorMesh, buildOpening, buildWall, bounds, buildGeometry, wallMode, curBounds, segX, applyCutaway, setWallsUp, setCeilingOn, setPlanWalls, setPlanCut, hideHanging, largestFloor, rebuild, rebuildWallsOnly, shadowProxies };
