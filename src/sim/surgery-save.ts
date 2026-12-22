import {validExciseCarcinomaChoice460} from './excise-carcinoma-460.ts';
import {BODY_PARTS} from './body-definition.ts';
import {isCommonSurgery458} from './common-surgery-458.ts';
import {organForSite405} from './medical-parts-405.ts';
import {isDoubleBedKind} from './bed-kinds.ts';
import { doubleBedRoles660 } from './bed-slots.ts';
import {isSchema273OrLater,isSchema280OrLater} from './schema-compatibility-257.ts';
import {anestheticCivilBornAt271} from './anesthetic.ts';
import { isColonist } from './affiliation.ts';
import { isBedKind } from './bed-kinds.ts';
import { lyingPatient,bedServicePlace339 } from './care-access.ts';
import { canStandAt } from './furniture-travel.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { rescueBedAvailable } from './medical-beds.ts';
import { isMedicine,medicineAllowed } from './medicine-rules.ts';
import { medicineClaims,medicineTaskValid } from './medicine-logistics.ts';
import { reservedSource } from './materials.ts';
import { serviceCell } from './service-reservations.ts';
import { isSurgicalLimb } from './surgery-anatomy.ts';
import { surgeryRequestReason,surgeryWorkFor405 } from './surgery-rules.ts';
import {ARTIFICIAL_PARTS,artificialPartAvailable273,artificialPartIngredient273,isArtificialPartKind,isArtificialPartSite} from './artificial-parts-rules.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {placedSingleSurgicalMedicine485,validImplantTaskRelations} from './surgery-ingredients.ts';
import type { Pawn,World } from './types.ts';
import {isLocatedSurgery475} from './surgery-state.ts';
import {validSurgeryPickup475} from './surgery-pickup-475.ts';
import {validSurgicalCollectionShape488} from './surgical-collection-488.ts';
import {collectionMedicine488,collectionImplant494,medicalCollectionReason488,validMedicalDeposits488} from './medical-collection-488.ts';
import {validMixedSurgeryLedgerShape493,validMixedSurgeryLedger493} from './mixed-surgery-ledger-493.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const keys=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[])=>required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
type Bounds=Pick<World,'tick'|'width'|'height'|'nextId'>;
const validChoice=(v:Record<string,unknown>,version:number):boolean=>{
 if(Object.hasOwn(v,'exciseCarcinoma460'))return validExciseCarcinomaChoice460(v.exciseCarcinoma460,version)&&typeof v.part==='string'&&Object.hasOwn(BODY_PARTS,v.part)&&!['implant','removeArtificial273','harvest405','cureScaria425','common458','removePart459'].some(k=>Object.hasOwn(v,k));
 if(Object.hasOwn(v,'removePart459'))return version>=459&&v.removePart459===true&&typeof v.part==='string'&&Object.hasOwn(BODY_PARTS,v.part)&&!['implant','removeArtificial273','harvest405','cureScaria425','common458'].some(k=>Object.hasOwn(v,k));
 if(Object.hasOwn(v,'common458'))return version>=458&&isCommonSurgery458(v.common458)&&v.part==='torso'&&!Object.hasOwn(v,'cureScaria425')&&!Object.hasOwn(v,'harvest405')&&!Object.hasOwn(v,'removeArtificial273')&&!Object.hasOwn(v,'implant');
 if(Object.hasOwn(v,'cureScaria425'))return version>=425&&v.cureScaria425===true&&v.part==='torso'&&!Object.hasOwn(v,'harvest405')&&!Object.hasOwn(v,'removeArtificial273')&&!Object.hasOwn(v,'implant');
 if(Object.hasOwn(v,'harvest405'))return version>=405&&v.harvest405===true&&!!organForSite405(v.part)&&!Object.hasOwn(v,'removeArtificial273')&&!Object.hasOwn(v,'implant');
 if(Object.hasOwn(v,'removeArtificial273'))return isSchema273OrLater(version)&&!Object.hasOwn(v,'implant')&&artificialPartAvailable273(v.removeArtificial273,version)&&isArtificialPartSite(v.part)&&ARTIFICIAL_PARTS[v.removeArtificial273].sites.includes(v.part);
 return Object.hasOwn(v,'implant')?artificialPartAvailable273(v.implant,version)&&isArtificialPartSite(v.part)&&ARTIFICIAL_PARTS[v.implant].sites.includes(v.part):isSurgicalLimb(v.part);
};
export function validSurgeryRequestShape(value:unknown,version:number,tick:number):boolean {
 return value===undefined||version>=179&&object(value)&&keys(value,['part','requestedAt'],[...version>=210?['implant']:[],...isSchema273OrLater(version)?['removeArtificial273']:[],...version>=405?['harvest405']:[],...version>=425?['cureScaria425']:[],...version>=458?['common458']:[],...version>=459?['removePart459']:[],...version>=460?['exciseCarcinoma460']:[]])&&validChoice(value,version)&&int(value.requestedAt,0,tick);
}
export function validSurgeryTaskShape(value:unknown,version:number,w:Bounds):boolean {
 if(value===undefined)return true;
 if(object(value)&&Object.hasOwn(value,'collection488')){
  const c=value.collection488;
  const component=version>=494&&isProstheticItem273(value.implant)&&Object.hasOwn(value,'ledger493')?value.implant:undefined;
  if(!validSurgicalCollectionShape488(c,version,w.nextId)
   ||!keys(value,['patientId','part','phase','progress','workCore','collection488','ingredients',...component?['implant','ledger493']:['exciseCarcinoma460'],...c.toil===7?['bedId','spot']:[]])
   ||!int(value.patientId,1,w.nextId-1)||!validChoice(value,version)||value.progress!==0||value.workCore!==0
   ||!validMedicalDeposits488(value.ingredients,w,component)
   ||component&&(!validMixedSurgeryLedgerShape493(value.ledger493,version,w)||value.ledger493.holds.length!==0))return false;
  return c.toil===4?value.phase==='pickup':value.phase==='approach'&&int(value.bedId,1,w.nextId-1)
   &&object(value.spot)&&keys(value.spot,['x','z'])&&int(value.spot.x,0,w.width-1)&&int(value.spot.z,0,w.height-1);
 }
 if(object(value)&&(!Object.hasOwn(value,'bedId')||!Object.hasOwn(value,'spot'))){
  const m=value.medicine;
  return version>=475&&!Object.hasOwn(value,'bedId')&&!Object.hasOwn(value,'spot')
   &&keys(value,['patientId','part','phase','medicine','progress','workCore'],['common458','removePart459',...version>=476?['touch476']:[]])
   &&(!Object.hasOwn(value,'touch476')||value.touch476===true)
   &&int(value.patientId,1,w.nextId-1)&&validChoice(value,version)&&(Object.hasOwn(value,'common458')||value.removePart459===true)
   &&value.phase==='pickup'&&value.progress===0&&value.workCore===0
   &&object(m)&&keys(m,['item','sourcePileId','carryPileId','quantity'])&&isMedicine(m.item as never)
   &&int(m.sourcePileId,1,w.nextId-1)&&m.carryPileId===null&&m.quantity===1;
 }
 if(version<179||!object(value)||!keys(value,['patientId','part','bedId','spot','phase','progress','workCore'],['medicine','consumedMedicine',...version>=210?['implant','ingredients']:[],...isSchema273OrLater(version)?['removeArtificial273']:[],...version>=405?['harvest405']:[],...version>=425?['cureScaria425']:[],...version>=458?['common458']:[],...version>=459?['removePart459']:[],...version>=460?['exciseCarcinoma460']:[],...version>=493?['ledger493']:[]])
  ||!int(value.patientId,1,w.nextId-1)||!int(value.bedId,1,w.nextId-1)||!validChoice(value,version)
  ||!object(value.spot)||!keys(value.spot,['x','z'])||!int(value.spot.x,0,w.width-1)||!int(value.spot.z,0,w.height-1)
  ||!['pickup','approach','work'].includes(String(value.phase))||typeof value.progress!=='number'||!Number.isFinite(value.progress)||value.progress<0
  ||!int(value.workCore)||value.workCore%10!==0)return false;
 const ledger=Object.hasOwn(value,'ledger493');
 if(ledger&&(!isProstheticItem273(value.implant)||!validMixedSurgeryLedgerShape493(value.ledger493,version,w)
  ||value.phase!=='approach'&&value.phase!=='work'||!Array.isArray(value.ingredients)
  ||value.ingredients.some(i=>!object(i)||i.stage!=='placed'||i.corePlaced488!==true||!Object.hasOwn(i,'claim485'))
  ||value.phase==='approach'&&value.ledger493.holds.length!==0))return false;
 const implant=isArtificialPartKind(value.implant)?value.implant:undefined,work=implant?ARTIFICIAL_PARTS[implant].work:surgeryWorkFor405(isArtificialPartKind(value.removeArtificial273)?value.removeArtificial273:undefined,value.cureScaria425===true,isCommonSurgery458(value.common458)?value.common458:undefined,validExciseCarcinomaChoice460(value.exciseCarcinoma460,version)?value.exciseCarcinoma460:undefined);
 if(value.common458==='anesthetize'?(value.phase==='work'||value.progress!==0||value.workCore!==0):value.progress>=work||value.workCore>work*10-10)return false;
 const worked=()=>Number(value.workCore)>=10&&isMedicine(value.consumedMedicine as never)&&Number(value.progress)+1e-7>=Number(value.workCore)*.1&&Number(value.progress)<=Number(value.workCore)*1.6+1e-7;
 if(implant||value.cureScaria425||value.exciseCarcinoma460){
  if(Object.hasOwn(value,'medicine'))return false;
  const retained=value.phase==='work'&&(isProstheticItem273(implant)||value.cureScaria425===true||!!value.exciseCarcinoma460);
  if(value.phase==='work'&&!retained)return !Object.hasOwn(value,'ingredients')&&worked();
  if(retained?!worked():Object.hasOwn(value,'consumedMedicine')||value.progress!==0||value.workCore!==0)return false;
  if(!Array.isArray(value.ingredients)||value.ingredients.length<(value.cureScaria425||value.exciseCarcinoma460||implant==='denture'?1:2)||value.ingredients.length>(value.exciseCarcinoma460?4:3)||Object.keys(value.ingredients).length!==value.ingredients.length)return false;
  let component=0,doses=0,held=0,source=false,allPlaced=true,medicine:string|undefined;const ids=new Set<number>(),cells=new Set<number>(),required=implant?artificialPartIngredient273(implant):undefined;
  for(const i of value.ingredients){
   if(!object(i)||!keys(i,['pileId','item','quantity','stage','cell'],[...version>=485?['claim485']:[],...version>=488?['corePlaced488']:[]])
    ||Object.hasOwn(i,'claim485')&&(!['none','whole'].includes(String(i.claim485))||i.stage!=='placed'||!value.exciseCarcinoma460&&!ledger)
    ||Object.hasOwn(i,'corePlaced488')&&(i.corePlaced488!==true||i.stage!=='placed'||!value.exciseCarcinoma460&&!ledger||!Object.hasOwn(i,'claim485'))
    ||!int(i.pileId,1,w.nextId-1)||ids.has(i.pileId)
    ||i.item!==required&&!isMedicine(i.item as never)||!int(i.quantity,1,value.exciseCarcinoma460?4:value.cureScaria425?3:2)||!['source','held','placed'].includes(String(i.stage))
    ||!object(i.cell)||!keys(i.cell,['x','z'])||!int(i.cell.x,0,w.width-1)||!int(i.cell.z,0,w.height-1)
    ||(value.cureScaria425||value.exciseCarcinoma460)&&i.item==='herbal-medicine'
    ||!i.corePlaced488&&(Math.abs(i.cell.x-value.spot.x)+Math.abs(i.cell.z-value.spot.z)>2||i.cell.x===value.spot.x&&i.cell.z===value.spot.z))return false;
   const cell=i.cell.z*w.width+i.cell.x;if(!i.corePlaced488&&cells.has(cell))return false;cells.add(cell);ids.add(i.pileId);
   if(i.stage==='held')held++;if(i.stage==='source')source=true;if(i.stage!=='placed')allPlaced=false;
   if(i.item===required)component+=i.quantity;else{if(!value.exciseCarcinoma460&&medicine!==undefined&&medicine!==i.item)return false;medicine=String(i.item);doses+=i.quantity;}
  }
  return component===(required?1:0)&&doses===(value.exciseCarcinoma460?retained?3:4:value.cureScaria425?retained?2:3:retained?1:2)&&(retained?allPlaced&&held===0&&(value.exciseCarcinoma460?value.consumedMedicine!=='herbal-medicine':medicine===value.consumedMedicine):value.phase==='approach'?held===1||allPlaced:held===0&&source);
 }
 if(Object.hasOwn(value,'ingredients')){
  if(version<485||value.phase!=='approach'||!value.common458&&!value.removePart459
    ||Object.hasOwn(value,'medicine')||Object.hasOwn(value,'consumedMedicine')||value.progress!==0||value.workCore!==0
    ||!Array.isArray(value.ingredients)||value.ingredients.length!==1||Object.keys(value.ingredients).length!==1)return false;
  const i=value.ingredients[0];
  return object(i)&&keys(i,['pileId','item','quantity','stage','cell'],['claim485'])&&int(i.pileId,1,w.nextId-1)&&isMedicine(i.item as never)
    &&i.quantity===1&&i.stage==='placed'&&(!Object.hasOwn(i,'claim485')||i.claim485==='none'||i.claim485==='whole'&&value.common458==='anesthetize')
    &&object(i.cell)&&keys(i.cell,['x','z'])&&int(i.cell.x,0,w.width-1)&&int(i.cell.z,0,w.height-1);
 }
 const m=value.medicine;
 if(value.phase==='work')return worked()&&m===undefined;
 return value.progress===0&&value.workCore===0&&value.consumedMedicine===undefined&&object(m)&&keys(m,['item','sourcePileId','carryPileId','quantity'])
  &&isMedicine(m.item as never)&&int(m.sourcePileId,1,w.nextId-1)&&m.quantity===1
  &&(value.phase==='pickup'?m.carryPileId===null:int(m.carryPileId,1,w.nextId-1));
}
/** Shape-only bridge guard. Clinical clocks and World ownership are checked by
 * the common save validator, never replaced by a second human schema here. */
export function validPawnSurgeryShape(p:Pick<Pawn,'surgeryRequest'|'surgery'>|Record<string,unknown>,version:number,w:Bounds):boolean {
  return validSurgeryRequestShape(p.surgeryRequest,version,w.tick)&&validSurgeryTaskShape(p.surgery,version,w);
}
/** Full relations, after ordinary Pawn/item/clinical shapes. Request is not a
 * second work task: it survives patient's anesthetic incapacity. */
export function validateSurgeries(w:World,version:number,onlyBedIds?:ReadonlySet<number>):string[] {
  const errors:string[]=[],patients=new Set<number>(),byId=new Map(w.pawns.map(p=>[p.id,p]));
  const work=new Map<number,Pawn>();
  for(const d of w.pawns)if(d.surgery?.phase==='work')work.set(d.surgery.patientId,d);
  const offMap=w.scout&&'pawn' in w.scout?w.scout.pawn.id:w.commercialTrip&&'pawn' in w.commercialTrip?w.commercialTrip.pawn.id:undefined;
  const serviceKey=(cell:{x:number;z:number})=>cell.z*w.width+cell.x;
  for(const p of w.pawns){
    if(onlyBedIds){
      const collectingPatient=p.surgery&&!isLocatedSurgery475(p.surgery)?byId.get(p.surgery.patientId):undefined;
      const surgicalBedId=p.surgery?.bedId??(collectingPatient?.need?.kind==='sleep'?collectingPatient.need.bedId:undefined);
      if(!(surgicalBedId!==undefined&&surgicalBedId!==null&&onlyBedIds.has(surgicalBedId))
        &&!(p.need?.kind==='sleep'&&onlyBedIds.has(p.need.bedId??0)))continue;
    }
    if(!validPawnSurgeryShape(p,version,w)){errors.push('Invalid or future surgery state.');continue;}
    if(p.surgeryRequest){
      const active=work.get(p.id),anesthetic=p.health?.anesthetic;
      if(p.id===offMap||p.visitor||surgeryRequestReason(p,p.surgeryRequest.part,{version,...(active?{allowAnesthetic:true as const}:{}),...(p.surgeryRequest.implant?{implant:p.surgeryRequest.implant}:{}),...(p.surgeryRequest.removeArtificial273?{removeArtificial273:p.surgeryRequest.removeArtificial273}:{}),...p.surgeryRequest.harvest405?{harvest405:true as const}:{},...p.surgeryRequest.cureScaria425?{cureScaria425:true as const}:{},...p.surgeryRequest.exciseCarcinoma460?{exciseCarcinoma460:p.surgeryRequest.exciseCarcinoma460}:{},...p.surgeryRequest.removePart459?{removePart459:true as const}:{},...p.surgeryRequest.common458?{common458:p.surgeryRequest.common458}:{}})
        ||anesthetic&&(!active||anestheticCivilBornAt271(p.health!)!<p.surgeryRequest.requestedAt))errors.push('Invalid surgical patient request.');
    }
    const t=p.surgery;if(!t)continue;
    const patient=byId.get(t.patientId),bed=w.structures.find(b=>b.id===(t.bedId??(patient?.need?.kind==='sleep'?patient.need.bedId:undefined))&&isBedKind(b.kind));
    if(t.ledger493&&!validMixedSurgeryLedger493(w,p,t))errors.push('Invalid mixed surgery residual hold.');
    if(!isColonist(p)||p.prisoner||p.visitor||p.podRescue||p.id===offMap||medicalWorkRefusal(p)||p.priorities.doctor===0||p.orders.active!==null
      ||p.draft||p.mental?.crisis||p.melee?.order||p.shooting?.order||t.exciseCarcinoma460&&p.skills.medicine.level<10||t.cureScaria425&&p.skills.medicine.level<8||t.implant&&p.skills.medicine.level<ARTIFICIAL_PARTS[t.implant].medicineSkill)errors.push('Invalid surgical doctor.');
    if(!patient||patient===p||patient.id===offMap||!patient.surgeryRequest||patient.surgeryRequest.part!==t.part
      ||patient.surgeryRequest.implant!==t.implant||patient.surgeryRequest.harvest405!==t.harvest405||patient.surgeryRequest.cureScaria425!==t.cureScaria425||patient.surgeryRequest.removePart459!==t.removePart459||patient.surgeryRequest.common458!==t.common458||patient.surgeryRequest.exciseCarcinoma460?.conditionId!==t.exciseCarcinoma460?.conditionId||patient.surgeryRequest.removeArtificial273!==t.removeArtificial273||surgeryRequestReason(patient,t.part,{version,...(t.phase==='work'?{allowAnesthetic:true as const}:{}),...(t.implant?{implant:t.implant}:{}),...(t.removeArtificial273?{removeArtificial273:t.removeArtificial273}:{}),...t.harvest405?{harvest405:true as const}:{},...t.cureScaria425?{cureScaria425:true as const}:{},...t.exciseCarcinoma460?{exciseCarcinoma460:t.exciseCarcinoma460}:{},...t.removePart459?{removePart459:true as const}:{},...t.common458?{common458:t.common458}:{}}))errors.push('Surgical task lacks an eligible matching patient.');
    if(patients.has(t.patientId))errors.push('Duplicate surgical patient reservation.');patients.add(t.patientId);
    if(!bed||isDoubleBedKind(bed.kind)&&!doubleBedRoles660(version)||bed.prisoner&&(!isSchema280OrLater(version)||!patient?.prisoner)||!patient||!rescueBedAvailable(w,bed,patient,p.id)||!lyingPatient(patient)||patient.need?.kind!=='sleep'||patient.need.bedId!==bed.id||patient.x!==patient.need.target.x||patient.z!==patient.need.target.z
      ||isLocatedSurgery475(t)&&!(bedServicePlace339(w,patient,t.spot)||(Math.abs(t.spot.x-patient.x)+Math.abs(t.spot.z-patient.z)===1&&canStandAt(w,t.spot))))errors.push('Surgical patient or bedside is not physically installed.');
    if(w.pawns.some(other=>other!==p&&(other.tend?.patientId===t.patientId||other.feed?.patientId===t.patientId||other.ward?.patientId===t.patientId||other.rescue?.patientId===t.patientId
      ||isLocatedSurgery475(t)&&serviceCell(other,w)&&serviceKey(serviceCell(other,w)!)===serviceKey(t.spot))))errors.push('Surgery conflicts with a patient or bedside reservation.');
    // A queued sustaining command retains its independent priority intent.
    // The engine suspends that provider while this physical service is active.
    if(p.jobId!==null||p.haul||p.cooking||p.need||p.recreation.task||p.tend||p.feed||p.rescue||p.ward||p.research||p.animalCare||p.animalHandling||p.equipmentTask||p.hunting||p.burial||p.cleaning||p.firefighting||p.interruptedCargo)errors.push('Surgery conflicts with another doctor activity.');
    if(t.collection488){
      const component=version>=494&&t.ledger493&&isProstheticItem273(t.implant)?t.implant:undefined;
      if(p.state!=='moving'||!patient||!t.ingredients
        ||t.collection488.toil===7&&(!isLocatedSurgery475(t)||!bedServicePlace339(w,patient,t.spot))
        ||medicalCollectionReason488(w,p,t.collection488,t.ingredients,component?3:4,component?collectionImplant494(patient,component):collectionMedicine488(patient,true),false,component))
        errors.push('Invalid exclusive Core surgical collection.');
      continue;
    }
    if(!isLocatedSurgery475(t)){
      if(p.state!=='moving'||!patient||!validSurgeryPickup475(w,p,patient,t,version))errors.push('Invalid exclusive surgical source pickup.');
      continue;
    }
    if(t.phase==='work'){
      if((t.implant&&isProstheticItem273(t.implant)||t.cureScaria425||t.exciseCarcinoma460)&&(!patient||!validImplantTaskRelations(w,p,patient,t)))errors.push('Invalid retained industrial surgery inputs.');
      if(!patient?.health?.anesthetic||t.workCore>(patient.health.tick-patient.health.anesthetic.bornAt+1)*10||!medicineAllowed(patient,t.consumedMedicine!)||p.state!=='working'||p.moveCooldown!==0||p.motion&&p.motion.end>w.tick||p.path.length||p.x!==t.spot.x||p.z!==t.spot.z
        ||w.piles.some(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id))errors.push('Invalid administered surgery phase or cargo.');
    }else if(t.implant||t.cureScaria425||t.exciseCarcinoma460){
      if(p.state!=='moving'||!patient||!validImplantTaskRelations(w,p,patient,t))errors.push('Invalid wooden surgery ingredient ownership or staging.');
    }else if(t.ingredients){
      if(p.state!=='moving'||!patient||!placedSingleSurgicalMedicine485(w,p,patient,t))errors.push('Invalid deposited surgical dose or exclusive reservation.');
    }else{
      if(p.state!=='moving'||!patient||!medicineTaskValid(w,p,patient,t,false))errors.push('Invalid surgery medicine permission or phase.');
      const m=t.medicine!,pile=w.piles.find(i=>i.id===(t.phase==='pickup'?m.sourcePileId:m.carryPileId));
      if(!patient||!medicineAllowed(patient,m.item)||!pile||pile.kind!=='medicine'||pile.item!==m.item||
        (t.phase==='pickup'?pile.owner.type!=='ground'||reservedSource(w,pile.id)>pile.quantity||medicineClaims(w,pile.id)>10:
          pile.owner.type!=='pawn'||pile.owner.pawnId!==p.id||pile.quantity!==1))errors.push('Invalid surgical dose ownership or shared reservation.');
    }
  }
  return errors;
}
