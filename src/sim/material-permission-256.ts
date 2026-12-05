import {isSchema256Or257} from './schema-compatibility-257.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {isColonist} from './affiliation.ts';
import {eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import type {MaterialPile,World} from './types.ts';
type PermissionPile256=Pick<MaterialPile,'apparel'|'weapon'|'eggForbidden'>&{forbidden?:true};
/** One actual permission source per item. Existing apparel/weapon/egg fields
 * retain their historical representation; the new field serves other Things. */
export function materialAllowedForPlayer256(pile:PermissionPile256):boolean {
 return pile.forbidden!==true&&pile.eggForbidden!==true&&pile.apparel?.forbidden!==true&&pile.weapon?.forbidden!==true;
}
export function setMaterialForbidden256(pile:MaterialPile,forbidden:boolean):void {
 markPileContentWrite379(pile);
 if(pile.apparel){if(forbidden)markPileContentWrite379(pile.apparel).forbidden=true;else delete markPileContentWrite379(pile.apparel).forbidden;return;}
 if(pile.weapon){if(forbidden)markPileContentWrite379(pile.weapon).forbidden=true;else delete markPileContentWrite379(pile.weapon).forbidden;return;}
 if(eggSpeciesForItem256(pile.item)){if(forbidden)markPileContentWrite379(pile).eggForbidden=true;else delete markPileContentWrite379(pile).eggForbidden;return;}
 if(forbidden)markPileContentWrite379(pile).forbidden=true;else delete markPileContentWrite379(pile).forbidden;
}
export function validMaterialPermission256(pile:unknown,version:number):boolean {
 if(!pile||typeof pile!=='object')return false;
 const d=Object.getOwnPropertyDescriptor(pile,'forbidden');if(!d)return !('forbidden'in pile);
 if(!isSchema256Or257(version)||!d.enumerable||!Object.hasOwn(d,'value')||d.value!==true)return false;
 for(const key of ['apparel','weapon','eggForbidden','egg'])if(Object.hasOwn(pile,key))return false;
 const item=Object.getOwnPropertyDescriptor(pile,'item');if(!item||!Object.hasOwn(item,'value')||eggSpeciesForItem256(item.value))return false;
 return true;
}
export type MaterialPermissionCommand256={type:'material-forbid';pileId:number;forbidden:boolean};
/** Shared live owner/forced guard for single-item and rectangle transactions. */
export function materialPermissionRefusal256(world:World,pile:MaterialPile,forbidden:boolean):string|undefined {
 const o=pile.owner,owned=o.type==='ground'||(o.type==='pawn'||o.type==='inventory'||o.type==='apparel'||o.type==='equipment')&&world.pawns.some(p=>p.id===o.pawnId&&isColonist(p));
 if(!owned)return 'Bien hors de portée de la colonie.';
 if(forbidden&&pile.apparel?.forced)return 'Retirer la protection du vêtement porté avant de l’interdire.';
 return undefined;
}
/** A player's actual ground/carried Thing. Birth holders cannot be unlocked
 * through an invented ground location or a projection of their contents. */
export function applyMaterialPermission256(world:World,command:MaterialPermissionCommand256):{ok:true}|{ok:false;reason:string} {
 if(!command||typeof command!=='object'||Reflect.ownKeys(command).length!==3||Reflect.ownKeys(command).some(k=>typeof k!=='string'||!['type','pileId','forbidden'].includes(k)||!Object.hasOwn(Object.getOwnPropertyDescriptor(command,k)!,'value')||!Object.getOwnPropertyDescriptor(command,k)!.enumerable))return {ok:false,reason:'Réglage de bien invalide.'};
 if(command.type!=='material-forbid'||!isSchema256Or257(world.schemaVersion)||!Number.isSafeInteger(command.pileId)||typeof command.forbidden!=='boolean')return {ok:false,reason:'Réglage de bien invalide.'};
 const pile=world.piles.find(p=>p.id===command.pileId);if(!pile){
  const pack=world.schemaVersion>=514?world.packed.find(p=>p.minifiedId514===command.pileId||p.minifiedId514!==undefined&&p.building.id===command.pileId):undefined;
  if(!pack)return {ok:false,reason:'Bien indisponible.'};
  const o=pack.owner;if(o.type!=='ground'&&!world.pawns.some(p=>p.id===o.pawnId&&isColonist(p)))return {ok:false,reason:'Bien hors de portée de la colonie.'};
  if(command.forbidden)pack.forbidden514=true;else delete pack.forbidden514;return {ok:true};
 }
 const reason=materialPermissionRefusal256(world,pile,command.forbidden);if(reason)return {ok:false,reason};
 setMaterialForbidden256(pile,command.forbidden);return {ok:true};
}
