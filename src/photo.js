// «Ta bilde»: et fotorealistisk bilde av det kameraet ser, regnet ut med path tracing (three-gpu-pathtracer).
// Lyset følges mens det spretter mellom vegger, gulv og møbler, så skygger og lys blir som i et foto. Bildet blir
// skarpere for hver runde («sample»); etter SAMPLES runder (eller Stopp) vises det med en Lagre-knapp.
// Biblioteket lastes først når knappen brukes. Hjelpere (mål, rutenett, ring, merker, skyggevegger) skjules imens.
import { setRenderPaused } from './graphics.js';
import { t as tr } from './i18n.js';
import { renderer, stageScene, camera } from './scene.js';
import { toast } from './toast.js';

const SAMPLES = 220, MAX_MS = 30000; // høyst 30 s etter at første runde er ferdig (kompileringen før det kan ta litt tid)
const $ = id => document.getElementById(id);
const box = $('photoBox'), status = $('photoStatus'), prog = $('photoProg'), img = $('photoImg'), save = $('photoSave'), stopBtn = $('photoStop');
let run = null;
// neste runde: ved neste skjermbilde, eller etter 100 ms hvis fanen er i bakgrunnen (da fortsetter bildet å bli til)
const next = f => { let go = true; const once = () => { if (go) { go = false; f(); } }; requestAnimationFrame(once); setTimeout(once, 100); };

// alt som ikke hører hjemme i et foto: mål og etiketter (sprites/linjer), rutenett, skyggevegger og flate merker
function hideHelpers() {
  const hidden = [];
  stageScene.traverse(o => {
    if (!o.visible) return;
    const m = o.material, basic = m && !Array.isArray(m) && m.isMeshBasicMaterial;
    if (o.isSprite || o.isLine || o.isPoints || o.userData.dim || o.userData.shadowOnly || o.name === 'ao' || (basic && (m.transparent || m.depthTest === false))) { o.visible = false; hidden.push(o); }
  });
  return () => hidden.forEach(o => { o.visible = true; });
}

async function start() {
  if (run) return;
  box.hidden = false; box.classList.add('working'); img.hidden = true; save.hidden = true; stopBtn.hidden = false;
  status.textContent = tr('photo.preparing'); prog.style.width = '0%';
  let lib;
  try { lib = await import('three-gpu-pathtracer'); } catch (e) { fail(); return; }
  const { WebGLPathTracer, GradientEquirectTexture } = lib;
  const restore = hideHelpers();
  // himmel i stedet for halvkulelyset (som path tracing ikke kan bruke): lys, varm himmel og mørkere bakke
  const env0 = stageScene.environment, envI = stageScene.environmentIntensity, bg0 = stageScene.background;
  const sky = new GradientEquirectTexture(); sky.topColor.set(0xf3f1ec); sky.bottomColor.set(0x8a7f72); sky.update();
  stageScene.environment = sky; stageScene.environmentIntensity = 1;
  setRenderPaused(true);
  const pt = new WebGLPathTracer(renderer);
  pt.tiles.set(2, 2); pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1; pt.filterGlossyFactor = 0.5;
  run = { stop: false };
  const done = () => {
    try { pt.dispose(); } catch (_) { /* ikke ferdig satt opp */ } sky.dispose();
    stageScene.environment = env0; stageScene.environmentIntensity = envI; stageScene.background = bg0;
    restore(); setRenderPaused(false); run = null;
  };
  try {
    camera.updateMatrixWorld();
    pt.setScene(stageScene, camera); // bygger søkestrukturen for strålene (et øyeblikk)
  } catch (e) { console.error('Ta bilde:', e); done(); fail(); return; }
  let t0 = 0;
  const step = () => {
    if (!run) return;
    pt.renderSample();
    const n = Math.floor(pt.samples); if (n >= 1 && !t0) t0 = performance.now();
    const ms = t0 ? performance.now() - t0 : 0;
    if (pt.isCompiling) status.textContent = tr('photo.preparing');
    else { status.textContent = tr('photo.working', { n, total: SAMPLES }); prog.style.width = Math.min(100, (n / SAMPLES) * 100) + '%'; }
    if (run.stop && n < 1) { done(); close(); return; } // stoppet før første runde: ingen bilde
    if (n >= SAMPLES || run.stop || ms > MAX_MS) {
      const url = renderer.domElement.toDataURL('image/jpeg', 0.92); // samme bilde som nettopp ble tegnet
      done(); show(url); return;
    }
    next(step);
  };
  next(step);
}
function show(url) {
  if (box.dataset.closeAfter) { delete box.dataset.closeAfter; close(); return; } // Lukk ble trykket mens den regnet
  box.classList.remove('working'); img.src = url; img.hidden = false;
  save.href = url; save.hidden = false; stopBtn.hidden = true; status.textContent = tr('photo.done');
}
function fail() { box.hidden = true; box.classList.remove('working'); toast(tr('photo.failed')); }
function close() { box.hidden = true; box.classList.remove('working'); img.removeAttribute('src'); }

$('photoBtn').onclick = start;
stopBtn.onclick = () => { if (run) run.stop = true; };
$('photoClose').onclick = () => { if (run) { run.stop = true; box.dataset.closeAfter = '1'; } else close(); };
box.addEventListener('keydown', e => { if (e.key === 'Escape') $('photoClose').click(); });

export { start as takePhoto };
