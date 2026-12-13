import {shortHashTable} from '../src/import/rimworld/short-hash.ts';
import {readFileSync} from 'node:fs';
import {ImportContext,planSecondaryEscapeShip} from '../src/import/rimworld/convert.ts';
import {importRwsWorldQuests} from '../src/import/rimworld/import-world-quests.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {beforeAll,expect,it} from 'vitest';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import {generateEscapeShip419} from '../src/sim/escape-ship-map-419.ts';
import {ESCAPE_SHIP_SCHEMA_419,newEscapeShipSite419,notifyEscapeShipLaunched419,offerEscapeShip419} from '../src/sim/escape-ship-site-419.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {indexShipParts276,readShipAssembly276} from '../src/sim/ship-part-reader-276.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {damageStructure} from '../src/sim/thing-damage.ts';
import {queueWorldTargetEntryAtTile298,worldTargetAccess263} from '../src/sim/world-target-access-263.ts';
import {prepareWorldTargetEntry263} from '../src/sim/world-target-entry-263.ts';
import {prepareItemStashTransfer263} from '../src/sim/world-site-holder-263.ts';
import {flushRegisteredMap,registeredMap} from '../src/sim/world-map-context.ts';
import {validateWorldSites263} from '../src/sim/world-sites-save-263.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster,previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {planetTile} from '../src/sim/planet-geography-256.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,withoutHumanLeather422} from './scenarios/old-schema.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {emptyGroupLedger} from '../src/sim/group-loading.ts';
import type {GroupState} from '../src/sim/group-state.ts';
import {newGroupFreight} from '../src/sim/group-freight.ts';
import {newGroupProvisions} from '../src/sim/group-provisions.ts';

function drain<T>(it:Generator<unknown,T,void>):T {
  for(;;){const result=it.next();if(result.done)return result.value;}
}
let raw:string;
beforeAll(()=>{
  const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Évasion déclarée'}));
  const geography=captureGeneratedGeography256(draft);
  const start=Array.from({length:32},(_,i)=>343017+i).map(seed=>({seed,roster:createStartingCandidateRoster(seed)}))
    .find(({seed,roster})=>roster.every(birth=>previewStartingCandidate(seed,birth).age!.biologicalTicks>=18*HUMAN_YEAR_TICKS));
  if(!start)throw Error('The old age floor also applies to the five retained candidates.');
  const home=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',
    startingParty:startingOriginalRequestFromRoster256(start.seed,start.roster)},{shrines750:ACTUAL_SHRINES_750_256}));
  home.worldSites263??={revision:1,nextId:1,entries:[]};
  raw=serializeCampaign(home);
},180000);

function siteWorld(){
  const home=deserializeCampaign(raw) as World,registry=home.worldSites263!;
  const tile=planetTile(home.planet!,home.planet!.homeTile)!.neighbours.find(id=>{
    const surface=planetTile(home.planet!,id)!;
    return surface.biome!=='ocean'&&surface.biome!=='lake'&&surface.hilliness!=='impassable'&&!home.worldFactions!.settlements.some(s=>s.tile===id);
  })!;
  const site=newEscapeShipSite419(registry.nextId++,tile,effectiveCore297(home));
  registry.entries.push(site);
  return {home,site,registry};
}

/** Schema 607 regions are created with the planet; a save relabelled below
 * 607 must not keep them, or it is refused before the escape ship. */
const withoutRegions607=(text:string):string=>JSON.stringify(JSON.parse(text,(key,value)=>{
  if(key==='geography'&&value&&typeof value==='object'&&!Array.isArray(value))delete value.features;
  return value;
}));

it('retains the undated EscapeShip across disk saves and strictly rejects it in the older schema',()=>{
  const {home,site}=siteWorld(),saved=serializeCampaign(home);
  const target={kind:'visit-site',siteId:site.id} as const;
  expect(worldTargetAccess263(home,target,site.tile).ok).toBe(true);
  expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
  const previous=ESCAPE_SHIP_SCHEMA_419-1;
  expect(()=>deserializeCampaign(withoutRegions607(withoutHumanLeather422(saved)).replace(`"schemaVersion":${SCHEMA_VERSION}`,`"schemaVersion":${previous}`))).toThrow(/Invalid escape ship owner/);
  for(const distance of [1,2,3]){
    const version=SCHEMA_VERSION-distance,old=asOldSchema(saved,version);
    expect(serializeCampaign(deserializeCampaign(old))).toBe(old.replace(`"schemaVersion":${version}`,`"schemaVersion":${SCHEMA_VERSION}`));
  }
},120_000);

it('builds a connected ship with the Core components and marks the original reactor on entry',()=>{
  const {home,site}=siteWorld(),map=medicalCamp(0,64,home.tick);
  map.site={revision:3} as World['site'];
  map.worldFactions=home.worldFactions;map.structures=[];map.resources=[];
  map.tiles=map.tiles.map(()=>({terrain:'soil-natural'}));
  map.nextId=home.nextId;
  const patch=generateEscapeShip419(map,[],new WorldGenerationRandom(225));
  const reactor=map.structures.find(s=>s.id===patch.reactorId)!;
  const computer=map.structures.find(s=>s.kind==='ship-computer')!;
  const graph=indexShipParts276(map.structures,map.width,map.height);
  expect(graph.ok).toBe(true);if(!graph.ok)throw Error(graph.reason);
  expect(readShipAssembly276(graph.index,computer.id)).toMatchObject({ok:true,missing:[],counts:{beam:5,engine:4,reactor:1,computer:1,sensors:1,casket:18}});
  const holder=prepareItemStashTransfer263(home,site,map,1,patch.storage,reactor.id);
  expect(holder).toBeDefined();holder!.commit();
  expect(site).toMatchObject({mapId:1,factionId:home.worldFactions!.playerFactionId,escapeShip419:{reactorId:reactor.id}});
});

it('offers the native journey once, on the Core day twenty interval',()=>{
  const home=deserializeCampaign(raw) as World;
  home.tick=20*6000-1;
  offerEscapeShip419(home);
  expect(home.worldSites263!.entries).toEqual([]);
  home.tick++;
  offerEscapeShip419(home);
  expect(home.worldSites263!.entries).toHaveLength(1);
  const site=home.worldSites263!.entries[0]!;
  expect(site).toMatchObject({createdAtCore:1200000,mapId:null,escapeShip419:{}});
  const before=JSON.stringify(home.worldSites263);
  offerEscapeShip419(home);
  expect(JSON.stringify(home.worldSites263)).toBe(before);
  expect(validateWorldSites263(home.worldSites263,home,new Set(),home.tick*10)).toEqual([]);
});

it('visits the world object through the real generation transaction and retains the original arrivals',()=>{
  const {home,site}=siteWorld(),pawn=startingPawn(home.nextId++,'Voyageuse',10,10,0,80,home.seed,home.tick,SCHEMA_VERSION);
  home.pawns.push(pawn);
  addMaterial(home,'silver',7,{type:'inventory',pawnId:pawn.id},'silver');
  home.pawns.pop();
  const items=home.piles.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===pawn.id);
  const silver=items[0]!;
  home.piles=home.piles.filter(p=>!items.includes(p));refreshStock(home);
  const g:Extract<GroupState,{members:unknown}>={id:1,startedAt:home.tick,departedAt:home.tick,lastPersonalTick:home.tick,destination:site.tile,tile:site.tile,
    phase:'at-site',route:[site.tile],segment:null,stop:{kind:'at-site'},paused:false,members:[pawn],items,entry:{x:10,z:10},
    ledger:emptyGroupLedger(),freight:newGroupFreight(),provisions:newGroupProvisions(),
    baseline:{food:0,pemmican:0,silver:7,cargo:{cloth:0,'muffalo-wool':0},medicine:0,component:0,freight:{wood:0,steel:0}}};
  home.planet!.nextGroupId=2;
  const record={originMapId:0,localMapId:null,context:{seed:home.seed,width:home.width,height:home.height,climate:home.climate,site:home.site},
    state:g,encounters261:{revision:1 as const}};
  home.worldGroups!.groups.push(record);home.worldGroups!.selectedGroupId=1;
  expect(queueWorldTargetEntryAtTile298(home,record,{kind:'visit-site',siteId:site.id})).toBe(true);
  const entry=drain(prepareWorldTargetEntry263(home,1));
  if(entry.status!=='ready')throw Error(entry.phase+': '+entry.reason);
  expect(entry.commit().ok).toBe(true);
  const map=registeredMap(home,site.mapId!)!;
  expect(map.pawns).toContain(pawn);
  expect(map.piles).toContain(silver);
  expect(site.escapeShip419?.reactorId).toBe(map.structures.find(s=>s.kind==='ship-reactor')?.id);
  expect(home.worldGroups!.groups[0]!.state).toMatchObject({phase:'unloading',memberIds:[pawn.id]});
  expect(validateWorld(home)).toEqual([]);
  expect(serializeCampaign(deserializeCampaign(serializeCampaign(home)))).toBe(serializeCampaign(home));
  const reactor=map.structures.find(s=>s.id===site.escapeShip419!.reactorId)!;
  const started=applyCommand(map,{type:'ship-reactor-start',reactorId:reactor.id,reactorIds:[reactor.id]});
  expect(started.ok,started.reason).toBe(true);
  expect(reactor.shipReactor275?.state).toBe('starting');
  expect(damageStructure(map,reactor,500,'bomb')).toBe(true);
  expect(site.escapeShip419?.outcome?.kind).toBe('fail');
  notifyEscapeShipLaunched419(home,site.mapId!,effectiveCore297(home));
  expect(site.escapeShip419?.outcome?.kind).toBe('fail');
  flushRegisteredMap(map);
  expect(validateWorld(home)).toEqual([]);
});

it('binds the already imported ship map to the marked Core reactor without resetting its local owners',()=>{
  const home=deserializeCampaign(raw) as World,tile=home.planet!.homeTile;
  delete home.startingArrival;
  if(home.scenario?.id==='crashlanded'&&home.scenario.revision===10)home.scenario={...home.scenario,revision:9};
  home.resources=[];home.piles=[];refreshStock(home);
  const {reactorId}=generateEscapeShip419(home,[],new WorldGenerationRandom(225));
  const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),playerFaction='Faction_1';
  const thing=readThing(parseXml('<thing><def>Ship_Reactor</def><id>Reactor3</id><charlonsReactor>True</charlonsReactor></thing>'));
  const map={...source.maps[0]!,parent:'WorldObject_44',things:[thing]};
  const world={grid:null,node:parseXml(`<world><worldObjects><worldObjects><li Class="EscapeShip">
    <ID>44</ID><def>EscapeShip</def><tile>${tile}</tile><faction>${playerFaction}</faction><creationGameTicks>0</creationGameTicks>
  </li></worldObjects></worldObjects></world>`)};
  const ctx=new ImportContext({...source,playerFaction,world,maps:[map]},map,home,new ImportNotes(),true,new Map([[playerFaction,home.worldFactions!.playerFactionId]]));
  ctx.thingIds.set(thing.id,reactorId);
  const owners=home.structures.slice();
  importRwsWorldQuests(ctx);
  expect(home.worldSites263!.entries).toContainEqual(expect.objectContaining({mapId:0,escapeShip419:{reactorId}}));
  expect(home.worldMaps!.sites[0]).toMatchObject({kind:'quest-site',id:0,target263:{kind:'quest-site',siteId:1}});
  expect(home.structures).toEqual(owners);
  const encoded=serializeCampaign(home);
  expect(serializeCampaign(deserializeCampaign(encoded))).toBe(encoded);
});

it('imports a secondary visited EscapeShip and preserves its reactor, cargo and parent across save/load',()=>{
 const home=deserializeCampaign(raw) as World,p=home.planet!;
 const tile=planetTile(p,p.homeTile)!.neighbours.find(id=>{
  const terrain=planetTile(p,id)!;
  return terrain.biome!=='ocean'&&terrain.biome!=='lake'&&terrain.hilliness!=='impassable'
   &&!home.worldFactions!.settlements.some(s=>s.tile===id);
 })!;
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),playerFaction='Faction_1';
 const thing=readThing(parseXml(`<thing><def>Ship_Reactor</def><id>Reactor3</id><faction>${playerFaction}</faction>
  <pos>(100,0,100)</pos><charlonsReactor>True</charlonsReactor></thing>`));
 const gold=readThing(parseXml('<thing><def>Gold</def><id>Gold5</id><pos>(94,0,92)</pos><stackCount>17</stackCount></thing>'));
 const grids={terrainUnder:null,terrainFoundation:null,color:null,roofs:null,snow:null,fog:null,compressedThings:null,
  terrainTop:new Uint16Array(home.width*home.height).fill(shortHashTable(['Soil']).keys().next().value!)};
 const human={...source.maps[0]!.things.find(t=>t.id==='Human2')!,faction:playerFaction,pos:{x:94,z:93}};
 const map={...source.maps[0]!,index:1,width:home.width,height:home.height,grids,parent:'WorldObject_44',things:[thing,gold,human],areas:[],zones:[]};
 const world={grid:null,node:parseXml(`<world><worldObjects><worldObjects><li Class="EscapeShip">
   <ID>44</ID><def>EscapeShip</def><tile>${tile}</tile><faction>${playerFaction}</faction><creationGameTicks>0</creationGameTicks>
 </li></worldObjects></worldObjects></world>`)};
 const ctx=new ImportContext({...source,playerFaction,world,maps:[source.maps[0]!,map]},source.maps[0]!,home,new ImportNotes(),true,new Map([[playerFaction,home.worldFactions!.playerFactionId]]));
 const originalBuildings=home.structures.slice();
 const adopted=importRwsWorldQuests(ctx,planSecondaryEscapeShip);
 expect(adopted,[...ctx.notes.messages.map(m=>m.text),...[...ctx.notes.tallies.get('world')?.values()??[]].map(row=>row.note)].join(' | ')).toEqual(new Set(['WorldObject_44']));
 const reactorId=ctx.thingIds.get(thing.id);
 expect(home.worldSites263!.entries).toContainEqual(expect.objectContaining({mapId:1,escapeShip419:{reactorId}}));
 expect(home.structures).toEqual(originalBuildings);
 const encoded=serializeCampaign(home),restored=deserializeCampaign(encoded);
 expect(serializeCampaign(restored)).toBe(encoded);
 expect(registeredMap(restored,1)?.structures).toEqual([expect.objectContaining({kind:'ship-reactor',id:reactorId})]);
 expect(registeredMap(restored,1)?.piles).toContainEqual(expect.objectContaining({item:'gold',quantity:17,id:ctx.thingIds.get(gold.id)}));
 expect(registeredMap(restored,1)?.pawns).toContainEqual(expect.objectContaining({id:ctx.thingIds.get(human.id)}));
});
