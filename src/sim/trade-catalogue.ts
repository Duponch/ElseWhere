import {METAL_FLAK_HELMET_DEFINITIONS_503,NEW_METAL_FLAK_HELMET_ITEMS_503} from './metal-flak-helmet-503.ts';
import {NEW_METAL_KNIFE_ITEMS_502,metalKnifeBaseValue502,metalKnifeFacts502} from './metal-knife-content-502.ts';
import {UTILITY_ITEMS_416,UTILITY_APPAREL_416} from './utility-apparel-content-416.ts';
import {ULTRATECH_ARTIFACT_ITEMS_411,ULTRATECH_ARTIFACTS_411} from './ultratech-artifacts-411.ts';
import {RESURRECTION_FACTS_417,RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {PULSER_ITEMS_405,PSYCHIC_PULSERS_405} from './psychic-pulser-content-405.ts';
import {ARCHOTECH_ITEMS_411,ARCHOTECH_PARTS_411} from './archotech-parts-411.ts';
import {MEDICAL_ITEMS_405,MEDICAL_PARTS_405} from './medical-parts-405.ts';
import {MORTAR_SHELLS_404,SPECIALIZED_SHELLS_404} from './mortar-shells-404.ts';
import {NEOLITHIC_WEAPONS_403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {BREACH_AXES_402,breachAxeValue402,breachAxeStuff402} from './breach-axe-402.ts';
import {ORDNANCE_402,ORDNANCE_ITEMS_402} from './ordnance-402.ts';
import {FIREARM_ITEMS_401,FIREARMS_401} from './firearms-401.ts';
import {NEUROTRAINER_FACTS_400,NEUROTRAINER_ITEMS_400} from './neurotrainers-400.ts';
import {CORE_DRUGS_395,CORE_DRUG_ITEMS_395} from './core-drugs-395.ts';
import {SHORT_BOW_BASE_VALUE_316} from './short-bow-316.ts';
import {BOW_FACTS_326} from './bows-326.ts';
import {BLOWBACK_FACTS_340} from './blowback-340.ts';
import {GUNS_FACTS_342} from './guns-342.ts';
import {LONGSWORD_ITEMS_270,longswordBaseValue270,longswordMaxHitPoints270} from './longsword-content-270.ts';
import {SPEAR_ITEMS_272,spearBaseValue272,spearMaxHitPoints272} from './spear-content-272.ts';
import type { ItemId } from './items.ts';
import {SMITHING_APPAREL_ITEMS267,SMITHING_APPAREL_DEFINITIONS267,smithingApparelBaseValue267} from './smithing-apparel-267.ts';
import {APPAREL_TRADE_ITEMS_279,APPAREL_TRADE_279,APPAREL_TRADE_MATERIAL_VALUES_279,isNewApparelTrade279} from './apparel-trade-279.ts';
import {APPAREL} from './apparel-definitions.ts';
import {APPAREL_MARKET_SCHEMA_509,apparelBaseValue509} from './apparel-market-509.ts';

/** Core 1.6.4871 normal-quality values before quality, condition and rounding.
 * Fixed material is part of each existing ItemId; there is no generic price by kind. */
export interface TradeCatalogueEntry {
  readonly baseMarketValue:number;
  readonly healthAffectsPrice:boolean;
  readonly maxHitPoints:number;
  readonly hasQuality:boolean;
  readonly sellPriceFactor:number;
  readonly playerCanBuy:boolean;
  readonly playerCanSell:boolean;
  readonly visitorHandles:boolean;
}
function value(baseMarketValue:number,visitorHandles=false,extra:Partial<TradeCatalogueEntry>={}):TradeCatalogueEntry {
  return Object.freeze({baseMarketValue,healthAffectsPrice:false,maxHitPoints:0,hasQuality:false,sellPriceFactor:1,playerCanBuy:true,playerCanSell:true,visitorHandles,...extra});
}
function gear(baseMarketValue:number,maxHitPoints:number,visitorHandles:boolean,weapon=false,extra:Partial<TradeCatalogueEntry>={}):TradeCatalogueEntry {
  return value(baseMarketValue,visitorHandles,{healthAffectsPrice:true,maxHitPoints,hasQuality:true,sellPriceFactor:weapon?.2:1,...extra});
}
export const TRADE_CATALOGUE:Readonly<Partial<Record<ItemId,TradeCatalogueEntry>>>=Object.freeze({
  ...Object.fromEntries(Object.entries(APPAREL_TRADE_MATERIAL_VALUES_279).map(([material,price])=>[material,value(price,false)])),
  ...Object.fromEntries(ORDNANCE_ITEMS_402.map(item=>[item,gear(ORDNANCE_402[item].baseValue,100,true,true)])),
  ...Object.fromEntries(FIREARM_ITEMS_401.map(item=>[item,gear(FIREARMS_401[item].baseValue,100,true,true)])),
  ...Object.fromEntries(NEUROTRAINER_ITEMS_400.map(item=>[item,value(NEUROTRAINER_FACTS_400.marketValue,false,{healthAffectsPrice:true,maxHitPoints:NEUROTRAINER_FACTS_400.maxHitPoints})])),
  'chicken-egg-fertilized':value(7,false,{healthAffectsPrice:true,maxHitPoints:20}),
  'chicken-egg-unfertilized':value(7,false,{healthAffectsPrice:true,maxHitPoints:20}),
  'goose-egg-fertilized':value(11,false,{healthAffectsPrice:true,maxHitPoints:20}),
  'goose-egg-unfertilized':value(9,false,{healthAffectsPrice:true,maxHitPoints:20}),
  'alphabeaver-meat':value(2),'chicken-meat':value(2),
  'ai-core':value(4000,false,{healthAffectsPrice:true,maxHitPoints:100,playerCanBuy:false,playerCanSell:true}),
  novel:gear(160,60,false),
  textbook:gear(160,60,false),
  schematic:gear(150,60,false),
  ...Object.fromEntries(ULTRATECH_ARTIFACT_ITEMS_411.map(item=>[item,value(ULTRATECH_ARTIFACTS_411[item].market,false,{healthAffectsPrice:true,maxHitPoints:ULTRATECH_ARTIFACTS_411[item].hitPoints})])),
  [RESURRECTION_SERUM_417]:value(RESURRECTION_FACTS_417.market,false,{healthAffectsPrice:true,maxHitPoints:RESURRECTION_FACTS_417.hitPoints}),
  ...Object.fromEntries(PULSER_ITEMS_405.map(item=>[item,value(PSYCHIC_PULSERS_405[item].market,false,{healthAffectsPrice:true,maxHitPoints:80})])),
  ...Object.fromEntries(MEDICAL_ITEMS_405.map(item=>[item,value(MEDICAL_PARTS_405[item].market,false,{healthAffectsPrice:true,maxHitPoints:50})])),
  ...Object.fromEntries(ARCHOTECH_ITEMS_411.map(item=>[item,value(ARCHOTECH_PARTS_411[item].market,false,{healthAffectsPrice:true,maxHitPoints:50})])),
  'prosthetic-arm':value(258,false,{healthAffectsPrice:true,maxHitPoints:50}),
  'prosthetic-leg':value(258,false,{healthAffectsPrice:true,maxHitPoints:50}),
  'bionic-leg':value(1028.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-eye':value(1028.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-heart':value(1028.6,false,{healthAffectsPrice:true,maxHitPoints:50}),
  'bionic-arm':value(1028.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-spine':value(1028.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-stomach':value(783.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-ear':value(783.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-jaw':value(783.6,false,{healthAffectsPrice:true,maxHitPoints:50}),'bionic-tongue':value(565.6,false,{healthAffectsPrice:true,maxHitPoints:50}),
  ...Object.fromEntries(NEW_METAL_KNIFE_ITEMS_502.map(item=>[item,gear(metalKnifeBaseValue502(item),metalKnifeFacts502(item).hitPoints,false,true)])),
  ...Object.fromEntries(SPEAR_ITEMS_272.map(item=>[item,gear(spearBaseValue272(item),spearMaxHitPoints272(item),false,true)])),
  ...Object.fromEntries(LONGSWORD_ITEMS_270.map(item=>[item,gear(longswordBaseValue270(item),longswordMaxHitPoints270(item),false,true)])),
  ...Object.fromEntries(NEOLITHIC_WEAPONS_403.map(item=>{const def=neolithicWeapon403(item);return [item,gear(def.baseValue,def.hitPoints,false,true)];})),
  ...Object.fromEntries(BREACH_AXES_402.map(item=>[item,gear(breachAxeValue402(item),breachAxeStuff402(item).hitPoints,false,true)])),
  ...Object.fromEntries(MACE_ITEMS_269.map(item=>[item,gear(maceBaseValue269(item),maceMaxHitPoints269(item),false,true)])),
  // Both Core products carry Clothing and Armor trade tags. Preserve actual
  // quality/HP pricing; no merchant stock or generated material is invented.
  ...Object.fromEntries(SMITHING_APPAREL_ITEMS267.map(item=>[item,gear(smithingApparelBaseValue267(item),SMITHING_APPAREL_DEFINITIONS267[item].hitPoints,true)])),
  // New ordinary clothing is priced in every value reader. tradeRefusal owns
  // the narrower local standard-visitor permission; other channels stay shut.
  ...Object.fromEntries(APPAREL_TRADE_ITEMS_279.filter(isNewApparelTrade279).map(item=>{
    const p=APPAREL_TRADE_279[item];
    return [item,gear(p.baseMarketValue,p.maxHitPoints,true,false,{playerCanBuy:p.playerCanBuy})];
  })),
  // Schema 358: Core DevilstrandCloth MarketValue 5.5 (Textiles, no visitor stock generator).
  devilstrand:value(5.5,false),
  // Core meat base and Leather_Thrumbo's actual textile market price.
  'goat-meat':value(2),'thrumbo-meat':value(2),thrumbofur:value(14),'elephant-tusk':value(80,false,{healthAffectsPrice:true,maxHitPoints:150}),'thrumbo-horn':value(800,false,{healthAffectsPrice:true,maxHitPoints:150}),
  hops:value(1.3,false),wort:value(2.5,false,{playerCanBuy:false,playerCanSell:false}),beer:value(12,false,{maxHitPoints:50}),
  pemmican:value(1.4),
  ...Object.fromEntries(CORE_DRUG_ITEMS_395.map(item=>[item,value(CORE_DRUGS_395[item].market,false,{maxHitPoints:50})])),
  'psychoid-leaves':value(1.9),'smokeleaf-leaves':value(1.6),
  chocolate:value(3,true),
  jade:value(5,false,{playerCanBuy:false,playerCanSell:false}),
  silver:value(1,true),wood:value(1.2),steel:value(1.9),gold:value(10),uranium:value(6),plasteel:value(9),cloth:value(1.5,true),'light-leather':value(1.9),'muffalo-wool':value(2.7),component:value(32,true),'advanced-component':value(200),
  'herbal-medicine':value(10),medicine:value(18,true),'glitterworld-medicine':value(50),
  chemfuel:value(2.3,false,{playerCanBuy:false,playerCanSell:false}),neutroamine:value(6),
  // Schema 357 ShellBase: MarketValue 55, 60 HP, healthAffectsPrice default.
  ...Object.fromEntries(SPECIALIZED_SHELLS_404.map(item=>[item,value(MORTAR_SHELLS_404[item].market,false,{healthAffectsPrice:true,maxHitPoints:60})])),
  'reinforced-barrel':value(600,false,{healthAffectsPrice:true,maxHitPoints:75}),
  'shell-high-explosive':value(55,false,{healthAffectsPrice:true,maxHitPoints:60}),'shell-incendiary':value(55,false,{healthAffectsPrice:true,maxHitPoints:60}),
  hay:value(.6,false,{playerCanBuy:false,playerCanSell:false}),kibble:value(1.1,false,{playerCanBuy:false,playerCanSell:false}),
  berries:value(1.2),rice:value(1.1),potato:value(1.1),corn:value(1.1),'hare-meat':value(2),'red-fox-meat':value(2),foxfur:value(3.5),
  'human-meat':value(.8),
  'nutrient-paste-meal':value(10,false,{playerCanSell:false}),
  'simple-meal':value(15,false,{playerCanSell:false}),'fine-meal':value(20,false,{playerCanSell:false}),'vegetarian-fine-meal':value(20,false,{playerCanSell:false}),'carnivore-fine-meal':value(20,false,{playerCanSell:false}),'lavish-meal':value(40,false,{playerCanSell:false}),'vegetarian-lavish-meal':value(40,false,{playerCanSell:false}),'carnivore-lavish-meal':value(40,false,{playerCanSell:false}),'survival-meal':value(24,true),
  'granite-blocks':value(.9,false,{playerCanSell:false}),'limestone-blocks':value(.9,false,{playerCanSell:false}),
  'marble-blocks':value(.9,false,{playerCanSell:false}),'sandstone-blocks':value(.9,false,{playerCanSell:false}),'slate-blocks':value(.9,false,{playerCanSell:false}),
  // Core ingredient value plus WorkToMake × .0036.
  ...Object.fromEntries(UTILITY_ITEMS_416.map(item=>{
    const def=UTILITY_APPAREL_416[item];
    return [item,gear(def.value,def.hp,true,false)];
  })),
  skull:value(5),
  'shield-belt':gear(389.4,100,true),
  'psychic-foil-helmet':gear(250,80,false),
  'marine-armor':gear(2036,340,false),'marine-helmet':gear(635.6,150,false),
  'cloth-tribalwear':gear(96.48,100,true,false,{playerCanBuy:false}),'cloth-shirt':gear(77.22,100,true),'flak-vest':gear(223.4,200,false),'flak-jacket':gear(290.4,200,false),'flak-helmet':gear(258.8,120,false),'recon-helmet':gear(526.7,120,false),'recon-armor':gear(1542,280,false),
  revolver:gear(135.4,100,true,true),'bolt-action-rifle':gear(253.2,100,true,true),'plasteel-knife':gear(284.256,280,false,true),
  // Fixed materials + Core work value: 75*1.9 + 8*32 + 30000*.0036.
  'emp-launcher':gear(506.5,100,true,true),
  // Schema 316: Core Bow_Short, 30 wood x 1.2 + 2400 x 0.0036.
  'short-bow':gear(SHORT_BOW_BASE_VALUE_316,100,true,true),
  // Schema 322: 60 x 1.9 + 3 x 32 + 12000 x 0.0036.
  'pump-shotgun':gear(253.2,100,true,true),
  // Schema 340: Core Gun_Autopistol and Gun_MachinePistol (30/45 steel x 1.9 + 2/3 x 32 + 5000/11000 x 0.0036).
  autopistol:gear(BLOWBACK_FACTS_340.autopistol.baseValue,100,true,true),'machine-pistol':gear(BLOWBACK_FACTS_340['machine-pistol'].baseValue,100,true,true),
  // Schema 342: steel x 1.9 + components x 32 + WorkToMake x 0.0036 (404.6, 356.9, 424.9, 482, 532).
  'chain-shotgun':gear(GUNS_FACTS_342['chain-shotgun'].baseValue,100,true,true),'heavy-smg':gear(GUNS_FACTS_342['heavy-smg'].baseValue,100,true,true),lmg:gear(GUNS_FACTS_342.lmg.baseValue,100,true,true),
  'assault-rifle':gear(GUNS_FACTS_342['assault-rifle'].baseValue,100,true,true),'sniper-rifle':gear(GUNS_FACTS_342['sniper-rifle'].baseValue,100,true,true),
  // Schema 326: Core Bow_Recurve (40 wood, 5000 work) and Bow_Great (60 wood,
  // 9000 work), wood x 1.2 + work x 0.0036.
  'recurve-bow':gear(BOW_FACTS_326['recurve-bow'].baseValue,100,true,true),greatbow:gear(BOW_FACTS_326.greatbow.baseValue,100,true,true),
  pila:gear(BOW_FACTS_326.pila.baseValue,100,true,true),
  ...Object.fromEntries(NEW_METAL_FLAK_HELMET_ITEMS_503.map(item=>{const facts=METAL_FLAK_HELMET_DEFINITIONS_503[item];return [item,gear(facts.rawBaseValue,facts.hitPoints,true)];})),
  ambrosia:value(15,false,{playerCanBuy:false}),penoxycyline:value(18,false,{maxHitPoints:50}),dye:value(2.65,false),
});
const supplementalApparel509=Object.freeze({
 'flak-pants':gear(apparelBaseValue509('flak-pants')!,APPAREL['flak-pants'].hitPoints,false),
 'plasteel-flak-helmet':gear(apparelBaseValue509('plasteel-flak-helmet')!,APPAREL['plasteel-flak-helmet'].hitPoints,false),
});
export const tradeCatalogueEntry=(item:ItemId,version:number=0):TradeCatalogueEntry|undefined=>TRADE_CATALOGUE[item]??(version>=APPAREL_MARKET_SCHEMA_509&&Object.hasOwn(supplementalApparel509,item)?supplementalApparel509[item as keyof typeof supplementalApparel509]:undefined);
import {MACE_ITEMS_269,maceBaseValue269,maceMaxHitPoints269} from './mace-content-269.ts';
