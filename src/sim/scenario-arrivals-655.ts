import {reconcilePawnHealth} from './health.ts';
import {createMedicalRecord} from './injury-state.ts';
import {filterPileEntries} from './pile-identity-directory.ts';
import {scenarioAfterGear655,scenarioBeforeGear655} from './scenario-birth-655.ts';
import {scenarioStream655} from './scenario-map-655.ts';
import {scenarioRules655} from './scenario-rules-655.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import type {MaterialPile,World} from './types.ts';

/** ScenPart_PawnModifier for the people who are not the player's starters
 * (contexts "all" and "non-player"). Core modifies each one as it is
 * generated; here every person born since the last look, whatever the
 * incident that brought it, is modified once when it stands on the colony's
 * map: identities only grow, so the last one seen is enough. */
export function applyArrivalModifiers655(world:World):void {
 const state=world.miscIncidents?.scenario655,from=state?.peopleFrom;
 if(from===undefined||world.nextId===from)return;
 state!.peopleFrom=world.nextId;
 const modifiers=scenarioRules655(world)!.others;
 for(const pawn of [...world.pawns]){
  if(pawn.id<from||pawn.state==='dead')continue;
  pawn.health??=createMedicalRecord(world.tick);
  const random=new WorldGenerationRandom(scenarioStream655(world,`person:${pawn.id}`).int),worn:MaterialPile[]=world.piles.filter(p=>p.owner.type==='apparel'&&p.owner.pawnId===pawn.id),all=[...worn];
  scenarioBeforeGear655(pawn,modifiers,random,'NonPlayer');
  scenarioAfterGear655(pawn,modifiers,random,Number(world.schemaVersion),worn,'NonPlayer');
  if(worn.length!==all.length){const kept=new Set(worn),gone=new Set(all.filter(p=>!kept.has(p)).map(p=>p.id));world.piles=filterPileEntries(world.piles,p=>!gone.has(p.id));}
  reconcilePawnHealth(world,pawn);
 }
}
