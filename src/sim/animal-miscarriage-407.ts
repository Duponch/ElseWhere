import {actualAnimalProfile256} from './actual-animal-profile-256.ts';
import {medicalModel} from './body-model.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {freshMissing} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import {healthRandom} from './health.ts';
import {MALNUTRITION_UNIT} from './malnutrition.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {World} from './types.ts';

/** Hediff_Pregnant.TickInterval and Rand.MTBEventOccurs in Core 1.6.4871. */
export function checkAnimalMiscarriage407(world:World,animal:WildAnimal,random:{rng:number}):boolean {
  const health=animal.health;
  if(world.schemaVersion<407||!animal.pregnancy||!health||!groupPawnInterval256(animal.id,world.tick*10,1000,10))return false;
  const chance=1000/(2*60000);
  const underfed=animal.food<=0&&(health.malnutrition??0)>.1*MALNUTRITION_UNIT&&healthRandom(random)<chance;
  if(!underfed){
    let damage=0;
    for(const injury of health.injuries)if(injury.scar?.pain===undefined)damage+=injury.severity/HP_UNIT;
    if(health.missing.length){
      const model=medicalModel(health),missing=new Set(health.missing.map(part=>part.part));
      for(const part of health.missing){
        if(!freshMissing(health,part))continue;
        let parent=model.byId[part.part].parent;
        while(parent!==null&&!missing.has(parent))parent=model.byId[parent].parent;
        if(parent===null)damage+=model.byId[part.part].hp;
      }
    }
    if(damage<=38*actualAnimalProfile256(animal).healthScale||healthRandom(random)>=chance)return false;
  }
  delete animal.pregnancy;
  if(animal.domestic)world.events.push({tick:world.tick,type:'need',message:`Fausse couche (${actualAnimalProfile256(animal).label}) liée ${underfed?'à la famine':'aux blessures'}.`});
  return true;
}
