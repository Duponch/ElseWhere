import { captureRelationshipPeople } from './relationship-namespace.ts';
import { relationshipIndex } from './relationship-runtime.ts';
import { RELATIONSHIP_INCEST_OPINION } from './relationship-state.ts';
import type { Pawn, World } from './types.ts';

/** LovePartnerRelationUtility.IncestOpinionOffsetFor(other, pawn): the worst
 * incestOpinionOffset among the relations `other` has with each of its living
 * love partners (Spouse, Fiance, Lover) other than `pawn`: -30 for a parent
 * or a child, -15 for a sibling, half-sibling, uncle, aunt or cousin. It is
 * the opinion offset of ThoughtWorker_Incestuous toward `other`. Derived at
 * read time from the links; nothing is stored. */
export function incestOpinionOffsetFor617(world: World, other: Pawn, pawn: Pawn): number {
  const index = relationshipIndex(world), partners = index.lovePartners(other.id);
  // Most people have no partner: the common case ends here.
  if (!partners.length) return 0;
  let offset = 0, people: ReturnType<typeof captureRelationshipPeople> | undefined;
  for (const id of partners) {
    if (id === pawn.id) continue;
    // A dead partner does not count (Pawn.Dead). A partner who is not a pawn
    // of this map is read from the people registry, which knows the dead.
    const onMap = world.pawns.find(p => p.id === id);
    if (onMap ? onMap.state === 'dead' : (people ??= captureRelationshipPeople(world)).get(id)?.status === 'dead') continue;
    for (const kind of index.kinds(other.id, id)) offset = Math.min(offset, RELATIONSHIP_INCEST_OPINION[kind] ?? 0);
  }
  return offset;
}
