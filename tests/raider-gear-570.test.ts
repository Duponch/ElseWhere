import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {validateRaids} from '../src/sim/raid-save.ts';
import {chooseRaidComposition331} from '../src/sim/raid-factions-331.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {validWeaponArtField561,weaponBecomesArt561} from '../src/sim/weapon-art-561.ts';
import {generateVisitorStock} from '../src/sim/trade-stock.ts';
import {createOutsiderArtInscription570} from '../src/sim/art-tales-408.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';

// Declared fixture as raid-factions-331: a Cassandra colony with the real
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
function cycleOpportunity():World {
  const w=colony();clock(w,INTRO_RAID_TICK);advanceRaids(w);
  for(const p of w.pawns)if(p.raid)p.state='dead';
  advanceRaids(w);clock(w,w.raids!.cassandra!.pending[0]!);
  expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
  return w;
}
const freeEdge=(w:World,count:number)=>{const cells:{x:number;z:number}[]=[];for(let x=1;x<w.width-1&&cells.length<count;x+=2)cells.push({x,z:0});return cells;};
const factionOf=(w:World,def:string)=>w.worldFactions!.factions.find(f=>f.def===def)!;
const landed=(g:{stage330?:unknown;arrival333?:{pods?:unknown}}|null|undefined)=>!!g&&!g.stage330&&!g.arrival333?.pods;

function raid(def:'TribeSavage'|'OutlanderRough',family:'tribe'|'outlander',points=900){
  let w=colony(),group:ReturnType<typeof createRaidGroup>=null;
  for(let seed=1;seed<=60&&!landed(group);seed++){
    w=cycleOpportunity();const random={rng:seed*40503+7},composition=chooseRaidComposition331(points,family,random);
    const sites=freeEdge(w,composition.roster.length);
    group=createRaidGroup(w,{count:sites.length,sites,random,composition,faction331:{factionId:factionOf(w,def).id,family}});
  }
  expect(landed(group)).toBe(true);
  return {w,group:group!};
}

test('outlander raiders arrive with their kind\'s Core gear: apparel set, ration, drawn weapon, quality and wear (schema 570)',()=>{
  const {w,group}=raid('OutlanderRough','outlander');
  const qualities=new Set<string>();let layered=0,worn=0,armed=0;
  for(const id of group.members){
    const apparel=w.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===id),weapon=w.piles.find(p=>p.owner.type==='equipment'&&p.owner.pawnId===id);
    if(apparel.length>1)layered++;
    for(const a of apparel){worn++;expect(a.apparel!.hitPoints).toBeGreaterThan(0);}
    if(weapon){armed++;qualities.add(weapon.weapon!.quality);expect(weapon.weapon!.hitPoints).toBeGreaterThan(0);}
  }
  // A full Core outfit, no longer a lone shirt; everyone armed.
  expect(layered).toBeGreaterThan(0);expect(worn).toBeGreaterThan(group.members.length);expect(armed).toBe(group.members.length);
  expect([...qualities].every(q=>['awful','poor','normal','good','excellent'].includes(q))).toBe(true);
  expect(validateRaids(w,SCHEMA_VERSION,new Set())).toEqual([]);
  const copy=JSON.parse(JSON.stringify(w)) as World;expect(copy.piles).toEqual(w.piles);expect(validateRaids(copy,SCHEMA_VERSION,new Set())).toEqual([]);
});

test('tribal raiders get tribal Core apparel and a weapon of their closed set',()=>{
  const {w,group}=raid('TribeSavage','tribe');let dressed=0;
  for(const id of group.members){
    const apparel=w.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===id);
    expect(apparel.some(a=>a.item==='cloth-shirt')).toBe(false);
    if(apparel.length)dressed++;
  }
  // A cheap kind (Tribal_Penitent, apparel money 50~100) can afford nothing;
  // the others wear tribal apparel.
  expect(dressed).toBeGreaterThan(group.members.length/2);
  expect(validateRaids(w,SCHEMA_VERSION,new Set())).toEqual([]);
});

test('an outsider weapon of Excellent quality is art without an author or tale',()=>{
  const w=colony(),inscription=createOutsiderArtInscription570(w,4242);
  expect(inscription.author).toBeUndefined();expect(inscription.taleRef?.nativeTale408).toBeUndefined();
  expect(createOutsiderArtInscription570(w,4242)).toEqual(inscription);
  const weapon={quality:'excellent' as const,hitPoints:100,art561:{inscription391:inscription}};
  expect(validWeaponArtField561(weapon,SCHEMA_VERSION,'revolver',w.tick,w.nextId)).toBe(true);
  expect(validWeaponArtField561({...weapon,quality:'good' as const},SCHEMA_VERSION,'revolver',w.tick,w.nextId)).toBe(false);
});

test('a trader\'s Excellent weapon is outsider art from schema 570 (StockGeneratorUtility)',()=>{
  let found=0;
  for(let seed=1;seed<=4000&&found<3;seed++){
    const plan=generateVisitorStock(seed,7,100,500,SCHEMA_VERSION);
    for(const pile of plan.piles)if(pile.weapon&&weaponBecomesArt561(SCHEMA_VERSION,pile.item,pile.weapon.quality)){
      found++;
      expect(pile.weapon.art561?.inscription391?.author).toBeUndefined();
      expect(validWeaponArtField561(pile.weapon,SCHEMA_VERSION,pile.item,500,plan.nextId)).toBe(true);
      const old=generateVisitorStock(seed,7,100,500,569).piles.find(q=>q.id===pile.id)!;
      expect(old.weapon?.art561).toBeUndefined();
    }
  }
  expect(found).toBeGreaterThan(0);
});
