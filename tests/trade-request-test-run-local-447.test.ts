import {expect,test} from 'vitest';
import {createWorldUiModels} from './helpers/native-pregame-world-site-model.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {advanceTradeRequests284} from '../src/sim/trade-request-runtime-284.ts';
import {tradeRequestHomeCandidates447,tradeRequestSettlementCandidates284,tradeRequestProductCandidates284} from '../src/sim/trade-request-selection-284.ts';
import {testTradeRequest447} from '../src/sim/trade-request-test-run-447.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {preparePlanetNavigation256} from '../src/sim/planet-route-256.ts';

/** Real readers on the existing bounded 92-tile component and a declared
 * 32-cell local economy. This is neither a saveable geographic campaign nor
 * evidence of a natural quest, harvest, production or caravan journey. */
test('real local selectors and TestRun keep finite owners, request IDs and campaign RNG untouched',()=>{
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
 const before=JSON.stringify(root),homes=tradeRequestHomeCandidates447(root);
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
