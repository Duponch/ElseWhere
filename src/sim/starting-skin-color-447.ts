import {SKIN_COLORS} from './pawn-appearance.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

/** GenerateGenes without Biotech INSTALLED, melanin substep for both actual
 * player factions. Installed-but-disabled Biotech has an additional conflict
 * selector in Notify_GenesChanged and is outside this two-draw contract.
 * PawnSkinColors.RandomSkinColorGene draws the faction's default [0,1] range,
 * then chooses the last gene whose minMelanin is at most that value.
 * The existing nine RGB24 colours exactly encode the XML's integer swatches;
 * their preceding cumulative limits are the next gene's lower threshold.
 * Thresholds must be float32 too, especially the .9 boundary.
 *
 * AddGene then calls Notify_GenesChanged.SelectGene: the xenogene list is
 * empty, while the sole eligible endogene is selected by RandomElement.
 * Range(0,1) consumes an Int even for that singleton. This is a real selector
 * draw, not compensation for missing hair, biography or health generation.
 * GeneMaker/PostMake and base Gene add no other random calls in this Core
 * case. The following hair-colour substep remains a separate adaptation.
 */
export function drawStartingSkinColor447(random:Pick<WorldGenerationRandom,'float'|'integer'>):number {
 const melanin=random.float(0,1);
 let index=0;
 for(let next=1;next<SKIN_COLORS.length;next++){
  if(melanin<Math.fround(SKIN_COLORS[next-1]!.cumulative))break;
  index=next;
 }
 random.integer(0,1);
 return SKIN_COLORS[index]!.color;
}
