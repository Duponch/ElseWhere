import { combatTarget } from '../sim/combat-target';
import { firePosition } from '../sim/fire-rules';
import { isCookingOrder, orderedTarget378, queuedOrderCount378, type OrderedCommand378 } from '../sim/order-types';
import { pileById } from '../sim/pile-identity-directory';
import { haulOrderCell } from '../sim/player-hauling';
import type { Cell, Pawn, World } from '../sim/types';
import { knownPosition256 } from '../ui/exploration-readers-256';

function thingCell(world: World, id: number): Cell | undefined {
  const owner = pileById(world, id)?.owner ?? world.packed.find(pack => pack.building.id === id)?.owner;
  return owner?.type === 'ground' ? owner : undefined;
}

function orderCell(world: World, command: OrderedCommand378): Cell | undefined {
  switch (command.type) {
    case 'draft-move': return command.target;
    case 'clean-room': return command;
    case 'order-work-660': {
      const {target} = command;
      if (target.kind === 'cell') return target;
      if (target.kind === 'filth') return world.filth?.items.find(item => item.id === target.id);
      break;
    }
    case 'shoot': return combatTarget(world, command.targetId);
    case 'melee': return command.structure
      ? world.structures.find(structure => structure.id === command.targetId)
      : combatTarget(world, command.targetId);
    case 'order-extinguish': {
      const fire = world.fires?.items.find(item => item.id === command.fireId);
      return fire && firePosition(world, fire);
    }
    case 'order-carry-ship-casket':
      if (command.patient.kind === 'mechanical') return thingCell(world, command.patient.id);
      return command.patient.kind === 'human'
        ? world.pawns.find(pawn => pawn.id === command.patient.id)
        : world.wildlife?.animals.find(animal => animal.id === command.patient.id);
    case 'order-haul':
      if (command.target.type === 'furniture') return thingCell(world, command.target.structureId);
      break;
  }
  const target = orderedTarget378(command);
  switch (target?.kind) {
    case 'job': return world.jobs.find(job => job.id === target.id);
    case 'pawn': {
      const pawn = world.pawns.find(person => person.id === target.id);
      return pawn?.body?.pileId === undefined ? pawn : thingCell(world, pawn.body.pileId);
    }
    case 'animal': return world.wildlife?.animals.find(animal => animal.id === target.id);
    case 'structure': return world.structures.find(structure => structure.id === target.id);
    case 'pile': return thingCell(world, target.id);
  }
}

/** Primary targets in the order they will run, read from the adopted Full. */
export function queuedOrderWaypoints(world: World, pawn: Pawn): Cell[] | undefined {
  if (!queuedOrderCount378(pawn)) return;
  const cells: Cell[] = [];
  const add = (target: Cell | undefined) => {
    if (!target || !knownPosition256(world, target)) return;
    const previous = cells.at(-1);
    if (previous?.x !== target.x || previous.z !== target.z) cells.push({ x: target.x, z: target.z });
  };
  for (const entry of pawn.orders.queue) {
    if (typeof entry === 'number') add(world.jobs.find(job => job.id === entry));
    else if (isCookingOrder(entry)) add(world.structures.find(structure => structure.id === entry.cooking.stationId));
    else add(haulOrderCell(world, entry));
  }
  for (const destination of pawn.draft?.queue ?? []) add(destination);
  for (const command of pawn.orderedQueue378 ?? []) add(orderCell(world, command));
  return cells.length ? cells : undefined;
}

/** The current job still has a target when its navigation has ended. */
export function activeOrderWaypoint(world: World, pawn: Pawn): Cell | undefined {
  const target = pawn.draft?.target
    ?? (pawn.jobId === null ? undefined : world.jobs.find(job => job.id === pawn.jobId))
    ?? pawn.cooking?.spot
    ?? (pawn.haul ? haulOrderCell(world, pawn.haul) : undefined)
    ?? (pawn.rescue ? world.pawns.find(patient => patient.id === pawn.rescue!.patientId) : undefined)
    ?? (pawn.shooting?.order ? combatTarget(world, pawn.shooting.order.targetId) : undefined);
  return target && knownPosition256(world, target) ? {x: target.x, z: target.z} : undefined;
}
