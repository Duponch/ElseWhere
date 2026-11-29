import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/index';
import type {Structure} from '../src/sim/types';
import {seatCells} from '../src/sim/dining';
import {PawnLayer} from '../src/render/PawnLayer';
import {MotionTimeline} from '../src/render/MotionTimeline';
import {ownActorPlaybackWorld435} from '../src/render/ActorPlayback435';
import {clearGroup} from '../src/render/primitives';

// Controlled renderer inputs from an Engine world; these cases prove placement,
// not simulation admission of the prepared meal/recreation/work tasks.
function scene(){
  const world=createWorld(29,24,24),pawn=world.pawns[0]!;
  world.pawns=[pawn];world.structures=[];world.tick=120;
  Object.assign(pawn,{x:10,z:10,path:[],jobId:null,state:'idle'});delete pawn.motion;
  const add=(kind:Structure['kind'],x:number,z:number,orientation:Structure['orientation']=0)=>{
    const s:Structure={id:world.nextId++,kind,x,z,orientation,footprint:'standard'};
    world.structures.push(s);return s;
  };
  const layer=new PawnLayer();
  const streams=()=>{
    const geometry=layer.feedbackSource!;
    return {to:geometry.getAttribute('aTo') as THREE.InstancedBufferAttribute,motion:geometry.getAttribute('aMotion') as THREE.InstancedBufferAttribute};
  };
  const publish=()=>{layer.update(world,1,true);return streams();};
  const meal=(seatId:number|null,tableId:number)=>{
    pawn.state='eating';pawn.need={kind:'eat',phase:'ingest',sourcePileId:null,carryPileId:null,quantity:1,progress:0,
      dining:{target:{x:pawn.x,z:pawn.z},seatId,tableId}};
  };
  return {world,pawn,add,layer,streams,publish,meal};
}
const directions=[[0,1],[1,0],[0,-1],[-1,0]] as const;
function expectForward(to:THREE.InstancedBufferAttribute,x:number,z:number,dx:number,dz:number){
  expect(to.getX(0)).toBeCloseTo(x+dx*.12,5);
  expect(to.getZ(0)).toBeCloseTo(z+dz*.12,5);
  expect(to.getY(0)).toBe(0);
  expect(Math.sin(to.getW(0))).toBeCloseTo(dx,5);
  expect(Math.cos(to.getW(0))).toBeCloseTo(dz,5);
}

test('every seat, both couch cells and every facing put the seated torso forward of its logical cell',()=>{
  const s=scene();
  try{
    for(const kind of ['stool','dining-chair','armchair','couch'] as const)for(const orientation of [0,1,2,3] as const){
      s.world.structures=[];const seat=s.add(kind,10,10,orientation),[dx,dz]=directions[orientation];
      for(const cell of seatCells(seat)){
        s.world.structures=[seat];s.pawn.x=cell.x;s.pawn.z=cell.z;
        const table=s.add('table',cell.x+dx,cell.z+dz,orientation);s.meal(seat.id,table.id);
        const before=JSON.stringify(s.world),{to,motion}=s.publish();
        expect(motion.getZ(0)).toBe(3);expectForward(to,cell.x,cell.z,dx,dz);
        expect(JSON.stringify(s.world)).toBe(before);
      }
    }
  }finally{clearGroup(s.layer.group);}
});

test('seated work follows the actual research or production target and retains the root through actor adoption',()=>{
  const s=scene();
  ownActorPlaybackWorld435(s.world,true);
  try{
    for(const mode of ['research','production'] as const)for(const orientation of [0,1,2,3] as const){
      s.world.structures=[];const [dx,dz]=directions[orientation];
      s.add('dining-chair',10,10,orientation);
      const bench=s.add(mode==='research'?'research-bench':'stonecutter',10+dx,10+dz,orientation);
      s.pawn.state='working';s.pawn.need=null;
      s.pawn.research=mode==='research'?{stationId:bench.id,spot:{x:10,z:10},worked:0}:undefined;
      s.pawn.cooking=mode==='production'?{stationId:bench.id,billId:1,spot:{x:10,z:10},actionCell:{x:bench.x,z:bench.z},phase:'work',ingredients:[],progress:0,productId:null,storageId:null}:null;
      const {to,motion}=s.publish();expect(motion.getZ(0)).toBe(3);
      // Multi-cell stations choose their genuine interaction-facing point.
      const yaw=to.getW(0),forwardX=Math.sin(yaw),forwardZ=Math.cos(yaw);
      expectForward(to,10,10,forwardX,forwardZ);
      expect(forwardX*dx+forwardZ*dz).toBeGreaterThan(.7);
      s.layer.adoptPhase297(s.world,[0]);
      const timeline=new MotionTimeline();timeline.tick=s.world.tick;
      s.layer.updateTravel(s.world,timeline,1/60,6);
      expectForward(to,10,10,forwardX,forwardZ);
      const version=to.version;s.layer.updateTravel(s.world,timeline,0,0);expect(to.version).toBe(version);
    }
  }finally{clearGroup(s.layer.group);}
});

test('standing meals, stunned people and travel to a reserved seat never acquire seated root clearance',()=>{
  const s=scene();
  try{
    const chair=s.add('armchair',10,10),table=s.add('table',10,11);
    s.meal(null,table.id);let row=s.publish();expect(row.motion.getZ(0)).toBe(2);expect(row.to.getZ(0)).toBe(10);
    s.meal(chair.id,table.id);s.pawn.stun={sinceCore:1200,untilCore:2000};
    row=s.publish();expect(row.motion.getZ(0)).toBe(9);expect(row.to.getZ(0)).toBe(10);
    delete s.pawn.stun;s.pawn.need=null;s.pawn.state='moving';
    s.pawn.recreation.task={activity:'social-relax',buildingId:table.id,seatId:chair.id,target:{x:10,z:10},phase:'travel',elapsed:0};
    row=s.publish();expect(row.motion.getZ(0)).toBe(0);expect(row.to.getZ(0)).toBe(10);
  }finally{clearGroup(s.layer.group);}
});

test('leisure seats use their confirmed target facing instead of stale travel heading or the chair rotation',()=>{
  const s=scene();
  try{
    const chair=s.add('armchair',10,10,2),table=s.add('chess-table',11,10);
    s.pawn.state='recreating';s.pawn.recreation.task={activity:'chess',buildingId:table.id,seatId:chair.id,target:{x:10,z:10},phase:'active',elapsed:1};
    const {to,motion}=s.publish();expect(motion.getZ(0)).toBe(3);expectForward(to,10,10,1,0);
  }finally{clearGroup(s.layer.group);}
});

test('a reader without a table faces out of the backrest in every orientation',()=>{
  const s=scene();
  try{
    for(const orientation of [0,1,2,3] as const){
      s.world.structures=[];const [dx,dz]=directions[orientation];
      const chair=s.add('armchair',10,10,orientation);
      s.pawn.state='recreating';s.pawn.recreation.task={activity:'read',stage:'read',bookId:1,buildingId:null,seatId:chair.id,target:{x:10,z:10},phase:'active',elapsed:1};
      const {to,motion}=s.publish();expect(motion.getZ(0)).toBe(3);expectForward(to,10,10,dx,dz);
    }
  }finally{clearGroup(s.layer.group);}
});

test('departure from a seat begins at its reached visual root and ends at the next confirmed cell',()=>{
  const s=scene();
  try{
    // The historical endpoint lane exposes the existing GPU interpolation
    // directly, independently of the current root spring.
    (s.world as {schemaVersion:number}).schemaVersion=296;
    const chair=s.add('dining-chair',10,10),table=s.add('table',10,11);
    s.meal(chair.id,table.id);s.publish();
    const timeline=new MotionTimeline();timeline.tick=120;s.layer.updateTravel(s.world,timeline);
    const edge={from:{x:10,z:10},to:{x:11,z:10},start:121,end:123};
    s.pawn.state='moving';s.pawn.need=null;s.pawn.x=11;s.pawn.motion=edge;s.world.tick=121;
    s.layer.update(s.world,1,false);timeline.tracks.set(s.pawn.id,[edge]);timeline.tick=121;
    s.layer.updateTravel(s.world,timeline);
    const {to,motion}=s.streams(),from=s.layer.feedbackSource!.getAttribute('aFrom') as THREE.InstancedBufferAttribute;
    expect(from.getX(0)).toBe(10);expect(from.getZ(0)).toBeCloseTo(10.12,5);
    expect(to.getX(0)).toBe(11);expect(to.getZ(0)).toBe(10);expect(motion.getZ(0)).toBe(0);
    expect(s.pawn.x).toBe(11);expect(s.pawn.z).toBe(10);
  }finally{clearGroup(s.layer.group);}
});
