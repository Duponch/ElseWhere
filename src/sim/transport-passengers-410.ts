import {animalGrowthFactor} from './animal-life.ts';
import {advanceTrackedAnimalAge256} from './animal-growth-runtime-256.ts';
import {advanceCaravanAnimalNeed150256} from './group-animal-biological-256.ts';
import {groupCoreTicks256,groupPawnInterval256} from './group-core-cadence-256.ts';
import {healthRandom} from './health.ts';
import {advanceHumanAgeAt} from './human-age.ts';
import {depletedHumanHunger,depletedHumanRest,clinicalRestFall} from './human-need-rates.ts';
import {expireMealMemoriesAt} from './mood.ts';
import {expireSocialMemories} from './social-state.ts';
import {expireMentalCatharsisAt} from './mental-state.ts';
import {tickSkillsAt} from './skills.ts';
import type {Pawn} from './types.ts';
import type {CampaignState} from './world-map-state.ts';
import type {PodFlight409} from './transport-flight-409.ts';

/** Rebind the clinical record to the receiving owner's civil frontier.
 * The present flight model keeps the treatment/injury ledger at its inner
 * clinical clock while bodily age and need meters advance. */
export function resumePodClinicalClock410(p:Pawn,tick:number):void {
 if(p.health&&(p.health.civilTick271??p.health.tick)<tick)p.health.civilTick271=tick;
}

/** TravellingTransporters passes the actual actors to WorldPawns. They keep
 * their own Needs150 and age, with no spawned job, eating or caravan rest mark. */
export function advancePodPassengers410(root:CampaignState,flight:PodFlight409):void {
 if(root.schemaVersion<410||root.tick<=flight.launchedAt||root.tick>flight.arrivesAt)return;
 const {people,animals}=flight.contents;
 if(!people.length&&!animals.length)return;
 const coreTicks=groupCoreTicks256(root.tick);
 for(const p of people){
  advanceHumanAgeAt(p,{tick:root.tick,schemaVersion:root.schemaVersion,random:()=>healthRandom(root),
   notice:()=>{},notifyBirthday:false});
  tickSkillsAt(p,root.tick);
  expireMealMemoriesAt(p,root.tick);
  expireSocialMemories(p,root.tick);
  expireMentalCatharsisAt(p,root.tick);
  if(coreTicks.some(core=>groupPawnInterval256(p.id,core,150,1))){
   p.hunger=Math.max(0,p.hunger-(p.hunger-depletedHumanHunger(p,false))*15);
   p.rest=Math.max(0,p.rest-(p.rest-depletedHumanRest(p.rest,false,clinicalRestFall(p.health,root.schemaVersion)))*15);
  }
 }
 for(const a of animals){
  if(!advanceTrackedAnimalAge256(a,{atCore:root.tick*10,deltaCore:10,hungerMultiplier:animalGrowthFactor(a),suspended:false}))
   a.ageTicks++;
  for(const core of coreTicks)advanceCaravanAnimalNeed150256(a,core,undefined,root.schemaVersion);
 }
}
