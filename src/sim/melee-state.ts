import type { MeleeToolId } from './melee-statistics.ts';
import type { World } from './types.ts';
export interface MeleeState {
  order:{structure?:true;targetId:number;startedDowned:boolean;auto?:'draft'|'response'|'social'|'mental'|'retaliation'|'prison-break'|'trash581';untilCore?:number;jobUntilCore?:number}|null;
  /** Recovery is independent of the order and survives stop/move/undraft. */
  strike:{structure?:import('./types.ts').Cell;targetId:number|null;atCore:number;untilCore:number;tool:MeleeToolId;outcome:'hit'|'miss'|'dodge';
    /** Mechanical EMP only; historical human/animal and 45-Core recovery stays literal. */
    empPause?:{ticks:number;lastAtCore:number};
    /** Paused active recovery; factual atCore remains unchanged. */
    suspendedCore277?:number}|null;
}
/** Schema 581: a Lord toil change (withdraw, exit, kidnap) or a mental state
 * ends a raider's trash job and its structure melee order; a melee recovery
 * stays. Nothing happens without a trash job (always below 581). */
export function dropTrashJob581(pawn:{melee?:MeleeState;raid?:{trash581?:unknown}}):void {
  const r=pawn.raid;if(!r?.trash581)return;
  if(pawn.melee?.order?.auto==='trash581')cancelMelee(pawn);
  delete r.trash581;
}
export type MeleeCommand={type:'melee';pawnIds:number[];targetId:number;structure?:true};
export function cancelMelee(pawn:{melee?:MeleeState}):void {
  if(pawn.melee?.strike)pawn.melee.order=null;else delete pawn.melee;
}

/** Removal ends the target's mandate immediately, including owners waiting in
 * recovery or on a committed edge. Those physical consequences remain owned. */
export function releaseStructureMelee(world:Pick<World,'pawns'|'mechanoids'|'wildlife'|'tick'|'schemaVersion'>,targetId:number):void {
  for(const a of world.wildlife?.animals??[])if(a.hive){if(a.strike?.structure&&a.strike.targetId===targetId)a.strike.targetId=null;const j=a.hiveJob;if(j?.kind==='attack'&&j.structure&&j.targetId===targetId){delete a.hiveJob;a.path=[];if(!['dead','downed'].includes(a.state))a.state=(a.motion?.end??0)>world.tick?'moving':'idle';a.nextDecision=world.tick;}}
  for(const pawn of world.pawns){
    if(pawn.melee?.order?.structure&&pawn.melee.order.targetId===targetId){cancelMelee(pawn);pawn.path=[];}
    // Schema 581: the trash job holding the structure ends with it.
    // Schema 582: an ignite's or a throw's cooldown outlives it (Stance_Cooldown).
    const trash=pawn.raid?.trash581,cooling=Number(world.schemaVersion)>=582&&(trash?.act==='ignite'||trash?.act==='throw'||trash?.act==='shoot')&&!!trash.cast&&world.tick*10<trash.stanceCore!;
    if(trash&&!trash.plant&&trash.targetId===targetId&&!cooling){delete pawn.raid!.trash581;pawn.raid!.goal=null;pawn.path=[];}
  }
  for(const mech of world.mechanoids??[]){
    if(mech.melee?.order?.structure&&mech.melee.order.targetId===targetId){cancelMelee(mech);mech.path=[];if(mech.raid)mech.raid.goal=null;}
    // Schema 582: a mechanoid's trash job ends with its target too.
    if(mech.trash582?.targetId===targetId)delete mech.trash582;
  }
}
