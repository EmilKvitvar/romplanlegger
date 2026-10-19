import { serItems } from './items.js';
import { P } from './project.js';
import { loadScene } from './session.js';
import { projects, writeProjects } from './storage.js';
import { toast } from './toast.js';

/* ================= prosjekter, lagring og angre ================= */
function snapshot(){return JSON.stringify({walls:P.walls,floors:P.floors,colors:P.colors,items:serItems()});}
let undoStack=[],lastSnap=null,saveT=0;
const undoBtn=document.getElementById('undoBtn');
function persist(){if(!P)return;P.items=serItems();P.updated=Date.now();const i=projects.findIndex(p=>p.id===P.id);if(i>=0)projects[i]=P;else projects.unshift(P);
  clearTimeout(saveT);saveT=setTimeout(writeProjects,250);}
function commit(){if(!P)return;redoStack=[];if(lastSnap){undoStack.push(lastSnap);if(undoStack.length>60)undoStack.shift();}lastSnap=snapshot();undoBtn.disabled=!undoStack.length;persist();}
let redoStack=[];
function restore(snap){const s=JSON.parse(snap);Object.assign(P,s);lastSnap=snap;loadScene(false);persist();undoBtn.disabled=!undoStack.length;}
function undo(){if(!undoStack.length){toast('Ingenting å angre');return;}redoStack.push(lastSnap);restore(undoStack.pop());toast('Angret · Ctrl+Y gjør om igjen');}
function redo(){if(!redoStack.length)return;undoStack.push(lastSnap);restore(redoStack.pop());toast('Gjort om igjen');}
undoBtn.onclick=undo;
function resetHistory(){undoStack=[];redoStack=[];undoBtn.disabled=true;}
function startHistory(){lastSnap=snapshot();persist();}

export { snapshot, undoStack, lastSnap, saveT, undoBtn, persist, commit, redoStack, restore, undo, redo, resetHistory, startHistory };
