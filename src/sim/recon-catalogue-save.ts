import {isUtilityApparel416,isPackWorkpiece416,isPackRecipe416} from './utility-apparel-content-416.ts';
/** Catalogue V378 is prospective: no identifier or permission can be smuggled
 * into an older envelope, including visitors, trade history and off-map items. */
import {isCoreDrug395,isDrugRecipe395,isDrugResearch395,coreDrugInVersion395,drugRecipeInVersion395} from './core-drugs-395.ts';

const RECON_ITEMS=new Set(['uranium','recon-armor','unfinished-recon-armor']);
const MARINE_ITEMS=new Set(['marine-armor','marine-helmet','unfinished-marine-armor','unfinished-marine-helmet']);
export function validReconCatalogueTransport(value:unknown,version:number):boolean {
  if(version>=416)return true;
  const futureUtility=(item:unknown)=>item==='skull'||isUtilityApparel416(item)||isPackWorkpiece416(item);
  const futureItem=(item:string)=>futureUtility(item)||version<397&&(version<396&&(item==='shield-belt'||item==='unfinished-shield-belt')||isCoreDrug395(item)&&!coreDrugInVersion395(item,version)||item==='smokeleaf-leaves'||item==='smokeleaf'||version<395&&(item==='psychoid-leaves'||item==='psychoid')||version<394&&(item==='chocolate'||item==='cloth-mask'||item.endsWith('-cloth-mask'))||version<393&&MARINE_ITEMS.has(item)||version<241&&RECON_ITEMS.has(item));
  const visit=(v:unknown):boolean=>{
    if(Array.isArray(v))return v.every(visit);
    if(!v||typeof v!=='object')return true;
    for(const [key,child] of Object.entries(v)){
      if(key==='charges416'||key==='utilityApparelJob416'||key==='psychicShockUntil416'||key==='smokepopBelt'
        ||key==='project'&&child==='smokepop-belt'||key==='recipe'&&isPackRecipe416(child))return false;
      if(version<396&&(key==='shield396'||key==='shieldBelts'||key==='project'&&child==='shield-belts'))return false;
      if(version<397&&(key==='shieldImpact397'||key==='psychoidBrewing'||key==='wakeUpProduction'||key==='project'&&(child==='psychoid-brewing'||child==='wake-up-production')))return false;
      if(version<395&&(key==='coreDrug395'||key==='coreDrugs395'||key==='drugs395'||key==='psychiteRefining'||key==='goJuiceProduction'))return false;
      if(['item','kind','ore','family','plant'].includes(key)&&typeof child==='string'&&futureItem(child))return false;
      if(key==='recipe'&&(version<396&&child==='make-shield-belt'||isDrugRecipe395(child)&&!drugRecipeInVersion395(child,version)||version<394&&child==='cloth-mask'||version<393&&(child==='make-marine-armor'||child==='make-marine-helmet')||version<241&&child==='make-recon-armor'))return false;
      if(version<395&&(key==='project'&&(isDrugResearch395(child)||child==='cocoa')||key==='cocoa'&&Object.hasOwn(v,'project')||key==='species'&&child==='cocoa'||key==='plant'&&child==='cocoa'))return false;
      if(version<393&&(key==='project'&&child==='marine-armor'||key==='marineArmor'&&Object.hasOwn(v,'project')))return false;
      if((key==='allowedItems'||key==='allowed')&&Array.isArray(child)&&child.some(i=>typeof i==='string'&&futureItem(i)))return false;
      if(['items','filters','bought','sold'].includes(key)&&child&&typeof child==='object'&&Object.keys(child).some(i=>futureItem(i)))return false;
      if(!visit(child))return false;
    }
    return true;
  };
  return visit(value);
}
