import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {bindImportedService439} from '../src/import/rimworld/import-service-jobs-439.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {medicalCamp} from './scenarios/health.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {serviceInteraction439} from '../src/sim/service-order-geometry-439.ts';
import {releaseIdleWander300} from '../src/sim/idle-wander-300.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {newCryptosleepHolder271,type PlayerCasket271} from '../src/sim/cryptosleep-state-271.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Structure} from '../src/sim/types.ts';

function context(count=1):ImportContext {
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp(count);
 w.piles=[];w.jobs=[];w.packed=[];delete w.arrivals;delete w.raids;delete w.wildlife;
 for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;p.priorities.basic=1;p.priorities.build=1;}
 const map={...save.maps[0]!,node:parseXml('<li/>'),width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map(),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
function source(ctx:ImportContext,def:string,driver:string){
 const p=ctx.w.pawns[0]!;ctx.thingIds.set('Human1',p.id);
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Human1</id><jobs><curJob><def>${def}</def><targetA>Thing_Target1</targetA></curJob><curDriver Class="JobDriver_${def}">${driver}</curDriver></jobs></thing>`)));
}
function stove(ctx:ImportContext){
 const w=ctx.w,p=w.pawns[0]!,s:Structure={id:w.nextId++,kind:'fueled-stove',material:'steel',x:19,z:16,orientation:0,footprint:'standard',fuel:{...newBuildingFuel('fueled-stove'),ticks:1500},bills:[]};
 w.structures.push(s);ctx.thingIds.set('Target1',s.id);w.service439=[{kind:'eject-fuel',targetId:s.id}];Object.assign(p,serviceInteraction439(w,s));return s;
}
const check=(ctx:ImportContext)=>{expect(validateWorld(ctx.w)).toEqual([]);expect(deserializeWorld(serializeWorld(ctx.w))).toEqual(ctx.w);};

it('resumes the exact EjectFuel actor with115 earned Core ticks and completes only after real work',()=>{
 const ctx=context(),w=ctx.w,s=stove(ctx),p=w.pawns[0]!;
 source(ctx,'EjectFuel','<curToilIndex>2</curToilIndex><ticksLeftThisToil>5</ticksLeftThisToil>');const next=w.nextId;
 importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.serviceTask439).toMatchObject({kind:'eject-fuel',targetId:s.id,phase:'work',progressCore:115,lastWorkedAt:w.tick});
 expect(w.nextId).toBe(next);expect(s.fuel!.ticks).toBe(1500);expect(w.piles).toEqual([]);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);
 expect(s.fuel!.ticks).toBe(0);expect(w.piles).toMatchObject([{item:'wood',quantity:2,forbidden:true}]);expect(p.serviceTask439).toBeUndefined();check(ctx);
});

it('resumes Open wait without releasing, replacing or allocating the held original during import',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,s:Structure={id:w.nextId++,kind:'ancient-cryptosleep-casket',x:20,z:16,orientation:0,footprint:'standard',factionId:null,casket:{revision:1,heldAt:w.tick,groupId:-1,contentsKnown:true,humans:[],animals:[],items:[]}};
 const gold={id:w.nextId++,kind:'gold' as const,item:'gold' as const,quantity:10,owner:{type:'ancient-casket' as const,casketId:s.id}};s.casket!.items.push(gold);w.structures.push(s);
 ctx.thingIds.set('Target1',s.id);w.service439=[{kind:'open',targetId:s.id}];Object.assign(p,serviceInteraction439(w,s));
 source(ctx,'Open','<curToilIndex>2</curToilIndex><ticksLeftThisToil>5</ticksLeftThisToil>');const next=w.nextId;
 importActiveJobs(ctx);expect(p.serviceTask439?.progressCore).toBe(295);expect(w.nextId).toBe(next);expect(s.casket!.items).toContain(gold);expect(w.piles).not.toContain(gold);check(ctx);
 stepWorld(w);expect(w.piles).toContain(gold);expect(gold.owner.type).toBe('ground');expect(w.service439).toBeUndefined();check(ctx);
});

it('resumes FillIn from serialized workLeft and totalNeededWork on the same retained crater',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,s:Structure={id:w.nextId++,kind:'crater-small',x:19,z:16,orientation:0,footprint:'standard'};w.structures.push(s);
 ctx.thingIds.set('Target1',s.id);w.service439=[{kind:'fill-in',targetId:s.id}];Object.assign(p,{x:18,z:16});
 source(ctx,'FillIn','<curToilIndex>1</curToilIndex><workLeft>0.25</workLeft><totalNeededWork>1250</totalNeededWork>');const next=w.nextId;
 importActiveJobs(ctx);expect(p.serviceTask439).toMatchObject({kind:'fill-in',targetId:s.id,phase:'work',progressCore:1249.75});expect(w.structures).toContain(s);expect(w.filth?.items.some(f=>f.kind==='loose-ground')).not.toBe(true);expect(w.nextId).toBe(next);check(ctx);
 stepWorld(w);expect(w.structures).not.toContain(s);expect(w.filth?.items.some(f=>f.kind==='loose-ground')).toBe(true);expect(w.service439).toBeUndefined();check(ctx);
});

it('retains the native cryptosleep opening guard and classifies a finer source clock as a model limit',()=>{
 const ctx=context(2),w=ctx.w,held=w.pawns[0]!,opener=w.pawns[1]!;
 const c:PlayerCasket271={id:w.nextId++,kind:'cryptosleep-casket',x:20,z:16,orientation:0,footprint:'standard',material:'steel',cryptosleep:newCryptosleepHolder271(w.tick)};w.structures.push(c);
 expect(applyCommand(w,{type:'order-enter-cryptosleep',pawnId:held.id,casketId:c.id}).ok).toBe(true);
 for(let n=0;n<350&&c.cryptosleep.human!==held;n++)stepWorld(w);expect(c.cryptosleep.human).toBe(held);
 // The waiting opener may have acquired a real local wander task while the
 // other pawn entered. Retire that fixture activity before placing the actor
 // at its saved Core service contact; no live wander owner may be teleported.
 releaseIdleWander300(opener);ctx.thingIds.set('Target1',c.id);w.service439=[{kind:'open',targetId:c.id}];Object.assign(opener,serviceInteraction439(w,c));opener.path=[];opener.moveCooldown=0;opener.state='idle';delete opener.motion;
 const job=parseXml('<curJob><def>Open</def><targetA>Thing_Target1</targetA></curJob>'),before=serializeWorld(w);
 expect(bindImportedService439(ctx,opener,job,parseXml('<curDriver><curToilIndex>2</curToilIndex><ticksLeftThisToil>5</ticksLeftThisToil></curDriver>'),'Open')).toMatchObject({ok:false,origin:'model'});expect(serializeWorld(w)).toBe(before);
 source(ctx,'Open','<curToilIndex>2</curToilIndex><ticksLeftThisToil>20</ticksLeftThisToil>');importActiveJobs(ctx);
 expect(opener.serviceTask439?.phase).toBe('delegated');expect(opener.cryptosleepTask).toMatchObject({action:'open',phase:'opening',progressCore:280});expect(c.cryptosleep.human).toBe(held);check(ctx);
 stepWorld(w);expect(c.cryptosleep.human).toBe(held);stepWorld(w);expect(w.pawns.find(p=>p.id===held.id)).toBe(held);expect(c.cryptosleep.human).toBeNull();check(ctx);
});

it.each([
 '<curToilIndex>1</curToilIndex>',
 '<curToilIndex>3</curToilIndex>',
 '<curToilIndex>2</curToilIndex><ticksLeftThisToil>5</ticksLeftThisToil><wantBeginNextToil>True</wantBeginNextToil>',
 '<curToilIndex>2</curToilIndex><ticksLeftThisToil>0</ticksLeftThisToil>',
 '<curToilIndex>2</curToilIndex><ticksLeftThisToil>121</ticksLeftThisToil>',
])('rejects unearned or ambiguous saved service stages without changing state: %s',driver=>{
 const ctx=context(),w=ctx.w;stove(ctx);const before=serializeWorld(w);
 const result=bindImportedService439(ctx,w.pawns[0]!,parseXml('<curJob><def>EjectFuel</def><targetA>Thing_Target1</targetA></curJob>'),parseXml('<curDriver>'+driver+'</curDriver>'),'EjectFuel');
 expect(result.ok).toBe(false);expect(serializeWorld(w)).toBe(before);
});

it('rejects missing designation and lost physical contact instead of designating or teleporting on import',()=>{
 const ctx=context(),w=ctx.w,s=stove(ctx),p=w.pawns[0]!,job=parseXml('<curJob><def>EjectFuel</def><targetA>Thing_Target1</targetA></curJob>'),driver=parseXml('<curDriver><curToilIndex>2</curToilIndex><ticksLeftThisToil>5</ticksLeftThisToil></curDriver>');
 delete w.service439;let before=serializeWorld(w);expect(bindImportedService439(ctx,p,job,driver,'EjectFuel').ok).toBe(false);expect(serializeWorld(w)).toBe(before);
 w.service439=[{kind:'eject-fuel',targetId:s.id}];p.x--;before=serializeWorld(w);expect(bindImportedService439(ctx,p,job,driver,'EjectFuel').ok).toBe(false);expect(serializeWorld(w)).toBe(before);
});
