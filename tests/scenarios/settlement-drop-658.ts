/** Schema 658: two pods, one adult and 40 steel each, that fall on a tribal
 * settlement of a generated planet (pod-drops-658, detection-raids-658). */
import {expect} from 'vitest';
import {SCHEMA_VERSION,type World} from '../../src/sim/types.ts';
import {stepWorld} from '../../src/sim/engine.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../../src/sim/serialization.ts';
import {generateGeographicWorldDraft256} from '../../src/sim/world-geographic-draft.ts';
import {defaultWorldGenerationSettings} from '../../src/sim/world-generation-settings.ts';
import {captureGeneratedGeography256} from '../../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster,previewStartingCandidate} from '../../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../../src/sim/starting-original-request-256.ts';
import {startingPawn} from '../../src/sim/starting-pawns.ts';
import {HUMAN_YEAR_TICKS} from '../../src/sim/human-age.ts';
import {prepareWorldTargetEntry263} from '../../src/sim/world-target-entry-263.ts';
import {GroupCampaignRuntime256} from '../../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../../src/sim/group-campaign-geometry-256.ts';
import {registeredMap} from '../../src/sim/world-map-context.ts';
import type {PodFlight409} from '../../src/sim/transport-flight-409.ts';
import {asOldSchema} from './old-schema.ts';

function drain<T>(it:Generator<unknown,T,void>):T {for(;;){const r=it.next();if(r.done)return r.value;}}
let raw:string;
/** The campaign before the pods land; about twenty seconds. */
export function prepareCampaign658():void {
  const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Assaut déclaré'}));
  const geography=captureGeneratedGeography256(draft);
  const start=Array.from({length:32},(_,i)=>343017+i).map(seed=>({seed,roster:createStartingCandidateRoster(seed)}))
    .find(({seed,roster})=>roster.every(birth=>previewStartingCandidate(seed,birth).age!.biologicalTicks>=18*HUMAN_YEAR_TICKS))!;
  const home=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',
    startingParty:startingOriginalRequestFromRoster256(start.seed,start.roster)},{shrines750:ACTUAL_SHRINES_750_256}));
  home.worldSites263??={revision:1,nextId:1,entries:[]};
  raw=serializeCampaign(home);
}

/** Two pods, one adult and 40 steel each, about to reach a tribal settlement. */
export function drop658(mode658:'edge'|'center'):{home:World;map:World;ids:number[];piles:number[]} {
  const home=deserializeCampaign(raw) as World,factions=home.worldFactions!;
  const target=factions.settlements.find(s=>factions.factions.find(f=>f.id===s.factionId)!.def==='TribeCivil')!;
  const people=[0,1].map(i=>startingPawn(home.nextId++,`Assaillante ${i}`,10+i,10,0,80,home.seed,home.tick,SCHEMA_VERSION));
  const piles=people.map((p,i)=>({id:home.nextId++,kind:'steel' as const,item:'steel' as const,quantity:40,owner:{type:'ground' as const,x:p.x,z:p.z+i}}));
  const flight:PodFlight409={id:home.nextId++,launchedAt:home.tick,arrivesAt:home.tick+1,retryAt:home.tick+1,originTile:home.planet!.homeTile,originMapId:0,
    arrival:{kind:'target410',tile:target.tile,target:{kind:'attack-settlement',settlementId:target.id,factionId:target.factionId,confirmed:true},mode658},
    contents:{people,animals:[],piles:piles as never},pods658:people.map((p,i)=>[p.id,piles[i]!.id])};
  home.podFlights409=[flight];expect(validateWorld(home)).toEqual([]);
  const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(home),new GroupCaravanPhysical256());runtime.bootstrap(home);
  for(let i=0;i<4&&home.podFlights409;i++)stepWorld(home,1,undefined,runtime);
  expect(home.podFlights409).toBeUndefined();
  const record=home.worldGroups!.groups.at(-1)!;expect(record.pendingEntry263!.drop658).toEqual({mode:mode658,pods:flight.pods658});
  expect(validateWorld(home)).toEqual([]);
  const saved=serializeCampaign(home);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
  const old=deserializeCampaign(asOldSchema(saved,657)) as World;expect(old.worldGroups!.groups.at(-1)!.pendingEntry263).not.toHaveProperty('drop658');
  const entry=drain(prepareWorldTargetEntry263(home,record.state.id));
  if(entry.status!=='ready')throw Error(entry.phase+': '+entry.reason);
  expect(entry.commit().ok).toBe(true);
  return {home,map:registeredMap(home,target.attack263!.mapId!)!,ids:people.map(p=>p.id),piles:piles.map(p=>p.id)};
}
