import {beforeAll,expect,test} from 'vitest';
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
import {itemStashQuestName,itemStashAskerCandidates} from '../src/sim/item-stash-quest.ts';
import {tradeRewardItemPool284} from '../src/sim/trade-request-rewards-284.ts';
import {MARKET_VALUE_FILLERS_611} from '../src/sim/quest-rewards-611.ts';
import {tradeRequestContent284} from '../src/sim/trade-request-content-284.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {prepareTradeRequestBaseline462,preparedTradeRequestCamp462,TRADE_REQUEST_PREPARATION_TIMEOUT} from './scenarios/trade-requests-v462.ts';

/* Schema 621 (quests, remains): the faction leader who reports a stash stays
 * with its quest, and the rewards of a trade request come from Core's
 * RewardsGenerator (the generator of the bandit camp offer). */

beforeAll(()=>{prepareTradeRequestBaseline462();},TRADE_REQUEST_PREPARATION_TIMEOUT);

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
const siteErrors=(w:World)=>validateWorldSites263(w.worldSites263,w,new Set(),effectiveCore297(w));

test('a stash reported by a faction leader keeps the asker through save and load; the paid and older saves refuse it',()=>{
 const {w}=stockedCamp();w.worldSites263??={revision:1,nextId:1,entries:[]};
 expect(itemStashAskerCandidates(w.worldFactions!).length).toBeGreaterThan(0);
 let asked:ReturnType<typeof prepareItemStashBirth263>|undefined,alone:ReturnType<typeof prepareItemStashBirth263>|undefined;
 for(let n=0;n<80&&!(asked&&alone);n++){
  w.rng=(0x9e3779b9*(n+7))>>>0||1;
  const birth=prepareItemStashBirth263(w,3000);if(!birth.ok)throw Error(birth.reason);
  if(birth.asker&&!asked)asked=birth;else if(!birth.asker&&!alone)alone=birth;
 }
 if(!asked?.ok||!alone?.ok)throw Error('Both an asked and an unasked stash within 80 declared draws');
 // The record is the leader the letter names; nobody asked: no field at all.
 expect(asked.site.asker621).toEqual({pawnId:asked.asker!.pawnId,name:asked.asker!.name,factionId:asked.asker!.factionId});
 expect(Object.hasOwn(alone.site,'asker621')).toBe(false);
 expect(itemStashQuestName(asked.site)).toMatch(new RegExp(` de ${asked.asker!.name}$`));
 expect(itemStashQuestName(alone.site)).not.toMatch(/ de [A-Z][a-zé]+$/);
 asked.commit();
 expect(siteErrors(w)).toEqual([]);
 const saved=serializeCampaign(w),copy=deserializeCampaign(saved);
 expect(serializeCampaign(copy)).toBe(saved);
 expect(copy.worldSites263!.entries.find(s=>s.id===asked.site.id)).toEqual(asked.site);
 // Strictly refused: below 621, with an unknown faction, a wrong shape, or on a paid stash.
 const old=asOldSchema(saved,620);
 expect(()=>deserializeCampaign(JSON.stringify(withAskerBack(old,saved)))).toThrow(/Invalid ItemStash holder|Invalid263/);
 const site=w.worldSites263!.entries.find(s=>s.id===asked.site.id)!;
 for(const bad of [{pawnId:0},{name:''},{factionId:9999},{name:'x'.repeat(81)},{extra:1}] as const){
  const keep=structuredClone(site.kind==='item-stash'?site.asker621:undefined)!;
  if(site.kind==='item-stash')site.asker621={...keep,...bad} as never;
  expect(siteErrors(w).join(' ')).toMatch(/621 quest asker/);
  if(site.kind==='item-stash')site.asker621=keep;
 }
 if(site.kind==='item-stash'){site.bandit411={requesterId:2,rewardMapId:1};expect(siteErrors(w).join(' ')).toMatch(/621 quest asker|bandit|Invalid/i);delete site.bandit411;}
 expect(siteErrors(w)).toEqual([]);
},TRADE_REQUEST_PREPARATION_TIMEOUT);
/** The old-schema projection with the field restored, to prove its strict refusal. */
type Registry={entries:Record<string,unknown>[]};
function findRegistry(v:unknown):Registry|undefined {
 if(!v||typeof v!=='object')return;
 const entries=(v as {entries?:unknown}).entries;
 if(!Array.isArray(v)&&Array.isArray(entries)&&'nextId' in v&&entries.some(e=>(e as {kind?:string})?.kind==='item-stash'))return v as unknown as Registry;
 for(const x of Object.values(v)){const r=findRegistry(x);if(r)return r;}
}
function withAskerBack(old:string,current:string):unknown {
 const result=JSON.parse(old) as unknown,before=findRegistry(result)!,after=findRegistry(JSON.parse(current))!;
 for(const entry of after.entries)if(entry.asker621){const target=before.entries.find(e=>e.id===entry.id);if(target)target.asker621=entry.asker621;}
 return result;
}

test('a real trade request offer survives the save and keeps its choices from the generator of Core',()=>{
 const {w}=stockedCamp();
 w.rng=0x1234567;
 const birth=prepareTradeRequestBirth284(w);if(!birth.ok)throw Error(birth.reason);
 const request=birth.request;
 expect(request.options.length).toBeGreaterThanOrEqual(1);
 // Reward_Items never returns the requested thing; the value fillers of Core (silver, gold, uranium, jade, plasteel) ignore that rule.
 const allowed=new Set<string>([...tradeRewardItemPool284(SCHEMA_VERSION),...MARKET_VALUE_FILLERS_611,'ai-core']),banned=tradeRequestContent284(request.family)!.items;
 for(const o of request.options)for(const p of o.items){expect(allowed.has(p.item)).toBe(true);if(!MARKET_VALUE_FILLERS_611.includes(p.item))expect(banned).not.toContain(p.item);}
 birth.commit();
 expect(validateTradeRequests284(w.tradeRequests284,w,new Set())).toEqual([]);
 const text=serializeCampaign(w),copy=deserializeCampaign(text);expect(serializeCampaign(copy)).toBe(text);
 expect(copy.tradeRequests284!.entries.find(r=>r.id===request.id)!.options).toEqual(request.options);
},TRADE_REQUEST_PREPARATION_TIMEOUT);

