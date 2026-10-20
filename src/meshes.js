import { C3D } from './brand.js';
import * as THREE from 'three';
import { M } from './materials.js';
import { scene } from './scene.js';
import { clamp } from './util.js';

/* ---------- hjelpere ---------- */
function softBox(w,h,d,r,puff){
  const k=4,n=2*k+2;
  const g=new THREE.BoxGeometry(1,1,1,n,n,n);
  const pos=g.attributes.position,nor=g.attributes.normal;
  const hx=w/2,hy=h/2,hz=d/2;
  r=Math.min(r,hx*0.9,hy*0.9,hz*0.9);
  const ix=hx-r,iy=hy-r,iz=hz-r;
  const map=(t,half,inner)=>{const i=Math.round((t+0.5)*n);
    if(i<=k)return -half+r*(i/k);
    if(i>=n-k)return half-r*((n-i)/k);
    return -inner+2*inner*((i-k)/(n-2*k));};
  const v=new THREE.Vector3(),c=new THREE.Vector3(),dv=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    v.set(map(pos.getX(i),hx,ix),map(pos.getY(i),hy,iy),map(pos.getZ(i),hz,iz));
    c.set(clamp(v.x,-ix,ix),clamp(v.y,-iy,iy),clamp(v.z,-iz,iz));
    dv.copy(v).sub(c);const len=dv.length()||1;dv.divideScalar(len);
    v.copy(c).addScaledVector(dv,r);
    if(puff&&v.y>0){const fx=Math.max(0,1-(v.x/hx)**2),fz=Math.max(0,1-(v.z/hz)**2);v.y+=puff*fx*fz;}
    pos.setXYZ(i,v.x,v.y,v.z);nor.setXYZ(i,dv.x,dv.y,dv.z);
  }
  pos.needsUpdate=true;nor.needsUpdate=true;
  return g;
}
function mesh(geo,mat,parent,cast=true,recv=true){const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=recv;(parent||scene).add(m);return m;}
// boks gitt ytterkanter i verden (x0..x1, y0..y1, z0..z1)
function boxR(x0,x1,y0,y1,z0,z1,mat,parent,r=0,puff=0){
  const w=x1-x0,h=y1-y0,d=z1-z0;
  const geo=r>0?softBox(w,h,d,r,puff):new THREE.BoxGeometry(w,h,d);
  const m=mesh(geo,mat,parent);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return m;
}
function cyl(rt,rb,h,x,y,z,mat,parent,seg=32){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat,parent);m.position.set(x,y,z);return m;}
/* ---------- mållinjer ---------- */
function label(text,col){
  const c=document.createElement('canvas');c.width=320;c.height=110;const g=c.getContext('2d');
  g.fillStyle='rgba(255,255,255,0.94)';g.beginPath();g.roundRect?g.roundRect(8,14,304,82,18):g.rect(8,14,304,82);g.fill();
  g.strokeStyle=col||C3D.markCss;g.lineWidth=5;g.stroke();
  g.fillStyle=col||C3D.markText;
  let fs=52;g.font=`600 ${fs}px "Figtree", system-ui, sans-serif`;
  while(g.measureText(text).width>280&&fs>24){fs-=2;g.font=`600 ${fs}px "Figtree", system-ui, sans-serif`;}
  g.textAlign='center';g.textBaseline='middle';g.fillText(text,160,57);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(0.42,0.145,1);s.renderOrder=10;return s;
}
function dimLine(group,a,b,y,text){
  const A=new THREE.Vector3(a[0],y,a[1]),B=new THREE.Vector3(b[0],y,b[1]);
  const len=A.distanceTo(B);
  const bar=new THREE.Mesh(new THREE.BoxGeometry(len,0.012,0.012),M.mark);bar.renderOrder=9;
  bar.position.copy(A).add(B).multiplyScalar(0.5);bar.rotation.y=-Math.atan2(B.z-A.z,B.x-A.x);group.add(bar);
  [A,B].forEach(p=>{const t=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.012,0.12),M.mark);t.renderOrder=9;t.position.copy(p);t.rotation.y=bar.rotation.y;group.add(t);});
  const l=label(text);l.position.copy(A).add(B).multiplyScalar(0.5);l.position.y+=0.12;group.add(l);
}
function dimGroup(parent){const g=new THREE.Group();g.userData.dim=true;parent.add(g);return g;}
function disposeGroup(gr){gr.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose();}else if(o.geometry)o.geometry.dispose();});gr.clear();}
/* ================= møbler ================= */
const _b=new THREE.Box3(),_box=new THREE.Box3();
function contentBox(obj,box){obj.updateMatrixWorld(true);box.makeEmpty();
  (function walk(o){if(o.userData.dim||o.visible===false&&o!==obj)return;if(o.isMesh){o.geometry.boundingBox||o.geometry.computeBoundingBox();_b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);box.union(_b);}o.children.forEach(walk);})(obj);return box;}

export { softBox, mesh, boxR, cyl, label, dimLine, dimGroup, disposeGroup, _b, _box, contentBox };
