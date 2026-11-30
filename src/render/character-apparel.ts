import {packStartingApparelTint256,startingApparelTintHex256} from '../sim/starting-apparel-color-256';
import {activeApparelColorHex383} from '../sim/apparel-active-color-383';
import {GARMENT_ITEMS_402,type WarVeil402,type Robe402,CLOTH_MASK_ITEMS,type ClothMaskItem,GARMENT_ITEMS312,TRIBAL_HEADDRESS_ITEMS_400,type TribalHeaddressItem400,HOOD_ITEMS_399,type HoodItem399,HAT_ITEMS353,DEVILSTRAND_BASE_APPAREL_358,type GarmentItem312,type HatItem353,type DevilstrandBaseApparel358} from '../sim/apparel-definitions';
import { APPAREL,apparelLabel,type ApparelItem } from '../sim/apparel-rules';
import {isSmithingApparel267} from '../sim/smithing-apparel-267';
import {itemCargoKind} from './item-presentation';
import {TEXTILE_APPAREL_ITEMS308,type TextileApparelItem308} from '../sim/textile-apparel-308';
import {SPECIAL_APPAREL_ITEMS_383,type SpecialApparelItem383} from '../sim/special-textiles-383';
import type { World,MaterialPile } from '../sim/types';
import {TSHIRT_PAINT_OUTFIT} from './human-tailoring';

const activeColor383=(p:MaterialPile|undefined)=>p?.apparel?.activeColor383?activeApparelColorHex383(p.apparel.activeColor383):undefined;
const garmentColor=(p:MaterialPile|undefined)=>p?activeColor383(p)??APPAREL[p.item as ApparelItem].color:undefined;

export function visibleHairMask(hair:number,headgear:number,hood=false):number {
  if(hood||headgear===4)return 0;
  // Every open rim retains the three pieces authored entirely below it.
  return headgear===0?hair:hair&((1<<6)|(1<<8)|(1<<9));
}

const shieldProjections396=new WeakMap<ReadonlyMap<number,readonly MaterialPile[]>,MaterialPile[]>();
const noShields396:readonly MaterialPile[]=Object.freeze([]);
export const projectedShieldPieces396=(apparel:ReadonlyMap<number,readonly MaterialPile[]>):readonly MaterialPile[]=>shieldProjections396.get(apparel)??noShields396;

/** One snapshot projection for map and portraits; no render-owned inventory. */
export function apparelProjection(world:World):ReadonlyMap<number,readonly MaterialPile[]> {
  const result=new Map<number,MaterialPile[]>();
  let shields:MaterialPile[]|undefined;
  for(const pile of world.piles)if(pile.owner.type==='apparel'){
    if(pile.item==='shield-belt')(shields??=[]).push(pile);
    const list=result.get(pile.owner.pawnId)??[];list.push(pile);result.set(pile.owner.pawnId,list);
  }
  if(shields)shieldProjections396.set(result,shields);
  return result;
}
export function apparelAppearance(pieces:readonly MaterialPile[]=[]) {
  const family=(name:string)=>pieces.find(p=>APPAREL[p.item as ApparelItem]?.family===name);
  const tuque=pieces.find(p=>{const f=APPAREL[p.item as ApparelItem]?.family;return f==='tuque'||f==='hood'||f==='tribal-headdress'||f==='war-veil';}),vest=pieces.find(p=>p.item==='flak-vest');
  const mask=family('cloth-mask')??pieces.find(p=>p.item==='wood-war-mask'||APPAREL[p.item as ApparelItem]?.family==='war-veil');
  const hat=family('cowboy-hat')??family('bowler-hat');
  const shirt=family('shirt')??family('tshirt'),tribal=family('tribalwear'),pants=pieces.find(p=>p.item==='flak-pants')??family('pants'),outer=family('duster')??family('parka')??family('jacket')??family('robe');
  const plate=pieces.find(p=>isSmithingApparel267(p.item)&&p.item.endsWith('-plate-armor'));
  const simple=pieces.find(p=>isSmithingApparel267(p.item)&&p.item.endsWith('-simple-helmet'));
  const recon=pieces.find(p=>p.item==='recon-armor'||p.item==='marine-armor'),top=plate??recon??outer??tribal??shirt,definition=top?APPAREL[top.item as ApparelItem]:undefined;
  const topColor=garmentColor(top),shirtColor=garmentColor(shirt??tribal),outerColor=garmentColor(outer),hatColor=garmentColor(simple??hat??tuque??pieces.find(p=>p.item==='psychic-foil-helmet'||p.item==='marine-helmet'||p.item==='recon-helmet'||p.item==='flak-helmet'||p.item==='plasteel-flak-helmet'));
  const vestActive=vest?.apparel?.activeColor383,vestTint=vestActive??vest?.apparel?.birthColor;
  const pantsTint=pants?.apparel?.activeColor383??pants?.apparel?.birthColor;
  const pantsColor=pantsTint?activeColor383(pants)??startingApparelTintHex256(pantsTint):garmentColor(pants);
  const jacket=!!outer&&APPAREL[outer.item as ApparelItem].family==='jacket';
  const vestVisible=!!vest&&(!outer||APPAREL[outer.item as ApparelItem].family==='duster')&&!plate&&!recon;
  return {marine:top?.item==='marine-armor',...(mask?{maskColor:garmentColor(mask)}:{}),shirt:!!shirt,tribal:!!tribal,jacket,tshirt:!!shirt&&APPAREL[shirt.item as ApparelItem].family==='tshirt',
    vest:vestVisible,
    helmet:!!simple||pieces.some(p=>p.item==='psychic-foil-helmet'||p.item==='flak-helmet'||p.item==='plasteel-flak-helmet'||p.item==='recon-helmet'||p.item==='marine-helmet'),
    plateArmor:!!plate,simpleHelmet:!!simple,simpleHelmetColor:simple?hatColor??APPAREL[simple.item as ApparelItem].color:undefined,
    simpleHelmetMaterial:simple?SIMPLE_HELMET_ITEMS267.indexOf(simple.item as typeof SIMPLE_HELMET_ITEMS267[number])+1:0,
    plasteelHelmet:pieces.some(p=>p.item==='plasteel-flak-helmet'),
    reconHelmet:pieces.some(p=>p.item==='recon-helmet'||p.item==='marine-helmet'),tuque:tuque?(tuque.item==='cloth-tuque'?1:2):0,
    // Schema 353: cowboy hat 1, bowler hat 2, in its material's colour.
    hat353:hat?(APPAREL[hat.item as ApparelItem].family==='cowboy-hat'?1:2):0,hatColor353:hat?hatColor??APPAREL[hat.item as ApparelItem].color:undefined,
    silhouette:plate?6:recon?5:outer?(definition!.family==='parka'||definition!.family==='jacket'?4:3):tribal?2:shirt?(definition?.family==='tshirt'?TSHIRT_PAINT_OUTFIT:1):0,
    pants:pants?(pants.item==='flak-pants'?(pantsTint?(pantsTint.r===Math.fround(.62)?9:10):8):(['cloth','light-leather','plainleather','bluefur','camelhide','muffalo-wool','foxfur'].indexOf(legacyPantsMaterial308(APPAREL[pants.item as ApparelItem].material??'cloth'))+1)):0,
    ...(vestVisible&&vestTint?{vestTintCode:packStartingApparelTint256(vestTint),vestTintColor:vestActive?activeApparelColorHex383(vestActive):startingApparelTintHex256(vestTint)}:{}),
    ...(shirtColor===undefined?{}:{shirtColor383:shirtColor}),...(outerColor===undefined?{}:{outerColor383:outerColor}),...(pantsColor===undefined?{}:{pantsColor383:pantsColor}),...(hatColor===undefined?{}:{hatColor383:hatColor}),...(recon?{reconColor383:garmentColor(recon)}:{}),
    color:topColor??definition?.color,signature:pieces.map(p=>p.item+(p.apparel?.birthColor?':'+Object.values(p.apparel.birthColor).join(','):'')+(p.apparel?.activeColor383?':active:'+Object.values(p.apparel.activeColor383).join(','):'')).sort().join(' '),description:pieces.map(apparelLabel).join(', ')||'Aucun vêtement équipé'};
}
export function apparelHeadgearCode(look:ReturnType<typeof apparelAppearance>):number {
  return look.simpleHelmet?10:look.reconHelmet?4:look.helmet?2:look.tuque===2?8:look.tuque===1?6:look.hat353===1?12:look.hat353===2?14:0;
}
/** Stable material order used by the legacy equipment codes and the catalogue. */
export const SIMPLE_HELMET_ITEMS267=['steel-simple-helmet','plasteel-simple-helmet','uranium-simple-helmet','silver-simple-helmet','gold-simple-helmet'] as const;
export const SIMPLE_HELMET_COLORS267=Object.freeze(SIMPLE_HELMET_ITEMS267.map(item=>APPAREL[item].color));
export const APPAREL_CARGO:Readonly<Record<ApparelItem,number>>=Object.freeze({
  'wood-war-mask':itemCargoKind('wood-war-mask'),
  'psychic-foil-helmet':itemCargoKind('psychic-foil-helmet'),
  ...Object.fromEntries((Object.keys(GARMENT_ITEMS_402) as (WarVeil402|Robe402)[]).map(item=>[item,itemCargoKind(item)])) as Record<WarVeil402|Robe402,number>,
  ...Object.fromEntries(SPECIAL_APPAREL_ITEMS_383.map(item=>[item,itemCargoKind(item)])) as Record<SpecialApparelItem383,number>,
  ...Object.fromEntries(TEXTILE_APPAREL_ITEMS308.map(item=>[item,itemCargoKind(item)])) as Record<TextileApparelItem308,number>,
  ...Object.fromEntries(GARMENT_ITEMS312.map(item=>[item,itemCargoKind(item)])) as Record<GarmentItem312,number>,
  ...Object.fromEntries(CLOTH_MASK_ITEMS.map(item=>[item,itemCargoKind(item)])) as Record<ClothMaskItem,number>,
  ...Object.fromEntries(TRIBAL_HEADDRESS_ITEMS_400.map(item=>[item,itemCargoKind(item)])) as Record<TribalHeaddressItem400,number>,
  ...Object.fromEntries(HOOD_ITEMS_399.map(item=>[item,itemCargoKind(item)])) as Record<HoodItem399,number>,
  ...Object.fromEntries(HAT_ITEMS353.map(item=>[item,itemCargoKind(item)])) as Record<HatItem353,number>,
  ...Object.fromEntries(DEVILSTRAND_BASE_APPAREL_358.map(item=>[item,itemCargoKind(item)])) as Record<DevilstrandBaseApparel358,number>,
  'wood-plate-armor':itemCargoKind('wood-plate-armor'),'steel-plate-armor':itemCargoKind('steel-plate-armor'),
  'plasteel-plate-armor':itemCargoKind('plasteel-plate-armor'),'uranium-plate-armor':itemCargoKind('uranium-plate-armor'),
  'silver-plate-armor':itemCargoKind('silver-plate-armor'),'gold-plate-armor':itemCargoKind('gold-plate-armor'),
  'steel-simple-helmet':itemCargoKind('steel-simple-helmet'),'plasteel-simple-helmet':itemCargoKind('plasteel-simple-helmet'),
  'uranium-simple-helmet':itemCargoKind('uranium-simple-helmet'),'silver-simple-helmet':itemCargoKind('silver-simple-helmet'),'gold-simple-helmet':itemCargoKind('gold-simple-helmet'),
  'foxfur-tribalwear':76,'foxfur-shirt':77,'foxfur-pants':78,'foxfur-duster':79,'foxfur-parka':80,
  'plainleather-tribalwear':39,
  'plainleather-shirt':40,
  'plainleather-pants':41,
  'plainleather-duster':42,
  'plainleather-parka':43,
  'bluefur-tribalwear':44,
  'bluefur-shirt':45,
  'bluefur-pants':46,
  'bluefur-duster':47,
  'bluefur-parka':48,
  'camelhide-tribalwear':49,
  'camelhide-shirt':50,
  'camelhide-pants':51,
  'camelhide-duster':52,
  'camelhide-parka':53,
  'muffalo-wool-tribalwear':54,
  'muffalo-wool-shirt':55,
  'muffalo-wool-pants':56,
  'muffalo-wool-duster':57,
  'muffalo-wool-parka':58,
  'flak-helmet':59,
  'flak-pants':84,'plasteel-flak-helmet':85,
  'shield-belt':itemCargoKind('shield-belt'),
  'marine-armor':itemCargoKind('marine-armor'),'marine-helmet':itemCargoKind('marine-helmet'),
  'recon-helmet':72,'recon-armor':81,'cloth-tuque':82,'muffalo-wool-tuque':83,
  'cloth-shirt':22,'flak-vest':23,'cloth-tribalwear':26,'light-leather-shirt':31,'light-leather-tribalwear':32,
  'cloth-pants':33,'light-leather-pants':34,'cloth-duster':35,'light-leather-duster':36,'cloth-parka':37,'light-leather-parka':38,
});
/** Folded ground/cargo meshes share dimensions and colors, in world units. */
export function foldedApparel(item:ApparelItem) {
  const color=APPAREL[item].color;
  if(item.endsWith('-tuque'))return [{size:[.34,.18,.33],center:[0,.045,0],color},{size:[.40,.06,.37],center:[0,-.045,0],color}];
  // Schema 353: a creased crown on a wide brim, or a round crown on a narrow one.
  if(item.endsWith('-cowboy-hat'))return [{size:[.28,.16,.26],center:[0,.06,0],color},{size:[.60,.03,.52],center:[0,-.035,0],color}];
  if(item.endsWith('-bowler-hat'))return [{size:[.30,.19,.30],center:[0,.07,0],color},{size:[.42,.03,.40],center:[0,-.035,0],color}];
  if(item==='flak-helmet'||item==='plasteel-flak-helmet')return [{size:[.34,.14,.33],center:[0,.04,0],color},
    {size:[.42,.035,.36],center:[0,-.01,.03],color:0x424e51}];
  if(item==='recon-armor'||item==='marine-armor')return [{size:[.46,.16,.58],center:[0,0,0],color},{size:[.30,.04,.32],center:[0,.1,0],color:0x536a74}];
  if(item==='recon-helmet'||item==='marine-helmet')return [{size:[.36,.19,.35],center:[0,.025,0],color},
    {size:[.39,.045,.29],center:[0,-.085,.025],color:0x536a74},
    {size:[.29,.045,.035],center:[0,.015,.19],color:0x344a57}];
  return [{size:[.42,.12,.48],center:[0,0,0],color},
    {size:[.16,.025,.12],center:[0,.073,-.12],color:item==='flak-vest'?0x3d4945:0xf0e8d5}];
}

/** The pants colour code holds sixteen values (simple helmet pigment shares
 * the word): the schema 308 leathers and wools reuse the nearest of the seven
 * historical pants colours (leathers by family, wools as wool). */
const PANTS_COLOUR_FALLBACK308:Readonly<Record<string,string>>=Object.freeze({
  'dog-leather':'camelhide','bear-leather':'plainleather','bird-leather':'bluefur','chinchilla-fur':'muffalo-wool','elephant-leather':'muffalo-wool',
  'guinea-pig-fur':'foxfur','heavy-fur':'camelhide','lizard-leather':'plainleather','panthera-fur':'bluefur','pig-leather':'light-leather',
  'rhinoceros-leather':'muffalo-wool','wolf-leather':'bluefur','alpaca-wool':'camelhide','bison-wool':'plainleather','megasloth-wool':'camelhide',
  // Schema 358: devilstrand red (180,60,60) is nearest the fox fur pants colour.
  devilstrand:'foxfur',
  synthread:'muffalo-wool',hyperweave:'bluefur',thrumbofur:'cloth',
});
export const legacyPantsMaterial308=(material:string):string=>PANTS_COLOUR_FALLBACK308[material]??material;
