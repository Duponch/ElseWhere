import {actualAnimalProfile256} from './actual-animal-profile-256.ts';
import {medicalModel} from './body-model.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {freshMissing} from './injury-state.ts';
import {HP_UNIT} from './injury-rules.ts';
import {healthRandom} from './health.ts';
import {MALNUTRITION_UNIT} from './malnutrition.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {World} from './types.ts';

/** Hediff_Pregnant.TickInterval and Rand.MTBEventOccurs in Core 1.6.4871:
 * the cause of a miscarriage at this Core frontier, or null. Draws are made in
 * Core's order (starvation first, then wounds), only when their condition holds. */
export function animalMiscarriageCause407(animal:WildAnimal,coreTick:number,draw:()=>number):'starvation'|'wounds'|null {
  const health=animal.health;
  if(!animal.pregnancy||!health||!groupPawnInterval256(animal.id,coreTick,1000,10))return null;
  const chance=1000/(2*60000);
  if(animal.food<=0&&(health.malnutrition??0)>.1*MALNUTRITION_UNIT&&draw()<chance)return 'starvation';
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
  return damage>38*actualAnimalProfile256(animal).healthScale&&draw()<chance?'wounds':null;
}
export function checkAnimalMiscarriage407(world:World,animal:WildAnimal,random:{rng:number}):boolean {
  if(world.schemaVersion<407)return false;
  const cause=animalMiscarriageCause407(animal,world.tick*10,()=>healthRandom(random));
  if(!cause)return false;
  delete animal.pregnancy;
  // The log keeps its last 80 entries, like every other notice (an 81st one
  // made the save refused until the next notice cut it).
  if(animal.domestic){world.events.push({tick:world.tick,type:'need',message:`Fausse couche (${actualAnimalProfile256(animal).label}) liée ${cause==='starvation'?'à la famine':'aux blessures'}.`});if(world.events.length>80)world.events.splice(0,world.events.length-80);}
  return true;
}
