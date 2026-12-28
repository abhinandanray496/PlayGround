import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';
const $=s=>document.querySelector(s), canvas=$('#world'), ui={title:$('#title-screen'),hud:$('#hud'),loading:$('#loading'),obj:$('#objective'),sub:$('#objective-sub'),mission:$('#mission-index'),eyebrow:$('#mission-eyebrow'),prompt:$('#interact-prompt'),promptLabel:$('#prompt-label'),dialogue:$('#dialogue'),speaker:$('#speaker-name'),role:$('#speaker-role'),avatar:$('#speaker-avatar'),text:$('#dialogue-text'),count:$('#dialogue-count'),toast:$('#toast'),location:$('#location-name'),chapter:$('#chapter-label'),caption:$('#cinematic-caption'),captionSpeaker:$('#caption-speaker'),captionText:$('#caption-text'),end:$('#chapter-end')};
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,240),clock=new THREE.Clock();const world={interactables:[],walkers:[],buildings:[],particles:[],portal:null};const state={started:false,zone:'campus',mission:1,explored:new Set(),met:false,puzzle:new Set(),dialogue:null,near:null,cinematic:null,ended:false,sound:true,toastTimer:0,walk:0};const player={position:new THREE.Vector3(0,0,38),heading:0,root:null};let arden=null,yaw=0,pitch=.08,dragging=false,lastPointer={x:0,y:0},soundCtx=null,touch={x:0,y:0};
const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),M={pale:mat('#d7d6c9'),brick:mat('#927d6b'),glass:new THREE.MeshPhysicalMaterial({color:'#73999a',roughness:.2,metalness:.18,transparent:true,opacity:.58}),darkglass:new THREE.MeshPhysicalMaterial({color:'#30494a',roughness:.16,metalness:.2,transparent:true,opacity:.8}),roof:mat('#545d59'),metal:mat('#465352',.38,.68),gold:mat('#d3b86e',.3,.45),grass:mat('#526b58'),path:mat('#a29f90'),wood:mat('#76553b'),leaf:[mat('#526a50'),mat('#607754'),mat('#73845c')],trunk:mat('#574637')};
function mesh(g,m,p=scene,pos=[0,0,0],cast=true){const o=new THREE.Mesh(g,m);o.position.set(...pos);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o}function box(p,pos,size,m,cast=true){return mesh(new THREE.BoxGeometry(...size),m,p,pos,cast)}function cyl(p,pos,a,b,h,m,n=12){return mesh(new THREE.CylinderGeometry(a,b,h,n),m,p,pos)}
function signMat(title,sub){const c=document.createElement('canvas');c.width=512;c.height=192;let x=c.getContext('2d');x.fillStyle='#142122';x.fillRect(0,0,512,192);x.fillStyle='#dfc87f';x.font='22px monospace';x.fillText('ELYSON UNIVERSITY',24,42);x.fillStyle='#f0eee3';x.font='bold 34px sans-serif';x.fillText(title,24,101);x.fillStyle='#aab4aa';x.font='18px monospace';x.fillText(sub,24,145);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t})}
function addItem(name,kind,pos,range=4,id=name){world.interactables.push({name,kind,pos:new THREE.Vector3(...pos),range,id})}
function lights(lab=false){scene.add(new THREE.HemisphereLight(lab?'#8ac8ce':'#d7e8e4',lab?'#263237':'#475148',lab?1.1:1.55));let sun=new THREE.DirectionalLight(lab?'#a2dbd5':'#ffe6b4',lab?1.6:2.5);sun.position.set(-28,48,32);sun.castShadow=true;sun.shadow.mapSize.set(1280,1280);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;scene.add(sun);let fill=new THREE.DirectionalLight(lab?'#608ab5':'#b0d7e0',.6);fill.position.set(35,16,-24);scene.add(fill)}
function ground(){let g=mesh(new THREE.PlaneGeometry(190,170),M.grass,scene,[0,-.08,0],false);g.rotation.x=-Math.PI/2;for(let [x,z,w,d,c] of [[65,0,18,155,mat('#4c5552')],[0,0,12,115,M.path],[0,16,102,10,M.path]]){let o=mesh(new THREE.PlaneGeometry(w,d),c,scene,[x,-.025,z],false);o.rotation.x=-Math.PI/2}}
function building(x,z,w,d,h,title,sub,style=0){let g=new THREE.Group();g.position.set(x,0,z);g.userData.bounds={w,d};scene.add(g);box(g,[0,h/2,0],[w,h,d],style?M.brick:M.pale);box(g,[0,h+.25,0],[w+1,.5,d+1],M.roof);const floors=Math.floor(h/3.2);for(let f=0;f<floors;f++){let y=1.5+f*3.1;for(let i=0;i<Math.floor(w/2.5);i++){let xx=-w/2+1.4+i*2.7;if(y<h-.5){box(g,[xx,y,d/2+.07],[1.35,1.85,.08],M.darkglass,false);box(g,[xx,y,d/2+.13],[.05,2,.04],M.metal,false);box(g,[xx,y-1,d/2+.13],[1.4,.06,.04],M.metal,false)}}}box(g,[0,h/2,-d/2-.06],[w*.66,h-.7,.12],M.glass,false);box(g,[0,1.2,d/2+.22],[2.5,2.4,.2],M.darkglass);box(g,[0,h+.61,d/2+.14],[Math.min(w-2,12),1.25,.25],signMat(title,sub));box(g,[0,2.6,d/2+.5],[4.4,.16,1.2],M.gold);world.buildings.push(g)}
function tree(x,z,s=1){let g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);cyl(g,[0,2.1,0],.22,.33,4.2,M.trunk,9);for(let i=0;i<3;i++){let c=mesh(new THREE.IcosahedronGeometry(1.5,1),M.leaf[(i+Math.round(x+z)+9)%3],g,[Math.sin(i*2)*.4,4+i*.6,Math.cos(i*2)*.4]);c.scale.set(1.1,.9,1.05)}}
function bench(x,z,r=0){let g=new THREE.Group();g.position.set(x,.5,z);g.rotation.y=r;scene.add(g);box(g,[0,0,0],[2.5,.16,.55],M.wood);box(g,[0,.48,-.2],[2.5,.85,.13],M.wood);for(let s of [-.9,.9])box(g,[s,-.26,0],[.12,.65,.13],M.metal)}
function character(jacket,pants,hero=false){let root=new THREE.Group(),body=new THREE.Group();root.add(body);root.userData.body=body;let skin=mat(hero?'#c79370':'#b98568'),hair=mat(hero?'#211d1a':'#342923'),coat=mat(jacket),trous=mat(pants),shoe=mat('#242828');mesh(new THREE.CapsuleGeometry(.34,.62,4,8),coat,body,[0,1.25,0]);let head=mesh(new THREE.SphereGeometry(.24,12,10),skin,body,[0,2.02,0]);head.scale.set(.84,1.08,.86);let h=mesh(new THREE.SphereGeometry(.245,12,8),hair,body,[0,2.18,-.025]);h.scale.set(.91,.55,.91);for(let s of [-1,1]){let leg=mesh(new THREE.CapsuleGeometry(.12,.72,3,7),trous,body,[s*.16,.49,0]);leg.userData.swing=s;mesh(new THREE.BoxGeometry(.22,.12,.38),shoe,body,[s*.16,.08,.08]);let arm=mesh(new THREE.CapsuleGeometry(.105,.66,3,7),coat,body,[s*.43,1.29,0]);arm.userData.arm=s}mesh(new THREE.BoxGeometry(.48,.62,.22),mat(hero?'#37424a':'#424b40'),body,[0,1.34,-.31]);return root}
function campus(){scene.clear();world.interactables=[];world.walkers=[];world.buildings=[];world.particles=[];world.portal=null;scene.background=new THREE.Color('#a9c5c6');scene.fog=new THREE.FogExp2('#a9c5c6',.0075);lights();ground();building(-28,-37,40,25,13,'HARTWELL LIBRARY','READ · THINK · DISCOVER');building(28,-34,33,24,11,'COMMONS CAFÉ','COFFEE · LUNCH · FRIENDS',1);building(0,-75,70,25,16,'SCIENCE & ENGINEERING','ELYSON UNIVERSITY');building(-52,2,28,30,12,'HUMANITIES','WEST WING',1);building(48,18,30,33,14,'NORTH HALL','LECTURES · SEMINARS');building(41,-20,22,18,9,'RESEARCH ANNEX','AUTHORIZED PERSONNEL',1);for(let [x,z,s] of [[-45,-13,1.1],[-45,-52,.9],[46,-55,1],[-40,34,1],[43,37,1.15],[-15,-23,.9],[17,-27,.95],[-18,23,.9],[19,27,1],[0,-58,1]])tree(x,z,s);for(let [x,z,r] of [[-9,11,0],[10,10,Math.PI],[0,-12,1.57],[-29,17,1.57],[27,12,-1.57]])bench(x,z,r);
for(let [x,z] of [[-8,32],[8,32],[-8,-31],[8,-31],[-37,0],[37,0]]){let g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(g,[0,2.3,0],.07,.1,4.6,M.metal);box(g,[0,4.6,0],[.58,.15,.45],M.gold)}
let f=new THREE.Group();scene.add(f);cyl(f,[0,.22,0],3.2,3.4,.45,mat('#77837c',.4,.25),32);cyl(f,[0,.48,0],2.7,2.9,.12,mat('#58756e',.22,.2),32);cyl(f,[0,.62,0],.38,.55,.3,M.gold,16);cyl(f,[0,1.12,0],.09,.14,.75,mat('#b9c9b5',.22,.35));addItem('COURTYARD FOUNTAIN','explore',[0,0,0],5,'fountain');box(scene,[-18,1.4,15],[.16,2.8,.16],M.metal);box(scene,[-18,2.3,15],[3.3,1,.22],signMat('CAMPUS MAP','YOU ARE HERE'));addItem('CAMPUS WAYFINDER','explore',[-18,0,15],4,'map');box(scene,[19,.5,20],[1.4,.75,.35],M.metal);addItem('ABANDONED BIKE','explore',[19,0,20],3,'bike');addItem('HARTWELL LIBRARY','explore',[-28,0,-20],6,'library');addItem('COMMONS CAFÉ','explore',[28,0,-17],6,'cafe');box(scene,[41,1.35,-10],[2.4,2.7,.3],M.darkglass);addItem('SERVICE ELEVATOR','door',[41,0,-10],4,'lab-door');for(let [x,z,c,p] of [[-11,4,'#829295',0],[15,-4,'#9b7463',2],[31,8,'#657c88',4],[-31,18,'#8b816a',5]]){let n=character(c,'#4c5654');n.position.set(x,0,z);n.userData.walker={x,z,p};scene.add(n);world.walkers.push(n)}player.position.set(0,0,38);player.heading=0;player.root=character('#3b5060','#2b3338',true);player.root.position.copy(player.position);scene.add(player.root);arden=character('#66775e','#3c4642');arden.position.set(0,0,10);arden.userData.character='arden';scene.add(arden);addItem('ARDEN BLAKE','arden',[0,0,10],4.1,'arden');camera.position.set(0,5,46);camera.lookAt(0,1,36);ui.location.textContent='NORTH QUAD';state.zone='campus'}

// Secret laboratory and the terminal puzzle
function monitorTexture(lines,accent='#78ddd1'){
  const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  x.fillStyle='#071314';x.fillRect(0,0,512,256);x.strokeStyle='#183d3c';x.lineWidth=2;
  for(let i=0;i<256;i+=32){x.beginPath();x.moveTo(0,i);x.lineTo(512,i);x.stroke()}
  x.fillStyle=accent;x.font='16px monospace';lines.forEach((t,i)=>x.fillText(t,24,38+i*27));
  x.strokeStyle=accent;x.globalAlpha=.35;for(let i=0;i<20;i++){x.beginPath();let y=60+i*8,xp=20;for(let j=0;j<16;j++){xp+=26;y+=((j+i)%3-1)*5;x.lineTo(xp,y)}x.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function lab(){
  scene.clear();world.interactables=[];world.walkers=[];world.buildings=[];world.particles=[];world.portal=null;
  scene.background=new THREE.Color('#17292b');scene.fog=new THREE.FogExp2('#17292b',.012);lights(true);
  const floor=mesh(new THREE.PlaneGeometry(34,34),mat('#26383a',.35,.12),scene,[0,-.02,0],false);floor.rotation.x=-Math.PI/2;
  for(let i=-15;i<=15;i+=5){box(scene,[i,.025,0],[.035,.05,34],mat('#4d6665',.3,.2));box(scene,[0,.025,i],[34,.05,.035],mat('#4d6665',.3,.2))}
  for(let z of [-16,16])box(scene,[0,4,z],[34,8,.35],mat('#1d3031',.4,.15));
  for(let x of [-17,17])box(scene,[x,4,0],[.35,8,34],mat('#1d3031',.4,.15));
  box(scene,[0,7.8,0],[34,.4,34],mat('#26383a',.3,.1));
  const cyan=new THREE.PointLight('#72dcd2',7,18);cyan.position.set(0,5,-10);scene.add(cyan);
  // Equipment walls
  for(let z of [-13,-7,-1,5]){
    box(scene,[-14,1.7,z],[.22,3.4,4.6],M.darkglass);box(scene,[14,1.7,z],[.22,3.4,4.6],M.darkglass);
  }
  const terminal=new THREE.Group();terminal.position.set(0,0,-10);scene.add(terminal);
  box(terminal,[0,.75,0],[5,1.5,.8],mat('#1a2929',.3,.5));
  const screen=box(terminal,[0,2.0,-.04],[3.7,1.65,.12],new THREE.MeshBasicMaterial({map:monitorTexture(['ELYSON / ANOMALOUS NODE','SIGNAL: █████  --  43.8','STATUS: LOCKED','ENTER SEQUENCE  3 KEYS'])}));screen.rotation.x=-.08;
  addItem('SIGNAL TERMINAL','terminal',[0,0,-9],5,'terminal');
  // puzzle key panels
  for(let i=0;i<3;i++){
    const panel=box(scene,[-6+i*6,.55,1.8],[2.4,.12,1.4],mat('#263936',.3,.4));panel.userData.key=i;
    box(scene,[-6+i*6,.74,1.8],[.75,.09,.75],i===0?mat('#7ee0d2',.25,.4):mat('#3a5553',.25,.4));
    addItem(['PHASE KEY','VECTOR KEY','ANCHOR KEY'][i],'puzzle',[-6+i*6,0,1.8],2.2,'key-'+i);
  }
  // Toaster receiver (fictional)
  const toaster=new THREE.Group();toaster.position.set(11,0,7);scene.add(toaster);
  box(toaster,[0,.75,0],[3.2,1.5,2],mat('#9eaaa5',.38,.45));
  box(toaster,[0,1.55,.02],[2.5,.16,1.55],M.darkglass);
  box(toaster,[.98,1.8,.1],[.12,.55,.12],M.gold);
  cyl(toaster,[0,2.05,0],.28,.28,.12,M.gold,16);
  addItem('STRANGE RECEIVER','toaster',[11,0,7],4,'toaster');
  // Portal rings
  const portal=new THREE.Group();portal.position.set(0,0,-15);portal.visible=false;scene.add(portal);world.portal=portal;
  const ringMat=new THREE.MeshBasicMaterial({color:'#78ead9',transparent:true,opacity:.8,side:THREE.DoubleSide});
  for(let r=0;r<3;r++)mesh(new THREE.TorusGeometry(3-r*.45,.09,12,64),ringMat,portal,[0,3.2,0]).rotation.x=0;
  const portalMat=new THREE.MeshBasicMaterial({color:'#9cf7e8',transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false});
  const disk=mesh(new THREE.CircleGeometry(2.55,64),portalMat,portal,[0,3.2,.05]);disk.visible=false;portal.userData.disk=disk;
  state.zone='lab';player.position.set(0,0,11);player.heading=0;
  player.root=character('#3b5060','#2b3338',true);player.root.position.copy(player.position);scene.add(player.root);
  arden=character('#66775e','#3c4642');arden.position.set(-2,0,8);scene.add(arden);
  camera.position.set(0,5,18);camera.lookAt(0,1,8);ui.location.textContent='SUBLEVEL 03';
}

function setMission(n){state.mission=n;ui.mission.textContent=String(n).padStart(2,'0');
  if(n===1){ui.eyebrow.textContent='MISSION 1 · AN ORDINARY DAY';ui.obj.textContent='Explore the university grounds';ui.sub.textContent='Get your bearings. See what campus has to offer.'}
  if(n===2){ui.eyebrow.textContent='MISSION 2 · THE UNEXPLAINED';ui.obj.textContent='Decode the laboratory signal';ui.sub.textContent='Complete the terminal sequence to restore the receiver.'}
  if(n===3){ui.eyebrow.textContent='MISSION 3 · IMPOSSIBLE OBJECT';ui.obj.textContent='Activate the strange receiver';ui.sub.textContent='Arden found a device that should not exist.'}
  if(n===4){ui.eyebrow.textContent='MISSION 4 · THE FIRST JOURNEY';ui.obj.textContent='Approach the portal';ui.sub.textContent='Cross the threshold. Find out what waits beyond.'}
}

let dialogueQueue=[],dialogueIndex=0,dialogueResolve=null;
function showDialogue(lines,speaker='RAY LORDSTONE',role='STUDENT · UNDERGRAD',avatar='R',resolve=null){
  dialogueQueue=lines;dialogueIndex=0;dialogueResolve=resolve;ui.dialogue.classList.remove('hidden');ui.speaker.textContent=speaker;ui.role.textContent=role;ui.avatar.textContent=avatar;renderDialogue();
}
function renderDialogue(){if(dialogueIndex>=dialogueQueue.length){ui.dialogue.classList.add('hidden');if(dialogueResolve){const r=dialogueResolve;dialogueResolve=null;r()}return}
  ui.text.textContent=dialogueQueue[dialogueIndex];ui.count.textContent=String(dialogueIndex+1).padStart(2,'0')+' / '+String(dialogueQueue.length).padStart(2,'0');dialogueIndex++;
}
function toast(text){ui.toast.textContent=text;ui.toast.classList.add('visible');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>ui.toast.classList.remove('visible'),2600)}

function cinematic(type){
  state.cinematic={type,start:performance.now()};ui.dialogue.classList.add('hidden');
  if(type==='portal')ui.location.textContent='REALITY SYNC · UNSTABLE';
}
function endChapter(){
  state.ended=true;state.cinematic=null;ui.end.classList.remove('hidden');ui.end.classList.add('visible');ui.prompt.classList.add('hidden');
}

function interact(){
  if(dialogueQueue.length && !ui.dialogue.classList.contains('hidden')){renderDialogue();return}
  if(!state.near || state.cinematic)return;const it=state.near;
  if(it.kind==='arden' && state.mission===1){
    state.met=true;showDialogue([
      'Ray. Finally. I was starting to think the whole university forgot I existed.',
      'Arden, you’ve been gone for two hours. Your coffee is cold and you look worried.',
      'Good. Worry is a reasonable response to this. I found an impossible signal under the science wing.',
      'Meet me outside the service elevator. 41 North. Don’t tell anyone.'
    ],'ARDEN BLAKE','STUDENT · FIELD ENGINEERING','A',()=>{setMission(2);addItem('SERVICE ELEVATOR','door',[41,0,-10],4,'lab-door');toast('Arden joined the investigation')});
  }else if(it.kind==='door'||it.id==='lab-door'){
    if(!state.met){toast('The access panel is unmanned')}
    else if(state.mission===1){toast('Arden is waiting in the courtyard')}
    else{cinematic('elevator')}
  }else if(it.kind==='explore'&&!state.explored.has(it.id)){
    state.explored.add(it.id);toast(it.name+' — location logged');
  }else if(it.kind==='terminal'){
    showDialogue(['THE TERMINAL IS LISTENING.','Three local keys. Three phases.','The machine expects us to establish the sequence.'],'LAB SIGNAL','AUTOMATED NODE','L');
  }else if(it.kind==='puzzle'){
    if(state.mission!==2){toast('The terminal is inactive');return}
    const n=Number(it.id.split('-')[1]);
    if(n===state.puzzle.size){
      state.puzzle.add(n);toast(['Phase key aligned','Vector key aligned','Anchor key aligned'][n]);
      if(state.puzzle.size===3){
        showDialogue(['SIGNAL LOCK ACQUIRED','The sublevel receiver is responding.','Arden, the signal has a location. It is not on this campus.'],'LAB SIGNAL','AUTOMATED NODE','L',()=>{setMission(3);toast('Receiver control restored')});
      }
    }else{state.puzzle.clear();toast('Sequence lost — begin at Phase')}
  }else if(it.kind==='toaster'){
    if(state.mission===2){toast('Restore the terminal sequence first');return}
    if(state.mission===3){
      cinematic('portal');setMission(4);
    }
  }
}

// Input
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();});addEventListener('keyup',e=>{keys[e.code]=false});
canvas.addEventListener('pointerdown',e=>{dragging=true;lastPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(dragging){yaw-= (e.clientX-lastPointer.x)*.004;pitch+= (e.clientY-lastPointer.y)*.002;pitch=Math.max(-.25,Math.min(.48,pitch));lastPointer={x:e.clientX,y:e.clientY}}});
canvas.addEventListener('pointerup',()=>dragging=false);
canvas.addEventListener('dblclick',()=>interact());

const joy=$('#joystick'),knob=joy.querySelector('.joy-knob');let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);touchJoy(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)touchJoy(e)});joy.addEventListener('pointerup',()=>{joyId=null;touch.x=touch.y=0;knob.style.transform='translate(-50%,-50%)'});
function touchJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),lim=r.width*.32,s=len>lim?lim/len:1;touch.x=dx*s/lim;touch.y=dy*s/lim;knob.style.transform=`translate(calc(-50% + ${dx*s}px),calc(-50% + ${dy*s}px))`}
$('#touch-interact').addEventListener('pointerdown',e=>{e.preventDefault();interact()});

function updateMovement(dt){
  if(state.cinematic||state.ended||(!ui.dialogue.classList.contains('hidden')&&dialogueQueue.length))return;
  let fx=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+(-touch.y||0),rz=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+(touch.x||0);
  fx=Math.max(-1,Math.min(1,fx));rz=Math.max(-1,Math.min(1,rz));
  if(Math.abs(fx)+Math.abs(rz)<.05)return;
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=forward.multiplyScalar(fx).add(right.multiplyScalar(rz)).normalize().multiplyScalar(dt*7);
  const next=player.position.clone().add(move);const limit=state.zone==='campus'?82:15;
  if(Math.abs(next.x)<limit&&Math.abs(next.z)<(state.zone==='campus'?78:15)){
    if(state.zone==='campus'&&next.z<-61&&next.x>17&&next.x<47){/* annex area collision-free */}
    player.position.copy(next);state.walk+=dt*9;player.root.position.copy(player.position);player.heading=Math.atan2(move.x,move.z);player.root.rotation.y=player.heading;
  }
}

function updateCamera(dt){
  if(state.cinematic)return;
  const target=player.position.clone().add(new THREE.Vector3(0,1.5,0));
  const dist=7.2,h=4.1+pitch*5;
  const camPos=new THREE.Vector3(player.position.x-Math.sin(yaw)*dist,player.position.y+h,player.position.z-Math.cos(yaw)*dist);
  camera.position.lerp(camPos,1-Math.pow(.001,dt));camera.lookAt(target);
}

function updateInteract(){
  if(state.cinematic||(!ui.dialogue.classList.contains('hidden')&&dialogueQueue.length)){ui.prompt.classList.add('hidden');return}
  let best=null,bestD=99;
  for(const it of world.interactables){const d=it.pos.distanceTo(player.position);if(d<it.range&&d<bestD){best=it;bestD=d}}
  state.near=best;
  if(best){ui.prompt.classList.remove('hidden');ui.promptLabel.textContent=best.name;}
  else ui.prompt.classList.add('hidden');
}

function updateWalkers(dt){
  if(state.zone!=='campus')return;
  for(const w of world.walkers){const u=w.userData.walker,u1=performance.now()*0.00008+u.p;w.position.x=u.x+Math.sin(u1)*2.2;w.position.z=u.z+Math.cos(u1*.7)*1.3;w.rotation.y=Math.atan2(Math.cos(u1)*2.2,-Math.sin(u1*.7)*.9)}
}

function updateCinematic(){
  if(!state.cinematic)return;const now=performance.now(),el=(now-state.cinematic.start)/1000;
  if(state.cinematic.type==='elevator'&&el>.9){state.cinematic=null;lab();setMission(2);showDialogue(['We’re under the science wing.','That elevator should only open for staff.','Then I suggest we behave like we were invited.'],'ARDEN BLAKE','STUDENT · FIELD ENGINEERING','A');}
  if(state.cinematic.type==='portal'){
    world.portal.visible=true;
    for(let i=0;i<world.portal.children.length;i++){const c=world.portal.children[i];c.rotation.z=el*(i%2?-.8:.5);c.scale.setScalar(.7+Math.sin(el*2+i)*.08)}
    const disk=world.portal.userData.disk;disk.visible=true;disk.material.opacity=.12+Math.sin(el*3)*.06;
    if(el<1.8){camera.position.lerp(new THREE.Vector3(7,5,12),.03);camera.lookAt(world.portal.position.clone().add(new THREE.Vector3(0,3,-.2)))}
    else if(el>2.5&&el<5){ui.caption.classList.remove('hidden');ui.captionSpeaker.textContent='ARDEN';ui.captionText.textContent='Ray… whatever you’re seeing, it isn’t a reflection.'}
    else if(el>=5){ui.caption.classList.add('hidden')}
  }
}

function updatePortalParticles(dt){
  if(!world.portal||!world.portal.visible)return;
  while(world.particles.length<90){const p=mesh(new THREE.SpriteGeometry?new THREE.SphereGeometry(.025,4,4):new THREE.SphereGeometry(.025,4,4),new THREE.MeshBasicMaterial({color:'#9ff8e7'}),world.portal,[0,3.2,0],false);world.particles.push(p)}
  for(const p of world.particles){p.position.x+=(Math.random()-.5)*dt*.18;p.position.y+=(Math.random()-.5)*dt*.18;p.position.z+=(Math.random()-.5)*dt*.18;if(p.position.length()>3)p.position.set((Math.random()-.5)*2,3+(Math.random()-.5)*2,(Math.random()-.5)*.5)}
}

function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);updateMovement(dt);updateCamera(dt);updateInteract();updateWalkers(dt);updateCinematic();updatePortalParticles(dt);
  if(player.root){for(const c of player.root.userData.body?.children||[]){if(c.userData.swing)c.rotation.x=Math.sin(state.walk*c.userData.swing)*.35;if(c.userData.arm)c.rotation.z=Math.sin(state.walk*c.userData.arm)*.28}}
  if(arden&&state.zone==='campus'&&state.mission===1){arden.position.x=0+Math.sin(performance.now*.0004)*.15}
  if(state.cinematic?.type==='portal'){const d=player.position.distanceTo(world.portal.position);if(d<3.2&&state.cinematic.start+4800<performance.now())endChapter()}
  renderer.render(scene,camera)
}

function start(){ui.loading.classList.remove('hidden');ui.title.classList.remove('visible');ui.title.classList.add('hidden');setTimeout(()=>{ui.loading.classList.add('hidden');ui.hud.classList.remove('hidden');ui.title.classList.add('hidden');ui.title.classList.remove('visible');if(matchMedia('(max-width:700px)').matches)$('#touch-controls').classList.add('visible');campus();setMission(1);showDialogue(['First day of the semester. Nothing unusual. That is what I keep telling myself.','The North Quad is quiet, but Arden should be near the fountain.','Find her. Check the buildings. Start with the ordinary.'],'RAY LORDSTONE','STUDENT · UNDERGRAD','R');initSound();},700)}

function initSound(){try{soundCtx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}
$('#start-button').addEventListener('click',start);$('#replay-button').addEventListener('click',()=>location.reload());$('#sound-button').addEventListener('click',()=>{state.sound=!state.sound;$('#sound-button').classList.toggle('muted',!state.sound)});
$('#dialogue').addEventListener('click',()=>{if(!ui.dialogue.classList.contains('hidden'))renderDialogue()});

window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
campus();animate();
