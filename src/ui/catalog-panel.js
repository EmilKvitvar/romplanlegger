import { TYPES } from '../catalog.js';
import { select, setMoveMode, showStage } from '../editor.js';
import { CUSTOM } from '../furniture.js';
import { commit } from '../history.js';
import { addItem } from '../items.js';
import { COLORS, LEGS } from '../materials.js';
import { changed } from '../readout.js';
import { resize } from '../scene.js';
import { makeSwatches } from './swatches.js';

/* ================= katalog ================= */
let newColor='mork',newLeg='roykt';try{const c=localStorage.getItem('stua-farge-v1');if(c&&COLORS[c])newColor=c;const l=localStorage.getItem('stua-ben-v1');if(l&&LEGS[l])newLeg=l;}catch(_){}
const markNew=makeSwatches(document.getElementById('newSwatches'),COLORS,k=>{newColor=k;markNew(k);try{localStorage.setItem('stua-farge-v1',k);}catch(_){}});markNew(newColor);
const markNewLeg=makeSwatches(document.getElementById('newLegs'),LEGS,k=>{newLeg=k;markNewLeg(k);try{localStorage.setItem('stua-ben-v1',k);}catch(_){}},'leg');markNewLeg(newLeg);
const catList=document.getElementById('catList');let lastGroup=null,grpBox=null;
Object.keys(TYPES).filter(t=>t!=='custom').forEach(t=>{const T=TYPES[t];
  const key=T.group||'andre',grp={hanami:'Hanami sofa',sofa2:'Andre sofaer',kitchen:'Kjøkken'}[T.group]||'Andre møbler';
  if(grp!==lastGroup){lastGroup=grp;const d=document.createElement('details');d.className='cat-grp';d.dataset.key=key;
    d.innerHTML='<summary><span></span><span class="n"></span></summary><div class="cat-items"></div>';d.querySelector('summary span').textContent=grp;catList.appendChild(d);grpBox=d.querySelector('.cat-items');}
  const b=document.createElement('button');b.type='button';b.className='cat-item';b.id='cat-'+t;
  b.innerHTML=`<span><b></b><small></small></span><span class="plus" aria-hidden="true">+</span>`;
  b.querySelector('b').textContent=T.name;b.querySelector('small').textContent=T.size;b.setAttribute('aria-label','Legg til '+T.name);
  b.onclick=()=>{const g=addItem(t,T.colors?{c:newColor,l:newLeg}:undefined,null,true);setMoveMode(true);select(g);changed();commit();showStage();};
  grpBox.appendChild(b);});
// åpne/lukkede kategorier huskes; på telefon er bare Hanami åpen fra start
catList.querySelectorAll('.cat-grp').forEach(d=>{const n=d.querySelectorAll('.cat-item').length;if(n)d.querySelector('.n').textContent=n;});
(function(){let st={};try{st=JSON.parse(localStorage.getItem('stua-kategorier-v1')||'{}')||{};}catch(_){}
  const small=window.matchMedia('(max-width:700px)').matches;
  document.querySelectorAll('.catalog .cat-grp').forEach(d=>{const k=d.dataset.key;
    d.open=k in st?!!st[k]:(small?k==='hanami':k!=='kitchen');
    d.addEventListener('toggle',()=>{st[k]=d.open;try{localStorage.setItem('stua-kategorier-v1',JSON.stringify(st));}catch(_){}});});
  // visning (kameravinkler, vegger, trinn) og katalogen kan skjules
  const vb=document.getElementById('viewBtn'),vo=document.getElementById('viewOpts'),ct=document.getElementById('catToggle'),work=document.querySelector('.work');
  const setView=open=>{vo.hidden=!open;vb.setAttribute('aria-expanded',open?'true':'false');vb.textContent=open?'Skjul visning':'Visning';};
  const setCat=on=>{ct.checked=on;work.classList.toggle('nocat',!on);requestAnimationFrame(resize);};
  setView('visning' in st?!!st.visning:!small);setCat('katalog' in st?!!st.katalog:true);
  vb.onclick=()=>{const o=vo.hidden;setView(o);st.visning=o;try{localStorage.setItem('stua-kategorier-v1',JSON.stringify(st));}catch(_){}};
  ct.onchange=()=>{setCat(ct.checked);st.katalog=ct.checked;try{localStorage.setItem('stua-kategorier-v1',JSON.stringify(st));}catch(_){}};})();
const cKind=document.getElementById('cKind'),cName=document.getElementById('cName');let cNameTouched=false;
Object.entries(CUSTOM).forEach(([k,v])=>{const op=document.createElement('option');op.value=k;op.textContent=v.name;cKind.appendChild(op);});
try{const k=localStorage.getItem('stua-egen-type-v1');if(CUSTOM[k])cKind.value=k;}catch(_){}
function fillCustom(){const v=CUSTOM[cKind.value];
  document.getElementById('cW').value=v.w;document.getElementById('cD').value=v.d;document.getElementById('cH').value=v.h;
  document.getElementById('cWL').textContent=v.round?'Diameter':v.tv?'Skjermbredde':'Bredde';document.getElementById('cHL').textContent=v.tv?'Skjermhøyde':'Høyde';
  document.getElementById('cDBox').hidden=!!(v.round||v.noD);document.getElementById('cHBox').hidden=!!v.noH;
  if(!cNameTouched)cName.value=v.name;document.getElementById('cErr').textContent='';}
cKind.addEventListener('change',()=>{try{localStorage.setItem('stua-egen-type-v1',cKind.value);}catch(_){}fillCustom();});
cName.addEventListener('input',()=>{cNameTouched=cName.value.trim()!=='';});
fillCustom();
document.getElementById('customForm').addEventListener('submit',e=>{e.preventDefault();
  const k=cKind.value,v=CUSTOM[k],n=(cName.value.trim()||v.name).slice(0,30);
  let w=+document.getElementById('cW').value,d=v.round?w:v.noD?v.d:+document.getElementById('cD').value,h=v.noH?v.h:+document.getElementById('cH').value;const err=document.getElementById('cErr');
  if(!(w>=5&&w<=600&&d>=2&&d<=600&&h>=1&&h<=250)){err.textContent='Bredde og dybde må være 5–600 cm, høyde 1–250 cm.';return;}
  err.textContent='';const o={k,n,w,d,h};if(v.colors){o.c=newColor;o.l=newLeg;}
  const g=addItem('custom',o,null,true);setMoveMode(true);select(g);changed();commit();showStage();
  cNameTouched=false;cName.value=v.name;});

export { newColor, newLeg, markNew, markNewLeg, catList, lastGroup, grpBox, cKind, cName, cNameTouched, fillCustom };
