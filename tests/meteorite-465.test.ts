import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {emptyGeographicLandscape256} from '../src/sim/generation.ts';
import type {World} from '../src/sim/types.ts';
import {METEORITE_SCHEMA_465,validMeteorites465,meteoriteFootprint465,type MeteoriteWorld465} from '../src/sim/meteorite-state-465.ts';
import {drawMeteoriteContents465,captureMeteorite465,advanceMeteorites465} from '../src/sim/meteorite-465.ts';
import {captureMeteoriteCells465,findMeteoriteCell465} from '../src/sim/meteorite-cells-465.ts';
import {meteoritePlaceCell465} from '../src/sim/meteorite-placement-465.ts';
import {importRwsMeteorite465} from '../src/import/rimworld/import-meteorite-465.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {withHistoricalVersion} from './scenarios/old-schema.ts';

/** Event-only physical fixture. The partial Planet marker is an input to
 * native terrain readers, never an asserted generated or saved planet. */
function fixture():MeteoriteWorld465 {
 const w=emptyGeographicLandscape256(74165,48,48) as MeteoriteWorld465;
 w.tiles=Array.from({length:48*48},()=>({terrain:'soil-natural'}));w.nextId=100;w.phaseCore297=0;
 w.site={revision:3,tileId:0,mapSeed:74165,biome:'temperate-forest',hilliness:'flat',river:'none',stones:['granite','slate'],coastAngle:null,mutatorCode:0};w.planet={revision:3} as World['planet'];
 return w;
}
const atCore=(w:World,core:number)=>{w.tick=Math.floor(core/10);w.phaseCore297=core%10;};

it('draws the Core count before the 40/35/25 category and the uniform Def in original order',()=>{
 const values=[0,.399,0],draw=()=>values.shift()!;
 expect(drawMeteoriteContents465(draw)).toEqual({count:8,def:'Sandstone'});expect(values).toEqual([]);
 const common=[.999,.4,.999];expect(drawMeteoriteContents465(()=>common.shift()!)).toEqual({count:20,def:'MineableSilver'});
 const expensive=[0,.75,.999];expect(drawMeteoriteContents465(()=>expensive.shift()!)).toEqual({count:8,def:'MineableComponentsIndustrial'});
});

it('tests the full two by two landing, thick roof, items and the exact colonist avoidance rectangle',()=>{
 const w=fixture(),cell={x:24,z:24},index=25*48+25;
 expect(captureMeteoriteCells465(w).admissible(cell)).toBe(true);
 w.tiles[index]!.fogged=true;w.exploration={revision:1};expect(captureMeteoriteCells465(w).admissible(cell)).toBe(false);delete w.tiles[index]!.fogged;
 w.roofing={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[],thick:[index]}};expect(captureMeteoriteCells465(w).admissible(cell)).toBe(false);
 w.roofing.natural!.thick=[];w.structures=[{id:1,kind:'sleeping-spot',x:25,z:25,orientation:0,footprint:'standard'}];expect(captureMeteoriteCells465(w).admissible(cell)).toBe(false);
 w.structures=[];let draws=0;expect(findMeteoriteCell465(w,()=>{draws++;return .5;})).toEqual(cell);expect(draws).toBe(2);
});

it('owns actual IDs in flight, punches the roof at minus fifteen and only creates minable terrain at impact',()=>{
 const w=fixture(),offer=captureMeteorite465(w,()=>.5)!;expect(offer.fire()).toBe(true);
 const p=w.meteorites465!.incoming[0]!,ids=p.rocks.map(r=>r.id),rng=w.rng;
 expect(p.rocks).toHaveLength(14);expect(p.impactCore).toBe(160);expect(p.id).toBe(114);expect(w.nextId).toBe(115);
 atCore(w,p.impactCore-16);expect(advanceMeteorites465(w)).toEqual({incomingChanged:false,terrainChanged:false,unrepresented:0});expect(w.rng).toBe(rng);expect(w.tiles.some(t=>t.mineable)).toBe(false);
 atCore(w,p.impactCore-15);expect(advanceMeteorites465(w).incomingChanged).toBe(true);expect(p.roofHit).toBe(true);expect(w.tiles.some(t=>t.mineable)).toBe(false);
 atCore(w,p.impactCore);const outcome=advanceMeteorites465(w);expect(outcome).toEqual({incomingChanged:true,terrainChanged:true,unrepresented:0});
 expect(w.meteorites465).toBeUndefined();expect(w.tiles.filter(t=>t.mineable).map(t=>t.mineable!.id).sort((a,b)=>a-b)).toEqual(ids);
 for(const t of w.tiles.filter(t=>t.mineable)){expect(t.mineable!.terrain).toBe('soil-natural');expect(t.mineable!.def).toBe('MineableSilver');expect(t.ore).toBe('silver');}
 expect(w.bombWaves).toEqual([expect.objectContaining({sourceId:114,meteorite465:true,center:{x:24,z:24},startedAtCore:160})]);
});

it('keeps strict state and phase clocks while old schema rejects future content and the empty lane does no work',()=>{
 const w=fixture();captureMeteorite465(w,()=>0)!.fire();const raw={meteorites465:w.meteorites465};
 expect(validMeteorites465(raw,w.schemaVersion,w)).toBe(true);expect(validMeteorites465(raw,METEORITE_SCHEMA_465-1,w)).toBe(false);
 const getter={meteorites465:w.meteorites465};Object.defineProperty(getter,'meteorites465',{enumerable:true,get:()=>w.meteorites465});expect(validMeteorites465(getter,w.schemaVersion,w)).toBe(false);
 const p=w.meteorites465!.incoming[0]!;p.rocks[1]!.id=p.rocks[0]!.id;expect(validMeteorites465(raw,w.schemaVersion,w)).toBe(false);
 delete w.meteorites465;const before=JSON.stringify(w);expect(advanceMeteorites465(w)).toEqual({incomingChanged:false,terrainChanged:false,unrepresented:0});expect(JSON.stringify(w)).toBe(before);
});

it('imports actual held Mineables and the reflected footprint; refuses unsupported content without mutating native state',()=>{
 const w=fixture(),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ctx=new ImportContext(save,{...save.maps[0]!,width:w.width,height:w.height},w,new ImportNotes(),false);
 const source=readThing(parseXml('<thing Class="Skyfaller"><def>MeteoriteIncoming</def><id>MeteoriteIncoming17</id><pos>(24,0,23)</pos><ticksToImpact>120</ticksToImpact><innerContainer><innerList><li Class="Mineable"><def>MineableGold</def><id>MineableGold18</id><health>1400</health><canChangeTerrainOnDestroyed>False</canChangeTerrainOnDestroyed></li></innerList></innerContainer></thing>'));
 const rng=w.rng;expect(importRwsMeteorite465(ctx,source)).toBe(true);const p=w.meteorites465!.incoming[0]!;
 expect(p).toMatchObject({cell:{x:24,z:24},impactCore:120,reflected:true,rocks:[{id:100,def:'MineableGold',damage:100}]});expect(w.rng).toBe(rng);
 expect(meteoriteFootprint465(p.cell,p.reflected)).toEqual([{x:24,z:24},{x:25,z:24},{x:24,z:23},{x:25,z:23}]);expect(ctx.thingIds.get('MineableGold18')).toBe(100);
 const before=JSON.stringify(w),invalid=readThing(parseXml('<thing Class="Skyfaller"><def>MeteoriteIncoming</def><id>MeteoriteIncoming19</id><pos>(20,0,20)</pos><ticksToImpact>120</ticksToImpact><innerContainer><innerList><li Class="Mineable"><def>MineableGold</def><id>MineableGold20</id><canChangeTerrainOnDestroyed>True</canChangeTerrainOnDestroyed></li></innerList></innerContainer></thing>'));
 expect(importRwsMeteorite465(ctx,invalid)).toBe(true);expect(JSON.stringify(w)).toBe(before);
});

it('declares the missing Vanish and buried-actor paths by avoiding unsupported owners instead of overwriting them',()=>{
 const w=fixture();w.structures=[{id:1,kind:'sleeping-spot',x:24,z:24,orientation:0,footprint:'standard'}];
 expect(meteoritePlaceCell465(w,{x:24,z:24})).not.toEqual({x:24,z:24});expect(w.structures).toHaveLength(1);
});

it('reloads a real falling holder and its crater-free, mineable contents through the engine',()=>{
 const w=malariaGeographicCamp454('temperate-forest',1).w,random=new WorldGenerationRandom(465);
 const ticket=captureMeteorite465(w,()=>random.value());
 expect(ticket?.fire()).toBe(true);
 const ids=w.meteorites465!.incoming[0]!.rocks.map(r=>r.id);
 const text=serializeWorld(w),copy=deserializeWorld(text);
 expect(serializeWorld(copy)).toBe(text);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(text),METEORITE_SCHEMA_465-1))).toThrow();
 stepWorld(w,30);stepWorld(copy,30);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));
 expect(w.meteorites465).toBeUndefined();
 expect(w.tiles.flatMap(t=>t.mineable&&ids.includes(t.mineable.id)?[t.mineable.id]:[]).sort((a,b)=>a-b)).toEqual(ids);
 expect(validateWorld(w)).toEqual([]);
});
