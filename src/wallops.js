import * as THREE from 'three';
import { isWallItem } from './catalog.js';
import { items } from './items.js';
import { moveFloor, onFloorEdge, setFloorPts } from './floorshape.js';
import { contentBox } from './meshes.js';
import { P, T_WALL } from './project.js';
import { H, nid, same, wallLen } from './util.js';

const findWall=id=>P.walls.find(w=>w.id===id),findFloor=id=>P.floors.find(f=>f.id===id);
function findOpen(id){for(const w of P.walls)for(const o of (w.open||[]))if(o.id===id)return{w,o};return null;}
function moveEndpoint(oldP,newP){P.walls.forEach(w=>{if(w.kind)return;['a','b'].forEach(k=>{if(same(w[k],oldP))w[k]=[newP[0],newP[1]];});});moveFloorEdges(oldP,newP);}
// gulv som har en kant i det gamle hjørnet, følger med
function moveFloorEdges(o,n){const e=0.01;movePolyVerts(o,n);P.floors.forEach(f=>{if(f.pts)return;const F=Object.assign({},f);
  if(o[1]>=F.z0-e&&o[1]<=F.z1+e){if(Math.abs(F.x0-o[0])<e)f.x0=n[0];if(Math.abs(F.x1-o[0])<e)f.x1=n[0];}
  if(o[0]>=F.x0-e&&o[0]<=F.x1+e){if(Math.abs(F.z0-o[1])<e)f.z0=n[1];if(Math.abs(F.z1-o[1])<e)f.z1=n[1];}
  if(f.x0>f.x1)[f.x0,f.x1]=[f.x1,f.x0];if(f.z0>f.z1)[f.z0,f.z1]=[f.z1,f.z0];});}
// skrå gulv (med hjørner): hjørnet som ligger i det gamle punktet, flyttes
function movePolyVerts(o,n){P.floors.forEach(f=>{if(!f.pts||!f.pts.some(q=>same(q,o,0.01)))return;setFloorPts(f,f.pts.map(q=>same(q,o,0.01)?[n[0],n[1]]:q));});}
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
  P.walls.forEach(w=>{if(w.kind)return;['a','b'].forEach(k=>{const m=moves.find(([o])=>same(w[k],o));if(m)w[k]=m[1].slice();});});
  moves.forEach(([o,n])=>movePolyVerts(o,n));} // skrå gulv følger hjørnene; rette gulv flyttes kant for kant (shiftFloorEdges)
// rette vegger: gi aksen veggen står vinkelrett på (0 = x, 1 = z), ellers -1
function wallAxis(a,b){return Math.abs(a[0]-b[0])<0.01?0:Math.abs(a[1]-b[1])<0.01?1:-1;}
// gulvkanter som ligger langs en vegg (midt i veggen eller på innsiden av den) følger når veggen flyttes
function floorEdgesNear(lines){const hit=new Set(),out=[];
  lines.forEach(([a,b,t])=>{const ax=wallAxis(a,b);if(ax<0)return;const c=a[ax],o=1-ax,lo=Math.min(a[o],b[o]),hi=Math.max(a[o],b[o]),tol=(t||T_WALL)/2+0.03;
    P.floors.forEach(f=>{if(f.pts)return;const keys=ax===0?['x0','x1']:['z0','z1'],olo=ax===0?f.z0:f.x0,ohi=ax===0?f.z1:f.x1;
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
  if(f.pts){ // skrått gulv: veggene (i alle retninger) som ligger langs kantene
    P.walls.forEach(w=>{if(w.kind)return;const tol=(w.t||T_WALL)/2+0.03,m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];
      if([w.a,w.b,m].every(p=>onFloorEdge(f,p[0],p[1],tol)))out.push(w);});
    return out;}
  P.walls.forEach(w=>{if(w.kind)return;const ax=wallAxis(w.a,w.b);if(ax<0)return;const tol=(w.t||T_WALL)/2+0.03,o=1-ax,c=w.a[ax];
    const keys=ax===0?['x0','x1']:['z0','z1'],lo=ax===0?f.z0:f.x0,hi=ax===0?f.z1:f.x1,wl=Math.min(w.a[o],w.b[o]),wh=Math.max(w.a[o],w.b[o]);
    if(keys.some(k=>Math.abs(f[k]-c)<=tol)&&Math.min(wh,hi)-Math.max(wl,lo)>0.02)out.push(w);});
  return out;}
// før et rom flyttes eller endres: vegger det deler med et annet rom får en egen kopi (bare langs dette rommets kant),
// så naborommet beholder sin vegg. Gir id-ene til rommets egne vegger. Når draget er ferdig, slår mergeOverlaps dem sammen igjen.
function detachRoom(f){const own=[];
  if(f.pts){roomWalls(f).forEach(w=>{const tol=(w.t||T_WALL)/2+0.03,m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];
    if(!P.floors.some(g=>g!==f&&onFloorEdge(g,m[0],m[1],tol))){own.push(w.id);return;}
    // delt vegg: kopien går bare langs kanten av dette gulvet
    const L=wallLen(w)||1,ux=(w.b[0]-w.a[0])/L,uz=(w.b[1]-w.a[1])/L,off=p=>Math.abs((p[0]-w.a[0])*uz-(p[1]-w.a[1])*ux),at=p=>(p[0]-w.a[0])*ux+(p[1]-w.a[1])*uz;
    let best=null;f.pts.forEach((p,i)=>{const q=f.pts[(i+1)%f.pts.length];if(off(p)>tol||off(q)>tol)return;
      const t0=Math.max(0,Math.min(at(p),at(q))),t1=Math.min(L,Math.max(at(p),at(q)));if(t1-t0>0.05&&(!best||t1-t0>best[1]-best[0]))best=[t0,t1];});
    if(!best)return;
    const c=Object.assign({},w,{id:nid(),a:[w.a[0]+ux*best[0],w.a[1]+uz*best[0]],b:[w.a[0]+ux*best[1],w.a[1]+uz*best[1]],open:[]});P.walls.push(c);own.push(c.id);});
    return new Set(own);}
  roomWalls(f).forEach(w=>{const l=lineOf(w),tol=(w.t||T_WALL)/2+0.03,keys=l.ax===0?['x0','x1']:['z0','z1'],flo=l.ax===0?f.z0:f.x0,fhi=l.ax===0?f.z1:f.x1;
    const shared=P.floors.some(g=>g!==f&&keys.some(k=>Math.abs(g[k]-l.c)<=tol)&&Math.min(l.hi,l.ax===0?g.z1:g.x1)-Math.max(l.lo,l.ax===0?g.z0:g.x0)>0.05);
    if(!shared){own.push(w.id);return;}
    const lo=Math.max(l.lo,flo),hi=Math.min(l.hi,fhi);if(hi-lo<0.05)return;
    const o=1-l.ax,a=[0,0],b=[0,0];a[l.ax]=b[l.ax]=l.c;a[o]=lo;b[o]=hi;
    const c=Object.assign({},w,{id:nid(),a,b,open:[]});P.walls.push(c);own.push(c.id);});
  return new Set(own);}
// flytt et helt rom som en egen boks: gulvet og veggene i ids (med dører og vinduer)
function moveRoom(f,d,ids){P.walls.forEach(w=>{if(!ids.has(w.id))return;w.a=[w.a[0]+d[0],w.a[1]+d[1]];w.b=[w.b[0]+d[0],w.b[1]+d[1]];});
  moveFloor(f,d[0],d[1]);}
// flytt én kant av et rom (bare veggene i ids): veggene på kanten flyttes, rommets vegger på tvers strekkes, og ting på veggen følger
function edgeShift(f,key,delta,ids){if(Math.abs(delta)<0.001)return;
  const ax=key[0]==='z'?1:0,E=f[key],d=ax?[0,delta]:[delta,0],lines=[];
  P.walls.forEach(w=>{if(!ids.has(w.id))return;const tol=(w.t||T_WALL)/2+0.03,wa=wallAxis(w.a,w.b);
    if(wa===ax&&Math.abs(w.a[ax]-E)<=tol)lines.push(w);
    else if(wa===1-ax)['a','b'].forEach(k=>{if(Math.abs(w[k][ax]-E)<=tol){const p=w[k].slice();p[ax]+=delta;w[k]=p;}});});
  const its=wallItemsNear(lines.map(w=>[w.a.slice(),w.b.slice(),w.t]));
  lines.forEach(w=>{w.a=[w.a[0]+d[0],w.a[1]+d[1]];w.b=[w.b[0]+d[0],w.b[1]+d[1]];});its.forEach(g=>{g.position.x+=d[0];g.position.z+=d[1];});
  f[key]+=delta;if(f.x0>f.x1)[f.x0,f.x1]=[f.x1,f.x0];if(f.z0>f.z1)[f.z0,f.z1]=[f.z1,f.z0];}
/* ---------- vegger oppå hverandre: når to rom møtes ---------- */
// rette vegger som linjer: akse (0 = står på x, 1 = på z), koordinat c, og strekningen lo..hi langs den andre aksen
const lineOf=w=>{const ax=wallAxis(w.a,w.b);if(ax<0)return null;const o=1-ax;return{w,ax,c:w.a[ax],lo:Math.min(w.a[o],w.b[o]),hi:Math.max(w.a[o],w.b[o])};};
// magnet: forskyvningen d (for veggene i ids) justeres så en vegg legger seg nøyaktig oppå en vegg i et annet rom
// som går samme vei, når den er nærmere enn lim. Gir den nye d og hvilke akser som smatt.
function wallMagnet(ids,d,lim=0.25){
  const mine=[],other=[];P.walls.forEach(w=>{if(w.kind)return;const l=lineOf(w);if(l)(ids.has(w.id)?mine:other).push(l);});
  const out=d.slice(),hit=[false,false];
  [0,1].forEach(ax=>{const o=1-ax;let best=null;
    mine.forEach(m=>{if(m.ax!==ax)return;const c=m.c+d[ax],lo=m.lo+d[o],hi=m.hi+d[o];
      other.forEach(q=>{if(q.ax!==ax||Math.min(hi,q.hi)-Math.max(lo,q.lo)<0.05)return;const g=q.c-c;if(Math.abs(g)<lim&&(best===null||Math.abs(g)<Math.abs(best)))best=g;});});
    if(best!==null){out[ax]+=best;hit[ax]=true;}});
  return {d:out,hit};}
// slå sammen vegger som ligger oppå hverandre: veggen som kan kortes (i trim, ellers den korteste) mister biten som
// overlapper, og dører/vinduer i den biten flyttes over til veggen som blir stående (hvis det er plass). Gir antall endringer.
function mergeOverlaps(trim=new Set()){let changes=0;
  for(let guard=0;guard<40;guard++){let done=true;
    const ls=P.walls.filter(w=>!w.kind).map(lineOf).filter(Boolean);
    outer:for(let i=0;i<ls.length;i++)for(let j=i+1;j<ls.length;j++){const A=ls[i],B=ls[j];
      if(A.ax!==B.ax||Math.abs(A.c-B.c)>0.03)continue;const lo=Math.max(A.lo,B.lo),hi=Math.min(A.hi,B.hi);if(hi-lo<0.05)continue;
      // K blir stående, T kortes
      let K=A,T=B;if(trim.has(A.w.id)&&!trim.has(B.w.id)){K=B;T=A;}else if(trim.has(A.w.id)===trim.has(B.w.id)&&A.hi-A.lo<B.hi-B.lo){K=B;T=A;}
      cutWall(T,K,lo,hi);changes++;done=false;break outer;}
    if(done)break;}
  return changes;}
function cutWall(T,K,lo,hi){const w=T.w,ax=T.ax,o=1-ax,s=Math.sign(w.b[o]-w.a[o])||1,start=w.a[o];
  // åpninger som strekninger langs aksen
  const abs=op=>s>0?[start+op.pos,start+op.pos+op.w]:[start-op.pos-op.w,start-op.pos];
  const ks=Math.sign(K.w.b[o]-K.w.a[o])||1,kstart=K.w.a[o],toK=(a0,a1)=>ks>0?a0-kstart:kstart-a1;
  const keep=[],move=[];(w.open||[]).forEach(op=>{const [a0,a1]=abs(op);(a0>=lo-0.01&&a1<=hi+0.01?move:keep).push([op,a0,a1]);});
  move.forEach(([op,a0,a1])=>{const kl=K.w.open||(K.w.open=[]);const busy=kl.some(q=>{const ka=ks>0?[kstart+q.pos,kstart+q.pos+q.w]:[kstart-q.pos-q.w,kstart-q.pos];return Math.min(a1,ka[1])-Math.max(a0,ka[0])>0.01;});
    if(!busy)kl.push(Object.assign({},op,{pos:toK(a0,a1)}));});
  const pieces=[[T.lo,lo],[hi,T.hi]].filter(([p0,p1])=>p1-p0>0.05);
  const make=([p0,p1],first)=>{const a=[0,0],b=[0,0];a[ax]=b[ax]=T.c;if(s>0){a[o]=p0;b[o]=p1;}else{a[o]=p1;b[o]=p0;}
    const nw=Object.assign({},w,{id:first?w.id:nid(),a,b});const st=a[o];
    nw.open=keep.filter(([,a0,a1])=>a0>=p0-0.01&&a1<=p1+0.01).map(([op,a0,a1])=>Object.assign({},op,{pos:s>0?a0-st:st-a1}));return nw;};
  const idx=P.walls.indexOf(w);P.walls.splice(idx,1,...pieces.map((pc,i)=>make(pc,i===0)));}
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

export { findWall, findFloor, findOpen, moveEndpoint, moveFloorEdges, resizeWall, uniqPts, movePoints, movePointsOnly, wallAxis, floorEdgesNear, shiftFloorEdges, wallItemsNear, resizeFloor, shiftFloorEdge, roomWalls, detachRoom, moveRoom, edgeShift, wallMagnet, mergeOverlaps, addWall };
