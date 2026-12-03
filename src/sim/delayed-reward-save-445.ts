import {DELAYED_REWARD_LIMIT_445,REWARD_POD_LIMIT_445,REWARD_POD_OPEN_DELAY_445,REWARD_POD_RETIRE_CORE_445} from './delayed-rewards-445.ts';
import {validQuestReceipt408} from './quest-receipts-408.ts';
import {validatePileRecordShape} from './material-record-save.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {registeredMapForValidation} from './world-map-context.ts';
import type {NumericMembershipSink} from './numeric-membership.ts';
import type {CampaignState} from './world-map-state.ts';

type Data=Record<string,unknown>;
const plain=(v:unknown):v is Data=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const closed=(v:Data,keys:readonly string[])=>Reflect.ownKeys(v).every(k=>typeof k==='string'&&keys.includes(k)&&
 !!Object.getOwnPropertyDescriptor(v,k)?.enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
const dense=(v:unknown,max:number):v is unknown[]=>{
 if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length>max||Reflect.ownKeys(v).length!==v.length+1)return false;
 for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))return false;}return true;
};
const txt=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max;

/** Registers exclusive originals in the campaign's existing identity sink.
 * Ground coordinates inside this closed holder are provenance, as in409;
 * only opening appends those actual objects to a map's pile directory. */
export function registerDelayedRewards445(root:CampaignState,version:number,ids:NumericMembershipSink):string[] {
 try{
  if(!Object.hasOwn(root,'delayedRewards445'))return [];
  const state=root.delayedRewards445;
  if(version<445||!plain(state)||!closed(state,['revision','waiting','pods'])||state.revision!==1||
   !dense(state.waiting,DELAYED_REWARD_LIMIT_445)||!dense(state.pods,REWARD_POD_LIMIT_445)||!state.waiting.length&&!state.pods.length)
   return ['Invalid or future delayed reward owner.'];
  const core=effectiveCore297(root),quests=new Set<number>(),podIds=new Set<number>();let packages=state.pods.length;
  const identity=(id:unknown):id is number=>{if(!integer(id,1,root.nextId-1)||ids.has(id))return false;ids.add(id);return true;};
  const payload=(items:unknown,heldAt:number,empty=false):boolean=>{
   if(!dense(items,64)||(!empty&&!items.length)||(empty&&items.length))return false;
   return items.every(value=>{
    if(!plain(value)||!closed(value,['id','kind','item','quantity','owner','foodPoison','damage','apparel','weapon','rot','book','forbidden','humanIngredient422','insectIngredient456'])||!identity(value.id)||!plain(value.owner)||value.owner.type!=='ground'||!closed(value.owner,['type','x','z'])||
     !integer(value.owner.x,0,4095)||!integer(value.owner.z,0,4095)||typeof value.item!=='string'||!Object.hasOwn(ITEM_DEFINITIONS,value.item)||
     ['plant','corpse','mech-corpse','unfinished'].includes(String(value.kind))||Object.hasOwn(value,'egg'))return false;
    return !validatePileRecordShape(value,{width:4096,height:4096,nextId:root.nextId,tick:heldAt},version).length;
   });
  };
  for(const entry of state.waiting){
   if(!plain(entry)||!closed(entry,['quest','mapId','heldAt','dueAtCore','packages','customLetterLabel','customLetterText','reservedPawnIds','reservedFactionId'])||
    !validQuestReceipt408(entry.quest)||entry.quest.root!=='DelayedRewardDropPods'||entry.quest.outcome!=='Unknown'||entry.quest.hidden!==true||
    quests.has(entry.quest.id)||root.history407?.quests408?.some(q=>q.id===entry.quest.id)||!integer(entry.mapId)||!integer(entry.heldAt,0,root.tick)||
    !integer(entry.dueAtCore,entry.heldAt*10)||!dense(entry.packages,64)||!entry.packages.length||
    Object.hasOwn(entry,'customLetterLabel')&&!txt(entry.customLetterLabel,300)||Object.hasOwn(entry,'customLetterText')&&!txt(entry.customLetterText,8192)||
    Object.hasOwn(entry,'reservedFactionId')&&(!integer(entry.reservedFactionId,1)||!root.worldFactions?.factions.some(f=>f.id===entry.reservedFactionId))||
    Object.hasOwn(entry,'reservedPawnIds')&&(!dense(entry.reservedPawnIds,16)||!entry.reservedPawnIds.length||!entry.reservedPawnIds.every(id=>integer(id,1,root.nextId-1))||new Set(entry.reservedPawnIds).size!==entry.reservedPawnIds.length))
    return ['Invalid queued delayed reward.'];
   quests.add(entry.quest.id);packages+=entry.packages.length;
   for(const pack of entry.packages){
    if(!plain(pack)||!closed(pack,['id','items'])||!identity(pack.id)||!payload(pack.items,entry.heldAt))return ['Invalid delayed reward package ownership.'];
    podIds.add(pack.id);
   }
  }
  if(packages>REWARD_POD_LIMIT_445)return ['Too many delayed reward capsules.'];
  for(const pod of state.pods){
   if(!plain(pod)||!closed(pod,['id','items','questId','mapId','heldAt','dispatchedAtCore','landAtCore','openAtCore','cell','roofHit','openedAtCore'])||
    !identity(pod.id)||podIds.has(pod.id)||!integer(pod.questId)||!integer(pod.mapId)||!integer(pod.heldAt,0,root.tick)||
    !integer(pod.dispatchedAtCore,pod.heldAt*10,core)||!integer(pod.landAtCore,pod.dispatchedAtCore+120,pod.dispatchedAtCore+200)||
    !integer(pod.openAtCore)||pod.openAtCore!==pod.landAtCore+REWARD_POD_OPEN_DELAY_445+1||!plain(pod.cell)||!closed(pod.cell,['x','z'])||
    !integer(pod.cell.x,0,4095)||!integer(pod.cell.z,0,4095)||typeof pod.roofHit!=='boolean'||pod.roofHit&&core<pod.landAtCore-15||
    Object.hasOwn(pod,'openedAtCore')&&(!pod.roofHit||!integer(pod.openedAtCore,pod.openAtCore,core)||core>=pod.openedAtCore+REWARD_POD_RETIRE_CORE_445)||
    !payload(pod.items,pod.heldAt,Object.hasOwn(pod,'openedAtCore')))return ['Invalid incoming delayed reward capsule.'];
   const map=root.worldMaps?registeredMapForValidation(root,pod.mapId):'structures' in root&&pod.mapId===0?root:undefined;
   if(map&&(pod.cell.x>=map.width||pod.cell.z>=map.height))return ['Delayed reward capsule outside its local map.'];
   podIds.add(pod.id);
  }
  return [];
 }catch{return ['Invalid delayed reward data.'];}
}
