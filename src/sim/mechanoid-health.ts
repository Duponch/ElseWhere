import {downedTale659,killedTales659} from './combat-tales-659.ts';
import {noteTransition653} from './battle-log-653.ts';
import {noteKill652} from './pawn-records-652.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {mechRaidGroup261} from './mechanical-raid-groups-261.ts';
import {wakeSiteMechGroup263} from './world-site-mechanoids-263.ts';
import {wakeCrashedShipMember462} from './crashed-ship-mechs-462.ts';
import {mechanicalOrder256,wakeTempleMechGroup256} from './temple-mech-duty-256.ts';
import { assessBody,HEALTHY_BODY_INPUT,type BodyAssessment } from './body-capacities.ts';
import { mechanoidBodyModel } from './mechanoid-anatomy.ts';
import { isMechanoidKind,mechanoidDefinition,type MechanoidKind } from './mechanoid-definition.ts';
import { HP_UNIT } from './injury-rules.ts';
import { assessMedical,createMedicalRecord,medicalStatus,partMissing,reconcileMedicalDeath } from './injury-state.ts';
import { validateMechanoidMedicalRecord } from './injury-validation.ts';
import { cancelMelee } from './melee-state.ts';
import { cancelMechanoidRanged } from './mechanoid-ranged-state.ts';
import { stopMechanoidEmpStun } from './emp-effects.ts';
import type { MedicalRecord } from './injury-types.ts';
import { noteMechTrashHarm582 } from './mech-trash-582.ts';
import { noteMechSapHarm650 } from './mech-sap-650.ts';
import type { Mechanoid } from './mechanoid-state.ts';
import type { World } from './types.ts';

export type MechanicalBody={mechKind:MechanoidKind;health?:MedicalRecord};
const HEALTHY_MECHANICAL=Object.freeze({
  scyther:assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('scyther')),
  lancer:assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('lancer')),
  'centipede-burner':assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('centipede-burner')),
  pikeman:assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('pikeman')),
  'centipede-blaster':assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('centipede-blaster')),
  'centipede-gunner':assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('centipede-gunner')),
  termite:assessBody(HEALTHY_BODY_INPUT,mechanoidBodyModel('termite')),
});
function ownerModel(owner:MechanicalBody){
  if(!isMechanoidKind(owner.mechKind)||owner.health&&owner.health.body!==owner.mechKind)throw Error('Mechanical owner and medical body disagree.');
  return mechanoidBodyModel(owner.mechKind);
}
export function createMechaMedicalRecord(tick=0,kind:MechanoidKind='scyther'):MedicalRecord {
  if(!isMechanoidKind(kind))throw Error('Unknown mechanical body.');
  return {...createMedicalRecord(tick),body:kind};
}
export function mechaAssessment(owner:MechanicalBody):BodyAssessment {
  ownerModel(owner);return owner.health?assessMedical(owner.health):HEALTHY_MECHANICAL[owner.mechKind];
}

/** SummaryHealthHandler product. Solid missing parts are never fresh
 * non-solid extremities, so only surviving injuries contribute to this score. */
export function mechaHealthScore(owner:MechanicalBody):number {
  ownerModel(owner);
  const record=owner.health;if(!record)return 1;if(record.death)return 0;
  let health=1;
  for(const i of record.injuries)health*=1-Math.min(i.severity/(75*mechanoidDefinition(owner.mechKind).healthScale*HP_UNIT),.95);
  return Math.max(.05,Math.min(1,health));
}
/** Injury alone never shrinks physical mass. Missing subtrees lose their
 * absolute residual coverage exactly once, including every descendant. */
export function mechaRemainingCoverage(owner:MechanicalBody):number {
  const model=ownerModel(owner);
  if(!owner.health?.missing.length)return 1;
  const record=owner.health;
  return Math.max(0,Math.min(1,model.parts.reduce((sum,p,i)=>sum+(partMissing(record,p.id)?0:model.coverage[i]!),0)));
}
export const mechaMass=(owner:MechanicalBody):number=>mechanoidDefinition(owner.mechKind).mass*mechaRemainingCoverage(owner);
/** `recordKey652`: the author of a melee blow, only for the kill counters. */
export interface MechanoidImpactContext {externalViolence?:boolean;instigatorKey?:string;recordKey652?:string}

/** Trigger_PawnHarmed on the sleep graph is restricted to Faction.OfPlayer.
 * Read the real event's instigator only for a sleeping imported group. */
function playerMechanicalInstigator(w:World,key:string|undefined):boolean {
 const match=/^(pawn|animal|structure):([1-9]\d*)$/.exec(key??'');if(!match)return false;
 const id=Number(match[2]),player=w.worldFactions?.playerFactionId;
 if(match[1]==='pawn'){
  const p=w.pawns.find(p=>p.id===id);
  return !!p&&(p.worldAffiliation259?player!==undefined&&p.worldAffiliation259.factionId===player:(p.faction??'colony')==='colony'&&!p.visitor&&!p.prisoner);
 }
 if(match[1]==='animal')return !!w.wildlife?.animals.some(a=>a.id===id&&a.domestic);
 const s=w.structures.find(s=>s.id===id);
 return !!s&&(Object.hasOwn(s,'factionId')?player!==undefined&&s.factionId===player:true);
}

/** The resolver owns a draft record and PRNG. Validate the whole result before
 * adopting either. Death-on-downed is probability one and consumes no draw;
 * captured travel and strike recovery remain physical after incapacitation. */
export function commitMechanoidImpact(w:World,m:Mechanoid,record:MedicalRecord,random:{rng:number},atCore:number,
  context:MechanoidImpactContext={}):boolean {
  if(w.schemaVersion<194||!w.mechanoids?.includes(m)||m.state==='dead'||m.health?.death
    ||!Number.isSafeInteger(atCore)||(isCorePhysicalSchema297(Number(w.schemaVersion))?atCore!==effectiveCore297(w):atCore<Math.max(0,(w.tick-1)*10)||atCore>w.tick*10)
    ||!Number.isSafeInteger(random.rng)||random.rng<0||random.rng>0xffffffff
    ||context.externalViolence!==undefined&&typeof context.externalViolence!=='boolean'
    ||record.tick!==w.tick||validateMechanoidMedicalRecord(record,w.schemaVersion,m.mechKind))return false;
  const adopted=structuredClone(record);
  reconcileMedicalDeath(adopted);
  if(!adopted.death&&m.state!=='downed'&&medicalStatus(adopted)==='downed'&&(context.externalViolence??true))
    adopted.death={tick:adopted.tick,cause:'downed'};
  const status=medicalStatus(adopted),changed=m.state!==status;
  const harmed=adopted.missing.length>(m.health?.missing.length??0)||adopted.injuries.some(i=>i.severity>(m.health?.injuries.find(old=>old.id===i.id)?.severity??0));
  w.rng=random.rng;m.health=adopted;
  if(harmed&&(context.externalViolence??true)&&(!m.temple?.sleepThenAssault446||m.temple.awakeAtCore===null&&playerMechanicalInstigator(w,context.instigatorKey)))wakeTempleMechGroup256(w,m,atCore);
  if(context.externalViolence??true)wakeSiteMechGroup263(w,m,atCore);
  if(harmed&&(context.externalViolence??true)&&context.instigatorKey)wakeCrashedShipMember462(w,m,atCore);
  // Schema 582: Pawn_JobTracker.Notify_DamageTaken may re-think a trash job.
  if(harmed&&(context.externalViolence??true)&&m.trash582)noteMechTrashHarm582(m,atCore);
  if(harmed&&(context.externalViolence??true)&&m.sap650)noteMechSapHarm650(m,atCore);
  // Schema 635: Pawn_MindState.Notify_DamageTaken sets lastHarmTick, read by
  // the Breaching duty's ThinkNode_HarmedRecently (kept on the breach Lord),
  // for any external violence that leaves it alive, even a deflected hit.
  if((context.externalViolence??true)&&status!=='dead'&&Number(w.schemaVersion)>=635){
    const lord=mechRaidGroup261(w,m.raid?.group)?.breach614;
    if(lord){const next=(lord.harmed635??[]).filter(h=>h.id!==m.id);next.push({id:m.id,core:atCore});next.sort((a,b)=>a.id-b.id);lord.harmed635=next;}
  }
  if(status!=='mobile'){
    if(status==='dead'&&m.temple?.sleepThenAssault446)delete m.temple.sleepThenAssault446.layDownAtCore;
    m.state=status;m.path=[];if(mechanicalOrder256(m))mechanicalOrder256(m)!.goal=null;cancelMelee(m);cancelMechanoidRanged(m);delete m.trash582;delete m.sap650;stopMechanoidEmpStun(m,atCore,w.tick);delete m.stun;delete m.psychicBerserk417;
    const group=mechRaidGroup261(w,m.raid?.group);
    if(status==='dead'&&group?.members.includes(m.id)&&!group.lost.includes(m.id)){group.lost.push(m.id);group.lost.sort((a,b)=>a-b);}
    if(changed&&status==='dead'){noteKill652(w,'mechanoid',context.instigatorKey??context.recordKey652);killedTales659(w,m,context.instigatorKey??context.recordKey652);}
    if(changed&&status!=='dead')downedTale659(w,m,context.instigatorKey??context.recordKey652);
    if(changed)noteTransition653(w,m,status==='dead'?'died':'downed',context.instigatorKey??context.recordKey652);
    if(changed){w.events.push({tick:w.tick,type:'command',message:`${mechanoidDefinition(m.mechKind).label} ${m.id} ${status==='dead'?'est neutralisé':'est immobilisé'}.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);}
  }else if(m.state==='downed'){m.state='idle';m.planCooldown=0;}
  return true;
}
