import {isApparelItem,newApparelState} from './apparel-rules.ts';
import {isWeaponItem,newWeaponState,WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {STARTING_POSSESSION_ITEMS_501,validStartingPossessionsReceipt501} from './starting-possession-defs-501.ts';
import type {StartingPossession501} from './starting-possessions-501.ts';
import type {StartingOriginalRoster256} from './starting-original-roster-256.ts';
import type {MaterialPile,World} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

export interface StartingLooseItemReceipt501 extends StartingPossession501 {readonly id:number;readonly pawnId:number}

function qualityForPossession(def:string):boolean {
 return def==='Apparel_PsychicFoilHelmet'||def==='Bow_Short'||def==='Pila'||def.startsWith('Gun_')||def==='Weapon_GrenadeMolotov';
}

/** Ordinary, already supported Things without a stuff or minified selector.
 * This is the birth state of each loose stack, before it joins a pod or cell. */
export function newStartingLoosePile501(row:StartingLooseItemReceipt501,owner:MaterialPile['owner'],version:number,quality:WeaponQuality='normal'):MaterialPile|undefined {
 const item=STARTING_POSSESSION_ITEMS_501[row.def];
 if(!item||row.count<1||row.count>ITEM_DEFINITIONS[item].stackLimit||!WEAPON_QUALITIES.includes(quality)||!qualityForPossession(row.def)&&quality!=='normal')return;
 const pile:MaterialPile={id:row.id,item,kind:ITEM_DEFINITIONS[item].kind,quantity:row.count,owner,...freshRot(item,0)};
 if(isApparelItem(item))pile.apparel={...newApparelState(item,undefined,version),quality};
 else if(isWeaponItem(item))pile.weapon={...newWeaponState(item),quality};
 setMaterialForbidden256(pile,true);
 return pile;
}

/** Consume receipts only for the actual selected group, after its animals.
 * The ordinal is retained for a definition whose Thing cannot be created. */
export function materializeStartingLooseItems501(world:Pick<World,'schemaVersion'|'nextId'>,roster:{selected:readonly Pick<StartingOriginalRoster256['selected'][number],'descriptor'|'pawn'>[]},random:Pick<WorldGenerationRandom,'integer'>,owner:MaterialPile['owner']):Array<{receipt:StartingLooseItemReceipt501;pile:MaterialPile}|undefined> {
 return roster.selected.flatMap(({descriptor,pawn})=>(descriptor.possessions501??[]).map(receipt=>{
  if(!STARTING_POSSESSION_ITEMS_501[receipt.def]||receipt.count===0)return undefined;
  if(!Number.isSafeInteger(world.nextId+1))throw Error('Les affaires du départ dépassent leur réserve d’identifiants.');
  const row:StartingLooseItemReceipt501={...receipt,id:world.nextId++,pawnId:pawn.id};
  const quality=qualityForPossession(row.def)?WEAPON_QUALITIES[random.integer(0,WEAPON_QUALITIES.length)]!:'normal';
  const pile=newStartingLoosePile501(row,owner,world.schemaVersion,quality);
  if(!pile)throw Error('La possession choisie ne correspond pas à sa pile de naissance.');
  return {receipt:row,pile};
 }));
}

export function validStartingLooseItemReceipts501(value:unknown,maximum:number):value is StartingLooseItemReceipt501[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<1||value.length>maximum||Reflect.ownKeys(value).length!==value.length+1)return false;
 const ids=new Set<number>();
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));
  if(!field?.enumerable||!Object.hasOwn(field,'value')||!field.value||Object.getPrototypeOf(field.value)!==Object.prototype||Reflect.ownKeys(field.value).length!==4)return false;
  const obj=field.value;
  if(!['id','pawnId','def','count'].every(key=>{const d=Object.getOwnPropertyDescriptor(obj,key);return d?.enumerable&&Object.hasOwn(d,'value');}))return false;
  const {id,pawnId,def,count}=obj;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(pawnId)||pawnId<1||id<=pawnId||ids.has(id)||!validStartingPossessionsReceipt501([{def,count}])||count<1||!STARTING_POSSESSION_ITEMS_501[def])return false;
  ids.add(id);
 }
 return true;
}
