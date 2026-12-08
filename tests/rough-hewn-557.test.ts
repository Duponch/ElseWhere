import {expect,test} from 'vitest';
import {smoothFloorCamp458} from './scenarios/smooth-floor-v458.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {naturalTerrainCosts256} from '../src/sim/natural-terrain-movement-256.ts';
import {ROUGH_HEWN_STONE_FACTS_557,leavesRoughHewn557,roughHewnStoneLabel557} from '../src/sim/rough-hewn-stone-557.ts';
import {smoothFloorSourceStone281} from '../src/sim/smooth-floor-terrain-281.ts';
import {TERRAIN_MAP} from '../src/import/rimworld/map-terrain.ts';
import {exact} from '../src/import/rimworld/mapping.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Command,type World} from '../src/sim/types.ts';

/* Core 1.6 TerrainDefGenerator_Stone: <Stone>_Rough (pathCost 2, filth
 * Terrain|Unnatural), <Stone>_RoughHewn (pathCost 1, filth Any) and
 * <Stone>_Smooth (pathCost 0). A natural stone rock's building.leaveTerrain is
 * its RoughHewn, applied by Building.DeSpawn while playing. Resource rocks
 * (MineableSteel...) leave nothing: the substrate stays. */

const command=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok,r.reason).toBe(true);};
function until(w:World,done:()=>boolean,limit=1200){for(let n=0;n<limit&&!done();n++)stepWorld(w);expect(done(),`tick ${w.tick}`).toBe(true);}
function reload(w:World){const raw=serializeWorld(w),copy=deserializeWorld(raw);expect(serializeWorld(copy)).toBe(raw);return copy;}

test('mining a granite rock leaves rough-hewn granite, a steel vein keeps its rough substrate, and the hewn cell smooths to the same stone',()=>{
 const f=smoothFloorCamp458(),w=f.world,stone=f.cell.z*w.width+f.cell.x,ore=f.secondCell.z*w.width+f.secondCell.x;
 w.tiles[ore]={terrain:'rock',stone:'granite',ore:'steel'};
 const before=serializeWorld(w);
 command(w,{type:'area',action:'mine',from:f.cell,to:f.secondCell});
 until(w,()=>w.tiles[stone]!.terrain!=='rock'&&w.tiles[ore]!.terrain!=='rock');
 expect(w.tiles[stone]).toEqual({terrain:'rough-hewn-stone',stone:'granite'});
 expect(w.tiles[ore]).toMatchObject({terrain:'rough-stone',stone:'granite'});expect(w.tiles[ore]!.ore).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);reload(w);
 expect(smoothFloorSourceStone281(w.tiles[stone]!)).toBe('granite');
 command(w,{type:'designate',kind:'smooth-floor',...f.cell});
 until(w,()=>w.tiles[stone]!.terrain==='smoothed-stone',3000);
 expect(w.tiles[stone]).toMatchObject({terrain:'smoothed-stone',stone:'granite'});
 expect(validateWorld(w)).toEqual([]);reload(w);
 // The same camp saved before any mining is an ordinary 556 save.
 expect(serializeWorld(deserializeWorld(asOldSchema(before,556)))).toBe(asNumberOnly(before,556));
},240_000);

test('rough-hewn facts, the old-save refusal and the RimWorld import',()=>{
 expect(naturalTerrainCosts256('rough-hewn-stone')).toBe(ROUGH_HEWN_STONE_FACTS_557);
 expect(ROUGH_HEWN_STONE_FACTS_557).toMatchObject({pathCostCore:1,fertility:0,acceptsUnnaturalFilth:true,holdsSnow:true,beauty:-1});
 expect(naturalTerrainCosts256('rough-stone')!.pathCostCore).toBe(2);
 expect(naturalTerrainCosts256('smoothed-stone')!.pathCostCore).toBe(0);
 expect(leavesRoughHewn557(SCHEMA_VERSION,{stone:'marble'})).toBe(true);
 expect(leavesRoughHewn557(556,{stone:'marble'})).toBe(false);
 expect(leavesRoughHewn557(SCHEMA_VERSION,{stone:'marble',ore:'steel'})).toBe(false);
 expect(leavesRoughHewn557(SCHEMA_VERSION,{})).toBe(false);
 expect(leavesRoughHewn557(SCHEMA_VERSION,{stone:'slate',mineable:{def:'MineableSteel'}})).toBe(false);
 // A smoothed wall (SmoothedSlate, isNaturalRock false) has no leaveTerrain.
 expect(leavesRoughHewn557(SCHEMA_VERSION,{stone:'slate',smoothedWall367:true})).toBe(false);
 expect(roughHewnStoneLabel557('slate')).toBe('Ardoise dégrossie');
 for(const [core,stone] of [['Granite','granite'],['Limestone','limestone'],['Marble','marble'],['Sandstone','sandstone'],['Slate','slate']] as const)
  expect(TERRAIN_MAP[`${core}_RoughHewn`]).toEqual(exact({kind:'ground',terrain:'rough-hewn-stone',stone}));
 const f=smoothFloorCamp458(),w=f.world,i=f.cell.z*w.width+f.cell.x;
 w.tiles[i]={terrain:'rough-hewn-stone',stone:'granite'};
 expect(validateWorld(w)).toEqual([]);
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),556))).toThrow();
 w.tiles[i]={terrain:'rough-hewn-stone'} as World['tiles'][number];
 expect(validateWorld(w).length).toBeGreaterThan(0);
});
