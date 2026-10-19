import { t as tr } from './i18n.js';
import { TYPES } from './catalog.js';
import { FLOORMATS } from './materials.js';
import { R0, kitchenItems, templateProject } from './project.js';
import { toast } from './toast.js';

const KEY='stua-prosjekter-v1';
let projects=[];
function readProjects(){try{const a=JSON.parse(localStorage.getItem(KEY)||'null');return Array.isArray(a)?a:null;}catch(_){return null;}}
function writeProjects(){try{localStorage.setItem(KEY,JSON.stringify(projects));}catch(_){toast(tr('toast.saveFailed'));}}
function setProjects(p){projects=p;}
function migrateOld(){
  let R=Object.assign({},R0);try{const sv=JSON.parse(localStorage.getItem('stua-rom-v1')||'null');if(sv&&sv.D)Object.assign(R,sv);}catch(_){}
  const p=templateProject(R,tr('proj.migrated'));
  try{const old=JSON.parse(localStorage.getItem('stua-mobler-v1')||'null');
    if(Array.isArray(old)){p.items=old.filter(s=>TYPES[s.t]).concat(kitchenItems(R));if(!old.some(s=>/^tv/.test(s.t)))p.items.push({t:'tv55'});}}catch(_){}
  try{const c=JSON.parse(localStorage.getItem('stua-farger-v1')||'null');
    if(c){p.colors.wall=c.wall||p.colors.wall;p.colors.front=c.front||p.colors.front;Object.entries(c.walls||{}).forEach(([id,hex])=>{const w=p.walls.find(x=>x.id===id);if(w)w.color=hex;});
      if(c.floor&&FLOORMATS[c.floor])p.floors.forEach(f=>{if(f.mat!=='betong')f.mat=c.floor;});}}catch(_){}
  return p;
}
const toB64=s=>btoa(unescape(encodeURIComponent(s))),fromB64=s=>decodeURIComponent(escape(atob(s)));

export { KEY, projects, readProjects, writeProjects, setProjects, migrateOld, toB64, fromB64 };
