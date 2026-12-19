import {expect,test,vi} from 'vitest';
// A chain of forty land tiles: the site finder keeps its distances 7..27.
vi.mock('../src/sim/planet-geography-256.ts',async original=>({...await original<typeof import('../src/sim/planet-geography-256.ts')>(),
 planetGeography256:vi.fn(()=>({surface:{tiles:Array.from({length:40},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[i-1,i+1].filter(n=>n>=0&&n<40)}))}}))}));
import {prepareBanditCamp411,advanceBanditCamp411} from '../src/sim/bandit-camp-411.ts';
import {acceptBanditCampOffer611,banditCampOfferLetter611,banditCampPopulationQuests611,banditOfferAvailable611,dismissBanditCampOffer611,expireBanditCampOffers611,
 questPeriodText611,questRewardLine611,validBanditCampOfferCommand611,type BanditCampOffer611} from '../src/sim/bandit-camp-offer-611.ts';
import {banditCampQuestName} from '../src/sim/bandit-camp-quest.ts';
import {siteTile263} from '../src/sim/world-site-producer-263.ts';
import {captureLocalMap,initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {SCHEMA_VERSION,type Pawn} from '../src/sim/types.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import type {CampaignState} from '../src/sim/world-map-state.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';
import {medicalCamp} from './scenarios/health.ts';

/* Schema 611: Core's NotYetAccepted bandit camp (Script_BanditCamp is not
 * autoAccept, expireDaysRange 4~8), QuestPart_Choice and Quest.Accept. */

type Def=WorldFactionRegistry256['factions'][number]['def'];
function registry(extra:{def:Def;leader?:string}[],hostile:[number,number][]):WorldFactionRegistry256 {
 const factions=[{id:1,def:'PlayerColony' as const,hidden:false,name:'Colonie',leaderOwnerId:null},...extra.map((f,i)=>({id:i+2,def:f.def,hidden:false,name:'Faction '+(i+2),leaderOwnerId:f.leader?100+i:null}))];
 const leaders=extra.flatMap((f,i)=>f.leader?[{factionId:i+2,clock:0,pawn:{id:100+i,name:f.leader,state:'idle'} as unknown as Pawn,items:[],packed:[]}]:[]);
 const relations=[];
 for(let a=1;a<=factions.length;a++)for(let b=a+1;b<=factions.length;b++){const war=hostile.some(([x,y])=>x===a&&y===b||x===b&&y===a);relations.push({aId:a,bId:b,goodwill:war?-100:0,kind:war?'hostile':'neutral'});}
 return {revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:factions.length+1,nextSettlementId:1,
  factions:factions as WorldFactionRegistry256['factions'],settlements:[],leaders,relations:relations as WorldFactionRegistry256['relations']};
}
// 2 peaceful outlanders (leader Ilse), 3 pirates at war with everyone.
const world=()=>registry([{def:'OutlanderCivil',leader:'Ilse'},{def:'Pirate',leader:'Vex'}],[[1,3],[2,3]]);
function campaign(seed:number){
 return {schemaVersion:SCHEMA_VERSION,tick:6000,rng:seed,nextId:500,planet:{revision:3,homeTile:0},worldSites263:{revision:1,nextId:1,entries:[]},
  worldMaps:{sites:[{id:1,kind:'settlement',tile:0}],retired:[]},worldFactions:world(),
  worldGroups:{events:[]}} as unknown as CampaignState;
}
function offered(seed:number,population?:{adjusted:number;adaptationDays:number}){
 const root=campaign(seed),offer=prepareBanditCamp411(root,3000,(tile,draw)=>siteTile263(root,tile,draw),undefined,population);
 if(!offer?.offer611)throw Error('No bandit camp offer for seed '+seed);
 offer.commit();return {root,offer:offer.offer611};
}

test('the camp is offered first: deadline 4 to 8 days drawn first, the site absent from the planet, up to three choices',()=>{
 const counts=new Map<number,number>();
 for(let seed=1;seed<=40;seed++){
  const {root,offer}=offered(seed*7919);
  const days=(offer.acceptBeforeCore-offer.offeredAtCore)/60000;
  expect(days).toBeGreaterThanOrEqual(4);expect(days).toBeLessThan(8);
  expect(offer.durationCore%60000).toBe(0);expect(offer.durationCore/60000).toBeGreaterThanOrEqual(12);expect(offer.durationCore/60000).toBeLessThanOrEqual(28);
  expect(root.worldSites263!.entries).toEqual([]);expect(root.worldSites263!.nextId).toBe(2);
  expect(offer.choices.length).toBeGreaterThanOrEqual(1);expect(offer.choices.length).toBeLessThanOrEqual(3);
  // Every choice carries the camp loot (addCampLootReward), the goodwill choice comes last.
  for(const choice of offer.choices)expect(choice.at(-1)).toEqual({kind:'camp-loot'});
  const goodwill=offer.choices.findIndex(c=>c.some(r=>r.kind==='goodwill'));
  if(goodwill>=0){expect(goodwill).toBe(offer.choices.length-1);expect(offer.choices[goodwill]![0]).toMatchObject({kind:'goodwill',factionId:offer.requesterId});}
  // The stacks belong to the offer's future site.
  for(const r of offer.choices.flat())if(r.kind==='items')for(const p of r.items)expect(p.owner).toEqual({type:'world-site263',siteId:offer.id});
  counts.set(offer.choices.length,(counts.get(offer.choices.length)??0)+1);
 }
 expect(counts.get(3)).toBeGreaterThan(0);
 // The same seed gives the same offer.
 expect(JSON.stringify(offered(7919).offer)).toBe(JSON.stringify(offered(7919).offer));
});

test('a population-increasing person may be offered and counts as a pending population quest',()=>{
 let found:BanditCampOffer611|undefined,root:CampaignState|undefined;
 for(let seed=1;seed<=200&&!found;seed++){const made=offered(seed*104729,{adjusted:0,adaptationDays:0});if(made.offer.choices.some(c=>c.some(r=>r.kind==='pawn'))){found=made.offer;root=made.root;}}
 expect(found,'a person reward within 200 seeds').toBeDefined();
 const pawn=found!.choices.flat().find(r=>r.kind==='pawn')!;
 expect(questRewardLine611(pawn)).toMatch(/ ans, arrivera (à pied|en capsule de transport) et rejoindra la colonie$/);
 expect(banditCampPopulationQuests611(root!.worldSites263)).toBe(1);
});

test('the letter is Core\'s "quest available" with the acceptance period',()=>{
 const offer={id:4,offeredAtCore:0,acceptBeforeCore:5*60000+20000};
 const name=banditCampQuestName({id:4});
 expect(banditCampOfferLetter611(offer)).toEqual({title:'Quête disponible : '+name,text:`Une nouvelle quête est disponible.\n\nLa quête s’appelle « ${name} ».\n\nSi vous ne l’acceptez pas d’ici 5 jours, elle expirera.`});
 // ToStringTicksToPeriod without decimals: hours under a day, banker's rounding.
 expect(questPeriodText611(2500)).toBe('1 heure');expect(questPeriodText611(30000)).toBe('12 heures');
 expect(questPeriodText611(4.5*60000)).toBe('4 jours');expect(questPeriodText611(5.5*60000)).toBe('6 jours');expect(questPeriodText611(60000)).toBe('1 jour');
});

test('accepting for a choice places the camp, starts the timeout and keeps only that choice',()=>{
 const {root,offer}=offered(3*7919),choice=offer.choices.length-1,chosen=offer.choices[choice]!;
 expect(acceptBanditCampOffer611(root,offer.id,3)).toMatchObject({ok:false});
 root.tick+=4000;const core=root.tick*10;
 expect(acceptBanditCampOffer611(root,offer.id,choice)).toEqual({ok:true});
 expect(root.worldSites263!.offers611).toEqual([]);
 const site=root.worldSites263!.entries[0] as ItemStash263;
 expect(site).toMatchObject({id:offer.id,tile:offer.tile,factionId:offer.factionId,createdAtCore:offer.offeredAtCore,heldAtCore:offer.offeredAtCore,expiresAtCore:core+offer.durationCore,mapId:null,
  threat:{kind:'outpost',factionId:offer.factionId,points:offer.points}});
 expect(site.items).toEqual(chosen.find(r=>r.kind==='items')?.kind==='items'?(chosen.find(r=>r.kind==='items') as {items:unknown[]}).items:[]);
 expect(site.bandit411).toEqual({requesterId:offer.requesterId,rewardMapId:offer.rewardMapId,accepted611:{atCore:core,askerName:offer.askerName,rewards:chosen.filter(r=>r.kind!=='items')}});
 expect((root.worldGroups!.events.at(-1) as {message:string}).message).toMatch(/^Quête acceptée : .*il se déplacera dans \d+ jours\.$/);
 // A second acceptance is refused.
 expect(acceptBanditCampOffer611(root,offer.id,0)).toMatchObject({ok:false});
});

test('an occupied tile moves the camp to a free tile near it, weighted by distance as TileFinder.Near',()=>{
 const tiles=new Set<number>();
 for(let n=0;n<12;n++){
  const {root,offer}=offered(5*7919);
  // Another site now holds the offered tile and the two next to it.
  for(const tile of [offer.tile-1,offer.tile,offer.tile+1])root.worldSites263!.entries.push({kind:'item-stash',id:900+tile,tile,factionId:3,createdAtCore:0,heldAtCore:0,expiresAtCore:null,mapId:null,items:[]} as unknown as ItemStash263);
  root.tick+=n;
  expect(acceptBanditCampOffer611(root,offer.id,0)).toEqual({ok:true});
  const site=root.worldSites263!.entries.at(-1)!;
  expect(Math.abs(site.tile-offer.tile)).toBeGreaterThanOrEqual(2);expect(Math.abs(site.tile-offer.tile)).toBeLessThanOrEqual(50);
  expect(site.tile===0).toBe(false);tiles.add(site.tile);
 }
 expect(tiles.size).toBeGreaterThan(1);
});

test('the offer can be dismissed and restored with its deadline, then expires without a letter',()=>{
 const {root,offer}=offered(7*7919);
 expect(dismissBanditCampOffer611(root,offer.id,true)).toEqual({ok:true});expect(offer.dismissed).toBe(true);
 expect(dismissBanditCampOffer611(root,offer.id,false)).toEqual({ok:true});expect(offer.dismissed).toBeUndefined();
 expect(dismissBanditCampOffer611(root,offer.id,true)).toEqual({ok:true});
 root.tick=offer.acceptBeforeCore/10-1;expireBanditCampOffers611(root);expect(banditOfferAvailable611(offer,root.tick*10)).toBe(true);expect(offer.expiredAtCore).toBeUndefined();
 root.tick=Math.ceil(offer.acceptBeforeCore/10);expireBanditCampOffers611(root);
 expect(offer).toMatchObject({expiredAtCore:offer.acceptBeforeCore,choices:[]});expect(offer.dismissed).toBeUndefined();
 expect((root as unknown as {letters352?:unknown}).letters352).toBeUndefined();
 expect(acceptBanditCampOffer611(root,offer.id,0)).toMatchObject({ok:false});expect(dismissBanditCampOffer611(root,offer.id,false)).toMatchObject({ok:false});
 expect(root.worldSites263!.offers611).toEqual([offer]);expect(root.worldSites263!.entries).toEqual([]);
});

test('commands are exact records',()=>{
 expect(validBanditCampOfferCommand611({type:'bandit-camp-accept',offerId:3,choice:2})).toBe(true);
 expect(validBanditCampOfferCommand611({type:'bandit-camp-dismiss',offerId:3,dismissed:false})).toBe(true);
 for(const bad of [{type:'bandit-camp-accept',offerId:3,choice:3},{type:'bandit-camp-accept',offerId:0,choice:0},{type:'bandit-camp-accept',offerId:3,choice:0,extra:1},
  {type:'bandit-camp-accept',offerId:3,choice:1.5},{type:'bandit-camp-dismiss',offerId:3,dismissed:1},{type:'bandit-camp-dismiss',offerId:3},null,[]])
  expect(validBanditCampOfferCommand611(bad)).toBe(false);
});

test('the payout gives the stacks, the goodwill and the walking person; a goodwill-only choice sends no payment letter',()=>{
 const home=medicalCamp(),camp=medicalCamp(),foe=camp.pawns[0]!;
 // Schema 637: the reward person draws Core's relations over every known person, so
 // the camp's people need identities of their own (two fixtures share the same ids).
 for(const q of camp.pawns){const old=q.id;q.id=home.nextId++;for(const i of camp.piles)if('pawnId' in i.owner&&i.owner.pawnId===old)(i.owner as {pawnId:number}).pawnId=q.id;}
 initialWorldRegistry(home);home.worldFactions=world();
 foe.worldAffiliation259={revision:1,factionId:3,hostFactionId:null,guestStatus:'Guest'};foe.state='downed';
 home.worldMaps!.sites.push({id:1,tile:12,kind:'quest-site',createdAt:home.tick,map:captureLocalMap(camp),visit:null});
 const pile={id:home.nextId++,kind:'gold' as const,item:'gold' as const,quantity:7,owner:{type:'world-site263' as const,siteId:1}};
 const pawn={name:'Ada Vell',profile:0 as const,age:{biologicalTicks:30*3600000,chronologicalTicks:30*3600000},background:undefined as never,arrival:'walk-in' as const};
 const site:ItemStash263={id:1,kind:'item-stash',tile:12,factionId:3,mapId:1,createdAtCore:home.tick*10,expiresAtCore:null,heldAtCore:home.tick*10,items:[pile],threat:{kind:'outpost',factionId:3,points:220},
  bandit411:{requesterId:2,rewardMapId:0,accepted611:{atCore:home.tick*10,askerName:'Ilse',rewards:[{kind:'goodwill',factionId:2,amount:12},{kind:'pawn',pawn},{kind:'camp-loot'}]}}};
 const people=home.pawns.length;
 advanceBanditCamp411(home,site);
 expect(site.bandit411?.paidAtCore).toBe(home.tick*10);
 expect(home.piles.find(p=>p.id===pile.id)?.owner).toMatchObject({type:'ground'});
 expect(home.worldFactions!.relations.find(r=>r.aId===1&&r.bId===2)!.goodwill).toBe(12);
 expect(home.pawns).toHaveLength(people+1);expect(home.pawns.at(-1)).toMatchObject({name:'Ada Vell',worldAffiliation259:{factionId:1}});expect(home.pawns.at(-1)!.prisoner).toBeUndefined();
 expect((home as unknown as {letters352:{archive:{title:string}[]}}).letters352.archive.at(-1)!.title).toMatch(/Paiement/);
 // Goodwill only: Core shows the goodwill message, no "payment arrived" letter.
 const other=medicalCamp(),enemy=medicalCamp(),f=enemy.pawns[0]!;
 initialWorldRegistry(other);other.worldFactions=world();
 f.worldAffiliation259={revision:1,factionId:3,hostFactionId:null,guestStatus:'Guest'};f.state='downed';
 other.worldMaps!.sites.push({id:1,tile:12,kind:'quest-site',createdAt:other.tick,map:captureLocalMap(enemy),visit:null});
 const lone:ItemStash263={...site,items:[],bandit411:{requesterId:2,rewardMapId:0,accepted611:{atCore:other.tick*10,askerName:'Ilse',rewards:[{kind:'goodwill',factionId:2,amount:12},{kind:'camp-loot'}]}}};
 advanceBanditCamp411(other,lone);
 expect(lone.bandit411?.paidAtCore).toBe(other.tick*10);
 expect(other.worldFactions!.relations.find(r=>r.aId===1&&r.bId===2)!.goodwill).toBe(12);
 expect((other as unknown as {letters352?:{archive:unknown[]}}).letters352?.archive??[]).toEqual([]);
});
