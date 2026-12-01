import {effectiveCore297} from './core-phase-297.ts';
import {planetGeography256} from './planet-geography-256.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {worldBiomeCanSettle} from './world-biome-properties.ts';
import {sendLetter352} from './letters-352.ts';
import {healthRandom} from './health.ts';
import type {World,Structure} from './types.ts';
import type {CampaignState} from './world-map-state.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

export const ESCAPE_SHIP_SCHEMA_419=419;
const OFFER_TICK=20*6000;

export interface EscapeShip419 {
  /** The actual hibernating reactor marked by EscapeShipComp.PostMapGenerate. */
  reactorId?:number;
  outcome?:{kind:'success'|'fail';atCore:number};
}

export function newEscapeShipSite419(id:number,tile:number,createdAtCore:number,heldAtCore=createdAtCore):ItemStash263 {
  return {kind:'item-stash',id,tile,createdAtCore,heldAtCore,mapId:null,factionId:null,
    expiresAtCore:null,items:[],threat:{kind:'none'},escapeShip419:{}};
}

/** A journey destination is a free buildable tile at traversal distance
 * 180–800. On the second search mountain barriers may be traversed. */
function destination419(root:CampaignState,from:number,draw:()=>number):number|undefined {
  if(root.planet?.revision!==3)return;
  const tiles=planetGeography256(root.planet).surface.tiles;
  const registry=root.worldSites263!;
  const occupied=new Set([
    ...root.worldFactions!.settlements.map(s=>s.tile),...root.worldMaps!.sites.map(s=>s.tile),
    ...registry.entries.filter(s=>!('closed'in s)||!s.closed).map(s=>s.tile),
    ...root.worldMaps!.retired.filter(s=>(s.markerUntilCore??0)>root.tick*10).map(s=>s.tile),
    ...root.worldGroups!.groups.flatMap(g=>'tile'in g.state?[g.state.tile]:[]),
  ]);
  const search=(crossMountains:boolean)=>{
    const distance=new Int16Array(tiles.length).fill(-1),queue=new Int32Array(tiles.length);
    distance[from]=0;queue[0]=from;
    let tail=1;
    for(let i=0;i<tail;i++){
      const tile=queue[i]!,step=distance[tile]!;
      if(step===800)continue;
      for(const to of tiles[tile]!.neighbours){
        const next=tiles[to]!;
        if(distance[to]!==-1||next.biome==='ocean'||next.biome==='lake'||next.hilliness==='impassable'&&!crossMountains)continue;
        distance[to]=step+1;queue[tail++]=to;
      }
    }
    return {distance,queue,tail};
  };
  const closest=(range:ReturnType<typeof search>,minimum:number)=>{
    let nearest=801,choices:number[]=[];
    for(let i=0;i<range.tail;i++){
      const id=range.queue[i]!,step=range.distance[id]!,tile=tiles[id]!;
      if(step<minimum||step>nearest||tile.hilliness==='impassable'||tile.biome==='sea-ice'||!worldBiomeCanSettle(tile.biome)||occupied.has(id))continue;
      if(step<nearest){choices=[];nearest=step;}
      choices.push(id);
    }
    return choices.length?choices[Math.floor(draw()*choices.length)]:undefined;
  };
  const reachable=search(false);
  let acrossBarriers:ReturnType<typeof search>|undefined,minimum=800;
  while(minimum>180){
    minimum=Math.max(180,Math.floor(minimum*(.5+.25*draw())));
    const choice=closest(reachable,minimum)??closest(acrossBarriers??=search(true),minimum);
    if(choice!==undefined)return choice;
  }
}

/** StorytellerComp_SingleOnceFixed fires on the first world interval at day
 * twenty. Loading past that interval does not retroactively grant a quest. */
export function offerEscapeShip419(root:CampaignState):void {
  if(root.schemaVersion<ESCAPE_SHIP_SCHEMA_419||root.tick!==OFFER_TICK||root.planet?.revision!==3)return;
  const registry=root.worldSites263;
  if(!registry||!Number.isSafeInteger(registry.nextId+1)||registry.entries.some(s=>s.kind==='item-stash'&&s.escapeShip419))return;
  if(root.history407?.quests408?.some(q=>q.root==='EndGame_ShipEscape'))return;
  const homes=root.worldMaps?.sites.filter(s=>s.kind==='settlement'&&s.tile!==null);
  if(!homes?.length||!root.worldFactions||!root.worldGroups)return;
  const stream={rng:root.rng},draw=()=>healthRandom(stream);
  const home=homes[Math.floor(draw()*homes.length)]!;
  const tile=destination419(root,home.tile!,draw);
  root.rng=stream.rng;
  if(tile===undefined)return;
  registry.entries.push(newEscapeShipSite419(registry.nextId++,tile,root.tick*10));
  sendLetter352(root as World,{cls:'new-quest',title:'Un vaisseau vers les étoiles',
    text:'Une intelligence artificielle vous transmet les coordonnées de son vaisseau. Rendez-vous sur place, démarrez le réacteur et défendez-le jusqu’au décollage.'});
}

export function finishEscapeShipSite419(site:ItemStash263,kind:'success'|'fail',atCore:number):void {
  if(site.escapeShip419&&!site.escapeShip419.outcome)site.escapeShip419.outcome={kind,atCore};
}

/** Physical callbacks only. Entering a map or inspecting a part cannot end
 * the quest. A new reactor cannot stand in for the one marked on arrival. */
export function notifyEscapeShipReactorRemoved419(w:World,structure:Structure):void {
  if(w.schemaVersion<ESCAPE_SHIP_SCHEMA_419||structure.kind!=='ship-reactor')return;
  const mapId=registeredMapId(w);
  if(mapId===undefined)return;
  const entry=registeredCampaign(w).worldSites263?.entries.find(s=>s.kind==='item-stash'
    &&s.mapId===mapId&&s.escapeShip419?.reactorId===structure.id);
  if(entry?.kind==='item-stash')finishEscapeShipSite419(entry,'fail',effectiveCore297(w));
}

export function notifyEscapeShipLaunched419(root:CampaignState,mapId:number,atCore:number):void {
  if(root.schemaVersion<ESCAPE_SHIP_SCHEMA_419)return;
  const site=root.worldSites263?.entries.find(s=>s.kind==='item-stash'&&s.mapId===mapId&&s.escapeShip419);
  if(site?.kind==='item-stash')finishEscapeShipSite419(site,'success',atCore);
}
