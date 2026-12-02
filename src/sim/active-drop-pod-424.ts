import {groundCapacity,nearbyGround} from './ground-placement.ts';
import {materialCanFit} from './materials.ts';
import type {ItemId} from './items.ts';
import type {Cell,Structure,World} from './types.ts';

/** ActiveTransporter.ExposeData. A null contents reference is distinct from
 * an empty ActiveTransporterInfo: Tick only increments age inside the non-null
 * branch. Do not schedule an opening, infer a delay or create a passenger. */
export interface NullActiveDropPod424 {age:number;contents:null}

export function validNullActivePod424(value:Record<string,unknown>,version:number,installed:boolean):boolean {
  if(value.kind!=='active-mech-drop-pod')return !Object.hasOwn(value,'activePod424');
  const p=value.activePod424;
  return version>=424&&installed&&value.material===undefined&&value.factionId===undefined
    &&!!p&&typeof p==='object'&&!Array.isArray(p)&&Object.getPrototypeOf(p)===Object.prototype
    &&Reflect.ownKeys(p).length===2&&Object.hasOwn(p,'age')&&Object.hasOwn(p,'contents')
    &&Number.isSafeInteger((p as NullActiveDropPod424).age)&&(p as NullActiveDropPod424).age>=0
    &&(p as NullActiveDropPod424).age<=2147483647&&(p as NullActiveDropPod424).contents===null;
}

/** ActiveTransporter.Destroy makes one steel slag chunk only for
 * KillFinalize, independently of contents and of leaveSlag (which belongs to
 * PodOpen). The caller is the existing fatal-damage transaction. A failed
 * Near placement does not keep a killed pod alive, as in GenPlace.TryPlaceThing.
 * Local Near ordering is the existing deterministic placement adaptation. */
export function planNullActivePodSlag424(w:World,pod:Structure,origin:Cell,rng:number){
  if(w.schemaVersion<424||pod.kind!=='active-mech-drop-pod'||!pod.activePod424)return null;
  const item:ItemId='slag-steel-chunk';
  const cell=nearbyGround(w,origin).find(c=>groundCapacity(w,c,item)>=1
    &&materialCanFit(w,'chunk',1,{type:'ground',...c},item));
  const drops=cell&&w.piles.length<32768&&Number.isSafeInteger(w.nextId+1)?[{item,quantity:1,cell}]:[];
  return {rng,drops,returned:new Map<ItemId,number>()};
}
