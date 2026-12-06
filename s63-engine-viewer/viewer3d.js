import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { buildEngine } from './engine-model.js';

const el=id=>document.getElementById(id);
const host=el('canvas-host');
const workspace=el('workspace');
const categoryNames={
  'outer-cover':'Outer engine cover',intercoolers:'Intercoolers','valve-covers':'Valve covers',heads:'Cylinder heads',turbos:'Turbochargers',gaskets:'Head gaskets',block:'Engine block',cylinders:'Cylinders / pistons',internals:'Internal components',intake:'Intake pipes',exhaust:'Exhaust components',cooling:'Cooling components',accessories:'Belts / accessories',sump:'Oil sump'
};

function showFailure(error){
  el('loading-panel').hidden=true;
  el('fallback-panel').hidden=false;
  console.error('S63 viewer:',error);
}

try {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  host.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','3D model of the original S63 engine');

  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,1,.01,500);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.085;
  controls.rotateSpeed=.7;controls.panSpeed=.8;controls.zoomSpeed=.85;
  controls.screenSpacePanning=true;
  controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;
  controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI;
  controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
  controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};

  scene.add(new THREE.HemisphereLight(0xdcefff,0x56606b,.85));
  const light=(color,intensity,x,y,z)=>{const item=new THREE.DirectionalLight(color,intensity);item.position.set(x,y,z);scene.add(item);};
  light(0xffffff,2.3,5,8,7);light(0xc2e3ff,1.25,-6,5,-5);light(0xffe4ce,.85,5,1,-6);light(0xc8f7ed,.65,-3,-5,2);
  const room=new RoomEnvironment();
  const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.04).texture;
  scene.environmentIntensity=.75;
  room.dispose();pmrem.dispose();

  const model=buildEngine(THREE);
  scene.add(model.root);
  const parts=model.parts;
  const partById=new Map(parts.map(part=>[part.id,part]));
  const categories=[...new Set(parts.map(part=>part.category))];
  const categoryInputs=new Map();
  for(const part of parts)part.group.traverse(node=>{node.userData.s63PartId=part.id;});
  const bounds=new THREE.Box3().setFromObject(model.root);
  const sphere=bounds.getBoundingSphere(new THREE.Sphere());
  const center=sphere.center.clone();
  const radius=sphere.radius;
  camera.near=Math.max(.005,radius/1000);camera.far=radius*100;
  controls.minDistance=radius*.25;controls.maxDistance=radius*15;
  let selectedPart=null,programmatic=false;
  const originalMaterials=new Map();
  const directions={front:[0,.12,1],rear:[0,.12,-1],left:[-1,.08,0],right:[1,.08,0],top:[0,1,.001],bottom:[0,-1,.001],reset:[7,5,8]};

  function fitDistance(){
    const vertical=THREE.MathUtils.degToRad(camera.fov);
    const horizontal=2*Math.atan(Math.tan(vertical/2)*camera.aspect);
    return radius/Math.sin(Math.min(vertical,horizontal)/2)*(camera.aspect<.8?.88:1.06);
  }
  function clearInertia(){
    const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;
  }
  function setView(name='reset'){
    const direction=new THREE.Vector3(...(directions[name]||directions.reset)).normalize();
    programmatic=true;clearInertia();
    controls.target.copy(center);camera.position.copy(center).addScaledVector(direction,fitDistance());
    controls.update();programmatic=false;
    el('camera-view').value=name==='reset'?'free':name;
    el('view-status').textContent=name==='reset'?'FRONT QUARTER':`${name.toUpperCase()} VIEW`;
  }
  function syncCategoryInputs(){
    for(const [category,input]of categoryInputs){
      const group=parts.filter(part=>part.category===category);
      const count=group.filter(part=>part.group.visible).length;
      input.checked=count===group.length;input.indeterminate=count>0&&count<group.length;
    }
  }
  function restoreMaterials(){
    for(const [mesh,materials]of originalMaterials){
      for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])material.dispose();
      mesh.material=materials;
    }
    originalMaterials.clear();
  }
  function clearSelection(){
    restoreMaterials();selectedPart=null;el('selection-card').hidden=true;el('find-component').value='';
  }
  function focusPart(part=selectedPart){
    if(!part)return;
    const partSphere=new THREE.Box3().setFromObject(part.group).getBoundingSphere(new THREE.Sphere());
    const direction=camera.position.clone().sub(controls.target).normalize();
    const distance=Math.max(partSphere.radius*3.2,radius*1.35);
    programmatic=true;clearInertia();controls.target.copy(partSphere.center);camera.position.copy(partSphere.center).addScaledVector(direction,distance);controls.update();programmatic=false;
    el('view-status').textContent='COMPONENT FOCUS';el('camera-view').value='free';
  }
  function selectPart(id,{focus=false}={}){
    const part=partById.get(id);if(!part)return;
    restoreMaterials();selectedPart=part;part.group.visible=true;syncCategoryInputs();
    part.group.traverse(node=>{
      if(!node.isMesh)return;
      originalMaterials.set(node,node.material);
      const highlight=original=>{const material=original.clone();if(material.emissive){material.emissive.set(0x13b894);material.emissiveIntensity=.36;}if(material.color)material.color.lerp(new THREE.Color(0xa2ffe8),.18);return material;};
      node.material=Array.isArray(node.material)?node.material.map(highlight):highlight(node.material);
    });
    el('selected-name').textContent=part.name;el('selected-description').textContent=part.description;
    el('selection-card').hidden=false;el('find-component').value=part.id;
    if(focus)focusPart(part);
  }
  function setCategoryVisible(category,visible){
    for(const part of parts)if(part.category===category)part.group.visible=visible;
    if(selectedPart&&!selectedPart.group.visible)clearSelection();syncCategoryInputs();
  }
  function showAll(){parts.forEach(part=>part.group.visible=true);syncCategoryInputs();}
  function setPartsOpen(open){
    el('parts-panel').hidden=!open;el('toggle-parts').setAttribute('aria-expanded',String(open));
    if(open)el('selection-card').hidden=true;else if(selectedPart)el('selection-card').hidden=false;
  }
  const orderedCategories=Object.keys(categoryNames).filter(category=>categories.includes(category));
  orderedCategories.push(...categories.filter(category=>!orderedCategories.includes(category)));
  for(const category of orderedCategories){
    const label=document.createElement('label');label.className='category-row';
    const input=document.createElement('input');input.type='checkbox';input.checked=true;input.dataset.category=category;
    input.addEventListener('change',()=>setCategoryVisible(category,input.checked));
    const text=document.createElement('span');text.textContent=categoryNames[category]||category;
    const count=document.createElement('span');count.className='category-count';count.textContent=String(parts.filter(part=>part.category===category).length);
    label.append(input,text,count);el('category-list').append(label);categoryInputs.set(category,input);
  }
  for(const part of parts){const option=document.createElement('option');option.value=part.id;option.textContent=part.name;el('find-component').append(option);}
  syncCategoryInputs();

  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  function pick(event){
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    camera.updateMatrixWorld();scene.updateMatrixWorld(true);raycaster.setFromCamera(pointer,camera);
    const meshes=[];model.root.traverseVisible(node=>{if(node.isMesh)meshes.push(node);});
    const hit=raycaster.intersectObjects(meshes,false)[0];
    if(hit){selectPart(hit.object.userData.s63PartId);setPartsOpen(false);}else clearSelection();
  }
  const touches=new Map();let gestureMoved=false,gestureCancelled=false;
  renderer.domElement.addEventListener('pointerdown',event=>{
    if(!touches.size){gestureMoved=false;gestureCancelled=false;}
    touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(touches.size>1)gestureMoved=true;
  },true);
  renderer.domElement.addEventListener('pointermove',event=>{
    const start=touches.get(event.pointerId);if(!start)return;
    if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>5){gestureMoved=true;host.classList.add('is-dragging');}
  },true);
  renderer.domElement.addEventListener('pointerup',event=>{
    const wasTracked=touches.has(event.pointerId);touches.delete(event.pointerId);
    if(!touches.size){host.classList.remove('is-dragging');if(wasTracked&&!gestureMoved&&!gestureCancelled&&event.button===0)pick(event);}
  },true);
  renderer.domElement.addEventListener('pointercancel',event=>{touches.delete(event.pointerId);gestureCancelled=true;if(!touches.size)host.classList.remove('is-dragging');},true);
  renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());
  controls.addEventListener('start',()=>{if(!programmatic){el('camera-view').value='free';el('view-status').textContent='FREE 360° ORBIT';}});

  function zoom(multiplier){
    const offset=camera.position.clone().sub(controls.target);
    const distance=THREE.MathUtils.clamp(offset.length()*multiplier,controls.minDistance,controls.maxDistance);
    programmatic=true;clearInertia();camera.position.copy(controls.target).add(offset.setLength(distance));controls.update();programmatic=false;
  }
  el('camera-view').addEventListener('change',event=>{if(event.target.value!=='free')setView(event.target.value);});
  el('reset-view').addEventListener('click',()=>setView());
  el('zoom-in').addEventListener('click',()=>zoom(.82));el('zoom-out').addEventListener('click',()=>zoom(1.22));
  el('toggle-parts').addEventListener('click',()=>setPartsOpen(el('parts-panel').hidden));el('close-parts').addEventListener('click',()=>setPartsOpen(false));
  el('show-all').addEventListener('click',showAll);el('restore-parts').addEventListener('click',showAll);
  el('hide-cover').addEventListener('click',()=>setCategoryVisible('outer-cover',false));
  el('find-component').addEventListener('change',event=>{if(event.target.value){selectPart(event.target.value,{focus:true});setPartsOpen(false);}});
  el('close-selection').addEventListener('click',clearSelection);el('focus-selection').addEventListener('click',()=>focusPart());
  el('hide-selection').addEventListener('click',()=>{if(selectedPart){selectedPart.group.visible=false;clearSelection();syncCategoryInputs();}});
  el('isolate-selection').addEventListener('click',()=>{if(selectedPart){parts.forEach(part=>part.group.visible=part===selectedPart);syncCategoryInputs();focusPart();}});
  el('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(workspace.requestFullscreen)await workspace.requestFullscreen();}catch(error){console.warn('Full screen unavailable',error);}});
  document.addEventListener('fullscreenchange',()=>el('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Enter full screen'));
  host.addEventListener('keydown',event=>{
    const delta=.12;const offset=camera.position.clone().sub(controls.target);const spherical=new THREE.Spherical().setFromVector3(offset);
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();clearInertia();
      if(event.key==='ArrowLeft')spherical.theta-=delta;if(event.key==='ArrowRight')spherical.theta+=delta;if(event.key==='ArrowUp')spherical.phi-=delta;if(event.key==='ArrowDown')spherical.phi+=delta;
      spherical.phi=THREE.MathUtils.clamp(spherical.phi,.0001,Math.PI-.0001);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));controls.update();el('view-status').textContent='FREE 360° ORBIT';el('camera-view').value='free';
    }else if(event.key==='+'||event.key==='='){event.preventDefault();zoom(.82);}else if(event.key==='-'){event.preventDefault();zoom(1.22);}else if(event.key.toLowerCase()==='r'){event.preventDefault();setView();}else if(event.key==='Escape'){clearSelection();setPartsOpen(false);}
  });
  function resize(){
    const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;
    camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);
  }
  new ResizeObserver(resize).observe(host);resize();setView();controls.saveState();
  renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();showFailure(new Error('WebGL context lost'));});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{el('fallback-panel').hidden=true;resize();});
  el('loading-panel').hidden=true;window.__S63_READY__=true;
  window.__S63_VIEWER__={scene,camera,controls,model,parts,renderer,selectPart,setCategoryVisible,setView};
}catch(error){showFailure(error);}
