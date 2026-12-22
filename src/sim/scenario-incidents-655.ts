import {isColonist} from './affiliation.ts';
import {adoptMiscIncidents,miscLotteryRows329} from './cassandra-misc.ts';
import {resolveSelectedSolarFlare,resolveWorldEclipse} from './cassandra-world.ts';
import {startSmallAnimal629} from './cassandra-small.ts';
import {resolveAnimalImmuneDisease420,resolveFluIncident,resolveImmuneDiseaseIncident,resolveMechaniteIncident307,resolveOrganDecayIncident457,resolveParasiteIncident306} from './flu-incidents.ts';
import {resolveSelectedAurora305} from './misc-incidents-305.ts';
import {fireRandyOrbital629} from './orbital.ts';
import {fireScenarioThreat655} from './raids.ts';
import {fireShipChunkDrop} from './ship-chunk-drop.ts';
import {arriveTraderCaravan332,fireScenarioVisitors655} from './visitors.ts';
import {isSecondaryContext} from './secondary-site-context.ts';
import type {VerseRand} from './verse-rand.ts';
import type {ScenarioIncident655} from './scenario-catalog-655.ts';
import {incidentInterval655,scenarioStream655} from './scenario-map-655.ts';
import {INCIDENT_OF_ROW_655,scenarioRules655,whileScenarioFires655} from './scenario-rules-655.ts';
import type {BigThreat328} from './big-threats-328.ts';
import type {World} from './types.ts';

const ROW_OF_INCIDENT_655=new Map(Object.entries(INCIDENT_OF_ROW_655).map(([row,incident])=>[incident,row]));
/** IncidentWorker_MakeGameCondition.TryExecuteWorker always succeeds in Core;
 * here a condition already running is not doubled, and its date still counts. */
const CONDITIONS:ReadonlySet<ScenarioIncident655>=new Set(['HeatWave','ColdSnap','Flashstorm','PsychicDrone','PsychicSoothe','ToxicFallout','VolcanicWinter','Eclipse','SolarFlare','Aurora']);
const BIG:ReadonlySet<ScenarioIncident655>=new Set(['RaidEnemy','Infestation','ManhunterPack','DefoliatorShipPartCrash','PsychicEmanatorShipPartCrash','AnimalInsanityMass']);

/** IncidentWorker.TryExecute of one incident on the colony's map, with the
 * points of the moment and none of the storyteller's filters. */
export function executeScenarioIncident655(world:World,incident:ScenarioIncident655,random:VerseRand):boolean {
 const draw=()=>random.value,row=ROW_OF_INCIDENT_655.get(incident);
 return whileScenarioFires655(()=>{
  if(BIG.has(incident))return fireScenarioThreat655(world,row as BigThreat328,draw);
  switch(incident){
   case 'AnimalInsanitySingle':return startSmallAnimal629(world,draw);
   case 'ShipChunkDrop':return !!world.shipChunkDrop&&fireShipChunkDrop(world,world.shipChunkDrop,draw);
   case 'OrbitalTraderArrival':return fireRandyOrbital629(world);
   case 'TraderCaravanArrival':return !!world.visitors&&arriveTraderCaravan332(world,false);
   case 'VisitorGroup':return fireScenarioVisitors655(world,'visitor');
   case 'TravelerGroup':return fireScenarioVisitors655(world,'traveler');
   case 'Eclipse':return !!world.worldIncidents&&resolveWorldEclipse(world,world.worldIncidents);
   case 'SolarFlare':return resolveSelectedSolarFlare(world);
   case 'Aurora':return resolveSelectedAurora305(world,draw);
   case 'Disease_Flu':return resolveFluIncident(world)>0;
   case 'Disease_Plague':return resolveImmuneDiseaseIncident(world,'plague')>0;
   case 'Disease_Malaria':return resolveImmuneDiseaseIncident(world,'malaria')>0;
   case 'Disease_SleepingSickness':return resolveImmuneDiseaseIncident(world,'sleeping-sickness')>0;
   case 'Disease_GutWorms':return resolveParasiteIncident306(world,'gut-worms')>0;
   case 'Disease_MuscleParasites':return resolveParasiteIncident306(world,'muscle-parasites')>0;
   case 'Disease_FibrousMechanites':return resolveMechaniteIncident307(world,'fibrous-mechanites')>0;
   case 'Disease_SensoryMechanites':return resolveMechaniteIncident307(world,'sensory-mechanites')>0;
   case 'Disease_OrganDecay':return resolveOrganDecayIncident457(world)>0;
   case 'Disease_AnimalFlu':return resolveAnimalImmuneDisease420(world,'animal-flu',draw)>0;
   case 'Disease_AnimalPlague':return resolveAnimalImmuneDisease420(world,'animal-plague',draw)>0;
  }
  const calendar=world.miscIncidents;
  if(!calendar||!row)return false;
  // The row's own admission is geometry and population; its dates are lifted.
  const chosen=miscLotteryRows329(world,calendar).find(r=>r.id===row);
  return !!chosen?.resolve&&(!chosen.eligible||chosen.eligible())&&chosen.resolve();
 });
}

/** ScenPart_CreateIncident.Tick. The date is Core's; the execution waits for
 * the next hundredth local tick, where every incident calendar works. */
export function advanceScenarioIncidents655(world:World):void {
 const state=world.miscIncidents?.scenario655;
 if(!state?.incidents.length||world.tick%100!==0||isSecondaryContext(world))return;
 const creates=scenarioRules655(world)!.creates,now=world.tick*10;
 for(let i=0;i<creates.length;i++){
  const clock=state.incidents[i]!,part=creates[i]!;
  if(clock.done||now<clock.atCore)continue;
  adoptMiscIncidents(world);
  const random=scenarioStream655(world,`${i}:${clock.fired}`);
  const executed=executeScenarioIncident655(world,part.incident,random)||CONDITIONS.has(part.incident)
   // IncidentDef.requireColonistsPresent (SelfTame): executed without effect.
   ||part.incident==='SelfTame'&&!world.pawns.some(p=>isColonist(p)&&p.state!=='dead');
  if(executed)clock.fired++;
  if(executed&&part.repeat&&(part.minDays>0||part.maxDays>part.minDays))clock.atCore+=incidentInterval655(part,scenarioStream655(world,`${i}:date:${clock.fired}`));
  else clock.done=true;
 }
}
