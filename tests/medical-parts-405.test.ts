import {expect,it} from 'vitest';
import {installArtificialPart,removeArtificialPart273} from '../src/sim/artificial-parts.ts';
import {fixturePower} from './scenarios/power.ts';
import {projectProgress,researchCost,type ResearchProject} from '../src/sim/research.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {addMaterial,addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {createMedicalRecord,assessMedical,partMissing,medicalPain} from '../src/sim/injury-state.ts';
import {HP_UNIT} from '../src/sim/injury-rules.ts';
import {injurePawn} from '../src/sim/health.ts';
import {lyingPatient} from '../src/sim/care-access.ts';
import {meleeTools} from '../src/sim/melee-statistics.ts';
import {orbitalTechHediff338} from '../src/sim/orbital-trade-338.ts';
import {prostheticRecipeAvailable273,prostheticRequirements383} from '../src/sim/prosthetic-content-273.ts';
import {stationAccepts} from '../src/sim/production-recipes.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {surgeryCamp} from './helpers/surgery-v192.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Command,type Structure,type World} from '../src/sim/types.ts';
import {DEATH_ACIDIFIER_SCHEMA_418} from '../src/sim/medical-parts-405.ts';
import {buildNativeInspector,setNativeInspectorTab} from '../src/ui3d/native-inspector.ts';
import type {NativeUiActions,NativeUiState} from '../src/ui3d/native-contract.ts';

const roundTrip=(w:World)=>{
  const raw=serializeWorld(w),copy=deserializeWorld(raw);
  expect(serializeWorld(copy)).toBe(raw);
  return copy;
};
const command=(w:World,order:Command)=>{const result=applyCommand(w,order);expect(result.ok,result.reason).toBe(true);};
const until=(w:World,done:()=>boolean,limit=1600)=>{
  for(let i=0;i<limit&&!done();i++)stepWorld(w);
  expect(done(),`tick ${w.tick}`).toBe(true);
  expect(validateWorld(w)).toEqual([]);
};
function operatingCamp(){
  const f=surgeryCamp('glitterworld-medicine'),w=f.world;
  const patient=w.pawns.find(p=>p.id===f.patientId)!,doctor=w.pawns.find(p=>p.id===f.doctorId)!;
  w.rng=17;w.structures.find(s=>s.id===f.bedId)!.quality='legendary';
  patient.health=createMedicalRecord(w.tick);doctor.skills.medicine.level=20;
  return {w,patient,doctor};
}

it('stocks the Core acidifier in its existing draw slot and installs it without replacing the torso',()=>{
  const {w,patient,doctor}=operatingCamp();
  w.rng=13;
  addMaterial(w,'prosthesis',1,{type:'ground',x:13,z:5},'death-acidifier');
  command(w,{type:'surgery-install',pawnId:patient.id,part:'torso',implant:'death-acidifier'});
  until(w,()=>lyingPatient(patient));command(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1});
  until(w,()=>doctor.surgery?.phase==='work');
  until(w,()=>!doctor.surgery);
  expect(patient.health?.artificialParts).toContainEqual(expect.objectContaining({kind:'death-acidifier',part:'torso'}));
  expect(partMissing(patient.health!,'heart')).toBe(false);
  expect(w.piles.some(p=>p.item==='death-acidifier')).toBe(false);
  const beforeSchema=DEATH_ACIDIFIER_SCHEMA_418-1;
  expect(()=>deserializeWorld(serializeWorld(w).replace(`"schemaVersion":${SCHEMA_VERSION}`,`"schemaVersion":${beforeSchema}`))).toThrow(/historical|417/);
  let sold=false;
  for(let seed=10;seed<100;seed++){
    const before={rng:Math.imul(seed,1013904223)>>>0},after={...before};
    const old=orbitalTechHediff338(before,beforeSchema),current=orbitalTechHediff338(after,SCHEMA_VERSION);
    expect(current.filter(i=>i!=='death-acidifier')).toEqual(old);
    expect(after.rng).toBe(before.rng);
    sold||=current.includes('death-acidifier');
  }
  expect(sold).toBe(true);
},20000);

it('dissolves gear in contact with an acidifier on death and preserves other owners and the corpse',()=>{
  const w=medicalCamp(2),[patient,other]=w.pawns;
  patient!.health=createMedicalRecord(w.tick);
  expect(installArtificialPart(patient!.health,'torso','death-acidifier')).toBe(true);
  expect(installArtificialPart(patient!.health,'left-eye','bionic-eye')).toBe(true);
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:patient!.id},'revolver');
  addMaterial(w,'apparel',1,{type:'apparel',pawnId:patient!.id},'cloth-tshirt');
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:other!.id},'revolver');
  injurePawn(w,patient!,'brain','cut',100*HP_UNIT);
  expect(patient!.state).toBe('dead');
  expect(w.piles.some(p=>(p.owner.type==='equipment'||p.owner.type==='apparel')&&p.owner.pawnId===patient!.id)).toBe(false);
  expect(w.piles.some(p=>p.owner.type==='equipment'&&p.owner.pawnId===other!.id)).toBe(true);
  expect(w.destroyed?.items).toMatchObject({revolver:1,'cloth-tshirt':1});
  const burns=patient!.health.injuries.filter(i=>i.kind==='burn');
  expect(burns.length).toBeGreaterThanOrEqual(3);
  expect(burns.length).toBeLessThanOrEqual(6);
  stepWorld(w);
  expect(w.piles.some(p=>p.humanCorpse?.pawnId===patient!.id)).toBe(true);
  roundTrip(w);
});

it('groups installed implants by anatomical site in the native health card',()=>{
  const world=medicalCamp(),pawn=world.pawns[0]!,record=pawn.health=createMedicalRecord(world.tick);
  expect(installArtificialPart(record,'torso','death-acidifier')).toBe(true);
  expect(installArtificialPart(record,'brain','joywire')).toBe(true);
  expect(installArtificialPart(record,'brain','painstopper')).toBe(true);
  const state:NativeUiState={world,epoch:1,panel:null,category:'structure',tool:'select',orientation:0,selectedPawnIds:[pawn.id],
    selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},speed:0,hasGame:true,busy:false,saves:[]};
  const noop=()=>{};
  const actions:NativeUiActions={command:async()=>({ok:true}),panel:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,
    material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop,showPage:noop,refresh:noop,readState:()=>state};
  setNativeInspectorTab('health');
  const card=buildNativeInspector(state,actions)?.rows?.find(r=>r.card?.type==='health')?.card;
  expect(card?.type).toBe('health');
  if(card?.type!=='health')return;
  expect(card.entries.find(row=>row.id==='torso')?.items.map(item=>item.label)).toEqual(['Implant de dissolution']);
  expect(card.entries.find(row=>row.id==='brain')?.items).toHaveLength(2);
});

it('migrates 404 by number, rejects future parts there, and fills only existing orbital draw slots',()=>{
  const w=medicalCamp(),old=asOldSchema(serializeWorld(w),404);
  expect(serializeWorld(deserializeWorld(old))).toBe(old.replace('"schemaVersion":404',`"schemaVersion":${SCHEMA_VERSION}`));
  addMaterial(w,'prosthesis',1,{type:'ground',x:5,z:5},'kidney');
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),404))).toThrow(/historical save|404/);
  expect(stationAccepts({kind:'machining-table'},'make-simple-prosthetic-heart')).toBe(true);
  expect(prostheticRecipeAvailable273('make-cochlear-implant',404)).toBe(false);
  expect(prostheticRequirements383('make-cochlear-implant')).toMatchObject({steel:20,component:4,skill:5});
  expect(prostheticRequirements383('make-simple-prosthetic-heart')).toMatchObject({steel:25,component:4,skill:5});
  const seen=new Set<string>();
  for(let seed=20;seed<200;seed++){
    const a={rng:Math.imul(seed,1013904223)>>>0},b={...a};
    const historic=orbitalTechHediff338(a,404);
    const stock=orbitalTechHediff338(b,405);
    expect(stock.filter(item=>historic.includes(item))).toEqual(historic);
    expect(a.rng).toBe(b.rng);
    for(const item of stock)seen.add(item);
  }
  expect([...seen]).toEqual(expect.arrayContaining(['cochlear-implant','heart','lung','kidney','liver','painstopper','joywire','power-claw']));
});

it('coexists on one natural brain, manages pain and emits the implanted melee verb',()=>{
  const w=medicalCamp(),p=w.pawns[0]!,h=p.health=createMedicalRecord(w.tick);
  expect(installArtificialPart(h,'brain','joywire')).toBe(true);
  expect(installArtificialPart(h,'brain','painstopper')).toBe(true);
  expect(installArtificialPart(h,'brain','joywire')).toBe(false);
  expect(assessMedical(h).capacities.consciousness).toBeCloseTo(.8);
  expect(installArtificialPart(h,'left-hand','power-claw')).toBe(true);
  expect(assessMedical(h).capacities.moving).toBeCloseTo(.72);
  h.injuries.push({id:1,part:'right-hand',kind:'cut',severity:3*HP_UNIT,bornAt:w.tick});
  expect(medicalPain(h)).toBe(0);
  expect(meleeTools(w,p)).toEqual(expect.arrayContaining([expect.objectContaining({id:'left-power-claw',kind:'scratch',damage:22,penetration:expect.closeTo(.33),cooldownCore:120})]));
  expect(removeArtificialPart273(h,'brain','joywire')).toBe(false);
  expect(removeArtificialPart273(h,'brain','painstopper')).toBe(true);
  expect(partMissing(h,'brain')).toBe(false);
  expect(medicalPain(h)).toBeGreaterThan(0);
});

it('crafts the cochlear implant from the physical Core ingredients after Prosthetics',()=>{
  const w=medicalCamp(),p=w.pawns[0]!;
  delete p.background;delete p.traits;p.priorities.craft=1;p.skills.crafting={level:10,xp:0,dailyXp:0,passion:0};
  w.research={project:null,points:0,electricity:{points:0},passiveCooler:{points:0}};
  const station:Structure={id:w.nextId++,kind:'machining-table',x:10,z:7,orientation:0,footprint:'standard',
    material:'steel',bills:[],power:newPowerState('machining-table')};
  w.structures.push(station);fixturePower(w,'wood-generator',7,10);
  addGroundMaterial(w,'steel',20,{x:16,z:7},'steel');
  addGroundMaterial(w,'component',4,{x:17,z:7},'component');
  addGroundMaterial(w,'food',12,{x:3,z:5},'survival-meal');refreshStock(w);
  const bill={type:'bill-add',structureId:station.id,recipe:'make-cochlear-implant'} as const;
  expect(applyCommand(w,bill).ok).toBe(false);
  const grant=(project:ResearchProject)=>{
    for(const parent of researchParentProjects(project,w.schemaVersion))grant(parent);
    Object.assign(projectProgress(w.research!,project),{points:researchCost(project),completedAt:w.tick});
  };
  grant('prosthetics');
  command(w,bill);
  until(w,()=>w.piles.some(q=>q.prostheticWork273?.recipe===bill.recipe));
  const copy=roundTrip(w),at=w.tick;
  until(w,()=>w.piles.some(q=>q.item==='cochlear-implant'),5000);
  stepWorld(copy,w.tick-at);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(w.piles.some(p=>p.item==='steel'||p.item==='component')).toBe(false);
},20000);

it('harvests a healthy kidney through the native surgical task and persists the active bill',()=>{
  const {w,patient,doctor}=operatingCamp();
  command(w,{type:'surgery-harvest',pawnId:patient.id,part:'left-kidney'});
  until(w,()=>lyingPatient(patient));command(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1});
  until(w,()=>doctor.surgery?.phase==='work');
  const copy=roundTrip(w),at=w.tick;
  expect(doctor.surgery?.harvest405).toBe(true);
  until(w,()=>!doctor.surgery);
  stepWorld(copy,w.tick-at);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  expect(w.piles.filter(p=>p.item==='kidney')).toHaveLength(1);
  expect(partMissing(patient.health!,'left-kidney')).toBe(true);
  expect(patient.roomMemories).toContainEqual(expect.objectContaining({kind:'my-organ-harvested'}));
  expect(doctor.roomMemories).toContainEqual(expect.objectContaining({kind:'colonist-organ-harvested'}));
},20000);

it('consumes a physical natural lung and returns the missing site to normal anatomy',()=>{
  const {w,patient,doctor}=operatingCamp();
  w.rng=13;
  patient.health!.missing.push({part:'right-lung',bornAt:w.tick,tended:true});
  addMaterial(w,'prosthesis',1,{type:'ground',x:13,z:5},'lung');refreshStock(w);
  command(w,{type:'surgery-install',pawnId:patient.id,part:'right-lung',implant:'lung'});
  until(w,()=>lyingPatient(patient));command(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1});
  until(w,()=>doctor.surgery?.phase==='work');
  until(w,()=>!doctor.surgery);
  expect(partMissing(patient.health!,'right-lung')).toBe(false);
  expect(patient.health!.artificialParts).toBeUndefined();
  expect(w.piles.some(p=>p.item==='lung')).toBe(false);
},20000);

it('installs an acquired archotech eye with 150% part efficiency and removes it as the original item',()=>{
  const {w,patient,doctor}=operatingCamp();
  w.rng=13;
  addMaterial(w,'prosthesis',1,{type:'ground',x:13,z:5},'archotech-eye');refreshStock(w);
  expect(prostheticRecipeAvailable273('make-archotech-eye',SCHEMA_VERSION)).toBe(false);
  command(w,{type:'surgery-install',pawnId:patient.id,part:'left-eye',implant:'archotech-eye'});
  until(w,()=>lyingPatient(patient));command(w,{type:'priority',pawnId:doctor.id,work:'doctor',value:1});
  until(w,()=>doctor.surgery?.phase==='work');
  until(w,()=>!doctor.surgery);
  expect(patient.health!.artificialParts).toMatchObject([{part:'left-eye',kind:'archotech-eye'}]);
  expect(assessMedical(patient.health!).capacities.sight).toBeGreaterThan(1);
  expect(w.piles.some(p=>p.item==='archotech-eye')).toBe(false);
  const raw=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  expect(()=>deserializeWorld(raw.replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":410'))).toThrow(/historical|410/);
  expect(removeArtificialPart273(patient.health!,'left-eye','archotech-eye')).toBe(true);
},20000);
