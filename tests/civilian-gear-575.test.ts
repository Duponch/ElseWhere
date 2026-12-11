import {expect,test,vi} from 'vitest';
import {stepWorld} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {advanceVisitors,arriveTraderCaravan332,enableVisitors,processVisitor} from '../src/sim/visitors';
import {INTRO_VISITOR_TICK} from '../src/sim/visitor-state';
import {equipCivilian575,peacefulRoster575} from '../src/sim/civilian-gear-575';
import {combatApparelEnvironment490} from '../src/sim/combat-gear-570';
import {startingPawn} from '../src/sim/starting-pawns';
import {draftCaravanMeetingRoster338} from '../src/sim/caravan-meeting-roster-338';
import {CARAVAN_FAMILY_BY_DEF_332} from '../src/sim/trader-caravans-332';
import {RAID_KINDS_331} from '../src/sim/raid-factions-331';
import {apparelMaximum525} from '../src/sim/apparel-durability-525';
import {appendPileEntries} from '../src/sim/pile-identity-directory';
import {advanceHumanCorpses} from '../src/sim/human-corpses';
import {createMedicalRecord,reconcileMedicalDeath} from '../src/sim/injury-state';
import {reconcilePawnHealth} from '../src/sim/health';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings';
import {WorldGenerationRandom} from '../src/sim/world-generation-random';
import {deconstructionCamp} from './scenarios/deconstruction';
import {visitorTradeFixture} from './scenarios/visitors';
import type {SettlementTile} from '../src/sim/world-settlement-placement';
import type {MaterialPile,Pawn,World} from '../src/sim/types';

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
const xorshift=(seed:number)=>{let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};};
const owned=(w:World|{piles:readonly MaterialPile[]},id:number)=>w.piles.filter(i=>'pawnId' in i.owner&&i.owner.pawnId===id);
/** An intro visit of the camp on a chosen visitor stream (prepared clock). */
function introVisit(seed:number,version?:number):World {
  const w=deconstructionCamp(2,32);
  if(version!==undefined)setVersion(w,version);
  enableVisitors(w,true);w.visitors!.rng=seed;w.tick=INTRO_VISITOR_TICK;
  if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;
  if(w.deterioration)w.deterioration.lastTick=w.tick;
  advanceVisitors(w);
  return w;
}
/** Declared fixture: the real default world faction registry on a synthetic ring. */
function colony():World {
  const w=deconstructionCamp(2,48);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  return w;
}

test('a Core Peaceful group spends its points within MaxPawnCost, with one faction leader at most',()=>{
  let councils=0,chiefs=0;
  for(let seed=1;seed<=300;seed++)for(const family of ['outlander','tribe'] as const){
    const roster=peacefulRoster575(family,{rng:seed},600);
    expect(roster.length).toBeGreaterThan(0);
    const leaders=roster.filter(kind=>RAID_KINDS_331[kind].leader).length;
    expect(leaders).toBeLessThanOrEqual(1);
    expect(roster.reduce((sum,kind)=>sum+RAID_KINDS_331[kind].cost,0)).toBeLessThanOrEqual(600);
    if(family==='outlander'){councils+=leaders;expect(roster.every(kind=>['villager','town-guard','town-councilman'].includes(kind))).toBe(true);}
    else {chiefs+=leaders;expect(roster.every(kind=>kind.startsWith('tribal-'))).toBe(true);}
  }
  expect(councils).toBeGreaterThan(0);expect(chiefs).toBeGreaterThan(0);
  // 100 points: outlanders up to 72 (the guard's 60 × 1.2), tribes up to 54.
  for(let seed=1;seed<=100;seed++){
    expect(peacefulRoster575('tribe',{rng:seed},100).every(kind=>RAID_KINDS_331[kind].cost<=54)).toBe(true);
    expect(peacefulRoster575('outlander',{rng:seed},100).every(kind=>RAID_KINDS_331[kind].cost<=72)).toBe(true);
  }
});

test('Core traders: a bowler hat, full Normal-tier gear and a gun in town; a headdress, a bow and pemmican for the tribe',()=>{
  const w=deconstructionCamp(2,32),environment=combatApparelEnvironment490(w),weapons=new Set<string>();
  for(let seed=1;seed<=40;seed++)for(const kind of ['town-trader','tribal-trader'] as const){
    const p=startingPawn(w.nextId,'Marchand',1,1,0,55,w.seed+seed,w.tick,w.schemaVersion);p.faction='outlanders';
    const gear=equipCivilian575(w,p,kind,w.nextId+1,xorshift(seed*7919),environment);
    expect(new Set(gear.piles.map(i=>i.id)).size).toBe(gear.piles.length);
    expect(gear.piles.every(i=>i.id>w.nextId&&i.id<gear.nextId)).toBe(true);
    const apparel=gear.piles.filter(i=>i.owner.type==='apparel');
    const food=gear.piles.filter(i=>gear.foodIds.includes(i.id));
    expect(food).toHaveLength(1);
    const weapon=gear.piles.find(i=>i.owner.type==='equipment');
    if(weapon)weapons.add(weapon.item);
    if(kind==='town-trader'){
      expect(apparel.some(i=>i.item.endsWith('-bowler-hat'))).toBe(true);
      for(const i of apparel){expect(['poor','normal','good']).toContain(i.apparel!.quality);expect(i.apparel!.hitPoints).toBe(apparelMaximum525(i.item as never,i.apparel));}
      expect(['simple-meal','fine-meal','survival-meal']).toContain(food[0]!.item);
      if(weapon)expect(weapon.item.endsWith('bow')).toBe(false);
    }else{
      expect(apparel.some(i=>i.item.includes('tribal-headdress'))).toBe(true);
      expect(food[0]!.item).toBe('pemmican');
      if(weapon)expect(weapon.item.endsWith('bow')).toBe(true);
    }
  }
  expect(weapons.size).toBeGreaterThan(1);
});

test('home visitors are born with the Core gear of their kind and leave with it; a 574 world keeps the shirt',()=>{
  let worn=0,armed=0,visitors=0;
  for(let seed=1;seed<=12;seed++){
    const w=introVisit(seed*104729);
    for(const v of w.pawns.filter(p=>p.visitor)){
      visitors++;
      const own=owned(w,v.id);
      if(!v.traits?.includes('nudist'))expect(own.some(i=>i.owner.type==='apparel')).toBe(true);
      if(own.some(i=>i.owner.type==='apparel'&&i.item!=='cloth-shirt'))worn++;
      if(own.some(i=>i.owner.type==='equipment'))armed++;
      expect(v.visitor!.personalFoodIds).toHaveLength(1);
      expect(own.find(i=>i.id===v.visitor!.personalFoodIds[0])?.kind).toBe('food');
    }
    expect(validateWorld(w)).toEqual([]);
    const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
    const old=introVisit(seed*104729,574);
    for(const v of old.pawns.filter(p=>p.visitor)){
      expect(owned(old,v.id).filter(i=>i.owner.type==='apparel').map(i=>i.item)).toEqual(['cloth-shirt']);
      expect(owned(old,v.id).some(i=>i.owner.type==='equipment')).toBe(false);
    }
  }
  expect(visitors).toBeGreaterThan(0);expect(worn).toBeGreaterThan(0);expect(armed).toBeGreaterThan(0);
  // The visit ends: the visitors walk out with their own gear.
  const {world:w}=visitorTradeFixture(),group=w.visitors!.groups[0]!;
  const ids=w.pawns.filter(p=>p.visitor?.group===group.id).map(p=>p.id),gear=ids.flatMap(id=>owned(w,id).filter(i=>i.owner.type!=='inventory').map(i=>i.id)).sort();
  for(let i=0;i<1500&&group.phase==='arriving';i++)stepWorld(w);
  group.arrivedAt=w.tick-Math.floor(group.durationCore/10);group.startedAt=Math.min(group.startedAt,group.arrivedAt);
  for(let i=0;i<1500&&w.visitors!.groups.some(g=>g.id===group.id);i++)stepWorld(w);
  const gone=w.visitors!.departed.filter(d=>d.group===group.id);
  expect(gone.map(d=>d.pawn.id).sort()).toEqual(ids.sort());
  expect(gone.flatMap(d=>d.items).filter(i=>i.owner.type!=='inventory').map(i=>i.id).sort()).toEqual(gear);
  expect(validateWorld(w)).toEqual([]);
},300000);

test('a home trader caravan: the Core trader and guards with their gear, the wares on the pack animals',()=>{
  const w=deconstructionCamp(2,48);enableVisitors(w);
  expect(arriveTraderCaravan332(w)).toBe(true);
  const group=w.visitors!.groups[0]!,members=w.pawns.filter(p=>p.visitor?.group===group.id),trader=members.find(p=>p.visitor!.role==='trader')!;
  expect(owned(w,trader.id).some(i=>i.owner.type==='apparel'&&i.item.endsWith('-bowler-hat'))).toBe(true);
  // The trader's only inventory is its personal food: the wares are carried.
  expect(owned(w,trader.id).filter(i=>i.owner.type==='inventory').map(i=>i.id)).toEqual(trader.visitor!.personalFoodIds);
  for(const guard of members.filter(p=>p!==trader)){
    if(!guard.traits?.includes('nudist'))expect(owned(w,guard.id).some(i=>i.owner.type==='apparel')).toBe(true);
    expect(guard.visitor!.personalFoodIds.length).toBeGreaterThan(0);
  }
  expect(members.filter(p=>owned(w,p.id).some(i=>i.owner.type==='equipment')).length).toBeGreaterThan(members.length/2);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('a met trader caravan is drafted with the Core gear of each kind and the trader keeps the wares',()=>{
  const w=colony(),factions=w.worldFactions!.factions.filter(f=>f.id!==w.worldFactions!.playerFactionId&&CARAVAN_FAMILY_BY_DEF_332[f.def]);
  for(const family of ['outlander','tribe'] as const){
    const faction=factions.find(f=>CARAVAN_FAMILY_BY_DEF_332[f.def]===family);
    if(!faction)continue;
    // The draft does not touch the world (this declared fixture is not a saveable campaign).
    const before=JSON.stringify(w),roster=draftCaravanMeetingRoster338(w,faction.id,{rng:4242})!;
    expect(roster).not.toBeNull();expect(JSON.stringify(w)).toBe(before);
    const trader=roster.people.find(p=>p.id===roster.meeting!.traderId)!,ids=roster.items.map(i=>i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(id=>id>=w.nextId&&id<roster.nextId)).toBe(true);
    expect(owned({piles:roster.items},trader.id).some(i=>i.owner.type==='apparel'&&(family==='tribe'?i.item.includes('tribal-headdress'):i.item.endsWith('-bowler-hat')))).toBe(true);
    expect(owned({piles:roster.items},trader.id).filter(i=>i.owner.type==='inventory').length).toBeGreaterThan(1);
    // Core lets a Nudist go without optional apparel.
    for(const guard of roster.people.filter(p=>p!==trader&&!p.traits?.includes('nudist')))expect(owned({piles:roster.items},guard.id).some(i=>i.owner.type==='apparel')).toBe(true);
  }
});

test('a defending visitor takes its combat drug once its group has been harmed',()=>{
  const {world:w}=visitorTradeFixture(),group=w.visitors!.groups[0]!;
  const visitor=w.pawns.find(p=>p.visitor?.group===group.id)!;
  for(let i=0;i<1500&&!(group.phase==='staying'&&visitor.moveCooldown===0);i++)stepWorld(w);
  expect(group.phase).toBe('staying');
  delete visitor.background;
  appendPileEntries(w.piles,{id:w.nextId++,kind:'drug',item:'go-juice',quantity:1,owner:{type:'inventory',pawnId:visitor.id}} as MaterialPile);
  const context={move:vi.fn(),search:()=>null,release:()=>true,event:()=>{}};
  const combat={hasAdversary:true,budget:{remaining:2,pairs:32768},getBlocked:()=>new Uint8Array(w.tiles.length),getLight:()=>()=>1};
  const process=()=>processVisitor(w,visitor as Pawn,context as never,combat as never);
  process();
  expect(visitor.combatDrugIngest574).toBeUndefined();
  for(const id of group.members){const q=w.pawns.find(p=>p.id===id);if(q)q.harmAt574=w.tick*10;}
  delete visitor.tactics;
  process();
  expect(visitor.combatDrugIngest574).toBeDefined();
  for(let i=0;i<20&&visitor.combatDrugIngest574;i++){w.tick++;process();}
  expect(visitor.combatDrugAt574).toBeDefined();
  expect(w.piles.some(i=>i.item==='go-juice'&&i.owner.type==='inventory'&&i.owner.pawnId===visitor.id)).toBe(false);
});

test('a killed armed visitor lies on its death cell and its weapon drops beside it, as Core Pawn.Kill',()=>{
  let checked=0;
  for(let seed=1;seed<=12&&checked<3;seed++){
    const w=introVisit(seed*104729),person=w.pawns.find(p=>p.visitor&&w.piles.some(i=>i.owner.type==='equipment'&&i.owner.pawnId===p.id));
    if(!person)continue;
    const weapon=w.piles.find(i=>i.owner.type==='equipment'&&i.owner.pawnId===person.id)!,cell={x:person.x,z:person.z};
    person.health=createMedicalRecord(w.tick);person.health.bloodLoss=BLOOD_UNIT;reconcileMedicalDeath(person.health);reconcilePawnHealth(w,person);advanceHumanCorpses(w);
    const corpse=w.piles.find(i=>i.id===person.body?.pileId);
    expect(corpse?.owner).toEqual({type:'ground',...cell});
    expect(weapon.owner.type).toBe('ground');
    if(weapon.owner.type==='ground')expect(weapon.owner.x!==cell.x||weapon.owner.z!==cell.z).toBe(true);
    expect(validateWorld(w)).toEqual([]);
    checked++;
  }
  expect(checked).toBeGreaterThan(0);
});
