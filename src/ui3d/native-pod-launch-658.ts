/** Schema 658, CompLaunchable.StartChoosingDestination: what the loaded pods of
 * this map can do on the chosen world tile. Pods loaded together are one row
 * and one departure; the least fuelled launcher gives the range. */
import type {Command,World} from '../sim/types.ts';
import type {NativeControl,NativeRow} from './native-contract.ts';
import type {PodArrival409} from '../sim/transport-flight-409.ts';
import type {WorldEntryTarget263} from '../sim/world-sites-state-263.ts';
import {isColonist} from '../sim/affiliation.ts';
import {joinPodContents654,podDistance409,podFuelCost409,podRangeForFuel658} from '../sim/transport-flight-409.ts';
import {podGroupFuel658,podGroupHolds658,podGroupOf658} from '../sim/transport-group-658.ts';
import {worldTargetActions263} from '../sim/world-target-access-263.ts';
import {worldSettlementAccess256} from '../sim/world-faction-access.ts';
import {planetTile} from '../sim/planet-geography-256.ts';
import {podContentRows658} from './native-pod-load-658.ts';

export interface PodLaunchHost658 {
  world:World;origin:number|undefined;tile:number;tileLabel:(tile:number)=>string;
  /** A map of the player on that tile, with its registry identity. */
  mapId?:number;
  caravans:readonly {id:number;tile:number;label:string}[];
  button:(id:string,label:string,run:()=>void|Promise<unknown>,extra?:{disabled?:boolean;hint?:string})=>NativeControl;
  send:(command:Command)=>Promise<unknown>;
  confirm:(rows:NativeRow[],accept:()=>Promise<unknown>)=>void;
  /** Targeter for LandInSpecificCell; without it the pods choose their cells. */
  land?:(podIds:number[],tile:number,mapId:number|undefined,partial:boolean)=>void|Promise<unknown>;
}

export function podLaunchRows658(host:PodLaunchHost658):NativeRow[] {
  const {world,tile}=host,rows:NativeRow[]=[],seen=new Set<number>();
  if(host.origin===undefined||!world.planet)return rows;
  const near=planetTile(world.planet,tile)?.neighbours,distance=podDistance409(world.planet,host.origin,tile);
  for(const pod of world.structures){
    if(pod.kind!=='transport-pod'||seen.has(pod.id))continue;
    const group=podGroupOf658(world,pod);for(const p of group)seen.add(p.id);
    if(!podGroupHolds658(group))continue;
    const podIds=group.map(p=>p.id),ids=new Set(podIds),contents=joinPodContents654(group.flatMap(p=>p.podContents409?[p.podContents409]:[]));
    const waiting=(world.podLoadOrders410??[]).filter(o=>ids.has(o.podId)),leads=contents.people.some(p=>isColonist(p)&&!p.prisoner);
    const fuel=podGroupFuel658(world,group),range=podRangeForFuel658(fuel),far=distance===undefined||distance>range||fuel<1;
    const label=group.length>1?`${group.length} capsules chargées`:'Capsule chargée',controls:NativeControl[]=[];
    const hint=distance===undefined?'Destination hors de portée des capsules.':fuel<1?'Un lanceur du groupe n’a pas de chimiocarburant.'
      :far?`Pas assez de chimiocarburant : ${distance} cases, portée de ${range}.`:`${podFuelCost409(distance).toLocaleString('fr-FR')} chimiocarburant par lanceur.`;
    const offer=(key:string,text:string,arrival:PodArrival409)=>{controls.push(host.button(`pod-${key}-${pod.id}`,text,()=>depart(arrival),{disabled:far,hint}));};
    // ConfirmSendNotCompletelyLoadedPods: what has not been brought stays here.
    const partial=(run:(partial:boolean)=>Promise<unknown>)=>waiting.length
      ?host.confirm(podContentRows658(world,pod).filter(r=>r.id.startsWith('pod-left-')),()=>run(true)):run(false);
    const depart=(arrival:PodArrival409)=>partial(left=>host.send({type:'pod-launch409',podIds,arrival,...left?{partial658:true as const}:{}}));
    if(host.mapId!==undefined){
      if(host.land)controls.push(host.button(`pod-land-cell-${pod.id}`,'Atterrir à l’endroit choisi…',()=>partial(async left=>host.land!(podIds,tile,host.mapId,left)),{disabled:far,hint}));
      offer('land','Atterrir sur la carte',{kind:'land',tile});
    }
    if(leads)offer('caravan','Former une caravane',{kind:'caravan',tile});
    const settlement=world.worldFactions?.settlements.find(s=>s.tile===tile);
    const site=world.worldSites263?.entries.find(s=>s.tile===tile&&s.kind==='item-stash');
    if(settlement){
      const access=worldSettlementAccess256(world.worldFactions!,settlement.id);
      if(leads&&access.ok&&access.canTrade)offer('trade','Commercer à la colonie',{kind:'caravan',tile,trade658:settlement.id});
      if(host.mapId===undefined&&!contents.people.length&&!contents.animals.length)offer('gift','Envoyer en cadeau',{kind:'gift',tile,settlementId:settlement.id});
    }
    const target:WorldEntryTarget263|undefined=settlement?{kind:'attack-settlement',settlementId:settlement.id,factionId:settlement.factionId,confirmed:true}
      :site?{kind:'visit-site',siteId:site.id}:undefined;
    if(target&&leads&&host.mapId===undefined&&worldTargetActions263(world,target,tile).ok)
      for(const mode658 of ['edge','center'] as const)
        offer(mode658,target.kind==='attack-settlement'?mode658==='edge'?'Attaquer en atterrissant au bord':'Attaquer en atterrissant au centre'
          :mode658==='edge'?'Visiter en atterrissant au bord':'Visiter en atterrissant au centre',{kind:'target410',tile,target,mode658});
    for(const caravan of host.caravans)if(caravan.tile===tile||near?.includes(caravan.tile))
      offer(`give-${caravan.id}`,`Donner à ${caravan.label}`,{kind:'give658',tile:caravan.tile,groupId:caravan.id});
    rows.push({id:`pod-launch-${pod.id}`,label,value:host.tileLabel(tile),detail:waiting.length?`${waiting.length} lignes encore à charger. ${hint}`:hint,controls});
  }
  return rows;
}
