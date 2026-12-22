import { processUnloadCarrier658 } from './unload-everything-658.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {expandHomeAroundFrame578} from './auto-home-578.ts';
import {commitPodFreight410,passengerLoads658} from './transport-freight-410.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {markFrameGeometryChanged379} from './frame-geometry-379.ts';
import {pileById,splicePileEntries,appendPileEntries} from './pile-identity-directory.ts';
import {processEggBoxExtraction374} from './egg-box-374.ts';
import {processConstructionBatch379} from './construction-batch-379.ts';
import {planNextHaulOpportunity379,processHaulOpportunity379} from './haul-opportunity-379.ts';
import {assignPileOwner} from './pile-index.ts';
import {validAiCorePile298} from './victory-content-save-298.ts';
import {finishBarrelFill265} from './fermentation-runtime-265.ts';
import {FERMENTING_SERVICE_TICKS_265} from './fermentation-state-265.ts';
import {eggAllowedForPlayer256} from './animal-egg-permission-v256.ts';
import { processFurnitureHaul } from './furniture-hauling.ts';
import { constructionSiteFree } from './construction-rules.ts';
import { copyPileCondition } from './pile-condition.ts';
import {turretReserveQ406,turretRefillQ406} from './autocannon-406.ts';
import { refuelable, fuelFillPerItem, fuelLimit, REFUEL_WORK_TICKS } from './fuel.ts';
import { reloadableTurret,turretReloadPawnReason,TURRET_RELOAD_WORK_TICKS } from './mini-turret-reload.ts';
import { destinationCapacity, destinationCell, destinationValid } from './work-planner.ts';
import {nextStorageHaulStop431} from './storage-haul-431.ts';
import { releaseWork } from './work-release.ts';
import { footprintCells } from './definitions.ts';
import { adjacent, workNeighbours } from './pathfinding.ts';
import { woodWallTouch301 } from './wall-frame-kind-301.ts';
import { depositMaterialPart,transferPile,reservedSource } from './materials.ts';
import {carryStackLimit379} from './carry-quantity-379.ts';
import {planConstructionPlantRetirement,commitConstructionPlantRetirement} from './plant-retirement.ts';
import { haulingWork } from './work-types.ts';
import { backgroundWorkRefusal } from './colonist-backgrounds.ts';
import type { Cell, Job, Pawn, World } from './types.ts';
const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.z === b.z;
const nearby = (a: Cell, b: Cell) => sameCell(a, b) || adjacent(a, b);

export function processHaul(world: World, pawn: Pawn, move: (target: Cell, allowTarget: boolean) => void, wake: () => void): void {
  const task = pawn.haul!;
  if(backgroundWorkRefusal(pawn,haulingWork(task.destination))&&!passengerLoads658(world,pawn,task.destination)){releaseWork(world,pawn);return;}
  if(task.constructionBatch379){processConstructionBatch379(world,pawn,move,wake);return;}
  if(task.haulOpportunity379){processHaulOpportunity379(world,pawn,move);return;}
  if(task.destination.type==='turret'&&turretReloadPawnReason(pawn)){releaseWork(world,pawn);return;}
  if(task.whole){processFurnitureHaul(world,pawn,move,wake);return;}
  // Schema 658: UnloadCarriers takes the thing out before the ordinary pickup.
  if(task.unload658!==undefined&&task.phase==='pickup'){processUnloadCarrier658(world,pawn,task,move);return;}
  if (!destinationValid(world, pawn)) { releaseWork(world, pawn); return; }
  if (task.phase === 'pickup') {
    // Schema 374: EmptyEggBox extracts the held eggs before the ordinary pickup.
    if(task.eggBox374!==undefined){processEggBoxExtraction374(world,pawn,task,move);return;}
    const source = pileById(world,task.sourcePileId);
    if (!source || !eggAllowedForPlayer256(source)||source.owner.type !== 'ground' || Number(world.schemaVersion)<379&&source.quantity < task.quantity) { releaseWork(world, pawn); return; }
    if (!nearby(pawn, source.owner)) { move(source.owner, true); return; }
    if(Number(world.schemaVersion)>=379){markPileContentWrite379(task).quantity=Math.min(task.quantity,carryStackLimit379(world,pawn,source.item),Math.max(0,source.quantity-reservedSource(world,source.id,pawn.id)));if(task.quantity<1){releaseWork(world,pawn);return;}}
    const aiCore298=source.kind==='ai-core'||source.item==='ai-core';
    const singleWeapon=source.kind==='weapon'&&source.item!=='elephant-tusk';
    if(aiCore298&&(!validAiCorePile298(source,world.schemaVersion)||task.quantity!==1)){releaseWork(world,pawn);return;}
    if (!aiCore298&&source.kind!=='book'&&source.kind!=='plant'&&source.kind!=='corpse'&&source.kind!=='mech-corpse'&&source.kind!=='unfinished'&&!singleWeapon&&source.kind!=='apparel'&&(!Number.isSafeInteger(world.nextId + 1) || (source.quantity > task.quantity && world.piles.length >= 32768))) { releaseWork(world, pawn); return; }
    task.pickupCell={x:source.owner.x,z:source.owner.z};
    if(aiCore298||source.kind==='book'||source.kind==='plant'||source.kind==='corpse'||source.kind==='mech-corpse'||source.kind==='unfinished'||singleWeapon||source.kind==='apparel'||source.item==='elephant-tusk'&&source.quantity===task.quantity){
      assignPileOwner(source,{type:'pawn',pawnId:pawn.id});task.carryPileId=source.id;task.phase='deliver';pawn.path=[];pawn.planCooldown=0;pawn.state='working';incrementRecord652(world,pawn,'ThingsHauled');return;
    }
    markPileContentWrite379(source).quantity -= task.quantity;
    if (!source.quantity) splicePileEntries(world.piles,world.piles.indexOf(source), 1);
    const carryId = world.nextId++;
    appendPileEntries(world.piles,{ id: carryId, kind: source.kind, item: source.item, quantity: task.quantity, owner: { type: 'pawn', pawnId: pawn.id }, ...copyPileCondition(source),
      ...source.item==='elephant-tusk'&&source.weapon?{weapon:{...source.weapon}}:{} });
    incrementRecord652(world,pawn,'ThingsHauled');
    task.carryPileId = carryId; task.phase = 'deliver'; pawn.path = []; pawn.planCooldown = 0; pawn.state = 'working'; planNextHaulOpportunity379(world,pawn); return;
  }
  const target = destinationCell(world, task.destination);
  const carry = pileById(world,task.carryPileId);
  if (!target || !carry) { releaseWork(world, pawn); return; }
  if((carry.kind==='ai-core'||carry.item==='ai-core')&&(!validAiCorePile298(carry,world.schemaVersion)||task.quantity!==1)){releaseWork(world,pawn);return;}
  // A wood wall Frame (schema 301+) is touched from its eight neighbours, the
  // same goals the route to it uses: arriving diagonally is arriving.
  const touch = task.destination.type === 'job' && woodWallTouch301(world, target as Job);
  const atTarget = task.destination.type === 'job' ? footprintCells(target as Job).some(cell => touch ? workNeighbours(cell, undefined, true).some(next => sameCell(next, pawn)) : adjacent(pawn, cell)) && !footprintCells(target as Job).some(cell => sameCell(pawn, cell)) : task.destination.type==='fuel'?footprintCells(target as Job).some(cell=>nearby(pawn,cell)):nearby(pawn, target);
  if (!atTarget) { move(target, task.destination.type !== 'job'); return; }
  if(task.partialStorage431&&task.destination.type==='stockpile'){
    const available=destinationCapacity(world,task.destination,carry.kind,pawn.id,carry);
    if(available<carry.quantity){
      if(available>0&&!depositMaterialPart(world,carry,target,available,pawn.id)){releaseWork(world,pawn);return;}
      task.quantity=carry.quantity;
      const next=nextStorageHaulStop431(world,pawn,carry,task.destination.stockpileId);
      if(!next){releaseWork(world,pawn);return;}
      task.destination=next;if(next.type!=='stockpile')delete task.partialStorage431;
      pawn.path=[];pawn.state='moving';pawn.planCooldown=0;return;
    }
  }
  if(task.destination.type==='job'&&!constructionSiteFree(world,target as Job,pawn.id)){releaseWork(world,pawn);return;}
  if(task.destination.type==='job'&&(target as Job).kind!=='fix-breakdown'&&(target as Job).kind!=='lay-floor'){
    // transferPile to this live job cannot fail after these exact source/owner
    // checks. Retire before payment so the target signature stays unchanged.
    if(!world.piles.includes(carry)||carry.owner.type!=='pawn'||carry.owner.pawnId!==pawn.id)return;
    const retirement=planConstructionPlantRetirement(world,target as Job,(target as Job).id,'frame');
    if(!retirement||retirement.actors.has(pawn.id)||!commitConstructionPlantRetirement(world,retirement)){pawn.path=[];pawn.state='working';return;}
  }
  if(task.destination.type==='transport-pod410'){
    if(!commitPodFreight410(world,pawn,task.destination,carry)){releaseWork(world,pawn);return;}
  }else if(task.destination.type==='fermenting-barrel'){
    if((pawn.motion?.end??0)>world.tick||pawn.moveCooldown>0)return;
    pawn.state='working';pawn.path=[];task.serviceProgress=(task.serviceProgress??0)+1;
    if(task.serviceProgress<FERMENTING_SERVICE_TICKS_265)return;
    if(!finishBarrelFill265(world,pawn,carry)){releaseWork(world,pawn);return;}
  } else if (task.destination.type==='turret') {
    pawn.state='working';pawn.path=[];task.serviceProgress=(task.serviceProgress??0)+1;
    if(task.serviceProgress<TURRET_RELOAD_WORK_TICKS)return;
    const turret=reloadableTurret(world,task.destination.structureId)!;
    turret.turret!.ammoQ=Math.min(turretReserveQ406(turret.kind),turret.turret!.ammoQ+carry.quantity*turretRefillQ406(turret.kind));
    splicePileEntries(world.piles,world.piles.indexOf(carry),1);
  } else if (task.destination.type==='fuel') {
    pawn.state='working';pawn.path=[];task.serviceProgress=(task.serviceProgress??0)+1;
    if(task.serviceProgress<REFUEL_WORK_TICKS)return;
    const fire=refuelable(world,task.destination.structureId)!;
    fire.fuel!.ticks=Math.min(fuelLimit(fire.kind),fire.fuel!.ticks+carry.quantity*fuelFillPerItem(fire.kind));
    splicePileEntries(world.piles,world.piles.indexOf(carry),1);
  } else if(!transferPile(world,carry,task.destination.type === 'job' ? { type:'job',jobId:task.destination.jobId } : {type:'ground',x:target.x,z:target.z})) {releaseWork(world,pawn);return;}
  if(task.destination.type==='job'&&(target as Job).kind!=='fix-breakdown'){const job=target as Job,first=job.construction!=='frame';job.construction='frame';markFrameGeometryChanged379(world);
    // Schema 578: the blueprint becomes a frame, a player Building (AutoHomeAreaMaker).
    if(first&&job.kind!=='install')expandHomeAroundFrame578(world,job);}
  pawn.haul = null; if(pawn.orders.active==='haul')pawn.orders.active=null;
  pawn.path = []; pawn.state = 'idle'; pawn.planCooldown = 0; wake();
}
