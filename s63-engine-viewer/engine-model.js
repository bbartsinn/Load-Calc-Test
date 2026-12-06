/**
 * S63B44O0 architecture study, built from BMW's 2009 press photographs and ST902.
 * This is an original, deliberately approximate visualization, NOT BMW CAD.
 * Hidden castings, port shapes, fasteners and pipe paths are illustrative.
 * Axes: Y up, +Z front/accessory drive, -Z rear, X across the two banks.
 * One model unit is approximately 100 mm; detailed dimensions are not certified.
 */
export function buildEngine(THREE) {
  const root = new THREE.Group();
  root.name = 'S63B44O0 architectural reconstruction';
  root.userData.approximate = true;
  const parts = [];
  const buckets = new Map();
  const P = Math.PI;
  const cylinderZ = [1.47, .49, -.49, -1.47];
  // ST902: 89 mm bore, 88.3 mm stroke, 98 mm bore pitch. One unit ≈ 100 mm.
  // 138.5 mm rod length is supported by the original E70 S63 rod description;
  // this is a visualization parameter, not a VIN-specific replacement-parts claim.
  const CRANK_RADIUS=.4415, ROD_LENGTH=1.385, HEAD_SHIFT=.245;
  const FIRING_ORDER=[1,5,4,8,6,3,7,2];
  const FIRE_ANGLE=Object.fromEntries(FIRING_ORDER.map((n,i)=>[n,i*P/2]));
  const JOURNAL_PHASE=[-P/4,P/4,-3*P/4,3*P/4]; // clockwise angle from +Y
  const moving={pistons:[],rods:[],cams:[],valves:[],impellers:[],pulleys:[]};
  const exhaustPaths={},intakePaths={},flowRoutes=[];
  const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const mat = (color,metalness,roughness,extra={}) => new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});
  const M = {
    cast: mat(0x8e9597,.78,.52),
    castLight: mat(0xb4babd,.73,.42),
    aluminum: mat(0xd5d9db,.82,.32),
    machined: mat(0xe6ecee,.91,.23),
    cooler: mat(0xd5d8d9,.72,.37),
    darkSteel: mat(0x41464a,.8,.44),
    steel: mat(0x777b7c,.9,.28),
    hot: mat(0x827f77,.88,.45),
    hotLight: mat(0xa9a69b,.84,.39),
    black: mat(0x20252a,.28,.58),
    rubber: mat(0x151a1f,.04,.86),
    gasket: mat(0x353b3e,.48,.61),
    bore: mat(0x626a70,.85,.31,{side:THREE.DoubleSide}),
    brass: mat(0xb6a07b,.78,.41),
    copper: mat(0x946344,.8,.4),
    blue: mat(0x52b8e5,.3,.4),
    navy: mat(0x274d8c,.35,.4),
    red: mat(0xcd3b48,.3,.4),
  };

  function part(id,name,category,description,bank=0) {
    const group = new THREE.Group();
    group.name=name;
    group.userData={partId:id,category,approximate:true};
    if(bank) group.rotation.z=-bank*P/4;
    root.add(group);
    const record={id,name,category,description,group,approximate:true};
    parts.push(record); buckets.set(group,new Map());
    return group;
  }
  function movingGroup(parent,name,position=[0,0,0],keepOpaque=true) {
    const group=new THREE.Group();group.name=name;group.position.set(...position);
    group.userData={...parent.userData,keepOpaque};parent.add(group);
    buckets.set(group,new Map());return group;
  }
  function add(g,geo,material,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1]) {
    const m=new THREE.Matrix4().compose(V(...pos),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),V(...scale));
    geo.applyMatrix4(m);
    const b=buckets.get(g);
    if(!b.has(material)) b.set(material,[]);
    b.get(material).push(geo);
  }
  function merge(geometries) {
    const positions=[],normals=[],uvs=[];
    for(const source of geometries) {
      const g=source.index?source.toNonIndexed():source;
      if(!g.attributes.normal)g.computeVertexNormals();
      const a=g.attributes;
      for(let i=0;i<a.position.count;i++) {
        positions.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
        normals.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
        uvs.push(a.uv?a.uv.getX(i):0,a.uv?a.uv.getY(i):0);
      }
      if(g!==source)g.dispose(); source.dispose();
    }
    const out=new THREE.BufferGeometry();
    out.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    out.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    out.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    out.computeBoundingSphere();
    return out;
  }
  function roundShape(w,h,r=.08) {
    const s=new THREE.Shape(); const x=-w/2,y=-h/2;
    s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
    s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
  }
  function slabGeo(w,length,depth,r=.08,holes=[]) {
    const s=roundShape(w,length,r);
    for(const h of holes){const q=new THREE.Path();q.absarc(h[0],-h[1],h[2],0,P*2,true);s.holes.push(q);}
    const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:12,steps:1});
    g.rotateX(-P/2);return g;
  }
  function block(g,w,h,d,pos,material=M.cast,r=.08,rot=[0,0,0]) {
    const s=roundShape(w,h,Math.min(r,w/4,h/4));
    const geo=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:Math.min(.025,d/5),bevelSize:.025,bevelSegments:1,curveSegments:3});
    geo.translate(0,0,-d/2);add(g,geo,material,pos,rot);
  }
  function cyl(g,r,len,pos,material=M.steel,axis='y',segments=24,r2=r,open=false) {
    add(g,new THREE.CylinderGeometry(r,r2,len,segments,1,open),material,pos,axis==='z'?[P/2,0,0]:axis==='x'?[0,0,P/2]:[0,0,0]);
  }
  function ring(g,r,t,pos,material=M.steel,axis='z',segments=32) {
    add(g,new THREE.TorusGeometry(r,t,4,Math.min(segments,28)),material,pos,axis==='y'?[P/2,0,0]:axis==='x'?[0,P/2,0]:[0,0,0]);
  }
  function tube(g,points,r,material=M.rubber,segments=30,radial=8) {
    const curve=new THREE.CatmullRomCurve3(points.map(q=>V(...q)));
    add(g,new THREE.TubeGeometry(curve,Math.max(12,Math.round(segments*.8)),r,Math.min(radial,8),false),material);
  }
  function link(g,a,b,r,material=M.steel,segments=14,r2=r) {
    const av=V(...a),bv=V(...b),mid=av.clone().add(bv).multiplyScalar(.5),delta=bv.clone().sub(av);
    const geo=new THREE.CylinderGeometry(r2,r,delta.length(),segments);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize()));
    add(g,geo,material,[mid.x,mid.y,mid.z]);
  }
  function bolt(g,pos,axis='y',size=.052) {
    cyl(g,size,.045,pos,M.steel,axis,6);
    ring(g,size*1.12,.012,pos,M.machined,axis,12);
  }
  function alongBank(side,x,y,z){return [x*Math.SQRT1_2+side*y*Math.SQRT1_2,-side*x*Math.SQRT1_2+y*Math.SQRT1_2,z];}
  function alongHead(side,x,y,z){return alongBank(side,x,y+HEAD_SHIFT,z);}
  function cylinderInfo(number){const side=number<=4?-1:1,index=(number-1)%4;return {number,side,index,bank:side<0?'a':'b',z:cylinderZ[index]};}
  const approx=' Shape, dimensions, and hidden surfaces in this reconstruction are approximate.';

  // Main crankcase, cast ribs, and two genuinely hollow banks.
  const crankcase=part('crankcase','Engine block / crankcase','block','The structural body of the V8 supports the two cylinder banks and crankshaft.'+approx);
  block(crankcase,2.3,.95,4.05,[0,-.18,0],M.cast,.13);
  block(crankcase,1.65,.40,4.2,[0,-.72,0],M.castLight,.10);
  for(let side of [-1,1]) {
    for(let z of [-1.9,-.98,0,.98,1.9]) {
      link(crankcase,[side*1.14,-.57,z],[side*1.40,.55,z],.075,M.cast,8);
      bolt(crankcase,[side*.88,-.95,z],'y',.07);
    }
    block(crankcase,.28,.48,.42,[side*1.37,-.18,.83],M.castLight,.06);
    cyl(crankcase,.095,.16,[side*1.55,-.17,.83],M.darkSteel,'x',16);
  }
  for(const side of [-1,1]) {
    const k=side===-1?'a':'b';
    const bankName=side<0?'right bank · cylinders 1–4':'left bank · cylinders 5–8';
    const bank=part('block-bank-'+k,'Cylinder block · '+bankName,'block','One bank of the 90-degree V8. Right and left are stated from the driver’s seated viewpoint; cylinders are numbered front to rear.'+approx,side);
    const holes=cylinderZ.map(z=>[0,z,.445]);
    add(bank,slabGeo(1.24,4.16,1.28+HEAD_SHIFT,.10,holes),M.cast,[0,.57,0]);
    add(bank,slabGeo(1.30,4.22,.045,.10,holes),M.machined,[0,1.85+HEAD_SHIFT,0]);
    for(const x of [-.62,.62])for(const z of [-1.94,-.98,0,.98,1.94]) {
      block(bank,.07,.9,.10,[x,1.12,z],M.castLight,.02);
      cyl(bank,.065,.24,[x*.82,1.74,z],M.darkSteel,'y',12);
    }
    // These surfaces are a visual cylinder layer, not detachable steel liners.
    cylinderZ.forEach((z,i)=>{
      const number=(side<0?1:5)+i;
      const bore=part('cylinder-'+k+'-'+(i+1),'Cylinder '+number+' · '+(side<0?'right bank':'left bank'),'cylinders','Cylinder '+number+' in BMW’s front-to-rear numbering. The interior running surface is a separate viewing layer, not a removable liner. The nominal bore is 89 mm; detailed surface geometry remains approximate.'+approx,side);
      bore.userData.cylinderNumber=number;
      const geom=new THREE.CylinderGeometry(.444,.444,1.20+HEAD_SHIFT,28,1,true);
      add(bore,geom,M.bore,[0,1.23+HEAD_SHIFT/2,z]);
      ring(bore,.444,.013,[0,1.84+HEAD_SHIFT,z],M.machined,'y',28);
    });

    // Gasket is independent of the head and block, with open cylinder apertures.
    const gasket=part('head-gasket-'+k,'Head gasket · '+bankName,'gaskets','The gasket seals the joint between cylinder head and block. Its outline, thickness and passage details are illustrative; this is not a manufacturing pattern.'+approx,side);
    add(gasket,slabGeo(1.31,4.24,.035,.10,holes),M.gasket,[0,1.905,0]);
    cylinderZ.forEach(z=>ring(gasket,.451,.013,[0,1.945,z],M.steel,'y',28));

    const head=part('head-'+k,'Cylinder head · '+bankName,'heads','The cylinder head contains the combustion chambers, valves and camshaft supports. This original S63 layout predates the later S63TU Valvetronic head.'+approx,side);
    // Chamber openings are visible from underneath when the head is isolated.
    add(head,slabGeo(1.36,4.26,.17,.10,cylinderZ.map(z=>[0,z,.37])),M.castLight,[0,1.97,0]);
    block(head,1.36,.21,4.26,[0,2.22,0],M.castLight,.07);
    for(const x of [-.64,.64])block(head,.14,.33,4.17,[x,2.44,0],M.cast,.04);
    for(const z of [-2.06,-.99,0,.99,2.06]) {
      block(head,1.25,.28,.11,[0,2.43,z],M.castLight,.025);
      for(const x of [-.4,.4])bolt(head,[x,2.60,z],'y',.052);
    }
    // Outboard intake ports and inboard exhaust ports (dark recesses, not CAD passages).
    for(const z of cylinderZ){
      const outerX=side*.73, innerX=-side*.72;
      cyl(head,.18,.12,[outerX,2.20,z],M.darkSteel,'x',18);
      ring(head,.185,.055,[outerX+side*.04,2.20,z],M.castLight,'x',20);
      cyl(head,.15,.12,[innerX,2.21,z],M.darkSteel,'x',18);
      ring(head,.163,.042,[innerX-side*.04,2.21,z],M.hotLight,'x',18);
    }

    const cams=part('camshafts-'+k,'Camshafts and timing gears · '+bankName,'internals','The camshafts rotate once for every two crankshaft revolutions. The original S63 has variable camshaft timing; this animation uses an idealized four-stroke schedule rather than a load-specific VANOS setting.'+approx,side);
    for(const x of [-.39,.39]) {
      const type=x*side>0?'intake':'exhaust';
      const shaft=movingGroup(cams,type+' camshaft',[x,2.52,0]);
      cyl(shaft,.095,4.03,[0,0,0],M.machined,'z',18);
      cylinderZ.forEach((z,i)=>{
        const number=(side<0?1:5)+i,delta=FIRE_ANGLE[number]/2+(type==='intake'?P/4:-P/4);
        for(const offset of [-.16,.16]) {
          add(shaft,new THREE.SphereGeometry(.115,10,7),M.steel,[-.065*Math.sin(delta),.065*Math.cos(delta),z+offset],[0,0,delta],[.80,1.30,.52]);
        }
      });
      cyl(shaft,.27,.10,[0,0,2.14],M.darkSteel,'z',28);
      ring(shaft,.265,.023,[0,0,2.205],M.machined,'z',28);
      bolt(shaft,[0,0,2.23],'z',.075);
      for(let i=0;i<16;i++){const a=i*P/8;cyl(shaft,.026,.13,[.278*Math.cos(a),.278*Math.sin(a),2.14],M.steel,'z',6);}
      moving.cams.push({group:shaft,side,type});
    }
    const valves=part('valves-'+k,'Valves and springs · '+bankName,'internals','Intake and exhaust valves move in a four-stroke sequence. Maximum lift follows the nominal 8.8 mm intake / 9.0 mm exhaust data; timing, spring shape and cam contact are illustrative, not a load-specific valve-timing trace.'+approx,side);
    cylinderZ.forEach((z,i)=>{
      const number=(side<0?1:5)+i;
      for(const type of ['intake','exhaust']) {
        const x=(type==='intake'?side:-side)*.28;
        const stem=movingGroup(valves,'Cylinder '+number+' '+type+' valves',[x,0,z]);
        const spring=movingGroup(valves,'Cylinder '+number+' '+type+' springs',[x,2.30,z]);
        for(const dz of [-.15,.15]) {
          cyl(stem,.024,.50,[0,2.26,dz],M.steel,'y',10);
          cyl(stem,.115,.035,[0,2.015,dz],M.steel,'y',16);
          cyl(stem,.08,.024,[0,2.51,dz],M.steel,'y',12);
          const pts=[];for(let j=0;j<=25;j++){const t=j/25;pts.push([.065*Math.cos(t*P*8),.21*t,dz+.065*Math.sin(t*P*8)]);}
          tube(spring,pts,.012,M.steel,25,4);
        }
        moving.valves.push({stem,spring,number,type,maxLift:type==='intake'?.088:.090});
      }
    });

    const vc=part('valve-cover-'+k,'Valve cover · '+bankName,'valve-covers','The actual cylinder-head cover encloses the camshafts and keeps oil inside. It is separate from the large decorative top cover.'+approx,side);
    add(vc,slabGeo(1.43,4.34,.055,.16),M.gasket,[0,2.65,0]);
    add(vc,slabGeo(1.36,4.27,.19,.16),M.aluminum,[0,2.705,0]);
    block(vc,1.05,.10,3.84,[0,2.94,0],M.castLight,.08);
    for(const z of [-1.92,-.96,0,.96,1.92]) {
      block(vc,1.15,.035,.06,[0,3.055,z],M.aluminum,.02);
      for(const x of [-.54,.54])bolt(vc,[x,2.94,z],'y',.048);
    }
    for(const z of cylinderZ){
      cyl(vc,.13,.17,[side*.44,2.98,z],M.rubber,'y',18);
      block(vc,.26,.20,.28,[side*.47,3.10,z],M.black,.04);
      block(vc,.16,.11,.15,[side*.58,3.10,z+.14],M.black,.025);
    }
    tube(vc,[[side*.70,2.99,1.8],[side*.76,3.02,.7],[side*.76,3.02,-.6],[side*.70,2.99,-1.85]],.042,M.rubber,24,6);
  }

  // Rotating assembly is present behind the block rather than painted onto it.
  const crank=part('crankshaft','Cross-plane crankshaft','internals','The cross-plane crankshaft shares its four crankpins between cylinder pairs 1/5, 2/6, 3/7 and 4/8. The animation uses an 88.3 mm stroke and the verified 1–5–4–8–6–3–7–2 firing order.'+approx);
  cyl(crank,.15,4.55,[0,0,0],M.machined,'z',24);
  for(const z of [-1.96,-.98,0,.98,1.96])cyl(crank,.325,.18,[0,0,z],M.steel,'z',22);
  cylinderZ.forEach((z,i)=>{
    const phase=JOURNAL_PHASE[i],x=CRANK_RADIUS*Math.sin(phase),y=CRANK_RADIUS*Math.cos(phase);
    cyl(crank,.27,.37,[x,y,z],M.machined,'z',20);
    for(const dz of [-.27,.27]) {
      link(crank,[0,0,z+dz],[x,y,z+dz],.25,M.darkSteel,16);
      add(crank,new THREE.SphereGeometry(.44,16,10),M.darkSteel,[-x*.65,-y*.65,z+dz],[0,0,phase],[1,.75,.17]);
    }
  });
  moving.crank=crank;
  const pistons=part('pistons','Eight pistons and connecting rods','internals','Each piston and rod follows a crank-slider calculation, keeping the rod attached to the shared rotating crankpin. Stroke is 88.3 mm; the 138.5 mm reference rod length does not establish VIN-specific parts fitment. Piston crown and skirt shapes remain illustrative.'+approx);
  for(const side of [-1,1])cylinderZ.forEach((z,i)=>{
    const number=(side<0?1:5)+i;
    const piston=movingGroup(pistons,'Piston '+number);
    piston.rotation.z=-side*P/4;piston.userData.cylinderNumber=number;
    cyl(piston,.440,.54,[0,.03,0],M.machined,'y',28,.431);
    cyl(piston,.405,.008,[0,.304,0],M.machined,'y',28);
    for(let j=0;j<3;j++) {
      const r=new THREE.TorusGeometry(.440,.010,3,24);r.rotateX(P/2);add(piston,r,M.darkSteel,[0,.245-j*.052,0]);
    }
    cyl(piston,.105,.72,[0,0,0],M.darkSteel,'z',16);
    const rod=movingGroup(pistons,'Connecting rod '+number);
    link(rod,[0,.20,0],[0,ROD_LENGTH-.12,0],.065,M.steel,10);
    ring(rod,.325,.055,[0,0,0],M.steel,'z',22);
    ring(rod,.14,.035,[0,ROD_LENGTH,0],M.steel,'z',16);
    for(const x of [-.22,.22])bolt(rod,[x,-.18,.07],'z',.033);
    moving.pistons.push({group:piston,number,side,index:i,z});
    moving.rods.push({group:rod,number,side,index:i,z:z+side*.075});
  });

  // Twin in-valley turbochargers. Volutes are real curved meshes, not disks.
  function voluteGeometry(hand=1,scale=1) {
    const pos=[],ind=[],normalSteps=9,steps=52;
    for(let i=0;i<=steps;i++){
      const t=i/steps,theta=hand*(t*P*2+.15),cr=(.36+.115*t)*scale,tr=(.10+.16*t)*scale;
      for(let j=0;j<=normalSteps;j++){
        const phi=j/normalSteps*P*2, rr=cr+tr*Math.cos(phi);
        pos.push(rr*Math.cos(theta),rr*Math.sin(theta),tr*Math.sin(phi));
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<normalSteps;j++){
      const a=i*(normalSteps+1)+j,b=a+normalSteps+1;ind.push(a,b,a+1,b,b+1,a+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();return g;
  }
  function impeller(g,cx,cy,cz,r){
    const wheel=movingGroup(g,'Turbocharger compressor impeller',[cx,cy,cz]);
    cyl(wheel,r,.055,[0,0,-.02],M.darkSteel,'z',24);
    cyl(wheel,.055,.13,[0,0,.05],M.machined,'z',14,.025);
    for(let n=0;n<10;n++) {
      const a=n*P/5,shape=new THREE.Shape();
      shape.moveTo(.045,-.015);shape.quadraticCurveTo(.16,-.12,r*.95,-.045);shape.lineTo(r*.90,.025);shape.quadraticCurveTo(.14,-.035,.045,.025);
      const blade=new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false,curveSegments:4});
      add(wheel,blade,M.machined,[0,0,.015],[0,0,a]);
    }
    moving.impellers.push(wheel);
  }
  for(const side of [-1,1]) {
    const k=side===-1?'a':'b',cx=side*.67,cy=3.20;
    const turbo=part('turbo-'+k,'Turbocharger · '+k.toUpperCase(),'turbos','An exhaust-driven turbine turns an intake-air compressor. Both turbochargers sit in the V between the cylinder banks on the original S63.'+approx);
    add(turbo,voluteGeometry(-side,1),M.aluminum,[cx,cy,.42]);
    add(turbo,voluteGeometry(side,.93),M.hot,[cx,cy,-.62]);
    cyl(turbo,.205,.73,[cx,cy,-.10],M.darkSteel,'z',24);
    ring(turbo,.42,.045,[cx,cy,.49],M.castLight,'z',36);
    // Open intake neck, dark bore and actual impeller visible down its throat.
    cyl(turbo,.325,.42,[cx,cy,.76],M.aluminum,'z',32,.34,true);
    ring(turbo,.326,.035,[cx,cy,.98],M.machined,'z',36);
    impeller(turbo,cx,cy,.56,.295);
    ring(turbo,.40,.035,[cx,cy,-.56],M.hotLight,'z',32);
    for(let i=0;i<6;i++) {
      const a=i*P/3;
      bolt(turbo,[cx+.48*Math.cos(a),cy+.48*Math.sin(a),.40],'z',.035);
      bolt(turbo,[cx+.43*Math.cos(a),cy+.43*Math.sin(a),-.63],'z',.035);
    }
    tube(turbo,[[cx+side*.53,cy-.08,.45],[cx+side*.57,cy-.32,.66],[cx+side*.43,cy-.53,.91]],.18,M.aluminum,20,12);
    cyl(turbo,.235,.14,[cx-side*.20,cy-.53,.48],M.castLight,'z',24);
    ring(turbo,.205,.022,[cx-side*.20,cy-.53,.56],M.machined,'z',24);
    link(turbo,[cx-side*.20,cy-.52,.38],[cx-side*.20,cy-.45,-.72],.028,M.steel,10);
    for(let z of [-.42,-.18,.06])ring(turbo,.21,.024,[cx,cy,z],M.hotLight,'z',24);
  }

  const exhaust=part('crossbank-manifold','Cross-bank exhaust manifold','exhaust','The right-bank turbo receives cylinder pairs 1/6 and 4/7; the left-bank turbo receives 2/8 and 3/5. That verified connection scheme is preserved. The visible pipe bends are approximate, not measured plumbing.'+approx);
  const scrollPairs=[{numbers:[1,6],turboSide:-1},{numbers:[4,7],turboSide:-1},{numbers:[2,8],turboSide:1},{numbers:[3,5],turboSide:1}];
  scrollPairs.forEach((pair,i)=>{
    const infos=pair.numbers.map(cylinderInfo),meanZ=(infos[0].z+infos[1].z)/2;
    const collector=[pair.turboSide*.20,2.40+i*.075,meanZ*.65];
    const outlet=[collector,[pair.turboSide*.42,2.72,-.42],[pair.turboSide*.66,2.88,-.62]];
    tube(exhaust,outlet,.145,M.hot,18,10);
    for(const info of infos){
      const port=alongHead(info.side,-info.side*.70,2.20,info.z);
      const branch=[port,[info.side*.82,2.30,info.z],collector];
      tube(exhaust,branch,.155,M.hotLight,24,10);
      ring(exhaust,.18,.035,port,M.steel,'x',18);
      exhaustPaths[info.number]=[...branch,...outlet.slice(1)];
    }
  });

  for(const side of [-1,1]) {
    const k=side===-1?'a':'b',x=side*.68;
    const cat=part('catalyst-'+k,'Catalytic converter · '+k.toUpperCase(),'exhaust','The catalytic converter treats exhaust gases after they leave a turbocharger. This rear exhaust assembly includes an illustrative outlet and flex section.'+approx);
    cyl(cat,.43,1.02,[x,3.20,-1.35],M.hotLight,'z',30);
    cyl(cat,.43,.32,[x,3.20,-.72],M.hotLight,'z',30,.24);
    cyl(cat,.23,.34,[x,3.20,-2.03],M.hotLight,'z',30,.43);
    for(const z of [-.89,-1.80])ring(cat,.43,.027,[x,3.20,z],M.steel,'z',30);
    tube(cat,[[x,3.20,-2.18],[x,3.04,-2.47],[x,2.56,-2.62],[x,1.91,-2.72]],.235,M.hotLight,24,14);
    for(let i=0;i<11;i++)ring(cat,.242,.018,[x,2.44-i*.045,-2.65-i*.007],M.steel,'y',24);
    cyl(cat,.31,.10,[x,1.83,-2.73],M.steel,'y',24);
    link(cat,[x+side*.30,3.48,-1.3],[x+side*.55,3.71,-1.3],.055,M.steel,12);
    tube(cat,[[x+side*.55,3.71,-1.3],[x+side*.73,3.90,-.92],[x+side*.91,3.83,-.6]],.022,M.rubber,14,6);
  }

  // Outboard intake plenums and individual runners are exposed when covers/coolers hide.
  for(const side of [-1,1]) {
    const k=side===-1?'a':'b';
    const intake=part('intake-manifold-'+k,'Intake manifold · '+k.toUpperCase(),'intake','The intake manifold distributes cooled compressed air to the cylinders along the outside of the bank. Port and casting shapes are approximate.'+approx);
    const x=side*2.10;
    block(intake,.52,.64,3.93,[x,1.11,0],M.aluminum,.13);
    for(const z of cylinderZ) {
      const end=alongHead(side,side*.78,2.2,z);
      tube(intake,[[x,1.25,z],[side*2.30,1.53,z],end],.155,M.castLight,14,10);
      ring(intake,.15,.023,[x,1.02,z],M.machined,'x',18);
    }
    tube(intake,[[x,1.11,1.90],[side*2.10,.93,2.15],[side*1.87,.72,2.43]],.225,M.rubber,18,12);
    // Front charge coolers are separate, tall rectangular alloy assemblies, tilted with the V.
    const cooler=part('intercooler-'+k,'Charge-air cooler / intercooler · '+k.toUpperCase(),'intercoolers','This front-mounted liquid-cooled intercooler cools the compressed intake air. Hide it to inspect the approximate head, intake and accessory surfaces behind it.'+approx);
    const cx=side*1.66,cy=1.60,cz=2.47,tilt=side*.64;
    block(cooler,1.20,1.56,.52,[cx,cy,cz],M.cooler,.15,[0,0,tilt]);
    // Smaller face plate and pressed ribs follow the angle of the housing.
    function cf(px,py,pz){return [cx+px*Math.cos(tilt)-py*Math.sin(tilt),cy+px*Math.sin(tilt)+py*Math.cos(tilt),cz+pz];}
    block(cooler,1.07,1.39,.055,cf(0,0,.30),M.aluminum,.10,[0,0,tilt]);
    for(const py of [-.45,.45])block(cooler,.89,.038,.025,cf(0,py,.34),M.castLight,.015,[0,0,tilt]);
    for(const px of [-.45,.45])for(const py of [-.57,.57])bolt(cooler,cf(px,py,.36),'z',.055);
    for(const py of [-.90,.90]) {
      const cp=cf(0,py,.0);
      add(cooler,new THREE.CylinderGeometry(.265,.265,.28,24,1,true),M.aluminum,cp,[0,0,tilt]);
      const rim=new THREE.TorusGeometry(.265,.028,4,24);rim.rotateX(P/2);
      add(cooler,rim,M.steel,cf(0,py+(py>0?.13:-.13),0),[0,0,tilt]);
    }
    const port=cf(side*.5,-.35,.35);
    cyl(cooler,.095,.23,port,M.castLight,'z',18);
    block(cooler,.16,.20,.12,[port[0],port[1]-.16,port[2]+.1],M.black,.03);
  }
  const charge=part('charge-pipes','Charge-air pipes and couplers','intake','These pipes carry compressed air from the turbochargers to the front charge-air coolers. Hose paths, lengths and connections are illustrative.'+approx);
  for(const side of [-1,1]){
    const path=[[side*1.09,2.67,.92],[side*1.14,2.65,1.39],[side*1.12,2.60,1.98],[side*1.25,2.44,2.47]];
    tube(charge,path,.24,M.rubber,24,12);
    for(const p of [path[0],path[3]]) {
      ring(charge,.251,.027,p,M.steel,'z',26);
      bolt(charge,[p[0]+side*.23,p[1]+.02,p[2]],'y',.035);
    }
    block(charge,.18,.16,.23,[side*1.12,2.86,1.55],M.black,.03);
    flowRoutes.push({kind:'fresh-air',points:[[side*.67,3.20,1.60],[side*.67,3.20,.98],[side*.67,3.20,.56]]});
    flowRoutes.push({kind:'compressed-air',points:path});
    flowRoutes.push({kind:'cooled-air',points:[[side*1.12,2.32,2.47],[side*1.66,1.60,2.47],[side*2.20,.88,2.47],[side*2.10,1.11,1.90]]});
    cylinderZ.forEach((z,i)=>{
      const number=(side<0?1:5)+i;
      intakePaths[number]=[[side*2.10,1.11,1.90],[side*2.10,1.15,z],[side*2.30,1.53,z],alongHead(side,side*.78,2.20,z),alongBank(side,0,2.18,z)];
    });
  }

  // Front timing cover and believable accessory drive hardware.
  const timing=part('timing-covers','Front timing covers','accessories','The front covers enclose the timing drive. Hiding them exposes the illustrative timing chains and sprockets.'+approx);
  for(const side of [-1,1]) {
    const shape=new THREE.Shape();
    shape.moveTo(side*.10,-.1);shape.lineTo(side*.50,-.1);shape.lineTo(side*2.04,1.89);shape.lineTo(side*1.47,2.23);shape.lineTo(side*.24,.48);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelThickness:.025,bevelSize:.035,bevelSegments:2,curveSegments:3});
    add(timing,geo,M.castLight,[0,0,2.12]);
    for(let i=0;i<5;i++)bolt(timing,[side*(.3+i*.34),.25+i*.36,2.29],'z',.045);
  }
  const chains=part('timing-chains','Timing chains','internals','The timing chains link the crankshaft and camshaft sprockets. The exact guide profiles and link geometry are simplified.'+approx);
  for(const side of [-1,1]) {
    const p1=alongHead(side,-.39,2.52,2.20),p2=alongHead(side,.39,2.52,2.20);
    tube(chains,[[side*.18,-.03,2.21],[side*.50,.64,2.21],[p1[0]-.15,p1[1],2.21],[p1[0],p1[1]+.28,2.21],[p2[0],p2[1]+.28,2.21],[p2[0]+.20,p2[1],2.21],[side*.69,.40,2.21],[side*.18,-.03,2.21]],.032,M.steel,70,6);
  }

  const accessory=part('accessory-drive','Pulleys, alternator and accessory drive','accessories','The front belt drives engine accessories. Pulley positions and the belt route are visually reconstructed, not a service-routing diagram.'+approx);
  const pulleys=[{x:0,y:-.04,r:.61,z:2.56},{x:.43,y:.95,r:.46,z:2.60},{x:0,y:2.02,r:.29,z:2.43},{x:-1.48,y:.04,r:.38,z:2.59},{x:1.42,y:.00,r:.43,z:2.59},{x:.98,y:.58,r:.23,z:2.60},{x:-.63,y:.66,r:.20,z:2.56}];
  for(const [i,p] of pulleys.entries()) {
    const wheel=movingGroup(accessory,'Accessory pulley '+(i+1),[p.x,p.y,p.z]);
    cyl(wheel,p.r,.19,[0,0,0],i<2?M.aluminum:M.darkSteel,'z',28);
    cyl(wheel,p.r*.75,.04,[0,0,.12],i<2?M.castLight:M.black,'z',28);
    for(const d of [-.06,.01,.07])ring(wheel,p.r,.018,[0,0,d],M.black,'z',28);
    cyl(wheel,.08,.05,[0,0,.15],M.machined,'z',16);
    bolt(wheel,[0,0,.19],'z',.055);
    if(i===0)for(let n=0;n<6;n++){const a=n*P/3;cyl(wheel,.075,.012,[.34*Math.cos(a),.34*Math.sin(a),.15],M.darkSteel,'z',14);}
    moving.pulleys.push({group:wheel,ratio:.61/p.r});
  }
  // Alternator casting and its cooling windows.
  cyl(accessory,.34,.60,[0,2.02,2.04],M.aluminum,'z',24);
  for(let i=0;i<12;i++){const a=i*P/6;block(accessory,.05,.13,.48,[.31*Math.cos(a),2.02+.31*Math.sin(a),2.06],M.castLight,.012,[0,0,a]);}
  cyl(accessory,.31,.73,[-1.48,.04,2.10],M.castLight,'z',24);
  cyl(accessory,.35,.57,[1.42,0,2.14],M.cast,'z',24);
  block(accessory,.53,.47,.42,[.44,.94,2.16],M.castLight,.12);
  const beltPath=[[-1.79,.24,2.69],[-1.79,-.17,2.69],[-1.4,-.37,2.69],[0,-.65,2.69],[1.42,-.44,2.69],[1.84,-.07,2.69],[1.69,.35,2.69],[1.12,.78,2.69],[.85,1.07,2.69],[.28,1.40,2.69],[.28,2.05,2.69],[0,2.31,2.69],[-.28,2.06,2.69],[-.36,1.12,2.69],[-.8,.72,2.69],[-1.79,.24,2.69]];
  tube(accessory,beltPath,.035,M.rubber,100,5);

  const flywheel=part('flywheel','Rear crankshaft drive plate','accessories','The rear drive plate connects engine rotation toward the transmission. Its holes and tooth pattern are approximate.'+approx);
  cyl(flywheel,.91,.09,[0,0,-2.23],M.steel,'z',48);
  cyl(flywheel,.32,.12,[0,0,-2.30],M.machined,'z',28);
  ring(flywheel,.91,.04,[0,0,-2.26],M.darkSteel,'z',48);
  for(let i=0;i<10;i++){const a=i*P/5;cyl(flywheel,.10,.016,[.65*Math.cos(a),.65*Math.sin(a),-2.285],M.darkSteel,'z',16);}
  for(let i=0;i<8;i++){const a=i*P/4;bolt(flywheel,[.25*Math.cos(a),.25*Math.sin(a),-2.37],'z',.045);}
  moving.flywheel=flywheel;

  const sump=part('oil-sump','Oil sump / lower pan','sump','The sump forms the lower oil reservoir of the engine. The stepped casting, ribs and internal surfaces are approximate.'+approx);
  add(sump,slabGeo(2.17,4.12,.13,.16),M.castLight,[0,-.94,0]);
  block(sump,1.81,.55,3.73,[0,-1.21,-.06],M.cast,.17);
  for(const x of [-.74,-.42,-.10,.22,.54,.82])block(sump,.045,.10,3.28,[x,-1.54,-.08],M.castLight,.015);
  for(const x of [-1.0,1.0])for(const z of [-1.78,-.90,0,.90,1.78])bolt(sump,[x,-.97,z],'y',.045);
  bolt(sump,[.65,-1.52,.98],'y',.095);
  cyl(sump,.20,.10,[-.51,-1.52,-.95],M.black,'y',20);

  // A few major visible hoses and metallic lines: deliberately no exact tiny circuits.
  const plumbing=part('visible-plumbing','Visible hoses and service lines','cooling','Representative external coolant, oil and wiring runs provide context around the major assemblies. Individual routes and connections are intentionally approximate, not a circuit diagram.'+approx);
  for(const side of [-1,1]) {
    tube(plumbing,[[side*2.12,.45,1.90],[side*2.29,.20,1.2],[side*2.25,.16,-.7],[side*2.05,.53,-1.8]],.105,M.rubber,32,10);
    tube(plumbing,[[side*.58,3.32,-.2],[side*.97,3.35,-.3],[side*1.25,3.11,.10],[side*1.42,2.94,1.10]],.040,M.hotLight,24,7);
    tube(plumbing,[[side*1.52,3.03,-1.7],[side*1.79,2.80,-.70],[side*1.90,2.58,.70],[side*1.8,2.35,1.68]],.035,M.steel,26,7);
    tube(plumbing,[[side*2.0,2.17,-1.80],[side*2.28,1.94,-.7],[side*2.29,1.94,.7],[side*2.1,2.10,1.8]],.055,M.black,26,7);
    for(const z of [-1.0,0,1.0])ring(plumbing,.11,.025,[side*2.25,.16,z],M.steel,'z',16);
  }

  // Decorative top cover: dark center, silver wings and side stripes, with a real filler opening.
  const cover=part('outer-cover','Decorative top engine cover','outer-cover','The large cosmetic cover shown in the reference photo. Hide this first to expose the turbocharger area; the actual valve covers are separate parts below.'+approx);
  const fillerX=-1.26,fillerZ=1.10;
  add(cover,slabGeo(4.69,3.69,.095,.25,[[fillerX,fillerZ,.32]]),M.black,[0,3.91,-.05]);
  for(const side of [-1,1]){
    const s=new THREE.Shape();
    const vertices=side===-1?[[-.38,-1.80],[-1.76,-1.69],[-2.02,-1.38],[-2.02,1.25],[-1.80,1.78],[-.38,1.80]]:[[.38,-1.80],[1.76,-1.69],[2.02,-1.38],[2.02,1.25],[1.80,1.78],[.38,1.80]];
    s.moveTo(...vertices[0]);vertices.slice(1).forEach(v=>s.lineTo(...v));s.closePath();
    if(side===-1){const h=new THREE.Path();h.absarc(fillerX,-fillerZ,.32,0,2*P,true);s.holes.push(h);}
    const geo=new THREE.ExtrudeGeometry(s,{depth:.065,bevelEnabled:true,bevelThickness:.02,bevelSize:.025,bevelSegments:2,curveSegments:20});
    geo.rotateX(-P/2);add(cover,geo,M.aluminum,[0,4.02,-.05]);
    for(const z of [-1.16,-.42,.32])block(cover,1.06,.04,.065,[side*1.04,4.12,z],M.castLight,.025);
    block(cover,.30,.11,2.79,[side*2.14,3.97,.0],M.black,.025);
    for(let j=0;j<10;j++)block(cover,.245,.045,.055,[side*2.14,4.045,-1.19+j*.265],M.aluminum,.015);
  }
  block(cover,.58,.06,3.36,[0,4.055,-.03],M.black,.04);
  for(const [i,material] of [M.blue,M.navy,M.red].entries())block(cover,.038,.02,2.86,[-.058+i*.058,4.10,.03],material,.005);
  // Downturned side edges give the cover a shell profile, not a flat floating tile.
  for(const side of [-1,1])block(cover,.11,.23,3.18,[side*2.27,3.82,-.05],M.black,.05);

  const filler=part('oil-filler','Oil filler neck and cap','accessories','The filler cap closes the engine-oil filling neck. The connecting neck is reconstructed approximately.'+approx);
  tube(filler,[[-1.65,2.70,1.0],[-1.48,3.04,1.08],[fillerX,3.64,fillerZ],[fillerX,4.03,fillerZ]],.19,M.black,20,12);
  cyl(filler,.265,.10,[fillerX,4.11,fillerZ],M.rubber,'y',32);
  ring(filler,.29,.025,[fillerX,4.08,fillerZ],M.castLight,'y',32);
  block(filler,.36,.045,.10,[fillerX,4.18,fillerZ],M.black,.035);
  for(let i=0;i<8;i++){const a=i*P/4;block(filler,.055,.075,.08,[fillerX+.23*Math.cos(a),4.14,fillerZ+.23*Math.sin(a)],M.black,.02,[0,a,0]);}

  // Consolidate static surfaces by material inside each independent moving group.
  let triangleCount=0,meshCount=0;
  const partById=new Map(parts.map(p=>[p.id,p]));
  for(const [group,layers] of buckets) {
    const record=partById.get(group.userData.partId);
    for(const [material,geos] of layers) {
      if(record.id==='outer-cover')for(const geometry of geos){
        const p=geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),z=p.getZ(i);
          p.setY(i,p.getY(i)+.20-.12*z-.15*Math.max(0,Math.abs(x)-.40));
        }
        p.needsUpdate=true;geometry.computeVertexNormals();
      }
      const geometry=merge(geos),mesh=new THREE.Mesh(geometry,material);
      mesh.name=group===record.group?record.name:group.name;
      mesh.userData={partId:record.id,category:record.category,approximate:true,keepOpaque:!!group.userData.keepOpaque};
      mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
      triangleCount+=geometry.attributes.position.count/3;meshCount++;
    }
  }

  // Effects are a visual explanation of flow/combustion, not CFD or calibrated heat.
  const effectsRoot=new THREE.Group();effectsRoot.name='Illustrative airflow and combustion';
  effectsRoot.userData={approximate:true,dynamicMaterial:true};root.add(effectsRoot);
  const flames=[];
  for(let number=1;number<=8;number++){
    const info=cylinderInfo(number);
    const material=new THREE.MeshBasicMaterial({color:0xff8b32,transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending});
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),material);
    mesh.name='Cylinder '+number+' illustrative combustion cue';mesh.rotation.z=-info.side*P/4;
    mesh.userData={dynamicMaterial:true,keepOpaque:true,approximate:true,cylinderNumber:number};mesh.raycast=()=>{};
    effectsRoot.add(mesh);flames.push({mesh,number,...info});
  }
  for(let number=1;number<=8;number++){
    flowRoutes.push({kind:'intake',number,points:intakePaths[number]});
    flowRoutes.push({kind:'exhaust',number,points:exhaustPaths[number]});
  }
  for(const side of [-1,1])flowRoutes.push({kind:'exhaust-outlet',points:[[side*.67,3.20,-.62],[side*.68,3.20,-1.72],[side*.68,2.62,-2.62],[side*.68,1.91,-2.72]]});
  const flowColors={'fresh-air':0x65caff,'compressed-air':0xb497ff,'cooled-air':0x54efd3,intake:0x54efd3,exhaust:0xff9a55,'exhaust-outlet':0xff9a55};
  for(const route of flowRoutes)route.curve=new THREE.CatmullRomCurve3(route.points.map(p=>V(...p)));
  const particlesPerRoute=6,flowCount=flowRoutes.length*particlesPerRoute;
  const flowMaterial=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending});
  const flowParticles=new THREE.InstancedMesh(new THREE.SphereGeometry(.045,8,6),flowMaterial,flowCount);
  flowParticles.name='Illustrative air and exhaust flow markers';flowParticles.userData={dynamicMaterial:true,keepOpaque:true,approximate:true};
  flowParticles.raycast=()=>{};flowParticles.frustumCulled=false;effectsRoot.add(flowParticles);
  flowRoutes.forEach((route,i)=>{for(let j=0;j<particlesPerRoute;j++)flowParticles.setColorAt(i*particlesPerRoute+j,new THREE.Color(flowColors[route.kind]));});

  const banks=[
    {id:'a',number:1,side:-1,label:'Vehicle right — cylinders 1–4',cylinders:[1,2,3,4]},
    {id:'b',number:2,side:1,label:'Vehicle left — cylinders 5–8',cylinders:[5,6,7,8]},
  ];
  const headLift={a:0,b:0};
  let crankAngle=0,running=false,visualRPM=10,airflowVisible=false,combustionVisible=false;
  let state={};
  const mod=(value,range)=>((value%range)+range)%range;
  const unitY=V(0,1,0),dummy=new THREE.Object3D();

  function motionAt(number,angle) {
    const info=cylinderInfo(number),phi=angle+JOURNAL_PHASE[info.index];
    const journal=V(CRANK_RADIUS*Math.sin(phi),CRANK_RADIUS*Math.cos(phi),info.z);
    const axis=V(info.side*Math.SQRT1_2,Math.SQRT1_2,0);
    const parallel=journal.x*axis.x+journal.y*axis.y;
    const perpendicularSquared=Math.max(0,CRANK_RADIUS*CRANK_RADIUS-parallel*parallel);
    const pistonDistance=parallel+Math.sqrt(Math.max(0,ROD_LENGTH*ROD_LENGTH-perpendicularSquared));
    const piston=axis.clone().multiplyScalar(pistonDistance);piston.z=info.z;
    const phase=mod(angle-FIRE_ANGLE[number],4*P),stage=Math.min(3,Math.floor(phase/P));
    const stroke=['power','exhaust','intake','compression'][stage];
    const opening=type=>{
      const start=type==='intake'?2*P:P,progress=(phase-start)/P;
      return progress>=0&&progress<=1?Math.sin(progress*P)**2:0;
    };
    return {number,bank:info.bank,side:info.side,stroke,phaseDegrees:phase*180/P,strokeProgress:phase/P-stage,
      phase,pistonDistance,piston,journal,intakeLift:opening('intake')*.088,exhaustLift:opening('exhaust')*.090};
  }
  function applyHeadLift() {
    for(const bank of banks){
      const amount=headLift[bank.id],distance=amount*1.85;
      for(const prefix of ['head-','valve-cover-','camshafts-','valves-','head-gasket-']){
        const p=partById.get(prefix+bank.id);if(!p)continue;
        const offset=HEAD_SHIFT+distance*(prefix==='head-gasket-'?.20:1);
        p.group.position.set(bank.side*Math.SQRT1_2*offset,Math.SQRT1_2*offset,0);
      }
    }
    effectsRoot.visible=(airflowVisible||combustionVisible)&&headLift.a===0&&headLift.b===0;
    root.updateMatrixWorld(true);
  }
  function refreshEffects(cylinders) {
    const lookup=new Map(cylinders.map(c=>[c.number,c]));
    effectsRoot.visible=(airflowVisible||combustionVisible)&&headLift.a===0&&headLift.b===0;
    for(const flame of flames){
      const c=lookup.get(flame.number),power=c.stroke==='power';
      flame.mesh.visible=combustionVisible&&power;
      const pistonTop=c.pistonDistance+.308,chamberTop=2.15,height=Math.max(.018,chamberTop-pistonTop);
      flame.mesh.position.set(...alongBank(flame.side,0,(pistonTop+chamberTop)/2,flame.z));
      flame.mesh.scale.set(.38,height/2,.38);
      flame.mesh.material.opacity=power?.78*Math.max(0,1-c.strokeProgress)**1.2:0;
      flame.mesh.material.color.setHSL(.085-.06*c.strokeProgress,1,.56);
    }
    flowParticles.visible=airflowVisible;
    if(airflowVisible){
      flowRoutes.forEach((route,i)=>{
        let active=true;
        if(route.number){const c=lookup.get(route.number);active=route.kind==='intake'?c.intakeLift>.002:c.exhaustLift>.002;}
        for(let j=0;j<particlesPerRoute;j++){
          const t=mod(crankAngle/(4*P)*1.5+j/particlesPerRoute+i*.173,1),point=route.curve.getPointAt(t);
          dummy.position.copy(point);dummy.scale.setScalar(active?1:0);dummy.updateMatrix();
          flowParticles.setMatrixAt(i*particlesPerRoute+j,dummy.matrix);
        }
      });
      flowParticles.instanceMatrix.needsUpdate=true;
    }
  }
  function update(angleRadians) {
    if(Number.isFinite(angleRadians))crankAngle=angleRadians;
    const cylinders=Array.from({length:8},(_,i)=>motionAt(i+1,crankAngle));
    const lookup=new Map(cylinders.map(c=>[c.number,c]));
    moving.crank.rotation.z=-crankAngle;moving.flywheel.rotation.z=-crankAngle;
    for(const p of moving.pistons)p.group.position.copy(lookup.get(p.number).piston);
    for(const rod of moving.rods){
      const c=lookup.get(rod.number),a=c.journal.clone();a.z=rod.z;
      const b=c.piston.clone();b.z=rod.z;
      rod.group.position.copy(a);rod.group.quaternion.setFromUnitVectors(unitY,b.sub(a).normalize());
    }
    for(const cam of moving.cams)cam.group.rotation.z=-crankAngle/2;
    for(const valve of moving.valves){
      const c=lookup.get(valve.number),lift=valve.type==='intake'?c.intakeLift:c.exhaustLift;
      valve.stem.position.y=-lift;valve.spring.scale.y=(.21-lift)/.21;
    }
    // Turbo speed is intentionally a visual multiplier, not a measured shaft RPM.
    for(const wheel of moving.impellers)wheel.rotation.z=-crankAngle*8;
    for(const pulley of moving.pulleys)pulley.group.rotation.z=-crankAngle*pulley.ratio;
    const cycleAngle=mod(crankAngle,4*P),cycleDegrees=cycleAngle*180/P;
    state={crankAngle,cycleDegrees,firingOrder:[...FIRING_ORDER],running,rpm:visualRPM,banks,
      firingCylinder:FIRING_ORDER[Math.floor(cycleAngle/(P/2))%8],
      cylinders:cylinders.map(c=>({number:c.number,bank:c.bank,stroke:c.stroke,phaseDegrees:c.phaseDegrees,
        strokeProgress:c.strokeProgress,pistonDistance:c.pistonDistance,pistonTravelMm:Math.max(0,Math.min(CRANK_RADIUS*200,(ROD_LENGTH+CRANK_RADIUS-c.pistonDistance)*100)),
        intakeLiftMm:c.intakeLift*100,exhaustLiftMm:c.exhaustLift*100})),
      timingApproximate:true,flowApproximate:true,geometryApproximate:true};
    refreshEffects(cylinders);root.updateMatrixWorld(true);return state;
  }
  function resolveBank(bank){return bank==='a'||bank===1||bank==='right'?'a':bank==='b'||bank===2||bank==='left'?'b':null;}
  const rig={
    banks,
    update,
    setCrankAngle:update,
    step(deltaSeconds){if(running&&Number.isFinite(deltaSeconds))update(crankAngle+Math.max(0,Math.min(deltaSeconds,.25))*visualRPM*2*P/60);return state;},
    setRunning(value){running=!!value;if(running)this.resetAssembled();state.running=running;},
    setRPM(value){if(Number.isFinite(value))visualRPM=Math.max(0,Math.min(value,7200));state.rpm=visualRPM;},
    setHeadLift(bank,value){const id=resolveBank(bank);if(!id)return;headLift[id]=Math.max(0,Math.min(1,Number(value)||0));if(headLift[id]>0){running=false;state.running=false;}applyHeadLift();},
    resetAssembled(){headLift.a=0;headLift.b=0;applyHeadLift();},
    getHeadLift(){return {...headLift};},
    getState(){return state;},
    getStrokeState(){return state;},
    setAirflowVisible(value){airflowVisible=!!value;update(crankAngle);},
    setCombustionVisible(value){combustionVisible=!!value;update(crankAngle);},
    effectsRoot,
    // Read-only reference for numerical QA; every coordinate is still model space.
    kinematics:{crankRadius:CRANK_RADIUS,rodLength:ROD_LENGTH,bore:.89,boreSpacing:.98,journalPhase:[...JOURNAL_PHASE],motionAt},
    moving,
    notes:{valves:'Idealized stroke timing; actual S63 VANOS varies with operating conditions.',
      flow:'Directional particles are explanatory; they do not model velocity, pressure or CFD.',
      combustion:'The expansion glow is an illustrative combustion cue, not measured flame or temperature.',
      turbo:'Turbo shaft rotation uses an illustrative visual multiplier, not engine-to-turbo gearing.'},
  };
  rig.resetAssembled();update(0);
  const bounds=new THREE.Box3();
  for(const p of parts)bounds.union(new THREE.Box3().setFromObject(p.group));
  root.userData.stats={triangles:triangleCount,meshes:meshCount,parts:parts.length,effectMeshes:9,animatedGroups:moving.pistons.length+moving.rods.length+moving.cams.length+moving.valves.length*2+moving.impellers.length+moving.pulleys.length+2};
  root.userData.reference='BMW 2009 original S63B44O0 photographs and ST902 E70/E71 M. Original approximate architectural model; no OEM CAD used.';
  return {root,parts,bounds,stats:root.userData.stats,rig};
}
