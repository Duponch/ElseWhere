import {beforeAll,expect,test} from 'vitest';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster,previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {emptyGroupLedger} from '../src/sim/group-loading.ts';
import {newGroupFreight} from '../src/sim/group-freight.ts';
import {newGroupProvisions} from '../src/sim/group-provisions.ts';
import {queueWorldTargetEntry263} from '../src/sim/world-target-access-263.ts';
import {prepareWorldTargetEntry263} from '../src/sim/world-target-entry-263.ts';
import {registeredMap} from '../src/sim/world-map-context.ts';
import {targetBuildingCanClaim263,targetBuildingPlayerUse263} from '../src/sim/world-target-building-263.ts';
import {damagePawnWithBomb} from '../src/sim/bomb-medical.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {wantsFuel} from '../src/sim/fuel.ts';
import {roofKindAt} from '../src/sim/roof-rules.ts';
import {tradeCatalogueEntry} from '../src/sim/trade-catalogue.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {validWeaponShape} from '../src/sim/equipment-save.ts';
import {pirateRoleCost571} from '../src/sim/pirate-raids-571.ts';
import {BaseRandom651} from '../src/sim/base-gen-map-651.ts';
import {SETTLEMENT_CORE_651,settlementKinds651} from '../src/sim/base-gen-symbols-651.ts';
import {baseGenQuality651} from '../src/sim/settlement-base-651.ts';
import {SETTLEMENT_LOOT_651,drawSettlementLoot651,lootPile651} from '../src/sim/settlement-loot-651.ts';
import {SETTLEMENT_GROUP_651,SETTLEMENT_POINTS_651,settlementRoster651} from '../src/sim/settlement-people-651.ts';
import {SETTLEMENT_LORD_651,advanceSettlementLord651} from '../src/sim/settlement-lord-651.ts';
import {SETTLEMENT_POWER_651} from '../src/sim/settlement-power-651.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function drain<T>(it:Generator<unknown,T,void>):T {for(;;){const r=it.next();if(r.done)return r.value;}}
let raw:string;
beforeAll(()=>{
  const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Assaut déclaré'}));
  const geography=captureGeneratedGeography256(draft);
  const start=Array.from({length:32},(_,i)=>343017+i).map(seed=>({seed,roster:createStartingCandidateRoster(seed)}))
    .find(({seed,roster})=>roster.every(birth=>previewStartingCandidate(seed,birth).age!.biologicalTicks>=18*HUMAN_YEAR_TICKS))!;
  const home=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',
    startingParty:startingOriginalRequestFromRoster256(start.seed,start.roster)},{shrines750:ACTUAL_SHRINES_750_256}));
  home.worldSites263??={revision:1,nextId:1,entries:[]};
  raw=serializeCampaign(home);
},180000);

/** One adult walks into the n-th settlement of a faction kind and attacks it. */
function attack(def:string,nth=0):{home:World;map:World;own:Structure[];count:(...kinds:string[])=>number} {
  const home=deserializeCampaign(raw) as World,factions=home.worldFactions!;
  const target=factions.settlements.filter(s=>factions.factions.find(f=>f.id===s.factionId)!.def===def)[nth]!;
  const pawn=startingPawn(home.nextId++,'Assaillante',10,10,0,80,home.seed,home.tick,SCHEMA_VERSION);
  const state={id:1,startedAt:home.tick,departedAt:home.tick,lastPersonalTick:home.tick,destination:target.tile,tile:target.tile,phase:'at-site',route:[target.tile],
    segment:null,stop:{kind:'at-site'},paused:false,members:[pawn],items:[],entry:{x:10,z:10},ledger:emptyGroupLedger(),freight:newGroupFreight(),provisions:newGroupProvisions(),
    baseline:{food:0,pemmican:0,silver:0,cargo:{cloth:0,'muffalo-wool':0},medicine:0,component:0,freight:{wood:0,steel:0}}};
  home.planet!.nextGroupId=2;
  const record={originMapId:0,localMapId:null,context:{seed:home.seed,width:home.width,height:home.height,climate:home.climate,site:home.site},state,encounters261:{revision:1 as const}};
  home.worldGroups!.groups.push(record as never);home.worldGroups!.selectedGroupId=1;
  expect(queueWorldTargetEntry263(home,record as never,{kind:'attack-settlement',settlementId:target.id,factionId:target.factionId,confirmed:true} as never)).toBe(true);
  const entry=drain(prepareWorldTargetEntry263(home,1));
  if(entry.status!=='ready')throw Error(entry.phase+': '+entry.reason);
  expect(entry.commit().ok).toBe(true);
  const map=registeredMap(home,target.attack263!.mapId!)!,own=map.structures.filter(s=>s.factionId===target.factionId);
  return {home,map,own,count:(...kinds)=>own.filter(s=>kinds.includes(s.kind)).length};
}
const random=(seed:number)=>new BaseRandom651(new WorldGenerationRandom(seed));
const defenders=(map:World)=>map.pawns.filter(p=>map.worldDefence263!.memberIds.includes(p.id));

test('651: the published numbers are those of SymbolResolver_Settlement, its leaves, GenStep_Power and LordJob_DefendBase',()=>{
  expect(SETTLEMENT_POINTS_651).toEqual([1150,1600]);
  expect(SETTLEMENT_CORE_651).toMatchObject({size:[34,38],lootMarketValue:1800,cellsPerTurret:30,cellsPerMortar:75,shells:[5,8],
    outdoorsLeaf:{empty:.01,farm:.65,powerPlant:.3,building:1},indoorsLeaf:{barracks:1.25,brewery:.75,diningRoom:1.25,batteryRoom:1},
    maxCoverage:{farm:.55,powerPlant:.09,brewery:.08,batteryRoom:.06}});
  expect(SETTLEMENT_POWER_651).toMatchObject({seedPart:1186199651,newBatteryStored:[.2,.5]});
  expect(SETTLEMENT_LORD_651).toMatchObject({lostFraction:.2,harmChance:.4,buildingHarmChance:.4,assaultEveryCore:2500,assaultChance:.03,assaultAfterCore:25000,shellRadius:40});
  expect(SETTLEMENT_LOOT_651.count).toEqual([3,10]);
});

test('651: a Settlement group spends its points on its own kinds with one leader at most',()=>{
  for(const family of ['tribe','outlander','pirate'] as const)for(let seed=1;seed<=40;seed++){
    const r=random(seed),points=SETTLEMENT_POINTS_651[0]+seed*11,kinds=settlementRoster651(family,points,()=>r.value());
    const cost=kinds.reduce((n,k)=>n+pirateRoleCost571(k),0),allowed=SETTLEMENT_GROUP_651[family].map(o=>o.kind);
    const leaders=['tribal-chief-ranged','town-councilman','pirate-boss'];
    expect(cost).toBeLessThanOrEqual(points);expect(points-cost).toBeLessThan(Math.min(...allowed.filter(k=>!leaders.includes(k)).map(pirateRoleCost571)));
    expect(kinds.every(k=>allowed.includes(k))).toBe(true);
    expect(kinds.filter(k=>leaders.includes(k)).length).toBeLessThanOrEqual(1);
  }
});

test('651: the loot is one kind of goods, 3 to 10 stacks worth 1 800 at most when priced, each with a valid state',()=>{
  const seen=new Set<string>();
  for(let seed=1;seed<=160;seed++){
    const r=random(seed),tech=seed%2?4:2,{option,units}=drawSettlementLoot651(tech,1800,r,()=>baseGenQuality651(r),SCHEMA_VERSION);seen.add(option);
    expect(units.length).toBeGreaterThanOrEqual(option==='goods'||option==='resources'?3:1);expect(units.length).toBeLessThanOrEqual(10);
    for(const [i,unit] of units.entries()){
      expect(unit.quantity).toBeGreaterThan(0);expect(unit.quantity).toBeLessThanOrEqual(ITEM_DEFINITIONS[unit.item].stackLimit);
      const pile=lootPile651(unit,{x:1,z:1},i+1,0,SCHEMA_VERSION,seed);expect(validWeaponShape(pile as never,SCHEMA_VERSION,100,0),unit.item).toBe(true);
      expect(!!(pile.forbidden||pile.weapon?.forbidden||pile.apparel?.forbidden)).toBe(true);
    }
    if(option==='resources'){const value=units.reduce((n,u)=>n+u.quantity*tradeCatalogueEntry(u.item,SCHEMA_VERSION)!.baseMarketValue,0);expect(value).toBeLessThanOrEqual(1800.01);expect(value).toBeGreaterThan(900);}
  }
  expect([...seen].sort()).toEqual(['apparel','goods','resources','weapons']);
});

test('651: an outlander settlement has rooms, power, lights and turrets; it saves, reloads and replays identically',()=>{
  const {home,map,own,count}=attack('OutlanderCivil');
  expect(count('wall')).toBeGreaterThan(80);expect(count('door')).toBeGreaterThan(4);expect(count('bed')).toBeGreaterThan(0);
  expect(count('mini-turret')).toBeGreaterThan(0);expect(count('standing-lamp')).toBeGreaterThan(4);expect(count('battery')).toBeGreaterThan(0);
  expect(count('solar-generator','wood-generator')).toBeGreaterThan(0);expect(count('torch-lamp','campfire','sleeping-spot')).toBe(0);
  expect(own.every(s=>(settlementKinds651() as string[]).includes(s.kind))).toBe(true);
  // Every user of the base is fed by a net with a generator or a charged battery.
  expect(own.filter(s=>s.kind==='mini-turret'||s.kind==='standing-lamp').every(s=>s.power!.on)).toBe(true);
  const bed=own.find(s=>s.kind==='bed')!;expect(roofKindAt(map,bed.z*map.width+bed.x)).toBeDefined();
  expect(map.worldDefence263).toMatchObject({radius:28,base651:{toil:'defend'}});expect(defenders(map).length).toBeGreaterThan(5);
  // The enemy's furniture is neither fed nor used by the visitors.
  const generator=own.find(s=>s.kind==='wood-generator');if(generator){generator.fuel!.ticks=0;expect(wantsFuel(map,generator)).toBe(false);}
  expect(targetBuildingPlayerUse263(map,bed)).toBe(false);expect(targetBuildingCanClaim263(map,bed)).toBe(false);
  expect(validateWorld(home)).toEqual([]);
  const saved=serializeCampaign(home),again=deserializeCampaign(saved) as World;expect(serializeCampaign(again)).toBe(saved);
  stepWorld(home,60);stepWorld(again,60);expect(serializeCampaign(again)).toBe(serializeCampaign(home));
  const packet=structuredClone(new SnapshotEncoder().encode(map,0,0)),shown=new SnapshotDecoder().adopt(packet);
  if(shown.status!=='applied')throw Error(shown.status==='resync'?shown.reason:'stale');
  expect(shown.world.structures.filter(s=>s.factionId===map.worldDefence263!.factionId).length).toBe(map.structures.filter(s=>s.factionId===map.worldDefence263!.factionId).length);
  // The same planet draws the same base.
  const twin=attack('OutlanderCivil');expect(twin.own.map(s=>[s.kind,s.x,s.z,s.material])).toEqual(own.map(s=>[s.kind,s.x,s.z,s.material]));
},300000);

test('651: a tribal settlement knows no electricity and lights its rooms with torches; older schemas refuse its fields',()=>{
  const {home,map,count}=attack('TribeCivil');
  expect(count('wall')).toBeGreaterThan(80);expect(count('torch-lamp')).toBeGreaterThan(4);expect(count('bed','bedroll','sleeping-spot')).toBeGreaterThan(5);
  expect(count('standing-lamp','heater','battery','solar-generator','wood-generator','power-conduit','mini-turret','mortar','fermenting-barrel','firefoam-popper')).toBe(0);
  expect(map.worldDefence263!.base651!.crew).toEqual([]);expect(validateWorld(home)).toEqual([]);
  const saved=serializeCampaign(home),relabel=(text:string)=>text.replace(`"schemaVersion":${SCHEMA_VERSION}`,'"schemaVersion":650');
  expect(()=>deserializeCampaign(relabel(saved))).toThrow();
  // Without the Lord alone, the faction of a torch is still a field of the future.
  expect(()=>deserializeCampaign(relabel(saved.replace(/,"base651":\{.*?\}\]?\}/,'')))).toThrow();
  const old=deserializeCampaign(asOldSchema(saved,650)) as World;expect(validateWorld(old)).toEqual([]);
  const oldMap=registeredMap(old,1)??old.worldMaps!.sites.map(s=>registeredMap(old,s.id)).find(m=>m?.worldDefence263)!;
  expect(oldMap.worldDefence263!.base651).toBeUndefined();stepWorld(old,20);expect(validateWorld(old)).toEqual([]);
},300000);

test('651: a pirate mortar crew fetches shells and fires at the attackers, then a fifth of losses sends the others to the attack and their defeat destroys the settlement',()=>{
  const {home,map,count}=attack('Pirate'),d=map.worldDefence263!,lord=d.base651!;
  expect(count('mortar')).toBeGreaterThan(0);expect(count('sandbags')).toBeGreaterThan(30);expect(lord.crew.length).toBe(count('mortar'));
  const mortar=map.structures.find(s=>s.id===lord.crew[0]!.structureId)!,shells=()=>map.piles.filter(p=>p.item.startsWith('shell-')).reduce((n,p)=>n+p.quantity,0),before=shells(),barrel=mortar.mortar404!.barrelShots;
  expect(before).toBeGreaterThanOrEqual(5);
  for(let i=0;i<40&&mortar.mortar404!.barrelShots===barrel;i++)stepWorld(home,20);
  expect(mortar.mortar404!.barrelShots).toBeLessThan(barrel);expect(shells()).toBeLessThan(before);expect(validateWorld(home)).toEqual([]);
  // Trigger_FractionPawnsLost(0.2) of the group that defends the base.
  const group=defenders(map).filter(p=>!lord.crew.some(c=>c.pawnId===p.id));
  if(lord.toil==='defend'){
    const down=Math.ceil(group.length*.2);for(const p of group.slice(0,down))for(let k=0;k<20&&p.state!=='dead';k++)damagePawnWithBomb(map,p,effectiveCore297(map),200);
    stepWorld(home,1);
  }
  expect(lord.toil).toBe('assault');expect(map.events.some(e=>e.message.includes('passent à l’attaque'))).toBe(true);
  const hero=map.pawns.find(p=>!d.memberIds.includes(p.id))!,far=()=>Math.min(...group.filter(p=>p.state!=='dead'&&p.state!=='downed').map(p=>Math.hypot(p.x-hero.x,p.z-hero.z))),distance=far();
  if(hero.state!=='downed'&&hero.state!=='dead'){stepWorld(home,60);expect(far()).toBeLessThan(distance-5);}
  const saved=serializeCampaign(home);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
  // Trigger_BecameNonHostileToPlayer: at peace, the people go back to their base.
  const peace=deserializeCampaign(saved) as World,still=peace.worldMaps!.sites.map(s=>registeredMap(peace,s.id)).find(m=>m?.worldDefence263)!,f=peace.worldFactions!;
  f.relations.find(r=>r.aId===Math.min(d.factionId,f.playerFactionId)&&r.bId===Math.max(d.factionId,f.playerFactionId))!.kind='neutral';
  advanceSettlementLord651(still);expect(still.worldDefence263!.base651!.toil).toBe('defend');
  for(const p of defenders(map))for(let k=0;k<20&&p.state!=='dead';k++)damagePawnWithBomb(map,p,effectiveCore297(map),200);
  stepWorld(home,1);
  expect(home.worldSites263!.entries.some(s=>s.kind==='destroyed-settlement'&&s.factionId===d.factionId)).toBe(true);
  // Beaten, the base can be claimed and taken apart by the attackers.
  expect(targetBuildingCanClaim263(map,mortar)).toBe(true);expect(validateWorld(home)).toEqual([]);
},300000);
