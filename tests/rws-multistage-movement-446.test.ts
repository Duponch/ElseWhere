import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {resumeImportedJobMovement446} from '../src/import/rimworld/import-job-movement-446.ts';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {cookingSpot,newCookingBill,ingredientPlaceFree,ingredientWithinReach} from '../src/sim/cooking-bills.ts';
import {addMaterial,reservedSource} from '../src/sim/materials.ts';
import {groundCapacity} from '../src/sim/ground-placement.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import type {Cell,MaterialOwner,Structure} from '../src/sim/types.ts';

function context():ImportContext {
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp();
 w.jobs=[];w.structures=[];w.piles=[];w.packed=[];w.resources=[];delete w.wildlife;delete w.raids;delete w.arrivals;
 const p=w.pawns[0]!;delete p.background;delete p.traits;delete p.health;p.recreation.level=100;p.rest=90;p.hunger=90;
 Object.assign(p,{x:11,z:16});
 const map={...save.maps[0]!,width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map([['Human1',p.id]]),coordinates:new RwsLocalCoordinates(w.width,w.height),blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;
const from={x:11,z:16},next={x:12,z:16};
function source(ctx:ImportContext,job:string,toil:number,destination:string,mode:string,counter=''){
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>Human1</id><jobs><curJob>${job}</curJob><curDriver><curToilIndex>${toil}</curToilIndex>${counter}</curDriver></jobs><pather><moving>True</moving><nextCell>${raw(ctx,next)}</nextCell><nextCellCostInitial>20</nextCellCostInitial><nextCellCostLeft>7</nextCellCostLeft><destination>${destination}</destination><peMode>${mode}</peMode></pather></thing>`)));
}
function pile(ctx:ImportContext,id:string,item:'rice'|'dye',quantity:number,owner:MaterialOwner){
 const localId=ctx.w.nextId;addMaterial(ctx.w,item==='rice'?'food':'dye',quantity,owner,item);ctx.thingIds.set(id,localId);return ctx.w.piles.find(s=>s.id===localId)!;
}
function check(ctx:ImportContext){expect(validateWorld(ctx.w)).toEqual([]);expect(deserializeWorld(serializeWorld(ctx.w))).toEqual(ctx.w);}

it.each(['pickup','return','final'] as const)('resumes the actual DoBill %s leg through active-job admission without advancing its inputs or work',phase=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'campfire',24,16),spot=cookingSpot(station);
 p.priorities.cook=1;const bill=newCookingBill(w.nextId++,'simple-meal');station.bills=[bill];ctx.thingIds.set('Station1',station.id);ctx.thingIds.set('Bill1',bill.id);
 const placed=[station,spot,{x:spot.x+1,z:spot.z},{x:spot.x-1,z:spot.z},{x:spot.x,z:spot.z+1},{x:spot.x,z:spot.z-1}].find(c=>ingredientWithinReach(c,spot,station)&&ingredientPlaceFree(w,c,spot,'simple-meal',station)&&groundCapacity(w,c,'rice')>=10)!;
 expect(placed).toBeDefined();
 const rice=pile(ctx,'Rice1','rice',10,phase==='return'?{type:'pawn',pawnId:p.id}:{type:'ground',...phase==='final'?placed:{x:18,z:16}});
 if(phase==='return')p.interruptedCargo=true;
 const owner=structuredClone(rice.owner),rng=w.rng;
 const job=`<def>DoBill</def><targetA>Thing_Station1</targetA><targetB>Thing_Rice1</targetB><bill>Bill1</bill><count>10</count>${phase==='final'?'<placedThings><li><thing>Thing_Rice1</thing><count>10</count></li></placedThings>':''}`;
 source(ctx,job,phase==='pickup'?4:phase==='return'?7:12,phase==='pickup'?'Thing_Rice1':'Thing_Station1',phase==='pickup'?'ClosestTouch':'InteractionCell');
 importActiveJobs(ctx);
 expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.cooking).toMatchObject({phase:'gather',progress:0,ingredients:[{pileId:rice.id,quantity:10,stage:phase==='pickup'?'source':phase==='return'?'held':'placed'}]});
 expect(p.motion).toMatchObject({from,to:next,end:w.tick+.7,coreMove297:true});
 expect(rice.owner).toEqual(owner);expect(rice.quantity).toBe(10);expect(w.rng).toBe(rng);
 if(phase==='pickup')expect(reservedSource(w,rice.id)).toBe(10);else expect(p.path.at(-1)).toEqual(spot);
 check(ctx);const copy=deserializeWorld(serializeWorld(w));stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);expect(p.cooking?.progress).toBe(0);check(ctx);
});

it('does not apply an ingredient pickup edge when the admitted motor must deliver an already held input first',()=>{
 const ctx=context(),p=ctx.w.pawns[0]!,held=pile(ctx,'Held1','rice',5,{type:'pawn',pawnId:p.id}),ground=pile(ctx,'Source1','rice',5,{type:'ground',x:18,z:16});
 p.cooking={stationId:ctx.w.nextId++,billId:ctx.w.nextId++,spot:{x:24,z:16},actionCell:{x:18,z:16},phase:'gather',ingredients:[{pileId:held.id,item:'rice',quantity:5,stage:'held',cell:{x:24,z:16}},{pileId:ground.id,item:'rice',quantity:5,stage:'source',cell:{x:24,z:16}}],progress:0,productId:null,storageId:null};p.state='moving';
 source(ctx,'<def>DoBill</def><targetB>Thing_Source1</targetB>',4,'Thing_Source1','ClosestTouch');
 const before=structuredClone(p);expect(resumeImportedJobMovement446(ctx,p,ctx.map.things[0]!.node)).toBeUndefined();expect(p).toEqual(before);
});

it('resumes a second dye pickup with its actual held dye and remaining reservation intact',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,a:Structure=fixtureBuilding(w,'wall',24,16),b:Structure=fixtureBuilding(w,'wall',24,18);
 w.paint438=[{target:'building',id:a.id,color:'Structure_Blue'},{target:'building',id:b.id,color:'Structure_Red'}];ctx.thingIds.set('Wall1',a.id);ctx.thingIds.set('Wall2',b.id);
 const held=pile(ctx,'HeldDye','dye',1,{type:'pawn',pawnId:p.id}),dye=pile(ctx,'Dye1','dye',1,{type:'ground',x:18,z:16});
 source(ctx,'<def>PaintBuilding</def><targetQueueA><li>Thing_Wall1</li><li>Thing_Wall2</li></targetQueueA><targetB>Thing_Dye1</targetB><count>1</count>',2,'Thing_Dye1','ClosestTouch');
 const rng=w.rng;importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);
 expect(p.paintTask438).toMatchObject({phase:'collect',progress:0,dyes:[{pileId:dye.id,count:1}],targets:w.paint438});
 expect(p.motion).toMatchObject({from,to:next,end:w.tick+.7});expect(held.owner).toEqual({type:'pawn',pawnId:p.id});expect(dye.owner).toEqual({type:'ground',x:18,z:16});expect(reservedSource(w,dye.id)).toBe(1);expect(w.rng).toBe(rng);check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);expect(dye.owner.type).toBe('ground');expect(a.paint438).toBeUndefined();check(ctx);
});

it.each(['PaintBuilding','PaintFloor','RemovePaintBuilding','RemovePaintFloor'] as const)('resumes %s toward the next actual surface without reusing the completed surface counter',def=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,building=def.endsWith('Building'),painting=def.startsWith('Paint'),target={x:24,z:16},other={x:24,z:18};
 const a:Structure|undefined=building?fixtureBuilding(w,'wall',target.x,target.z):undefined,b:Structure|undefined=building?fixtureBuilding(w,'wall',other.x,other.z):undefined;
 const aid=a?.id??ctx.index(target),bid=b?.id??ctx.index(other),kind=building?'building':'floor';
 if(!building){w.tiles[aid]!.floor='wood-planks';w.tiles[bid]!.floor='wood-planks';}
 const first=a??w.tiles[aid]!,second=b??w.tiles[bid]!;if(!painting){first.paint438='Structure_Red';second.paint438='Structure_Red';}
 w.paint438=[{target:kind,id:aid,...painting?{color:'Structure_Blue' as const}:{}},{target:kind,id:bid,...painting?{color:'Structure_Blue' as const}:{}}];
 if(a&&b){ctx.thingIds.set('Wall1',a.id);ctx.thingIds.set('Wall2',b.id);}
 if(painting)pile(ctx,'Dye1','dye',2,{type:'pawn',pawnId:p.id});
 const goal=building?'Thing_Wall1':raw(ctx,target),queued=building?'Thing_Wall2':raw(ctx,other),toil=def==='PaintBuilding'?8:def==='PaintFloor'?7:def==='RemovePaintBuilding'?3:2;
 source(ctx,`<def>${def}</def><targetA>${goal}</targetA><targetQueueA><li>${queued}</li></targetQueueA>`,toil,goal,'Touch',`<${painting?'paintingTime':'removalTime'}>1</${painting?'paintingTime':'removalTime'}>`);
 importActiveJobs(ctx);expect(ctx.notes.after.get('active-jobs')).toBe(1);expect(p.paintTask438).toMatchObject({phase:'approach',progress:0,targets:w.paint438});
 expect(p.motion).toMatchObject({from,to:next,end:w.tick+.7});check(ctx);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,3);stepWorld(copy,3);expect(copy).toEqual(w);expect(first.paint438).toBe(painting?undefined:'Structure_Red');expect(p.paintTask438?.progress).toBe(0);check(ctx);
 let elapsed=0;while(p.paintTask438&&elapsed<100){stepWorld(w,1);elapsed++;}stepWorld(copy,elapsed);
 expect(copy).toEqual(w);expect(p.paintTask438).toBeUndefined();expect(first.paint438).toBe(painting?'Structure_Blue':undefined);expect(second.paint438).toBe(painting?'Structure_Blue':undefined);
 expect(w.piles.filter(s=>s.item==='dye').reduce((n,s)=>n+s.quantity,0)).toBe(painting?0:2);check(ctx);
});

it('keeps painting work acquired at the active work toil instead of clearing it with the previous-surface counters',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,wall:Structure=fixtureBuilding(w,'wall',24,16);Object.assign(p,{x:23,z:16});
 w.paint438=[{target:'building',id:wall.id,color:'Structure_Blue'}];ctx.thingIds.set('Wall1',wall.id);pile(ctx,'Dye1','dye',1,{type:'pawn',pawnId:p.id});
 source(ctx,'<def>PaintBuilding</def><targetA>Thing_Wall1</targetA>',9,'Thing_Wall1','Touch','<paintingTime>0.5</paintingTime>');
 importActiveJobs(ctx);expect(p.paintTask438).toMatchObject({phase:'work',progress:30});expect(p.motion).toBeUndefined();expect(wall.paint438).toBeUndefined();check(ctx);
});

it.each(['ClosestTouch','OnCell'] as const)('leaves a paint approach with source mode %s adapted instead of attaching a Touch edge',mode=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,wall:Structure=fixtureBuilding(w,'wall',24,16);w.paint438=[{target:'building',id:wall.id}];wall.paint438='Structure_Red';ctx.thingIds.set('Wall1',wall.id);
 source(ctx,'<def>RemovePaintBuilding</def><targetA>Thing_Wall1</targetA>',3,'Thing_Wall1',mode);
 importActiveJobs(ctx);expect(p.paintTask438).toMatchObject({phase:'approach',progress:0});expect(p.motion).toBeUndefined();expect(p).toMatchObject(from);check(ctx);
});
