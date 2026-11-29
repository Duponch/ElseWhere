import {describe,expect,it,vi} from 'vitest';
import {CameraRig} from '../src/render/CameraRig';
import {FollowArm,followClearance} from '../src/render/pawn-camera-follow';
import {SceneRenderCore} from '../src/render/SceneRenderCore';
import {readWallGrid} from '../src/render/wall-network';
import type {Pawn,World} from '../src/sim/types';

const id=17;
const root={x:5,y:0,z:5,yaw:0};
function localWorld(pawns:Partial<Pawn>[]=[{id,x:5,z:5,state:'idle'}]):World {
  return {width:32,height:32,tiles:Array.from({length:1024},()=>({terrain:'grass'})),structures:[],pawns} as unknown as World;
}
function renderer() {
  const rig=new CameraRig(null),world=localWorld(),surface={visible:true};
  const actors={setSelected:vi.fn()};
  const core=Object.assign(Object.create(SceneRenderCore.prototype),{
    rig,world,scene:{background:null},roofs:{surface},roofsVisible:true,selectedPawns:new Set([id]),keys:new Set(),
    invalidatePausedShadow:vi.fn(),followPose:{...root},
    pawns:{...actors,sampleFollowPose:()=>true},wildlife:actors,mechanoids:actors,
  }) as SceneRenderCore;
  return {core,rig,surface};
}

describe('third-person camera lifecycle',()=>{
  it.each(['orthographic','perspective'] as const)('restores the original %s view and settings',mode=>{
    const rig=new CameraRig(null);
    rig.configureMap(32,32);rig.setMode(mode);rig.setZoomToCursor(true);
    const original=rig.camera,eye=original.position.clone(),target=rig.controls.target.clone(),zoom=original.zoom;
    rig.startFollow(id,root);
    expect(rig.followedPawnId).toBe(id);
    expect(rig.camera).not.toBe(original);
    expect(rig.controls.zoomToCursor).toBe(false);
    expect(rig.controls.enablePan).toBe(false);
    const before=rig.camera.position.clone(),world=localWorld();
    rig.rotateFollow(.35,-.25);rig.pageZoom('in');
    rig.updateFollow({...root,x:5.3},1/60,world,undefined);
    expect(rig.controls.target.x).toBeGreaterThan(root.x);
    expect(rig.controls.target.x).toBeLessThan(5.3);
    expect(rig.camera.position.distanceTo(before)).toBeGreaterThan(.5);
    expect(rig.stopFollow()).toBe(true);
    expect(rig.stopFollow()).toBe(false);
    expect(rig.camera).toBe(original);
    expect(rig.camera.position.distanceTo(eye)).toBeLessThan(1e-10);
    expect(rig.controls.target.equals(target)).toBe(true);
    expect(rig.camera.zoom).toBe(zoom);
    expect(rig.controls.zoomToCursor).toBe(true);
    expect(rig.controls.enablePan).toBe(true);
  });

  it('supports close and wide zoom, near-horizontal and plunging pitch, and an independent height',()=>{
    const rig=new CameraRig(null),map=localWorld();
    rig.resize(1600,900);
    rig.startFollow(id,root);
    const update=()=>rig.updateFollow(root,1/60,map,undefined);
    const arm=()=>rig.camera.position.distanceTo(rig.controls.target);
    const pitch=()=>Math.asin((rig.camera.position.y-rig.controls.target.y)/arm())*180/Math.PI;
    for(let i=0;i<30;i++)rig.pageZoom('out');
    update();
    expect(arm()).toBeCloseTo(40);
    expect(rig.camera.far).toBe(48);
    for(let i=0;i<50;i++)rig.pageZoom('in');
    rig.rotateFollow(0,Math.PI);
    update();
    expect(arm()).toBeCloseTo(.95);
    expect(pitch()).toBeCloseTo(1);
    rig.liftFollow(900);
    update();
    expect(rig.controls.target.y).toBeCloseTo(.18);
    expect(rig.camera.position.y).toBeLessThan(.2);
    expect(arm()).toBeCloseTo(.95);
    expect(pitch()).toBeCloseTo(1);
    rig.liftFollow(-900);
    update();
    expect(rig.controls.target.y).toBeCloseTo(3.5);
    expect(arm()).toBeCloseTo(.95);
    expect(pitch()).toBeCloseTo(1);
    rig.rotateFollow(0,-Math.PI);
    update();
    expect(pitch()).toBeCloseTo(88);
  });

  it('toggles a single colonist, retains their selection, and restores the roof preference',()=>{
    const {core,surface}=renderer();
    expect(core.toggleFollowPawn(id)).toBe(true);
    expect(surface.visible).toBe(false);
    core.setRoofsVisible(true);
    core.setSelectedPawns(new Set([id]));
    expect(core.followedPawnId).toBe(id);
    expect(core.toggleFollowPawn(id)).toBe(true);
    expect(surface.visible).toBe(true);
    expect(core.toggleFollowPawn(id)).toBe(true);
    core.setRoofsVisible(false);
    core.setSelectedPawns(new Set([id,18]));
    expect(core.followedPawnId).toBeUndefined();
    expect(surface.visible).toBe(false);
    expect(core.toggleFollowPawn(id)).toBe(false);
  });

  it.each([
    ['death',localWorld([{id,x:5,z:5,state:'dead'}]),false],
    ['departure',localWorld([]),false],
    ['faction change',localWorld([{id,x:5,z:5,faction:'outlaws'}]),false],
    ['world replacement',localWorld(),true],
  ] as const)('ends immediately upon confirmed %s',(_kind,world,replaced)=>{
    const {core}=renderer();
    expect(core.toggleFollowPawn(id)).toBe(true);
    expect(core.reconcileFollowPawn(localWorld(),false)).toBe(false);
    expect(core.reconcileFollowPawn(world,replaced)).toBe(true);
    expect(core.followedPawnId).toBeUndefined();
  });
});

describe('third-person obstruction',()=>{
  it('uses wall and rock heights and lets a view above them pass',()=>{
    const map=localWorld();
    const walls=readWallGrid({...map,structures:[{id:1,kind:'wall',x:4,z:5,material:'wood'}]} as World,false);
    const target={x:5,y:1,z:5},eye={x:1,y:1,z:5};
    expect(followClearance(map,walls,target,eye,4)).toBeCloseTo(.32);
    expect(followClearance(map,walls,{...target,y:4},{...eye,y:4},4)).toBe(4);
    map.tiles[5*map.width+4]={terrain:'rock'};
    expect(followClearance(map,undefined,target,eye,4)).toBeCloseTo(.32);
    expect(followClearance(map,undefined,{...target,z:5.6},{...eye,z:5.6},4)).toBeCloseTo(.32);
    expect(followClearance(map,undefined,{...target,z:5.8},{...eye,z:5.8},4)).toBe(4);
  });

  it.each(['door','autodoor'] as const)('passes a %s and its lintel at either height',kind=>{
    const map=localWorld(),structures=[{id:1,kind,x:4,z:5,material:'wood'}] as World['structures'];
    const walls=readWallGrid({...map,structures},false);
    for(const y of [.5,walls.top]){
      expect(followClearance(map,walls,{x:5,y,z:5},{x:1,y,z:5},4)).toBe(4);
    }
  });

  it('scans from the target and caps the probe independently of the selected zoom',()=>{
    const map=localWorld();
    const x=1,y=1,z=3;
    const eye={x:41,y,z};
    map.tiles[z*map.width+22]={terrain:'rock'};
    expect(followClearance(map,undefined,{x,y,z},eye,40)).toBe(40);
    map.tiles[z*map.width+17]={terrain:'rock'};
    map.tiles[z*map.width+3]={terrain:'rock'};
    expect(followClearance(map,undefined,{x,y,z},eye,40)).toBeCloseTo(1.32);
  });

  it('ignores a short graze, holds through a brief clearing and limits recovery speed',()=>{
    const arm=new FollowArm();
    for(let i=0;i<10;i++)expect(arm.update(5,0,1/60)).toBe(5);
    expect(arm.update(5,5,1/60)).toBe(5);
    let distance=5;
    for(let i=0;i<55;i++){
      const next=arm.update(5,0,1/60);
      expect(distance-next).toBeLessThanOrEqual(.101);
      distance=next;
    }
    expect(distance).toBeCloseTo(.85);
    for(let i=0;i<18;i++)expect(arm.update(5,5,1/60)).toBeCloseTo(distance);
    expect(arm.update(5,0,1/60)).toBeCloseTo(distance);
    for(let i=0;i<130;i++){
      const next=arm.update(5,5,1/60);
      expect(next-distance).toBeLessThanOrEqual(.043);
      distance=next;
    }
    expect(distance).toBe(5);
  });

  it('stops pulling in as soon as an obstruction clears',()=>{
    const arm=new FollowArm();
    let distance=5;
    for(let i=0;i<15;i++)distance=arm.update(5,0,1/60);
    expect(distance).toBeLessThan(5);
    expect(distance).toBeGreaterThan(4);
    for(let i=0;i<10;i++)expect(arm.update(5,5,1/60)).toBeCloseTo(distance);
  });

  it('keeps the orbit orientation against a nearby wall and recovers the selected zoom',()=>{
    const map=localWorld(),rig=new CameraRig(null);
    const walls=readWallGrid({...map,structures:[{id:1,kind:'wall',x:5,z:4,material:'wood'}]} as World,false);
    rig.startFollow(id,root);
    const orientation=rig.camera.quaternion.clone();
    for(let i=0;i<60;i++)rig.updateFollow(root,1/60,map,walls);
    expect(rig.camera.quaternion.angleTo(orientation)).toBeLessThan(1e-6);
    expect(rig.camera.position.distanceTo(rig.controls.target)).toBeCloseTo(.85);
    expect(rig.camera.position.z).toBeLessThan(root.z);
    for(let i=0;i<130;i++)rig.updateFollow(root,1/60,map,undefined);
    expect(rig.camera.position.distanceTo(rig.controls.target)).toBeCloseTo(5,2);
  });
});
