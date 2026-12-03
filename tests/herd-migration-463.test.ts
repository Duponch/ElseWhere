import {expect,test} from 'vitest';
import {captureHerdMigration463,herdMigrationCount463,migrationDestination463,HERD_MIGRATION_SCHEMA_463} from '../src/sim/herd-migration-463.ts';
import {validHerdMigration463} from '../src/sim/herd-migration-save-463.ts';
import {stagedCampArrivalRandom256} from '../src/sim/camp-center-entry-256.ts';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {enableBiomeWildlife} from '../src/sim/wildlife.ts';
import {exitSuppressed} from '../src/sim/wildlife-exit.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {isLetter352} from '../src/sim/letters-352.ts';
import {animalSpecies} from '../src/sim/animal-species.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {asNumberOnly,asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import type {RenewalRandom262} from '../src/sim/geographic-renewal-space-262.ts';

function arena(){
 const w=createWorld(43829,32,32);w.tiles=w.tiles.map(()=>({terrain:'grass'}));
 w.resources=[];w.structures=[];w.jobs=[];w.piles=[];w.stockpiles=[];refreshStock(w);
 enableBiomeWildlife(w,'tundra');w.wildlife!.animals=[];
 return w;
}
const stream=(seed=9137)=>stagedCampArrivalRandom256(seed);
const check=(w:ReturnType<typeof arena>)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);

test('Core migration count keeps three to five originals and at least four total base body size',()=>{
 const minimum:RenewalRandom262={value:()=>0,integer:(min)=>min,float:(min)=>min};
 expect(herdMigrationCount463(2.4,minimum)).toBe(3);
 expect(herdMigrationCount463(.2,minimum)).toBe(20);
 expect(herdMigrationCount463(.1,minimum)).toBe(40);
});

test('the farthest of eight reachable exit draws is retained without reordering tied candidates',()=>{
 const draws=[0,0,.2, 0,1,.6, 1,0,.9, 0,1,.6, 0,0,.1, 0,0,.3, 0,0,.5, 0,0,.4];
 const random:RenewalRandom262={value:()=>draws.shift()!,integer:(min,max)=>min+Math.floor(draws.shift()!*(max-min)),float:(min)=>min};
 expect(migrationDestination463({width:32,height:32},{x:0,z:16},random,()=>true)).toEqual({x:28,z:0});
 expect(draws).toEqual([]);
});

test('a selected herd owns physical animals, neutral letter and its original shared destination',()=>{
 const w=arena(),random=stream(),before=serializeWorld(w),nextId=w.nextId;
 const event=captureHerdMigration463(w,random.value);
 expect(event).toBeDefined();expect(serializeWorld(w)).toBe(before);
 expect(event!.fire()).toBe(true);
 const animals=w.wildlife!.animals;
 expect(animals.length).toBeGreaterThanOrEqual(3);
 expect(animals.length*animalSpecies(animals[0]!.species).bodySize).toBeGreaterThanOrEqual(4);
 expect(new Set(animals.map(a=>a.species)).size).toBe(1);
 for(const [index,a] of animals.entries()){
  expect(a.id).toBe(nextId+index);expect(a.domestic).toBeUndefined();expect(a.manhunter).toBeUndefined();
  expect(a.herdMigration463).toEqual(animals[0]!.herdMigration463);
  expect(exitSuppressed(a,w.tick)).toBe(false);expect(validHerdMigration463(w,w.schemaVersion,a)).toBe(true);
 }
 expect(w.nextId).toBe(nextId+animals.length);
 expect(exitSuppressed({...animals[0]!,flee:{danger:{x:16,z:16},until:w.tick+20}},w.tick)).toBe(true);
 expect(w.letters352?.archive.filter(isLetter352).at(-1)).toMatchObject({cls:'neutral',targets:[{kind:'actor',id:nextId}]});
 check(w);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 expect(serializeWorld(copy)).toBe(saved);
 stepWorld(w,30);stepWorld(copy,30);expect(copy).toEqual(w);check(w);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(saved),HERD_MIGRATION_SCHEMA_463-1))).toThrow();
 const old=asOldSchema(saved,HERD_MIGRATION_SCHEMA_463-1);
 expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(old,HERD_MIGRATION_SCHEMA_463-1));
});

test('ordinary biomes and a roofed frontier reject the incident without new identities or letters',()=>{
 const w=arena();w.wildlife!.population!.biome='temperate-forest';
 const before=JSON.stringify(w);expect(captureHerdMigration463(w,stream().value)).toBeUndefined();expect(JSON.stringify(w)).toBe(before);
 const cold=arena(),indices=Array.from(cold.tiles.keys()).filter(i=>i%32===0||i%32===31||i<32||i>=32*31);
 cold.roofing={constructed:indices,build:[],remove:[],cursor:0};
 const original=JSON.stringify(cold);expect(captureHerdMigration463(cold,stream().value)).toBeUndefined();expect(JSON.stringify(cold)).toBe(original);
});

test('the healthy herd walks out with exact continuation while danger retains priority over its quiet exit',()=>{
 const w=arena();expect(captureHerdMigration463(w,stream().value)?.fire()).toBe(true);
 const originals=new Set(w.wildlife!.animals.map(a=>a.id));
 for(let i=0;i<80&&!w.wildlife!.animals.some(a=>a.exiting);i++)stepWorld(w);
 const moving=w.wildlife!.animals.find(a=>a.exiting)!;expect(moving).toBeDefined();
 expect(moving.food).toBeGreaterThan(0);expect(moving.motion?.speedFactor).toBeGreaterThan(0);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 stepWorld(w,20);stepWorld(copy,20);expect(copy).toEqual(w);check(w);
 for(let i=0;i<2500&&w.wildlife!.animals.some(a=>originals.has(a.id));i++)stepWorld(w);
 expect(w.wildlife!.animals.some(a=>originals.has(a.id))).toBe(false);
 expect(w.wildlife!.exitedAnimals).toBe(originals.size);check(w);
});
