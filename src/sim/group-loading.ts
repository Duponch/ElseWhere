import {caravanContaminationRefused589,groupProvisionFresh589} from './caravan-contaminated-food-589.ts';
import {groupTouch565} from './group-touch-565.ts';
import {regularGroupFreight258} from './group-freight-contract-258.ts';
import {detachCaravanObjectBill587} from './caravan-objects-587.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {groupHumanHandler257} from './group-human-admission-257.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {caravanPooledMass590,bestAnimalCarrier590,haulerOrder590} from './caravan-mass-590.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {GROUP_FREIGHT_SCHEMA,freightGroup,groupItemMassGrams} from './group-freight.ts';
/** Physical formation/loading and closed collective departure preflight. */
import {GROUP_PROVISIONS_SCHEMA,mixedGroupProvisions} from './group-provisions.ts';
import type { GroupProvisions } from './group-state.ts';
import type { GroupState, GroupSource, GroupLedger } from './group-state.ts';
import type { PlanetState } from './planet-state.ts';
import type { CommercialBuyLine } from './commercial-state.ts';
import type { Cell, MaterialPile, Pawn, World } from './types.ts';
import type { GroupCandidatesCapture, GroupDepartureCapture, GroupFormationAuthority, GroupMassCapture, PreparingGroup, AwayGroup } from './group-capture.ts';
import { captureGroupCandidates, captureGroupDeparture, groupDepartureCurrent, groupDestinationValid } from './group-capture.ts';
import { refreshStock } from './materials.ts';
import { commitInventoryPickup, inventoryPickupCurrent, planInventoryPickup, type InventoryPickupPlan } from './inventory-pickup.ts';
import { findPlanetRoute, planetCostContext, type PlanetSearchBudget } from './planet-navigation.ts';

export const GROUP_MAX_SOURCES=64,GROUP_MAX_MANIFEST=512;
export const emptyGroupLedger=():GroupLedger=>({foodLoaded:0,foodConsumed:0,medicineUsed:0,silverLoaded:0,silverPaid:0,silverEarned:0,
  cargoLoaded:{cloth:0,'muffalo-wool':0},sold:{cloth:0,'muffalo-wool':0},bought:{medicine:0,component:0}});
const loadItem=(item:MaterialPile['item'],mixed:boolean,freight:boolean):boolean=>
  freight&&(item==='wood'||item==='steel')||mixed&&item==='pemmican'||item==='survival-meal'||item==='silver'||item==='cloth'||item==='muffalo-wool';
const fail=(reason:string)=>({kind:'refused' as const,reason});
const contact=(pawn:Pawn,cell:Cell)=>Math.abs(pawn.x-cell.x)+Math.abs(pawn.z-cell.z)<=1;
export type GroupLoadingPreview=
  | {kind:'ready';capture:GroupCandidatesCapture;manifest:GroupSource[];mass:GroupMassCapture;additionalPiles:number}
  | {kind:'refused';reason:string}
  | {kind:'deferred'};

/** Real owners/catalogue only; pure, no IDs/reservations/RNG consumed.
 * Explicit local greedy policy: least current grams thenID, fill that carrier
 * by a batch, then choose again. It is not per-unit load balancing. */
/** Schema 566: lines for a pack animal are spread over the members. */
export const PARALLEL_LOADING_SCHEMA_566=566;
export function previewGroupLoading(world:World,memberIds:readonly number[],lines:readonly CommercialBuyLine[],authority:GroupFormationAuthority,animalIds:readonly number[]=[]):GroupLoadingPreview {
  if(lines.length>(world.schemaVersion>=256?world.piles.length:GROUP_MAX_SOURCES)||new Set(lines.map(l=>l.pileId)).size!==lines.length
    ||lines.some(l=>!Number.isSafeInteger(l.pileId)||l.pileId<1||!Number.isSafeInteger(l.quantity)||l.quantity<1))return fail('lines');
  const result=captureGroupCandidates(world,memberIds,authority,animalIds);if(result.kind!=='ready')return result;
  const capture=result.capture,carriers=capture.mass.carriers.map(c=>({...c})),manifest:GroupSource[]=[],remainingBySource=new Map<number,number>();
  const freight=world.schemaVersion>=GROUP_FREIGHT_SCHEMA&&(!world.group||freightGroup(world.group));
  const access=new Map<string,'reachable'|'unreachable'|'deferred'>();let additionalPiles=0;
  const lineCount=new Map<number,number>();
  for(const line of [...lines].sort((a,b)=>a.pileId-b.pileId)){
    const source=capture.sources.get(line.pileId);
    if(!source||source.owner.type!=='ground'||!(regularGroupFreight258(source,world.schemaVersion)||loadItem(source.item,world.schemaVersion>=GROUP_PROVISIONS_SCHEMA,freight)||world.schemaVersion>=256&&ITEM_DEFINITIONS[source.item].nutrition>0)||caravanContaminationRefused589(source,world.schemaVersion)||source.item==='pemmican'&&!groupProvisionFresh589(source,world.tick,world.schemaVersion))return fail('source');
    const unit=world.schemaVersion>=256?groupCaravanPileMass256(source,freight,world.schemaVersion,world):groupItemMassGrams(source.item,freight,world.schemaVersion),reserved=authority.reservedQuantity(world,source.id);
    if(unit===undefined||!Number.isSafeInteger(reserved)||reserved<0||Number(world.schemaVersion)>=298&&reserved!==0||source.quantity-reserved<line.quantity)return fail('source-reserved');
    remainingBySource.set(source.id,source.quantity);let remaining=line.quantity;
    if(caravanPooledMass590(world.schemaVersion)){
      // Schema 590 (JobDriver_PrepareCaravan_GatherItems.FindCarrier): the
      // whole stack goes to the best pack animal that is not over-encumbered,
      // else to its hauler; no carrier is held to its own capacity.
      const mass=(id:number)=>carriers.find(c=>c.pawnId===id);
      let handler:Pawn|undefined;
      for(const pawn of haulerOrder590(capture.members.filter(p=>world.schemaVersion<257||groupHumanHandler257(p)),mass,id=>lineCount.get(id)??0)){
        if(authority.sourceReason(world,source,pawn))continue;
        const key=`${source.id}:${pawn.id}`;let reach=access.get(key);
        if(reach===undefined){reach=authority.sourceAccess(world,pawn,source);access.set(key,reach);}
        if(reach==='deferred')return {kind:'deferred'};if(reach==='reachable'){handler=pawn;break;}
      }
      if(!handler)return fail('source-or-carrier-capacity');
      const packAnimals=carriers.filter(c=>{const a=capture.animals?.find(a=>a.id===c.pawnId);return !!a&&a.state!=='downed'&&!a.burning;});
      const selected=bestAnimalCarrier590(packAnimals)??mass(handler.id)!;
      manifest.push({pileId:source.id,item:source.item,quantity:remaining,carrierId:handler.id,...selected.pawnId!==handler.id?{animalCarrierId:selected.pawnId}:{}});
      lineCount.set(handler.id,(lineCount.get(handler.id)??0)+1);
      if(remaining<source.quantity)additionalPiles++;
      remainingBySource.set(source.id,source.quantity-remaining);selected.grams+=remaining*unit;remaining=0;
      if(!Number.isSafeInteger(selected.grams))return fail('pile-or-id-cap');
    }
    while(remaining){
      const ranked=[...carriers].filter(c=>c.capacityGrams-c.grams>=unit&&(world.schemaVersion<257||!capture.members.some(p=>p.id===c.pawnId)||capture.members.some(p=>p.id===c.pawnId&&groupHumanHandler257(p)))).sort((a,b)=>Number(capture.members.some(p=>p.id===a.pawnId))-Number(capture.members.some(p=>p.id===b.pawnId))||a.grams-b.grams||a.pawnId-b.pawnId);
      let selected:typeof carriers[number]|undefined,handler:Pawn|undefined;
      search:for(const carrier of ranked){
        const handlerRoom=(p:Pawn)=>(world.schemaVersion<257||groupHumanHandler257(p))&&carriers.find(c=>c.pawnId===p.id)!.capacityGrams-carriers.find(c=>c.pawnId===p.id)!.grams>=unit;
        const own=capture.members.find(p=>p.id===carrier.pawnId);
        // Schema 566 (LordToil_PrepareCaravan_GatherItems): any colonist loads a
        // pack animal; the least busy member that reaches the source takes it.
        const pawns=own?[own]:world.schemaVersion>=PARALLEL_LOADING_SCHEMA_566?capture.members.filter(handlerRoom).sort((a,b)=>(lineCount.get(a.id)??0)-(lineCount.get(b.id)??0)):[capture.members.find(handlerRoom)];
        for(const pawn of pawns){if(!pawn)continue;
          if(authority.sourceReason(world,source,pawn))continue;
          const key=`${source.id}:${pawn.id}`;let reach=access.get(key);
          if(reach===undefined){reach=authority.sourceAccess(world,pawn,source);access.set(key,reach);}
          if(reach==='deferred')return {kind:'deferred'};if(reach==='reachable'){selected=carrier;handler=pawn;break search;}
        }
      }
      if(!selected)return fail('source-or-carrier-capacity');
      const human=carriers.find(c=>c.pawnId===handler!.id)!;const animal=selected.pawnId!==handler!.id;
      const quantity=Math.min(remaining,Math.floor((selected.capacityGrams-selected.grams)/unit),animal?Math.floor((human.capacityGrams-human.grams)/unit):Number.MAX_SAFE_INTEGER);if(quantity<1)return fail('handler-capacity');
      if(world.schemaVersion<256&&manifest.length>=GROUP_MAX_MANIFEST)return fail('manifest-cap');
      manifest.push({pileId:source.id,item:source.item,quantity,carrierId:handler!.id,...animal?{animalCarrierId:selected.pawnId}:{}});
      lineCount.set(handler!.id,(lineCount.get(handler!.id)??0)+1);
      const left=remainingBySource.get(source.id)!;if(quantity<left)additionalPiles++;
      remainingBySource.set(source.id,left-quantity);selected.grams+=quantity*unit;remaining-=quantity;
    }
  }
  const mass:GroupMassCapture=Object.freeze({grams:carriers.reduce((n,c)=>n+c.grams,0),capacityGrams:capture.mass.capacityGrams,...capture.mass.ridingFactor!==undefined?{ridingFactor:capture.mass.ridingFactor}:{},
    carriers:Object.freeze(carriers.map(c=>Object.freeze(c)))});
  if(!Number.isSafeInteger(mass.grams)||world.piles.length+additionalPiles>32768||!Number.isSafeInteger(world.nextId+additionalPiles))return fail('pile-or-id-cap');
  const reason=authority.namespaceReason(world,{additionalPiles,members:capture.members,items:capture.items});if(reason)return fail(reason);
  return {kind:'ready',capture,manifest,mass,additionalPiles};
}

/** Reservations include only future lines; multiple rows from one pile add. */
export function groupReservedSources(group:PreparingGroup):ReadonlyMap<number,number> {
  const result=new Map<number,number>();
  if(group.phase==='loading'||group.phase==='gathering')for(let i=group.cursor;i<group.manifest.length;i++){
    const line=group.manifest[i]!;result.set(line.pileId,(result.get(line.pileId)??0)+line.quantity);
  }
  return result;
}
export function groupCarrierTask(group:PreparingGroup,pawnId:number):'rendezvous'|'pickup'|'exit'|'wait' {
  if(!group.memberIds.includes(pawnId))return 'wait';
  if(group.phase==='gathering')return 'rendezvous';if(group.phase==='leaving')return 'exit';
  return group.manifest[group.cursor]?.carrierId===pawnId?'pickup':'wait';
}
/** Physical target only; root on-map driver uses common reservations/navigation
 * and preserves its engaged movement. No movement/departure is simulated here. */
export function groupCarrierTarget(world:World,group:PreparingGroup,pawnId:number):Cell|undefined {
  const task=groupCarrierTask(group,pawnId);
  if(task==='rendezvous'){const meeting=group.meeting.find(m=>m.pawnId===pawnId);return meeting?{...meeting.cell}:undefined;}
  if(task==='exit'){const exit=group.exits.find(e=>e.pawnId===pawnId)?.cell;return exit?{...exit}:undefined;}
  if(task==='pickup'){const line=group.manifest[group.cursor]!,source=world.piles.find(p=>p.id===line.pileId);
    return source?.owner.type==='ground'?{x:source.owner.x,z:source.owner.z}:undefined;}
  return undefined;
}

export interface GroupPickupPlan {
  group:PreparingGroup;
  expectedGroup:string;
  cursor:number;
  transfer:InventoryPickupPlan;
  nextLedger:GroupLedger;
  nextProvisions?:GroupProvisions;
  nextFreight?:GroupState['freight'];
  tick:number;
  carrier:Pawn;
  expectedCarrier:string;
  possessions:readonly MaterialPile[];
  possessionSignatures:readonly string[];
}
/** Actual contact plus exhaustive current carry mass, not preview mass. */
export function prepareGroupPickup(world:World,group:PreparingGroup,authority:GroupFormationAuthority):
  |{kind:'ready';plan:GroupPickupPlan}|{kind:'refused';reason:string} {
  if(group.phase!=='loading')return fail('phase');
  const line=group.manifest[group.cursor];if(!line)return fail('cursor');
  const result=captureGroupCandidates(world,group.memberIds,authority,group.animalPreparation?.lines.map(l=>l.animalId));if(result.kind!=='ready')return result;
  const capture=result.capture,pawn=capture.members.find(p=>p.id===line.carrierId),source=capture.sources.get(line.pileId);
  if(!pawn||!source||source.owner.type!=='ground'||source.item!==line.item||caravanContaminationRefused589(source,world.schemaVersion)||line.item==='pemmican'&&(!mixedGroupProvisions(group)||!groupProvisionFresh589(source,world.tick,world.schemaVersion))||!groupTouch565(world,pawn,source.owner)
    ||pawn.motion&&pawn.motion.end>world.tick||pawn.moveCooldown>0)return fail('physical-contact');
  const policy=authority.sourceReason(world,source,pawn);if(policy)return fail(policy);
  const reserved=authority.reservedQuantity(world,source.id,group.id),future=groupReservedSources(group).get(source.id)??0;
  if(!Number.isSafeInteger(reserved)||reserved<0||Number(world.schemaVersion)>=298&&reserved!==0||future<line.quantity||source.quantity-reserved<future)return fail('reservation');
  const unit=world.schemaVersion>=256?groupCaravanPileMass256(source,freightGroup(group),world.schemaVersion,world):groupItemMassGrams(source.item,freightGroup(group),world.schemaVersion),carrier=capture.mass.carriers.find(c=>c.pawnId===pawn.id)!;
  // Schema 590: the caravan's mass is pooled; the planned carrier may end above its own capacity.
  if(unit===undefined||!caravanPooledMass590(world.schemaVersion)&&carrier.grams+line.quantity*unit>carrier.capacityGrams)return fail('mass');
  const transfer=planInventoryPickup(world,source,pawn.id,line.quantity);if(!transfer)return fail('transfer');
  const namespace=authority.namespaceReason(world,{additionalPiles:Number(transfer.split),members:capture.members,items:capture.items});if(namespace)return fail(namespace);
  const nextLedger:GroupLedger={...group.ledger,cargoLoaded:{...group.ledger.cargoLoaded},sold:{...group.ledger.sold},bought:{...group.ledger.bought}};
  const nextProvisions=group.provisions?{...group.provisions}:undefined;
  const nextFreight=group.freight?{...group.freight}:undefined;
  if(line.item==='pemmican'){if(!nextProvisions)return fail('future-provision');nextProvisions.pemmicanLoadedUnits+=line.quantity;}
  else if(line.item==='survival-meal')nextLedger.foodLoaded+=line.quantity;
  else if(line.item==='silver')nextLedger.silverLoaded+=line.quantity;
  else if(line.item==='wood'||line.item==='steel'){
    if(world.schemaVersion<GROUP_FREIGHT_SCHEMA||!freightGroup(group)||!nextFreight)return fail('freight-contract');
    nextFreight[line.item==='wood'?'woodLoaded':'steelLoaded']+=line.quantity;
  }else if(line.item==='cloth'||line.item==='muffalo-wool')nextLedger.cargoLoaded[line.item]+=line.quantity;
  if(![nextFreight?.woodLoaded??0,nextFreight?.steelLoaded??0,nextProvisions?.pemmicanLoadedUnits??0,nextLedger.foodLoaded,nextLedger.silverLoaded,nextLedger.cargoLoaded.cloth,nextLedger.cargoLoaded['muffalo-wool']].every(Number.isSafeInteger))return fail('ledger');
  const possessions=capture.items.filter(p=>'pawnId' in p.owner&&p.owner.pawnId===pawn.id);
  return {kind:'ready',plan:{group,expectedGroup:JSON.stringify(group),cursor:group.cursor,transfer,nextLedger,...nextProvisions?{nextProvisions}:{},...nextFreight?{nextFreight}:{},tick:world.tick,
    carrier:pawn,expectedCarrier:JSON.stringify(pawn),possessions,possessionSignatures:possessions.map(p=>JSON.stringify(p))}};
}
/** Caller proves plan.group is still active; all preflight before first write.
 * No await; return false changes nothing. Stock refresh remains existing logic. */
export function commitGroupPickup(world:World,activeGroup:GroupState,plan:GroupPickupPlan):boolean {
  if(activeGroup!==plan.group||world.tick!==plan.tick||JSON.stringify(activeGroup)!==plan.expectedGroup
    ||!world.pawns.includes(plan.carrier)||JSON.stringify(plan.carrier)!==plan.expectedCarrier||!inventoryPickupCurrent(world,plan.transfer))return false;
  const actual=world.piles.filter(p=>'pawnId' in p.owner&&p.owner.pawnId===plan.carrier.id);
  if(actual.length!==plan.possessions.length||!plan.possessions.every((p,i)=>actual.includes(p)&&JSON.stringify(p)===plan.possessionSignatures[i]))return false;
  if(Number(world.schemaVersion)>=298){
    // Descriptor changes need not change JSON signatures. Reject before the
    // inventory transfer if the permission deletion could no longer commit.
    const carried=plan.transfer.carried;
    for(const holder of [carried,carried.apparel,carried.weapon])if(holder)for(const key of ['forbidden','eggForbidden']){
      const descriptor=Object.getOwnPropertyDescriptor(holder,key);if(descriptor&&!descriptor.configurable)return false;
    }
  }
  if(!commitInventoryPickup(world,plan.transfer))return false;
  // Only the actual transferred object becomes available. A split's original
  // remainder and an unconsumed/stale plan retain their permission.
  if(Number(world.schemaVersion)>=298)setMaterialForbidden256(plan.transfer.carried,false);
  // Schema 587: a workpiece taken by the caravan leaves its bill.
  detachCaravanObjectBill587(plan.transfer.carried,world.schemaVersion);
  plan.group.manifest[plan.cursor]!.carriedPileId=plan.transfer.carried.id;
  plan.group.ledger=plan.nextLedger;if(plan.nextProvisions)plan.group.provisions=plan.nextProvisions;
  if(plan.nextFreight)plan.group.freight=plan.nextFreight;plan.group.cursor++;refreshStock(world);
  // Gathering/loading/leaving transition is root-owned after real roster contacts.
  return true;
}

export interface GroupDeparturePlan {
  group:PreparingGroup;
  expectedGroup:string;
  capture:GroupDepartureCapture;
  /** Original members/items, not cloned humans or inventory projections. */
  next:AwayGroup;
}
export interface DepartureAuthority extends GroupFormationAuthority {
  /** Supplied by root scheduler, not inferred from sparse health/Pawn fields. */
  personalPassTick(world:World,members:readonly Pawn[]):number;
  /** Validates prospective ownership/route/caps WITHOUT constructing fakeWorld. */
  departureReason(world:World,plan:GroupDeparturePlan):string|undefined;
  /** Synchronous all-or-none removal/install, original refs and version guard.
   * Root revalidates complete namespaces and updates actual World fields here. */
  adoptDeparture(world:World,plan:GroupDeparturePlan):boolean;
}
export function prepareGroupDeparture(world:World,planet:PlanetState,group:PreparingGroup,authority:DepartureAuthority,budget:PlanetSearchBudget):
  |{kind:'ready';plan:GroupDeparturePlan}|{kind:'deferred'}|{kind:'refused';reason:string} {
  if(!groupDestinationValid(planet,group.destination))return fail('destination');
  const result=captureGroupDeparture(world,group,authority);if(result.kind!=='ready')return result;
  const capture=result.capture;
  if(authority.personalPassTick(world,capture.members)!==world.tick)return fail('personal-pass');
  const route=findPlanetRoute(planet,group.originTile??planet.homeTile,group.destination,planetCostContext(world,capture.mass),budget);
  if(route.kind==='deferred')return {kind:'deferred'};if(route.kind!=='found')return fail('unreachable');
  const next:AwayGroup={...group.admission?{admission:group.admission}:{},...group.originTile!==undefined?{originTile:group.originTile}:{},id:group.id,startedAt:group.startedAt,destination:group.destination,ledger:group.ledger,...group.provisions?{provisions:{...group.provisions}}:{},...group.freight?{freight:{...group.freight}}:{},phase:'travelling',
    members:[...capture.members],...capture.animals?.length?{animalOwners:{revision:1 as const,members:[...capture.animals],origins:[],order:[...capture.members,...capture.animals].map(p=>p.id)}}:{},items:[...capture.items],...capture.packed?.length?{packed:[...capture.packed]}:{},departedAt:world.tick,lastPersonalTick:world.tick,baseline:capture.baseline,
    entry:{...capture.exitCells[0]!.cell},tile:group.originTile??planet.homeTile,route:route.tiles,segment:null,paused:false,stop:null};
  const plan:GroupDeparturePlan={group,expectedGroup:JSON.stringify(group),capture,next};
  const reason=authority.departureReason(world,plan);return reason?fail(reason):{kind:'ready',plan};
}
/** Prefer this closed synchronous operation: no exposed draft reused after await.
 * Root adoptDeparture still performs exact ref/owner/quantity/version preflight. */
export function departGroup(world:World,planet:PlanetState,group:PreparingGroup,authority:DepartureAuthority,budget:PlanetSearchBudget):
  |{kind:'departed'}|{kind:'deferred'}|{kind:'refused';reason:string} {
  const prepared=prepareGroupDeparture(world,planet,group,authority,budget);if(prepared.kind!=='ready')return prepared;
  if(JSON.stringify(group)!==prepared.plan.expectedGroup||!groupDepartureCurrent(world,prepared.plan.capture))return fail('departure-changed');
  return authority.adoptDeparture(world,prepared.plan)?{kind:'departed'}:fail('departure-changed');
}

// Cancel releases only future manifest reservations. Already carried IDs remain
// map possessions and unload physically. No receipt refunds or synthetic stock.
