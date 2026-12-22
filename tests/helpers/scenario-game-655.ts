import {prepareStartingDraftPawns496,rerollStartingDraftPawns496} from '../../src/sim/starting-draft-pawns-496.ts';
import {createGeographicNewGame256} from '../../src/sim/geographic-new-game-256.ts';
import {defaultWorldGenerationSettings} from '../../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../../src/sim/world-geography-owner-256.ts';
import {ACTUAL_SHRINES_750_256} from '../../src/sim/ancient-temple-orchestration-256.ts';
import {startPlan655,type StartSelection655} from '../../src/sim/scenario-start-655.ts';

function drain<T>(iterator:Generator<unknown,T,void>):T {
 let next=iterator.next();
 while(!next.done)next=iterator.next();
 return next.value;
}
/** The real creation of a game, from the planet to the validated colony, with
 * a classic scenario or a player's own (schema 655). */
export function scenarioGame655(scenario:StartSelection655,seed='Camp2274 preview 256 🌲',storyteller?:'randy'|'phoebe',renew=false){
 const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
 const draft=drain(generateGeographicWorldDraft256({seed,settings,tick:0,nextThingId:1,playerDef:startPlan655(scenario).faction,playerName:'QA655'}));
 const geography=captureGeneratedGeography256(draft);
 let selection=prepareStartingDraftPawns496(draft,scenario,{seed:geography.surface.generationSeed});
 if(renew)selection=rerollStartingDraftPawns496(draft,selection.roster,1);
 const world=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty:selection,startQuests:true,...storyteller?{storyteller}:{}},{shrines750:ACTUAL_SHRINES_750_256}));
 return {world,selection};
}
