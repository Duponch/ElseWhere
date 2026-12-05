import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {hasPrisonerSurgery280,validPrisonerSurgeryHistoricalTransport280,validPrisonerSurgeryWorld280} from '../src/sim/prisoner-surgery-save-280.ts';
import {SnapshotEncoder,SnapshotDecoder,type SnapshotMessage} from '../src/bridge/snapshots.ts';
import {ResidentPresentationAssembler} from '../src/bridge/resident-presentation-assembler.ts';
import {promoteRootMap,registeredMapForValidation} from '../src/sim/world-map-context.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {historicalSmallMapsAt} from './helpers/historical-map-archive.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {numberOnlyWorld} from './scenarios/old-schema.ts';
import {prisonerSurgeryCamp457} from './scenarios/prisoner-surgery-v457.ts';

type Camp=ReturnType<typeof prisonerSurgeryCamp457>;
type Mode=Parameters<typeof prisonerSurgeryCamp457>[0];
const modes=['infected-leg','missing-leg'] as const;
const person=(c:Camp,id:number)=>c.world.pawns.find(p=>p.id===id)!;

function historicalPrison279(mode:Mode='missing-leg',world?:World) {
 if(!world){
  const raw=readFileSync(new URL('./fixtures/apparel-reserves-v455-earned.json',import.meta.url),'utf8');
  world=JSON.parse(raw) as World;
  expect(world.schemaVersion).toBe(278);
  Object.assign(world,{schemaVersion:279});
 }
 // Declare the condition on a real predecessor before adding any operation.
 const patient=world.pawns[0]!;
 Object.assign(patient,{x:6,z:6,faction:'outlaws',state:'idle'});
 patient.path=[];patient.moveCooldown=0;delete patient.motion;
 patient.prisoner=createPrisonerState(world,patient);
 patient.bedId=null;delete patient.bedSlot;
 patient.health=createMedicalRecord(world.tick);
 if(mode==='missing-leg')patient.health.missing=[{part:'left-leg',bornAt:0,nonFresh:true}];
 else patient.health.infections={nextId:2,immunity:0,cases:[{id:1,part:'left-leg',bornAt:world.tick,severity:100_000_000,luck:1_000_000}]};
 for(let z=3;z<=8;z++)for(let x=3;x<=8;x++)if(x===3||x===8||z===3||z===8){
  if(x===3&&z===6){
   const door=fixtureBuilding(world,'door',x,z);Object.assign(door,{material:'wood',door:newDoorState(world.tick)});
  }else fixtureBuilding(world,'wall',x,z);
 }
 const bed=fixtureBuilding(world,'bed',5,5);Object.assign(bed,{medical:true,prisoner:true});
 expect(deserializeWorld(JSON.stringify(world)).schemaVersion).toBe(SCHEMA_VERSION);
 return {world,patient,bed};
}

function requested(mode:Mode):Camp {
 const c=prisonerSurgeryCamp457(mode),w=c.world;
 expect(validateWorld(w),JSON.stringify(c.preparation)).toEqual([]);
 expect(applyCommand(w,mode==='infected-leg'
  ?{type:'surgery-request',pawnId:c.patientId,part:'left-leg'}
  :{type:'surgery-install',pawnId:c.patientId,part:'left-leg',implant:'prosthetic-leg'})).toEqual({ok:true});
 expect(validateWorld(w)).toEqual([]);return c;
}
function administered(c:Camp):void {
 const w=c.world,doctor=person(c,c.doctorId);
 expect(applyCommand(w,{type:'priority',pawnId:c.doctorId,work:'doctor',value:1})).toEqual({ok:true});
 // The supplied adult captivity, healed absence/infection and finite supplies
 // are declared starting property. Bed admission, path, transport and first
 // anesthetic dose below are played; no outcome or RNG is selected/reset.
 for(let i=0;i<700&&doctor.surgery?.phase!=='work';i++)stepWorld(w);
 expect(doctor.surgery?.phase,JSON.stringify({tick:w.tick,doctor,patient:person(c,c.patientId)})).toBe('work');
 expect(doctor.surgery?.patientId).toBe(c.patientId);expect(doctor.surgery?.bedId).toBe(c.bedId);
 expect(person(c,c.patientId).health?.anesthetic).toBeDefined();expect(validateWorld(w)).toEqual([]);
}
function public280(w:World){
 const encoder=new SnapshotEncoder(),strict=new SnapshotDecoder(),resident=new ResidentPresentationAssembler();
 const packet=structuredClone(encoder.encode(w,0,0)),a=strict.adopt(structuredClone(packet)),b=resident.adopt(structuredClone(packet));
 expect(a.status,a.status==='resync'?a.reason:'strict checkpoint').toBe('applied');
 expect(b.status,b.status==='resync'?b.reason:'resident checkpoint').toBe('applied');
 if(a.status!=='applied'||b.status!=='applied')throw Error('Original captive clinical publication refused');
 expect(b.world).toEqual(a.world);return {encoder,strict,resident,packet,a,b};
}
function refusedCheckpoint(packet:SnapshotMessage):void {
 expect(packet.kind).toBe('checkpoint');
 expect(new SnapshotDecoder().adopt(structuredClone(packet)).status).toBe('resync');
 expect(new ResidentPresentationAssembler().adopt(structuredClone(packet)).status).toBe('resync');
}

test('valid279 captive without surgical intent migrates by number alone, preserving the real prison and clinical preparations',()=>{
 const {world:old,patient,bed}=historicalPrison279(),raw=JSON.stringify(old),loaded=deserializeWorld(raw);
 expect(validateWorld(loaded)).toEqual([]);
 expect(loaded).toEqual(numberOnlyWorld(old as unknown as Record<string,unknown>));
 expect(loaded.pawns.find(p=>p.id===patient.id)?.prisoner).toEqual(patient.prisoner);
 expect(loaded.structures.find(s=>s.id===bed.id)).toEqual(bed);
 expect(loaded.rng).toBe(old.rng);expect(loaded.tick).toBe(old.tick);expect(loaded.nextId).toBe(old.nextId);
 expect(JSON.stringify(old)).toBe(raw);expect(hasPrisonerSurgery280(loaded)).toBe(false);public280(old);
});

test.each(modes)('%s captive intent is refused in279 before migration, including fresh public deltas, without adopting or erasing the predecessor',mode=>{
 const {world:bad,patient}=historicalPrison279(mode);
 const q=public280(bad),retained=structuredClone(q.a.world),shown=structuredClone(q.b.world);
 // The command explicitly runs under280. Only the version is changed around
 // it: keep this exact World and its original arrays so the forbidden279
 // publication is a true next delta, not a replacement checkpoint.
 Object.assign(bad,{schemaVersion:280});
 expect(applyCommand(bad,mode==='infected-leg'
  ?{type:'surgery-request',pawnId:patient.id,part:'left-leg'}
  :{type:'surgery-install',pawnId:patient.id,part:'left-leg',implant:'prosthetic-leg'})).toEqual({ok:true});
 expect(deserializeWorld(JSON.stringify(bad)).schemaVersion).toBe(SCHEMA_VERSION);
 Object.assign(bad,{schemaVersion:279});
 expect(bad.pawns.find(p=>p.id===patient.id)?.surgeryRequest).toBeDefined();
 expect(validPrisonerSurgeryHistoricalTransport280(bad,279)).toBe(false);
 expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow(/Future captive surgery/);
 const full=structuredClone(new SnapshotEncoder().encode(bad,0,0));refusedCheckpoint(full);
 const delta=structuredClone(q.encoder.encode(bad,0,0));expect(delta.kind).toBe('delta');
 expect(q.strict.adopt(structuredClone(delta)).status).toBe('resync');expect(q.resident.adopt(structuredClone(delta)).status).toBe('resync');
 expect(q.a.world).toEqual(retained);expect(q.b.world).toEqual(shown);
 // Reuse this still-fresh revision with the legal old body: rejection cannot
 // advance either reader or silently delete the prospective request.
 const corrected=structuredClone(delta);delete corrected.world.pawns.find(p=>p.id===patient.id)!.surgeryRequest;
 expect(q.strict.adopt(structuredClone(corrected)).status).toBe('applied');expect(q.resident.adopt(corrected).status).toBe('applied');
 expect(bad.pawns.find(p=>p.id===patient.id)?.surgeryRequest).toBeDefined();
});

test.each(modes)('%s real captive operation survives RAW/checkpoint/resident delta; broken patient, doctor and actual bed links reject atomically',mode=>{
 const c=requested(mode),w=c.world,q=public280(w),retained=structuredClone(q.a.world),shown=structuredClone(q.b.world);
 administered(c);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);expect(validPrisonerSurgeryWorld280(w)).toBe(true);
 const checkpoint=structuredClone(new SnapshotEncoder().encode(w,0,0)),delta=structuredClone(q.encoder.encode(w,0,0));
 expect(checkpoint.kind).toBe('checkpoint');expect(delta.kind).toBe('delta');
 const mutations:[string,(world:World)=>void][]=[
  ['missing actual patient intent',v=>{delete v.pawns.find(p=>p.id===c.patientId)!.surgeryRequest;}],
  ['actual patient removed while the doctor retains the operation',v=>{v.pawns=v.pawns.filter(p=>p.id!==c.patientId);} ],
  ['different requested member',v=>{v.pawns.find(p=>p.id===c.patientId)!.surgeryRequest!.part='right-leg';}],
  ['doctor targeting himself',v=>{v.pawns.find(p=>p.id===c.doctorId)!.surgery!.patientId=c.doctorId;}],
  ['doctor permission revoked',v=>{v.pawns.find(p=>p.id===c.doctorId)!.priorities.doctor=0;}],
  ['actual prison bed made civilian',v=>{delete v.structures.find(s=>s.id===c.bedId)!.prisoner;}],
  ['task points at a different real staff bed',v=>{v.pawns.find(p=>p.id===c.doctorId)!.surgery!.bedId=v.pawns.find(p=>p.id===c.doctorId)!.bedId!;}],
 ];
 for(const [label,mutate] of mutations){
  const bad=structuredClone(w);mutate(bad);expect(validateWorld(bad).length,label).toBeGreaterThan(0);
  expect(validPrisonerSurgeryWorld280(bad),label).toBe(false);expect(()=>deserializeWorld(JSON.stringify(bad)),label).toThrow();
  const badFull=structuredClone(checkpoint);mutate(badFull.world as World);refusedCheckpoint(badFull);
  const badDelta=structuredClone(delta);mutate(badDelta.world as World);
  expect(q.strict.adopt(structuredClone(badDelta)).status,label).toBe('resync');expect(q.resident.adopt(badDelta).status,label).toBe('resync');
  expect(q.a.world,label).toEqual(retained);expect(q.b.world,label).toEqual(shown);
 }
 const a=q.strict.adopt(structuredClone(delta)),b=q.resident.adopt(delta);
 expect(a.status,a.status==='resync'?a.reason:'strict operation delta').toBe('applied');expect(b.status,b.status==='resync'?b.reason:'resident operation delta').toBe('applied');
 if(a.status!=='applied'||b.status!=='applied')throw Error('Original valid operation delta refused after hostile candidates');
 expect(b.world).toEqual(a.world);expect(a.world.pawns.find(p=>p.id===c.patientId)?.prisoner).toEqual(person(c,c.patientId).prisoner);
 expect(a.world.pawns.find(p=>p.id===c.doctorId)?.surgery).toEqual(person(c,c.doctorId).surgery);
 expect(q.a.world).toEqual(retained);expect(q.b.world).toEqual(shown);expect(serializeWorld(w)).toBe(raw);
});

test('historical sparse owner domains reject the captive/intent pair without scanning geography or banning current pending held intentions',()=>{
 const c=requested('missing-leg'),pawn=structuredClone(person(c,c.patientId));
 // These are sparse fence inputs, not fabricated complete holders or Worlds.
 // Existing pending free/captive intentions remain literals in current
 // owner domains; this fence does not execute an off-map operation.
 const inputs=[{pawns:[pawn]},{worldMaps:{sites:[{map:{pawns:[pawn]}}]}},
  {worldPawns:{owners:[{pawn}]}},{structures:[{shipCryptosleep277:{occupant:{kind:'human',pawn}}}]},
  {type:'snapshot',world:{schemaVersion:279,pawns:[pawn]}},
  {type:'snapshot',world:{schemaVersion:279},structures:{removed:[],upserted:[{shipCryptosleep277:{occupant:{kind:'human',pawn}}}]}}];
 for(const input of inputs){
  expect(validPrisonerSurgeryHistoricalTransport280(input,279)).toBe(false);
  expect(validPrisonerSurgeryHistoricalTransport280(input,280)).toBe(true);
  expect(validPrisonerSurgeryHistoricalTransport280(input,SCHEMA_VERSION)).toBe(true);
  expect(validPrisonerSurgeryHistoricalTransport280(input,SCHEMA_VERSION+1)).toBe(false);
 }
 let reads=0;const sparse={pawns:[pawn]},ordinary={pawns:[]};
 for(const input of [sparse,ordinary])for(const key of ['tiles','resources','planet'])Object.defineProperty(input,key,{enumerable:true,get(){reads++;throw Error('Terrain must not be read');}});
 expect(validPrisonerSurgeryHistoricalTransport280(sparse,279)).toBe(false);
 expect(validPrisonerSurgeryHistoricalTransport280(ordinary,279)).toBe(true);expect(reads).toBe(0);
});

test('a future schema is rejected by RAW, prospective domain and fresh checkpoint/delta readers without touching the retained world',()=>{
 const c=requested('missing-leg'),w=c.world,q=public280(w),retained=structuredClone(q.a.world),shown=structuredClone(q.b.world),future=structuredClone(w);
 const schemaVersion=SCHEMA_VERSION+1;
 Object.assign(future,{schemaVersion});expect(validPrisonerSurgeryWorld280(future)).toBe(false);expect(()=>deserializeWorld(JSON.stringify(future))).toThrow();
 const full=structuredClone(q.packet);Object.assign(full.world,{schemaVersion});refusedCheckpoint(full);
 const good=structuredClone(q.encoder.encode(w,0,0)),bad=structuredClone(good);Object.assign(bad.world,{schemaVersion});
 expect(q.strict.adopt(structuredClone(bad)).status).toBe('resync');expect(q.resident.adopt(bad).status).toBe('resync');
 expect(q.a.world).toEqual(retained);expect(q.b.world).toEqual(shown);
 expect(q.strict.adopt(structuredClone(good)).status).toBe('applied');expect(q.resident.adopt(good).status).toBe('applied');
});

// This case walks the historical chain twice with both real maps attached.
test('the original prison on an inactive real map is validated before279 migration and its pending280 implant remains saved without a local substitute',()=>{
 const {world:w,patient,bed}=historicalPrison279('missing-leg',historicalSmallMapsAt(279));
 const otherId=w.worldMaps!.sites.find(s=>s.id!==w.worldMaps!.rootMapId)!.id;
 Object.assign(w,{schemaVersion:280});
 expect(applyCommand(w,{type:'map-view',mapId:0})).toEqual({ok:true});
 expect(applyCommand(w,{type:'surgery-install',pawnId:patient.id,part:'left-leg',implant:'prosthetic-leg'})).toEqual({ok:true});
 promoteRootMap(w,otherId);expect(applyCommand(w,{type:'map-view',mapId:otherId})).toEqual({ok:true});
 expect(w.pawns.some(p=>p.id===patient.id)).toBe(false);
 const original=registeredMapForValidation(w,0)!;expect(original.pawns.find(p=>p.id===patient.id)?.surgeryRequest?.implant).toBe('prosthetic-leg');
 expect(original.structures.find(s=>s.id===bed.id)).toMatchObject({prisoner:true,medical:true});
 const raw=JSON.stringify(w);
 const migrated=deserializeWorld(raw);
 expect(registeredMapForValidation(migrated,0)!.pawns.find(p=>p.id===patient.id)?.surgeryRequest).toEqual(patient.surgeryRequest);
 const checkpoint=serializeWorld(migrated);
 expect(serializeWorld(deserializeWorld(checkpoint))).toBe(checkpoint);
 const old={...structuredClone(w),schemaVersion:279};
 expect(validPrisonerSurgeryHistoricalTransport280(old,279)).toBe(false);expect(()=>deserializeWorld(JSON.stringify(old))).toThrow(/Future captive surgery/);
 delete old.worldMaps!.sites.find(s=>s.id===0)!.map!.pawns.find(p=>p.id===patient.id)!.surgeryRequest;
 expect(deserializeWorld(JSON.stringify(old))).toEqual(numberOnlyWorld(old));
 expect(JSON.stringify(w)).toBe(raw);
},60_000);
