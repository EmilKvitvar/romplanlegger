/* ================= melding ================= */
const toastEl=document.getElementById('toast');let toastT=0;
function toast(msg){toastEl.textContent=msg;toastEl.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>toastEl.hidden=true,2600);}

export { toastEl, toastT, toast };
