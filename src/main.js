import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#"><span class="brand-cube">M</span><span>mine<span class="brand-accent">web</span></span></a>
      <div class="top-meta"><span class="online-dot"></span> БРАУЗЕРНАЯ ПЕСКОЧНИЦА <span class="version">ALPHA 0.1</span></div>
    </header>
    <section class="hero">
      <div class="hero-copy">
        <div class="eyebrow"><span></span> ТВОЙ МИР. ТВОИ ПРАВИЛА.</div>
        <h1>МИР ИЗ<br><em>БЛОКОВ.</em></h1>
        <p class="lead">Строй, исследуй и создавай собственные приключения. Прямо в браузере, без скачивания.</p>
        <div class="actions">
          <button class="primary" id="play"><span>▶</span> ИГРАТЬ</button>
          <button class="secondary" id="create-room">＋ СОЗДАТЬ КОМНАТУ</button>
        </div>
        <div class="join-card">
          <div class="join-icon">⌘</div>
          <div class="join-fields"><label for="room-code">ЕСТЬ КОД ДРУГА?</label><input id="room-code" maxlength="7" placeholder="555-111" autocomplete="off"></div>
          <button id="join-room" class="join-button">ВОЙТИ <span>↗</span></button>
        </div>
        <p class="hint" id="room-message">мультиплеер подключим следующим этапом. пока можно исследовать демо-мир.</p>
      </div>
      <div class="game-frame">
        <div class="frame-label"><span class="live-dot"></span> WORLD PREVIEW <span class="frame-coords">X: 08 · Y: 04 · Z: 12</span></div>
        <div id="world"></div>
        <div class="frame-bottom"><span>◈ SURVIVAL / CREATIVE</span><span>WASD · MOUSE</span></div>
      </div>
    </section>
    <section class="features">
      <div><span class="feature-no">01 / WORLD</span><strong>Живой 3D-мир</strong><small>Исследуй пространство из блоков</small></div>
      <div><span class="feature-no">02 / BUILD</span><strong>Строй что угодно</strong><small>Ломай и размещай блоки</small></div>
      <div><span class="feature-no">03 / FRIENDS</span><strong>Играй вместе</strong><small>Комнаты и вход по короткому коду</small></div>
    </section>
    <footer><span>© 2026 MINEWEB</span><span>СДЕЛАНО ДЛЯ ИГРОКОВ <b>✳</b></span></footer>
  </main>
  <div class="game-overlay hidden" id="game-overlay">
    <div class="hud-top"><span class="hud-brand">MINEWEB <i>ALPHA</i></span><span class="hud-help">WASD — движение · мышь — обзор · ЛКМ — убрать блок · ПКМ — поставить · ESC — выход</span><button id="exit-game">ВЫЙТИ ×</button></div>
    <div class="crosshair">＋</div><div class="hotbar" id="hotbar"></div><div class="toast" id="toast">МИР ЗАГРУЖЕН</div>
  </div>
`;

const colors = {grass:0x78a94b, dirt:0x876044, stone:0x92999b, wood:0x91613b, leaves:0x477d3d, sand:0xd9c27d};
let renderer, scene, camera, animation, controlsActive = false, pointerLocked = false;
let worldGroup, raycaster, selected = 0;
const blockTypes = Object.keys(colors);
const keys = {};
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();
const clock = new THREE.Clock();
const blockMeshes = new Map();
const blockKey = (x,y,z) => `${x},${y},${z}`;

function addBlock(x,y,z,type='grass') {
  const key = blockKey(x,y,z);
  if (blockMeshes.has(key)) return;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial({color:colors[type] ?? colors.grass}));
  mesh.position.set(x,y,z);
  mesh.userData = {x,y,z,type};
  mesh.castShadow = true; mesh.receiveShadow = true;
  worldGroup.add(mesh); blockMeshes.set(key,mesh);
}
function removeBlock(mesh) {
  const {x,y,z} = mesh.userData;
  worldGroup.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose();
  blockMeshes.delete(blockKey(x,y,z));
}
function makeTree(x,z) {
  for(let y=1;y<4;y++) addBlock(x,y,z,'wood');
  for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) for(let dy=0;dy<=2;dy++) {
    if(Math.abs(dx)+Math.abs(dz)+dy<6 && !(dx===0&&dz===0&&dy===0)) addBlock(x+dx,3+dy,z+dz,'leaves');
  }
}
function createScene() {
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x9bc7d0); scene.fog = new THREE.Fog(0x9bc7d0, 18, 48);
  camera = new THREE.PerspectiveCamera(72, 1, 0.1, 100); camera.position.set(0,3.2,8); camera.lookAt(0,0,0);
  renderer = new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  document.querySelector('#world').appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe5f5ff,0x596344,2));
  const sun = new THREE.DirectionalLight(0xffedc4,2.2); sun.position.set(-8,14,7); sun.castShadow=true; scene.add(sun);
  worldGroup = new THREE.Group(); scene.add(worldGroup);
  for(let x=-13;x<=13;x++) for(let z=-13;z<=13;z++) {
    addBlock(x,0,z, (x+z)%7===0?'dirt':'grass');
    if(Math.random()>.94 && Math.abs(x)+Math.abs(z)>5) makeTree(x,z);
  }
  for(let x=-5;x<=5;x++) for(let z=-5;z<=5;z++) if(Math.random()>.82) addBlock(x,1,z,'stone');
  raycaster = new THREE.Raycaster();
  resize();
  window.addEventListener('resize',resize);
  renderer.domElement.addEventListener('click',()=>{ if(controlsActive) renderer.domElement.requestPointerLock(); });
  document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===renderer.domElement;});
  document.addEventListener('mousemove',e=>{if(pointerLocked){camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.002;camera.rotation.x-=e.movementY*.002;camera.rotation.x=Math.max(-1.45,Math.min(1.45,camera.rotation.x));}});
  document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&controlsActive&&!pointerLocked) exitGame();});
  document.addEventListener('keyup',e=>keys[e.code]=false);
  renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
  renderer.domElement.addEventListener('mousedown',e=>{if(!controlsActive||!pointerLocked)return; e.preventDefault(); interact(e.button===2);});
  animate();
}
function interact(place) {
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const hits=raycaster.intersectObjects(worldGroup.children,false);
  if(!hits.length||hits[0].distance>7)return;
  const hit=hits[0], data=hit.object.userData;
  if(place){const n=hit.face.normal;const p=hit.object.position.clone().add(n);addBlock(Math.round(p.x),Math.round(p.y),Math.round(p.z),blockTypes[selected]);}
  else if(data.y>0) removeBlock(hit.object);
}
function resize() {
  if(!renderer)return;
  const host=renderer.domElement.parentElement;
  if(!host)return;
  const rect=host.getBoundingClientRect();
  const w=Math.max(1,Math.floor(rect.width)),h=Math.max(1,Math.floor(rect.height));
  camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
}
function animate() {
  animation=requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  if(controlsActive&&pointerLocked){
    direction.set(Number(keys.KeyD)-Number(keys.KeyA),0,Number(keys.KeyS)-Number(keys.KeyW)).normalize();
    const speed=keys.ShiftLeft?9:5;
    const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));
    camera.position.addScaledVector(forward,-direction.z*speed*dt);
    camera.position.addScaledVector(right,direction.x*speed*dt);
    camera.position.y=2.4;
  }
  renderer.render(scene,camera);
}
function enterGame(){controlsActive=true;document.querySelector('#game-overlay').classList.remove('hidden');document.querySelector('#game-overlay').appendChild(renderer.domElement);resize();renderer.domElement.requestPointerLock();document.querySelector('#toast').textContent='ТЫ В МИРЕ MINEWEB';}
function exitGame(){controlsActive=false;document.exitPointerLock?.();document.querySelector('#game-overlay').classList.add('hidden');document.querySelector('#world').appendChild(renderer.domElement);resize();}
function setMessage(t){document.querySelector('#room-message').textContent=t;}
function makeCode(){return String(Math.floor(100+Math.random()*900))+'-'+String(Math.floor(100+Math.random()*900));}
document.querySelector('#play').addEventListener('click',enterGame);
document.querySelector('#create-room').addEventListener('click',()=>{const code=makeCode();setMessage('код комнаты: '+code+' · мультиплеер пока в разработке');});
document.querySelector('#join-room').addEventListener('click',()=>{const code=document.querySelector('#room-code').value.trim();setMessage(/^\d{3}-\d{3}$/.test(code)?'код принят визуально. сервер комнат подключим следующим этапом.':'введи код в формате 555-111');});
document.querySelector('#room-code').addEventListener('input',e=>{let v=e.target.value.replace(/\D/g,'').slice(0,6);if(v.length>3)v=v.slice(0,3)+'-'+v.slice(3);e.target.value=v;});
document.querySelector('#exit-game').addEventListener('click',exitGame);
document.querySelector('#hotbar').innerHTML=blockTypes.map((b,i)=>`<button type="button" class="slot ${i===0?'active':''}" data-index="${i}" title="${b}"><span style="background:#${colors[b].toString(16).padStart(6,'0')}"></span><small>${i+1}</small></button>`).join('');
document.querySelectorAll('.slot').forEach(el=>el.addEventListener('click',e=>{e.stopPropagation();selected=Number(el.dataset.index);document.querySelectorAll('.slot').forEach(s=>s.classList.toggle('active',s===el));document.querySelector('#toast').textContent='ВЫБРАН БЛОК: '+blockTypes[selected].toUpperCase();}));
document.addEventListener('keydown',e=>{if(e.code.startsWith('Digit')&&Number(e.key)>=1&&Number(e.key)<=6){selected=Number(e.key)-1;document.querySelectorAll('.slot').forEach((s,i)=>s.classList.toggle('active',i===selected));}});
createScene();
