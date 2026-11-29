import {describe,expect,it,vi} from 'vitest';
import {CameraRig} from '../src/render/CameraRig';
import {followClearance} from '../src/render/pawn-camera-follow';
import {SceneRenderCore} from '../src/render/SceneRenderCore';
import {readWallGrid} from '../src/render/wall-network';
import type {Pawn,World} from '../src/sim/types';

const id=17;
const root={x:5,y:0,z:5,yaw:0};
function localWorld(pawns:Partial<Pawn>[]=[{id,x:5,z:5,state:'idle'}]):World {
  return {width:32,height:32,tiles:Array.from({length:1024},()=>({terrain:'grass'})),structures:[],pawns} as unknown as World;
}
const doorOpen=()=>false;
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
    rig.updateFollow({...root,x:5.3},1/60,world,undefined,doorOpen,0);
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
    expect(followClearance(map,walls,target,eye,doorOpen)).toBeCloseTo(.08);
    expect(followClearance(map,walls,{...target,y:4},{...eye,y:4},doorOpen)).toBe(1);
    map.tiles[5*map.width+4]={terrain:'rock'};
    expect(followClearance(map,undefined,target,eye,doorOpen)).toBeCloseTo(.08);
    expect(followClearance(map,undefined,{...target,z:5.6},{...eye,z:5.6},doorOpen)).toBeCloseTo(.08);
    expect(followClearance(map,undefined,{...target,z:5.8},{...eye,z:5.8},doorOpen)).toBe(1);
  });

  it('pulls over a very near wall then recovers the selected zoom distance',()=>{
    const map=localWorld(),rig=new CameraRig(null);
    const walls=readWallGrid({...map,structures:[{id:1,kind:'wall',x:5,z:4,material:'wood'}]} as World,false);
    rig.startFollow(id,root);
    rig.updateFollow(root,1/60,map,walls,doorOpen,0);
    expect(rig.camera.position.y).toBeGreaterThan(walls.top);
    expect(rig.camera.position.z).toBe(root.z);
    for(let i=0;i<60;i++)rig.updateFollow(root,1/60,map,undefined,doorOpen,0);
    expect(rig.camera.position.distanceTo(rig.controls.target)).toBeCloseTo(5,2);
    expect(rig.camera.position.z).toBeLessThan(root.z);
  });
});
