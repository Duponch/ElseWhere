import {CORE_DRUGS_395,isCoreDrug395,socialCoreDrug397} from './core-drugs-395.ts';
import {chemicalPiles383,coreDrugPiles395} from './pile-index.ts';
import {isRoofed} from './roof-rules.ts';
import {blockedCells,routeToCell} from './pathfinding.ts';
import {search,type SearchBudget} from './work-planner.ts';
import {isColonist} from './affiliation.ts';
import {carrierOf} from './rescue-state.ts';
import {bingeChemicals398,type BingeChemical398,type WithdrawalBinge398} from './withdrawal-binge-398.ts';
import type {MedicalRandom} from './injury-types.ts';
import {SCHEMA_BINGES_CATATONIA} from './catatonic-state.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

/** Mood-caused drug binges as Core (Binging_DrugMajor, Binging_DrugExtreme).
 * From this schema a mood binge names its chemical like a withdrawal binge,
 * and every drug binge chooses it with Core's AddictionUtility.CanBingeOnNow. */
export const isDrugBingesSchema=(version:number):boolean=>Number(version)>=SCHEMA_BINGES_CATATONIA;
export type BingeCategory='social'|'hard';

const chemicalOf=(pile:MaterialPile):BingeChemical398|undefined=>
  pile.item==='beer'?'alcohol':pile.item==='ambrosia'?'ambrosia':isCoreDrug395(pile.item)?CORE_DRUGS_395[pile.item].chemical:undefined;
/** ThingDef.ingestible.drugCategory: beer, ambrosia, smokeleaf joint and
 * psychite tea are Social; luciferium Medical; the others Hard. */
const categoryOf=(pile:MaterialPile):BingeCategory|'medical'=>
  pile.item==='luciferium'?'medical':pile.item==='beer'||pile.item==='ambrosia'||socialCoreDrug397(pile.item)?'social':'hard';
/** ChemicalDef.canBinge: false only for luciferium. */
const canBinge=(chemical:BingeChemical398):boolean=>chemical!=='luciferium';

/** CanBingeOnNow's candidates: the map's drugs (ListerThings, so not held
 * in an inventory), unfogged, roofed or within 45 cells. Forbidden or
 * reserved drugs still count, as in Core. */
function mapDrugs(world:World,pawn:Pawn):MaterialPile[] {
  return [...chemicalPiles383(world,'beer'),...chemicalPiles383(world,'ambrosia'),...coreDrugPiles395(world)].filter(p=>{
    if(p.quantity<=0||p.owner.type!=='ground')return false;
    const {x,z}=p.owner,cell=z*world.width+x;
    if(world.tiles[cell]?.fogged||!canBinge(chemicalOf(p)!))return false;
    return isRoofed(world,cell)||(x-pawn.x)**2+(z-pawn.z)**2<=45**2;
  });
}
/** pawn.CanReach(drug, ClosestTouch, Danger.Deadly) for at least one of
 * these drugs: the search stops at the nearest. null: the search was deferred. */
function anyReachable(world:World,pawn:Pawn,drugs:readonly MaterialPile[],budget?:SearchBudget):boolean|null {
  if(!drugs.length)return false;
  const goals=new Set(drugs.map(p=>{const o=p.owner as {x:number;z:number};return o.z*world.width+o.x;}));
  const reach=search(world,pawn,blockedCells(world),new Set(),budget??{remaining:1,pairs:0},goals);
  if(!reach)return null;
  return drugs.some(p=>!!routeToCell(world,p.owner as {x:number;z:number},reach));
}
const ofChemical=(drugs:readonly MaterialPile[],chemical:BingeChemical398,category:BingeCategory|'any')=>
  drugs.filter(p=>chemicalOf(p)===chemical&&(category==='any'||categoryOf(p)===category));
/** AddictionUtility.CanBingeOnNow(pawn, chemical, category). */
const canBingeOnNow=(world:World,pawn:Pawn,drugs:readonly MaterialPile[],chemical:BingeChemical398,category:BingeCategory|'any',budget?:SearchBudget)=>
  anyReachable(world,pawn,ofChemical(drugs,chemical,category),budget);
/** The chemicals of the list the pawn can binge on now. null: deferred. */
function bingeable(world:World,pawn:Pawn,drugs:readonly MaterialPile[],chemicals:readonly BingeChemical398[],category:BingeCategory|'any',budget?:SearchBudget):BingeChemical398[]|null {
  const out:BingeChemical398[]=[];
  for(const c of chemicals){const now=canBingeOnNow(world,pawn,drugs,c,category,budget);if(now===null)return null;if(now)out.push(c);}
  return out;
}
/** Hediff_Addiction of the pawn, in the ChemicalDef order. */
function addictions(pawn:Pawn):BingeChemical398[] {
  const h=pawn.health,drugs=h?.drugs395?.addictions;
  return bingeChemicals398.filter(c=>c==='alcohol'?!!h?.alcohol?.addiction:c==='ambrosia'?!!h?.ambrosia382?.addiction:!!drugs?.[c]);
}

/** MentalStateWorker_BingingDrug.StateCanOccur with the base worker's
 * colonistsOnly and prisonersCanDo false, for a spawned, awake pawn: one
 * reachable drug of the state's category, or Social for the Hard one. */
export function moodDrugBingeAdmission(world:World,pawn:Pawn,category:BingeCategory,budget?:SearchBudget):boolean|null {
  if(!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.raid||pawn.podRescue||pawn.mental?.crisis||['dead','downed','sleeping'].includes(pawn.state)||carrierOf(world,pawn.id))return false;
  const drugs=mapDrugs(world,pawn).filter(p=>categoryOf(p)===category||category==='hard'&&categoryOf(p)==='social');
  return anyReachable(world,pawn,drugs,budget);
}
/** MentalBreakWorker_BingingDrug.CommonalityFor (mood-caused): base 1,
 * ×1.4×n for the n addictions the pawn can binge on now, then the
 * DrugDesire trait ×2.5 (chemical interest) or ×5 (chemical fascination). */
export function moodDrugBingeWeight(world:World,pawn:Pawn,budget?:SearchBudget):number|null {
  let weight=1;
  const own=addictions(pawn);
  if(own.length){
    const now=bingeable(world,pawn,mapDrugs(world,pawn),own,'any',budget);
    if(now===null)return null;
    if(now.length>0)weight*=1.4*now.length;
  }
  return weight*(pawn.traits?.includes('chemical-fascination')?5:pawn.traits?.includes('chemical-interest')?2.5:1);
}
/** MentalState_BingingDrug.ChooseRandomChemical: an addiction the pawn can
 * binge on (category Any), else a chemical of the state's category, else any
 * bingeable chemical, else any chemical at all. */
export function chooseDrugBinge(world:World,pawn:Pawn,category:BingeCategory,random:MedicalRandom):WithdrawalBinge398 {
  const drugs=mapDrugs(world,pawn),pick=(list:readonly BingeChemical398[])=>list[Math.floor(random()*list.length)]!;
  const own=bingeable(world,pawn,drugs,addictions(pawn),'any')??[];
  if(own.length)return {chemical:pick(own),category:'any'};
  const ofCategory=bingeable(world,pawn,drugs,bingeChemicals398,category)??[];
  if(ofCategory.length)return {chemical:pick(ofCategory),category};
  const any=bingeable(world,pawn,drugs,bingeChemicals398,'any')??[];
  return {chemical:pick(any.length?any:bingeChemicals398),category:'any'};
}
