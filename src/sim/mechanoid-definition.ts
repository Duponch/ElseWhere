import {CENTIPEDE_BURNER_428} from './centipede-burner-428.ts';
import {CENTIPEDE_BLASTER_612,CENTIPEDE_GUNNER_612,TERMITE_612} from './mech-defenders-612.ts';
/** Core 1.6.4871 mechanical actor constants, independent of graphical bones. */
export type MechanoidKind='scyther'|'lancer'|'pikeman'|'centipede-burner'|'centipede-blaster'|'centipede-gunner'|'termite';
export const isMechanoidKind=(value:unknown):value is MechanoidKind=>value==='scyther'||value==='lancer'||value==='pikeman'||value==='centipede-burner'||value==='centipede-blaster'||value==='centipede-gunner'||value==='termite';
export const SCYTHER_DEFINITION=Object.freeze({
  mechKind:'scyther' as const,label:'Scyther',bodySize:1,healthScale:1.32,moveSpeed:4.7,mass:60,combatPower:150,
  armor:Object.freeze({sharp:.4,blunt:.2,heat:2}),
  bladeParts:Object.freeze(['scyther-left-blade','scyther-right-blade'] as const),headPart:'scyther-head' as const,
});
export const LANCER_DEFINITION=Object.freeze({
  mechKind:'lancer' as const,label:'Lancier',bodySize:1,healthScale:.72,moveSpeed:4.7,mass:60,combatPower:190,
  armor:SCYTHER_DEFINITION.armor,headPart:'lancer-head' as const,
});
export const PIKEMAN_DEFINITION=Object.freeze({
  mechKind:'pikeman' as const,label:'Piquier',bodySize:1,healthScale:.85,moveSpeed:2.5,mass:60,combatPower:110,
  armor:SCYTHER_DEFINITION.armor,headPart:'pikeman-head' as const,
});
export type MechanoidDefinition=typeof SCYTHER_DEFINITION|typeof LANCER_DEFINITION|typeof PIKEMAN_DEFINITION|typeof CENTIPEDE_BURNER_428|typeof CENTIPEDE_BLASTER_612|typeof CENTIPEDE_GUNNER_612|typeof TERMITE_612;
const DEFINITIONS=Object.freeze({scyther:SCYTHER_DEFINITION,lancer:LANCER_DEFINITION,pikeman:PIKEMAN_DEFINITION,'centipede-burner':CENTIPEDE_BURNER_428,
  'centipede-blaster':CENTIPEDE_BLASTER_612,'centipede-gunner':CENTIPEDE_GUNNER_612,termite:TERMITE_612});
export const mechanoidDefinition=(kind:MechanoidKind):MechanoidDefinition=>DEFINITIONS[kind];
