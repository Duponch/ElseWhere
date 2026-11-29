import type {Job,Pawn} from '../../sim/types';
import {isConstruction} from '../../sim/construction-rules';

export const WORK_TOOL = { axe:-30, pickaxe:-31, sickle:-32, hammer:-33 } as const;
/** Cosmetic props attached to confirmed jobs, not inventory or a tool mechanic.
 * Cancelled jobs, combat, incapacity and portage immediately hide the prop. */
export function origamiWorkTool(pawn:Pawn,job:Job|undefined):number{
 if(!job||pawn.jobId!==job.id||job.status!=='active'||job.reservedBy!==pawn.id||pawn.draft||pawn.stun||pawn.state!=='moving'&&pawn.state!=='working'||pawn.haul||pawn.rescue||pawn.animalRescue||pawn.need||pawn.melee||pawn.shooting?.stance)return 0;
 if(job.kind==='mine')return WORK_TOOL.pickaxe;
 if(job.kind==='chop'||job.clearance)return WORK_TOOL.axe;
 if(job.kind==='cut'||job.kind==='harvest')return WORK_TOOL.sickle;
 if(job.kind==='lay-floor'||job.kind==='build-bridge')return 0;
 if(isConstruction(job)||job.kind==='build-roof'||job.kind==='repair'||job.kind==='fix-breakdown'||job.kind==='deconstruct')return WORK_TOOL.hammer;
 return 0;
}
