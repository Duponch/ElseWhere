import {legacyPlanet} from './helpers/legacy-fixture-guards.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld,hashWorld} from '../src/sim/index.ts';
import {groupMemberChoices} from '../src/sim/group-authority.ts';
import {flushRegisteredMap,registeredMapId,selectedRegisteredMap} from '../src/sim/world-map-context.ts';
import {validSecondarySiteShape} from '../src/sim/secondary-site-save.ts';
import {campaignPresentation} from '../src/sim/secondary-site-presentation.ts';
import {captureHumanOwners} from '../src/sim/human-owners.ts';
import {candidateAccess} from '../src/sim/candidate-access.ts';
import {blockedCells,workNeighbours} from '../src/sim/pathfinding.ts';
import {choppable} from '../src/sim/plants.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {validTundraTransport} from '../src/sim/tundra-save.ts';
import {generateSiteWorld} from '../src/sim/site-generation.ts';
import {resolveSite} from '../src/sim/site.ts';
import {generateStartingWorld} from '../src/sim/starting-world.ts';
import {planetTileClimateDefinition} from '../src/sim/site-climate.ts';
import {initializeSnowSurface} from '../src/sim/snow-surface.ts';
import {releaseAssignments} from '../src/sim/work-release.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {newApparelState} from '../src/sim/apparel-rules.ts';
import {inHome} from '../src/sim/repairs.ts';
import {harness} from './helpers/group-admission-v412.ts';
import {markCaravanSourceAtHome,preparedMap} from './helpers/world-maps-v255.ts';
import {numberOnlyWorld,readHistoricalSave} from './scenarios/old-schema.ts';
import type {Command,World} from '../src/sim/types.ts';

function command(w:World,c:Command):void {
  const result=applyCommand(w,c);expect(result.ok,result.reason??JSON.stringify(c)).toBe(true);
}
function until(f:ReturnType<typeof preparation>,predicate:()=>boolean,limit=8000):void {
  const {w}=f;
  for(let i=0;i<limit&&!predicate();i++)f.step();
  if(!predicate()){mkdirSync('tmp/multimap-v377/failed-state',{recursive:true});writeFileSync('tmp/multimap-v377/failed-state/tick-'+w.tick+'.json',JSON.stringify(w));}
  expect(predicate(),JSON.stringify({tick:w.tick,groups:w.worldGroups?.groups.map(g=>g.state.phase),events:w.events.slice(-5),campaignEvents:w.worldGroups?.events.slice(-5)})).toBe(true);
}
function provisions(w:World,quantity=8):{pileId:number;quantity:number}[] {
  const map=selectedRegisteredMap(w)!,result:{pileId:number;quantity:number}[]=[];let left=quantity;
  for(const p of map.piles)if(p.owner.type==='ground'&&p.item==='survival-meal'&&!p.foodPoison&&left){
    if(!inHome(map,p.owner.z*map.width+p.owner.x))markCaravanSourceAtHome(w,p);
    const take=Math.min(left,p.quantity);result.push({pileId:p.id,quantity:take});left-=take;
  }
  expect(left,'Prepared scenario must provide actual healthy rations on this map').toBe(0);return result;
}
function preparation(){
  const f=harness(),{w,map}=f,tile=52;
  for(const pawn of map.pawns)pawn.health=createMedicalRecord(w.tick);
  expect(legacyPlanet(w).tiles[legacyPlanet(w).homeTile]!.neighbours).toContain(tile);
  // Declare a retained site without inhabitants. Every visit, transfer,
  // chop and return below still goes through actual registered owners.
  const local=preparedMap(w,tile,'legacy-site',false),localId=registeredMapId(local)!;
  const originals=map.pawns.slice(0,2);
  return {...f,tile,local,localId,originals,ids:originals.map(p=>p.id)};
}
function start(f:ReturnType<typeof preparation>,destination:number,food:number):number{
  const {w,ids}=f,origin=selectedRegisteredMap(w)!;
  until(f,()=>ids.every(id=>groupMemberChoices(origin).some(c=>c.pawn.id===id&&c.ok)),12000);
  const carried=origin.piles.filter(p=>p.owner.type==='inventory'&&ids.includes(p.owner.pawnId)&&p.item==='survival-meal'&&!p.foodPoison)
    .reduce((quantity,p)=>quantity+p.quantity,0);
  const sources=provisions(w,Math.max(0,food-carried));
  expect(carried+sources.reduce((quantity,source)=>quantity+source.quantity,0)).toBeGreaterThanOrEqual(food);
  f.command({type:'group-start',originMapId:registeredMapId(origin)!,memberIds:ids,destination,sources});
  return w.worldGroups!.selectedGroupId!;
}
function departAndEnter(f:ReturnType<typeof preparation>,food=8):void {
  const id=start(f,f.tile,food);
  const entered=()=>f.ids.every(id=>f.local.pawns.some(p=>p.id===id));
  until(f,()=>entered()||f.w.worldGroups!.groups.some(row=>row.state.id===id&&row.state.phase==='at-site'));
  if(!entered())f.command({type:'group-enter',groupId:id,mode:'visit'});
  until(f,()=>entered()&&!f.w.worldGroups!.groups.some(row=>row.state.id===id));
  f.command({type:'map-view',mapId:f.localId});
}

describe('V377 real second map',()=>{
  it('physically visits, chops through ordinary work, returns after real loading, and revisits original changes',()=>{
    const f=preparation(),{w,ids,originals,local,localId}=f;departAndEnter(f);
    expect(ids.every(id=>!w.pawns.some(p=>p.id===id)&&local.pawns.some(p=>p.id===id))).toBe(true);
    for(const p of originals)expect(local.pawns.find(q=>q.id===p.id)).toBe(p);
    expect(captureHumanOwners(w).pawnOwners.some(o=>ids.includes(o.id))).toBe(false);
    expect(ids.every(id=>captureHumanOwners(w).people.get(id)?.status==='away')).toBe(true);
    const blocked=blockedCells(local),access=originals.map(p=>candidateAccess(local,p,blocked,new Set(),true));
    const tree=local.resources.find(r=>r.kind==='tree'&&choppable(local,r)&&workNeighbours(r).some(c=>c.x>=0&&c.z>=0&&c.x<local.width&&c.z<local.height&&access.some(q=>q.has(c.z*local.width+c.x))));
    expect(tree,'A reachable mature tree is required by this prepared route').toBeDefined();if(!tree)throw Error('No accessible chop target');
    const treeId=tree.id;
    for(const pawnId of ids)command(w,{type:'priority',pawnId,work:'gather',value:1});
    command(w,{type:'designate',kind:'chop',x:tree.x,z:tree.z});
    until(f,()=>!local.resources.some(r=>r.id===treeId),3000);
    expect(local.piles.some(p=>p.owner.type==='ground'&&p.item==='wood'&&p.quantity>0)).toBe(true);
    for(const pawnId of ids)command(w,{type:'priority',pawnId,work:'gather',value:0});
    expect(validateWorld(w)).toEqual([]);
    const restored=deserializeWorld(serializeWorld(w));stepWorld(w,7);stepWorld(restored,7);expect(hashWorld(restored)).toBe(hashWorld(w));
    const id=start(f,legacyPlanet(w).homeTile,ids.length);
    const row=()=>w.worldGroups!.groups.find(g=>g.state.id===id);
    expect(row()?.state).toHaveProperty('manifest');
    until(f,()=>!!row()&&'members' in row()!.state);
    expect(row()?.originMapId).toBe(localId);
    expect(row()?.state).toMatchObject({originTile:f.tile});
    expect(ids.every(id=>!local.pawns.some(p=>p.id===id)&&!w.pawns.some(p=>p.id===id))).toBe(true);
    const home=()=>ids.every(id=>w.pawns.some(p=>p.id===id));
    until(f,()=>home()||row()?.state.phase==='awaiting-entry');
    if(!home())f.command({type:'group-enter',groupId:id,mode:'visit'});
    until(f,()=>!row()&&home());
    f.command({type:'map-view',mapId:w.worldMaps!.rootMapId!});
    for(const p of originals)expect(w.pawns.find(q=>q.id===p.id)).toBe(p);
    expect(local.resources.some(r=>r.id===treeId)).toBe(false);
    departAndEnter(f,ids.length);
    expect(selectedRegisteredMap(w)).toBe(local);
    expect(local.resources.some(r=>r.id===treeId)).toBe(false);
    expect(local.piles.some(p=>p.owner.type==='ground'&&p.item==='wood'&&p.quantity>0)).toBe(true);
    expect(validateWorld(w)).toEqual([]);
  },120000);

  it('shares campaign state, retains physical guards and releases prepared research tasks on both actual maps',()=>{
    const f=preparation();departAndEnter(f);const {local,localId}=f;
    const body=f.w.worldMaps!.sites.find(row=>row.id===localId)!.map!;
    expect(Object.hasOwn(body,'tick')).toBe(false);
    expect(Object.hasOwn(body,'rng')).toBe(false);
    expect(Object.hasOwn(body,'nextId')).toBe(false);
    const before=new Map([...f.w.pawns,...local.pawns].map(p=>[p.id,p.age!.biologicalTicks]));
    stepWorld(f.w,11);expect(local.tick).toBe(f.w.tick);expect(local.rng).toBe(f.w.rng);expect(local.nextId).toBe(f.w.nextId);
    for(const p of [...f.w.pawns,...local.pawns]){expect(p.age!.biologicalTicks-before.get(p.id)!).toBe(11);expect(p.health!.tick).toBe(f.w.tick);}
    expect(captureHumanOwners(local).slots.filter(s=>s.kind==='map').map(s=>s.id).sort()).toEqual(local.pawns.map(p=>p.id).sort());
    expect(captureHumanOwners(local).people.size).toBe(captureHumanOwners(f.w).people.size);
    // A registry command on the home map must still see the real user on
    // the other map, without accepting a remote spatial assignment.
    const originalPolicy=local.pawns[0]!.foodPolicyId,policyId=f.w.nextFoodPolicyId;
    command(f.w,{type:'food-policy-create',name:'Régime de l’expédition'});
    command(f.w,{type:'food-policy-assign',pawnId:local.pawns[0]!.id,policyId});
    command(f.w,{type:'map-view',mapId:f.w.worldMaps!.rootMapId!});
    const beforeDelete=serializeWorld(f.w);
    expect(applyCommand(f.w,{type:'food-policy-delete',policyId}).ok).toBe(false);
    expect(serializeWorld(f.w)).toBe(beforeDelete);
    expect(applyCommand(f.w,{type:'food-policy-assign',pawnId:local.pawns[0]!.id,policyId:originalPolicy}).ok).toBe(false);
    command(f.w,{type:'food-policy-update',policyId,name:'Rations partagées',allowed:['survival-meal']});
    expect(local.pawns[0]!.needCooldown).toBe(0);
    command(f.w,{type:'map-view',mapId:localId});
    command(f.w,{type:'food-policy-assign',pawnId:local.pawns[0]!.id,policyId:originalPolicy});
    command(f.w,{type:'food-policy-delete',policyId});
    expect(validateWorld(f.w)).toEqual([]);
    // Prepared bench/task checkpoint, solely for cancellation. This is not
    // evidence of construction, research production or movement to a bench.
    command(f.w,{type:'research-project',project:'stonecutting'});
    for(const map of [f.w,local]){
      const p=map.pawns[0]!;releaseAssignments(map,p);
      const bench={id:map.nextId++,kind:'research-bench' as const,x:5,z:5,orientation:0 as const,material:'wood' as const,footprint:'standard' as const};
      const cells=new Set([...footprintCells(bench),{x:5,z:4}].map(c=>c.z*map.width+c.x));
      for(const cell of cells)map.tiles[cell]={terrain:'grass'};
      map.resources=map.resources.filter(r=>!cells.has(r.z*map.width+r.x));map.structures.push(bench);
      p.priorities.research=1;p.research={stationId:bench.id,spot:{x:5,z:4},worked:0};
      p.x=5;p.z=4;p.state='working';p.moveCooldown=0;delete p.motion;
    }
    flushRegisteredMap(local);expect(validateWorld(f.w)).toEqual([]);
    command(f.w,{type:'research-project',project:null});
    expect(f.w.pawns.every(p=>p.research===undefined)&&local.pawns.every(p=>p.research===undefined)).toBe(true);
    expect(validateWorld(f.w)).toEqual([]);
  },120000);

  it('admits the prepared tundra expedition landscape through its own provenance guard',()=>{
    // Guard fixture only: no route, party, supplies or acquired colony are
    // claimed here. The full physical route is exercised above.
    const planet=generateStartingWorld(216,2),tile=planet.tiles.find(t=>t.biome==='tundra'&&t.hilliness!=='mountainous'&&t.id!==planet.homeTile&&t.id!==planet.civilianTile);
    expect(tile).toBeDefined();if(!tile||tile.biome==='ocean'||tile.hilliness==='mountainous')throw Error('Prepared globe needs a local tundra tile');
    const site=resolveSite(377,{biome:tile.biome,hilliness:tile.hilliness}),map=generateSiteWorld(377,32,32,site);
    initializeSnowSurface(map);map.site=site;map.planet=planet;
    map.expeditionSite={tile:tile.id,createdAt:0,calendarOffset:0};
    map.climate={revision:3,adoptedAt:0,calendarOrigin:0,definition:planetTileClimateDefinition(tile)};
    expect(validTundraTransport(map,240)).toBe(true);
    expect(validTundraTransport(map,239)).toBe(false);
  });

  it('publishes only the selected map, accepts same-tick epoch switches and retains global relationships',()=>{
    const f=preparation(),encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();departAndEnter(f);
    const {local,localId}=f,visible=campaignPresentation(f.w),packet=structuredClone(encoder.encode(visible,0,0,true));
    expect(Object.hasOwn(packet.world,'secondarySite')).toBe(false);
    expect(packet.world.pawns.map(p=>p.id)).toEqual(local.pawns.map(p=>p.id));
    const first=decoder.adopt(packet);expect(first.status,first.status==='resync'?first.reason:'').toBe('applied');
    command(f.w,{type:'map-view',mapId:f.w.worldMaps!.rootMapId!});
    const home=structuredClone(encoder.encode(campaignPresentation(f.w),0,0));expect(home.epoch).toBeGreaterThan(packet.epoch);
    if(home.kind!=='checkpoint')throw Error('A map switch must publish a complete checkpoint');
    expect(home.world.tick).toBe(packet.world.tick);
    const second=decoder.adopt(home);expect(second.status,second.status==='resync'?second.reason:'').toBe('applied');
    expect(home.world.campaignPeople?.filter(p=>f.ids.includes(p.id)).every(p=>p.status==='away')).toBe(true);
    expect(home.world.resources).toEqual(f.w.resources);
    command(f.w,{type:'map-view',mapId:localId});
    const again=structuredClone(encoder.encode(campaignPresentation(f.w),0,0));expect(again.epoch).toBeGreaterThan(home.epoch);
    const third=decoder.adopt(again);expect(third.status,third.status==='resync'?third.reason:'').toBe('applied');
  },120000);

  it('rejects future fields and duplicate owners atomically and migrates schema239 without creating a site',()=>{
    const raw=readHistoricalSave(new URL('./fixtures/legacy-secondary-home-239.json.gz',import.meta.url));
    const old=JSON.parse(raw),migrated=deserializeWorld(raw);
    expect(old.schemaVersion).toBe(239);expect(migrated).toEqual(numberOnlyWorld(old));
    expect(migrated.worldMaps!.sites).toHaveLength(1);expect(migrated.rng).toBe(old.rng);expect(migrated.nextId).toBe(old.nextId);
    expect(validSecondarySiteShape(old,239)).toBe(true);
    Object.defineProperty(old,'secondarySite',{value:undefined,enumerable:true});expect(validSecondarySiteShape(old,239)).toBe(false);
    const f=preparation(),{local,localId}=f;departAndEnter(f);const before=serializeWorld(f.w),rootId=f.w.worldMaps!.rootMapId!;
    command(f.w,{type:'map-view',mapId:rootId});
    const refused=applyCommand(f.w,{type:'group-start',originMapId:rootId,memberIds:f.ids,destination:f.tile,sources:[]},f.runtime);expect(refused.ok).toBe(false);
    command(f.w,{type:'map-view',mapId:localId});expect(serializeWorld(f.w)).toBe(before);
    const invalid=JSON.parse(before),record=invalid.worldMaps.sites.find((row:{id:number})=>row.id===localId);
    record.map.pawns.push(structuredClone(invalid.pawns[0]));
    expect(()=>deserializeWorld(JSON.stringify(invalid))).toThrow();expect(serializeWorld(f.w)).toBe(before);expect(local.pawns.length).toBe(f.ids.length);
  },120000);

  it('migrates a prepared schema240 campaign only after both old maps and their shared namespace are valid',()=>{
    const raw=readHistoricalSave(new URL('./fixtures/legacy-secondary-visit-240.json.gz',import.meta.url));
    const old=JSON.parse(raw),restored=deserializeWorld(raw);
    expect(old.schemaVersion).toBe(240);
    const expected=numberOnlyWorld(old);
    expect(restored).toEqual(expected);
    expect(restored.worldMaps!.sites.find(s=>s.tile===old.secondarySite.tile)?.visit).toEqual(old.secondarySite.visit);
    for(const item of ['uranium','recon-armor','unfinished-recon-armor'] as const){
      const bad=JSON.parse(raw),map=bad.secondarySite.map;
      map.piles.push({id:bad.nextId++,item,kind:item==='uranium'?'uranium':item==='recon-armor'?'apparel':'unfinished',quantity:1,owner:{type:'ground',x:2,z:2},
        ...(item==='recon-armor'?{apparel:newApparelState('recon-armor',undefined,241)}:{})});
      expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow(/Future armor catalogue content/);
    }
    const futureOre=JSON.parse(raw);futureOre.secondarySite.map.tiles[0]={terrain:'rock',stone:'granite',ore:'uranium'};
    expect(()=>deserializeWorld(JSON.stringify(futureOre))).toThrow(/Future armor catalogue content/);
    const invalidOldLocal=JSON.parse(raw);invalidOldLocal.secondarySite.map.tiles[0].terrain='invalid-terrain';
    expect(()=>deserializeWorld(JSON.stringify(invalidOldLocal))).toThrow(/Invalid version240 save: Second site:/);
    const duplicate=JSON.parse(raw);
    const localPile=duplicate.secondarySite.map.piles.find((p:{owner:{type:string}})=>p.owner.type==='ground');
    expect(localPile).toBeDefined();
    localPile.id=duplicate.pawns[0].id;
    expect(()=>deserializeWorld(JSON.stringify(duplicate))).toThrow(/Invalid version240 save: .*Thing identity owned by both campaign maps/);
    expect(JSON.stringify(old)).toBe(raw);
  },120000);
});
