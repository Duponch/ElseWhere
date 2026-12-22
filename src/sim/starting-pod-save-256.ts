import {isSchema256Or257} from './schema-compatibility-257.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {plainWorldPawnData256} from './world-pawn-save-256.ts';
import {CORE_STARTING_ARRIVAL_PROFILE_256,type CoreStartingArrival256} from './starting-pod-state-256.ts';
import {CORE_STARTING_SUPPLIES_256} from './starting-scenparts-data-256.ts';
import {validatePawnRecordShape} from './pawn-record-save.ts';
import {validatePawnHealthRecord} from './health-save.ts';
import {validCaravanAnimalRecord256} from './group-animal-record-save-256.ts';
import {validStartingPetHeader256,validateStartingPetLinks256} from './starting-pet-state-256.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {CLASSIC_STARTS_436,isClassicScenario436} from './classic-start-436.ts';
import {startPlan655,type StartPlan655,type StartThing655} from './scenario-start-655.ts';
import {isScenarioSchema655,validScenario655} from './scenario-model-655.ts';
import {bornExtras655} from './scenario-things-655.ts';
import {isApparelItem,newApparelState} from './apparel-rules.ts';
import {nativeApparelMaximum525,NATIVE_APPAREL_DURABILITY_SCHEMA_525} from './apparel-durability-525.ts';
import {isWeaponItem,newWeaponState} from './equipment-rules.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {validStartingApparelColor256} from './starting-apparel-color-256.ts';
import {validStartingGear496} from './starting-owned-apparel-496.ts';
import {STARTING_LOOSE_POSSESSIONS_SCHEMA_501} from './starting-possessions-501.ts';
import {newStartingLoosePile501,validStartingLooseItemReceipts501} from './starting-loose-items-501.ts';
import {STARTING_PACKED_SCHEMA_514,newStartingPackedFurniture514,validStartingPackedReceipts514} from './starting-packed-content-514.ts';
import {duckPhysicalOwnerCount256} from './duck-flyer-runtime-256.ts';
import {MAX_WILDLIFE} from './wildlife-state.ts';
import type {World,MaterialPile} from './types.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const keys=(v:object,expected:readonly string[],optional:readonly string[]=[])=>expected.every(k=>Object.hasOwn(v,k))&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&(expected.includes(k)||optional.includes(k)));
function equalData(a:unknown,b:unknown):boolean {
 if(a===b)return true;
 if(Array.isArray(a)||Array.isArray(b)){
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length||Object.keys(a).length!==a.length)return false;
  for(let i=0;i<b.length;i++)if(!Object.hasOwn(a,i)||!equalData(a[i],b[i]))return false;
  return true;
 }
 if(!object(a)||!object(b))return false;
 const aa=Object.keys(a),bb=Object.keys(b);return aa.length===bb.length&&aa.every(k=>Object.hasOwn(b,k)&&equalData(a[k],b[k]));
}
const cell=(c:unknown,w:Pick<World,'width'|'height'>)=>object(c)&&keys(c,['x','z'])&&int(c.x,0,w.width-1)&&int(c.z,0,w.height-1);
/** Schema 655: the start plan of a game made with the player's own scenario. */
export function customPlan655(w:Partial<Pick<World,'scenario'|'gameProfile'>>):StartPlan655|undefined {
 const scenario=w.scenario?.id==='custom'?w.gameProfile?.scenario655:undefined;
 return scenario&&validScenario655(scenario)?startPlan655(scenario):undefined;
}
/** What the round robin of PlayerPawnsArriveMethod puts in one capsule. */
const capsuleThings655=(plan:StartPlan655,group:number):StartThing655[]=>plan.things.filter((_,index)=>index%plan.count===group);
/** Header BEFORE any owner/geography hydration. The generic plain-data walk
 * is bounded, descriptor-only and rejects accessors, holes, symbols and NaN. */
export function validCoreStartingArrivalShape256(value:unknown,version:number,w:Pick<World,'tick'|'width'|'height'|'scenario'|'gameProfile'>):value is CoreStartingArrival256 {
 const scenario=w.scenario?.id;
 if(version>=436&&scenario==='lost-tribe')return false;
 const custom=isScenarioSchema655(version)?customPlan655(w):undefined;
 if(scenario==='custom'&&(!custom||custom.standing))return false;
 const podCount=custom?.count??(version>=436&&isClassicScenario436(scenario)?1:3),noPossessions=custom?custom.noPossessions:scenario==='naked-brutality';
 const animalLimit=custom?Math.ceil(custom.things.length/custom.count):1;
 if(!isSchema256Or257(version)||!int(w.tick)||!int(w.tick*10)||!int(w.width,1)||!int(w.height,1)||!plainWorldPawnData256(value)||!object(value)||value.profile!==CORE_STARTING_ARRIVAL_PROFILE_256||value.start!==0||!int(value.landAt,12,20)||!int(value.openAt,24,32))return false;
 if(value.openAt<value.landAt+11||value.openAt>value.landAt+12)return false;
 const destroyed=value.destroyedPods;
 if(Object.hasOwn(value,'destroyedPods')&&(!Array.isArray(destroyed)||destroyed.length<1||destroyed.length>podCount))return false;
 const lost:Array<{id:number;humanId:number;animalIds:number[]}>=[],lostIds=new Set<number>();
 for(const p of Array.isArray(destroyed)?destroyed:[]){
  if(!object(p)||!keys(p,['id','cell','atTick','humanId','animalIds'])||!int(p.id,1)||!cell(p.cell,w)||!int(p.atTick,12,w.tick)||!int(p.humanId,1)||!Array.isArray(p.animalIds)||p.animalIds.length>animalLimit||!p.animalIds.every(id=>int(id,1)))return false;
  for(const id of [p.id,p.humanId,...p.animalIds]){if(lostIds.has(id))return false;lostIds.add(id);}
  lost.push({id:p.id,humanId:p.humanId,animalIds:p.animalIds});
 }
 if(value.phase==='opened')return keys(value,['profile','phase','start','landAt','openAt','openedAt','cells'],['destroyedPods'])&&int(value.openedAt,lost.length?value.landAt:value.openAt,w.tick)&&Array.isArray(value.cells)&&value.cells.length+lost.length===podCount&&value.cells.every(c=>cell(c,w))&&(!value.cells.length||Number(value.openedAt)>=24)&&(!Array.isArray(destroyed)||destroyed.every(p=>p.atTick<=Number(value.openedAt)));
 if(!keys(value,['profile','phase','start','landAt','openAt','personalTick','atCore','pods','openedCells'],['destroyedPods'])||!['incoming','landed'].includes(String(value.phase))||value.personalTick!==0||!int(value.atCore)||value.atCore!==w.tick*10||!Array.isArray(value.pods)||value.pods.length<1||value.pods.length>podCount||!Array.isArray(value.openedCells)||value.pods.length+value.openedCells.length+lost.length!==podCount||!value.openedCells.every(c=>cell(c,w)))return false;
 for(const pod of value.pods){if(!object(pod)||!keys(pod,['id','skyfallerId','cell','pawn','items','animals','order','phase','fallCore','remainingCore','ageCore','roofHit'],['damage','possessions501','packed514','receiptsPacked514'])||!int(pod.id,1)||!int(pod.skyfallerId,1)||!cell(pod.cell,w)||!object(pod.pawn)||!Array.isArray(pod.items)||!pod.items.every(object)||!Array.isArray(pod.animals)||pod.animals.length>animalLimit||!pod.animals.every(object)||!Array.isArray(pod.order)||!int(pod.fallCore,120,200)||!int(pod.remainingCore,0,pod.fallCore)||!int(pod.ageCore,0,111)||typeof pod.roofHit!=='boolean')return false;
  if(Object.hasOwn(pod,'possessions501')&&(version<STARTING_LOOSE_POSSESSIONS_SCHEMA_501||noPossessions||!validStartingLooseItemReceipts501(pod.possessions501,2,version)))return false;
  if(Object.hasOwn(pod,'packed514')!==Object.hasOwn(pod,'receiptsPacked514')||Object.hasOwn(pod,'packed514')&&(version<STARTING_PACKED_SCHEMA_514||noPossessions||!Array.isArray(pod.packed514)||!pod.packed514.every(object)||!validStartingPackedReceipts514(pod.receiptsPacked514,version)||pod.packed514.length!==pod.receiptsPacked514.length))return false;
  if(Object.hasOwn(pod,'damage')&&(pod.phase!=='landed'||!int(pod.damage,1,499))||[pod.id,pod.skyfallerId,pod.pawn.id,...pod.items.map(p=>p.id),...pod.animals.map(p=>p.id)].some(id=>typeof id==='number'&&lostIds.has(id)))return false;
  if(pod.phase==='incoming'?(pod.ageCore!==0||pod.remainingCore>15&&pod.roofHit!==false||pod.remainingCore===0&&pod.roofHit!==false):(pod.phase!=='landed'||pod.remainingCore!==0||pod.roofHit!==true))return false;
  const elapsed=w.tick*10;
  if(pod.phase==='incoming'){
   // A failed HitRoof deliberately parks remaining0 at the real15Core
   // boundary. Positive remaining never stalls or resets in this runtime.
   if(pod.remainingCore===0?elapsed<pod.fallCore-15:pod.remainingCore!==pod.fallCore-elapsed||pod.roofHit!==(pod.remainingCore<=15))return false;
  }else if(elapsed<pod.fallCore||pod.ageCore>Math.min(111,elapsed-pod.fallCore))return false;
  const refs=new Set<number>();for(const r of pod.order)if(!object(r)||!keys(r,['kind','id'])||!['human','animal','item',...(version>=STARTING_PACKED_SCHEMA_514?['packed']:[])].includes(String(r.kind))||!int(r.id,1)||refs.has(r.id))return false;else refs.add(r.id);
 }
 if(value.openAt<value.landAt+11||value.openAt>value.landAt+12||value.openedCells.length>0&&w.tick<24)return false;
 if(value.openedCells.length===0&&!lost.length){const maxFall=Math.max(...value.pods.map(p=>p.fallCore));if(value.landAt!==Math.ceil(maxFall/10)||value.openAt!==Math.ceil((maxFall+111)/10))return false;}
 return value.phase===(value.pods.some(p=>p.phase==='incoming')?'incoming':'landed');
}
/** An exact newborn stack, including its recipe-specific Silver800 and Meal50 quantities.
 * No caller can use this to admit an enlarged ground/inventory stack. */
function validBornSupply(pile:MaterialPile,podId:number,item:ItemId,quantity:number,nextId:number,version:number,custom=false):boolean {
 if(!int(pile.id,1,nextId-1))return false;const definition=ITEM_DEFINITIONS[item];if(!definition)return false;
 const expected:MaterialPile={id:pile.id,item,kind:definition.kind,quantity,owner:{type:'starting-pod',podId},...custom?bornExtras655(item):{},...isApparelItem(item)?{apparel:newApparelState(item,undefined,version)}:isWeaponItem(item)?{weapon:newWeaponState(item)}:{}};
 if(pile.apparel){if(!Object.hasOwn(pile.apparel,'corpseWear284'))delete expected.apparel!.corpseWear284;if(!validStartingApparelColor256(pile.apparel,item,version))return false;if(item==='flak-pants'||item==='flak-vest'){if(!Object.hasOwn(pile.apparel,'birthColor'))return false;expected.apparel!.birthColor=pile.apparel.birthColor;}}
 setMaterialForbidden256(expected,true);return equalData(pile,expected);
}
/** The capsule of a custom scenario that holds exactly these Things, among
 * those no other capsule has claimed (equal capsules are interchangeable). */
function capsuleOf(plan:StartPlan655,claimed:ReadonlySet<number>,order:readonly {kind:string;id:number}[],supplies:readonly MaterialPile[],podId:number,w:World):number|undefined {
 const byId=new Map(supplies.map(p=>[p.id,p])),held=order.filter(r=>r.kind==='animal'||r.kind==='item'&&byId.has(r.id));
 for(let group=0;group<plan.count;group++){
  if(claimed.has(group))continue;
  const things=capsuleThings655(plan,group);
  if(things.length===held.length&&things.every((thing,i)=>'animal'in thing?held[i]!.kind==='animal'
   :held[i]!.kind==='item'&&validBornSupply(byId.get(held[i]!.id)!,podId,thing.item,thing.quantity,w.nextId,w.schemaVersion,true)))return group;
 }
 return undefined;
}
/** Real original actor/clinical guards at the held clock0. The source recipe
 * controls oversized contents; IDs and owners remain globally registered by
 * the existing arrival namespace callsite after this validation. */
export function validateCoreStartingArrivalOwners256(w:World,a:CoreStartingArrival256):string[] {
 if(!isSchema256Or257(w.schemaVersion)||w.site?.revision!==3||w.planet?.revision!==3||w.climate?.revision!==4||!validCoreStartingArrivalShape256(a,w.schemaVersion,w))return ['Invalid Core starting-arrival provenance'];
 return validateCoreStartingArrivalContents256(w,a);
}
/** Worker substep preflight of actual held records; not a RAW header gate. */
export function validateCoreStartingArrivalContents256(w:World,a:CoreStartingArrival256):string[] {
 const root=registeredCampaign(w),mapId=registeredMapId(w),rows=root.worldPawns?.owners;
 if(a.destroyedPods){
  if(!rows||mapId===undefined)return ['Destroyed starting originals lack their true WorldPawns authority'];
  for(const lost of a.destroyedPods){
   if(lost.id>=w.nextId)return ['Destroyed starting pod receipt exceeds the real namespace'];
   for(const [kind,id] of [['human',lost.humanId],...lost.animalIds.map(id=>['animal',id] as const)] as const){
    const matches=rows.filter(r=>r.actor.id===id);
    if(matches.length!==1||matches[0]!.kind!==kind||matches[0]!.destroyed!==true||matches[0]!.mode!=='dead'||matches[0]!.clockCore!==0||matches[0]!.originMapId!==mapId||matches[0]!.actor.state==='dead'||matches[0]!.actor.health?.death)return ['Destroyed starting receipt lost its actual non-clinical original'];
   }
  }
 }
 if(a.phase==='opened')return [];
 if(duckPhysicalOwnerCount256(w)+a.pods.reduce((n,p)=>n+p.animals.length,0)>MAX_WILDLIFE)return ['Actual initial animal owners exceed physical capacity'];
 const scenario=w.scenario?.id,classic=w.schemaVersion>=436&&isClassicScenario436(scenario)?CLASSIC_STARTS_436[scenario]:undefined,custom=isScenarioSchema655(w.schemaVersion)?customPlan655(w):undefined;
 const errors:string[]=[],ids=new Set<number>(),groups=new Set<number>(),humans=new Map<number,object>();for(const p of a.pods)humans.set(p.pawn.id,p.pawn);for(const p of w.pawns)humans.set(p.id,p);for(const row of w.worldPawns?.owners??[])if(row.kind==='human')humans.set(row.actor.id,row.actor);
 const initialOwners=new Set([...a.pods.map(p=>p.pawn.id),...w.pawns.filter(p=>p.nativeHuman?.startingName496).map(p=>p.id),...a.destroyedPods?.map(p=>p.humanId)??[]]),looseCounts=new Map<number,number>();
 const add=(id:number)=>{if(!int(id,1,w.nextId-1)||ids.has(id))errors.push('Duplicate initial Thing');ids.add(id);};
 for(const pod of a.pods){add(pod.id);add(pod.skyfallerId);add(pod.pawn.id);
  if(pod.pawn.x!==pod.cell.x||pod.pawn.z!==pod.cell.z||pod.pawn.state!=='idle'||pod.pawn.jobId!==null||pod.pawn.path.length||pod.pawn.motion||pod.pawn.orders.active||pod.pawn.orders.queue.length||pod.pawn.haul||pod.pawn.cooking||pod.pawn.need)errors.push('Initial original retained a spawned local action');
  errors.push(...validatePawnRecordShape(pod.pawn as unknown as Record<string,unknown>,w,w.schemaVersion,0),...validatePawnHealthRecord(pod.pawn,{schemaVersion:w.schemaVersion,tick:0,width:w.width,height:w.height}));
  const humanRefs=pod.order.filter(r=>r.kind==='human');if(humanRefs.length!==1||humanRefs[0]!.id!==pod.pawn.id||pod.order[0]?.kind!=='human')errors.push('Initial human order is not original');
  const loose=pod.items.filter(p=>p.owner.type==='starting-pod'),deposits=pod.possessions501??[],depositIds=new Set(deposits.map(p=>p.id));
  const supplies=loose.filter(p=>!depositIds.has(p.id)),mine=custom?capsuleOf(custom,groups,pod.order,supplies,pod.id,w):undefined,groupIndex=custom?mine??-1:supplies.some(p=>p.item==='silver')?0:supplies.some(p=>p.item==='survival-meal')?1:2,group=custom?undefined:classic?.supplies??CORE_STARTING_SUPPLIES_256.filter((_,i)=>i%3===groupIndex);
  if(groups.has(groupIndex))errors.push('Duplicate initial supply group');groups.add(groupIndex);
  if(!group?mine===undefined:supplies.length!==group.length||supplies.some((p,i)=>!validBornSupply(p,pod.id,group[i]![0],group[i]![1],w.nextId,w.schemaVersion)))errors.push('Starting contents do not match the actual ordered recipe');
  for(const [index,row] of deposits.entries()){
   const count=(looseCounts.get(row.pawnId)??0)+1;looseCounts.set(row.pawnId,count);
   const item=loose[supplies.length+index];
   if(!item||item.id!==row.id||row.id<=row.pawnId||count>2||!initialOwners.has(row.pawnId)
    ||!equalData(item,newStartingLoosePile501(row,{type:'starting-pod',podId:pod.id},
     item.apparel&&isApparelItem(item.item)&&nativeApparelMaximum525(item.item)!==undefined&&!Object.hasOwn(item.apparel,'maximum525')
      ?Math.min(w.schemaVersion,NATIVE_APPAREL_DURABILITY_SCHEMA_525-1):w.schemaVersion,
     item.weapon?.quality??item.apparel?.quality)))errors.push('Invalid loose starting possession');
  }
  for(const [index,row]of (pod.receiptsPacked514??[]).entries()){
   const count=(looseCounts.get(row.pawnId)??0)+1;looseCounts.set(row.pawnId,count);
   const pack=pod.packed514?.[index];
   if(!pack||count>2||!initialOwners.has(row.pawnId)||!equalData(pack,newStartingPackedFurniture514(row,pod.id,w.schemaVersion)))errors.push('Invalid packed starting possession');
   if(pack){add(pack.minifiedId514);add(pack.building.id);}
  }
  if(pod.items.length!==loose.length&&(!pod.pawn.nativeHuman?.startingName496
    ||!validStartingGear496(pod.items.filter(p=>p.owner.type!=='starting-pod'),pod.pawn.id,w.schemaVersion,custom?w.gameProfile!.scenario655:isClassicScenario436(scenario)?scenario:'crashlanded')))
    errors.push('Initial original retained an invalid personal item');
  const deposited=deposits.map(p=>({kind:'item',id:p.id}));
  if(pod.receiptsPacked514){
   deposited.push(...pod.receiptsPacked514.map(p=>({kind:'packed',id:p.id})));
   deposited.sort((a,b)=>a.id-b.id);
  }
  // A classic recipe lists every item before its animals; another scenario keeps the order of its parts.
  const born=[...supplies.map(p=>({kind:'item',id:p.id})),...pod.animals.map(p=>({kind:'animal',id:p.id}))];if(custom)born.sort((a,b)=>a.id-b.id);
  const expectedOrder=[{kind:'human',id:pod.pawn.id},...born,...deposited];
  if(pod.order.length!==expectedOrder.length||pod.order.some((r,i)=>r.kind!==expectedOrder[i]!.kind||r.id!==expectedOrder[i]!.id))errors.push('Mixed contained Thing order is not physical');
  for(const pile of pod.items)add(pile.id);
  if(!custom&&pod.animals.length!==(classic?.pets??(groupIndex===1?1:0)))errors.push('Initial pet does not belong to its actual round-robin group');
  for(const animal of pod.animals){add(animal.id);if(animal.x!==pod.cell.x||animal.z!==pod.cell.z||!validCaravanAnimalRecord256(animal,{context:w,tick:0,nextId:w.nextId,version:256,...Number(w.schemaVersion)>=593?{tamenessVersion593:w.schemaVersion}:{}})||!validStartingPetHeader256(animal,256)||!validateStartingPetLinks256(animal,256,id=>humans.get(id)))errors.push('Invalid actual initial pet');}
 }
 return errors;
}
