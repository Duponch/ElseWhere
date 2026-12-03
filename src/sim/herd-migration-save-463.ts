import {HERD_MIGRATION_SCHEMA_463,HERD_MIGRATION_RADIUS_463,HERD_MIGRATION_JOB_CORE_463} from './herd-migration-463.ts';
import type {World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const own=(v:object,k:string)=>{const d=Object.getOwnPropertyDescriptor(v,k);return !!d&&d.enumerable===true&&Object.hasOwn(d,'value');};
/** A duty is attached only to the same actual wild animal. Source-free,
 * inherited/accessor, future and partial Goto records remain refused. */
export function validHerdMigration463(w:Pick<World,'tick'|'width'|'height'>,version:number,a:WildAnimal):boolean {
 const field=Object.getOwnPropertyDescriptor(a,'herdMigration463');
 if(!field)return !('herdMigration463' in a);
 if(version<HERD_MIGRATION_SCHEMA_463||!field.enumerable||!Object.hasOwn(field,'value')||a.domestic||a.traderCarrier390||a.hive||a.species==='thrumbo'||a.exitAtCore382!==undefined)return false;
 const duty=field.value;
 if(!object(duty)||!own(duty,'near')||Reflect.ownKeys(duty).some(k=>k!=='near'&&k!=='expiresAtCore')||!object(duty.near)
  ||Reflect.ownKeys(duty.near).length!==2||!own(duty.near,'x')||!own(duty.near,'z')
  ||!integer(duty.near.x,0,w.width-1)||!integer(duty.near.z,0,w.height-1)
  ||!(duty.near.x===0||duty.near.z===0||duty.near.x===w.width-1||duty.near.z===w.height-1))return false;
 if(Object.hasOwn(duty,'expiresAtCore')){
  if(!own(duty,'expiresAtCore')||!integer(duty.expiresAtCore,1,w.tick*10+HERD_MIGRATION_JOB_CORE_463))return false;
 }
 if(a.exiting){
  if(!Object.hasOwn(duty,'expiresAtCore'))return false;
  const end=a.exiting.destination;
  if((end.x-duty.near.x)**2+(end.z-duty.near.z)**2>=HERD_MIGRATION_RADIUS_463**2)return false;
 }
 return true;
}
