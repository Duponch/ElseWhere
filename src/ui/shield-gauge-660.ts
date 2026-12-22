import {effectiveCore297} from '../sim/core-phase-297.ts';
import {wornShield396} from '../sim/shield-belt-396.ts';
import {maxShieldEnergy396,projectedShield396,SHIELD_BELT_396} from '../sim/shield-belt-content-396.ts';
import type {Pawn,World} from '../sim/types.ts';

/** Core Gizmo_EnergyShieldStatus: the energy of the worn belt over its maximum,
 * both written times one hundred without decimals. */
export function shieldGauge660(world:World,pawn:Pawn):{id:string;label:string;fill:number;color:string;hint:string}|undefined {
  const apparel=wornShield396(world,pawn)?.apparel;if(!apparel?.shield396)return;
  const max=maxShieldEnergy396(apparel.quality),{energy,resetTicks}=projectedShield396(apparel.shield396,apparel.quality,effectiveCore297(world));
  const text=`${Math.round(energy*100)} / ${Math.round(max*100)}`;
  return {id:'shield',label:`Bouclier ${text}`,fill:energy/Math.max(1,max),color:'#7fa6c9',
    hint:`Charge de la ceinture bouclier : ${text}.${resetTicks?` Bouclier brisé, de retour dans ${Math.ceil(resetTicks/60)} s avec une charge de ${SHIELD_BELT_396.energyOnReset*100}.`:''} Il arrête les tirs et les explosions, qui usent sa charge, puis se recharge seul. Une impulsion électromagnétique le brise. Il n’arrête pas les coups au corps à corps et empêche de tirer à distance.`};
}
