import type {ImpliedRelationshipKind580} from './relationship-state.ts';

/** Schema 580: French labels of the thirteen Core implied blood relations
 * (PawnRelations_FamilyByBlood.xml). Shared by every relation table so an
 * implied view never shows its raw identifier. */
export const IMPLIED_RELATION_LABELS_580:Readonly<Record<ImpliedRelationshipKind580,string>>=Object.freeze({
 'half-sibling':'Demi-fratrie',grandparent:'Grand-parent',grandchild:'Petit-enfant','nephew-or-niece':'Neveu ou nièce',
 'uncle-or-aunt':'Oncle ou tante',cousin:'Cousin·e','great-grandparent':'Arrière-grand-parent','great-grandchild':'Arrière-petit-enfant',
 'granduncle-or-grandaunt':'Grand-oncle ou grand-tante','grandnephew-or-grandniece':'Petit-neveu ou petite-nièce',
 'cousin-once-removed':'Cousin·e éloigné·e','second-cousin':'Cousin·e issu·e de germain',kin:'Parenté',
});
