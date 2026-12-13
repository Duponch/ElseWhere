/** Schema 595: the Core Mass stat of a human corpse (Stats_Basics_General
 * Mass parts, read through PawnOrCorpseStatUtility on the inner pawn):
 * BasePawn 60 kg × BodySize (StatPart_BodySize) × coverage of the natural
 * parts still present (StatPart_NaturalNotMissingBodyPartsCoverage), plus the
 * mass of what the dead person wears, holds and carries
 * (StatPart_GearAndInventoryMass), plus 0.9 × the mass of each added part
 * that gives back a thing when removed (StatPart_AddedBodyPartsMass).
 * Light module: the caravan mass code imports it. */
import {HUMAN_MODEL} from './body-model.ts';
import {isWithinPart} from './injury-rules.ts';
import {artificialPartCovering} from './artificial-parts-rules.ts';
import {humanConsumedPartAbsent382} from './corpse-anatomy.ts';
import {isNonReplacingImplant405} from './medical-parts-405.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {caravanHumanCorpses595} from './schema-595.ts';
import type {BodyPartId} from './body-definition.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

/** The dead person and the things it held, carried with its corpse by a
 * caravan (Core Corpse.InnerPawn with its apparel, equipment and inventory).
 * Present only on a human corpse among a caravan's or a terminal record's
 * possessions, never on a map. */
export interface CarriedHumanCorpse595 {pawn:Pawn;items:MaterialPile[]}

export const GEAR_OWNERS_595:readonly string[]=['apparel','equipment','inventory'];

/** Same body size as human butchery and the 570 corpse meals. */
const bodySize=(person:Pawn):number=>person.health?.humanHealthScale===Math.fround(.9)?.8:1;
function absent(person:Pawn,part:BodyPartId):boolean {
 const health=person.health!;
 return health.missing.some(m=>isWithinPart(part,m.part))||!!artificialPartCovering(health,part)||humanConsumedPartAbsent382(person,part);
}
/** GetCoverageOfNotMissingNaturalParts(corePart), the rule of corpse meals. */
function coverage(person:Pawn):number {
 if(absent(person,'torso'))return 0;
 return HUMAN_MODEL.parts.reduce((sum,p,index)=>sum+(isWithinPart(p.id,'torso')&&!absent(person,p.id)?HUMAN_MODEL.coverage[index]!:0),0);
}
/** Body part of the Mass stat, in grams, without the held things. */
export function humanCorpseBodyGrams595(person:Pawn):number|undefined {
 if(!person.health)return;
 let grams=Math.round(Math.fround(Math.fround(60*bodySize(person))*coverage(person))*1000);
 for(const added of person.health.artificialParts??[]){
  // Hediff_AddedPart with spawnThingOnRemoved: a prosthesis gives itself
  // back, a wooden part its log; a denture and an implant give nothing.
  if(added.kind==='denture'||isNonReplacingImplant405(added.kind))continue;
  const item=isProstheticItem273(added.kind)?added.kind:'wood',mass=commercialItemMassGrams(item);if(mass===undefined)return;
  grams+=Math.round(Math.fround(Math.fround(mass/1000)*.9)*1000);
 }
 return Number.isSafeInteger(grams)&&grams>=0?grams:undefined;
}
/** The things a dead person on a map wears, holds and carries. */
export const mapHumanCorpseGear595=(world:Pick<World,'piles'>,pawnId:number):MaterialPile[]=>
 world.piles.filter(p=>GEAR_OWNERS_595.includes(p.owner.type)&&'pawnId'in p.owner&&p.owner.pawnId===pawnId);
/** The dead person of a human corpse: carried with it by a caravan, or still
 * on the map (formation); undefined if its record does not match. */
export function humanCorpseInnerPawn595(pile:MaterialPile,world?:Pick<World,'pawns'>):Pawn|undefined {
 const c=pile.humanCorpse;if(pile.item!=='human-corpse'||!c)return;
 const person=c.carried595?.pawn??world?.pawns.find(p=>p.id===c.pawnId);
 return person&&person.id===c.pawnId&&person.state==='dead'&&person.health?.death&&person.body?.pileId===pile.id&&person.body.lostAt===undefined?person:undefined;
}
/** Mass of a whole human corpse. A caravan's corpse carries its person; a
 * corpse still on the map needs that map. `unit` weighs one held thing. */
export function caravanHumanCorpseGrams595(pile:MaterialPile,version:number,unit:(p:MaterialPile)=>number|undefined,world?:Pick<World,'pawns'|'piles'>):number|undefined {
 if(!caravanHumanCorpses595(version)||pile.quantity!==1)return;
 const person=humanCorpseInnerPawn595(pile,world);if(!person)return;
 const carried=pile.humanCorpse!.carried595,items=carried?carried.items:world?mapHumanCorpseGear595(world,person.id):undefined;if(!items)return;
 let grams=humanCorpseBodyGrams595(person);if(grams===undefined)return;
 for(const p of items){const u=unit(p);if(u===undefined)return;grams+=u*p.quantity;}
 return Number.isSafeInteger(grams)?grams:undefined;
}
