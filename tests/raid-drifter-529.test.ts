import {RAID_LOOT_MAKERS_650} from '../src/sim/raid-loot-650.ts';
import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {RAID_DRIFTER_GEAR_SCHEMA_529,makeRaidDrifterGear529} from '../src/sim/raid-drifter-529.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {enableCassandraRaids,consumeCassandraOpportunity,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {apparelMaximum525} from '../src/sim/apparel-durability-525.ts';
import {isApparelItem} from '../src/sim/apparel-rules.ts';
import {weaponMaxHitPoints} from '../src/sim/equipment-rules.ts';
import {coreDrifterWeaponCatalogue518} from '../src/sim/drifter-gear-518.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validateRaids} from '../src/sim/raid-save.ts';
import {roundToInt} from '../src/sim/verse-rand.ts';
import {RAID_INTRODUCTION_SCHEMA_542} from '../src/sim/raid-introduction-542.ts';
import {drawIntroFaction546,drawIntroStrategy546,RAID_INTRO_TACTICS_SCHEMA_546} from '../src/sim/raid-intro-tactics-546.ts';
import {smartRaid477} from '../src/sim/raid-smart-477.ts';
import {raidRandom} from '../src/sim/raid-state.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import type {World} from '../src/sim/types.ts';

function calendarFixture():World {
 const world=deconstructionCamp();
 world.gameProfile=crashlandedProfile();
 adoptColonyEconomy(world);enableCassandraRaids(world);
 const tiles=Array.from({length:128},(_,index)=>({biome:'temperate-forest' as const,hilliness:'flat' as const,neighbours:[(index+127)%128,(index+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:world.schemaVersion,tick:world.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:world.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const factions=completeWorldFactionRegistry256({version:world.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!factions.ok)throw Error(factions.reason);
 world.worldFactions=factions.registry;world.nextId=foreign.nextThingId;
 return world;
}
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let result=iter.next();while(!result.done)result=iter.next();return result.value;};
let geographicBase:string|undefined;
function colony():World {
 if(!geographicBase){
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Contrôle du raid'}));
  const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const world=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(world,35);
  geographicBase=serializeWorld(world);
 }
 return deserializeWorld(geographicBase);
}
function introduction(world:World,seed:number,agenda=false){
 if(agenda){world.tick=INTRO_RAID_TICK;expect(consumeCassandraOpportunity(world,world.raids!)).toBe(true);}
 const factionId=world.worldFactions!.factions.find(faction=>faction.def==='Pirate')!.id;
 const sites=raidEntries(world,seed,1)!;
 return createRaidGroup(world,{count:1,sites,random:{rng:seed},faction331:{factionId,family:'pirate'},walkInNow347:true});
}

test('the actual fixed introduction gives its pirate Drifter real worn objects and a budgeted damaged weapon',()=>{
 const world=calendarFixture(),group=introduction(world,127,true)!;
 expect(group).not.toBeNull();
 expect(group.composition).toBeUndefined();
 const pawn=world.pawns.find(person=>person.id===group.members[0])!;
 expect(pawn.raid?.kind334).toBe('drifter');
 expect(pawn.worldAffiliation259?.factionId).toBe(world.worldFactions!.factions.find(faction=>faction.def==='Pirate')!.id);
 const owned=world.piles.filter(item=>'pawnId' in item.owner&&item.owner.pawnId===pawn.id);
 expect(owned.filter(item=>item.owner.type==='apparel').length).toBeGreaterThan(0);
 const weapon=owned.find(item=>item.owner.type==='equipment')!;
 expect(weapon).toBeDefined();
 expect(coreDrifterWeaponCatalogue518().filter(pair=>pair.price<=200).map(pair=>pair.item)).toContain(weapon.item);
 expect(weapon.item).not.toBe('plasteel-knife');
 for(const item of owned){
  if(item.apparel){
   expect(isApparelItem(item.item)).toBe(true);
   const maximum=apparelMaximum525(item.item as Parameters<typeof apparelMaximum525>[0],item.apparel);
   expect(item.apparel.hitPoints).toBeGreaterThanOrEqual(roundToInt(Math.fround(Math.fround(.2)*maximum)));
   expect(item.apparel.hitPoints).toBeLessThanOrEqual(roundToInt(Math.fround(Math.fround(.6)*maximum)));
   expect(['awful','poor','normal']).toContain(item.apparel.quality);
  }
  if(item.weapon){
   const maximum=weaponMaxHitPoints(item.item);
   expect(item.weapon.hitPoints).toBeGreaterThanOrEqual(roundToInt(Math.fround(Math.fround(.2)*maximum)));
   expect(item.weapon.hitPoints).toBeLessThanOrEqual(roundToInt(Math.fround(Math.fround(.6)*maximum)));
  }
 }
 expect(validateRaids(world,world.schemaVersion,new Set())).toEqual([]);
});

test('a historical introduction keeps its unarmed fixed clothing through the old-schema fixture',()=>{
 const current=colony(),old=deserializeWorld(asOldSchema(serializeWorld(current),RAID_DRIFTER_GEAR_SCHEMA_529-1));
 Object.assign(old,{schemaVersion:RAID_DRIFTER_GEAR_SCHEMA_529-1});
 const group=introduction(old,127)!;
 const owned=old.piles.filter(item=>'pawnId' in item.owner&&item.owner.pawnId===group.members[0]);
 expect(owned.map(item=>item.item)).toEqual(['cloth-shirt']);
 expect(old.pawns.find(person=>person.id===group.members[0])!.raid?.kind334).toBeUndefined();
 expect(validateRaids(old,RAID_DRIFTER_GEAR_SCHEMA_529-1,new Set())).toEqual([]);
},300_000);

/** The schema 647 Lord, a later field, would be refused first. */
const withoutAssaultLord=(world:World):World=>{const copy=structuredClone(world);delete copy.raids!.active!.assault647;return copy;};
test('the ordinary tribal introduction brings one actual Penitent and designates them to fall alive',()=>{
 const baseline=calendarFixture();
 const spawn=(version:number,withTribalwear=false)=>{
  // Schema 574 adds the tech hediff draws: tribalwear stays rare (about 7 %).
  for(let seed=1;seed<=96;seed++){
   const world=structuredClone(baseline);
   world.schemaVersion=version as World['schemaVersion'];
   world.tick=INTRO_RAID_TICK;
   world.raids!.rng=world.raids!.mechanoid!.rng=Math.imul(seed,0x9e3779b9)>>>0;
   world.rng=world.raids!.rng;
   advanceRaids(world);
   const group=world.raids!.active;
   const pawn=group&&world.pawns.find(person=>person.id===group.members[0]);
   const def=world.worldFactions!.factions.find(faction=>faction.id===pawn?.worldAffiliation259?.factionId)?.def;
   // The Core budget can legitimately leave the Penitent without tribalwear.
   // This scenario selects an affordable draw to exercise the worn garment.
   const dressed=pawn&&world.piles.some(item=>item.owner.type==='apparel'&&item.owner.pawnId===pawn.id&&item.item.endsWith('-tribalwear'));
   if(pawn&&(def==='TribeRough'||def==='TribeSavage')&&(!withTribalwear||dressed))return {world,group:group!,pawn};
  }
  throw Error('Aucun groupe tribal ne s’est présenté.');
 };
 const {world,group,pawn}=spawn(baseline.schemaVersion,true);
 expect(group.members).toEqual([pawn.id]);
 expect(group.forcedDowned347).toBe(pawn.id);
 expect(group.composition).toBeUndefined();
 expect(pawn.raid?.kind334).toBe('tribal-penitent');
 const goods=world.piles.filter(item=>'pawnId' in item.owner&&item.owner.pawnId===pawn.id);
 expect(goods.find(item=>item.owner.type==='equipment')?.item).toMatch(/-(knife|club)$/);
 expect(goods.some(item=>item.owner.type==='apparel'&&item.item.endsWith('-tribalwear'))).toBe(true);
 // Schema 650: this RaidEnemy of the storyteller carries the loot of its 40 points, nothing else.
 const loot=goods.filter(item=>item.owner.type==='inventory');
 expect(loot.length).toBeGreaterThan(0);expect(loot.every(item=>(RAID_LOOT_MAKERS_650.tribe as readonly string[]).includes(item.item))).toBe(true);
 expect(validateRaids(world,world.schemaVersion,new Set())).toEqual([]);
 expect(validateRaids(withoutAssaultLord(world),RAID_INTRODUCTION_SCHEMA_542-1,new Set())).toContain('Invalid forced-downed raider.');
 const historical=spawn(RAID_INTRODUCTION_SCHEMA_542-1);
 expect(historical.group.forcedDowned347).toBeUndefined();
 expect(historical.pawn.raid?.kind334).toBeUndefined();
 expect(historical.world.piles.filter(item=>'pawnId' in item.owner&&item.owner.pawnId===historical.pawn.id).map(item=>item.item)).toEqual(['cloth-tribalwear']);
 const unopened=serializeWorld(deconstructionCamp());
 expect(serializeWorld(deserializeWorld(asOldSchema(unopened,RAID_INTRODUCTION_SCHEMA_542-1)))).toBe(asNumberOnly(unopened,RAID_INTRODUCTION_SCHEMA_542-1));
});

test('ClassicIntro draws its strategy before its Lord and permits a single Smart attacker to draw from the gameplay stream',()=>{
 const choose=(values:number[])=>drawIntroStrategy546(()=>values.shift()!);
 expect(choose([.2,.2])).toBe('immediate');
 expect(choose([.999,.2])).toBe('smart');
 expect(choose([.1,.9])).toBe('staged');
 const world=calendarFixture();
 world.tick=INTRO_RAID_TICK;
 let seed:number|undefined;
 for(let candidate=1;candidate<=1024;candidate++){
  const random={rng:Math.imul(candidate,0x9e3779b9)>>>0},initial=random.rng,draw=()=>raidRandom(random);
  if(drawIntroFaction546(world,draw)?.family==='tribe'&&drawIntroStrategy546(draw)==='smart'){seed=initial;break;}
 }
 expect(seed).toBeDefined();
 world.rng=seed!;
 advanceRaids(world);
 const group=world.raids!.active!,pawn=world.pawns.find(person=>person.id===group.members[0])!;
 expect(group).toMatchObject({smart477:true,forcedDowned347:pawn.id,members:[pawn.id]});
 expect(group.stage330).toBeUndefined();
 expect(group.composition).toBeUndefined();
 expect(group.arrival333?.mode).toBe('edge-walk-in');
 expect(smartRaid477(world,pawn)).toBe(group);
 expect(world.rng).not.toBe(seed);
 expect(validateRaids(world,world.schemaVersion,new Set())).toEqual([]);
 expect(validateRaids(withoutAssaultLord(world),RAID_INTRO_TACTICS_SCHEMA_546-1,new Set())).toContain('Invalid smart assault Lord.');
});

test('the Drifter inventory gives real medicine with a fresh clock and survives physical withdrawal',()=>{
 const baseline=colony();let medicineSeed:number|undefined;
 for(let seed=1;seed<=80&&medicineSeed===undefined;seed++){
  const candidate=structuredClone(baseline),group=introduction(candidate,seed);
  if(group&&candidate.piles.some(item=>item.owner.type==='inventory'&&item.owner.pawnId===group.members[0]&&item.item==='herbal-medicine'))medicineSeed=seed;
 }
 expect(medicineSeed).toBeDefined();
 const current=colony(),group=introduction(current,medicineSeed!)!,pawn=current.pawns.find(person=>person.id===group.members[0])!;
 const gear=current.piles.filter(item=>'pawnId' in item.owner&&item.owner.pawnId===pawn.id);
 expect(gear.find(item=>item.item==='herbal-medicine')).toMatchObject({quantity:1,rot:{progress:0,atTick:current.tick},owner:{type:'inventory',pawnId:pawn.id}});
 group.phase='withdraw';group.reason='losses';group.lost=[pawn.id];pawn.raid!.exiting=true;
 stepWorld(current);
 expect(current.pawns).not.toContain(pawn);
 expect(current.raids!.departed[0]!.items).toEqual(gear);
 expect(current.piles.some(item=>gear.some(original=>original.id===item.id))).toBe(false);
 expect(validateWorld(current)).toEqual([]);
 const saved=serializeWorld(current);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 for(const [cause,mutate] of [
  ['duplicate ID',(bad:World)=>{bad.raids!.departed[0]!.items[0]!.id=bad.pawns[0]!.id;}],
  ['apparel stack',(bad:World)=>{bad.raids!.departed[0]!.items.find(item=>item.apparel)!.quantity=2;}],
  ['wrong holder',(bad:World)=>{bad.raids!.departed[0]!.items.find(item=>item.item==='herbal-medicine')!.owner={type:'inventory',pawnId:bad.pawns[0]!.id};}],
  ['unknown field',(bad:World)=>{Object.assign(bad.raids!.departed[0]!.items[0]!,{invented:true});}],
  ['future age',(bad:World)=>{bad.raids!.departed[0]!.items.find(item=>item.item==='herbal-medicine')!.rot!.atTick=bad.tick+1;}],
 ] as const){
  const bad=JSON.parse(saved) as World;mutate(bad);expect(()=>deserializeWorld(JSON.stringify(bad)),cause).toThrow();
 }
 const old=JSON.parse(asOldSchema(saved,RAID_DRIFTER_GEAR_SCHEMA_529-1)) as World;
 expect(validateRaids(old,RAID_DRIFTER_GEAR_SCHEMA_529-1,new Set()).length).toBeGreaterThan(0);
  // The real geographic colony is cloned for up to 80 candidate arrivals.
},300_000);

test('native birth gear is reproducible and refused entry leaves bodies, possessions and stream intact',()=>{
 const base=colony(),a=colony(),b=colony();
 introduction(a,87231);introduction(b,87231);
 expect(serializeWorld(a)).toBe(serializeWorld(b));
 const random={rng:87231},before=serializeWorld(base),factionId=base.worldFactions!.factions.find(faction=>faction.def==='Pirate')!.id;
 expect(createRaidGroup(base,{count:1,sites:[{x:2,z:2}],random,faction331:{factionId,family:'pirate'},walkInNow347:true})).toBeNull();
 expect(serializeWorld(base)).toBe(before);expect(random.rng).toBe(87231);
});

test('the reusable gear producer preserves its allocation order and same-seed draw frontier',()=>{
 const world=deconstructionCamp(),pawn=world.pawns[0]!;
 const firstRandom=new WorldGenerationRandom(9321),secondRandom=new WorldGenerationRandom(9321);
 let firstId=100,secondId=100;
 const first=makeRaidDrifterGear529(world,pawn,firstRandom,()=>firstId++),second=makeRaidDrifterGear529(world,pawn,secondRandom,()=>secondId++);
 expect(first).toEqual(second);expect(firstRandom.state).toEqual(secondRandom.state);
 expect(firstId).toBe(secondId);
 expect(first.map(item=>item.id)).toEqual(first.map((_,index)=>100+index));
 expect(first.filter(item=>item.owner.type==='equipment').map(item=>item.id)).toEqual([firstId-1]);
});
