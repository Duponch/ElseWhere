// PRIVATE isolated extension297 of the existing V486 proof contracts.
// Imports below deliberately target that final path. No test has been run here.
import {afterAll,afterEach,beforeAll,beforeEach,expect,test,vi} from 'vitest';
import * as plants from '../src/sim/plants';
import {createWorld,applyCommand} from '../src/sim/engine';
import {serializeCampaign,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {finalizeInitialWorldRegistry} from '../src/sim/world-map-context';
import {campaignPresentation} from '../src/sim/secondary-site-presentation';
import {campaignOnlySummary} from '../src/sim/world-map-presentation';
import {markTerrainCellChanged} from '../src/sim/terrain-mutation-journal';
import {markResourceArrayChanged,markResourceChanged} from '../src/sim/resource-mutation-journal';
import {TerrainJournalSnapshotEncoder} from '../src/bridge/terrain-journal-encoder';
import {WorkerNaturalAppearance} from '../src/bridge/worker-natural-appearance';
import type {SnapshotMessage} from '../src/bridge/snapshots';
import {SCHEMA_VERSION,type World} from '../src/sim/types';

type Packet=SnapshotMessage<true>;
interface OwnedEncoder extends TerrainJournalSnapshotEncoder {
 takeNatural(packet:Packet):ReturnType<WorkerNaturalAppearance['capture']>;
 clearNatural():void;
}
const lane=vi.hoisted(()=>({args:undefined as unknown[]|undefined,messages:[] as unknown[]}));
vi.mock(import('../src/bridge/simulation-runtime'),async importOriginal=>{
 const runtime=await importOriginal();
 return {...runtime,startSimulationWorker:(...args:Parameters<typeof runtime.startSimulationWorker>)=>{
  lane.args=args;runtime.startSimulationWorker(...args);
 }};
});
let Constructor:new()=>OwnedEncoder,readerCalls:()=>number;
beforeAll(async()=>{
 vi.useFakeTimers({toFake:['setInterval','clearInterval']});
 vi.stubGlobal('self',{postMessage:(message:unknown)=>lane.messages.push(message)});
 await import('../src/bridge/presentation.worker');
 expect(lane.args).toBeDefined();expect(typeof lane.args![3]).toBe('function');
 Constructor=(lane.args![2] as OwnedEncoder).constructor as new()=>OwnedEncoder;
},120000); // Cold entry transform is preparation, not a simulation deadline.
beforeEach(()=>{const spy=vi.spyOn(plants,'createPlantGrowthReader');readerCalls=()=>spy.mock.calls.length;lane.messages.length=0;});
afterEach(()=>{vi.restoreAllMocks();});
afterAll(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

function wire(value:unknown):unknown {
 if(ArrayBuffer.isView(value))return {type:value.constructor.name,bytes:Buffer.from(value.buffer,value.byteOffset,value.byteLength).toString('hex')};
 if(value instanceof ArrayBuffer)return {type:'ArrayBuffer',bytes:Buffer.from(value).toString('hex')};
 if(Array.isArray(value))return value.map(wire);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,wire(v)]));
 return typeof value==='number'&&Object.is(value,-0)?{number:'-0'}:value;
}
function fixture(){
 // Declared, unplayed numerical World. Generation, registry and validation are real.
 const root=createWorld(486087,32,32);expect(root.phaseCore297).toBe(0);const plant=root.resources.find(r=>r.kind==='berries')!;
 expect(plant).toBeDefined();plant.growth=.25;plant.growthTick=root.tick;
 finalizeInitialWorldRegistry(root);expect(validateWorld(root)).toEqual([]);serializeCampaign(root);
 const world=campaignPresentation(root),plantId=plant.id;expect(world.schemaVersion).toBe(SCHEMA_VERSION);
 return {root,world,plantId};
}
function harness(owned=new Constructor()){
 const data=fixture(),oracle=new TerrainJournalSnapshotEncoder(),natural=new WorkerNaturalAppearance();
 const read=(checkpoint=false,label="checkpoint")=>{
  const before=JSON.stringify(data.root),packet=oracle.encode(data.world,0,0,checkpoint),appearance=natural.capture(data.world,packet),calls=readerCalls();
  const actualPacket=owned.encode(data.world,0,0,checkpoint),actualAppearance=owned.takeNatural(actualPacket);
  expect(wire({packet:actualPacket,appearance:actualAppearance}),label).toEqual(wire({packet,appearance}));
  expect(JSON.stringify(data.root)).toBe(before);
  return {packet:actualPacket,appearance:actualAppearance,strictReads:readerCalls()-calls};
 };
 return {...data,owned,oracle,natural,read};
}

test('fixed entry genuinely reuses only a complete same-tick predecessor and preserves owned typed wire',()=>{
 const h=harness();expect(h.read().strictReads).toBe(1);const silent=h.read();
 expect(silent.packet.kind).toBe('delta');expect(silent.strictReads).toBe(0);expect(silent.appearance.upsert).toEqual([]);
 const crops=silent.appearance.crops,columns=[crops.ids,crops.ordinals,crops.growth,crops.flags,crops.removed];
 expect(crops.format).toBe('columns-v1');expect(columns.map(column=>column.constructor)).toEqual([Float64Array,Uint32Array,Float64Array,Uint8Array,Float64Array]);
 for(const column of columns){expect(column.length).toBe(0);expect(column.byteOffset).toBe(0);expect(column.byteLength).toBe(0);expect(column.buffer.byteLength).toBe(0);}
 expect(new Set(columns.map(column=>column.buffer)).size).toBe(5);
 const again=h.read();expect(again.strictReads).toBe(0);const next=again.appearance.crops;
 expect(new Set([...columns.map(column=>column.buffer),next.ids.buffer,next.ordinals.buffer,next.growth.buffer,next.flags.buffer,next.removed.buffer]).size).toBe(10);
 expect(h.read(true).strictReads).toBe(1);expect(h.read().strictReads).toBe(0);
 // NUM civil-clock change only; this is not a played simulation step.
 const priorTick=h.world.tick;h.root.tick++;h.root.phaseCore297=0;expect(campaignPresentation(h.root)).toBe(h.world);expect(h.world.tick).toBe(priorTick+1);
 expect(h.read().strictReads).toBe(1);expect(h.read().strictReads).toBe(0);
});

test('resource edits, order, recorded tile writes and copied roof context invalidate the proof',()=>{
 const h=harness();h.read();h.read();const plant=h.world.resources.find(r=>r.id===h.plantId)!;
 const writePlant=(mutate:()=>void)=>{mutate();markResourceChanged(h.world,plant);};
 const mutations:ReadonlyArray<readonly [string,()=>void,number]>=[
  ['growth',()=>writePlant(()=>{plant.growth=.5;}),0],['negative-zero',()=>writePlant(()=>{plant.growth=-0;}),0],
  // The journal records the signed-zero write; the next unchanged read can reuse it.
  ['positive-zero',()=>writePlant(()=>{plant.growth=0;}),0],
  ['blight',()=>writePlant(()=>{plant.blight={since:0,severity:.1,lastHarmTick:0,nextCheck:500,rng:123};}),0],
  ['order',()=>{const before=h.world.resources;[h.world.resources[0],h.world.resources[1]]=[h.world.resources[1]!,h.world.resources[0]!];markResourceArrayChanged(h.world,before);},0],
  ['tile',()=>{h.world.tiles[0]!.floor='wood-planks';markTerrainCellChanged(h.world.tiles,0);},0],
  ['roof',()=>{h.world.roofing??={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[],thick:[]}};h.world.roofing.constructed.push(1);},0]];
 for(const [name,mutate,nextReads] of mutations){
  mutate();expect(h.read(false,name).strictReads,name).toBe(1);expect(h.read(false,name+' repeat').strictReads,name+' repeat').toBe(nextReads);
 }
 // Unknown descriptor shapes are allowed no proof; the real strict reader still runs.
 const zones=h.world.growingZones;Object.defineProperty(h.world,'growingZones',{enumerable:true,configurable:true,get:()=>zones});
 expect(h.read().strictReads).toBe(1);expect(h.read().strictReads).toBe(1);
});

test('copied, stale or replayed packets cannot consume another sidecar, and retry checkpoints',()=>{
 for(const mode of ['copy','stale','replay'] as const){const {world}=fixture(),e=new Constructor(),first=e.encode(world,0,0);e.takeNatural(first);
  const current=e.encode(world,0,0);if(mode==='replay')e.takeNatural(current);
  expect(()=>e.takeNatural(mode==='copy'?{...current}:mode==='stale'?first:current)).toThrow('Natural sidecar');
  const retry=e.encode(world,0,0);expect(retry.kind).toBe('checkpoint');expect(e.takeNatural(retry).checkpoint).toBe(true);
 }
});

test('real mapless callback clears the owned predecessor and return to a local map is a complete checkpoint',()=>{
 const e=lane.args![2] as OwnedEncoder,h=harness(e);h.read();expect(h.read().strictReads).toBe(0);
 const expected=h.oracle.campaignHeader(),header=e.campaignHeader();expect(header).toEqual(expected);h.natural.clear();
 const transport=e.encodeCampaignSummary(campaignOnlySummary(h.root),false),message={type:'campaign-only',...header,stepMs:0,speed:0,summary:transport.state,...transport.geography?{geography:transport.geography}:{}};
 (lane.args![1] as (message:unknown)=>void)(message);
 expect(lane.messages.at(-1)).toEqual({type:'resident-publication',version:2,publication:message,natural:null});
 const returned=h.read();expect(returned.packet.kind).toBe('checkpoint');expect(returned.appearance.checkpoint).toBe(true);expect(returned.strictReads).toBe(1);
});

test('late Natural failure after packet preparation forces a complete retry and never mutates the numerical World',()=>{
 const h=harness();h.read();h.read();const plant=h.world.resources.find(r=>r.id===h.plantId)!;plant.growth=.75;markResourceChanged(h.world,plant);
 const before=JSON.stringify(h.root),sentinel=Error('NUM late Natural reader failure');
 vi.mocked(plants.createPlantGrowthReader).mockImplementationOnce(()=>{throw sentinel;});
 expect(()=>h.owned.encode(h.world,0,0)).toThrow(sentinel);
 const retry=h.owned.encode(h.world,0,0),appearance=h.owned.takeNatural(retry);
 expect(retry.kind).toBe('checkpoint');expect(appearance.checkpoint).toBe(true);expect(Object.hasOwn(appearance,'baseRevision')).toBe(false);
 expect(JSON.stringify(h.root)).toBe(before);
});

test('public Natural capture stays strict despite copied flags or a fake third proof argument',()=>{
 const {world}=fixture(),e=new TerrainJournalSnapshotEncoder(),n=new WorkerNaturalAppearance();n.capture(world,e.encode(world,0,0));
 const packet=e.encode(world,0,0);Object.defineProperty(world,'resources',{get(){throw Error('NUM public strict resources');}});
 const attempted=n.capture as unknown as (world:World,packet:unknown,proof:unknown)=>unknown;
 expect(()=>attempted.call(n,world,{...packet,reuse:true,inputsUnchanged:true},{allow:true})).toThrow('NUM public strict resources');
});


test('schema297 phases0/1/9 share an exact same-civil Nature proof while the physical clock stays explicit',()=>{
 const h=harness();expect(h.read().strictReads).toBe(1);expect(h.read().strictReads).toBe(0);
 // Metadata-only numerical clock fixture, never a claim of played Core or Native receipt.
 h.root.corePathBudget297={tick:h.root.tick,remaining:8,pairs:32768};
 for(const phase of [1,9]){h.root.phaseCore297=phase;expect(campaignPresentation(h.root)).toBe(h.world);expect(h.read().strictReads).toBe(0);}
 h.root.rng^=0x1020304;expect(h.read().strictReads).toBe(0);
 h.root.corePathBudget297.remaining=7;h.root.corePathBudget297.pairs=32000;expect(h.read().strictReads).toBe(0);
});
test('real same-civil draft command does not force a forest pass, but a real load identity does',()=>{
 const h=harness();h.read();h.read();const before=h.world.tick;
 expect(applyCommand(h.root,{type:'draft',pawnIds:[h.root.pawns[0]!.id],enabled:true}).ok).toBe(true);
 expect(h.world.tick).toBe(before);expect(h.read().strictReads).toBe(0);
 const loaded=deserializeWorld(serializeCampaign(h.root)),view=campaignPresentation(loaded);
 const expected=h.oracle.encode(view,0,0),appearance=h.natural.capture(view,expected),calls=readerCalls(),packet=h.owned.encode(view,0,0),actual=h.owned.takeNatural(packet);
 expect(packet.kind).toBe('checkpoint');expect(readerCalls()-calls).toBe(1);expect(wire({packet,appearance:actual})).toEqual(wire({packet:expected,appearance}));
});
test('an unknown phase descriptor receives no reuse proof',()=>{
 const h=harness();h.read();h.read();Object.defineProperty(h.world,'phaseCore297',{enumerable:true,configurable:true,get:()=>1});
 expect(h.read().strictReads).toBe(1);expect(h.read().strictReads).toBe(1);
});
