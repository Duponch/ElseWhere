import type {Pawn} from './types.ts';

/** Human kind WildMan, never a wildlife species. Faction authority remains
 * worldAffiliation259; the local outlanders tag only means non-player. */
export interface WildMan470 {revision:1;designated?:true;lastAttemptCore?:number}
export interface WildManTame470 {
 targetId:number;sourcePileId:number;carryPileId:number|null;
 quantity:number;feedUnits:number;phase:'pickup'|'approach'|'interact';step:0|1|2|3|4|5;progress:number;
}
export type WildHuman470=Pawn&{wildMan470?:WildMan470;wildManTame470?:WildManTame470};
export const isWildHuman470=(p:Pawn|undefined):p is WildHuman470&{wildMan470:WildMan470}=>!!p&&(p as WildHuman470).wildMan470!==undefined;
export const WILD_MAN_COOLDOWN_CORE_470=30000;
export const WILD_MAN_MIN_HANDLING_470=7;
export const WILD_MAN_WILDNESS_470=.75;
