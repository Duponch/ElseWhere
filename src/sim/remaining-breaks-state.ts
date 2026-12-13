import type {Cell,Pawn} from './types.ts';

/* The three Core mood breaks Elsewhere still lacked after the malicious ones
 * (crises-restantes): CorpseObsession (major), RunWild and GiveUpExit
 * (extreme), MentalStates_Mood.xml. This leaf keeps the schema gate, the
 * crisis shapes and the constants read by the save, the movement rules and
 * the presentation, without the imports of their processing modules. */
export const SCHEMA_REMAINING_BREAKS=608;
export const isRemainingBreaksSchema=(version:number|string):boolean=>Number(version)>=SCHEMA_REMAINING_BREAKS;
export type RemainingBreakKind='corpse-obsession'|'give-up-exit';
export const isRemainingBreakKind=(kind:unknown):kind is RemainingBreakKind=>kind==='corpse-obsession'||kind==='give-up-exit';

/** JobDriver_HaulCorpseToPublicPlace's toils, kept in the crisis (the job is
 * the break's own, never a haul task): `grave` walks to the grave, `dig`
 * waits Building_Casket.OpenTicks there, `fetch` walks to the corpse, `carry`
 * takes it to the chosen cell. `corpseId` is MentalState_CorpseObsession.corpse
 * (the corpse pile), `hauled` its alreadyHauledCorpse. */
export type CorpsePhase608='grave'|'dig'|'fetch'|'carry';
export interface CorpseObsessionFields608 {
  corpseId:number|null;hauled:boolean;phase:CorpsePhase608|null;
  graveId:number|null;openCore:number|null;drop:Cell|null;
}
/** JobGiver_ExitMapRandom's Goto: `exiting` when the crisis target is the
 * chosen exit spot on the map edge (otherwise a WanderAnywhere stop). */
export interface GiveUpExitFields608 {exiting:boolean}

/** Building_Casket.OpenTicks (300), in Core ticks. */
export const GRAVE_OPEN_CORE=300;
/** MentalState_CorpseObsession.AnyCorpseStillValidCheckInterval. */
export const CORPSE_CHECK_CORE=500;
/** FindCellToDropCorpseToil: Rand.Chance(0.8) before looking for a table. */
export const CORPSE_TABLE_CHANCE=.8;
/** MentalBreakWorker_RunWild: MapTemperature.SeasonAcceptableFor(Human, 7). */
export const RUN_WILD_TEMPERATURE_MARGIN=7;
/** Human ComfyTemperatureMin and ComfyTemperatureMax. */
export const HUMAN_COMFY_MIN=16,HUMAN_COMFY_MAX=26;
/** RunWild baseCommonality 0.5 with the murderous rage's population curve
 * ((2, 0.1), (7, 1)); GiveUpExit baseCommonality 1, curve ((7, 0), (12, 1)). */
export const RUN_WILD_COMMONALITY=.5;
export const giveUpExitPopulationFactor=(population:number):number=>Math.max(0,Math.min(1,(population-7)/5));

/** JobGiver_ExitMapRandom and JobGiver_WanderAnywhere walk (defaultLocomotion
 * Walk, the wander's default); the corpse haul job jogs, the colony wander
 * between its jobs walks. Read by the movement rules. */
export function remainingBreakWalks608(p:Pawn):boolean {
  const c=p.mental?.crisis;if(!c||p.need)return false;
  return c.kind==='give-up-exit'||c.kind==='corpse-obsession'&&c.phase===null;
}

/** Core beginLetter texts (adapted): the journal line the letter reads. */
export function remainingBreakBeginText(kind:RemainingBreakKind|'run-wild',name:string):string {
  if(kind==='corpse-obsession')return `${name} craque et sombre dans l’obsession des cadavres : trouver un corps et l’exposer à la vue de tous.`;
  if(kind==='give-up-exit')return `${name} renonce à cette communauté et part chercher une vie meilleure ailleurs. Vous pouvez tenter de l’arrêter avant son départ ; sinon, vous croiserez peut-être à nouveau son chemin un jour.`;
  return `${name} en a assez de la civilisation. Les bêtes sauvages, elles, sont toujours libres : ${name} quitte votre faction pour vivre parmi les animaux. Seuls l’apprivoisement ou l’arrestation ramèneront ${name} dans la colonie.`;
}
/** Core recoveryMessage texts (adapted). */
export function remainingBreakRecoveryText(kind:RemainingBreakKind,name:string):string {
  return kind==='corpse-obsession'?`${name} se libère de son obsession des cadavres.`:`${name} change d’avis et revient à la colonie.`;
}
/** MentalBreakDef RunWild's label (the letter's title). */
export const RUN_WILD_LABEL='Retour à l’état sauvage';
/** The obsessed person carries its corpse in the haul job's last toil. */
export function corpseObsessionCarry608(version:number,p:Pawn,pileId:number|undefined):boolean {
  const c=p.mental?.crisis;
  return isRemainingBreaksSchema(version)&&c?.kind==='corpse-obsession'&&c.phase==='carry'&&c.corpseId===pileId;
}
