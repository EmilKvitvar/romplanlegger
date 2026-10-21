import { t as tr } from './i18n.js';
import { goTo, views } from './camera.js';
import { TYPES } from './catalog.js';
import { clearPreview, refreshBuildSel, resetBuildState, select, setBuildMode, setMoveMode, setTool } from './editor.js';
import { persist, resetHistory, startHistory } from './history.js';
import { addItem, items, removeItem } from './items.js';
import { P, setP } from './project.js';
import { changed, resetDim } from './readout.js';
import { buildGeometry } from './room.js';
import { resize } from './scene.js';
import { writeProjects } from './storage.js';
import { toast } from './toast.js';
import { renderHome } from './ui/home.js';
import { initRoomColors } from './ui/room-colors.js';
import { roomThumb } from './snapshot.js';

const homeEl=document.getElementById('home'),editorEl=document.getElementById('editor');
// prosjektet scenen viser nå (møblene i scenen hører til det); null til første loadScene etter at et prosjekt er åpnet
let sceneP=null;const sceneOf=()=>sceneP;
function loadScene(resetCam){
  select(null);resetBuildState();clearPreview();
  items.slice().forEach(removeItem);resetDim();
  buildGeometry();
  (P.items||[]).forEach(s=>{if(TYPES[s.t])addItem(s.t,s.o,s.x!=null?{x:s.x,z:s.z,r:s.r,k:s.k}:null,false);});
  document.getElementById('projTitle').textContent=P.name;initRoomColors();changed();refreshBuildSel();
  if(resetCam)goTo(views[0],true);
  sceneP=P;
}
// viewId: åpne rett i en kameravinkel, eller 'sofa': sitt i sofaen i gåmodus («View from the sofa» på forsiden)
function openProject(p,viewId){
  setP(p);sceneP=null;homeEl.hidden=true;editorEl.hidden=false;resetHistory();
  setMoveMode(false);setBuildMode(false);
  requestAnimationFrame(()=>{resize();loadScene(true);if(!P.walls.length){setBuildMode(true);setTool('room');goTo(views[1],true);toast(tr('toast.firstRoom'));}
    else if(viewId==='sofa')document.dispatchEvent(new Event('settle:sofa')); // walkmode.js
    else if(viewId){const v=views.find(v=>v.id===viewId);if(v)goTo(v,true);}
    startHistory();window.scrollTo(0,0);});
}
document.getElementById('homeBtn').onclick=()=>{const th=roomThumb();if(th)P.thumb=th;persist();writeProjects();editorEl.hidden=true;homeEl.hidden=false;renderHome();window.scrollTo(0,0);};

export { homeEl, editorEl, loadScene, openProject, sceneOf };
