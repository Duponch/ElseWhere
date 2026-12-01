import {planetTile} from '../../sim/planet-geography-256.ts';
import {validPodWorldArrival409} from '../../sim/transport-arrival-409.ts';
import {emptyPodContents409,podTravelMacroTicks409,type PodArrival409,type PodFlight409} from '../../sim/transport-flight-409.ts';
import {registerPodFlights409} from '../../sim/transport-save-409.ts';
import {registeredMapForValidation} from '../../sim/world-map-context.ts';
import {ImportContext} from './convert.ts';
import {importPodPayload410} from './import-transport-pods-410.ts';
import {isolated} from './import-world-people.ts';
import {RwsLocalCoordinates} from './local-coordinates.ts';
import {parseCell,parseTile,readThing,referencedThingId} from './rws-save.ts';
import {at,isNull,items,num,text,type XmlNode} from './xml.ts';

function flightArrival421(ctx:ImportContext,node:XmlNode,tile:number):PodArrival409|undefined {
 const action=at(node,'arrivalAction'),type=action?.attrs?.Class?.split('.').at(-1);
 if(type==='TransportersArrivalAction_FormCaravan')return {kind:'caravan',tile};
 if(type!=='TransportersArrivalAction_LandInSpecificCell'||text(action,'landInShuttle')==='True')return;
 const ref=text(action,'mapParent'),target=ctx.save.maps.find(m=>m.parent===ref);
 const destination=ctx.w.worldMaps?.sites.find(site=>site.tile===tile);
 const map=destination&&registeredMapForValidation(ctx.w,destination.id);
 const sourceCell=parseCell(text(action,'cell'));
 if(!ref||!target||!destination||!map||!sourceCell||(target===ctx.save.maps[0]?ctx.w.worldMaps!.rootMapId!==destination.id:
   ctx.secondarySources?.get(destination.id)?.parent!==ref))return;
 const cell=new RwsLocalCoordinates(target.width,target.height).cell(sourceCell);
 if(cell.x<0||cell.x>=map.width||cell.z<0||cell.z>=map.height)return;
 return {kind:'land',tile,cell};
}

/** Match Core's TravellingTransporters.ExposeData. The airborne Thing owners
 * and their arrival must all be admissible before a flight is published. */
export function importPodFlight421(ctx:ImportContext,node:XmlNode):string|undefined {
 const w=ctx.w,planet=w.planet,maps=w.worldMaps;
 const originTile=parseTile(text(node,'initialTile')),tile=parseTile(text(node,'destinationTile'));
 const progress=num(node,'traveledPct')??0;
 if(w.schemaVersion<421||!planet||!maps||originTile===undefined||tile===undefined||!planetTile(planet,originTile)||!planetTile(planet,tile)
  ||progress<0||progress>1||text(node,'arrived')==='True'||!ctx.save.playerFaction||text(node,'faction')!==ctx.save.playerFaction)
  return 'Trajectoire, faction ou progression Core sans correspondant.';
 const origin=maps.sites.find(site=>site.tile===originTile),map=origin&&registeredMapForValidation(w,origin.id);
 const source=origin&&(origin.id===maps.rootMapId?ctx.map:ctx.secondarySources?.get(origin.id));
 const arrival=flightArrival421(ctx,node,tile);
 if(!map||!source||!arrival)return 'Carte d’origine ou action d’arrivée Core sans correspondant.';
 const carriers=items(node,'pods');
 if(!carriers.length||carriers.some(isNull))return 'Manifeste de vol Core absent.';
 const draft=isolated(new ImportContext(ctx.save,source,map,ctx.notes,ctx.geographic,ctx.factionIds));
 for(const [id,value] of ctx.thingIds)draft.thingIds.set(id,value);
 const id=draft.w.nextId++,anchor={id,x:Math.floor(map.width/2),z:Math.floor(map.height/2)};
 const payload=emptyPodContents409();
 const direct=carriers.flatMap(carrier=>items(carrier,'innerContainer/innerList')).map(thing=>readThing(thing));
 const refs=carriers.flatMap(carrier=>items(carrier,'tmpSavedPawns')).map(n=>referencedThingId(text(n)));
 const worldPawns=at(ctx.save.game,'world/worldPawns');
 const referenced=refs.length?new Map([...items(worldPawns,'pawnsAlive'),...items(worldPawns,'pawnsMothballed')]
  .map(n=>readThing(n,'Pawn')).map(p=>[p.id,p])):undefined;
 const lost=importPodPayload410(draft,anchor,payload,[...direct,...refs.map(key=>key?referenced?.get(key):undefined)],true);
 if(lost||arrival.kind!=='land'&&!validPodWorldArrival409(w,arrival,payload))return 'Passager ou fret Core non admissible dans ce vol.';
 const openingDelays=carriers.map(c=>num(c,'openDelay')??110);
 const openDelay=openingDelays[0]!;
 if(arrival.kind==='land'&&(!Number.isSafeInteger(openDelay)||openDelay<0||openingDelays.some(delay=>delay!==openDelay)))
  return 'Délais d’ouverture distincts ou invalides dans ce groupe de capsules.';
 const arrivesAt=w.tick+podTravelMacroTicks409(planet,originTile,tile,progress)+(arrival.kind==='land'?Math.ceil(openDelay/10):0);
 const flight:PodFlight409={id,originTile,originMapId:origin.id,launchedAt:w.tick,arrivesAt,retryAt:arrivesAt,arrival,contents:payload};
 const flights=[...w.podFlights409??[],flight];
 const sameOrigin=origin.id===maps.rootMapId;
 const proposed={...w,nextId:draft.w.nextId,podFlights409:flights,
  ...sameOrigin&&!w.wildlife&&draft.w.wildlife?{wildlife:draft.w.wildlife}:{}};
 const failure=registerPodFlights409(proposed,w.schemaVersion,new Set())[0];
 if(failure)return `Manifeste de vol non admissible (${failure}).`;
 w.nextId=draft.w.nextId;w.podFlights409=flights;
 if(sameOrigin&&!w.wildlife&&draft.w.wildlife)w.wildlife=draft.w.wildlife;
 for(const [key,value] of draft.thingIds)ctx.thingIds.set(key,value);
 ctx.notes.merge(draft.notes);
}
