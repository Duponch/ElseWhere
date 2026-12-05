import { footprintCells } from './definitions';
import { roomBarrierCells, roomBarrierValue } from './room-barriers';
import type { Orientation, Structure, StructureKind, World } from './types';

/** Directions use the Orientation numbering: 0 +Z, 1 +X, 2 -Z, 3 -X. */
export type RoomFrontWorld = Pick<World, 'width' | 'height' | 'tiles' | 'structures'>;

/** Elsewhere furniture whose front does not face its orientation. The
 * dresser is laid along its orientation, a 1 × 2 cabinet whose drawers open
 * on its long side: they face orientation + 1. RimWorld's Dresser (2 × 1)
 * faces its Rot4, so the import turns it back by this amount. */
export const MODEL_FRONT_TURN: Readonly<Partial<Record<StructureKind, Orientation>>> = Object.freeze({ dresser: 1 });

/** Direction the front of a placed building faces. */
export function structureFront(s: Pick<Structure, 'kind' | 'orientation'>): Orientation {
  return (((s.orientation ?? 0) + (MODEL_FRONT_TURN[s.kind] ?? 0)) & 3) as Orientation;
}

/** Ties keep the viewer first, then the two sides, then the back. */
const PREFERENCE: readonly Orientation[] = [0, 1, 3, 2];

/** Which sides of a building touch a wall, a room-bordering volume, rock or
 * the map edge, read from the complete World. The barrier set is built at
 * the first query only. Pure and deterministic: no RNG, no mutation. */
export class RoomFront {
  private barriers: Set<number> | undefined;
  constructor(private readonly world: RoomFrontWorld) {}

  blocked(x: number, z: number): boolean {
    const w = this.world;
    if (x < 0 || z < 0 || x >= w.width || z >= w.height) return true;
    const index = z * w.width + x;
    if (w.tiles[index]?.terrain === 'rock') return true;
    if (!this.barriers) {
      this.barriers = new Set();
      for (const s of w.structures) if (roomBarrierValue(s.kind) === 1) for (const c of roomBarrierCells(s)) this.barriers.add(c.z * w.width + c.x);
    }
    return this.barriers.has(index);
  }

  /** For each direction, whether a cell along that side of the footprint is an obstacle. */
  walledSides(s: Structure): readonly [boolean, boolean, boolean, boolean] {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const c of footprintCells(s)) { minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x); minZ = Math.min(minZ, c.z); maxZ = Math.max(maxZ, c.z); }
    const side = (k: Orientation): boolean => {
      if (k === 0 || k === 2) { const z = k === 0 ? maxZ + 1 : minZ - 1; for (let x = minX; x <= maxX; x++) if (this.blocked(x, z)) return true; return false; }
      const x = k === 1 ? maxX + 1 : minX - 1; for (let z = minZ; z <= maxZ; z++) if (this.blocked(x, z)) return true; return false;
    };
    return [side(0), side(1), side(2), side(3)];
  }

  /** Best direction for a front among the allowed ones: a free side is worth
   * 2 points, plus 1 when the opposite side is an obstacle (a back against
   * a wall), so a building against a wall faces the room. */
  best(s: Structure, allowed: readonly Orientation[] = PREFERENCE): Orientation {
    const walled = this.walledSides(s);
    let best = allowed[0] ?? 0, score = -1;
    for (const k of PREFERENCE) {
      if (!allowed.includes(k)) continue;
      const value = (walled[k] ? 0 : 2) + (walled[(k + 2) & 3] ? 1 : 0);
      if (value > score) { best = k; score = value; }
    }
    return best;
  }
}
