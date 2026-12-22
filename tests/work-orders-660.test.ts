import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {animalSpecies,faunaBiome} from '../src/sim/animal-species.ts';
import {newFermentationState265} from '../src/sim/fermentation-state-265.ts';
import {newBuildingFuel} from '../src/sim/fuel.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {isForcedPersonalAnimalOrder378} from '../src/sim/personal-animal-orders-378.ts';
import {queryOrderOptions} from '../src/sim/player-orders.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {isForcedWorkOrder660,WORK_ORDER_LABELS_660,type WorkOrderCommand660,type WorkOrderGiver660} from '../src/sim/work-order-state-660.ts';
import {queryWorkOrders660} from '../src/sim/work-orders-660.ts';
import type {Cell,Pawn,Structure,World} from '../src/sim/types.ts';
import {huntingCamp} from './scenarios/hunting.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {recruitmentUiFixture} from './scenarios/prison-camp.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {deepDrillingCamp} from './helpers/deep-drilling-v280.ts';
import {pasteCamp} from './helpers/nutrient-paste-v282.ts';
import {cleanlinessCamp,enclosedRoom} from './scenarios/cleanliness.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {addFilth} from '../src/sim/filth.ts';
import {initializeSnowSurface,setSnowDepth} from '../src/sim/snow-surface.ts';
import {initialGrave} from '../src/sim/burial.ts';
import {funeralFixture} from './scenarios/hygiene-ui.ts';

const valid=(w:World)=>expect(validateWorld(w).join(' | '),`tick ${w.tick}`).toBe('');
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
const rows=(w:World,p:Pawn,c:Cell)=>queryWorkOrders660(w,p.id,{x:c.x,z:c.z});
const row=(w:World,p:Pawn,c:Cell,giver:WorkOrderGiver660)=>rows(w,p,c).find(r=>r.command.type==='order-work-660'&&r.command.giver===giver);
/** Every work type on, nothing personal in the way. */
function able(p:Pawn,value=1){
 delete p.background;delete p.traits;delete p.health;for(const k of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[k]=value;
 Object.assign(p,{hunger:100,rest:100,mood:90,planCooldown:0,needCooldown:0});p.recreation.level=100;
}
function order(w:World,p:Pawn,c:Cell,giver:WorkOrderGiver660){
 const before=serializeWorld(w),found=row(w,p,c,giver);
 expect(serializeWorld(w),'the menu reads only').toBe(before);
 expect(found,JSON.stringify(rows(w,p,c))).toMatchObject({enabled:true});
 expect(applyCommand(w,found!.command as WorkOrderCommand660)).toEqual({ok:true});
 expect(p.workOrder660?.giver).toBe(giver);expect(isForcedWorkOrder660(p)).toBe(true);valid(w);
}
/** Runs the ordered task to its end, once straight and once through a save. */
function finish(w:World,p:Pawn,done:(w:World)=>boolean,max=3000){
 let copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 for(let i=0;i<max&&!done(w);i++){stepWorld(w);stepWorld(copy);if(i%40===0){valid(w);copy=reload(copy);}}
 expect(done(w),JSON.stringify({tick:w.tick,state:p.state,mark:p.workOrder660,haul:p.haul,ward:p.ward})).toBe(true);
 stepWorld(w,3);stepWorld(copy,3);expect(serializeWorld(copy)).toBe(serializeWorld(w));valid(w);
}
function pasture(species:'dromedary'|'muffalo'='dromedary'){
 const w=huntingCamp(),p=w.pawns[0]!,other=w.pawns[1]!,a=w.wildlife!.animals[0]!;
 w.pawns=[p,other];w.resources=[];w.piles=[];w.jobs=[];w.structures=[];w.wildlife!.animals=[a];w.deterioration!.lastTick=w.tick;
 const biome=faunaBiome('arid-shrubland',false),full=w.width*w.height*biome.animalDensity/10000;
 w.wildlife!.profile='biome-herbivores-v1';
 w.wildlife!.population={biome:biome.id,fullTargetWeight:full,targetWeight:full*biome.entries.reduce((n,e)=>n+e.commonality,0)/biome.totalCommonality,nextCheck:w.tick+100,checks:0,arrivals:0};
 for(const q of w.pawns){able(q,0);q.skills.animals={level:20,xp:0,dailyXp:0,passion:0};}
 Object.assign(p,{x:4,z:10,path:[]});Object.assign(other,{x:4,z:14,path:[]});p.priorities.handle=1;
 delete a.growthTracker;delete a.ageCoreRemainder;delete a.wander;
 Object.assign(a,{species,sex:'female',ageTicks:adultAgeTicks(species),x:9,z:10,food:animalSpecies(species).nutrition,rest:1,state:'idle',path:[],motion:undefined,nextDecision:w.tick+80});
 a.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+45000,lastTraining:w.tick,productFullness:1};
 refreshStock(w);return {w,p,other,a};
}

test('milking a clicked animal: ordered, forced, saved half-way, and done',()=>{
 const {w,p,a}=pasture();
 expect(row(w,p,{x:20,z:20},'Milk')).toBeUndefined();
 order(w,p,a,'Milk');expect(p.animalHandling?.kind).toBe('milk');expect(isForcedPersonalAnimalOrder378(p)).toBe(true);
 expect(row(w,p,a,'Milk')).toMatchObject({enabled:false,reason:'Ce colon s’en occupe déjà.'});
 finish(w,p,w=>w.piles.some(q=>q.item==='milk')&&!w.pawns[0]!.animalHandling);
 expect(p.workOrder660).toBeUndefined();expect(row(w,p,a,'Milk')).toBeUndefined();
});

test('Core’s refusals, in its order: incapable, already doing it, priority 0, area',()=>{
 const {w,p,a}=pasture();
 p.priorities.handle=0;expect(row(w,p,a,'Milk')).toMatchObject({enabled:false,reason:'Ce travail est désactivé dans le tableau Travail.'});
 const refused=serializeWorld(w);expect(applyCommand(w,row(w,p,a,'Milk')!.command).ok).toBe(false);expect(serializeWorld(w)).toBe(refused);
 p.priorities.handle=1;p.draft={target:null,queue:[]} as unknown as Pawn['draft'];expect(rows(w,p,a)).toEqual([]);delete p.draft;
 w.allowedAreas=[{id:1,name:'Zone',cells:[10*w.width+4]}] as unknown as World['allowedAreas'];p.allowedAreaId=1;
 expect(row(w,p,a,'Milk')?.enabled).toBe(false);
});

test('an order takes the target from another colonist, who loses the job (Reserve with playerForced)',()=>{
 const {w,p,other,a}=pasture();other.priorities.handle=1;p.priorities.handle=1;
 order(w,other,a,'Milk');
 const found=row(w,p,a,'Milk');expect(found).toMatchObject({enabled:true});expect(found!.label).toContain(`(réservé par ${other.name})`);
 expect(applyCommand(w,found!.command)).toEqual({ok:true});
 expect(other.animalHandling).toBeUndefined();expect(other.workOrder660).toBeUndefined();expect(p.animalHandling?.animalId).toBe(a.id);valid(w);
});

test('a queued order waits for the current one, keeps its name and starts by itself',()=>{
 const {w,p,a}=pasture(),cow={...structuredClone(a),id:w.nextId++,x:12,z:14};w.wildlife!.animals.push(cow);valid(w);
 order(w,p,a,'Milk');
 const next=row(w,p,cow,'Milk')!.command as WorkOrderCommand660;
 expect(applyCommand(w,{type:'queue-order-378',order:next})).toEqual({ok:true});expect(p.orderedQueue378).toEqual([next]);valid(w);
 expect(WORK_ORDER_LABELS_660[next.giver]).toBe('Traire');
 // The menu of another colonist says who has it in his queue.
 const seen=queryOrderOptions(w,w.pawns[1]!.id,cow,false).find(o=>o.work660);expect(seen?.enabled??false).toBe(false);
 finish(w,p,w=>w.wildlife!.animals.every(b=>(b.domestic?.productFullness??1)<.5));
 expect(p.orderedQueue378).toBeUndefined();
});

test('prison: talk, too soon, meal, release and execution from the menu',()=>{
 const make=()=>{const f=recruitmentUiFixture(),w=f.world,[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];for(const q of [a,b])able(q,0);Object.assign(a,{x:18,z:10});a.skills.social={level:12,xp:0,dailyXp:0,passion:0};a.priorities.warden=1;valid(w);return {w,a,c};};
 {const {w,a,c}=make();expect(applyCommand(w,{type:'prisoner-mode',patientId:c.id,mode:'recruit'})).toEqual({ok:true});order(w,a,c,'ChatWithPrisoner');finish(w,a,w=>!w.pawns[0]!.ward);
  expect(row(w,a,c,'ChatWithPrisoner')).toMatchObject({enabled:false,reason:'Ce prisonnier a déjà reçu une visite trop récemment.'});}
 {const {w,a,c}=make();c.hunger=20;order(w,a,c,'DeliverFoodToPrisoner');expect(a.ward?.kind).toBe('food');finish(w,a,w=>!w.pawns[0]!.ward);}
 {const {w,a,c}=make();expect(row(w,a,c,'ReleasePrisoner')).toBeUndefined();expect(applyCommand(w,{type:'prisoner-mode',patientId:c.id,mode:'release'})).toEqual({ok:true});order(w,a,c,'ReleasePrisoner');expect(a.rescue?.release).toBeTruthy();}
 {const {w,a,c}=make();expect(applyCommand(w,{type:'prisoner-mode',patientId:c.id,mode:'execute'})).toEqual({ok:true});
  a.traits=undefined;order(w,a,c,'DoExecution');finish(w,a,w=>w.pawns.some(q=>q.state==='dead'));}
});

test('drill and scanner: silent without ore, refused while unpowered, research never ordered',()=>{
 const f=deepDrillingCamp(),w=f.world,p=w.pawns[0]!,drill=w.structures.find(s=>s.id===f.drillId)!,scanner=w.structures.find(s=>s.id===f.scannerId)!;
 for(const q of w.pawns)able(q,0);p.priorities.mine=1;p.priorities.research=1;
 order(w,p,drill,'Drill');expect(p.deepWork?.structureId).toBe(drill.id);
 order(w,p,scanner,'GroundPenetratingScan');expect(p.deepWork?.structureId).toBe(scanner.id);
 scanner.power!.on=false;drill.power!.on=false;
 expect(row(w,p,drill,'Drill')).toBeUndefined();expect(row(w,p,scanner,'GroundPenetratingScan')).toMatchObject({enabled:false});
 const bench:Structure={id:w.nextId++,kind:'research-bench',x:20,z:20,orientation:0,footprint:'standard',material:'wood'};w.structures.push(bench);w.research!.project='smithing' as never;
 const search=row(w,p,bench,'Research');expect(search?.enabled??false).toBe(false);if(search)expect(search.reason).toContain('ne peut pas être imposée');
});

test('hopper, fermenting barrel, merge and egg box deliveries start on the clicked building',()=>{
 {const f=pasteCamp(40),w=f.world,p=w.pawns[0]!;p.priorities.haul=1;const hopper=w.structures.find(s=>s.id===f.hopperId)!;
  order(w,p,hopper,'CookFillHopper');expect(p.haul?.destination).toEqual({type:'hopper',structureId:hopper.id});finish(w,p,w=>w.piles.some(q=>q.owner.type==='ground'&&q.owner.x===hopper.x&&q.owner.z===hopper.z));}
 {const w=deconstructionCamp(1),p=w.pawns[0]!;able(p,0);p.priorities.haul=1;w.piles=[];w.jobs=[];Object.assign(p,{x:10,z:10});
  const barrel:Structure={id:w.nextId++,kind:'fermenting-barrel',x:14,z:10,orientation:0,footprint:'standard',material:'wood',fermentation:newFermentationState265()};w.structures.push(barrel);
  expect(row(w,p,barrel,'FillFermentingBarrel')).toMatchObject({enabled:false,reason:'Aucun moût libre et accessible.'});
  addMaterial(w,'wort',25,{type:'ground',x:11,z:12},'wort');refreshStock(w);
  order(w,p,barrel,'FillFermentingBarrel');finish(w,p,w=>w.structures.find(s=>s.id===barrel.id)!.fermentation!.wort===25);
  barrel.fermentation!.progress=1;order(w,p,barrel,'TakeBeerOutOfFermentingBarrel');finish(w,p,w=>w.piles.some(q=>q.item==='beer'));}
 {const w=deconstructionCamp(1),p=w.pawns[0]!;able(p,0);p.priorities.haul=1;w.piles=[];w.jobs=[];Object.assign(p,{x:10,z:14});
  expect(applyCommand(w,{type:'area',action:'stockpile',from:{x:12,z:12},to:{x:13,z:12}}).ok).toBe(true);
  addMaterial(w,'wood',20,{type:'ground',x:12,z:12},'wood');refreshStock(w);
  expect(row(w,p,{x:12,z:12},'HaulMerge')).toMatchObject({enabled:false});
  addMaterial(w,'wood',30,{type:'ground',x:13,z:12},'wood');refreshStock(w);
  order(w,p,{x:12,z:12},'HaulMerge');finish(w,p,w=>w.piles.filter(q=>q.item==='wood').length===1);}
});

test('designated service, paint, filth and snow on the clicked cell',()=>{
 const w=deconstructionCamp(1),p=w.pawns[0]!;able(p,0);p.priorities.basic=1;p.priorities.clean=1;w.piles=[];w.jobs=[];Object.assign(p,{x:16,z:16});
 const stove:Structure={id:w.nextId++,kind:'fueled-stove',material:'steel',x:19,z:16,orientation:0,footprint:'standard',fuel:{...newBuildingFuel('fueled-stove'),ticks:1500},bills:[]};w.structures.push(stove);
 expect(row(w,p,stove,'EjectFuel')).toBeUndefined();
 expect(applyCommand(w,{type:'service-order',kind:'eject-fuel',targetId:stove.id,enabled:true}).ok).toBe(true);
 order(w,p,stove,'EjectFuel');finish(w,p,w=>!w.pawns[0]!.serviceTask439);expect(stove.fuel!.ticks).toBe(0);
 const wall:Structure={id:w.nextId++,kind:'wall',x:21,z:18,orientation:0,footprint:'standard',material:'wood',paint438:'Structure_Red'};w.structures.push(wall);
 expect(applyCommand(w,{type:'surface-paint',target:'building',ids:[wall.id]})).toMatchObject({ok:true});
 p.priorities.basic=0;for(const k of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[k]=1;
 order(w,p,wall,'RemovePaintBuilding');finish(w,p,w=>!w.structures.find(s=>s.id===wall.id)!.paint438);
});

test('the mark is refused before schema 660, removed by the older form and ends with its task',()=>{
 const {w,p,a}=pasture();order(w,p,a,'Milk');
 const raw=JSON.parse(serializeWorld(w)) as Record<string,unknown>;(raw as {schemaVersion:number}).schemaVersion=659;
 expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
 const bad=JSON.parse(serializeWorld(w)) as {pawns:{workOrder660?:unknown}[]};bad.pawns[0]!.workOrder660={...(bad.pawns[0]!.workOrder660 as object),extra:1};
 expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
 const back=deserializeWorld(asOldSchema(serializeWorld(w),659));expect(back.pawns[0]!.workOrder660).toBeUndefined();valid(back);
 expect(applyCommand(w,{type:'clear-orders',pawnId:p.id})).toEqual({ok:true});expect(p.animalHandling).toBeUndefined();expect(p.workOrder660).toBeUndefined();valid(w);
});

test('filth, snow and the whole room: age and home area count, priority 0 does not stop the room order',()=>{
 const w=cleanlinessCamp(1),p=w.pawns[0]!,r=enclosedRoom(w,{x:10,z:10});able(p,0);p.priorities.clean=1;Object.assign(p,{x:11,z:11});
 w.home=[...r.cells].sort((a,b)=>a-b);addFilth(w,{x:13,z:13},'blood');addFilth(w,{x:12,z:13},'vomit');
 expect(row(w,p,{x:13,z:13},'CleanFilth')).toBeUndefined();
 p.priorities.clean=0;stepWorld(w,61);p.priorities.clean=1;
 const seen=rows(w,p,{x:13,z:13});expect(seen.at(-1)).toMatchObject({command:{type:'clean-room'},enabled:true,low:true});expect(seen.at(-1)!.label).toContain('Nettoyer cette pièce');
 p.priorities.clean=0;expect(row(w,p,{x:13,z:13},'CleanFilth')).toMatchObject({enabled:false});expect(rows(w,p,{x:13,z:13}).at(-1)).toMatchObject({command:{type:'clean-room'},enabled:true});
 expect(applyCommand(w,{type:'clean-room',pawnId:p.id,x:13,z:13})).toMatchObject({ok:true});valid(w);expect(p.cleaning?.targets).toHaveLength(2);
 for(let i=0;i<600&&w.filth!.items.some(f=>f.kind!=='dirt');i++)stepWorld(w);expect(w.filth!.items.some(f=>f.kind!=='dirt')).toBe(false);valid(w);
});

test('snow in the snow-clearing area is cleared from the clicked cell',()=>{
 const w=deconstructionCamp(1),p=w.pawns[0]!;able(p,0);p.priorities.clean=1;Object.assign(p,{x:10,z:14});w.structures=[];w.piles=[];w.jobs=[];
 initializeSnowSurface(w);const i=14*w.width+12;setSnowDepth(w,i,.6);
 expect(row(w,p,{x:12,z:14},'CleanClearSnow')).toBeUndefined();w.snowClearArea=[i];
 order(w,p,{x:12,z:14},'CleanClearSnow');expect(p.cleaning?.snowCell).toBe(i);finish(w,p,w=>!w.pawns[0]!.cleaning);
});

test('training and burial from the menu',()=>{
 {const f=animalHaulingCamp459(),w=f.world,p=f.handler,dog=f.animal;
  expect(row(w,p,dog,'Train')).toBeUndefined();
  expect(applyCommand(w,{type:'animal-training',animalId:dog.id,skill:'haul',wanted:true})).toMatchObject({ok:true});
  p.skills.animals!.level=0;const low=row(w,p,dog,'Train');p.skills.animals!.level=20;
  if(low&&!low.enabled)expect(low.reason).toContain('Animaux');
  order(w,p,dog,'Train');expect(p.animalHandling?.kind).toBe('gather-training-food');const since=p.workOrder660!.startedAt;
  // The order goes on by itself once the food is in hand, then ends with the session.
  finish(w,p,w=>w.pawns[0]!.animalHandling?.kind==='train');expect(p.workOrder660).toMatchObject({giver:'Train',startedAt:since});finish(w,p,w=>!w.pawns[0]!.animalHandling);expect(p.workOrder660).toBeUndefined();
  expect(row(w,p,dog,'Train')).toMatchObject({enabled:false,reason:'Une séance a eu lieu trop récemment.'});}
 {const {w,actor,other,body}=funeralFixture();other.priorities.haul=0;actor.priorities.haul=1;const tomb=fixtureBuilding(w,'grave',22,16) as Structure;tomb.grave=initialGrave();
  const bury=rows(w,actor,body).find(r=>r.command.type==='order-bury');expect(bury).toMatchObject({enabled:true,label:`Enterrer ${body.name}`});
  expect(queryOrderOptions(w,actor.id,{x:body.x,z:body.z},false).some(o=>o.work660?.type==='order-bury')).toBe(true);
  expect(applyCommand(w,bury!.command)).toMatchObject({ok:true});for(let i=0;i<2500&&tomb.grave!.corpseId===undefined;i++)stepWorld(w);expect(tomb.grave!.corpseId).toBeDefined();}
});

test('a drafted colonist repairs outside the home area, whatever the Work tab says, and stays drafted',()=>{
 const w=deconstructionCamp(2),[p,other]=w.pawns as [Pawn,Pawn];for(const q of [p,other])able(q,0);w.structures=[];w.piles=[];w.jobs=[];delete w.home;
 Object.assign(p,{x:10,z:10});Object.assign(other,{x:10,z:20});
 const wall:Structure={id:w.nextId++,kind:'wall',x:14,z:10,orientation:0,footprint:'standard',material:'wood',damage:12};w.structures.push(wall);
 expect(row(w,p,wall,'Repair')).toBeUndefined();
 expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true})).toMatchObject({ok:true});
 const seen=queryOrderOptions(w,p.id,{x:14,z:10},false).filter(o=>o.work660);expect(seen).toHaveLength(1);expect(seen[0]).toMatchObject({label:'Réparer',enabled:true});
 order(w,p,wall,'Repair');finish(w,p,w=>!w.structures[0]!.damage);expect(p.draft).toBeDefined();expect(p.draftedWork660).toBeUndefined();
 // A move ends the repair; the save of an older schema knows neither field.
 wall.damage=30;order(w,p,wall,'Repair');stepWorld(w,30);const old=deserializeWorld(asOldSchema(serializeWorld(w),659));expect(old.pawns[0]!.draftedWork660).toBeUndefined();valid(old);
 expect(applyCommand(w,{type:'draft-move',pawnIds:[p.id],target:{x:5,z:5},queue:false})).toMatchObject({ok:true});expect(p.draftedWork660).toBeUndefined();valid(w);
});

test('a drafted colonist flicks a switch already marked for it (WorkGiver_Flick.canBeDoneWhileDrafted)',()=>{
 const w=deconstructionCamp(1),p=w.pawns[0]!,lever:Structure={id:w.nextId++,kind:'power-switch',x:6,z:6,orientation:0,footprint:'standard',material:'steel',power:{...newPowerState('power-switch'),switchOn:true}};
 able(p);w.structures.push(lever);expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true})).toMatchObject({ok:true});
 expect(row(w,p,lever,'Flick')).toBeUndefined();expect(applyCommand(w,{type:'power-flick',structureId:lever.id,on:false})).toMatchObject({ok:true});
 order(w,p,lever,'Flick');finish(w,p,w=>w.structures[0]!.power!.switchOn===false);
 expect(p.draft).toBeDefined();expect(p.draftedWork660).toBeUndefined();expect(w.jobs).toEqual([]);
});
