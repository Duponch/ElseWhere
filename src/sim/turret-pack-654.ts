/** Schema 654: the turrets a colony may pack. Core 1.6 gives a `minifiedDef`
 * to `Turret_MiniTurret` and `Turret_FoamTurret` (8 kg) and to
 * `BaseArtilleryBuilding`, so to `Turret_Mortar` (30 kg); the autocannon, the
 * uranium slug turret and the rocketswarm launcher have none.
 *
 * `Building_TurretGun.DeSpawn` resets the current target (and its warm-up);
 * the gun itself stays in the building, with the loaded shell, the barrel or
 * foam left, and the player's settings. `CompExplosive.PostDeSpawn` stops a
 * burning wick. `burstCooldownTicksLeft` is saved and does not run while the
 * turret is packed: it goes on once installed. The mortar keeps an absolute
 * time here (`cooldownUntilCore`), so its package holds the ticks left. */
import {stopManningMortar649} from './mortar-man-649.ts';
import {validMiniTurretShape} from './mini-turret-save.ts';
import {isMortarShell404,MORTAR_BARREL_SHOTS_404,MORTAR_COOLDOWN_404} from './mortar-shells-404.ts';
import {FOAM_TURRET_COOLDOWN_406} from './foam-turret-content-406.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {validBuildingFuelShape} from './biofuel-save.ts';
import type {Structure,World} from './types.ts';

export const TURRET_PACK_SCHEMA_654=654;
export const PACKABLE_TURRETS_654=Object.freeze(['mini-turret','foam-turret','mortar'] as const);
export const isPackableTurret654=(kind:unknown):kind is typeof PACKABLE_TURRETS_654[number]=>(PACKABLE_TURRETS_654 as readonly unknown[]).includes(kind);
export const turretMayPack654=(kind:unknown,version:unknown):boolean=>isPackableTurret654(kind)&&Number(version)>=TURRET_PACK_SCHEMA_654;
/** The operator who is bringing a shell or changing the barrel finishes first. */
export const mortarBusy654=(s:Structure|undefined):boolean=>!!s?.mortar404&&(!!s.mortar404.order||s.mortar404.man649?.phase==='carry'||s.mortar404.man649?.phase==='refuel');

/** DeSpawn of a turret about to be packed; its operator is released. */
export function restTurret654(w:World,s:Structure):void {
  if(s.turret){Object.assign(s.turret,{targetKey:null,warmup:null,burst:null});delete s.turret.wick;}
  if(s.foamTurret406)s.foamTurret406={cooldown:s.foamTurret406.cooldown};
  if(s.mortar404){
    const operator=s.mortar404.man649?.pawnId;if(operator!==undefined)stopManningMortar649(w,operator);
    delete s.mortar404.man649;delete s.mortar404.order;delete s.mortar404.forced649;
    s.mortar404.cooldownUntilCore=Math.max(0,s.mortar404.cooldownUntilCore-effectiveCore297(w));
  }
}
/** The turret stands again: what is left of its cooldown runs from now. */
export function wakeTurret654(w:World,s:Structure):void {
  if(s.mortar404?.cooldownUntilCore)s.mortar404.cooldownUntilCore+=effectiveCore297(w);
}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
/** The strict resting state of a packed turret; any other package carries none of these fields. */
export function validPackedTurret654(b:Record<string,unknown>,version:number,tick:number,nextId:number):boolean {
  const fields=['turret','foamTurret406','mortar404'].filter(k=>Object.hasOwn(b,k));
  if(!isPackableTurret654(b.kind))return !fields.length;
  if(!turretMayPack654(b.kind,version)||fields.length!==1||b.orientation!==0&&b.kind!=='mortar'||b.footprint!=='standard')return false;
  if(b.kind==='mini-turret'){
    const t=b.turret;
    return validMiniTurretShape(t,version,undefined,nextId,'mini-turret')&&t.targetKey===null&&t.warmup===null&&t.burst===null&&!Object.hasOwn(t,'wick');
  }
  if(b.kind==='foam-turret'){const f=b.foamTurret406;return record(f)&&Object.keys(f).length===1&&Number.isInteger(f.cooldown)&&Number(f.cooldown)>=0&&Number(f.cooldown)<=FOAM_TURRET_COOLDOWN_406&&validBuildingFuelShape(b.fuel,'foam-turret',version,tick);}
  const m=b.mortar404;
  return record(m)&&Object.keys(m).every(k=>['barrelShots','shell','cooldownUntilCore','holdFire649','shells649'].includes(k))
    &&Number.isInteger(m.barrelShots)&&Number(m.barrelShots)>=0&&Number(m.barrelShots)<=MORTAR_BARREL_SHOTS_404&&(m.shell===null||isMortarShell404(m.shell))
    &&Number.isInteger(m.cooldownUntilCore)&&Number(m.cooldownUntilCore)>=0&&Number(m.cooldownUntilCore)<=MORTAR_COOLDOWN_404
    &&(!Object.hasOwn(m,'holdFire649')||m.holdFire649===true)
    &&(!Object.hasOwn(m,'shells649')||Array.isArray(m.shells649)&&new Set(m.shells649).size===m.shells649.length&&m.shells649.every(isMortarShell404));
}
