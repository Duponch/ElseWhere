/** Human identity references survive burial, destruction and departure. */
export type DeathThoughtKind='colonist-euthanized458'|'guest-euthanized458'|'witnessed-ally-death'|'witnessed-outsider-death'|'witnessed-family-death'|'witnessed-bloodlust-death'|'colonist-died'|'observed-corpse'|'observed-rotting-corpse'|'guest-executed'|'killed-humanlike-bloodlust'|'guest-executed-justified613'|'colonist-executed-justified613'|'prisoner-died-innocent613';
export interface DeathThoughtMemory {kind:DeathThoughtKind;otherId:number;at:number;suspendedTicks?:number}
