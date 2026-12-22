import {ITEM_DEFINITIONS} from './items.ts';
import {validatePileRecordShape} from './material-record-save.ts';
import {validatePawnRecordShape} from './pawn-record-save.ts';
import {validateWildlife} from './wildlife-save.ts';
import {planetTile} from './planet-geography-256.ts';
import {registeredMapForValidation} from './world-map-context.ts';
import type {NumericMembershipSink} from './numeric-membership.ts';
import type {CampaignState} from './world-map-state.ts';
import type {PodArrival409,PodContents409} from './transport-flight-409.ts';
import {registerPodPacked654} from './transport-packed-654.ts';
import type {World} from './types.ts';
import {validWorldEntryTarget263} from './world-target-access-263.ts';
import {podPayloadCount409} from './transport-flight-409.ts';
import {POD_LINES_MAX_658,validPodShares658} from './transport-group-658.ts';

type Data=Record<string,unknown>;
const plain=(v:unknown):v is Data=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const fields=(v:Data,keys:readonly string[])=>Reflect.ownKeys(v).every(key=>typeof key==='string'&&keys.includes(key)
  &&Object.hasOwn(Object.getOwnPropertyDescriptor(v,key)!,'value'));
const dense=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&v.length<=max&&Object.keys(v).length===v.length;

export function validPodArrival409(value:unknown,root:CampaignState):value is PodArrival409 {
  if(!plain(value)||!root.planet||!integer(value.tile,0,Number.MAX_SAFE_INTEGER)||!planetTile(root.planet,value.tile))return false;
  if(value.kind==='target410')return root.schemaVersion>=410&&fields(value,['kind','tile','target',...root.schemaVersion>=658?['mode658']:[]])&&validWorldEntryTarget263(value.target)
    &&(!Object.hasOwn(value,'mode658')||value.mode658==='edge'||value.mode658==='center');
  if(value.kind==='caravan')return fields(value,['kind','tile',...root.schemaVersion>=658?['trade658']:[]])&&(!Object.hasOwn(value,'trade658')||integer(value.trade658,1,Number.MAX_SAFE_INTEGER));
  if(value.kind==='give658')return root.schemaVersion>=658&&fields(value,['kind','tile','groupId'])&&integer(value.groupId,1,Number.MAX_SAFE_INTEGER);
  if(value.kind==='gift')return fields(value,['kind','tile','settlementId'])&&integer(value.settlementId,1,Number.MAX_SAFE_INTEGER);
  if(value.kind!=='land'||!fields(value,['kind','tile','cell']))return false;
  if(!Object.hasOwn(value,'cell'))return true;
  const c=value.cell;
  return plain(c)&&fields(c,['x','z'])&&integer(c.x,0,4095)&&integer(c.z,0,4095);
}

function registerPayload409(data:unknown,world:World,version:number,ids:NumericMembershipSink):boolean {
  if(!plain(data)||!fields(data,['people','animals','piles',...version>=654?['packed654']:[]])||!dense(data.people,256)||!dense(data.animals,256)||!dense(data.piles,4096))return false;
  const payload=data as unknown as PodContents409;
  if(podPayloadCount409(payload)===0)return false;
  const register=(v:unknown):boolean=>{
    if(!plain(v)||!integer(v.id,1,world.nextId-1)||ids.has(v.id))return false;
    ids.add(v.id);return true;
  };
  for(const p of payload.people){
    if(!register(p)||p.state!=='idle'&&(version<643||p.state!=='downed')||!Array.isArray(p.path)||p.path.length||p.jobId!==null||p.need||p.haul||p.motion
      ||validatePawnRecordShape(p as unknown as Data,world,version).length)return false;
  }
  const animalIds=new Set<number>();
  for(const a of payload.animals){
    if(!register(a)||!a.domestic||a.state!=='idle'&&(version<421||a.state!=='downed')||!Array.isArray(a.path)||a.path.length||a.haul||a.motion||a.flight)return false;
    animalIds.add(a.id);
  }
  if(animalIds.size){
    if(!world.wildlife)return false;
    const wildlife={...world.wildlife,animals:payload.animals};delete wildlife.flyers;
    if(validateWildlife({...world,wildlife},version,new Set()).length)return false;
  }
  const personIds=new Set(payload.people.map(p=>p.id));
  for(const p of payload.piles){
    if(!register(p)||!Object.hasOwn(ITEM_DEFINITIONS,p.item)||!plain(p.owner as unknown))return false;
    if(p.owner.type==='ground'){
      if(p.kind==='corpse'||p.kind==='mech-corpse'||p.kind==='unfinished'||p.kind==='plant')return false;
    }else if(p.owner.type==='apparel'||p.owner.type==='equipment'){
      if(!personIds.has(p.owner.pawnId))return false;
    }else if(p.owner.type!=='inventory'||!personIds.has(p.owner.pawnId)&&!animalIds.has(p.owner.pawnId))return false;
    if(validatePileRecordShape(p as unknown as Data,world,version).length)return false;
  }
  if(Object.hasOwn(data,'packed654')&&!registerPodPacked654(data.packed654,world,version,ids))return false;
  return true;
}

export function registerLocalPods409(world:World,version:number,ids:NumericMembershipSink):string[] {
  if(Object.hasOwn(world,'podLoadOrders410')){
    const queue=world.podLoadOrders410;
    if(version<410||!dense(queue,version>=658?POD_LINES_MAX_658:256)||!queue.length)return ['Invalid or future transport loading list.'];
    const sources=new Set<string>();
    for(const order of queue){
      const o=order as unknown as Data;
      if(!plain(o)||!integer(o.podId,1,world.nextId-1)||!integer(o.id,1,world.nextId-1)
        ||!world.structures.some(s=>s.id===o.podId&&s.kind==='transport-pod'))return ['Invalid transport loading order.'];
      // Schema 658: a pile may be spread over several pods, one line in each.
      const key=version>=658&&o.kind==='item'?`item:${o.id}:${o.podId}`:`${o.kind}:${o.id}`;
      if(sources.has(key))return ['Duplicate transport loading target.'];
      sources.add(key);
      if(o.kind==='item'){
        if(!integer(o.remaining,1,32768)||!fields(o,['kind','podId','id','remaining']))return ['Invalid transport freight quantity.'];
      }else if(o.kind==='animal'){
        if(version<421||!fields(o,['kind','podId','id'])||!world.wildlife?.animals.some(a=>a.id===o.id&&a.domestic&&a.state!=='dead'))
          return ['Invalid or future transport animal order.'];
      }else if(o.kind==='packed654'){
        if(version<654||!fields(o,['kind','podId','id'])||!world.packed.some(p=>p.building.id===o.id&&(p.owner.type==='ground'||p.owner.type==='pawn')))
          return ['Invalid or future transport package order.'];
      }else if(o.kind!=='human'||!fields(o,['kind','podId','id','walking'])||Object.hasOwn(o,'walking')&&o.walking!==true)
        return ['Invalid transport passenger order.'];
    }
  }
  const groups=new Set<number>(),podIds=new Set<number>();
  for(const building of world.structures){
    if(Object.hasOwn(building,'autoPod658')&&(version<658||building.kind!=='pod-launcher'||building.autoPod658!==true))return ['Invalid or future automatic transport pod.'];
    if(Object.hasOwn(building,'podGroup658')){
      if(version<658||building.kind!=='transport-pod'||!integer(building.podGroup658,1,world.nextId-1))return ['Invalid or future transport pod group.'];
      groups.add(building.podGroup658);podIds.add(building.id);
    }
    if(!Object.hasOwn(building,'podContents409'))continue;
    if(version<409||building.kind!=='transport-pod'||!registerPayload409(building.podContents409,world,version,ids))
      return ['Invalid or future transport pod contents.'];
  }
  // A group is named by one of its own pods.
  if([...groups].some(group=>!podIds.has(group)))return ['Invalid or future transport pod group.'];
  return [];
}

export function registerPodFlights409(root:CampaignState,version:number,ids:NumericMembershipSink):string[] {
  if(!Object.hasOwn(root,'podFlights409'))return [];
  if(version<409||!dense(root.podFlights409,64)||!root.podFlights409.length)return ['Invalid or future transport pod flights.'];
  for(const entry of root.podFlights409){
    const f=entry as unknown as Data;
    if(!plain(f)||!fields(f,['id','originTile','originMapId','launchedAt','arrivesAt','retryAt','arrival','contents',...version>=658?['pods658']:[]])
      ||!integer(f.id,1,root.nextId-1)||ids.has(f.id)||!integer(f.launchedAt,0,root.tick)
      ||!integer(f.arrivesAt,f.launchedAt,Number.MAX_SAFE_INTEGER)||!integer(f.retryAt,f.arrivesAt,Number.MAX_SAFE_INTEGER)
      ||!integer(f.originTile,0,Number.MAX_SAFE_INTEGER)||!root.planet||!planetTile(root.planet,f.originTile)
      ||!integer(f.originMapId,0,Number.MAX_SAFE_INTEGER)||!validPodArrival409(f.arrival,root))return ['Invalid transport pod flight.'];
    const map=root.worldMaps?registeredMapForValidation(root,f.originMapId):'structures' in root?root:undefined;
    if(!map)return ['Missing original transport map.'];
    ids.add(f.id);
    if(!registerPayload409(f.contents,map,version,ids))return ['Invalid transport pod flight ownership.'];
    if(Object.hasOwn(f,'pods658')&&!validPodShares658(f.pods658,f.contents as PodContents409))return ['Invalid transport pod flight shares.'];
  }
  return [];
}
