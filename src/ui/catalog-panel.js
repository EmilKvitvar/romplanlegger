import './catalog-panel.css';
import { t as tr } from '../i18n.js';
import { GROUPS, TYPES } from '../catalog.js';
import { select, setBuildMode, setMoveMode, showStage, startPlacing } from '../editor.js';
import { CUSTOM } from '../furniture.js';
import { commit } from '../history.js';
import { addItem } from '../items.js';
import { COLORS, LEGS } from '../materials.js';
import { changed } from '../readout.js';
import { makeSwatches } from './swatches.js';
import { thumbFor } from './thumbs.js';
import { price } from './shop.js';

let newColor='mork',newLeg='roykt';
try{const c=localStorage.getItem('stua-farge-v1');if(c&&COLORS[c])newColor=c;const l=localStorage.getItem('stua-ben-v1');if(l&&LEGS[l])newLeg=l;}catch(_){}
const markNew=makeSwatches(document.getElementById('newSwatches'),COLORS,k=>{newColor=k;markNew(k);try{localStorage.setItem('stua-farge-v1',k);}catch(_){}});markNew(newColor);
const markNewLeg=makeSwatches(document.getElementById('newLegs'),LEGS,k=>{newLeg=k;markNewLeg(k);try{localStorage.setItem('stua-ben-v1',k);}catch(_){}},'leg');markNewLeg(newLeg);

const catList=document.getElementById('catList'),searchEl=document.getElementById('catSearch'),emptyEl=document.getElementById('catEmpty');
const body=catList.closest('.panel-body');
body.classList.add('catalog-browser');
const fabric=catList.querySelector('.fabric');
const nav=document.createElement('div');nav.className='catalog-nav';nav.hidden=true;
const back=document.createElement('button');back.type='button';back.className='catalog-back';
const backLabel=document.documentElement.lang.startsWith('no')||document.documentElement.lang.startsWith('nb')?'Alle kategorier':'All categories';
back.textContent='←';back.setAttribute('aria-label',backLabel);back.title=backLabel;
const heading=document.createElement('h3');nav.append(back,heading);body.prepend(nav);
let active=null;
const groups=GROUPS.map(key=>{
  const el=document.createElement('details');el.className='cat-grp';el.dataset.key=key;
  el.innerHTML='<summary><span class="pic"></span><span class="nm"></span><span class="n"></span></summary><div class="cat-items"></div>';
  const summary=el.querySelector('summary');summary.querySelector('.nm').textContent=tr('group.'+key);catList.appendChild(el);
  const group={key,el,summary,grid:el.querySelector('.cat-items'),loaded:false};
  summary.addEventListener('click',e=>{e.preventDefault();active=key;searchEl.value='';applyFilter();back.focus();});
  return group;
});
Object.keys(TYPES).forEach(type=>{
  const T=TYPES[type],group=groups.find(g=>g.key===T.group);if(!group||T.legacy)return;
  const b=document.createElement('button');b.type='button';b.className='cat-item';b.id='cat-'+type;b.dataset.t=type;b.dataset.name=T.name.toLowerCase();
  b.innerHTML='<span class="pic"></span><span class="txt"><b></b><small></small></span><span class="plus" aria-hidden="true">+</span>';
  b.querySelector('b').textContent=T.name;b.querySelector('small').textContent=T.size;b.setAttribute('aria-label',tr('cat.add',{name:T.name}));b.title=T.name+' · '+T.size;
  if(T.shop){ // ekte produkt: butikk og pris som en liten knapp som åpner produktet i butikken (uten å legge det til i rommet)
    const p=document.createElement('span');p.className='price';p.setAttribute('role','link');p.tabIndex=0;p.textContent=T.shop.b+' · '+price(T.shop.p);p.title=tr('shop.seeInShop');
    const go=e=>{e.stopPropagation();e.preventDefault();window.open(T.shop.url,'_blank','noopener');};
    p.onclick=go;p.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')go(e);};b.querySelector('.txt').appendChild(p);}
  b.onclick=()=>{const item=addItem(type,T.colors?{c:newColor,l:newLeg}:undefined,null,true);setBuildMode(false);setMoveMode(true);select(item);changed();if(!startPlacing(item))commit();showStage();};
  group.grid.appendChild(b);
});
groups.forEach(g=>{g.summary.querySelector('.n').textContent=g.grid.children.length;});
// et bilde på hver kategori: et typisk møbel fra den, tegnet første gang kategorilista er synlig (thumbs.js)
const COVER={ikea:'ikKivik3',trend:'cloudsofa',office:'deskgaming',kids:'bunkbed',heat:'woodstove',hobby:'piano',sofas:'sofa3m',chairs:'armm',tables:'coffee',storage:'shelf',beds:'bed160',media:'tv55',decor:'plant',kitchen:'ksink',bath:'bathtub',hall:'hallbench'};
const covers=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;covers.unobserve(e.target);
  const g=groups.find(x=>x.summary===e.target),first=g.grid.querySelector('.cat-item'),t=TYPES[COVER[g.key]]?COVER[g.key]:first&&first.dataset.t;
  if(t)thumbFor(t).then(url=>{if(!url)return;const img=new Image();img.alt='';img.src=url;img.decoding='async';g.summary.querySelector('.pic').appendChild(img);});
}));
groups.forEach(g=>covers.observe(g.summary));
function loadThumbs(g){
  if(g.loaded)return;g.loaded=true;
  g.grid.querySelectorAll('.cat-item').forEach(b=>thumbFor(b.dataset.t).then(url=>{if(!url)return;const img=new Image();img.alt='';img.src=url;img.decoding='async';b.querySelector('.pic').appendChild(img);}));
}
function applyFilter(){
  const q=searchEl.value.trim().toLowerCase();let any=false;
  body.classList.toggle('category-active',active!==null);body.classList.toggle('catalog-searching',!!q);
  nav.hidden=active===null;heading.textContent=active===null?'':tr('group.'+active);
  groups.forEach(g=>{
    let n=0;g.grid.querySelectorAll('.cat-item').forEach(b=>{const show=!q||b.dataset.name.includes(q);b.hidden=!show;if(show)n++;});
    const inScope=active===null||g.key===active;
    g.el.hidden=!inScope||!!q&&!n;g.el.open=inScope&&(active!==null||!!q);
    if(inScope&&n)any=true;if(!g.el.hidden&&g.el.open)loadThumbs(g);
  });
  if(fabric)fabric.hidden=!!q;emptyEl.hidden=any;
}
back.onclick=()=>{const previous=active;active=null;searchEl.value='';applyFilter();groups.find(g=>g.key===previous)?.summary.focus();};
searchEl.addEventListener('input',applyFilter);
nav.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();back.click();}});
applyFilter();
function ensureThumbs(){groups.filter(g=>g.el.open&&!g.el.hidden).forEach(loadThumbs);}

const cKind=document.getElementById('cKind'),cName=document.getElementById('cName');let cNameTouched=false;
Object.entries(CUSTOM).forEach(([k,v])=>{const op=document.createElement('option');op.value=k;op.textContent=v.name;cKind.appendChild(op);});
try{const k=localStorage.getItem('stua-egen-type-v1');if(CUSTOM[k])cKind.value=k;}catch(_){}
function fillCustom(){
  const v=CUSTOM[cKind.value];
  document.getElementById('cW').value=v.w;document.getElementById('cD').value=v.d;document.getElementById('cH').value=v.h;
  document.getElementById('cWL').textContent=tr(v.round?'custom.diameter':v.tv?'custom.screenWidth':'custom.width');document.getElementById('cHL').textContent=tr(v.tv?'custom.screenHeight':'custom.height');
  document.getElementById('cDBox').hidden=!!(v.round||v.noD);document.getElementById('cHBox').hidden=!!v.noH;
  if(!cNameTouched)cName.value=v.name;document.getElementById('cErr').textContent='';
}
cKind.addEventListener('change',()=>{try{localStorage.setItem('stua-egen-type-v1',cKind.value);}catch(_){}fillCustom();});
cName.addEventListener('input',()=>{cNameTouched=cName.value.trim()!=='';});fillCustom();
document.getElementById('customForm').addEventListener('submit',e=>{
  e.preventDefault();const k=cKind.value,v=CUSTOM[k],n=(cName.value.trim()||v.name).slice(0,30);
  const w=+document.getElementById('cW').value,d=v.round?w:v.noD?v.d:+document.getElementById('cD').value,h=v.noH?v.h:+document.getElementById('cH').value,err=document.getElementById('cErr');
  if(!(w>=5&&w<=600&&d>=2&&d<=600&&h>=1&&h<=250)){err.textContent=tr('custom.range');return;}
  err.textContent='';const opts={k,n,w,d,h};if(v.colors){opts.c=newColor;opts.l=newLeg;}
  const item=addItem('custom',opts,null,true);setBuildMode(false);setMoveMode(true);select(item);changed();if(!startPlacing(item))commit();showStage();cNameTouched=false;cName.value=v.name;
});
export { ensureThumbs };
