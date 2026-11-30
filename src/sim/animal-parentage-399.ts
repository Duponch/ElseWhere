/** Either biological parent may be known independently of the other. */
export interface AnimalParents {motherId?:number;fatherId?:number}
export function validAnimalParents(value:unknown,childId:number,version:number):value is AnimalParents|undefined {
  if(value===undefined)return true;
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const keys=Reflect.ownKeys(value);
  if(keys.length<(version>=399?1:2)||keys.length>2||
    keys.some(key=>key!=='motherId'&&key!=='fatherId'))return false;
  const parents=value as AnimalParents;
  if(keys.some(key=>{
    const id=parents[key as keyof AnimalParents];
    return !Number.isSafeInteger(id)||id!<1||id!>=childId;
  }))return false;
  return parents.motherId!==parents.fatherId;
}
