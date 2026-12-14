import {beforeAll,expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {constructFreshInitialWildAnimal256} from '../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {preparePlanetNavigation256} from '../src/sim/planet-route-256.ts';
import {groupDestinationValid} from '../src/sim/group-capture.ts';
import {registeredMap,registeredMapId,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {bindBornHumanFaction259,commitCapturedGuest259} from '../src/sim/world-affiliation-259.ts';
import {WORLD_FACTION_DEFINITIONS_256} from '../src/sim/world-faction-catalog.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {notifyGuilty613} from '../src/sim/guilt-613.ts';
import {banishTileTemperature616,caravanBanishPreview616,SCHEMA_CARAVAN_BANISH_616} from '../src/sim/caravan-banish-616.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {serializeCampaign,deserializeCampaign,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Pawn,World} from '../src/sim/types.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

// Public geographic test colony Les Éclaircies (V419), as in
// world-pawn-gestation-569: three of its colonists leave with a tame Labrador
// made by the real fresh constructor and bonded to the first, two survival
// meals in the third one's pocket and, on request, a prisoner born by the
// starting constructor into a foreign faction and captured by the real
// capture commit (declared preparation). Formation,
// departure, travel and the banishment are played by the real engine.
const PATH='public/test-saves/v419/les-eclaircies.json';
let current='';
beforeAll(()=>{current=serializeCampaign(deserializeWorld(readFileSync(PATH,'utf8')));},600_000);
function camp(withPrisoner=false){
 const w=deserializeCampaign(current) as World;if(w.planet?.revision===3)preparePlanetNavigation256(w.planet);
 const rt=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());rt.bootstrap(w);
 const map=registeredMap(w,w.worldMaps!.selectedMapId!)!;
 const people=map.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='downed'&&p.state!=='dead'&&!p.mental?.crisis);
 if(people.length<3)throw Error('Les Éclaircies has fewer than three free colonists');
 const [a,b,c]=people as [Pawn,Pawn,Pawn];
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.LabradorRetriever,id:map.nextId,cell:{x:a.x,z:a.z},tick:map.tick,random:new WorldGenerationRandom(map.seed+5)});
 if(made.status!=='ready')throw Error('Declared animal construction blocked: '+made.reason);
 const dog=made.animal;map.nextId++;delete dog.health;dog.domestic={since:map.tick,care:'herbal',tameness:5,nextDecay:map.tick+TAMENESS_DECAY};
 dog.startingPet={revision:1,name:'Rex',bondedPawnId:a.id};
 map.wildlife!.animals.push(dog);
 addMaterial(map,'food',2,{type:'inventory',pawnId:c.id},'survival-meal');
 let prisoner:Pawn|undefined;
 if(withPrisoner){
  const factions=map.worldFactions!,foreign=factions.factions.find(x=>x.id!==factions.playerFactionId&&!x.hidden&&WORLD_FACTION_DEFINITIONS_256[x.def].humanlike&&!x.lifecycle259?.defeated)!;
  const relation=factions.relations.find(r=>r.aId===Math.min(foreign.id,factions.playerFactionId)&&r.bId===Math.max(foreign.id,factions.playerFactionId));
  prisoner=startingPawn(map.nextId++,'Prisonnier déclaré',b.x,b.z,3,80,map.seed,map.tick,SCHEMA_VERSION);
  prisoner.faction=relation?.kind==='hostile'?'outlaws':'outlanders';
  if(!bindBornHumanFaction259(map,prisoner,foreign.id))throw Error('Declared prisoner faction binding refused');
  map.pawns.push(prisoner);prisoner.prisoner=createPrisonerState(map,prisoner);commitCapturedGuest259(map,prisoner);
 }
 flushRegisteredMap(map);valid(w,'prepared');
 return {w,rt,map,a,b,c,dog,prisoner};
}
const away=(w:World):AwayGroup|undefined=>w.worldGroups?.groups.map(r=>r.state).find((g):g is AwayGroup=>'members'in g);
const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};
const roundTrip=(w:World)=>{const text=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(text))).toBe(text);};
function depart(f:ReturnType<typeof camp>){
 const home=f.w.planet!.homeTile;let destination=home+1;while(!groupDestinationValid(f.w.planet!,destination))destination++;
 const started=applyCommand(f.w,{type:'group-start',originMapId:registeredMapId(f.map)!,memberIds:[f.a.id,f.b.id,f.c.id,...f.prisoner?[f.prisoner.id]:[]],animalIds:[f.dog.id],sources:[],destination},f.rt);
 expect(started.ok,started.reason).toBe(true);
 for(let i=0;i<8000&&!away(f.w);i++)stepWorld(f.w,1,undefined,f.rt);
 expect(away(f.w),'caravan on the world map').toBeDefined();
 stepWorld(f.w,1,undefined,f.rt);valid(f.w,'departed');return f.rt;
}
const row=(w:World,id:number)=>w.worldPawns!.owners.find(r=>r.actor.id===id);
const banish=(w:World,pawnId:number)=>applyCommand(w,{type:'caravan-banish616',groupId:away(w)!.id,pawnId});
const worn=(g:AwayGroup,id:number)=>g.items.filter(p=>(p.owner.type==='apparel'||p.owner.type==='equipment')&&p.owner.pawnId===id).map(p=>p.id).sort((x,y)=>x-y);

test('banishing a colonist and a bonded animal from a caravan: thoughts, inventory to the others, a world pawn of another faction',()=>{
 const f=camp(true),w=f.w,rt=depart(f),g=away(w)!;
 expect(g.members.map(p=>p.id).sort()).toEqual([f.a.id,f.b.id,f.c.id,f.prisoner!.id].sort());
 expect(g.animalOwners?.members.map(a=>a.id)).toEqual([f.dog.id]);
 const temperature=banishTileTemperature616(w,g.tile);expect(typeof temperature).toBe('number');
 // A healthy colonist in a mild season is not left to die.
 const preview=caravanBanishPreview616(w,g,f.c.id);
 expect(preview).toMatchObject({ok:true,target:{kind:'colonist'},guilty:false});
 const dying=preview.ok&&preview.leftToDie;
 const meals=(x:AwayGroup)=>x.items.filter(p=>p.item==='survival-meal').reduce((n,p)=>n+p.quantity,0),before=meals(g),clothes=worn(g,f.c.id);
 expect(before).toBeGreaterThan(0);expect(clothes.length).toBeGreaterThan(0);
 expect(banish(w,f.c.id)).toEqual({ok:true});
 const after=away(w)!;
 expect(after.members.map(p=>p.id)).not.toContain(f.c.id);
 // MoveAllInventoryToSomeoneElse: the meals stay in the caravan, the clothes go with their wearer.
 expect(meals(after)).toBe(before);
 expect(after.items.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===f.c.id)).toEqual([]);
 const r=row(w,f.c.id)!;expect(r).toBeDefined();
 expect(r.items.map(p=>p.id).sort((x,y)=>x-y)).toEqual(clothes);
 expect(r.factionId).not.toBe(w.worldFactions!.playerFactionId);
 expect((r.actor as Pawn).faction).not.toBe('colony');
 if(dying){expect(['active','dead']).toContain(r.mode);}else{expect(r.mode).toBe('active');expect(r.free).toBe(true);}
 // ColonistBanished (-3) or ColonistBanishedToDie (-6) to the other colonists.
 const kind=dying?'colonist-banished-to-die':'colonist-banished';
 for(const p of [f.a,f.b])expect(p.roomMemories?.some(m=>m.kind===kind&&m.otherId===f.c.id),p.name).toBe(true);
 expect(moodThoughts(w,f.a).some(t=>t.id===`mood350-${kind}`)).toBe(true);
 expect(w.worldGroups!.events.at(-1)?.message).toBe(`${f.c.name} a été banni de la caravane.`);
 valid(w,'colonist banished');roundTrip(w);
 // The last colonist owner cannot be banished.
 expect(banish(w,f.b.id)).toEqual({ok:true});
 expect(caravanBanishPreview616(w,away(w)!,f.a.id)).toEqual({ok:false,reason:'Impossible de bannir le dernier colon de la caravane.'});
 expect(banish(w,f.a.id)).toMatchObject({ok:false});
 // BondedAnimalBanished (-6, six days) to the bonded master.
 stepWorld(w,1,undefined,rt);
 const dogPreview=caravanBanishPreview616(w,away(w)!,f.dog.id);expect(dogPreview).toMatchObject({ok:true,target:{kind:'animal'}});
 expect(banish(w,f.dog.id)).toEqual({ok:true});
 expect(away(w)!.animalOwners).toBeUndefined();
 const dogRow=row(w,f.dog.id)!;expect(dogRow.kind).toBe('animal');expect((dogRow.actor as WildAnimal).domestic).toBeUndefined();
 if(dogPreview.ok&&!dogPreview.leftToDie){
  expect(f.a.deathThoughts?.some(m=>m.kind==='bonded-animal-banished616'&&m.otherId===f.dog.id)).toBe(true);
  expect(moodThoughts(w,f.a).find(t=>t.id==='death-bonded-animal-banished616')).toMatchObject({offset:-6,label:'Compagnon lié banni'});
 }
 valid(w,'animal banished');roundTrip(w);
 // Strict refusal one schema earlier; the old projection drops the new memory.
 const raw=JSON.parse(serializeCampaign(w)) as World;Object.assign(raw,{schemaVersion:SCHEMA_CARAVAN_BANISH_616-1});
 expect(()=>deserializeCampaign(JSON.stringify(raw))).toThrow();
 const old=deserializeCampaign(asOldSchema(serializeCampaign(w),SCHEMA_CARAVAN_BANISH_616-1)) as World;valid(old,'old projection');
 // A prisoner who is not left to die: no thought, it leaves free in its own faction.
 const prisoner=away(w)!.members.find(p=>p.id===f.prisoner!.id)!,home=prisoner.worldAffiliation259!.factionId;
 const pp=caravanBanishPreview616(w,away(w)!,prisoner.id);expect(pp).toMatchObject({ok:true,target:{kind:'prisoner'}});
 const memories=JSON.stringify(f.a.deathThoughts??[]);
 expect(banish(w,prisoner.id)).toEqual({ok:true});
 const pr=row(w,prisoner.id)!;expect(pr).toMatchObject({kind:'human',factionId:home});
 expect(prisoner.prisoner).toBeUndefined();expect(prisoner.worldAffiliation259).toMatchObject({hostFactionId:null,factionId:home});
 if(pp.ok&&!pp.leftToDie)expect(JSON.stringify(f.a.deathThoughts??[])).toBe(memories);
 else expect(f.a.deathThoughts?.some(m=>m.kind==='prisoner-banished-to-die616'&&m.otherId===prisoner.id)).toBe(true);
 valid(w,'prisoner banished');roundTrip(w);
 // The caravan travels on.
 stepWorld(w,30,undefined,rt);valid(w,'after travel');
},900_000);

test('a guilty colonist banished gives no banishment thought; a downed one is left to die, dies four times in five or is healed',()=>{
 const f=camp(),w=f.w,rt=depart(f),g=away(w)!;
 notifyGuilty613(w,f.c);
 const preview=caravanBanishPreview616(w,g,f.c.id);expect(preview).toMatchObject({ok:true,guilty:true});
 expect(banish(w,f.c.id)).toEqual({ok:true});
 for(const p of [f.a,f.b])expect(p.roomMemories?.some(m=>m.kind.startsWith('colonist-banished'))??false).toBe(false);
 valid(w,'guilty banished');roundTrip(w);
 stepWorld(w,1,undefined,rt);valid(w,'next step');
 // Downed: WouldBeLeftToDie; Rand.Value < 0.8 kills (Kill(null)), else
 // HealIfPossible. The same saved caravan replayed under declared streams
 // until both outcomes are seen.
 const saved=serializeCampaign(w),outcomes=new Set<string>();
 for(let k=0;k<16&&outcomes.size<2;k++){
  const v=deserializeCampaign(saved) as World;if(v.planet?.revision===3)preparePlanetNavigation256(v.planet);
  v.rng=(v.rng+k*0x9e3779b1)>>>0;
  const group=away(v)!,b=group.members.find(p=>p.id===f.b.id)!,a=group.members.find(p=>p.id===f.a.id)!;b.state='downed';
  expect(caravanBanishPreview616(v,group,b.id)).toMatchObject({ok:true,leftToDie:true,guilty:false});
  expect(banish(v,b.id)).toEqual({ok:true});
  const r=row(v,b.id)!;outcomes.add(r.mode);
  expect(a.roomMemories?.some(m=>m.kind==='colonist-banished-to-die'&&m.otherId===b.id)).toBe(true);
  if(r.mode==='dead'){
   expect(r.actor.health?.death).toMatchObject({cause:'unrecorded',tick:v.tick});expect(r.free).toBeUndefined();
   expect(a.deathThoughts?.some(m=>m.kind==='colonist-died'&&m.otherId===b.id)).toBe(true);
  }else{
   expect(r).toMatchObject({mode:'active',free:true});expect(r.actor.state).not.toBe('downed');
   expect(a.deathThoughts?.some(m=>m.kind==='colonist-died'&&m.otherId===b.id)??false).toBe(false);
  }
  valid(v,`left to die ${k}`);roundTrip(v);
 }
 expect([...outcomes].sort()).toEqual(['active','dead']);
},900_000);
