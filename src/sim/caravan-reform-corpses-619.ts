/** Schema 619: Core's Dialog_FormCaravan in reform mode lists the map's haulable
 * things, human corpses included (CaravanFormingUtility.AllReachableColonyItems
 * is the same for a first formation and for a reform), and the dead person
 * leaves with the caravan (Corpse.InnerPawn with what it wears, holds and
 * carries). A reform is one sealed transaction: this module only plans which
 * corpses may leave and what leaves with each; the sealed writes themselves
 * are in group-reform-departure-260.ts. */
import {caravanHumanCorpses595} from './schema-595.ts';
import {humanCorpseSourceReason595} from './caravan-human-corpses-595.ts';
import {humanCorpseInnerPawn595,mapHumanCorpseGear595} from './caravan-human-corpse-mass-595.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export interface ReformCorpse619 {pile:MaterialPile;person:Pawn;gear:MaterialPile[]}

/** Why a human corpse of the camp cannot leave with a reform (undefined: it can).
 * The formation reasons of 595 apply (reserved for a burial, still carrying a
 * load, unknown mass); a corpse held by a person of the map is read with the
 * map like one on the ground. */
export function reformCorpseReason619(w:World,pile:MaterialPile):string|undefined {
 if(!caravanHumanCorpses595(w.schemaVersion)||pile.item!=='human-corpse')return 'Les cadavres humains ne sont pas encore emportés.';
 return humanCorpseSourceReason595(w,pile);
}
/** The dead person of a corpse chosen for a reform, with its things on the map. */
export function reformCorpsePlan619(w:World,pile:MaterialPile):ReformCorpse619|undefined {
 if(reformCorpseReason619(w,pile))return;
 const person=humanCorpseInnerPawn595(pile,w);if(!person||pile.humanCorpse?.carried595)return;
 if(groupCaravanPileMass256(pile,true,w.schemaVersion,w)===undefined)return;
 return {pile,person,gear:mapHumanCorpseGear595(w,person.id)};
}
/** The clone staged for the caravan's mass and baseline: it already carries
 * its dead person and things, as it will once the reform has committed. */
export function stageReformCorpse619(staged:MaterialPile,plan:ReformCorpse619):void {
 if(!staged.humanCorpse)throw Error('Reform corpse has no human record');
 staged.humanCorpse.carried595={pawn:structuredClone(plan.person),items:plan.gear.map(p=>structuredClone(p))};
}
