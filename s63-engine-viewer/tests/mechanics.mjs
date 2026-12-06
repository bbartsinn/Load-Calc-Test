// Regression checks of actual assembled world transforms, not rendering screenshots.
import * as THREE from '../vendor/three.module.js';
import {buildEngine} from '../engine-model.js';
const m=buildEngine(THREE),rig=m.rig,P=Math.PI;
const report={tests:[],stats:m.stats};
const check=(name,passed,details)=>{const c={name,passed,details};report.tests.push(c);console.log((passed?'PASS':'FAIL')+' '+name);};
const pos=g=>g.getWorldPosition(new THREE.Vector3());
const near=(a,b,e=1e-7)=>Math.abs(a-b)<e;
const firing=[1,5,4,8,6,3,7,2];
const phaseOf=Object.fromEntries(firing.map((n,i)=>[n,i*P/2]));
const ranges=Object.fromEntries(Array.from({length:8},(_,i)=>[i+1,{min:Infinity,max:-Infinity}]));
let maxRodLengthError=0,maxPinXYError=0,maxJournalXYError=0,maxAxisError=0,maxCrankMeshError=0,maxValveLiftError=0;
let finite=true;
for(let degrees=0;degrees<=720;degrees+=5){
 const a=degrees*P/180;rig.update(a);m.root.updateMatrixWorld(true);
 for(const p of rig.moving.pistons){
  const axis=new THREE.Vector3(p.side*Math.SQRT1_2,Math.SQRT1_2,0),pp=pos(p.group),axial=pp.dot(axis);
  ranges[p.number].min=Math.min(ranges[p.number].min,axial);ranges[p.number].max=Math.max(ranges[p.number].max,axial);
  const lateral=new THREE.Vector3(pp.x,pp.y,0).addScaledVector(axis,-axial).length();maxAxisError=Math.max(maxAxisError,lateral);
  const r=rig.moving.rods.find(r=>r.number===p.number);const bottom=pos(r.group);const top=new THREE.Vector3(0,1.385,0).applyMatrix4(r.group.matrixWorld);
  maxRodLengthError=Math.max(maxRodLengthError,Math.abs(top.distanceTo(bottom)-1.385));
  maxPinXYError=Math.max(maxPinXYError,Math.hypot(top.x-pp.x,top.y-pp.y));
  const paired=rig.moving.rods.find(r=>r.index===p.index&&r.number!==p.number);const pb=pos(paired.group);maxJournalXYError=Math.max(maxJournalXYError,Math.hypot(pb.x-bottom.x,pb.y-bottom.y));
  const alpha=[-P/4,P/4,-3*P/4,3*P/4][p.index];const crankPin=new THREE.Vector3(.4415*Math.sin(alpha),.4415*Math.cos(alpha),p.z).applyMatrix4(rig.moving.crank.matrixWorld);
  maxCrankMeshError=Math.max(maxCrankMeshError,Math.hypot(crankPin.x-bottom.x,crankPin.y-bottom.y));
  finite=finite&&[pp.x,pp.y,pp.z,bottom.x,bottom.y,bottom.z,...top.toArray()].every(Number.isFinite);
 }
 const s=rig.getState();for(const v of rig.moving.valves){const c=s.cylinders.find(c=>c.number===v.number);const expected=(v.type==='intake'?c.intakeLiftMm:c.exhaustLiftMm)/100;maxValveLiftError=Math.max(maxValveLiftError,Math.abs(-v.stem.position.y-expected));}
}
check('Eight pistons remain on their bore axes for720degrees',finite&&maxAxisError<1e-7,{maxAxisError,finite});
check('Every piston travels exactly88.3mm',Object.values(ranges).every(r=>near((r.max-r.min)*100,88.3)),Object.fromEntries(Object.entries(ranges).map(([n,r])=>[n,{minMm:r.min*100,maxMm:r.max*100,strokeMm:(r.max-r.min)*100}])));
check('Rods remain rigid and attached to piston pins',maxRodLengthError<1e-7&&maxPinXYError<1e-7,{maxRodLengthError,maxPinXYError,note:'Rod axial offsets remain within the illustrated wrist-pin width.'});
check('Paired rods share the actual animated crank throw',maxJournalXYError<1e-7&&maxCrankMeshError<1e-7,{maxJournalXYError,maxCrankMeshError});
const events=[];
for(let i=0;i<8;i++){const a=i*P/2+1e-9;const s=rig.update(a),c=s.cylinders.find(c=>c.number===firing[i]);events.push({angle:i*90,expected:firing[i],actual:s.firingCylinder,stroke:c.stroke,travelMm:c.pistonTravelMm,intake:c.intakeLiftMm,exhaust:c.exhaustLiftMm});}
check('Verified firing order coincides with power-TDC every90degrees',events.every(e=>e.actual===e.expected&&e.stroke==='power'&&Math.abs(e.travelMm)<1e-5&&e.intake===0&&e.exhaust===0),events);
const phaseChecks=[];
for(let n=1;n<=8;n++){const phases=[];for(const [offset,name]of [[90,'power'],[270,'exhaust'],[450,'intake'],[630,'compression']]){const s=rig.update(phaseOf[n]+offset*P/180),c=s.cylinders.find(c=>c.number===n);phases.push({expected:name,actual:c.stroke,intake:c.intakeLiftMm,exhaust:c.exhaustLiftMm});}phaseChecks.push({number:n,phases});}
check('Each cylinder has correct idealized four-stroke/valve phase',phaseChecks.every(c=>c.phases.every(s=>s.expected===s.actual&&(s.expected==='intake'?near(s.intake,8.8)&&s.exhaust===0:s.expected==='exhaust'?near(s.exhaust,9)&&s.intake===0:s.intake===0&&s.exhaust===0)))&&maxValveLiftError<1e-7,{maxValveLiftError,phaseChecks});
rig.update(0);const cams0=rig.moving.cams.map(c=>c.group.quaternion.clone());rig.update(2*P);const one=rig.moving.cams.map((c,i)=>c.group.quaternion.angleTo(cams0[i]));rig.update(4*P);const two=rig.moving.cams.map((c,i)=>c.group.quaternion.angleTo(cams0[i]));
check('Four camshafts turn once per two crank revolutions',one.every(a=>near(a,P))&&two.every(a=>near(a,0)),{after360:one,after720:two});
const byId=new Map(m.parts.map(p=>[p.id,p]));rig.resetAssembled();const base={};for(const b of ['a','b'])for(const prefix of ['head-','valve-cover-','camshafts-','valves-','head-gasket-'])base[prefix+b]=pos(byId.get(prefix+b).group);
const liftResults=[];for(const bank of ['a','b']){rig.resetAssembled();rig.setHeadLift(bank,1);const other=bank==='a'?'b':'a';liftResults.push({bank,own:pos(byId.get('head-'+bank).group).distanceTo(base['head-'+bank]),other:pos(byId.get('head-'+other).group).distanceTo(base['head-'+other]),cover:pos(byId.get('valve-cover-'+bank).group).distanceTo(base['valve-cover-'+bank]),cams:pos(byId.get('camshafts-'+bank).group).distanceTo(base['camshafts-'+bank]),valves:pos(byId.get('valves-'+bank).group).distanceTo(base['valves-'+bank]),gasket:pos(byId.get('head-gasket-'+bank).group).distanceTo(base['head-gasket-'+bank])});}
check('Each head assembly lifts independently with its attached valve train',liftResults.every(r=>near(r.own,1.85)&&near(r.other,0)&&near(r.cover,1.85)&&near(r.cams,1.85)&&near(r.valves,1.85)&&near(r.gasket,.37)),liftResults);
rig.setRunning(true);check('Running state reassembles heads',rig.getHeadLift().a===0&&rig.getHeadLift().b===0&&rig.getState().running,rig.getHeadLift());rig.setHeadLift('a',.4);check('Disassembly pauses running animation',!rig.getState().running,{});
if(report.tests.some(t=>!t.passed))process.exitCode=1;
