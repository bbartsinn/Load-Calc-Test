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
    const bank=part('block-bank-'+k,'Cylinder block · bank '+k.toUpperCase(),'block','One bank of the 90-degree V8. The round holes are the cylinder bores, with material genuinely open through this model.'+approx,side);
    const holes=cylinderZ.map(z=>[0,z,.445]);
    add(bank,slabGeo(1.24,4.16,1.28,.10,holes),M.cast,[0,.57,0]);
    add(bank,slabGeo(1.30,4.22,.045,.10,holes),M.machined,[0,1.85,0]);
    for(const x of [-.62,.62])for(const z of [-1.94,-.98,0,.98,1.94]) {
      block(bank,.07,.9,.10,[x,1.12,z],M.castLight,.02);
      cyl(bank,.065,.24,[x*.82,1.74,z],M.darkSteel,'y',12);
    }
    // These surfaces are a visual cylinder layer, not detachable steel liners.
    cylinderZ.forEach((z,i)=>{
      const bore=part('cylinder-'+k+'-'+(i+1),'Cylinder bore · '+k.toUpperCase()+(i+1),'cylinders','The interior running surface of a cylinder. It is separated as a viewing layer here; this does not represent a removable liner. Labels A/B identify model banks, not BMW cylinder numbers.'+approx,side);
      const geom=new THREE.CylinderGeometry(.441,.441,1.20,28,1,true);
      add(bore,geom,M.bore,[0,1.23,z]);
      ring(bore,.442,.013,[0,1.84,z],M.machined,'y',28);
    });

    // Gasket is independent of the head and block, with open cylinder apertures.
    const gasket=part('head-gasket-'+k,'Head gasket · bank '+k.toUpperCase(),'gaskets','The gasket seals the joint between cylinder head and block. Its outline, thickness and passage details are illustrative; this is not a manufacturing pattern.'+approx,side);
    add(gasket,slabGeo(1.31,4.24,.035,.10,holes),M.gasket,[0,1.905,0]);
    cylinderZ.forEach(z=>ring(gasket,.451,.013,[0,1.945,z],M.steel,'y',28));

    const head=part('head-'+k,'Cylinder head · bank '+k.toUpperCase(),'heads','The cylinder head contains the combustion chambers, valves and camshaft supports. This original S63 layout predates the later S63TU Valvetronic head.'+approx,side);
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

    const cams=part('camshafts-'+k,'Camshafts and timing gears · '+k.toUpperCase(),'internals','Two camshafts operate the intake and exhaust valves in this cylinder head. The lobes and timing layout here are simplified for identification.'+approx,side);
    for(const x of [-.39,.39]) {
      cyl(cams,.095,4.03,[x,2.52,0],M.machined,'z',18);
      for(const z of cylinderZ)for(const offset of [-.16,.16]) {
        add(cams,new THREE.SphereGeometry(.14,12,8),M.steel,[x,2.535,z+offset],[0,0,z],[.80,1.28,.55]);
      }
      cyl(cams,.27,.10,[x,2.52,2.14],M.darkSteel,'z',28);
      ring(cams,.265,.023,[x,2.52,2.205],M.machined,'z',28);
      bolt(cams,[x,2.52,2.23],'z',.075);
      for(let i=0;i<16;i++){const a=i*P/8;cyl(cams,.026,.13,[x+.278*Math.cos(a),2.52+.278*Math.sin(a),2.14],M.steel,'z',6);}
    }
    const valves=part('valves-'+k,'Valves and springs · '+k.toUpperCase(),'internals','Four valves per cylinder control intake air and exhaust flow. Spring and valve positions are explanatory approximations.'+approx,side);
    for(const z of cylinderZ)for(const x of [-.28,.28])for(const dz of [-.15,.15]) {
      cyl(valves,.024,.50,[x,2.26,z+dz],M.steel,'y',10);
      cyl(valves,.115,.035,[x,2.015,z+dz],M.hotLight,'y',16);
      cyl(valves,.08,.024,[x,2.47,z+dz],M.machined,'y',12);
      const pts=[];for(let i=0;i<=25;i++){const t=i/25;pts.push([x+.065*Math.cos(t*P*8),2.30+.14*t,z+dz+.065*Math.sin(t*P*8)]);}
      tube(valves,pts,.012,M.steel,25,4);
    }

    const vc=part('valve-cover-'+k,'Valve cover · bank '+k.toUpperCase(),'valve-covers','The actual cylinder-head cover encloses the camshafts and keeps oil inside. It is separate from the large decorative top cover.'+approx,side);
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
  const crank=part('crankshaft','Crankshaft','internals','The crankshaft turns the reciprocating motion of the pistons into rotation. The counterweights and journal arrangement are simplified.'+approx);
  cyl(crank,.15,4.55,[0,-.02,0],M.machined,'z',24);
  for(const z of [-1.96,-.98,0,.98,1.96])cyl(crank,.235,.18,[0,-.02,z],M.steel,'z',22);
  const phase=[0,P/2,3*P/2,P];
  cylinderZ.forEach((z,i)=>{
    const x=.36*Math.sin(phase[i]),y=-.02+.36*Math.cos(phase[i]);
    cyl(crank,.15,.44,[x,y,z],M.machined,'z',18);
    for(const dz of [-.27,.27]) {
      link(crank,[0,-.02,z+dz],[x,y,z+dz],.22,M.darkSteel,16);
      add(crank,new THREE.SphereGeometry(.44,16,10),M.darkSteel,[-x*.65,-.02-y*.65,z+dz],[0,0,phase[i]],[1,.75,.17]);
    }
  });
  const pistons=part('pistons','Eight pistons and connecting rods','internals','The eight pistons connect to the crankshaft through connecting rods. Their positions are a static illustrative arrangement, not a verified running phase.'+approx);
  for(const side of [-1,1])cylinderZ.forEach((z,i)=>{
    const py=1.16+.23*Math.cos(phase[i]+side*.35);
    const center=alongBank(side,0,py,z), top=alongBank(side,0,py+.17,z);
    const pistonGeo=new THREE.CylinderGeometry(.425,.413,.37,28);
    pistonGeo.rotateZ(-side*P/4);add(pistons,pistonGeo,M.machined,center);
    for(let j=0;j<3;j++) {
      const q=alongBank(side,0,py+.13-j*.055,z);
      const r=new THREE.TorusGeometry(.421,.012,3,24);r.rotateX(P/2);r.rotateZ(-side*P/4);add(pistons,r,M.darkSteel,q);
    }
    const pin=alongBank(side,0,py-.03,z);
    cyl(pistons,.075,.91,pin,M.darkSteel,'z',16);
    const journal=[.36*Math.sin(phase[i]),-.02+.36*Math.cos(phase[i]),z+side*.13];
    const low=alongBank(side,0,py-.15,z+side*.13);
    link(pistons,journal,low,.07,M.steel,10);
    ring(pistons,.16,.045,journal,M.darkSteel,'z',18);
    ring(pistons,.075,.035,low,M.steel,'z',16);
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
  function impeller(g,cx,cy,cz,r,front=true){
    cyl(g,r,.055,[cx,cy,cz-.02],M.darkSteel,'z',24);
    cyl(g,.055,.13,[cx,cy,cz+.05],M.machined,'z',14,.025);
    for(let n=0;n<10;n++) {
      const a=n*P/5,shape=new THREE.Shape();
      shape.moveTo(.045,-.015);shape.quadraticCurveTo(.16,-.12,r*.95,-.045);shape.lineTo(r*.90,.025);shape.quadraticCurveTo(.14,-.035,.045,.025);
      const blade=new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false,curveSegments:4});
      add(g,blade,M.machined,[cx,cy,cz+.015],[0,0,a]);
    }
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

  const exhaust=part('crossbank-manifold','Cross-bank exhaust manifold','exhaust','The original S63 uses an exhaust manifold connecting both cylinder banks to its twin-scroll turbochargers. These routed passages illustrate that architecture; the individual pipe paths are not exact.'+approx);
  for(let i=0;i<4;i++) {
    const z=cylinderZ[i],other=cylinderZ[(i+1)%4],height=2.35+i*.045;
    const a=alongBank(-1,.70,2.20,z),b=alongBank(1,-.70,2.20,other);
    tube(exhaust,[a,[-.64,2.12,z],[-.24,height,z*.72],[.20,height,other*.72],[.64,2.12,other],b],.16,M.hotLight,32,10);
    const side=i<2?-1:1;
    tube(exhaust,[[0,height,(z+other)*.35],[side*.36,2.51,-.3-i*.10],[side*.64,2.82,-.62]],.145,M.hot,18,10);
    for(const p of [a,b])ring(exhaust,.18,.035,p,M.steel,'x',18);
  }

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
      const end=alongBank(side,side*.78,2.2,z);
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
    const p1=alongBank(side,-.39,2.52,2.20),p2=alongBank(side,.39,2.52,2.20);
    tube(chains,[[side*.18,-.03,2.21],[side*.50,.64,2.21],[p1[0]-.15,p1[1],2.21],[p1[0],p1[1]+.28,2.21],[p2[0],p2[1]+.28,2.21],[p2[0]+.20,p2[1],2.21],[side*.69,.40,2.21],[side*.18,-.03,2.21]],.032,M.steel,70,6);
  }

  const accessory=part('accessory-drive','Pulleys, alternator and accessory drive','accessories','The front belt drives engine accessories. Pulley positions and the belt route are visually reconstructed, not a service-routing diagram.'+approx);
  const pulleys=[{x:0,y:-.04,r:.61,z:2.56},{x:.43,y:.95,r:.46,z:2.60},{x:0,y:2.02,r:.29,z:2.43},{x:-1.48,y:.04,r:.38,z:2.59},{x:1.42,y:.00,r:.43,z:2.59},{x:.98,y:.58,r:.23,z:2.60},{x:-.63,y:.66,r:.20,z:2.56}];
  for(const [i,p] of pulleys.entries()) {
    cyl(accessory,p.r,.19,[p.x,p.y,p.z],i<2?M.aluminum:M.darkSteel,'z',36);
    cyl(accessory,p.r*.75,.04,[p.x,p.y,p.z+.12],i<2?M.castLight:M.black,'z',32);
    for(const d of [-.06,.01,.07])ring(accessory,p.r,.018,[p.x,p.y,p.z+d],M.black,'z',32);
    cyl(accessory,.08,.05,[p.x,p.y,p.z+.15],M.machined,'z',16);
    bolt(accessory,[p.x,p.y,p.z+.19],'z',.055);
    if(i===0)for(let n=0;n<6;n++){const a=n*P/3;cyl(accessory,.075,.012,[p.x+.34*Math.cos(a),p.y+.34*Math.sin(a),p.z+.15],M.darkSteel,'z',14);}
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
  cyl(flywheel,.91,.09,[0,-.02,-2.23],M.steel,'z',48);
  cyl(flywheel,.32,.12,[0,-.02,-2.30],M.machined,'z',28);
  ring(flywheel,.91,.04,[0,-.02,-2.26],M.darkSteel,'z',48);
  for(let i=0;i<10;i++){const a=i*P/5;cyl(flywheel,.10,.016,[.65*Math.cos(a),-.02+.65*Math.sin(a),-2.285],M.darkSteel,'z',16);}
  for(let i=0;i<8;i++){const a=i*P/4;bolt(flywheel,[.25*Math.cos(a),-.02+.25*Math.sin(a),-2.37],'z',.045);}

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

  // Consolidate each part by material: independent selections, low draw-call count.
  let triangleCount=0,meshCount=0;
  for(const record of parts) {
    for(const [material,geos] of buckets.get(record.group)) {
      if(record.id==='outer-cover')for(const geometry of geos){
        const p=geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),z=p.getZ(i);
          p.setY(i,p.getY(i)+.20-.12*z-.15*Math.max(0,Math.abs(x)-.40));
        }
        p.needsUpdate=true;geometry.computeVertexNormals();
      }
      const geometry=merge(geos),mesh=new THREE.Mesh(geometry,material);
      mesh.name=record.name;mesh.userData={partId:record.id,category:record.category,approximate:true};
      mesh.castShadow=true;mesh.receiveShadow=true;record.group.add(mesh);
      triangleCount+=geometry.attributes.position.count/3;meshCount++;
    }
  }
  root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root);
  root.userData.stats={triangles:triangleCount,meshes:meshCount,parts:parts.length};
  root.userData.reference='BMW 2009 original S63B44O0 photographs and ST902 E70/E71 M. Original approximate architectural model; no OEM CAD used.';
  return {root,parts,bounds,stats:root.userData.stats};
}
