import {expect,test} from 'vitest';
import {huntingCamp} from './scenarios/hunting.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import {adoptAsColonyAnimal,applyTaming,handlingFeedUnits,handlingProposal,handlingStepDuration,legacyHandlingFeedUnits,processHandling,startHandling,TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {checkRespectedMasterBond606,generateNecessaryName606,tryDevelopBondRelation606} from '../src/sim/animal-bonds.ts';
import {ANIMAL_BOND_SCHEMA} from '../src/sim/animal-bond-schema.ts';
import {STARTING_PET_NAME_FIRST_256} from '../src/sim/starting-pet-birth-256.ts';
import {actualAnimalName256} from '../src/sim/starting-pet-state-256.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {advanceLocalEggs256} from '../src/sim/animal-egg-local-v256.ts';
import {newbornGroupAnimal256} from '../src/sim/group-animal-biological-256.ts';
import {tamenessPeriod593} from '../src/sim/legacy-pets-593.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {thingHashOffset301} from '../src/sim/thing-interval-301.ts';
import {healthRandom} from '../src/sim/health.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types.ts';

const OLD=ANIMAL_BOND_SCHEMA-1;
/** The hunting camp's two colonists and a domestic Labrador (Advanced
 * trainability) built by the real constructor; the camp's hare stays wild. */
function scene(){
 const w=huntingCamp(),p=w.pawns[0]!,q=w.pawns[1]!,hare=w.wildlife!.animals[0]!;
 expect(hare.species).toBe('hare');
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.LabradorRetriever,id:w.nextId,cell:{x:6,z:10},tick:w.tick,random:new WorldGenerationRandom(w.seed)});
 if(made.status!=='ready')throw Error(made.reason);
 const a=made.animal;w.nextId++;delete a.health;
 a.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
 w.wildlife!.animals.push(a);
 return {w,p,q,a,hare};
}
const reload=(w:World)=>{expect(validateWorld(w)).toEqual([]);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);return raw;};

test('an animal joining the colony gets the first free numerical name of its kind, absent before the schema',()=>{
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(ANIMAL_BOND_SCHEMA);
 const {w,a,hare}=scene();
 // Pawn.GenerateNecessaryName: the label, then the first number no name uses.
 expect(generateNecessaryName606(w,a)).toBe('Labrador retriever 1');
 expect(a.startingPet).toEqual({revision:1,name:'Labrador retriever 1',numerical:true});
 adoptAsColonyAnimal(w,hare);
 expect(hare.startingPet).toMatchObject({numerical:true});expect(actualAnimalName256(hare)).toMatch(/ 1$/);
 // A named animal keeps its name; a wild one gets none.
 expect(generateNecessaryName606(w,a)).toBeUndefined();
 const twin=structuredClone(a);twin.id=w.nextId++;delete twin.startingPet;twin.x=7;
 expect(generateNecessaryName606(w,twin,[a])).toBe('Labrador retriever 2');
 const raw=reload(w);
 const old=deserializeWorld(asOldSchema(raw,OLD));expect(old.wildlife!.animals.every(x=>x.startingPet===undefined)).toBe(true);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(raw),OLD))).toThrow(/Invalid version605 save/);
 // Before the schema nobody is named.
 const before=scene();before.w.schemaVersion=OLD as World['schemaVersion'];
 expect(generateNecessaryName606(before.w,before.a)).toBeUndefined();expect(before.a.startingPet).toBeUndefined();
});

test('TryDevelopBondRelation: one draw when eligible, a name from the lexicon, the single bond slot',()=>{
 const {w,p,q,a,hare}=scene();generateNecessaryName606(w,a);
 const messages:string[]=[],emit=(m:string)=>messages.push(m);
 // A trainability below Intermediate refuses without drawing.
 adoptAsColonyAnimal(w,hare);let rng=w.rng;
 expect(tryDevelopBondRelation606(w,p,hare,1,emit)).toBe(false);expect(w.rng).toBe(rng);
 // A psychopath never bonds.
 p.traits=['psychopath'];expect(tryDevelopBondRelation606(w,p,a,1,emit)).toBe(false);expect(w.rng).toBe(rng);delete p.traits;
 expect(tryDevelopBondRelation606(w,p,a,1,emit)).toBe(true);expect(w.rng).not.toBe(rng);
 const pet=a.startingPet!;expect(pet).toMatchObject({revision:1,bondedPawnId:p.id});
 expect(pet.numerical).toBeUndefined();expect(pet.masterId).toBeUndefined();expect(pet.obedience).toBeUndefined();
 expect(STARTING_PET_NAME_FIRST_256.some(first=>pet.name.startsWith(first))).toBe(true);
 expect(messages).toEqual([`${p.name} et Labrador retriever 1 sont désormais liés. ${p.name} lui a donné le nom de ${pet.name}.`]);
 // Already bonded to this human, or to another living one: refused, no draw.
 rng=w.rng;expect(tryDevelopBondRelation606(w,p,a,1,emit)).toBe(false);expect(tryDevelopBondRelation606(w,q,a,1,emit)).toBe(false);expect(w.rng).toBe(rng);
 const raw=reload(w);
 // Before the schema the bond formed in play is gone, the lexicon name kept.
 const old=deserializeWorld(asOldSchema(raw,OLD)).wildlife!.animals.find(x=>x.id===a.id)!;
 expect(old.startingPet).toEqual({revision:1,name:pet.name});
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(raw),OLD))).toThrow(/Invalid version605 save/);
 // The human of the bond is dead: another may bond, the name stays.
 q.state='dead';a.startingPet={revision:1,name:pet.name,bondedPawnId:q.id,masterId:q.id,obedience:{steps:3,wanted:true}};
 messages.length=0;expect(tryDevelopBondRelation606(w,p,a,1,emit)).toBe(true);
 expect(a.startingPet).toEqual({revision:1,name:pet.name,bondedPawnId:p.id,obedience:{steps:3,wanted:true}});
 expect(messages).toEqual([`${p.name} et ${pet.name} sont désormais liés.`]);
});

test('each living bond of the human multiplies the chance by 0.55, as Core',()=>{
 const {w,p,a}=scene();
 const other=structuredClone(a);other.id=w.nextId++;other.x=7;w.wildlife!.animals.push(other);
 other.startingPet={revision:1,name:'Aube-claire',bondedPawnId:p.id};
 const start=w.rng,v=healthRandom({rng:start}),chance=Math.min(1,v*1.5);
 expect(tryDevelopBondRelation606(w,p,a,chance,()=>{})).toBe(false);expect(w.rng).not.toBe(start);
 w.rng=start;delete other.startingPet;
 expect(tryDevelopBondRelation606(w,p,a,chance,()=>{})).toBe(true);
});

test('the respected master: hash interval of 2500 ticks, 12 cells and line of sight',()=>{
 const {w,p,a}=scene();
 const hit=()=>{const o=((effectiveCore297(w)|0)+thingHashOffset301(a.id))|0;return (o%2500+2500)%2500<10;};
 let guard=0;while(!hit()&&guard++<300)w.tick++;expect(hit()).toBe(true);
 p.x=a.x-3;p.z=a.z;
 let rng=w.rng;checkRespectedMasterBond606(w,a,p.id,()=>{});expect(w.rng).not.toBe(rng);
 if(a.startingPet?.bondedPawnId===p.id)return;
 // Beyond 12 cells, behind a wall, or off the interval: no draw.
 rng=w.rng;p.x=a.x-13;checkRespectedMasterBond606(w,a,p.id,()=>{});expect(w.rng).toBe(rng);
 p.x=a.x-3;fixtureBuilding(w,'wall',a.x-1,a.z);checkRespectedMasterBond606(w,a,p.id,()=>{});expect(w.rng).toBe(rng);
 w.structures.pop();w.tick++;checkRespectedMasterBond606(w,a,p.id,()=>{});expect(w.rng).toBe(rng);
});

test('the trainer ration is rounded like FoodUtility.StackCountForNutrition, a begun task keeps its own',()=>{
 expect((['hare','deer','gazelle','muffalo','chinchilla','warg'] as const).map(s=>[handlingFeedUnits(s),legacyHandlingFeedUnits(s)]))
  .toEqual([[1,1],[4,4],[2,3],[6,6],[1,2],[4,5]]);
 const world=huntingCamp(),pawn=world.pawns[0]!,animal=world.wildlife!.animals[0]!;
 world.pawns=[pawn];pawn.priorities.hunt=0;pawn.priorities.handle=1;
 pawn.skills.animals={level:8,xp:0,dailyXp:0,passion:0};pawn.x=5;pawn.z=10;
 animal.species='gazelle';animal.x=6;animal.z=10;animal.path=[];animal.state='idle';animal.motion=undefined;
 addMaterial(world,'food',12,{type:'ground',x:pawn.x,z:pawn.z},'berries');
 expect(applyTaming(world,{type:'tame',animalId:animal.id,enabled:true})).toEqual({ok:true});
 const proposal=handlingProposal(world,pawn,reachableCells(world,pawn,blockedCells(world),new Set()))!;
 expect(proposal.task).toMatchObject({kind:'tame',quantity:4});
 // A save made before the lot: the task holds the rounded-up ration.
 proposal.task.quantity=6;startHandling(pawn,proposal);
 const food=(e:string[])=>e.filter(m=>/Animal food/.test(m));
 expect(food(validateWorld(world))).toEqual([]);
 const ctx={search:()=>null,candidates:()=>null,blocked:()=>new Uint8Array(world.width*world.height),move:()=>{},release:()=>releaseWork(world,pawn),event:()=>{}};
 processHandling(world,pawn,ctx);
 const carried=world.piles.find(i=>i.id===pawn.animalHandling!.carryPileId) as MaterialPile;expect(carried.quantity).toBe(6);
 expect(food(validateWorld(world))).toEqual([]);
 pawn.animalHandling!.quantity=5;expect(food(validateWorld(world))).not.toEqual([]);pawn.animalHandling!.quantity=6;
 const task=pawn.animalHandling!;task.step=2;
 expect(handlingStepDuration(task,'gazelle',SCHEMA_VERSION,'berries',3)).toBeGreaterThan(handlingStepDuration(task,'gazelle'));
 task.progress=handlingStepDuration(task,'gazelle',SCHEMA_VERSION,'berries',3)-1;
 processHandling(world,pawn,ctx);expect(carried.quantity).toBe(3);expect(pawn.animalHandling!.quantity).toBe(3);
 expect(food(validateWorld(world))).toEqual([]);
});

test('a hatched or newborn animal of the colony is fully tame for a whole period, and named',()=>{
 const {w,a}=scene();w.piles=[];delete w.thermal;
 const pile:MaterialPile={id:w.nextId++,kind:'food',item:'turkey-egg-fertilized',quantity:2,owner:{type:'ground',x:12,z:12},
  egg:{progress:1.000001,temperatureDamage:0,motherId:a.id,fatherId:a.id,faction:'player',atTick:w.tick}};
 w.piles=[pile];const before=w.wildlife!.animals.length;
 advanceLocalEggs256(w);
 const chicks=w.wildlife!.animals.slice(before);expect(chicks).toHaveLength(2);
 for(const chick of chicks)expect(chick.domestic).toMatchObject({tameness:5,nextDecay:w.tick+tamenessPeriod593('turkey',w.schemaVersion)});
 expect(chicks.map(c=>actualAnimalName256(c))).toEqual(['Dindon 1','Dindon 2']);
 const baby=newbornGroupAnimal256(9999,w.tick,'muffalo',()=>.3,{x:1,z:1},undefined,{since:0,care:'herbal',tameness:2,nextDecay:5},w.schemaVersion);
 expect(baby.domestic).toMatchObject({tameness:5,nextDecay:w.tick+tamenessPeriod593('muffalo',w.schemaVersion)});
});
