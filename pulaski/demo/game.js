import {doors,platformEdge,aisle,fitDoors,servicePose} from './service.js';
import {brakeSpray} from './sparks.js';
import * as T from 'three';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {buildCarriage,placard} from './carriage.js';
import {tuneRadio} from './radio.js';
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
document.body.prepend(renderer.domElement);
renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.05,80);
scene.background=new T.Color(0x211b41);
scene.fog=new T.FogExp2(0x35284c,.035);
scene.add(new T.HemisphereLight(0xc6b9ff,0xb787a7,1.20));
const key=new T.DirectionalLight(0xe0cced,1.10);key.position.set(3,6,5);scene.add(key);
const rim=new T.DirectionalLight(0x6ca4ff,1.55);rim.position.set(-4,3,-3);scene.add(rim);
for(const x of [-9.5,-2.65,2.65,9.5]){
 const lamp=new T.PointLight(0xffb45d,29,6,2);
 lamp.position.set(x,3.23,-1.62);scene.add(lamp);
}
const status=document.querySelector('#status');
const receive=tuneRadio();
const loader=new GLTFLoader();
const [station,model]=await Promise.all(['station-v4.glb','bear-run.glb'].map(url=>loader.loadAsync(url))).catch(e=>{status.textContent='Could not open platform files. Start the included local server and reload.';throw e});
scene.add(station.scene);
const car=station.scene.getObjectByName('PulaskiCar');
const cabin=buildCarriage();cabin.position.z=aisle;scene.add(cabin);
const moveDoors=fitDoors(car,cabin),spray=brakeSpray(scene);
let clock=0,serviceState=servicePose(0),inside=false,returned=false,tagged=false;
car.position.x=cabin.position.x=serviceState.x;moveDoors(0);
function obstructed(){return pos.z>platformEdge && pos.z<3.48}
function runRail(dt){
 const old=car.position.x;
 const next=clock+dt;
 clock=clock<=20 && next>20 && obstructed()?20:next;
 if(clock>=37)clock%=37;
 const state=servicePose(clock);
 if(clock===20 && obstructed()){state.open=1;state.phase='Doorway occupied'}
 if(serviceState.phase==='Braking' && state.x===0 && inside)changeNight();
 if(location.hash==='#rail-check' && state.phase!==serviceState.phase)console.info('Pulaski service',state.phase,performance.now(),state.x);
 serviceState=state;car.position.x=cabin.position.x=state.x;
 if(inside)pos.x+=state.x-old;
 moveDoors(state.open);spray(state,clock);
}
const actor=new T.Group(); actor.add(model.scene); scene.add(actor);
const mixer=new T.AnimationMixer(model.scene);
const {runSpeedMps:runSpeed}=await fetch('./bear-run.json').then(r=>r.json());
const walkSpeed=Math.min(1.35,runSpeed*.56);
if(!Number.isFinite(runSpeed)||runSpeed<=0)throw Error('Invalid run speed');
let running=false;
const gait=document.querySelector('#gait');
gait.onclick=()=>{running=!running;gait.setAttribute('aria-pressed',String(running));gait.textContent=running?'Run':'Walk'};
const [idle,walk,run]=['Idle','Walk','Run'].map(name=>mixer.clipAction(T.AnimationClip.findByName(model.animations,name)).play());walk.weight=run.weight=0;mixer.update(0);
const bounds=new T.Box3().setFromObject(model.scene,true),scale=1.38/(bounds.max.y-bounds.min.y);
model.scene.scale.setScalar(scale);model.scene.position.y=-bounds.min.y*scale;actor.position.set(1,0,.62);
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,5,64,64,62);grad.addColorStop(0,'#251923ad');grad.addColorStop(1,'#25192300');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
const shadow=new T.Mesh(new T.PlaneGeometry(1.12,.78),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const keys=new Set(),codes=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
for(const event of ['keydown','keyup'])addEventListener(event,e=>{if(!codes.includes(e.code))return;e.preventDefault();if(event==='keydown'){route.length=0;keys.add(e.code)}else keys.delete(e.code)});
addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-k]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);route.length=0;keys.add(b.dataset.k)};b.onlostpointercapture=()=>keys.delete(b.dataset.k)}
// Both bench footprints meet the rear walk boundary.
const benches = [-5.4, 4.45], benchHalfWidth = 1.53, benchFront = -.99;
const route = [];
function inPortal(x){return doors.some(d=>Math.abs(x-car.position.x-d)<.37)}
function allowed(x,z){
 if(z<=platformEdge)return Math.abs(x)<=9.52 && z>=-1.73 &&
   !(z<benchFront && benches.some(c=>Math.abs(x-c)<benchHalfWidth));
 const lx=x-car.position.x;
 if(z<3.48)return serviceState.open>=.99 && inPortal(x);
 if(Math.abs(lx)>3.36 || z>4.61)return false;
 return z>=3.79 || inPortal(x);
}
function crossesBench(x,z) {
 if (Math.min(pos.z,z)>=benchFront) return false;
 // Clip the segment to the strip behind the fronts before testing its x extent.
 let a=pos.x,b=x;
 if (pos.z>=benchFront || z>=benchFront) {
  const atFront=a+(b-a)*(benchFront-pos.z)/(z-pos.z);
  if (pos.z>=benchFront) a=atFront; else b=atFront;
 }
 return benches.some(center=>Math.max(a,b)>center-benchHalfWidth &&
                            Math.min(a,b)<center+benchHalfWidth);
}
const pos=actor.position;
const focusHeight = .94;
const initialOffset = new T.Vector3(3.35, 1.04, -2.70);
const orbit = new T.Spherical().setFromVector3(initialOffset);
const offset = new T.Vector3();
const canvas = renderer.domElement;
canvas.addEventListener('wheel', event => {
 if (event.ctrlKey || !event.deltaY) return;
 event.preventDefault();
 const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
 const pixels = T.MathUtils.clamp(event.deltaY * unit, -240, 240);
 orbit.radius = T.MathUtils.clamp(orbit.radius * Math.exp(pixels * .0015), 2.2, 8);
}, {passive: false});
let drag = null;
function endDrag(event) {
 if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.id)) return;
 const {id} = drag;
 drag = null;
 canvas.classList.remove('orbiting');
 if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
}
const pick = new T.Raycaster(), cursor = new T.Vector2();
function pickDestination(event) {
 const rect=canvas.getBoundingClientRect();
 cursor.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
 pick.setFromCamera(cursor,camera);
 const {origin,direction}=pick.ray;
 if (direction.y>=-.00001) return;
 const distance=-origin.y/direction.y;
 const x=origin.x+direction.x*distance,z=origin.z+direction.z*distance;
 if (distance<=0 || !allowed(x,z)) return;
 route.length=0;
 const add=(wx,wz,car=false)=>route.push({x:wx-(car?cabin.position.x:0),z:wz,car});
 const platform=(wx,wz)=>{
  if(crossesBench(wx,wz)){add(pos.x,benchFront+.02);add(wx,benchFront+.02)}
  add(wx,wz);
 };
 const startPlatform=pos.z<=platformEdge,endPlatform=z<=platformEdge;
 if(startPlatform&&endPlatform){platform(x,z);return}
 const doorway=(wx)=>doors.reduce((a,b)=>Math.abs(a+cabin.position.x-wx)<Math.abs(b+cabin.position.x-wx)?a:b)+cabin.position.x;
 if(!startPlatform&&!endPlatform){
  if(pos.z<3.79 && z<3.79 && Math.abs(x-pos.x)<.6){add(x,z,true);return}
  add(pos.x,aisle,true);add(x,aisle,true);add(x,z,true);return
 }
 if(serviceState.open<.99)return;
 const gate=doorway(startPlatform?(z<3.79?x:pos.x):(pos.z<3.79?pos.x:x));
 if(startPlatform){
  platform(gate,2.19);add(gate,aisle,true);
  add(x,aisle,true);add(x,z,true);
 }else{
  add(pos.x,aisle,true);add(gate,aisle,true);add(gate,2.19);add(x,2.19);add(x,z);
 }
}
canvas.addEventListener('contextmenu',event=>event.preventDefault());
canvas.addEventListener('mousedown',event=>{
 if(event.button===2){event.preventDefault();pickDestination(event)}
});
canvas.addEventListener('pointerdown', e => {
 if (e.pointerType !== 'mouse' || e.button !== 0 || drag) return;
 canvas.setPointerCapture(e.pointerId);
 drag = {id: e.pointerId, x: e.clientX, y: e.clientY};
 canvas.classList.add('orbiting');
});
canvas.addEventListener('pointermove', e => {
 if (!drag || e.pointerId !== drag.id) return;
 if (!(e.buttons & 1)) return endDrag(e);
 orbit.theta -= (e.clientX - drag.x) * .006;
 orbit.phi = T.MathUtils.clamp(orbit.phi - (e.clientY - drag.y) * .005,
   T.MathUtils.degToRad(30), T.MathUtils.degToRad(92));
 drag.x = e.clientX;
 drag.y = e.clientY;
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
 canvas.addEventListener(event, endDrag);
}
addEventListener('blur', endDrag);
const service=document.querySelector('#service'),sticker=document.querySelector('#sticker');
try{tagged=localStorage.getItem('pulaski.wplk.transfer')==='1'}catch{}
const tag=placard('NIGHT OWL','WPLK   /   TRANSFER',.67,.23,true);
tag.position.set(2.7,.018,1.65);tag.rotation.x=-Math.PI/2;tag.rotation.z=-.14;tag.visible=tagged;scene.add(tag);
const post=placard('LAST TRAIN','WALK THROUGH',1.15,.32);
post.position.set(2.7,.04,1.88);post.rotation.x=-Math.PI/2;scene.add(post);
function changeNight(){returned=true;scene.background.setHex(0x504455);scene.fog.color.setHex(0x806477);scene.fog.density=.066;key.color.setHex(0xffb184);rim.color.setHex(0x97aec4)}
sticker.onclick=()=>{tagged=!tagged;tag.visible=tagged;try{localStorage.setItem('pulaski.wplk.transfer',tagged?'1':'0')}catch{service.textContent='Sticker placed for this visit'}};
function serviceDisplay(){
 service.textContent=(inside?'Carriage':'Platform')+' / '+serviceState.phase+(returned?' / dawn fog':'');
 sticker.hidden=inside||(!returned&&!tagged);sticker.textContent=tagged?'Collect sticker':'Leave sticker';
}
const held=(a,b)=>Number(keys.has(a)||keys.has(b));
function tick(dt){
 let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
 const length=Math.hypot(x,z),speed=running?runSpeed:walkSpeed;
 const ox=pos.x,oz=pos.z;
 if(length){
  const step=dt*speed/length;
  if(allowed(pos.x+x*step,pos.z))pos.x+=x*step;
  if(allowed(pos.x,pos.z+z*step))pos.z+=z*step;
 }else if(route.length){
  const point=route[0],tx=point.x+(point.car?car.position.x:0);
  x=tx-pos.x;z=point.z-pos.z;
  const dist=Math.hypot(x,z),f=dist?Math.min(1,dt*speed/dist):1;
  if(allowed(pos.x+x*f,pos.z+z*f)){pos.x+=x*f;pos.z+=z*f;if(f===1)route.shift()}
  else route.length=0;
 }
 inside=pos.z>=3.02;
 const moved=Math.hypot(ox-pos.x,oz-pos.z)>.00001;
 if(moved)actor.rotation.y+=Math.atan2(Math.sin(Math.atan2(x,z)-actor.rotation.y),Math.cos(Math.atan2(x,z)-actor.rotation.y))*Math.min(1,dt*14);
 const action=!moved?idle:running?run:walk;
 for(const clip of [idle,walk,run])clip.weight=T.MathUtils.damp(clip.weight,Number(clip===action),18,dt);
 mixer.update(dt);
 pos.y=.045*T.MathUtils.clamp((pos.z-platformEdge)/.8,0,1);
 shadow.position.set(pos.x,pos.y+.012,pos.z);
 offset.setFromSpherical(orbit);
 if(pos.z+offset.z < -2.24)offset.multiplyScalar((-2.24-pos.z)/offset.z);
 camera.position.set(pos.x,focusHeight,pos.z).add(offset);
 if(inside){
  const side=Math.cos(orbit.theta)>=0?1:-1;
  const eyeX=T.MathUtils.clamp(pos.x-car.position.x+side*orbit.radius,-3.54,3.54);
  camera.position.set(car.position.x+eyeX,1.2+.6*Math.cos(orbit.phi),4.2+.68*Math.sin(orbit.theta));
 }
 camera.lookAt(pos.x,focusHeight,pos.z);renderer.render(scene,camera);
 serviceDisplay();receive(pos.x,pos.z,inside);
 document.body.dataset.pose=JSON.stringify({x:pos.x,z:pos.z,carX:car.position.x,inside,phase:serviceState.phase,open:serviceState.open,action:action.getClip().name,route:route.length,sparks:serviceState.phase==='Braking'});
}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();addEventListener('resize',resize);status.textContent='WASD / arrows to walk · Right-click to walk there · Drag to orbit · Scroll to zoom';
let prev=performance.now();document.addEventListener("visibilitychange",()=>{prev=performance.now()});renderer.setAnimationLoop(now=>{if (!document.hidden){const dt=Math.max(0,(now-prev)/1000);runRail(Math.min(dt,1));tick(Math.min(.12,dt))}prev=now});
