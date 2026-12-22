/** Schema 658: TimedDetectionRaids of an attacked settlement (Settlement and
 * Site.PostMapGenerate, CompTickInterval, SettlementDefeatUtility). The place
 * comes from the real generation; the countdown's dates are then brought
 * closer (a prepared checkpoint), and the game does the rest. */
import {beforeAll,expect,test} from 'vitest';
import type {World} from '../src/sim/types.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {registeredMap} from '../src/sim/world-map-context.ts';
import {awayMapWealth658,tempMapThreatPoints261} from '../src/sim/temp-map-incidents-261.ts';
import {colonyWealth} from '../src/sim/colony-wealth.ts';
import {bornDetection658,launchDetectionRaid658} from '../src/sim/detection-raids-658.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';
import {detectionAlert658,detectionLine658} from '../src/ui/detection-view-658.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {drop658,prepareCampaign658} from './scenarios/settlement-drop-658.ts';

beforeAll(prepareCampaign658,180000);
const errors=(w:World)=>expect(validateWorld(w)).toEqual([]);
const attacked=(home:World)=>home.worldMaps!.sites.find(s=>s.kind==='foreign-settlement')!;

test('658: the countdowns are Core’s, by kind of place',()=>{
  const at=(kind:Parameters<typeof bornDetection658>[3],mapId:number)=>bornDetection658(718,mapId,1000,kind);
  for(let id=1;id<40;id++){
    const base=at('foreign-settlement',id)!;
    expect(base.raidAtCore).toBe(241000);expect(base.notifyAtCore).toBeGreaterThanOrEqual(1000+48000);expect(base.notifyAtCore).toBeLessThanOrEqual(1000+72000);
    for(const [extra,days] of [[{},4],[{mineral412:{}},11],[{rescue447:{kind:'downed-refugee'}},16],[{rescue447:{kind:'prisoner-joiner'}},6]] as const){
      const site=at({kind:'item-stash',threat:{kind:'none'},...extra} as unknown as ItemStash263,id)!;
      expect(site.raidAtCore-1000).toBeGreaterThanOrEqual(days*60000*.85-1);expect(site.raidAtCore-1000).toBeLessThanOrEqual(days*60000*1.15+1);
    }
  }
  expect(at({kind:'item-stash',threat:{kind:'none'},escapeShip419:{}} as unknown as ItemStash263,3)).toBeUndefined();
  expect(at('foreign-settlement',3)).toEqual(at('foreign-settlement',3));
});

test('658: the letter, then reinforcements of the same faction, again and again, until the base falls',()=>{
  const {home,map}=drop658('edge'),record=attacked(home),core=home.tick*10,faction=home.worldFactions!.factions.find(f=>f.id===(record.target263 as {factionId:number}).factionId)!;
  expect(record.campPressure).toMatchObject({revision:1,raidAtCore:core+240000,alert:false,raidsSent:0});
  expect(record.campPressure!.notifyAtCore!-core).toBeGreaterThanOrEqual(48000);
  expect(detectionLine658(record.campPressure,home.tick)).toBeUndefined(); // hidden until told
  expect(map.raids).toBeUndefined();errors(home);
  // The place is rich, the two attackers are not: only what they wear counts.
  expect(colonyWealth(map).knownStorytellerWealth).toBeGreaterThan(awayMapWealth658(map)*5);
  const saved=serializeCampaign(home);
  const old=deserializeCampaign(asOldSchema(saved,657)) as World;expect(attacked(old).campPressure).toBeUndefined();
  const future=JSON.parse(saved);future.schemaVersion=657;expect(()=>deserializeCampaign(JSON.stringify(future))).toThrow();

  // Prepared dates: told on the next tick, attacked twenty ticks later.
  record.campPressure!.notifyAtCore=core+10;record.campPressure!.raidAtCore=core+210;errors(home);
  stepWorld(home,1);
  expect(record.campPressure).toMatchObject({notifyAtCore:null,alert:true,raidsSent:0});
  expect(JSON.stringify(home.letters352)).toContain('Caravane repérée');
  expect(detectionLine658(record.campPressure,home.tick)).toBe('Repérée par l’ennemi : renforts dans 0,1 h.');
  expect(detectionAlert658(record.campPressure,home.tick)).toContain('Raids attendus');errors(home);
  const before=new Set(map.pawns.map(p=>p.id)),points=tempMapThreatPoints261(map)!;expect(points).toBeGreaterThanOrEqual(35);
  stepWorld(home,20);
  expect(map.raids!.active!.phase).toBe('assault');expect(map.raids!.lastFaction331).toBe(faction.id);
  const due=record.campPressure!.raidAtCore-(core+210);expect(due).toBeGreaterThanOrEqual(45000);expect(due).toBeLessThan(60000);
  expect(record.campPressure!.raidsSent).toBe(1);expect(detectionAlert658(record.campPressure,home.tick)).toBeUndefined();
  errors(home);
  for(const p of map.pawns.filter(p=>!before.has(p.id)))expect(p.worldAffiliation259!.factionId).toBe(faction.id);
  const again=deserializeCampaign(serializeCampaign(home)) as World;
  stepWorld(home,60);stepWorld(again,60);expect(serializeCampaign(again)).toBe(serializeCampaign(home));errors(home);
  // The map's calendar only holds the forced raid: the storyteller sends none here.
  expect(map.raids!.serial).toBe(1);
},300000);

test('658: a fallen base keeps the countdown while its faction has another one, and loses it with the last',()=>{
  const {home,map}=drop658('center'),record=attacked(home),target=record.target263 as {factionId:number;settlementId:number};
  const campaign=serializeCampaign(home);
  const fall=(w:World,last:boolean)=>{
    const local=attacked(w),place=registeredMap(w,local.id)!;
    if(last)w.worldFactions!.settlements=w.worldFactions!.settlements.filter(s=>s.factionId!==target.factionId||s.id===target.settlementId);
    // Prepared rout: every defender has left the map with what it carried.
    const gone=new Set(place.pawns.filter(p=>p.worldAffiliation259?.factionId===target.factionId).map(p=>p.id));
    place.pawns=place.pawns.filter(p=>!gone.has(p.id));place.piles=place.piles.filter(p=>!('pawnId' in p.owner)||!gone.has(p.owner.pawnId));
    return {local,place};
  };
  void map;
  const kept=deserializeCampaign(campaign) as World,a=fall(kept,false),raidAt=a.local.campPressure!.raidAtCore;
  stepWorld(kept,1);
  expect((a.local.target263 as {destroyedSiteId?:number}).destroyedSiteId).toBeDefined();
  expect(a.local.campPressure).toEqual({revision:1,raidAtCore:raidAt,notifyAtCore:null,alert:false,raidsSent:0});
  expect(detectionLine658(a.local.campPressure,kept.tick)).toBeDefined();expect(detectionAlert658(a.local.campPressure,kept.tick)).toBeUndefined();
  const lost=deserializeCampaign(campaign) as World,b=fall(lost,true);stepWorld(lost,1);
  expect(b.local.campPressure).toBeUndefined();
  // Without a faction able to raid, the reinforcements are mechanoids (TimedDetectionRaids.RaidFaction).
  const mechanoid=kept.worldFactions!.factions.find(f=>f.def==='Mechanoid')!;
  (a.local.target263 as {factionId:number}).factionId=kept.worldFactions!.playerFactionId;
  expect(launchDetectionRaid658(kept,a.local,a.place,600)).toBe(true);
  expect(a.place.mechanoids!.length).toBeGreaterThan(0);expect(a.place.mechanoids!.every(m=>m.worldFaction259!.factionId===mechanoid.id)).toBe(true);
  (a.local.target263 as {factionId:number}).factionId=target.factionId;errors(kept);
  const saved=serializeCampaign(kept);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
},300000);
