import {drawActualAncientHumanHead256} from './ancient-human-birth-256.ts';
import type {HeadTypeId,PawnAppearance} from './pawn-appearance.ts';

/** Core 1.6.4871 HeadTypeDefs.xml: the twelve ordinary forms already exist in
 * HEAD_TYPES in their XML definition order (six male, then six female).
 * HeadTypeDef defaults selectionWeight to1 and randomChosen totrue. Skull and
 * Stump explicitly opt out. No additional Core-only eligibility condition or
 * required gene applies. Never sort this list by name or by local shape.
 *
 * TryGetRandomHeadFromSet filters an IEnumerable, so its weighted choice is
 * the reservoir path, not a single list-weight draw. PushState(thingIDNumber)
 * starts a fresh counter, then PopState restores the caller's exact state.
 * Six equal eligible weights therefore consume five PRIVATE float draws.
 *
 * A prepared world allocates the real identity before candidate generation.
 * Historical/programmatic choosers without a prepared owner keep their
 * prospective slot identity and their existing advertised portrait. */
export function selectStartingHead447(prospectiveIdentity:number,sex:PawnAppearance['sex']):HeadTypeId {
 if(!Number.isInteger(prospectiveIdentity)||prospectiveIdentity<1||prospectiveIdentity>2147483647)throw Error('Invalid human head identity seed');
 return drawActualAncientHumanHead256(prospectiveIdentity,sex==='female'?'Female':'Male') as HeadTypeId;
}
