import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixturePower} from './scenarios/power.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {serviceInteraction439} from '../src/sim/service-order-geometry-439.ts';
import {bedSlotClaimed} from '../src/sim/bed-slots.ts';
import {lyingPatient,bedInteractionCells336} from '../src/sim/care-access.ts';
import {currentMedicalBed} from '../src/sim/hospital-medical-stats.ts';
import {canWatchTelevisionFromBed414} from '../src/sim/medical-television-414.ts';
import {processRecreation} from '../src/sim/recreation.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {stepWorld} from '../src/sim/engine.ts';
import type {Cell,Pawn,Structure} from '../src/sim/types.ts';
import type {NeedContext} from '../src/sim/needs.ts';

function context(count=1):ImportContext {
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp(count);
 w.structures=[];w.jobs=[];w.piles=[];w.packed=[];w.resources=[];delete w.wildlife;delete w.raids;delete w.arrivals;
 for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;p.recreation.level=10;p.priorities.basic=1;p.priorities.build=1;p.rest=90;p.hunger=90;}
 const map={...save.maps[0]!,width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map(),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;
function source(ctx:ImportContext,p:Pawn,job:string,toil:number,left?:number,pather='') {
 const id=`Human${p.id}`;ctx.thingIds.set(id,p.id);ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>${id}</id><jobs><curJob>${job}</curJob><curDriver><curToilIndex>${toil}</curToilIndex>${left!==undefined?`<ticksLeftThisToil>${left}</ticksLeftThisToil>`:''}</curDriver></jobs><pather>${pather}</pather></thing>`)));
}
function check(ctx:ImportContext){const raw=serializeWorld(ctx.w);expect(validateWorld(ctx.w)).toEqual([]);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);}

it.each(['EjectFuel','Open','FillIn'] as const)('resumes %s travel, the charged next edge and no earned work, with deterministic continuation',def=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,s:Structure=def==='FillIn'?{id:w.nextId++,kind:'crater-small',x:19,z:16,orientation:0,footprint:'standard'}:
  def==='Open'?{id:w.nextId++,kind:'ancient-cryptosleep-casket',x:19,z:16,orientation:0,footprint:'standard',factionId:null,casket:{revision:1,heldAt:w.tick,groupId:-1,contentsKnown:true,humans:[],animals:[],items:[]}}:
  {id:w.nextId++,kind:'fueled-stove',x:19,z:16,orientation:0,footprint:'standard',material:'steel',fuel:{...newBuildingFuel('fueled-stove'),ticks:1500},bills:[]};
 if(s.casket){const gold={id:w.nextId++,kind:'gold' as const,item:'gold' as const,quantity:10,owner:{type:'ancient-casket' as const,casketId:s.id}};s.casket.items.push(gold);}
 w.structures.push(s);ctx.thingIds.set('Target1',s.id);w.service439=[{kind:def==='FillIn'?'fill-in':def==='Open'?'open':'eject-fuel',targetId:s.id}];
 const spot=def==='FillIn'?{x:18,z:16}:serviceInteraction439(w,s),from={x:spot.x-3,z:spot.z},next={x:from.x+1,z:from.z};Object.assign(p,from);const before=w.nextId,rng=w.rng;
 source(ctx,p,`<def>${def}</def><targetA>Thing_Target1</targetA>`,def==='FillIn'?0:1,undefined,`<moving>True</moving><nextCell>${raw(ctx,next)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft><destination>Thing_Target1</destination>`);
 importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.serviceTask439).toMatchObject({kind:w.service439![0]!.kind,targetId:s.id,phase:'approach',progressCore:0});
 expect(p.motion).toMatchObject({from,to:next,start:w.tick-1.3,end:w.tick+.7,coreMove297:true});expect(p.moveCooldown).toBe(.7);expect(p).toMatchObject(next);expect(w.nextId).toBe(before);expect(w.rng).toBe(rng);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,8);stepWorld(copy,8);expect(copy).toEqual(w);check(ctx);
});

function television(ctx:ImportContext,medical=true){
 const w=ctx.w,p=w.pawns[0]!,tv:Structure={id:w.nextId++,kind:'tube-television',x:12,z:12,orientation:0,footprint:'standard',material:'steel',power:newPowerState('tube-television')},
  bed:Structure={id:w.nextId++,kind:medical?'hospital-bed':'bed',x:12,z:15,orientation:2,footprint:'standard',material:'steel',quality:'normal',...medical?{medical:true}:{}};
 w.structures.push(tv,bed);ctx.thingIds.set('TV1',tv.id);ctx.thingIds.set('Bed1',bed.id);Object.assign(p,{x:bed.x,z:bed.z});if(!medical)p.bedId=bed.id;
 const generator=fixturePower(w,'wood-generator',8,12);reconcilePower(w);expect(tv.power!.parentId).toBe(generator.id);
 generator.power!.on=true;tv.power!.on=true;
 return {w,p,tv,bed};
}
it('resumes the separate in-bed WatchBuilding wait, retains care and the exact slot, and roundtrips snapshots',()=>{
 const ctx=context(2),{w,p,tv,bed}=television(ctx),rng=w.rng,level=p.recreation.level;
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,1))).status).toBe('applied');
 source(ctx,p,`<def>WatchTelevision</def><targetA>Thing_TV1</targetA><targetB>${raw(ctx,p)}</targetB><targetC>Thing_Bed1</targetC>`,2,35);importActiveJobs(ctx);
 expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.recreation.task).toMatchObject({activity:'watch-television',buildingId:tv.id,televisionBedId446:bed.id,target:{x:bed.x,z:bed.z},phase:'active',elapsed:396});
 expect(p.need).toBeNull();expect(w.rng).toBe(rng);expect(p.recreation.level).toBe(level);expect(lyingPatient(p)).toBe(true);expect(currentMedicalBed(w,p)).toBe(bed);expect(bedInteractionCells336(w,p)?.length).toBeGreaterThan(0);expect(bedSlotClaimed(w,bed,0,w.pawns[1]!.id)).toBe(true);check(ctx);
 const adopted=decoder.adopt(structuredClone(encoder.encode(w,0,1)));expect(adopted.status).toBe('applied');if(adopted.status==='applied')expect(adopted.world.pawns[0]!.recreation.task).toEqual(p.recreation.task);
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),445))).toThrow();
 const driverContext:NeedContext={search(){return null;},move(){throw Error('Settled viewer moved');},release(){p.recreation.task=null;p.state='idle';return true;},event(){}};
 expect(processRecreation(w,p,driverContext)).toBe(true);expect(p.recreation.level).toBeGreaterThan(level);expect(p.recreation.task?.elapsed).toBe(397);expect(p.need).toBeNull();check(ctx);
});

it('requires the viewing rectangle and the bed facing in every cardinal orientation',()=>{
 for(const o of [0,1,2,3] as const){
  const ctx=context(),{w,tv,bed,p}=television(ctx),[dx,dz]=[[0,1],[1,0],[0,-1],[-1,0]][o]!;
  tv.orientation=o;bed.x=tv.x+3*dx!;bed.z=tv.z+3*dz!;bed.orientation=((o+2)%4) as typeof o;Object.assign(p,{x:bed.x,z:bed.z});
  expect(canWatchTelevisionFromBed414(w,p,bed,tv)).toBe(true);
  bed.orientation=o;expect(canWatchTelevisionFromBed414(w,p,bed,tv)).toBe(false);
  bed.orientation=((o+2)%4) as typeof o;Object.assign(p,{x:tv.x+8*dx!,z:tv.z+8*dz!});expect(canWatchTelevisionFromBed414(w,p,bed,tv)).toBe(false);
 }
});

it('recognizes the original chair in targetC without confusing it with the bed variant',()=>{
 const ctx=context(),{w,p,bed}=television(ctx);w.structures=w.structures.filter(s=>s!==bed);const chair:Structure={id:w.nextId++,kind:'dining-chair',x:p.x,z:p.z,orientation:2,footprint:'standard',material:'wood',quality:'normal'};w.structures.push(chair);ctx.thingIds.set('Chair1',chair.id);p.schedule.fill('recreation');
 source(ctx,p,`<def>WatchTelevision</def><targetA>Thing_TV1</targetA><targetB>${raw(ctx,p)}</targetB><targetC>Thing_Chair1</targetC>`,1,1000);importActiveJobs(ctx);
 expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.recreation.task).toMatchObject({activity:'watch-television',seatId:chair.id,elapsed:300});expect(p.recreation.task&&'televisionBedId446'in p.recreation.task).toBe(false);check(ctx);
});

it('does not grant television joy before a retained final travel edge has finished',()=>{
 const ctx=context(),{w,p,bed}=television(ctx),target={x:p.x,z:p.z};Object.assign(p,{x:target.x-1,z:target.z});
 source(ctx,p,`<def>WatchTelevision</def><targetA>Thing_TV1</targetA><targetB>${raw(ctx,target)}</targetB><targetC>Thing_Bed1</targetC>`,1,undefined,`<moving>True</moving><nextCell>${raw(ctx,target)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft>`);
 importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.recreation.task).toMatchObject({televisionBedId446:bed.id,phase:'travel',elapsed:0});check(ctx);
 const level=p.recreation.level;let moved=0;const driverContext:NeedContext={search(){return null;},move(){moved++;},release(){throw Error('Valid transit released');},event(){}};
 expect(processRecreation(w,p,driverContext)).toBe(true);expect(moved).toBe(1);expect(p.recreation.level).toBe(level);expect(p.recreation.task?.phase).toBe('travel');
});

it('keeps an incompatible source step as a declared route adaptation without moving the actor or earning work',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,s:Structure={id:w.nextId++,kind:'fueled-stove',x:19,z:16,orientation:0,footprint:'standard',material:'steel',fuel:{...newBuildingFuel('fueled-stove'),ticks:1500},bills:[]};w.structures.push(s);ctx.thingIds.set('Target1',s.id);w.service439=[{kind:'eject-fuel',targetId:s.id}];
 const spot=serviceInteraction439(w,s);Object.assign(p,{x:spot.x-3,z:spot.z});const from={x:p.x,z:p.z};
 source(ctx,p,'<def>EjectFuel</def><targetA>Thing_Target1</targetA>',1,undefined,`<moving>True</moving><nextCell>${raw(ctx,{x:p.x+1,z:p.z})}</nextCell><nextCellCostInitial>1</nextCellCostInitial><nextCellCostLeft>0.5</nextCellCostLeft>`);
 importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p).toMatchObject(from);expect(p.motion).toBeUndefined();expect(p.serviceTask439?.progressCore).toBe(0);expect(p.path.at(-1)).toEqual(spot);expect(s.fuel!.ticks).toBe(1500);check(ctx);
});

it('rejects a second viewer claiming the same medical slot and retains the first task without alteration',()=>{
 const ctx=context(2),{w,p,bed}=television(ctx),other=w.pawns[1]!;
 const job=`<def>WatchTelevision</def><targetA>Thing_TV1</targetA><targetB>${raw(ctx,p)}</targetB><targetC>Thing_Bed1</targetC>`;
 source(ctx,p,job,2,1000);importActiveJobs(ctx);expect(p.recreation.task).not.toBeNull();
 ctx.map.things.splice(0);const first=structuredClone(p.recreation.task),rng=w.rng;source(ctx,other,job,1);importActiveJobs(ctx);
 expect(other.recreation.task).toBeNull();expect(p.recreation.task).toEqual(first);expect(w.rng).toBe(rng);check(ctx);
});

it('switches the real in-bed viewer to sleep when the Core awake condition fails, without further joy',()=>{
 const ctx=context(),{w,p,bed}=television(ctx,false);
 source(ctx,p,`<def>WatchTelevision</def><targetA>Thing_TV1</targetA><targetB>${raw(ctx,p)}</targetB><targetC>Thing_Bed1</targetC>`,2,1000);importActiveJobs(ctx);p.rest=70;
 const joy=p.recreation.level;const driverContext:NeedContext={search(){return null;},move(){throw Error('Viewer moved');},release(){p.recreation.task=null;p.state='idle';return true;},event(){}};
 expect(processRecreation(w,p,driverContext)).toBe(true);expect(p.recreation.level).toBe(joy);expect(p.need).toMatchObject({kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z}});expect(p.state).toBe('sleeping');check(ctx);
});
