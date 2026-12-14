import {expect,test,vi} from 'vitest';
// A chain of forty land tiles: the site finder keeps its distances 7..27.
vi.mock('../src/sim/planet-geography-256.ts',async original=>({...await original<typeof import('../src/sim/planet-geography-256.ts')>(),
 planetGeography256:vi.fn(()=>({surface:{tiles:Array.from({length:40},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[i-1,i+1].filter(n=>n>=0&&n<40)}))}}))}));
import {questPartRandom} from '../src/sim/quest-site-parts.ts';
import {BANDIT_CAMP_HOSTILE_ASKER_WEIGHT,BANDIT_CAMP_REWARD_FACTOR,banditCampExpiredLetter,banditCampFailedLetter,banditCampLetterText,banditCampOwners,banditCampPaymentLetter,banditCampQuestName,banditCampRewardValue,chooseBanditCampAsker,defaultRewardValue} from '../src/sim/bandit-camp-quest.ts';
import {prepareBanditCamp411} from '../src/sim/bandit-camp-411.ts';
import {acceptBanditCampOffer611} from '../src/sim/bandit-camp-offer-611.ts';
import {siteTile263} from '../src/sim/world-site-producer-263.ts';
import {expireWorldSites263} from '../src/sim/world-site-holder-263.ts';
import {SCHEMA_VERSION,type Pawn} from '../src/sim/types.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import type {CampaignState} from '../src/sim/world-map-state.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';

const scripted=(values:number[])=>{const queue=[...values];return questPartRandom(()=>{if(!queue.length)throw Error('Unexpected draw');return queue.shift()!;});};
type Def=WorldFactionRegistry256['factions'][number]['def'];
/** Factions 2.. with optional leaders; `hostile` lists the pairs at war. */
function registry(extra:{def:Def;leader?:string}[],hostile:[number,number][]):WorldFactionRegistry256 {
 const factions=[{id:1,def:'PlayerColony' as const,hidden:false,name:'Colonie',leaderOwnerId:null},...extra.map((f,i)=>({id:i+2,def:f.def,hidden:false,name:'Faction '+(i+2),leaderOwnerId:f.leader?100+i:null}))];
 const leaders=extra.flatMap((f,i)=>f.leader?[{factionId:i+2,clock:0,pawn:{id:100+i,name:f.leader,state:'idle'} as unknown as Pawn,items:[],packed:[]}]:[]);
 const relations=[];
 for(let a=1;a<=factions.length;a++)for(let b=a+1;b<=factions.length;b++){const war=hostile.some(([x,y])=>x===a&&y===b||x===b&&y===a);relations.push({aId:a,bId:b,goodwill:war?-100:0,kind:war?'hostile':'neutral'});}
 return {revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:factions.length+1,nextSettlementId:1,
  factions:factions as WorldFactionRegistry256['factions'],settlements:[],leaders,relations:relations as WorldFactionRegistry256['relations']};
}
// 2 peaceful outlanders (leader Ilse), 3 rough outlanders at war with the player and 2 (leader Brak), 4 pirates.
const world=()=>registry([{def:'OutlanderCivil',leader:'Ilse'},{def:'OutlanderRough',leader:'Brak'},{def:'Pirate',leader:'Vex'}],[[1,3],[2,3],[1,4],[2,4],[3,4]]);
function campaign(seed:number,factions=world()){
 return {schemaVersion:SCHEMA_VERSION,tick:6000,rng:seed,nextId:500,planet:{revision:3,homeTile:0},worldSites263:{revision:1,nextId:1,entries:[]},
  worldMaps:{sites:[{id:1,kind:'settlement',tile:0}],retired:[]},worldFactions:factions} as unknown as CampaignState;
}

test('the reward is the default reward value at the camp points, inflated by 1.75',()=>{
 expect(defaultRewardValue(200)).toBe(550);
 expect(defaultRewardValue(300)).toBe(825);
 expect(defaultRewardValue(1600)).toBe(2600);
 expect(BANDIT_CAMP_REWARD_FACTOR).toBe(1.75);
 expect(banditCampRewardValue(300)).toBeCloseTo(1443.75,3);
});

test('any leader but a permanent enemy may ask, the hostile ones weigh less, and the camp is hostile to both',()=>{
 const w=world();
 expect(chooseBanditCampAsker(w,scripted([0]))?.name).toBe('Ilse');
 // Ilse weighs 1, Brak (at war with the player) 0.15; the pirate never asks.
 expect(chooseBanditCampAsker(w,scripted([1/(1+BANDIT_CAMP_HOSTILE_ASKER_WEIGHT)]))?.name).toBe('Ilse');
 expect(chooseBanditCampAsker(w,scripted([.99]))?.name).toBe('Brak');
 expect(banditCampOwners(w,2).map(f=>f.id)).toEqual([3,4]);
 expect(banditCampOwners(w,3).map(f=>f.id)).toEqual([4]);
 const lonely=registry([{def:'OutlanderCivil',leader:'Ilse'}],[]);
 expect(chooseBanditCampAsker(lonely,scripted([]))?.name).toBe('Ilse');
 expect(banditCampOwners(lonely,2)).toEqual([]);
});

test('a camp reads the distant-fight points and pays the inflated reward value',()=>{
 const askers=new Set<string>(),owners=new Set<number>();
 for(let seed=1;seed<=60;seed++){
  const root=campaign(seed*7919),offer=prepareBanditCamp411(root,3000,(tile,draw)=>siteTile263(root,tile,draw));
  if(!offer)continue;
  const {site,asker}=offer,threat=site.threat;
  expect(threat.kind).toBe('outpost');if(threat.kind!=='outpost')throw Error('no outpost');
  expect([700,850,970]).toContain(threat.points);
  expect(site.factionId).toBe(threat.factionId);
  expect(banditCampOwners(root.worldFactions!,asker.factionId).map(f=>f.id)).toContain(site.factionId);
  expect(site.bandit411).toEqual({requesterId:asker.factionId,rewardMapId:1});
  askers.add(asker.name);owners.add(site.factionId!);
  const days=(site.expiresAtCore!-site.createdAtCore)/60000;expect(days).toBeGreaterThanOrEqual(12);expect(days).toBeLessThanOrEqual(28);
  // Schema 611: the camp is offered first; its reward is the chosen choice.
  expect(site.items).toEqual([]);expect(offer.offer611?.choices.length).toBeGreaterThan(0);
  offer.commit();expect(root.worldSites263!.entries).toEqual([]);expect(root.worldSites263!.offers611!.at(-1)).toBe(offer.offer611);
  // Before 611 the same camp was published accepted with its items.
  const old=campaign(seed*7919);(old as {schemaVersion:number}).schemaVersion=610;
  const legacy=prepareBanditCamp411(old,3000,(tile,draw)=>siteTile263(old,tile,draw))!;
  expect(legacy.offer611).toBeUndefined();expect(legacy.site.items.length).toBeGreaterThan(0);
  legacy.commit();expect(old.worldSites263!.entries.at(-1)).toBe(legacy.site);expect(old.worldSites263!.offers611).toBeUndefined();
 }
 expect([...askers].sort()).toEqual(['Brak','Ilse']);
 expect([...owners].sort()).toEqual([3,4]);
 expect(prepareBanditCamp411(campaign(3),349,(tile,draw)=>siteTile263(campaign(3),tile,draw))).toBeUndefined();
});

test('the letters name the camp, its owner, the reward, the expiry, the failure and the payment',()=>{
 const w=world(),site={id:5,factionId:3,items:[{id:9,kind:'silver',item:'silver',quantity:300,owner:{type:'world-site263',siteId:5}}]} as never;
 const text=banditCampLetterText(site,{name:'Ilse',factionName:'Faction 2'},w);
 expect(text).toMatch(/^Ilse, à la tête de Faction 2, nous a envoyé un message/);
 expect(text).toContain('Le camp est tenu par Faction 3.');
 expect(text).toContain('- Argent × 300');
 const name=banditCampQuestName({id:5});
 expect(banditCampExpiredLetter({id:5})).toEqual({title:'Quête expirée : '+name,text:`Le camp de bandits a plié bagage et s’est déplacé. La quête « ${name} » a expiré.`});
 expect(banditCampFailedLetter({id:5}).title).toBe('Quête échouée : '+name);
 expect(banditCampPaymentLetter('Faction 2').text).toContain('Le paiement de Faction 2 est arrivé.');
 expect(new Set(Array.from({length:64},(_,id)=>banditCampQuestName({id}))).size).toBe(64);
});

test('the timeout ends an unvisited camp with its own expiry letter',()=>{
 const root=campaign(41),offer=prepareBanditCamp411(root,3000,(tile,draw)=>siteTile263(root,tile,draw))!;offer.commit();
 // Schema 611: the timeout runs from the acceptance.
 expect(acceptBanditCampOffer611(root,offer.offer611!.id,0)).toEqual({ok:true});
 const site=root.worldSites263!.entries.at(-1) as ItemStash263;
 root.tick=Math.ceil(site.expiresAtCore!/10);
 expireWorldSites263(root);
 const letter=(root as unknown as {letters352:{archive:{cls:string;title:string;text:string}[]}}).letters352.archive.at(-1)!;
 expect(letter).toMatchObject({cls:'neutral',...banditCampExpiredLetter(offer.site)});
});
