(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const ui = Object.fromId ? document : document;
  const $ = (s) => document.querySelector(s);
  const chapters = [
    { name: 'THE BACKYARD', place: 'EARTH C-137', title: 'THE BACKYARD', desc: 'A quiet night. For about three seconds.', sky: ['#10292c','#183f38','#8fb55c'], ground: '#405b43', accent: '#a5ff63', mission: 'Get the portal parts' },
    { name: 'THE CITADEL', place: 'CITADEL OF RICKS', title: 'THE CITADEL', desc: 'Infinite Ricks. Somehow still understaffed.', sky: ['#111c39','#273a66','#a06079'], ground: '#303b56', accent: '#65e8ff', mission: 'Find a way out' },
    { name: 'GAZORPAZORP', place: 'GAZORPAZORP', title: 'GAZORPAZORP', desc: 'The locals are not big on visitors.', sky: ['#351a32','#792c50','#e98661'], ground: '#694454', accent: '#ffb452', mission: 'Survive the locals' },
    { name: 'THE END OF TIME', place: 'THE END OF TIME', title: 'THE END OF TIME', desc: 'Every bad choice leads right here.', sky: ['#091e2c','#12445a','#72c7bd'], ground: '#24464b', accent: '#c4ff72', mission: 'Make it back home' }
  ];
  const state = { mode: 'intro', character: 'rick', chapter: 0, distance: 0, x: 0, health: 100, score: 0, kills: 0, shards: 0, shots: 0, objects: [], particles: [], time: 0, last: 0, fireTimer: 0, dash: 0, hurt: 0, toastTimer: 0, sound: false, pointerDown: false, keys: new Set(), flash: 0 };
  let W = 0, H = 0, dpr = 1, fireAudio = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a,b) => a + Math.random()*(b-a);
  const chapter = () => chapters[state.chapter];
  function resize(){ dpr=Math.min(devicePixelRatio||1,2); W=canvas.clientWidth; H=canvas.clientHeight; canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); }
  new ResizeObserver(resize).observe(canvas); resize();
  function makeObjects(){
    state.objects=[];
    const lanes=[-2.25,0,2.25];
    for(let i=0;i<(state.chapter===3?4:3);i++) state.objects.push({type:'enemy',x:lanes[(i+state.chapter)%3],z:28+i*19,alive:true,id:i});
    for(let i=0;i<2;i++) state.objects.push({type:'shard',x:lanes[(i+1+state.chapter)%3],z:43+i*34,alive:true});
    for(let i=0;i<4;i++) state.objects.push({type:'hazard',x:lanes[(i+state.chapter)%3],z:17+i*23,alive:true});
    for(let i=0;i<8;i++) state.objects.push({type:'rock',x:(i%2?1:-1)*rand(4.2,6),z:10+i*13,alive:true,scale:rand(.6,1.4)});
    state.objects.push({type:'portal',x:0,z:113,alive:true});
  }
  function startGame(){ state.mode='playing';state.chapter=0;state.distance=0;state.x=0;state.health=100;state.score=0;state.kills=0;state.shards=0;state.shots=0;state.time=0;makeObjects();$('#intro').hidden=true;$('#hud').hidden=false;$('#crosshair').hidden=false;$('#weapon').hidden=false;$('#bottom-hud').hidden=false;$('#chapter-name').textContent=`RIFT 01 / ${chapter().name}`;$('#location-label').textContent=chapter().place;$('#mission-title').textContent=chapter().mission;$('#ending').hidden=true;$('#pause').hidden=true;$('#mobile-controls').hidden=false;notify('RIFT SIGNATURE DETECTED');updateHud(); }
  function setChapterCard(){state.mode='chapter';$('#chapter-count').textContent=String(state.chapter+2).padStart(2,'0');$('#chapter-title').textContent=chapter().title;$('#chapter-description').textContent=chapter().desc;$('#chapter-card').hidden=false;}
  function nextChapter(){state.chapter++;if(state.chapter>=chapters.length){finish();return}state.distance=0;state.x=0;state.health=Math.min(100,state.health+15);state.kills=0;state.shards=0;state.mode='playing';makeObjects();$('#chapter-card').hidden=true;$('#chapter-name').textContent=`RIFT 0${state.chapter+1} / ${chapter().name}`;$('#location-label').textContent=chapter().place;$('#mission-title').textContent=chapter().mission;notify(`ENTERING ${chapter().place}`);updateHud();}
  function finish(){state.mode='ending';$('#ending-copy').textContent=`${state.character==='rick'?'Rick':'Morty'} made it home with ${state.score.toLocaleString()} dimensional credits. The garage door is only slightly on fire.`;$('#final-score').textContent=String(state.score).padStart(6,'0');$('#ending').hidden=false;}
  function notify(message){const t=$('#toast');t.textContent=message;t.classList.add('show');state.toastTimer=2.2;}
  function updateHud(){const required=state.chapter===3?4:3;$('#kills-objective').textContent=`◈ ${state.kills} / ${required} Glorzos`;$('#shards-objective').textContent=`◇ ${state.shards} / 2 Rift shards`;$('#health-fill').style.width=`${state.health}%`;$('#health-text').textContent=`${Math.ceil(state.health)}%`;$('#score-value').textContent=String(state.score).padStart(6,'0');$('#streak-label').textContent=state.health<35?'RIFT CRITICAL':state.kills>=required&&state.shards>=2?'PORTAL UNLOCKED':'NO TIME LIKE THE PRESENT';}
  function proj(x,y,z){const focal=H*.82;const depth=Math.max(2,z);return {x:W*.5+(x-state.x)*focal/depth,y:H*.39+(1.45-y)*focal/depth,s:focal/depth};}
  function polygon(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
  function drawBackground(){
    const c=chapter(), grad=ctx.createLinearGradient(0,0,0,H*.65);grad.addColorStop(0,c.sky[0]);grad.addColorStop(.68,c.sky[1]);grad.addColorStop(1,c.sky[2]);ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    // Distant alien moons and drifting haze
    ctx.globalAlpha=.38;for(let i=0;i<4;i++){const x=((i*271+W*.13+state.time*(i%2?5:-3))% (W+160))-50;ctx.fillStyle=i%2?'#b8e4c4':'#e3bea1';ctx.beginPath();ctx.arc(x,H*(.16+(i%3)*.07),16+i*7,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    for(let i=0;i<5;i++){const x=(i/4)*W;const h=H*(.07+(i%3)*.025);ctx.fillStyle=i%2?'rgba(5,20,23,.44)':'rgba(7,25,26,.62)';ctx.beginPath();ctx.moveTo(x,H*.47);for(let k=0;k<=8;k++){const xx=x+k*W/32;ctx.lineTo(xx,H*.45-h*(.35+Math.sin(k*1.7+i)*.3));}ctx.lineTo(x+W/4,H*.53);ctx.lineTo(x,H*.53);ctx.fill();}
    // ground perspective plane
    const a=proj(-50,0,115),b=proj(50,0,115),c1=proj(50,0,2),d=proj(-50,0,2);polygon([a,b,c1,d],chapter().ground);
    const horizon=H*.39;
    ctx.strokeStyle='rgba(208,255,190,.13)';ctx.lineWidth=1;
    for(let i=0;i<18;i++){const z=6+((i*8-state.distance*1.1)%110+110)%110;const l=proj(-35,0,z),r=proj(35,0,z);ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(r.x,r.y);ctx.stroke();}
    for(let i=-9;i<=9;i++){const x=i*1.8;const near=proj(x,0,2),far=proj(x,0,115);ctx.beginPath();ctx.moveTo(near.x,near.y);ctx.lineTo(far.x,far.y);ctx.stroke();}
    // corridor edge lights
    for(let i=0;i<18;i++){const z=5+((i*7-state.distance*1.2)%108+108)%108;for(const x of [-7.8,7.8]){const p=proj(x,.15,z);const r=clamp(p.s*.12,1.5,6);ctx.fillStyle=chapter().accent;ctx.globalAlpha=.25+Math.sin(state.time*4+i)*.08;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();} }ctx.globalAlpha=1;
    // vignette
    const vg=ctx.createRadialGradient(W/2,H*.45,H*.12,W/2,H*.5,H*.75);vg.addColorStop(0,'transparent');vg.addColorStop(1,'rgba(1,8,12,.48)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  }
  function drawRock(o,z){const p=proj(o.x,.1,z),s=p.s*(o.scale||1);if(s<.7)return;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#182a2a';ctx.strokeStyle='rgba(199,255,166,.18)';ctx.lineWidth=Math.max(.5,s*.06);ctx.beginPath();ctx.moveTo(-s*.45,0);ctx.lineTo(-s*.25,-s*.55);ctx.lineTo(s*.12,-s*.72);ctx.lineTo(s*.52,-s*.25);ctx.lineTo(s*.36,s*.05);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
  function drawHazard(o,z){const p=proj(o.x,0,z),s=p.s;if(s<2)return;const w=s*.72;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(255,76,105,.17)';ctx.beginPath();ctx.ellipse(0,0,w*1.6,s*.23,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff7592';ctx.lineWidth=Math.max(1,s*.08);ctx.beginPath();ctx.moveTo(-w*.8,-s*.1);ctx.lineTo(-w*.5,-s*.8);ctx.lineTo(w*.5,-s*.8);ctx.lineTo(w*.8,-s*.1);ctx.stroke();ctx.fillStyle='#ff6483';ctx.fillRect(-w*.08,-s*.78,w*.16,s*.68);ctx.restore();}
  function drawShard(o,z){const p=proj(o.x,1,z),s=p.s;if(s<2)return;ctx.save();ctx.translate(p.x,p.y+Math.sin(state.time*4+z)*s*.08);ctx.rotate(state.time*.8);ctx.shadowColor=chapter().accent;ctx.shadowBlur=s*1.3;polygon([{x:0,y:-s*.65},{x:s*.35,y:0},{x:0,y:s*.65},{x:-s*.35,y:0}],chapter().accent,'rgba(255,255,255,.8)',Math.max(1,s*.08));ctx.restore();}
  function drawEnemy(o,z){const p=proj(o.x,0,z),s=p.s;if(s<1.6)return;const w=s*.48,h=s*1.75,hit=o.hit||0;ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=clamp(z/5,0,1);ctx.shadowColor='#9dffcc';ctx.shadowBlur=s*.18;
    // shadow and little alien gremlin silhouette
    ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,0,w*1.15,s*.2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=hit>0?'#ecffad':'#75c98d';ctx.strokeStyle='#d5ffbc';ctx.lineWidth=Math.max(1,s*.06);
    ctx.beginPath();ctx.moveTo(-w*.7,-h*.5);ctx.lineTo(-w*.52,-h*.94);ctx.lineTo(-w*.12,-h*.67);ctx.lineTo(w*.24,-h*.9);ctx.lineTo(w*.67,-h*.47);ctx.lineTo(w*.54,-h*.07);ctx.lineTo(w*.36,-h*.02);ctx.lineTo(w*.47,-s*.25);ctx.lineTo(w*.7,0);ctx.lineTo(w*.45,s*.04);ctx.lineTo(w*.25,0);ctx.lineTo(-w*.25,0);ctx.lineTo(-w*.48,s*.04);ctx.lineTo(-w*.72,0);ctx.lineTo(-w*.45,-s*.26);ctx.lineTo(-w*.58,-h*.08);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#183630';ctx.fillRect(-w*.36,-h*.43,w*.72,s*.26);ctx.fillStyle='#f6ff8c';ctx.fillRect(-w*.26,-h*.39,w*.14,s*.1);ctx.fillRect(w*.1,-h*.39,w*.14,s*.1);ctx.restore();}
  function drawPortal(o,z){const p=proj(o.x,1.7,z),s=p.s*1.45;if(s<2)return;ctx.save();ctx.translate(p.x,p.y);ctx.scale(.7,1);ctx.shadowColor=chapter().accent;ctx.shadowBlur=s*.8;ctx.strokeStyle=chapter().accent;ctx.lineWidth=Math.max(2,s*.12);ctx.beginPath();ctx.ellipse(0,0,s*.65,s,0,0,Math.PI*2);ctx.stroke();ctx.lineWidth=Math.max(1,s*.03);ctx.strokeStyle='rgba(226,255,196,.8)';ctx.beginPath();ctx.ellipse(0,0,s*.52,s*.84,0,0,Math.PI*2);ctx.stroke();const g=ctx.createRadialGradient(0,0,1,0,0,s);g.addColorStop(0,'rgba(70,255,193,.8)');g.addColorStop(.65,'rgba(20,103,141,.55)');g.addColorStop(1,'rgba(10,30,50,.1)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,s*.5,s*.83,0,0,Math.PI*2);ctx.fill();if(state.kills>=(state.chapter===3?4:3)&&state.shards>=2){ctx.fillStyle='#e7ffd1';ctx.font=`${Math.max(8,s*.14)}px DM Mono`;ctx.textAlign='center';ctx.fillText('OPEN',0,s*1.2);}else{ctx.fillStyle='rgba(235,255,223,.85)';ctx.font=`${Math.max(7,s*.1)}px DM Mono`;ctx.textAlign='center';ctx.fillText('LOCKED',0,s*1.2);}ctx.restore();}
  function render(){if(!W||!H)return;ctx.setTransform(dpr,0,0,dpr,0,0);drawBackground();if(state.mode==='intro'){drawIntroScene();return;}const visibles=state.objects.map(o=>({o,z:o.z-state.distance})).filter(a=>a.z>1&&a.z<125).sort((a,b)=>b.z-a.z);for(const {o,z} of visibles){if(o.type==='rock')drawRock(o,z);if(o.type==='hazard')drawHazard(o,z);if(o.type==='shard')drawShard(o,z);if(o.type==='enemy'&&o.alive)drawEnemy(o,z);if(o.type==='portal')drawPortal(o,z);}drawParticles();
    if(state.flash>0){ctx.fillStyle=`rgba(177,255,121,${state.flash*.45})`;ctx.fillRect(0,0,W,H);}
    if(state.mode==='playing'&&state.distance>98){const unlocked=state.kills>=(state.chapter===3?4:3)&&state.shards>=2;ctx.textAlign='center';ctx.font='10px DM Mono';ctx.fillStyle=unlocked?'#d9ffad':'rgba(222,239,225,.7)';ctx.fillText(unlocked?'RIFT STABLE — STEP THROUGH':'PORTAL SEALED — COMPLETE OBJECTIVES',W/2,H*.76);}
  }
  function drawIntroScene(){const t=state.time;ctx.save();ctx.globalAlpha=.82;const cx=W*.78,cy=H*.52,r=Math.min(W,H)*.24;ctx.translate(cx,cy);ctx.rotate(-.16);const g=ctx.createRadialGradient(0,0,r*.1,0,0,r);g.addColorStop(0,'rgba(26,126,126,.86)');g.addColorStop(.55,'rgba(29,60,98,.86)');g.addColorStop(.78,'rgba(12,26,34,.97)');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(157,255,204,.78)';ctx.lineWidth=Math.max(5,r*.035);ctx.shadowColor='#6affa6';ctx.shadowBlur=22;ctx.beginPath();ctx.ellipse(0,0,r*.72,r*.91,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
  function drawParticles(){for(const p of state.particles){const q=proj(p.x,p.y,p.z-state.distance);ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1,q.s*2),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
  function burst(x,z,color,count=14){for(let i=0;i<count;i++)state.particles.push({x:x+rand(-.4,.4),y:rand(.3,2),z:state.distance+z,life:rand(.3,.9),color,vx:rand(-2,2),vz:rand(-4,2)});}
  function shoot(){if(state.mode!=='playing'||state.fireTimer>0)return;state.fireTimer=.22;state.shots++;state.flash=.12;if(state.sound)playTone();const eligible=state.objects.filter(o=>o.type==='enemy'&&o.alive&&o.z-state.distance>2&&o.z-state.distance<78).map(o=>({o,p:proj(o.x,1,o.z-state.distance)})).filter(a=>Math.abs(a.p.x-W/2)<Math.max(48,W*.095)).sort((a,b)=>a.o.z-b.o.z);if(eligible.length){const target=eligible[0].o;target.alive=false;state.kills++;state.score+=100+Math.max(0,Math.floor((60-(target.z-state.distance))*2));burst(target.x,target.z-state.distance,'#bfff77',18);notify('NICE SHOT. QUESTIONABLE ETHICS.');updateHud();}else{state.score=Math.max(0,state.score-1);if(state.shots%5===0)notify('AIM A LITTLE CLOSER, GENIUS');}updateHud();}
  function playTone(){try{fireAudio=fireAudio||new(window.AudioContext||window.webkitAudioContext)();const osc=fireAudio.createOscillator(),gain=fireAudio.createGain();osc.type='sawtooth';osc.frequency.setValueAtTime(190,fireAudio.currentTime);osc.frequency.exponentialRampToValueAtTime(55,fireAudio.currentTime+.12);gain.gain.setValueAtTime(.055,fireAudio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,fireAudio.currentTime+.13);osc.connect(gain);gain.connect(fireAudio.destination);osc.start();osc.stop(fireAudio.currentTime+.14);}catch(e){}}
  function dash(){if(state.mode==='playing'&&state.dash<=0){state.dash=.8;state.score+=10;notify('DIMENSIONAL SIDESTEP');}}
  function update(dt){state.time+=dt;state.fireTimer=Math.max(0,state.fireTimer-dt);state.flash=Math.max(0,state.flash-dt);state.hurt=Math.max(0,state.hurt-dt);state.dash=Math.max(0,state.dash-dt);if(state.toastTimer>0&&(state.toastTimer-=dt)<=0)$('#toast').classList.remove('show');
    if(state.mode==='playing'){
      const forward=state.keys.has('KeyW')||state.keys.has('ArrowUp');const back=state.keys.has('KeyS')||state.keys.has('ArrowDown');const left=state.keys.has('KeyA')||state.keys.has('ArrowLeft')||state.keys.has('left');const right=state.keys.has('KeyD')||state.keys.has('ArrowRight')||state.keys.has('right');
      const moving=state.dash>0?1.8:1;state.x+=((right?1:0)-(left?1:0))*dt*4.3;state.x=clamp(state.x,-3.3,3.3);state.distance+=dt*(forward?9.5:back?2.2:5.7)*moving;
      if(state.distance>101&&state.kills>=(state.chapter===3?4:3)&&state.shards>=2){state.distance=Math.min(state.distance,108);}
      for(const o of state.objects){if(!o.alive)continue;const z=o.z-state.distance;if(o.type==='shard'&&z<3.8&&z>-1&&Math.abs(o.x-state.x)<1.25){o.alive=false;state.shards++;state.score+=250;burst(o.x,z,'#8dfdff',12);notify('RIFT SHARD ACQUIRED +250');updateHud();}
        if(o.type==='hazard'&&z<2.1&&z>-.5&&Math.abs(o.x-state.x)<1.25){o.alive=false;state.health=Math.max(1,state.health-16);state.hurt=.25;$('#damage-flash').classList.add('hit');setTimeout(()=>$('#damage-flash').classList.remove('hit'),160);notify('OW. THAT WAS A HAZARD.');updateHud();}
        if(o.type==='enemy'&&o.alive&&z<3.7&&z>0){o.alive=false;state.health=Math.max(1,state.health-19);state.hurt=.25;$('#damage-flash').classList.add('hit');setTimeout(()=>$('#damage-flash').classList.remove('hit'),160);notify('GLORZO CONTACT — KEEP MOVING');updateHud();}
      }
      if(state.distance>107){const unlocked=state.kills>=(state.chapter===3?4:3)&&state.shards>=2;if(unlocked){if(state.chapter===chapters.length-1)finish();else setChapterCard();}else{state.distance=107;}}
      if(Math.floor(state.time*2)%6===0&&Math.random()<.04)state.score++;
    }
    for(const p of state.particles){p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=dt*(p.vy||0);}state.particles=state.particles.filter(p=>p.life>0);updateHud();render();
  }
  function loop(now){const dt=Math.min(.04,(now-state.last)/1000||0);state.last=now;update(dt);requestAnimationFrame(loop);}requestAnimationFrame(loop);
  document.querySelectorAll('.character-card').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.character-card').forEach(b=>b.classList.remove('selected'));button.classList.add('selected');state.character=button.dataset.character;}));
  $('#start-button').addEventListener('click',startGame);$('#continue-button').addEventListener('click',nextChapter);$('#restart-button').addEventListener('click',()=>{$('#ending').hidden=true;$('#intro').hidden=false;$('#hud').hidden=true;$('#crosshair').hidden=true;$('#weapon').hidden=true;$('#bottom-hud').hidden=true;$('#mobile-controls').hidden=true;state.mode='intro';state.time=0;});
  function togglePause(){if(state.mode==='playing'){state.mode='paused';$('#pause').hidden=false;}else if(state.mode==='paused'){state.mode='playing';$('#pause').hidden=true;}}
  $('#pause-button').addEventListener('click',togglePause);$('#resume-button').addEventListener('click',togglePause);
  $('#sound-toggle').addEventListener('click',()=>{state.sound=!state.sound;$('#sound-toggle').style.color=state.sound?'#bdff3c':'';$('#sound-toggle').textContent=state.sound?'♫':'♩';});
  $('#mobile-fire').addEventListener('pointerdown',e=>{e.preventDefault();shoot();});$('#mobile-dash').addEventListener('pointerdown',e=>{e.preventDefault();dash();});document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();state.keys.add(b.dataset.move);});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>state.keys.delete(b.dataset.move)));});
  window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape'){togglePause();return;}state.keys.add(e.code);if(e.code==='Space'||e.code==='Enter'&&state.mode==='playing')shoot();if(e.code==='ShiftLeft'||e.code==='ShiftRight')dash();});window.addEventListener('keyup',e=>state.keys.delete(e.code));canvas.addEventListener('pointerdown',e=>{if(state.mode==='playing'){state.pointerDown=true;shoot();}});window.addEventListener('pointerup',()=>state.pointerDown=false);canvas.addEventListener('pointermove',e=>{if(state.mode==='playing'&&state.pointerDown&&e.buttons)shoot();});
})();
