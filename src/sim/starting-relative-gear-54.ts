import {APPAREL,newApparelState,type ApparelItem} from './apparel-rules.ts';
import {apparelMaximum525} from './apparel-durability-525.ts';
import {apparelCompatible} from './armor.ts';
import {drawManufacturedApparelColor383} from './apparel-active-color-383.ts';
import {partMissing} from './injury-state.ts';
import {drawStartingInventory496} from './starting-inventory-496.ts';
import {freshRot} from './food-preservation.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {makeStartingApparelCatalogue518,type StartingApparelPair518,type StartingApparelFamily518} from './starting-apparel-catalogue-518.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259,type WorldFactionDef256} from './world-faction-catalog.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {MaterialPile,Pawn} from './types.ts';

export const STARTING_RELATIVE_GEAR_SCHEMA_500=500;
export type StartingRelativeKind54='Colonist'|'Tribesperson';
type RelativeGearRandom54=Pick<WorldGenerationRandom,'value'|'float'|'integerValue'|'integer'>;
type Pair54=StartingApparelPair518;
export interface RelativeGearProjection54 {item:ApparelItem;coreMaximum:number;catalogueMaximum:number}
export interface RelativeApparelBirth54 {item:ApparelItem;apparel:ReturnType<typeof newApparelState>;maximum:number;wearable:boolean}
const f=Math.fround;
// Stable definition order breaks equal-price ties, including Pants/T-shirt.
const families:readonly StartingApparelFamily518[]=[
 ['tribalwear',60,1800,100,true,true,true,false],['parka',80,8000,180,true,false,false,true],
 ['pants',40,1600,100,false,true,false,false],['tshirt',40,1600,100,true,false,true,false],['shirt',45,2700,100,true,false,true,false],
];
const catalogue:readonly Pair54[]=makeStartingApparelCatalogue518(families);
function requireFaction(faction:WorldFactionDef256):void {
 const definition=WORLD_FACTION_DEFINITIONS_256[faction];
 if(!definition||definition.player||!definition.humanlike)throw Error('Relative gear requires its actual nonplayer human faction');
}
function choose(entries:readonly Pair54[],random:RelativeGearRandom54):Pair54|undefined {
 let selected=entries[0];if(!selected)return;
 let sum=selected.commonality;
 for(const candidate of entries.slice(1)){
  const combined=f(sum+candidate.commonality);
  if(random.float(0,combined)>=sum)selected=candidate;
  sum=combined;
 }
 return selected;
}
function accepted(selected:readonly Pair54[],money:number,female:boolean,attempt:number,random:RelativeGearRandom54):boolean {
 if(attempt<10&&random.value()<f(.85)){
  const target=random.float(.45,.8),total=f(selected.reduce((sum,pair)=>sum+pair.price,0));
  if(total<f(money*target))return false;
 }
 if(attempt<20&&random.value()<f(.97)&&!selected.some(pair=>pair.torso))return false;
 if(attempt<30&&random.value()<f(.8)&&selected.some(pair=>pair.coat)&&!selected.some(pair=>pair.shirt))return false;
 return attempt>=80||selected.some(pair=>pair.legs)&&(!female||selected.some(pair=>pair.torso));
}

/** Sibling's adult NonPlayer request keeps the child's PawnKind, not the
 * receiving faction's usual combat kind. Both kinds ignore seasons and have
 * normal, full-condition gear; only the real faction's stuff filter changes.
 * Naked/NoPossessions are PlayerStarter scenario effects and do not run here.
 * A dead/downed original still runs this stage and keeps its actual holders.
 * Maxima are exposed separately because some historical catalogue HP differ. */
export function drawStartingRelativeApparel54(pawn:Pick<Pawn,'appearance'|'health'|'traits'>,kind:StartingRelativeKind54,faction:WorldFactionDef256,random:RelativeGearRandom54,version:number):RelativeApparelBirth54[] {
 requireFaction(faction);
 if(kind!=='Colonist'&&kind!=='Tribesperson')throw Error('Relative gear lost its original PawnKind');
 const tribe=kind==='Tribesperson',money=tribe?200:random.float(350,600);
 random.value(); // Headgear's direct comparison reads even its zero endpoint.
 random.integerValue();
 const ancient=faction==='Ancients'||faction==='AncientsHostile';
 const candidates=catalogue.filter(pair=>pair.price<=money&&(tribe?pair.item.endsWith('-tribalwear')||pair.item.endsWith('-parka'):!pair.item.endsWith('-tribalwear'))
  &&(!ancient||pair.material==='synthread'||pair.material==='hyperweave'));
 let selected:Pair54[]=[];
 for(let attempt=0;;attempt++){
  selected=[];let available=[...candidates],remaining=money;
  while(!pawn.traits?.includes('nudist')&&random.value()>=f(.1)){
   const next=choose(available,random);if(!next)break;
   selected.push(next);remaining=f(remaining-next.price);
   available=available.filter(pair=>pair.price<=remaining&&selected.every(old=>apparelCompatible(APPAREL[old.item].coverage,APPAREL[pair.item].coverage)));
  }
  if(accepted(selected,money,pawn.appearance?.sex==='female',attempt,random))break;
 }
 return selected.map(pair=>{
  const color=drawManufacturedApparelColor383(pair.item,()=>random.value()),apparel=newApparelState(pair.item,undefined,version);
  if(color)apparel.activeColor383=color;
  return {item:pair.item,maximum:pair.maximum,apparel,wearable:APPAREL[pair.item].coverage.parts.some(part=>!pawn.health||!partMissing(pawn.health,part))};
 });
}

/** Birth-owned Things, in creation order. Allocate even an unwearable piece,
 * then generate inventory from accepted clinical hediff order. The caller
 * transfers these same items to the relative's real WorldPawn holder. */
export function makeStartingRelativeGear54(pawn:Pawn,kind:StartingRelativeKind54,faction:WorldFactionDef256,random:RelativeGearRandom54,addictions:readonly StartingChemical447[],version:number,allocate:()=>number):{items:MaterialPile[];adaptations:RelativeGearProjection54[]} {
 const items:MaterialPile[]=[],adaptations:RelativeGearProjection54[]=[];
 for(const birth of drawStartingRelativeApparel54(pawn,kind,faction,random,version)){
  const id=allocate(),catalogueMaximum=apparelMaximum525(birth.item,birth.apparel);
  if(birth.maximum!==catalogueMaximum)adaptations.push({item:birth.item,coreMaximum:birth.maximum,catalogueMaximum});
  if(birth.wearable)items.push({id,item:birth.item,kind:'apparel',quantity:1,owner:{type:'apparel',pawnId:pawn.id},apparel:birth.apparel});
 }
 for(const {item,quantity} of drawStartingInventory496(pawn,kind==='Tribesperson'?'lost-tribe':'crashlanded',random,addictions,WORLD_FACTION_TECH_LEVEL_259[faction])){
  items.push({id:allocate(),item,quantity,kind:ITEM_DEFINITIONS[item].kind,owner:{type:'inventory',pawnId:pawn.id},...freshRot(item,0)});
 }
 return {items,adaptations};
}
