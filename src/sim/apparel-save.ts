import {isOrbitalArmorItem626} from './orbital-armor-items-626.ts';
import {isFarmAnimalItem454} from './farm-animals-454.ts';
import {isNewMetalFlakHelmet503,METAL_FLAK_HELMET_SCHEMA_503} from './metal-flak-helmet-503.ts';
import {isHumanLeather422} from './special-textiles-383.ts';
import {isOrbitalTargeter421,isUtilityApparel416,validUtilityApparelCharges416} from './utility-apparel-content-416.ts';
import {EXOTIC_STOCK_CARGO_SCHEMA_450,isPsychicLanceStock450} from './exotic-stock-cargo-450.ts';
import {isPatchleather403} from './special-textiles-383.ts';
import {isNewGarment402} from './apparel-definitions.ts';
import {validShieldState396} from './shield-belt-content-396.ts';
import {isSchema263OrLater,isSchema284OrLater} from './schema-compatibility-257.ts';
import {isGarmentItem312,isHatItem353} from './apparel-definitions.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import {validApparelProvenance284} from './apparel-provenance-284.ts';
import {isSchema279OrLater} from './schema-compatibility-257.ts';
import {isOrdinaryApparel279} from './apparel-trade-279.ts';
import {isTextileApparelItem308} from './textile-apparel-308.ts';
import {isDevilstrandApparel358} from './devilstrand-358.ts';
import {isSpecialApparel383} from './special-textiles-383.ts';
import {validStartingApparelColor256} from './starting-apparel-color-256.ts';
import {validActiveApparelColor383} from './apparel-active-color-383.ts';
import { V91_ITEM_IDS } from './biome-items.ts';
import {isCoreStartingApparel256} from './starting-gear-256.ts';
import { V120_ANIMAL_PRODUCT_ITEMS } from './animal-product-items.ts';
import { adjacent } from './pathfinding.ts';
import { APPAREL,apparelDefinition,conflictsWith,isApparelItem,newApparelState,type ApparelItem } from './apparel-rules.ts';
import {apparelMaximum525,validApparelMaximum525} from './apparel-durability-525.ts';
import { WEAPON_QUALITIES } from './equipment-rules.ts';
import {isSmithingApparel267} from './smithing-apparel-267.ts';
import type { MaterialPile,World } from './types.ts';

const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const capturedApparel=(item:ApparelItem,version:number):MaterialPile=>({id:0,kind:'apparel',item,quantity:1,owner:{type:'ground',x:0,z:0},apparel:newApparelState(item,undefined,version)});
const capturedApparelCandidates=(version:number):MaterialPile[]=>{
  const seen=new Set<string>(),out:MaterialPile[]=[];
  for(const item of Object.keys(APPAREL) as ApparelItem[]){
    if(version<METAL_FLAK_HELMET_SCHEMA_503&&isNewMetalFlakHelmet503(item))continue;
    if(version<403&&(item==='wood-war-mask'||isPatchleather403(item)))continue;
    if(version<402&&isNewGarment402(item)||version<400&&item.endsWith('-tribal-headdress')||version<399&&item.endsWith('-hood')
      ||version<396&&item==='shield-belt'||version<394&&item.endsWith('-cloth-mask')||version<393&&(item==='marine-armor'||item==='marine-helmet'))continue;
    if(version<454&&isFarmAnimalItem454(item)||version<422&&isHumanLeather422(item)||version<421&&isOrbitalTargeter421(item)||version<420&&item==='flak-jacket'||version<416&&isUtilityApparel416(item)||version<408&&item==='psychic-foil-helmet'||version<267&&isSmithingApparel267(item)||version<383&&isSpecialApparel383(item))continue;
    if(version<256&&isCoreStartingApparel256(item))continue;
    const historical=item==='flak-vest'||item==='cloth-shirt'||version>=72&&item==='cloth-tribalwear';
    if(version<90&&!historical||version<91&&V91_ITEM_IDS.includes(item)||version<120&&V120_ANIMAL_PRODUCT_ITEMS.includes(item)||version<141&&item==='flak-helmet'||version<148&&item==='recon-helmet'||version<241&&item==='recon-armor'||version<245&&item.endsWith('-tuque')||version<178&&item.startsWith('foxfur-')||version<308&&isTextileApparelItem308(item)||version<312&&isGarmentItem312(item)||version<353&&isHatItem353(item)||version<358&&isDevilstrandApparel358(item))continue;
    const key=item==='flak-jacket'?item:APPAREL[item].family??item;
    if(seen.has(key))continue;
    seen.add(key);out.push(capturedApparel(item,version));
  }
  return out;
};
export function validApparelShape(p:Record<string,unknown>,version:number):boolean {
  if(version<METAL_FLAK_HELMET_SCHEMA_503&&isNewMetalFlakHelmet503(p.item))return false;
  if(version<403&&(p.item==='wood-war-mask'||isPatchleather403(p.item)))return false;
  if(version<402&&isNewGarment402(p.item))return false;
  if(version<400&&typeof p.item==='string'&&p.item.endsWith('-tribal-headdress'))return false;
  if(version<399&&typeof p.item==='string'&&p.item.endsWith('-hood'))return false;
  if(p.kind!=='apparel')return p.apparel===undefined;
  const a=p.apparel;
  if(version<63||typeof p.item!=='string'||!Object.hasOwn(APPAREL,p.item)||!record(a))return false;
  if(!validApparelProvenance284(a,version))return false;
  const item=p.item as ApparelItem,definition=APPAREL[item];
  const lanceCargo=version>=EXOTIC_STOCK_CARGO_SCHEMA_450&&isPsychicLanceStock450(item);
  if(version<454&&isFarmAnimalItem454(item)||version<422&&isHumanLeather422(item)||version<421&&isOrbitalTargeter421(item)||version<420&&item==='flak-jacket'||version<416&&isUtilityApparel416(item)||version<408&&item==='psychic-foil-helmet'||version<267&&isSmithingApparel267(item)||version<383&&isSpecialApparel383(item))return false;
  if(isUtilityApparel416(item)
    ?!validUtilityApparelCharges416(item,a.quality,a.charges416)
    :Object.hasOwn(a,'charges416'))return false;
  if(item==='shield-belt'?(version<396||typeof a.quality!=='string'||!(WEAPON_QUALITIES as readonly string[]).includes(a.quality)||!validShieldState396(a.shield396,a.quality as typeof WEAPON_QUALITIES[number])):Object.hasOwn(a,'shield396'))return false;
  if(!validStartingApparelColor256(a,item,version)||!validActiveApparelColor383(a,version))return false;
  if(version<256&&isCoreStartingApparel256(item))return false;
  const historical=item==='flak-vest'||item==='cloth-shirt'||version>=72&&item==='cloth-tribalwear';
  if(version<90&&!historical||version<91&&V91_ITEM_IDS.includes(item)||version<120&&V120_ANIMAL_PRODUCT_ITEMS.includes(item)||version<141&&item==='flak-helmet'||version<148&&item==='recon-helmet'||version<241&&item==='recon-armor'||version<245&&item.endsWith('-tuque')||version<178&&item.startsWith('foxfur-')||version<308&&isTextileApparelItem308(item)||version<312&&isGarmentItem312(item)||version<353&&isHatItem353(item)||version<358&&isDevilstrandApparel358(item))return false;
  return validApparelMaximum525(item,a,version)&&Object.keys(a).every(k=>['quality','hitPoints','forbidden','maximum525',...(isUtilityApparel416(item)?['charges416']:[]),...(item==='shield-belt'?['shield396']:[]),...(version>=90?['material','forced']:[]),...(isSchema256Or257(version)?['birthColor']:[]),...(isSchema284OrLater(version)?['corpseWear284']:[]),...(version>=383?['activeColor383']:[])].includes(k))
    &&typeof a.quality==='string'&&(WEAPON_QUALITIES as readonly string[]).includes(a.quality)
    &&typeof a.hitPoints==='number'&&Number.isInteger(a.hitPoints)&&a.hitPoints>0&&a.hitPoints<=apparelMaximum525(item,a)
    &&(version<90?a.material===undefined:definition.material===undefined?a.material===undefined:a.material===definition.material)
    &&(a.forbidden===undefined||a.forbidden===true)&&(a.forced===undefined||a.forced===true)
    // Ordinary garments gain inventory custody only in279; the three remaining
    // carried armor types join in284. Actual custodian and holder membership
    // remain the owning domain's responsibility.
    &&!(a.forbidden===true&&a.forced===true)&&p.quantity===1&&record(p.owner)&&typeof p.owner.type==='string'&&['ground','pawn','apparel',...(lanceCargo||isSchema279OrLater(version)&&isOrdinaryApparel279(item)||version>=421&&isOrbitalTargeter421(item)||version>=420&&item==='flak-jacket'||version>=METAL_FLAK_HELMET_SCHEMA_503&&isNewMetalFlakHelmet503(item)||version>=241&&item==='recon-armor'||version>=408&&item==='psychic-foil-helmet'||version>=393&&(item==='marine-armor'||item==='marine-helmet')||version>=267&&isSmithingApparel267(item)||isSchema284OrLater(version)&&['flak-vest','flak-helmet','recon-helmet'].includes(item)
      // Schema 636: armour bought at a settlement's post (flak trousers and the two belts too) is carried home in inventory.
      ||version>=636&&isOrbitalArmorItem626(item)?['inventory']:[]),...(version>=231?['starting-pod']:[]),...(isSchema284OrLater(version)?['trade-request284']:[]),
      // An item stash or a bandit camp holds the flak vest of its reward
      // (STASH_ITEMS) until the map is opened or the reward is paid.
      ...(isSchema263OrLater(version)?['world-site263']:[]),
      // Schema 338: Orbital_BulkGoods stocks and buys Clothing-tagged garments.
      ...(version>=338&&(lanceCargo||isOrdinaryApparel279(item)||isSmithingApparel267(item)||version>=626&&isOrbitalArmorItem626(item))?['orbital-ship','orbital-cargo']:[])].includes(p.owner.type)
    &&(a.forced===undefined||p.owner.type==='apparel');
}
export function validateApparel(world:World,version:number=world.schemaVersion):string[] {
  const errors:string[]=[];
  errors.push(...validateApparelOwners259(world.pawns,world.piles,version));
  for(const pawn of world.pawns){
    const t=pawn.equipmentTask;if(t?.action!=='wear'&&t?.action!=='remove')continue;
    const pile=world.piles.find(p=>p.id===t.itemId);if(!pile||!isApparelItem(pile.item)){errors.push('Missing apparel task target.');continue;}
    if(t.action==='wear'&&t.progress>0&&(pile.owner.type!=='ground'||!adjacent(pawn,pile.owner)&&(pawn.x!==pile.owner.x||pawn.z!==pile.owner.z)))errors.push('Dressing without physical contact.');
    const base=apparelDefinition(pile).equipTicks;
    // A replacement captures the exact work for the new garment plus every
    // incompatible piece that could have been worn when the order started.
    // Reconstruct those possibilities from the versioned catalogue: current
    // ground piles are transient and cannot prove what was initially worn.
    // Materials with the same family are equivalent for duration purposes.
    const candidates=capturedApparelCandidates(version).filter(other=>conflictsWith(other,pile));
    const sums=new Set<number>([base]);
    const visit=(index:number,chosen:MaterialPile[],sum:number):void=>{
      for(let i=index;i<candidates.length;i++){
        const other=candidates[i]!;
        if(chosen.some(existing=>conflictsWith(existing,other)))continue;
        const next=sum+apparelDefinition(other).equipTicks;
        sums.add(next);visit(i+1,[...chosen,other],next);
      }
    };
    visit(0,[],base);
    const durationValid=t.action==='wear'?sums.has(t.duration!):t.duration===base;
    if(!durationValid)errors.push('Invalid captured apparel duration.');
  }
  return errors;
}

/** Same actual worn-item rules, no active map task is fabricated. */
export function validateApparelOwners259(pawns:readonly {id:number}[],piles:readonly MaterialPile[],version:number):string[]{const errors:string[]=[],byPawn=new Map<number,MaterialPile[]>();
  for(const pile of piles)if(pile.owner.type==='apparel') {
    const id=pile.owner.pawnId,pawn=pawns.find(p=>p.id===id);
    if(!pawn||!isApparelItem(pile.item)||version<267&&isSmithingApparel267(pile.item)||pile.kind!=='apparel'||!pile.apparel||pile.apparel.forbidden||version>=90&&pile.apparel.material!==APPAREL[pile.item].material){errors.push('Invalid worn apparel owner.');continue;}
    const worn=byPawn.get(pawn.id)??[];
    if(worn.some(p=>conflictsWith(p,pile)))errors.push('Incompatible worn apparel.');
    worn.push(pile);byPawn.set(pawn.id,worn);
  }
return errors;}
