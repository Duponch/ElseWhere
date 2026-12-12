import {expect,test} from 'vitest';
import {foodMoodOptimality} from '../src/sim/food-ingestion-thoughts.ts';
import {foodScore,pileFoodScore,pasteFoodScore,selectFood,foodSearchGoals} from '../src/sim/food-selection.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {blockedCells,reachableCells,interactionGoals} from '../src/sim/pathfinding.ts';
import {rememberIngestionAt} from '../src/sim/wellbeing.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {planPasteRequest} from '../src/sim/nutrient-paste.ts';
import {newGroupForageRevision256} from '../src/sim/group-forage-state-256.ts';
import {emptyGroupLedger} from '../src/sim/group-loading.ts';
import {openGroupReorganization} from '../src/sim/group-reorganization-balance.ts';
import {ingestGroupFood256,type GroupFoodOwner256} from '../src/sim/group-foraged-ingestion-256.ts';
import {medicalCamp} from './scenarios/health.ts';
import {pasteCamp} from './helpers/nutrient-paste-v282.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn} from '../src/sim/types.ts';

const ordinary={traits:[]},ascetic={traits:['ascetic'] as Pawn['traits']},cannibal={traits:['cannibal'] as Pawn['traits']};

test('ordinary Core optimality includes the inherited meal offset and each mood-curve contribution',()=>{
 expect(foodScore('simple-meal',0)).toBe(16);
 expect(foodScore('fine-meal',0)).toBe(56);expect(foodScore('lavish-meal',0)).toBe(112);
 expect(foodScore('survival-meal',0)).toBe(-5);expect(foodScore('pemmican',0)).toBe(6);
 expect(foodScore('rice',0)).toBe(-82);expect(foodScore('kibble',0)).toBeCloseTo(-1270/9,12);
 expect(foodMoodOptimality(-20)).toBeCloseTo(-1400/9,12);
 expect(foodMoodOptimality(-15)).toBeCloseTo(-1150/9,12);
 expect(foodScore('lavish-meal',17,ordinary)).toBe(95);
});

test('Ascetic removes taste while preserving definition offsets and paste’s distinct default thought',()=>{
 for(const item of ['fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal'] as const)
  expect(foodScore(item,0,ascetic)).toBe(16);
 expect(foodScore('rice',0,ascetic)).toBe(0);expect(foodScore('kibble',0,ascetic)).toBeCloseTo(-30,12);
 expect(foodScore('nutrient-paste-meal',0,ascetic)).toBe(-49);
 const w=medicalCamp(),p=w.pawns[0]!;p.traits=['ascetic'];p.memories=[];
 for(const food of ['rice','fine-meal','lavish-meal','kibble'] as const)rememberIngestionAt(p,w.tick,{food,raw:food==='rice'});
 expect(p.memories).toEqual([]);
});

test('human meat and its actual ingredient provenance affect ordinary and cannibal rankings independently of taste',()=>{
 expect(foodScore('human-meat',0,ordinary)).toBeCloseTo(-82-1400/9,12);
 expect(foodScore('human-meat',0,cannibal)).toBe(160);
 expect(foodScore('fine-meal',0,ordinary,true)).toBeCloseTo(56-1150/9,12);
 expect(foodScore('fine-meal',0,cannibal,true)).toBe(176);
 expect(foodScore('fine-meal',0,ascetic,true)).toBeCloseTo(16-1150/9,12);
 const w=medicalCamp(),p=w.pawns[0]!;p.traits=['cannibal'];p.memories=[];
 rememberIngestionAt(p,w.tick,{food:'human-meat',raw:true});
 expect(p.memories).toEqual([]);expect(p.roomMemories).toContainEqual(expect.objectContaining({kind:'ate-human-raw-cannibal'}));
});

test('ground selection and its search goals use the eater; an assistant’s traits do not replace the patient’s',()=>{
 const w=medicalCamp(2),[getter,patient]=w.pawns as [Pawn,Pawn];Object.assign(getter,{x:10,z:10,traits:['cannibal']});patient.traits=[];
 addMaterial(w,'food',1,{type:'ground',x:11,z:10},'simple-meal');
 addMaterial(w,'food',20,{type:'ground',x:10,z:11},'human-meat');
 const human=w.piles.find(p=>p.item==='human-meat')!,meal=w.piles.find(p=>p.item==='simple-meal')!;
 const reach=reachableCells(w,getter,blockedCells(w),new Set()),before=JSON.stringify(w);
 expect(selectFood(w,getter,w.piles,reach)?.id).toBe(human.id);
 expect(foodSearchGoals(w,getter,w.piles)).toEqual(interactionGoals(w,[{x:10,z:11}]));
 expect(selectFood(w,getter,w.piles,reach,patient)?.id).toBe(meal.id);
 getter.traits=[];patient.traits=['cannibal'];
 expect(selectFood(w,getter,w.piles,reach,patient)?.id).toBe(human.id);
 getter.traits=['cannibal'];patient.traits=[];
 expect(JSON.stringify(w)).toBe(before);
});

test('carried food competes using the original eater’s traits without acquiring an ingestion memory early',()=>{
 const w=medicalCamp(),p=w.pawns[0]!;Object.assign(p,{x:10,z:10,hunger:20,traits:['cannibal']});
 addMaterial(w,'food',20,{type:'pawn',pawnId:p.id},'human-meat');
 addMaterial(w,'food',1,{type:'ground',x:11,z:10},'lavish-meal');refreshStock(w);
 const held=w.piles.find(pile=>pile.owner.type==='pawn')!;
 stepWorld(w);
 expect(p.need).toMatchObject({kind:'eat',sourcePileId:held.id});
 expect(p.roomMemories?.some(m=>m.kind==='ate-human-raw-cannibal')).not.toBe(true);
});

test('paste prediction follows the admitted ingredients and the actual eater without consuming them',()=>{
 const {world:w,dispenserId,hopperId}=pasteCamp(0),p=w.pawns[0]!,hopper=w.structures.find(s=>s.id===hopperId)!;
 addMaterial(w,'food',6,{type:'ground',x:hopper.x,z:hopper.z},'human-meat');
 const request=planPasteRequest(w,p,w.structures.find(s=>s.id===dispenserId)!);
 expect(request).toBeDefined();const before=JSON.stringify(w);
 expect(pasteFoodScore(w,request!,3,cannibal)).toBe(68);
 expect(pasteFoodScore(w,request!,3,ordinary)).toBeCloseTo(-52-1150/9,12);
 expect(JSON.stringify(w)).toBe(before);
});

// Before 585 the caravan choice followed the eater's map optimality; from 585
// it follows CaravanPawnsNeedsUtility.GetFoodScore, preferability only for a
// humanlike, so a cannibal takes the simple meal (8) before raw human meat (4).
test.each([584,SCHEMA_VERSION])('actual travelling inventory keeps provenance and selects the food at %i',version=>{
 const w=medicalCamp(),p=w.pawns[0]!;(w as {schemaVersion:number}).schemaVersion=version;p.traits=['cannibal'];p.hunger=0;w.pawns=[];
 const items:MaterialPile[]=[
  {id:w.nextId++,kind:'food',item:'simple-meal',quantity:1,owner:{type:'inventory',pawnId:p.id}},
  {id:w.nextId++,kind:'food',item:'human-meat',quantity:30,owner:{type:'inventory',pawnId:p.id}},
 ];
 const g:GroupFoodOwner256={id:1,phase:'at-site',members:[p],items,startedAt:w.tick,departedAt:w.tick,lastPersonalTick:w.tick,
  destination:1,tile:1,route:[1],segment:null,paused:false,stop:{kind:'at-site'},entry:{x:0,z:0},ledger:emptyGroupLedger(),
  baseline:{food:0,silver:0,cargo:{cloth:0,'muffalo-wool':0},medicine:0,component:0},
  travel:{revision:1,tickDelta:0,forage:newGroupForageRevision256(items)}};
 g.reorganization=openGroupReorganization(g,[],w.tick,[]);w.group=g;
 const before=items[1]!.quantity;
 // This prepared owner declares its own exact Core endpoint. A selected
 // map's frontier is not authority for an off-map ingestion.
 const coreAt299=g.lastPersonalTick*10;
 ingestGroupFood256(w,g,p,{coreAt299,random:()=>.999,notice:()=>{}});
 if(version>=585){
  expect(g.items.find(i=>i.item==='simple-meal')?.quantity).toBeUndefined();
  expect(g.items.find(i=>i.item==='human-meat')!.quantity).toBe(before);
 }else{
  expect(g.items.find(i=>i.item==='simple-meal')?.quantity).toBe(1);
  expect(g.items.find(i=>i.item==='human-meat')!.quantity).toBeLessThan(before);
  expect(p.roomMemories).toContainEqual(expect.objectContaining({kind:'ate-human-raw-cannibal'}));
 }
 expect(p.lastIngestAtCore299).toBe(coreAt299);
});

test('imminent spoilage keeps its independent twelve-point bonus for the same actual eater',()=>{
 const w=medicalCamp(),p=w.pawns[0]!;p.traits=['cannibal'];
 const pile:MaterialPile={id:w.nextId++,kind:'food',item:'human-meat',quantity:1,owner:{type:'inventory',pawnId:p.id},rot:{progress:9001,atTick:w.tick}};
 expect(pileFoodScore(w,pile,3,p)).toBe(169);
 expect(pileFoodScore(w,pile,3,ordinary)).toBeCloseTo(-82-1400/9+9,12);
});
