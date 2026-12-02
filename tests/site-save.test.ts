import { expect,test } from 'vitest';
import { SnapshotEncoder,SnapshotDecoder } from '../src/bridge/snapshots';
import { createScenarioWorld } from '../src/sim/new-game';
import { deserializeWorld,serializeWorld,validateWorld } from '../src/sim/serialization';
import { stepWorld } from '../src/sim/engine';
import { applyCommand } from '../src/sim/engine';
import { survivorDecisions,survivorInitialAreas } from './scenarios/survivor-player';
import { furnitureDelay,navigationCosts,terrainTravelDelay } from '../src/sim/furniture-travel';
import { HILLINESS,resolveSite } from '../src/sim/site';
import { campaignPresentation } from '../src/sim/secondary-site-presentation';
import { numberOnlyWorld,readHistoricalSave } from './scenarios/old-schema';

const historicalSite=()=>JSON.parse(readHistoricalSave(new URL('./fixtures/legacy-save-schema82-local.json.gz',import.meta.url)));

function clearPlannedLowPlants(world:ReturnType<typeof createScenarioWorld>):void {
  const started=world.tick;
  for(let round=0;round<4;round++){
    const clearing=survivorDecisions(world).filter(d=>d.command.type==='designate'&&d.command.kind==='cut');
    if(!clearing.length)break;
    for(const decision of clearing)expect(applyCommand(world,decision.command),decision.reason).toMatchObject({ok:true});
    for(let tick=0;tick<2000&&world.jobs.some(job=>job.kind==='cut');tick++)stepWorld(world);
    expect(world.jobs.some(job=>job.kind==='cut')).toBe(false);
  }
  expect(survivorDecisions(world).some(d=>d.command.type==='designate'&&d.command.kind==='cut')).toBe(false);
  expect(world.tick-started).toBeLessThan(6000);
}

test.each(HILLINESS)('shared player can place its first physical camp on the chosen %s site',hilliness=>{
  const world=createScenarioWorld(42,250,'crashlanded',{hilliness});
  clearPlannedLowPlants(world);
  expect(survivorInitialAreas(world)).toBe(true);
  expect(world.tiles.some(t=>t.terrain==='rich-soil')).toBe(true);
  const decisions=survivorDecisions(world);expect(decisions).toHaveLength(5);
  for(const d of decisions)expect(applyCommand(world,d.command),d.reason).toMatchObject({ok:true});
  expect(world.jobs.filter(j=>j.kind==='bed')).toHaveLength(3);expect(world.growingZones[0]!.cells).toHaveLength(20);
  expect(validateWorld(world)).toEqual([]);
});

test('real V82 snapshot migrates without inventing a site, terrain, clock or new stock; future data is rejected before migration',()=>{
  const historical=historicalSite();
  expect(historical.schemaVersion).toBe(82);expect(historical.scenario.revision).toBe(1);
  const migrated=deserializeWorld(JSON.stringify(historical));
  expect(migrated.resources.map(resource=>resource.id)).toEqual(historical.resources.filter((resource:{kind:string})=>resource.kind!=='rock').map((resource:{id:number})=>resource.id));
  expect(migrated).toEqual(numberOnlyWorld(historical));expect(migrated.site).toBeUndefined();
  for(const mutate of [(w:any)=>w.site=resolveSite(w.seed),(w:any)=>w.scenario.revision=2,(w:any)=>w.tiles[0]={terrain:'rich-soil'},(w:any)=>w.tiles[0]={terrain:'gravel'}]) {
    const bad=structuredClone(historical);mutate(bad);expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow(/version 82/);
  }
  const continued=deserializeWorld(serializeWorld(migrated));stepWorld(migrated,80);stepWorld(continued,80);expect(continued).toEqual(migrated);
});

test('new site provenance, physical landing and both new soils survive continuation and snapshot patches',()=>{
  const world=createScenarioWorld(42,64,'crashlanded',{hilliness:'large-hills'});
  expect(world.site).toEqual(resolveSite(42,{hilliness:'large-hills',biome:'temperate-forest'}));expect(world.scenario!.revision).toBe(8);
  expect(resolveSite(42,{hilliness:'large-hills'})).toMatchObject({revision:1,biome:'temperate-forest'});
  expect(world.research?.stonecutting).toMatchObject({completedAt:0});
  expect(world.research?.smithing).toBeUndefined();
  expect(world.piles.filter(p=>p.item==='silver').reduce((n,p)=>n+p.quantity,0)).toBe(800);
  expect(world.piles.filter(p=>p.item==='bolt-action-rifle')).toHaveLength(1);
  expect(world.piles.filter(p=>p.item==='plasteel-knife')).toMatchObject([{quantity:1,weapon:{quality:'normal',hitPoints:280}}]);
  expect(world.visitors?.introAt).toBe(15000);
  const ground=world.piles.filter(p=>p.owner.type==='ground');
  expect(new Set(ground.map(p=>p.owner.type==='ground'?`${p.owner.x},${p.owner.z}`:'')).size).toBe(ground.length);
  for(const p of world.pawns)expect(ground.some(q=>q.owner.type==='ground'&&q.owner.x===p.x&&q.owner.z===p.z)).toBe(false);
  expect(validateWorld(world)).toEqual([]);
  const restored=deserializeWorld(serializeWorld(world));stepWorld(world,85);stepWorld(restored,85);expect(restored).toEqual(world);
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  const first=decoder.adopt(structuredClone(encoder.encode(world,0,1,true)));
  expect(first.status).toBe('applied');if(first.status!=='applied')throw Error('Checkpoint refused');
  expect(first.world).toEqual(campaignPresentation(world));const before=structuredClone(first.world);
  const i=world.tiles.findIndex(t=>t.terrain==='grass');world.tiles[i]={terrain:'rich-soil'};
  const second=decoder.adopt(structuredClone(encoder.encode(world,0,1)));
  expect(second.status).toBe('applied');if(second.status!=='applied')throw Error('Delta refused');expect(second.world).toEqual(campaignPresentation(world));
  world.tiles[i]={terrain:'gravel'};
  const third=decoder.adopt(structuredClone(encoder.encode(world,0,1)));
  expect(third.status).toBe('applied');if(third.status!=='applied')throw Error('Delta refused');expect(third.world).toEqual(campaignPresentation(world));expect(first.world).toEqual(before);
});

test('site contracts reject missing/foreign provenance and natural floor costs agree with search without changing historical soils',()=>{
  expect(()=>createScenarioWorld(42,64,'survivors',{hilliness:'flat'})).toThrow();
  expect(()=>resolveSite(42,{hilliness:'mountain'} as any)).toThrow();
  const world=createScenarioWorld(42,64,'crashlanded');
  for(const mutate of [(w:any)=>delete w.site,(w:any)=>w.site.river='large',(w:any)=>w.site.stones=['slate','slate'],(w:any)=>w.site.biome='boreal-forest',(w:any)=>w.scenario.revision=1,(w:any)=>w.site.extra=true]) {
    const bad=structuredClone(world);mutate(bad);expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  }
  const cell={x:0,z:0};world.piles=[];world.structures=[];world.jobs=[];
  for(const terrain of ['grass','rich-soil','gravel'] as const) {
    world.tiles[0]={terrain};expect(terrainTravelDelay(world,0)).toBe(.2);expect(furnitureDelay(world,{x:1,z:0},cell)).toBe(.2);expect(navigationCosts(world).floors.get(0)).toBe(67);
  }
  const historical=historicalSite();expect(historical.site).toBeUndefined();
  for(const terrain of ['grass','soil'] as const){historical.tiles[0]={terrain};expect(terrainTravelDelay(historical,0)).toBe(0);expect(navigationCosts(historical).floors.has(0)).toBe(false);}
});
