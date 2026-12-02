import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createDeteriorationState} from '../../src/sim/deterioration-content.ts';
import {applyCommand,stepWorld} from '../../src/sim/engine.ts';
import {createGroupCampaignGeometry256} from '../../src/sim/group-campaign-geometry-256.ts';
import {GroupCampaignRuntime256} from '../../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../../src/sim/group-caravan-physical-256.ts';
import {migrateWorldRegistry,registeredMap} from '../../src/sim/world-map-context.ts';
import type {World} from '../../src/sim/types.ts';

export const historicalMapArchives=[
 ['Les Forges','v432/les-forges-crash-test.json'],
 ['Les Aulnes','v394/les-aulnes-integrees.json'],
 ['Les Éclaircies','v419/les-eclaircies.json'],
] as const;

/** Reconstruct a predecessor before applying any later migration. Between
 * these three archives and the requested schemas, only 251→252 and 254→255
 * add data. Both use the production constructors. */
export function historicalMapArchiveAt(path:string,version:263|264|266|267|268|269|270|271|272):World {
 const stored=readFileSync(new URL(`../../public/test-saves/${path}`,import.meta.url),'utf8');
 const envelope=JSON.parse(stored);
 let world:World=envelope;
 if(envelope.format==='lisiere-save'){
  if(envelope.version!==1||envelope.codec!=='gzip-base64'||typeof envelope.payload!=='string')throw Error('Unexpected archive envelope');
  const bytes=gunzipSync(Buffer.from(envelope.payload,'base64'));
  if(bytes.length!==envelope.uncompressedBytes)throw Error('Unexpected archive length');
  world=JSON.parse(bytes.toString('utf8'));
 }
 const sourceVersion=Number(world.schemaVersion);
 if(sourceVersion===250){
  world.deterioration=createDeteriorationState(world.seed,world.tick);
  if(world.secondarySite)world.secondarySite.map.deterioration=createDeteriorationState(world.secondarySite.map.seed,world.tick);
  Object.assign(world,{schemaVersion:255});migrateWorldRegistry(world);
 }else if(sourceVersion!==263)throw Error(`Unexpected archive schema ${sourceVersion}`);
 Object.assign(world,{schemaVersion:version});
 return world;
}

export function historicalSmallMaps253():World {
 const world:World=JSON.parse(readFileSync(new URL('../fixtures/group-freight-v401-prepared253.json',import.meta.url),'utf8'));
 if(Number(world.schemaVersion)!==253||!world.secondarySite)throw Error('Expected the original two-map witness');
 return world;
}

export function historicalSmallMapsAt(version:255|263|264|265|266|267|268|269|270|271|272|279):World {
 const world=historicalSmallMaps253();
 Object.assign(world,{schemaVersion:255});migrateWorldRegistry(world);
 Object.assign(world,{schemaVersion:version});return world;
}

/** The negative guards need an actual away owner. Its two source residents
 * and rations come from the historical temporary map and use the game's order. */
export function departHistoricalSmallMap(world:World):number {
 const origin=world.worldMaps!.sites.find(s=>s.id!==world.worldMaps!.rootMapId)!;
 const local=registeredMap(world,origin.id)!;
 const pawn=local.pawns[0]!,ration=local.piles.find(p=>p.owner.type==='ground'&&p.item==='survival-meal')!;
 const selected=applyCommand(world,{type:'map-view',mapId:origin.id});
 if(!selected.ok)throw Error(selected.reason);
 const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(world),new GroupCaravanPhysical256());runtime.bootstrap(world);
 const start=applyCommand(world,{type:'group-start',originMapId:origin.id,memberIds:[pawn.id],sources:[{pileId:ration.id,quantity:2}],destination:world.planet!.homeTile},runtime);
 if(!start.ok)throw Error(start.reason);
 const groupId=world.worldGroups!.selectedGroupId!;
 const away=()=>world.worldGroups!.groups.find(r=>r.state.id===groupId&&'members' in r.state);
 for(let step=0;step<600&&!away();step++)stepWorld(world,1,undefined,runtime);
 if(!away())throw Error('The original resident failed to leave the temporary map');
 const home=applyCommand(world,{type:'map-view',mapId:world.worldMaps!.rootMapId!});
 if(!home.ok)throw Error(home.reason);
 return groupId;
}
