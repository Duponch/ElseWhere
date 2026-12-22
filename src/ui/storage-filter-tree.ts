import { ITEM_DEFINITIONS, type ItemId } from '../sim/items';
import { isAnimalMeat } from '../sim/biome-items';
import { isRangedWeaponItem } from '../sim/equipment-rules';
import {COOKING_FERTILIZED_EGGS_353,COOKING_UNFERTILIZED_EGGS_353} from '../sim/cooking-ingredients-353';
import {KIBBLE_VEGETABLE_INPUTS} from '../sim/fodder-recipes';
import type { StorageFilters } from '../sim/types';
import {SPECIAL_FILTER_LABELS_660,specialFilterCanMatch660,type SpecialFilter660} from '../sim/special-filters-660';

/** Furniture is a real storage permission, but has no mechanical ItemId. */
export type StorageLeafId=ItemId|'furniture';
export interface StorageFilterNode {id:string;label:string;children?:readonly StorageFilterNode[];item?:StorageLeafId;
  /** ThingCategoryDef.childSpecialFilters, listed first inside the category. */
  special?:readonly SpecialFilter660[]}
const entries=Object.entries(ITEM_DEFINITIONS) as [ItemId,(typeof ITEM_DEFINITIONS)[ItemId]][];
const leaves=(accept:(id:ItemId,kind:string)=>boolean):StorageFilterNode[]=>entries
  .filter(([id,def])=>accept(id,def.kind)).map(([id,def])=>({id,label:def.label,item:id}));
const branch=(id:string,label:string,children:readonly StorageFilterNode[],special?:readonly SpecialFilter660[]):StorageFilterNode=>({id,label,children,...special?{special}:{}});
const kind=(name:string)=>leaves((_id,k)=>k===name);
const rawPlantFood=new Set<ItemId>(KIBBLE_VEGETABLE_INPUTS.filter(id=>id!=='hay'));
const fertilizedEggs=new Set<ItemId>(COOKING_FERTILIZED_EGGS_353);
const unfertilizedEggs=new Set<ItemId>(COOKING_UNFERTILIZED_EGGS_353);

/** Only the supported catalogue is displayed. A leaf occurs exactly once. */
export const STORAGE_FILTER_TREE:readonly StorageFilterNode[]=[
  branch('foods','Aliments',[
    branch('meals','Plats',leaves((id,k)=>k==='food'&&(id.endsWith('-meal')||id==='pemmican'||id==='legacy-portion'))),
    branch('raw-food','Aliments crus',[
      branch('meat','Viandes crues',leaves(isAnimalMeat)),
      branch('vegetarian','Végétaux',leaves(id=>rawPlantFood.has(id))),
      branch('animal-products','Produits animaliers',[
        ...leaves(id=>id==='milk'||id==='insect-jelly'),
        branch('fertilized-eggs','Œufs fécondés',leaves(id=>fertilizedEggs.has(id))),
        branch('unfertilized-eggs','Œufs non fécondés',leaves(id=>unfertilizedEggs.has(id))),
      ]),
    ]),
    branch('animal-food','Fourrage',leaves(id=>id==='hay'||id==='kibble')),
    ...leaves(id=>id==='chocolate'),
  ]),
  branch('manufactured','Produits manufacturés',[
    branch('medicines','Médicaments',kind('medicine')),
    branch('drugs','Drogues',leaves((id,k)=>k==='drug'||id==='healer-mech-serum'||id==='resurrector-mech-serum')),
    branch('mortar-shells','Obus de mortier',kind('shell')),
    branch('prostheses','Prothèses',kind('prosthesis')),
    branch('brewing-products','Brassage',leaves(id=>id==='wort'||id==='beer')),
    branch('brewing-plants','Matières végétales',leaves(id=>id==='hops'||id==='dye'||id==='psychoid-leaves'||id==='smokeleaf-leaves')),
    branch('textiles','Textiles',[
      branch('leathers','Cuirs',leaves((id,k)=>k==='textile'&&id!=='cloth'&&!id.endsWith('-wool')&&id!=='devilstrand'&&id!=='synthread'&&id!=='hyperweave')),
      branch('wools','Laines',leaves(id=>id.endsWith('-wool'))),
      // Schema 358: devilstrand is a fabric, next to cloth.
      ...leaves(id=>id==='cloth'||id==='devilstrand'||id==='synthread'||id==='hyperweave'),
    ]),
    ...leaves((_id,k)=>k==='component'||k==='advanced-component'||k==='chemfuel'||k==='neutroamine'),
  ]),
  branch('raw-resources','Ressources brutes',[
    branch('stone-blocks','Blocs de pierre',kind('blocks')),
    ...leaves((_id,k)=>['jade','steel','gold','uranium','plasteel','silver','wood'].includes(k)),
  ]),
  branch('plants','Plantes déracinées',kind('plant')),
  branch('objects','Objets',[
    branch('unfinished','Inachevé',kind('unfinished')),branch('books','Livres',kind('book')),
    branch('artifacts','Artefacts',leaves(id=>id==='psychic-animal-pulser'||id==='psychic-soothe-pulser')),
    ...leaves((id,k)=>k==='ai-core'||k==='neurotrainer'||id==='skull'||id==='techprof-subpersona-core'),
  ],['unfinished']),
  branch('weapons','Armes',[
    branch('ranged','Armes à distance',leaves((id,k)=>k==='weapon'&&isRangedWeaponItem(id))),
    branch('melee','Armes de mêlée',leaves((id,k)=>k==='weapon'&&!isRangedWeaponItem(id))),
  ],['weapon-smeltable','weapon-non-smeltable','weapon-burnable','weapon-non-burnable','weapon-biocoded','weapon-non-biocoded']),
  branch('apparel','Vêtements',[
    branch('armor','Armures',[
      branch('armor-headgear','Casques',leaves(id=>id==='flak-helmet'||id==='recon-helmet'||id==='marine-helmet')),
      ...leaves(id=>id==='flak-vest'||id==='flak-jacket'||id==='recon-armor'||id==='marine-armor'),
    ]),
    branch('apparel-misc','Divers',leaves((id,k)=>k==='apparel'&&id!=='recon-armor'&&id!=='flak-vest'&&id!=='flak-jacket'&&id!=='flak-helmet'&&id!=='recon-helmet'&&id!=='marine-helmet'&&id!=='marine-armor')),
  ],['apparel-smeltable','apparel-non-smeltable','apparel-burnable','apparel-non-burnable','apparel-clean','apparel-tainted']),
  branch('buildings','Constructions',[{id:'furniture',label:'Constructions emballées',item:'furniture'}]),
  branch('chunks','Morceaux',[
    branch('stone-chunks','Morceaux de roches',leaves((id,k)=>k==='chunk'&&id!=='legacy-chunk')),
    ...leaves(id=>id==='legacy-chunk'),
  ]),
  branch('corpses','Cadavres',[
    branch('human-corpses','Cadavres d’humanoïdes',leaves(id=>id==='human-corpse'),['corpse-colonist','corpse-stranger']),
    branch('animal-corpses','Carcasses d’animaux',leaves((id,k)=>k==='corpse'&&id!=='human-corpse')),
    branch('mech-corpses','Carcasses de mécanoïdes',kind('mech-corpse')),
  ],['corpse-large']),
];

const searchText=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
const wholeSpecials=new WeakMap<StorageFilterNode,readonly SpecialFilter660[]>();
/** The special filters a category itself lists: those some kind it may hold can
 * match (Listing_TreeThingFilter.CalculateHiddenSpecialFilters). */
export function storageNodeSpecials660(node:StorageFilterNode,fixedAllows?:(item:StorageLeafId)=>boolean):readonly SpecialFilter660[] {
  if(!node.special)return [];
  const known=fixedAllows?undefined:wholeSpecials.get(node);if(known)return known;
  const items=storageNodeLeaves(node).filter((leaf):leaf is ItemId=>leaf!=='furniture'&&(!fixedAllows||fixedAllows(leaf)));
  const found=node.special.filter(filter=>items.some(item=>specialFilterCanMatch660(filter,item)));
  if(!fixedAllows)wholeSpecials.set(node,found);
  return found;
}
/** ThingCategoryDef.DescendantSpecialThingFilterDefs: ticking a category ticks them all. */
export function storageBranchSpecials660(node:StorageFilterNode,fixedAllows?:(item:StorageLeafId)=>boolean):readonly SpecialFilter660[] {
  return [...storageNodeSpecials660(node,fixedAllows),...(node.children??[]).flatMap(child=>child.children?storageBranchSpecials660(child,fixedAllows):[])];
}
const catalogueIndex=new WeakMap<StorageFilterNode,{leaves:readonly StorageLeafId[];label:string;id:string}>();
function indexCatalogueLeaves(node:StorageFilterNode):readonly StorageLeafId[] {
  const leaves=Object.freeze<StorageLeafId[]>(node.item?[node.item]:(node.children??[]).flatMap(indexCatalogueLeaves));
  catalogueIndex.set(node,{leaves,label:searchText(node.label),id:searchText(node.id)});
  return leaves;
}
export const STORAGE_LEAVES:readonly StorageLeafId[]=STORAGE_FILTER_TREE.flatMap(indexCatalogueLeaves);
export const storageNodeLeaves=(node:StorageFilterNode):readonly StorageLeafId[]=>
  catalogueIndex.get(node)?.leaves??(node.item?[node.item]:(node.children??[]).flatMap(storageNodeLeaves));
export function storageTreeSelection(filters:StorageFilters,items?:Partial<Record<ItemId,boolean>>):Set<StorageLeafId>{
  return new Set(STORAGE_LEAVES.filter(id=>id==='furniture'?filters.furniture===true:
    filters[ITEM_DEFINITIONS[id].kind]===true&&(items===undefined||items[id]===true)));
}
export function storageTreePermissions(selected:ReadonlySet<StorageLeafId>):{filters:StorageFilters;items:Partial<Record<ItemId,boolean>>|undefined}{
  const filters:StorageFilters={wood:false,food:false},items:Partial<Record<ItemId,boolean>>={};
  for(const id of STORAGE_LEAVES)if(selected.has(id)){
    if(id==='furniture')filters.furniture=true;
    else {filters[ITEM_DEFINITIONS[id].kind]=true;items[id]=true;}
  }
  // Category-only policies need no whitelist repeated on every zone cell.
  // A partial kind requires the whitelist to cover all selected kinds, because
  // the historical acceptance rule intersects categories with this one map.
  const partial=entries.some(([id,definition])=>filters[definition.kind]===true&&!selected.has(id));
  return {filters,items:partial?items:undefined};
}
export function storageNodeState(node:StorageFilterNode,selected:ReadonlySet<StorageLeafId>):'none'|'all'|'mixed'{
  const ids=storageNodeLeaves(node),count=ids.filter(id=>selected.has(id)).length;
  return count===0?'none':count===ids.length?'all':'mixed';
}
export function setStorageNode(node:StorageFilterNode,selected:Set<StorageLeafId>,allowed:boolean):void{
  for(const id of storageNodeLeaves(node))if(allowed)selected.add(id);else selected.delete(id);
}
/** Search is a view: matching a category displays its whole subtree. */
export function storageSearchNodes(query:string):ReadonlySet<string>{
  const visible=new Set<string>(),needle=searchText(query.trim());
  function visit(node:StorageFilterNode,parentMatch:boolean):boolean{
    const indexed=catalogueIndex.get(node)!;
    const own=parentMatch||indexed.label.includes(needle)||indexed.id.includes(needle);
    let child=false;for(const next of node.children??[])if(visit(next,own))child=true;
    const special=node.special?.some(filter=>searchText(SPECIAL_FILTER_LABELS_660[filter].label).includes(needle));
    if(own||child||special){visible.add(node.id);return true;}return false;
  }
  for(const node of STORAGE_FILTER_TREE)visit(node,false);return visible;
}
