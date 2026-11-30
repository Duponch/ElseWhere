import {CORE_DRUGS_395,isCoreDrug395,socialCoreDrug397} from './core-drugs-395.ts';
import {accessibleSources394,offerJoyIngestion394} from './recreation-ingestion-394.ts';
import {chemicalPiles383,coreDrugPiles395} from './pile-index.ts';
import {isRoofed} from './roof-rules.ts';
import {blockedCells,routeToCell} from './pathfinding.ts';
import {search} from './work-planner.ts';
import {pawnBody} from './health-rules.ts';
import type {Chemical395} from './drug-clinical-395.ts';
import type {MedicalRandom} from './injury-types.ts';
import type {NeedContext} from './needs.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export type BingeChemical398=Chemical395|'alcohol'|'ambrosia';
export type BingeCategory398='any'|'social'|'hard';
export type WithdrawalBinge398={chemical:BingeChemical398;category:BingeCategory398};
export const bingeChemicals398:readonly BingeChemical398[]=['alcohol','ambrosia','go-juice','luciferium','psychite','smokeleaf','wake-up'];
const chemicalOf=(pile:MaterialPile):BingeChemical398|undefined=>
  pile.item==='beer'?'alcohol':pile.item==='ambrosia'?'ambrosia':isCoreDrug395(pile.item)?CORE_DRUGS_395[pile.item].chemical:undefined;
const categoryOf=(pile:MaterialPile):BingeCategory398|'medical'=>
  pile.item==='luciferium'?'medical':pile.item==='beer'||pile.item==='ambrosia'||socialCoreDrug397(pile.item)?'social':'hard';
function bingeSources(world:World,pawn:Pawn):MaterialPile[] {
  return accessibleSources394(world,pawn,[
    ...chemicalPiles383(world,'beer'),...chemicalPiles383(world,'ambrosia'),...coreDrugPiles395(world),
  ]).filter(p=>p.owner.type==='inventory'||p.owner.type==='ground'&&
    (isRoofed(world,p.owner.z*world.width+p.owner.x)||(p.owner.x-pawn.x)**2+(p.owner.z-pawn.z)**2<=45**2));
}

export function chooseWithdrawalBinge398(world:World,pawn:Pawn,category:'social'|'hard',random:MedicalRandom):WithdrawalBinge398|undefined {
  const candidates=bingeSources(world,pawn);
  if(!candidates.length)return;
  const goals=new Set<number>();
  for(const {owner} of candidates)if(owner.type==='ground')goals.add(owner.z*world.width+owner.x);
  const reach=goals.size?search(world,pawn,blockedCells(world),new Set(),{remaining:1,pairs:0},goals):null;
  const available=candidates.filter(({owner})=>owner.type==='inventory'||owner.type==='ground'&&reach&&routeToCell(world,owner,reach));
  const preferred=available.filter(p=>categoryOf(p)===category);
  if(!preferred.length&&(category==='social'||!available.some(p=>categoryOf(p)==='social')))return;
  const addictions=pawn.health?.drugs395?.addictions;
  const dependent=bingeChemicals398.filter(chemical=>available.some(p=>chemicalOf(p)===chemical)&&
    (chemical==='alcohol'?pawn.health?.alcohol?.addiction:chemical==='ambrosia'?pawn.health?.ambrosia382?.addiction:addictions?.[chemical]));
  const choices=dependent.length?dependent:bingeChemicals398.filter(chemical=>(preferred.length?preferred:available).some(p=>chemicalOf(p)===chemical));
  return {chemical:choices[Math.floor(random()*choices.length)]!,category:dependent.length||!preferred.length?'any':category};
}

export function processWithdrawalBinge398(world:World,pawn:Pawn,context:NeedContext,binge:WithdrawalBinge398):boolean {
  if(pawn.need||pawn.needCooldown>0||pawn.medicalSleep||pawn.state==='downed'||pawn.state==='sleeping'||pawn.burning||pawn.stun)return false;
  const eligible=bingeSources(world,pawn).filter(p=>chemicalOf(p)===binge.chemical&&(binge.category==='any'||categoryOf(p)===binge.category));
  if(!eligible.length)return false;
  const {eating,manipulation}=pawnBody(pawn).capacities;
  return eating>0&&manipulation>0&&offerJoyIngestion394(world,pawn,context,eligible,'binge')!=='unavailable';
}
