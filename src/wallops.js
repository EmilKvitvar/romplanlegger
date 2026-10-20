import * as THREE from 'three';
import { isWallItem } from './catalog.js';
import { items } from './items.js';
import { contentBox } from './meshes.js';
import { P, T_WALL } from './project.js';
import { H, nid, same, wallLen } from './util.js';

const findWall=id=>P.walls.find(w=>w.id===id),findFloor=id=>P.floors.find(f=>f.id===id);
function findOpen(id){for(const w of P.walls)for(const o of (w.open||[]))if(o.id===id)return{w,o};return null;}
function moveEndpoint(oldP,newP){P.walls.forEach(w=>{if(w.kind)return;['a','b'].forEach(k=>{if(same(w[k],oldP))w[k]=[newP[0],newP[1]];});});moveFloorEdges(oldP,newP);}
// gulv som har en kant i det gamle hjørnet, følger med
function moveFloorEdges(o,n){const e=0.01;P.floors.forEach(f=>{const F=Object.assign({},f);
  if(o[1]>=F.z0-e&&o[1]<=F.z1+e){if(Math.abs(F.x0-o[0])<e)f.x0=n[0];if(Math.abs(F.x1-o[0])<e)f.x1=n[0];}
  if(o[0]>=F.x0-e&&o[0]<=F.x1+e){if(Math.abs(F.z0-o[1])<e)f.z0=n[1];if(Math.abs(F.z1-o[1])<e)f.z1=n[1];}
  if(f.x0>f.x1)[f.x0,f.x1]=[f.x1,f.x0];if(f.z0>f.z1)[f.z0,f.z1]=[f.z1,f.z0];});}
// ny lengde: veggene som møter enden, flyttes med i sin helhet (som når du drar en vegg i The Sims)
function resizeWall(w,oldB,nb){
  const d=[nb[0]-oldB[0],nb[1]-oldB[1]],lines=[];let perp=false;
  P.walls.forEach(v=>{if(v===w||v.kind)return;const near=same(v.a,oldB)?'a':same(v.b,oldB)?'b':null;if(!near)return;
    const L=wallLen(w)||1,vl=wallLen(v)||1,ux=(w.b[0]-w.a[0])/L,uz=(w.b[1]-w.a[1])/L,vx=(v.b[0]-v.a[0])/vl,vz=(v.b[1]-v.a[1])/vl;
    if(Math.abs(ux*vz-uz*vx)<0.05)return;perp=true;lines.push([v.a.slice(),v.b.slice(),v.t]);});
  const edges=floorEdgesNear(lines),its=wallItemsNear(lines);
  // flytt de vinkelrette veggene i sin helhet, og strekk vegger i forlengelsen
  movePointsOnly(lines.flatMap(l=>[l[0],l[1]]),d);
  P.walls.forEach(v=>{if(v===w||v.kind)return;['a','b'].forEach(k=>{if(same(v[k],oldB))v[k]=nb.slice();});});
  w.b=nb.slice();shiftFloorEdges(edges,d);its.forEach(g=>{g.position.x+=d[0];g.position.z+=d[1];});
  if(!perp)moveFloorEdges(oldB,nb);
}
const uniqPts=pts=>pts.filter((p,i)=>pts.findIndex(q=>same(p,q))===i).map(p=>p.slice());
// flytt hjørnepunkter (og alt som henger i dem) med samme forskyvning
function movePoints(pts,d){const moves=uniqPts(pts).map(p=>[p,[p[0]+d[0],p[1]+d[1]]]);
  P.walls.forEach(w=>{if(w.kind)return;['a','b'].forEach(k=>{const m=moves.find(([o])=>same(w[k],o));if(m)w[k]=m[1].slice();});});
  moves.forEach(([o,n])=>moveFloorEdges(o,n));}
function movePointsOnly(pts,d){const moves=uniqPts(pts).map(p=>[p,[p[0]+d[0],p[1]+d[1]]]);
  P.walls.forEach(w=>{if(w.kind)return;['a','b'].forEach(k=>{const m=moves.find(([o])=>same(w[k],o));if(m)w[k]=m[1].slice();});});}
// rette vegger: gi aksen veggen står vinkelrett på (0 = x, 1 = z), ellers -1
function wallAxis(a,b){return Math.abs(a[0]-b[0])<0.01?0:Math.abs(a[1]-b[1])<0.01?1:-1;}
// gulvkanter som ligger langs en vegg (midt i veggen eller på innsiden av den) følger når veggen flyttes
function floorEdgesNear(lines){const hit=new Set(),out=[];
  lines.forEach(([a,b,t])=>{const ax=wallAxis(a,b);if(ax<0)return;const c=a[ax],o=1-ax,lo=Math.min(a[o],b[o]),hi=Math.max(a[o],b[o]),tol=(t||T_WALL)/2+0.03;
    P.floors.forEach(f=>{const keys=ax===0?['x0','x1']:['z0','z1'],olo=ax===0?f.z0:f.x0,ohi=ax===0?f.z1:f.x1;
      if(Math.min(ohi,hi)-Math.max(olo,lo)<0.02)return;
      keys.forEach(k=>{if(Math.abs(f[k]-c)<=tol){const id=f.id+k;if(!hit.has(id)){hit.add(id);out.push([f,k,ax]);}}});});});
  return out;}
function shiftFloorEdges(edges,d){edges.forEach(([f,k,ax])=>{f[k]+=d[ax];});P.floors.forEach(f=>{if(f.x0>f.x1)[f.x0,f.x1]=[f.x1,f.x0];if(f.z0>f.z1)[f.z0,f.z1]=[f.z1,f.z0];});}
function wallItemsNear(lines){const out=[],bx=new THREE.Box3();
  items.forEach(g=>{if(g.userData.locked||!isWallItem(g.userData.type,g.userData.opts))return;contentBox(g,bx);
    const rx=[bx.min.x,bx.max.x],rz=[-bx.max.z,-bx.min.z];
    if(lines.some(([a,b,t])=>{const ax=wallAxis(a,b);if(ax<0)return false;const c=a[ax],h=(t||T_WALL)/2,o=1-ax,lo=Math.min(a[o],b[o]),hi=Math.max(a[o],b[o]);
      const ra=ax===0?rx:rz,ro=ax===0?rz:rx,gap=Math.max(ra[0]-(c+h),(c-h)-ra[1],0);return gap<=0.15&&Math.min(ro[1],hi)-Math.max(ro[0],lo)>0.05;}))out.push(g);});
  return out;}
// endre bredde (høyre kant) eller dybde (øvre kant) på et gulv; veggene på kanten følger med
function resizeFloor(f,axis,delta){shiftFloorEdge(f,axis==='x'?'x1':'z1',delta);}
// flytt én kant av et gulv (x0, x1, z0 eller z1); veggene på kanten flyttes med, og veggene på tvers strekkes
function shiftFloorEdge(f,key,delta){if(Math.abs(delta)<0.001)return;
  const ax=key[0]==='z'?1:0,E=f[key],o=1-ax,lo=ax?f.x0:f.z0,hi=ax?f.x1:f.z1,lines=[];
  P.walls.forEach(w=>{if(w.kind||wallAxis(w.a,w.b)!==ax)return;const tol=(w.t||T_WALL)/2+0.03;if(Math.abs(w.a[ax]-E)>tol)return;
    const wl=Math.min(w.a[o],w.b[o]),wh=Math.max(w.a[o],w.b[o]);if(Math.min(wh,hi)-Math.max(wl,lo)>0.02)lines.push([w.a.slice(),w.b.slice(),w.t]);});
  const d=ax?[0,delta]:[delta,0];
  if(lines.length){const edges=floorEdgesNear(lines),its=wallItemsNear(lines);movePointsOnly(lines.flatMap(l=>[l[0],l[1]]),d);shiftFloorEdges(edges,d);its.forEach(g=>{g.position.x+=d[0];g.position.z+=d[1];});
    if(!edges.some(([ff,k])=>ff===f&&k===key))f[key]+=delta;}
  else f[key]+=delta;
}
// veggene som står langs kantene til et gulv (rette vegger på kanten, som overlapper gulvet)
function roomWalls(f){const out=[];
  P.walls.forEach(w=>{if(w.kind)return;const ax=wallAxis(w.a,w.b);if(ax<0)return;const tol=(w.t||T_WALL)/2+0.03,o=1-ax,c=w.a[ax];
    const keys=ax===0?['x0','x1']:['z0','z1'],lo=ax===0?f.z0:f.x0,hi=ax===0?f.z1:f.x1,wl=Math.min(w.a[o],w.b[o]),wh=Math.max(w.a[o],w.b[o]);
    if(keys.some(k=>Math.abs(f[k]-c)<=tol)&&Math.min(wh,hi)-Math.max(wl,lo)>0.02)out.push(w);});
  return out;}
// flytt et helt rom: gulvet og veggene rundt (med dører og vinduer); vegger fra andre rom som møter hjørnene, strekkes
function moveRoom(f,d){movePointsOnly(roomWalls(f).flatMap(w=>[w.a,w.b]),d);f.x0+=d[0];f.x1+=d[0];f.z0+=d[1];f.z1+=d[1];}
function addWall(a,b){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.1)return null;
  for(const w of P.walls){if(w.kind)continue;const wl=wallLen(w);if(wl<0.01)continue;const ux=(w.b[0]-w.a[0])/wl,uz=(w.b[1]-w.a[1])/wl;
    const off=p=>Math.abs((p[0]-w.a[0])*uz-(p[1]-w.a[1])*ux),proj=p=>(p[0]-w.a[0])*ux+(p[1]-w.a[1])*uz;
    if(off(a)<0.02&&off(b)<0.02){const ta=proj(a),tb=proj(b),lo=Math.min(ta,tb),hi=Math.max(ta,tb);
      if(Math.min(hi,wl)-Math.max(lo,0)>0.02){ // overlapper: slå sammen til én vegg
        const n0=Math.min(0,lo),n1=Math.max(wl,hi),a0=w.a.slice();w.a=[a0[0]+ux*n0,a0[1]+uz*n0];w.b=[a0[0]+ux*n1,a0[1]+uz*n1];(w.open||[]).forEach(o=>o.pos-=n0);return w;}}}
  const hh=(P.walls.find(v=>!v.kind)||{}).h||H; // nye vegger får samme høyde som rommet ellers
  const w={id:nid(),a:[a[0],a[1]],b:[b[0],b[1]],t:T_WALL,h:hh,open:[]};P.walls.push(w);return w;
}

export { findWall, findFloor, findOpen, moveEndpoint, moveFloorEdges, resizeWall, uniqPts, movePoints, movePointsOnly, wallAxis, floorEdgesNear, shiftFloorEdges, wallItemsNear, resizeFloor, shiftFloorEdge, roomWalls, moveRoom, addWall };
