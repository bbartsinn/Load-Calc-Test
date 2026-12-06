import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { buildEngine } from './engine-model.js';
import { buildCoolingSystems } from './cooling-systems.js';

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
  const cooling=buildCoolingSystems(THREE,model);
  scene.add(cooling.root);
  const defaultCoolingLabels=!window.matchMedia('(max-width: 600px)').matches;
  el('cooling-labels').checked=defaultCoolingLabels;cooling.setLabelsVisible?.(defaultCoolingLabels);
  const engineParts=model.parts;
  const parts=[...engineParts,...cooling.parts];
  const enginePartIds=new Set(engineParts.map(part=>part.id));
  const partById=new Map(parts.map(part=>[part.id,part]));
  const categories=[...new Set(engineParts.map(part=>part.category))];
  const categoryInputs=new Map();
  for(const part of parts)part.group.traverse(node=>{node.userData.s63PartId=part.id;});
  const bounds=model.bounds?.clone()||new THREE.Box3().setFromObject(model.root);
  const sphere=bounds.getBoundingSphere(new THREE.Sphere());
  const center=sphere.center.clone();
  const radius=sphere.radius;
  camera.near=Math.max(.005,radius/1000);camera.far=radius*100;
  controls.minDistance=radius*.25;controls.maxDistance=radius*15;
  let selectedPart=null,programmatic=false,mode='explore',circuit='charge-air';
  let playing=true,runAngle=0,runSpeed=1,coolingTime=0,monitoredCylinder=1;
  const headLifts={a:0,b:0};
  const baseMaterials=new Map(),styledMaterials=new Map();
  for(const part of parts)part.group.traverse(mesh=>{if(mesh.isMesh)baseMaterials.set(mesh,mesh.material);});
  const ghostCategories=new Set(['outer-cover','intercoolers','valve-covers','heads','block','cylinders','intake','sump','exhaust','cooling','turbos']);
  const strokeColors={intake:'#79d9ff',compression:'#e5c96e',power:'#ff9468',exhaust:'#c1b0ed'};
  const directions={front:[0,.12,1],rear:[0,.12,-1],left:[-1,.08,0],right:[1,.08,0],top:[0,1,.001],bottom:[0,-1,.001],reset:[7,5,8]};

  function viewFrame(){
    const visibleBounds=new THREE.Box3();
    for(const root of [model.root,cooling.root]){
      root.updateMatrixWorld(true);
      root.traverseVisible(node=>{if(node.isMesh)visibleBounds.union(new THREE.Box3().setFromObject(node));});
    }
    if(visibleBounds.isEmpty())visibleBounds.copy(bounds);
    return visibleBounds.getBoundingSphere(new THREE.Sphere());
  }
  function fitDistance(frameRadius=radius){
    const vertical=THREE.MathUtils.degToRad(camera.fov);
    const horizontal=2*Math.atan(Math.tan(vertical/2)*camera.aspect);
    const padding=mode==='cooling'?1.06:(camera.aspect<.8?.88:1.06);
    return frameRadius/Math.sin(Math.min(vertical,horizontal)/2)*padding;
  }
  function clearInertia(){
    const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;
  }
  function setView(name='reset'){
    const direction=new THREE.Vector3(...(directions[name]||directions.reset)).normalize();
    const frame=viewFrame();
    programmatic=true;clearInertia();
    controls.target.copy(frame.center);camera.position.copy(frame.center).addScaledVector(direction,fitDistance(frame.radius));
    camera.far=Math.max(radius,frame.radius)*100;camera.updateProjectionMatrix();controls.maxDistance=Math.max(radius,frame.radius)*15;
    controls.update();programmatic=false;
    el('camera-view').value=name==='reset'?'free':name;
    el('view-status').textContent=name==='reset'?'FRONT QUARTER':`${name.toUpperCase()} VIEW`;
  }
  function syncCategoryInputs(){
    for(const [category,input]of categoryInputs){
      const group=engineParts.filter(part=>part.category===category);
      const count=group.filter(part=>part.group.visible).length;
      input.checked=count===group.length;input.indeterminate=count>0&&count<group.length;
    }
  }
  function inheritedFlag(mesh,key){
    for(let node=mesh;node;node=node.parent)if(node.userData[key])return true;
    return false;
  }
  function refreshMaterials(){
    for(const [mesh,materials]of styledMaterials){
      for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])material.dispose();
      mesh.material=materials;
    }
    styledMaterials.clear();
    const ghostActive=mode==='run'?el('run-ghost').checked:mode==='cooling'&&el('cooling-ghost').checked;
    for(const [mesh,original]of baseMaterials){
      const part=partById.get(mesh.userData.s63PartId);
      const highlighted=part===selectedPart;
      const keepCooler=mode==='cooling'&&part?.category==='intercoolers';
      const ghost=Boolean(ghostActive&&part&&enginePartIds.has(part.id)&&(ghostCategories.has(part.category)||part.id==='timing-covers')&&!keepCooler&&!inheritedFlag(mesh,'keepOpaque'));
      mesh.userData.s63Ghosted=ghost;
      if(inheritedFlag(mesh,'dynamicMaterial')||(!ghost&&!highlighted))continue;
      const style=source=>{
        const material=source.clone();
        if(ghost){material.transparent=true;material.opacity=highlighted?.28:.10;material.depthWrite=false;}
        if(highlighted){if(material.emissive){material.emissive.set(0x13b894);material.emissiveIntensity=.36;}if(material.color)material.color.lerp(new THREE.Color(0xa2ffe8),.18);}
        return material;
      };
      mesh.material=Array.isArray(original)?original.map(style):style(original);styledMaterials.set(mesh,original);
    }
  }
  function clearSelection(){
    selectedPart=null;refreshMaterials();el('selection-card').hidden=true;el('find-component').value='';el('find-cooling-component').value='';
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
    selectedPart=part;part.group.visible=true;syncCategoryInputs();refreshMaterials();
    el('selected-name').textContent=part.name;el('selected-description').textContent=part.description;
    el('selection-card').hidden=false;el('find-component').value=part.id;el('find-cooling-component').value=part.id;
    if(focus)focusPart(part);
  }
  function setCategoryVisible(category,visible){
    for(const part of engineParts)if(part.category===category)part.group.visible=visible;
    if(selectedPart&&!selectedPart.group.visible)clearSelection();syncCategoryInputs();
  }
  function showAll(){
    engineParts.forEach(part=>part.group.visible=true);
    if(mode==='cooling')cooling.parts.filter(part=>circuit==='both'||part.circuit===circuit).forEach(part=>part.group.visible=true);
    syncCategoryInputs();
  }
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
    const count=document.createElement('span');count.className='category-count';count.textContent=String(engineParts.filter(part=>part.category===category).length);
    label.append(input,text,count);el('category-list').append(label);categoryInputs.set(category,input);
  }
  for(const part of engineParts){const option=document.createElement('option');option.value=part.id;option.textContent=part.name;el('find-component').append(option);}
  syncCategoryInputs();

  function systemCards(target){
    target.replaceChildren();
    for(const system of cooling.systems.filter(system=>circuit==='both'||system.id===circuit)){
      const card=document.createElement('section');card.className='system-detail';card.style.setProperty('--system-color',system.color);
      const heading=document.createElement('h3');heading.textContent=system.name;
      const summary=document.createElement('p');summary.textContent=system.summary;
      const list=document.createElement('ul');
      for(const detail of system.details||[]){const item=document.createElement('li');item.textContent=detail;list.append(item);}
      card.append(heading,summary,list);target.append(card);
    }
  }
  function setCircuit(value,{fit=true}={}){
    circuit=['engine','charge-air','both'].includes(value)?value:'charge-air';
    cooling.setVisible(mode==='cooling'?circuit:'none');
    document.querySelectorAll('[data-circuit]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.circuit===circuit)));
    systemCards(el('cooling-details'));systemCards(el('diagram-details'));
    el('cooling-diagram').innerHTML=cooling.getDiagram(circuit);
    el('diagram-title').textContent=circuit==='both'?'Two separate cooling circuits':cooling.systems.find(system=>system.id===circuit).name;
    const picker=el('find-cooling-component');picker.replaceChildren();
    const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose a component…';picker.append(placeholder);
    const available=cooling.parts.filter(part=>circuit==='both'||part.circuit===circuit);
    if(circuit!=='engine')available.push(...engineParts.filter(part=>part.category==='intercoolers'));
    for(const part of available){const option=document.createElement('option');option.value=part.id;option.textContent=part.name;picker.append(option);}
    if(selectedPart?.circuit&&circuit!=='both'&&selectedPart.circuit!==circuit)clearSelection();
    if(fit&&mode==='cooling')setView();
  }
  function assembleEngine({fit=false}={}){
    clearSelection();showAll();
    model.rig?.resetAssembled();
    for(const bank of ['a','b']){
      headLifts[bank]=0;model.rig?.setHeadLift(bank,0);
      el(`head-lift-${bank}`).value='0';el(`head-lift-${bank}-value`).value='0%';
    }
    if(fit)setView();
  }
  function setHeadLift(bank,value){
    if(mode!=='explore')return;
    headLifts[bank]=THREE.MathUtils.clamp(Number(value),0,1);model.rig?.setHeadLift(bank,headLifts[bank]);
    el(`head-lift-${bank}`).value=String(headLifts[bank]);el(`head-lift-${bank}-value`).value=`${Math.round(headLifts[bank]*100)}%`;
    if(headLifts[bank]>0)setCategoryVisible('outer-cover',false);
  }
  function fitCurrentDirection(){
    const direction=camera.position.clone().sub(controls.target).normalize();const frame=viewFrame();
    programmatic=true;clearInertia();controls.target.copy(frame.center);camera.position.copy(frame.center).addScaledVector(direction,fitDistance(frame.radius));controls.update();programmatic=false;
    el('view-status').textContent='HEAD SEPARATION';el('camera-view').value='free';
  }
  function syncEffects(){
    model.rig?.setAirflowVisible(mode==='run'&&el('run-airflow').checked);
    model.rig?.setCombustionVisible(mode==='run'&&el('run-combustion').checked);
  }
  function setPlaying(value){
    playing=Boolean(value);model.rig?.setRunning(mode==='run'&&playing);
    el('run-play').textContent=playing?'Pause':'Play';el('run-play').setAttribute('aria-label',playing?'Pause engine animation':'Play engine animation');
  }
  function updateRunReadout(){
    const state=model.rig?.getState?.()||{};
    const degrees=state.cycleDegrees??((runAngle%(Math.PI*4)+Math.PI*4)%(Math.PI*4))*180/Math.PI;
    const displayDegrees=!playing&&Math.abs(runAngle-Math.PI*4)<.0001?720:degrees;
    const cylinder=(state.cylinders||[]).find(item=>Number(item.number)===monitoredCylinder);
    let stroke=String(cylinder?.stroke||'intake').toLowerCase().replace(/ stroke$/,'');
    if(stroke==='combustion')stroke='power';
    const color=strokeColors[stroke]||'#8ce4d2';
    const phase=cylinder?.phaseDegrees??degrees;
    const progress=cylinder?.strokeProgress??(((phase%180)+180)%180)/180;
    el('monitored-cylinder-name').textContent=`CYLINDER ${monitoredCylinder}`;
    el('stroke-name').textContent=stroke.charAt(0).toUpperCase()+stroke.slice(1);
    el('running-hud').style.setProperty('--stroke-color',color);el('run-controls').style.setProperty('--stroke-color',color);
    el('stroke-progress-fill').style.width=`${Math.round(progress*100)}%`;
    el('cycle-angle').textContent=`${Math.floor(displayDegrees)}° / 720°`;
    el('cycle-position').value=String(Math.floor(displayDegrees));el('cycle-position-value').value=`${Math.floor(displayDegrees)}°`;
    el('run-speed-label').textContent=`Slow motion · ${12/runSpeed} s / cycle`;
    document.querySelectorAll('[data-stroke]').forEach(item=>item.classList.toggle('is-active',item.dataset.stroke===stroke));
    if(state.firingOrder)el('firing-order').textContent=`Firing order: ${Array.isArray(state.firingOrder)?state.firingOrder.join(' – '):state.firingOrder}`;
  }
  function setMode(next){
    if(!['explore','cooling','run'].includes(next))return;
    clearSelection();setPartsOpen(false);mode=next;
    workspace.classList.toggle('mode-running',mode==='run');workspace.dataset.mode=mode;
    document.querySelectorAll('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
    el('explore-controls').hidden=mode!=='explore';el('cooling-controls').hidden=mode!=='cooling';el('run-controls').hidden=mode!=='run';
    el('cooling-hud').hidden=mode!=='cooling';el('running-hud').hidden=mode!=='run';
    el('controls-button-label').textContent=mode==='explore'?'Parts':'Controls';
    el('controls-overline').textContent=mode==='explore'?'LOOK INSIDE':mode==='cooling'?'TWO SEPARATE CIRCUITS':'FOUR-STROKE CYCLE';
    el('parts-title').textContent=mode==='explore'?'Engine components':mode==='cooling'?'Cooling systems':'Animation controls';
    el('isolate-selection').hidden=mode!=='explore';
    for(const id of ['hide-selection','restore-parts'])el(id).hidden=mode==='run';
    if(mode!=='explore')assembleEngine();
    cooling.setVisible(mode==='cooling'?circuit:'none');
    if(mode==='run'){runAngle=0;model.rig?.update(runAngle);setPlaying(true);}else model.rig?.setRunning(false);
    syncEffects();refreshMaterials();updateRunReadout();setView();
  }
  for(const source of cooling.sources){
    const entry=document.createElement('section');entry.className='source-entry';
    const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=source.title;
    const pages=document.createElement('p');pages.textContent=source.pages||'';entry.append(link,pages);el('sources-list').append(entry);
  }
  function openDialog(id){const dialog=el(id);if(!dialog.open)dialog.showModal();}
  for(const id of ['open-sources','open-sources-panel'])el(id).addEventListener('click',()=>openDialog('sources-dialog'));
  for(const id of ['open-diagram','open-diagram-panel'])el(id).addEventListener('click',()=>openDialog('cooling-diagram-dialog'));
  el('diagram-sources').addEventListener('click',()=>{el('cooling-diagram-dialog').close();openDialog('sources-dialog');});
  document.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>el(button.dataset.closeDialog).close()));
  document.querySelectorAll('.content-dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog&&event.clientX){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}}));
  document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.mode)));
  document.querySelectorAll('[data-circuit]').forEach(button=>button.addEventListener('click',()=>setCircuit(button.dataset.circuit)));
  for(const bank of ['a','b']){
    el(`head-lift-${bank}`).addEventListener('input',event=>setHeadLift(bank,event.target.value));
    el(`head-lift-${bank}`).addEventListener('change',fitCurrentDirection);
  }
  el('assemble-engine').addEventListener('click',()=>assembleEngine({fit:true}));
  el('cooling-ghost').addEventListener('change',refreshMaterials);el('run-ghost').addEventListener('change',refreshMaterials);
  el('cooling-labels').addEventListener('change',event=>cooling.setLabelsVisible?.(event.target.checked));
  el('find-cooling-component').addEventListener('change',event=>{if(event.target.value){selectPart(event.target.value,{focus:true});setPartsOpen(false);}});
  el('show-cooling-parts').addEventListener('click',showAll);
  el('run-airflow').addEventListener('change',syncEffects);el('run-combustion').addEventListener('change',syncEffects);
  el('run-play').addEventListener('click',()=>setPlaying(!playing));
  el('run-speed').addEventListener('change',event=>{runSpeed=Number(event.target.value);updateRunReadout();});
  el('monitor-cylinder').addEventListener('change',event=>{monitoredCylinder=Number(event.target.value);updateRunReadout();});
  el('cycle-position').addEventListener('input',event=>{setPlaying(false);runAngle=Number(event.target.value)*Math.PI/180;model.rig?.update(runAngle);updateRunReadout();});
  setCircuit(circuit,{fit:false});

  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  function pick(event){
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    camera.updateMatrixWorld();scene.updateMatrixWorld(true);raycaster.setFromCamera(pointer,camera);
    const meshes=[];
    for(const root of [model.root,cooling.root])root.traverseVisible(node=>{if(node.isMesh&&node.userData.s63PartId&&!node.userData.s63Ghosted)meshes.push(node);});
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
  el('hide-selection').addEventListener('click',()=>{if(mode!=='run'&&selectedPart){selectedPart.group.visible=false;clearSelection();syncCategoryInputs();}});
  el('isolate-selection').addEventListener('click',()=>{if(mode==='explore'&&selectedPart){engineParts.forEach(part=>part.group.visible=part===selectedPart);syncCategoryInputs();focusPart();}});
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
  for(const bank of model.rig?.banks||[])if(el(`head-${bank.id}-label`))el(`head-${bank.id}-label`).textContent=bank.label;
  new ResizeObserver(resize).observe(host);resize();setMode('explore');controls.saveState();
  let lastFrame=performance.now(),lastReadout=0;
  renderer.setAnimationLoop(time=>{
    const delta=Math.max(0,Math.min((time-lastFrame)/1000,.1));lastFrame=time;
    if(mode==='run'){
      if(playing)runAngle+=delta*Math.PI*4/12*runSpeed;
      model.rig?.update(runAngle);
      if(time-lastReadout>90){updateRunReadout();lastReadout=time;}
    }
    if(mode==='cooling'){if(el('cooling-flow').checked)coolingTime+=delta;cooling.update(coolingTime);}
    controls.update();renderer.render(scene,camera);
  });
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();showFailure(new Error('WebGL context lost'));});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{el('fallback-panel').hidden=true;resize();});
  el('loading-panel').hidden=true;window.__S63_READY__=true;
  window.__S63_VIEWER__={scene,camera,controls,model,parts,renderer,cooling,rig:model.rig,selectPart,setCategoryVisible,setView,setMode,setCircuit,setHeadLift,setPlaying,getState:()=>({mode,circuit,playing,runSpeed,headLifts:{...headLifts},rig:model.rig?.getState()})};
}catch(error){showFailure(error);}
