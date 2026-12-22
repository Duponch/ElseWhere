import type {Pawn} from './types.ts';

/* Schema 660: FloatMenuOptionProvider_WorkGivers for the work that has no
 * persistent job in this simulation (a prisoner to feed, a cow to milk, a
 * drill to run). One command names the giver and its target; the ordinary
 * task of that giver does the work, and one mark on the colonist says that the
 * player asked for it (Job.playerForced). */
export const WORK_ORDER_SCHEMA_660=660;
/** Core's order of WorkTypeDefs, then of the givers inside each type, is read
 * from the giver table; this list only names what a direct order may ask. */
export const WORK_ORDER_GIVERS_660=['DoctorTendToAnimals','DoctorFeedAnimals','DoBillsMedicalHumanOperation','DoBillsMedicalAnimalOperation',
 'Open','EjectFuel','FillIn','DoExecution','ReleasePrisoner','TakePrisonerToBed','DeliverFoodToPrisoner','ChatWithPrisoner',
 'TakeToPen','ReleaseToWild','Milk','Shear','Tame','Train','RebalanceAnimalsInPens','CookFillHopper','Drill','LongRangeScan','GroundPenetratingScan','Research',
 'PaintBuilding','PaintFloor','RemovePaintBuilding','RemovePaintFloor','EmptyEggBox','TakeBeerOutOfFermentingBarrel','FillFermentingBarrel','HaulMerge','CleanClearSnow','CleanFilth',
 'Repair','Flick'] as const;
export type WorkOrderGiver660=typeof WORK_ORDER_GIVERS_660[number];
/** The queue names a job, not its target (ordered-summary-378). */
export const WORK_ORDER_LABELS_660:Readonly<Record<WorkOrderGiver660,string>>={
 DoctorTendToAnimals:'Soigner un animal',DoctorFeedAnimals:'Nourrir un animal',DoBillsMedicalHumanOperation:'Opérer',DoBillsMedicalAnimalOperation:'Opérer un animal',
 Open:'Ouvrir',EjectFuel:'Vider le combustible',FillIn:'Combler un cratère',DoExecution:'Exécuter',ReleasePrisoner:'Libérer un prisonnier',TakePrisonerToBed:'Mener un prisonnier à un lit',
 DeliverFoodToPrisoner:'Apporter un repas',ChatWithPrisoner:'Parler à un prisonnier',TakeToPen:'Mener un animal',ReleaseToWild:'Relâcher un animal',Milk:'Traire',Shear:'Tondre',Tame:'Apprivoiser',Train:'Dresser',
 RebalanceAnimalsInPens:'Changer un animal d’enclos',CookFillHopper:'Remplir une trémie',Drill:'Forer',LongRangeScan:'Scanner à longue portée',GroundPenetratingScan:'Scanner le sous-sol',Research:'Recherche',
 PaintBuilding:'Peindre',PaintFloor:'Peindre le sol',RemovePaintBuilding:'Retirer la peinture',RemovePaintFloor:'Retirer la peinture du sol',EmptyEggBox:'Vider une boîte à œufs',
 TakeBeerOutOfFermentingBarrel:'Sortir la bière',FillFermentingBarrel:'Remplir un tonneau',HaulMerge:'Regrouper des piles',CleanClearSnow:'Déneiger',CleanFilth:'Nettoyer',
 Repair:'Réparer',Flick:'Actionner un interrupteur',
};
export type WorkTarget660={kind:'cell';x:number;z:number}|{kind:'pawn'|'animal'|'structure'|'pile'|'filth';id:number};
export const WORK_TARGET_KINDS_660=['pawn','animal','structure','pile','filth'] as const;
export type WorkOrderCommand660={type:'order-work-660';pawnId:number;giver:WorkOrderGiver660;target:WorkTarget660};
/** The task field of the colonist that carries the ordered work. */
export const WORK_ORDER_TASKS_660=['ward','animalHandling','animalCare','animalFeed','deepWork','brewing','haul','rescue','surgery','cleaning','paintTask438','serviceTask439','wildManTame470','draftedWork660'] as const;
export type WorkOrderTask660=typeof WORK_ORDER_TASKS_660[number];
/** `startedAt` is the order, `taskAt` the running task. Both and the target serve the givers that go on until the
 * work is finished (WorkGiverDef.prioritizeSustains, PriorityWork). */
export interface ForcedWork660 {giver:WorkOrderGiver660;task:WorkOrderTask660;target:WorkTarget660;startedAt:number;taskAt:number}
export const SUSTAINED_WORK_660:ReadonlySet<WorkOrderGiver660>=new Set<WorkOrderGiver660>(['DoctorTendToAnimals','DoctorFeedAnimals','DoBillsMedicalHumanOperation','DoBillsMedicalAnimalOperation','TakeToPen','Train']);
/** PriorityWork.Timeout: 30 000 Core ticks. */
export const SUSTAINED_TICKS_660=3000;

const present=(p:Pawn,task:WorkOrderTask660):boolean=>!!(p as unknown as Record<string,unknown>)[task];
/** The mark counts only while the very task it was set for still runs. */
export const isForcedWorkOrder660=(p:Pawn):boolean=>p.workOrder660!==undefined&&present(p,p.workOrder660.task);

const plain=(v:unknown,keys:readonly string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
 &&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return !!d?.enumerable&&Object.hasOwn(d,'value');});
const whole=(n:unknown,min:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min;
export function validWorkTarget660(v:unknown):v is WorkTarget660 {
 if(plain(v,['kind','x','z']))return v.kind==='cell'&&whole(v.x,0)&&whole(v.z,0);
 return plain(v,['kind','id'])&&(WORK_TARGET_KINDS_660 as readonly unknown[]).includes(v.kind)&&whole(v.id,1);
}
export function validWorkOrderCommand660(v:unknown):v is WorkOrderCommand660 {
 return plain(v,['type','pawnId','giver','target'])&&v.type==='order-work-660'&&whole(v.pawnId,1)
  &&(WORK_ORDER_GIVERS_660 as readonly unknown[]).includes(v.giver)&&validWorkTarget660(v.target);
}
/** Save check: absent below 660, exact shape from 660 on. A mark whose task
 * has just ended is accepted: the next turn of the colonist removes it. */
export function validForcedWork660(raw:Record<string,unknown>,version:number,tick:number):boolean {
 if(!Object.hasOwn(raw,'workOrder660'))return true;
 const v=raw.workOrder660;
 return version>=WORK_ORDER_SCHEMA_660&&plain(v,['giver','task','target','startedAt','taskAt'])&&validWorkTarget660(v.target)&&whole(v.startedAt,0)&&whole(v.taskAt,v.startedAt)&&v.taskAt<=tick&&(WORK_ORDER_GIVERS_660 as readonly unknown[]).includes(v.giver)&&(WORK_ORDER_TASKS_660 as readonly unknown[]).includes(v.task);
}
