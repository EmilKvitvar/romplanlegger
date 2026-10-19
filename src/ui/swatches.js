import { t as tr } from '../i18n.js';
import { commit } from '../history.js';

function makeSwatches(el,set,onPick,cls){const btns={};Object.keys(set).forEach(k=>{const b=document.createElement('button');b.type='button';b.className='swatch'+(cls?' '+cls:'');b.style.setProperty('--sw',set[k].ui);
  b.title=set[k].name;b.setAttribute('aria-label',set[k].name);b.setAttribute('aria-pressed','false');b.onclick=()=>onPick(k);el.appendChild(b);btns[k]=b;});
  return k=>Object.keys(btns).forEach(x=>btns[x].setAttribute('aria-pressed',x===k?'true':'false'));}
function colorRow(el,set,cur,onPick,custom,cls){
  let inp=null;const mark=makeSwatches(el,set,k=>{onPick(k);mark(k);if(inp&&/^#/.test(set[k].ui))inp.value=set[k].ui;},cls);
  if(custom){inp=document.createElement('input');inp.type='color';inp.title=tr('swatch.custom');inp.setAttribute('aria-label',tr('swatch.custom'));
    inp.value=/^#[0-9a-f]{6}$/i.test(cur)?cur:'#ffffff';inp.addEventListener('input',()=>{onPick(inp.value,true);mark(inp.value);});inp.addEventListener('change',()=>commit());el.appendChild(inp);}
  mark(cur);return {mark,set:v=>{mark(v);if(inp&&/^#/.test(v||''))inp.value=v;}};
}

export { makeSwatches, colorRow };
