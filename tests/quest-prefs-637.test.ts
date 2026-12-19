import {beforeAll,expect,test} from 'vitest';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {prepareRescueSite447} from '../src/sim/rescue-site-447.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {rewardGiver611} from '../src/sim/bandit-camp-offer-611.ts';
import {allowsGoodwillRewards637,canEverGiveGoodwillRewards637,validQuestPrefsCommand637} from '../src/sim/quest-prefs-637.ts';
import {isArrivalRelatives637} from '../src/sim/arrival-relatives-637.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import type {World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

/* Schema 637: the Quests tab dismisses a running site quest (Quest.dismissed)
 * and keeps the player's reward preferences (Faction.allowGoodwillRewards). */

function drain<T>(it:Generator<unknown,T,void>):T {for(;;){const next=it.next();if(next.done)return next.value;}}
let raw:string;
beforeAll(()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Quêtes 637'}));
 const geography=captureGeneratedGeography256(draft),startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),'crashlanded');
 const root=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 for(let elapsed=0;elapsed<500&&root.startingArrival?.phase!=='opened';elapsed++)stepWorld(root);
 expect(root.startingArrival?.phase).toBe('opened');
 root.worldSites263??={revision:1,nextId:1,entries:[]};raw=serializeCampaign(root);
},180000);

function withRefugee(seed=318777){
 const root=deserializeCampaign(raw) as World;
 const offer=prepareRescueSite447(root,'downed-refugee',500,new VerseRand(seed));
 if(!offer.ok)throw Error(offer.reason);
 offer.commit();
 return {root,site:offer.site};
}

test('a running rescue quest is dismissed and restored; it keeps running, is saved, and is refused before 637',()=>{
 const {root,site}=withRefugee();
 expect(validQuestPrefsCommand637({type:'quest-dismiss',siteId:site.id,dismissed:true})).toBe(true);
 expect(validQuestPrefsCommand637({type:'quest-dismiss',siteId:site.id,dismissed:'yes'})).toBe(false);
 const deadline=site.expiresAtCore;
 expect(applyCommand(root,{type:'quest-dismiss',siteId:site.id,dismissed:true})).toEqual({ok:true});
 expect(site.dismissed637).toBe(true);expect(site.expiresAtCore).toBe(deadline);
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 expect(JSON.parse(saved).worldSites263.entries.at(-1).dismissed637).toBe(true);
 // The quest goes on: one tick later it is still there and still dismissed.
 stepWorld(root);expect(site.closed).toBeUndefined();expect(site.dismissed637).toBe(true);
 // Restored: the field disappears.
 expect(applyCommand(root,{type:'quest-dismiss',siteId:site.id,dismissed:false})).toEqual({ok:true});
 expect(Object.hasOwn(site,'dismissed637')).toBe(false);
 // A closed quest or an unknown site is refused.
 expect(applyCommand(root,{type:'quest-dismiss',siteId:9999,dismissed:true}).ok).toBe(false);
 site.expiresAtCore=(root.tick+1)*10;stepWorld(root);expect(site.closed?.reason).toBe('expired');
 expect(applyCommand(root,{type:'quest-dismiss',siteId:site.id,dismissed:true}).ok).toBe(false);
 // Strict reading: the field does not exist before 637, and only as `true`.
 const bad=JSON.parse(saved);bad.worldSites263.entries.at(-1).dismissed637=false;
 expect(()=>deserializeCampaign(JSON.stringify(bad))).toThrow();
 const stripped=asOldSchema(saved,636);expect(stripped).not.toContain('dismissed637');
 const forged=JSON.parse(stripped);forged.worldSites263.entries.at(-1).dismissed637=true;
 expect(()=>deserializeCampaign(JSON.stringify(forged))).toThrow();
},120000);

test('reward preferences: unchecking a faction removes its goodwill rewards; saved, replayed and refused before 637',()=>{
 const root=deserializeCampaign(raw) as World,registry=root.worldFactions!;
 const faction=registry.factions.find(f=>canEverGiveGoodwillRewards637(registry,f.id))!;
 expect(faction).toBeDefined();
 // A permanent enemy or the player is never listed.
 expect(canEverGiveGoodwillRewards637(registry,registry.playerFactionId)).toBe(false);
 const enemy=registry.factions.find(f=>f.id!==registry.playerFactionId&&!canEverGiveGoodwillRewards637(registry,f.id));
 if(enemy)expect(applyCommand(root,{type:'quest-reward-prefs',factionId:enemy.id,allowGoodwill:false}).ok).toBe(false);
 expect(rewardGiver611(registry,faction.id,root.worldSites263)?.allowGoodwillRewards).toBeUndefined();
 expect(applyCommand(root,{type:'quest-reward-prefs',factionId:faction.id,allowGoodwill:false})).toEqual({ok:true});
 expect(allowsGoodwillRewards637(root.worldSites263,faction.id)).toBe(false);
 expect(root.worldSites263!.rewardPrefs637).toEqual({noGoodwill:[faction.id]});
 expect(rewardGiver611(registry,faction.id,root.worldSites263)?.allowGoodwillRewards).toBe(false);
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 // The same command on a fresh copy gives the same save.
 const again=deserializeCampaign(raw) as World;
 expect(applyCommand(again,{type:'quest-reward-prefs',factionId:faction.id,allowGoodwill:false})).toEqual({ok:true});
 expect(serializeCampaign(again)).toBe(saved);
 // Checked again: no field at all.
 expect(applyCommand(root,{type:'quest-reward-prefs',factionId:faction.id,allowGoodwill:true})).toEqual({ok:true});
 expect(Object.hasOwn(root.worldSites263!,'rewardPrefs637')).toBe(false);
 // Strict reading.
 const unknown=JSON.parse(saved);unknown.worldSites263.rewardPrefs637={noGoodwill:[99999]};
 expect(()=>deserializeCampaign(JSON.stringify(unknown))).toThrow();
 const empty=JSON.parse(saved);empty.worldSites263.rewardPrefs637={noGoodwill:[]};
 expect(()=>deserializeCampaign(JSON.stringify(empty))).toThrow();
 const stripped=asOldSchema(saved,636);expect(stripped).not.toContain('rewardPrefs637');
 const forged=JSON.parse(stripped);forged.worldSites263.rewardPrefs637={noGoodwill:[faction.id]};
 expect(()=>deserializeCampaign(JSON.stringify(forged))).toThrow();
},120000);

test('the downed refugee draws its relatives with Core\'s faction factors; only a living colonist is involved',()=>{
 let related=0,births=0;
 for(let k=0;k<40;k++){
  const root=deserializeCampaign(raw) as World;root.nextId+=k;
  expect(isArrivalRelatives637(root.schemaVersion)).toBe(true);
  const offer=prepareRescueSite447(root,'downed-refugee',500,new VerseRand(318777+k));if(!offer.ok)continue;
  offer.commit();births++;
  const id=offer.site.rescue447!.pawnId,links=(root.relationships?.links??[]).filter(l=>l.aId===id||l.bId===id);
  expect(links.length).toBeLessThanOrEqual(1);
  if(offer.site.rescue447!.relative625!==undefined){
   related++;const relative=root.pawns.find(p=>p.id===offer.site.rescue447!.relative625)!;
   expect(isColonist(relative)).toBe(true);expect(links).toHaveLength(1);
  }
 }
 expect(births).toBeGreaterThan(20);
 // Core's weight toward a colonist is 0.65 × 0.5 × 20 = 6.5, not 20: some refugees are related, most are not.
 expect(related).toBeGreaterThan(0);expect(related).toBeLessThan(births);
},120000);
