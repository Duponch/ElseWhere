import {isCrashedShipKind462,type ActualCrashedShip462,type CrashedShipIncoming462,type CrashedShipPart462} from './crashed-ship-state-462.ts';
import {validCrashedShipMechField462} from './crashed-ship-mechs-462.ts';
import {validMechanoidShape} from './mechanoid-save.ts';
import {effectiveCore297} from './core-phase-297.ts';
import type {World,Cell} from './types.ts';
import type {NumericMembershipSink} from './numeric-membership.ts';

const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
function fields(value:unknown,required:readonly string[],optional:readonly string[]=[]):value is Record<string,unknown> {
 return object(value)&&required.every(k=>Object.hasOwn(value,k))&&Reflect.ownKeys(value).every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k))&&(()=>{const d=Object.getOwnPropertyDescriptor(value,k);return !!d?.enumerable&&Object.hasOwn(d,'value');})());
}
const cell=(value:unknown,w:Pick<World,'width'|'height'>):value is Cell=>fields(value,['x','z'])&&integer(value.x,0,w.width-1)&&integer(value.z,0,w.height-1);
function validComponent(value:unknown,kind:unknown,core:number):value is CrashedShipPart462 {
 if(!object(value)||value.revision!==1||!integer(value.landedAtCore,0,core))return false;
 if(kind==='defoliator-ship-part')return fields(value,['revision','landedAtCore','kind','ageCore','ageAtCore','nextHarmCore'])&&value.kind==='defoliator'&&integer(value.ageCore,0,2147483647)&&integer(value.ageAtCore,value.landedAtCore,core)&&integer(value.nextHarmCore,core,core+71)&&Number(value.ageCore)+core-Number(value.ageAtCore)<=2147483647;
 return kind==='psychic-droner-ship-part'&&fields(value,['revision','landedAtCore','kind','gender','level','nextIncreaseCore','nextPulseCore'])&&value.kind==='psychic'&&(value.gender==='male'||value.gender==='female')&&integer(value.level,2,5)&&integer(value.nextIncreaseCore,core,core+150000)&&integer(value.nextPulseCore,core,core+150000);
}
/** Ordinary building shape/ownership remains with its existing validators.
 * This guard adds only the new component, recipe and actual mech faction. */
export function validCrashedShipBuilding462(value:unknown,version:number,w:Pick<World,'tick'|'worldFactions'|'schemaVersion'|'phaseCore297'|'shipCrashHistory462'>,installed=true,core?:number):boolean {
 if(!object(value))return false;
 const field=Object.getOwnPropertyDescriptor(value,'crashedShip462');
 if(!isCrashedShipKind462(value.kind))return !field&&!('crashedShip462'in value);
 if(version<462||!installed||!w.shipCrashHistory462||!field?.enumerable||!Object.hasOwn(field,'value')||!validComponent(field.value,value.kind,core??effectiveCore297(w))||value.orientation!==0||value.footprint!=='standard'||value.material!==undefined)return false;
 return integer(value.factionId,1)&&w.worldFactions?.factions.some(f=>f.id===value.factionId&&f.def==='Mechanoid')===true;
}
export function validateCrashedShipState462(world:World,version:number=world.schemaVersion,ids?:NumericMembershipSink):string[] {
 const errors:string[]=[],core=effectiveCore297(world),pending=world.crashedShipIncoming462;
 const history:unknown=world.shipCrashHistory462;
 if(history!==undefined&&(!object(history)||version<462||!Reflect.ownKeys(history).every(k=>typeof k==='string'&&isCrashedShipKind462(k)&&Object.getOwnPropertyDescriptor(history,k)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(history,k)!,'value')&&integer(history[k],0,core))))errors.push('Invalid or future crashed-ship incident history.');
 if(pending===undefined)return errors;
 if(version<462||!Array.isArray(pending)||!pending.length||pending.length>2||Object.keys(pending).length!==pending.length)return ['Invalid or future crashed-ship arrival collection.'];
 const kinds=new Set<string>(),allIds=ids??new Set<number>([...world.pawns,...world.mechanoids??[],...world.wildlife?.animals??[],...world.structures,...world.resources,...world.piles,...world.jobs].map(t=>t.id));
 const ownId=(value:unknown)=>{if(!integer(value,1,world.nextId-1)||allIds.has(value))return false;allIds.add(value);return true;};
 for(const raw of pending){
  if(!fields(raw,['revision','id','bornAtCore','impactCore','partId','kind','cell','defenders','pods'],['part','partImpactedAtCore','sourcePodOwnersElsewhere','partRoofHit'])||raw.revision!==1||!ownId(raw.id)||!integer(raw.bornAtCore,0,core)||!integer(raw.impactCore,Number(raw.bornAtCore)+60,Number(raw.bornAtCore)+120)||!integer(raw.partId,1,world.nextId-1)||!isCrashedShipKind462(raw.kind)||kinds.has(raw.kind)||!cell(raw.cell,world)||!Array.isArray(raw.defenders)||!Array.isArray(raw.pods)||(raw.sourcePodOwnersElsewhere===true?raw.pods.length!==0||raw.defenders.length!==0:raw.pods.length<1)||raw.pods.length>90||Object.keys(raw.defenders).length!==raw.defenders.length||Object.keys(raw.pods).length!==raw.pods.length){errors.push('Invalid crashed-ship original arrival.');continue;}
  if(Object.hasOwn(raw,'partRoofHit')&&(raw.partRoofHit!==true||core<Number(raw.impactCore)-15)||raw.partImpactedAtCore!==undefined&&raw.partRoofHit!==true)errors.push('Invalid crashed-ship roof impact.');
  if(Object.hasOwn(raw,'sourcePodOwnersElsewhere')&&(raw.sourcePodOwnersElsewhere!==true||raw.partImpactedAtCore!==undefined))errors.push('Invalid independent crashed-ship pod owners.');
  kinds.add(raw.kind);const incoming=raw as unknown as CrashedShipIncoming462;
  if(raw.partImpactedAtCore===undefined){
   const part=raw.part;
   if(!object(part)||part.id!==raw.partId||part.kind!==raw.kind||part.x!==raw.cell.x||part.z!==raw.cell.z||!ownId(part.id)||!validCrashedShipBuilding462(part,version,world,true,Number(raw.bornAtCore)))errors.push('Incoming crashed ship lost its unique original part.');
  }else if(!integer(raw.partImpactedAtCore,Number(raw.impactCore),core)||Object.hasOwn(raw,'part'))errors.push('Installed crashed ship retained a duplicated payload.');
  const held=new Map(incoming.defenders.map(m=>[m.id,m])),referenced=new Set<number>();
  for(const pod of incoming.pods){
   if(!fields(pod,['mechId','cell','landAtCore','openAtCore','roofHit'],['openedAtCore'])||!integer(pod.mechId,1,world.nextId-1)||referenced.has(pod.mechId)||!cell(pod.cell,world)||pod.landAtCore!==Number(raw.bornAtCore)+120||pod.openAtCore!==Number(raw.bornAtCore)+231||typeof pod.roofHit!=='boolean'||pod.openedAtCore!==undefined&&!integer(pod.openedAtCore,Number(pod.openAtCore),core)||!pod.roofHit&&core>=Number(pod.openAtCore)&&pod.openedAtCore!==undefined){errors.push('Invalid crashed-ship defender pod.');continue;}
   referenced.add(pod.mechId);const mech=held.get(pod.mechId);
   if(pod.openedAtCore===undefined){
    if(!mech||!ownId(mech.id)||!validMechanoidShape(mech,version,world.tick,undefined,core)||!validCrashedShipMechField462(mech,version,core)||mech.crashedShip462?.partId!==raw.partId||mech.crashedShip462.awakeAtCore!==null||mech.x!==pod.cell.x||mech.z!==pod.cell.z)errors.push('Closed crashed-ship pod lost its original defender.');
   }else if(mech)errors.push('Opened crashed-ship pod retains a duplicated defender.');
  }
  if(incoming.defenders.some(m=>!referenced.has(m.id))||held.size!==incoming.defenders.length)errors.push('Unreferenced crashed-ship defender.');
  if(incoming.partImpactedAtCore!==undefined&&!incoming.defenders.length)errors.push('Completed crashed-ship arrival was not retired.');
 }
 return errors;
}
