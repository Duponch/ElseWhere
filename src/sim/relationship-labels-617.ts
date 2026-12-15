import type { DerivedRelationshipKind617, RelationshipViewKind } from './relationship-state.ts';
import { captureHumanOwners, type HumanOwnershipCapture } from './human-owners.ts';
import { appearanceOf } from './pawn-appearance.ts';
import type { Pawn, World } from './types.ts';

/** Schema 617: neutral French labels of Core's four step and in-law relations
 * (PawnRelations_FamilyByChoice.xml). French says « beau-père » for both a
 * stepfather and a father-in-law: the step relations keep « remariage ». */
export const DERIVED_RELATION_LABELS_617: Readonly<Record<DerivedRelationshipKind617, string>> = Object.freeze({
  stepparent: 'Beau-parent (remariage)', stepchild: 'Beau-fils ou belle-fille (remariage)',
  'parent-in-law': 'Beau-parent', 'child-in-law': 'Gendre ou bru',
});

export type RelationSex = 'male' | 'female';
/** PawnRelationDef.label and labelFemale: Core shows the label of the other
 * person's gender (GetGenderSpecificLabel). A relation with no labelFemale in
 * Core (lover, ex-lover, kin) keeps its neutral label. */
export const GENDERED_RELATION_LABELS_617: Readonly<Partial<Record<RelationshipViewKind, Readonly<Record<RelationSex, string>>>>> = Object.freeze({
  parent: { male: 'Père', female: 'Mère' }, child: { male: 'Fils', female: 'Fille' }, sibling: { male: 'Frère', female: 'Sœur' },
  fiance: { male: 'Fiancé', female: 'Fiancée' }, spouse: { male: 'Mari', female: 'Épouse' }, 'ex-spouse': { male: 'Ex-mari', female: 'Ex-épouse' },
  'half-sibling': { male: 'Demi-frère', female: 'Demi-sœur' }, grandparent: { male: 'Grand-père', female: 'Grand-mère' },
  grandchild: { male: 'Petit-fils', female: 'Petite-fille' }, 'nephew-or-niece': { male: 'Neveu', female: 'Nièce' },
  'uncle-or-aunt': { male: 'Oncle', female: 'Tante' }, cousin: { male: 'Cousin', female: 'Cousine' },
  'great-grandparent': { male: 'Arrière-grand-père', female: 'Arrière-grand-mère' },
  'great-grandchild': { male: 'Arrière-petit-fils', female: 'Arrière-petite-fille' },
  'granduncle-or-grandaunt': { male: 'Grand-oncle', female: 'Grand-tante' },
  'grandnephew-or-grandniece': { male: 'Petit-neveu', female: 'Petite-nièce' },
  'cousin-once-removed': { male: 'Cousin éloigné', female: 'Cousine éloignée' },
  'second-cousin': { male: 'Cousin issu de germain', female: 'Cousine issue de germain' },
  stepparent: { male: 'Beau-père (remariage)', female: 'Belle-mère (remariage)' },
  stepchild: { male: 'Beau-fils (remariage)', female: 'Belle-fille (remariage)' },
  'parent-in-law': { male: 'Beau-père', female: 'Belle-mère' },
  'child-in-law': { male: 'Gendre', female: 'Bru' },
});

/** The label of a relation toward a person of the given sex; the neutral
 * table of the caller serves when the sex is unknown or Core has no feminine. */
export function relationLabel617(neutral: Readonly<Record<string, string>>, kind: RelationshipViewKind, sex?: RelationSex): string {
  return (sex && GENDERED_RELATION_LABELS_617[kind]?.[sex]) || neutral[kind] || kind;
}

/** Imported people keep Core's gender; the others their appearance's sex. */
export function relationSexOfPawn(pawn: Pawn, seed: number): RelationSex {
  const gender = pawn.nativeHuman?.gender;
  if (gender === 'Male') return 'male';
  if (gender === 'Female') return 'female';
  return appearanceOf(pawn, seed).sex;
}
/** A lookup for the people the world holds as full pawns; a person known only
 * by identity (a simple departure) has no sex, hence the neutral label. One
 * capture serves a whole list. */
export function relationSexLookup617(world: World, owners: HumanOwnershipCapture = captureHumanOwners(world)): (id: number) => RelationSex | undefined {
  return id => owners.people.get(id)?.sex;
}
