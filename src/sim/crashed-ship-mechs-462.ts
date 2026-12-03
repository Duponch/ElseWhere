import {effectiveCore297} from './core-phase-297.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelMechanoidRanged} from './mechanoid-ranged-state.ts';
import {structureById} from './structure-navigation.ts';
import type {World,Cell} from './types.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {CrashedShipMechDuty462} from './crashed-ship-state-462.ts';

export const sleepingCrashedShipMech462=(mech:Mechanoid):boolean=>mech.crashedShip462?.awakeAtCore===null;
export function crashedShipMechanicalDuty462(world:World,mech:Mechanoid){
 const duty=mech.crashedShip462;if(!duty||duty.awakeAtCore===null)return;
 if(duty.phase==='assault')return {phase:'assault' as const};
 return {phase:'staging' as const,stage:{point:duty.point,activatedAtCore:duty.awakeAtCore,delayCore:0}};
}
/** Ordinary crashed-ship Lords stay at their defend point after waking. Their
 * assault begins only when the protected part has actually been destroyed. */
export function wakeCrashedShipMechs462(world:World,partId:number,core=effectiveCore297(world),destroyed=false):void {
 let woke=false;
 for(const mech of world.mechanoids??[]){
  const duty=mech.crashedShip462;if(!duty||duty.partId!==partId||mech.state==='dead')continue;
  const first=duty.awakeAtCore===null;
  if(first){duty.awakeAtCore=core;woke=true;}
  if(destroyed)duty.phase='assault';
  if(first||destroyed){duty.goal=null;mech.path=[];mech.planCooldown=0;cancelMelee(mech);cancelMechanoidRanged(mech);}
 }
 if(woke){world.events.push({tick:world.tick,type:'command',message:'Les mécanoïdes dormants s’éveillent pour défendre le fragment.'});if(world.events.length>80)world.events.splice(0,world.events.length-80);}
}
export function wakeCrashedShipMember462(world:World,mech:Mechanoid,core:number):void {
 if(mech.crashedShip462)wakeCrashedShipMechs462(world,mech.crashedShip462.partId,core);
}
/** Selection remains in the normal combat owner. A defending melee unit may
 * attack an intruder only while that intruder remains in its defended radius. */
export function withinCrashedShipDuty462(mech:Mechanoid,cell:Cell):boolean {
 const duty=mech.crashedShip462;return !duty||duty.phase==='assault'||(cell.x-duty.point.x)**2+(cell.z-duty.point.z)**2<=28**2;
}
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const fields=(value:unknown,names:readonly string[]):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype&&Reflect.ownKeys(value).length===names.length&&names.every(name=>{const d=Object.getOwnPropertyDescriptor(value,name);return !!d?.enumerable&&Object.hasOwn(d,'value');});
const cell=(value:unknown):value is Cell=>fields(value,['x','z'])&&integer(value.x)&&integer(value.z);
export function validCrashedShipMechField462(value:unknown,version:number,core:number):boolean {
 if(!value||typeof value!=='object')return false;
 const property=Object.getOwnPropertyDescriptor(value,'crashedShip462');if(!property)return !('crashedShip462'in value);
 if(version<462||!property.enumerable||!Object.hasOwn(property,'value'))return false;
 const duty=property.value;
 if(!fields(duty,['revision','group','partId','bornAtCore','awakeAtCore','point','goal','phase'])||duty.revision!==1||!integer(duty.group,1)||!integer(duty.partId,1)||!integer(duty.bornAtCore,0,core)||!cell(duty.point)||duty.goal!==null&&!cell(duty.goal)||!['defend','assault'].includes(String(duty.phase))||!(duty.awakeAtCore===null||integer(duty.awakeAtCore,duty.bornAtCore,core)))return false;
 const mech=value as Mechanoid;
 if(mech.raid||mech.temple||mech.site263)return false;
 return duty.awakeAtCore!==null||duty.phase==='defend'&&duty.goal===null&&!mech.path.length&&!mech.motion&&!mech.melee&&!mech.ranged&&['idle','dead','downed'].includes(mech.state);
}
export function validateCrashedShipMechs462(world:World):string[] {
 const errors:string[]=[],groups=new Map<number,CrashedShipMechDuty462>(),core=effectiveCore297(world);
 for(const mech of world.mechanoids??[]){
  if(!validCrashedShipMechField462(mech,world.schemaVersion,core)){errors.push('Invalid crashed-ship mechanical mandate.');continue;}
  const duty=mech.crashedShip462;if(!duty)continue;
  if(duty.point.x>=world.width||duty.point.z>=world.height||duty.goal&&(duty.goal.x>=world.width||duty.goal.z>=world.height))errors.push('Crashed-ship mechanical point outside map.');
  const incoming=world.crashedShipIncoming462?.some(p=>p.partId===duty.partId),part=structureById(world,duty.partId);
  if(duty.phase==='defend'&&!incoming&&!part?.crashedShip462)errors.push('Crashed-ship defender lost its actual protected part.');
  const prior=groups.get(duty.group);
  if(prior&&(prior.partId!==duty.partId||prior.awakeAtCore!==duty.awakeAtCore||prior.bornAtCore!==duty.bornAtCore||prior.phase!==duty.phase||prior.point.x!==duty.point.x||prior.point.z!==duty.point.z))errors.push('Inconsistent crashed-ship mechanical group.');
  groups.set(duty.group,duty);
 }
 return errors;
}
