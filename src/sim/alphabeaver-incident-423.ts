import {scenarioFiring655} from './scenario-rules-655.ts';
import {freeColonist} from './colony-economy.ts';
import {outdoorTemperature} from './temperature.ts';
import {climateTick,siteClimateDefinition,seasonTemperature} from './site-climate.ts';
import {visitorArrival} from './visitor-navigation.ts';
import {INITIAL_ANIMAL_FACTS_256} from './initial-animal-data-256.ts';
import {constructFreshInitialWildAnimal256} from './initial-animal-constructor-256.ts';
import {stagedCampArrivalRandom256} from './camp-center-entry-256.ts';
import {animalNutritionMax} from './animal-life.ts';
import {journalLetter352,actors352} from './letter-producers-352.ts';
import {TICKS_PER_DAY,type World} from './types.ts';
import {MAX_WILDLIFE,type WildAnimal} from './wildlife-state.ts';

/** Core Alphabeavers: tundra/arid shrubland, suitable current and seasonal
 * temperature, thirty-day refire limit. Actual edge placement is the shared
 * local arrival navigation; no Core path or closewalk ordering is claimed. */
export function eligibleAlphabeavers423(w:World):boolean {
 if(w.schemaVersion<423||!w.wildlife||!w.miscIncidents||w.wildlife.animals.length>=MAX_WILDLIFE)return false;
 if(scenarioFiring655())return true;
 const biome=w.site?.biome;
 if(biome!=='tundra'&&biome!=='arid-shrubland')return false;
 if(w.miscIncidents.lastAlphabeaversAt423!==undefined&&w.tick-w.miscIncidents.lastAlphabeaversAt423<30*TICKS_PER_DAY)return false;
 const climate=siteClimateDefinition(w),season=seasonTemperature(climate.latitude,climate.meanTemperature,climateTick(w)),temperature=outdoorTemperature(w);
 return season>-40&&season<40&&temperature>-40&&temperature<40;
}
export function resolveSelectedAlphabeavers423(w:World,seed:number):boolean {
 if(!eligibleAlphabeavers423(w))return false;
 const stream=stagedCampArrivalRandom256(seed>>>0||1),f=Math.fround;
 const random={value:stream.value,integer:stream.integer,float:(min:number,max:number)=>max<=min?f(min):f(f(stream.value()*f(f(max)-f(min)))+f(min))};
 const quantity=f(w.pawns.filter(freeColonist).length*random.float(1,1.5)),whole=Math.floor(quantity),count=Math.max(1,Math.min(10,whole+Number(random.value()<quantity-whole)));
 if(w.wildlife!.animals.length+count>MAX_WILDLIFE||!Number.isSafeInteger(w.nextId+count))return false;
 const arrival=visitorArrival(w,Math.floor(random.value()*4294967296),count,'visitor');if(!arrival||arrival.sites.length<count)return false;
 const animals:WildAnimal[]=[];let nextId=w.nextId;
 for(const cell of arrival.sites.slice(0,count)){
  const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.Alphabeaver,id:nextId++,cell,tick:w.tick,random});
  if(made.status==='blocked')return false;
  made.animal.food=animalNutritionMax(made.animal);animals.push(made.animal);
 }
 w.wildlife!.animals.push(...animals);w.nextId=nextId;w.miscIncidents!.lastAlphabeaversAt423=w.tick;
 w.events.push({tick:w.tick,type:'need',message:`${count} alphacastors ont pénétré sur la carte et se nourrissent de ses arbres.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);
 journalLetter352(w,'negative','Arrivée d’alphacastors',actors352(animals.map(a=>a.id)));
 return true;
}
