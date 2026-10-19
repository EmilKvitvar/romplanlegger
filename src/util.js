const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const H=2.5;
const nid=()=>Math.random().toString(36).slice(2,9);
const wallLen=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);
const same=(p,q,eps=0.01)=>Math.abs(p[0]-q[0])<eps&&Math.abs(p[1]-q[1])<eps;
const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtCm=v=>Math.round(v*100)+' cm';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// bare tekst- og tallfelt skal få tastene selv
function isTyping(el){return !!el&&(el.isContentEditable||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||(el.tagName==='INPUT'&&/^(text|number|search|email|tel|url|password)$/i.test(el.type)));}

export { clamp, H, nid, wallLen, same, reduce, fmtCm, esc, isTyping };
