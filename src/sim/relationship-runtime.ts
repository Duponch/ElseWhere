import type { World } from './types.ts';
import { captureRelationshipIndex, IMPLIED_RELATIONSHIP_SCHEMA_580, relationshipLinkCompare,
  type RelationshipIndex, type RelationshipKind, type RelationshipLink } from './relationship-state.ts';
import { captureRelationshipPeople } from './relationship-namespace.ts';
import { validateRelationships } from './relationship-save.ts';

// All producers replace the links array. No tick/health-dependent person cache.
const indexes = new WeakMap<RelationshipLink[], RelationshipIndex>();
// The implied views (blood since 580, step and in-law relations since 617) are
// derived at read time and share the one gate of the implied relations: a
// behaviour change, not a format change, so every game from 580 on has them.
const implied617Indexes = new WeakMap<RelationshipLink[], RelationshipIndex>();
const empty = captureRelationshipIndex(), empty617 = captureRelationshipIndex(undefined, { implied617: true });
export function relationshipIndex(world: Pick<World, 'relationships'> & { readonly schemaVersion?: number }): RelationshipIndex {
  const implied = Number(world.schemaVersion) >= IMPLIED_RELATIONSHIP_SCHEMA_580;
  const links = world.relationships?.links;
  if (!links) return implied ? empty617 : empty;
  const cache = implied ? implied617Indexes : indexes;
  let index = cache.get(links);
  if (!index) { index = captureRelationshipIndex({ links }, { implied617: implied }); cache.set(links, index); }
  return index;
}

/** Validate a whole proposed graph before changing the owner. RNG and admissions
 * remain the caller's transaction; a refused graph leaves this world untouched. */
export function replaceRelationshipLinks(world: World, links: readonly RelationshipLink[]): boolean {
  const state = { links: links.map(link => ({ ...link })).sort(relationshipLinkCompare) };
  try {
    if (!validateRelationships(state, { tick: world.tick, nextId: world.nextId,
      people: captureRelationshipPeople(world) }, world.schemaVersion)) return false;
  } catch { return false; }
  world.relationships = state;
  return true;
}
export function tryAddRelationship(world: World, link: RelationshipLink): boolean {
  return replaceRelationshipLinks(world, [...(world.relationships?.links ?? []), link]);
}

/** A Core transition removes only the named direct facts. Adding a fact that
 * already exists is a no-op, preserving its original registration time. */
export function transitionDirectPartners499(world:World,aId:number,bId:number,removed:readonly RelationshipKind[],added:RelationshipKind):boolean {
  const pair=(link:RelationshipLink)=>link.aId===aId&&link.bId===bId;
  const links=(world.relationships?.links??[]).filter(link=>!pair(link)||!removed.includes(link.kind));
  if(!links.some(link=>pair(link)&&link.kind===added))links.push({kind:added,aId,bId,recordedAt:world.tick});
  return replaceRelationshipLinks(world,links);
}
