import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {bindImportedConstruction452,type ImportedConstructionJob452} from '../src/import/rimworld/import-construction-jobs-452.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,num,parseXml} from '../src/import/rimworld/xml.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validateBarriers} from '../src/sim/barrier-save.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {constructionRecipe} from '../src/sim/construction-materials.ts';
import {advanceMining} from '../src/sim/mining.ts';
import {advanceRepair} from '../src/sim/repairs.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import type {Cell,Job,Structure} from '../src/sim/types.ts';

function context(count=1):ImportContext {
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp(count);
 w.piles=[];w.jobs=[];w.packed=[];delete w.arrivals;delete w.raids;delete w.wildlife;
 for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;delete p.idleWander300;delete p.motion;p.path=[];p.moveCooldown=0;p.priorities.mine=1;p.priorities.build=1;p.skills.construction.level=0;}
 const map={...save.maps[0]!,node:parseXml('<li/>'),width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map(),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;
function source(ctx:ImportContext,def:string,toil:number,extra='',pather='',forced=false):ImportedConstructionJob452 {
 const node=parseXml(`<thing><jobs><curJob><def>${def}</def><targetA>Thing_Target1</targetA>${forced?'<playerForced>True</playerForced>':''}</curJob><curDriver Class="JobDriver_${def}"><curToilIndex>${toil}</curToilIndex>${extra}</curDriver></jobs><pather>${pather}</pather></thing>`),driver=at(node,'jobs/curDriver');
 return {ctx,p:ctx.w.pawns[0]!,node,job:at(node,'jobs/curJob')!,driver,def,toil:num(driver,'curToilIndex'),forced};
}
function mine(ctx:ImportContext):Job {
 const w=ctx.w,cell={x:19,z:16},id=w.nextId++;
 w.tiles[ctx.index(cell)]={terrain:'rock',collapsedRock:{id,terrain:'grass'},miningDamage:80};ctx.thingIds.set('Target1',id);
 const job:Job={id:w.nextId++,kind:'mine',...cell,orientation:0,footprint:'standard',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}};w.jobs.push(job);
 Object.assign(w.pawns[0]!,{x:18,z:15});return job;
}
function frame(ctx:ImportContext,done=31.7):Job {
 const w=ctx.w;
 expect(applyCommand(w,{type:'designate',kind:'wall',material:'wood',x:19,z:16,orientation:0}).ok).toBe(true);
 const j=w.jobs.at(-1)!;j.construction='frame';addMaterial(w,'wood',constructionRecipe(j).ingredients[0]!.quantity,{type:'job',jobId:j.id},'wood');refreshStock(w);
 ctx.thingIds.set('Target1',j.id);ctx.map.things.push(readThing(parseXml(`<thing Class="Frame"><def>Frame_Wall</def><id>Target1</id><pos>${raw(ctx,j)}</pos><workDone>${done}</workDone></thing>`)));
 Object.assign(w.pawns[0]!,{x:18,z:16});return j;
}
function building(ctx:ImportContext):Structure {
 const w=ctx.w,s:Structure=fixtureBuilding(w,'wall',19,16);s.damage=10;w.home=[ctx.index(s)];ctx.thingIds.set('Target1',s.id);Object.assign(w.pawns[0]!,{x:18,z:16});return s;
}
function check(ctx:ImportContext){expect(validateWorld(ctx.w)).toEqual([]);const text=serializeWorld(ctx.w);expect(serializeWorld(deserializeWorld(text))).toBe(text);}

it('retains the real Mine target, reservation, diagonal contact and remaining pick without mining during import',()=>{
 const ctx=context(),w=ctx.w,j=mine(ctx),p=w.pawns[0]!,before={next:w.nextId,rng:w.rng,tile:structuredClone(w.tiles[ctx.index(j)]),xp:p.skills.mining?.xp};
 expect(bindImportedConstruction452(source(ctx,'Mine',1,'<ticksToPickHit>37</ticksToPickHit>')).ok).toBe(true);
 expect(j).toMatchObject({status:'active',reservedBy:p.id,pickTicks:37,progress:0});expect(p).toMatchObject({jobId:j.id,state:'working'});
 expect({next:w.nextId,rng:w.rng,tile:w.tiles[ctx.index(j)],xp:p.skills.mining?.xp}).toEqual(before);check(ctx);
 for(let i=0;i<3;i++)advanceMining(w,p,j);expect(w.tiles[ctx.index(j)]!.miningDamage).toBe(80);
 // CollapsedRocks lacks isNaturalRock. Its first resumed stroke adds 40 damage.
 advanceMining(w,p,j);expect(w.tiles[ctx.index(j)]!.miningDamage).toBe(120);expect(j.pickTicks).not.toBe(37);check(ctx);
});

it('resumes Mine travel with the paid Core edge and no earned pick progress',()=>{
 const ctx=context(),j=mine(ctx),p=ctx.w.pawns[0]!;Object.assign(p,{x:13,z:16});
 const a=source(ctx,'Mine',0,'<ticksToPickHit>-1000</ticksToPickHit>',`<moving>True</moving><peMode>Touch</peMode><destination>Thing_Target1</destination><nextCell>${raw(ctx,{x:14,z:16})}</nextCell><nextCellCostInitial>13</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft>`);
 const result=bindImportedConstruction452(a);expect(result.ok).toBe(true);expect(p.motion).toMatchObject({from:{x:13,z:16},to:{x:14,z:16},coreMove297:true});
 expect(p.moveCooldown).toBe(.7);expect(j.pickTicks).toBeUndefined();expect(j.progress).toBe(0);check(ctx);
});

it('retains the actual Single workDone and remaining finite FinishFrame toil on its native wood wall owner',()=>{
 const ctx=context(),w=ctx.w,j=frame(ctx),p=w.pawns[0]!,piles=structuredClone(w.piles),rng=w.rng;
 const result=bindImportedConstruction452(source(ctx,'ConstructFinishFrame',1,'<ticksLeftThisToil>217</ticksLeftThisToil>'));
 expect(result.ok).toBe(true);expect(j.frameWork301).toEqual({required:94.5,done:Math.fround(31.7)});expect(p.frameToil301).toEqual({kind:'work',jobId:j.id,ticksLeft:217});
 expect(w.piles).toEqual(piles);expect(w.rng).toBe(rng);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);
});

it('preserves the OnCell GotoBuild staging cell outside the actual footprint',()=>{
 const ctx=context(),j=frame(ctx,0),p=ctx.w.pawns[0]!;Object.assign(p,{x:13,z:16});
 const destination={x:18,z:16};expect(bindImportedConstruction452(source(ctx,'ConstructFinishFrame',0,'',`<moving>True</moving><peMode>OnCell</peMode><destination>${raw(ctx,destination)}</destination>`)).ok).toBe(true);
 expect(p.path.at(-1)).toEqual(destination);expect(p.frameToil301).toBeUndefined();expect(j.frameWork301?.done).toBe(0);check(ctx);
});

it('creates only the real repair intention during travel, with its native damage and reservation guards',()=>{
 const ctx=context(),w=ctx.w,s=building(ctx),p=w.pawns[0]!,next=w.nextId;Object.assign(p,{x:13,z:16});
 expect(bindImportedConstruction452(source(ctx,'Repair',0,'',`<moving>True</moving><peMode>Touch</peMode><destination>Thing_Target1</destination>`)).ok).toBe(true);
 expect(w.nextId).toBe(next+1);expect(s.damage).toBe(10);expect(w.jobs).toMatchObject([{kind:'repair',repair:{structureId:s.id},reservedBy:p.id,progress:0}]);
 expect(w.jobs[0]!.repair!.loadedReset453).toBeUndefined();check(ctx);
});

it('persists Core Repair post-load reset without paid work or HP and consumes it on the first physical substep',()=>{
 const ctx=context(),w=ctx.w,s=building(ctx),p=w.pawns[0]!,rng=w.rng;
 expect(bindImportedConstruction452(source(ctx,'Repair',1)).ok).toBe(true);
 const j=w.jobs[0]!;expect(j.repair).toEqual({structureId:s.id,loadedReset453:true});expect(j.progress).toBe(0);expect(s.damage).toBe(10);expect(w.rng).toBe(rng);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));advanceRepair(w,p,j,1,undefined);advanceRepair(copy,copy.pawns[0]!,copy.jobs[0]!,1,undefined);
 expect(copy).toEqual(w);expect(s.damage).toBe(9);expect(j.repair).toEqual({structureId:s.id,warmed:true});check(ctx);
});

it('clears an unconsumed loaded repair boundary when its real native owner is interrupted',()=>{
 const ctx=context(),s=building(ctx),p=ctx.w.pawns[0]!;
 expect(bindImportedConstruction452(source(ctx,'Repair',1)).ok).toBe(true);const j=ctx.w.jobs[0]!;
 releaseWork(ctx.w,p);expect(j.repair).toEqual({structureId:s.id});expect(j.status).toBe('pending');expect(s.damage).toBe(10);check(ctx);
});

it('rejects forged, future, paid, unreserved and displaced repair reset boundaries through native validation',()=>{
 const ctx=context();building(ctx);expect(bindImportedConstruction452(source(ctx,'Repair',1)).ok).toBe(true);
 expect(validateBarriers(ctx.w,452)).toContain('Invalid or future loaded Repair reset boundary.');
 const mutations=[(w:typeof ctx.w)=>{w.jobs[0]!.repair!.warmed=true;},(w:typeof ctx.w)=>{w.jobs[0]!.progress=1;},(w:typeof ctx.w)=>{w.jobs[0]!.reservedBy=null;},(w:typeof ctx.w)=>{w.pawns[0]!.x=10;}];
 for(const mutate of mutations){const w=structuredClone(ctx.w);mutate(w);expect(validateBarriers(w,w.schemaVersion)).toContain('Invalid or future loaded Repair reset boundary.');}
});

it.each(['wrong driver','transition','remote work','foreign reservation','disabled work','wrong movement mode','due pick'])('declares unavailable construction activity without mutation: %s',scenario=>{
 const ctx=context(2),j=mine(ctx),p=ctx.w.pawns[0]!;let a=source(ctx,'Mine',1,'<ticksToPickHit>37</ticksToPickHit>');
 if(scenario==='wrong driver')a={...a,driver:parseXml('<curDriver Class="JobDriver_Repair"><curToilIndex>1</curToilIndex></curDriver>')};
 if(scenario==='transition')a.driver!.children.push(parseXml('<wantBeginNextToil>True</wantBeginNextToil>'));
 if(scenario==='remote work')p.x=10;
 if(scenario==='foreign reservation'){j.status='active';j.reservedBy=ctx.w.pawns[1]!.id;ctx.w.pawns[1]!.jobId=j.id;}
 if(scenario==='disabled work')p.priorities.mine=0;
 if(scenario==='wrong movement mode')a=source(ctx,'Mine',0,'',`<peMode>OnCell</peMode><destination>Thing_Target1</destination>`);
 if(scenario==='due pick')a=source(ctx,'Mine',1);
 const before=JSON.stringify(ctx.w);expect(bindImportedConstruction452(a).ok).toBe(false);expect(JSON.stringify(ctx.w)).toBe(before);
});

it.each(['missing materials','remote builder','inside GotoBuild','forbidden frame'])('keeps the original frame and materials when FinishFrame is unavailable: %s',scenario=>{
 const ctx=context(),j=frame(ctx,0),p=ctx.w.pawns[0]!;let a=source(ctx,'ConstructFinishFrame',1,'<ticksLeftThisToil>123</ticksLeftThisToil>');
 if(scenario==='missing materials'){ctx.w.piles=[];refreshStock(ctx.w);}
 if(scenario==='remote builder')p.x=10;
 if(scenario==='inside GotoBuild')a=source(ctx,'ConstructFinishFrame',0,'',`<peMode>OnCell</peMode><destination>${raw(ctx,j)}</destination>`);
 if(scenario==='forbidden frame')j.forbidden379=true;
 const before=JSON.stringify(ctx.w);expect(bindImportedConstruction452(a).ok).toBe(false);expect(JSON.stringify(ctx.w)).toBe(before);
});
