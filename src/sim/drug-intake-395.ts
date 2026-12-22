import {drugMark659,drugNotice659} from './health-notices-659.ts';
import {CORE_DRUGS_395,isCoreDrug395,type CoreDrug395,type DrugIntake395} from './core-drugs-395.ts';
import {coreDrugPolicyOf395,drugPolicyFor265} from './alcohol-policy-265.ts';
import {scheduledAmbrosiaDue383} from './ambrosia-ingestion-383.ts';
import {alcoholBodySize265} from './alcohol-ingestion-265.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {calendarTick} from './calendar.ts';
import {isColonist} from './affiliation.ts';
import {ingestCoreDrug395} from './drug-clinical-395.ts';
import {notifyDrugDesire392} from './chemical-desire-392.ts';
import {isCaravanDrugs584,scheduledCoreDrugDue584} from './caravan-drugs-584.ts';
import {createMedicalRecord,reconcileMedicalDeath} from './injury-state.ts';
import {healthRandom,reconcilePawnHealth,updatePawnHealth} from './health.ts';
import {pawnBody} from './health-rules.ts';
import {gainRecreation} from './recreation-rules.ts';
import {coreDrugPiles395} from './pile-index.ts';
import {accessibleSources394,offerJoyIngestion394} from './recreation-ingestion-394.ts';
import type {NeedContext} from './needs.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export const coreDrugPile395=(pile:MaterialPile|undefined):pile is MaterialPile&{item:CoreDrug395;kind:'drug'}=>
  !!pile&&pile.kind==='drug'&&isCoreDrug395(pile.item)&&pile.quantity>0;

export function processPolicyDrug395(world:World,pawn:Pawn,context:NeedContext):boolean {
  if(world.schemaVersion<395||pawn.need||pawn.needCooldown>0||pawn.orders.active!==null||pawn.draft||
    !isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.raid||pawn.podRescue||pawn.medicalSleep||pawn.state==='sleeping'||
    pawn.state==='downed'||pawn.state==='dead'||pawn.stun||pawn.burning||pawn.mental?.crisis)return false;
  const all=coreDrugPiles395(world);
  if(!all.length)return false;
  const policy=drugPolicyFor265(world,pawn),state=pawn.health?.drugs395;
  const interest=pawn.traits?.includes('chemical-interest')||pawn.traits?.includes('chemical-fascination');
  const teetotal=pawn.traits?.includes('teetotaler'),civil=effectiveCore297(world),hour=((calendarTick(world)%6000+6000)%6000)/250;
  const due=new Map<CoreDrug395,DrugIntake395['reason']>();
  for(const pile of all){
    if(!coreDrugPile395(pile)||due.has(pile.item))continue;
    const item=pile.item,entry=coreDrugPolicyOf395(policy,item),chemical=CORE_DRUGS_395[item].chemical;
    if((entry.allowedForAddiction||interest)&&(state?.addictions?.[chemical]?.need??1)<=Math.fround(.1))due.set(item,'addiction');
    else if(isCaravanDrugs584(world.schemaVersion)?entry.allowScheduled&&scheduledCoreDrugDue584(pawn,item,entry,civil,hour,false)
      :!teetotal&&entry.allowScheduled&&scheduledAmbrosiaDue383(pawn,entry,civil,hour,false,state?.taken?.[item]??null))due.set(item,'scheduled');
  }
  if(!due.size)return false;
  const {eating,manipulation}=pawnBody(pawn).capacities;
  if(eating<=0||manipulation<=0)return false;
  for(const reason of ['addiction','scheduled'] as const){
    const eligible=accessibleSources394(world,pawn,all.filter(p=>isCoreDrug395(p.item)&&due.get(p.item)===reason));
    if(eligible.length&&offerJoyIngestion394(world,pawn,context,eligible,reason)!=='unavailable')return true;
  }
  return false;
}

export function finishCoreDrug395(world:World,pawn:Pawn,item:CoreDrug395):void {
  if(pawn.health&&pawn.health.tick<world.tick)updatePawnHealth(world,pawn);
  const record=pawn.health??=createMedicalRecord(world.tick);
  if(record.death)return;
  const marked659=drugMark659(record);
  const rest=ingestCoreDrug395(record,item,effectiveCore297(world),alcoholBodySize265(pawn),()=>healthRandom(world));
  notifyDrugDesire392(pawn,world.schemaVersion,CORE_DRUGS_395[item].category);
  pawn.rest=Math.max(0,Math.min(100,pawn.rest+rest*100));
  gainRecreation(pawn.recreation,'chemical',CORE_DRUGS_395[item].joy);
  reconcileMedicalDeath(record);
  drugNotice659(world,pawn,CORE_DRUGS_395[item].label,marked659);
  reconcilePawnHealth(world,pawn);
}
