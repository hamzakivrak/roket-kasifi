import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {clone as skClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export {THREE};
const PI=Math.PI,V3=THREE.Vector3;
export const uTime={value:0};
export let renderer,scene,camera,sun,skyRT,envRT;
export const A={},TX={};
let seed=11;export const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

/* ---------- yükleme ---------- */
const MODELSRC=['hero','tom','ali','anna','maria','mum','cow','horse','deer','fox','donkey','shibainu','cat','fish','capybara','sheep','duck','rabbit','chicken','chair','sofa','books','plant','plant2','shelf','wardrobe','frame','bench','table','picnic'];
const TEXSRC=['grass','cobble','slab','roof','bark','planks','paving','oak','brick','plaster','clay','tile','carpet','linen'];
const U=p=>(window.ASSETS&&window.ASSETS[p])||p; /* tek dosyalık sürümde veriler sayfanın içinde */
export async function load(onP){
 const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),tl=new THREE.TextureLoader();let n=0;const all=MODELSRC.length+TEXSRC.length*2,tick=()=>onP(++n/all);
 await Promise.all([...MODELSRC.map(k=>gl.loadAsync(U(`a/${k}.glb`)).then(g=>{A[k]=g;tick()})),
  ...TEXSRC.flatMap(k=>['c','n'].map(c=>tl.loadAsync(U(`a/${k}_${c}.webp`)).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(c==='c')t.colorSpace=THREE.SRGBColorSpace;TX[k+'_'+c]=t;tick()})))]);
 for(const k of['hero','tom','ali','anna','maria','mum','cow','horse','deer','fox','donkey','shibainu','cat'])smooth(A[k].scene);
 for(const k in A)A[k].scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;const m=o.material;if(m.metalness>.5&&!m.metalnessMap)m.metalness=.3;if(!m.map&&!m.vertexColors){m.roughness=/skin/i.test(m.name)?.55:/eye/i.test(m.name)?.15:.78}if(m.vertexColors)m.roughness=.82}});
}

/* köşeli yüzeyleri yumuşatır */
function smooth(root){root.updateMatrixWorld(true);const M=[];root.traverse(o=>{if(o.isMesh)M.push(o)});const H=new Map(),n=new V3,p=new V3;const key=(o,i)=>{p.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrix);return o.parent.uuid+Math.round(p.x*2e3)+','+Math.round(p.y*2e3)+','+Math.round(p.z*2e3)};
 for(const o of M){const a=o.geometry.attributes.normal;for(let i=0;i<a.count;i++){n.fromBufferAttribute(a,i);const k=key(o,i),h=H.get(k);if(h){if(!h.some(v=>v.distanceToSquared(n)<1e-4))h.push(n.clone())}else H.set(k,[n.clone()])}}
 for(const o of M){const a=o.geometry.attributes.normal,f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){n.fromBufferAttribute(a,i);const r=new V3;for(const v of H.get(key(o,i)))if(v.dot(n)>.25)r.add(v);r.normalize();r.toArray(f,i*3)}o.geometry.setAttribute('normal',new THREE.BufferAttribute(f,3))}}
/* ---------- malzemeler ---------- */
const MC={},BR={plaster:2.3,planks:1.9,paving:1.5,slab:1.4,oak:1.5,linen:1.2,carpet:2.6};
export function pbr(name,{tint=0xffffff,rep=1,rough=.85,ns=1,metal=0}={}){const k=[name,tint,rep,rough,ns].join();if(MC[k])return MC[k];
 if(BR[name])tint=new THREE.Color(tint).multiplyScalar(BR[name]);const c=TX[name+'_c'].clone(),n=TX[name+'_n'].clone();for(const t of[c,n]){t.repeat.set(rep,rep);t.needsUpdate=true}
 return MC[k]=new THREE.MeshStandardMaterial({map:c,normalMap:n,color:tint,roughness:rough,metalness:metal,normalScale:new THREE.Vector2(ns,ns)})}
export function flat(c,o={}){const k='f'+c+JSON.stringify(o);return MC[k]||(MC[k]=new THREE.MeshStandardMaterial({color:c,roughness:.5,...o}))}
export const paint=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.35,clearcoat:1,clearcoatRoughness:.05,metalness:.15});
export const glass=()=>MC.glass||(MC.glass=new THREE.MeshStandardMaterial({color:0x9cc4dd,roughness:.04,metalness:.85,envMapIntensity:1.4}));
export const clear=()=>MC.clear||(MC.clear=new THREE.MeshStandardMaterial({color:0xcfeaff,roughness:.03,metalness:.4,transparent:true,opacity:.32}));

/* metre ölçekli UV'li kutu (doku gerilmez) */
export function boxG(w,h,d,r=.03){const g=r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)):new THREE.BoxGeometry(w,h,d);triUV(g);return g}
export function triUV(g,s=1){if(g.index)g=g.toNonIndexed();const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let u,v;if(ay>ax&&ay>az){u=p.getX(i);v=p.getZ(i)}else if(ax>az){u=p.getZ(i);v=p.getY(i)}else{u=p.getX(i);v=p.getY(i)}uv[i*2]=u*s;uv[i*2+1]=v*s}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
export function mesh(g,m,x=0,y=0,z=0,p){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o}
/* aynı malzemeli parçaları birleştirir: daha az çizim, daha akıcı oyun */
export function bake(root){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),drop=[];
 root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.userData.keep)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  if(Object.values(g.attributes).some(a=>a.normalized||a.isInterleavedBufferAttribute||a.array.constructor!==Float32Array)){for(const k in g.attributes){const a=g.attributes[k],f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let c=0;c<a.itemSize;c++)f[i*a.itemSize+c]=a.getComponent(i,c);g.setAttribute(k,new THREE.BufferAttribute(f,a.itemSize))}}
  if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const mw=inv.clone().multiply(o.matrixWorld);g.applyMatrix4(mw);if(mw.determinant()<0){const p=g.attributes;for(const a of Object.values(p)){const s=a.itemSize,r=a.array;for(let i=0;i<a.count;i+=3)for(let c=0;c<s;c++){const t=r[(i+1)*s+c];r[(i+1)*s+c]=r[(i+2)*s+c];r[(i+2)*s+c]=t}}}
  const key=o.material;if(!by.has(key))by.set(key,{g:[],cast:o.castShadow});by.get(key).g.push(g);drop.push(o)});
 const out=new THREE.Group();for(const[m,{g,cast}]of by){const o=mesh(mergeGeometries(g),m);o.castShadow=cast&&!m.transparent;out.add(o)}
 const rest=[];root.traverse(o=>{if((o.isMesh&&(o.isSkinnedMesh||o.isInstancedMesh||o.userData.keep))||o.isLight)rest.push(o)});for(const o of rest)out.attach?out.add(o):0;
 return out}

/* ---------- eski nesne tarifleri -> gerçek malzemeli modeller ---------- */
let Mx=[new THREE.Matrix4()],cap=null;
const top=()=>Mx[Mx.length-1],mm=m=>top().multiply(m),TM=new THREE.Matrix4();
const push=()=>Mx.push(top().clone()),pop=()=>Mx.pop(),move=(x,y,z)=>mm(TM.makeTranslation(x,y,z)),rot=(a,v)=>mm(a==='x'?TM.makeRotationX(v):a==='y'?TM.makeRotationY(v):TM.makeRotationZ(v)),scl=(x,y,z)=>mm(TM.makeScale(x,y,z));
const BOX=1,BALL=2,CYL=3,CONE=4,DISC=3,RING=6,sphere=new THREE.SphereGeometry(.5,28,20),torus=new THREE.TorusGeometry(.4,.1,14,36);
const WOODS={0xb97a45:0xd9a878,0x7a4a28:0x9a6a48,0x6b3a1f:0x8a5a3a};
function matOf(c,al,gw){if(al<1)return flat(c,{transparent:true,opacity:al,depthWrite:false});if(gw>.3)return flat(c,{emissive:c,emissiveIntensity:gw*.9});
 if(WOODS[c])return pbr('planks',{tint:WOODS[c],rep:.8,rough:.7});if(c===0xaab4c2)return flat(0xc8d0da,{metalness:.95,roughness:.25});if(c===0xffd25c||c===0xffc61a&&0)return flat(c,{metalness:.9,roughness:.25});return flat(c,{roughness:.48})}
function draw(k,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,al=1,gw=0){
 push();move(x,y,z);if(ry)rot('y',ry);if(rx)rot('x',rx);if(rz)rot('z',rz);let g;
 if(k===BOX)g=boxG(sx,sy,sz,Math.min(sx,sy,sz)*.18);else if(k===CYL)g=new THREE.CylinderGeometry(sx/2,sx/2,sy,30);else if(k===CONE)g=new THREE.CylinderGeometry(sx*.004,sx/2,sy,30);else{g=k===BALL?sphere:torus;scl(sx,sy,sz)}
 const o=mesh(g,matOf(c,al,gw));o.applyMatrix4(top());o.castShadow=al===1;cap.add(o);pop()}
const box=(c,x,y,z,w,h,d,a,b,e)=>draw(BOX,c,x,y,z,w,h,d,a,b,e),ball=(c,x,y,z,w,h=w,d=w,a,b,e)=>draw(BALL,c,x,y,z,w,h,d,a,b,e),cyl=(c,x,y,z,r,h,a,b,e)=>draw(CYL,c,x,y,z,r,h,r,a,b,e),cone=(c,x,y,z,r,h,a,b,e)=>draw(CONE,c,x,y,z,r,h,r,a,b,e),ring=(c,x,y,z,s,a,b,e)=>draw(RING,c,x,y,z,s,s,s,a,b,e);
const legs=(c,w,d,h,t=.16)=>{for(const x of[-w,w])for(const z of[-d,d])box(c,x,h/2,z,t,h,t)},sin=Math.sin,abs=Math.abs,max=Math.max,kid=()=>{};
export function sculpt(f){cap=new THREE.Group();Mx=[new THREE.Matrix4()];f({box,ball,cyl,cone,ring,push,pop,move,rot,scl});return bake(cap)}
/* ================= NESNELER ================= */
const WOOD=0xb97a45,DARK=0x7a4a28,WHITE=0xf7f5ee,METAL=0xaab4c2;
const MODELS={
 bed(){push();rot('y',.95);box(DARK,0,.35,0,1.9,.3,2.8);legs(DARK,.85,1.3,.3);box(DARK,0,1,-1.42,1.9,1.4,.14);box(WHITE,0,.66,0,1.75,.36,2.65);box(0x4f8fe0,0,.88,.45,1.8,.14,1.75);ball(0xffffff,0,.95,-.9,1.2,.3,.65);pop()},
 chair(){push();rot('y',.55);legs(DARK,.55,.55,1);box(WOOD,0,1.07,0,1.35,.16,1.35);for(const x of[-.56,.56])box(DARK,x,1.85,-.6,.15,1.5,.15);box(WOOD,0,2.25,-.6,1.25,.45,.12);box(WOOD,0,1.65,-.6,1.25,.2,.1);ball(0xd9483b,0,1.17,.04,1.1,.14,1.1);pop()},
 table(){legs(DARK,1.2,.7,1.4,.2);box(WOOD,0,1.48,0,2.9,.18,1.9);box(0x4f8fe0,.55,1.65,.1,.4,.16,.4);ball(0xd9483b,-.5,1.75,0,.36)},
 lamp(t){cyl(DARK,0,.1,0,1.2,.2);cyl(METAL,0,1.2,0,.13,2.2);draw(CONE,0xffd25c,0,2.55,0,1.8,1.2,1.8,0,0,0,1,.45);draw(BALL,0xfff6b0,0,2,0,.5,.5,.5,0,0,0,1,1);draw(BALL,0xffe680,0,1.9,0,1.3,.9,1.3,0,0,0,.18+.06*sin(t*3),1)},
 door(t){box(DARK,-.85,1.5,0,.18,3,.3);box(DARK,.85,1.5,0,.18,3,.3);box(DARK,0,3.02,0,1.9,.18,.3);box(0x5ec2f2,0,1.45,-.14,1.5,2.9,.05);
  push();move(-.75,0,0);rot('y',-.35-.3*sin(t*1.4));box(WOOD,.75,1.45,0,1.5,2.88,.12);box(DARK,.75,2.1,.07,1,.9,.04);box(DARK,.75,.8,.07,1,.9,.04);ball(0xffd25c,1.3,1.45,.14,.18);pop()},
 window(){box(0xd98c6a,0,1.6,-.2,3.2,3,.2);box(0x8fd6ff,0,1.7,-.06,1.9,1.7,.05);ball(0xffd23f,.5,2.1,-.03,.4,.4,.05);ball(0xffffff,-.35,1.9,-.02,.8,.3,.05);
  for(const x of[-1,0,1])box(WHITE,x,1.7,.02,.12,1.82,.12);for(const y of[.8,1.7,2.6])box(WHITE,0,y,.02,2.12,.12,.12);box(WHITE,0,.68,.12,2.4,.14,.4);
  for(const s of[-1,1])for(let i=0;i<3;i++)cyl(0xe8548b,s*(1.12+i*.16),1.75,.08+(i%2)*.08,.2,2.1)},
 clock(t){cyl(0xd9483b,0,1.7,0,2.3,.3,PI/2);cyl(WHITE,0,1.7,.1,1.95,.2,PI/2);
  for(let i=0;i<12;i++){const a=i*PI/6;ball(0x22345a,sin(a)*.8,1.7+Math.cos(a)*.8,.22,i%3?.07:.14)}
  for(const[l,w,v,c]of[[.75,.06,1.2,0x22345a],[.5,.1,.1,0xd9483b]]){push();move(0,1.7,.26);rot('z',-t*v);box(c,0,l/2,0,w,l,.04);pop()}ball(0x22345a,0,1.7,.3,.14);
  for(const s of[-1,1]){ball(0xffd25c,s*.75,2.85,0,.6,.4,.5);box(METAL,s*.6,.55,0,.13,.6,.13,0,0,s*.5)}},
 television(t){box(DARK,0,.45,0,3,.7,1);box(0x22262e,0,1.9,0,2.8,1.75,.18);draw(BOX,0x6fc6f2,0,1.9,.1,2.6,1.56,.02,0,0,0,1,.8);
  draw(BALL,0xffd23f,sin(t)*.9,2.3,.13,.35,.35,.02,0,0,0,1,1);draw(BALL,0x3fae5a,-.5,1.3,.12,1.7,.7,.02,0,0,0,1,1);draw(BALL,0x2f9149,.7,1.25,.13,1.4,.6,.02,0,0,0,1,1);box(METAL,0,.9,0,.3,.3,.1)},
 cup(t){cyl(0x4f8fe0,0,.75,0,1.4,1.5);cyl(0x7a4a28,0,1.52,0,1.2,.02);ring(0x4f8fe0,.75,.75,0,1);cyl(WHITE,0,.02,0,2.2,.08);
  for(let i=0;i<5;i++){const h=(t*.5+i/5)%1;draw(BALL,0xffffff,sin(h*6+i)*.25,1.7+h*1.3,0,.25,.35,.25,0,0,0,.45*(1-h),1)}},
 sofa(){legs(DARK,1.35,.55,.25);box(0x8b5cf6,0,.55,0,3.1,.6,1.4);box(0x8b5cf6,0,1.3,-.55,3.1,1.2,.35);for(const s of[-1,1]){box(0x7444d6,s*1.55,.95,0,.4,.75,1.45);cyl(0x7444d6,s*1.55,1.32,0,.42,1.45,PI/2);ball(0xa17df8,s*.67,.93,.12,1.35,.35,1.1)}ball(0xffb02e,-.85,1.3,-.2,.7,.7,.3)},

 book(){push();move(0,1.3,0);rot('x',-.15);box(0xd9483b,0,0,-.12,2.7,1.9,.12);for(const s of[-1,1]){box(WHITE,s*.64,0,0,1.25,1.74,.14,0,s*-.14);for(let i=0;i<6;i++)box(0x8b98ad,s*.64,.6-i*.24,.085+.005,.9,.05,.02,0,s*-.14)}box(0xffd23f,.05,-1,0,.12,.4,.03);pop()},
 pencil(){push();move(0,1.5,0);rot('z',-.75);cyl(0xffc61a,0,0,0,.55,2.2);cyl(0xe0a800,0,0,.2,.2,2.2);cone(0xe8bd8a,0,1.35,0,.55,.5);cone(0x333333,0,1.55,0,.18,.17);cyl(METAL,0,-1.2,0,.58,.25);cyl(0xf19a9a,0,-1.47,0,.55,.3);pop()},
 bag(){box(0xd9483b,0,1.1,0,1.8,1.9,.95);cyl(0xd9483b,0,2.05,0,.95,1.8,0,0,PI/2);box(0xffb02e,0,.75,.52,1.4,.95,.18);box(METAL,0,1.14,.63,1.2,.06,.04);ball(0x333333,.55,1.09,.67,.13);ring(0x22345a,0,2.55,0,.8);for(const s of[-1,1])box(0x22345a,s*.55,1.3,-.55,.25,1.7,.12)},
 ruler(){push();move(0,1.4,0);rot('z',.3);box(0xffd23f,0,0,0,3.4,.65,.12);for(let i=0;i<=30;i++){const h=i%10?(i%5?.13:.21):.3;box(0x22345a,-1.6+i*.1066,.32-h/2,.07,.022,h,.02)}pop()},
 eraser(){push();move(0,1.2,0);rot('z',.2);box(0xf77fa0,-.35,0,0,1.5,.85,.75);box(0x4f8fe0,.75,0,0,.8,.85,.75);box(WHITE,.2,0,0,.55,.9,.8);pop();for(let i=0;i<7;i++)ball(0xf77fa0,-1+i*.21,.08+(i%2)*.04,.5+sin(i*7)*.25,.14,.09,.1)},
 board(){for(const s of[-1,1])box(DARK,s*1.3,.55,-.1,.14,1.2,.14);box(WOOD,0,1.95,-.05,3.4,2.1,.14);box(0x2f6b4f,0,1.95,.04,3.15,1.85,.04);box(WOOD,0,.92,.2,3.2,.1,.3);box(WHITE,-.8,1.02,.22,.4,.09,.09);
  ring(WHITE,.8,2.2,.08,.65);box(WHITE,-.7,2.3,.08,.9,.05,.01);box(WHITE,-.5,1.95,.08,1.3,.05,.01);box(WHITE,-.8,1.6,.08,.7,.05,.01)},
 scissors(t){const a=.22+.2*abs(sin(t*2));push();move(0,1.5,0);for(const s of[-1,1]){push();rot('z',s*a);box(METAL,0,.6,s*.04,.2,1.25,.07);cone(METAL,0,1.37,s*.04,.2,.3);box(0xd9483b,0,-.3,s*.04,.19,.6,.12);ring(0xd9483b,s*.14,-.9,s*.04,.8);pop()}ball(DARK,0,0,.12,.18);pop()},
 globe(t){cyl(DARK,0,.12,0,1.4,.22);cyl(WOOD,0,.45,0,.18,.6);ring(0xffc61a,0,1.75,0,2.45,0,0,0);
  push();move(0,1.75,0);rot('z',.4);rot('y',t*.6);ball(0x2f8fdd,0,0,0,1.8);
  for(const[a,b,s]of[[0,.5,.8],[.6,.1,.55],[2.2,.6,.6],[2.6,-.3,.7],[4.1,.2,.9],[4.6,-.6,.45],[5.3,.7,.5]]){push();rot('y',a);rot('x',-b);ball(0x46b35a,0,0,.8,s,s*.75,.24);pop()}pop()},
 crayon(){for(const[c,x,a]of[[0xd9483b,-.8,.25],[0x22a95b,0,0],[0x3b82f6,.8,-.25]]){push();move(x,1.2,0);rot('z',a);cyl(c,0,0,0,.55,1.8);cyl(WHITE,0,-.1,0,.57,1);cyl(c,0,-.1,0,.58,.7);cone(c,0,1.15,0,.45,.5);pop()}},
 notebook(){push();move(0,1.5,0);rot('y',.25);box(0x22a95b,0,0,0,1.9,2.5,.22);box(WHITE,.05,0,-.01,1.9,2.4,.2);box(0x22a95b,0,0,.13,1.9,2.5,.05);box(WHITE,.1,.55,.17,1.1,.55,.03);for(let i=0;i<2;i++)box(0x8b98ad,.1,.63-i*.18,.19,.8,.04,.02);for(let i=0;i<10;i++)ring(METAL,-.95,1.05-i*.233,0,.3,PI/2);pop()},

 run(t){const a=sin(t*9);kid({y:abs(a)*.15,lean:.3,lL:a*.9,lR:-a*.9,kL:max(0,-a)*1.4+.2,kR:max(0,a)*1.4+.2,aL:-a*1.1-.3,aR:a*1.1-.3});for(let i=0;i<4;i++){const h=(t*2+i/4)%1;draw(BALL,0xffffff,sin(i*9)*.3,.15+h*.3,-.5-h*1.5,.3,.2,.3,0,0,0,.7*(1-h),1)}},
 jump(t){const u=(t*.9)%1,h=u<.25?0:sin((u-.25)/.75*PI),c=u<.25?sin(u/.25*PI):0;kid({y:h*1.1-c*.25,lL:-c*.7-h*.3,lR:-c*.7-h*.3,kL:c*1.4+h*.6,kR:c*1.4+h*.6,sL:.2+h*2.5,sR:.2+h*2.5,mouth:.12})},
 sit(){push();box(DARK,0,.3,-.55,.14,.6,.14);for(const x of[-.55,.55])for(const z of[-.6,.3])box(DARK,x,.32,z,.14,.65,.14);box(WOOD,0,.68,-.15,1.3,.14,1.1);box(WOOD,0,1.5,-.66,1.3,1.6,.12);kid({y:-.02,z:-.1,lL:-PI/2,lR:-PI/2,kL:PI/2,kR:PI/2,aL:-.6,aR:-.6});pop()},
 walk(t){const a=sin(t*4);push();rot('y',.9);kid({y:abs(a)*.05,lL:a*.55,lR:-a*.55,kL:max(0,-a)*.6,kR:max(0,a)*.6,aL:-a*.5,aR:a*.5});pop();for(let i=0;i<6;i++){push();rot('y',.9);ball(0x8b98ad,(i%2?-.2:.2),.02,-.3-((t*.9+i*.45)%2.7),.2,.02,.34);pop()}},
 sleep(t){box(DARK,0,.15,0,3,.3,1.6);box(WHITE,0,.38,0,2.9,.2,1.5);ball(0xffffff,-1,.55,-.1,.8,.3,1.2);push();rot('x',0);kid({lie:1,eyes:0,sL:.08,sR:.08,mouth:.05});pop();box(0x4f8fe0,.5,.92,0,1.55,.24,1.3);
  for(let i=0;i<3;i++){const h=(t*.35+i/3)%1;push();move(-.6+h*.9,1.3+h*1.7,.3);scl(.5+h,.5+h,.5+h);box(0x6a4fd0,0,.14,0,.28,.06,.06);box(0x6a4fd0,0,0,0,.06,.36,.06,0,0,-.75);box(0x6a4fd0,0,-.14,0,.28,.06,.06);pop()}},
 clap(t){const o=abs(sin(t*6));kid({aL:-1.45,aR:-1.45,sL:-.55+o*.7,sR:-.55+o*.7,mouth:.12});if(o<.25)for(let i=0;i<6;i++){const a=i*PI/3;ball(0xffd23f,sin(a)*.4,1.65+Math.cos(a)*.4,.75,.1)}},
 wave(t){kid({sR:2.5+sin(t*7)*.35,head:0,mouth:.12})},
 dance(t){const a=sin(t*5);push();move(a*.35,0,0);kid({y:abs(a)*.12,turn:sin(t*2.5)*.7,sL:1.5+a,sR:1.5-a,lL:max(0,a)*-.6,lR:max(0,-a)*-.6,kL:max(0,a),kR:max(0,-a),mouth:.12});pop();
  for(let i=0;i<4;i++){const h=(t*.4+i/4)%1,x=(i%2?1:-1)*(1.1+sin(t+i)*.2),c=[0xe8548b,0x8b5cf6,0x22a95b,0xf28c28][i];ball(c,x,.8+h*2.4,0,.25,.18,.18);box(c,x+.11,1.03+h*2.4,0,.05,.42,.05)}},
 eat(t){const b=(sin(t*4)+1)/2;kid({aR:-1-b*.95,sR:-.25-b*.2,aL:-.4,mouth:.05+b*.12});ball(0xd9483b,.22-b*.1,1.35+b*.62,.62,.34);cyl(DARK,.22-b*.1,1.56+b*.62,.62,.04,.12)},
 drink(t){const b=(sin(t*2)+1)/2;kid({aR:-1.1-b*.9,aL:-1.1-b*.9,sR:-.35,sL:-.35,head:-b*.35,eyes:1-b*.8});push();move(0,1.45+b*.55,.6);rot('x',-b*.9);cyl(0x6fc6f2,0,0,0,.32,.44);cyl(WHITE,0,.1,0,.34,.06);cyl(0xe8548b,0,.3,0,.05,.4);pop()},

 apple(){ball(0xd9342b,-.28,1.2,0,1.5,1.7,1.6);ball(0xe2453a,.28,1.2,0,1.5,1.7,1.6);cyl(DARK,0,2.15,0,.14,.55,0,0,-.2);ball(0x46b35a,.35,2.25,0,.7,.14,.38,0,0,.35)},
 banana(){for(let i=0;i<15;i++){const u=i/14-.5,s=.72-u*u*1.6;ball(0xffd61f,u*2.8,1+u*u*3.2,0,s*.8,s,s)}cyl(DARK,1.48,1.87,0,.16,.3,0,0,-.7);ball(DARK,-1.44,1.8,0,.16)},
 ball(t){const h=abs(sin(t*2.5));push();move(0,.8+h*1.3,0);rot('y',t);ball(0xf7f5ee,0,0,0,1.6);for(let i=0;i<6;i++){push();rot('y',i*PI/3);ball([0xd9483b,0x3b82f6,0xffc61a][i%3],0,0,.62,.5,1.15,.4);pop()}pop()},
 cat(t){const C=0xf2953d;ball(C,0,.85,-.2,1.2,1.3,1.5);ball(WHITE,0,.85,.4,.7,.85,.4);ball(C,0,1.9,.3,1.15,1,1);for(const s of[-1,1]){cone(C,s*.34,2.45,.3,.42,.55,0,0,s*-.3);cone(0xf19a9a,s*.33,2.42,.39,.22,.35,0,0,s*-.3);ball(0x2e7d32,s*.22,2,.76,.17,.2,.1);ball(0x111111,s*.22,2,.81,.06,.17,.04);ball(C,s*.32,.16,.55,.35,.3,.55);for(const k of[-.08,.08])box(0x444444,s*.55,1.78+k,.72,.55,.018,.018,0,0,s*k*2)}
  ball(WHITE,0,1.74,.74,.45,.3,.25);ball(0xd9607a,0,1.84,.86,.13,.09,.08);for(let i=0;i<10;i++){const u=i/9;ball(C,.35+sin(u*2)*.6,.35+u*1.5,-.8-sin(u*3+t*2)*.25,.28)}},
 dog(t){const C=0xc98d55;ball(C,0,1,-.3,1.3,1.1,1.8);for(const x of[-.4,.4])for(const z of[-.9,.3]){cyl(C,x,.4,z,.3,.8);ball(WHITE,x,.08,z+.08,.34,.2,.44)}ball(C,0,1.9,.55,1.2,1.1,1.1);ball(0xf0d2ac,0,1.7,1.05,.7,.5,.65);ball(0x222222,0,1.84,1.37,.25,.18,.18);
  for(const s of[-1,1]){ball(DARK,s*.63,1.85,.45,.3,.85,.5,0,0,s*.25);ball(0x222222,s*.24,2.13,1.02,.14)}ball(0xe8548b,0,1.43,1.22,.28,.1,.35,.35);ring(0xd9483b,0,1.45,.45,1,PI/2-.3);push();move(0,1.35,-1.1);rot('z',sin(t*9)*.6);cyl(C,0,.4,0,.2,.85,-.5);pop()},
 fish(t){push();move(sin(t)*.5,1.6+sin(t*2)*.15,0);rot('y',Math.cos(t)*.3);ball(0xf2783d,0,0,0,2,1.25,.75);ball(WHITE,.1,0,0,.35,1.22,.77);push();move(-.95,0,0);rot('y',sin(t*7)*.4);cone(0xf2a33d,-.35,0,0,1,.75,0,0,-PI/2);pop();cone(0xf2a33d,-.1,.72,0,.6,.5);
  for(const s of[-1,1]){ball(0xffffff,.6,.18,s*.3,.34,.34,.18);ball(0x111111,.66,.18,s*.38,.16,.16,.1)}ball(0x8c2f39,.97,-.18,0,.12,.1,.3);pop();for(let i=0;i<5;i++){const h=(t*.4+i/5)%1;draw(BALL,0xffffff,1.4+sin(i*4+t)*.2,1.7+h*1.6,0,.2,.2,.2,0,0,0,.7,1)}},
 tree(){cyl(DARK,0,.8,0,.6,1.6);cyl(DARK,.35,1.6,0,.25,.8,0,0,-.7);for(const[x,y,z,s,c]of[[0,2.55,0,1.9,0x3b9e4c],[-.85,2.15,.1,1.3,0x46b35a],[.85,2.2,0,1.35,0x348c43],[0,3.2,0,1.3,0x52c066],[.2,2.2,.6,1.2,0x46b35a]])ball(c,x,y,z,s);
  for(const[x,y,z]of[[-.6,2.6,.85],[.5,2.9,.75],[.9,2.1,.65],[-.1,2,1.1]])ball(0xd9342b,x,y,z,.24)},
 car(t){const x=sin(t*1.5)*.25;push();move(x,0,0);rot('y',-.45);box(0xd9342b,0,.85,0,3,.7,1.5);box(0xd9342b,-.2,1.52,0,1.6,.75,1.4);box(0x8fd6ff,-.2,1.55,0,1.4,.55,1.43);box(0x8fd6ff,-.2,1.55,0,1.63,.55,1.2);box(0xd9342b,-.2,1.55,0,.14,.6,1.45);
  for(const a of[-.95,.95])for(const z of[-.75,.75]){cyl(0x222222,a,.45,z,.85,.35,PI/2);push();move(a,.45,z*1.26);rot('z',-t*3);box(METAL,0,0,0,.45,.09,.03);box(METAL,0,0,0,.09,.45,.03);pop()}
  for(const z of[-.45,.45]){ball(0xfff2a8,1.5,.92,z,.15,.28,.28);ball(0xf28c28,-1.5,.92,z,.1,.2,.28)}pop()},
 sun(t){push();move(0,1.85,0);draw(BALL,0xffc61a,0,0,0,1.8,1.8,.8,0,0,0,1,.55);for(let i=0;i<12;i++){push();rot('z',i*PI/6+t*.4);cone(0xffa51a,0,1.35+(i%2)*.06,0,.35,.6);pop()}
  for(const s of[-1,1]){ball(0x5a3825,s*.3,.2,.4,.15,.22,.1);ball(0xf28c28,s*.52,-.15,.36,.25,.16,.1)}ball(0x8c2f39,0,-.3,.4,.55,.2,.1);pop()},
 house(){box(0xffe0a3,0,.95,0,2.4,1.9,1.8);for(let i=0;i<9;i++){const w=2.8*(1-i/9);box(0xc94b3b,0,1.98+i*.13,0,w,.14,2.1)}box(DARK,0,.6,.93,.6,1.2,.08);ball(0xffd25c,.18,.6,.99,.1);for(const s of[-1,1]){box(WHITE,s*.75,1.15,.92,.62,.62,.05);box(0x6fc6f2,s*.75,1.15,.95,.5,.5,.03);box(WHITE,s*.75,1.15,.98,.05,.5,.02)}box(0x9c4a3a,.75,2.65,-.3,.3,.8,.3)}
};



MODELS.banana=()=>{};MODELS.clock2=0;
export const OLD=MODELS;
export const old=k=>{const o=sculpt(()=>MODELS[k](1.2));return o};

/* ---------- gökyüzü ---------- */
const SKY={day:{top:0x1e6fd8,hor:0xc4e2f8,sun:[.5,.62,.45],sc:0xfff1d8,si:3.6,cloud:0xffffff,cs:0xb9cbdc,fog:0xcfe2ee,env:.75},
 sunset:{top:0x3d6fb0,hor:0xffcf9a,sun:[.72,.30,.35],sc:0xffc88a,si:3.7,cloud:0xffe6cc,cs:0xb58a93,fog:0xf0cfae,env:.8}};
let pm,skyMesh,skyScene;
export function setSky(k){const s=SKY[k];const d=new V3(...s.sun).normalize();
 if(!skyMesh){skyScene=new THREE.Scene();skyMesh=new THREE.Mesh(new THREE.SphereGeometry(100,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:new THREE.Color},h:{value:new THREE.Color},d:{value:new V3},sc:{value:new THREE.Color},cl:{value:new THREE.Color},cs:{value:new THREE.Color}},
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;uniform vec3 t,h,d,sc,cl,cs;float H(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float N(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
  float F(vec2 q){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*N(q);q=mat2(1.6,1.2,-1.2,1.6)*q;a*=.5;}return s;}
  void main(){vec3 n=normalize(p);float y=max(n.y,0.);vec3 c=mix(h,t,pow(y,.48));float s=max(dot(n,d),0.);c+=sc*(pow(s,900.)*14.+pow(s,60.)*.28+pow(s,8.)*.16);
  if(n.y>.02){vec2 q=n.xz/(n.y+.16)*1.15;float f=F(q+F(q*.6)*.9),m=smoothstep(.50,.78,f)*smoothstep(.02,.16,n.y);float l=clamp((f-F(q+d.xz*.16))*5.+.62,0.,1.);c=mix(c,mix(cs,cl*1.12,l)+sc*pow(s,12.)*.25,m*.94);}
  gl_FragColor=vec4(c,1.);}`}));skyScene.add(skyMesh);skyRT=new THREE.WebGLCubeRenderTarget(1024,{type:THREE.HalfFloatType,generateMipmaps:false});pm=new THREE.PMREMGenerator(renderer)}
 const u=skyMesh.material.uniforms;u.t.value.set(s.top);u.h.value.set(s.hor);u.d.value.copy(d);u.sc.value.set(s.sc);u.cl.value.set(s.cloud);u.cs.value.set(s.cs);
 const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;new THREE.CubeCamera(.1,200,skyRT).update(renderer,skyScene);if(envRT)envRT.dispose();envRT=pm.fromScene(skyScene,0,.1,200);renderer.toneMapping=tm;
 scene.background=skyRT.texture;scene.environment=envRT.texture;scene.environmentIntensity=s.env;scene.fog=new THREE.Fog(s.fog,55,230);sun.color.set(s.sc);sun.intensity=s.si;sun.userData.d=d}

/* ---------- başlat ---------- */
export function init(canvas){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(50,1,.3,420);
 sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=c.bottom=-26;c.right=c.top=26;c.near=1;c.far=130;sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
}
export function aimSun(x,z){const t=52/2048;x=Math.round(x/t/8)*t*8;z=Math.round(z/t/8)*t*8;sun.target.position.set(x,0,z);sun.position.copy(sun.userData.d).multiplyScalar(60).add(sun.target.position)}

/* ---------- zemin ---------- */
export const WORLD=170;let mask;
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
export function hill(x,z){const r=Math.hypot(x,z*1.03);const k=Math.max(0,(r-64)/46);if(!k)return 0;const s=Math.min(1,k);return s*s*(3-2*s)*(9+7*Math.sin(x*.045+1)*Math.cos(z*.05)+5*Math.sin(x*.021-z*.03))+k*k*2.2}
export function ground(paintMask){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,1024);const S=1024/WORLD;g.setTransform(S,0,0,S,512,512);g.globalCompositeOperation='lighter';paintMask(g);
 const b=document.createElement('canvas');b.width=b.height=1024;const bg=b.getContext('2d');bg.filter='blur(2px)';bg.drawImage(c,0,0);
 mask=new THREE.CanvasTexture(b);mask.flipY=false;mask.anisotropy=4;
 const geo=new THREE.PlaneGeometry(420,420,140,140).rotateX(-PI/2);const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hill(p.getX(i),p.getZ(i)));geo.computeVertexNormals();
 const m=new THREE.MeshStandardMaterial({roughness:.95,map:TX.grass_c,normalMap:TX.grass_n});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{mk:{value:mask},cC:{value:TX.cobble_c},cN:{value:TX.cobble_n},pC:{value:TX.paving_c},pN:{value:TX.paving_n}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 wp;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 wp;uniform sampler2D mk,cC,cN,pC,pN;vec3 gK;'+NOISE)
   .replace('#include <map_fragment>',`vec2 mu=wp/${WORLD}.+.5;gK=texture2D(mk,mu).rgb;float e=n2(wp*2.2)*.5+n2(wp*7.)*.25;gK=smoothstep(.28,.62,gK+(e-.37)*.55*step(.02,gK));
    vec3 ga=texture2D(map,wp*.22).rgb,gb=texture2D(map,wp*.061+.3).rgb;float gl=dot(mix(ga,gb,.45),vec3(.3,.6,.1));float v=n2(wp*.09)*.6+n2(wp*.5)*.4;
    vec3 gr=mix(vec3(.085,.17,.03),vec3(.20,.30,.055),v)*(.45+gl*4.2);
    vec3 co=texture2D(cC,wp*.33).rgb*vec3(1.05,1.,.93),pv=texture2D(pC,wp*.28).rgb*vec3(1.5,1.42,1.3),sd=mix(vec3(.50,.37,.22),vec3(.62,.48,.30),v)*(.55+gl*2.6);
    vec3 k=mix(gr,sd,gK.b);k=mix(k,pv,gK.g);k=mix(k,co,gK.r);diffuseColor.rgb=k;`)
   .replace('#include <normal_fragment_maps>',`{vec3 a=texture2D(normalMap,wp*.22).xyz*2.-1.,b=texture2D(cN,wp*.33).xyz*2.-1.,c=texture2D(pN,wp*.28).xyz*2.-1.;vec3 t=mix(mix(a*vec3(.9,.9,1.),c,gK.g),b*vec3(1.3,1.3,1.),gK.r);normal=normalize(normal*t.z+(viewMatrix*vec4(t.x,0.,-t.y,0.)).xyz);}`)};
 const o=new THREE.Mesh(geo,m);o.receiveShadow=true;scene.add(o);return o}

/* ---------- çimen (karakterin çevresinde sürekli yenilenir) ---------- */
export let grass;const gC={value:new THREE.Vector2()};
export function makeGrass(n=26000,R=46){
 const g=new THREE.InstancedBufferGeometry();const P=[],U=[],I=[];const K=3;
 for(let i=0;i<=K;i++){const y=i/K,w=.034*(1-y*.92);P.push(-w,y,0,w,y,0);U.push(0,y,1,y);if(i<K){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);
 const o=new Float32Array(n*4);for(let i=0;i<n;i++){o[i*4]=rnd()*R;o[i*4+1]=rnd()*R;o[i*4+2]=rnd()*6.28;o[i*4+3]=.5+rnd()*.9}
 g.setAttribute('o',new THREE.InstancedBufferAttribute(o,4));g.instanceCount=n;
 const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{mk:{value:mask},T:uTime,gC});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 o;uniform sampler2D mk;uniform float T;uniform vec2 gC;varying vec3 gc;'+NOISE)
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
   .replace('#include <begin_vertex>',`vec2 w=mod(o.xy-gC,${R}.)-${R/2}.+gC;vec3 k=texture2D(mk,w/${WORLD}.+.5).rgb;float ds=length(w-gC);
    float cl=n2(w*.35)*.75+n2(w*1.7)*.5;float hh=o.w*(.16+.26*cl)*(1.-smoothstep(.12,.3,max(k.r,max(k.g,k.b))))*(1.-smoothstep(${R*.33},${R*.49},ds))*step(length(w),63.);
    float y=position.y,ca=cos(o.z),sa=sin(o.z);float wd=sin(T*1.7+w.x*.35+w.y*.22)*.5+sin(T*3.1+w.x*1.3)*.2;
    vec2 ln=vec2(sa,ca)*.35+vec2(wd,.3*wd)*.55;float pu=smoothstep(.9,.2,ds)*.8;ln+=normalize(w-gC+.001)*pu;
    vec3 transformed=vec3(position.x*ca*(1.+ds*.05),y*hh,-position.x*sa*(1.+ds*.05));transformed.xz+=ln*y*y*hh;transformed.xz+=w;
    float v=n2(w*.09)*.6+n2(w*.5)*.4;gc=mix(vec3(.10,.20,.035),vec3(.30,.42,.09),v*.7+o.w*.3)*mix(.42,1.25,y);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 gc;').replace('#include <map_fragment>','diffuseColor.rgb=gc;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 if(grass)scene.remove(grass);grass=new THREE.Mesh(g,m);grass.frustumCulled=false;grass.receiveShadow=true;grass.userData.n=n;scene.add(grass)}
export const grassAt=(x,z)=>gC.value.set(x,z);

/* ---------- ağaçlar ---------- */
function leafTex(pine){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
 if(pine){g.translate(128,128);for(let b=0;b<7;b++){g.save();g.rotate(b*.9);for(let i=0;i<46;i++){const y=i*2.6;for(const k of[-1,1]){g.strokeStyle=`hsl(${105+r()*25},${32+r()*18}%,${20+r()*22}%)`;g.lineWidth=2.6;g.beginPath();g.moveTo(0,y);g.lineTo(k*(26-i*.42),y+13);g.stroke()}}g.restore()}}
 else for(let i=0;i<95;i++){const a=r()*6.28,d=Math.sqrt(r())*96;g.save();g.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);g.rotate(r()*6.28);const L=62-d*.0,l=26+r()*26;g.fillStyle=`hsl(${78+r()*32},${42+r()*20}%,${l}%)`;g.beginPath();g.moveTo(0,-19);g.quadraticCurveTo(14,-3,0,19);g.quadraticCurveTo(-14,-3,0,-19);g.fill();g.strokeStyle=`hsla(80,40%,${l+16}%,.8)`;g.lineWidth=1.2;g.beginPath();g.moveTo(0,-16);g.lineTo(0,17);g.stroke();g.restore()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function leafMat(pine){const m=new THREE.MeshStandardMaterial({map:leafTex(pine),alphaTest:.42,side:THREE.DoubleSide,roughness:.75});
 m.onBeforeCompile=s=>{s.uniforms.T=uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float T;varying float ao;attribute float aoA;').replace('#include <begin_vertex>','#include <begin_vertex>\nao=aoA;{float ph=instanceMatrix[3][0]+instanceMatrix[3][2];transformed.x+=sin(T*1.3+ph+position.y)*.05*position.y*.3;transformed.y+=sin(T*2.6+position.x*3.+ph)*.03;}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float ao;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=ao*vec3(1.22,1.2,.95);').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m}
function crown(blobs,n,size,pine){const G=crown1(blobs,n,size,pine);G.userData.far=crown1(blobs,Math.round(n*.3),size*1.75,pine);return G}
function crown1(blobs,n,size,pine){const P=[],N=[],U=[],O=[];const q=new THREE.Quaternion,a=new V3,b=new V3,c=new V3,e=new THREE.Euler;
 for(let i=0;i<n;i++){const B=blobs[i%blobs.length];const th=rnd()*6.28,ph=Math.acos(1-2*rnd()),r=Math.cbrt(.35+.65*rnd());const d=new V3(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th));const p=new V3(B[0],B[1],B[2]).addScaledVector(d,B[3]*r*.92);
  e.set(pine?-1.1+rnd()*.5:rnd()*6.28,rnd()*6.28,rnd()*6.28);q.setFromEuler(e);const s=size*(.75+rnd()*.5);a.set(s,0,0).applyQuaternion(q);b.set(0,s,0).applyQuaternion(q);
  const nn=d.clone().multiplyScalar(.8).add(new V3(0,.45,0)).normalize(),o=.38+.72*Math.pow(r,2.5)*(.62+.38*(d.y*.5+.5));
  for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){c.copy(p).addScaledVector(a,x/2).addScaledVector(b,y/2);P.push(c.x,c.y,c.z);N.push(nn.x,nn.y,nn.z);U.push(x/2+.5,y/2+.5);O.push(o)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aoA',new THREE.Float32BufferAttribute(O,1));return g}
function limb(ax,ay,az,bx,by,bz,r0,r1){const a=new V3(ax,ay,az),b=new V3(bx,by,bz),L=a.distanceTo(b);const g=new THREE.CylinderGeometry(r1,r0,L,9,3,true).translate(0,L/2,0);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.max(1,Math.round(r0*5)),u.getY(i)*L*.5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize()));return g.translate(ax,ay,az)}
export function makeTrees(list,far){
 const bark=pbr('bark',{rep:1,ns:1.4}),lm=leafMat(false),pmt=leafMat(true);
 const kinds=[
  {t:[limb(0,-.1,0,.05,1.5,0,.27,.19),limb(.05,1.45,0,-.1,2.9,.1,.19,.09),limb(.05,1.5,0,.8,2.6,.2,.11,.05),limb(0,1.7,0,-.75,2.7,-.3,.1,.05),limb(0,1.9,0,.1,2.9,-.8,.09,.04)],l:crown([[0,3.3,0,1.15],[.85,2.75,.25,.85],[-.85,2.85,-.3,.9],[.1,2.9,-.85,.8],[-.15,2.7,.85,.85],[.1,4.05,0,.75]],330,.85),m:lm},
  {t:[limb(0,-.1,0,-.05,2,0,.2,.15),limb(-.05,1.95,0,0,4.2,0,.15,.05),limb(0,2.1,0,.5,3,.3,.08,.03),limb(0,2.4,0,-.5,3.3,-.2,.08,.03)],l:crown([[0,3.1,0,.95],[0,4.1,0,.95],[.1,5,0,.7],[.45,3.4,.3,.7],[-.45,3.6,-.25,.7]],300,.78),m:lm},
  {t:[limb(0,-.1,0,0,5.4,0,.2,.03)],l:(()=>{const g=[];for(let i=0;i<8;i++){const y=1.1+i*.58,r=1.55*(1-i/8.6);g.push(...[0,1,2,3,4,5].map(k=>[Math.cos(k*1.05+i)*r*.55,y,Math.sin(k*1.05+i)*r*.55,r*.52]))}return crown(g,400,.95,true)})(),m:pmt}];
 const all=[...list,...far],mt=new THREE.Matrix4,q=new THREE.Quaternion,cl=new THREE.Color;
 for(const[near,L]of[[1,list],[0,far]])kinds.forEach((k,ki)=>{const S=L.filter(t=>t.k===ki);if(!S.length)return;const tr=new THREE.InstancedMesh(mergeGeometries(k.t),bark,S.length),lf=new THREE.InstancedMesh(near?k.l:k.l.userData.far,k.m,S.length);
  S.forEach((t,i)=>{q.setFromAxisAngle(new V3(0,1,0),t.x*7);mt.compose(new V3(t.x,hill(t.x,t.z)-(near?0:.4),t.z),q,new V3(t.s,t.s*(.92+(i%5)*.05),t.s));tr.setMatrixAt(i,mt);lf.setMatrixAt(i,mt);lf.setColorAt(i,cl.setHSL(.22+(i*37%10)*.008,.12,.62+(i*13%10)*.03))});
  for(const o of[tr,lf]){o.castShadow=!!near;o.receiveShadow=true;scene.add(o)}if(near)lf.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:k.m.map,alphaTest:.42,side:THREE.DoubleSide})})}
export function makeFlowers(list){const mk=c=>{const g=[],col=(q,h)=>{const n=q.attributes.position.count,a=new Float32Array(n*3),k=new THREE.Color(h);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);q.setAttribute('color',new THREE.BufferAttribute(a,3));return q};
  g.push(col(new THREE.CylinderGeometry(.008,.012,.34,5).translate(0,.17,0),0x3f7a2a));for(let i=0;i<7;i++)g.push(col(new THREE.SphereGeometry(.05,5,3).scale(1,.22,.6).translate(.055,0,0).rotateZ(.25).rotateY(i*.8976).translate(0,.34,0),c));g.push(col(new THREE.SphereGeometry(.028,6,4).translate(0,.352,0),0xf2b61c));for(const s of[-1,1])g.push(col(new THREE.SphereGeometry(.05,6,4).scale(1.3,.15,.5).translate(s*.06,.12,0),0x4f8f33));return mergeGeometries(g)};
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),mt=new THREE.Matrix4;[0xffffff,0xf2c21c,0xd8405e,0x8a63c9].forEach((c,k)=>{const L=list.filter((_,i)=>i%4===k),o=new THREE.InstancedMesh(mk(c),m,L.length);L.forEach((f,i)=>{const s=.9+rnd()*.7;mt.makeRotationY(rnd()*6).scale(new V3(s,s,s)).setPosition(f.x,0,f.z);o.setMatrixAt(i,mt)});o.receiveShadow=true;scene.add(o)})}

/* ---------- yapılar ---------- */
export function sign(txt,w=2.6,h=.62,bg='#8a5a34',fg='#fff6e0'){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,c.height);g.strokeStyle='#0004';for(let i=0;i<14;i++){g.beginPath();g.moveTo(0,i*c.height/14+3*Math.sin(i));g.bezierCurveTo(170,i*c.height/14+6,340,i*c.height/14-6,512,i*c.height/14);g.stroke()}
 g.fillStyle=fg;g.font=`900 ${c.height*.66}px "Arial Rounded MT Bold",Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,c.height*.54,480);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const o=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.7}));o.castShadow=false;return o}
function gable(w,d,rise,over=.45){/* iki kiremit yüzeyi */const g=new THREE.Group(),L=Math.hypot(w/2+over,rise*(w/2+over)/(w/2)),a=Math.atan2(rise,w/2);
 for(const s of[-1,1]){const b=boxG(L,.14,d+over*2,.02);const o=mesh(b,pbr('roof',{rep:.42,rough:.8,ns:1.5,tint:0xffd9c8}));const p=b.attributes.position,u=b.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getZ(i),p.getX(i));o.rotation.z=-s*a;o.position.set(s*(w/2+over)/2,rise-(rise*(w/2+over)/(w/2))/2+.07,0);g.add(o)}
 mesh(new THREE.CylinderGeometry(.13,.13,d+over*2,10).rotateX(PI/2),flat(0xa04a2c,{roughness:.85}),0,rise+.12,0,g);return g}
function tri(w,rise,mat){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,rise);const g=new THREE.ShapeGeometry(s);const m=mat.clone();m.side=THREE.DoubleSide;return new THREE.Mesh(g,m)}
export function windowG(w=1.1,h=1.2,sill=true){const g=new THREE.Group(),f=flat(0xf6f3ea,{roughness:.55});mesh(boxG(w,h,.05,0),glass(),0,0,0,g);for(const x of[-w/2,0,w/2])mesh(boxG(x?.1:.05,h+.1,.12,.01),f,x,0,.02,g);for(const y of[-h/2,0,h/2])mesh(boxG(w+.1,y?.1:.05,.12,.01),f,0,y,.02,g);if(sill)mesh(boxG(w+.3,.08,.26,.02),f,0,-h/2-.06,.08,g);return g}
export function doorG(w=1.1,h=2.1,c=0x7d3f22){const g=new THREE.Group(),m=pbr('planks',{tint:c,rep:.9,rough:.6});mesh(boxG(w,h,.09,.02),m,0,h/2,0,g);const f=flat(0xf6f3ea);for(const s of[-1,1])mesh(boxG(.12,h+.12,.16,.02),f,s*(w/2+.06),h/2+.05,0,g);mesh(boxG(w+.24,.14,.18,.02),f,0,h+.07,0,g);for(const y of[.55,1.45])mesh(boxG(w*.62,.62,.05,.02),m,0,y,.05,g);mesh(new THREE.SphereGeometry(.055,14,10),flat(0xd9b04a,{metalness:.95,roughness:.2}),w*.36,h*.48,.12,g);return g}
export function building(kind){const g=new THREE.Group();const W=(w,h,d,m,x=0,z=0)=>mesh(boxG(w,h,d,0),m,x,h/2,z,g),win=(x,y,z,r=0,w,h)=>{const o=windowG(w,h);o.position.set(x,y,z);o.rotation.y=r;g.add(o)};
 if(kind==='ev'){const m=pbr('plaster',{rep:.4,tint:0xfff3dc,ns:.5}),st=pbr('slab',{rep:.45});W(6.4,3,5,m);W(6.5,.5,5.1,st);const r=gable(5,6.4,1.9);r.rotation.y=PI/2;r.position.y=3;g.add(r);for(const s of[-1,1]){const t=tri(5,1.9,m);t.rotation.y=s*PI/2;t.position.set(s*3.2,3,0);g.add(t);win(s*3.22,1.75,0,s*PI/2)}
  win(-2,1.7,2.52);win(2,1.7,2.52);const d=doorG();d.position.set(0,.05,2.53);g.add(d);mesh(boxG(1.9,.16,1,.03),st,0,.1,3,g);W(.75,5.6,.75,pbr('brick',{rep:1.1}),1.8,-1);
  for(const x of[-2,2]){mesh(boxG(1.3,.28,.32,.03),pbr('planks',{tint:0x9a6a48}),x,.92,2.72,g);for(let i=0;i<9;i++)mesh(new THREE.SphereGeometry(.09,8,6),flat([0xd8405e,0xf2c21c,0xffffff][i%3],{roughness:.8}),x-.5+i*.125,1.12+Math.sin(i*3)*.03,2.74,g)}}
 else if(kind==='okul'){const m=pbr('brick',{rep:1.05,ns:1.1,tint:0xffe2d6}),f=flat(0xf3efe4);W(11,6,5,m);W(3.2,7,5.6,m);mesh(boxG(11.4,.3,5.4,.03),f,0,6.1,0,g);mesh(boxG(3.6,.3,6,.03),f,0,7.1,0,g);mesh(boxG(11.1,.22,5.1,.02),f,0,3.05,0,g);for(const x of[-4.5,-2.7,2.7,4.5])for(const y of[1.65,4.55])win(x,y,2.52,0,1.15,1.5);
  const d=doorG(1.7,2.3,0x2c5a8c);d.position.set(0,.05,2.83);g.add(d);win(0,4.7,2.82,0,1.5,1.5);const s=sign('SCHOOL',2.7,.6,'#22436b');s.position.set(0,3.35,2.84);g.add(s);mesh(new THREE.CylinderGeometry(.04,.05,3,10),flat(0xdddddd,{metalness:.9,roughness:.3}),0,8.6,0,g);mesh(boxG(1.4,.8,.03,0),flat(0xd23a30,{roughness:.8}),.72,9.6,0,g);for(let i=0;i<3;i++)mesh(boxG(2.8-i*.3,.14,1.2-i*.3,.02),pbr('slab',{rep:.45}),0,.07+i*.12,3.4,g)}
 else if(kind==='ciftlik'){const m=pbr('planks',{tint:0xd0483a,rep:.42,ns:1.3}),f=flat(0xf6f3ea,{roughness:.7});W(7,3.6,5.4,m);const r=gable(7,5.4,2.6);r.position.y=3.6;g.add(r);for(const s of[-1,1]){const t=tri(7,2.6,m);t.position.set(0,3.6,s*2.7);if(s<0)t.rotation.y=PI;g.add(t)}
  mesh(boxG(2.8,3,.12,.02),m,0,1.5,2.74,g);for(const x of[-1.4,0,1.4])mesh(boxG(.16,3,.1,.01),f,x,1.5,2.82,g);for(const y of[.08,1.5,3])mesh(boxG(2.9,.16,.1,.01),f,0,y,2.82,g);for(const x of[-.7,.7])for(const s of[-1,1]){const o=mesh(boxG(.13,1.95,.08,.01),f,x,.78,2.83,g);o.rotation.z=s*.74}win(0,4.5,2.73,0,1,1);win(-3.52,2,0,-PI/2);win(3.52,2,0,PI/2);
  const hay=pbr('linen',{tint:0xe8c25c,rep:1.6,ns:2});for(const[x,y,z]of[[4.6,.5,1.6],[4.6,.5,.3],[4.6,1.45,.95]]){const o=mesh(new THREE.CylinderGeometry(.55,.55,1.1,22).rotateZ(PI/2),hay,x,y+.05,z,g)}}
 return bake(g)}
export function playground(){const g=new THREE.Group(),b=flat(0x2f6fd6,{metalness:.4,roughness:.35}),r=flat(0xe0483a,{roughness:.4}),y=flat(0xf4b41c,{roughness:.35}),me=flat(0xc8d0da,{metalness:.95,roughness:.25});const C=(a,c,R,m)=>{const L=new V3(...a).distanceTo(new V3(...c)),o=mesh(new THREE.CylinderGeometry(R,R,L,12).translate(0,L/2,0),m,...a,g);o.quaternion.setFromUnitVectors(new V3(0,1,0),new V3(...c).sub(new V3(...a)).normalize())};
 for(const x of[-5,-1])for(const z of[-.9,.9])C([x,0,z],[x,3.2,0],.06,b);C([-5,3.2,0],[-1,3.2,0],.07,b);const sw=[];for(const x of[-4,-2]){const s=new THREE.Group();s.position.set(x,3.2,0);for(const k of[-.28,.28])mesh(new THREE.CylinderGeometry(.018,.018,2.5,6),me,k,-1.25,0,s);mesh(boxG(.7,.06,.28,.02),r,0,-2.5,0,s);sw.push(s)}
 const sh=new THREE.Shape();sh.moveTo(-.4,.25);sh.lineTo(-.4,0);sh.lineTo(.4,0);sh.lineTo(.4,.25);sh.lineTo(.34,.25);sh.lineTo(.34,.06);sh.lineTo(-.34,.06);sh.lineTo(-.34,.25);const curve=new THREE.CatmullRomCurve3([new V3(3,2.1,-.2),new V3(3,1.9,.5),new V3(3,.9,1.9),new V3(3,.3,2.9),new V3(3,.25,3.5)]);const sl=mesh(new THREE.ExtrudeGeometry(sh,{steps:26,extrudePath:curve,bevelEnabled:false}),y.clone(),0,0,0,g);sl.material.side=THREE.DoubleSide;
 mesh(boxG(1.2,.1,1.2,.02),pbr('planks',{tint:0xd9a878}),3,2.05,-.8,g);for(const x of[2.45,3.55])for(const z of[-1.35,-.25])C([x,0,z],[x,3.1,z],.055,r);const ro=mesh(new THREE.ConeGeometry(1.05,.8,4).rotateY(PI/4),b,3,3.5,-.8,g);for(let i=0;i<6;i++)C([2.6,.3+i*.32,-1.42],[3.4,.3+i*.32,-1.42],.028,me);const o=new THREE.Group();o.add(bake(g),...sw);o.userData.sw=sw;return o}
export function fenceG(n,R,skip){const p=[],m=pbr('planks',{tint:0xf4ead8,rep:.9,rough:.75});const g=new THREE.Group();for(let k=0;k<n;k++){const a=(k+.5)*2*PI/n;if(Math.cos(a)>skip)continue;const x=Math.sin(a)*R,z=Math.cos(a)*R,q=new THREE.Group();q.position.set(x,0,z);q.rotation.y=a;mesh(boxG(.13,1.05,.1,.02),m,0,.5,0,q);for(const y of[.42,.8])mesh(boxG(2*PI*R/n+.05,.11,.05,.01),m,0,y,.05,q);g.add(q)}return bake(g)}
export function bedG(){return sculpt(({box,ball})=>{MODELS.bed()})}
export function starG(){const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.19:.42,a=i*PI/5+PI/2;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}s.closePath();return new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3}).translate(0,0,-.04)}
export function rocketG(){const g=[],W=flat(0xf3f4f6,{roughness:.28,metalness:.25}),R=paint(0xd42a1f),D=flat(0x40464f,{metalness:.9,roughness:.35}),Y=flat(0xe0a92a,{metalness:.9,roughness:.25});const L=(pts,m,p,y=0)=>mesh(new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),44),m,0,y,0,p);
 let p=new THREE.Group();L([[.3,0],[.62,.02],[.52,.45],[.34,.75],[.75,.95]],D,p,.35);L([[.6,0],[.95,.1],[1,.45]],R,p,1.2);const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(.95,-.35,1.15,-1.45);s.lineTo(.7,-1.15);s.lineTo(0,-1);const fg=new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2}).translate(0,0,-.035);for(let i=0;i<4;i++){const q=new THREE.Group();q.rotation.y=i*PI/2+.78;mesh(fg,R,.86,2.05,0,q);p.add(q)}g.push(p);
 p=new THREE.Group();L([[1,0],[1.08,.6],[1.08,1.7],[1,2.6]],W,p,1.65);for(const y of[1.75,2.9,4.1])mesh(new THREE.TorusGeometry(y>4?1.02:1.07,.025,8,44).rotateX(PI/2),D,0,y,0,p);g.push(p);
 p=new THREE.Group();for(const z of[-1,1]){mesh(new THREE.TorusGeometry(.38,.075,14,32),Y,0,3.45,z*1.03,p);const q=mesh(new THREE.SphereGeometry(.36,22,14).scale(1,1,.3),glass(),0,3.45,z*1.03,p)}g.push(p);
 p=new THREE.Group();L([[1.0,0],[.86,.6],[.55,1.2],[.18,1.68],[0,1.8]],R,p,4.25);mesh(new THREE.CylinderGeometry(.015,.03,.6,8),Y,0,6.25,0,p);g.push(p);
 const pad=new THREE.Group();mesh(new THREE.CylinderGeometry(2.7,2.9,.32,48),pbr('paving',{rep:1.2,tint:0xb9bec6}),0,.16,0,pad);for(let i=0;i<4;i++){const a=i*PI/2+.78;mesh(boxG(.16,.7,.16,.02),flat(0xf2c21c),Math.cos(a)*1.9,.6,Math.sin(a)*1.9,pad)}return{parts:g.map(bake),pad:bake(pad)}}
export function carG(){const g=new THREE.Group(),P=paint(0xd42a1f),K=flat(0x1b1d21,{roughness:.6}),me=flat(0xd5dbe5,{metalness:1,roughness:.18}),lea=flat(0xc99b6a,{roughness:.6});
 const ext=(pts,w,m,x=0,b=.09)=>{const s=new THREE.Shape();pts.forEach((p,i)=>p.length>2?s.quadraticCurveTo(...p):s[i?'lineTo':'moveTo'](...p));const e=new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:14}).translate(0,0,-(w-2*b)/2).rotateY(-PI/2);return mesh(e,m,x,0,0,g)};
 /* gövde: x=ileri */ ext([[-1.85,.45],[-1.9,.62],[-1.95,.98,-1.6,1.0],[-.95,1.0],[-.9,.62],[.55,.62],[.62,.98],[1.5,.88,1.86,.72],[1.93,.6,1.88,.42],[1.5,.36],[1.42,.75,1.12,.76],[.82,.75,.76,.36],[-.8,.36],[-.86,.75,-1.16,.76],[-1.46,.75,-1.52,.4]],1.72,P);
 for(const s of[-1,1]){const d=mesh(boxG(.13,.42,1.6,.05),P,s*.83,.82,-.17,g);mesh(boxG(.03,.03,.22,.01),me,s*.91,.9,-.45,g);mesh(new THREE.SphereGeometry(.12,14,10).scale(.5,.8,1),P,s*.98,1.12,.55,g)}
 mesh(boxG(1.5,.08,1.5,.02),K,0,.6,-.17,g);for(const x of[-.4,.4]){mesh(boxG(.6,.16,.6,.06),lea,x,.74,-.3,g);const b=mesh(boxG(.6,.72,.15,.06),lea,x,1.06,-.66,g);b.rotation.x=-.18}mesh(boxG(1.5,.24,.25,.06),K,0,.94,.52,g);const wh=mesh(new THREE.TorusGeometry(.17,.024,8,26),K,-.4,1.08,.26,g);wh.rotation.x=-.5;
 const ws=mesh(boxG(1.46,.5,.03,.01),clear(),0,1.24,.6,g);ws.rotation.x=-.5;for(const[w,h,x,y]of[[1.56,.05,0,.25],[.05,.52,-.75,0],[.05,.52,.75,0]]){const o=mesh(boxG(w,h,.05,.01),me,x,1.24+y*Math.cos(.5),.6-y*Math.sin(.5),g);o.rotation.x=-.5}
 const hl=flat(0xfffbe8,{emissive:0xfff2c0,emissiveIntensity:.7,roughness:.1}),tl=flat(0xe01818,{emissive:0xc00000,emissiveIntensity:.6,roughness:.2});for(const s of[-1,1]){mesh(new THREE.SphereGeometry(.15,18,12).scale(1,.85,.4),hl,s*.58,.7,1.86,g);mesh(new THREE.TorusGeometry(.15,.02,8,24),me,s*.58,.7,1.89,g);mesh(boxG(.3,.12,.05,.02),tl,s*.55,.78,-1.96,g)}
 mesh(boxG(.6,.14,.05,.02),K,0,.6,1.95,g);for(const z of[1.93,-1.95])mesh(boxG(1.6,.09,.1,.04),me,0,.44,z,g);const pl=sign('KAPI 06',.5,.13,'#f7f7f7','#1c2c55');pl.position.set(0,.6,-1.985);pl.rotation.y=PI;g.add(pl);
 const body=bake(g),out=new THREE.Group();out.add(body);out.userData.paint=P;const wheels=[],tire=new THREE.TorusGeometry(.27,.105,14,30),rim=new THREE.CylinderGeometry(.2,.2,.14,22).rotateX(PI/2);
 for(const x of[-.8,.8])for(const z of[1.12,-1.16]){const q=new THREE.Group(),sp=new THREE.Group();q.position.set(x,.37,z);q.rotation.y=PI/2;const a=mesh(tire,K,0,0,0,sp);a.scale.z=1.15;mesh(rim,me,0,0,0,sp);for(let i=0;i<5;i++){const b=mesh(boxG(.05,.34,.17,.01),K,0,0,0,sp);b.rotation.z=i*PI/5}q.add(sp);out.add(q);wheels.push(sp)}out.userData.wheels=wheels;return out}
export function balloonG(){const p=[];for(let i=0;i<=20;i++){const a=i/20*PI;p.push(new THREE.Vector2(Math.sin(a)*.42*(1-.12*Math.cos(a)),-Math.cos(a)*.5-(a<.5?(.5-a)*.12:0)))}return new THREE.LatheGeometry(p,26)}

/* ---------- canlılar ---------- */
let clips=null;const CK={};
/* kadın modellerin kemik eksenleri farklı: hareketi erkek iskeletinde oynatıp dünya dönüşüyle aktarır */
function rig(k){const r=skClone(A[k].scene),B={},R={};r.traverse(o=>{if(o.isBone)B[o.name]=o});r.updateMatrixWorld(true);for(const n in B)R[n]={q:B[n].getWorldQuaternion(new THREE.Quaternion),p:B[n].getWorldPosition(new V3)};return{r,B,R}}
function clipsFor(k){if(!['anna','maria','mum'].includes(k))return clips;if(CK[k])return CK[k];const S=rig('tom'),T=rig(k),Q=()=>new THREE.Quaternion,N=Object.keys(T.B).filter(n=>S.B[n]),AL={};
 const kid={UpperArm:'LowerArm',LowerArm:'Hand',UpperLeg:'LowerLeg',LowerLeg:'Foot'};for(const n of N){const m=n.match(/^((?:Upper|Lower)(?:Arm|Leg))([LR])$/);AL[n]=Q();if(m){const c=kid[m[1]]+m[2];AL[n].setFromUnitVectors(T.R[c].p.clone().sub(T.R[n].p).normalize(),S.R[c].p.clone().sub(S.R[n].p).normalize())}else if(/Arm|Hand|Index|Middle|Ring|Pinky|Thumb/.test(n)){let o=T.B[n].parent;while(o&&!AL[o.name])o=o.parent;if(o)AL[n].copy(AL[o.name])}}
 const mx=new THREE.AnimationMixer(S.r);return CK[k]=clips.map(c=>{mx.stopAllAction();mx.clipAction(c).play();const F=Math.max(2,Math.ceil(c.duration*24)+1),tm=[],out={};for(const n of N)out[n]=[];for(let f=0;f<F;f++){const t=c.duration*f/(F-1);tm.push(t);mx.setTime(Math.min(t,c.duration-1e-4));S.r.updateMatrixWorld(true);
  for(const n of N){const b=T.B[n],w=S.B[n].getWorldQuaternion(Q()).multiply(S.R[n].q.clone().invert()).multiply(AL[n]).multiply(T.R[n].q);b.parent.updateWorldMatrix(true,false);b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(w));b.updateMatrixWorld(true);const a=out[n],q=b.quaternion.clone(),L=a.length;if(L&&a[L-4]*q.x+a[L-3]*q.y+a[L-2]*q.z+a[L-1]*q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);a.push(q.x,q.y,q.z,q.w)}}
  return new THREE.AnimationClip(c.name,c.duration,[...N.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',tm,out[n])),...c.tracks.filter(t=>t.name.endsWith('.position'))])})}
const HIDE={},HC={anna:0x8a6238,mum:0x8a6238,maria:0x5a1a12,yuki:0x111111};
export class Person{
 constructor(k,{h=1.3,head=1.5,child=true,skin=0xe9b18c,eye=0x5a3a1e,hair,colors={}}={}){this.g=new THREE.Group();const m=skClone(A[k].scene);this.g.add(m);this.m=m;this.B={};this.mats={};m.traverse(o=>{if(o.isBone)this.B[o.name.replace(/[._]/g,'')]=o;if(o.isMesh){o.frustumCulled=false;o.material=o.material.clone();(this.mats[o.material.name]=this.mats[o.material.name]||[]).push(o.material)}});
  m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m,true);this.s=h/(bb.max.y-bb.min.y);m.scale.multiplyScalar(this.s);this.h=h;this.hs=head;this.g.updateMatrixWorld(true);
  this.rest={};this.bind={};const inv=this.g.getWorldQuaternion(new THREE.Quaternion).invert();for(const n in this.B){const b=this.B[n];this.rest[n]={q:inv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion)),p:b.getWorldPosition(new V3),l:b.quaternion.clone(),lp:b.position.clone()}}
  this.child=child;this.face(k,skin,eye,hair,colors);if(!clips)clips=A.hero.animations.filter(c=>/^(Idle|Idle_Neutral|Walk|Run)$/.test(c.name)).map(c=>{const d=c.clone();d.tracks=d.tracks.filter(t=>!/^(Body|Wrist|Thumb1|\w+4[LR])/.test(t.name)&&!t.name.endsWith('.scale')&&(!t.name.endsWith('.position')||/Hips/.test(t.name)));return d});
  this.mix=new THREE.AnimationMixer(m);this.act={};for(const c of clipsFor(k))this.act[c.name]=this.mix.clipAction(c);this.cur=null;this.play('Idle_Neutral');this.pose=null}
 face(k,skin,eye,hair,colors){const M=this.mats,L=k==='space'?[]:null;for(const n in M)for(const m of M[n]){if(/^Skin/.test(n))m.color.set(skin);if(hair!==undefined&&/^Hair/.test(n))m.color.set(hair);if(colors[n]!==undefined)m.color.set(colors[n])}if(L)return;
  const HD=HIDE[k]||(HIDE[k]=(()=>{const r=[],v=new V3,c=new THREE.Box3,H=this.h;let i=0;this.m.traverse(o=>{if(!o.isMesh)return;c.makeEmpty();const q=o.geometry.attributes.position;for(let j=0;j<q.count;j+=2)c.expandByPoint(o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld));if(c.min.y>.885*H&&c.max.y<.94*H&&c.min.z>.06*H&&c.max.z-c.min.z<.05*H)r.push(i);i++});return r})());let i=0;this.m.traverse(o=>{if(o.isMesh&&HD.includes(i++))o.visible=false});
  const hb=this.B.Head,f=new THREE.Group(),inv=new THREE.Matrix4().copy(hb.matrixWorld).invert(),hp=hb.getWorldPosition(new V3);f.position.copy(hp);f.scale.setScalar(this.h);f.applyMatrix4(inv);hb.add(f);this.fg=f;
  const w=flat(0xffffff,{roughness:.12}),ir=flat(eye,{roughness:.2}),bk=flat(0x080808,{roughness:.05}),lip=flat(0x9c3230,{roughness:.5}),ck=flat(0xf07a68,{transparent:true,opacity:.28,depthWrite:false,roughness:.9}),br=flat(hair??HC[k]??0x3a2415,{roughness:.8}),sp=new THREE.SphereGeometry(1,20,14);const Y=.056,Z=k==='hero'?.063:.052;
  this.lids=[];for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*.0215,Y,Z);e.rotation.y=s*.22;f.add(e);const P=(m,x,y,z,a,b,c)=>{const o=new THREE.Mesh(sp,m);o.position.set(x,y,z);o.scale.set(a,b,c);e.add(o)};P(w,0,0,0,.0118,.0138,.0085);P(ir,-s*.0012,0,.0040,.0078,.0092,.0056);P(bk,-s*.0012,0,.0062,.0048,.0058,.0042);P(w,.0018,.0036,.0098,.0019,.0022,.0012);this.lids.push(e);
   const b=new THREE.Mesh(new THREE.TorusGeometry(.0165,.0019,6,14,1.35),br);b.rotation.z=.895;b.scale.z=1.6;b.position.set(s*.022,Y+.006,Z+.004);b.rotation.y=s*.3;f.add(b);const c=new THREE.Mesh(sp,ck);c.position.set(s*.031,Y-.024,Z-.005);c.scale.set(.010,.0075,.008);f.add(c)}
  const mo=new THREE.Mesh(new THREE.TorusGeometry(.0135,.0019,8,16,2),lip);mo.rotation.z=-PI/2-1;mo.scale.z=2.2;mo.position.set(0,Y-.026,Z+.0085);f.add(mo)}
 play(n,sp=1,fade=.2){const a=this.act[n]||this.act.Idle;if(this.cur!==a){if(this.cur)this.cur.fadeOut(fade);a.reset().fadeIn(this.cur?fade:0).play();this.cur=a}a.timeScale=sp}
 aim(n,to,dir){const b=this.B[n],c=this.B[to];if(!b||!c)return;const r0=this.rest[n],d0=this.rest[to].p.clone().sub(r0.p).normalize(),q=new THREE.Quaternion().setFromUnitVectors(d0,dir.normalize());this.setW(n,q.multiply(r0.q))}
 setW(n,qw){const b=this.B[n],P=new THREE.Quaternion;b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(P);const g=this.g.getWorldQuaternion(new THREE.Quaternion);b.quaternion.copy(P.invert().multiply(g).multiply(qw))}
 turn(n,x,y=0,z=0){const b=this.B[n];if(!b)return;b.updateWorldMatrix(true,false);const g=this.g.getWorldQuaternion(new THREE.Quaternion),w=g.clone().invert().multiply(b.getWorldQuaternion(new THREE.Quaternion));this.setW(n,new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z)).multiply(w))}
 limb(s,k,a,b){/* s: L/R */const x=k==='Arm'?['UpperArm','LowerArm','Hand']:['UpperLeg','LowerLeg','Foot'];this.aim(x[0]+s,x[1]+s,new V3(...a));this.aim(x[1]+s,x[2]+s,new V3(...(b||a)))}
 update(dt,t){const PB=this.pb||(this.pb=Object.keys(this.B).filter(n=>/^(Upper|Lower|Torso|Head$|Hand|Abdomen|Neck)/.test(n)).map(n=>({b:this.B[n],q:new THREE.Quaternion})));if(this.sv)for(const x of PB)x.b.quaternion.copy(x.q);this.mix.update(dt);if(this.sv=!!this.pose)for(const x of PB)x.q.copy(x.b.quaternion);this.shape();if(this.lids){const b=(t%3.7)<.12?.12:1;for(const e of this.lids)e.scale.y=b}this.m.position.set(0,this.child?-.088*this.h:0,0);this.m.rotation.set(0,0,0);if(this.pose)POSE[this.pose](this,t)}
}
Person.prototype.shape=function(){const B=this.B;if(!B.Head)return;B.Head.scale.setScalar(this.hs);if(this.child){for(const s of'LR'){B['UpperLeg'+s].scale.set(1.12,.80,1.12);B['Foot'+s].scale.set(1.05,1.3,1.05);B['UpperArm'+s].scale.set(1.08,.86,1.08)}}};
const Lx=s=>s==='L'?1:-1;
export const POSE={
 sit(p,t){p.m.position.y-=.2*p.h;for(const s of'LR'){p.limb(s,'Leg',[Lx(s)*.12,-.05,1],[Lx(s)*.02,-1,.05]);p.limb(s,'Arm',[Lx(s)*.35,-.9,.35],[-Lx(s)*.1,-.35,1])}p.turn('Head',0,sin(t)*.25)},
 drive(p){p.m.position.y=-.3*p.h;for(const s of'LR'){p.limb(s,'Leg',[Lx(s)*.12,-.1,1],[0,-.6,.8]);p.limb(s,'Arm',[Lx(s)*.25,-.55,.75],[-Lx(s)*.12,.05,1])}},
 ride(p,t){for(const s of'LR'){p.limb(s,'Leg',[Lx(s)*.75,-.6,.55],[Lx(s)*.05,-1,-.25]);p.limb(s,'Arm',[Lx(s)*.25,-.75,.6],[-Lx(s)*.1,-.05,1])}p.turn('Torso',.12)},
 carry(p){for(const s of'LR')p.limb(s,'Arm',[Lx(s)*.25,-.55,.75],[-Lx(s)*.05,.1,1])},
 air(p){for(const s of'LR'){p.limb(s,'Arm',[Lx(s)*.9,.6,.1],[Lx(s)*.6,.9,.1]);p.limb(s,'Leg',[Lx(s)*.15,-.75,s==='L'?.7:.1],[0,-1,s==='L'?-.5:-.9])}},
 jump(p,t){const u=(t*.9)%1,h=u<.25?0:sin((u-.25)/.75*PI);p.m.position.y+=h*.7;if(h)POSE.air(p)},
 clap(p,t){const o=abs(sin(t*6));for(const s of'LR')p.limb(s,'Arm',[Lx(s)*.45,-.5,.65],[-Lx(s)*(.62-o*.75),.45,.7])},
 wave(p,t){p.limb('R','Arm',[-.8,.45,.15],[-.25+sin(t*7)*.5,1,.1])},
 dance(p,t){const a=sin(t*5),b=sin(t*5+1.6);p.m.position.x=a*.12;p.m.position.y+=abs(a)*.08;p.m.rotation.y=sin(t*2.5)*.6;for(const s of'LR'){const k=Lx(s);p.limb(s,'Arm',[k*.8,.3+a*k*.6,.3],[k*.25,.9*a*k+.25,.5]);if(a*k>0)p.limb(s,'Leg',[k*.2,-.8,.5*abs(a)],[0,-1,-.6*abs(a)])}p.turn('Torso',0,0,a*.16);p.turn('Head',0,0,-a*.2)},
 eat(p,t){const b=(sin(t*4)+1)/2;p.limb('R','Arm',[-.35,-.75+b*.25,.55],[.35,.25+b*.75,.75-b*.25]);p.limb('L','Arm',[.35,-.9,.2],[0,-.4,.9])},
 drink(p,t){const b=(sin(t*2)+1)/2;p.limb('R','Arm',[-.35,-.6+b*.3,.6],[.32,.35+b*.65,.65]);p.turn('Head',-b*.35)},
 sleep(p,t){p.m.rotation.x=-PI/2;p.m.position.set(0,.62+sin(t*1.5)*.012,.62);for(const s of'LR'){p.limb(s,'Arm',[Lx(s)*.25,-1,.12],[-Lx(s)*.3,-.9,.25])}},
 cheer(p,t){const a=abs(sin(t*6));p.m.position.y+=a*.18;for(const s of'LR')p.limb(s,'Arm',[Lx(s)*.55,.8,.1],[Lx(s)*.2,1,.1])},
 talk(p,t){p.limb('R','Arm',[-.35,-.8,.4],[-.15+sin(t*3)*.2,.25+sin(t*4)*.25,.9])}
};
export class Beast{
 constructor(k,h){this.g=new THREE.Group();const src=A[k],m=src.animations.length?skClone(src.scene):src.scene.clone();this.g.add(m);this.m=m;m.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(m,true),s=h/(bb.max.y-bb.min.y);m.scale.multiplyScalar(s);m.position.y=-bb.min.y*s;this.y0=m.position.y;m.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  this.legs=[0,1,2,3].map(i=>m.getObjectByName('leg'+i)).filter(Boolean);if(src.animations.length&&k!=='x'){this.mix=new THREE.AnimationMixer(m);this.act={};for(const c of src.animations)this.act[c.name]=this.mix.clipAction(c);this.play(this.act.Idle?'Idle':Object.keys(this.act)[0])}this.mode='';this.ph=rnd()*9}
 play(n,sp=1){if(!this.mix||!this.act[n])return;const a=this.act[n];if(a!==this.cur){if(this.cur)this.cur.fadeOut(.25);a.reset().fadeIn(this.cur?.25:0).play();this.cur=a}a.timeScale=sp}
 update(dt,t,v=0){t+=this.ph;if(this.mix){const run=this.act.Gallop?'Gallop':'Run';if(v>5)this.play(run,Math.min(1.5,v/9));else if(v>.3)this.play('Walk',Math.max(.8,v/1.8));else if(this.act.Idle)this.play((t%14)>9&&this.act.Eating?'Eating':'Idle');this.mix.update(dt);return}
  const m=this.m,w=v>.3?1:0,f=6+v*1.2;m.rotation.set(0,0,0);m.position.set(0,this.y0,0);const L=this.legs;L.forEach((l,i)=>{const s=L.length===2?(i?1:-1):(i===0||i===3?1:-1);l.rotation.x=sin(t*f)*s*.55*w});
  if(w)m.position.y+=abs(sin(t*f))*.035;else m.scale.y=m.scale.x*(1+sin(t*2)*.008);
  const M=this.mode;if(M==='jump')m.position.y+=abs(sin(t*4.5))*.75;if(M==='sit'){m.rotation.x=-.34;m.position.y-=.06;L.slice(2).forEach(l=>l.rotation.x=-1.2)}if(M==='dance'){m.rotation.y=sin(t*5)*.6;m.rotation.z=sin(t*10)*.12;m.position.y+=abs(sin(t*5))*.15}if(M==='spin')m.rotation.y=t*7;if(M==='sleep'){m.rotation.z=1.25;m.position.y+=.28}}
}
