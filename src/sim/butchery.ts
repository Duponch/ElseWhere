import {specialFiltersAccept660} from './special-filters-660.ts';
import {butcherYieldFactor646} from './game-profile.ts';
import {pileById,appendPileEntries} from './pile-identity-directory.ts';
import {planAnimalBodyRetirement256} from './animal-body-retirement-256.ts';
import { butcherStationEfficiency } from './food-workstations.ts';
import { corpseProducts,thrumboHornFromCorpse382,elephantTusksFromCorpse412 } from './corpses.ts';
import { butcheryEfficiency,completedCookingSkill,roundYield } from './cooking-statistics.ts';
import { freshRot } from './food-preservation.ts';
import { planGroundPlacement } from './ground-placement.ts';
import { healthRandom } from './health.ts';
import { ITEM_DEFINITIONS,type ItemId } from './items.ts';
import { addMaterial,materialCanFit,refreshStock } from './materials.ts';
import type { CookingBill } from './cooking-types.ts';
import type { ProductionContext } from './production-output.ts';
import type { Cell,MaterialPile,Pawn,World } from './types.ts';
import { animalSpecies } from './animal-species.ts';
import { structureById } from './structure-navigation.ts';
import { corpsePawn,destroyHumanCorpse } from './human-corpses.ts';
import { HUMAN_MODEL } from './body-model.ts';
import { isWithinPart } from './injury-rules.ts';
import { humanConsumedPartAbsent382 } from './corpse-anatomy.ts';
import { noteHumanButchery422,canButcherCorpse422 } from './human-butchery-422.ts';
import { artificialPartCovering } from './artificial-parts-rules.ts';
import { MALNUTRITION_UNIT } from './malnutrition.ts';

/** Products are decided together; the secondary output is placed in physical
 * reach, while the first output uses the existing single-cargo delivery task. */
export function finishButchery(world:World,pawn:Pawn,bill:CookingBill,context:ProductionContext):boolean {
  const task=pawn.cooking!,corpse=pileById(world,task.ingredients[0]?.pileId);
  if(!corpse||!canButcherCorpse422(world,corpse,pawn.id)||!specialFiltersAccept660(bill.refused660,corpse,world.pawns)||corpse.owner.type!=='ground')return false;
  const skill=completedCookingSkill(pawn,task.workTicks??0),worker={...pawn,skills:{...pawn.skills,cooking:skill}};
  const station=structureById(world,task.stationId);if(!station)return false;
  const person=corpse.humanCorpse?corpsePawn(world,corpse):undefined;
  const health=person?.health;
  const coverage=person&&health?HUMAN_MODEL.parts.reduce((sum,p,index)=>sum+(
    health.missing.some(m=>isWithinPart(p.id,m.part))||artificialPartCovering(health,p.id)||humanConsumedPartAbsent382(person,p.id)?0:HUMAN_MODEL.coverage[index]!
  ),0):0;
  const woundFactor=health?.injuries.some(i=>i.kind!=='execution-cut'&&(!i.scar||i.scar.threshold!==i.severity))?.66:1;
  const size=health?.humanHealthScale===Math.fround(.9)?.8:1;
  const edible=coverage*woundFactor*size,multiplier=1-.6*(health?.malnutrition??0)/MALNUTRITION_UNIT;
  const yieldCurve=(amount:number)=>amount<=5?amount*14/5:amount<=40?14+(amount-5)*26/35:amount;
  // Schema 646: Difficulty.butcherYieldFactor (StatPart_Difficulty_ButcherYield), before the stat's curve.
  const difficulty=butcherYieldFactor646(world);
  const raw=person?{meat:{item:'human-meat' as const,quantity:yieldCurve(140*edible*multiplier*difficulty)},leather:{item:'humanleather' as const,quantity:yieldCurve(75*edible*difficulty)}}:corpseProducts(corpse,difficulty);if(!raw)return false;
  const factor=butcheryEfficiency(worker)*butcherStationEfficiency(station),random={rng:world.rng};
  const meat=roundYield(raw.meat.quantity*factor,()=>healthRandom(random)),leather=roundYield(raw.leather.quantity*factor,()=>healthRandom(random));
  const meatItem=raw.meat.item as ItemId,leatherItem=raw.leather.item,primaryQuantity=Math.min(meat,ITEM_DEFINITIONS[meatItem].stackLimit);
  const ledger=world.butchery??{completed:0,meat:0,leather:0};
  if(![ledger.completed+1,ledger.meat+meat,ledger.leather+leather].every(Number.isSafeInteger))return false;
  const contents=world.schemaVersion>=256&&!person?planAnimalBodyRetirement256(world,corpse.id,false):undefined;if(world.schemaVersion>=256&&!person&&!contents)return false;
  const piles=world.piles.filter(p=>p!==corpse&&!contents?.pileIds.has(p.id)),projected={...world,jobs:world.jobs.map(j=>({...j,escrow:{...j.escrow}})),piles:piles.map(p=>({...p,owner:{...p.owner}}))};
  const placements:{item:ItemId;cell:Cell;quantity:number}[]=[];
  const reserve=(item:ItemId,quantity:number):boolean=>{
    if(quantity<=0)return true;const plan=planGroundPlacement(projected,quantity,pawn,item);if(!plan)return false;
    for(const entry of plan){if(!materialCanFit(projected,ITEM_DEFINITIONS[item].kind,entry.quantity,{type:'ground',...entry.cell},item))return false;placements.push({item,...entry});addMaterial(projected,ITEM_DEFINITIONS[item].kind,entry.quantity,{type:'ground',...entry.cell},item);}
    return true;
  };
  if(!reserve(meatItem,meat-primaryQuantity)||(leather>0&&(leatherItem===null||!reserve(leatherItem,leather)))||world.schemaVersion>=382&&!reserve('thrumbo-horn',thrumboHornFromCorpse382(corpse.corpse)))return false;
  if(world.schemaVersion>=412&&!reserve('elephant-tusk',elephantTusksFromCorpse412(corpse.corpse)))return false;
  const identities=(primaryQuantity?1:0)+projected.nextId-world.nextId;
  if(piles.length+identities>32768||!Number.isSafeInteger(world.nextId+identities))return false;
  // From this point nothing can fail: no actor, source, RNG or learning was
  // mutated before every product and capacity was proven possible.
  if(person&&!destroyHumanCorpse(world,corpse,'butchery')||contents&&!contents.commit())return false;
  if(!person)world.piles=piles;
  world.rng=random.rng;pawn.skills.cooking=skill;
  world.butchery={completed:ledger.completed+1,meat:ledger.meat+meat,leather:ledger.leather+leather};
  for(const placement of placements){
    addMaterial(world,ITEM_DEFINITIONS[placement.item].kind,placement.quantity,{type:'ground',...placement.cell},placement.item);
  }
  if(primaryQuantity){
    const id=world.nextId++;
    appendPileEntries(world.piles,{id,item:meatItem,kind:ITEM_DEFINITIONS[meatItem].kind,quantity:primaryQuantity,owner:{type:'pawn',pawnId:pawn.id},...freshRot(meatItem,world.tick)});
    task.ingredients=[];task.productId=id;task.phase='output';task.progress=0;delete task.workTicks;task.storageId=null;delete task.storageQuantity;
  }else {pawn.cooking=null;if(pawn.orders.active==='cook')pawn.orders.active=null;pawn.state='idle';}
  pawn.path=[];pawn.planCooldown=0;
  if(bill.mode==='times')bill.target=Math.max(0,bill.target-1);
  if(person)noteHumanButchery422(world,pawn);
  refreshStock(world);context.event(`${pawn.name} a dépecé ${person?'une dépouille humaine':animalSpecies(corpse.corpse!.species).label} : ${meat} viande, ${leather} cuir.`);
  return true;
}
