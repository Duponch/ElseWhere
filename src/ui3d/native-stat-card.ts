import {isAncientMonumentKind256} from '../sim/ancient-monument-props-256';
import {isApparelItem} from '../sim/apparel-rules';
import {isRangedWeaponItem,isWeaponItem} from '../sim/equipment-rules';
import {STRUCTURE_DEFINITIONS} from '../sim/definitions';
import {ITEM_DEFINITIONS,type ItemId} from '../sim/items';
import {PRODUCTION_RECIPES,isRecipeProduct,recipeHasProducts,type ProductionRecipe} from '../sim/production-recipes';
import {SCHEMA_VERSION,type MaterialPile,type Structure,type World} from '../sim/types';
import {buildingLabels} from '../ui/building-labels';
import {constructionToolObject} from '../ui/construction-material-presentation';
import {itemInformation} from '../ui/item-information';
import {factsWithStats,statFacts} from '../ui/stats/info-facts';
import {RECOVERY,itemStats,sampleItem} from '../ui/stats/item-stats';
import {structureStats} from '../ui/stats/structure-stats';
import {buildingDescription,buildingTitle,itemDescription,itemTitle} from '../lore/lore-text';
import type {NativeControl,NativePage,NativeUiActions} from './native-contract';
import {buildNativeInfoCard,type NativeInfoFact,type NativeInfoSource,type NativeInfoView} from './native-info-card';

/** Rows that a statistic states under another name: mass, pile limit, armor and insulation. */
const givenByStats=(fact:{category:string;label:string})=>fact.category==='Protection'||fact.category==='Isolation'||fact.label==='Masse unitaire'||fact.label==='Limite de pile';
export function itemFacts(world:World,pile:MaterialPile):NativeInfoFact[] {
  return factsWithStats(itemStats(pile,world.schemaVersion),itemInformation(pile,world).rows.filter(fact=>!givenByStats(fact)).map((fact,index)=>({id:`item-information-${index}`,category:fact.category,label:fact.label,value:fact.value,explanation:fact.description})));
}
export const itemInfoIcon=(pile:MaterialPile):string=>pile.weapon?'sword':pile.apparel?'shirt':'information';
/** Dialog_InfoCard on a definition: a catalogue item, nothing of the colony. */
export function itemCard(item:ItemId,world?:World,actual?:Partial<MaterialPile>):NativeInfoSource {
  const pile={...sampleItem(item),...actual} as MaterialPile;
  return {id:`inspect-stat-${item}-info`,title:itemTitle(item,ITEM_DEFINITIONS[item].label),description:itemDescription(item),icon:itemInfoIcon(pile),facts:statFacts(itemStats(pile,world?.schemaVersion??SCHEMA_VERSION))};
}
export const hasBuildingCard=(kind:string):kind is Structure['kind']=>Object.hasOwn(STRUCTURE_DEFINITIONS,kind);
export function buildingCard(object:{kind:Structure['kind'];material?:Structure['material']},world?:World):NativeInfoSource {
  // GenStuff.DefaultStuffFor: a monument has no value without its material.
  const material=object.material??(isAncientMonumentKind256(object.kind)?constructionToolObject(object.kind).material:undefined);
  const sample={id:-1,x:0,z:0,...object,...material?{material}:{}} as Structure;
  return {id:`inspect-stat-${object.kind}-info`,title:buildingTitle(object.kind,buildingLabels[object.kind]),description:buildingDescription(object.kind),icon:object.kind,facts:statFacts(structureStats(undefined,sample,world?.schemaVersion??SCHEMA_VERSION))};
}
/** GenStuff.DefaultStuffFor: the material shown for a thing made of a chosen one. */
const DEFAULT_STUFF={melee:['steel-','plasteel-'],apparel:['cloth-','plainleather-','steel-'],other:['wood-','steel-','plasteel-','granite-']} as const;
/** What a recipe makes, in its default material; undefined when it only
 * recovers or destroys. */
export function recipeProduct(recipe:ProductionRecipe):ItemId|undefined {
  if(!PRODUCTION_RECIPES[recipe]||RECOVERY.test(recipe)||!recipeHasProducts(recipe))return;
  const products=(Object.keys(ITEM_DEFINITIONS) as ItemId[]).filter(item=>isRecipeProduct(recipe,item));
  const first=products[0];if(!first)return;
  for(const stuff of DEFAULT_STUFF[isApparelItem(first)?'apparel':isWeaponItem(first)&&!isRangedWeaponItem(first)?'melee':'other']){const found=products.find(item=>item.startsWith(stuff));if(found)return found;}
  return first;
}

export type StatCardHost=Pick<NativeUiActions,'showPage'>;
/** Widgets.InfoCardButton anywhere but on the inspected object: its own
 * window above the list, closed without touching the list below. */
export function openStatCard(host:StatCardHost,source:NativeInfoSource):void {
  const view:NativeInfoView={section:'stats',query:''};let current:NativePage;
  const show=()=>{
    const page=buildNativeInfoCard(source,view,{search:value=>{view.query=value;view.selected=undefined;show();return true;},select:id=>{view.selected=id;show();},section:section=>{view.section=section;show();},back:()=>current.onClose?.()});
    // The window stack owns the closing of a page that does not claim it.
    current={...page,onClose:undefined,closeOwnsNavigation:undefined};host.showPage(current);
  };
  show();
}
export function infoControl(id:string,label:string,host:StatCardHost,source:()=>NativeInfoSource|undefined):NativeControl {
  return {id:`${id}-info`,label:'i',hint:`Informations : ${label}`,onActivate:()=>{const card=source();if(card)openStatCard(host,card);}};
}
