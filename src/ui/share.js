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
  const ok=()=>codeMsg.textContent='Kopiert. Lim den inn i en melding sammen med fila eller lenken.';
  const fail=()=>codeMsg.textContent='Kopier markert tekst selv med Ctrl+C (eller hold inne på mobil).';
  try{navigator.clipboard.writeText(codeText.value).then(ok,fail);}catch(_){fail();}};
document.getElementById('importBtn').onclick=()=>{const err=document.getElementById('importErr');err.textContent='';
  try{const raw=document.getElementById('importCode').value.trim().replace(/\s+/g,'');if(!raw.startsWith('STUA1:'))throw 0;
    const d=JSON.parse(fromB64(raw.slice(6)));if(!Array.isArray(d.walls)||!Array.isArray(d.floors))throw 0;
    const p={id:nid(),name:(d.name||'Delt prosjekt').slice(0,40),updated:Date.now(),walls:d.walls,floors:d.floors,colors:Object.assign({wall:'#f2f0eb',front:'#f4f4f2'},d.colors||{}),items:Array.isArray(d.items)?d.items:[]};
    projects.unshift(p);writeProjects();document.getElementById('importCode').value='';openProject(p);}
  catch(_){err.textContent='Koden ser ikke riktig ut. Den skal starte med STUA1: – sjekk at du fikk med hele.';}};

export { projectCode, codeBox, codeText, codeMsg, showCode };
