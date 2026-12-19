import {ROT_STINK_LINGER_TICKS632} from './lung-rot-state-632.ts';
import {carrierOf} from './rescue-state.ts';
import {rotStinkAt632} from './rot-stink-632.ts';
import type {MoodThought} from './mood.ts';
import type {Pawn,World} from './types.ts';

/* Schema 632: Core ThoughtDefs RotStink (ThoughtWorker_RotStink: -10, -16
 * above a density of 127) and RotStinkLingering (-6, once out of the gas, for
 * 1,800 ticks after the last mark). Both need the pawn spawned on the map. */
export const ROT_STINK_AWFUL_DENSITY632=127;
const thought=(id:string,label:string,offset:number,description:string):MoodThought=>Object.freeze({id,label,offset,kind:'situation',description});
export const ROT_STINK_THOUGHTS632=Object.freeze({
  stink:thought('rot-stink','Puanteur de pourriture',-10,'L’air empeste la charogne.'),
  awful:thought('rot-stink-awful','Puanteur de pourriture atroce',-16,'L’air est saturé de puanteur : chaque respiration soulève le cœur.'),
  lingering:thought('rot-stink-lingering','Puanteur persistante',-6,'L’odeur de pourriture reste dans le nez et les vêtements.'),
});
export function rotStinkThought632(world:World,pawn:Pawn):MoodThought|undefined {
  if(!world.rotStink632&&pawn.rotStinkAt632===undefined)return;
  if(pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined||!world.pawns.includes(pawn)||carrierOf(world,pawn.id))return;
  const at=pawn.motion&&pawn.motion.end>world.tick?pawn.motion.from:pawn;
  const density=rotStinkAt632(world,at.z*world.width+at.x);
  if(density>0)return density>ROT_STINK_AWFUL_DENSITY632?ROT_STINK_THOUGHTS632.awful:ROT_STINK_THOUGHTS632.stink;
  if(pawn.rotStinkAt632!==undefined&&world.tick-pawn.rotStinkAt632<=ROT_STINK_LINGER_TICKS632)return ROT_STINK_THOUGHTS632.lingering;
}
