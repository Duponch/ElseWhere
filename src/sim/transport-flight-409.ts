import {planetTile} from './planet-geography-256.ts';
import type {PlanetState} from './planet-state.ts';
import type {Cell,MaterialPile,Pawn} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Loose piles keep their last local cell as provenance inside this owner.
 * The owner itself is exclusive. No entry here also lives in the map arrays. */
export interface PodContents409 {
  people:Pawn[];
  animals:WildAnimal[];
  piles:MaterialPile[];
  /** Schema 654: packed buildings (transport-packed-654.ts), absent when there is none. */
  packed654?:import('./furniture-rules.ts').PackedFurniture[];
}

export type PodArrival409=
  |{kind:'land';tile:number;cell?:Cell}
  /** Schema 658: `mode658` is Core's drop at the edge or in the middle of the
   * place (PawnsArrivalModeDefOf.EdgeDrop, CenterDrop); absent, on foot. */
  |{kind:'target410';tile:number;target:import('./world-sites-state-263.ts').WorldEntryTarget263;mode658?:PodDropMode658}
  /** Schema 658: `trade658` is the settlement whose trade opens on arrival. */
  |{kind:'caravan';tile:number;trade658?:number}
  /** Schema 658 (TransportersArrivalAction_GiveToCaravan). */
  |{kind:'give658';tile:number;groupId:number}
  |{kind:'gift';tile:number;settlementId:number};

export type PodDropMode658='edge'|'center';
export interface PodFlight409 {
  /** Schema 658: the pods of a group, each falling on its own cell. One list a
   * pod: identities of its people, animals, loose piles and packed buildings. */
  pods658?:number[][];
  id:number;
  originTile:number;
  originMapId:number;
  launchedAt:number;
  arrivesAt:number;
  retryAt:number;
  arrival:PodArrival409;
  contents:PodContents409;
}

export type TransportCommand409=
  |{type:'pod-load409';podId:number;pawnId:number;target:{kind:'human'|'animal'|'item';id:number};quantity?:number}
  |{type:'pod-unload409';podId:number}
  /** Schema 658: `partial658` leaves behind what is not loaded yet. */
  |{type:'pod-launch409';podIds:number[];arrival:PodArrival409;partial658?:true}
  |{type:'pod-fuel-target409';launcherId:number;quantity:number}
  |PodGroupCommand658;
/** Schema 658: one loading list for adjacent pods, its cancellation, and the
 * automatic pod of a launcher (transport-group-658.ts). */
export type PodGroupCommand658=
  |{type:'pod-group-load658';podIds:number[];people:number[];animals:number[];items:{pileId:number;quantity:number}[];packed:number[]}
  |{type:'pod-group-cancel658';podId:number}
  |{type:'pod-auto658';launcherId:number;enabled:boolean};

export const emptyPodContents409=():PodContents409=>({people:[],animals:[],piles:[]});
export const podPayloadCount409=(c:PodContents409):number=>c.people.length+c.animals.length+c.piles.length+(c.packed654?.length??0);
/** The contents of several pods leaving together, or a pod that receives more. */
export const joinPodContents654=(list:readonly PodContents409[]):PodContents409=>{const packed=list.flatMap(c=>c.packed654??[]);
  return {people:list.flatMap(c=>c.people),animals:list.flatMap(c=>c.animals),piles:list.flatMap(c=>c.piles),...packed.length?{packed654:packed}:{}};};
export const FUEL_PER_TILE_409=2.25;
export const POD_MAX_TILES_409=66;
/** CompLaunchable.MaxLaunchDistanceAtFuelLevel: whole tiles for this fuel. */
export const podRangeForFuel658=(fuel:number):number=>Math.min(POD_MAX_TILES_409,Math.floor(fuel/FUEL_PER_TILE_409));
export const podFuelCost409=(distance:number):number=>Math.max(1,distance*FUEL_PER_TILE_409);

/** CompLaunchable uses tiles crossed including impassable terrain, unlike
 * the caravan pathfinder. Half a planet is never searched for a short jump. */
export function podDistance409(planet:PlanetState,from:number,to:number,limit=POD_MAX_TILES_409):number|undefined {
  if(!planetTile(planet,from)||!planetTile(planet,to))return;
  if(from===to)return 0;
  const seen=new Set([from]);
  let frontier=[from];
  for(let distance=1;distance<=limit&&frontier.length;distance++){
    const next:number[]=[];
    for(const id of frontier)for(const neighbour of planetTile(planet,id)!.neighbours){
      if(neighbour===to)return distance;
      if(!seen.has(neighbour)){seen.add(neighbour);next.push(neighbour);}
    }
    frontier=next;
  }
  return undefined;
}

/** TravellingTransporters traverses 0.00025 radians per Core tick. The local
 * leaving and opening phases use the existing time scale. */
export function podTravelMacroTicks409(planet:PlanetState,from:number,to:number,traveled=0):number {
  const a=planetTile(planet,from)!.center,b=planetTile(planet,to)!.center;
  const cosine=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(Math.hypot(...a)*Math.hypot(...b));
  const arc=Math.acos(Math.max(-1,Math.min(1,cosine)));
  return Math.max(1,Math.ceil((1-traveled)*arc/.00025/10));
}
