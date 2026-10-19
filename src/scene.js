import { C3D } from './brand.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const stage=document.getElementById('stage');
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); // alpha: gjennomsiktig bakgrunn i bilder av rommet
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
stage.appendChild(renderer.domElement);

const stageScene=new THREE.Scene();
stageScene.background=new THREE.Color(C3D.sky);
// planen er tegnet med balkongen øverst; z speiles så modellen får samme retning som planen
const scene=new THREE.Group();scene.scale.z=-1;stageScene.add(scene);
const camera=new THREE.PerspectiveCamera(58,1,0.05,100);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true; controls.dampingFactor=0.08;
controls.maxPolarAngle=Math.PI*0.495; controls.minDistance=0.4; controls.maxDistance=18;
/* ================= lys ================= */
stageScene.add(new THREE.HemisphereLight(0xf4f7fb,0xb39b80,0.62));
const sun=new THREE.DirectionalLight(0xfff1dc,1.25);
scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.near=0.5;
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.025;
const fill=new THREE.DirectionalLight(0xe6eef5,0.28);fill.position.set(8,4,-1);stageScene.add(fill);
/* ================= størrelse, løkke og oppstart ================= */
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;
  camera.fov=w/h<1?72:58;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);

export { stage, renderer, stageScene, scene, camera, controls, sun, fill, resize };
