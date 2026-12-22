import {createStartingCandidateRoster} from '../../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../../src/sim/starting-original-request-256.ts';
import {createGeographicNewGame256} from '../../src/sim/geographic-new-game-256.ts';
import {defaultWorldGenerationSettings} from '../../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../../src/sim/world-geography-owner-256.ts';
import {ACTUAL_SHRINES_750_256} from '../../src/sim/ancient-temple-orchestration-256.ts';
import {deserializeWorld,serializeWorld} from '../../src/sim/serialization.ts';
import type {World} from '../../src/sim/types.ts';

function drain<T>(iterator:Generator<unknown,T,void>):T {
 let next=iterator.next();
 while(!next.done)next=iterator.next();
 return next.value;
}
type Narrator='cassandra'|'phoebe'|'randy';
const cache=new Map<Narrator,string>();
/** A real new colony (the actual creation factory, 200 x 200 map) of the chosen
 * storyteller. The world is built once per narrator and cloned through its
 * own save, so every caller starts from the same bytes. */
export function newColony629(narrator:Narrator):World {
 let saved=cache.get(narrator);
 if(!saved){
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA629'}));
  const geography=captureGeneratedGeography256(draft);
  const selection=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017));
  const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200 as const,scenario:'crashlanded',startingParty:selection,startQuests:true,...narrator==='cassandra'?{}:{storyteller:narrator}},{shrines750:ACTUAL_SHRINES_750_256}));
  saved=serializeWorld(w);cache.set(narrator,saved);
 }
 return deserializeWorld(saved);
}
