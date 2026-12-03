import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {fixturePower} from './scenarios/power.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptMiscIncidents} from '../src/sim/cassandra-misc.ts';
import {constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials.ts';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules.ts';
import {structureBeauty} from '../src/sim/room-beauty.ts';
import {isElectrical,newPowerState} from '../src/sim/power-rules.ts';
import {PowerTopologyCache} from '../src/sim/power-topology.ts';
import {isPowerTransmitter,sharesConstructionLayer} from '../src/sim/power-grid.ts';
import {adoptShortCircuits,eligibleShortCircuit} from '../src/sim/short-circuit.ts';
import {terrainSupportsAffordance256} from '../src/sim/natural-terrain-runtime-256.ts';
import {electricalParts} from '../src/render/electrical-parts.ts';
import {constructionPreviewParts} from '../src/render/construction-preview-parts.ts';
import {pictoSemanticId,pictoSvg} from '../src/ui/picto-artwork.ts';
import {pictogramDataUrl} from '../src/ui/pictograms.ts';
import {ARCHITECT_ICON_URLS} from '../src/ui/architect-icons.ts';
import {toolDefinitions} from '../src/ui3d/native-catalog.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {shortHashTable} from '../src/import/rimworld/short-hash.ts';
import {TERRAIN_MAP} from '../src/import/rimworld/map-terrain.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {addGroundMaterial,refreshStock} from '../src/sim/materials.ts';
import {canDesignate,applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {asOldSchema,asNumberOnly,withHistoricalVersion} from './scenarios/old-schema.ts';
import type {World,Structure,Tile} from '../src/sim/types.ts';

const wire=(w:World,x=10,z=10):Structure=>{
 w.tiles[z*w.width+x]={terrain:'mud'};
 const s:Structure={id:w.nextId++,kind:'waterproof-conduit',x,z,orientation:0,footprint:'standard',material:'steel',power:newPowerState('waterproof-conduit')};w.structures.push(s);return s;
};
const exact=(w:World)=>{expect(validateWorld(w)).toEqual([]);const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1,true))).status).toBe('applied');};

it('retains the exact waterproof recipe, visible resident cable and authored icon',()=>{
 const w=medicalCamp(),s=wire(w);
 expect(constructionRecipe(s)).toEqual({ingredients:[{item:'steel',quantity:10}],work:3.5,coreWork:35});
 expect(validConstructionMaterial(s.kind,'steel',471)).toBe(false);expect(validConstructionMaterial(s.kind,'steel',472)).toBe(true);
 expect(structureMaxHp(s)).toBe(80);expect(structureFlammability(s)).toBe(.7);expect(structureBeauty(s)).toBe(-2);
 expect(isElectrical(s.kind)&&isPowerTransmitter(s.kind)).toBe(true);
 expect(sharesConstructionLayer(s.kind,'wall',472)).toBe(false);expect(sharesConstructionLayer(s.kind,'hidden-conduit',472)).toBe(true);
 expect(electricalParts(w).filter(p=>p.targetId===s.id)).not.toHaveLength(0);
 expect(constructionPreviewParts(w,[{kind:s.kind,x:s.x,z:s.z,material:'steel'}]).boxes).not.toHaveLength(0);
 expect(pictoSemanticId(s.kind)).toBe('waterproof-conduit');expect(pictogramDataUrl(s.kind)).not.toBe(pictogramDataUrl('power-conduit'));
 for(const id of ['waterproof-wire','waterproof-conduit'])expect(readFileSync(`public/assets/ui/elsewhere/pictograms-20261107/${id}.svg`,'utf8')).toBe(pictoSvg(id)+'\n');
 expect(ARCHITECT_ICON_URLS[s.kind]).toBe(pictogramDataUrl(s.kind));expect(toolDefinitions.some(t=>t.id===s.kind&&t.category==='power')).toBe(true);exact(w);
});

it.each(['mud','marsh','water-shallow','ocean-shallow','river-shallow'] as const)('builds only on its actual Core affordance: %s',terrain=>{
 const w=medicalCamp();w.tiles[10*w.width+10]={terrain};
 expect(terrainSupportsAffordance256(w.tiles[10*w.width+10]!,'WaterproofConduitable',w)).toBe(true);
 expect(canDesignate(w,{type:'designate',kind:'waterproof-conduit',x:10,z:10,material:'steel'}).ok).toBe(true);
});

it.each([{terrain:'grass'},{terrain:'soil'},{terrain:'soil-natural'},{terrain:'water'},{terrain:'water-deep'},{terrain:'river-chest-deep'},{terrain:'mud',bridge:true},{terrain:'soil-natural',floor:'wood-planks'}] as const)('refuses other or covered substrates without historical fallback: %j',tile=>{
 const w=medicalCamp();w.tiles[10*w.width+10]=structuredClone(tile) as Tile;
 expect(terrainSupportsAffordance256(w.tiles[10*w.width+10]!,'WaterproofConduitable',w)).toBe(false);
 expect(canDesignate(w,{type:'designate',kind:'waterproof-conduit',x:10,z:10,material:'steel'}).ok).toBe(false);
});

it('transmits the real power network but is not a PowerConduit short-circuit ticket',()=>{
 const w=medicalCamp(0);
 const g=fixturePower(w,'wood-generator',8,10),s=wire(w);
 // The selector's calendar projection is separate from the valid map/save fixture.
 const calendar={...w,gameProfile:crashlandedProfile()};adoptMiscIncidents(calendar);adoptShortCircuits(calendar);
 expect(new PowerTopologyCache().read(w).groups).toEqual([[g.id,s.id]]);expect(eligibleShortCircuit(calendar)).toBe(false);exact(w);
 const normal:Structure={id:w.nextId++,kind:'power-conduit',x:11,z:10,orientation:0,footprint:'standard',material:'steel',power:newPowerState('power-conduit')};w.structures.push(normal);
 expect(new PowerTopologyCache().read(w).groups).toEqual([[g.id,s.id,normal.id]]);expect(eligibleShortCircuit(calendar)).toBe(true);exact(w);
});

it('delivers ten real steel, builds on mud and deconstructs without granting a refund',()=>{
 const w=medicalCamp(),p=w.pawns[0]!,x=p.x+2,z=p.z;p.priorities.build=1;p.priorities.haul=1;w.tiles[z*w.width+x]={terrain:'mud'};
 addGroundMaterial(w,'steel',10,{x:p.x+1,z:p.z},'steel');refreshStock(w);
 expect(applyCommand(w,{type:'designate',kind:'waterproof-conduit',x,z,material:'steel'}).ok).toBe(true);
 for(let i=0;i<500&&!w.structures.some(s=>s.kind==='waterproof-conduit');i++)stepWorld(w);
 const s=w.structures.find(s=>s.kind==='waterproof-conduit');expect(s).toBeDefined();expect(w.piles.filter(q=>q.item==='steel').reduce((n,q)=>n+q.quantity,0)).toBe(0);exact(w);
 expect(applyCommand(w,{type:'designate',kind:'deconstruct',x,z}).ok).toBe(true);
 for(let i=0;i<500&&w.structures.includes(s!);i++)stepWorld(w);
 expect(w.structures).not.toContain(s);expect(w.piles.filter(q=>q.item==='steel').reduce((n,q)=>n+q.quantity,0)).toBe(0);exact(w);
});

it('rejects future built and planned cables in schema471 while its neutral migration changes only the number',()=>{
 const w=medicalCamp(),saved=serializeWorld(w),old=asOldSchema(saved,471);
 expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(old,471));
 wire(w);expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(serializeWorld(w)),471))).toThrow();
 const plan=medicalCamp();plan.tiles[10*plan.width+10]={terrain:'mud'};
 expect(applyCommand(plan,{type:'designate',kind:'waterproof-conduit',x:10,z:10,material:'steel'}).ok).toBe(true);
 expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(serializeWorld(plan)),471))).toThrow();
});

it('imports the original waterproof identity and damage on its actual shallow-water cell',()=>{
 const source=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=source.maps[0]!,x=1,z=1;
 expect(map.grids.compressedThings![z*map.width+x]).toBe(0);expect(map.things.some(t=>t.pos?.x===x&&t.pos?.z===z)).toBe(false);
 const hash=[...shortHashTable(Object.keys(TERRAIN_MAP))].find(([,name])=>name==='WaterShallow')![0];
 map.grids.terrainTop![z*map.width+x]=hash;
 map.things.push(readThing(parseXml(`<thing Class="Building"><def>WaterproofConduit</def><id>Waterproof101</id><map>0</map><pos>(${x},0,${z})</pos><health>53</health></thing>`)));
 const imported=convertRwsSave(source,{planet:false}),w=imported.world,s=w.structures.find(s=>s.id===imported.thingIds.get('Waterproof101'));
 expect(s).toMatchObject({kind:'waterproof-conduit',damage:27,material:'steel',orientation:0,x,z:map.height-1-z});expect(w.tiles[s!.z*w.width+s!.x]!.terrain).toBe('water-shallow');exact(w);
 // The same original Thing and coordinates must fail on an ordinary dry cell.
 map.grids.terrainTop![z*map.width+x]=[...shortHashTable(Object.keys(TERRAIN_MAP))].find(([,name])=>name==='Soil')![0];
 const dry=convertRwsSave(source,{planet:false});
 expect(dry.thingIds.has('Waterproof101')).toBe(false);expect(dry.world.structures.some(s=>s.kind==='waterproof-conduit')).toBe(false);
 expect([...dry.notes.tallies.get('buildings')!.values()]).toContainEqual({def:'WaterproofConduit',status:'dropped',to:'waterproof-conduit',note:'Le conduit étanche exige le support Core WaterproofConduitable du terrain non recouvert.',count:1});exact(dry.world);
});
