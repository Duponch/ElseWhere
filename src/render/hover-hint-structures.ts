import type { Structure } from '../sim/types';

/** Kinds whose hint appears under the pointer of the select tool. */
export const HOVER_HINT_KINDS: ReadonlySet<Structure['kind']> = new Set<Structure['kind']>(['horseshoes', 'tube-television', 'wind-turbine', 'vent', 'cooler', 'sun-lamp']);
export const NO_HINT_STRUCTURES: readonly Structure[] = Object.freeze([]);

/** The structures of the hinted kinds, in the order of the World: a search
 * limited to one of these kinds finds in this list the structure it would find
 * among all structures (tests/hover-hint-structures.test.ts). The list is kept
 * for a frozen array, the structures of a published World: its members cannot
 * change, and a structure never changes kind. */
export class HoverHintStructures {
  private kept: { source: readonly Structure[]; list: readonly Structure[] } | undefined;
  read(structures: readonly Structure[]): readonly Structure[] {
    const kept = this.kept;
    if (kept?.source === structures) return kept.list;
    const list = structures.filter(s => HOVER_HINT_KINDS.has(s.kind));
    this.kept = Object.isFrozen(structures) ? { source: structures, list } : undefined;
    return list;
  }
}
