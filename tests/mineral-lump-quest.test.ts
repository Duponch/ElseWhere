import {expect,test,vi} from 'vitest';
vi.mock('../src/sim/world-site-producer-263.ts',async original=>({...await original<typeof import('../src/sim/world-site-producer-263.ts')>(),siteTile263:vi.fn(()=>4242)}));
import {chooseQuestSiteParts,distantFightPoints,questPartRandom,questThreatRecord,QUEST_THREAT_PARTS} from '../src/sim/quest-site-parts.ts';
import {discoverMineralSite412,mineralLumpQuestName,MINERAL_LUMP_SLATE_POINTS,MINERAL_LUMP_THREAT_CHANCE,MINERAL_LUMP_TIMEOUT_DAYS} from '../src/sim/long-range-scanner-412.ts';
import {expireWorldSites263} from '../src/sim/world-site-holder-263.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import type {CampaignState} from '../src/sim/world-map-state.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';
import type {World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';

const scripted=(values:number[])=>{const queue=[...values];return questPartRandom(()=>{if(!queue.length)throw Error('Unexpected draw');return queue.shift()!;});};
function registry(extra:{def:WorldFactionRegistry256['factions'][number]['def'];hostile:boolean}[]):WorldFactionRegistry256 {
 const factions=[{id:1,def:'PlayerColony' as const,hidden:false},...extra.map((f,i)=>({id:i+2,def:f.def,hidden:f.def==='Mechanoid'}))];
 return {revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:factions.length+1,nextSettlementId:1,
  factions:factions as WorldFactionRegistry256['factions'],settlements:[],leaders:[],
  relations:extra.map((f,i)=>({aId:1,bId:i+2,goodwill:f.hostile?-100:0,kind:f.hostile?'hostile':'neutral'})) as WorldFactionRegistry256['relations']};
}

test('the scanner slate has no points: the distant-fight curve gives its floor',()=>{
 expect(distantFightPoints(MINERAL_LUMP_SLATE_POINTS)).toBe(35);
 expect(distantFightPoints(400)).toBe(175);
 expect(distantFightPoints(3000)).toBe(700);
 expect(distantFightPoints(20000)).toBe(1250);
});

test('at the lump budget only the ambushes and manhunters qualify, without a site faction',()=>{
 const world=registry([{def:'OutlanderRough',hostile:true},{def:'Mechanoid',hostile:true}]);
 // chance, PreciousLump Range, threat Range among three, two randomValue draws.
 for(const [index,kind] of [[0,'ambush-edge'],[1,'ambush-hidden'],[2,'manhunters']] as const){
  const parts=chooseQuestSiteParts(world,35,MINERAL_LUMP_THREAT_CHANCE,scripted([.2,.5,(index+.5)/3,.1,.1]))!;
  expect(parts).toEqual({threat:QUEST_THREAT_PARTS.find(p=>p.kind===kind),factionId:null,threatPoints:35});
  expect(questThreatRecord(parts)).toEqual({kind,points:35});
 }
 const calm=chooseQuestSiteParts(world,35,MINERAL_LUMP_THREAT_CHANCE,scripted([.7,.5,.1]))!;
 expect(calm).toEqual({threat:null,factionId:null,threatPoints:0});
 expect(questThreatRecord(calm)).toEqual({kind:'none'});
});

test('richer budgets follow the minimum points, the hostile owner and the industrial turrets',()=>{
 const pick=(world:WorldFactionRegistry256,points:number)=>{
  const seen=new Set<string>();
  for(let i=0;i<40;i++){
   const parts=chooseQuestSiteParts(world,points,1,scripted([.5,(i+.5)/40,.3,.1,.1,.1]))!;
   seen.add(parts.threat!.kind);
   if(parts.threat!.requiresFaction)expect(parts.factionId).toBe(world.factions.find(f=>f.def!=='PlayerColony'&&f.def!=='Mechanoid')?.id);
   else expect(parts.factionId).toBeNull();
  }
  return [...seen].sort();
 };
 const industrial=registry([{def:'OutlanderRough',hostile:true},{def:'Mechanoid',hostile:true}]);
 expect(pick(industrial,500)).toEqual(['ambush-edge','ambush-hidden','manhunters','outpost','sleeping-mechanoids','turrets']);
 expect(pick(industrial,350)).toEqual(['ambush-edge','ambush-hidden','manhunters','outpost','turrets']);
 expect(pick(registry([{def:'TribeRough',hostile:true}]),500)).toEqual(['ambush-edge','ambush-hidden','manhunters','outpost']);
 expect(pick(registry([{def:'OutlanderCivil',hostile:false}]),500)).toEqual(['ambush-edge','ambush-hidden','manhunters']);
});

function campaign(seed:number){
 const w=medicalCamp(1,32);
 w.rng=seed;w.letters352=undefined;
 w.planet={revision:3,homeTile:17} as World['planet'];
 w.worldSites263={revision:1,nextId:1,entries:[]};
 w.worldFactions=registry([{def:'OutlanderRough',hostile:true}]);
 return w;
}
test('a find publishes the Core quest: floor threat, thirty days, its positive letter',()=>{
 const kinds=new Set<string>();let calm=0;
 for(let seed=1;seed<=60;seed++){
  const w=campaign(seed*7919),site=discoverMineralSite412(w,'jade','Mira')!;
  expect(site).toMatchObject({kind:'item-stash',tile:4242,factionId:null,mapId:null,items:[],mineral412:'jade',
   expiresAtCore:w.tick*10+MINERAL_LUMP_TIMEOUT_DAYS*60000});
  expect(w.worldSites263!.entries).toEqual([site]);
  if(site.threat.kind==='none')calm++;else{kinds.add(site.threat.kind);expect(site.threat.points).toBe(35);}
  const letter=w.letters352!.archive.at(-1) as {cls:string;title:string;text:string};
  expect(letter.cls).toBe('positive');
  expect(letter.title).toBe(mineralLumpQuestName(site));
  expect(letter.text).toContain('Mira');
  expect(letter.text).toContain('d’ici 30 jours');
  expect(letter.text.includes('probablement hostile')).toBe(site.threat.kind!=='none');
 }
 expect([...kinds].sort()).toEqual(['ambush-edge','ambush-hidden','manhunters']);
 expect(calm).toBeGreaterThan(10);expect(calm).toBeLessThan(50);
});

test('the tutorial difficulty still allows the violent part of the quest',()=>{
 let threatened=0;
 for(let seed=1;seed<=30;seed++){
  const w=campaign(seed*104729);w.gameProfile={revision:1,storyteller:'tutor',difficulty:'community-builder',saveMode:'reloadable'} as World['gameProfile'];
  if(discoverMineralSite412(w,'gold')!.threat.kind!=='none')threatened++;
 }
 expect(threatened).toBeGreaterThan(0);
});

test('the timeout ends an unvisited lump with the expiry letter, never a generated map',()=>{
 const w=campaign(99),site=discoverMineralSite412(w,'silver','Ana')!,visited:ItemStash263={...site,id:2,mapId:5};
 w.worldSites263!.entries.push(visited);w.worldSites263!.nextId=3;
 w.tick=Math.ceil(site.expiresAtCore!/10);
 expireWorldSites263(w as unknown as CampaignState);
 expect(site.closed).toMatchObject({reason:'expired'});
 expect(visited.closed).toBeUndefined();
 const letter=w.letters352!.archive.at(-1) as {cls:string;title:string;text:string};
 expect(letter).toMatchObject({cls:'neutral',title:'Quête expirée : '+mineralLumpQuestName(site)});
 expect(letter.text).toContain('gisement d’argent');
});
