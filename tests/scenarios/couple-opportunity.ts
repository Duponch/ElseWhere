import {newCorePathBudget297} from '../../src/sim/core-path-budget-297.ts';
import {coupleOpportunityRoll285} from '../../src/sim/couple-random-285.ts';
import {coupleBiologicalYears285,coupleHourlyChance285,coupleMtbHours285} from '../../src/sim/couple-rules-285.ts';
import {createDeteriorationState} from '../../src/sim/deterioration-content.ts';
import {pawnBody} from '../../src/sim/health-rules.ts';
import {medicalPain} from '../../src/sim/injury-state.ts';
import {relationshipIndex} from '../../src/sim/relationship-runtime.ts';
import {knownRomanceChanceFactor,romanceAgeFactor} from '../../src/sim/relationship-state.ts';
import {opinionOf} from '../../src/sim/social-state.ts';
import {romanceTraitFactor361} from '../../src/sim/trait-opinions-361.ts';
import type {Pawn,World} from '../../src/sim/types.ts';

/** Only for an unplayed fixture declaring its initial event date. */
export function setCoupleFixtureTick(world:World,tick:number):void {
  world.tick=tick;
  world.corePathBudget297=newCorePathBudget297(tick);
  world.deterioration=createDeteriorationState(world.seed,tick);
}

export function prepareCoupleFixtureCheck(world:World,a:Pawn,b:Pawn,positive=true):number {
  const index=relationshipIndex(world);
  const person=(p:Pawn,q:Pawn)=>{
    const age=coupleBiologicalYears285(p)!,otherAge=coupleBiologicalYears285(q)!;
    return {ageYears:age,pain:p.health?medicalPain(p.health):0,
      consciousness:pawnBody(p).capacities.consciousness,opinion:opinionOf(p,q.id,world.tick,world),
      attraction:romanceAgeFactor(age,otherAge)*knownRomanceChanceFactor(index,p.id,q.id)*romanceTraitFactor361(world,p,q)};
  };
  const mtb=coupleMtbHours285(person(a,b),person(b,a));
  if(mtb===undefined||!Number.isFinite(mtb))throw Error('Prepared real pair has no finite opportunity');
  const chance=coupleHourlyChance285(mtb),initial=world.tick;
  for(let n=0;n<2000;n++){
    const tick=initial+n*250;
    if((coupleOpportunityRoll285(world.seed,a.id,tick*10)<chance)===positive){
      setCoupleFixtureTick(world,tick);
      return chance;
    }
  }
  throw Error('No matching opportunity in the declared clock range');
}
