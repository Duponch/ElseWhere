import {METAL_KNIFE_ITEM_DEFINITIONS_502,isNewMetalKnife502,metalKnifeFacts502} from './metal-knife-content-502.ts';
import {NEOLITHIC_WEAPONS_403,isNeolithicWeapon403,neolithicWeapon403,type NeolithicWeapon403} from './neolithic-weapons-403.ts';
import {isBreachAxe402,BREACH_AXES_402,breachAxeLabel402,breachAxeStuff402,type BreachAxe402} from './breach-axe-402.ts';
import {ORDNANCE_402,ORDNANCE_ITEMS_402,isOrdnance402,type Ordnance402} from './ordnance-402.ts';
import {FIREARM_ITEMS_401,FIREARMS_401,isFirearm401,type Firearm401} from './firearms-401.ts';
import {LONGSWORD_ITEMS_270,isLongswordItem270,longswordLabel270,longswordMaxHitPoints270,type LongswordItem270} from './longsword-content-270.ts';
import {SPEAR_ITEMS_272,isSpearItem272,spearLabel272,spearMaxHitPoints272,type SpearItem272} from './spear-content-272.ts';
import type { MaterialPile,Pawn,World } from './types.ts';
import {pileIndex,pileIndexMismatch,verifyPileIndex} from './pile-index.ts';
import type { ItemId } from './items.ts';
import {MACE_ITEMS_269,isMaceItem269,maceLabel269,maceMaxHitPoints269,type MaceItem269} from './mace-content-269.ts';

export const WEAPON_QUALITIES=['awful','poor','normal','good','excellent','masterwork','legendary'] as const;
export type WeaponQuality=typeof WEAPON_QUALITIES[number];
const MELEE_QUALITY_FACTORS=Object.freeze([.8,.9,1,1.1,1.2,1.45,1.65]);
export const weaponMeleeQualityFactor=(quality:WeaponQuality):number=>MELEE_QUALITY_FACTORS[WEAPON_QUALITIES.indexOf(quality)]!;
export const QUALITY_LABELS:Readonly<Record<WeaponQuality,string>>={awful:'déplorable',poor:'médiocre',normal:'normal',good:'bon',excellent:'excellent',masterwork:'chef-d’œuvre',legendary:'légendaire'};
export interface WeaponState {quality:WeaponQuality;hitPoints:number;forbidden?:true;biocode495?:import('./weapon-biocoding-495.ts').WeaponBiocode495;/** Schema 561: Core CompArt of an Excellent or better weapon (weapon-art-561.ts). */art561?:import('./art-provenance-391.ts').ArtProvenance}
export type EquipmentAction='equip'|'drop'|'wear'|'remove'|'use-neurotrainer'|'use-pulser'|'use-artifact411';
export interface EquipmentTask {itemId:number;action:EquipmentAction|'dress'|'administer640'|'stock657';progress:number;duration?:number;automatic?:true;
  /** Schema 657, 'stock657' only: how many of the pile go into the inventory (personal-stock-657.ts). */
  count?:number;
  /** Schema 633, 'dress' only: the person dressed and the stage (dress-633.ts).
   * Schema 640, 'administer640': the patient and the stage (administer-drug-640.ts). */
  targetId?:number;phase?:'pickup'|'carry'|'dress'|'administer'}
export type EquipmentCommand={type:'order-equipment';pawnId:number;itemId:number;action:EquipmentAction;queue:boolean}
  |{type:'weapon-permission';itemId:number;allowed:boolean}
  |{type:'apparel-permission';itemId:number;allowed:boolean}|{type:'forget-weapon';pawnId:number};
/** The first equipment pile of this pawn in array order (pile index inside a simulation step). */
export function equippedWeapon(world:World,pawn:Pawn):MaterialPile|undefined {
  const index=Number.isInteger(pawn.id)?pileIndex(world):undefined;
  if(index&&!verifyPileIndex)return index.equipment.get(pawn.id);
  const found=world.piles.find(p=>p.owner.type==='equipment'&&p.owner.pawnId===pawn.id);
  if(index&&index.equipment.get(pawn.id)!==found)pileIndexMismatch('equipped weapon');
  return found;
}
const longswordLabels270=Object.fromEntries(LONGSWORD_ITEMS_270.map(item=>[item,longswordLabel270(item)])) as Record<LongswordItem270,string>;
const maceLabels269=Object.fromEntries(MACE_ITEMS_269.map(item=>[item,maceLabel269(item)])) as Record<MaceItem269,string>;
const spearLabels272=Object.fromEntries(SPEAR_ITEMS_272.map(item=>[item,spearLabel272(item)])) as Record<SpearItem272,string>;
const firearmLabels401=Object.fromEntries(FIREARM_ITEMS_401.map(item=>[item,FIREARMS_401[item].label])) as Record<Firearm401,string>;
const breachAxeLabels402=Object.fromEntries(BREACH_AXES_402.map(item=>[item,breachAxeLabel402(item)])) as Record<BreachAxe402,string>;
const ordnanceLabels402=Object.fromEntries(ORDNANCE_ITEMS_402.map(item=>[item,ORDNANCE_402[item].label])) as Record<Ordnance402,string>;
const neolithicLabels403=Object.fromEntries(NEOLITHIC_WEAPONS_403.map(item=>[item,neolithicWeapon403(item).label])) as Record<NeolithicWeapon403,string>;
const classicWeaponLabels436={'jade-knife':'Couteau en jade'} as const;
const metalKnifeLabels502=Object.fromEntries(Object.entries(METAL_KNIFE_ITEM_DEFINITIONS_502).map(([item,def])=>[item,def.label])) as Record<import('./metal-knife-content-502.ts').NewMetalKnifeItem502,string>;
export const WEAPON_LABELS=Object.freeze({...metalKnifeLabels502,...classicWeaponLabels436,...neolithicLabels403,...firearmLabels401,...ordnanceLabels402,...breachAxeLabels402,'elephant-tusk':'Défense d’éléphant','thrumbo-horn':'Corne de thrumbo',revolver:'Revolver','bolt-action-rifle':'Fusil à verrou','plasteel-knife':'Couteau en plastacier','emp-launcher':'Lanceur EMP','short-bow':'Arc court','pump-shotgun':'Fusil à pompe','recurve-bow':'Arc recourbé',greatbow:'Grand arc',pila:'Pila',autopistol:'Pistolet automatique','machine-pistol':'Pistolet-mitrailleur','chain-shotgun':'Fusil à chaîne','heavy-smg':'Mitraillette lourde',lmg:'Fusil-mitrailleur','assault-rifle':'Fusil d’assaut','sniper-rifle':'Fusil de précision',...maceLabels269,...longswordLabels270,...spearLabels272});
export type WeaponItem=keyof typeof WEAPON_LABELS;
export type RangedWeaponItem='revolver'|'bolt-action-rifle'|'emp-launcher'|'short-bow'|'pump-shotgun'|'recurve-bow'|'greatbow'|'pila'|'autopistol'|'machine-pistol'|'chain-shotgun'|'heavy-smg'|'lmg'|'assault-rifle'|'sniper-rifle'|Firearm401|Ordnance402;
export const isWeaponItem=(item:unknown):item is WeaponItem=>typeof item==='string'&&Object.hasOwn(WEAPON_LABELS,item);
export const isRangedWeaponItem=(item:unknown):item is RangedWeaponItem=>item==='revolver'||item==='bolt-action-rifle'||item==='emp-launcher'||item==='short-bow'||item==='pump-shotgun'||item==='recurve-bow'||item==='greatbow'||item==='pila'||item==='autopistol'||item==='machine-pistol'||item==='chain-shotgun'||item==='heavy-smg'||item==='lmg'||item==='assault-rifle'||item==='sniper-rifle'||isFirearm401(item)||isOrdnance402(item);
export const weaponMaxHitPoints=(item:ItemId):number=>item==='elephant-tusk'||item==='thrumbo-horn'?150:isNeolithicWeapon403(item)?neolithicWeapon403(item).hitPoints:isBreachAxe402(item)?breachAxeStuff402(item).hitPoints:isSpearItem272(item)?spearMaxHitPoints272(item):isLongswordItem270(item)?longswordMaxHitPoints270(item):isMaceItem269(item)?maceMaxHitPoints269(item):isNewMetalKnife502(item)?metalKnifeFacts502(item).hitPoints:item==='jade-knife'?50:item==='plasteel-knife'?280:isWeaponItem(item)?100:0;
export const weaponLabel=(pile:MaterialPile):string=>pile.item==='elephant-tusk'||pile.item==='thrumbo-horn'?WEAPON_LABELS[pile.item]:`${WEAPON_LABELS[pile.item as WeaponItem]??'Arme'} (${QUALITY_LABELS[pile.weapon?.quality??'normal']})${pile.weapon?.biocode495?' · biométrique':''}`;
export const newWeaponState=(item:WeaponItem='revolver'):WeaponState=>({quality:'normal',hitPoints:weaponMaxHitPoints(item)});
