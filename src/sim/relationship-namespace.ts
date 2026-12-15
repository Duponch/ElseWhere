import type { World } from './types.ts';
import type { RelationshipPeople } from './relationship-state.ts';
import { captureHumanOwners } from './human-owners.ts';

/** References are resolved against exclusive real owners, including frozen identities. */
export function captureRelationshipPeople(world:World):RelationshipPeople {return captureHumanOwners(world).people;}
/** Schema 617: the people of the relationship namespace with the sex of those
 * held as full pawns, for the gender-specific bereavement labels. The saved
 * records of `captureRelationshipPeople` carry no sex. */
export function captureRelationshipPeopleWithSex617(world:World):Pick<ReadonlyMap<number,{readonly name:string;readonly sex?:'male'|'female'}>,'get'> {
  const owners=captureHumanOwners(world);
  return {get:id=>{const person=owners.people.get(id);if(!person)return undefined;const sex=owners.sexes?.get(id);return sex?{name:person.name,sex}:person;}};
}
