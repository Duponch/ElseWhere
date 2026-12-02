import {beforeEach,expect,test,vi} from 'vitest';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {TRADE_REQUEST_CONTENT_284} from '../src/sim/trade-request-content-284.ts';
import {chooseNaturalQuest446} from '../src/sim/natural-quests-446.ts';

/** Finite node-order contract. Selector outputs are declared here; no owned
 * geographic colony, available stock, natural incident or voyage is claimed.
 * Existing accessibility/route suites qualify those independent readers. */
const readers=vi.hoisted(()=>({
 homes:vi.fn(),settlements:vi.fn(),products:vi.fn(),route:vi.fn(),birth:vi.fn(),rewards:vi.fn(),
}));
vi.mock('../src/sim/trade-request-selection-284.ts',()=>({
 tradeRequestHomeCandidates447:readers.homes,
 tradeRequestSettlementCandidates284:readers.settlements,
 tradeRequestProductCandidates284:readers.products,
}));
vi.mock('../src/sim/group-travel-estimate.ts',()=>({previewTradeRequestItinerary284:readers.route}));
vi.mock('../src/sim/trade-request-producer-284.ts',()=>({prepareTradeRequestBirth284:readers.birth}));
vi.mock('../src/sim/trade-request-rewards-284.ts',()=>({draftTradeRequestRewards284:readers.rewards}));
import {testTradeRequest447} from '../src/sim/trade-request-test-run-447.ts';

const cloth=TRADE_REQUEST_CONTENT_284.find(d=>d.family==='cloth')!;
let root:World,home:World;
beforeEach(()=>{
 vi.clearAllMocks();
 // Scalar state includes the actual identity/offer frontiers whose mutation
 // would turn a dry node check into a fabricated birth.
 root={schemaVersion:SCHEMA_VERSION,tick:1234,nextId:91,rng:453,worldMaps:{campaignSeed:77},tradeRequests284:{revision:1,nextId:8,entries:[]}} as unknown as World;
 home={tick:root.tick,pawns:[{id:7}],piles:[{id:8}],nextId:root.nextId} as World;
 readers.homes.mockReturnValue([{id:3,tile:12,home}]);
 readers.settlements.mockReturnValue([{id:5,tile:18}]);
 readers.products.mockReturnValue({wealth:{value:50000},eligible:[{def:cloth,quantity:600}]});
 readers.route.mockReturnValue({ok:true,durationCore:60000});
 readers.birth.mockImplementation(()=>{throw Error('TestRun must not prepare a birth');});
 readers.rewards.mockImplementation(()=>{throw Error('TestRun must not generate rewards');});
});
function calls(random:VerseRand){
 return {integer:vi.spyOn(random,'range'),inclusive:vi.spyOn(random,'rangeInclusive'),float:vi.spyOn(random,'rangeFloat')};
}
function compareState(random:VerseRand,expected:(r:VerseRand)=>void){const replay=new VerseRand(318777);expected(replay);expect(random.state).toEqual(replay.state);}

test('successful root TestRun consumes map, settlement, duration, product and value on the shared stream only',()=>{
 const random=new VerseRand(318777),seen=calls(random),before=JSON.stringify([root,home]);
 expect(testTradeRequest447(root,random)).toBe(true);
 expect(seen.integer.mock.calls).toEqual([[0,1],[0,1],[12,29],[0,1]]);
 expect(seen.inclusive.mock.calls).toEqual([[12,28]]);expect(seen.float.mock.calls).toEqual([[1.5,2.1]]);
 compareState(random,r=>{r.range(0,1);r.range(0,1);r.rangeInclusive(12,28);r.range(0,1);r.rangeFloat(1.5,2.1);});
 expect(readers.route).toHaveBeenCalledWith(home,[12,18]);expect(readers.products).toHaveBeenCalledWith(root,home);
 expect(readers.products.mock.invocationCallOrder[0]).toBeGreaterThan(readers.route.mock.invocationCallOrder[0]!);
 expect(readers.birth).not.toHaveBeenCalled();expect(readers.rewards).not.toHaveBeenCalled();expect(JSON.stringify([root,home])).toBe(before);
});
test('missing map and settlement stop before duration without acceptance or reward draws',()=>{
 readers.homes.mockReturnValueOnce([]);
 const noMap=new VerseRand(318777);expect(testTradeRequest447(root,noMap)).toBe(false);expect(noMap.state.iterations).toBe(0);expect(readers.settlements).not.toHaveBeenCalled();
 readers.settlements.mockReturnValueOnce([]);
 const noSettlement=new VerseRand(318777),seen=calls(noSettlement);expect(testTradeRequest447(root,noSettlement)).toBe(false);
 expect(seen.integer.mock.calls).toEqual([[0,1]]);expect(seen.inclusive).not.toHaveBeenCalled();expect(seen.float).not.toHaveBeenCalled();expect(readers.route).not.toHaveBeenCalled();expect(readers.products).not.toHaveBeenCalled();
});
test('an unrepresentable chosen route keeps its duration draw and does not invent a product',()=>{
 readers.route.mockReturnValueOnce({ok:false,reason:'Declared unavailable itinerary'});
 const random=new VerseRand(318777),seen=calls(random),before=JSON.stringify([root,home]);expect(testTradeRequest447(root,random)).toBe(false);
 expect(seen.inclusive.mock.calls).toEqual([[12,28]]);expect(seen.float).not.toHaveBeenCalled();expect(readers.products).not.toHaveBeenCalled();
 compareState(random,r=>{r.range(0,1);r.range(0,1);r.rangeInclusive(12,28);});expect(JSON.stringify([root,home])).toBe(before);
});
test('a duration above 28 days refuses only after GetRequestedThing, without the later reward-value draw',()=>{
 readers.route.mockReturnValueOnce({ok:true,durationCore:21*60000});
 const random=new VerseRand(318777),seen=calls(random),before=JSON.stringify([root,home]);expect(testTradeRequest447(root,random)).toBe(false);
 expect(readers.products).toHaveBeenCalledOnce();expect(seen.integer.mock.calls).toEqual([[0,1],[0,1],[12,29],[0,1]]);expect(seen.float).not.toHaveBeenCalled();
 compareState(random,r=>{r.range(0,1);r.range(0,1);r.rangeInclusive(12,28);r.range(0,1);});expect(JSON.stringify([root,home])).toBe(before);
});
test('missing requested content refuses after duration, with no selection draw for an empty list',()=>{
 readers.products.mockReturnValueOnce({wealth:{value:50000},eligible:[]});
 const random=new VerseRand(318777),seen=calls(random);expect(testTradeRequest447(root,random)).toBe(false);
 expect(seen.integer.mock.calls).toEqual([[0,1],[0,1],[12,29]]);expect(seen.float).not.toHaveBeenCalled();expect(readers.birth).not.toHaveBeenCalled();expect(readers.rewards).not.toHaveBeenCalled();
});
test('a zero-weight TradeRequest still consumes its TestRun before the root reservoir weight is evaluated',()=>{
 const random=new VerseRand(318777),before=JSON.stringify([root,home]);
 // Population chance is nonzero but small; the declared first value picks
 // the nonpopulation family. Only ItemStash and TradeRequest are eligible.
 const chance=vi.spyOn(random,'chance').mockReturnValueOnce(false);
 const selected=chooseNaturalQuest446(random,{points:0,progress:0,daysPassed:30,adjustedPopulation:11,adaptationDays:0,recent:[],canRun:key=>key==='item-stash'||key==='trade-request'&&testTradeRequest447(root,random)});
 expect(selected).toBe('item-stash');expect(chance).toHaveBeenCalledOnce();
 compareState(random,r=>{r.range(0,1);r.range(0,1);r.rangeInclusive(12,28);r.range(0,1);r.rangeFloat(1.5,2.1);r.rangeFloat(0,1);});
 expect(JSON.stringify([root,home])).toBe(before);
});
