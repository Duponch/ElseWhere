export type WoodenPartKind='peg-leg'|'wooden-hand'|'wooden-foot';
export type WoodenPartSite=`${'left'|'right'}-${'leg'|'hand'|'foot'}`;
export type ArtificialPartKind=WoodenPartKind|import('./prosthetic-content-273.ts').ProstheticItem273;
export type ArtificialPartSite=WoodenPartSite|`${'left'|'right'}-${'shoulder'|'eye'|'ear'}`|'heart'|'brain'|'left-lung'|'right-lung'|'left-kidney'|'right-kidney'|'liver'|'spine'|'stomach'|'jaw'|'tongue'|'torso';
export interface ArtificialPart {part:ArtificialPartSite;kind:ArtificialPartKind;installedAt:number}
