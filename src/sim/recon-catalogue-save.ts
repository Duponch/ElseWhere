import {isUtilityApparel416,isPackWorkpiece416,isPackRecipe416} from './utility-apparel-content-416.ts';
/** Catalogue V378 is prospective: no identifier or permission can be smuggled
 * into an older envelope, including visitors, trade history and off-map items. */
import {isCoreDrug395,isDrugRecipe395,isDrugResearch395,coreDrugInVersion395,drugRecipeInVersion395} from './core-drugs-395.ts';

const RECON_ITEMS=new Set(['uranium','recon-armor','unfinished-recon-armor']);
const MARINE_ITEMS=new Set(['marine-armor','marine-helmet','unfinished-marine-armor','unfinished-marine-helmet']);
export function validReconCatalogueTransport(value:unknown,version:number):boolean {
  return validReconCatalogue(value,version,false);
}
/** Private graph from the text decoder and its synchronous migrations. */
export function validDecodedReconCatalogueTransport(value:unknown,version:number):boolean {
  return validReconCatalogue(value,version,true);
}
function validReconCatalogue(value:unknown,version:number,decodedSave:boolean):boolean {
  if(version>=416)return true;
  const futureUtility=(item:unknown)=>item==='skull'||isUtilityApparel416(item)||isPackWorkpiece416(item);
  const futureItem=(item:string)=>futureUtility(item)||version<397&&(version<396&&(item==='shield-belt'||item==='unfinished-shield-belt')||isCoreDrug395(item)&&!coreDrugInVersion395(item,version)||item==='smokeleaf-leaves'||item==='smokeleaf'||version<395&&(item==='psychoid-leaves'||item==='psychoid')||version<394&&(item==='chocolate'||item==='cloth-mask'||item.endsWith('-cloth-mask'))||version<393&&MARINE_ITEMS.has(item)||version<241&&RECON_ITEMS.has(item));
  const visit=(v:unknown):boolean=>{
    if(Array.isArray(v))return v.every(visit);
    if(!v||typeof v!=='object')return true;
    if(decodedSave){
      // The decoded graph has only data properties. Enumerate in the same
      // own-key order without allocating a pair for every field in the grid.
      const row=v as Record<string,unknown>;
      for(const key of Object.keys(row))if(!visitField(v,key,row[key]))return false;
    }else for(const [key,child] of Object.entries(v))if(!visitField(v,key,child))return false;
    return true;
  };
  const visitField=(v:object,key:string,child:unknown):boolean=>{
      switch(key){
        case 'charges416': case 'utilityApparelJob416': case 'psychicShockUntil416': case 'smokepopBelt':return false;
        case 'shield396': case 'shieldBelts':if(version<396)return false;break;
        case 'shieldImpact397': case 'psychoidBrewing': case 'wakeUpProduction':if(version<397)return false;break;
        case 'coreDrug395': case 'coreDrugs395': case 'drugs395': case 'psychiteRefining': case 'goJuiceProduction':if(version<395)return false;break;
        case 'item': case 'kind': case 'ore': case 'family':
          if(typeof child==='string'&&futureItem(child))return false;break;
        case 'plant':
          if(typeof child==='string'&&futureItem(child)||version<395&&child==='cocoa')return false;break;
        case 'species':if(version<395&&child==='cocoa')return false;break;
        case 'cocoa':if(version<395&&Object.hasOwn(v,'project'))return false;break;
        case 'marineArmor':if(version<393&&Object.hasOwn(v,'project'))return false;break;
        case 'project':
          if(child==='smokepop-belt'||version<396&&child==='shield-belts'||version<397&&(child==='psychoid-brewing'||child==='wake-up-production')
            ||version<395&&(isDrugResearch395(child)||child==='cocoa')||version<393&&child==='marine-armor')return false;break;
        case 'recipe':
          if(isPackRecipe416(child)||version<396&&child==='make-shield-belt'||isDrugRecipe395(child)&&!drugRecipeInVersion395(child,version)
            ||version<394&&child==='cloth-mask'||version<393&&(child==='make-marine-armor'||child==='make-marine-helmet')||version<241&&child==='make-recon-armor')return false;break;
        case 'allowedItems': case 'allowed':
          if(Array.isArray(child)&&child.some(i=>typeof i==='string'&&futureItem(i)))return false;break;
        case 'items': case 'filters': case 'bought': case 'sold':
          if(child&&typeof child==='object'&&Object.keys(child).some(futureItem))return false;break;
      }
      return !child||typeof child!=='object'||visit(child);
  };
  return visit(value);
}
