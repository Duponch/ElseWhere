import {startingNameLabel} from '../sim/starting-name-bank.ts';
import type {StartingCandidateDescriptor} from '../sim/starting-candidates.ts';
import type {StartingSocialRelation} from '../sim/starting-social-preview.ts';
import type {RelationshipViewKind} from '../sim/relationship-state.ts';
import {IMPLIED_RELATION_LABELS_580} from '../sim/relationship-labels-580.ts';
import {DERIVED_RELATION_LABELS_617} from '../sim/relationship-labels-617.ts';

export const STARTING_RELATION_LABELS:Readonly<Record<RelationshipViewKind,string>>={
 parent:'Parent',child:'Enfant',sibling:'Fratrie',lover:'Partenaire',fiance:'Fiancé·e',spouse:'Conjoint',
 'ex-lover':'Ancien partenaire','ex-spouse':'Ancien conjoint',...IMPLIED_RELATION_LABELS_580,...DERIVED_RELATION_LABELS_617,
};

/** Reordering leaves IDs unchanged. Show an unsent local rename immediately. */
export function startingSocialRows(known:readonly StartingSocialRelation[],roster:readonly StartingCandidateDescriptor[],candidateId:number){
 return known.filter(row=>row.candidateId===candidateId).map(row=>{
  const edited=roster.find(person=>person.birthId496===row.otherId);
  const name=edited?.nameParts515?startingNameLabel(edited.nameParts515):edited?.nameOverride??row.name;
  return {id:row.otherId,name,relation:row.kinds.map(kind=>STARTING_RELATION_LABELS[kind]).join(', ')};
 });
}
