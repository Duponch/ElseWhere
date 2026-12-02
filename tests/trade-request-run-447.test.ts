import {beforeEach,expect,test,vi} from 'vitest';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {questGenerationRandom447} from '../src/sim/quest-generation-random-447.ts';
import {healthRandom} from '../src/sim/health.ts';
import {TRADE_REQUEST_CONTENT_284} from '../src/sim/trade-request-content-284.ts';
import {tradeRequestRewardBudget284,tradeRequestRewardBudgetFromFactor284,tradeRequestDuration284} from '../src/sim/trade-request-rules-284.ts';

/** Finite producer/transaction contract with declared reader results. This
 * does not qualify a geographic save, route, stock or full Core reward table. */
const readers=vi.hoisted(()=>({homes:vi.fn(),settlements:vi.fn(),products:vi.fn(),route:vi.fn(),map:vi.fn(),access:vi.fn(),rewards:vi.fn(),log:vi.fn()}));
vi.mock('../src/sim/trade-request-selection-284.ts',()=>({tradeRequestHomeCandidates447:readers.homes,tradeRequestSettlementCandidates284:readers.settlements,tradeRequestProductCandidates284:readers.products}));
vi.mock('../src/sim/group-travel-estimate.ts',()=>({previewTradeRequestItinerary284:readers.route}));
vi.mock('../src/sim/world-map-context.ts',()=>({registeredMap:readers.map}));
vi.mock('../src/sim/world-faction-access.ts',()=>({worldSettlementAccess256:readers.access}));
vi.mock('../src/sim/trade-request-rewards-284.ts',()=>({draftTradeRequestRewards284:readers.rewards}));
vi.mock('../src/sim/trade-request-runtime-284.ts',()=>({canLogTradeRequest284:readers.log}));
import {prepareTradeRequestBirth284} from '../src/sim/trade-request-producer-284.ts';

const cloth=TRADE_REQUEST_CONTENT_284.find(d=>d.family==='cloth')!;
let root:World,first:World,chosenHome:World;
beforeEach(()=>{
 vi.clearAllMocks();
 const body=()=>({pawns:[],piles:[],packed:[],structures:[],resources:{},tiles:[],research:{}} as unknown as World);
 first=body();chosenHome=body();
 root={schemaVersion:SCHEMA_VERSION,tick:1234,nextId:91,rng:453,
  worldMaps:{campaignSeed:77,sites:[{id:3,tile:12,kind:'settlement',map:first},{id:7,tile:13,kind:'settlement',map:chosenHome}]},
  worldFactions:{leaders:[{factionId:4,pawn:{id:61}}]},planet:{revision:3},
  tradeRequests284:{revision:1,nextId:8,entries:[]}} as unknown as World;
 // The selector's projection differs by reference from the actual owner.
 readers.homes.mockReturnValue([{id:7,tile:13,home:{...chosenHome}}]);
 readers.map.mockImplementation((_root:World,id:number)=>id===3?first:id===7?chosenHome:undefined);
 readers.settlements.mockReturnValue([{id:5,tile:18,factionId:4,name:'Declared settlement'}]);
 readers.products.mockReturnValue({wealth:{value:50000},eligible:[{def:cloth,quantity:600}]});
 readers.route.mockReturnValue({ok:true,durationCore:60000});
 readers.access.mockReturnValue({ok:true,goodwill:10});readers.log.mockReturnValue(true);
 readers.rewards.mockImplementation((input:{nextId:number;rng:number})=>({options:[{id:1,goodwill:8,original:[],items:[]}],nextId:input.nextId,rng:input.rng}));
});
const snapshot=()=>JSON.stringify([root,first,chosenHome]);

test('shared Run selects the actual home and consumes singleton integers and floating budget in Core node order',()=>{
 const random=new VerseRand(318777),integers=vi.spyOn(random,'range'),floats=vi.spyOn(random,'rangeFloat'),before=snapshot();
 const birth=prepareTradeRequestBirth284(root,questGenerationRandom447(random));expect(birth.ok).toBe(true);if(!birth.ok)throw Error(birth.reason);
 const replay=new VerseRand(318777),acceptance=replay.rangeFloat(4,8);replay.range(0,1);replay.range(0,1);const days=replay.rangeInclusive(12,28);replay.range(0,1);const factor=replay.rangeFloat(1.5,2.1);
 expect(integers.mock.calls).toEqual([[0,1],[0,1],[12,29],[0,1]]);expect(floats.mock.calls).toEqual([[4,8],[1.5,2.1]]);expect(random.state).toEqual(replay.state);
 expect(birth.request.homeMapId).toBe(7);expect(birth.request.durationCore).toBe(days*60000);
 expect(birth.request.offerExpiresAtCore).toBe(root.tick*10+Math.trunc(Math.fround(acceptance*60000)));
 expect(birth.request.rewardBudget).toBe(tradeRequestRewardBudgetFromFactor284(cloth.baseMarketValue,600,50000,factor));
 expect(readers.route).toHaveBeenCalledWith(chosenHome,[13,18]);expect(readers.products).toHaveBeenCalledWith(root,chosenHome);
 expect(integers.mock.invocationCallOrder[2]).toBeLessThan(readers.route.mock.invocationCallOrder[0]!);
 expect(readers.products.mock.invocationCallOrder[0]).toBeGreaterThan(readers.route.mock.invocationCallOrder[0]!);
 expect(readers.rewards.mock.invocationCallOrder[0]).toBeGreaterThan(floats.mock.invocationCallOrder[1]!);
 expect(snapshot()).toBe(before);expect(birth.current()).toBe(true);
 birth.commit();expect(root.tradeRequests284!.entries).toEqual([birth.request]);expect(root.tradeRequests284!.nextId).toBe(9);expect(root.nextId).toBe(91);expect(root.rng).toBe(453);expect(birth.current()).toBe(false);expect(()=>birth.commit()).toThrow('changed before commit');
});

test('route refusal follows the duration integer and preserves all persistent frontiers',()=>{
 readers.route.mockReturnValueOnce({ok:false,reason:'Declared unavailable itinerary'});
 const random=new VerseRand(318777),inclusive=vi.spyOn(random,'rangeInclusive'),before=snapshot();
 expect(prepareTradeRequestBirth284(root,questGenerationRandom447(random))).toEqual({ok:false,reason:'Declared unavailable itinerary'});
 const replay=new VerseRand(318777);replay.rangeFloat(4,8);replay.range(0,1);replay.range(0,1);replay.rangeInclusive(12,28);
 expect(random.state).toEqual(replay.state);expect(inclusive.mock.invocationCallOrder[0]).toBeLessThan(readers.route.mock.invocationCallOrder[0]!);
 expect(readers.products).not.toHaveBeenCalled();expect(readers.rewards).not.toHaveBeenCalled();expect(snapshot()).toBe(before);
});

test('missing home or settlement stops before duration without an integer draw for the empty list',()=>{
 const before=snapshot();readers.homes.mockReturnValueOnce([]);
 const noHome=new VerseRand(318777),homeInts=vi.spyOn(noHome,'range');expect(prepareTradeRequestBirth284(root,questGenerationRandom447(noHome)).ok).toBe(false);
 expect(noHome.state.iterations).toBe(1);expect(homeInts).not.toHaveBeenCalled();expect(readers.map).not.toHaveBeenCalled();expect(readers.settlements).not.toHaveBeenCalled();
 readers.settlements.mockReturnValueOnce([]);
 const noSettlement=new VerseRand(318777),settlementInts=vi.spyOn(noSettlement,'range');expect(prepareTradeRequestBirth284(root,questGenerationRandom447(noSettlement)).ok).toBe(false);
 expect(noSettlement.state.iterations).toBe(2);expect(settlementInts.mock.calls).toEqual([[0,1]]);expect(readers.route).not.toHaveBeenCalled();expect(readers.products).not.toHaveBeenCalled();expect(readers.rewards).not.toHaveBeenCalled();expect(snapshot()).toBe(before);
});

test('Core negative Run duration reaches the private reward draft before the local positive-duration registry refuses it',()=>{
 readers.route.mockReturnValueOnce({ok:true,durationCore:21*60000});
 // A private draft may reserve prospective identities; none are published.
 readers.rewards.mockImplementationOnce((input:{nextId:number;rng:number})=>({options:[],nextId:input.nextId+2,rng:input.rng}));
 const random=new VerseRand(318777),before=snapshot(),result=prepareTradeRequestBirth284(root,questGenerationRandom447(random));
 expect(result.ok).toBe(false);if(result.ok)throw Error('Negative Core duration must not enter the local registry');expect(result.reason).toContain('durée négative');
 const replay=new VerseRand(318777);replay.rangeFloat(4,8);replay.range(0,1);replay.range(0,1);replay.rangeInclusive(12,28);replay.range(0,1);replay.rangeFloat(1.5,2.1);
 expect(random.state).toEqual(replay.state);expect(readers.products).toHaveBeenCalledOnce();expect(readers.rewards).toHaveBeenCalledOnce();expect(snapshot()).toBe(before);
});

test('a prepared shared Run stays sealed to its selected owner and does not commit after that owner changes',()=>{
 const birth=prepareTradeRequestBirth284(root,questGenerationRandom447(new VerseRand(318777)));expect(birth.ok).toBe(true);if(!birth.ok)throw Error(birth.reason);
 chosenHome.piles.push({id:900} as World['piles'][number]);expect(birth.current()).toBe(false);expect(()=>birth.commit()).toThrow('changed before commit');
 expect(root.tradeRequests284!.entries).toEqual([]);expect(root.tradeRequests284!.nextId).toBe(8);expect(root.nextId).toBe(91);expect(root.rng).toBe(453);
});

test('historical Run keeps its first home, float choices, budget and acceptance tail without using shared home selection',()=>{
 const before=snapshot(),replay={rng:root.rng};healthRandom(replay);const duration=tradeRequestDuration284(60000,healthRandom(replay));healthRandom(replay);const budget=tradeRequestRewardBudget284(cloth.baseMarketValue,600,50000,healthRandom(replay));healthRandom(replay);
 const birth=prepareTradeRequestBirth284(root);expect(birth.ok).toBe(true);if(!birth.ok)throw Error(birth.reason);
 expect(readers.homes).not.toHaveBeenCalled();expect(readers.route).toHaveBeenCalledWith(first,[12,18]);expect(birth.request.homeMapId).toBe(3);expect(birth.request.durationCore).toBe(duration);expect(birth.request.rewardBudget).toBe(budget);expect(snapshot()).toBe(before);
 birth.commit();expect(root.rng).toBe(replay.rng);
});
