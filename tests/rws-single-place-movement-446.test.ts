import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {resumeImportedJobMovement446} from '../src/import/rimworld/import-job-movement-446.ts';
import {readImportedChargedEdge,readImportedMovement} from '../src/import/rimworld/import-movement.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {cookingSpot} from '../src/sim/cooking-bills.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import type {Cell,Structure} from '../src/sim/types.ts';

function context():ImportContext {
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp();
 w.jobs=[];w.structures=[];w.piles=[];w.packed=[];w.resources=[];delete w.wildlife;delete w.raids;delete w.arrivals;
 const p=w.pawns[0]!;delete p.background;delete p.traits;delete p.health;p.recreation.level=100;p.rest=90;p.hunger=90;p.priorities.research=1;
 const map={...save.maps[0]!,width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map(),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;
function pather(ctx:ImportContext,next:Cell,destination:string,mode:string){return `<pather><moving>True</moving><nextCell>${raw(ctx,next)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft><destination>${destination}</destination><peMode>${mode}</peMode></pather>`;}
const check=(ctx:ImportContext)=>{expect(validateWorld(ctx.w)).toEqual([]);expect(deserializeWorld(serializeWorld(ctx.w))).toEqual(ctx.w);};

it.each(['Research','LayDown','Play_Horseshoes'] as const)('retains the charged step of admitted %s toward its exact local place, with replayable continuation',def=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,s:Structure=fixtureBuilding(w,def==='Research'?'research-bench':def==='LayDown'?'bed':'horseshoes',19,16);if(def!=='Play_Horseshoes')s.material='wood';ctx.thingIds.set('Target1',s.id);ctx.thingIds.set('Human1',p.id);
 const target=def==='Research'?cookingSpot(s):def==='LayDown'?{x:s.x,z:s.z}:{x:s.x-5,z:s.z};
 if(def==='Research')w.research={project:'complex-clothing',points:0};if(def==='LayDown'){p.bedId=s.id;p.rest=20;}
 Object.assign(p,{x:target.x-3,z:target.z});const from={x:p.x,z:p.z},next={x:p.x+1,z:p.z},rng=w.rng;
 const job=`<def>${def}</def><targetA>Thing_Target1</targetA>${def==='Play_Horseshoes'?`<targetB>${raw(ctx,target)}</targetB>`:''}`;
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Human1</id><jobs><curJob>${job}</curJob><curDriver><curToilIndex>${def==='LayDown'?1:0}</curToilIndex></curDriver></jobs>${pather(ctx,next,def==='Research'?'Thing_Target1':raw(ctx,target),def==='Research'?'InteractionCell':'OnCell')}</thing>`)));
 importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.motion).toMatchObject({from,to:next,end:w.tick+.7,coreMove297:true});expect(p.path.at(-1)).toEqual(target);expect(w.rng).toBe(rng);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);check(ctx);
});

it('retains a deep-work edge only when the original interaction target and path end mode agree',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,target={x:19,z:18},id=w.nextId++;ctx.thingIds.set('Scanner1',id);
 p.deepWork={structureId:id,kind:'scan',spot:target};p.state='moving';Object.assign(p,{x:15,z:18});
 const before=structuredClone(p),next={x:16,z:18};
 expect(resumeImportedJobMovement446(ctx,p,parseXml(`<thing>${pather(ctx,next,'Thing_Scanner1','OnCell')}</thing>`))).toBeUndefined();expect(p).toEqual(before);
 expect(resumeImportedJobMovement446(ctx,p,parseXml(`<thing>${pather(ctx,next,raw(ctx,{x:20,z:18}),'InteractionCell')}</thing>`))).toBeUndefined();expect(p).toEqual(before);
 const rng=w.rng;expect(resumeImportedJobMovement446(ctx,p,parseXml(`<thing>${pather(ctx,next,'Thing_Scanner1','InteractionCell')}</thing>`))).toContain('coût restant');expect(p.motion).toMatchObject({from:{x:15,z:18},to:next,end:w.tick+.7});expect(p.path.at(-1)).toEqual(target);expect(w.rng).toBe(rng);
});

it.each(['pickup','deliver'] as const)('retains the charged ClosestTouch step of HaulToCell during %s',phase=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,from={x:11,z:15},next={x:12,z:15},source={x:18,z:15},destination={x:23,z:15};
 Object.assign(p,from);
 expect(applyCommand(w,{type:'stockpile',...destination,enabled:true,filters:{wood:true,food:false}}).ok).toBe(true);
 const pileId=w.nextId;
 addMaterial(w,'wood',12,phase==='pickup'?{type:'ground',...source}:{type:'pawn',pawnId:p.id},'wood');
 if(phase==='deliver')p.interruptedCargo=true;
 ctx.thingIds.set('Wood1',pileId);ctx.thingIds.set('Human1',p.id);
 const goal=phase==='pickup'?'Thing_Wood1':raw(ctx,destination);
 const movement=pather(ctx,next,goal,'ClosestTouch');
 const job=`<curJob><def>HaulToCell</def><targetA>Thing_Wood1</targetA><targetB>${raw(ctx,destination)}</targetB><count>12</count><haulMode>ToCellStorage</haulMode><playerForced>True</playerForced></curJob>`;
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Human1</id><jobs>${job}</jobs>${movement}</thing>`)));
 importActiveJobs(ctx);expect(p.haul).toMatchObject({phase,sourcePileId:pileId,quantity:12});
 expect(p.motion).toMatchObject({from,to:next,end:w.tick+.7,coreMove297:true});
 const final=p.path.at(-1)!,point=phase==='pickup'?source:destination;
 expect(Math.abs(final.x-point.x)+Math.abs(final.z-point.z)).toBe(1);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,4);stepWorld(copy,4);expect(copy).toEqual(w);
});

it('leaves a replacement haul destination without the original delivery edge',()=>{
 const ctx=context(),p=ctx.w.pawns[0]!,pileId=ctx.w.nextId;
 Object.assign(p,{x:11,z:15,state:'moving'});
 addMaterial(ctx.w,'wood',12,{type:'pawn',pawnId:p.id},'wood');
 p.haul={phase:'deliver',sourcePileId:pileId,carryPileId:pileId,quantity:12,destination:{type:'aside',x:25,z:15}};
 const core=pather(ctx,{x:12,z:15},raw(ctx,{x:23,z:15}),'ClosestTouch');
 const node=parseXml(`<thing><jobs><curJob><def>HaulToCell</def></curJob></jobs>${core}</thing>`),before=structuredClone(p);
 expect(resumeImportedJobMovement446(ctx,p,node)).toBeUndefined();expect(p).toEqual(before);
});

it('retains the bill worker’s final approach only when the ingredients are already placed',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,spot={x:22,z:16},next={x:16,z:16},stationId=w.nextId++;
 Object.assign(p,{x:15,z:16,state:'moving'});ctx.thingIds.set('Station1',stationId);
 const ingredient={pileId:w.nextId++,item:'rice' as const,quantity:10,stage:'held' as 'held'|'placed',cell:spot};
 p.cooking={stationId,billId:w.nextId++,spot,actionCell:spot,phase:'gather',ingredients:[ingredient],progress:0,productId:null,storageId:null};
 const node=parseXml(`<thing><jobs><curJob><def>DoBill</def></curJob><curDriver><curToilIndex>12</curToilIndex></curDriver></jobs>${pather(ctx,next,'Thing_Station1','InteractionCell')}</thing>`);
 expect(resumeImportedJobMovement446(ctx,p,node)).toBeUndefined();expect(p.motion).toBeUndefined();
 ingredient.stage='placed';
 expect(resumeImportedJobMovement446(ctx,p,node)).toContain('coût restant');
 expect(p.motion).toMatchObject({to:next,end:w.tick+.7});expect(p.path.at(-1)).toEqual(spot);
});

it('skips path work for a charged edge outside the human motor and runs the required fallback once',()=>{
 const ctx=context(),p=ctx.w.pawns[0]!,from={x:p.x,z:p.z},next={x:p.x+1,z:p.z};
 const raw=pather(ctx,next,'Thing_Target1','OnCell').replace('>20<','>1<').replace('>7<','>0.5<');
 const node=parseXml(`<thing>${raw}</thing>`),calls:Cell[]=[];
 const route=(cell:Cell)=>{calls.push(cell);return [next];};
 expect(readImportedChargedEdge(ctx,p,node,route,()=>true)).toBeUndefined();expect(calls).toEqual([]);
 expect(readImportedMovement(ctx,p,node,route,()=>true)).toMatchObject({...from,path:[next],moveCooldown:0});
 expect(calls).toEqual([from]);
});

it('restarts from the actual source when a slow door must still open on reload',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,from={x:p.x,z:p.z},next={x:p.x+1,z:p.z},target={x:p.x+2,z:p.z};
 const door:Structure=fixtureBuilding(w,'door',next.x,next.z);door.door=newDoorState(w.tick);
 const node=parseXml(`<thing>${pather(ctx,next,raw(ctx,target),'OnCell')}</thing>`),origins:Cell[]=[];
 const route=(origin:Cell)=>{origins.push(origin);return origin.x===from.x?[next,target]:[target];};
 expect(readImportedMovement(ctx,p,node,route,()=>true)).toMatchObject({...from,path:[next,target],moveCooldown:0});
 expect(origins).toEqual([from]);
 Object.assign(door.door,{open:true,from:1});origins.length=0;
 expect(readImportedMovement(ctx,p,node,route,()=>true)).toMatchObject({...next,path:[target],moveCooldown:.7,motion:{from,to:next}});
 expect(origins).toEqual([next]);
});
