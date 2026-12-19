import { expect, test } from 'vitest';
import { createWorld, stepWorld, validateWorld, serializeWorld, deserializeWorld, applyCommand, refreshStock } from '../src/sim/index';
import { FURNITURE_TRAVEL,furnitureDelay, canStandAt, captureStandability } from '../src/sim/furniture-travel';
import { startTravel } from '../src/sim/movement';
import { blockedCells, reachableCells, routeToJob } from '../src/sim/pathfinding';
import { candidateAccess } from '../src/sim/candidate-access';
import { furnitureSurfaces, travelHeight } from '../src/render/furniture-motion';
import { pileSurfaces } from '../src/render/pile-surfaces';
import { WORLD_SCALE } from '../src/world/scale';
import { furnitureTrafficFixture } from './scenarios/furniture-traffic';
import { footprintCells,footprintContains,STRUCTURE_DEFINITIONS } from '../src/sim/definitions';
import { isAncientDecor628,ancientDecorCells628 } from '../src/sim/ancient-decor-data-628';
import { OCCUPANCY,groundOccupancyAllows,storageOccupancyAllows } from '../src/sim/occupancy';
import type { MaterialPile,Orientation,StructureKind } from '../src/sim/types';
import { setDeclaredSubsystemTick297 } from './scenarios/initial-core-clock-v492.ts';
import { numberOnlyWorld,readHistoricalSave } from './scenarios/old-schema';

test('machining table pile surfaces cover each rotated footprint while walking stays grounded',()=>{
  const w=createWorld(42,16,16);w.structures=[];
  for(const orientation of [0,1,2,3] as const){
    const station={id:1,kind:'machining-table' as const,x:8,z:8,orientation,footprint:'standard' as const};
    w.structures=[station];
    const cells=footprintCells(station),movement=furnitureSurfaces(w),piles=pileSurfaces(w);
    expect(cells).toHaveLength(3);expect(movement.size).toBe(0);expect(piles.size).toBe(3);
    for(const cell of cells){
      const key=cell.z*w.width+cell.x;
      expect(movement.get(key)??0).toBe(0);
      expect(piles.get(key)).toEqual({x:0,y:WORLD_SCALE.stonecutterHeight,z:0,scale:.65});
    }
  }
});

test('point queries keep complete rotated and historical footprints, job targets and conduit coexistence',()=>{
  // Explicit occupied offsets are independent of both production footprint
  // functions. Distant points exercise the broad rejection; near points retain
  // the complete shape rather than merely its enclosing rectangle.
  const line=[[[0,0],[1,0],[-1,0]],[[0,0],[0,1],[0,-1]],[[0,0],[1,0],[-1,0]],[[0,0],[0,1],[0,-1]]];
  const pair=[[[0,0],[0,1]],[[0,0],[1,0]],[[0,0],[0,-1]],[[0,0],[-1,0]]];
  const bench=[[[0,0],[-1,0],[1,0],[0,1],[-1,1],[1,1]],[[0,0],[0,-1],[0,1],[1,0],[1,-1],[1,1]],[[0,0],[-1,0],[1,0],[0,-1],[-1,-1],[1,-1]],[[0,0],[0,-1],[0,1],[-1,0],[-1,-1],[-1,1]]];
  const rectangle=(x:number,z:number,width:number,depth:number)=>Array.from({length:width*depth},(_,i)=>[x+i%width,z+Math.floor(i/width)]);
  type Extent=readonly [number,number,number,number];
  const shipBeam:readonly Extent[]=[[0,-2,2,6],[-2,-1,6,2],[-1,-3,2,6],[-3,0,6,2]];
  const shipEngine:readonly Extent[]=[[-1,-1,3,4],[-1,-1,4,3],[-1,-2,3,4],[-2,-1,4,3]];
  const squares:Partial<Record<StructureKind,number>>={
    'crater-small':2,'crater-medium':3,'crater-large':5,'ship-chunk':2,'stele-large':2,'ship-computer':2,'ship-sensors':2,
    'wood-generator':2,'chemfuel-generator':2,mortar:2,'autocannon-turret':2,'uranium-slug-turret':2,'rocket-swarm-turret':2,
    'poker-table':2,'grand-sculpture':2,'geothermal-generator':6,'solar-generator':4,'infinite-chemreactor':2,
  };
  const flickable=new Set<StructureKind>(['vent','machining-table','hi-tech-research-bench','multi-analyzer','fabrication-bench','power-switch','wood-generator','standing-lamp','cooler','heater','electric-stove','psychic-emanator','infinite-chemreactor']);
  const w=createWorld(42,16,16);w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.piles=[];w.jobs=[];
  const points=Array.from({length:121},(_,i)=>({x:4+i%11,z:4+Math.floor(i/11)}));points.push({x:-20,z:8},{x:8,z:-20},{x:100,z:8},{x:8,z:100});
  for(const kind of Object.keys(STRUCTURE_DEFINITIONS) as StructureKind[])for(const orientation of [0,1,2,3] as const)for(const footprint of ['standard','legacy-single'] as const){
    if(['column','urn','stele-large','stele-grand'].includes(kind)&&orientation!==0){
      expect(()=>footprintCells({id:1,kind,x:8,z:8,orientation,footprint} as Parameters<typeof footprintCells>[0])).toThrow('Invalid ancient orientation');continue;
    }
    const crater=kind.startsWith('crater-');if(crater&&(orientation!==0||footprint!=='standard'))continue;
    const direction=[[0,1],[1,0],[0,-1],[-1,0]][orientation]!,side=[[1,0],[0,-1],[-1,0],[0,1]][orientation]!;
    const turned=(along:readonly number[],across:readonly number[])=>along.flatMap(a=>across.map(b=>[direction[0]!*a+side[0]!*b,direction[1]!*a+side[1]!*b]));
    const square=squares[kind];
    const offsets=isAncientDecor628(kind)?ancientDecorCells628({kind,x:0,z:0,orientation}).map(c=>[c.x,c.z])
      :square?rectangle(0,0,square,square)
      :['defoliator-ship-part','psychic-droner-ship-part'].includes(kind)?rectangle(-2,-1,6,3)
      :['ancient-cryptosleep-casket','cryptosleep-casket','ship-cryptosleep-casket','sarcophagus','pod-launcher'].includes(kind)?pair[orientation]!
      :['ground-scanner','long-range-scanner','stele-grand','table-large'].includes(kind)?rectangle(-1,-1,3,3)
      :kind==='ship-reactor'?rectangle(orientation===0?-2:-3,orientation===3?-2:-3,orientation%2?7:6,orientation%2?6:7)
      :kind==='ship-beam'?rectangle(...shipBeam[orientation]!)
      :kind==='ship-engine'?rectangle(...shipEngine[orientation]!)
      :kind==='billiards-table'?turned([0,1,2],[0,1])
      :kind==='watermill-generator'?turned([-2,-1,0,1,2,3],[-2,-1,0,1,2])
      :kind==='megascreen-television'?turned([0],[0,1,2])
      :kind==='hydroponics-basin'?[0,1,2,3].map(a=>[direction[0]!*a,direction[1]!*a])
      :kind==='wind-turbine'?[0,1].flatMap(a=>[-3,-2,-1,0,1,2,3].map(b=>[direction[0]!*a+side[0]!*b,direction[1]!*a+side[1]!*b]))
      :['electric-crematorium','research-bench','comms-console','biofuel-refinery'].includes(kind)?bench[orientation]!
      :kind==='nutrient-paste-dispenser'?[-1,0,1,2].flatMap(a=>[-1,0,1].map(b=>[direction[0]!*a+side[0]!*b,direction[1]!*a+side[1]!*b]))
      :['hi-tech-research-bench','fabrication-bench'].includes(kind)?[0,1].flatMap(a=>[-2,-1,0,1,2].map(b=>[direction[0]!*a+side[0]!*b,direction[1]!*a+side[1]!*b]))
      :['electric-smelter','drug-lab','machining-table','art-bench','stonecutter','tailor-bench','electric-tailor-bench','fueled-stove','electric-stove','butcher-table','fueled-smithy','electric-smithy','brewery'].includes(kind)?line[orientation]!
      :['table-square','multi-analyzer','double-bed','double-bedroll','double-sleeping-spot','royal-bed'].includes(kind)?turned([0,1],[0,1])
      :kind==='table-long'?[0,1,2,3].flatMap(a=>[0,1].map(b=>[direction[0]!*a+side[0]!*b,direction[1]!*a+side[1]!*b]))
      :['shelf','bookcase','marriage-spot','couch','tool-cabinet','ornate-door','flatscreen-television'].includes(kind)?[[0,0],side]
      :kind==='dresser'||kind==='ancient-hermetic-crate'?pair[orientation]!
      :footprint!=='legacy-single'&&['bedroll','sleeping-spot','bed','hospital-bed','table','battery','vanometric-power-cell','grave'].includes(kind)?pair[orientation]!:[[0,0]];
    const cells=offsets.map(([x,z])=>({x:8+x!,z:8+z!})),keys=new Set(cells.map(c=>`${c.x},${c.z}`)),expected=points.map(c=>keys.has(`${c.x},${c.z}`));
    const shape={x:8,z:8,orientation,footprint},structure={...shape,id:1,kind};
    const targets:Parameters<typeof footprintContains>[0][]=[structure];
    if(!crater)targets.push({...shape,kind:'install',furniture:{kind}},{...shape,kind:'deconstruct',deconstruction:{kind}});
    if(flickable.has(kind))targets.push({...shape,kind:'flick',flick:{kind}});
    for(const target of targets){
      expect(footprintCells(target).map(c=>`${c.x},${c.z}`).sort(),`${kind}/${orientation}/${footprint}/${target.kind}`).toEqual([...keys].sort());
      expect(points.map(c=>footprintContains(target,c))).toEqual(expected);
    }
    const wire={id:2,kind:'power-conduit' as const,x:8,z:8,orientation:0 as const,footprint:'standard' as const};
    for(const structures of [[structure,wire],[wire,structure]]){
      w.structures=structures;
      expect(cells.map(c=>canStandAt(w,c)),`stand ${kind}`).toEqual(cells.map(()=>FURNITURE_TRAVEL[kind].stand));
      expect(cells.map(c=>groundOccupancyAllows(w,c)),`ground ${kind}`).toEqual(cells.map(()=>OCCUPANCY[kind].items));
      expect(cells.map(c=>storageOccupancyAllows(w,c)),`storage ${kind}`).toEqual(cells.map(()=>OCCUPANCY[kind].store));
      expect(canStandAt(w,{x:3,z:3})).toBe(true);expect(groundOccupancyAllows(w,{x:3,z:3})).toBe(true);expect(storageOccupancyAllows(w,{x:3,z:3})).toBe(true);
    }
  }
  w.structures=[{id:1,kind:'power-conduit',x:8,z:8,orientation:0,footprint:'standard'}];
  w.jobs=[{id:2,kind:'wall',x:8,z:8,orientation:0,footprint:'standard',construction:'frame',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}}];
  expect(canStandAt(w,{x:8,z:8})).toBe(false);expect(storageOccupancyAllows(w,{x:8,z:8})).toBe(false);
  w.jobs[0]!.kind='power-conduit';expect(canStandAt(w,{x:8,z:8})).toBe(true);expect(storageOccupancyAllows(w,{x:8,z:8})).toBe(true);
  w.jobs=[];w.structures=[{id:1,kind:'bed',x:8,z:8,orientation:0,footprint:'standard',quality:'normal'}];
  w.schemaVersion=21 as typeof w.schemaVersion;expect(canStandAt(w,{x:8,z:9})).toBe(true);expect(groundOccupancyAllows(w,{x:8,z:9})).toBe(false);
  w.schemaVersion=20 as typeof w.schemaVersion;expect(groundOccupancyAllows(w,{x:8,z:9})).toBe(true);
  expect(canStandAt(w,{x:8.5,z:8})).toBe(false);expect(groundOccupancyAllows(w,{x:8,z:8.5})).toBe(false);
});

test('furniture routes agree with an independent directed-cost oracle, repeat across different furniture, and retain exact timed edges',()=>{
  for(let orientation=0;orientation<4;orientation++) {
    const w=createWorld(orientation,16,16);w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.structures=[];w.jobs=[];w.resources=[];w.piles=[];
    const added=new Map<number,number>(),repeat=new Set<number>();
    const cells=[{kind:'stonecutter' as const,x:3,z:10,cost:1667},{kind:'table' as const,x:6,z:6,cost:1400},{kind:'bed' as const,x:10,z:10,cost:1400},{kind:'stool' as const,x:4,z:6,cost:1000},{kind:'campfire' as const,x:7,z:5,cost:1400},{kind:'horseshoes' as const,x:12,z:8,cost:467}];
    for(const s of cells) {
      w.structures.push({id:w.nextId++,kind:s.kind,x:s.x,z:s.z,orientation:orientation as Orientation,footprint:'standard',...(['table','bed','stool'] as const).includes(s.kind as 'table'|'bed'|'stool')?{quality:'normal' as const}:{},...(s.kind==='stonecutter'?{material:'wood' as const}:{})});
      const occupied=[s.z*16+s.x];
      if(s.kind==='stonecutter'){const delta=[1,-16,-1,16][orientation]!;occupied.push(occupied[0]!+delta,occupied[0]!-delta);}
      if(s.kind==='table'||s.kind==='bed')occupied.push(occupied[0]!+[16,1,-16,-1][orientation]!);
      for(const c of occupied){added.set(c,s.cost);if(s.kind!=='horseshoes')repeat.add(c);}
    }
    w.jobs.push({id:w.nextId++,kind:'wall',x:10,z:3,orientation:0,footprint:'standard',construction:'frame',status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}});added.set(58,467);
    for(const i of [70,86,118,151,182])w.tiles[i]={terrain:'rock'};
    const blocked=blockedCells(w),origin=34,oracle=Array(256).fill(Infinity),done=new Set<number>();oracle[origin]=0;
    for(;;){let a=-1;for(let i=0;i<256;i++)if(!done.has(i)&&oracle[i]<Infinity&&(a<0||oracle[i]<oracle[a]))a=i;if(a<0)break;done.add(a);
      for(let b=0;b<256;b++){const dx=b%16-a%16,dz=Math.floor(b/16)-Math.floor(a/16);if(Math.max(Math.abs(dx),Math.abs(dz))!==1||blocked[b]||dx&&dz&&(blocked[a+dx]||blocked[a+dz*16]))continue;
        const furniture=repeat.has(a)&&repeat.has(b)?0:added.get(b)??0;
        const grass=Math.round(2/30*1000);
        oracle[b]=Math.min(oracle[b],oracle[a]+(dx&&dz?1414:1000)+Math.max(grass,furniture));
      }
    }
    const reach=reachableCells(w,{x:2,z:2},blocked,new Set());expect(Array.from(reach.costs)).toEqual(oracle);
    const access=candidateAccess(w,{x:2,z:2},blocked,new Set());
    for(const target of [102,170,58]){expect(access.has(target)).toBe(Number.isFinite(oracle[target]));expect(access.resolve(new Set([target])).costs[target]).toBe(oracle[target]);}
    expect(canStandAt(w,{x:6,z:6})).toBe(false);expect(canStandAt(w,{x:10,z:3})).toBe(false);expect(canStandAt(w,{x:4,z:6})).toBe(true);
    const path=routeToJob(w,{x:6,z:6},reach,true);expect(path).not.toBeNull();expect(canStandAt(w,path!.at(-1)!)).toBe(true);
    const standable=captureStandability(w);
    for(let z=-1;z<=16;z++)for(let x=-1;x<=16;x++)expect(standable({x,z}),`standing index ${orientation}:${x},${z}`).toBe(canStandAt(w,{x,z}));
    expect(standable({x:6.5,z:6})).toBe(false);
    const p=w.pawns[0]!;p.x=6;p.z=orientation===2?7:5;setDeclaredSubsystemTick297(w,20);p.motion=null;p.moveCooldown=0;
    startTravel(w,p,{x:6,z:6});expect(p.motion!.end-p.motion!.start).toBeCloseTo(6/(4.6*.8)+4.2,9);
    const captured=structuredClone(p.motion);w.structures=w.structures.filter(s=>s.kind!=='table');expect(p.motion).toEqual(captured);
  }
  const w=furnitureTrafficFixture();expect(furnitureDelay(w,{x:6,z:8},{x:7,z:8})).toBe(4.2);expect(furnitureDelay(w,{x:7,z:8},{x:8,z:8})).toBe(.2);
  w.structures.push({id:w.nextId++,kind:'stool',x:6,z:8,orientation:0,footprint:'standard',quality:'normal'});expect(furnitureDelay(w,{x:6,z:8},{x:7,z:8})).toBe(.2);
  expect(furnitureDelay(w,{x:5,z:7},{x:6,z:8})).toBe(3);
  const heights=furnitureSurfaces(w);expect(heights.size).toBe(0);expect(travelHeight(0,0,1/3)).toBe(0);expect(travelHeight(0,0,2/3)).toBe(0);
});

test('opposite loaded trips cross furniture, cancel in transit without teleport or loss, and migrate old edges strictly',()=>{
  const w=furnitureTrafficFixture(),copy=deserializeWorld(serializeWorld(w));const onTable=new Set<number>();let interrupted=false;
  for(let t=0;t<500;t++) {
    stepWorld(w);stepWorld(copy);expect(copy).toEqual(w);expect(validateWorld(w)).toEqual([]);
    for(const p of w.pawns)if(p.motion&&[7,8].includes(p.x)&&p.z===8)onTable.add(p.id);
    const p=w.pawns.find(p=>p.haul?.phase==='deliver'&&p.motion&&[7,8].includes(p.x)&&p.motion.end>w.tick);
    if(p&&!interrupted) {
      const fork=deserializeWorld(serializeWorld(w)),fp=fork.pawns.find(q=>q.id===p.id)!,motion=structuredClone(fp.motion),held=fork.piles.find(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id)!;
      expect(applyCommand(fork,{type:'clear-orders',pawnId:fp.id}).ok).toBe(true);expect(fp.motion).toEqual(motion);expect(fork.piles.find(q=>q.id===held.id)).toBeDefined();
      for(let i=0;i<300&&!canStandAt(fork,fp);i++){stepWorld(fork);expect(validateWorld(fork)).toEqual([]);}
      expect(canStandAt(fork,fp)).toBe(true);expect(fork.stock).toEqual({wood:10,food:10});interrupted=true;
    }
    if(w.pawns.every(p=>!p.haul)&&w.tick>100)break;
  }
  expect(onTable.size).toBe(2);expect(interrupted).toBe(true);expect(w.piles.find(p=>p.item==='wood')?.owner).toEqual({type:'ground',x:2,z:8});expect(w.piles.find(p=>p.item==='rice')?.owner).toEqual({type:'ground',x:13,z:8});
  const original=readHistoricalSave(new URL('./fixtures/legacy-furniture-schema21.json.gz',import.meta.url));
  const raw=JSON.parse(original);expect(raw.schemaVersion).toBe(21);
  expect(deserializeWorld(original)).toEqual(numberOnlyWorld(raw));
  const invalid=structuredClone(raw);invalid.pawns[0].x=7;invalid.pawns[0].z=8;invalid.pawns[0].path=[];
  expect(()=>deserializeWorld(JSON.stringify(invalid))).toThrow(/version 21/);
  const futurePolicy=structuredClone(raw);futurePolicy.foodPolicies[0].allowed.push('red-fox-meat');
  expect(()=>deserializeWorld(JSON.stringify(futurePolicy))).toThrow(/Invalid food policy/);
  const futureOwner=structuredClone(raw);futureOwner.structures[0].factionId=null;
  expect(()=>deserializeWorld(JSON.stringify(futureOwner))).toThrow(/version 21/);
  const futurePacked=structuredClone(raw);futurePacked.packed=[];
  expect(()=>deserializeWorld(JSON.stringify(futurePacked))).toThrow(/version 21/);
  const timed=furnitureTrafficFixture(),p=timed.pawns[0]!;p.x=6;p.z=8;p.path=[];p.motion=null;setDeclaredSubsystemTick297(timed,20);startTravel(timed,p,{x:7,z:8});
  expect(deserializeWorld(serializeWorld(timed))).toEqual(timed);
  const bad=JSON.parse(serializeWorld(timed));bad.pawns[0].motion.terrainDelay=1.7;expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow(/duration/);
  // Old services on a bed were legal in V21. Migration cancels only those
  // destinations, keeps a held portion and never rewrites an engaged edge.
  for(const service of ['meal','ground-sleep','edge'] as const) {
    const old=structuredClone(raw);old.structures=[];
    const actor=old.pawns[0]!;Object.assign(actor,{x:8,z:8,hunger:100,rest:60,schedule:Array(24).fill('anything')});
    old.structures.push({id:old.nextId++,kind:'bed',x:8,z:8,orientation:0,footprint:'standard'});
    if(service==='meal') {
      const portion=old.piles.find((p:MaterialPile)=>p.kind==='food')!;portion.owner={type:'pawn',pawnId:actor.id};portion.quantity=1;
      actor.need={kind:'eat',phase:'ingest',sourcePileId:portion.id,carryPileId:portion.id,quantity:1,progress:12,dining:{target:{x:8,z:8},seatId:null,tableId:null}};actor.state='eating';
    }else if(service==='ground-sleep'){actor.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:8,z:8}};actor.state='sleeping';}
    else{actor.motion={from:{x:7,z:8},to:{x:8,z:8},start:0,end:3};actor.moveCooldown=3;}
    refreshStock(old);
    const loaded=deserializeWorld(JSON.stringify(old));expect(loaded.tick).toBe(old.tick);expect(loaded.rng).toBe(old.rng);expect(loaded.piles).toEqual(old.piles);expect(loaded.pawns[0]!.motion).toEqual(actor.motion);
    if(service==='meal')expect(loaded.pawns[0]!.need).toMatchObject({kind:'eat',phase:'choose-spot',progress:0,dining:null});
    if(service==='ground-sleep')expect(loaded.pawns[0]!.need).toBeNull();
    const resumed=deserializeWorld(serializeWorld(loaded));for(let t=0;t<35;t++){stepWorld(loaded);stepWorld(resumed);expect(validateWorld(loaded)).toEqual([]);expect(resumed).toEqual(loaded);}
    expect(canStandAt(loaded,loaded.pawns[0]!)).toBe(true);
  }
  const fake=JSON.parse(serializeWorld(furnitureTrafficFixture()));fake.pawns[0].transitExit=true;expect(()=>deserializeWorld(JSON.stringify(fake))).toThrow(/exit lacks/);

});
