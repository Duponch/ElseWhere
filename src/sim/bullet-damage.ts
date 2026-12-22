import {noteParts653} from './battle-log-653.ts';
import {noteImpact652} from './pawn-records-652.ts';
import {noteColonyPawnDamage647} from './raid-assault-647.ts';
import {noteHarm574} from './raider-gear-574.ts';
import {noteHarmGuilt613} from './guilt-613.ts';
import {receiveShieldHit396} from './shield-belt-396.ts';
import {toughDamage361} from './traits.ts';
import { apparelProtection } from './apparel-protection.ts';
import { resolveUnarmoredBullet,validateUnarmoredBullet,type UnarmoredBullet,type BulletImpactResult } from './bullet-impact.ts';
import { createMedicalRecord } from './injury-state.ts';
import { healthRandom,reconcilePawnHealth,updatePawnHealth } from './health.ts';
import { notifyVisitorImpact389 } from './visitor-hostility-384.ts';
import {noteAssistHarm482} from './assist-colony-482.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {prepareColonistExternalHarm486} from './colonist-harm-486.ts';
import {notifyHarmedMe} from './grudges.ts';
import type { Cell,Pawn,World } from './types.ts';

/** Damage producer only. No command, projectile emission or target acquisition.
 * Call on the impact tick. Apparel protection is transactional; implants and incoming
 * damage modifiers remain outside the implemented scope. */
export function damageUnarmoredPawnWithBullet(world:World,pawn:Pawn,hit:UnarmoredBullet,penetration=0,source?:{launcherKey:string;intendedKey:string|null;core:number},from?:Cell):BulletImpactResult|null {
  validateUnarmoredBullet(hit);
  if(world.schemaVersion<54)throw new Error('Bullet impact requires schema 54');
  if(!world.pawns.includes(pawn))throw new Error('Impact target is not in this world');
  if(pawn.state==='dead'||!hit.damage)return null;
  noteHarmGuilt613(world,pawn,source?.launcherKey);
  const harm=prepareColonistExternalHarm486(world,pawn,source?.core);
  if(world.schemaVersion>=396&&receiveShieldHit396(world,pawn,hit.damage,'ranged',source?.core,from)==='absorbed'){harm();return null;}
  if(!pawn.health||pawn.health.tick<world.tick)updatePawnHealth(world,pawn);
  if(pawn.health?.death)return null;
  const randomState={rng:world.rng};
  // The local PRNG is committed with the record; a failed resolver cannot
  // consume the world's random stream or leave half an anatomical impact.
  const protection=apparelProtection(world,pawn,'sharp',penetration,()=>healthRandom(randomState));
  // Schema 361: Tough (IncomingDamageFactor 0.5) scales the damage, never the armor draws.
  const tough=toughDamage361(pawn,hit.damage);
  const impact=resolveUnarmoredBullet(pawn.health??createMedicalRecord(world.tick),tough===hit.damage?hit:{...hit,damage:tough},()=>healthRandom(randomState),protection.protect);
  if(!impact.selected){harm();notifyHarmedMe(world,pawn,source?.launcherKey);return impact;}
  protection.commit();harm();world.rng=randomState.rng;pawn.health=impact.record;
  noteHarm574(world,pawn,source?.core??effectiveCore297(world));
  // Schema 647: DamageWatcher for a home assault Lord's satisfied exit.
  noteColonyPawnDamage647(world,pawn,impact.layers);noteImpact652(world,impact.layers,source?.launcherKey,true,pawn);noteParts653(impact);
  if(pawn.assist482!==undefined&&impact.layers.length)noteAssistHarm482(world,pawn,source?.core??effectiveCore297(world));
  const deathSource=source&&notifyVisitorImpact389(world,pawn,tough,source.core,source.launcherKey,source.intendedKey);
  reconcilePawnHealth(world,pawn,undefined,true,false,deathSource,source?.launcherKey);
  notifyHarmedMe(world,pawn,source?.launcherKey);
  return impact;
}
