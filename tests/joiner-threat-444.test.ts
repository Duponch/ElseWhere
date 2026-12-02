import {expect,test} from 'vitest';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {describeJoinerThreat444,planJoinerThreat444} from '../src/sim/joiner-threat-444.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {QUEST_OFFER_TICKS} from '../src/sim/quest-state.ts';

function drain<T>(iterator:Generator<unknown,T,void>):T {
 let next=iterator.next();
 while(!next.done)next=iterator.next();
 return next.value;
}

test('a prepared offer keeps its pursuers and physical entrance across reload',()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA444'}));
 const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
 const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
 const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty,startQuests:true},{shrines750:ACTUAL_SHRINES_750_256}));
 stepWorld(w,35);
 const record=planJoinerThreat444(w,{rng:318777});
 if(!record)throw Error('Missing Core pursuit plan');
 expect(['Pirate','TribeSavage']).toContain(w.worldFactions!.factions.find(f=>f.id===record.factionId)?.def);
 const q={id:1,offeredAt:w.tick,expiresAt:w.tick+QUEST_OFFER_TICKS,name:'Louve',profile:0 as const,joinDelay:60,raidDelay:175,status:'offered' as const,coreThreat444:record};
 w.quests!.serial=1;w.quests!.entries=[q];
 const saved=serializeWorld(w);expect(()=>deserializeWorld(asOldSchema(saved,443))).toThrow();
 const reloaded=deserializeWorld(saved);
 expect(serializeWorld(reloaded)).toBe(saved);
 expect(applyCommand(reloaded,{type:'answer-quest',questId:1,accept:true}).ok).toBe(true);
 expect(reloaded.events.at(-1)?.message).toContain(describeJoinerThreat444(reloaded,record));
 stepWorld(reloaded,175);
 expect(reloaded.quests!.entries[0]?.entry).toEqual(record.entry);
 expect(reloaded.raids!.active?.composition).toEqual(record.composition);
 expect(reloaded.raids!.active?.arrival333?.mode).toBe('edge-walk-in');
 expect(reloaded.pawns.filter(p=>p.raid).map(p=>p.worldAffiliation259?.factionId)).toEqual(record.composition.roster.map(()=>record.factionId));
 const after=serializeWorld(reloaded);
 expect(serializeWorld(deserializeWorld(after))).toBe(after);
},180000);
