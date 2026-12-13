import {beforeAll,expect,test} from 'vitest';
import {aiCoreRewardChance559,playerHoldsAiCore559,isTribalFactionDef559} from '../src/sim/ai-core-reward-559.ts';
import {draftTradeRequestRewards284} from '../src/sim/trade-request-rewards-284.ts';
import {draftItemStashGoods263} from '../src/sim/world-site-goods-263.ts';
import {prepareTradeRequestBirth284} from '../src/sim/trade-request-producer-284.ts';
import {prepareItemStashBirth263} from '../src/sim/world-site-producer-263.ts';
import {advanceTradeRequests284} from '../src/sim/trade-request-runtime-284.ts';
import {validateTradeRequests284} from '../src/sim/trade-request-save-284.ts';
import {validateWorldSites263} from '../src/sim/world-sites-save-263.ts';
import {serializeCampaign,deserializeCampaign} from '../src/sim/serialization.ts';
import {registeredMap,flushRegisteredMap} from '../src/sim/world-map-context.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {worldNaturalGoodwill274,worldGoodwillChange274} from '../src/sim/world-diplomacy-274.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {foggedCell256} from '../src/sim/exploration-state-256.ts';
import {terrainGroundFertility256} from '../src/sim/natural-terrain-runtime-256.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {researchCost,projectProgress,type ResearchProject} from '../src/sim/research.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {prepareTradeRequestBaseline462,preparedTradeRequestCamp462,TRADE_REQUEST_PREPARATION_TIMEOUT} from './scenarios/trade-requests-v462.ts';

/* Core 1.6 Reward_ItemsStandard (ThingSetMakers_Reward.xml): the persona core
 * option, weight 0.2 or 1 while the player holds none, needs a maximum reward
 * value of 2500 (Reward_Items: rewardValue x 1.3; ItemStash: 1.3 x
 * PointsToRewardMarketValueCurve) and the Multi-analyzer research. */

beforeAll(()=>{prepareTradeRequestBaseline462();},TRADE_REQUEST_PREPARATION_TIMEOUT);

test('the persona core share follows the Core weights that can generate without DLC',()=>{
 const base={version:559,maxMarketValue:2500,multiAnalyzer:true,playerHolds:false,tribalMaker:false};
 expect(aiCoreRewardChance559(base)).toBeCloseTo(1/16,12);
 expect(aiCoreRewardChance559({...base,tribalMaker:true})).toBeCloseTo(1/26,12);
 expect(aiCoreRewardChance559({...base,playerHolds:true})).toBeCloseTo(.2/15.2,12);
 expect(aiCoreRewardChance559({...base,maxMarketValue:2499.99})).toBe(0);
 expect(aiCoreRewardChance559({...base,multiAnalyzer:false})).toBe(0);
 expect(aiCoreRewardChance559({...base,version:558})).toBe(0);
 expect(['TribeCivil','TribeRough','TribeSavage'].every(d=>isTribalFactionDef559(d as never))).toBe(true);
 expect(isTribalFactionDef559('OutlanderCivil')).toBe(false);expect(isTribalFactionDef559('PlayerTribe')).toBe(false);
});

test('drafts without a persona core chance keep their previous draws; a drawn core is a single original',()=>{
 const input={requestId:7,family:'cloth' as const,budget:3000,goodwill:20,allowGoodwill:true,nextId:500,tick:1000,rng:123456789,schemaVersion:SCHEMA_VERSION};
 expect(JSON.stringify(draftTradeRequestRewards284({...input,aiCoreChance:0}))).toBe(JSON.stringify(draftTradeRequestRewards284(input)));
 const drawn=draftTradeRequestRewards284({...input,aiCoreChance:1})!;
 const cores=drawn.options.filter(o=>o.items.some(p=>p.item==='ai-core'));
 expect(cores).toHaveLength(1);expect(cores[0]!.items).toEqual([{id:cores[0]!.items[0]!.id,item:'ai-core',kind:'ai-core',quantity:1,owner:{type:'trade-request284',requestId:7,optionId:cores[0]!.id}}]);
 expect(cores[0]!.original).toEqual([{id:cores[0]!.items[0]!.id,item:'ai-core',quantity:1}]);
 expect(JSON.stringify(draftItemStashGoods263(3,900,3000,1000,987654321,SCHEMA_VERSION,undefined,0))).toBe(JSON.stringify(draftItemStashGoods263(3,900,3000,1000,987654321,SCHEMA_VERSION)));
 const stash=draftItemStashGoods263(3,900,3000,1000,987654321,SCHEMA_VERSION,undefined,1)!;
 expect(stash.items).toEqual([{id:900,kind:'ai-core',item:'ai-core',quantity:1,owner:{type:'world-site263',siteId:3}}]);expect(stash.nextId).toBe(901);
});

/** Copy of the declared stock/diplomacy preparation of trade-request-generation-v462. */
function stockedCamp(){
 const {w}=preparedTradeRequestCamp462(),row=w.worldMaps!.sites.find(s=>s.kind==='settlement'&&s.tile!==null)!;
 const home=registeredMap(w,row.id)!,occupied=new Set<number>();
 for(const s of [...home.structures,...home.jobs])for(const c of footprintCells(s))occupied.add(c.z*home.width+c.x);
 for(const p of [...home.resources,...home.pawns])occupied.add(p.z*home.width+p.x);
 for(const p of home.piles)if(p.owner.type==='ground')occupied.add(p.owner.z*home.width+p.owner.x);
 const cells=home.tiles.flatMap((t,i)=>!occupied.has(i)&&!foggedCell256(home,i)&&terrainGroundFertility256(t)>=.7?[i]:[]);
 for(let n=0,left=4000;left>0;n++){const cell=cells[n]!,quantity=Math.min(left,ITEM_DEFINITIONS.cloth.stackLimit);home.piles.push({id:home.nextId++,item:'cloth',kind:'textile',quantity,owner:{type:'ground',x:cell%home.width,z:Math.floor(cell/home.width)}});left-=quantity;}
 // Declared wealth: 60 stacks of gold (300000 silver of market value) reach
 // the high end of the Core request size and reward value curves.
 for(let n=0;n<60;n++){const cell=cells[cells.length-1-n]!;home.piles.push({id:home.nextId++,item:'gold',kind:ITEM_DEFINITIONS.gold.kind,quantity:500,owner:{type:'ground',x:cell%home.width,z:Math.floor(cell/home.width)}});}
 flushRegisteredMap(home);advanceTradeRequests284(w);
 const factions=w.worldFactions!,faction=factions.factions.find(f=>f.id===2)!,aId=Math.min(factions.playerFactionId,2),bId=Math.max(factions.playerFactionId,2);
 const relation=factions.relations.find(r=>r.aId===aId&&r.bId===bId)!,change=worldGoodwillChange274(relation.goodwill,relation.kind,worldNaturalGoodwill274(faction)!,80)!;
 relation.goodwill=change.goodwillAfter;relation.kind=change.kindAfter;
 return {w,home};
}
/** Declared research: Multi-analyzer and its parents completed at the current tick. */
function finish(w:World,id:ResearchProject){for(const parent of researchParentProjects(id,w.schemaVersion))finish(w,parent);const r=projectProgress(w.research!,id);if(r.completedAt===undefined){r.points=researchCost(id);r.completedAt=w.tick;}}
const research=(w:World)=>finish(w,'multi-analyzer');

test('a real trade request birth can offer a persona core once Multi-analyzer is researched; 558 saves refuse it',()=>{
 const {w,home}=stockedCamp();
 // Without the research the option never exists, whatever the draw.
 for(let n=0;n<12;n++){w.rng=(0x9e3779b9*(n+1))>>>0||1;const draft=prepareTradeRequestBirth284(w);if(!draft.ok)throw Error(draft.reason);expect(draft.request.options.some(o=>o.items.some(p=>p.item==='ai-core'))).toBe(false);}
 research(home);expect(playerHoldsAiCore559(w)).toBe(false);
 let found:ReturnType<typeof prepareTradeRequestBirth284>|undefined;
 for(let n=0;n<160&&!found;n++){w.rng=(0x85ebca6b*(n+3))>>>0||1;const draft=prepareTradeRequestBirth284(w);if(!draft.ok)throw Error(draft.reason);if((draft.request.rewardBudget??0)*1.3<2500)continue;if(draft.request.options.some(o=>o.items.some(p=>p.item==='ai-core')))found=draft;}
 expect(found?.ok,'a persona core reward within 160 declared draws').toBe(true);if(!found?.ok)throw Error('no core');
 found.commit();
 const text=serializeCampaign(w),copy=deserializeCampaign(text);expect(serializeCampaign(copy)).toBe(text);
 expect(validateTradeRequests284(w.tradeRequests284,w,new Set())).toEqual([]);
 expect(validateTradeRequests284(w.tradeRequests284,{...w,schemaVersion:558} as unknown as World,new Set()).length).toBeGreaterThan(0);
},TRADE_REQUEST_PREPARATION_TIMEOUT);

test('a natural item stash stays under the persona core threshold as in Core; a stash holding one counts and 558 saves refuse it',()=>{
 const {w,home}=stockedCamp();research(home);w.worldSites263??={revision:1,nextId:1,entries:[]};
 // Script_ItemStash values the stash on the distant-fight points: 1.3 x the
 // reward curve at their 1250 ceiling stays under the 2500 of the option.
 for(let n=0;n<40;n++){w.rng=(0xc2b2ae35*(n+5))>>>0||1;const draft=prepareItemStashBirth263(w,3000);if(!draft.ok)throw Error(draft.reason);expect(draft.site.items.some(p=>p.item==='ai-core')).toBe(false);}
 // Prepared scenario: the same reward maker fills a real stash with a persona core.
 const draft=prepareItemStashBirth263(w,3000);if(!draft.ok)throw Error(draft.reason);draft.commit();
 const site=w.worldSites263!.entries.at(-1)!;expect(site.kind).toBe('item-stash');if(site.kind!=='item-stash')throw Error('no stash');
 const goods=draftItemStashGoods263(site.id,w.nextId,6000,w.tick,w.rng,SCHEMA_VERSION,undefined,1)!;site.items=goods.items;w.nextId=goods.nextId;
 expect(playerHoldsAiCore559(w)).toBe(true);
 const text=serializeCampaign(w),copy=deserializeCampaign(text);expect(serializeCampaign(copy)).toBe(text);
 expect(validateWorldSites263(w.worldSites263,w,new Set(),effectiveCore297(w))).toEqual([]);
 expect(validateWorldSites263(w.worldSites263,{...w,schemaVersion:558} as unknown as World,new Set(),effectiveCore297(w)).join(' ')).toMatch(/persona core/);
 // Holding one lowers the next chance to Core's 0.2 weight.
 expect(aiCoreRewardChance559({version:559,maxMarketValue:3000,multiAnalyzer:true,playerHolds:playerHoldsAiCore559(w),tribalMaker:false})).toBeCloseTo(.2/15.2,12);
},TRADE_REQUEST_PREPARATION_TIMEOUT);
