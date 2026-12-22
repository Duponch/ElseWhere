/** Schema 654: the furniture, works of art, books, people and animals of a
 * foreign settlement's post, as Core 1.6 (facts read from
 * `TraderKinds_Base_Outlander.xml`, `TraderKinds_Base_Neolithic.xml` and the
 * decompiled `StockGenerator_*`, `StockGeneratorUtility`, `TradeUtility`,
 * `CompQuality.PostPostGeneratedForTrader`; rewritten here).
 *
 * Core order of the lines this module draws, all on one private stream so that
 * no earlier draw of the stock moves:
 * - Books (`StockGenerator_Category`): 2 defs, -2~1 copies each, uniform;
 *   the outlander post adds one Schematic (1~1);
 * - BuildingsFurniture: 3~4 defs out of 32, 1~2 copies each;
 * - Art (`StockGenerator_MarketValue`, tag Art): 5~10 single works, defs by
 *   the selection curve of their market value;
 * - Television (tag): 1~2 defs, 1~2 copies; Telescope 0~1;
 * - Slaves: only if a roll does not exceed the population intent, then -1~2;
 * - Animals: farm and pet races, 2~4 kinds and 3~8 animals (outlander),
 *   3~4 kinds and 2~4 animals of wildness at most 0.70 (neolithic), a farm
 *   mating pair, species that bear the tile's temperature.
 * The neolithic post sells no building; it only buys works of art.
 * `TryMakeForStock` makes one thing per unit when the def has a stuff, drawn
 * by commonality (`GenStuff.RandomStuffByCommonalityFor`), of trader quality,
 * minified; its art comes from the outsider context.
 *
 * Sale prices: `SellPriceFactor` is 0.70 for furniture, televisions and the
 * telescope (`BuildingBase`) and 1.10 for the works of the Art category. */
import {structureRoomMarketValue} from './room-market-value.ts';
import {constructionMaterials,validConstructionMaterial} from './construction-materials.ts';
import {isArtMaterial,isArtRecipe,ART_MATERIALS} from './art-rules.ts';
import {isElectrical} from './power-rules.ts';
import {isShelfKind,newShelfStorage,shelfCellCount} from './shelf-storage.ts';
import {furnitureBecomesArt558} from './furniture-art-558.ts';
import {outsiderArtInscription570} from './weapon-art-kind-561.ts';
import {integer,random,select,traderQuality} from './trade-stock.ts';
import {sculptureTradeUnitPrice} from './trade-prices.ts';
import {generateNovelBook295,generateStudyBook391,type StudyBookItem391} from './book-state-295.ts';
import {TRADER_ANIMAL_RACES_407} from './trader-animal-facts-407.ts';
import {isTradeAnimal407,type AnimalStockConfig407} from './trader-animals-407.ts';
import type {PostKind631} from './commercial-goods-631.ts';
import type {CommercialStockPile} from './commercial-state.ts';
import {POST_BOOKS_654,type PostPack654} from './post-extras-state-654.ts';
import type {Structure,StructureKind,World} from './types.ts';

/** The 32 defs of the BuildingsFurniture category a trader can sell; `false`
 * marks the four lamps, which have no stuff, `true` those with a quality. */
export const POST_FURNITURE_654:readonly StructureKind[]=Object.freeze(['animal-bed','animal-sleeping-box','armchair','bed','bedroll','double-bedroll','billiards-table','bookcase','small-bookcase',
  'chess-table','couch','dining-chair','double-bed','dresser','end-table','flood-light','game-of-ur-board','hospital-bed','flower-pot','poker-table','royal-bed','shelf','small-shelf','standing-lamp','stool',
  'sun-lamp','table','table-square','table-long','table-large','urn','wall-lamp'] as StructureKind[]);
export const POST_TELEVISIONS_654:readonly StructureKind[]=Object.freeze(['tube-television','flatscreen-television','megascreen-television'] as StructureKind[]);
export const POST_ART_654:readonly StructureKind[]=Object.freeze(['small-sculpture','large-sculpture','grand-sculpture'] as StructureKind[]);
export const EXOTIC_BUILDINGS_654:readonly StructureKind[]=Object.freeze(['psychic-emanator','vanometric-power-cell','infinite-chemreactor'] as StructureKind[]);
const NO_STUFF:ReadonlySet<string>=new Set(['flood-light','standing-lamp','sun-lamp','wall-lamp','telescope',...POST_TELEVISIONS_654,...EXOTIC_BUILDINGS_654]);
const NO_QUALITY:ReadonlySet<string>=new Set([...NO_STUFF,'bookcase','small-bookcase','shelf','small-shelf','urn']);
/** `stuffProps.commonality` of every Core stuff a furniture or a sculpture can take. */
export const STUFF_COMMONALITY_654:Readonly<Record<string,number>>=Object.freeze({silver:.05,gold:.02,steel:1,plasteel:.05,wood:1,uranium:.05,jade:.05,
  'sandstone-blocks':.2,'granite-blocks':.2,'limestone-blocks':.2,'slate-blocks':.2,'marble-blocks':.2,
  cloth:1.4,synthread:.15,devilstrand:.2,hyperweave:.1,'sheep-wool':.24,'alpaca-wool':.12,'megasloth-wool':.12,'muffalo-wool':.12,'bison-wool':.12,
  plainleather:.2,'dog-leather':.075,'wolf-leather':.075,'panthera-fur':.075,camelhide:.05,bluefur:.025,'bear-leather':.05,'guinea-pig-fur':.025,humanleather:.0025,'pig-leather':.05,
  'light-leather':.25,'bird-leather':.1,'chinchilla-fur':.025,foxfur:.075,'lizard-leather':.075,'elephant-leather':.025,'heavy-fur':.025,'rhinoceros-leather':.025,thrumbofur:.0025,patchleather:.075});

/** StuffCategories of a kind, as far as this game's own recipes admit them. */
export function stockStuffs654(kind:StructureKind,version:number):readonly string[] {
  const all:readonly string[]=isArtRecipe(kind)?ART_MATERIALS.filter(m=>isArtMaterial(m,version)):constructionMaterials(kind).filter(m=>validConstructionMaterial(kind,m,version));
  return all.filter(m=>Object.hasOwn(STUFF_COMMONALITY_654,m));
}
function drawStuff(kind:StructureKind,version:number,state:{rng:number}):string {
  const pool=stockStuffs654(kind,version);if(!pool.length)return 'steel';
  let ticket=random(state)*pool.reduce((n,m)=>n+STUFF_COMMONALITY_654[m]!,0);
  for(const m of pool)if((ticket-=STUFF_COMMONALITY_654[m]!)<0)return m;
  return pool[pool.length-1]!;
}
/** One minified building of a trader's stock. Takes its identities (the inner
 * building, the package, the cells of a shelf) from `ids`. */
export function makeStockPack654(kind:StructureKind,state:{rng:number},version:number,seed:number,ids:{nextId:number}):PostPack654 {
  const material=NO_STUFF.has(kind)?'steel':drawStuff(kind,version,state),quality=NO_QUALITY.has(kind)?undefined:traderQuality(state);
  const id=ids.nextId++,minifiedId514=ids.nextId++;
  const building={id,kind,x:0,z:0,orientation:0,footprint:'standard',material,...quality?{quality}:{}} as Structure;
  if(isElectrical(kind))building.power={on:false,parentId:null} as Structure['power'];
  if(kind==='flower-pot')building.flower={allowSow:true} as Structure['flower'];
  if(isShelfKind(kind)){const cells:number[]=[];for(let i=shelfCellCount(kind);i>0;i--)cells.push(ids.nextId++);building.shelf=newShelfStorage(cells,version,kind);}
  if(isArtRecipe(kind)||furnitureBecomesArt558(version,kind,quality))building.art={inscription391:outsiderArtInscription570(seed,id)} as Structure['art'];
  return {building,minifiedId514};
}
/** Weight of a work of art: the curve reads the def's value, of its default stuff (wood) and normal quality. */
let artPoolCache:{kind:StructureKind;value:number}[]|undefined;
// Read at the first draw: the prices and this module import each other.
const artPool=():{kind:StructureKind;value:number}[]=>artPoolCache??=POST_ART_654.map(kind=>({kind,value:structureRoomMarketValue({id:1,kind,x:0,z:0,orientation:0,footprint:'standard',material:'wood',quality:'normal'} as Structure)}));
export function drawArtKind654(state:{rng:number}):StructureKind {const pool=artPool(),drawn=select(state,pool);return pool.find(a=>a===drawn)!.kind;}
/** StockGenerator_Category / Tag: `defs` distinct defs, uniform, `copies` each. */
export function drawPackLine654(pool:readonly StructureKind[],defs:readonly [number,number],copies:readonly [number,number],state:{rng:number}):StructureKind[] {
  const left=[...pool],out:StructureKind[]=[];
  for(let k=integer(state,defs[0],defs[1]);k>0&&left.length;k--){
    const kind=left.splice(Math.min(left.length-1,Math.floor(random(state)*left.length)),1)[0]!;
    for(let n=integer(state,copies[0],copies[1]);n>0;n--)out.push(kind);
  }
  return out;
}
/** The books of a post, each its own copy on its own identity. */
export function drawPostBooks654(kind:PostKind631,state:{rng:number},world:Pick<World,'research'|'schemaVersion'>,ids:{nextId:number}):CommercialStockPile[] {
  const left=[...POST_BOOKS_654],items:(typeof POST_BOOKS_654[number])[]=[];
  for(let k=2;k>0;k--){
    const item=left.splice(Math.min(left.length-1,Math.floor(random(state)*left.length)),1)[0]!;
    for(let n=integer(state,-2,1);n>0;n--)items.push(item);
  }
  if(kind==='outlander')items.push('schematic');
  return items.map(item=>{
    const id=ids.nextId++,draw=()=>random(state);
    return {id,item,kind:'book',quantity:1,book:item==='novel'?generateNovelBook295(id,draw):generateStudyBook391(item as StudyBookItem391,id,draw,world)};
  });
}
/** Every minified building of an outlander post, in Core's order. */
export function drawPostPacks654(kind:PostKind631,state:{rng:number},version:number,seed:number,ids:{nextId:number}):PostPack654[] {
  if(kind!=='outlander')return [];
  const kinds:StructureKind[]=[...drawPackLine654(POST_FURNITURE_654,[3,4],[1,2],state)],make=(k:StructureKind)=>makeStockPack654(k,state,version,seed,ids);
  const packs=kinds.map(make);
  for(let n=integer(state,5,10);n>0;n--)packs.push(make(drawArtKind654(state)));
  for(const k of drawPackLine654(POST_TELEVISIONS_654,[1,2],[1,2],state))packs.push(make(k));
  for(let n=integer(state,0,1);n>0;n--)packs.push(make('telescope'));
  return packs;
}

/** StockGenerator_Animals and StockGenerator_Slaves of the two posts. */
export const POST_ANIMALS_654:Readonly<Record<PostKind631,AnimalStockConfig407>>=Object.freeze({
  outlander:{kindCount:[2,4],count:[3,8],maxWildness:1,sold:['AnimalFarm','AnimalPet'],pairs:['AnimalFarm']},
  neolithic:{kindCount:[3,4],count:[2,4],maxWildness:.7,sold:['AnimalFarm','AnimalPet'],pairs:['AnimalFarm']},
});
const POST_ANIMAL_BUY_TAGS_654:readonly string[]=['AnimalUncommon','AnimalExotic'];
export const POST_SLAVES_654:readonly [number,number]=[-1,2];
/** TraderKindDef.WillTrade for an animal race at a post: sold or bought tags, within the wildness limit. */
export function postWillTradeAnimal654(kind:PostKind631,species:unknown):boolean {
  if(!isTradeAnimal407(species))return false;
  const facts=TRADER_ANIMAL_RACES_407[species],tags:readonly string[]=facts.tags;
  return facts.wildness<=POST_ANIMALS_654[kind].maxWildness&&[...POST_ANIMALS_654[kind].sold,...POST_ANIMAL_BUY_TAGS_654].some(t=>tags.includes(t));
}
/** TraderKindDef.WillTrade for the inner building of a package at a post. */
export function postWillTradeBuilding654(kind:PostKind631,building:StructureKind):boolean {
  return POST_ART_654.includes(building)||kind==='outlander'&&(building==='telescope'||POST_FURNITURE_654.includes(building)||POST_TELEVISIONS_654.includes(building));
}
/** Core `SellPriceFactor` of a minified building: Buildings_Art.xml 1.10, BuildingBase 0.70. */
export const buildingSellFactor654=(kind:string):number=>isArtRecipe(kind)?1.1:.7;
/** GetPricePlayerBuy / GetPricePlayerSell of a minified building, `settlement`
 * adding the two points of `TradePriceImprovementOffsetForPlayer`. */
export function packTradeUnitPrice654(building:Structure,direction:'buy'|'sell',improvement:number,settlement=false):number|undefined {
  return sculptureTradeUnitPrice(structureRoomMarketValue(building),direction,improvement,buildingSellFactor654(building.kind),settlement?.02:0);
}
/** The same for a person or an animal, whose sell factor is 1. */
export const settlementPawnPrice654=(value:number,direction:'buy'|'sell',improvement:number):number|undefined=>sculptureTradeUnitPrice(value,direction,improvement,1,.02);
