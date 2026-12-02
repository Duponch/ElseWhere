import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld,validateWorld,serializeWorld,deserializeWorld} from '../src/sim/index.ts';
import {reserveHarvestQueue429,startHarvestBatch429,jobDuration} from '../src/sim/farming.ts';
import {plantExecutionReserved,plantHarvestWorkCore} from '../src/sim/construction-plants.ts';
import {reservedPlantWorkCells} from '../src/sim/wildlife-food.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {validPlantTargetShape} from '../src/sim/tree-transfer-save.ts';
import {harvestQueueResources429,addHarvestJobQueueCells429} from '../src/sim/harvest-queue-429.ts';
import {captureResourceJournal,markResourceArrayChanged,setResourceJournalVerification} from '../src/sim/resource-mutation-journal.ts';
import {withJournalTerrainReadScope} from '../src/sim/terrain-read-scope.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {auditImportedReservations} from '../src/import/rimworld/import-reservation-audit.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import type {Job,Resource,World} from '../src/sim/types.ts';

function fixture(count=2,plants=3){
 const w=medicalCamp(count),p=w.pawns[0]!;p.priorities.grow=1;Object.assign(p,{x:17,z:17});
 const resources:Resource[]=Array.from({length:plants},(_,i)=>({id:w.nextId++,kind:'rice',x:17+i%3,z:16-Math.floor(i/3),amount:6,growth:1,growthTick:w.tick}));
 w.resources=resources;if(w.flora?.revision===1)w.flora.capacity+=plants;
 const zone={id:w.nextId++,cells:resources.map(r=>r.z*w.width+r.x).sort((a,b)=>a-b),plant:'rice' as const,allowSow:true,allowCut:true};w.growingZones=[zone];
 const r=resources[0]!,job:Job={id:w.nextId++,kind:'harvest',x:r.x,z:r.z,orientation:0,footprint:'standard',status:'active',reservedBy:p.id,progress:0,escrow:{wood:0,food:0},growingZoneId:zone.id,plantTarget:{resourceId:r.id}};
 w.jobs=[job];p.jobId=job.id;p.state='working';return {w,p,resources,job,zone};
}
function checked(w:World):World {
 expect(validateWorld(w)).toEqual([]);const reloaded=deserializeWorld(serializeWorld(w));expect('resources' in reloaded).toBe(true);expect(validateWorld(reloaded)).toEqual([]);return reloaded as World;
}

it('imports actual queued harvest identities, audits their receipts, and continues the same owner after reload',()=>{
 const {w,p,resources,job}=fixture(),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),coordinates=new RwsLocalCoordinates(w.width,w.height);
 w.jobs=[];p.jobId=null;p.state='idle';
 const map={...save.maps[0]!,width:w.width,height:w.height,things:[],node:parseXml('<map/>')},thingIds=new Map<string,number>([[`Human${p.id}`,p.id],...resources.map((r,i)=>[`Plant${i}`,r.id] as [string,number])]);
 const ctx={save,map,w,coordinates,thingIds,notes:new ImportNotes(),geographic:false,blocked:new Set(),pendingChunks:[],index:(c:{x:number;z:number})=>c.z*w.width+c.x,inside:(c:{x:number;z:number})=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Human${p.id}</id><jobs><curJob><def>Harvest</def><loadID>819</loadID><targetA>Thing_Plant0</targetA><targetQueueA><li>Thing_Plant1</li><li>Thing_Plant2</li></targetQueueA></curJob><curDriver><curToilIndex>5</curToilIndex><workDone>30.42</workDone></curDriver></jobs></thing>`)));
 map.node.children.push(parseXml(`<reservationManager><reservations>${resources.map((_,i)=>`<li><claimant>Thing_Human${p.id}</claimant><job>Job_819</job><target>Thing_Plant${i}</target><maxPawns>1</maxPawns><stackCount>-1</stackCount></li>`).join('')}</reservations></reservationManager>`));
 importActiveJobs(ctx);auditImportedReservations(ctx);
 const admitted=w.jobs[0]!;expect(admitted.harvestQueue429).toEqual(resources.slice(1).map(r=>r.id));expect(admitted).toMatchObject({progress:3,workRemainder:420,reservedBy:p.id});expect(p.orders.active).toBeNull();expect(p.orders.queue).toEqual([]);
 expect(ctx.notes.summary('reservations')).toEqual({exact:0,adapted:3,dropped:0,unknown:0});
 let resumed=checked(w),owner=resumed.pawns[0]!,head=resumed.jobs[0]!,second=false,third=false;
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(resumed,0,0,true)))).toMatchObject({status:'applied'});
 for(let i=0;i<500&&resumed.resources.some(r=>resources.some(source=>source.id===r.id));i++){
  stepWorld(resumed,1);
  if(head.plantTarget?.resourceId===resources[1]!.id){second=true;expect(owner.jobId).toBe(head.id);expect(head.reservedBy).toBe(owner.id);expect(head.id).toBe(admitted.id);}
  if(head.plantTarget?.resourceId===resources[2]!.id&&!third){third=true;resumed=checked(resumed);owner=resumed.pawns[0]!;head=resumed.jobs.find(j=>j.id===admitted.id)!;}
 }
 expect(second).toBe(true);expect(third).toBe(true);expect(resumed.resources.some(r=>resources.some(source=>source.id===r.id))).toBe(false);expect(resumed.jobs.some(j=>j.id===admitted.id)).toBe(false);
 expect(resumed.piles.filter(p=>p.item==='rice').reduce((n,p)=>n+p.quantity,0)).toBeGreaterThan(0);checked(resumed);
 expect(decoder.adopt(structuredClone(encoder.encode(resumed,0,1)))).toMatchObject({status:'applied'});
 expect(job.id).toBeLessThan(admitted.id);
});

it('reserves native batches against competing farmers, plant clearing and animal meals',()=>{
 const {w,p,job,resources}=fixture(),other=w.pawns[1]!;
 job.status='pending';job.reservedBy=null;p.jobId=null;p.state='idle';p.planCooldown=0;
 stepWorld(w,1);expect(p.jobId).toBe(job.id);expect(job.harvestQueue429).toHaveLength(2);checked(w);other.priorities.grow=1;other.planCooldown=0;
 const queued=job.harvestQueue429![0]!,target=resources.find(r=>r.id===queued)!;
 expect(plantExecutionReserved(w,queued,other.id)).toBe(true);expect(plantExecutionReserved(w,queued,p.id)).toBe(false);expect(reservedPlantWorkCells(w).has(target.z*w.width+target.x)).toBe(true);
 stepWorld(w,1);expect(other.jobId).toBeNull();expect(w.jobs.filter(j=>j.reservedBy===other.id)).toEqual([]);expect(job.reservedBy).toBe(p.id);checked(w);
 const rival:Job={...job,id:w.nextId++,x:target.x,z:target.z,plantTarget:{resourceId:queued},escrow:{wood:0,food:0},reservedBy:other.id};delete rival.harvestQueue429;
 w.jobs.push(rival);other.jobId=rival.id;other.state='working';expect(validateWorld(w)).not.toEqual([]);
});

it('releases all queue claims on interruption and cancellation, including a queued resource or another zone',()=>{
 for(const action of ['release','job','resource','zone'] as const){
  const {w,p,job,resources,zone}=fixture();reserveHarvestQueue429(w,p,job,resources.slice(1).map(r=>r.id));
  if(action==='release')expect(releaseWork(w,p)).toBe(true);
  else if(action==='job')expect(applyCommand(w,{type:'cancel-job',jobId:job.id}).ok).toBe(true);
  else if(action==='resource')expect(applyCommand(w,{type:'cancel-resource',resourceId:resources[1]!.id}).ok).toBe(true);
  else {
   const second={...zone,id:w.nextId++,cells:[zone.cells[1]!]};w.growingZones=[{...zone,cells:zone.cells.filter(c=>c!==zone.cells[1])},second];
   expect(applyCommand(w,{type:'growing-policy',zoneId:second.id,allowSow:false,allowCut:false}).ok).toBe(true);
  }
  expect(p.jobId).toBeNull();expect(job.harvestQueue429).toBeUndefined();expect(reservedPlantWorkCells(w).size).toBe(0);expect(w.resources.map(r=>r.id)).toEqual(resources.map(r=>r.id));checked(w);
 }
});

it('bounds native discovery by Core work and room membership and skips a despawned queued target',()=>{
 const {w,p,job,resources,zone}=fixture(1,16);
 const cells=Array.from({length:16},(_,i)=>({x:16+i%4,z:15+Math.floor(i/4)})).filter(c=>c.x!==job.x||c.z!==job.z);
 for(let i=1;i<resources.length;i++)Object.assign(resources[i]!,cells[i-1]);zone.cells=resources.map(r=>r.z*w.width+r.x).sort((a,b)=>a-b);
 startHarvestBatch429(w,p,job);
 expect((job.harvestQueue429?.length??0)+1).toBe(12);expect(plantHarvestWorkCore(resources[0]!)*12).toBe(2400);checked(w);
 const separate=fixture(1,3),wallX=18;
 for(let z=0;z<separate.w.height;z++)separate.w.structures.push({id:separate.w.nextId++,kind:'wall',x:wallX,z,orientation:0,footprint:'standard',material:'wood'});
 separate.w.resources=[separate.resources[0]!,{...separate.resources[1]!,x:19}];separate.w.growingZones=[{...separate.zone,cells:separate.w.resources.map(r=>r.z*separate.w.width+r.x)}];
 startHarvestBatch429(separate.w,separate.p,separate.job);expect(separate.job.harvestQueue429).toBeUndefined();
 const stale=fixture(1,3);reserveHarvestQueue429(stale.w,stale.p,stale.job,stale.resources.slice(1).map(r=>r.id));stale.w.resources=stale.w.resources.filter(r=>r.id!==stale.resources[1]!.id);checked(stale.w);
 let visited=false;for(let i=0;i<200&&stale.w.resources.some(r=>r.id===stale.resources[2]!.id);i++){stepWorld(stale.w,1);if(stale.job.plantTarget?.resourceId===stale.resources[2]!.id)visited=true;}
 expect(visited).toBe(true);expect(stale.w.resources.some(r=>r.id===stale.resources[2]!.id)).toBe(false);checked(stale.w);
});

it('rejects future, malformed, hidden, duplicated and detached queues without loosening ownership',()=>{
 const {w,p,job,resources}=fixture();reserveHarvestQueue429(w,p,job,resources.slice(1).map(r=>r.id));checked(w);
 const old=asOldSchema(serializeWorld(w),428);expect(()=>deserializeWorld(old)).toThrow();
 for(const queue of [[],[resources[1]!.id,resources[1]!.id],[resources[0]!.id],[p.id],[w.nextId],Array(2)]){
  const copy=structuredClone(w);copy.jobs[0]!.harvestQueue429=queue;expect(validateWorld(copy)).not.toEqual([]);
 }
 let reads=0;const accessor={...job};Object.defineProperty(accessor,'harvestQueue429',{enumerable:true,get(){reads++;throw Error('must not read');}});expect(validPlantTargetShape(accessor,w.schemaVersion,w.nextId)).toBe(false);expect(reads).toBe(0);
 const hidden={...job};Object.defineProperty(hidden,'harvestQueue429',{enumerable:false,value:[resources[1]!.id]});expect(validPlantTargetShape(hidden,w.schemaVersion,w.nextId)).toBe(false);
 const detached=structuredClone(w);detached.jobs[0]!.status='pending';detached.jobs[0]!.reservedBy=null;detached.pawns[0]!.jobId=null;detached.pawns[0]!.state='idle';expect(validateWorld(detached)).not.toEqual([]);
 const plain=medicalCamp(),saved=serializeWorld(plain);expect(serializeWorld(deserializeWorld(asOldSchema(saved,428)))).toBe(asNumberOnly(saved,428));
 expect(jobDuration(w,job)).toBeGreaterThan(0);
});

it('keeps queue claims exact through closed journal removals and unknown-array fallback',()=>{
 const {w,p,job,resources}=fixture();reserveHarvestQueue429(w,p,job,resources.slice(1).map(r=>r.id));
 const owner={},cells=()=>{const out=new Set<number>();for(const j of w.jobs)addHarvestJobQueueCells429(w,j,out);return [...out];};
 captureResourceJournal(w.resources);setResourceJournalVerification(true);
 try{
  expect(withJournalTerrainReadScope(owner,()=>harvestQueueResources429(w,job))).toEqual(resources.slice(1));
  const before=w.resources,added:Resource={...resources[1]!,id:w.nextId++,x:25,z:25};w.resources=[resources[0]!,resources[2]!,added];
  withJournalTerrainReadScope(owner,()=>markResourceArrayChanged(w,before,[added],[resources[1]!]));
  expect(withJournalTerrainReadScope(owner,cells)).toEqual([resources[2]!.z*w.width+resources[2]!.x]);
  expect(withJournalTerrainReadScope(owner,()=>harvestQueueResources429(w,job))).toEqual([resources[2]!]);
  expect(withJournalTerrainReadScope(owner,cells)).toEqual(cells());checked(w);
  // An unrelated public array replacement has no certified membership edit.
  // Both readers must still observe the same surviving original identity.
  w.resources=w.resources.map(r=>({...r}));
  expect(withJournalTerrainReadScope(owner,cells)).toEqual(cells());
  expect(withJournalTerrainReadScope(owner,()=>harvestQueueResources429(w,job))).toEqual([w.resources[1]!]);checked(w);
 }finally{setResourceJournalVerification(false);}
});
