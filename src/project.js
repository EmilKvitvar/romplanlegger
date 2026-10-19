import { nid } from './util.js';
import { t as tr } from './i18n.js';

/* ================= prosjektmodell ================= */
const T_WALL=0.15;
const OPEN_TYPES={door:{w:0.9,h:2.1,sill:0},open:{w:0.9,h:2.1,sill:0},window:{w:1.2,h:1.2,sill:0.9},bigwin:{w:2.0,h:1.75,sill:0.45},glassdoor:{w:0.9,h:2.2,sill:0}};
// name: «Dør», what: slik den skrives inne i en setning («dør» / «a door»)
Object.entries(OPEN_TYPES).forEach(([k,o])=>{o.name=tr('open.'+k);o.what=tr('open.'+k+'.what');});
const WALLNAMES=Object.fromEntries(['tv','balkong','sovV','sovH','kjokken','nedre'].map(k=>[k,tr('wall.'+k)]));
const R0={D:5.10,WL:3.76,WT:6.16,DK:3.37};
let P=null; // åpent prosjekt
export function setP(p){P=p;}
function kitchenItems(R){
  const {WL,WT,DK}=R,out=[],xr=WT-0.3;
  // langs kjøkkenveggen: benk, benk, koketopp, fyll, kjøleskap og høyskap mot soveromsveggen
  const tallN=DK>=2.95?2:(DK>=2.36?1:0),tS=DK-0.585*tallN;
  let z=0;[['kb60',0.6],['kb60',0.6],['kstove',0.6]].forEach(([t,w])=>{if(z+w<=tS+0.001){out.push({t,x:xr,z:z+w/2,r:0});z+=w;}});
  while(tS-z>=0.38){const w=tS-z>=0.6?0.6:0.4;out.push({t:w===0.6?'kb60':'kb40',x:xr,z:z+w/2,r:0});z+=w;}
  if(tallN>=1)out.push({t:'kfridge',x:xr,z:tS+0.2925,r:0});
  if(tallN>=2)out.push({t:'ktall',x:xr,z:tS+0.8775,r:0});
  out.push({t:'kupper',x:WT-0.175,z:0.3,r:0},{t:'kupper',x:WT-0.175,z:0.9,r:0});
  if(tS>=1.8)out.push({t:'khood',x:WT-0.23,z:1.5,r:0});
  // langs nedre vegg: benker og vask til høyre
  const bs=WL-0.04,be=WT-0.6;let x=bs;
  if(be-bs>=0.8){
    const sinkX=be-0.4;let room=sinkX-0.4-x;
    while(room>=0.38){const w=room>=0.6?0.6:0.4;out.push({t:w===0.6?'kb60':'kb40',x:x+w/2,z:0.3,r:Math.PI/2});x+=w;room-=w;}
    out.push({t:'ksink',x:sinkX,z:0.3,r:Math.PI/2});
    for(let ux=bs;ux+0.6<=be+0.001;ux+=0.6)out.push({t:'kupper',x:ux+0.3,z:0.175,r:Math.PI/2});
  }
  return out;
}
function templateProject(R,name){
  const {D,WL,WT,DK}=R,h=T_WALL/2,d0=WL-0.91,d1=WL-0.07;
  const W=(id,a,b,open=[],extra={})=>Object.assign({id,a,b,t:T_WALL,h:2.5,open},extra);
  const op=(type,pos,w,hh,sill)=>({id:nid(),type,pos,w,h:hh,sill});
  const walls=[
    W('tv',[-h,-h],[-h,D+h]),
    W('balkong',[-h,D+h],[WL+h,D+h],[op('bigwin',0.42+h,Math.max(0.6,WL-1.81),1.75,0.45),op('glassdoor',WL-1.24+h,0.82,2.15,0)]),
    W('sovV',[WL+h,DK+h],[WL+h,D+h]),
    W('sovH',[WL+h,DK+h],[WT+h,DK+h],WT-WL>=1.6?[op('door',0.455,0.81,2.08,0)]:[]),
    W('kjokken',[WT+h,-h],[WT+h,DK+h]),
    W('nedre',[-h,-h],[WT+h,-h],[op('open',d0+h,0.84,2.1,0)]),
    W('entreV',[d0-h,-h],[d0-h,-1.675]),W('entreH',[d1+h,-h],[d1+h,-1.675]),W('entreB',[d0-h,-1.675],[d1+h,-1.675]),
    W('rekkverk',[-h,D+2.05],[WL+h,D+2.05],[],{kind:'rail',t:0.04,h:1.0}),
  ];
  const floors=[{id:nid(),x0:0,z0:0,x1:WL,z1:D,mat:'lys'},{id:nid(),x0:WL,z0:0,x1:WT,z1:DK,mat:'lys'},{id:nid(),x0:d0,z0:-1.6,x1:d1,z1:0,mat:'lys'},{id:nid(),x0:-0.15,z0:D+0.15,x1:WL+0.15,z1:D+2.05,mat:'betong'}];
  const items=['chaise','tv55','coffee','dining','plant','rug'].map(t=>({t})).concat(kitchenItems(R));
  return {id:nid(),name:name||tr('proj.template'),updated:Date.now(),walls,floors,items,colors:{wall:'#f2f0eb',front:'#f4f4f2'}};
}
// eksempelrom til «Try a furnished room» og bildet på forsiden: 5,0 × 4,2 m stue, TV på høyre vegg, vindu bak
function sampleProject(name){
  const X=5.0,Z=4.2,h=T_WALL/2;
  const W=(a,b,open=[])=>({id:nid(),a,b,t:T_WALL,h:2.5,open});
  const walls=[
    W([-h,-h],[X+h,-h]),
    W([X+h,-h],[X+h,Z+h]),
    W([X+h,Z+h],[-h,Z+h],[{id:nid(),type:'bigwin',pos:0.55,w:1.8,h:1.75,sill:0.45}]),
    W([-h,Z+h],[-h,-h]),
  ];
  const floors=[{id:nid(),x0:0,z0:0,x1:X,z1:Z,mat:'eik'}];
  const PI=Math.PI;
  const items=[
    {t:'cornerm',o:{c:'krem',l:'lyseik',f:true},x:1.5,z:2.0,r:PI},
    {t:'tv55',x:X-0.03,z:2.1,r:PI},
    {t:'tvbench',x:X-0.22,z:2.1,r:PI},
    {t:'custom',o:{k:'rug',n:tr('custom.rug'),w:260,d:190,h:1},x:3.0,z:2.1,r:0},
    {t:'coffee',x:3.05,z:2.0,r:0},
    {t:'custom',o:{k:'armchair',n:tr('custom.armchair'),w:85,d:85,h:85,c:'oliven',l:'roykt'},x:4.0,z:0.7,r:PI*0.3}, // fronten (−x ved r=0) snudd mot salongbordet
    {t:'plant',x:4.6,z:3.8,r:0},
    {t:'lamp',x:0.35,z:3.85,r:0},
    {t:'shelf',x:1.6,z:Z-0.16,r:PI},
  ];
  return {id:nid(),name:name||tr('proj.sample'),updated:Date.now(),walls,floors,items,colors:{wall:'#ece3d4',front:'#f4f4f2'}};
}
function blankProject(name){return {id:nid(),name:name||tr('proj.blank'),updated:Date.now(),walls:[],floors:[],items:[],colors:{wall:'#f2f0eb',front:'#f4f4f2'}};}

export { T_WALL, OPEN_TYPES, WALLNAMES, R0, P, kitchenItems, templateProject, sampleProject, blankProject };
