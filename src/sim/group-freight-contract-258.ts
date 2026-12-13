import {isSchema298OrLater} from './schema-compatibility-257.ts';
import {validAiCorePile298} from './victory-content-save-298.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import type {PreparingGroup} from './group-capture.ts';
import type {MaterialPile,World} from './types.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {groupCaravanUnitMass256,groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {validatePackedFurnitureRecords} from './furniture-transfer-save.ts';
import {CARAVAN_DRUGS_SCHEMA_584} from './caravan-drugs-584.ts';
import {caravanObjectItem587,caravanObjectPile587} from './caravan-objects-587.ts';
import {caravanHumanCorpses595} from './schema-595.ts';
export {groupPackedMassGrams258} from './group-freight-mass-258.ts';
/** Mass and admission are separate: known historical plant/corpse masses do not
 * extend the new regular freight selection to another gameplay domain. */
export function groupFreightUnitMass258(pile:MaterialPile,version:number):number|undefined {
 return groupCaravanPileMass256(pile,true,version);
}
export function regularGroupFreight258(pile:MaterialPile,version:number):boolean {
 if(pile.kind==='ai-core'||pile.item==='ai-core')return validAiCorePile298(pile,version);
 if(pile.item==='novel'||pile.kind==='book'||'book'in pile)return groupCaravanPileMass256(pile,true,version)!==undefined;
 // Schema 595: a human corpse with its dead person (its mass needs the map
 // its person lies on, checked by the formation source reason).
 if(pile.item==='human-corpse')return caravanHumanCorpses595(version)&&pile.kind==='corpse'&&pile.quantity===1&&!!pile.humanCorpse&&!pile.corpse;
 // Schema 587: the actual corpse or workpiece record decides, with its mass.
 if(caravanObjectItem587(pile.item,version))return caravanObjectPile587(pile,version)&&groupCaravanPileMass256(pile,true,version)!==undefined;
 return regularGroupFreightItem258(pile.item,version);
}
export function regularGroupFreightItem258(item:ItemId,version:number):boolean {
 if(item==='ai-core')return isSchema298OrLater(version);
 if(item==='human-corpse')return caravanHumanCorpses595(version);
 if(caravanObjectItem587(item,version))return true;
 if(item==='textbook'||item==='schematic')return version>=391;
 if(item==='novel')return (version===295||(version===296||isCorePhysicalSchema297(version)));
 if(isProstheticItem273(item))return isSchema273OrLater(version)&&groupCaravanUnitMass256(item,true,version)!==undefined;
 if(item==='hops'||item==='wort'||item==='beer')return version>=265&&groupCaravanUnitMass256(item,true,version)!==undefined;
 // CaravanFormingUtility.AllReachableColonyItems: every haulable Item. From
 // schema 584 drugs, dyes, shells, artifacts and neurotrainers join the list.
 if(version>=CARAVAN_DRUGS_SCHEMA_584&&['drug','dye','shell','artifact','neurotrainer'].includes(ITEM_DEFINITIONS[item].kind))return groupCaravanUnitMass256(item,true,version)!==undefined;
 return version>=258&&['medicine','component','advanced-component','weapon','apparel','blocks','gold','plasteel','uranium','jade','chemfuel','neutroamine','textile','wood','steel','chunk'].includes(ITEM_DEFINITIONS[item].kind)&&groupCaravanUnitMass256(item,true,version)!==undefined;
}
/** A historical source reference is not another owner: full pickup keeps its ID.
 * Food receipts retain their historical consumption rules. New ordinary freight
 * receipts stay bound to their actual original/split object until departure. */
export function validLoadedGroupFreight258(g:PreparingGroup,piles:ReadonlyMap<number,MaterialPile>,version:number):boolean {
 if(version<258||g.travelPreparation!==true)return true;
 const seen=new Set<number>();
 for(let i=0;i<g.cursor;i++){
  const line=g.manifest[i]!;if(line.item==='ai-core'&&(!isSchema298OrLater(version)||line.quantity!==1||line.carriedPileId!==line.pileId))return false;if(!regularGroupFreightItem258(line.item,version))continue;
  if(line.carriedPileId===undefined||seen.has(line.carriedPileId))return false;seen.add(line.carriedPileId);
  const pile=piles.get(line.carriedPileId),holder=line.deliveredToAnimal?line.animalCarrierId:line.carrierId;
  if(!pile||pile.item!==line.item||pile.quantity!==line.quantity||pile.owner.type!=='inventory'||pile.owner.pawnId!==holder||(pile.kind==='book'||line.item==='ai-core'||caravanObjectItem587(line.item,version))&&!regularGroupFreight258(pile,version))return false;
 }
 return true;
}
/** Full existing furniture validator, with literal inner pose and current ground
 * owner coordinates. Never fabricate a miniature World or clamp the building. */
export function validGroupFreightPack258(pack:PackedFurniture,w:Pick<World,'width'|'height'|'tick'|'nextId'>,version:number):boolean {
 return groupPackedMassGrams258(pack,version)!==undefined&&validatePackedFurnitureRecords([pack],w,version,new Set()).length===0;
}
