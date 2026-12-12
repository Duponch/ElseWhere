import {isApparelItem,newApparelState} from './apparel-rules.ts';
import {isWeaponItem,newWeaponState,WEAPON_QUALITIES,type WeaponQuality} from './equipment-rules.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {STARTING_POSSESSION_ITEMS_501,validStartingPossessionsReceipt501} from './starting-possession-defs-501.ts';
import {STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507,isExtraStartingPossession507,startingPossessionExtraItem507,startingPossessionWeaponStuffs507,type StartingWeaponStuff507} from './starting-loose-content-507.ts';
import {eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import {STARTING_LOOSE_APPAREL_SCHEMA_512,drawStartingLooseApparelColor512,isStartingLooseApparel512,startingLooseApparelColorRequired512,startingLooseApparelItem512,startingLooseApparelStuffs512,validStartingLooseApparelColor512,type StartingApparelStuff512} from './starting-loose-apparel-512.ts';
import type {ActiveApparelColor383} from './apparel-active-color-383.ts';
import type {StartingPossession501} from './starting-possessions-501.ts';
import type {MaterialPile,World} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import {STARTING_BOOK_SCHEMA_513,startingBookItem513,generateStartingBook513,validStartingBook513,copyStartingBook513} from './starting-books-513.ts';
import {materializeStartingPackedPossession514,type StartingPackedFurniture514,type StartingPackedReceipt514} from './starting-packed-content-514.ts';
import {startingBookBirth518,type BookBirthRoster518,type StartingBookOwnerChanges522} from './starting-book-birth-518.ts';
import type {BookState} from './book-state-295.ts';

export interface StartingLooseItemReceipt501 extends StartingPossession501 {readonly id:number;readonly pawnId:number;readonly stuff507?:StartingWeaponStuff507;readonly stuff512?:StartingApparelStuff512;readonly color512?:ActiveApparelColor383;readonly book513?:BookState}

function qualityForPossession(def:string):boolean {
 return def==='Apparel_PsychicFoilHelmet'||def==='Bow_Short'||def==='Pila'||def.startsWith('Gun_')||def==='Weapon_GrenadeMolotov'||startingPossessionWeaponStuffs507(def)!==undefined||isStartingLooseApparel512(def)||startingBookItem513(def)!==undefined;
}

/** Core draws a quality only for a Thing with CompQuality, and a grenade has
 * none. Pods saved before 12 December 2026 may still hold one: they stay
 * readable above, and the opening gives the molotovs back their plain state. */
const drawsQuality=(def:string):boolean=>def!=='Weapon_GrenadeMolotov'&&qualityForPossession(def);

/** The actual newborn stack, before it joins a pod or cell. The receipt
 * records a selected stuff from 507, never a later reconstruction draw. */
export function newStartingLoosePile501(row:StartingLooseItemReceipt501,owner:MaterialPile['owner'],version:number,quality:WeaponQuality=row.book513?.quality??'normal'):MaterialPile|undefined {
 const item=STARTING_POSSESSION_ITEMS_501[row.def]??(version>=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507?startingPossessionExtraItem507(row.def,row.stuff507):undefined)
  ??(version>=STARTING_LOOSE_APPAREL_SCHEMA_512?startingLooseApparelItem512(row.def,row.stuff512):undefined)
  ??(version>=STARTING_BOOK_SCHEMA_513?startingBookItem513(row.def):undefined);
 const book=startingBookItem513(row.def);
 if(book&&(!validStartingBook513(row.book513,row.def,version)||quality!==row.book513.quality||row.count!==1||Object.hasOwn(row,'stuff507')||Object.hasOwn(row,'stuff512')||Object.hasOwn(row,'color512'))||!book&&Object.hasOwn(row,'book513'))return;
 if(row.stuff507!==undefined&&(version<STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507||!startingPossessionWeaponStuffs507(row.def)?.includes(row.stuff507)))return;
 if(Object.hasOwn(row,'stuff512')&&(version<STARTING_LOOSE_APPAREL_SCHEMA_512||!startingLooseApparelItem512(row.def,row.stuff512)||Object.hasOwn(row,'stuff507')))return;
 if(Object.hasOwn(row,'color512')&&(version<STARTING_LOOSE_APPAREL_SCHEMA_512||!validStartingLooseApparelColor512(row.def,row.stuff512,row.color512)))return;
 if(startingLooseApparelColorRequired512(row.def,row.stuff512)&&!Object.hasOwn(row,'color512'))return;
 if(!item||row.count<1||row.count>ITEM_DEFINITIONS[item].stackLimit||!WEAPON_QUALITIES.includes(quality)||!qualityForPossession(row.def)&&quality!=='normal')return;
 const pile:MaterialPile={id:row.id,item,kind:ITEM_DEFINITIONS[item].kind,quantity:row.count,owner,...freshRot(item,0)};
 if(isApparelItem(item))pile.apparel={...newApparelState(item,undefined,version),quality,...row.color512?{activeColor383:{...row.color512}}:{}};
 else if(isWeaponItem(item))pile.weapon={...newWeaponState(item),quality};
 if(book)pile.book=copyStartingBook513(row.book513!);
 if(eggSpeciesForItem256(item))pile.egg={progress:0,temperatureDamage:0,faction:'wild',atTick:0};
 setMaterialForbidden256(pile,true);
 return pile;
}

/** Consume receipts only for the actual selected group, after its animals.
 * The ordinal is retained for a definition whose Thing cannot be created. */
export type StartingLooseBirth501={receipt:StartingLooseItemReceipt501;pile:MaterialPile}|{receipt:StartingPackedReceipt514;packed:StartingPackedFurniture514};
type LoosePossessionWorld=Partial<Pick<World,'research'|'tick'|'gameProfile'|'climate'>>&{readonly schemaVersion:number;nextId:number};
type LoosePossessionRoster=Partial<BookBirthRoster518>&Pick<BookBirthRoster518,'selected'>;
export function materializeStartingLooseItems501(world:LoosePossessionWorld,roster:LoosePossessionRoster,random:Pick<WorldGenerationRandom,'integer'>&Partial<Pick<WorldGenerationRandom,'value'>>,owner:MaterialPile['owner'],bookOwners?:StartingBookOwnerChanges522):Array<StartingLooseBirth501|undefined> {
 let bookBirth:ReturnType<typeof startingBookBirth518>|undefined;
 return roster.selected.flatMap(({descriptor,pawn})=>(descriptor.possessions501??[]).map(receipt=>{
  const packed=materializeStartingPackedPossession514(world,receipt,pawn.id,random);
  if(packed)return packed;
  const future=world.schemaVersion>=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507&&isExtraStartingPossession507(receipt.def);
  const apparel=world.schemaVersion>=STARTING_LOOSE_APPAREL_SCHEMA_512&&isStartingLooseApparel512(receipt.def);
  const book=world.schemaVersion>=STARTING_BOOK_SCHEMA_513?startingBookItem513(receipt.def):undefined;
  if(!STARTING_POSSESSION_ITEMS_501[receipt.def]&&!future&&!apparel&&!book||receipt.count===0)return undefined;
  if(!Number.isSafeInteger(world.nextId+1))throw Error('Les affaires du départ dépassent leur réserve d’identifiants.');
  const stuffs=future?startingPossessionWeaponStuffs507(receipt.def):undefined;
  const stuff507=stuffs?.[random.integer(0,stuffs.length)];
  const apparelStuffs=apparel?startingLooseApparelStuffs512(receipt.def):undefined;
  const stuff512=apparelStuffs?.[random.integer(0,apparelStuffs.length)];
  const row:StartingLooseItemReceipt501={...receipt,id:world.nextId++,pawnId:pawn.id,...stuff507?{stuff507}:{},...stuff512?{stuff512}:{}};
  const color512=stuff512?drawStartingLooseApparelColor512(row.def,stuff512,()=>{
   if(!random.value)throw Error('Le flux de couleur de la possession est absent.');return random.value();
  }):undefined;
  const colored:StartingLooseItemReceipt501=color512?{...row,color512}:row;
  const quality=drawsQuality(row.def)?WEAPON_QUALITIES[random.integer(0,WEAPON_QUALITIES.length)]!:'normal';
  if(book&&world.schemaVersion>=518&&roster.factions&&roster.reserves&&roster.relatives&&roster.relationships&&roster.worldPawns){
   bookBirth??=startingBookBirth518(world,{...roster,factions:roster.factions,reserves:roster.reserves,relatives:roster.relatives,
    relationships:roster.relationships,worldPawns:roster.worldPawns},bookOwners);
  }
  const born:StartingLooseItemReceipt501=book?{...colored,book513:generateStartingBook513(book,row.id,quality,world,
   bookBirth?bookBirth.names(descriptor.nameContext):descriptor.nameContext,bookBirth?.context)}:colored;
  const pile=newStartingLoosePile501(born,owner,world.schemaVersion,quality);
  if(!pile)throw Error('La possession choisie ne correspond pas à sa pile de naissance.');
  return {receipt:born,pile};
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
  const apparel=Object.hasOwn(obj,'stuff512'),colored=Object.hasOwn(obj,'color512'),book=Object.hasOwn(obj,'book513');
  if(Reflect.ownKeys(obj).length!==4+Number(stuffed)+Number(apparel)+Number(colored)+Number(book)||stuffed&&apparel||book&&(stuffed||apparel||colored)
   ||stuffed&&version<STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507||(apparel||colored)&&version<STARTING_LOOSE_APPAREL_SCHEMA_512
   ||book&&version<STARTING_BOOK_SCHEMA_513
   ||!['stuff507','stuff512','color512','book513'].filter(key=>Object.hasOwn(obj,key)).every(key=>{const d=Object.getOwnPropertyDescriptor(obj,key)!;return d.enumerable&&Object.hasOwn(d,'value');}))return false;
  if(!['id','pawnId','def','count'].every(key=>{const d=Object.getOwnPropertyDescriptor(obj,key);return d?.enumerable&&Object.hasOwn(d,'value');}))return false;
  const {id,pawnId,def,count}=obj;
  if(!Number.isSafeInteger(id)||!Number.isSafeInteger(pawnId)||pawnId<1||id<=pawnId||ids.has(id)||!validStartingPossessionsReceipt501([{def,count}])||count<1
   ||!(STARTING_POSSESSION_ITEMS_501[def]&&!stuffed&&!apparel&&!book||version>=STARTING_EXTRA_LOOSE_ITEMS_SCHEMA_507&&!apparel&&!book&&startingPossessionExtraItem507(def,obj.stuff507)
    ||version>=STARTING_LOOSE_APPAREL_SCHEMA_512&&!stuffed&&!book&&startingLooseApparelItem512(def,obj.stuff512)
    ||book&&count===1&&validStartingBook513(obj.book513,def,version))
   ||colored&&!validStartingLooseApparelColor512(def,obj.stuff512,obj.color512)
   ||startingLooseApparelColorRequired512(def,obj.stuff512)&&!colored)return false;
  ids.add(id);
 }
 return true;
}
