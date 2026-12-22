import {BIOME_DISEASE_FACTS_256} from './biome-disease-facts-256.ts';
import {FLU_CHECK_INTERVAL,drawBiomeDisease657,fluFirstCheck382,resolveAnimalDisease657,resolveBiomeDisease657,strikeTravellers657,type FluIncidentCalendar} from './flu-incidents.ts';
import {diseaseIntervalFactor382,diseasesDisabled646,storytellerIncidents347} from './game-profile.ts';
import {planetTile} from './planet-geography-256.ts';
import {TICKS_PER_DAY} from './types.ts';
import {worldGroupContext} from './world-map-context.ts';
import type {CampaignState} from './world-map-state.ts';
import type {WorldLandBiome} from './world-biome-selection.ts';

/* Core 1.6 StorytellerComp_Disease on a Caravan: the MTB of the biome it stands
 * on, four times longer than for a map (CaravanDiseaseMTBFactor), then a disease
 * of that biome for its colonists and prisoners, and another for its animals.
 * The disease incidents carry the Caravan target tag. */
export const CARAVAN_DISEASE_MTB_FACTOR_657=4;

/** Murmur3 finalizer: one independent stream per caravan and boundary, so a
 * check neither stores anything nor shifts another draw of the campaign. */
export function caravanDiseaseStream657(seed:number,tick:number,groupId:number,salt:number):{rng:number} {
  let h=(seed^Math.imul(tick,0x9e3779b1)^Math.imul(groupId,0x85ebca6b)^salt)>>>0;
  h=Math.imul(h^h>>>16,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);h=(h^h>>>16)>>>0;
  return {rng:h||1};
}
const uniform=(s:{rng:number}):number=>{let n=s.rng;n^=n<<13;n^=n>>>17;n^=n<<5;s.rng=n>>>0;return s.rng/0x100000000;};

/** On each 1000-Core boundary, for every caravan travelling on the planet. */
export function advanceCaravanDiseases657(root:CampaignState):void {
  if(root.tick%FLU_CHECK_INTERVAL!==0||!root.worldGroups?.groups.length||root.planet?.revision!==3||!storytellerIncidents347(root)||root.tick<fluFirstCheck382(root)||diseasesDisabled646(root))return;
  const seed=root.worldMaps?.campaignSeed??0;
  for(const record of root.worldGroups.groups){
    const g=record.state;
    if(record.localMapId!==null||!('members'in g)||!g.members.length||g.lastPersonalTick!==root.tick)continue;
    const biome=planetTile(root.planet,g.tile)?.biome as WorldLandBiome|undefined;if(!biome||!Object.hasOwn(BIOME_DISEASE_FACTS_256,biome))continue;
    const probability=-Math.expm1(-FLU_CHECK_INTERVAL/(BIOME_DISEASE_FACTS_256[biome].mtbDays*CARAVAN_DISEASE_MTB_FACTOR_657*diseaseIntervalFactor382(root)*TICKS_PER_DAY));
    const human=caravanDiseaseStream657(seed,root.tick,g.id,0x657d15ea),animal=caravanDiseaseStream657(seed,root.tick,g.id,0x657a11fe);
    const people=uniform(human)<probability,animals=uniform(animal)<probability&&!!g.animalOwners?.members.length;
    if(!people&&!animals)continue;
    const view=worldGroupContext(root,g.id);if(!view)continue;
    strikeTravellers657(view,{people:g.members,animals:g.animalOwners?.members??[]},()=>{
      if(people){
        const state:FluIncidentCalendar={profile:'cassandra-flu-v1',rng:human.rng,nextCheck:root.tick,checks:0,fluDraws:0,episodes:0,cases:0};
        const roll=uniform(state);state.immuneDiseases={adoptedAt:root.tick,rng:state.rng,draws:0,episodes:0,cases:0};
        resolveBiomeDisease657(view,drawBiomeDisease657(view,biome,roll),state);
      }
      if(animals)resolveAnimalDisease657(view,biome,animal);
    });
  }
}
