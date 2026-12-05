import { RoomFront, type RoomFrontWorld } from '../sim/room-front';
import type { Orientation, Structure } from '../sim/types';
import type { Placement } from './primitives';

/** Buildings that never turn in RimWorld (their saved orientation is always
 * 0, enforced by the simulation and its saves) but whose 3D model has a
 * front. RimWorld draws them seen from the south, so a front only exists
 * here: it is turned towards the room, away from an adjacent wall or rock,
 * else towards the viewer (+Z). Presentation only; the World, saves, rules,
 * footprints and imports keep orientation 0. */
export const ROOM_FACING_KINDS: ReadonlySet<Structure['kind']> = new Set<Structure['kind']>([
  'heater', 'small-sculpture', 'large-sculpture', 'grand-sculpture', 'flood-light', 'moisture-pump',
]);

/** Direction (0 +Z, 1 +X, 2 -Z, 3 -X, as Orientation) the authored front of a
 * model faces at orientation 0. The historical models look north (-Z); the
 * new models were authored facing the viewer (+Z). */
export const CLASSIC_FRONT: Orientation = 2;
export const NEW_MODEL_FRONT: Orientation = 0;

export type RoomFacingWorld = RoomFrontWorld;

/** Reads the complete World once per furniture production; the barrier set
 * is built only if a facing structure is actually produced. */
export class RoomFacing extends RoomFront {
  /** Direction the front of this structure should face. */
  front(s: Structure): Orientation { return this.best(s); }

  /** Quarter turns to add to a model whose front faces `authored` at
   * orientation 0; 0 for every other kind or without a context. */
  turn(s: Structure, authored: Orientation): Orientation {
    return ROOM_FACING_KINDS.has(s.kind) ? ((this.front(s) - authored + 4) & 3) as Orientation : 0;
  }
}

const COS = [1, 0, -1, 0] as const, SIN = [0, 1, 0, -1] as const;
/** Turn placements by quarter turns about (cx, cz), with the producers'
 * convention: orientation 1 takes local +Z to +X. */
export function turnPlacements(parts: Placement[], from: number, cx: number, cz: number, turn: Orientation): void {
  if (!turn) return;
  const cos = COS[turn], sin = SIN[turn], angle = turn * Math.PI / 2;
  for (let i = from; i < parts.length; i++) {
    const p = parts[i]!, dx = p.x - cx, dz = p.z - cz;
    parts[i] = { ...p, x: cx + dx * cos + dz * sin, z: cz + dz * cos - dx * sin, ry: (p.ry ?? 0) + angle };
  }
}
