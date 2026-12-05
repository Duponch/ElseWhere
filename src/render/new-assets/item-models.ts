import type {ItemId} from '../../sim/items';
import type {Placement} from '../primitives';
import {currentAssetSet} from '../asset-set';
import {ModelBuilder,placeModel,type ModelPart} from './model-builder';
import * as RI from './reference-items';
import * as CI from './created-items';
import * as CA from './created-apparel';
import * as CW from './created-weapons';
import * as CG from './created-goods';
import {isCoreDrug395} from '../../sim/core-drugs-395';
import {isMortarShell404,MORTAR_BARREL_404} from '../../sim/mortar-shells-404';
import {ITEM_DEFINITIONS} from '../../sim/items';

/** A new model for an item that already had a historical one. Built once,
 * placed at the item's local origin: ground piles, portraits and carried
 * cargo share the same parts, exactly like the historical item geometry. */
interface NewItemModel {
  readonly build:(b:ModelBuilder)=>void;
  /** False drops the reference's animated group (a translucent halo our
   * opaque surfaces cannot show). */
  readonly animated?:false;
  /** Authored colours standing for the item's own colour (dyed or stuff). */
  readonly stuff?:readonly number[];
}

const ITEM_MODELS:Readonly<Partial<Record<ItemId,NewItemModel>>>={
  component:{build:RI.buildItemComponent},
  'advanced-component':{build:RI.buildItemAdvancedComponent},
  medicine:{build:RI.buildItemMedicine},
  'glitterworld-medicine':{build:RI.buildItemGlitterMedicine},
  'herbal-medicine':{build:CI.buildHerbalMedicine},
  'ai-core':{build:RI.buildItemAIPersonaCore},
  steel:{build:RI.buildItemSteel},
  plasteel:{build:RI.buildItemPlasteel},
  gold:{build:CI.buildGoldBars},
  silver:{build:CI.buildSilverCoins},
  uranium:{build:RI.buildItemUranium},
  'shield-belt':{build:RI.buildItemShieldBelt,animated:false},
  'simple-meal':{build:CI.buildSimpleMeal},
  'fine-meal':{build:RI.buildItemMealFine},
  'lavish-meal':{build:CI.buildLavishMeal},
  textbook:{build:CI.buildTextbook},
  schematic:{build:CI.buildSchematic},
  novel:{build:CI.buildNovel},
};
for(const kind of ['bionic-arm','bionic-leg','bionic-spine'] as const)(ITEM_MODELS as Partial<Record<ItemId,NewItemModel>>)[kind as ItemId]={build:RI.buildItemBionic};
for(const kind of ['prosthetic-arm','prosthetic-leg'] as const)(ITEM_MODELS as Partial<Record<ItemId,NewItemModel>>)[kind as ItemId]={build:CI.buildProsthetic};

/** Apparel by cut, in every material: one model per cut, the cloth parts in
 * the garment's own colour. Workpieces keep their historical model. */
const GARMENTS:Partial<Record<CA.GarmentCut,(b:ModelBuilder)=>void>>={};
const garment=(cut:CA.GarmentCut)=>GARMENTS[cut]??=CA.buildGarment(cut);
const SPECIAL_APPAREL:Readonly<Record<string,NewItemModel>>={
  'flak-vest':{build:CA.buildFlakVest},'flak-jacket':{build:CA.buildFlakVest},'flak-pants':{build:CA.buildGarment('pants')},
  'flak-helmet':{build:CA.buildFlakHelmet},
  'recon-armor':{build:CA.buildPoweredArmor},'marine-armor':{build:CA.buildPoweredArmor},
  'recon-helmet':{build:CA.buildPoweredHelmet},'marine-helmet':{build:CA.buildPoweredHelmet},
  'firefoam-pack':{build:CA.buildUtilityBelt(0xc94238)},'smokepop-belt':{build:CA.buildUtilityBelt(0x8a9099)},
};
for(const id of Object.keys(ITEM_DEFINITIONS) as ItemId[]){
  const definition=ITEM_DEFINITIONS[id];if(definition.kind!=='apparel'||id.startsWith('unfinished-')||ITEM_MODELS[id])continue;
  const special=SPECIAL_APPAREL[id];if(special){(ITEM_MODELS as Partial<Record<ItemId,NewItemModel>>)[id]=special;continue;}
  const cut=/-(duster|jacket|pants|parka|shirt|tribalwear|tshirt|tuque|robe|hood)$/.exec(id)?.[1] as CA.GarmentCut|undefined;
  const build=cut?garment(cut):id.endsWith('-plate-armor')?CA.buildPlateArmor:id.endsWith('-simple-helmet')||id.endsWith('-flak-helmet')?CA.buildSimpleHelmet
    :id.endsWith('-cowboy-hat')?CA.buildCowboyHat:id.endsWith('-bowler-hat')?CA.buildBowlerHat:undefined;
  if(build)(ITEM_MODELS as Partial<Record<ItemId,NewItemModel>>)[id]={build};
}

/** Weapons lying on the ground, by family; held weapons keep their own model
 * until the colonists' turn. Workpieces keep their historical model. */
const WEAPONS:Readonly<Partial<Record<string,(b:ModelBuilder)=>void>>>={
  ...CW.WEAPON_GUNS,...CW.MORE_GUNS,
  'emp-launcher':CW.buildEmpLauncher,'short-bow':CW.buildBow(0.92),'recurve-bow':CW.buildBow(1.02),greatbow:CW.buildBow(1.30),
  'elephant-tusk':CW.buildTusk,'thrumbo-horn':CW.buildThrumboHorn,pila:CW.buildSpear,
  'frag-grenades':CW.buildGrenades(0x5c6b48),'emp-grenades':CW.buildGrenades(0x3a70a8),molotovs:CW.buildGrenades(0xc9592c),
  'incendiary-launcher':CW.buildLauncher(0xc9592c,1),'smoke-launcher':CW.buildLauncher(0x8a9099,1),
  'triple-rocket-launcher':CW.buildLauncher(0x5c6b48,3),'doomsday-rocket-launcher':CW.buildLauncher(0x8a2a24,1),
};
for(const id of Object.keys(ITEM_DEFINITIONS) as ItemId[]){
  if(ITEM_DEFINITIONS[id].kind!=='weapon'||id.startsWith('unfinished-')||ITEM_MODELS[id])continue;
  const build=WEAPONS[id]??(id.endsWith('-knife')?CW.buildKnife:id.endsWith('-longsword')?CW.buildLongsword:id.endsWith('-mace')?CW.buildMace
    :id.endsWith('-spear')?CW.buildSpear:id.endsWith('-club')?CW.buildClub:id.endsWith('-gladius')?CW.buildGladius:id.endsWith('-ikwa')?CW.buildIkwa
    :id.endsWith('-breach-axe')?CW.buildBreachAxe:undefined);
  if(build)(ITEM_MODELS as Partial<Record<ItemId,NewItemModel>>)[id]={build};
}

/** Every other good, by kind and family. Parts marked as the item's own
 * colour show its animal, fibre, rock or charge. */
const GOODS:Readonly<Partial<Record<string,(b:ModelBuilder)=>void>>>={
  milk:CG.buildMilk,'insect-jelly':CG.buildInsectJelly,kibble:CG.buildKibble,pemmican:CG.buildPemmican,chocolate:CG.buildPemmican,
  'survival-meal':CG.buildSurvivalMeal,'nutrient-paste-meal':CG.buildNutrientPaste,'legacy-portion':CI.buildSimpleMeal,
  'vegetarian-fine-meal':RI.buildItemMealFine,'carnivore-fine-meal':RI.buildItemMealFine,'vegetarian-lavish-meal':CI.buildLavishMeal,'carnivore-lavish-meal':CI.buildLavishMeal,
  rice:CG.buildGrainSack,corn:CG.buildCorn,potato:CG.buildProduce(0.10,7),berries:CG.buildProduce(0.05,11),'agave-fruit':CG.buildProduce(0.09,5),
  'raw-fungus':CG.buildFungus,hops:CG.buildLeaves,'psychoid-leaves':CG.buildLeaves,'smokeleaf-leaves':CG.buildLeaves,hay:CG.buildHay,
  wood:CG.buildLogs,jade:CG.buildJade,chemfuel:CG.buildChemfuel,neutroamine:CG.buildCanister(0x3a70a8),dye:CG.buildDye,
  beer:CG.buildBottles(0x7c5a2a,3),wort:CG.buildWort,ambrosia:CG.buildAmbrosia,penoxycyline:CG.buildPills(0x3a70a8),
  [MORTAR_BARREL_404]:CW.buildLauncher(0x5c6b48,1),
  heart:CG.buildOrgan(0xa03030),kidney:CG.buildOrgan(0x8a3a3a),liver:CG.buildOrgan(0x6e2a24),lung:CG.buildOrgan(0xd08a8a),
  'simple-prosthetic-heart':CG.buildImplant(0xff4c42),'cochlear-implant':CG.buildImplant(0x52f2ff),'death-acidifier':CG.buildImplant(0x52ff7a),
  joywire:CG.buildImplant(0xff6fb0),painstopper:CG.buildImplant(0xffc45e),'power-claw':CG.buildPowerClaw,
  'archotech-arm':CG.buildArchotech,'archotech-leg':CG.buildArchotech,'archotech-eye':CG.buildArchotech,
  skull:CG.buildSkull,'healer-mech-serum':CG.buildSerum(0x52ff9b),'resurrector-mech-serum':CG.buildSerum(0xffd25e),'techprof-subpersona-core':CG.buildSubpersonaCore,
  'psychic-shock-lance':CG.buildSerum(0xc93bff),'psychic-insanity-lance':CG.buildSerum(0xff4582),
  'psychic-animal-pulser':CG.buildSerum(0x7fb054),'psychic-soothe-pulser':CG.buildSerum(0x8beeff),
  'orbital-power-beam-targeter':CG.buildImplant(0xff4c42),'orbital-bombardment-targeter':CG.buildImplant(0xffc45e),'tornado-generator':CG.buildImplant(0x8beeff),
  'psychic-foil-helmet':CA.buildSimpleHelmet,'wood-war-mask':CA.buildWarMask,
};
for(const id of Object.keys(ITEM_DEFINITIONS) as ItemId[]){
  if(ITEM_MODELS[id]||id.endsWith('-corpse')||id==='minified-tree')continue;
  const kind=ITEM_DEFINITIONS[id].kind as string;
  const build=GOODS[id]??(id.endsWith('-tribal-headdress')?CA.buildHeaddress:id.endsWith('-cloth-mask')?CA.buildClothMask:id.endsWith('-war-veil')?CA.buildWarVeil
    :id.startsWith('unfinished-')?CG.buildWorkpiece:kind==='chunk'?CG.buildChunk:kind==='blocks'?CG.buildBlocks
    :id.endsWith('-meat')?CG.buildMeat:id.includes('-egg-')?CG.buildEggs:isCoreDrug395(id)?CG.buildPills(0xb83c38):isMortarShell404(id)?CG.buildShell(0x5c6b48)
    :id.startsWith('neurotrainer-')?CG.buildSerum(0x52f2ff):id.startsWith('bionic-')?CG.buildImplant(0x52f2ff)
    :kind==='textile'?(/leather|hide|skin/.test(id)?CG.buildHide:/wool|fur/.test(id)?CG.buildWool:CG.buildClothBolt):undefined);
  if(build)(ITEM_MODELS as Partial<Record<ItemId,NewItemModel>>)[id]={build};
}

const compiled=new Map<ItemId,readonly ModelPart[]>();
const stuffSets=new Map<NewItemModel,ReadonlySet<number>>();
function parts(item:ItemId,model:NewItemModel):readonly ModelPart[] {
  let result=compiled.get(item);
  if(!result){const b=new ModelBuilder([0,0,0],model.animated!==false);model.build(b);result=b.parts;compiled.set(item,result);}
  return result;
}

/** The item kinds the new asset set draws with a new model. */
export const NEW_ITEM_MODEL_IDS:ReadonlySet<ItemId>=new Set(Object.keys(ITEM_MODELS) as ItemId[]);
/** Local parts of the item's new model, or undefined when the historical
 * model stays (historical set, or no new model yet). Fresh objects each
 * call: callers may move them. */
export function newItemParts(item:ItemId,color:number):Placement[]|undefined {
  if(currentAssetSet()!=='new')return;
  const model=ITEM_MODELS[item];if(!model)return;
  let stuffColors=stuffSets.get(model);if(!stuffColors&&model.stuff){stuffColors=new Set(model.stuff);stuffSets.set(model,stuffColors);}
  const boxes:Placement[]=[],shapes:Placement[]=[];
  placeModel(parts(item,model),0,0,0,0,undefined,{stuff:color,stuffColors,lit:true},boxes,shapes);
  for(const p of boxes)delete p.targetId;for(const p of shapes)delete p.targetId;
  return [...boxes,...shapes];
}
