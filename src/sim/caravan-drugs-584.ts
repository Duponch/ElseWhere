import {CORE_DRUGS_395,CORE_DRUG_ITEMS_395,isCoreDrug395,type CoreDrug395} from './core-drugs-395.ts';
import {coreDrugPolicyOf395,penoxycylinePolicyOf337,type BeerPolicy265,type DrugPolicy265} from './alcohol-policy-265.ts';
import {scheduledAmbrosiaDue383} from './ambrosia-ingestion-383.ts';
import {alcoholBodySize265} from './alcohol-ingestion-265.ts';
import {ingestCoreDrug395} from './drug-clinical-395.ts';
import {notifyDrugDesire392} from './chemical-desire-392.ts';
import {gainRecreation} from './recreation-rules.ts';
import {applyPenoxycylineDose337,scheduledPenoxycylineDue337} from './penoxycyline-337.ts';
import {groupIngestionCore299,commitHumanIngestion299} from './human-ingestion-clock299.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import {createMedicalRecord,medicalStatus} from './injury-state.ts';
import type {MedicalRecord} from './injury-types.ts';
import {recordCaravanAnimalConsumption256} from './group-animal-food-256.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import type {GroupState} from './group-state.ts';
import type {ConsumedGroupMass} from './group-care.ts';
import type {MaterialPile,Pawn} from './types.ts';

/** From schema 584 a caravan carries every Core drug and takes them as Core's
 * Caravan_NeedsTracker.TrySatisfyChemicalNeed (addiction below 0.1, from the
 * first matching drug its inventory holds) and
 * CaravanDrugPolicyUtility.TryTakeScheduledDrugs (every 120 Core ticks, the
 * policy's schedule) do. Beer and Ambrosia keep their own modules. */
export const CARAVAN_DRUGS_SCHEMA_584=584;
export const isCaravanDrugs584=(version:unknown):boolean=>Number(version)>=CARAVAN_DRUGS_SCHEMA_584;
type Group=Extract<GroupState,{members:unknown}>;
const f=Math.fround;
const CHEMICALS_584=[...new Set(CORE_DRUG_ITEMS_395.map(item=>CORE_DRUGS_395[item].chemical))];
const SCHEDULED_584=[...CORE_DRUG_ITEMS_395,'penoxycyline'] as const;

export const caravanDrugPile584=(pile:MaterialPile):boolean=>pile.kind==='drug'&&(isCoreDrug395(pile.item)||pile.item==='penoxycyline')&&pile.quantity>0;

/** CompProperties_Drug.CanCauseOverdose: a positive overdoseSeverityOffset.
 * Penoxycyline has one, but is not addictive: CompDrug.PostIngested never
 * gives it an overdose, yet its last dose counts for the hold below. */
const overdoseDrug584=(item:string):boolean=>item==='go-juice'||item==='yayo'||item==='flake'||item==='wake-up'||item==='penoxycyline';
/** Pawn_DrugPolicyTracker.ShouldTryToTakeScheduledNow: above 0.5 overdose, no
 * overdose-capable drug within 1250 Core ticks of the last one taken
 * (LastTicksWhenTakenDrugWhichCanCauseOverdose, penoxycyline included). */
export function overdoseHold584(record:MedicalRecord|undefined,item:string,civilCore:number):boolean {
 const state=record?.drugs395;
 if(!overdoseDrug584(item)||(state?.overdose??0)<=.5)return false;
 let last=-Infinity;
 for(const [taken,entry] of Object.entries(state?.taken??{}))if(entry&&overdoseDrug584(taken))last=Math.max(last,entry.lastTakenCore);
 // Its clinical dose time, read on the civil clock as penoxycyline-337 does.
 const dose=record?.penoxycyline337;if(dose)last=Math.max(last,dose.lastDoseCore+(medicalCivilTick271(record!)-record!.tick)*10);
 return civilCore-last<1250;
}
/** AllowedToTakeScheduledEver: a teetotaler refuses only non-medical drugs. */
export function scheduledCoreDrugDue584(p:Pawn,item:CoreDrug395,e:Readonly<BeerPolicy265>,civilCore:number,localHour:number,travelling:boolean):boolean {
 const state=p.health?.drugs395;
 const view=CORE_DRUGS_395[item].category==='medical'&&p.traits?.includes('teetotaler')?{...p,traits:p.traits.filter(t=>t!=='teetotaler')}:p;
 return scheduledAmbrosiaDue383(view,e,civilCore,localHour,travelling,state?.taken?.[item]??null)&&!overdoseHold584(p.health,item,civilCore);
}

export interface CaravanDrugContext584 {
 group:Group;person:Pawn;policy:DrugPolicy265;tick:number;schemaVersion:number;core:{tick:number;delta:number};
 scheduledPulse:boolean;localHour:number|undefined;carriers:ReadonlySet<number>;removed:ConsumedGroupMass['removed'];
 random():number;notice(person:Pawn,message:string):void;
}
const drugDesire=(p:Pawn)=>!!(p.traits?.includes('chemical-interest')||p.traits?.includes('chemical-fascination'));
function held(c:CaravanDrugContext584,match:(pile:MaterialPile)=>boolean):MaterialPile|undefined {
 return c.group.items.find(q=>caravanDrugPile584(q)&&q.owner.type==='inventory'&&c.carriers.has(q.owner.pawnId)&&match(q));
}
/** One unit leaves its actual carrier; the mass receipt names that carrier. */
function consume(c:CaravanDrugContext584,pile:MaterialPile):number|undefined {
 const p=c.person;
 if(pile.owner.type!=='inventory'||!Number.isSafeInteger(pile.quantity)||pile.quantity<1||p.health&&medicalCivilTick271(p.health)!==c.tick)throw Error('Caravan drug is not at its actual clinical frontier');
 const grams=groupCaravanPileMass256(pile,true,c.schemaVersion);if(grams===undefined)throw Error('Caravan drug has no actual mass');
 const carrier=pile.owner.pawnId,ingestedAt=groupIngestionCore299(c.group,p,c.schemaVersion,c.tick,c.core.tick);
 recordCaravanAnimalConsumption256(c.group,pile.item,1);
 if(pile.quantity===1)c.group.items.splice(c.group.items.indexOf(pile),1);else markPileContentWrite379(pile).quantity--;
 c.removed.push({pawnId:carrier,grams});
 return ingestedAt;
}
function ingest(c:CaravanDrugContext584,pile:MaterialPile):void {
 const p=c.person,item=pile.item,ingestedAt=consume(c,pile);
 p.health??=createMedicalRecord(c.tick);
 if(item==='penoxycyline'){
  applyPenoxycylineDose337(p.health,p.id,c.tick);
  commitHumanIngestion299(p,ingestedAt);c.notice(p,`${p.name} a pris une pénoxycyline des provisions de la caravane.`);
 }else if(isCoreDrug395(item)){
  const def=CORE_DRUGS_395[item],addicted=!!p.health.drugs395?.addictions?.[def.chemical];
  const rest=ingestCoreDrug395(p.health,item,c.core.tick,alcoholBodySize265(p),c.random);
  notifyDrugDesire392(p,c.schemaVersion,def.category);
  p.rest=Math.max(0,Math.min(100,p.rest+rest*100));
  gainRecreation(p.recreation,'chemical',def.joy);commitHumanIngestion299(p,ingestedAt);
  c.notice(p,`${p.name} a pris ${def.label.toLowerCase()} des provisions de la caravane.`);
  if(!addicted&&p.health.drugs395?.addictions?.[def.chemical])c.notice(p,`${p.name} est devenu dépendant : ${def.label.toLowerCase()}.`);
 }else throw Error('Not a caravan drug');
 const status=medicalStatus(p.health);if(status!=='mobile')p.state=status;
}
/** Needs first, then the scheduled drugs, as Caravan.TickInterval orders them. */
export function takeCaravanDrugs584(c:CaravanDrugContext584):void {
 const p=c.person;
 const addictions=p.health?.drugs395?.addictions;
 // Caravan_NeedsTracker.TrySatisfyChemicalNeed runs at every caravan pass, without its own interval.
 if(addictions)for(const chemical of CHEMICALS_584){
  if(p.state==='dead'||p.health?.death)return;
  const need=addictions[chemical]?.need;if(need===undefined||need===null||need>f(.1))continue;
  const pile=held(c,q=>isCoreDrug395(q.item)&&CORE_DRUGS_395[q.item].chemical===chemical&&(coreDrugPolicyOf395(c.policy,q.item).allowedForAddiction||drugDesire(p)));
  if(pile)ingest(c,pile);
 }
 if(!c.scheduledPulse||c.localHour===undefined)return;
 for(const item of SCHEDULED_584){
  if(p.state==='dead'||p.health?.death)return;
  const due=item==='penoxycyline'?scheduledPenoxycylineDue337(c.tick,p,penoxycylinePolicyOf337(c.policy))&&!overdoseHold584(p.health,item,c.core.tick)
   :scheduledCoreDrugDue584(p,item,coreDrugPolicyOf395(c.policy,item),c.core.tick,c.localHour,true);
  if(!due)continue;
  const pile=held(c,q=>q.item===item);
  if(pile)ingest(c,pile);
 }
}
