import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {injurePawn} from '../src/sim/health.ts';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {createMedicalRecord,addResolvedInjury} from '../src/sim/injury-state.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {planCorpseBite570,commitCorpseBite570} from '../src/sim/corpse-food-570.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {groupCaravanPileMass256} from '../src/sim/group-caravan-mass-256.ts';
import {caravanAnimalFoodScore590} from '../src/sim/caravan-corpse-food-590.ts';
import {caravanHumanCorpseNutrition605,SCHEMA_605} from '../src/sim/caravan-human-corpse-meals-605.ts';
import {serializeWorld,deserializeWorld,validateWorld,validateCampaignSchema604 as validatePrevious} from '../src/sim/serialization.ts';
import type {MaterialPile,Pawn,World} from '../src/sim/types.ts';
import type {AwayGroup,PreparingGroup} from '../src/sim/group-capture.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

// Declared preparation, as in caravan-human-corpses-595: a 48² camp of four
// colonists; the fourth dies of a heart wound in the home area and its body
// wears a cloth shirt. On request a Labrador made by the fresh animal
// constructor joins, and the body is first eaten on the map down to its torso
// by the map's own bite planner. The three living colonists leave with the
// body and no food; formation, departure, travel and meals are the real
// commands and the real engine.
function camp(o:{dog?:boolean;torsoOnly?:boolean;outlaw?:boolean}={}){
 const w=deconstructionCamp(4,48);initialWorldRegistry(w);
 const [a,b,c,d]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});Object.assign(d!,{x:24,z:25});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;p.priorities.handle=1;}
 let dog:WildAnimal|undefined;
 if(o.dog){
  const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.LabradorRetriever,id:w.nextId,cell:{x:22,z:22},tick:w.tick,random:new WorldGenerationRandom(w.seed)});
  if(made.status!=='ready')throw Error('Declared animal construction blocked: '+made.reason);
  dog=made.animal;w.nextId++;delete dog.health;dog.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
  enableWildlife(w,0);w.wildlife!.animals.push(dog);
 }
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 if(o.outlaw)d!.faction='outlaws';
 injurePawn(w,d!,'heart','bruise',15000);expect(d!.state).toBe('dead');advanceHumanCorpses(w);
 const corpse=w.piles.find(p=>p.humanCorpse?.pawnId===d!.id)!;expect(corpse.owner.type).toBe('ground');
 addMaterial(w,'apparel',1,{type:'apparel',pawnId:d!.id},'cloth-shirt');const shirt=w.piles.find(p=>p.item==='cloth-shirt')!;
 if(o.torsoOnly)for(let i=0;i<200;i++){const bite=planCorpseBite570(w,corpse,.01);if(!bite||bite.consumesWhole)break;expect(commitCorpseBite570(w,corpse,bite)).toBe(true);}
 return {w,ids:[a!.id,b!.id,c!.id],dead:d!,corpse,shirt,dog};
}
type Camp=ReturnType<typeof camp>;
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const away=(w:World):AwayGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is AwayGroup=>'members'in g);
const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};
const roundTrip=(w:World)=>{const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);};
function depart(f:Camp,corpse=true){
 const started=applyCommand(f.w,{type:'group-start',originMapId:0,memberIds:f.ids,animalIds:f.dog?[f.dog.id]:[],sources:corpse?[{pileId:f.corpse.id,quantity:1}]:[],destination:52});
 expect(started.ok,started.reason).toBe(true);
 let rt=runtime(f.w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(f.w,1,undefined,rt);departed=!preparing(f.w)&&!!away(f.w);if(i%500===0){rt=runtime(f.w);valid(f.w,`formation ${f.w.tick}`);}}
 expect(departed).toBe(true);valid(f.w,'departed');return rt;
}
const carriedPerson=(g:AwayGroup,id:number):Pawn|undefined=>g.items.find(p=>p.id===id)?.humanCorpse?.carried595?.pawn;

test('a starving caravan member eats one part of a carried human corpse from 605; its mass falls',()=>{
 const f=camp(),w=f.w,rt=depart(f),g=away(w)!,corpse=()=>g.items.find(p=>p.id===f.corpse.id);
 expect(corpse()?.humanCorpse?.carried595?.items.map(p=>p.id)).toEqual([f.shirt.id]);
 // ThingDefGenerator_Corpses: 5.2 × BodySize; the destroyed heart no longer counts.
 const nutrition=caravanHumanCorpseNutrition605(w,corpse()!);expect(nutrition).toBeGreaterThan(5);expect(nutrition).toBeLessThan(5.2);
 // GetFoodScore for an animal: 1 + Nutrition / 100.
 expect(caravanAnimalFoodScore590(corpse()!,w)).toBeCloseTo(1+nutrition/100,6);
 const before=groupCaravanPileMass256(corpse()!,true,w.schemaVersion,w)!,eater=g.members[0]!;
 const eaten=()=>!!carriedPerson(g,f.corpse.id)?.body?.consumedParts382?.length;
 for(let i=0;i<3000&&!eaten();i++){eater.hunger=0;for(const p of g.members)if(p!==eater)p.hunger=100;stepWorld(w,1,undefined,rt);}
 expect(eaten()).toBe(true);expect(eater.hunger).toBeGreaterThan(0);
 const person=carriedPerson(g,f.corpse.id)!,part=person.body!.consumedParts382![0]!;
 expect(part.part).not.toBe('torso');expect(part.atTick).toBeGreaterThan(person.health!.death!.tick);
 // FoodUtility.ThoughtsFromIngesting: AteCorpse and raw human flesh.
 expect(eater.roomMemories?.some(m=>m.kind==='ate-corpse')).toBe(true);
 expect(eater.roomMemories?.some(m=>m.kind==='ate-human-raw')).toBe(true);
 // Corpse Mass: the coverage of the parts left falls with the eaten part.
 expect(groupCaravanPileMass256(corpse()!,true,w.schemaVersion,w)!).toBeLessThan(before);
 expect(caravanHumanCorpseNutrition605(w,corpse()!)).toBeLessThan(nutrition);
 // The body eaten after death stays valid off the map, and round-trips.
 valid(w,'bitten');roundTrip(w);
},900_000);

test('a caravan dog eats the torso of a carried human corpse from 605: the person stays a terminal record',()=>{
 const f=camp({dog:true,torsoOnly:true}),w=f.w;
 const parts=f.dead.body!.consumedParts382!.length;expect(parts).toBeGreaterThan(2);
 const rt=depart(f),g=away(w)!,corpse=()=>g.items.find(p=>p.id===f.corpse.id);
 expect(corpse()?.humanCorpse?.carried595?.pawn.body?.consumedParts382?.length).toBe(parts);
 const dog=g.animalOwners!.members.find(a=>a.id===f.dog!.id)!;dog.food=0;
 for(let i=0;i<3000&&corpse();i++){for(const p of g.members)p.hunger=100;stepWorld(w,1,undefined,rt);}
 expect(corpse()).toBeUndefined();expect(dog.food).toBeGreaterThan(0);
 // The corpse left the caravan's inventory; its shirt was destroyed with it.
 expect(g.reorganization?.inventoryEffects?.['human-corpse']).toBe(-1);
 expect(g.items.some(p=>p.id===f.shirt.id)).toBe(false);expect(w.piles.some(p=>p.id===f.shirt.id)).toBe(false);
 // Core keeps the inner Pawn as a dead world pawn: here a terminal record.
 const loss=w.worldGroups!.losses.find(l=>l.pawn.id===f.dead.id)!;
 expect(loss).toMatchObject({groupId:g.id,tick:f.dead.health!.death!.tick,items:[]});
 expect(loss.corpseEaten605).toBeGreaterThan(loss.tick);expect(loss.pawn.body).toBeUndefined();
 expect(w.pawns.some(p=>p.id===f.dead.id)).toBe(false);
 // MessageEatenByPredator, about one of the colony's own.
 expect([...w.events,...w.worldGroups!.events].some(e=>e.message.includes(`Le corps de ${f.dead.name} a été dévoré par`))).toBe(true);
 valid(w,'eaten');roundTrip(w);
 // The 604 contract has no eaten corpse.
 const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number;battleLog653?:unknown};raw.schemaVersion=SCHEMA_605-1;delete raw.battleLog653;
 const old=validatePrevious(raw);expect(old).toContain('Invalid eaten corpse terminal person.');
 // The caravan keeps travelling and validating with the record.
 for(let i=0;i<600;i++){for(const p of g.members)p.hunger=100;stepWorld(w,1,undefined,rt);}
 valid(w,'later');
},900_000);

test('the corpse of an outlaw eaten whole on the road keeps its person, without the colony message',()=>{
 const f=camp({dog:true,torsoOnly:true,outlaw:true}),w=f.w;valid(w,'camp');
 const rt=depart(f),g=away(w)!,corpse=()=>g.items.find(p=>p.id===f.corpse.id);
 const dog=g.animalOwners!.members.find(a=>a.id===f.dog!.id)!;dog.food=0;
 for(let i=0;i<3000&&corpse();i++){for(const p of g.members)p.hunger=100;stepWorld(w,1,undefined,rt);}
 expect(corpse()).toBeUndefined();
 const loss=w.worldGroups!.losses.find(l=>l.pawn.id===f.dead.id)!;expect(loss.pawn.faction).toBe('outlaws');expect(loss.corpseEaten605).toBeDefined();
 expect([...w.events,...w.worldGroups!.events].some(e=>e.message.includes(`Le corps de ${f.dead.name}`))).toBe(false);
 valid(w,'eaten');roundTrip(w);
},900_000);

test('the starving members eat the corpse of a member dead on the road down to nothing; the effects net to zero',()=>{
 const f=camp(),w=f.w;let rt=depart(f,false);
 const first=away(w)!,victim=first.members[1]!;
 const health=victim.health??=createMedicalRecord(first.lastPersonalTick);addResolvedInjury(health,'left-hand','cut',6000,()=>.999);health.bloodLoss=BLOOD_UNIT-1;
 for(let i=0;i<6000&&victim.state!=='dead';i++){stepWorld(w,1,undefined,rt);if(i%500===0)rt=runtime(w);}
 const g=away(w)!,corpse=()=>g.items.find(p=>p.humanCorpse?.pawnId===victim.id);
 expect(victim.state).toBe('dead');expect(corpse()).toBeDefined();expect(g.reorganization?.inventoryEffects?.['human-corpse']).toBe(1);
 let bites=0;
 for(let i=0;i<30000&&corpse();i++){
  for(const p of g.members)p.hunger=0;stepWorld(w,1,undefined,rt);
  const n=corpse()?.humanCorpse?.carried595?.pawn.body?.consumedParts382?.length??0;if(n>bites)bites=n;
  if(i%500===0)rt=runtime(w);if(i%3000===0)valid(w,`meals ${w.tick}`);
 }
 expect(corpse()).toBeUndefined();expect(bites).toBeGreaterThan(0);
 expect(g.reorganization?.inventoryEffects?.['human-corpse']??0).toBe(0);
 const loss=w.worldGroups!.losses.find(l=>l.pawn.id===victim.id)!;expect(loss.corpseEaten605).toBeGreaterThan(loss.tick);expect(loss.tick).toBeGreaterThan(g.departedAt);
 valid(w,'eaten');roundTrip(w);
},900_000);
