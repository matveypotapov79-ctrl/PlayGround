import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164/build/three.module.js';

const scene=new THREE.Scene(); scene.background=new THREE.Color(0x090913); scene.fog=new THREE.FogExp2(0x090913,.018);
const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.8)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x8f80aa,0x17101c,2));
const moon=new THREE.DirectionalLight(0xa6a1ff,3); moon.position.set(-15,30,10); moon.castShadow=true; moon.shadow.mapSize.set(1024,1024); scene.add(moon);

const tex=new THREE.CanvasTexture(makeTexture()); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(20,20);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({map:tex,color:0x4b4057,roughness:.9})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
function makeTexture(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#514758';x.fillRect(0,0,512,512);x.strokeStyle='#39313f';x.lineWidth=3;for(let i=0;i<512;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(512,i);x.stroke()}x.fillStyle='rgba(255,255,255,.03)';for(let i=0;i<1000;i++)x.fillRect(Math.random()*512,Math.random()*512,2,2);return c}

// Arena structures
for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=45+(i%3)*7;const h=5+Math.random()*8;const building=new THREE.Mesh(new THREE.BoxGeometry(5+Math.random()*7,h,5+Math.random()*6),new THREE.MeshStandardMaterial({color:i%4===0?0x321e35:0x232133,roughness:.8}));building.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);building.rotation.y=-a+Math.PI/2;building.castShadow=building.receiveShadow=true;scene.add(building);if(i%2===0){for(let w=-1;w<=1;w++){const win=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.2),new THREE.MeshBasicMaterial({color:0xf04c75,side:THREE.DoubleSide}));win.position.set(building.position.x+Math.cos(a)*-1.8+w*.9,building.position.y+h*.15,building.position.z+Math.sin(a)*-1.8);win.rotation.y=-a;scene.add(win)}}}

// Shrine and torii
for(let s=-1;s<=1;s+=2){const p=new THREE.Mesh(new THREE.BoxGeometry(.8,12,.8),new THREE.MeshStandardMaterial({color:0x5c2638}));p.position.set(s*6,6,-38);p.castShadow=true;scene.add(p)}
const beam=new THREE.Mesh(new THREE.BoxGeometry(14,1,.8),new THREE.MeshStandardMaterial({color:0x76334a}));beam.position.set(0,12,-38);scene.add(beam);

const player=new THREE.Group();
function bodyMat(c){return new THREE.MeshStandardMaterial({color:c,roughness:.65})}
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.65,1.25,4,8),bodyMat(0x171d2b));torso.position.y=2.25;torso.castShadow=true;player.add(torso);
const hoodie=new THREE.Mesh(new THREE.CapsuleGeometry(.72,1.1,4,8),bodyMat(0x1c2437));hoodie.position.y=2.65;player.add(hoodie);
for(const x of [-.75,.75]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.19,1.15,4,8),bodyMat(0x252b40));arm.position.set(x,2,.1);arm.rotation.z=x*.12;arm.castShadow=true;player.add(arm)}
const head=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),bodyMat(0xf1ba96));head.position.y=3.55;head.castShadow=true;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.52,12,8,0,Math.PI*2,0,Math.PI*.55),bodyMat(0xda4f69));hair.position.y=3.72;hair.scale.y=.75;player.add(hair);
scene.add(player); player.position.set(0,0,18);

const enemies=[];const particles=[];
function curse(pos){const g=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:0x1a171d,roughness:.35,emissive:0x18000a});const core=new THREE.Mesh(new THREE.SphereGeometry(.8,10,8),mat);core.scale.set(.8,1.2,.7);core.position.y=1.4;core.castShadow=true;g.add(core);for(let i=0;i<5;i++){const spike=new THREE.Mesh(new THREE.ConeGeometry(.18,.9,5),mat);const a=i/5*Math.PI*2;spike.position.set(Math.cos(a)*.8,1.4+Math.sin(i*2)*.25,Math.sin(a)*.8);spike.rotation.z=a;g.add(spike)}const eye=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:0xff2d63}));eye.position.set(.28,1.65,.65);g.add(eye);g.position.copy(pos);g.userData={hp:3,hit:0,spd:.045+Math.random*.018};scene.add(g);enemies.push(g)}
for(let i=0;i<6;i++)curse(new THREE.Vector3((Math.random-.5)*45,0,(Math.random-.5)*35));

let hp=100,energy=100,score=0,combo=0,started=false,last=performance.now(),shake=0;
const keys={};let angle=Math.PI,yaw=0,pitch=.38;
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR'){hp=100;energy=100}});addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousemove',e=>{if(started&&document.pointerLockElement){yaw-=e.movementX*.002;pitch=Math.max(.15,Math.min(.8,pitch-e.movementY*.0015))}});
addEventListener('mousedown',e=>{if(!started)return;if(e.button===0)attack();if(e.button===2)dash();});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.code==='Space')attack(true)});

document.getElementById('play').onclick=()=>{started=true;document.getElementById('start').classList.add('hidden');document.getElementById('chapter').classList.add('show');setTimeout(()=>document.getElementById('chapter').classList.remove('show'),3500);renderer.domElement.requestPointerLock?.()};

function dash(){if(energy<12)return;energy-=12;player.translateZ(-.8);shake=.15}
function attack(special=false){if(special&&energy<30)return;if(special){energy-=30;specialBurst()}else shake=.09;
let hit=false;for(const e of [...enemies]){const d=player.position.distanceTo(e.position);if(d<3.7){e.userData.hp-=special?3:1;e.userData.hit=.25;combo++;score+=100*combo;hit=true;burst(e.position,special?0xff61a7:0xff4a64,special?24:10);if(e.userData.hp<=0){scene.remove(e);enemies.splice(enemies.indexOf(e),1)}}}
if(!hit)combo=0;document.getElementById('comboNum').textContent=combo}
function burst(p,c,n){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,.08),new THREE.MeshBasicMaterial({color:c,transparent:true}));m.position.copy(p).add(new THREE.Vector3((Math.random-.5)*2,1+Math.random*2,(Math.random-.5)*2));m.userData.vel=new THREE.Vector3((Math.random-.5)*.3,Math.random*.25,(Math.random-.5)*.3);scene.add(m);particles.push(m)}}
function specialBurst(){burst(player.position,0x9f62ff,40);for(const e of enemies){if(player.position.distanceTo(e.position)<9){e.userData.hp-=2;burst(e.position,0x9f62ff,18)}}}

// Touch controls
let joy={x:0,y:0},joyActive=false;const stick=document.getElementById('stick'),knob=document.getElementById('knob');
function joyMove(e){const t=e.touches?.[0];if(!t)return;const r=stick.getBoundingRect?.()||stick.getBoundingClientRect();const x=t.clientX-(r.left+r.width/2),y=t.clientY-(r.top+r.height/2);const l=Math.min(35,Math.hypot(x,y));const a=Math.atan2(y,x);joy.x=Math.cos(a)*l/35;joy.y=Math.sin(a)*l/35;knob.style.transform=`translate(${joy.x*35}px,${joy.y*35}px)`}
stick.addEventListener('touchstart',e=>{joyActive=true;joyMove(e)},{passive:false});stick.addEventListener('touchmove',e=>{e.preventDefault();joyMove(e)},{passive:false});stick.addEventListener('touchend',()=>{joyActive=false;joy={x:0,y:0};knob.style.transform=''});
document.getElementById('hitBtn').ontouchstart=e=>{e.preventDefault();attack()};document.getElementById('dashBtn').ontouchstart=e=>{e.preventDefault();dash()};document.getElementById('skillBtn').ontouchstart=e=>{e.preventDefault();attack(true)};

function update(dt){const speed=joyActive?9:keys.ShiftLeft?10:7;
 let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x, mz=(keys.KeyS?1:0)-(keys.KeyW?1:0)+joy.y;
 if(mx||mz){const len=Math.hypot(mx,mz);mx/=len;mz/=len;const ca=Math.cos(yaw),sa=Math.sin(yaw);player.position.x+=(mx*ca-mz*sa)*speed*dt;player.position.z+=(mx*sa+mz*ca)*speed*dt;player.rotation.y=Math.atan2(mx*sa+mz*ca,mx*ca-mz*sa)+Math.PI;if(!joyActive)yaw=player.rotation.y-Math.PI}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-52,52);player.position.z=THREE.MathUtils.clamp(player.position.z,-52,52);
 for(const e of enemies){const d=e.position.distanceTo(player.position);if(d>1.15){const dir=player.position.clone().sub(e.position).setY(0).normalize();e.position.addScaledVector(dir,e.userData.spd*(dt*60));e.rotation.y=Math.atan2(dir.x,dir.z)}else if(!e.userData.lastHit||performance.now()-e.userData.lastHit>900){e.userData.lastHit=performance.now();hp-=4}}
 if(enemies.length===0){curse(new THREE.Vector3((Math.random-.5)*40,0,(Math.random-.5)*35));document.getElementById('objText').textContent='EXORCISE THE CURSES'}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.position.add(p.userData.vel);p.userData.vel.y-=.012;p.scale.multiplyScalar(.96);if(p.scale.x<.05){scene.remove(p);particles.splice(i,1)}}
 energy=Math.min(100,energy+dt*7);hp=Math.max(0,hp);document.getElementById('hpBar').style.width=hp+'%';document.getElementById('enBar').style.width=energy+'%';document.getElementById('hpText').textContent=Math.ceil(hp);document.getElementById('enText').textContent=Math.ceil(energy);
}

function animate(now){requestAnimationFrame(animate);const dt=Math.min(.032,(now-last)/1000);last=now;if(started)update(dt);const dist=9;const target=player.position.clone().add(new THREE.Vector3(0,1.8,0));camera.position.lerp(new THREE.Vector3(player.position.x-Math.sin(yaw)*dist*Math.cos(pitch),player.position.y+5.5+pitch*5,player.position.z-Math.cos(yaw)*dist*Math.cos(pitch)),.12);camera.lookAt(target);if(shake>.01){camera.position.x+=(Math.random-.5)*shake;camera.position.y+=(Math.random-.5)*shake;shake*=.8}renderer.render(scene,camera)}requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
