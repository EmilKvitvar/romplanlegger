import { t as tr } from '../i18n.js';
import { TYPES } from '../catalog.js';
import { select, setMoveMode, showStage } from '../editor.js';
import { CUSTOM } from '../furniture.js';
import { commit } from '../history.js';
import { addItem } from '../items.js';
import { COLORS, LEGS } from '../materials.js';
import { changed } from '../readout.js';
import { makeSwatches } from './swatches.js';
import { thumbFor } from './thumbs.js';

/* ================= katalog: søk, kategorier og kort med bilde ================= */
let newColor='mork',newLeg='roykt';try{const c=localStorage.getItem('stua-farge-v1');if(c&&COLORS[c])newColor=c;const l=localStorage.getItem('stua-ben-v1');if(l&&LEGS[l])newLeg=l;}catch(_){}
const markNew=makeSwatches(document.getElementById('newSwatches'),COLORS,k=>{newColor=k;markNew(k);try{localStorage.setItem('stua-farge-v1',k);}catch(_){}});markNew(newColor);
const markNewLeg=makeSwatches(document.getElementById('newLegs'),LEGS,k=>{newLeg=k;markNewLeg(k);try{localStorage.setItem('stua-ben-v1',k);}catch(_){}},'leg');markNewLeg(newLeg);

const catList=document.getElementById('catList'),chipsEl=document.getElementById('catChips'),searchEl=document.getElementById('catSearch'),emptyEl=document.getElementById('catEmpty');
const groups=[];
Object.keys(TYPES).filter(t=>t!=='custom').forEach(t=>{const T=TYPES[t],key=T.group||'andre';
  let g=groups.find(x=>x.key===key);
  if(!g){const s=document.createElement('section');s.className='cat-grp';s.dataset.key=key;s.innerHTML='<h3></h3><div class="cat-items"></div>';
    s.querySelector('h3').textContent=tr('group.'+key);catList.appendChild(s);g={key,section:s,grid:s.querySelector('.cat-items')};groups.push(g);}
  const b=document.createElement('button');b.type='button';b.className='cat-item';b.id='cat-'+t;b.dataset.t=t;b.dataset.name=T.name.toLowerCase();
  b.innerHTML=`<span class="pic"></span><span class="txt"><b></b><small></small></span><span class="plus" aria-hidden="true">+</span>`;
  b.querySelector('b').textContent=T.name;b.querySelector('small').textContent=T.size;b.setAttribute('aria-label',tr('cat.add',{name:T.name}));
  b.onclick=()=>{const g=addItem(t,T.colors?{c:newColor,l:newLeg}:undefined,null,true);setMoveMode(true);select(g);changed();commit();showStage();};
  g.grid.appendChild(b);});

// kategoriknapper: Alle + én per gruppe (valget huskes)
let filter='all';try{const f=localStorage.getItem('settle-catgroup-v1');if(f==='all'||groups.some(g=>g.key===f))filter=f;}catch(_){}
const chipBtns=[['all',tr('cat.all')],...groups.map(g=>[g.key,tr('group.'+g.key)])].map(([k,name])=>{
  const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.k=k;
  b.onclick=()=>{filter=k;try{localStorage.setItem('settle-catgroup-v1',k);}catch(_){}applyFilter();};chipsEl.appendChild(b);return b;});
function applyFilter(){
  const q=searchEl.value.trim().toLowerCase();let any=false;
  chipBtns.forEach(b=>b.setAttribute('aria-pressed',!q&&b.dataset.k===filter?'true':'false'));
  groups.forEach(g=>{let n=0;
    g.grid.querySelectorAll('.cat-item').forEach(b=>{const show=!q||b.dataset.name.includes(q);b.hidden=!show;if(show)n++;});
    const vis=n>0&&(q||filter==='all'||filter===g.key);g.section.hidden=!vis;if(vis)any=true;});
  emptyEl.hidden=any;
}
searchEl.addEventListener('input',applyFilter);
applyFilter();

// bildene av møblene lages først når katalogen vises (se ui/chrome.js)
let thumbsStarted=false;
function ensureThumbs(){if(thumbsStarted)return;thumbsStarted=true;
  catList.querySelectorAll('.cat-item').forEach(b=>thumbFor(b.dataset.t).then(url=>{if(!url)return;const img=new Image();img.alt='';img.src=url;b.querySelector('.pic').appendChild(img);}));}

/* ================= eget møbel ================= */
const cKind=document.getElementById('cKind'),cName=document.getElementById('cName');let cNameTouched=false;
Object.entries(CUSTOM).forEach(([k,v])=>{const op=document.createElement('option');op.value=k;op.textContent=v.name;cKind.appendChild(op);});
try{const k=localStorage.getItem('stua-egen-type-v1');if(CUSTOM[k])cKind.value=k;}catch(_){}
function fillCustom(){const v=CUSTOM[cKind.value];
  document.getElementById('cW').value=v.w;document.getElementById('cD').value=v.d;document.getElementById('cH').value=v.h;
  document.getElementById('cWL').textContent=tr(v.round?'custom.diameter':v.tv?'custom.screenWidth':'custom.width');document.getElementById('cHL').textContent=tr(v.tv?'custom.screenHeight':'custom.height');
  document.getElementById('cDBox').hidden=!!(v.round||v.noD);document.getElementById('cHBox').hidden=!!v.noH;
  if(!cNameTouched)cName.value=v.name;document.getElementById('cErr').textContent='';}
cKind.addEventListener('change',()=>{try{localStorage.setItem('stua-egen-type-v1',cKind.value);}catch(_){}fillCustom();});
cName.addEventListener('input',()=>{cNameTouched=cName.value.trim()!=='';});
fillCustom();
document.getElementById('customForm').addEventListener('submit',e=>{e.preventDefault();
  const k=cKind.value,v=CUSTOM[k],n=(cName.value.trim()||v.name).slice(0,30);
  let w=+document.getElementById('cW').value,d=v.round?w:v.noD?v.d:+document.getElementById('cD').value,h=v.noH?v.h:+document.getElementById('cH').value;const err=document.getElementById('cErr');
  if(!(w>=5&&w<=600&&d>=2&&d<=600&&h>=1&&h<=250)){err.textContent=tr('custom.range');return;}
  err.textContent='';const o={k,n,w,d,h};if(v.colors){o.c=newColor;o.l=newLeg;}
  const g=addItem('custom',o,null,true);setMoveMode(true);select(g);changed();commit();showStage();
  cNameTouched=false;cName.value=v.name;});

export { ensureThumbs };
