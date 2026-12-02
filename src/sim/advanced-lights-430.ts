import type {World} from './types.ts';

/** Core ColoredLights: 300 research, Electricity prerequisite, power upgrade
 * factor .5 on StandingLamp and WallLamp. SunLamp has no such upgrade. */
export const ADVANCED_LIGHTS_430={points:300,label:'Éclairage avancé',watts:15} as const;
export const ADVANCED_LIGHTS_LIMIT_430='Consommation des lampes debout et murales réduite de 30 à 15 W ; depuis le schéma 434, couleurs personnalisables et projecteur extérieur raccordés.';
export const advancedLightsUnlocked430=(w:Pick<World,'schemaVersion'|'research'>|undefined):boolean=>
  !!w&&w.schemaVersion>=430&&w.research?.advancedLights?.completedAt!==undefined;
