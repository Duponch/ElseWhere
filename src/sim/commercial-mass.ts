import {POST_MASS_631} from './commercial-goods-631.ts';
import {NEW_METAL_KNIFE_ITEMS_502,isNewMetalKnife502} from './metal-knife-content-502.ts';
import {isOrbitalTargeter421,isUtilityApparel416,UTILITY_APPAREL_416} from './utility-apparel-content-416.ts';
import {isNewGarment402} from './apparel-definitions.ts';
import {futureMortarItem404} from './mortar-shells-404.ts';
import {isNeolithicWeapon403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {isBreachAxe402} from './breach-axe-402.ts';
import {ordnance402} from './ordnance-402.ts';
import {FIREARMS_401,isFirearm401} from './firearms-401.ts';
import {isNeurotrainer400,NEUROTRAINER_FACTS_400} from './neurotrainers-400.ts';
import {CORE_DRUGS_395,isCoreDrug395} from './core-drugs-395.ts';
import {isPenoxycyline337} from './penoxycyline-337.ts';
import {BOW_FACTS_326} from './bows-326.ts';
import {BLOWBACK_FACTS_340} from './blowback-340.ts';
import {GUNS_FACTS_342} from './guns-342.ts';
import {isSchema298OrLater} from './schema-compatibility-257.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {isUltratechArtifact411,ULTRATECH_ARTIFACTS_411} from './ultratech-artifacts-411.ts';
import {RESURRECTION_FACTS_417,RESURRECTION_SERUM_417} from './resurrection-content-417.ts';
import {isPsychicPulser405} from './psychic-pulser-content-405.ts';
import {isArchotechPart411} from './archotech-parts-411.ts';
import {isMedicalPart405,medicalPartAvailable405} from './medical-parts-405.ts';
import {isBionicItem383,isProstheticItem273,PROSTHETIC_DEFINITIONS_273} from './prosthetic-content-273.ts';
import {isLongswordItem270} from './longsword-content-270.ts';
import {isSpearItem272} from './spear-content-272.ts';
import {unavailableEcologyItem} from './cave-products-256.ts';
import {ANIMAL_ITEM_MASS_GRAMS_256,isAnimalItem256} from './animal-items-v256.ts';
import {ANIMAL_EGG_ITEM_DEFINITIONS_256} from './animal-egg-items-v256.ts';
/** Schema 560: Core masses for every egg, and for food carried in a pack or a hand. */
export const EGG_MASS_SCHEMA_560=560;
import {isMaceItem269} from './mace-content-269.ts';
import {isCoreStartingApparel256} from './starting-gear-256.ts';
import {physicalTravelUnitMass} from './tree-transfer-mass.ts';
import {SCHEMA_VERSION} from './types.ts';
import { apparelFamily,isApparelItem } from './apparel-rules.ts';
import {isSpecialTextileMaterial383,isSpecialApparel383,SPECIAL_TEXTILE_FACTS_383} from './special-textiles-383.ts';
import {isSmithingApparel267,smithingApparelMass267} from './smithing-apparel-267.ts';
import { biologicalYears } from './human-age.ts';
import type { ItemId } from './items.ts';
import type { MaterialPile,Pawn,World } from './types.ts';

export interface CommercialMass {grams:number;capacityGrams:number}
const FIXED:Readonly<Partial<Record<ItemId,number>>>=Object.freeze({
  chocolate:75,pemmican:18,hay:14,kibble:15,chemfuel:50,'nutrient-paste-meal':440,silver:8,'survival-meal':300,medicine:500,neutroamine:20,component:600,cloth:26,'muffalo-wool':28,devilstrand:32,
  ...Object.fromEntries(NEW_METAL_KNIFE_ITEMS_502.map(item=>[item,500])),
  'elephant-tusk':1800,'thrumbo-horn':3000,revolver:1400,'bolt-action-rifle':3500,'plasteel-knife':500,'jade-knife':500,'emp-launcher':3400,'short-bow':800,'pump-shotgun':3400,'recurve-bow':BOW_FACTS_326['recurve-bow'].massGrams,greatbow:BOW_FACTS_326.greatbow.massGrams,pila:BOW_FACTS_326.pila.massGrams,autopistol:BLOWBACK_FACTS_340.autopistol.massGrams,'machine-pistol':BLOWBACK_FACTS_340['machine-pistol'].massGrams,'chain-shotgun':GUNS_FACTS_342['chain-shotgun'].massGrams,'heavy-smg':GUNS_FACTS_342['heavy-smg'].massGrams,lmg:GUNS_FACTS_342.lmg.massGrams,'assault-rifle':GUNS_FACTS_342['assault-rifle'].massGrams,'sniper-rifle':GUNS_FACTS_342['sniper-rifle'].massGrams,
  'shell-high-explosive':1250,'shell-incendiary':1250,'shell-emp':1250,'shell-smoke':1250,'shell-firefoam':1250,'shell-antigrain':1250,'reinforced-barrel':10000,
  'marine-armor':12000,'marine-helmet':1500,
  'flak-vest':4000,'flak-jacket':7000,'flak-helmet':1200,'flak-pants':4000,'plasteel-flak-helmet':1200,'silver-flak-helmet':1200,'gold-flak-helmet':1200,'uranium-flak-helmet':1200,'recon-helmet':1000,'recon-armor':9000,uranium:1000,
});
// Core Mass: BasicShirt 0.25 kg, Jacket 1.7 kg (schema 312).
// Core Mass: CowboyHat and BowlerHat 0.14 kg (schema 353).
const TEXTILE=Object.freeze({tribalwear:500,shirt:300,pants:500,duster:2000,parka:2000,tuque:70,tshirt:250,jacket:1700,'cowboy-hat':140,'bowler-hat':140,hood:100,'tribal-headdress':110,'cloth-mask':40,'war-veil':80,robe:750});

/** The delivered shirt is Core's CollarShirt, not the lighter BasicShirt.
 * Quality, HP and the seven represented stuffs do not alter these masses. */
export function commercialItemMassGrams(item:ItemId,version:number=SCHEMA_VERSION):number|undefined {
  if(version<502&&isNewMetalKnife502(item))return undefined;
  if(futureMortarItem404(item,version))return undefined;
  if(isSpecialTextileMaterial383(item))return version>=(item==='humanleather'?422:item==='patchleather'?403:item==='thrumbofur'?382:383)?SPECIAL_TEXTILE_FACTS_383[item].massGrams:undefined;
  if(version<383&&isSpecialApparel383(item))return undefined;
  if(version>=402){const ordnance=ordnance402(item);if(ordnance)return ordnance.massGrams;}
  if(isFirearm401(item))return version>=401?FIREARMS_401[item].massGrams:undefined;
  if(isNeurotrainer400(item))return version>=400?NEUROTRAINER_FACTS_400.massGrams:undefined;
  if(item==='ai-core')return isSchema298OrLater(version)?2000:undefined;
  if(item==='textbook'||item==='schematic')return version>=391?500:undefined;
  if(item==='novel')return (version===295||(version===296||isCorePhysicalSchema297(version)))?500:undefined;
  if(item===RESURRECTION_SERUM_417)return version>=417?RESURRECTION_FACTS_417.mass:undefined;
  if(isUltratechArtifact411(item))return version>=411?ULTRATECH_ARTIFACTS_411[item].mass:undefined;
  if(isPsychicPulser405(item))return version>=405?500:undefined;
  if(item==='unfinished-prosthetic')return isSchema273OrLater(version)?23400:undefined;
  if(isProstheticItem273(item))return isSchema273OrLater(version)&&(!isBionicItem383(item)||version>=383)&&(!isMedicalPart405(item)||medicalPartAvailable405(item,version))&&(!isArchotechPart411(item)||version>=411)?PROSTHETIC_DEFINITIONS_273[item].massGrams:undefined;
  if(isSpearItem272(item))return version>=272?2000:undefined;
  if(isLongswordItem270(item))return version>=270?2000:undefined;
  if(isNeolithicWeapon403(item))return version>=403?neolithicWeapon403(item).mass:undefined;
  if(isBreachAxe402(item))return version>=402?1100:undefined;
  if(isMaceItem269(item))return version>=269?1250:undefined;
  if(isSmithingApparel267(item))return version>=267?smithingApparelMass267(item):undefined;
  if(version<256&&isCoreStartingApparel256(item))return undefined;
  // Schema 337: Core Penoxycyline weighs 0.005 kg.
  if(item==='ambrosia'||item==='dye')return version>=382?(item==='ambrosia'?100:300):undefined;
  if(isCoreDrug395(item))return version>=395?CORE_DRUGS_395[item].grams:undefined;
  if(item==='smokeleaf-leaves')return version>=397?30:undefined;
  if(item==='psychoid-leaves')return version>=395?30:undefined;
  if(item==='penoxycyline')return isPenoxycyline337(version)?5:undefined;
  if(item==='hops'||item==='wort'||item==='beer')return version>=265?(item==='hops'?30:item==='wort'?800:300):undefined;
  if(item==='jade')return version>=256?500:undefined;
  if(item==='slag-steel-chunk')return version>=256?8000:undefined;
  if(item==='raw-fungus')return version>=256?30:undefined;
  if(item==='human-meat')return version>=422?30:undefined;
  if(isAnimalItem256(item)){
    if(version<256||unavailableEcologyItem(item,version))return undefined;
    // Core EggBase: every egg weighs 0.15 kg. Before schema 560 only the hen
    // and goose eggs had their mass, the others none at all.
    return (ANIMAL_ITEM_MASS_GRAMS_256 as Readonly<Partial<Record<ItemId,number>>>)[item]
      ??(version>=EGG_MASS_SCHEMA_560&&Object.hasOwn(ANIMAL_EGG_ITEM_DEFINITIONS_256,item)?150:undefined);
  }
  if(item==='chocolate'&&version<394)return undefined;
  if(item==='pemmican'&&version<248)return undefined;
  if(item==='minified-tree')return version>=235?150000:undefined;if(item==='wood')return version>=235?400:undefined;
  if(version<400&&item.endsWith('-tribal-headdress'))return undefined;
  if(version<402&&isNewGarment402(item))return undefined;
  if(item.endsWith('-cloth-mask')&&version<394)return undefined;
  if(item.endsWith('-tuque')&&version<245)return undefined;
  if(item==='psychic-foil-helmet')return version>=408?1000:undefined;
  if(item==='skull')return version>=416?1500:undefined;
  if(isUtilityApparel416(item))return version>=(isOrbitalTargeter421(item)?421:416)?UTILITY_APPAREL_416[item].mass:undefined;
  if(item==='shield-belt')return version>=396?3000:undefined;
  const fixed=FIXED[item];if(fixed!==undefined)return fixed;
  // Schema 631: the goods a settlement's post sells (Core Mass of each def).
  if(version>=631){const added=POST_MASS_631[item];if(added!==undefined)return added;}
  if(!isApparelItem(item))return undefined;
  const family=apparelFamily(item);return family?TEXTILE[family]:undefined;
}
/** Pure ownership projection. All worn/equipped gear counts once; the live
 * person's body and goods owned by the map or another actor do not count. */
export function commercialPawnMass(p:Pawn,items:readonly MaterialPile[],version:number=SCHEMA_VERSION):CommercialMass|null {
  if(p.age&&biologicalYears(p.age)<18)return null;
  let grams=0;const ids=new Set<number>();
  for(const pile of items){
    const o=pile.owner;
    if(!o||!('pawnId' in o)||o.pawnId!==p.id||!['inventory','equipment','apparel'].includes(o.type))continue;
    const unit=physicalTravelUnitMass(pile,version);
    if(unit===undefined||!Number.isSafeInteger(pile.quantity)||pile.quantity<1
      ||o.type!=='inventory'&&pile.quantity!==1||ids.has(pile.id))return null;
    ids.add(pile.id);grams+=unit*pile.quantity;
    if(!Number.isSafeInteger(grams))return null;
  }
  return {grams,capacityGrams:35000};
}
/** Pass trip.items off-map; the default only consults live map possessions. */
export function commercialMass(w:World,p:Pawn,items:readonly MaterialPile[]=w.piles):CommercialMass|null {
  return commercialPawnMass(p,items,w.schemaVersion);
}
