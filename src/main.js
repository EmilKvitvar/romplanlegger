import './three-setup.js'; // først: fargehåndtering som i r128
import './style.css';
import { applyBrand } from './brand.js';
import { registerSW } from 'virtual:pwa-register';
import './util.js';
import './materials.js';
import './furniture.js';
import './catalog.js';
import './items.js';
import './readout.js';
import './toast.js';
import './snap.js';
import './wallops.js';
import './ui/swatches.js';
import './ui/room-colors.js';
import './ui/catalog-panel.js';
import './history.js';
import './ui/share.js';
import './ui/theme.js';
import './ui/chrome.js';
import './ui/wheel.js';
import './ui/gpu-check.js';
import { crownFrame } from './ui/crown.js';
import { freeView, updateTween, walk } from './camera.js';
import { bsel, buildMode, computeBuildBox, rotRing, sel, selBox, updateRing } from './editor.js';
import { contentBox } from './meshes.js';
import { dimToggle, items } from './items.js';
import { P } from './project.js';
import { applyCutaway, hideHanging, labelGroup } from './room.js';
import { isWallItem } from './catalog.js';
import { controls } from './scene.js';
import { editorEl } from './session.js';
import { migrateOld, projects, readProjects, setProjects, writeProjects } from './storage.js';
import { renderHome } from './ui/home.js';
import { walkFrame } from './walkmode.js';
import { gfxFrame, renderFrame } from './graphics.js';
import { planFrame } from './plan2d.js';
import { planViewFrame } from './planview.js';
import { soundFrame } from './sound.js';
import { appearanceFrame } from './appearance.js';
import { shopFrame } from './ui/shop.js';
import { partsFrame } from './ui/parts-edit.js';

let lastT=performance.now(),walking=false;
function loop(now){
  requestAnimationFrame(loop);
  if(editorEl.hidden||!P)return;
  const dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(!walkFrame(dt)){
    const w=walk(dt);if(w&&!walking)freeView();walking=w;
    updateTween(now);
    controls.update();}
  applyCutaway();hideHanging(items,isWallItem,contentBox); // vegg-TV og overskap forsvinner med en kuttet vegg
  if(sel)contentBox(sel,selBox);else if(bsel)computeBuildBox();
  if(rotRing.visible)updateRing();
  gfxFrame(dt);
  appearanceFrame();
  shopFrame(); // Kjøp-knapp i møbelkortet og handleliste-knappen
  partsFrame(); // «Rediger deler» for møbler med løse deler
  labelGroup.visible=buildMode&&dimToggle.checked; // veggmålene i byggemodus følger Measure-knappen
  if(buildMode)labelGroup.children.forEach(l=>{const v=l.userData.view;l.visible=!v||v.full.visible;});
  soundFrame(); // lydmodusen: trekanten og sjekklisten
  crownFrame(); // kronen over valgt møbel (etter selBox over)
  planFrame(); // 2D-planen: farger, merker og veggmål
  planViewFrame(); // plantegningen: kuttede vegger og mykt lys
  renderFrame(); // Pen: med GTAO (graphics.js)
}
applyBrand();
registerSW({ immediate: true });
setProjects(readProjects());
if(!projects){setProjects([migrateOld()]);writeProjects();}
renderHome();
requestAnimationFrame(loop);
