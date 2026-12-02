import {expect,test} from 'vitest';
import {createWorldUiModels} from './helpers/native-pregame-world-site-model.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {advanceTradeRequests284} from '../src/sim/trade-request-runtime-284.ts';
import {tradeRequestHomeCandidates447,tradeRequestSettlementCandidates284,tradeRequestProductCandidates284} from '../src/sim/trade-request-selection-284.ts';
import {testTradeRequest447} from '../src/sim/trade-request-test-run-447.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {preparePlanetNavigation256} from '../src/sim/planet-route-256.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {stackLetters352,validLetters352} from '../src/sim/letters-352.ts';
import {naturalQuestHit446} from '../src/sim/natural-quests-446.ts';
import {advanceWorldSites263} from '../src/sim/world-sites-runtime-263.ts';
import {newQuestCalendar263} from '../src/sim/world-quest-calendar-263.ts';
import {preparePeaceTalksBirth293,testPeaceTalks447} from '../src/sim/peace-talks-producer-293.ts';
import {questGenerationRandom447} from '../src/sim/quest-generation-random-447.ts';

/** Local economy and actual geography on the existing bounded 92-tile
 * component. These tests do not admit a full geographic campaign. */
function tradeCamp(){
 const {baseWorld:root,homeTile}=createWorldUiModels();
 if(root.planet?.revision!==3)throw Error('Bounded geography missing');preparePlanetNavigation256(root.planet);
 initialWorldRegistry(root);advanceTradeRequests284(root);
 // Finite acquired test stock plus one mature cotton plant mark the family
 // makeable. No production/harvest is credited by the TestRun itself.
 root.resources=[];root.piles=[];root.structures=[];root.jobs=[];
 root.tiles=root.tiles.map(()=>({terrain:'soil-natural'}));
 root.resources.push({id:root.nextId++,kind:'cotton',amount:1,x:8,z:8,growth:1,growthTick:root.tick});
 for(let left=4000,cell=0;left>0;cell++){
  const quantity=Math.min(left,ITEM_DEFINITIONS.cloth.stackLimit);
  root.piles.push({id:root.nextId++,item:'cloth',kind:'textile',quantity,owner:{type:'ground',x:cell%root.width,z:Math.floor(cell/root.width)}});left-=quantity;
 }
 return {root,homeTile};
}

test('real local selectors and TestRun keep finite owners, request IDs and campaign RNG untouched',()=>{
 const {root,homeTile}=tradeCamp(),before=JSON.stringify(root),homes=tradeRequestHomeCandidates447(root);
 expect(homes).toHaveLength(1);expect(homes[0]!.tile).toBe(homeTile);
 expect(tradeRequestSettlementCandidates284(root,homeTile).length).toBeGreaterThan(0);
 const products=tradeRequestProductCandidates284(root,homes[0]!.home);
 expect(products.eligible.some(p=>p.def.family==='cloth'&&p.quantity>0&&p.quantity<=4000)).toBe(true);
 const random=new VerseRand(318777),start=random.state;
 expect(testTradeRequest447(root,random)).toBe(true);
 expect(random.state.iterations-start.iterations).toBe(5);
 expect(JSON.stringify(root)).toBe(before);
 expect(root.tradeRequests284!.entries).toEqual([]);
 const replay=VerseRand.fromState(start);expect(testTradeRequest447(root,replay)).toBe(true);expect(replay.state).toEqual(random.state);
});

test('the natural quest letter opens the actual request produced in the shared stream',()=>{
 const {root}=tradeCamp();
 root.gameProfile=crashlandedProfile();
 for(let left=65000,cell=256;left>0;cell++){
  const quantity=Math.min(left,ITEM_DEFINITIONS.silver.stackLimit);
  root.piles.push({id:root.nextId++,item:'silver',kind:'silver',quantity,owner:{type:'ground',x:cell%root.width,z:Math.floor(cell/root.width)}});left-=quantity;
 }
 delete root.economy;adoptColonyEconomy(root);
 const seed=318785,hit=naturalQuestHit446(seed,3,1)!;
 root.tick=hit/10;
 expect(root.pawns.length+root.economy!.wealth.knownStorytellerWealth*.0001).toBeGreaterThan(8);
 expect(testTradeRequest447(root,new VerseRand(seed))).toBe(true);
 const calendar=newQuestCalendar263(1200000,root.rng,root.pawns.map(pawn=>pawn.id));
 calendar.natural446={adoptedAtCore:1800000,seed,iterations:0,firstCycle:3};
 calendar.nextCheckCore=hit;
 root.worldSites263={revision:1,nextId:1,entries:[],quest:calendar};

 advanceWorldSites263(root);
 expect(calendar.opportunities).toBe(1);
 expect(calendar.recent[0]).toBe('trade-request');
 expect(root.tradeRequests284!.entries).toHaveLength(1);
 const created=root.tradeRequests284!.entries[0]!;
 expect(stackLetters352(root.letters352).at(-1)?.offer).toEqual({kind:'trade-request',id:created.id});
 expect(validLetters352(root as unknown as Record<string,unknown>,root.schemaVersion)).toBe(true);
});

test('peace talks TestRun spends the map, faction and site draws before Run spends its own duration',()=>{
 const {baseWorld:root}=createWorldUiModels();
 initialWorldRegistry(root);root.worldSites263={revision:1,nextId:1,entries:[]};
 const random=new VerseRand(4115),draws=questGenerationRandom447(random),initial=JSON.stringify(root);
 expect(testPeaceTalks447(root,draws)).toBe(false);
 expect(random.state.iterations).toBe(1);expect(JSON.stringify(root)).toBe(initial);

 const factions=root.worldFactions!,faction=factions.factions.find(row=>row.def==='OutlanderCivil')!;
 const a=Math.min(faction.id,factions.playerFactionId),b=Math.max(faction.id,factions.playerFactionId);
 const relation=factions.relations.find(row=>row.aId===a&&row.bId===b)!;
 relation.goodwill=-80;relation.kind='hostile';
 const before=JSON.stringify(root);
 expect(testPeaceTalks447(root,draws)).toBe(true);
 expect(random.state.iterations).toBe(4);expect(JSON.stringify(root)).toBe(before);

 const prepared=preparePeaceTalksBirth293(root,draws);
 if(!prepared.ok)throw Error(prepared.reason);
 const oracle=new VerseRand(4115);
 for(let i=0;i<7;i++)oracle.range(0,1);
 const days=oracle.rangeInclusive(12,28);
 expect(random.state).toEqual(oracle.state);
 expect(prepared.site).toMatchObject({factionId:faction.id,expiresAtCore:days*60000});
 expect(JSON.stringify(root)).toBe(before);
 prepared.commit();expect(root.worldSites263!.entries).toEqual([prepared.site]);
 expect(root.worldSites263!.nextId).toBe(2);
});
