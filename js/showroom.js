import * as THREE from 'three';
import { withDetail, tube, mesh, interior } from './models/common.js';
import { buildCountachShowroom } from './models/showroom-countach.js';
import { buildP911Showroom } from './models/showroom-p911.js';
import { buildMclarenShowroom } from './models/showroom-mclaren.js';
import { buildDucatiShowroom } from './models/showroom-ducati.js';
import { buildBmwBikeShowroom } from './models/showroom-bmwbike.js';
import { buildPlaidShowroom } from './models/showroom-plaid.js';
import { buildRoadsterShowroom } from './models/showroom-roadster.js';
import { buildSemiShowroom } from './models/showroom-semi.js';
import { applyGltfVehiclePaint, loadRaceModel, loadShowroomModel } from './models/gltf-vehicles.js';

const thumbnails = new Map();

function dispose(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  root.traverse(o => {
    let gltfAsset = false;
    for (let parent = o; parent; parent = parent.parent) if (parent.userData?.gltfAsset) { gltfAsset = true; break; }
    if (o.geometry && !gltfAsset) geometries.add(o.geometry);
    for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
      materials.add(m);
      if (!gltfAsset) for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    }
  });
  textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose()); geometries.forEach(g => g.dispose());
}

function vehicle(def, asset = null) {
  const build = ({countach:buildCountachShowroom,p911:buildP911Showroom,mclaren:buildMclarenShowroom,ducati:buildDucatiShowroom,bmwbike:buildBmwBikeShowroom,plaid:buildPlaidShowroom,roadster:buildRoadsterShowroom,semi:buildSemiShowroom})[def.id] ?? def.build;
  const wheelNames = def.kind === 'bike' ? ['wheel_front','wheel_rear']
    : def.kind === 'truck' ? ['wheel_FL','wheel_FR','wheel_R1L','wheel_R1R','wheel_R2L','wheel_R2R']
      : ['wheel_FL','wheel_FR','wheel_RL','wheel_RR'];
  const model = asset ? {
    car: applyGltfVehiclePaint(asset, def),
    wheels: wheelNames.map(name => asset.getObjectByName(name)).filter(Boolean),
  } : withDetail('showroom', () => build(def, 'naniwa'));
  const {car} = model;
  if (asset) car.userData.gltfAsset = true;
  if(model.rider) model.rider.visible=false;
  model.flames?.forEach(f=>{f.visible=false;});
  if(!asset&&def.kind==='bike'&&!model.showroomStand) {
    const steel=new THREE.MeshStandardMaterial({color:0xadb6c5,metalness:.9,roughness:.25});
    const stand=new THREE.Group();car.add(stand);
    withDetail('showroom',()=>{
      tube(stand,steel,[[-.18,.30,-.74],[-.26,.10,-.85],[-.26,.045,-1.15],[.26,.045,-1.15],[.26,.10,-.85],[.18,.30,-.74]],.018,true);
      for(const x of [-.28,.28])mesh(stand,new THREE.CylinderGeometry(.045,.045,.04,24),new THREE.MeshStandardMaterial({color:0x141720,roughness:.8}),[x,.045,-1.10],[0,0,Math.PI/2]);
    });
  } else if(!asset&&!model.showroomInterior) {
    withDetail('showroom',()=>interior(model.body,model.m,{pos:def.kind==='truck'?[0,1.0,1.6]:[0,.25,-.05],scale:def.kind==='truck'?1.25:.8,width:def.width*.64}));
  }
  const textures = new Map(), materials = new Set();
  car.traverse(o => {
    if (!o.material) return;
    const primaryMaterial = Array.isArray(o.material) ? o.material[0] : o.material;
    const clone = m => {
      if (materials.has(m)) return m;
      materials.add(m);
      const copy = m;
      for (const [key, value] of Object.entries(copy)) if (value?.isTexture) {
        if (!textures.has(value)) { const t = value.clone(); t.needsUpdate = true; textures.set(value, t); }
        copy[key] = textures.get(value);
      }
      return copy;
    };
    if (o.isSprite || (o.userData.dynamic && o.isMesh) || (o.isMesh && primaryMaterial?.isMeshBasicMaterial && primaryMaterial.map && o.rotation.x === -Math.PI / 2)) o.visible = false;
    o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material);
    o.castShadow = o.isMesh; o.receiveShadow = o.isMesh;
  });
  car.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  car.traverseVisible(o => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
  });
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const scale = 4.8 / Math.max(size.x, size.z, size.y * 1.4);
  car.position.set(-center.x * scale, .111 - bounds.min.y * scale, -center.z * scale);
  car.scale.setScalar(scale);
  car.userData.showroomSize=size.multiplyScalar(scale);
  car.userData.bike=def.kind==='bike';
  car.userData.truck=def.kind==='truck';
  car.updateMatrixWorld(true);
  const fitPoints=[];
  car.traverseVisible(o=>{
    if(!o.isMesh)return;
    const box=o.geometry.boundingBox;
    if(!box)return;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])fitPoints.push(new THREE.Vector3(x,y,z).applyMatrix4(o.matrixWorld));
  });
  car.userData.showroomPoints=fitPoints;
  car.userData.contacts=model.wheels.map(w=>w.getWorldPosition(new THREE.Vector3()));
  return car;
}

function studio(host, defs, cards) {
  const phoneQuality = new URLSearchParams(location.search).get('platform') === 'ios'
    || /iPhone|iPod|Android.*Mobile|Mobile/i.test(navigator.userAgent || '')
    || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 500);
  const renderer = new THREE.WebGLRenderer({ antialias: !phoneQuality, preserveDrawingBuffer: !phoneQuality, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phoneQuality ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled = !phoneQuality; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement; canvas.className = 'showroom-canvas'; host.prepend(canvas);
  const thumbnailTarget = new THREE.WebGLRenderTarget(560, 280);
  thumbnailTarget.texture.colorSpace = THREE.SRGBColorSpace;
  const thumbnailPixels = new Uint8Array(560 * 280 * 4);
  const thumbnailCanvas = document.createElement('canvas'); thumbnailCanvas.width = 560; thumbnailCanvas.height = 280;
  const thumbnailContext = thumbnailCanvas.getContext('2d');
  const thumbnailImage = thumbnailContext.createImageData(560, 280);
  const thumbCanvas=document.createElement('canvas'); thumbCanvas.width=280; thumbCanvas.height=140;
  const thumbContext=thumbCanvas.getContext('2d');
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#080c19', 15, 35);
  const camera = new THREE.PerspectiveCamera(36, 2, .1, 60);
  const aim = new THREE.Vector3(0, .9, 0);
  let car;
  function frameCamera(aspect, vehicleToFrame = car) {
    camera.aspect = aspect;
    const size=vehicleToFrame?.userData.showroomSize??new THREE.Vector3(2,1.3,4.8);
    aim.y=.111+size.y*(vehicleToFrame?.userData.bike||vehicleToFrame?.userData.truck?.46:.315);
    const corners=[];
    for(const x of [-1,1])for(const y of [0,1])for(const z of [-1,1])corners.push(new THREE.Vector3(x*size.x/2,.111+y*size.y,z*size.z/2));
    const silhouette=vehicleToFrame?.userData.showroomPoints??corners;
    function fits(distance) {
      const side=vehicleToFrame?.userData.bike?.88:vehicleToFrame?.userData.truck?.9:.82;
      const front=vehicleToFrame?.userData.bike?.475:vehicleToFrame?.userData.truck?.436:.572;
      camera.position.set(distance*side,aim.y+distance*(vehicleToFrame?.userData.truck?.11:.17),distance*front);camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const projected=silhouette.map(p=>p.clone().project(camera)),xs=projected.map(p=>p.x),ys=projected.map(p=>p.y);
      return Math.max(...xs)-Math.min(...xs)<=1.7 && Math.max(...ys)<1.08 && Math.min(...ys)>-1.08;
    }
    let low=2,high=25;
    for(let i=0;i<20;i++){const mid=(low+high)/2;if(fits(mid))high=mid;else low=mid;}
    const zoom=vehicleToFrame?.userData.bike?0.82:vehicleToFrame?.userData.truck?0.9:0.87;
    if(!fits(Math.max(2,high*zoom)))fits(high);
  }
  function mesh(geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); scene.add(m); return m;
  }
  const env = new THREE.Scene(); env.background = new THREE.Color('#343638');
  for (const [x,y,z,w,h,color,intensity] of [[-4,5,2,3,7,'#fffaf4',3],[4,4,0,2,6,'#f1f5ff',3],[0,6,-3,7,2,'#ffffff',4],[-5,1,-3,.12,4,'#ff239e',.3],[5,2,2,.12,4,'#14dfff',.3]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}));
    panel.position.set(x,y,z); panel.lookAt(0,0,0); env.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer); const environment = pmrem.fromScene(env, .08, .1, 50);
  scene.environment = environment.texture; dispose(env); pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xe9edf3, 0x444444, 2));
  for (const [x,y,z,color,power] of [[-3,6,4,0xfff7ed,180],[4,4,-3,0xeef4ff,180],[-4,3,-3,0xffffff,90]]) {
    const light = new THREE.SpotLight(color,power,30,Math.PI/3,.7,2); light.position.set(x,y,z);
    light.castShadow = y === 6; light.shadow.mapSize.set(phoneQuality ? 512 : 1024, phoneQuality ? 512 : 1024); light.shadow.bias = -.0004; light.shadow.normalBias = .025; light.shadow.radius = 4;
    scene.add(light,light.target);
  }
  const floor = mesh(new THREE.PlaneGeometry(70,70),new THREE.MeshPhysicalMaterial({color:0x202329,metalness:.05,roughness:.8,specularIntensity:.15,envMapIntensity:.25}),0,-.13,0); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true;
  const table = mesh(new THREE.CylinderGeometry(3.25,3.3,.22,128),new THREE.MeshPhysicalMaterial({color:0x24292e,metalness:.05,roughness:.65,specularIntensity:.12,envMapIntensity:.22}),0,0,0); table.receiveShadow=true;
  const ring = mesh(new THREE.TorusGeometry(3.25,.016,12,128),new THREE.MeshBasicMaterial({color:0x588b90}),0,.10,0); ring.rotation.x=Math.PI/2;
  const pivot = new THREE.Group(); scene.add(pivot);
  const thumbnailPivot = new THREE.Group(); thumbnailPivot.visible = false; scene.add(thumbnailPivot);
  const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;
  const contactContext=contactCanvas.getContext('2d'),gradient=contactContext.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(0,0,0,.85)');gradient.addColorStop(.35,'rgba(0,0,0,.5)');gradient.addColorStop(1,'rgba(0,0,0,0)');contactContext.fillStyle=gradient;contactContext.fillRect(0,0,64,64);
  const contactTexture=new THREE.CanvasTexture(contactCanvas),contacts=new THREE.Group();pivot.add(contacts);
  const contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const signCanvas=document.createElement('canvas'); signCanvas.width=1024; signCanvas.height=256;
  const ctx=signCanvas.getContext('2d'); ctx.fillStyle='#080c19'; ctx.fillRect(0,0,1024,256); ctx.textAlign='center';
  ctx.fillStyle='#ff64ba'; ctx.font=`100px ${getComputedStyle(document.documentElement).getPropertyValue('--jp')}`; ctx.fillText('大阪 / ショールーム',512,120);
  ctx.fillStyle='#8ceaff'; ctx.font='28px monospace'; ctx.fillText('NANIWA MOTOR CLUB   //   EST. 2084',512,196);
  const signTexture=new THREE.CanvasTexture(signCanvas); signTexture.colorSpace=THREE.SRGBColorSpace;
  const sign=mesh(new THREE.PlaneGeometry(3.7,.925),new THREE.MeshBasicMaterial({map:signTexture,fog:false}),-2,2.25,-6);
  function placeSign(vehicleToFrame = car, parent = pivot){
    if(!vehicleToFrame)return;
    parent.updateMatrixWorld(true);const p=new THREE.Vector3();let top=-1;
    for(const vertex of vehicleToFrame.userData.showroomPoints)top=Math.max(top,p.copy(vertex).applyMatrix4(parent.matrixWorld).project(camera).y);
    const height=Math.min(.16,.96-top-.04);sign.visible=height>.015;if(!sign.visible)return;
    const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),cy=top+.04+height/2;
    sign.position.copy(camera.localToWorld(new THREE.Vector3(0,cy*tangent*10,-10)));sign.quaternion.copy(camera.quaternion);sign.scale.setScalar(height*tangent*10/.925);
  }
  const reflection = new THREE.WebGLRenderTarget(512,256, {generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const mirrorCamera = camera.clone();
  const reflectionPlane = mesh(new THREE.PlaneGeometry(18,18),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{image:{value:reflection.texture},matrix:{value:new THREE.Matrix4()}},vertexShader:`varying vec4 uvMirror; uniform mat4 matrix; void main(){ vec4 world=modelMatrix*vec4(position,1.); uvMirror=matrix*world; gl_Position=projectionMatrix*viewMatrix*world; }`,fragmentShader:`uniform sampler2D image; varying vec4 uvMirror; void main(){vec2 uv=uvMirror.xy/uvMirror.w; vec3 c=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) c+=texture2D(image,uv+vec2(float(i),float(j))*.0025).rgb/9.; gl_FragColor=vec4(c,.23);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}),0,-.115,0);
  reflectionPlane.rotation.x=-Math.PI/2;
  let selected=-1, raf=0, previous=0, fade=0, dead=false;
  function sizeStage() {
    const {width,height}=host.getBoundingClientRect(); if (!width || !height) return;
    renderer.setSize(width,height,false); frameCamera(width/height);
  }
  const resize = new ResizeObserver(sizeStage); resize.observe(host);
  let swapToken=0;
  async function swap(index) {
    if (selected===index) return;
    const token=++swapToken;
    if(car){pivot.remove(car);dispose(car);} selected=index; car=undefined; fade=0;
    host.dataset.ready='false';
    const def=defs[index];
    window.__loader?.show(new URLSearchParams(location.search).get('city')||'osaka');
    window.__loader?.set(.55,`Loading ${def.name}`);
    let asset=null;
    try { asset = phoneQuality ? await loadRaceModel(def.id) : await loadShowroomModel(def.id); } catch(e) { }
    if(dead||token!==swapToken){if(token===swapToken)window.__loader?.finish();return;}
    car=vehicle(def,asset); pivot.add(car); pivot.rotation.y=0;
    for(const child of [...contacts.children]){child.geometry.dispose();contacts.remove(child);}
    for(const p of car.userData.contacts){const shadow=new THREE.Mesh(new THREE.PlaneGeometry(.65,.85),contactMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.set(p.x,.112,p.z);contacts.add(shadow);}
    let triangles=0;car.traverseVisible(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});host.dataset.triangles=String(triangles);
    host.dataset.vehicle=def.id;
    frameCamera(camera.aspect);
    window.__loader?.set(1,'Ready');
    window.__loader?.finish();
  }
  function render() {
    placeSign();
    reflectionPlane.visible=false;
    mirrorCamera.copy(camera); mirrorCamera.position.y=-camera.position.y-.26;
    mirrorCamera.up.set(0,-1,0); mirrorCamera.lookAt(aim.x,-aim.y-.26,aim.z); mirrorCamera.updateMatrixWorld();
    const bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
    reflectionPlane.material.uniforms.matrix.value.copy(bias).multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    renderer.setRenderTarget(reflection); renderer.render(scene,mirrorCamera); renderer.setRenderTarget(null);
    reflectionPlane.visible=true; renderer.render(scene,camera);
  }
  async function renderThumbnails() {
    for (const [index, def] of defs.entries()) {
      const image = cards.children[index]?.querySelector('img');
      if (thumbnails.has(def.id)) {
        if (image) { image.src = thumbnails.get(def.id); image.dataset.thumbnailVehicle = def.id; }
        continue;
      }
      const previousAspect = camera.aspect;
      const previousPivotVisible = pivot.visible, previousThumbnailPivotVisible = thumbnailPivot.visible;
      const previousReflection = reflectionPlane.visible, previousContacts = contacts.visible;
      const previousSignPosition = sign.position.clone(), previousSignQuaternion = sign.quaternion.clone();
      const previousSignScale = sign.scale.clone(), previousSignVisible = sign.visible;
      let preview;
      try {
        const asset = await loadRaceModel(def.id);
        if (dead) return;
        preview = vehicle(def, asset);
        thumbnailPivot.add(preview);
        thumbnailPivot.rotation.y = 0; thumbnailPivot.scale.setScalar(1);
        pivot.visible = false; reflectionPlane.visible = false; contacts.visible = false;
        thumbnailPivot.visible = true;
        frameCamera(2, preview); placeSign(preview, thumbnailPivot);
        const renderTarget = renderer.getRenderTarget();
        try {
          renderer.setRenderTarget(thumbnailTarget); renderer.clear(); renderer.render(scene, camera);
        } finally {
          renderer.setRenderTarget(renderTarget);
        }
        renderer.readRenderTargetPixels(thumbnailTarget, 0, 0, 560, 280, thumbnailPixels);
        for (let y = 0; y < 280; y++) {
          const source = (279 - y) * 560 * 4;
          thumbnailImage.data.set(thumbnailPixels.subarray(source, source + 560 * 4), y * 560 * 4);
        }
        thumbnailContext.putImageData(thumbnailImage, 0, 0);
        thumbContext.clearRect(0, 0, 280, 140);
        thumbContext.drawImage(thumbnailCanvas, 0, 0, 280, 140);
        const dataUrl = thumbCanvas.toDataURL('image/png');
        thumbnails.set(def.id, dataUrl);
        if (image) { image.src = dataUrl; image.dataset.thumbnailVehicle = def.id; }
      } catch (error) {
        console.warn(`Showroom thumbnail unavailable for ${def.id}`, error);
      } finally {
        if (preview) { thumbnailPivot.remove(preview); dispose(preview); }
        thumbnailPivot.visible = previousThumbnailPivotVisible;
        pivot.visible = previousPivotVisible;
        reflectionPlane.visible = previousReflection; contacts.visible = previousContacts;
        sign.position.copy(previousSignPosition); sign.quaternion.copy(previousSignQuaternion);
        sign.scale.copy(previousSignScale); sign.visible = previousSignVisible;
        frameCamera(previousAspect, car);
      }
    }
  }
  void renderThumbnails();
  sizeStage();
  function tick(now) {
    if(dead || document.hidden) {raf=0; return;}
    const dt=THREE.MathUtils.clamp((now-previous)/1000,0,.05);previous=now;fade=Math.min(1,fade+dt*4);
    if(car){pivot.rotation.y+=dt*Math.PI/10; pivot.scale.setScalar(.92+.08*fade); canvas.style.opacity=String(.35+.65*fade);
      render(); if(fade===1)host.dataset.ready=defs[selected]?.id;}
    host.dataset.frames=String(Number(host.dataset.frames||0)+1); raf=requestAnimationFrame(tick);
  }
  function resume(){if(!raf&&!document.hidden){previous=performance.now();raf=requestAnimationFrame(tick);}}
  document.addEventListener('visibilitychange',resume); resume();
  return {swap, destroy(){dead=true;cancelAnimationFrame(raf);resize.disconnect();document.removeEventListener('visibilitychange',resume);thumbnailTarget.dispose();dispose(scene);scene.traverse(o=>o.shadow?.dispose());environment.dispose();reflection.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();}};
}

export function mountShowroom(defs, cards) {
  const title=document.querySelector('#title');
  const layout=document.createElement('section'); layout.className='showroom'; layout.setAttribute('aria-label','Vehicle showroom');
  const stage=document.createElement('div');stage.className='showroom-stage';
  const info=document.createElement('div');info.className='showroom-info';info.setAttribute('aria-live','polite');
  layout.append(stage,info);cards.before(layout);
  let active;
  function update(){
    const index=Math.max(0,[...cards.children].findIndex(c=>c.classList.contains('sel'))), def=defs[index];
    info.replaceChildren();
    const kicker=document.createElement('div');kicker.className='showroom-kicker';kicker.textContent=`SELECT YOUR MACHINE / 0${index+1}`;
    const name=document.createElement('h2');name.textContent=def.name;
    const trait=document.createElement('p');trait.textContent=def.trait+' · '+def.kind.toUpperCase();
    const specs=document.createElement('div');specs.className='showroom-specs';
    for(const [value,label] of [[Math.round(def.powerKw*1.341),'HP'],[Math.round(def.vmax*3.6),'KM/H'],[def.accel0to100.toFixed(1),'0–100 S'],[def.mass.toLocaleString(),'KG']]){
      const item=document.createElement('div'),strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=value;small.textContent=label;item.append(strong,small);specs.append(item);
    }
    info.append(kicker,name,trait,specs);
    for(const [label,value,max] of [['POWER',def.powerKw,1000],['ACCEL',7-def.accel0to100,7],['TOP SPEED',def.vmax,111],['GRIP',def.grip,6.5]]){
      const bar=document.createElement('div');bar.className='showroom-stat';const text=document.createElement('span');text.textContent=label;const track=document.createElement('i'),fill=document.createElement('i');fill.style.width=`${Math.min(100,value/max*100)}%`;track.append(fill);bar.append(text,track);info.append(bar);
    }
    if(title.classList.contains('hidden')){active?.destroy();active=undefined;return;}
    if(!active) active=studio(stage,defs,cards);
    active.swap(index);
  }
  new MutationObserver(update).observe(cards,{subtree:true,attributes:true,attributeFilter:['class']});
  new MutationObserver(update).observe(title,{attributes:true,attributeFilter:['class']});
  update();
}
