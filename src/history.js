import { t as tr } from './i18n.js';
import { serItems } from './items.js';
import { P } from './project.js';
import { loadScene, sceneOf } from './session.js';
import { projects, writeProjects } from './storage.js';
import { toast } from './toast.js';

/* ================= prosjekter, lagring og angre ================= */
function snapshot(){return JSON.stringify({walls:P.walls,floors:P.floors,colors:P.colors,items:serItems()});}
let undoStack=[],lastSnap=null,saveT=0;
const undoBtn=document.getElementById('undoBtn'),redoBtn=document.getElementById('redoBtn');
function syncBtns(){undoBtn.disabled=!undoStack.length;redoBtn.disabled=!redoStack.length;}
// møblene hentes fra scenen bare når den viser dette prosjektet (rett etter openProject er den ikke lastet ennå)
function persist(){if(!P)return;if(sceneOf()===P)P.items=serItems();P.updated=Date.now();const i=projects.findIndex(p=>p.id===P.id);if(i>=0)projects[i]=P;else projects.unshift(P);
  clearTimeout(saveT);saveT=setTimeout(writeProjects,250);}
function commit(){if(!P)return;redoStack=[];if(lastSnap){undoStack.push(lastSnap);if(undoStack.length>60)undoStack.shift();}lastSnap=snapshot();syncBtns();persist();}
let redoStack=[];
function restore(snap){const s=JSON.parse(snap);Object.assign(P,s);lastSnap=snap;loadScene(false);persist();syncBtns();}
function undo(){if(!undoStack.length){toast(tr('toast.nothingToUndo'));return;}redoStack.push(lastSnap);restore(undoStack.pop());toast(tr('toast.undone'));}
function redo(){if(!redoStack.length)return;undoStack.push(lastSnap);restore(redoStack.pop());toast(tr('toast.redone'));}
undoBtn.onclick=undo;redoBtn.onclick=redo;
function resetHistory(){undoStack=[];redoStack=[];syncBtns();}
function startHistory(){lastSnap=snapshot();persist();}

export { snapshot, undoStack, lastSnap, saveT, undoBtn, persist, commit, redoStack, restore, undo, redo, resetHistory, startHistory };
