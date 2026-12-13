import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {fixtureMechanoid} from './scenarios/mechanoid-combat-v213.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {damageMechanoidWithBullet} from '../src/sim/mechanoid-impact.ts';
import {advanceMechanoidCorpses} from '../src/sim/mechanoid-corpse.ts';
import {animalItemDiet256} from '../src/sim/animal-diet-v256.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {groupCaravanPileMass256} from '../src/sim/group-caravan-mass-256.ts';
import {CARAVAN_TOO_HEAVY_590,bestAnimalCarrier590} from '../src/sim/caravan-mass-590.ts';
import {caravanAnimalFoodScore590} from '../src/sim/caravan-corpse-food-590.ts';
import {SCHEMA_590} from '../src/sim/schema-590.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

// Declared preparation, as in caravan-objects-587: a 48² camp of three
// colonists with, in the home area, a freshly dead hare, the carcass of a
// lancer shot through the brain and survival meals; a tame muffalo or a
// Labrador made by the fresh animal constructor joins when asked.
// Formation, hauling, departure, travel and meals are the real commands and
// the real engine. The current schema plays the 590 rules, 589 does not.
const NEW=SCHEMA_VERSION,OLD=SCHEMA_590-1;
function camp(version:number,animal?:'muffalo'|'dog',meals=9){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;p.priorities.handle=1;}
 if(meals)addMaterial(w,'food',meals,{type:'ground',x:24,z:24},'survival-meal');
 const hareId=w.nextId++,health={...createMedicalRecord(w.tick),body:'hare' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
 appendPileEntries(w.piles,{id:hareId,item:'hare-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x:23,z:24},corpse:{animalId:hareId,species:'hare',sex:'female',ageTicks:adultAgeTicks('hare'),health},rot:{progress:0,atTick:w.tick}});
 const m=fixtureMechanoid(w,25,24);m.mechKind='lancer';
 damageMechanoidWithBullet(w,m,{damage:100,part:'lancer-brain'},w.tick*10,3);expect(m.state).toBe('dead');advanceMechanoidCorpses(w);
 let beast:WildAnimal|undefined;
 if(animal){
  const made=constructFreshInitialWildAnimal256({fact:animal==='muffalo'?INITIAL_ANIMAL_FACTS_256.Muffalo:INITIAL_ANIMAL_FACTS_256.LabradorRetriever,id:w.nextId,cell:{x:22,z:22},tick:w.tick,random:new WorldGenerationRandom(w.seed)});
  if(made.status!=='ready')throw Error('Declared animal construction blocked: '+made.reason);
  beast=made.animal;w.nextId++;delete beast.health;beast.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
  enableWildlife(w,0);w.wildlife!.animals.push(beast);
 }
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 const pile=(id:number)=>w.piles.find(p=>p.id===id)!;
 return {w,ids:w.pawns.map(p=>p.id),beast,hare:pile(hareId),lancer:pile(m.id),meals:w.piles.find(p=>p.item==='survival-meal')};
}
type Camp=ReturnType<typeof camp>;
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const start=(f:Camp,objects:readonly MaterialPile[],memberIds=f.ids)=>applyCommand(f.w,{type:'group-start',originMapId:0,memberIds,animalIds:f.beast?[f.beast.id]:[],sources:[...f.meals?[{pileId:f.meals.id,quantity:f.meals.quantity}]:[],...objects.map(p=>({pileId:p.id,quantity:1}))],destination:52});
const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};
type Away={id:number;members:Pawn[];items:MaterialPile[];animalOwners?:{members:WildAnimal[]};reorganization?:{inventoryEffects?:Record<string,number>}};
// validateWorld only accepts the current schema: an older world is played, not validated.
function depart(f:Camp):{group:Away;rt:GroupCampaignRuntime256} {
 const check=f.w.schemaVersion===NEW;let rt=runtime(f.w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(f.w,1,undefined,rt);departed=!preparing(f.w)&&!!f.w.worldGroups?.groups.length;if(i%500===0){rt=runtime(f.w);if(check)valid(f.w,`formation ${f.w.tick}`);}}
 expect(departed).toBe(true);if(check)valid(f.w,'departed');
 return {group:f.w.worldGroups!.groups[0]!.state as unknown as Away,rt};
}
const same=(w:World)=>{const copy=deserializeWorld(serializeWorld(w));expect(serializeWorld(copy)).toBe(serializeWorld(w));};

test('the caravan mass is pooled from 590: a carcass heavier than a colonist leaves whole on the pack animal',()=>{
 const lancerGrams=groupCaravanPileMass256(camp(NEW).lancer,true,NEW)!;
 expect(lancerGrams).toBeGreaterThan(35000);
 // 589 still checks carrier by carrier.
 const old=camp(OLD,'muffalo'),refused=start(old,[old.lancer]);expect(refused.ok).toBe(false);expect(refused.reason).toBe('source-or-carrier-capacity');
 // Dialog_FormCaravan: only the total is refused (one colonist, 35 kg).
 const alone=camp(NEW),heavy=start(alone,[alone.lancer],[alone.ids[0]!]);expect(heavy.ok).toBe(false);expect(heavy.reason).toBe(CARAVAN_TOO_HEAVY_590);
 valid(alone.w,'refused');
 // FindCarrier: the pack animal that is not over-encumbered takes the whole stack.
 const f=camp(NEW,'muffalo'),ok=start(f,[f.lancer]);expect(ok.ok,ok.reason).toBe(true);
 const plan=preparing(f.w)!;expect(plan.manifest.find(l=>l.pileId===f.lancer.id)).toMatchObject({quantity:1,animalCarrierId:f.beast!.id});
 const {group}=depart(f),carried=group.items.find(p=>p.id===f.lancer.id)!;
 expect(carried.owner).toMatchObject({type:'inventory',pawnId:f.beast!.id});expect(carried.mechCorpse).toBeDefined();
 expect(group.items.find(p=>p.item==='survival-meal')?.quantity).toBe(9);
 same(f.w);
},900_000);

test('the best pack animal is the least encumbered one that is not over-encumbered',()=>{
 expect(bestAnimalCarrier590([{pawnId:3,grams:50000,capacityGrams:40000},{pawnId:5,grams:20000,capacityGrams:40000},{pawnId:4,grams:10000,capacityGrams:20000}])?.pawnId).toBe(4);
 expect(bestAnimalCarrier590([{pawnId:3,grams:50000,capacityGrams:40000},{pawnId:5,grams:0,capacityGrams:0}])).toBeUndefined();
 // GetFoodScore for an animal: a fresh corpse (DesperateOnly) beats a meal.
 const f=camp(NEW);
 expect(caravanAnimalFoodScore590(f.hare)).toBeGreaterThan(1);expect(caravanAnimalFoodScore590(f.hare)).toBeLessThan(2);
 expect(caravanAnimalFoodScore590(f.meals!)).toBeLessThan(1);
});

test('a caravan dog eats a carried fresh corpse from 590, not the meals; 589 gives it a meal',()=>{
 for(const version of [NEW,OLD]){
  const f=camp(version,'dog'),dog=f.beast!;expect(animalItemDiet256(dog,'hare-corpse',true,version)).toBe(true);
  const ok=start(f,[f.hare]);expect(ok.ok,ok.reason).toBe(true);
  const {group,rt}=depart(f),hare=()=>group.items.find(p=>p.id===f.hare.id),meals=()=>group.items.filter(p=>p.item==='survival-meal').reduce((n,p)=>n+p.quantity,0);
  const member=group.animalOwners!.members.find(a=>a.id===dog.id)!;member.food=0;
  const fed=()=>member.food>0;
  for(let i=0;i<3000&&!fed();i++){for(const p of group.members)p.hunger=100;stepWorld(f.w,1,undefined,rt);}
  expect(fed(),String(version)).toBe(true);
  if(version===NEW){valid(f.w,'fed');same(f.w);
   expect(!hare()||!!hare()!.corpse!.consumedParts?.length).toBe(true);expect(meals()).toBe(9);
   if(!hare())expect(group.reorganization?.inventoryEffects?.['hare-corpse']).toBe(-1);
  }else{expect(hare()?.corpse?.consumedParts).toBeUndefined();expect(meals()).toBeLessThan(9);}
 }
},900_000);

test('a starving caravan member eats a carried fresh corpse from 590, with AteCorpse; a hungry one does not',()=>{
 const f=camp(NEW,undefined,0),ok=start(f,[f.hare]);expect(ok.ok,ok.reason).toBe(true);
 const {group,rt}=depart(f),hare=()=>group.items.find(p=>p.id===f.hare.id),eater=group.members[0]!;
 for(let i=0;i<600;i++){for(const p of group.members)p.hunger=10;stepWorld(f.w,1,undefined,rt);}
 expect(hare()?.corpse?.consumedParts).toBeUndefined();valid(f.w,'hungry');
 const eaten=()=>!hare()||!!hare()!.corpse!.consumedParts?.length;
 for(let i=0;i<3000&&!eaten();i++){eater.hunger=0;for(const p of group.members)if(p!==eater)p.hunger=100;stepWorld(f.w,1,undefined,rt);}
 expect(eaten()).toBe(true);expect(eater.hunger).toBeGreaterThan(0);
 expect(eater.roomMemories?.some(m=>m.kind==='ate-corpse')).toBe(true);
 if(!hare())expect(group.reorganization?.inventoryEffects?.['hare-corpse']).toBe(-1);
 valid(f.w,'eaten');same(f.w);
},900_000);
