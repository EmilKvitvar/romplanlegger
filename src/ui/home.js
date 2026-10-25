import { locale, num, t as tr, tn } from '../i18n.js';
import { TYPES } from '../catalog.js';
import { floorArea, floorPts } from '../floorshape.js';
import { FLOORMATS } from '../materials.js';
import { blankProject, sampleProject } from '../project.js';
import { SHOWCASE, showcaseProject } from '../showcase.js';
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
// uten bilde (rommet er ikke åpnet i denne versjonen ennå): en liten plantegning med gulvene fylt og veggene som streker
function miniPlan(p){
  const walls=(p.walls||[]).filter(w=>!w.kind),polys=(p.floors||[]).map(floorPts);if(!walls.length&&!polys.length)return '';
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const pt=([x,z])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);};
  walls.forEach(w=>{pt(w.a);pt(w.b);});polys.forEach(ps=>ps.forEach(pt));
  const pad=0.5,W=x1-x0+2*pad,H=z1-z0+2*pad,s=100/Math.max(W,H),X=x=>((x-x0+pad)*s).toFixed(1),Z=z=>((z-z0+pad)*s).toFixed(1);
  const fl=polys.map(ps=>`<polygon points="${ps.map(q=>X(q[0])+','+Z(q[1])).join(' ')}"/>`).join('');
  const wl=walls.map(w=>`<line x1="${X(w.a[0])}" y1="${Z(w.a[1])}" x2="${X(w.b[0])}" y2="${Z(w.b[1])}"/>`).join('');
  return `<svg class="plan" viewBox="0 0 ${(W*s).toFixed(1)} ${(H*s).toFixed(1)}" aria-hidden="true"><g fill="currentColor" opacity=".16">${fl}</g><g stroke="currentColor" stroke-width="${(0.16*s).toFixed(2)}" stroke-linecap="square" opacity=".75">${wl}</g></svg>`;
}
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
  if(p.thumb){const img=document.createElement('img');img.src=p.thumb;img.alt='';thumb.appendChild(img);}else thumb.innerHTML=miniPlan(p)||PLACEHOLDER;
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
// «Get inspired»: ferdige eksempelrom (showcase.js) som åpnes som en kopi i «Your rooms»; bildene ligger i public/showcase
const inspireEl=document.getElementById('inspireList');
SHOWCASE.forEach(id=>{
  const b=document.createElement('button');b.type='button';b.className='inspire-card';
  b.innerHTML='<span class="pic"><img alt="" loading="lazy" decoding="async" width="800" height="500"></span><b></b><small></small>';
  b.querySelector('img').src=(import.meta.env.BASE_URL||'/')+'showcase/'+id+'.webp';
  b.querySelector('b').textContent=tr('show.'+id);b.querySelector('small').textContent=tr('show.'+id+'.desc');
  b.setAttribute('aria-label',tr('home.openRoom',{name:tr('show.'+id)}));
  b.onclick=()=>addProject(showcaseProject(id));inspireEl.appendChild(b);
});
document.getElementById('newBlank').onclick=()=>addProject(blankProject());
document.getElementById('newSample').onclick=()=>addProject(sampleProject());
document.getElementById('heroSofa').onclick=()=>addProject(sampleProject(),'sofa');

export { fmtDate, projMeta, renderHome };
