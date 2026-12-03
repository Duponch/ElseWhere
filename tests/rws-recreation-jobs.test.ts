import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {bindImportedRecreation452} from '../src/import/rimworld/import-recreation-jobs-452.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,num,parseXml} from '../src/import/rimworld/xml.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {joyTableRing354,joyTableCardinal354} from '../src/sim/joy-tables-354.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {processRecreation} from '../src/sim/recreation.ts';
import {reservedServiceCells} from '../src/sim/service-reservations.ts';
import {validateRecreation} from '../src/sim/recreation-save.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import type {Cell,Pawn} from '../src/sim/types.ts';

function context(count=1):ImportContext {
 const original=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp(count);
 w.structures=[];w.jobs=[];w.piles=[];w.packed=[];w.resources=[];delete w.wildlife;delete w.raids;delete w.arrivals;
 for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;p.recreation.level=10;p.schedule.fill('recreation');p.hunger=90;p.rest=90;}
 const save={...original,ticksGame:w.tick*10},map={...save.maps[0]!,width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map(),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;
function setup(def:'SocialRelax'|'Play_Billiards'|'Play_Poker',count=1){
 const ctx=context(count),w=ctx.w,p=w.pawns[0]!,s=fixtureBuilding(w,def==='SocialRelax'?'table':def==='Play_Billiards'?'billiards-table':'poker-table',15,14);
 Object.assign(s,{material:'wood',quality:'normal'});
 const target=def==='Play_Billiards'?joyTableRing354(footprintCells(s))[0]!:def==='Play_Poker'?joyTableCardinal354(footprintCells(s))[0]!:{x:s.x-1,z:s.z};
 const seat=def==='Play_Billiards'?undefined:fixtureBuilding(w,'dining-chair',target.x,target.z);
 ctx.thingIds.set('Table1',s.id);if(seat)ctx.thingIds.set('Chair1',seat.id);Object.assign(p,target);
 return {ctx,w,p,s,target,seat,def};
}
function source(f:ReturnType<typeof setup>,toil:number,left?:number,extra='',pather='',p:Pawn=f.p){
 const {ctx,def,target}=f,node=parseXml(`<thing Class="Pawn"><def>Human</def><id>Human${p.id}</id><jobs><curJob><def>${def}</def><targetA>Thing_Table1</targetA><targetB>${raw(ctx,target)}</targetB>${extra}</curJob><curDriver Class="JobDriver_${def==='Play_Billiards'?'PlayBilliards':def==='Play_Poker'?'PlayPoker':'SocialRelax'}"><curToilIndex>${toil}</curToilIndex>${left!==undefined?`<ticksLeftThisToil>${left}</ticksLeftThisToil>`:''}<startTick>${ctx.save.ticksGame-1200}</startTick></curDriver></jobs><pather>${pather}</pather></thing>`);
 const job=at(node,'jobs/curJob')!,driver=at(node,'jobs/curDriver');ctx.thingIds.set(`Human${p.id}`,p.id);ctx.map.things.push(readThing(node));
 return {ctx,p,node,job,driver,def,forced:false,toil:num(driver,'curToilIndex')};
}
function check(ctx:ImportContext){expect(validateRecreation(ctx.w,ctx.w.schemaVersion)).toEqual([]);expect(validateWorld(ctx.w)).toEqual([]);const saved=serializeWorld(ctx.w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);}

it.each(['SocialRelax','Play_Billiards','Play_Poker'] as const)('dispatches %s to the native task without earning joy, XP or allocating identities',def=>{
 const f=setup(def),{ctx,w,p,target,s,seat}=f,before={rng:w.rng,next:w.nextId,joy:p.recreation.level,skills:structuredClone(p.skills)};
 source(f,def==='Play_Billiards'?3:1,def==='Play_Billiards'?350:1755);importActiveJobs(ctx);
 expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.recreation.task).toMatchObject({activity:def==='SocialRelax'?'social-relax':def==='Play_Billiards'?'billiards':'poker',target,buildingId:s.id,phase:'active',elapsed:def==='Play_Billiards'?120:224,...seat?{seatId:seat.id}:{}});
 expect(w.rng).toBe(before.rng);expect(w.nextId).toBe(before.next);expect(p.recreation.level).toBe(before.joy);expect(p.skills).toEqual(before.skills);expect(reservedServiceCells(w).has(ctx.index(target))).toBe(true);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);check(ctx);
});

it('preserves the billiards game clock separately from the current shot and grants no joy during the next travel',()=>{
 const f=setup('Play_Billiards'),{ctx,w,p}=f,j=source(f,3,350);expect(bindImportedRecreation452(j).ok).toBe(true);
 expect(p.recreation.task).toMatchObject({shot354:25,since354:w.tick-120,elapsed:120});
 const current=w.tick,level=p.recreation.level;
 const driverContext:NeedContext={search(){return null;},move(){throw Error('Settled billiard player moved');},release(){p.recreation.task=null;p.state='idle';return true;},event(){}};
 expect(processRecreation(w,p,driverContext)).toBe(true);expect(p.recreation.level).toBeGreaterThan(level);expect(p.recreation.task).toMatchObject({shot354:26,since354:current-120});check(ctx);
 const other=setup('Play_Billiards'),next={x:other.target.x+1,z:other.target.z};Object.assign(other.p,{x:other.target.x+2,z:other.target.z});
 expect(bindImportedRecreation452(source(other,2,undefined,'',`<moving>True</moving><destination>${raw(other.ctx,other.target)}</destination><peMode>OnCell</peMode><nextCell>${raw(other.ctx,next)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft>`)).ok).toBe(true);
 expect(other.p.recreation.task).toMatchObject({phase:'travel',shot354:0,since354:other.w.tick-120,elapsed:120});expect(other.p.motion).toMatchObject({to:next,coreMove297:true});
 const joy=other.p.recreation.level;let moved=0;expect(processRecreation(other.w,other.p,{...driverContext,move(){moved++;}})).toBe(true);expect(moved).toBe(1);expect(other.p.recreation.level).toBe(joy);expect(other.p.recreation.task?.target).toEqual(other.target);check(other.ctx);
});

it.each(['SocialRelax','Play_Poker'] as const)('rebuilds %s travel to its same real chair and retains a charged Core edge',def=>{
 const f=setup(def),{ctx,p,target}=f,from={x:target.x-2,z:target.z},next={x:target.x-1,z:target.z};Object.assign(p,from);
 const j=source(f,0,undefined,'',`<moving>True</moving><destination>${raw(ctx,target)}</destination><peMode>OnCell</peMode><nextCell>${raw(ctx,next)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft>`);
 expect(bindImportedRecreation452(j).ok).toBe(true);expect(p.recreation.task).toMatchObject({phase:'travel',elapsed:0,target,seatId:f.seat!.id});expect(p.motion).toMatchObject({from,to:next,end:ctx.w.tick+.7,coreMove297:true});check(ctx);
});

it.each(['SocialRelax','Play_Billiards','Play_Poker'] as const)('waits for the final charged %s edge before real contact grants joy',def=>{
 const f=setup(def),{ctx,w,p,target}=f;Object.assign(p,{x:target.x-1,z:target.z});
 const j=source(f,def==='Play_Billiards'?2:0,undefined,'',`<moving>True</moving><destination>${raw(ctx,target)}</destination><peMode>OnCell</peMode><nextCell>${raw(ctx,target)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft>`);
 expect(bindImportedRecreation452(j).ok).toBe(true);expect(p).toMatchObject(target);expect(p.moveCooldown).toBe(.7);
 const joy=p.recreation.level;let moved=0;expect(processRecreation(w,p,{search(){return null;},move(){moved++;},release(){throw Error('Valid transit released');},event(){}})).toBe(true);
 expect(moved).toBe(1);expect(p.recreation.level).toBe(joy);expect(p.recreation.task?.phase).toBe('travel');check(ctx);
});

it.each(['SocialRelax','Play_Billiards','Play_Poker'] as const)('rejects a second %s owner of the same actual place without changing either actor',def=>{
 const f=setup(def,2),j=source(f,def==='Play_Billiards'?3:1,350);expect(bindImportedRecreation452(j).ok).toBe(true);
 const second=f.w.pawns[1]!,before=structuredClone(f.w);expect(bindImportedRecreation452(source(f,def==='Play_Billiards'?2:0,undefined,'','',second))).toMatchObject({ok:false,origin:'model'});expect(f.w).toEqual(before);check(f.ctx);
});

it('does not silently drop a nursed drink, gathering completion, invalid wait contact, pending transition or instantaneous billiards toil',()=>{
 for(const [def,toil,extra,left,field] of [
  ['SocialRelax',3,'<targetC>Thing_Beer1</targetC>',1000,''],
  ['Play_Poker',1,'<doUntilGatheringEnded>True</doUntilGatheringEnded>',1000,''],
  ['Play_Billiards',0,'',undefined,''],
  ['SocialRelax',1,'',1000,'<wantBeginNextToil>True</wantBeginNextToil>'],
  ['Play_Billiards',3,'',601,''],
 ] as const){
  const f=setup(def),j=source(f,toil,left,extra);if(field)j.driver!.children.push(...parseXml(`<driver>${field}</driver>`).children);
  const before=structuredClone(f.w);expect(bindImportedRecreation452(j).ok).toBe(false);expect(f.w).toEqual(before);
 }
 const f=setup('Play_Poker'),j=source(f,1,1000);f.p.x--;expect(bindImportedRecreation452(j)).toMatchObject({ok:false,origin:'source'});expect(f.p.recreation.task).toBeNull();
});

it('checks shared billiards participant limits and rolls back an overbooked real table',()=>{
 const f=setup('Play_Billiards',3),{ctx,w,s}=f,ring=joyTableRing354(footprintCells(s));
 for(let i=0;i<2;i++){const p=w.pawns[i]!;Object.assign(p,ring[i]);const j=source({...f,target:ring[i]!},3,350,'','',p);expect(bindImportedRecreation452(j).ok).toBe(true);}
 const third=w.pawns[2]!,target=ring[2]!,before=structuredClone(w);Object.assign(third,target);const state=structuredClone(third),j=source({...f,target},3,350,'','',third);
 expect(bindImportedRecreation452(j)).toMatchObject({ok:false,origin:'model'});expect(third).toEqual(state);expect(w.pawns.slice(0,2)).toEqual(before.pawns.slice(0,2));check(ctx);
});
