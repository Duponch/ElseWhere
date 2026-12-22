/** Schema 633: the float-menu options of the gestures on another person
 * (FloatMenuOptionProvider_CarryPawn, _CarryingPawn and _DressOtherPawn).
 * Menu query only: nothing here runs during a tick. */
import {carriedToBedReason633,carryPath633,carryReason633,CARRY_SCHEMA_633} from './carry-633.ts';
import {heldPatient633} from './carry-state-633.ts';
import {carriedToCasketReason643} from './carried-casket-643.ts';
import {carriedToPodReason643} from './carried-pod-643.ts';
import {isPlayerCasket271} from './cryptosleep-state-271.ts';
import {dressPath633,dressReason633,dressTargetRefusal633} from './dress-633.ts';
import {apparelLabel,hasApparelParts} from './apparel-rules.ts';
import {isColonist} from './affiliation.ts';
import {isBedKind} from './bed-kinds.ts';
import {footprintCells} from './definitions.ts';
import {groundPilesAt} from './ground-placement.ts';
import {dressGoodwillWarning633} from './strip-351.ts';
import {blockedCells,reachableCells,type Reachability} from './pathfinding.ts';
import {visitorHostile384} from './visitor-hostility-384.ts';
import {mortarManReason649} from './mortar-man-649.ts';
import {pickUpOptions657} from './personal-stock-657.ts';
import {orderTrade} from './trade-contact.ts';
import {dismissibleTrader657,visitorMayTrade,visitorMerchantLabel} from './visitors.ts';
import type {OrderOption} from './player-orders.ts';
import type {Cell,Pawn,World} from './types.ts';

export function queryGestureOptions633(world:World,pawn:Pawn,cell:Cell,queue:boolean):OrderOption[] {
  if(Number(world.schemaVersion)<CARRY_SCHEMA_633||!isColonist(pawn)||pawn.prisoner)return [];
  const options:OrderOption[]=[];
  let reachable:Reachability|undefined;
  const reach=()=>reachable??=reachableCells(world,pawn,blockedCells(world),new Set());
  const direct=(reason:string|undefined)=>queue?'Ce geste est un ordre direct, sans mise en file.':reason;
  const add=(gesture:NonNullable<OrderOption['gesture633']>,label:string,reason:string|undefined,extra:Partial<OrderOption>={})=>{
    const refusal=direct(reason);
    options.push({jobId:0,gesture633:gesture,label,enabled:!refusal,...refusal?{reason:refusal}:{},...extra});
  };
  const held=heldPatient633(world,pawn);
  if(held){
    if(pawn.x===cell.x&&pawn.z===cell.z)add({type:'order-drop-carried633',pawnId:pawn.id},`Poser ${held.name}`,undefined);
    const bed=world.structures.find(s=>isBedKind(s.kind)&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z));
    if(bed){
      const plan=carriedToBedReason633(world,pawn,bed,reach()),capture=!!bed.prisoner&&!held.prisoner;
      add({type:'order-carried-to-bed633',pawnId:pawn.id,bedId:bed.id},capture?`Capturer ${held.name} (lit de prison)`:`Placer ${held.name} dans ce lit`,
        typeof plan==='string'?plan:undefined,capture&&held.visitor&&!visitorHostile384(world,held)?{warnings:['La capture rendra sa faction hostile.']}:{});
    }
    // Schema 643: CarryToCasket, from the arms into a cryptosleep casket.
    const casket=Number(world.schemaVersion)>=643?world.structures.find(s=>isPlayerCasket271(s)&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z)):undefined;
    if(casket){
      const plan=carriedToCasketReason643(world,pawn,casket.id);
      add({type:'order-carried-to-casket643',pawnId:pawn.id,casketId:casket.id},`Placer ${held.name} dans le caisson de cryptosommeil`,typeof plan==='string'?plan:undefined);
    }
    // Schema 643: CarryToTransporter, from the arms into a transport pod.
    const pod=Number(world.schemaVersion)>=643?world.structures.find(s=>s.kind==='transport-pod'&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z)):undefined;
    if(pod){
      const plan=carriedToPodReason643(world,pawn,pod,reach());
      add({type:'order-carried-to-pod643',pawnId:pawn.id,podId:pod.id},`Charger ${held.name} dans la capsule de transport`,typeof plan==='string'?plan:undefined);
    }
  }else if(pawn.draft){
    for(const patient of world.pawns)if(patient!==pawn&&patient.x===cell.x&&patient.z===cell.z&&patient.state==='downed'){
      add({type:'order-carry633',pawnId:pawn.id,patientId:patient.id},`Porter ${patient.name}`,
        carryReason633(world,pawn,patient)??(carryPath633(world,pawn,patient,reach())?undefined:'Aucun trajet praticable.'));
    }
  }
  // Core FloatMenuOptionProvider_Trade: trade with the person, or send its
  // trader caravan away.
  if(!held&&Number(world.schemaVersion)>=657)for(const trader of world.pawns)if(trader.x===cell.x&&trader.z===cell.z&&visitorMayTrade(world,trader)){
    for(const dismiss of dismissibleTrader657(world,trader)?[false,true]:[false]){
      const result=orderTrade(world,pawn.id,trader.id,true,dismiss);
      // Unlike the other gestures, this ordered job may wait in the queue.
      options.push({jobId:0,gesture633:{type:'order-trade',pawnId:pawn.id,traderId:trader.id,...dismiss?{dismiss657:true as const}:{}},label:dismiss?'Congédier la caravane commerciale':`Commercer avec ${visitorMerchantLabel(world,trader)}`,enabled:result.ok,...result.ok?{}:{reason:result.reason}});
    }
  }
  // Schema 649: CompMannable.CompFloatMenuOptions, "Servir" on a player mortar.
  const mortar=Number(world.schemaVersion)>=649?world.structures.find(s=>s.kind==='mortar'&&!!s.mortar404&&footprintCells(s).some(c=>c.x===cell.x&&c.z===cell.z)):undefined;
  if(mortar){const reason=mortarManReason649(world,pawn,mortar);if(reason!==null)add({type:'mortar-man',pawnId:pawn.id,structureId:mortar.id},'Servir le mortier',reason);}
  // Core DressOtherPawn: one "force wear" entry per garment of the cell; the
  // targeter then picks among the people ForForceWear accepts.
  for(const pile of groundPilesAt(world,cell))if(pile.kind==='apparel'&&pile.apparel){
    for(const target of world.pawns){
      if(dressTargetRefusal633(world,pawn,target)||!hasApparelParts(target,pile))continue;
      const warning=dressGoodwillWarning633(world,{pawn:target,dead:false,cell:{x:target.x,z:target.z}});
      add({type:'order-dress633',pawnId:pawn.id,patientId:target.id,itemId:pile.id},`Faire porter ${apparelLabel(pile)} à ${target.name}`,
        dressReason633(world,pawn,target,pile)??(dressPath633(world,pawn,target,pile,reach())?undefined:'Aucun trajet praticable.'),
        warning?{warnings:[warning]}:{});
    }
  }
  // Core PickUpItem: the piles of the cell that may go into the inventory.
  if(!held)for(const pile of groundPilesAt(world,cell))for(const option of pickUpOptions657(world,pawn,pile,reach))
    add(option.command??{type:'order-pick-up657',pawnId:pawn.id,pileId:pile.id,count:pile.quantity},option.label,option.reason,option.upTo?{pickUpTo657:option.upTo}:{});
  return options;
}
