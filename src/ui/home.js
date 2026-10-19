import { locale, num, t as tr, tn } from '../i18n.js';
import { TYPES } from '../catalog.js';
import { FLOORMATS } from '../materials.js';
import { R0, blankProject, templateProject } from '../project.js';
import { openProject } from '../session.js';
import { projects, setProjects, writeProjects } from '../storage.js';
import { showCode } from './share.js';
import { nid } from '../util.js';

/* --- forside --- */
const fmtDate=t=>new Date(t).toLocaleString(locale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function projMeta(p){let a=0;(p.floors||[]).forEach(f=>{if(!(FLOORMATS[f.mat]||{}).outdoor)a+=(f.x1-f.x0)*(f.z1-f.z0);});
  const n=(p.items||[]).filter(s=>TYPES[s.t]&&TYPES[s.t].group!=='kitchen').length;
  return tr('home.changed',{date:fmtDate(p.updated)})+' · '+(a?num(a)+' m² · ':'')+tn('count.items',n);}
function renderHome(){
  projects.sort((a,b)=>b.updated-a.updated);
  const cont=document.getElementById('contSec');cont.hidden=!projects.length;
  if(projects.length){document.getElementById('contName').textContent=projects[0].name;document.getElementById('contMeta').textContent=projMeta(projects[0]);}
  const list=document.getElementById('projList');list.innerHTML='';
  if(!projects.length){list.innerHTML='<p class="empty"></p>';list.firstChild.textContent=tr('home.none');return;}
  projects.forEach(p=>{const row=document.createElement('div');row.className='proj';
    row.innerHTML=`<div><b></b><small></small></div><div class="acts"><button class="btn primary" data-a="open">${tr('home.open')}</button><button class="btn" data-a="ren">${tr('home.rename')}</button><button class="btn" data-a="dup">${tr('home.copy')}</button><button class="btn" data-a="share">${tr('home.share')}</button><button class="btn danger" data-a="del">${tr('home.delete')}</button></div>`;
    row.querySelector('b').textContent=p.name;row.querySelector('small').textContent=projMeta(p);
    row.querySelector('[data-a=open]').onclick=()=>openProject(p);
    row.querySelector('[data-a=share]').onclick=()=>showCode(p);
    row.querySelector('[data-a=dup]').onclick=()=>{const c=JSON.parse(JSON.stringify(p));c.id=nid();c.name=p.name+' ('+tr('home.copySuffix')+')';c.updated=Date.now();projects.unshift(c);writeProjects();renderHome();};
    const del=row.querySelector('[data-a=del]');del.onclick=()=>{if(del.dataset.sure){setProjects(projects.filter(x=>x!==p));writeProjects();renderHome();}else{del.dataset.sure='1';del.textContent=tr('home.deleteSure');setTimeout(()=>{if(del.isConnected){delete del.dataset.sure;del.textContent=tr('home.delete');}},3500);}};
    row.querySelector('[data-a=ren]').onclick=()=>{if(row.querySelector('.ren'))return;const r=document.createElement('div');r.className='ren';
      r.innerHTML=`<input class="panel-in" type="text" maxlength="40" aria-label="${tr('home.newName')}"><button class="btn primary">${tr('home.save')}</button>`;const inp=r.querySelector('input');inp.value=p.name;row.appendChild(r);inp.focus();inp.select();
      const save=()=>{const v=inp.value.trim();if(v){p.name=v.slice(0,40);writeProjects();}renderHome();};r.querySelector('button').onclick=save;inp.addEventListener('keydown',e=>{if(e.key==='Enter')save();if(e.key==='Escape')renderHome();});};
    list.appendChild(row);});
}
document.getElementById('contBtn').onclick=()=>{if(projects[0])openProject(projects[0]);};
const newNameEl=document.getElementById('newName');
document.getElementById('newTemplate').onclick=()=>{const p=templateProject(R0,newNameEl.value.trim()||tr('proj.template'));newNameEl.value='';projects.unshift(p);writeProjects();openProject(p);};
document.getElementById('newBlank').onclick=()=>{const p=blankProject(newNameEl.value.trim()||tr('proj.blank'));newNameEl.value='';projects.unshift(p);writeProjects();openProject(p);};

export { fmtDate, projMeta, renderHome, newNameEl };
