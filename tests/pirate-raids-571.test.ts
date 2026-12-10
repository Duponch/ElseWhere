import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids,chooseRaidComposition} from '../src/sim/raids.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {validateRaids,validComposition} from '../src/sim/raid-save.ts';
import {choosePirateComposition571,pirateComposition571,pirateRoleCost571,PIRATE_MAKERS_571,validPirateComposition571} from '../src/sim/pirate-raids-571.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {weaponCanBeBiocoded495} from '../src/sim/weapon-biocoding-495.ts';
import {validWeaponShape} from '../src/sim/equipment-save.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import {pirateMaxPawnCost,type RaidRole} from '../src/sim/raid-state.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';

// Declared fixture as raider-gear-570: a Cassandra colony with the real
// default world faction registry generated on a synthetic ring of tiles.
function colony(size=48):World {
  const w=deconstructionCamp(3,size);
  w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
  w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  return w;
}
function clock(w:World,tick:number):void {w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);}
function cycleOpportunity(size=48):World {
  const w=colony(size);clock(w,INTRO_RAID_TICK);advanceRaids(w);
  for(const p of w.pawns)if(p.raid)p.state='dead';
  advanceRaids(w);clock(w,w.raids!.cassandra!.pending[0]!);
  expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
  return w;
}
const freeEdge=(w:World,count:number)=>{const cells:{x:number;z:number}[]=[];for(let x=1;x<w.width-1&&cells.length<count;x++)cells.push({x,z:0});return cells;};
const pirateFaction=(w:World)=>w.worldFactions!.factions.find(f=>f.def==='Pirate')!;
const landed=(g:{stage330?:unknown;arrival333?:{pods?:unknown}}|null|undefined)=>!!g&&!g.stage330&&!g.arrival333?.pods;

test('Core pirate group makers: valid rosters, one boss at most, drifters only up to 1000 points, cost-fraction weighting (schema 571)',()=>{
  const seen=new Map<RaidRole,number>();let drifterRosters=0,bosses=0,empty=0;
  for(const budget of [35,40,100,300,700,1500,3000,6000])for(let seed=1;seed<=150;seed++){
    const c=choosePirateComposition571(budget,{rng:seed*7919+budget});
    // Core quirk kept: a maker admitted on its cheapest option can still have
    // every option above MaxPawnCost (thrasher 50 at 60 points, a sniper at
    // 300): it generates nobody and the raid does not happen.
    if(!c.roster.length){empty++;expect(PIRATE_MAKERS_571[c.group571!].options.every(o=>pirateRoleCost571(o.kind)>pirateMaxPawnCost(budget))).toBe(true);continue;}
    expect(validPirateComposition571(c.group571,budget,c.roster)).toBe(true);
    expect(validComposition(c,c.roster.length,SCHEMA_VERSION,true,true)).toBe(true);
    expect(c.roster.filter(r=>r==='pirate-boss').length).toBeLessThanOrEqual(1);
    if(c.group571==='pirate-drifters'){drifterRosters++;expect(budget).toBeLessThanOrEqual(1000);}
    if(budget<50)expect(c.roster).toEqual(['drifter']);
    for(const r of c.roster)seen.set(r,(seen.get(r)??0)+1);
    if(c.roster.includes('pirate-boss'))bosses++;
  }
  // Every one of the thirteen Core kinds is drawn somewhere.
  for(const maker of Object.values(PIRATE_MAKERS_571))for(const o of maker.options)expect(seen.get(o.kind)??0).toBeGreaterThan(0);
  expect(drifterRosters).toBeGreaterThan(0);expect(bosses).toBeGreaterThan(0);expect(empty).toBeGreaterThan(0);
  // Once mercenaries are affordable a drifter (35 of 140 points, weight
  // factor 0.155) is far rarer than in the historical four-kind projection.
  let modern=0,historical=0,members=0,old=0;
  for(let seed=1;seed<=200;seed++){
    const c=choosePirateComposition571(2000,{rng:seed*104729});members+=c.roster.length;modern+=c.roster.filter(r=>r==='drifter').length;
    const h=chooseRaidComposition(2000,{rng:seed*104729});old+=h.roster.length;historical+=h.roster.filter(r=>r==='drifter').length;
  }
  expect(modern/members).toBeLessThan(historical/old/3);
  for(const [role,count] of seen)expect(pirateRoleCost571(role)*count).toBeGreaterThan(0);
});

test('before schema 571 a pirate raid keeps the historical four-kind projection',()=>{
  const c=pirateComposition571(570,2000,{rng:12345},chooseRaidComposition);
  expect(c.group571).toBeUndefined();
  expect(c.roster.every(r=>['drifter','thrasher','scavenger','pirate'].includes(r))).toBe(true);
  expect(validComposition({...c,group571:'pirate-mixed'},c.roster.length,570,true,true)).toBe(false);
});

const pools:Partial<Record<RaidRole,(item:string)=>boolean>>={
  thrasher:i=>/-(club|knife|mace|gladius)$/.test(i),
  'grenadier-destructive':i=>i==='frag-grenades'||i==='molotovs',
  'grenadier-emp':i=>i==='emp-grenades',
  'grenadier-smoke':i=>i==='smoke-launcher',
  'mercenary-heavy':i=>['minigun','triple-rocket-launcher','doomsday-rocket-launcher'].includes(i),
  'mercenary-slasher':i=>/-(mace|gladius|longsword|spear)$/.test(i),
  'mercenary-sniper':i=>i==='sniper-rifle',
  'mercenary-elite':i=>['chain-shotgun','heavy-smg','lmg','assault-rifle'].includes(i),
  'pirate-boss':i=>['chain-shotgun','heavy-smg','lmg','assault-rifle'].includes(i),
};
test('pirate raiders arrive with their kind\'s Core gear: weapon pool, shield belt, spacer armor, medicine, biocoding (schema 571)',()=>{
  const kinds=new Set<RaidRole>();let medicine=0,armedChecked=0,spacer=0,slashers=0,raiders=0,biocoded=0;
  for(let seed=1;seed<=40;seed++){
    const w=cycleOpportunity(64),random={rng:seed*40503+11},composition=choosePirateComposition571(seed%2?3000:1500,random);
    if(!composition.roster.length)continue;
    const sites=freeEdge(w,composition.roster.length);
    const group=createRaidGroup(w,{count:sites.length,sites,random,composition,faction331:{factionId:pirateFaction(w).id,family:'pirate'}});
    // Staged and walk-in raiders are generated at once; pod raiders when
    // their pod opens (raid-pods-333.ts), outside this check.
    if(!group)continue;
    for(const id of group.members){
      const p=w.pawns.find(q=>q.id===id);if(!p)continue;const kind=p.raid!.kind334!;kinds.add(kind);raiders++;
      const apparel=w.piles.filter(q=>q.owner.type==='apparel'&&q.owner.pawnId===id),weapon=w.piles.find(q=>q.owner.type==='equipment'&&q.owner.pawnId===id);
      const inventory=w.piles.filter(q=>q.owner.type==='inventory'&&q.owner.pawnId===id);
      expect(apparel.some(a=>a.item==='cloth-shirt'&&apparel.length===1)).toBe(false);
      if(inventory.some(q=>q.item==='medicine'))medicine++;
      if(weapon&&pools[kind]){armedChecked++;expect(pools[kind]!(weapon.item),`${kind} ${weapon.item}`).toBe(true);}
      if(weapon?.weapon?.biocode495){biocoded++;expect(weaponCanBeBiocoded495(weapon.item)).toBe(true);}
      if(weapon&&['frag-grenades','molotovs','emp-grenades','triple-rocket-launcher','doomsday-rocket-launcher'].includes(weapon.item))expect(weapon.weapon!.quality).toBe('normal');
      if(kind==='mercenary-slasher'){slashers++;expect(apparel.some(a=>a.item==='shield-belt')).toBe(true);}
      if(apparel.some(a=>/^(marine|recon)-/.test(a.item))){spacer++;expect(['mercenary-elite','pirate-boss']).toContain(kind);}
    }
    expect(validateRaids(w,SCHEMA_VERSION,new Set())).toEqual([]);
    const copy=JSON.parse(JSON.stringify(w)) as World;expect(validateRaids(copy,SCHEMA_VERSION,new Set())).toEqual([]);
  }
  expect(raiders).toBeGreaterThan(60);
  for(const kind of ['thrasher','scavenger','pirate','mercenary-gunner','mercenary-heavy','mercenary-sniper','mercenary-elite','grenadier-destructive'] as const)expect(kinds.has(kind),kind).toBe(true);
  expect(armedChecked).toBeGreaterThan(30);expect(slashers+spacer+medicine+biocoded).toBeGreaterThan(0);
  expect(spacer).toBeGreaterThan(0);expect(medicine).toBeGreaterThan(0);expect(biocoded).toBeGreaterThan(0);
});

test('a schema 570 save cannot name a schema 571 pirate kind',()=>{
  const late=['mercenary-elite','mercenary-heavy','mercenary-sniper','mercenary-slasher','pirate-boss','grenadier-destructive','grenadier-emp','grenadier-smoke'];
  let w=cycleOpportunity(64),raider:World['pawns'][number]|undefined;
  for(let seed=1;seed<=20&&!raider;seed++){
    w=cycleOpportunity(64);const random={rng:seed*99+5},composition=choosePirateComposition571(2500,random);
    if(!composition.roster.some(r=>late.includes(r)))continue;
    const sites=freeEdge(w,composition.roster.length);
    createRaidGroup(w,{count:sites.length,sites,random,composition,faction331:{factionId:pirateFaction(w).id,family:'pirate'}});
    raider=w.pawns.find(p=>p.raid&&late.includes(p.raid.kind334!));
  }
  expect(raider).toBeDefined();
  expect(validateRaids(w,SCHEMA_VERSION,new Set())).toEqual([]);
  expect(validateRaids(w,570,new Set()).length).toBeGreaterThan(0);
});

test('a smoke launcher has a Core quality from schema 571 (BaseHumanMakeableGun); grenades and rocket launchers never do',()=>{
  const weapon=(item:string,quality:string)=>({id:5,kind:'weapon',item,quantity:1,x:1,z:1,owner:{type:'ground',x:1,z:1},weapon:{quality,hitPoints:100}});
  expect(validWeaponShape(weapon('smoke-launcher','poor'),570)).toBe(false);
  expect(validWeaponShape(weapon('smoke-launcher','normal'),570)).toBe(true);
  expect(validWeaponShape(weapon('smoke-launcher','poor'),SCHEMA_VERSION)).toBe(true);
  for(const item of ['frag-grenades','emp-grenades','molotovs','triple-rocket-launcher','doomsday-rocket-launcher'])
    expect(validWeaponShape(weapon(item,'good'),SCHEMA_VERSION),item).toBe(false);
});
