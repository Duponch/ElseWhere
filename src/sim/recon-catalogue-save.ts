/** Catalogue V378 is prospective: no identifier or permission can be smuggled
 * into an older envelope, including visitors, trade history and off-map items. */
import {isCoreDrug395,isDrugRecipe395,isDrugResearch395} from './core-drugs-395.ts';

const RECON_ITEMS=new Set(['uranium','recon-armor','unfinished-recon-armor']);
const MARINE_ITEMS=new Set(['marine-armor','marine-helmet','unfinished-marine-armor','unfinished-marine-helmet']);
export function validReconCatalogueTransport(value:unknown,version:number):boolean {
  if(version>=396)return true;
  const futureItem=(item:string)=>item==='shield-belt'||item==='unfinished-shield-belt'||version<395&&(isCoreDrug395(item)||item==='psychoid-leaves'||item==='psychoid')||version<394&&(item==='chocolate'||item==='cloth-mask'||item.endsWith('-cloth-mask'))||version<393&&MARINE_ITEMS.has(item)||version<241&&RECON_ITEMS.has(item);
  const visit=(v:unknown):boolean=>{
    if(Array.isArray(v))return v.every(visit);
    if(!v||typeof v!=='object')return true;
    for(const [key,child] of Object.entries(v)){
      if(key==='shield396'||key==='shieldBelts'||key==='project'&&child==='shield-belts')return false;
      if(version<395&&(key==='coreDrug395'||key==='coreDrugs395'||key==='drugs395'||key==='psychiteRefining'||key==='goJuiceProduction'))return false;
      if(['item','kind','ore','family','plant'].includes(key)&&typeof child==='string'&&futureItem(child))return false;
      if(key==='recipe'&&(child==='make-shield-belt'||version<395&&isDrugRecipe395(child)||version<394&&child==='cloth-mask'||version<393&&(child==='make-marine-armor'||child==='make-marine-helmet')||version<241&&child==='make-recon-armor'))return false;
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
