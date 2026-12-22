import {cookingSpot} from './cooking-bills.ts';
import {consoleSpot298} from './console-service-298.ts';
import {cryptosleepInteraction271} from './cryptosleep-state-271.ts';
import {deepWorkSpot} from './deep-drilling-rules.ts';
import {mortarContact404} from './mortar-404.ts';
import {pasteSpot} from './nutrient-paste.ts';
import {telescopeSpot396} from './telescope-396.ts';
import type {Cell,Structure,StructureKind} from './types.ts';

/** ThingDef.interactionCellOffset of the work tables, all (0,0,-1). */
const WORK_TABLES:ReadonlySet<StructureKind>=new Set<StructureKind>(['campfire','crafting-spot','butcher-spot','art-bench','butcher-table','tailor-bench','electric-tailor-bench','fueled-smithy','electric-smithy','machining-table','electric-stove','fueled-stove','stonecutter','brewery','drug-lab','electric-smelter','electric-crematorium','biofuel-refinery','fabrication-bench','research-bench','hi-tech-research-bench']);
/** ThingDef.hasInteractionCell: the cell a person stands on to use a building,
 * the same one the job that uses it walks to. */
export function buildingUseCell(building:Cell&Pick<Structure,'kind'|'orientation'>):Cell|undefined {
  const s=building as Structure;
  if(WORK_TABLES.has(s.kind))return cookingSpot(s);
  switch(s.kind){
    case 'deep-drill':case 'ground-scanner':case 'long-range-scanner':return deepWorkSpot(s);
    case 'comms-console':return consoleSpot298(s);
    case 'telescope':return telescopeSpot396(s);
    case 'nutrient-paste-dispenser':return pasteSpot(s);
    case 'mortar':return mortarContact404(s);
    case 'cryptosleep-casket':case 'ancient-cryptosleep-casket':case 'ship-cryptosleep-casket':return cryptosleepInteraction271(s as Parameters<typeof cryptosleepInteraction271>[0]);
    default:return undefined;
  }
}
