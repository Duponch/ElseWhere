import {isReadingPolicySchema560} from './reading-policy-560.ts';
/** Person fields kept on a colonist wherever it is held (caravan, lost
 * archive): the marriage surname choice (506) and the reading policy (560).
 * Their own validators check the values; these lists only admitted them on
 * the map, so a caravan of such colonists could not be saved. Schema 577:
 * the harm and combat drug dates (574), Core Pawn_MindState kept on a world
 * pawn; a held person was otherwise unsavable once hurt. Schema 657: the
 * medicine to carry (personal-stock-657.ts). Schema 613: the
 * guilt (guilt-613.ts), Core Pawn_GuiltTracker, kept wherever the person goes. */
export const heldPawnLaterKeys565=(version:number):string[]=>[...Number(version)>=506?['marriageName506']:[],...isReadingPolicySchema560(version)?['readingPolicy560']:[],...Number(version)>=574?['harmAt574','combatDrugAt574']:[],...Number(version)>=613?['guilt613']:[],...Number(version)>=657?['personalStock657']:[]];
