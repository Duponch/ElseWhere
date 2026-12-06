/** View test of the batches whose instances are placed by their own vertex
 * program (one batch per animal species, per mechanoid kind). The helper, the
 * shared reader of the actor edge streams, and the actual species rigs. No GPU:
 * Three r186 calls `intersectsFrustum` with the frustum of each pass. */
import {expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {actorEdgeBounds,bindRadius,cullByInstanceBounds,instanceViewCullingMetrics,type InstanceViewReader} from '../src/render/instance-view-culling';
import {createWorld} from '../src/sim/engine.ts';
import {enableWildlife} from '../src/sim/wildlife.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import type {AnimalSpeciesId} from '../src/sim/animal-species.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {WildlifeLayer} from '../src/render/WildlifeLayer';
import {MotionTimeline} from '../src/render/MotionTimeline';

const frustumOf=(camera:THREE.Camera):THREE.Frustum=>{camera.updateMatrixWorld(true);return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);};
/** The game's kind of view: an orthographic camera looking down at an angle on a ground point. */
const viewOn=(x:number,z:number,half=8):THREE.Frustum=>{const c=new THREE.OrthographicCamera(-half,half,half,-half,.1,400);c.position.set(x+60,90,z+60);c.lookAt(x,0,z);c.updateProjectionMatrix();return frustumOf(c);};
const fixed=(spheres:readonly (readonly [number,number,number,number])[]):InstanceViewReader=>({count:()=>spheres.length,bounds:(i,target)=>{const s=spheres[i]!;if(s[3]<0)return false;target.center.set(s[0],s[1],s[2]);target.radius=s[3];return true;}});

test('a batch is submitted to a pass when one of its instances may touch that pass, and to no other',()=>{
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial()),before=instanceViewCullingMetrics();
  let spheres:(readonly [number,number,number,number])[]=[[100,0,100,1],[0,0,0,1],[-90,0,40,1]];
  cullByInstanceBounds(mesh,{count:()=>spheres.length,bounds:(i,target)=>fixed(spheres).bounds(i,target)});
  expect(mesh.frustumCulled).toBe(true);
  // The view on the origin sees the second instance; a view elsewhere sees none of them.
  expect(mesh.intersectsFrustum(viewOn(0,0))).toBe(true);
  expect(mesh.intersectsFrustum(viewOn(100,100))).toBe(true);
  expect(mesh.intersectsFrustum(viewOn(40,-70))).toBe(false);
  // An instance that draws nothing does not keep the batch, and an empty batch is never submitted.
  spheres=[[0,0,0,-1]];expect(mesh.intersectsFrustum(viewOn(0,0))).toBe(false);
  spheres=[];expect(mesh.intersectsFrustum(viewOn(0,0))).toBe(false);
  // A sphere that only crosses the edge of the view keeps the batch.
  spheres=[[0,0,0,1]];
  const edge=new THREE.OrthographicCamera(-8,8,8,-8,.1,400);edge.position.set(8.9,50,.001);edge.lookAt(8.9,0,0);edge.updateProjectionMatrix();
  expect(frustumOf(edge).containsPoint(new THREE.Vector3(0,0,0))).toBe(false);
  expect(mesh.intersectsFrustum(frustumOf(edge))).toBe(true);
  const after=instanceViewCullingMetrics();
  expect(after.tests-before.tests).toBe(6);expect(after.kept-before.kept).toBe(3);expect(after.culled-before.culled).toBe(3);
});

const streams=(rows:readonly {from:readonly number[];to:readonly number[];scale?:number;handoff?:readonly [number,number];anchors?:readonly [readonly number[],readonly number[]]}[],capacity=rows.length):THREE.InstancedBufferGeometry=>{
  const g=new THREE.InstancedBufferGeometry(),vec=(size:number)=>new THREE.InstancedBufferAttribute(new Float32Array(capacity*size),size);
  const from=vec(4),to=vec(4),scale=vec(1),handoff=vec(2),a=vec(4),b=vec(4);
  rows.forEach((row,i)=>{from.setXYZW(i,row.from[0]!,row.from[1]!,row.from[2]!,0);to.setXYZW(i,row.to[0]!,row.to[1]!,row.to[2]!,0);scale.setX(i,row.scale??1);handoff.setXY(i,row.handoff?.[0]??0,row.handoff?.[1]??0);
    const anchors=row.anchors??[[0,0,0],[0,0,0]];a.setXYZW(i,anchors[0][0]!,anchors[0][1]!,anchors[0][2]!,0);b.setXYZW(i,anchors[1][0]!,anchors[1][1]!,anchors[1][2]!,0);});
  g.setAttribute('aFrom',from);g.setAttribute('aTo',to);g.setAttribute('aScale',scale);g.setAttribute('aCorpseHandoff',handoff);g.setAttribute('aCorpseFrom',a);g.setAttribute('aCorpseTo',b);g.instanceCount=rows.length;
  return g;
};

test('the sphere of an actor holds its body at both ends of its edge, at the anchors of a handoff, at its growth',()=>{
  const sphere=new THREE.Sphere();
  let geometry=streams([
    {from:[10,0,10],to:[11,0,10]},
    {from:[20,0,20],to:[20,0,20],scale:2},
    {from:[30,0,30],to:[30,0,30],scale:.4},
    // Anchors left by an earlier handoff are not read while no handoff is set.
    {from:[40,0,40],to:[40,0,40],anchors:[[80,0,80],[90,0,90]]},
    {from:[50,0,50],to:[50,0,50],handoff:[1,2],anchors:[[50,1.2,51],[52,0,50]]},
  ]);
  const reader=actorEdgeBounds(()=>geometry,1.5,2);
  expect(reader.count()).toBe(5);
  expect(reader.bounds(0,sphere)).toBe(true);expect(sphere.center.toArray()).toEqual([10.5,0,10]);expect(sphere.radius).toBeCloseTo(.5+3+2,6);
  reader.bounds(1,sphere);expect(sphere.radius).toBeCloseTo(6+2,6);
  // A young animal keeps the adult bound.
  reader.bounds(2,sphere);expect(sphere.radius).toBeCloseTo(3+2,6);
  reader.bounds(3,sphere);expect(sphere.center.toArray()).toEqual([40,0,40]);expect(sphere.radius).toBeCloseTo(5,6);
  reader.bounds(4,sphere);
  for(const point of [[50,0,50],[50,1.2,51],[52,0,50]] as const)expect(sphere.distanceToPoint(new THREE.Vector3(...point))).toBeLessThanOrEqual(-5+1e-6);
  // A grown rig replaces its geometry: the next test reads the new streams.
  geometry=streams([{from:[70,0,70],to:[70,0,70]}],16);
  expect(reader.count()).toBe(1);reader.bounds(0,sphere);expect(sphere.center.toArray()).toEqual([70,0,70]);
  // Never more instances than the streams hold; none without the edge streams.
  geometry.instanceCount=40;expect(reader.count()).toBe(16);
  geometry.instanceCount=Infinity;expect(reader.count()).toBe(0);
  geometry=new THREE.InstancedBufferGeometry();geometry.instanceCount=3;expect(reader.count()).toBe(0);
});

test('bind radius is the farthest vertex from the rig root',()=>{
  expect(bindRadius(new THREE.BufferAttribute(new Float32Array([0,0,0, .5,1,0, -2,1,2, 1,-1,1]),3))).toBeCloseTo(3,6);
});

test('whatever a body can draw inside a view keeps its batch in that view',()=>{
  // Deterministic sweep: edges, growths and views; a vertex of the body stays within the
  // bind radius of a point of its edge, then a part may turn it about a pivot inside the body.
  let seed=20261206;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const radius=1.2,point=new THREE.Vector3();let inside=0;
  for(let round=0;round<400;round++){
    const rows=Array.from({length:6},()=>{const x=random()*120,z=random()*120,step=random()<.5?0:1;return{from:[x,0,z],to:[x+step*(random()<.5?1:-1),0,z+step*(random()<.5?1:0)],scale:.3+random()*1.4};});
    const geometry=streams(rows),mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial());
    cullByInstanceBounds(mesh,actorEdgeBounds(()=>geometry,radius));
    const frustum=viewOn(random()*120,random()*120,2+random()*12);
    let drawn=false;
    for(const row of rows)for(let sample=0;sample<24;sample++){
      const t=random(),reach=2*radius*Math.max(1,row.scale)*random(),yaw=random()*Math.PI*2,pitch=(random()-.5)*Math.PI;
      point.set(row.from[0]!+(row.to[0]!-row.from[0]!)*t+Math.cos(yaw)*Math.cos(pitch)*reach,Math.sin(pitch)*reach,row.from[2]!+(row.to[2]!-row.from[2]!)*t+Math.sin(yaw)*Math.cos(pitch)*reach);
      if(frustum.containsPoint(point))drawn=true;
    }
    if(drawn){inside++;expect(mesh.intersectsFrustum(frustum),`round ${round}`).toBe(true);}
    geometry.dispose();
  }
  // The sweep does exercise views that contain a body.
  expect(inside).toBeGreaterThan(30);
});

test('each species rig asks for a pass only where one of its animals stands',()=>{
  const world=createWorld(47,64,64);world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];world.structures=[];delete world.wildlife;enableWildlife(world,0);
  const animals=world.wildlife!.animals,place=(species:AnimalSpeciesId,x:number,z:number,ageTicks=adultAgeTicks(species)):void=>{animals.push({id:world.nextId++,species,sex:'female',x,z,ageTicks,food:1,rest:1,state:'idle',path:[],nextDecision:world.tick+100000} as WildAnimal);};
  // Three hares far apart (one young), two deer side by side, a lone duck and a lone squirrel.
  place('hare',5,5);place('hare',58,6,1000);place('hare',30,60);place('deer',12,40);place('deer',13,40);place('duck',50,50);place('squirrel',40,20);
  const layer=new WildlifeLayer(),timeline=new MotionTimeline();timeline.tick=world.tick;
  try{
    layer.update(world,timeline,true,undefined,undefined,1/60,1);
    const rigs=layer.mesh.children.filter((c):c is THREE.Mesh=>c instanceof THREE.Mesh&&/^Wild .* GPU rig$/.test(c.name)&&c.visible);
    expect(rigs.length).toBeGreaterThan(0);
    for(const rig of rigs){
      expect(rig.frustumCulled,rig.name).toBe(true);
      const species=rig.name.replace(/^Wild (.*) — GPU rig$/,'$1'),own=animals.filter(a=>a.species===species);expect(own.length).toBeGreaterThan(0);
      // A view centred on any of its animals submits the rig, however small the view.
      for(const animal of own)for(const half of [.2,3,12])expect(rig.intersectsFrustum(viewOn(animal.x,animal.z,half)),`${species} ${animal.x},${animal.z} half ${half}`).toBe(true);
      // A view that stays 25 m clear of every one of them does not.
      let far=0;
      for(let x=-60;x<=124;x+=8)for(let z=-60;z<=124;z+=8){
        if(own.some(a=>Math.hypot(a.x-x,a.z-z)<25))continue;
        far++;expect(rig.intersectsFrustum(viewOn(x,z,2)),`${species} far view ${x},${z}`).toBe(false);
      }
      expect(far).toBeGreaterThan(20);
    }
    // The poses the rig itself reports (the edges its vertex program reads) stand inside what it asks for.
    const poses:{species:string;x:number;y:number;z:number;height:number}[]=[];
    layer.forEachPose((_id,species,x,y,z,height)=>{poses.push({species,x,y,z,height});});
    expect(poses.length).toBe(animals.length);
    for(const pose of poses){
      const rig=rigs.find(r=>r.name===`Wild ${pose.species} — GPU rig`)!;
      for(const y of [pose.y,pose.y+pose.height]){
        const c=new THREE.OrthographicCamera(-.05,.05,.05,-.05,.01,2);c.position.set(pose.x,y+1,pose.z+.0001);c.lookAt(pose.x,y,pose.z);c.updateProjectionMatrix();
        expect(rig.intersectsFrustum(frustumOf(c)),`${pose.species} pose`).toBe(true);
      }
    }
    // An animal that walks away takes its rig's request with it.
    const walker=animals[0]!,rig=rigs.find(r=>r.name===`Wild ${walker.species} — GPU rig`)!,alone=animals.filter(a=>a.species===walker.species).length===1;
    const edge={from:{x:walker.x,z:walker.z},to:{x:walker.x+1,z:walker.z},start:world.tick,end:world.tick+12};
    Object.assign(walker,{x:walker.x+1,state:'moving',motion:edge,path:[]});timeline.tracks.set(walker.id,[edge]);
    layer.update(world,timeline,false,undefined,undefined,1/60,1);
    expect(rig.intersectsFrustum(viewOn(edge.from.x,edge.from.z,.2))).toBe(true);
    expect(rig.intersectsFrustum(viewOn(edge.to.x,edge.to.z,.2))).toBe(true);
    if(alone)expect(rig.intersectsFrustum(viewOn(edge.to.x+40,edge.to.z,2))).toBe(false);
  }finally{layer.dispose();}
});
