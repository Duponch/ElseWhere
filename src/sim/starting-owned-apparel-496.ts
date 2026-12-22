import {startPlan655,tribalStart655} from './scenario-start-655.ts';
import {APPAREL,isApparelItem,newApparelState,type ApparelItem} from './apparel-rules.ts';
import {validActiveApparelColor383} from './apparel-active-color-383.ts';
import {apparelCompatible} from './armor.ts';
import {drawStartingApparel53} from './starting-apparel-53.ts';
import {NATIVE_STARTING_HUMAN_SCHEMA_496} from './native-human-identity-256.ts';
import {drawStartingInventory496} from './starting-inventory-496.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {freshRot} from './food-preservation.ts';
import {FACTIONLESS_BIRTH_CHEMICALS_518,type StartingChemical447} from './starting-addictions-447.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {MaterialPile,Pawn} from './types.ts';

const industrial=['synthread-parka','synthread-shirt','synthread-pants','synthread-tshirt'] as const;
const tribal=['cloth-parka','cloth-tribalwear'] as const;
const tribalDrugs=['beer','ambrosia','psychite-tea','smokeleaf-joint'];
const industrialDrugs=[...tribalDrugs,'go-juice','flake','yayo','wake-up'];
const plainData=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype
 &&Reflect.ownKeys(value).every(key=>typeof key==='string'&&(()=>{const d=Object.getOwnPropertyDescriptor(value,key);return !!d?.enumerable&&Object.hasOwn(d,'value');})());

export function makeStartingApparel496(pawn:Pawn,scenario:ClassicScenarioSelection436,random:WorldGenerationRandom,version:number,allocate:()=>number):MaterialPile[] {
 const items:MaterialPile[]=[];
 for(const {item,apparel,wearable} of drawStartingApparel53(scenario,pawn,random,version)){
  const id=allocate();
  if(wearable&&!startPlan655(scenario).naked)items.push({id,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel});
 }
 return items;
}
export function makeStartingInventory496(pawn:Pawn,scenario:ClassicScenarioSelection436,random:WorldGenerationRandom,addictions:readonly StartingChemical447[],allocate:()=>number):MaterialPile[] {
 return drawStartingInventory496(pawn,scenario,random,addictions).map(({item,quantity})=>({
  id:allocate(),item,quantity,kind:ITEM_DEFINITIONS[item].kind,owner:{type:'inventory',pawnId:pawn.id},...freshRot(item,0),
 }));
}

export function validStartingGear496(value:unknown,pawnId:number,version:number,scenario?:ClassicScenarioSelection436):value is MaterialPile[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>3+FACTIONLESS_BIRTH_CHEMICALS_518.length||Reflect.ownKeys(value).length!==value.length+1)return false;
 if(value.length>0&&version<NATIVE_STARTING_HUMAN_SCHEMA_496)return false;
 const ids=new Set<number>(),worn:MaterialPile[]=[],drugs=new Set<string>();
 for(let index=0;index<value.length;index++){
  const field=Object.getOwnPropertyDescriptor(value,String(index));
  if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;
  const pile=field.value as MaterialPile;
  if(!plainData(pile)||!Number.isSafeInteger(pile.id)||pile.id<=pawnId||ids.has(pile.id)
    ||!plainData(pile.owner)||Reflect.ownKeys(pile.owner).length!==2||!('pawnId'in pile.owner)||pile.owner.pawnId!==pawnId)return false;
  ids.add(pile.id);
  if(pile.owner.type==='apparel'){worn.push(pile);continue;}
  if(pile.owner.type!=='inventory'||!(tribalStart655(scenario)?tribalDrugs:industrialDrugs).includes(pile.item)
    ||drugs.has(pile.item)||drugs.size===FACTIONLESS_BIRTH_CHEMICALS_518.length||!Number.isSafeInteger(pile.quantity)||pile.quantity<2||pile.quantity>5||ITEM_DEFINITIONS[pile.item].kind!==pile.kind)return false;
  const rot=freshRot(pile.item,0);
  if(pile.rot!==undefined&&!plainData(pile.rot)||Object.keys(pile).length!==5+Object.keys(rot).length||JSON.stringify(pile.rot)!==JSON.stringify(rot.rot)
    ||!['id','item','quantity','kind','owner'].every(key=>Object.hasOwn(pile,key)))return false;
  drugs.add(pile.item);
 }
 return validStartingWornApparel496(worn,pawnId,version,scenario);
}

/** Worn Things are distinct from the loose recipe stacks in the capsule. */
function validStartingWornApparel496(value:unknown,pawnId:number,version:number,scenario?:ClassicScenarioSelection436):value is MaterialPile[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>3||Reflect.ownKeys(value).length!==value.length+1)return false;
 if(value.length===0)return true;
 if(version<NATIVE_STARTING_HUMAN_SCHEMA_496||scenario!==undefined&&startPlan655(scenario).naked)return false;
 const pool:readonly string[]=tribalStart655(scenario)?tribal:scenario?industrial:[...industrial,...tribal];
 const ids=new Set<number>(),worn:ApparelItem[]=[];
 for(let index=0;index<value.length;index++){
  const field=Object.getOwnPropertyDescriptor(value,String(index));
  if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;
  const pile=field.value as MaterialPile;
  if(!plainData(pile)||Reflect.ownKeys(pile).length!==6
    ||!['id','kind','item','quantity','owner','apparel'].every(key=>{const d=Object.getOwnPropertyDescriptor(pile,key);return !!d?.enumerable&&Object.hasOwn(d,'value');})
    ||!Number.isSafeInteger(pile.id)||pile.id<=pawnId||ids.has(pile.id)||pile.kind!=='apparel'||!isApparelItem(pile.item)||!pool.includes(pile.item)
    ||!plainData(pile.owner)||Reflect.ownKeys(pile.owner).length!==2||pile.owner.type!=='apparel'||pile.owner.pawnId!==pawnId||pile.quantity!==1
    ||!plainData(pile.apparel)||!validActiveApparelColor383(pile.apparel,version)
    ||worn.some(item=>!apparelCompatible(APPAREL[item].coverage,APPAREL[pile.item as ApparelItem].coverage)))return false;
  const expected=Object.entries(newApparelState(pile.item,undefined,version));
  if(Reflect.ownKeys(pile.apparel).length!==expected.length+Number(Object.hasOwn(pile.apparel,'activeColor383'))
    ||expected.some(([key,val])=>!Object.hasOwn(pile.apparel!,key)||(pile.apparel as unknown as Record<string,unknown>)[key]!==val))return false;
  ids.add(pile.id);worn.push(pile.item);
 }
 return true;
}
