import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const viewport = document.querySelector('#viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bc4e8);
scene.fog = new THREE.Fog(0x9ccce7, 650, 3600);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 8000);
camera.position.set(0, 12, 34);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
viewport.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff, 0x58654d, 2.1));
const sun = new THREE.DirectionalLight(0xfff1d5, 3.0);
sun.position.set(-280, 420, 170);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -500; sun.shadow.camera.right = 500;
sun.shadow.camera.top = 500; sun.shadow.camera.bottom = -500;
scene.add(sun);

const world = new THREE.Group(); scene.add(world);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({color:0x66865a, roughness:1}));
ground.rotation.x = -Math.PI/2; ground.position.y = -2.3; ground.receiveShadow = true; world.add(ground);

// Runway and airport details
const runway = new THREE.Mesh(new THREE.PlaneGeometry(100, 1900), new THREE.MeshStandardMaterial({color:0x292e34, roughness:.94}));
runway.rotation.x = -Math.PI/2; runway.position.set(0,-2.15,-360); runway.receiveShadow = true; world.add(runway);
const shoulderMat = new THREE.MeshStandardMaterial({color:0x8a8d88});
for (const x of [-54,54]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(8,1900), shoulderMat); s.rotation.x=-Math.PI/2; s.position.set(x,-2.18,-360); world.add(s); }
const paint = new THREE.MeshStandardMaterial({color:0xf5f4e8, roughness:.8});
function stripe(x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),paint);m.rotation.x=-Math.PI/2;m.position.set(x,-2.08,z);world.add(m);}
stripe(0,-1240,100,5);
for(let z=-1260;z<540;z+=55) stripe(0,z,1.5,27);
for(let x of [-43,-36,-29,29,36,43]) for(let z of [-1200,470]) stripe(x,z,3,34);
for(let x of [-95,95]) { const edge=new THREE.Mesh(new THREE.PlaneGeometry(3,1900),paint);edge.rotation.x=-Math.PI/2;edge.position.set(x,-2.1,-360);world.add(edge); }

// Taxiway, hangars and distant buildings
const taxi = new THREE.Mesh(new THREE.PlaneGeometry(42,900),new THREE.MeshStandardMaterial({color:0x555b5d}));
taxi.rotation.x=-Math.PI/2; taxi.position.set(145,-2.2,-450); world.add(taxi);
for(let i=0;i<13;i++){
  const z=-1050+i*105, h=18+(i%4)*5;
  const hangar=new THREE.Mesh(new THREE.BoxGeometry(62,h,58),new THREE.MeshStandardMaterial({color:i%2?0xb9c2c6:0x8799a2,roughness:.8}));
  hangar.position.set(255,h/2-2,z);hangar.castShadow=true;world.add(hangar);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(66,3,62),new THREE.MeshStandardMaterial({color:0x526b78}));
  roof.position.set(255,h+0.5,z);world.add(roof);
}
for(let i=0;i<95;i++){
  const x=(Math.random()-.5)*2600, z=-1700+Math.random()*3200;
  if(Math.abs(x)<160) continue;
  const h=8+Math.random()*48, w=12+Math.random()*25;
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(.55,.08,.35+Math.random()*.18),roughness:1}));
  b.position.set(x,h/2-2,z);world.add(b);
}

// Clouds
const cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
for(let i=0;i<65;i++){
  const cloud=new THREE.Group(); const x=(Math.random()-.5)*2600, y=100+Math.random()*260,z=(Math.random()-.5)*2800;
  for(let j=0;j<5;j++){const p=new THREE.Mesh(new THREE.SphereGeometry(12+Math.random()*15,12,8),cloudMat);p.position.set((j-2)*19,Math.random()*9,Math.random()*10);p.scale.y=.65;cloud.add(p);}
  cloud.position.set(x,y,z);scene.add(cloud);
}

const plane = new THREE.Group(); world.add(plane);
let aircraft = null;
const loader = new GLTFLoader();
loader.load(`${import.meta.env.BASE_URL}models/pan-am-a380.glb`, (gltf)=>{
  aircraft=gltf.scene;
  aircraft.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  const box=new THREE.Box3().setFromObject(aircraft), size=new THREE.Vector3(); box.getSize(size);
  const center=new THREE.Vector3();box.getCenter(center);
  aircraft.position.sub(center);
  const scale=23/Math.max(size.x,size.y,size.z);
  aircraft.scale.setScalar(scale);
  // Align imported aircraft to the simulator's forward (-Z) axis.
  aircraft.rotation.y = Math.PI/2;
  plane.add(aircraft);
  document.querySelector('#loading').classList.add('hidden');
}, undefined, (err)=>{
  document.querySelector('#loading').classList.add('hidden');
  const e=document.querySelector('#error');e.textContent='تعذر تحميل نموذج الطائرة. تأكد من وجود ملف النموذج داخل public/models.';e.classList.remove('hidden');
});

const state={speed:0,alt:0,throttle:0,pitch:0,roll:0,yaw:0,heading:0,gear:true,onGround:true};
plane.position.set(0,1.2,320);
const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();if(e.key.toLowerCase()==='c')cycleCamera();if(e.key.toLowerCase()==='g')state.gear=!state.gear;if(e.key.toLowerCase()==='r')reset();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let cameraMode=0;
function cycleCamera(){cameraMode=(cameraMode+1)%3;document.querySelector('#cameraBtn span').textContent=['مطاردة','قمرة قريبة','مشاهدة خارجية'][cameraMode];}
document.querySelector('#cameraBtn').onclick=cycleCamera;
function reset(){Object.assign(state,{speed:0,alt:0,throttle:0,pitch:0,roll:0,yaw:0,heading:0,onGround:true,gear:true});plane.position.set(0,1.2,320);plane.rotation.set(0,0,0);}

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(keys.w)state.throttle=Math.min(100,state.throttle+24*dt);
 if(keys.s)state.throttle=Math.max(0,state.throttle-30*dt);
 const targetPitch=(keys.arrowup?1:0)-(keys.arrowdown?1:0);
 const targetRoll=(keys.d?1:0)-(keys.a?1:0);
 const targetYaw=(keys.e?1:0)-(keys.q?1:0);
 state.pitch=THREE.MathUtils.damp(state.pitch,targetPitch*.42,1.8,dt);
 state.roll=THREE.MathUtils.damp(state.roll,targetRoll*.65,2.2,dt);
 state.yaw=THREE.MathUtils.damp(state.yaw,targetYaw*.38,2,dt);
 state.speed=THREE.MathUtils.damp(state.speed,state.throttle*2.8,0.28,dt);
 if(state.onGround && state.speed>155 && state.pitch>.08)state.onGround=false;
 if(!state.onGround){
   state.heading+=state.yaw*dt*35;
   const lift=Math.max(0,(state.speed-105)/180);
   state.alt+= (lift*state.pitch*95 + Math.max(0,lift-.55)*5 - .35)*dt;
   state.alt=Math.max(0,state.alt);
   if(state.alt<.4 && state.pitch<-.05){state.alt=0;state.onGround=true;}
 } else {state.alt=0;state.heading+=state.yaw*dt*12;}
 const rad=THREE.MathUtils.degToRad(state.heading);
 plane.position.x+=Math.sin(rad)*state.speed*.19*dt;
 plane.position.z-=Math.cos(rad)*state.speed*.19*dt;
 plane.position.y=1.2+state.alt*.3048;
 plane.rotation.set(state.pitch,-rad,-state.roll,'YXZ');
 const target=new THREE.Vector3();
 if(cameraMode===0) target.set(plane.position.x-Math.sin(rad)*42,plane.position.y+18,plane.position.z+Math.cos(rad)*65);
 else if(cameraMode===1) target.set(plane.position.x+Math.sin(rad)*2,plane.position.y+4,plane.position.z-Math.cos(rad)*7);
 else target.set(plane.position.x+95,plane.position.y+55,plane.position.z+110);
 camera.position.lerp(target,1-Math.exp(-2.8*dt));
 const look=new THREE.Vector3(plane.position.x+Math.sin(rad)*45,plane.position.y+5,plane.position.z-Math.cos(rad)*65);
 camera.lookAt(look);
 const sp=Math.round(state.speed), alt=Math.round(state.alt*3.28084), hdg=(Math.round((state.heading%360+360)%360)).toString().padStart(3,'0');
 document.querySelector('#speed').textContent=sp;
 document.querySelector('#altitude').textContent=alt.toLocaleString('en-US');
 document.querySelector('#heading').textContent=hdg;
 document.querySelector('#throttle').textContent=Math.round(state.throttle);
 document.querySelector('#speedMeter').style.width=Math.min(100,sp/3)+'%';
 document.querySelector('#altMeter').style.width=Math.min(100,alt/100)+'%';
 document.querySelector('#headingMeter').style.width=(Number(hdg)/3.6)+'%';
 document.querySelector('#throttleMeter').style.width=state.throttle+'%';
 document.querySelector('#phase').textContent=state.onGround?'على المدرج':'في الجو';
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

