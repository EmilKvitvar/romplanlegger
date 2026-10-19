import { t as tr } from '../i18n.js';
import { persist } from '../history.js';
import { serItems } from '../items.js';
import { P } from '../project.js';
import { openProject } from '../session.js';
import { fromB64, projects, toB64, writeProjects } from '../storage.js';
import { nid } from '../util.js';

/* --- deling med kode --- */
function projectCode(p){const d={name:p.name,walls:p.walls,floors:p.floors,colors:p.colors,items:p===P?serItems():p.items};return 'STUA1:'+toB64(JSON.stringify(d));}
const codeBox=document.getElementById('codeBox'),codeText=document.getElementById('codeText'),codeMsg=document.getElementById('codeMsg');
function showCode(p){if(p===P)persist();codeText.value=projectCode(p);codeMsg.textContent='';codeBox.hidden=false;codeText.focus();codeText.select();}
document.getElementById('shareBtn').onclick=()=>showCode(P);
document.getElementById('codeClose').onclick=()=>{codeBox.hidden=true;};
codeBox.addEventListener('click',e=>{if(e.target===codeBox)codeBox.hidden=true;});
document.getElementById('codeCopy').onclick=()=>{codeText.focus();codeText.select();
  const ok=()=>codeMsg.textContent=tr('share.copied');
  const fail=()=>codeMsg.textContent=tr('share.copyFailed');
  try{navigator.clipboard.writeText(codeText.value).then(ok,fail);}catch(_){fail();}};
// «Open a shared room»: dialog der du limer inn koden
const importBox=document.getElementById('importBox');
document.getElementById('openShared').onclick=()=>{document.getElementById('importErr').textContent='';importBox.hidden=false;document.getElementById('importCode').focus();};
document.getElementById('importClose').onclick=()=>{importBox.hidden=true;};
importBox.addEventListener('click',e=>{if(e.target===importBox)importBox.hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){importBox.hidden=true;codeBox.hidden=true;}});
document.getElementById('importBtn').onclick=()=>{const err=document.getElementById('importErr');err.textContent='';
  try{const raw=document.getElementById('importCode').value.trim().replace(/\s+/g,'');if(!raw.startsWith('STUA1:'))throw 0;
    const d=JSON.parse(fromB64(raw.slice(6)));if(!Array.isArray(d.walls)||!Array.isArray(d.floors))throw 0;
    const p={id:nid(),name:(d.name||tr('proj.shared')).slice(0,40),updated:Date.now(),walls:d.walls,floors:d.floors,colors:Object.assign({wall:'#f2f0eb',front:'#f4f4f2'},d.colors||{}),items:Array.isArray(d.items)?d.items:[]};
    projects.unshift(p);writeProjects();document.getElementById('importCode').value='';importBox.hidden=true;openProject(p);}
  catch(_){err.textContent=tr('share.badCode');}};

export { projectCode, codeBox, codeText, codeMsg, showCode };
