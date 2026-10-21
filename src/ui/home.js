import { locale, num, t as tr, tn } from '../i18n.js';
import { TYPES } from '../catalog.js';
import { floorArea } from '../floorshape.js';
import { FLOORMATS } from '../materials.js';
import { blankProject, sampleProject } from '../project.js';
import { openProject } from '../session.js';
import { projects, setProjects, writeProjects } from '../storage.js';
import { showCode } from './share.js';
import { nid } from '../util.js';

/* --- forside: hero og «Your rooms» --- */
const fmtDate=t=>new Date(t).toLocaleString(locale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function projMeta(p){let a=0;(p.floors||[]).forEach(f=>{if(!(FLOORMATS[f.mat]||{}).outdoor)a+=floorArea(f);});
  const n=(p.items||[]).filter(s=>TYPES[s.t]&&TYPES[s.t].group!=='kitchen').length;
  return (a?num(a)+' m² · ':'')+tn('count.items',n);}
const PLACEHOLDER='<svg viewBox="0 0 44 44" width="56" height="56" aria-hidden="true"><path d="M6 22 L22 8 L38 22 V36 a4 4 0 0 1 -4 4 H10 a4 4 0 0 1 -4 -4 Z" fill="currentColor" opacity=".35"/></svg>';
const listEl=document.getElementById('projList');
let openMenu=null;
function closeMenu(){if(openMenu){openMenu.hidden=true;openMenu.previousElementSibling.setAttribute('aria-expanded','false');openMenu=null;}}
document.addEventListener('click',e=>{if(openMenu&&!openMenu.parentElement.contains(e.target))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});

function addProject(p,viewId){projects.unshift(p);writeProjects();openProject(p,viewId);}
function roomCard(p){
  const card=document.createElement('article');card.className='room-card';
  card.innerHTML=`<button type="button" class="thumb"></button>
    <div class="info"><h3></h3><p class="meta"></p><button type="button" class="go">${tr('home.continue')}</button></div>
    <button type="button" class="more" aria-haspopup="true" aria-expanded="false" aria-label="${tr('home.more')}">•••</button>
    <div class="menu" role="menu" hidden>
      <button type="button" role="menuitem" data-a="ren">${tr('home.rename')}</button>
      <button type="button" role="menuitem" data-a="dup">${tr('home.copy')}</button>
      <button type="button" role="menuitem" data-a="share">${tr('home.share')}</button>
      <button type="button" role="menuitem" data-a="del" class="danger">${tr('home.delete')}</button>
    </div>`;
  const thumb=card.querySelector('.thumb');thumb.setAttribute('aria-label',tr('home.openRoom',{name:p.name}));
  if(p.thumb){const img=document.createElement('img');img.src=p.thumb;img.alt='';thumb.appendChild(img);}else thumb.innerHTML=PLACEHOLDER;
  const h3=card.querySelector('h3');h3.textContent=p.name;
  const meta=card.querySelector('.meta');meta.textContent=projMeta(p);meta.title=tr('home.changed',{date:fmtDate(p.updated)});
  thumb.onclick=card.querySelector('.go').onclick=()=>openProject(p);
  const more=card.querySelector('.more'),menu=card.querySelector('.menu');
  more.onclick=()=>{const was=!menu.hidden;closeMenu();if(!was){menu.hidden=false;more.setAttribute('aria-expanded','true');openMenu=menu;menu.querySelector('button').focus();}};
  menu.querySelector('[data-a=share]').onclick=()=>{closeMenu();showCode(p);};
  menu.querySelector('[data-a=dup]').onclick=()=>{const c=JSON.parse(JSON.stringify(p));c.id=nid();c.name=p.name+' ('+tr('home.copySuffix')+')';c.updated=Date.now();projects.unshift(c);writeProjects();renderHome();};
  const del=menu.querySelector('[data-a=del]');
  del.onclick=()=>{if(del.dataset.sure){setProjects(projects.filter(x=>x!==p));writeProjects();openMenu=null;renderHome();}else{del.dataset.sure='1';del.textContent=tr('home.deleteSure');}};
  menu.querySelector('[data-a=ren]').onclick=()=>{closeMenu();
    const inp=document.createElement('input');inp.className='panel-in';inp.type='text';inp.maxLength=40;inp.value=p.name;inp.setAttribute('aria-label',tr('home.newName'));
    h3.replaceWith(inp);inp.focus();inp.select();let done=false;
    const save=ok=>{if(done)return;done=true;const v=inp.value.trim();if(ok&&v){p.name=v.slice(0,40);writeProjects();}renderHome();};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')save(true);if(e.key==='Escape')save(false);});inp.addEventListener('blur',()=>save(true));};
  return card;
}
function renderHome(){
  projects.sort((a,b)=>b.updated-a.updated);
  openMenu=null;listEl.innerHTML='';
  projects.forEach(p=>listEl.appendChild(roomCard(p)));
  const add=document.createElement('button');add.type='button';add.className='room-new';
  add.innerHTML='<span class="plus" aria-hidden="true">+</span><b></b><small></small>';
  add.querySelector('b').textContent=tr(projects.length?'home.another':'home.first');add.querySelector('small').textContent=tr('home.fromScratch');
  add.onclick=()=>addProject(blankProject());
  listEl.appendChild(add);
}
document.getElementById('newBlank').onclick=()=>addProject(blankProject());
document.getElementById('newSample').onclick=()=>addProject(sampleProject());
document.getElementById('heroSofa').onclick=()=>addProject(sampleProject(),'sofa');

export { fmtDate, projMeta, renderHome };
