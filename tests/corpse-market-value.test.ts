import {afterEach,expect,test,vi} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {peaceTalksCamp473} from './scenarios/peace-talks-v473.ts';
import {animalCorpseBaseMarketValue,corpsePileMarketValue,finalizeCorpseMarketValue,humanCorpseBaseMarketValue,mechCorpseBaseMarketValue} from '../src/sim/corpse-market-value.ts';
import {colonyWealth} from '../src/sim/colony-wealth.ts';
import {caravanWealthForStoryteller592} from '../src/sim/caravan-threat-points-592.ts';
import * as capture from '../src/sim/caravan-demand-capture-261.ts';
import * as chance from '../src/sim/caravan-incident-calculation-261.ts';
import {admitBornCaravan261,advanceCaravanIncidents261,caravanMapAllowed261} from '../src/sim/caravan-incidents-261.ts';
import {humanMarketValue} from '../src/sim/pawn-market-value.ts';
import {CORPSE_ROT_TICKS} from '../src/sim/corpses.ts';
import {animalSpecies} from '../src/sim/animal-species.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {appendPileEntries} from '../src/sim/pile-identity-directory.ts';
import {deserializeCampaign,serializeCampaign} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialOwner,type MaterialPile,type World} from '../src/sim/types.ts';
import type {EncounterGroup261} from '../src/sim/caravan-encounter-state-261.ts';
import type {AwayGroup} from '../src/sim/group-capture.ts';

afterEach(()=>vi.restoreAllMocks());
const f=Math.fround;

/** A freshly dead adult cow, as a corpse pile (the 587 caravan test's hare, a cow). */
function cowCorpse(w:World,owner:MaterialOwner,rotProgress=0):MaterialPile {
 const id=w.nextId++,health={...createAnimalMedicalRecord256(w,{species:'cow',ageTicks:adultAgeTicks('cow')}),bloodLoss:BLOOD_UNIT,death:{tick:w.tick,cause:'blood-loss' as const}};
 return {id,item:'cow-corpse',kind:'corpse',quantity:1,owner,corpse:{animalId:id,species:'cow',sex:'female',ageTicks:adultAgeTicks('cow'),health},rot:{progress:rotProgress,atTick:w.tick}} as MaterialPile;
}

test('a corpse is worth 0.6 of its race butchery, by its hit points, and nothing once no longer fresh',()=>{
 // Human: meat 140 x 0.8 + leather 75 x 4.2 = 427, x 0.6 = 256.2, rounded to five above 200.
 expect(humanCorpseBaseMarketValue()).toBeCloseTo(256.2,4);
 expect(finalizeCorpseMarketValue(humanCorpseBaseMarketValue(),0,true)).toBe(255);
 // Cow (body size 2.4): meat 336 x 2 + plain leather 96 x 2.1 = 873.6, x 0.6 = 524.16 -> 525.
 expect(animalCorpseBaseMarketValue('cow')).toBeCloseTo(524.16,3);
 expect(finalizeCorpseMarketValue(animalCorpseBaseMarketValue('cow'),0,true)).toBe(525);
 // Insects: Core's BaseInsect meat is worth 0.5, and they have no leather.
 const s=animalSpecies('megaspider');expect(s.leatherItem).toBeNull();
 expect(animalCorpseBaseMarketValue('megaspider')).toBeCloseTo(f(f(Math.round(s.rawMeat)*.5)*.6),4);
 // Mechanoids: their butcher products only, never rotting.
 expect(mechCorpseBaseMarketValue('lancer')).toBeCloseTo(15*1.9*.6,4);
 expect(mechCorpseBaseMarketValue('centipede-burner')).toBeCloseTo((30*1.9+10*9)*.6,4);
 // StatPart_Health: at half its 100 hit points a corpse keeps a tenth; not fresh, nothing.
 expect(finalizeCorpseMarketValue(humanCorpseBaseMarketValue(),50,true)).toBeCloseTo(f(f(256.2)*.1),3);
 expect(finalizeCorpseMarketValue(humanCorpseBaseMarketValue(),0,false)).toBe(0);
 const w=deconstructionCamp(3,48),fresh=cowCorpse(w,{type:'ground',x:2,z:2}),rotten=cowCorpse(w,{type:'ground',x:3,z:2},CORPSE_ROT_TICKS);
 expect(corpsePileMarketValue(fresh,w.tick)).toBe(525);
 expect(corpsePileMarketValue(fresh,w.tick+CORPSE_ROT_TICKS)).toBe(0);
 expect(corpsePileMarketValue(rotten,w.tick)).toBe(0);
 expect(corpsePileMarketValue({...fresh,damage:50},w.tick)).toBeCloseTo(f(f(524.16)*.1),2);
});

test('colony wealth counts every fresh corpse on the map, not under the fog, and a dead colonist with its things',()=>{
 const w=deconstructionCamp(3,48);(w as {schemaVersion:number}).schemaVersion=SCHEMA_VERSION;
 const before=colonyWealth(w);
 const corpse=cowCorpse(w,{type:'ground',x:30,z:30});appendPileEntries(w.piles,corpse);
 const withCorpse=colonyWealth(w);
 expect(withCorpse.unpricedPileIds).not.toContain(corpse.id);
 expect(withCorpse.items-before.items).toBe(525);
 expect(withCorpse.knownStorytellerWealth-before.knownStorytellerWealth).toBe(525);
 // Once rotting it stays priced, at nothing.
 w.tick+=CORPSE_ROT_TICKS;
 const rotting=colonyWealth(w);
 expect(rotting.unpricedPileIds).not.toContain(corpse.id);
 expect(rotting.items).toBe(before.items);
 w.tick-=CORPSE_ROT_TICKS;
 // Core's WealthWatcher skips what lies under the fog.
 w.tiles[30*w.width+30]!.fogged=true;
 expect(colonyWealth(w).items).toBe(before.items);
 delete w.tiles[30*w.width+30]!.fogged;
 // A colonist who has just died lies where it fell: its Pawn value leaves,
 // its body is a fresh human corpse, and what it wears still counts.
 const p=w.pawns[0]!,purse={id:w.nextId++,item:'silver',kind:'silver',quantity:100,owner:{type:'inventory',pawnId:p.id}} as MaterialPile;
 appendPileEntries(w.piles,purse);
 const alive=colonyWealth(w),person=humanMarketValue(p);
 expect(alive.items-before.items).toBe(525+100);
 p.state='dead';p.health={...p.health!,death:{tick:w.tick,cause:'blood-loss'}};
 const dead=colonyWealth(w);
 expect(dead.pawnsKnown).toBeCloseTo(alive.pawnsKnown-person,4);
 expect(dead.items-alive.items).toBe(255);
 // Once its body is lost (taken away or destroyed), its things no longer count.
 p.body={observedAt:w.tick,lostAt:w.tick};
 expect(colonyWealth(w).items).toBe(before.items+525);
});

test('a caravan counts a fresh corpse it carries at 0.7, priced at the tick',()=>{
 const w=deconstructionCamp(3,48),corpse=cowCorpse(w,{type:'inventory',pawnId:w.pawns[0]!.id});
 const group={items:[corpse],packed:[],members:[],animalOwners:{members:[]}} as unknown as AwayGroup;
 expect(caravanWealthForStoryteller592(group,SCHEMA_VERSION,w.tick)).toBeCloseTo(525*.7,4);
 expect(caravanWealthForStoryteller592(group,SCHEMA_VERSION,w.tick+CORPSE_ROT_TICKS)).toBe(0);
 // Without a tick a corpse stays unpriced, as before this lot.
 expect(caravanWealthForStoryteller592(group,SCHEMA_VERSION)).toBe(0);
});

test('a caravan carrying a fresh corpse can receive a demand for it, priced by its market value',()=>{
 const {w:prepared,groupId}=peaceTalksCamp473(false),w=deserializeCampaign(serializeCampaign(prepared)) as World;
 const record=w.worldGroups!.groups.find(r=>r.state.id===groupId)! as EncounterGroup261,g=record.state as AwayGroup;
 let tile=g.tile;while(!caravanMapAllowed261(w,tile))tile++;g.tile=tile;
 admitBornCaravan261(w,record);w.tick=Math.ceil((w.tick+1)/100)*100;g.lastPersonalTick=w.tick;
 const carrier=g.members.find(m=>!m.prisoner)!,corpse=cowCorpse(w,{type:'inventory',pawnId:carrier.id});
 (g.items as MaterialPile[]).push(corpse);
 const captured=capture.captureCurrentDemand261(g,w.worldFactions!.playerFactionId,w.schemaVersion,w.tick);
 expect(captured.ok).toBe(true);
 if(!captured.ok)return;
 expect(captured.capture.objects.find(o=>o.id===corpse.id)?.unitMarketValue).toBe(525);
 // Without the tick, the historical capture refuses the unpriced corpse.
 expect(capture.captureCurrentDemand261(g,w.worldFactions!.playerFactionId,w.schemaVersion).ok).toBe(false);
 vi.spyOn(chance,'caravanIncidentOccurs261').mockImplementation((_biome,incident)=>incident==='demand');
 vi.spyOn(capture,'selectCurrentDemand261').mockImplementation(()=>({kind:'selected',lines:[{kind:'pile',id:corpse.id,quantity:1}],drawsUsed:0}));
 expect(advanceCaravanIncidents261(w)).toBe(true);
 const pending=record.pending261;
 expect(pending?.kind).toBe('demand');
 if(pending?.kind!=='demand')return;
 // The real producer kept the corpse line with its fresh price. Giving it is
 // the generic pile payment (caravan-encounter-producers261). Like
 // caravan-threat-points-592, this prepared camp jumps its clock to the next
 // incident frontier without the world pawns, so it is not saved here.
 expect(JSON.stringify(pending)).toContain(`"id":${corpse.id}`);
},600_000);
