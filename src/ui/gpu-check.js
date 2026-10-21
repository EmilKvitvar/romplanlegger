// Maskinvareakselerasjon av: nettleseren tegner 3D med prosessoren i stedet for grafikkortet (SwiftShader i Chrome,
// Microsoft Basic Render Driver i Edge/Windows, llvmpipe i Firefox/Linux), og Settle blir tregt. Første gang det oppdages:
// Rask grafikk, ingen skygger, og en melding om hvordan du slår akselerasjonen på. Det skjer bare én gang per enhet
// (settle-gpu-v1), så du kan velge Pen igjen selv etterpå. Med grafikkort lagres ingenting, så det sjekkes ved neste start også.
import { t as tr } from '../i18n.js';
import { setGfxMode, setShadows } from '../graphics.js';
import { renderer } from '../scene.js';

const KEY = 'settle-gpu-v1';
const SOFT = /swiftshader|llvmpipe|softpipe|basic render driver|software rasterizer/i;

function rendererName() {
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  } catch (_) { return ''; }
}
// nettleseren nekter en kontekst med failIfMajorPerformanceCaveat når den bare kan tegne med prosessoren
function performanceCaveat() {
  try {
    const c = document.createElement('canvas'), opts = { failIfMajorPerformanceCaveat: true };
    const gl = c.getContext('webgl2', opts) || c.getContext('webgl', opts);
    if (!gl) return true;
    const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    return false;
  } catch (_) { return false; }
}
const softwareGL = name => SOFT.test(name) || performanceCaveat();

function showNotice() {
  const box = document.createElement('div');
  box.className = 'codebox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'gpuTitle');
  box.innerHTML = `<div class="card gpu-card">
    <h2 id="gpuTitle"></h2>
    <p class="gpu-text"></p>
    <p class="gpu-done"></p>
    <h3 class="gpu-how"></h3>
    <ul class="gpu-steps"><li><span class="gpu-chrome"></span> <code>chrome://settings/system</code></li><li class="gpu-firefox"></li></ul>
    <div class="acts"><button class="btn primary" type="button"></button></div></div>`;
  const set = (sel, text) => { box.querySelector(sel).textContent = text; };
  set('#gpuTitle', tr('gpu.title')); set('.gpu-text', tr('gpu.text')); set('.gpu-done', tr('gpu.done')); set('.gpu-how', tr('gpu.how'));
  set('.gpu-chrome', tr('gpu.chrome')); set('.gpu-firefox', tr('gpu.firefox')); set('.acts button', tr('gpu.ok'));
  const close = () => box.remove();
  box.querySelector('.acts button').onclick = close;
  box.addEventListener('click', e => { if (e.target === box) close(); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.body.appendChild(box); box.querySelector('.acts button').focus();
}

// rendererName som argument, så sjekken kan prøves med et annet navn
function checkGpu(name = rendererName()) {
  try { if (localStorage.getItem(KEY)) return false; } catch (_) { return false; }
  if (!softwareGL(name)) return false;
  setGfxMode('fast'); setShadows(false);
  try { localStorage.setItem(KEY, 'soft'); } catch (_) {}
  showNotice();
  return true;
}
setTimeout(() => checkGpu(), 0); // etter oppstarten, så forsiden ligger under meldingen

export { checkGpu, SOFT };
