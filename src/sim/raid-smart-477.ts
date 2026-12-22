import {murmurHashInt} from './verse-rand.ts';
import type {RaidGroup} from './raid-state.ts';
import type {Pawn,Structure,World} from './types.ts';

/** Use the actual group and membership, including simultaneous home raids. */
export function smartRaid477(world:World,pawn:Pawn):RaidGroup|undefined {
 const mandate=pawn.raid;
 if(!mandate||pawn.prisoner||world.schemaVersion<477)return;
 const calendar=world.raids;
 const group=calendar?.active?.id===mandate.group?calendar.active:calendar?.extraActive261?.find(row=>row.id===mandate.group);
 // Schema 614: ImmediateAttackBreachingSmart's Lord uses the avoid grid too,
 // and the sappers' (schema 650: useAvoidGridSmart true).
 if((group?.smart477||group?.rwsAssault480?.smart||group?.breach614?.smart||group?.sapper650)&&group.members.includes(pawn.id))return group;
}

export function smartRaidWeight477(points:number):number {
 return Math.min(.5,Math.max(0,points/2000));
}

/** Mono HashCode.Combine and Rand.ValueAsync at iteration zero. Unity salts
 * HashCode per process and does not save that salt. The campaign seed supplies
 * the same role here, leaving the known set stable across reloading a colony. */
export function smartTrapSample477(salt:number,factionOrLord:number,trap:number):number {
 const mix=(state:number,value:number)=>{
  const sum=(state+Math.imul(value,3266489917))|0;
  return Math.imul((sum<<17)|(sum>>>15),668265263);
 };
 let hash=mix(mix((salt+374761401)|0,factionOrLord),trap);
 hash=Math.imul(hash^(hash>>>15),2246822519);
 hash=Math.imul(hash^(hash>>>13),3266489917);
 hash^=hash>>>16;
 return Math.fround((murmurHashInt(hash,0)+2147483648)/4294967295);
}

export function smartKnowsTrap477(world:World,pawn:Pawn,trap:Pick<Structure,'id'>):boolean {
 const group=smartRaid477(world,pawn);
 if(!group)return false;
 return smartTrapSample477(world.planet?.generationSeed??world.seed,pawn.worldAffiliation259?.factionId??group.id,trap.id)<Math.fround(.3);
}
