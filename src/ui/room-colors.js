import { commit } from '../history.js';
import { FLOORMATS, FRONTS, INDOORSET, M, PAINT } from '../materials.js';
import { P } from '../project.js';
import { largestFloor, rebuild, rebuildWallsOnly } from '../room.js';
import { colorRow } from './swatches.js';

/* ================= farger i rommet ================= */
let rcWall,rcFloor,rcFront;
function initRoomColors(){
  ['rcWall','rcFloor','rcFront'].forEach(id=>document.getElementById(id).innerHTML='');
  rcWall=colorRow(document.getElementById('rcWall'),PAINT,P.colors.wall,(k,live)=>{P.colors.wall=k;rebuildWallsOnly();if(!live)commit();},true,'sq');
  const lf=largestFloor();
  rcFloor=colorRow(document.getElementById('rcFloor'),INDOORSET,lf?lf.mat:'lys',k=>{P.floors.forEach(f=>{if(!FLOORMATS[f.mat].outdoor)f.mat=k;});rebuild();commit();},false,'sq');
  rcFront=colorRow(document.getElementById('rcFront'),FRONTS,P.colors.front,(k,live)=>{P.colors.front=k;M.kitchen.color.set(k).convertSRGBToLinear();if(!live)commit();},true,'sq');
}
document.getElementById('rcReset').onclick=()=>{P.colors={wall:'#f2f0eb',front:'#f4f4f2'};P.walls.forEach(w=>delete w.color);P.floors.forEach(f=>{if(!FLOORMATS[f.mat].outdoor)f.mat='lys';});rebuild();commit();initRoomColors();};

export { rcWall, rcFloor, rcFront, initRoomColors };
