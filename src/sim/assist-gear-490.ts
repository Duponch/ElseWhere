import {roundToInt} from './verse-rand.ts';
import type {RaidKind331} from './raid-factions-331.ts';
import type {WeaponQuality} from './equipment-rules.ts';

/** Core 1.6.4871 PawnKind inheritance, for the current twelve allied kinds.
 * [itemQuality index, gearHealthRange.min, gearHealthRange.max]. No kind here
 * overrides forceNormalGearQuality/forceWeaponQuality/specific apparel quality;
 * minApparelQuality=Awful and maxApparelQuality=Excellent, also for weapons. */
const facts:Readonly<Record<RaidKind331,readonly [number,number,number]>>={
 'tribal-penitent':[1,.2,1.1],
 'tribal-warrior':[1,.5,1.8],
 'tribal-archer':[1,.5,1.8],
 'tribal-hunter':[2,.5,1.8],
 'tribal-heavy-archer':[2,1,1],
 'tribal-berserker':[2,1,1],
 'tribal-chief-ranged':[2,1,1],
 'tribal-chief-melee':[2,1,1],
 villager:[1,.2,2],
 'town-guard':[2,.6,2],
 'mercenary-gunner':[2,.7,3.2],
 'town-councilman':[3,1,1],
};
const qualities:readonly WeaponQuality[]=['awful','poor','normal','good','excellent'];

/** Complete PostProcessGeneratedGear numeric branch for a newly made item
 * which has CompQuality and useHitPoints. These properties hold for every
 * apparel/weapon selected by the CURRENT adapted allied body constructor.
 * The caller supplies the original, quality-independent MaxHitPoints.
 * Item/material selection and the Core global generation stream remain open;
 * this function does not pretend the adapted selection is a Core gear set. */
export function drawAssistGearState490(kind:RaidKind331,maxHitPoints:number,draw:()=>number,hasQuality=true):{quality:WeaponQuality;hitPoints:number} {
 if(!Number.isSafeInteger(maxHitPoints)||maxHitPoints<1)throw Error('Invalid newborn gear maximum');
 const next=()=>{const v=Math.fround(draw());if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid generated-gear draw');return v;};
 const [base,lo,hi]=facts[kind],value=hasQuality?next():1;
 const quality=hasQuality?qualities[Math.max(0,Math.min(4,base+(value<Math.fround(.1)?-1:value<Math.fround(.2)?1:0)))]!:'normal';
 const min=Math.fround(lo),max=Math.fround(hi);
 // Rand.Range returns a constant without consuming Value for a zero span.
 const fraction=max<=min?min:Math.fround(next()*(max-min)+min);
 const hitPoints=fraction<1?Math.max(1,roundToInt(Math.fround(fraction*maxHitPoints))):maxHitPoints;
 return {quality,hitPoints};
}
