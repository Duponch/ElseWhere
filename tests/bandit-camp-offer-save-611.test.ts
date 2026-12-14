import {beforeAll,expect,test,vi} from 'vitest';
import {prepareBanditCamp411} from '../src/sim/bandit-camp-411.ts';
import {banditCampOfferLetter611,type BanditCampOffer611} from '../src/sim/bandit-camp-offer-611.ts';
import {sendLetter352} from '../src/sim/letters-352.ts';
import {siteTile263} from '../src/sim/world-site-producer-263.ts';
import {validateWorldSites263} from '../src/sim/world-sites-save-263.ts';
import {deserializeCampaign,serializeCampaign} from '../src/sim/serialization.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {campaignPresentation} from '../src/sim/secondary-site-presentation.ts';
import {buildNativePanel} from '../src/ui3d/native-panels.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';
import type {NativePage,NativeUiActions,NativeUiState} from '../src/ui3d/native-contract.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {prepareTradeRequestBaseline462,preparedTradeRequestCamp462,TRADE_REQUEST_PREPARATION_TIMEOUT} from './scenarios/trade-requests-v462.ts';

/* Schema 611 on the acquired current geographic campaign of the trade
 * request tests: a bandit camp offered with its letter, saved, accepted by
 * the real command and the Quests tab, refused below 611, and an older
 * save that keeps its accepted camp without any invented offer. */

beforeAll(()=>{prepareTradeRequestBaseline462();},TRADE_REQUEST_PREPARATION_TIMEOUT);

const siteErrors=(w:World)=>validateWorldSites263(w.worldSites263,w,new Set(),effectiveCore297(w));
/** Declared birth: the actual producer on the real planet, seeds tried in order. */
function offeredCamp(minChoices=2){
 const {w}=preparedTradeRequestCamp462();w.worldSites263??={revision:1,nextId:1,entries:[]};
 for(let n=0;n<80;n++){
  w.rng=(0x9e3779b9*(n+11))>>>0||1;
  const draft=prepareBanditCamp411(w,3000,(tile,draw)=>siteTile263(w,tile,draw),undefined,{adjusted:3,adaptationDays:0});
  if(!draft?.offer611||draft.offer611.choices.length<minChoices)continue;
  draft.commit();
  const offer=draft.offer611;
  sendLetter352(w,{cls:'new-quest',...banditCampOfferLetter611(offer),offer:{kind:'bandit-camp',id:offer.id}});
  return {w,offer};
 }
 throw Error('No bandit camp offer with '+minChoices+' choices in 80 declared draws');
}
/** The registry of a campaign save, wherever the serializer nests it. */
function findKey(value:unknown,key:string):Record<string,unknown>|undefined {
 if(!value||typeof value!=='object')return;
 if(!Array.isArray(value)&&Object.hasOwn(value,key))return value as Record<string,unknown>;
 for(const v of Object.values(value)){const found=findKey(v,key);if(found)return found;}
}

test('an offer, its letter and its choices survive the save; 610 refuses them and an old save gains no offer',()=>{
 const {w,offer}=offeredCamp();
 // A camp already accepted the old way (before 611) shares the registry.
 (w as {schemaVersion:number}).schemaVersion=610;const legacy=prepareBanditCamp411(w,3000,(tile,draw)=>siteTile263(w,tile,draw));w.schemaVersion=SCHEMA_VERSION;
 if(!legacy||legacy.offer611)throw Error('No legacy camp');legacy.commit();
 expect(siteErrors(w)).toEqual([]);
 const saved=serializeCampaign(w),copy=deserializeCampaign(saved);
 expect(serializeCampaign(copy)).toBe(saved);
 expect(copy.worldSites263!.offers611).toEqual([offer]);
 // Strict reading below 611: the stripped save loads, the offer does not.
 const old=JSON.parse(asOldSchema(saved,610)) as Record<string,unknown>;
 const migrated=deserializeCampaign(JSON.stringify(old));
 expect(migrated.worldSites263!.offers611).toBeUndefined();
 expect(migrated.worldSites263!.entries.map(s=>s.id)).toEqual([legacy.site.id]);
 const kept=migrated.worldSites263!.entries[0] as ItemStash263;
 expect(kept.items.length).toBeGreaterThan(0);expect(kept.bandit411?.accepted611).toBeUndefined();
 const letters=(migrated as unknown as {letters352?:{archive:{offer?:{kind:string}}[]}}).letters352?.archive??[];
 expect(letters.some(l=>l.offer?.kind==='bandit-camp')).toBe(false);
 const registry=findKey(old,'worldSites263')!.worldSites263 as Record<string,unknown>;
 registry.offers611=structuredClone(w.worldSites263!.offers611);
 expect(()=>deserializeCampaign(JSON.stringify(old))).toThrow(/Invalid263 world Site authority/);
 // A letter linked to a bandit camp offer is refused below 611 too.
 const lettered=JSON.parse(asOldSchema(saved,610)) as Record<string,unknown>,archive=(findKey(lettered,'letters352')!.letters352 as {archive:unknown[]}).archive;
 archive.push({...structuredClone((findKey(JSON.parse(saved),'letters352')!.letters352 as {archive:{offer?:unknown}[]}).archive.find(l=>l.offer)!),id:999999});
 expect(()=>deserializeCampaign(JSON.stringify(lettered))).toThrow();
},TRADE_REQUEST_PREPARATION_TIMEOUT);

test('the Quests tab offers the choices; the real command accepts one and the accepted camp reloads',async()=>{
 const {w,offer}=offeredCamp();
 const state:NativeUiState={world:campaignPresentation(w),epoch:611000+offer.id,publicationRevision:1,panel:'quests',category:'orders',
  tool:'select',orientation:0,selectedPawnIds:[],selectedObjects:[],constructionMaterial:'wood',creationStorage:{priority:3,filters:{wood:true,food:true}},
  speed:0,hasGame:true,busy:false,saves:[]};
 let page:NativePage;const noop=()=>{},command=vi.fn(async()=>({ok:true}));
 const showPanel=(panel:NativeUiState['panel'])=>{state.panel=panel;page=buildNativePanel(state,actions)!;};
 const actions:NativeUiActions={command,panel:showPanel,readState:()=>state,isCurrentPage:next=>next===page,showPage:next=>{page=next;},
  refresh:noop,category:noop,tool:noop,selectPawn:noop,speed:noop,rotate:noop,material:noop,creationStorage:noop,front:noop,save:noop,exportSave:noop};
 const control=(id:string)=>page!.rows.flatMap(row=>row.controls??[]).find(c=>c.id===id);
 const click=async(id:string)=>{const c=control(id);expect(c,id).toBeDefined();expect(c!.disabled??false).toBe(false);await c!.onActivate();};
 showPanel('quests');await click('quests-tab-available');await click('quests-select-bandit-'+offer.id);
 const id='bandit-'+offer.id;
 expect(page!.rows.find(r=>r.id===id)?.value).toMatch(/Quête à accepter$/);
 expect(page!.rows.find(r=>r.id===id+'-description')?.label).toContain(offer.askerName);
 const choices=page!.rows.filter(r=>r.id.startsWith(id+'-choice-'));
 expect(choices).toHaveLength(offer.choices.length);
 expect(choices.every(r=>r.detail?.includes('vous pourrez piller tout le camp'))).toBe(true);
 await click(id+'-dismiss');expect(command).toHaveBeenLastCalledWith({type:'bandit-camp-dismiss',offerId:offer.id,dismissed:true});
 await click(id+'-accept-1');expect(command).toHaveBeenLastCalledWith({type:'bandit-camp-accept',offerId:offer.id,choice:1});
 // The real command, then the dossier moves to the active tab.
 expect(applyCommand(w,{type:'bandit-camp-dismiss',offerId:offer.id,dismissed:true})).toEqual({ok:true});
 expect(applyCommand(w,{type:'bandit-camp-accept',offerId:offer.id,choice:9} as never).ok).toBe(false);
 expect(applyCommand(w,{type:'bandit-camp-accept',offerId:offer.id,choice:1})).toEqual({ok:true});
 const site=w.worldSites263!.entries.find(s=>s.id===offer.id) as ItemStash263;
 expect(site.bandit411?.accepted611?.rewards).toEqual(offer.choices[1]!.filter(r=>r.kind!=='items'));
 expect(w.worldSites263!.offers611).toEqual([]);
 state.world=campaignPresentation(w);showPanel('quests');await click('quests-tab-active');await click('quests-select-'+id);
 expect(page!.rows.some(r=>r.id.startsWith(id+'-reward-')&&r.detail==='vous pourrez piller tout le camp')).toBe(true);
 expect(siteErrors(w)).toEqual([]);
 const saved=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 // An accepted choice cannot be read by a 610 reader.
 const old=JSON.parse(asOldSchema(saved,610)) as Record<string,unknown>;
 expect((deserializeCampaign(JSON.stringify(old)).worldSites263!.entries.find(s=>s.id===offer.id) as ItemStash263).bandit411?.accepted611).toBeUndefined();
 const entries=(findKey(old,'worldSites263')!.worldSites263 as {entries:{id:number;bandit411:Record<string,unknown>}[]}).entries;
 entries.find(s=>s.id===offer.id)!.bandit411.accepted611=structuredClone(site.bandit411!.accepted611);
 expect(()=>deserializeCampaign(JSON.stringify(old))).toThrow();
},TRADE_REQUEST_PREPARATION_TIMEOUT);

test('the validator refuses a tampered offer',()=>{
 const {w,offer}=offeredCamp(1);
 const tamper=(change:(o:BanditCampOffer611)=>void)=>{const copy=structuredClone(w.worldSites263!);change(copy.offers611![0]!);return validateWorldSites263(copy,w,new Set(),effectiveCore297(w));};
 expect(tamper(()=>{})).toEqual([]);
 expect(tamper(o=>{o.acceptBeforeCore=o.offeredAtCore+9*60000;}).length).toBeGreaterThan(0);
 expect(tamper(o=>{o.durationCore+=1;}).length).toBeGreaterThan(0);
 expect(tamper(o=>{(o as unknown as Record<string,unknown>).extra=1;}).length).toBeGreaterThan(0);
 expect(tamper(o=>{o.expiredAtCore=o.acceptBeforeCore;}).length).toBeGreaterThan(0);
 expect(tamper(o=>{o.choices=[];}).length).toBeGreaterThan(0);
 // An offer's id is the next site id it reserved.
 expect(tamper(o=>{o.id=offer.id+5;}).length).toBeGreaterThan(0);
},TRADE_REQUEST_PREPARATION_TIMEOUT);
