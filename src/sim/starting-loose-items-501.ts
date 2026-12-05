import {isApparelItem,newApparelState} from './apparel-rules.ts';
import {isWeaponItem,newWeaponState,WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {STARTING_POSSESSION_ITEMS_501,validStartingPossessionsReceipt501} from './starting-possession-defs-501.ts';
import {STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507,isExtraStartingPossession507,startingPossessionExtraItem507,startingPossessionWeaponStuffs507,type StartingWeaponStuff507} from './starting-loose-content-507.ts';
import {eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import type {StartingPossession501} from './starting-possessions-501.ts';
import type {StartingOriginalRoster256} from './starting-original-roster-256.ts';
import type {MaterialPile,World} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

export interface StartingLooseItemReceipt501 extends StartingPossession501 {readonly id:number;readonly pawnId:number;readonly stuff507?:StartingWeaponStuff507}

function qualityForPossession(def:string):boolean {
 return def==='Apparel_PsychicFoilHelmet'||def==='Bow_Short'||def==='Pila'||def.startsWith('Gun_')||def==='Weapon_GrenadeMolotov'||startingPossessionWeaponStuffs507(def)!==undefined;
}

/** The actual newborn stack, before it joins a pod or cell. The receipt
 * records a selected stuff from 507, never a later reconstruction draw. */
export function newStartingLoosePile501(row:StartingLooseItemReceipt501,owner:MaterialPile['owner'],version:number,quality:WeaponQuality='normal'):MaterialPile|undefined {
 const item=STARTING_POSSESSION_ITEMS_501[row.def]??(version>=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507?startingPossessionExtraItem507(row.def,row.stuff507):undefined);
 if(row.stuff507!==undefined&&(version<STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507||!startingPossessionWeaponStuffs507(row.def)?.includes(row.stuff507)))return;
 if(!item||row.count<1||row.count>ITEM_DEFINITIONS[item].stackLimit||!WEAPON_QUALITIES.includes(quality)||!qualityForPossession(row.def)&&quality!=='normal')return;
 const pile:MaterialPile={id:row.id,item,kind:ITEM_DEFINITIONS[item].kind,quantity:row.count,owner,...freshRot(item,0)};
 if(isApparelItem(item))pile.apparel={...newApparelState(item,undefined,version),quality};
 else if(isWeaponItem(item))pile.weapon={...newWeaponState(item),quality};
 if(eggSpeciesForItem256(item))pile.egg={progress:0,temperatureDamage:0,faction:'wild',atTick:0};
 setMaterialForbidden256(pile,true);
 return pile;
}

/** Consume receipts only for the actual selected group, after its animals.
 * The ordinal is retained for a definition whose Thing cannot be created. */
export function materializeStartingLooseItems501(world:Pick<World,'schemaVersion'|'nextId'>,roster:{selected:readonly Pick<StartingOriginalRoster256['selected'][number],'descriptor'|'pawn'>[]},random:Pick<WorldGenerationRandom,'integer'>,owner:MaterialPile['owner']):Array<{receipt:StartingLooseItemReceipt501;pile:MaterialPile}|undefined> {
 return roster.selected.flatMap(({descriptor,pawn})=>(descriptor.possessions501??[]).map(receipt=>{
  const future=world.schemaVersion>=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507&&isExtraStartingPossession507(receipt.def);
  if(!STARTING_POSSESSION_ITEMS_501[receipt.def]&&!future||receipt.count===0)return undefined;
  if(!Number.isSafeInteger(world.nextId+1))throw Error('Les affaires du départ dépassent leur réserve d’identifiants.');
  const stuffs=future?startingPossessionWeaponStuffs507(receipt.def):undefined;
  const stuff507=stuffs?.[random.integer(0,stuffs.length)];
  const row:StartingLooseItemReceipt501={...receipt,id:world.nextId++,pawnId:pawn.id,...stuff507?{stuff507}:{}};
  const quality=qualityForPossession(row.def)?WEAPON_QUALITIES[random.integer(0,WEAPON_QUALITIES.length)]!:'normal';
  const pile=newStartingLoosePile501(row,owner,world.schemaVersion,quality);
  if(!pile)throw Error('La possession choisie ne correspond pas à sa pile de naissance.');
  return {receipt:row,pile};
 }));
}

export function validStartingLooseItemReceipts501(value:unknown,maximum:number,version=501):value is StartingLooseItemReceipt501[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<1||value.length>maximum||Reflect.ownKeys(value).length!==value.length+1)return false;
 const ids=new Set<number>();
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));
  if(!field?.enumerable||!Object.hasOwn(field,'value')||!field.value||Object.getPrototypeOf(field.value)!==Object.prototype)return false;
  const obj=field.value;
  const stuffed=Object.hasOwn(obj,'stuff507');
  if(Reflect.ownKeys(obj).length!==4+Number(stuffed)||stuffed&&(version<STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507||!Object.getOwnPropertyDescriptor(obj,'stuff507')?.enumerable||!Object.hasOwn(Object.getOwnPropertyDescriptor(obj,'stuff507')!,'value')))return false;
  if(!['id','pawnId','def','count'].every(key=>{const d=Object.getOwnPropertyDescriptor(obj,key);return d?.enumerable&&Object.hasOwn(d,'value');}))return false;
  const {id,pawnId,def,count}=obj;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(pawnId)||pawnId<1||id<=pawnId||ids.has(id)||!validStartingPossessionsReceipt501([{def,count}])||count<1
   ||!(STARTING_POSSESSION_ITEMS_501[def]&&!stuffed||version>=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507&&startingPossessionExtraItem507(def,obj.stuff507)))return false;
  ids.add(id);
 }
 return true;
}
