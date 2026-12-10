import {expect,test} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {draftForeignRoster261} from '../src/sim/caravan-foreign-roster-261.ts';
import {validPendingEncounterShape261} from '../src/sim/caravan-pending-save-261.ts';
import {validComposition} from '../src/sim/raid-save.ts';
import {RAID_MAKERS_331,isRaidMaker331} from '../src/sim/raid-factions-331.ts';
import {PIRATE_MAKERS_571,isPirateMaker571} from '../src/sim/pirate-raids-571.ts';
import {isWeaponItem} from '../src/sim/equipment-rules.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';

// Declared fixture as raider-gear-570: a colony with the real default world
// faction registry generated on a synthetic ring of tiles.
function colony():World {
  const w=deconstructionCamp(3,48);
  w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
  w.gameProfile=crashlandedProfile();adoptColonyEconomy(w);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  return w;
}
const faction=(w:World,def:string)=>w.worldFactions!.factions.find(f=>f.def===def)!.id;
const gearOf=(roster:{items:readonly {owner:{type:string;pawnId?:number};item:string}[]},id:number,type:string)=>roster.items.filter(p=>p.owner.type===type&&p.owner.pawnId===id);

test('an ambush or temporary map raid is a Core Combat group of its actual faction with each kind\'s gear (schema 572)',()=>{
  const w=colony();
  for(const [def,maker] of [['Pirate',(g:unknown)=>isPirateMaker571(g)],['TribeSavage',(g:unknown)=>isRaidMaker331(g)&&RAID_MAKERS_331[g].family==='tribe'],['OutlanderRough',(g:unknown)=>isRaidMaker331(g)&&RAID_MAKERS_331[g].family==='outlander']] as const){
    let dressed=0,people=0;
    for(let seed=1;seed<=12;seed++){
      const roster=draftForeignRoster261(w,'combat',faction(w,def),900,seed*7919)!;
      expect(roster).not.toBeNull();
      const c=roster.composition!;
      expect(maker(def==='Pirate'?c.group571:c.group331)).toBe(true);
      expect(validComposition(c,c.roster.length,SCHEMA_VERSION,true,true,true)).toBe(true);
      expect(roster.kinds572).toEqual(c.roster);expect(roster.people).toHaveLength(c.roster.length);
      for(const p of roster.people){
        people++;expect(p.raid).toBeUndefined();expect(p.worldAffiliation259?.factionId).toBe(faction(w,def));
        const apparel=gearOf(roster,p.id,'apparel'),weapon=gearOf(roster,p.id,'equipment');
        if(apparel.length>1||apparel.length===1&&apparel[0]!.item!=='cloth-shirt')dressed++;
        expect(weapon.length).toBeLessThanOrEqual(1);for(const piece of weapon)expect(isWeaponItem(piece.item)).toBe(true);
      }
      expect(roster.nextId).toBeGreaterThan(w.nextId);
      // The pending encounter keeps each person's kind until the battlefield entry.
      const pending={revision:1,kind:'ambush',decision:'forced',atCore:w.tick*10,factionId:faction(w,def),people:roster.people,animals:[],items:roster.items,packed:[],kinds572:roster.kinds572};
      expect(validPendingEncounterShape261(pending,SCHEMA_VERSION,roster.nextId,w.tick*10)).toBe(true);
      expect(validPendingEncounterShape261(pending,571,roster.nextId,w.tick*10)).toBe(false);
      expect(validPendingEncounterShape261({...pending,kinds572:roster.kinds572!.slice(1)},SCHEMA_VERSION,roster.nextId,w.tick*10)).toBe(false);
    }
    // Core outfits, no longer a lone shirt for everyone.
    expect(dressed/people,def).toBeGreaterThan(.5);
  }
  // Every pirate option list is Core's (sanity of the shared table).
  expect(Object.keys(PIRATE_MAKERS_571)).toHaveLength(6);
});

test('below its family minimum (a 35-point tribal site guard) and before schema 572 the historical producer stays',()=>{
  const w=colony();
  const guard=draftForeignRoster261(w,'combat',faction(w,'TribeSavage'),35,4242)!;
  expect(guard.kinds572).toBeUndefined();expect(guard.people).toHaveLength(1);
  const old=colony();old.schemaVersion=571 as World['schemaVersion'];
  const roster=draftForeignRoster261(old,'combat',faction(old,'TribeSavage'),900,4242)!;
  expect(roster.kinds572).toBeUndefined();
  expect(roster.composition!.roster.every(r=>['drifter','thrasher','scavenger','pirate'].includes(r))).toBe(true);
  for(const p of roster.people)expect(gearOf(roster,p.id,'apparel').map(a=>a.item)).toEqual(['cloth-shirt']);
});
