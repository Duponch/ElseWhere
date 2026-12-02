import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {importActiveJobs} from '../src/import/rimworld/import-active-jobs.ts';
import {importRwsFilth} from '../src/import/rimworld/convert-items.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {RwsLocalCoordinates} from '../src/import/rimworld/local-coordinates.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld,refreshStock,validateWorld,serializeWorld,deserializeWorld} from '../src/sim/index';
import {addMaterial} from '../src/sim/materials.ts';
import {cookingSpot,newCookingBill,ingredientPlaceFree,ingredientWithinReach} from '../src/sim/cooking-bills.ts';
import {productionWorkTotal} from '../src/sim/production-recipes.ts';
import {groundCapacity} from '../src/sim/ground-placement.ts';
import {processHaul} from '../src/sim/hauling.ts';
import {PARTIAL_STORAGE_HAUL_VERSION} from '../src/sim/storage-haul-431.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import type {Cell,MaterialPile,Pawn,Resource,Structure} from '../src/sim/types.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';

function context(count=1):ImportContext{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),w=medicalCamp(count),coords=new RwsLocalCoordinates(w.width,w.height);
 const map={...save.maps[0]!,width:w.width,height:w.height,things:[]};
 return {save,map,w,notes:new ImportNotes(),geographic:false,thingIds:new Map(),coordinates:coords,blocked:new Set(),pendingChunks:[],index:c=>c.z*w.width+c.x,inside:c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height} as ImportContext;
}
const raw=(ctx:ImportContext,c:Cell)=>`(${c.x},0,${ctx.w.height-1-c.z})`;

it('migrates a 399 colony by changing only the schema number',()=>{
 const w=context().w;
 w.apparelPolicies=w.apparelPolicies?.map(policy=>({...policy,allowedItems:policy.allowedItems.filter(item=>!item.endsWith('-tribal-headdress'))}));
 const save=serializeWorld(w);
 const old=asOldSchema(save,399);
 expect(old).not.toBe(save);
 expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(save,399));
});
function sourceJob(ctx:ImportContext,p:Pawn,job:string,driver:string,pather='',mind=''){
 const id=`Human${p.id}`;ctx.thingIds.set(id,p.id);
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><id>${id}</id><pos>${raw(ctx,p)}</pos><jobs><curJob>${job}</curJob><curDriver>${driver}</curDriver></jobs><pather>${pather}</pather><mindState>${mind}</mindState></thing>`)));
}
function pile(ctx:ImportContext,ref:string,quantity:number,owner:MaterialPile['owner'],item:MaterialPile['item']='hay',kind:MaterialPile['kind']='food'){
 addMaterial(ctx.w,kind,quantity,owner,item);const p=ctx.w.piles.at(-1)!;ctx.thingIds.set(ref,p.id);return p;
}
const check=(ctx:ImportContext)=>{expect(validateWorld(ctx.w)).toEqual([]);expect(validateWorld(deserializeWorld(serializeWorld(ctx.w)))).toEqual([]);};

it('restores actual haul pickup reservation and carried delivery, not the fictive future quota',()=>{
 const ctx=context(2),w=ctx.w,[a,b]=w.pawns;
 a!.priorities.haul=1;b!.priorities.haul=1;
 const x={x:18,z:15},y={x:18,z:17};
 expect(applyCommand(w,{type:'area',action:'stockpile',from:x,to:x}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'stockpile',from:y,to:y}).ok).toBe(true);
 // Existing destination filters are explicitly widened to hay for the test.
 for(const s of w.stockpiles){s.filters.food=true;s.items=undefined;}
 const aPile=pile(ctx,'Hay1',11,{type:'ground',x:12,z:17}),bPile=pile(ctx,'Hay2',24,{type:'pawn',pawnId:b!.id});
 b!.interruptedCargo=true;
 sourceJob(ctx,a!,`<def>HaulToCell</def><targetA>Thing_Hay1</targetA><targetB>${raw(ctx,x)}</targetB><count>85</count>`,`<curToilIndex>4</curToilIndex>`);
 sourceJob(ctx,b!,`<def>HaulToCell</def><targetA>Thing_Hay2</targetA><targetB>${raw(ctx,y)}</targetB><count>64</count>`,`<curToilIndex>9</curToilIndex>`);
 refreshStock(w);importActiveJobs(ctx);
 expect(a!.haul).toMatchObject({sourcePileId:aPile.id,quantity:11,phase:'pickup',carryPileId:null,destination:{type:'stockpile'}});
 expect(b!.haul).toMatchObject({sourcePileId:bPile.id,quantity:24,phase:'deliver',carryPileId:bPile.id});expect(b!.interruptedCargo).toBeUndefined();
 expect(a!.path).toEqual([]);expect(b!.path).toEqual([]);check(ctx);
 stepWorld(w,60);expect(validateWorld(w)).toEqual([]);
});

it('retains the claimed storage stop, deposits what fits and continues with the same carried stack',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,first={x:18,z:15},next={x:18,z:17};
 p.priorities.haul=1;Object.assign(p,first);
 for(const cell of [first,next])expect(applyCommand(w,{type:'area',action:'stockpile',from:cell,to:cell}).ok).toBe(true);
 const firstSlot=w.stockpiles.find(cell=>cell.x===first.x&&cell.z===first.z)!,nextSlot=w.stockpiles.find(cell=>cell.x===next.x&&cell.z===next.z)!;
 for(const cell of [firstSlot,nextSlot]){cell.filters.food=true;cell.items=undefined;cell.capacity=200;}
 const existing=pile(ctx,'HayThere',195,{type:'ground',...first});
 const held=pile(ctx,'HayHeld',35,{type:'pawn',pawnId:p.id});p.interruptedCargo=true;
 sourceJob(ctx,p,`<def>HaulToCell</def><targetA>Thing_HayHeld</targetA><targetB>${raw(ctx,first)}</targetB><count>39</count><haulMode>ToCellStorage</haulMode>`,'<curToilIndex>9</curToilIndex>');
 importActiveJobs(ctx);
 expect(p.haul).toMatchObject({partialStorage431:true,phase:'deliver',carryPileId:held.id,quantity:35,destination:{stockpileId:firstSlot!.id}});
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const historical=asOldSchema(saved,PARTIAL_STORAGE_HAUL_VERSION-1);
 expect(deserializeWorld(historical).pawns[0]!.interruptedCargo).toBe(true);
 const forged=JSON.parse(historical);forged.pawns[0].haul=p.haul;delete forged.pawns[0].interruptedCargo;
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/future partial storage delivery/);
 processHaul(w,p,()=>{throw Error('At the first stop');},()=>{});
 expect(existing.quantity).toBe(200);expect(held.quantity).toBe(30);
 expect(p.haul).toMatchObject({partialStorage431:true,carryPileId:held.id,quantity:30,destination:{stockpileId:nextSlot!.id}});
 const intermediate=serializeWorld(w);expect(serializeWorld(deserializeWorld(intermediate))).toBe(intermediate);
 Object.assign(p,next);processHaul(w,p,()=>{throw Error('At the next stop');},()=>{});
 expect(p.haul).toBeNull();expect(held.owner).toEqual({type:'ground',...next});expect(validateWorld(w)).toEqual([]);
});

it('keeps actual research station and elapsed work interval without fabricating global progress',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'research-bench',17,16);
 station.material='wood';
 ctx.thingIds.set('Bench1',station.id);p.priorities.research=1;
 // The initial project is a valid legacy clothing project, no new points.
 w.research={project:'complex-clothing',points:0};const previous=structuredClone(w.research);
 Object.assign(p,cookingSpot(station));
 sourceJob(ctx,p,'<def>Research</def><targetA>Thing_Bench1</targetA>','<curToilIndex>1</curToilIndex><ticksLeftThisToil>1504</ticksLeftThisToil>');
 importActiveJobs(ctx);expect(p.research).toMatchObject({stationId:station.id,spot:cookingSpot(station),worked:249});expect(p.state).toBe('working');expect(w.research).toEqual(previous);check(ctx);
});

it('resumes Core hopper filling as a real native haul and delivers its physical milk stack',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,hopper:Structure=fixtureBuilding(w,'hopper',17,16);hopper.material='steel';
 p.priorities.haul=1;Object.assign(p,{x:12,z:17});
 const source=pile(ctx,'Milk1',31,{type:'ground',x:13,z:17},'milk');
 sourceJob(ctx,p,`<def>HaulToCell</def><targetA>Thing_Milk1</targetA><targetB>${raw(ctx,hopper)}</targetB><count>75</count><haulMode>ToCellStorage</haulMode><workGiverDef>CookFillHopper</workGiverDef>`,'<curToilIndex>4</curToilIndex>');
 refreshStock(w);importActiveJobs(ctx);
 expect(p.haul).toMatchObject({sourcePileId:source.id,quantity:31,phase:'pickup',destination:{type:'hopper',structureId:hopper.id}});
 check(ctx);
 const reloaded=deserializeWorld(serializeWorld(w));
 for(let i=0;i<200&&reloaded.pawns[0]!.haul;i++)stepWorld(reloaded,1);
 expect(reloaded.pawns[0]!.haul).toBeNull();
 expect(reloaded.piles.filter(i=>i.item==='milk'&&i.owner.type==='ground'&&i.owner.x===hopper.x&&i.owner.z===hopper.z).reduce((sum,i)=>sum+i.quantity,0)).toBe(31);
 expect(reloaded.piles.some(i=>i.item==='milk'&&i.owner.type==='pawn')).toBe(false);
 expect(validateWorld(reloaded)).toEqual([]);
});

it('rejects hopper cargo that the native food filter does not admit',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,hopper:Structure=fixtureBuilding(w,'hopper',17,16);hopper.material='steel';
 p.priorities.haul=1;
 const source=pile(ctx,'Hay1',31,{type:'ground',x:13,z:17});
 sourceJob(ctx,p,`<def>HaulToCell</def><targetA>Thing_Hay1</targetA><targetB>${raw(ctx,hopper)}</targetB><count>31</count><haulMode>ToCellStorage</haulMode>`,'<curToilIndex>4</curToilIndex>');
 refreshStock(w);importActiveJobs(ctx);
 expect(p.haul).toBeNull();expect(source.owner).toEqual({type:'ground',x:13,z:17});
 expect(ctx.notes.summary('active-jobs').dropped).toBe(1);check(ctx);
});

it('resumes an opportunistic second pickup with the real stack already in hand',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,destination={x:15,z:17};
 p.priorities.haul=1;p.interruptedCargo=true;
 expect(applyCommand(w,{type:'area',action:'stockpile',from:destination,to:destination}).ok).toBe(true);
 w.stockpiles[0]!.filters.food=true;w.stockpiles[0]!.items=undefined;
 const carried=pile(ctx,'HayOwned',10,{type:'pawn',pawnId:p.id}),next=pile(ctx,'HayNext',9,{type:'ground',x:13,z:17});
 sourceJob(ctx,p,`<def>HaulToCell</def><targetA>Thing_HayNext</targetA><targetB>${raw(ctx,destination)}</targetB><count>7</count><haulOpportunisticDuplicates>True</haulOpportunisticDuplicates>`,'<curToilIndex>4</curToilIndex>');
 refreshStock(w);importActiveJobs(ctx);
 expect(p.haul).toMatchObject({phase:'pickup',sourcePileId:next.id,carryPileId:carried.id,quantity:17,haulOpportunity379:{quantity:7}});
 expect(p.interruptedCargo).toBeUndefined();check(ctx);
});

it('resumes a carried stack toward a reachable fallback cell when its Core slot is full',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,full={x:13,z:17},free={x:15,z:17};
 p.priorities.haul=1;p.interruptedCargo=true;
 for(const destination of [full,free])expect(applyCommand(w,{type:'area',action:'stockpile',from:destination,to:destination}).ok).toBe(true);
 for(const zone of w.stockpiles){zone.filters.food=true;zone.items=undefined;if(zone.x===full.x&&zone.z===full.z)zone.capacity=75;}
 pile(ctx,'HayThere',75,{type:'ground',...full});const held=pile(ctx,'HayHeld',20,{type:'pawn',pawnId:p.id});
 sourceJob(ctx,p,`<def>HaulToCell</def><targetA>Thing_HayHeld</targetA><targetB>${raw(ctx,full)}</targetB><count>11</count>`,'<curToilIndex>9</curToilIndex>');
 refreshStock(w);importActiveJobs(ctx);
 expect(p.haul).toMatchObject({phase:'deliver',quantity:20,carryPileId:held.id,destination:{type:'stockpile',stockpileId:w.stockpiles.find(s=>s.x===free.x&&s.z===free.z)!.id}});
 expect(p.interruptedCargo).toBeUndefined();check(ctx);
});

it('restores the real Core wander-wait clock and alternation, rather than drawing another idle timer',()=>{
 const ctx=context(),p=ctx.w.pawns[0]!;p.mental!.wander={revision:1,nextMoveOrderIsWait:true};
 sourceJob(ctx,p,'<def>Wait_Wander</def><startTick>29970</startTick><expiryInterval>198</expiryInterval>','<curToilIndex>0</curToilIndex>','','<nextMoveOrderIsWait>False</nextMoveOrderIsWait>');
 importActiveJobs(ctx);expect(p.idleWander300).toEqual({kind:'wait',at:{x:p.x,z:p.z},startedAtCore:29970,expiryIntervalCore:198});expect(p.mental!.wander!.nextMoveOrderIsWait).toBe(false);check(ctx);
});

it('resumes a real game with its elapsed time and strict position, and rejects nonexistent target',()=>{
 const ctx=context(2),w=ctx.w,[a,b]=w.pawns,pin=fixtureBuilding(w,'horseshoes',17,16);ctx.thingIds.set('Pin1',pin.id);
 Object.assign(a!,{x:12,z:16});Object.assign(b!,{x:14,z:16});
 sourceJob(ctx,a!,`<def>Play_Horseshoes</def><targetA>Thing_Pin1</targetA><targetB>${raw(ctx,a!)}</targetB>`,'<curToilIndex>1</curToilIndex><ticksLeftThisToil>993</ticksLeftThisToil>');
 sourceJob(ctx,b!,`<def>Play_Horseshoes</def><targetA>Thing_missing</targetA><targetB>${raw(ctx,b!)}</targetB>`,'<curToilIndex>1</curToilIndex><ticksLeftThisToil>993</ticksLeftThisToil>');
 importActiveJobs(ctx);expect(a!.recreation.task).toMatchObject({buildingId:pin.id,activity:'horseshoes',phase:'active',elapsed:300});expect(b!.recreation.task).toBeNull();expect(ctx.notes.after.get('active-jobs')).toBe(1);check(ctx);
});

it('restores a partial harvest on its actual crop and reservation, not a new fictional order',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,target={x:17,z:16};p.priorities.grow=1;Object.assign(p,{x:17,z:17});
 const zone={id:w.nextId++,cells:[ctx.index(target)],plant:'rice' as const,allowSow:true,allowCut:true};w.growingZones=[zone];
 const plant:Resource={...target,id:w.nextId++,kind:'rice',amount:6,growth:1,growthTick:w.tick};w.resources=[plant];ctx.thingIds.set('Plant1',plant.id);
 if(w.flora?.revision===1)w.flora.capacity++;
 sourceJob(ctx,p,'<def>Harvest</def><targetA>Thing_Plant1</targetA>','<curToilIndex>5</curToilIndex><workDone>30.42</workDone>');
 importActiveJobs(ctx);const job=w.jobs[0];expect(job).toMatchObject({kind:'harvest',growingZoneId:zone.id,status:'active',reservedBy:p.id,progress:3,workRemainder:420,plantTarget:{resourceId:plant.id}});expect(p.jobId).toBe(job?.id);check(ctx);
});

it('retains an exact bill ingredient owner and count during pickup, rejecting incomplete input instead of inventing it',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'campfire',17,16);p.priorities.cook=1;
 const bill=newCookingBill(w.nextId++,'simple-meal');station.bills=[bill];ctx.thingIds.set('Bill_CookMealSimple_1',bill.id);ctx.thingIds.set('Fire1',station.id);
 const rice=pile(ctx,'Rice1',10,{type:'ground',x:13,z:17},'rice');refreshStock(w);
 sourceJob(ctx,p,'<def>DoBill</def><targetA>Thing_Fire1</targetA><targetB>Thing_Rice1</targetB><bill>Bill_CookMealSimple_1</bill><count>10</count>','<curToilIndex>4</curToilIndex>');
 importActiveJobs(ctx);expect(p.cooking?.ingredients).toMatchObject([{pileId:rice.id,quantity:10,item:'rice',stage:'source'}]);expect(p.cooking?.billId).toBe(bill.id);expect(p.path).toEqual([]);check(ctx);
});

it('retains actual paid work during a meal bill when the source ingredients are already placed',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'campfire',17,16);p.priorities.cook=1;
 const bill=newCookingBill(w.nextId++,'simple-meal');station.bills=[bill];ctx.thingIds.set('Bill_CookMealSimple_1',bill.id);ctx.thingIds.set('Fire1',station.id);
 const spot=cookingSpot(station),cell=[...footprintCells(station),spot,{x:spot.x+1,z:spot.z},{x:spot.x-1,z:spot.z},{x:spot.x,z:spot.z+1},{x:spot.x,z:spot.z-1}].find(c=>ingredientPlaceFree(w,c,spot,'simple-meal',station)&&ingredientWithinReach(c,spot,station)&&groundCapacity(w,c,'rice')>=10)!;
 expect(cell).toBeDefined();const rice=pile(ctx,'Rice1',10,{type:'ground',...cell},'rice');refreshStock(w);Object.assign(p,spot);
 sourceJob(ctx,p,'<def>DoBill</def><targetA>Thing_Fire1</targetA><targetB>Thing_Rice1</targetB><bill>Bill_CookMealSimple_1</bill><count>10</count><placedThings><li><thing>Thing_Rice1</thing><count>10</count></li></placedThings>','<curToilIndex>14</curToilIndex><workLeft>100</workLeft><ticksSpentDoingRecipeWork>80</ticksSpentDoingRecipeWork>');
 importActiveJobs(ctx);expect(p.cooking).toMatchObject({phase:'work',progress:productionWorkTotal('simple-meal')-100000,workTicks:8,ingredients:[{pileId:rice.id,quantity:10,item:'rice',stage:'placed',cell}]});expect(p.state).toBe('working');check(ctx);
});

it('returns to the local station with the paid recipe work intact and moves the actual loose ingredients',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'campfire',17,16);
 p.priorities.cook=1;
 const bill=newCookingBill(w.nextId++,'simple-meal');bill.destination='drop';station.bills=[bill];
 ctx.thingIds.set('Bill_CookMealSimple_1',bill.id);ctx.thingIds.set('Fire1',station.id);
 const cell={x:13,z:17},rice=pile(ctx,'Rice1',10,{type:'ground',...cell},'rice');
 Object.assign(p,cell);refreshStock(w);
 sourceJob(ctx,p,'<def>DoBill</def><targetA>Thing_Fire1</targetA><bill>Bill_CookMealSimple_1</bill><placedThings><li><thing>Thing_Rice1</thing><count>10</count></li></placedThings>','<curToilIndex>14</curToilIndex><workLeft>100</workLeft><ticksSpentDoingRecipeWork>80</ticksSpentDoingRecipeWork>');
 importActiveJobs(ctx);
 const progress=productionWorkTotal('simple-meal')-100000;
 expect(p.cooking).toMatchObject({phase:'gather',progress,workTicks:8,ingredients:[{pileId:rice.id,quantity:10,stage:'source'}]});
 expect(rice.owner).toEqual({type:'ground',...cell});check(ctx);
 const save=serializeWorld(w),reloaded=deserializeWorld(save),actor=reloaded.pawns[0]!;
 expect(()=>deserializeWorld(asOldSchema(save,399))).toThrow(/version399/);
 for(let i=0;i<100&&actor.cooking?.phase==='gather';i++)stepWorld(reloaded,1);
 expect(actor.cooking).toMatchObject({phase:'work',workTicks:9});
 expect(actor.cooking!.progress).toBeGreaterThan(progress);
 expect(validateWorld(reloaded)).toEqual([]);
});

it('uses the stack actually carried in a bill, including when Core retains a larger count',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'campfire',17,16);
 p.priorities.cook=1;p.interruptedCargo=true;
 const bill=newCookingBill(w.nextId++,'simple-meal');station.bills=[bill];
 ctx.thingIds.set('Bill_CookMealSimple_1',bill.id);ctx.thingIds.set('Fire1',station.id);
 const rice=pile(ctx,'Rice1',10,{type:'pawn',pawnId:p.id},'rice');refreshStock(w);
 sourceJob(ctx,p,'<def>DoBill</def><targetA>Thing_Fire1</targetA><targetB>Thing_Rice1</targetB><bill>Bill_CookMealSimple_1</bill><count>12</count>','<curToilIndex>7</curToilIndex>');
 importActiveJobs(ctx);
 expect(p.cooking?.ingredients).toMatchObject([{pileId:rice.id,quantity:10,stage:'held'}]);
 expect(p.interruptedCargo).toBeUndefined();check(ctx);
});

it('publishes a resumed smokeleaf bill with paid work while its ingredients travel to the local spot',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,station:Structure=fixtureBuilding(w,'crafting-spot',17,16);
 p.priorities.craft=1;
 const recipe='make-smokeleaf-joint',bill=newCookingBill(w.nextId++,recipe);station.bills=[bill];
 ctx.thingIds.set('Bill_Make_SmokeleafJoint_1',bill.id);ctx.thingIds.set('Spot1',station.id);
 const cell={x:13,z:17};pile(ctx,'Leaves1',4,{type:'ground',...cell},'smokeleaf-leaves');
 Object.assign(p,cell);refreshStock(w);
 sourceJob(ctx,p,'<def>DoBill</def><targetA>Thing_Spot1</targetA><bill>Bill_Make_SmokeleafJoint_1</bill><placedThings><li><thing>Thing_Leaves1</thing><count>4</count></li></placedThings>','<curToilIndex>14</curToilIndex><workLeft>100</workLeft><ticksSpentDoingRecipeWork>80</ticksSpentDoingRecipeWork>');
 importActiveJobs(ctx);
 expect(p.cooking).toMatchObject({phase:'gather',progress:productionWorkTotal(recipe)-100000,workTicks:8});
 const frame=structuredClone(new SnapshotEncoder().encode(w,0,0,true));
 expect(new SnapshotDecoder().adopt(frame)).toMatchObject({status:'applied'});
});

it('restores a real awake medical rest in its original bed without creating a fictional sleep need',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,bed:Structure=fixtureBuilding(w,'bed',17,16);bed.material='wood';bed.medical=true;
 ctx.thingIds.set('Bed1',bed.id);Object.assign(p,{x:bed.x,z:bed.z});p.priorities.patient=1;p.priorities.bedrest=1;controlledInjury(w,p,'torso',10,'bruise');
 sourceJob(ctx,p,'<def>LayDown</def><targetA>Thing_Bed1</targetA>','<curToilIndex>2</curToilIndex>','','<lastJobTag>RestingForMedicalReasons</lastJobTag>');
 importActiveJobs(ctx);expect(p.need).toMatchObject({kind:'sleep',phase:'sleep',bedId:bed.id,medical:'patient'});expect(p.state).toBe('resting');check(ctx);
});

it('resumes both a sleeping medical patient in bed and a ground sleeper on the shorter driver',()=>{
 const ctx=context(2),w=ctx.w,[patient,sleeper]=w.pawns;
 const bed:Structure=fixtureBuilding(w,'hospital-bed',17,16);bed.material='steel';bed.medical=true;
 ctx.thingIds.set('Bed1',bed.id);Object.assign(patient!,{x:bed.x,z:bed.z});
 patient!.priorities.patient=1;patient!.priorities.bedrest=1;
 controlledInjury(w,patient!,'torso',10,'bruise');
 sourceJob(ctx,patient!,'<def>LayDown</def><targetA>Thing_Bed1</targetA>','<curToilIndex>2</curToilIndex><asleep>True</asleep>','','<lastJobTag>RestingForMedicalReasons</lastJobTag>');
 sourceJob(ctx,sleeper!,`<def>LayDown</def><targetA>${raw(ctx,sleeper!)}</targetA>`,'<curToilIndex>1</curToilIndex><asleep>True</asleep>');
 importActiveJobs(ctx);
 expect(patient).toMatchObject({state:'resting',medicalSleep:true,need:{bedId:bed.id,phase:'sleep',medical:'patient'}});
 expect(sleeper).toMatchObject({state:'sleeping',need:{bedId:null,phase:'sleep'}});
 check(ctx);
});

it('keeps actual hospital-bed sleep after the medical intent has stopped',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,bed:Structure=fixtureBuilding(w,'hospital-bed',17,16);
 bed.material='steel';bed.medical=true;p.bedId=null;p.rest=10;
 ctx.thingIds.set('Bed1',bed.id);Object.assign(p,{x:bed.x,z:bed.z});
 sourceJob(ctx,p,'<def>LayDown</def><targetA>Thing_Bed1</targetA>','<curToilIndex>2</curToilIndex><asleep>True</asleep>','','<lastJobTag>RestingForMedicalReasons</lastJobTag>');
 importActiveJobs(ctx);
 expect(p).toMatchObject({state:'sleeping',bedId:null,need:{bedId:bed.id,phase:'sleep'}});
 expect(p.need?.kind==='sleep'&&p.need.medical).toBeUndefined();check(ctx);
 stepWorld(w,1);expect(p.need).toMatchObject({bedId:bed.id,phase:'sleep'});
});

it('retains the real animal-filth owner, thickness and two-target Clean job with paid work',()=>{
 const ctx=context(),w=ctx.w,p=w.pawns[0]!,a={x:p.x,z:p.z},b={x:p.x+1,z:p.z};
 p.priorities.clean=1;w.home=[ctx.index(a),ctx.index(b)].sort((x,y)=>x-y);
 for(const c of [a,b])w.tiles[ctx.index(c)]={terrain:'grass',floor:'wood-planks'};
 for(const [id,cell,thickness] of [['AnimalTrace1',a,2],['AnimalTrace2',b,1]] as const){
  ctx.map.things.push(readThing(parseXml(`<thing Class="Filth"><def>Filth_AnimalFilth</def><id>${id}</id><pos>${raw(ctx,cell)}</pos><thickness>${thickness}</thickness><growTick>${ctx.save.ticksGame-200}</growTick><disappearAfterTicks>2750000</disappearAfterTicks></thing>`)));
 }
 importRwsFilth(ctx);const ids=['AnimalTrace1','AnimalTrace2'].map(id=>ctx.thingIds.get(id)!);
 expect(ids.every(Number.isSafeInteger)).toBe(true);
 expect(w.filth!.items.filter(f=>f.kind==='animal-filth')).toMatchObject([{id:ids[0],...a,thickness:2,expiresAfterCore:2750000},{id:ids[1],...b,thickness:1,expiresAfterCore:2750000}]);
 sourceJob(ctx,p,'<def>Clean</def><targetA>Thing_AnimalTrace1</targetA><targetQueueA><li>Thing_AnimalTrace2</li></targetQueueA>','<curToilIndex>4</curToilIndex><cleaningWorkDone>15</cleaningWorkDone>');
 importActiveJobs(ctx);expect(p.cleaning).toEqual({targets:ids,forced:false,phase:'clean',progress:15});expect(p.state).toBe('working');check(ctx);
 const rawSave=serializeWorld(w),reloaded=deserializeWorld(rawSave);expect(serializeWorld(reloaded)).toEqual(rawSave);
 stepWorld(w,100);stepWorld(reloaded,100);expect(w.filth!.items.some(f=>ids.includes(f.id))).toBe(false);expect(w.filth!.cleaned).toBe(2);expect(serializeWorld(reloaded)).toEqual(serializeWorld(w));check(ctx);
});
