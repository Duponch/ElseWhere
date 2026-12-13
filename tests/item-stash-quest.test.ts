import {expect,test,vi} from 'vitest';
// A chain of forty land tiles: the site finder keeps its distances 7..27.
vi.mock('../src/sim/planet-geography-256.ts',async original=>({...await original<typeof import('../src/sim/planet-geography-256.ts')>(),
 planetGeography256:vi.fn(()=>({surface:{tiles:Array.from({length:40},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[i-1,i+1].filter(n=>n>=0&&n<40)}))}}))}));
import {questPartRandom,distantFightPoints} from '../src/sim/quest-site-parts.ts';
import {ITEM_STASH_CHALLENGE_RATINGS,chooseItemStashAsker,itemStashChallengeRating,itemStashExpiredLetter,itemStashLetterText,itemStashQuestName,itemStashQuestPoints,itemStashThreatSummary} from '../src/sim/item-stash-quest.ts';
import {prepareItemStashBirth263} from '../src/sim/world-site-producer-263.ts';
import {itemStashValue263} from '../src/sim/world-site-goods-263.ts';
import {expireWorldSites263} from '../src/sim/world-site-holder-263.ts';
import {questGenerationRandom447} from '../src/sim/quest-generation-random-447.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {SCHEMA_VERSION,type Pawn} from '../src/sim/types.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import type {CampaignState} from '../src/sim/world-map-state.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';

const scripted=(values:number[])=>{const queue=[...values];return questPartRandom(()=>{if(!queue.length)throw Error('Unexpected draw');return queue.shift()!;});};
type Def=WorldFactionRegistry256['factions'][number]['def'];
function registry(extra:{def:Def;hostile:boolean;leader?:string}[]):WorldFactionRegistry256 {
 const factions=[{id:1,def:'PlayerColony' as const,hidden:false,name:'Colonie',leaderOwnerId:null},...extra.map((f,i)=>({id:i+2,def:f.def,hidden:f.def==='Mechanoid',name:'Faction '+(i+2),leaderOwnerId:f.leader?100+i:null}))];
 const leaders=extra.flatMap((f,i)=>f.leader?[{factionId:i+2,clock:0,pawn:{id:100+i,name:f.leader,state:'idle'} as unknown as Pawn,items:[],packed:[]}]:[]);
 return {revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:factions.length+1,nextSettlementId:1,
  factions:factions as WorldFactionRegistry256['factions'],settlements:[],leaders,
  relations:extra.map((f,i)=>({aId:1,bId:i+2,goodwill:f.hostile?-100:0,kind:f.hostile?'hostile':'neutral'})) as WorldFactionRegistry256['relations']};
}
function campaign(seed:number,factions=registry([{def:'OutlanderRough',hostile:true},{def:'OutlanderCivil',hostile:false,leader:'Ilse'}])){
 return {schemaVersion:SCHEMA_VERSION,tick:6000,rng:seed,nextId:500,planet:{revision:3,homeTile:0},worldSites263:{revision:1,nextId:1,entries:[]},
  worldMaps:{sites:[{id:1,kind:'settlement',tile:0}],retired:[]},worldFactions:factions} as unknown as CampaignState;
}

test('the challenge rating weighs one, two and three stars, then the distant fight curve',()=>{
 expect(ITEM_STASH_CHALLENGE_RATINGS.map(r=>[r.weight,r.factor])).toEqual([[.6,1],[.25,1.5],[.15,2]]);
 expect(itemStashChallengeRating(scripted([.59])).rating).toBe(1);
 expect(itemStashChallengeRating(scripted([.61])).rating).toBe(2);
 expect(itemStashChallengeRating(scripted([.86])).rating).toBe(3);
 expect(itemStashQuestPoints(1000,1)).toBe(300);
 expect(itemStashQuestPoints(1000,2)).toBe(425);
 expect(itemStashQuestPoints(3000,1)).toBe(700);
});

test('the asker is absent or a peaceful faction leader, in the draw order of Core',()=>{
 expect(chooseItemStashAsker(registry([{def:'OutlanderRough',hostile:true,leader:'Brak'}]),scripted([]))).toBeNull();
 const peaceful=registry([{def:'OutlanderCivil',hostile:false,leader:'Ilse'}]);
 expect(chooseItemStashAsker(peaceful,scripted([.1,.3]))).toBeNull();
 expect(chooseItemStashAsker(peaceful,scripted([.1,.5,.1]))).toEqual({pawnId:100,name:'Ilse',factionId:2,factionName:'Faction 2'});
 const two=registry([{def:'OutlanderCivil',hostile:false,leader:'Ilse'},{def:'TribeCivil',hostile:false,leader:'Oro'}]);
 expect(chooseItemStashAsker(two,scripted([.1,.9,.1,.7]))?.name).toBe('Oro');
 expect(chooseItemStashAsker(two,scripted([.1,.9,.1,.2]))?.name).toBe('Ilse');
});

test('a stash reads the adjusted points for its threat and its value, under the persona core threshold',()=>{
 const points=new Set<number>(),kinds=new Set<string>();let calm=0,asked=0;
 for(let seed=1;seed<=80;seed++){
  const root=campaign(seed*7919),birth=prepareItemStashBirth263(root,3000);
  if(!birth.ok)throw Error(birth.reason);
  expect([700,850,970]).toContain(birth.questPoints);
  if(birth.asker){asked++;expect(birth.asker.name).toBe('Ilse');}
  const threat=birth.site.threat;
  if(threat.kind==='none')calm++;else{kinds.add(threat.kind);points.add(threat.points);expect(threat.points).toBe(birth.questPoints);}
  if(threat.kind==='outpost'||threat.kind==='turrets')expect([threat.factionId,birth.site.factionId]).toEqual([2,2]);
  else expect(birth.site.factionId).toBeNull();
  // 1.3 x PointsToRewardMarketValueCurve stays under the 2500 of the persona core.
  expect(itemStashValue263(birth.questPoints)*1.3).toBeLessThan(2500);
  birth.commit();
  expect(root.worldSites263!.entries.at(-1)).toBe(birth.site);
 }
 expect([...kinds].sort()).toEqual(['ambush-edge','ambush-hidden','manhunters','outpost','turrets']);
 expect(calm).toBeGreaterThan(2);expect(calm).toBeLessThan(30);
 expect(asked).toBeGreaterThan(20);expect(asked).toBeLessThan(70);
 expect(itemStashValue263(distantFightPoints(10000*2))*1.3).toBeLessThan(2500);
});

test('the natural quest stream draws the same stash twice from the same state',()=>{
 const make=()=>{const root=campaign(5),random=new VerseRand(4242),birth=prepareItemStashBirth263(root,1800,undefined,questGenerationRandom447(random));if(!birth.ok)throw Error(birth.reason);return {site:birth.site,asker:birth.asker,state:random.state};};
 const a=make(),b=make();
 expect(b).toEqual(a);
 expect(a.state.iterations).toBeGreaterThan(5);
});

test('the letter lists the contents and its value, names the asker and never the ambush',()=>{
 const items=[{id:9,kind:'material',item:'silver',quantity:120,owner:{type:'world-site263',siteId:3}}] as unknown as ItemStash263['items'];
 const factions=registry([{def:'OutlanderRough',hostile:true}]);
 const outpost={items,threat:{kind:'outpost' as const,factionId:2,points:400}};
 const asked=itemStashLetterText(outpost,{pawnId:100,name:'Ilse',factionId:3,factionName:'Les Saules'},SCHEMA_VERSION,factions);
 expect(asked).toMatch(/^Ilse, à la tête de Les Saules, nous a signalé/);
 expect(asked).toContain('120 pièces d’argent');
 expect(asked).toContain('- Argent × 120');
 expect(asked).toContain('Ilse affirme qu’un avant-poste ennemi de Faction 2 garde le site et qu’une menace inconnue pourrait s’y cacher.');
 const hidden=itemStashLetterText({items,threat:{kind:'ambush-hidden',points:400}},null,SCHEMA_VERSION);
 expect(hidden).toMatch(/^Nous avons intercepté des messages/);
 expect(hidden).toContain('Il semble qu’une menace inconnue pourrait s’y cacher.');
 expect(hidden).not.toMatch(/embuscade/i);
 expect(itemStashThreatSummary({threat:{kind:'none'}})).toBe(itemStashThreatSummary({threat:{kind:'ambush-edge',points:35}}));
 expect(itemStashThreatSummary({threat:{kind:'manhunters',points:35}})).toBe('Il semble que des animaux enragés rôdent dans les environs et qu’une menace inconnue pourrait s’y cacher.');
});

test('the timeout fails an unvisited stash with its expiry letter',()=>{
 const root=campaign(77),birth=prepareItemStashBirth263(root,3000);if(!birth.ok)throw Error(birth.reason);birth.commit();
 const site=birth.site;(root as unknown as {letters352?:unknown}).letters352=undefined;
 root.tick=Math.ceil(site.expiresAtCore!/10);
 expireWorldSites263(root);
 expect(site.closed).toMatchObject({reason:'expired'});
 const letter=(root as unknown as {letters352:{archive:{cls:string;title:string;text:string}[]}}).letters352.archive.at(-1)!;
 expect(letter).toMatchObject({cls:'neutral',...itemStashExpiredLetter(site)});
 expect(letter.title).toBe('Quête expirée : '+itemStashQuestName(site));
 expect(letter.text).toContain('d’autres se sont emparés de la cache');
});
