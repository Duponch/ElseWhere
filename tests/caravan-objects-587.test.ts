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
import {corpseStage} from '../src/sim/corpses.ts';
import {mechaMass} from '../src/sim/mechanoid-health.ts';
import {damageMechanoidWithBullet} from '../src/sim/mechanoid-impact.ts';
import {advanceMechanoidCorpses} from '../src/sim/mechanoid-corpse.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {groupSourceChoices} from '../src/sim/group-authority.ts';
import {groupCaravanPileMass256} from '../src/sim/group-caravan-mass-256.ts';
import {CARAVAN_OBJECTS_SCHEMA_587,detachCaravanObjectBill587} from '../src/sim/caravan-objects-587.ts';
import {SCHEMA_590 as CARAVAN_POOLED_MASS_590} from '../src/sim/schema-590.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';
import type {PreparingGroup} from '../src/sim/group-capture.ts';

// Declared preparation: a 48² camp of three colonists. In the home area lie a
// freshly dead hare, the carcass of a lancer shot through the brain and an
// unfinished parka; for the journey, a tame muffalo made by the fresh animal
// constructor takes its share of the load.
// Formation, hauling, departure, travel, return and unloading are the real
// commands and the real engine.
// The current schema plays the 587 rules; the schema just before them does not.
const NEW=SCHEMA_VERSION,OLD=CARAVAN_OBJECTS_SCHEMA_587-1;
function camp(version:number,pack=false){
 const w=deconstructionCamp(3,48);initialWorldRegistry(w);(w as {schemaVersion:number}).schemaVersion=version;
 const [a,b,c]=w.pawns;Object.assign(a!,{x:20,z:24});Object.assign(b!,{x:24,z:28});Object.assign(c!,{x:28,z:24});
 for(const p of w.pawns){p.path=[];p.state='idle';delete p.motion;}
 addMaterial(w,'food',9,{type:'ground',x:24,z:24},'survival-meal');
 const hareId=w.nextId++,health={...createMedicalRecord(w.tick),body:'hare' as const,bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
 appendPileEntries(w.piles,{id:hareId,item:'hare-corpse',kind:'corpse',quantity:1,owner:{type:'ground',x:23,z:24},corpse:{animalId:hareId,species:'hare',sex:'female',ageTicks:adultAgeTicks('hare'),health},rot:{progress:0,atTick:w.tick}});
 const m=fixtureMechanoid(w,25,24);m.mechKind='lancer';
 damageMechanoidWithBullet(w,m,{damage:100,part:'lancer-brain'},w.tick*10,3);expect(m.state).toBe('dead');advanceMechanoidCorpses(w);
 let animalIds:number[]=[];
 if(pack){
  const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Muffalo,id:w.nextId,cell:{x:22,z:22},tick:w.tick,random:new WorldGenerationRandom(w.seed)});
  if(made.status!=='ready')throw Error('Declared muffalo construction blocked: '+made.reason);
  const muffalo=made.animal;w.nextId++;delete muffalo.health;muffalo.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+TAMENESS_DECAY};
  enableWildlife(w,0);w.wildlife!.animals.push(muffalo);animalIds=[muffalo.id];
 }
 const parkaId=w.nextId++;
 appendPileEntries(w.piles,{id:parkaId,item:'unfinished-parka',kind:'unfinished',quantity:1,owner:{type:'ground',x:24,z:23},unfinished:{recipe:'parka',authorId:a!.id,progress:100,material:'light-leather',units:80,parts:[75,5]}});
 expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
 expect(applyCommand(w,{type:'area',action:'home',from:{x:22,z:22},to:{x:26,z:26}}).ok).toBe(true);
 const pile=(id:number)=>w.piles.find(p=>p.id===id)!;
 return {w,ids:w.pawns.map(p=>p.id),animalIds,hare:pile(hareId),lancer:pile(m.id),parka:pile(parkaId)};
}
type Camp=ReturnType<typeof camp>;
const runtime=(w:World)=>{const run=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());run.bootstrap(w);return run;};
const preparing=(w:World):PreparingGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is PreparingGroup=>'manifest'in g);
const sources=(f:Camp,objects:readonly MaterialPile[])=>[{pileId:f.w.piles.find(p=>p.item==='survival-meal')!.id,quantity:9},...objects.map(p=>({pileId:p.id,quantity:1}))];
const start=(f:Camp,objects:readonly MaterialPile[]=[f.hare,f.parka])=>applyCommand(f.w,{type:'group-start',originMapId:0,memberIds:f.ids,animalIds:f.animalIds,sources:sources(f,objects),destination:52});
const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};

test('a caravan is offered corpses and unfinished things from 587, with their Core mass',()=>{
 const now=camp(NEW),old=camp(OLD);
 const offered=(f:Camp)=>new Set(groupSourceChoices(f.w).map(c=>c.pile.id));
 for(const p of [now.hare,now.lancer,now.parka])expect(offered(now).has(p.id),p.item).toBe(true);
 for(const p of [old.hare,old.lancer,old.parka])expect(offered(old).has(p.id),p.item).toBe(false);
 expect(start(old).ok).toBe(false);
 // Corpse Mass: BasePawn 60 kg × BodySize (hare 0.2) × intact coverage.
 expect(groupCaravanPileMass256(now.hare,true,NEW)).toBe(12000);
 // Carcass: 60 × BodySize 1 × coverage left once the brain is destroyed.
 expect(groupCaravanPileMass256(now.lancer,true,NEW)).toBe(Math.round(Math.fround(mechaMass(now.lancer.mechCorpse!))*1000));
 expect(groupCaravanPileMass256(now.lancer,true,NEW)).toBeLessThan(60000);
 // Up to 589 Elsewhere loaded per carrier and refused a thing heavier than
 // one colonist's 35 kg; from 590 the caravan's mass is pooled as in Core.
 const heavy=camp(CARAVAN_POOLED_MASS_590-1,true),refused=start(heavy,[heavy.lancer]);expect(refused.ok).toBe(false);expect(refused.reason).toBe('source-or-carrier-capacity');
 const pooled=camp(NEW,true),accepted=start(pooled,[pooled.lancer]);expect(accepted.ok,accepted.reason).toBe(true);
 // UnfinishedThing: 1 kg plus 80 light leather at 0.03 kg.
 expect(groupCaravanPileMass256(now.parka,true,NEW)).toBe(3400);
 for(const p of [old.hare,old.lancer,old.parka])expect(groupCaravanPileMass256(p,true,OLD)).toBeUndefined();
 valid(now.w,'camp');
 // Prepared: the hare still holds a pack animal's load. Its gear has its own
 // record here, so the corpse waits until it is emptied.
 const held=camp(NEW);addMaterial(held.w,'textile',5,{type:'inventory',pawnId:held.hare.id},'cloth');
 expect(groupSourceChoices(held.w).find(c=>c.pile.id===held.hare.id)?.reason).toBe('Cette dépouille porte encore un chargement.');
 expect(start(held).ok).toBe(false);
},120_000);

test('a workpiece taken by a caravan leaves its bill from 587 only',()=>{
 const pile=(version:number)=>{const p={id:1,item:'unfinished-gun',kind:'unfinished',quantity:1,owner:{type:'inventory',pawnId:2},gunWork:{recipe:'make-revolver',authorId:2,progress:0,parts:[],billId:9}} as unknown as MaterialPile;detachCaravanObjectBill587(p,version);return p.gunWork!.billId;};
 expect(pile(NEW)).toBeUndefined();expect(pile(OLD)).toBe(9);
});

test('corpses and workpieces are hauled, carried with their identity, rot on the road and are unloaded at home',()=>{
 const f=camp(NEW,true),w=f.w,ids=[f.hare.id,f.parka.id];
 const started=start(f);expect(started.ok,started.reason).toBe(true);
 let rt=runtime(w),departed=false;
 for(let i=0;i<12000&&!departed;i++){stepWorld(w,1,undefined,rt);departed=!preparing(w)&&!!w.worldGroups?.groups.length;if(i%500===0){rt=runtime(w);valid(w,`formation ${w.tick}`);}}
 expect(departed).toBe(true);valid(w,'departed');
 const record=w.worldGroups!.groups[0]!,group=record.state as {id:number;members:Pawn[];items:MaterialPile[];phase:string;tile:number;segment:unknown};
 for(const id of ids){const p=group.items.find(i=>i.id===id);expect(p?.owner.type,String(id)).toBe('inventory');}
 expect(group.items.find(i=>i.id===f.hare.id)?.corpse?.species).toBe('hare');
 expect(group.items.find(i=>i.id===f.parka.id)?.unfinished?.progress).toBe(100);
 const copy=deserializeWorld(serializeWorld(w));expect(serializeWorld(copy)).toBe(serializeWorld(w));
 // The caravan travels and waits on the road until the hare is rotting.
 const hare=()=>group.items.find(i=>i.id===f.hare.id)!;
 for(let i=0;i<40000&&corpseStage(hare(),w.tick)!=='rotting';i++){for(const p of group.members)p.hunger=Math.max(p.hunger,60);stepWorld(w,1,undefined,rt);if(i%2000===0){rt=runtime(w);valid(w,`road ${w.tick}`);}}
 expect(corpseStage(hare(),w.tick)).toBe('rotting');expect(hare().id).toBe(f.hare.id);valid(w,'rotting');
 const again=deserializeWorld(serializeWorld(w));expect(serializeWorld(again)).toBe(serializeWorld(w));
 // Back home: the real route, entry and unloading.
 expect(applyCommand(w,{type:'group-route',groupId:group.id,destination:w.planet!.homeTile},rt).ok).toBe(true);
 const home=()=>{const g=w.worldGroups!.groups.find(r=>r.state.id===group.id)?.state as {phase?:string;tile?:number;segment?:unknown}|undefined;return !g||'members'in g&&g.phase==='awaiting-entry'&&g.tile===w.planet!.homeTile&&g.segment===null||ids.some(id=>w.piles.some(p=>p.id===id));};
 for(let i=0;i<40000&&!home();i++){for(const p of group.members)p.hunger=Math.max(p.hunger,60);stepWorld(w,1,undefined,rt);if(i%2000===0)rt=runtime(w);}
 expect(home()).toBe(true);
 if(!ids.some(id=>w.piles.some(p=>p.id===id)))expect(applyCommand(w,{type:'group-enter',groupId:group.id,mode:'visit'},rt).ok).toBe(true);
 valid(w,'entered');
 const unloaded=()=>ids.every(id=>w.piles.find(p=>p.id===id)?.owner.type==='ground');
 for(let i=0;i<3000&&!unloaded();i++){stepWorld(w,1,undefined,rt);if(i%250===0)valid(w,`unloading ${w.tick}`);}
 expect(unloaded()).toBe(true);valid(w,'unloaded');
 const back=(id:number)=>w.piles.find(p=>p.id===id)!;
 expect(back(f.hare.id).corpse?.animalId).toBe(f.hare.id);expect(corpseStage(back(f.hare.id),w.tick)).not.toBe('fresh');
 expect(back(f.parka.id).unfinished).toMatchObject({recipe:'parka',progress:100,units:80});
 const last=deserializeWorld(serializeWorld(w));expect(serializeWorld(last)).toBe(serializeWorld(w));
},900_000);
