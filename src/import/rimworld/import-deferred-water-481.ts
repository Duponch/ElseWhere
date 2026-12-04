import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {mechanoidDefinition} from '../../sim/mechanoid-definition.ts';
import type {Mechanoid} from '../../sim/mechanoid-state.ts';
import {actualMechanicalBirthFaction259} from '../../sim/mechanoid-world-faction-259.ts';
import {DEFERRED_WATER_SCHEMA_481,enqueueWaterRequests481,type WaterSpawnRequest481} from '../../sim/raid-water-spawn-481.ts';
import {nextMapHashTick481} from '../../sim/raid-water-plan-481.ts';
import type {ImportContext} from './convert.ts';
import {RWS_MECH_KIND,importMechHealth} from './convert-mechanoids.ts';
import {parseCell,readThing,referencedThingId,type RwsThing} from './rws-save.ts';
import {at,isNull,items,num,text} from './xml.ts';

/** Scribe saves deep payloads and refs separately. Effects and sound defs
 * are absent from this record after a Core reload. */
export function importDeferredWater481(ctx:ImportContext,local:ReadonlyMap<string,{thing:RwsThing;actor:Mechanoid}>):void {
  const {w,map,save,notes}=ctx,requests=items(map.node,'deferredSpawner/requests');
  if(!requests.length)return;
  const core=effectiveCore297(w),faction=actualMechanicalBirthFaction259(w.worldFactions);
  const mapUniqueId=num(map.node,'uniqueID')??0;
  const lords=items(map.node,'lordManager/lords').map(node=>({node,id:num(node,'loadID')??0,owned:refs(node,'ownedPawns')}));
  const stagedByLord=new Map<number,{lordId:number;madeAtCore:number;awakeAtCore:number}>(),lanes=new Set<string>();
  for(const request of requests){
    const raw=items(request,'unspawnedThings');if(!raw.length)continue;
    const fail=(reason:string)=>notes.lost('colonists',`Apparition différée Core : ${reason}.`);
    const interval=num(request,'intervalTicks'),started=num(request,'startedTick')??0;
    if(w.schemaVersion<DEFERRED_WATER_SCHEMA_481||core!==save.ticksGame||!faction||!w.worldMaps||!w.raids||!integer(mapUniqueId,0,2147483647)||num(request,'batchSize')!==1||
       num(request,'initialDelay')!==40||num(request,'effecterOffsetTicks')!==-40||!isNull(at(request,'spawnWorker'))||!integer(interval,1,1296)||!integer(started,0,save.ticksGame)){
      fail('requête distincte d’une arrivée mécanique Core par l’eau ou propriétaire de carte absent');continue;
    }
    const payload=raw.map(node=>readThing(node)),ids=payload.map(t=>t.id),explicit=text(request,'lord');
    const origin=lords.filter(row=>explicit?explicit===`Lord_${row.id}`:ids.every(id=>row.owned.includes(id)));
    const lord=origin.length===1?origin[0]:undefined;
    const references=refs(request,'thingsToSpawn'),spawned=refs(request,'spawnedThings');
    const destinations=items(request,'spawnPositions').map(n=>parseCell(text(n))).map(c=>c?ctx.coordinates.cell(c):undefined);
    if(!lord||at(lord.node,'lordJob')?.attrs?.Class!=='LordJob_AssaultColony'||num(lord.node,'curLordToilIdx')!==0||
       new Set(ids).size!==ids.length||destinations.length!==ids.length||
       ids.some(id=>!id||ctx.thingIds.has(id)||spawned.includes(id)||references.filter(ref=>ref===id).length!==1)||
       new Set(destinations.map(c=>c&&ctx.index(c))).size!==destinations.length){
      fail('Lord, références ou positions incohérents');continue;
    }
    const sourceFaction=text(lord.node,'faction');
    if(!sourceFaction||ctx.factionIds?.get(sourceFaction)!==faction.factionId||text(lord.node,'lordJob/assaulterFaction')!==sourceFaction){fail('faction du Lord non résolue');continue;}
    const parsed=payload.map((thing,index)=>({thing,kind:RWS_MECH_KIND[thing.def],stun:num(thing.node,'stances/stunner/stunTicksLeft'),cell:destinations[index]}));
    if(parsed.some(row=>row.thing.cls!=='Pawn'||!row.kind||row.thing.faction!==sourceFaction||!row.cell||!ctx.inside(row.cell)||
       !integer(row.stun,120,240)||text(row.thing.node,'healthTracker/healthState')==='Dead')){fail('original mécanique, état d’étourdissement ou case manquants');continue;}
    const large=mechanoidDefinition(parsed[0]!.kind!).bodySize>1.5,lane=`${lord.id}:${large}`;
    if(lanes.has(lane)||parsed.some(row=>(mechanoidDefinition(row.kind!).bodySize>1.5)!==large)){fail('file de gabarit incohérente');continue;}
    const localMembers=lord.owned.map(ref=>local.get(ref)?.actor).filter((actor):actor is Mechanoid=>!!actor);
    const existing=new Set(localMembers.map(m=>m.temple?.group));
    const nextLord=w.worldMaps.nextLordId;
    if(existing.size>1||existing.has(undefined)||!stagedByLord.has(lord.id)&&!existing.size&&(!integer(nextLord,1,2147483644))){fail('groupe actif non repris');continue;}
    let owner=stagedByLord.get(lord.id);
    if(!owner){
      const current=localMembers[0]?.temple;
      if(current?.awakeAtCore===null){fail('réveil du groupe non confirmé');continue;}
      const madeAtCore=current?.madeAtCore??Math.max(0,core-(num(lord.node,'ticksInToil')??0));
      owner={lordId:current?.group??nextLord!,madeAtCore,awakeAtCore:current?.awakeAtCore??madeAtCore};
      if(!current)w.worldMaps.nextLordId=nextLord!+1;
      stagedByLord.set(lord.id,owner);
    }
    lanes.add(lane);
    const pending=parsed.map(({thing,kind,stun,cell})=>{
      const actor:Mechanoid={id:w.nextId++,mechKind:kind!,...cell!,worldFaction259:{...faction},state:'idle',path:[],heading:ctx.coordinates.rotation(thing.rot)*Math.PI/2,moveCooldown:0,planCooldown:0};
      importMechHealth(ctx,thing,actor);
      ctx.thingIds.set(thing.id,actor.id);
      notes.countBefore('colonists');notes.countAfter('colonists');notes.def('colonists',thing.def,'exact','mécanoïde original en attente');
      return {actor,thingId:thing.id,stunCore:stun!};
    });
    const sourceAt=Math.max(save.ticksGame+1,started+40);
    const row:WaterSpawnRequest481={owner,large,intervalCore:interval,mapUniqueId,startedAtCore:started,
      nextCore:nextMapHashTick481(sourceAt,mapUniqueId,interval),pending};
    enqueueWaterRequests481(w,[row]);
    notes.mapped('colonists',`${pending.length} mécanoïde(s) au Lord ${lord.id} : file différée, destinations et temps d’étourdissement conservés.`);
  }
}

const integer=(n:unknown,min:number,max:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const refs=(node:import('./xml.ts').XmlNode,path:string):string[]=>items(node,path).flatMap(n=>{
  const id=referencedThingId(text(n));return id?[id]:[];
});
