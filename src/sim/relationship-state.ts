// Pure relationship graph: no imports from World, social, health or presentation.
export const RELATIONSHIP_VERSION = 195;
export const CONCURRENT_PARTNER_VERSION = 432;
export const COMPLETE_DIRECT_RELATIONS_SCHEMA_499 = 499;
export const MAX_RELATIONSHIP_LINKS = 32768; // Local safety cap, not a Core population rule.
export const RELATIONSHIP_KINDS = ['parent', 'sibling', 'lover', 'fiance', 'spouse', 'ex-lover', 'ex-spouse'] as const;
export type RelationshipKind = typeof RELATIONSHIP_KINDS[number];
/** Schema 580: Core's implied blood relations (PawnRelationWorker_*), in Core
 * definition order. Derived views only: never a persisted RelationshipKind. */
export const IMPLIED_RELATIONSHIP_SCHEMA_580 = 580;
export const IMPLIED_RELATIONSHIP_KINDS_580 = ['half-sibling', 'grandparent', 'grandchild', 'nephew-or-niece', 'uncle-or-aunt', 'cousin',
  'great-grandparent', 'great-grandchild', 'granduncle-or-grandaunt', 'grandnephew-or-grandniece', 'cousin-once-removed', 'second-cousin', 'kin'] as const;
export type ImpliedRelationshipKind580 = typeof IMPLIED_RELATIONSHIP_KINDS_580[number];
/** Lot 617: Core's four implied relations that are not by blood
 * (PawnRelationWorker_Stepparent, Stepchild, ParentInLaw, ChildInLaw), in
 * Core definition order. Derived views only, as for the blood relations:
 * nothing is stored, so no schema gate beyond that of the implied views. */
export const DERIVED_RELATIONSHIP_KINDS_617 = ['stepparent', 'stepchild', 'parent-in-law', 'child-in-law'] as const;
export type DerivedRelationshipKind617 = typeof DERIVED_RELATIONSHIP_KINDS_617[number];
export type RelationshipViewKind = RelationshipKind | 'child' | ImpliedRelationshipKind580 | DerivedRelationshipKind617;
export interface RelationshipLink {
  kind: RelationshipKind;
  aId: number; // Parent: child. Symmetric kinds: smaller ID.
  bId: number; // Parent: parent. Symmetric kinds: larger ID.
  recordedAt: number; // Registration, never an invented birth/wedding date.
}
export interface RelationshipState { links: RelationshipLink[] }
export interface OfferedRelationship {
  kind: 'parent' | 'child' | 'sibling'; // Seen from the person announced by the offer.
  otherId: number;
}
export interface RelationshipPerson {
  id: number;
  name: string;
  status: 'present' | 'away' | 'departed' | 'dead';
  deathAt?: number; // Ephemeral projection of an actual clinical death, never a departure-as-death.
  /** Schema 617, ephemeral: the sex of a person held as a full pawn (Core's
   * gender), for the gender-specific relation labels. Unknown for a person
   * known only by identity, who then gets the neutral label. */
  sex?: 'male' | 'female';
}
export type RelationshipPeople = ReadonlyMap<number, RelationshipPerson>;
export const RELATIONSHIP_IMPORTANCE: Readonly<Record<RelationshipViewKind, number>> = {
  parent: 195, child: 190, sibling: 185, lover: 200, fiance: 205, spouse: 210, 'ex-lover': 125, 'ex-spouse': 130,
  'half-sibling': 180, grandparent: 175, grandchild: 170, 'nephew-or-niece': 165, 'uncle-or-aunt': 160, cousin: 155,
  'great-grandparent': 120, 'great-grandchild': 115, 'granduncle-or-grandaunt': 110, 'grandnephew-or-grandniece': 105,
  'cousin-once-removed': 100, 'second-cousin': 95, kin: 90,
  stepparent: 150, stepchild: 145, 'parent-in-law': 140, 'child-in-law': 135,
};
export const RELATIONSHIP_OPINION: Readonly<Record<RelationshipViewKind, number>> = {
  parent: 30, child: 30, sibling: 20, lover: 35, fiance: 35, spouse: 30, 'ex-lover': -15, 'ex-spouse': -15,
  'half-sibling': 15, grandparent: 15, grandchild: 15, 'nephew-or-niece': 10, 'uncle-or-aunt': 10, cousin: 10,
  'great-grandparent': 5, 'great-grandchild': 5, 'granduncle-or-grandaunt': 5, 'grandnephew-or-grandniece': 5,
  'cousin-once-removed': 5, 'second-cousin': 5, kin: 5,
  stepparent: 5, stepchild: 5, 'parent-in-law': 5, 'child-in-law': 5,
};
/** Core incestOpinionOffset of the relations that have one. Read from the
 * point of view of the person who has the love partner (Core
 * LovePartnerRelationUtility.IncestOpinionOffsetFor): an uncle or aunt has it,
 * a nephew or niece does not. */
export const RELATIONSHIP_INCEST_OPINION: Readonly<Partial<Record<RelationshipViewKind, number>>> = {
  parent: -30, child: -30, sibling: -15, 'half-sibling': -15, 'uncle-or-aunt': -15, cousin: -15,
};
/** Core romanceChanceFactor of the blood relations (others: 1). Parent,
 * child and sibling stay locally refused before this product. */
const ROMANCE_FACTOR_580: Readonly<Partial<Record<RelationshipViewKind, number>>> = {
  parent: .03, child: .03, sibling: .03, 'half-sibling': .03, grandparent: .25, grandchild: .25, 'nephew-or-niece': .25,
  'uncle-or-aunt': .25, cousin: .25, 'great-grandparent': .5, 'great-grandchild': .5, 'granduncle-or-grandaunt': .5,
  'grandnephew-or-grandniece': .5, 'cousin-once-removed': .5, 'second-cousin': .5, kin: .5,
};
/** Indexed by the family THOUGHT (Core diedThought/lostThought), not the view.
 * The seven distant views share MyKinDied/MyKinLost ('kin'). Core's gendered
 * nephew/niece and uncle/aunt pairs, of equal value, are one thought here. */
export const FAMILY_DEATH_MOOD = { parent: -8, child: -20, sibling: -14, lover: -16, fiance: -18, spouse: -20,
  'half-sibling': -5, grandparent: -4, grandchild: -12, 'nephew-or-niece': -5, 'uncle-or-aunt': -4, cousin: -4, kin: -4 } as const;
export type FamilyDeathRelation = keyof typeof FAMILY_DEATH_MOOD;
/** Schema 580 family thoughts absent from earlier saves. */
export const IMPLIED_FAMILY_THOUGHTS_580: readonly FamilyDeathRelation[] = Object.freeze(['half-sibling', 'grandparent', 'grandchild', 'nephew-or-niece', 'uncle-or-aunt', 'cousin', 'kin']);
export const FAMILY_THOUGHT_OF_580: Readonly<Partial<Record<RelationshipViewKind, FamilyDeathRelation>>> = {
  parent: 'parent', child: 'child', sibling: 'sibling', lover: 'lover', fiance: 'fiance', spouse: 'spouse',
  'half-sibling': 'half-sibling', grandparent: 'grandparent', grandchild: 'grandchild', 'nephew-or-niece': 'nephew-or-niece',
  'uncle-or-aunt': 'uncle-or-aunt', cousin: 'cousin', 'great-grandparent': 'kin', 'great-grandchild': 'kin',
  'granduncle-or-grandaunt': 'kin', 'grandnephew-or-grandniece': 'kin', 'cousin-once-removed': 'kin', 'second-cousin': 'kin', kin: 'kin',
};
const BLOOD_VIEWS_580: ReadonlySet<RelationshipViewKind> = new Set<RelationshipViewKind>(['parent', 'child', 'sibling', ...IMPLIED_RELATIONSHIP_KINDS_580]);

export interface RelationshipIndex {
  readonly links: readonly Readonly<RelationshipLink>[];
  /** Schema 580: kinds() also lists Core's implied blood relations. */
  readonly implied580: boolean;
  /** Schema 617: kinds() also lists the step and in-law relations. */
  readonly implied617: boolean;
  component(id: number): number;
  parents(id: number): readonly number[];
  children(id: number): readonly number[];
  /** Current and former spouses (Spouse links only), dead people included
   * as Core's GetSpouses(includeDead: true). */
  spouses(id: number): readonly number[];
  /** Spouse, Fiance and Lover partners, dead included (the caller filters). */
  lovePartners(id: number): readonly number[];
  kinds(observerId: number, otherId: number): readonly RelationshipViewKind[];
  knownBloodRelated(aId: number, bId: number): boolean;
}

export function relationshipLinkCompare(a: RelationshipLink, b: RelationshipLink): number {
  return RELATIONSHIP_KINDS.indexOf(a.kind) - RELATIONSHIP_KINDS.indexOf(b.kind)
    || a.aId - b.aId || a.bId - b.bId;
}

/** An explicit local Sibling assertion denotes a full sibling component.
 * Known parents are shared within it; no missing world person is generated.
 * Two components with the same two known parents also read as Sibling. */
export function captureRelationshipIndex(state?: RelationshipState, options?: { implied580?: boolean; implied617?: boolean }): RelationshipIndex {
  // The step and in-law views come with the blood views (schema 617 > 580).
  const implied617 = options?.implied617 === true, implied580 = options?.implied580 === true || implied617;
  const links = (state?.links ?? []).map(link => Object.freeze({ ...link }));
  const roots = new Map<number, number>();
  const find = (id: number): number => {
    let root = roots.get(id) ?? id;
    while ((roots.get(root) ?? root) !== root) root = roots.get(root)!;
    let cursor = id;
    while (roots.has(cursor) && roots.get(cursor) !== root) {
      const next = roots.get(cursor)!;
      roots.set(cursor, root);
      cursor = next;
    }
    return root;
  };
  for (const link of links) {
    roots.set(link.aId, roots.get(link.aId) ?? link.aId);
    roots.set(link.bId, roots.get(link.bId) ?? link.bId);
    if (link.kind !== 'sibling') continue;
    const a = find(link.aId), b = find(link.bId);
    if (a !== b) roots.set(Math.max(a, b), Math.min(a, b));
  }
  const members = new Map<number, number[]>();
  for (const id of roots.keys()) {
    const component = find(id);
    const group = members.get(component) ?? [];
    group.push(id);
    members.set(component, group);
  }
  for (const group of members.values()) group.sort((a, b) => a - b);
  const parentSets = new Map<number, Set<number>>();
  const pairKinds = new Map<string, RelationshipViewKind[]>();
  const pairKey = (a: number, b: number): string => `${Math.min(a, b)}:${Math.max(a, b)}`;
  for (const link of links) {
    if (link.kind === 'parent') {
      const child = find(link.aId), parents = parentSets.get(child) ?? new Set<number>();
      parents.add(link.bId);
      parentSets.set(child, parents);
    } else if (link.kind !== 'sibling') {
      const key = pairKey(link.aId, link.bId), kinds = pairKinds.get(key) ?? [];
      kinds.push(link.kind);
      pairKinds.set(key, kinds);
    }
  }
  const spouseSets = new Map<number, number[]>(), loveSets = new Map<number, number[]>();
  const addPartner = (map: Map<number, number[]>, id: number, other: number): void => {
    const list = map.get(id);
    if (!list) map.set(id, [other]); else if (!list.includes(other)) list.push(other);
  };
  for (const link of links) {
    if (link.kind !== 'spouse' && link.kind !== 'fiance' && link.kind !== 'lover') continue;
    addPartner(loveSets, link.aId, link.bId); addPartner(loveSets, link.bId, link.aId);
    if (link.kind === 'spouse') { addPartner(spouseSets, link.aId, link.bId); addPartner(spouseSets, link.bId, link.aId); }
  }
  const parentLists = new Map<number, readonly number[]>();
  const childSets = new Map<number, Set<number>>();
  for (const [component, parents] of parentSets) {
    parentLists.set(component, Object.freeze([...parents].sort((a, b) => a - b)));
    for (const parent of parents) {
      const children = childSets.get(parent) ?? new Set<number>();
      for (const child of members.get(component) ?? []) children.add(child);
      childSets.set(parent, children);
    }
  }
  const childLists = new Map<number, readonly number[]>();
  for (const [parent, children] of childSets) childLists.set(parent, Object.freeze([...children].sort((a, b) => a - b)));
  const none = Object.freeze([]) as readonly number[];
  const parents = (id: number): readonly number[] => parentLists.get(find(id)) ?? none;
  const children = (id: number): readonly number[] => childLists.get(id) ?? none;
  const spouses = (id: number): readonly number[] => spouseSets.get(id) ?? none;
  const lovePartners = (id: number): readonly number[] => loveSets.get(id) ?? none;
  const fullSibling = (a: number, b: number): boolean => {
    if (a === b) return false;
    const aParents = parents(a), bParents = parents(b);
    return find(a) === find(b) || (aParents.length === 2 && bParents.length === 2
      && aParents[0] === bParents[0] && aParents[1] === bParents[1]);
  };
  const explicitKinds = (observerId: number, otherId: number): RelationshipViewKind[] => {
    const result: RelationshipViewKind[] = [...(pairKinds.get(pairKey(observerId, otherId)) ?? [])];
    if (parents(observerId).includes(otherId)) result.push('parent');
    if (parents(otherId).includes(observerId)) result.push('child');
    if (fullSibling(observerId, otherId)) result.push('sibling');
    return result;
  };
  const byImportance = (a: RelationshipViewKind, b: RelationshipViewKind): number => RELATIONSHIP_IMPORTANCE[b] - RELATIONSHIP_IMPORTANCE[a];
  // Schema 580: Core PawnRelationWorker_* rewritten on the gender-free local
  // parents. "Same mother or same father" reads as one common known parent
  // (or the same explicit sibling component). The graph is a validated DAG
  // with at most two parents per component: each test is bounded.
  const isParentOf = (parent: number, child: number): boolean => parents(child).includes(parent);
  const sameParent = (a: number, b: number): boolean => a !== b
    && (find(a) === find(b) || parents(a).some(parent => parents(b).includes(parent)));
  const grandchild = (me: number, other: number): boolean => me !== other && parents(other).some(parent => isParentOf(me, parent));
  const grandparent = (me: number, other: number): boolean => grandchild(other, me);
  // Core: other's parent is my Sibling or HalfSibling, i.e. shares a parent with me.
  const nephewOrNiece = (me: number, other: number): boolean => me !== other && !isParentOf(me, other)
    && parents(other).some(parent => sameParent(me, parent));
  const uncleOrAunt = (me: number, other: number): boolean => me !== other && !isParentOf(other, me)
    && parents(me).some(parent => sameParent(other, parent));
  const cousin = (me: number, other: number): boolean => me !== other && parents(other).some(parent => uncleOrAunt(me, parent));
  const greatGrandchild = (me: number, other: number): boolean => me !== other && parents(other).some(parent => grandchild(me, parent));
  const greatGrandparent = (me: number, other: number): boolean => greatGrandchild(other, me);
  const granduncle = (me: number, other: number): boolean => me !== other && !grandparent(me, other)
    && parents(other).some(parent => greatGrandparent(me, parent));
  const grandnephew = (me: number, other: number): boolean => me !== other && parents(other).some(parent => nephewOrNiece(me, parent));
  const cousinOnceRemoved = (me: number, other: number): boolean => me !== other
    && (parents(other).some(parent => cousin(me, parent)) || parents(other).some(parent => granduncle(me, parent)));
  const secondCousin = (me: number, other: number): boolean => me !== other
    && parents(other).some(parent => parents(parent).some(grand => granduncle(me, grand)));
  // Schema 617: Core's PawnRelationWorker_Stepparent, Stepchild, ParentInLaw
  // and ChildInLaw on the same links. A spouse is any Spouse link, a dead
  // spouse included (GetSpouses(includeDead: true)). Each test needs a spouse
  // on one side, so the common case (nobody married) is a few map lookups.
  const derivedKinds = (me: number, other: number): RelationshipViewKind[] => {
    const result: RelationshipViewKind[] = [];
    if (me === other) return result;
    const mine = spouses(me), theirs = spouses(other);
    // Spouse of one of my parents, not my own parent.
    if (theirs.length && !isParentOf(other, me) && parents(me).some(parent => spouses(parent).includes(other))) result.push('stepparent');
    if (mine.length) {
      // Child of my spouse, not my own child.
      if (!isParentOf(me, other) && mine.some(spouse => isParentOf(spouse, other))) result.push('stepchild');
      // Parent of my spouse, not my own parent.
      if (!isParentOf(other, me) && mine.some(spouse => isParentOf(other, spouse))) result.push('parent-in-law');
    }
    // Spouse of my child, not my own child.
    if (theirs.length && !isParentOf(me, other) && theirs.some(spouse => isParentOf(me, spouse))) result.push('child-in-law');
    return result;
  };
  // Memoized per ordered blood-related pair only; unrelated pairs stay a
  // constant-time explicit lookup. The index lives as long as its links array.
  const impliedMemo = new Map<number, Map<number, readonly RelationshipViewKind[]>>();
  const impliedKinds = (me: number, other: number): readonly RelationshipViewKind[] => {
    const cached = impliedMemo.get(me)?.get(other);
    if (cached) return cached;
    const result = explicitKinds(me, other);
    if (!fullSibling(me, other) && sameParent(me, other)) result.push('half-sibling');
    if (grandparent(me, other)) result.push('grandparent');
    if (grandchild(me, other)) result.push('grandchild');
    if (nephewOrNiece(me, other)) result.push('nephew-or-niece');
    if (uncleOrAunt(me, other)) result.push('uncle-or-aunt');
    if (cousin(me, other)) result.push('cousin');
    if (greatGrandparent(me, other)) result.push('great-grandparent');
    if (greatGrandchild(me, other)) result.push('great-grandchild');
    if (granduncle(me, other)) result.push('granduncle-or-grandaunt');
    if (grandnephew(me, other)) result.push('grandnephew-or-grandniece');
    if (cousinOnceRemoved(me, other)) result.push('cousin-once-removed');
    if (secondCousin(me, other)) result.push('second-cousin');
    // Core Kin: in my family by blood and no other blood relation found.
    if (!result.some(kind => BLOOD_VIEWS_580.has(kind))) result.push('kin');
    if (implied617) result.push(...derivedKinds(me, other));
    const frozen = Object.freeze(result.sort(byImportance));
    let row = impliedMemo.get(me);
    if (!row) { row = new Map(); impliedMemo.set(me, row); }
    row.set(other, frozen);
    return frozen;
  };
  const kinds = (observerId: number, otherId: number): readonly RelationshipViewKind[] => {
    if (observerId === otherId) return [];
    if (implied580) {
      if (!roots.has(observerId) || !roots.has(otherId)) return [];
      // Every implied view shares a known ancestor (or component): the
      // ancestry test is the fast exact refusal for all other pairs.
      if (knownBloodRelated(observerId, otherId)) return impliedKinds(observerId, otherId);
      // By marriage only: no common ancestor, so only explicit and derived views.
      if (implied617) return [...explicitKinds(observerId, otherId), ...derivedKinds(observerId, otherId)].sort(byImportance);
    }
    return explicitKinds(observerId, otherId).sort(byImportance);
  };
  // Sparse oriented ancestry, including self/component. Each owner is visited
  // once; no unbounded recursion, matrix or undirected traversal via children.
  // Memoized per component (pure function of the frozen links).
  const ancestry = new Map<number, ReadonlySet<number>>();
  const ancestors = (id: number): ReadonlySet<number> => {
    const start = find(id), known = ancestry.get(start);
    if (known) return known;
    const visited = new Set([start]), queue = [start];
    for (let cursor = 0; cursor < queue.length; cursor++) for (const parent of parents(queue[cursor])) {
      const component = find(parent);
      if (!visited.has(component)) { visited.add(component); queue.push(component); }
    }
    ancestry.set(start, visited);
    return visited;
  };
  const knownBloodRelated = (aId: number, bId: number): boolean => {
    if (aId === bId) return false;
    let a = ancestors(aId), b = ancestors(bId);
    if (a.size > b.size) [a, b] = [b, a];
    for (const ancestor of a) if (b.has(ancestor)) return true;
    return false;
  };
  return Object.freeze({ links: Object.freeze(links), implied580, implied617, component: find, parents, children, spouses, lovePartners, kinds, knownBloodRelated });
}

export function relationshipKinds(index: RelationshipIndex, observerId: number, otherId: number): readonly RelationshipViewKind[] {
  return index.kinds(observerId, otherId);
}
export function relationshipOpinionOffset(index: RelationshipIndex, observerId: number, otherId: number): number {
  return index.kinds(observerId, otherId).reduce((sum, kind) => sum + RELATIONSHIP_OPINION[kind], 0);
}
export function areCloseKin(index: RelationshipIndex, aId: number, bId: number): boolean {
  return index.kinds(aId, bId).some(kind => kind === 'parent' || kind === 'child' || kind === 'sibling');
}
export function hasKnownBloodRelation(index: RelationshipIndex, aId: number, bId: number): boolean {
  return index.knownBloodRelated(aId, bId);
}

/** Local subset of Core SecondaryRomance factors. Very close kin are
 * explicitly refused locally. Other recognized implied factors multiply;
 * remaining known blood is compressed to one Kin .5 factor. No UI relation,
 * opinion or grief is created from this admission-only view. */
export function knownRomanceChanceFactor(index: RelationshipIndex, observerId: number, otherId: number): number {
  if (observerId === otherId || areCloseKin(index, observerId, otherId)) return 0;
  // Schema 580: Core's SecondaryRomanceChanceFactor, the product over every
  // relation (non-blood relations weigh 1); the close-kin refusal stays.
  if (index.implied580) return index.kinds(observerId, otherId).reduce((factor, kind) => factor * (ROMANCE_FACTOR_580[kind] ?? 1), 1);
  const sameKnownParent = (a: number, b: number): boolean => a !== b
    && (index.component(a) === index.component(b) || index.parents(a).some(parent => index.parents(b).includes(parent)));
  const grandparent = (me: number, other: number): boolean => me !== other
    && index.parents(me).some(parent => index.parents(parent).includes(other));
  const uncle = (me: number, other: number): boolean => me !== other && !index.parents(me).includes(other)
    && index.parents(me).some(parent => sameKnownParent(parent, other));
  const cousin = (me: number, other: number): boolean => me !== other
    && index.parents(other).some(parent => uncle(me, parent));
  let factor = 1, recognized = false;
  // HalfSibling's worker excludes full Sibling, already refused above.
  if (sameKnownParent(observerId, otherId)) { factor *= .03; recognized = true; }
  for (const match of [grandparent(observerId, otherId), grandparent(otherId, observerId),
    uncle(observerId, otherId), uncle(otherId, observerId), cousin(observerId, otherId)]) {
    if (match) { factor *= .25; recognized = true; }
  }
  return recognized ? factor : index.knownBloodRelated(observerId, otherId) ? .5 : 1;
}
/** The family thought of the most important relation (Core
 * GetMostImportantRelation then its diedThought/lostThought). */
export function closestFamilyRelation(index: RelationshipIndex, observerId: number, deceasedId: number): FamilyDeathRelation | undefined {
  const kind = index.kinds(observerId, deceasedId)[0];
  if (!kind) return undefined;
  if (index.implied580) return FAMILY_THOUGHT_OF_580[kind];
  return Object.hasOwn(FAMILY_DEATH_MOOD, kind) ? kind as FamilyDeathRelation : undefined;
}
export function isLivingRelationshipPerson(person?: RelationshipPerson): boolean {
  return person?.status === 'present' || person?.status === 'away';
}
/** An existence query for generation/admission, not an exclusive partner.
 * Core can retain multiple direct love partners. Removed/dead historical
 * partners stay in the graph but do not count as living in this query. */
export function livingPartnerId(index: RelationshipIndex, people: RelationshipPeople, personId: number): number | undefined {
  if (!isLivingRelationshipPerson(people.get(personId))) return undefined;
  for (const link of index.links) {
    if (link.kind !== 'lover' && link.kind !== 'fiance' && link.kind !== 'spouse') continue;
    const other = link.aId === personId ? link.bId : link.bId === personId ? link.aId : undefined;
    if (other !== undefined && isLivingRelationshipPerson(people.get(other))) return other;
  }
  return undefined;
}

export interface RelationshipAge { biologicalYears: number; chronologicalYears: number }
function intervalFactor(min: number, mid: number, max: number, x: number): number {
  if (x <= min || x >= max) return 0;
  if (x === mid) return 1;
  return Math.pow(x < mid ? (x - min) / (mid - min) : (max - x) / (max - mid), 1.6);
}
/** GenMath/ChildRelationUtility numeric rule, with the accepted local minimum of the two parent curves. */
export function parentAgeFactor(parent: RelationshipAge, child: RelationshipAge): number {
  const values = [parent.biologicalYears, parent.chronologicalYears, child.biologicalYears, child.chronologicalYears];
  if (values.some(value => !Number.isFinite(value) || value < 0)
    || parent.chronologicalYears < parent.biologicalYears || child.chronologicalYears < child.biologicalYears) return 0;
  const lower = Math.max(parent.biologicalYears - child.chronologicalYears, 0);
  const upper = Math.min(parent.biologicalYears, parent.chronologicalYears - child.chronologicalYears);
  if (lower > upper) return 0;
  const factor = (min: number, mid: number, max: number): number => lower <= mid && upper >= mid ? 1
    : Math.max(intervalFactor(min, mid, max, lower), intervalFactor(min, mid, max, upper));
  return Math.min(factor(16, 27, 45), factor(14, 30, 50));
}

/** Accepted local minimum of Core's two gender-specific age curves. Beauty=1
 * until a real beauty profile exists; this helper does not infer gender. */
export function romanceAgeFactor(aBiologicalYears: number, bBiologicalYears: number): number {
  if (![aBiologicalYears, bBiologicalYears].every(value => Number.isFinite(value) && value >= 18)) return 0;
  const gap = Math.abs(aBiologicalYears - bBiologicalYears);
  return gap <= 3 ? 1 : gap >= 10 ? .2 : 1 - .8 * (gap - 3) / 7;
}
