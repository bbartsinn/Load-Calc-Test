/**
 * Original E70/E71 S63B44O0 cooling-system study.
 * The component inventory comes from BMW ST902 pp.27–29. Geometry, mounting
 * positions and hose paths are schematic, not a measured plumbing model.
 * In particular, ST902 does not establish the individual order of the two
 * charge-circuit pumps and two engine-mounted coolers. They are not drawn
 * as an asserted per-bank or serial-pump arrangement.
 */
export const COOLING_SOURCES = [
  {title:'BMW ST902 · E70/E71 M Complete Vehicle',pages:'27–29: original S63 cooling components; 22–23: exhaust and firing order',url:'https://bmwrepairguide.com/virtual-library/technical-training/ST902-E70-E71-M-Complete-Vehicle.pdf#page=27'},
  {title:'BMW · Original X5 M / X6 M technical press kit',pages:'2009 · S63B44O0, intake/exhaust arrangement and turbo after-run cooling',url:'https://newsroom.bmwgroup.com/americas/bmw-m-presents-two-ultra-high-performance-sports-activity-models-the-bmw-x5-m-and-x6-m'},
  {title:'BMW · N63 engine technical training',pages:'53–55: base-engine cooling architecture; not a source for S63-specific pump calibration',url:'https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1116%20N63%20Engine.pdf#page=56'},
  {title:'BMW · S63 cooling-system service procedure',pages:'17 00 039 · main circuit and turbo feed-line bleeding (BMW-authored service text, archived mirror)',url:'https://charm.li/BMW/2010/X6%20M%20%28E71%29%20V8-4.4L%20Turbo%20%28S63%29/Repair%20and%20Diagnosis/Engine%2C%20Cooling%20and%20Exhaust/Cooling%20System/Service%20and%20Repair/Procedures/17%2000%20039%20Venting%20Cooling%20System%20and%20Checking%20For%20Water%20Leaks/'},
  {title:'BMW · E7x/S63 turbo auxiliary pump documentation',pages:'Pump identification, p.2; not a present-day vehicle recall-status check',url:'https://static.nhtsa.gov/odi/rcl/2012/RCRIT-12V161-7541.pdf#page=2'},
  {title:'BMW · N63/S63 cylinder numbering reference',pages:'SI B11 08 15 · cylinder reference card on PDF page 17',url:'https://static.nhtsa.gov/odi/tsbs/2018/MC-10149960-9999.pdf#page=17'},
  {title:'BMW original-parts catalogue · S63 connecting rod',pages:'138.5 mm reference length, dealer reproduction; not a VIN-specific part recommendation',url:'https://www.hubauer-shop.de/en/connecting-rod-11247603480.html'}
];

export const COOLING_SYSTEMS = [
  {id:'engine',name:'Engine & turbo cooling',color:'#ffad80',summary:'The main coolant circuit serves the engine and turbocharger housings. It has its own expansion tank.',details:[
    'A belt-driven coolant pump circulates engine coolant. A map-controlled thermostat manages engine temperature; the radiator system includes main and auxiliary heat exchangers.',
    'An additional electric pump supports turbocharger cooling, including after engine shutdown. This is separate from the two charge-air circuit pumps.',
    'The cabin heater and its auxiliary pump belong to the main coolant system. Bypass, heater and turbo branches are grouped here; this is not a hose-installation diagram.'
  ]},
  {id:'charge-air',name:'Intercooler cooling',color:'#79d9ff',summary:'A hydraulically separate low-temperature circuit removes heat from the intake charge through the two liquid-to-air intercoolers.',details:[
    'Original S63 inventory: two electric coolant pumps, two engine-mounted charge-air coolers, a separate expansion tank and two external heat exchangers.',
    'BMW specifies the additional external heat exchanger in series with the existing one. The engine-mounted cooler cores are 160 mm long.',
    'The individual pump/cooler hose order is not established by this reference. The display groups them instead of assigning an unverified pump to each bank.',
    'Coolant and intake air remain separate inside each cooler. This circuit does not cool the turbocharger bearing housings.'
  ]}
];

const ENGINE=0xffad80, CHARGE=0x79d9ff;
const CAUTION=' Component shape and mounting position are schematic; use the linked BMW drawing for the source arrangement.';

export function buildCoolingSystems(THREE,model) {
  const root=new THREE.Group();root.name='Cooling circuits · schematic';root.visible=false;
  const parts=[],flows=[],labels=[];
  const circuits={engine:new THREE.Group(),'charge-air':new THREE.Group()};
  for(const [id,group]of Object.entries(circuits)){group.name=id;root.add(group);}
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const metal=new THREE.MeshStandardMaterial({color:0x79868b,metalness:.7,roughness:.46});
  const black=new THREE.MeshStandardMaterial({color:0x23323a,metalness:.15,roughness:.72});
  const tone={engine:new THREE.MeshStandardMaterial({color:ENGINE,metalness:.18,roughness:.48}),'charge-air':new THREE.MeshStandardMaterial({color:CHARGE,metalness:.18,roughness:.48})};
  const tracer={engine:new THREE.MeshBasicMaterial({color:0xffd4b5}),'charge-air':new THREE.MeshBasicMaterial({color:0xd3f6ff})};
  function part(id,name,circuit,description){
    const group=new THREE.Group();group.name=name;circuits[circuit].add(group);
    const item={id,name,category:circuit==='engine'?'engine-cooling':'charge-air-cooling',circuit,description:description+CAUTION,group,approximate:true};
    parts.push(item);return group;
  }
  function mesh(g,geo,mat,p=[0,0,0],r=[0,0,0]){const m=new THREE.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);g.add(m);return m;}
  function box(g,w,h,d,p,mat=metal){return mesh(g,new THREE.BoxGeometry(w,h,d),mat,p);}
  function cylinder(g,r,h,p,mat=metal){return mesh(g,new THREE.CylinderGeometry(r,r,h,18),mat,p);}
  function label(g,text,p,color){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=96;
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,640,96);
    ctx.fillStyle='rgba(13,23,29,.92)';ctx.beginPath();ctx.roundRect(4,6,632,84,14);ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#f0f7fa';ctx.font='600 29px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,48,600);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,transparent:true}));sprite.position.set(...p);sprite.scale.set(2.95,.443,1);sprite.renderOrder=10;g.add(sprite);labels.push(sprite);
  }
  function radiator(id,name,circuit,p,w,h){
    const g=part(id,name,circuit,'An external coolant-to-air heat exchanger. Air passing through its fins carries heat away.');
    box(g,w,h,.21,p,black);box(g,w+.14,.12,.29,[p[0],p[1]+h/2,p[2]],tone[circuit]);box(g,w+.14,.12,.29,[p[0],p[1]-h/2,p[2]],tone[circuit]);
    for(const s of [-1,1])box(g,.16,h,.29,[p[0]+s*w/2,p[1],p[2]],tone[circuit]);
    const geo=new THREE.BoxGeometry(w-.2,.024,.06);const rows=Math.floor(h/.105);const fins=new THREE.InstancedMesh(geo,metal,rows);const mat4=new THREE.Matrix4();
    for(let i=0;i<rows;i++){mat4.makeTranslation(p[0],p[1]-h/2+.08+i*.105,p[2]+.13);fins.setMatrixAt(i,mat4);}g.add(fins);
    return g;
  }
  function reservoir(id,name,circuit,p){
    const g=part(id,name,circuit,'The expansion reservoir belongs only to this coolant inventory. The two reservoirs do not connect the circuits together.');
    const shell=new THREE.MeshStandardMaterial({color:circuit==='engine'?0xffd1ad:0xbbe9ff,transparent:true,opacity:.75,roughness:.42,metalness:.05});
    cylinder(g,.43,.85,p,shell);cylinder(g,.17,.18,[p[0],p[1]+.48,p[2]],black);cylinder(g,.22,.10,[p[0],p[1]+.60,p[2]],tone[circuit]);
    cylinder(g,.38,.45,[p[0],p[1]-.15,p[2]],tone[circuit]);return g;
  }
  function pump(id,name,circuit,p,description){
    const g=part(id,name,circuit,description);const body=cylinder(g,.23,.62,p,metal);body.rotation.x=Math.PI/2;
    box(g,.43,.23,.25,[p[0],p[1]+.29,p[2]],black);cylinder(g,.14,.30,[p[0]+.26,p[1],p[2]-.18],tone[circuit]);return g;
  }
  function trace(id,name,circuit,points,{animated=true,dashed=false}={}){
    const g=part(id,name,circuit,'Functional heat-flow guide. It is deliberately separated from exact hose geometry and connector locations.');
    const curve=new THREE.CatmullRomCurve3(points.map(p=>V(...p)));
    if(dashed){
      const geo=new THREE.BufferGeometry().setFromPoints(curve.getPoints(80));const line=new THREE.Line(geo,new THREE.LineDashedMaterial({color:circuit==='engine'?ENGINE:CHARGE,dashSize:.10,gapSize:.08,transparent:true,opacity:.85}));line.computeLineDistances();g.add(line);
    }else{
      const m=mesh(g,new THREE.TubeGeometry(curve,56,.034,6,false),tone[circuit]);m.userData.schematicFlow=true;
    }
    if(animated){
      const beads=[];for(let i=0;i<6;i++){const m=mesh(g,new THREE.SphereGeometry(.062,8,6),tracer[circuit]);beads.push(m);}flows.push({curve,beads});
    }
    return g;
  }
  const er=radiator('main-coolant-radiator','Main engine radiator','engine',[0,.95,5.40],5.3,3.4);
  label(er,'MAIN ENGINE RADIATOR',[0,2.95,5.4],'#ffad80');
  const ar=radiator('aux-engine-radiator','Auxiliary engine radiator','engine',[3.75,.50,4.45],1.30,1.90);
  label(ar,'AUXILIARY RADIATOR',[4.05,1.85,4.45],'#ffad80');
  const et=reservoir('engine-expansion-tank','Main engine expansion tank','engine',[3.7,2.9,1.4]);
  label(et,'ENGINE RESERVOIR',[3.7,3.85,1.4],'#ffad80');
  pump('mechanical-coolant-pump','Mechanical engine coolant pump','engine',[0,.35,2.95],'The main coolant pump is driven mechanically by the engine. Its movement is not a separate electric intercooler pump.');
  const thermostat=part('map-thermostat','Map-controlled engine thermostat','engine','The thermostat regulates engine cooling according to control demand. Exact temperature maps and bypass positions are not simulated.');
  cylinder(thermostat,.23,.35,[-.53,.10,2.95],tone.engine);
  const tp=pump('turbo-aux-coolant-pump','Electric turbo auxiliary coolant pump','engine',[-3.05,.35,.60],'This electric pump supports cooling of the turbocharger housings, including after engine shutdown. It circulates main-engine coolant.');
  label(tp,'TURBO AUXILIARY PUMP',[-3.35,-.15,.6],'#ffad80');
  const heater=part('cabin-heater-branch','Cabin heater circuit · grouped','engine','The cabin heater transfers heat from the main coolant inventory to cabin air. Heater lines, valve and auxiliary circulation details are grouped here, not routed individually.');
  box(heater,1.05,.65,.28,[3.0,1.7,-4],black);label(heater,'CABIN HEATER BRANCH',[3,2.35,-4],'#ffad80');
  pump('heater-aux-coolant-pump','Electric heater auxiliary coolant pump','engine',[3.0,.75,-3.65],'The heater auxiliary pump is referenced in the original S63 main-circuit filling procedure. It is distinct from the turbo auxiliary pump and both intercooler-circuit pumps.');
  trace('engine-heat-out','Engine heat to radiator · schematic','engine',[[.7,1.45,1.7],[2.8,1.6,2.8],[2.8,2.05,5.3],[2.2,2.05,5.4]]);
  trace('engine-heat-return','Radiator return · schematic','engine',[[-2.2,-.25,5.4],[-2.8,-.25,4.4],[-2.8,-.2,3.1],[0,.35,2.95],[0,.65,1.6]]);
  trace('engine-turbo-membership','Turbo branch · schematic','engine',[[-3.05,.35,.6],[-2.8,2.9,.1],[-.9,3.4,.3],[.9,3.4,.3]],{animated:false,dashed:true});
  trace('engine-aux-membership','Auxiliary radiator branch · schematic','engine',[[2.4,.2,5.4],[3.0,-.4,5],[3.75,-.4,4.45]],{animated:false,dashed:true});
  trace('engine-tank-membership','Main reservoir connection · schematic','engine',[[3.7,2.5,1.4],[3.15,1.9,1.2],[2.6,1.15,1.5]],{animated:false,dashed:true});

  const cr=radiator('charge-air-main-radiator','Main charge-air heat exchanger','charge-air',[0,.95,6.10],5.25,3.30);
  label(cr,'CHARGE-AIR HEAT EXCHANGER',[0,2.95,6.1],'#79d9ff');
  const ca=radiator('charge-air-additional-radiator','Additional charge-air heat exchanger','charge-air',[0,-1.35,6.28],5.3,.68);
  label(ca,'ADDITIONAL EXCHANGER · SERIES',[0,-2.0,6.28],'#79d9ff');
  const ct=reservoir('charge-air-expansion-tank','Separate intercooler expansion tank','charge-air',[-3.2,3.25,1.0]);
  label(ct,'INTERCOOLER RESERVOIR',[-3.2,4.2,1.0],'#79d9ff');
  const p1=pump('charge-air-pump-1','Charge-air electric coolant pump · 1','charge-air',[-3.5,-.4,3.9],'One of the two electrically driven pumps in the low-temperature charge-air cooling system. The reference does not establish an individual bank assignment.');
  const p2=pump('charge-air-pump-2','Charge-air electric coolant pump · 2','charge-air',[-3.5,-.4,5.0],'The original S63 adds a second electric pump to the charge-air circuit. This is separate from the main-loop turbo auxiliary pump.');
  label(p1,'TWO CHARGE-CIRCUIT PUMPS',[-3.5,-1.05,4.4],'#79d9ff');
  // Aggregate circulation route. It deliberately does NOT join individual
  // pump ports or assert serial/parallel plumbing for the two intercoolers.
  trace('charge-heat-out','Charge-circuit heat rejection · schematic','charge-air',[[0,1.9,2.75],[2.95,2.6,3.4],[2.95,2.4,6.1],[2.2,2.15,6.1]]);
  trace('charge-radiator-series','External heat exchangers · series grouping','charge-air',[[2.1,-.55,6.1],[2.8,-.8,6.2],[2.1,-1.35,6.28]],{animated:false,dashed:true});
  trace('charge-heat-return','Charge-circuit heat return · schematic','charge-air',[[-2.1,-1.35,6.28],[-3.0,-.95,5.8],[-3.0,1.2,3.5],[0,1.9,2.75]]);
  trace('charge-tank-membership','Intercooler reservoir connection · schematic','charge-air',[[-3.2,2.85,1],[-3.2,2.4,2.1],[-2.75,1.7,2.5]],{animated:false,dashed:true});
  const membership=part('charge-coolers-membership','Two engine-mounted intercoolers','charge-air','The existing two front-mounted coolers transfer heat from compressed intake air into the separate low-temperature coolant inventory. Their air and coolant passages do not mix.');
  for(const id of ['intercooler-a','intercooler-b']){
    const existing=model.parts.find(p=>p.id===id);if(!existing)continue;
    const bounds=new THREE.Box3().setFromObject(existing.group);const helper=new THREE.Box3Helper(bounds,CHARGE);membership.add(helper);
  }
  function setVisible(system='none'){
    root.visible=system!=='none';circuits.engine.visible=system==='engine'||system==='both';circuits['charge-air'].visible=system==='charge-air'||system==='both';
  }
  function update(timeSeconds){
    if(!root.visible)return;
    for(const {curve,beads}of flows)beads.forEach((m,i)=>m.position.copy(curve.getPointAt((timeSeconds*.055+i/beads.length)%1)));
  }
  function setLabelsVisible(visible){labels.forEach(label=>label.visible=Boolean(visible));}
  update(0);
  return {root,parts,systems:COOLING_SYSTEMS,sources:COOLING_SOURCES,getDiagram,setVisible,setLabelsVisible,update};
}

function svgText(x,y,text,size=18,color='#e8f0f4'){
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${text}</text>`;
}
function node(x,y,w,h,lines,color){
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#18262f" stroke="${color}" stroke-width="2"/>`+lines.map((line,i)=>svgText(x+w/2,y+h/2+(i-(lines.length-1)/2)*24+6,line,18)).join('');
}
function circuitSVG(id){
  const charge=id==='charge-air',color=charge?'#79d9ff':'#ffad80';
  let inner=svgText(260,35,charge?'INTERCOOLER COOLANT':'ENGINE / TURBO COOLANT',22,color);
  inner+=svgText(260,64,'Functional grouping · not hose routing',16,'#b3c4cb');
  if(charge){
    inner+=node(65,105,390,120,['TWO electric circulation pumps','TWO engine-mounted intercoolers','Individual hose order not asserted'],color);
    inner+=node(65,330,390,112,['Main + additional heat exchanger','Connected IN SERIES','Reject heat to outside air'],color);
    inner+=`<path d="M455 165H490V385H455"/><path d="M65 385H30V165H65"/>`;
    inner+=svgText(370,279,'Heat carried outward',17,color)+svgText(149,300,'Cooled coolant returns',17,color);
    inner+=node(65,507,390,74,['Separate expansion reservoir','Part of this coolant inventory'],color);
    inner+=svgText(260,628,'Intake air and coolant do not mix.',18)+svgText(260,657,'Turbo bearing cooling uses the engine circuit.',17);
  }else{
    inner+=node(65,105,390,100,['Mechanical engine pump','Map thermostat / bypass control'],color);
    inner+=node(65,286,390,100,['Engine block + cylinder heads','Turbo housings / cabin heater','Heater auxiliary circulation'],color);
    inner+=node(65,468,390,86,['Main + auxiliary engine radiators','Release heat to outside air'],color);
    inner+=`<path d="M260 205V282"/><path d="M260 386V464"/><path d="M65 511H30V155H61"/>`;
    inner+=node(65,605,390,92,['Separate main expansion reservoir','Electric turbo auxiliary circulation','Can continue cooling after shutdown'],color);
  }
  const height=charge?690:730;
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${charge?'Independent intercooler':'Main engine'} cooling functional diagram" viewBox="0 0 520 ${height}" style="width:100%;max-width:600px;display:block;margin:0 auto 1rem;font-family:system-ui,sans-serif"><defs><marker id="arrow-${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${color}"/></marker></defs><rect width="520" height="${height}" rx="18" fill="#101c24"/><g fill="none" stroke="${color}" stroke-width="3" marker-end="url(#arrow-${id})">${inner.replaceAll('<text ','<text stroke="none" marker-end="none" ').replaceAll('<rect ','<rect marker-end="none" ')}</g></svg>`;
}

export function getDiagram(system='both'){
  if(system==='engine'||system==='charge-air')return circuitSVG(system);
  return circuitSVG('engine')+circuitSVG('charge-air');
}
