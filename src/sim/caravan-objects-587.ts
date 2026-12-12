import {corpseCoverage} from './corpse-anatomy.ts';
import {adultAgeTicks,bodySizeAtAge} from './animal-life.ts';
import {mechaMass} from './mechanoid-health.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import type {MaterialPile,World} from './types.ts';
import {rotAge,type RotState} from './food-preservation.ts';
import {caravanObjects587} from './caravan-objects-schema-587.ts';
export {CARAVAN_OBJECTS_SCHEMA_587,caravanObjects587,caravanObjectOwnerType587} from './caravan-objects-schema-587.ts';

/** Schema 587 (CaravanFormingUtility.AllReachableColonyItems): a caravan
 * loads every haulable Item, corpses and unfinished things included
 * (ThingDef.canLoadIntoCaravan is true for every Core def). Elsewhere admits
 * animal and mechanoid corpses and every unfinished workpiece. A human corpse
 * keeps its dead person, gear and inventory outside the pile: it stays out. */

type Pile=Pick<MaterialPile,'kind'|'item'>&Partial<MaterialPile>;
const animalCorpse=(p:Pile):boolean=>p.kind==='corpse'&&p.item!=='human-corpse'&&!!p.corpse;
const mechCorpse=(p:Pile):boolean=>p.kind==='mech-corpse'&&!!p.mechCorpse;
const workpiece=(p:Pile):boolean=>p.kind==='unfinished'&&!!(p.unfinished??p.gunWork??p.flakWork??p.componentWork??p.smithingWork??p.prostheticWork273??p.artWork);

/** Item level, for the formation receipts: corpse items other than human,
 * mechanoid carcasses and unfinished workpieces. */
export function caravanObjectItem587(item:ItemId,version:number):boolean {
 if(!caravanObjects587(version)||item==='human-corpse')return false;
 const kind=ITEM_DEFINITIONS[item]?.kind;return kind==='corpse'||kind==='mech-corpse'||kind==='unfinished';
}
export function caravanObjectPile587(p:Pile,version:number):boolean {
 return caravanObjects587(version)&&(animalCorpse(p)||mechCorpse(p)||workpiece(p));
}

const sum=(parts:readonly number[]):number=>parts.reduce((n,q)=>n+q,0);
/** The Things an UnfinishedThing holds in `ingredients`, as each workpiece
 * records them. */
function workpieceIngredients587(p:Pile):{item:ItemId;quantity:number}[]|undefined {
 if(p.unfinished){const u=p.unfinished;return [{item:u.material??'cloth',quantity:u.units??u.cloth??sum(u.parts)}];}
 const parts=p.prostheticWork273?.parts??p.smithingWork?.parts??p.gunWork?.parts??p.flakWork?.parts;
 if(parts)return parts.map(part=>({item:part.item,quantity:part.quantity}));
 const c=p.componentWork;
 if(c)return c.recipe==='make-component'?[{item:'steel',quantity:sum(c.parts)}]:c.parts.map(part=>({item:part.item,quantity:part.quantity}));
 if(p.artWork)return [{item:p.artWork.material,quantity:sum(p.artWork.parts)}];
 return undefined;
}

/** Core Mass stat of the Thing, in grams:
 * - corpse: race Mass 60 (BasePawn) × BodySize of the inner pawn
 *   (StatPart_BodySize) × coverage of its not missing natural parts
 *   (StatPart_NaturalNotMissingBodyPartsCoverage); an admitted corpse carries
 *   no gear (StatPart_GearAndInventoryMass 0);
 * - mechanoid carcass: the same parts, 60 × BodySize × remaining coverage;
 * - unfinished thing: 1 kg (UnfinishedBase) plus every ingredient's mass
 *   × count (StatPart_UnfinishedThingIngredientsMass).
 * `unit` gives the caravan mass of one ingredient unit. */
export function caravanObjectMassGrams587(p:Pile,version:number,unit:(item:ItemId)=>number|undefined):number|undefined {
 if(!caravanObjectPile587(p,version))return undefined;
 let grams:number;
 if(p.corpse){
  const c=p.corpse,size=bodySizeAtAge(c.species,c.ageTicks??adultAgeTicks(c.species),c.growthTracker?.value);
  grams=Math.round(Math.fround(Math.fround(60*size)*corpseCoverage(c))*1000);
 }else if(p.mechCorpse)grams=Math.round(Math.fround(mechaMass(p.mechCorpse))*1000);
 else{
  const ingredients=workpieceIngredients587(p);if(!ingredients)return undefined;grams=1000;
  for(const i of ingredients){const g=unit(i.item);if(g===undefined||!Number.isSafeInteger(i.quantity)||i.quantity<0)return undefined;grams+=g*i.quantity;}
 }
 return Number.isSafeInteger(grams)&&grams>=0?grams:undefined;
}

/** A corpse that still holds an animal's inventory (a pack animal that died
 * off the map) carries that gear in Core; here the gear has its own owner
 * record, so such a corpse is refused until it is emptied. */
export function caravanObjectSourceReason587(w:Pick<World,'piles'|'packed'>,p:MaterialPile):string|undefined {
 if(!p.corpse)return undefined;const id=p.corpse.animalId;
 return w.piles.some(q=>q.owner.type==='inventory'&&q.owner.pawnId===id)||w.packed.some(q=>q.owner.type==='inventory'&&q.owner.pawnId===id)?'Cette dépouille porte encore un chargement.':undefined;
}

/** A carried corpse keeps ageing at the caravan's tile temperature
 * (Thing.AmbientTemperature, GenTemperature.GetTemperatureAtTile). The anchor
 * keeps its Rare-update and fallout credits, as the map's thermal pass does. */
export function anchoredCorpseRot587(p:MaterialPile,tick:number,rate:number):RotState {
 const next:RotState={...p.rot??{progress:0,atTick:tick},progress:rotAge(p,tick),atTick:tick};
 if(rate===1)delete next.rate;else next.rate=rate;return next;
}

/** A workpiece taken by a caravan leaves its bill: Bill_ProductionWithUft
 * drops its bound thing once the worker is no longer spawned beside it, and the
 * bill can start a new one. The workpiece stays resumable by its author. */
export function detachCaravanObjectBill587(p:MaterialPile,version:number):void {
 if(!caravanObjects587(version)||p.kind!=='unfinished')return;
 for(const work of [p.unfinished,p.gunWork,p.flakWork,p.componentWork,p.smithingWork,p.prostheticWork273,p.artWork])if(work&&work.billId!==undefined){markPileContentWrite379(p);delete work.billId;}
}
