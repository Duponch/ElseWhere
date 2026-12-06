/** Actual SceneRenderCore.frame, deferDirtySharedSurfaces, deferFixedTreeWorld,
 * finishSurfacePreparation and resumeHeldFrame. Staging, presentation and draw
 * are TEST ports: no device. A frame held for surfaces that settle in its own
 * task is presented in that task instead of losing its image. */
import {expect,test,vi} from 'vitest';
import type {World} from '../src/sim/types';
import {SceneRenderCore} from '../src/render/SceneRenderCore';
import type {SharedSurfacePreparationBatch} from '../src/render/surfaces/SharedSurfacePreparation';

const world={tick:7} as unknown as World;
function core(stage?:()=>Promise<void>){
  const registry={dirty:true,invalidate:vi.fn(()=>{registry.dirty=true;})};
  const batch=()=>({ownerKeys:[],publish:vi.fn(),commit:vi.fn(()=>{registry.dirty=false;}),rollback:vi.fn(),dispose:vi.fn()} as unknown as SharedSurfacePreparationBatch);
  const owner:object=Object.assign(Object.create(SceneRenderCore.prototype),{
    disposed:false,closingPresentation:false,fatalError:undefined,preparing:false,holdSurfaceWorld:false,presentationSuspendedUntilFrame325:false,
    admittingStartupWorld:false,presentationStopped:false,hasTracks:false,world,lastFrame:90,sharedSurfaceEpoch:0,
    frameSerial:0,
    backend:'WebGL',texturesEnabled:false,graphicsStyle:{origami:false,surfacePreparation:registry},
    hostPort:{hidden:()=>false},presentation:{clear:vi.fn(),discardThrough:vi.fn()},coreFullInputs297:new WeakMap(),resources:{assertFixedTreeDrawReady:vi.fn()},
    applyAdmittedWorld:vi.fn(),uploadSharedSurfaceAssets:vi.fn(),reportFailure:vi.fn(),invalidatePausedShadow:vi.fn(),cancelGraphicsMeasurement:vi.fn(),queuePausedTreeTextures:vi.fn(),
    presentCorePhases297:vi.fn(),updateSelectedObject:vi.fn(),updateHover:vi.fn(),
    stageCoordinatedSurfaces:vi.fn(async()=>{await stage?.();return batch();}),
    presentFrame:vi.fn(),drawFrame:vi.fn(),
  });
  return {owner,registry};
}
const get=<T>(owner:object,key:string)=>Reflect.get(owner,key) as T;
const call=(owner:object,key:string,...args:unknown[])=>Reflect.apply(get<(...a:unknown[])=>unknown>(owner,key),owner,args);
const frame=(owner:object,now:number)=>call(owner,'frame',now);
const held=(owner:object)=>get<boolean>(owner,'frameHeldForSurfaces');
const settle=async(owner:object)=>{for(let job=get<Promise<void>|undefined>(owner,'sharedSurfacePreparation');job;job=get(owner,'sharedSurfacePreparation'))await job;};

test('a frame held for surfaces that settle in its own task is presented in that task, on the clock it interrupted',async()=>{
  const {owner,registry}=core(),present=get<ReturnType<typeof vi.fn>>(owner,'presentFrame');
  let clock=-1,slot:unknown='unread';present.mockImplementation(()=>{clock=get(owner,'lastFrame');slot=get(owner,'sharedSurfacePreparation');});
  frame(owner,100);
  // Nothing is drawn inside the callback: the surfaces are not ready yet.
  expect(present).not.toHaveBeenCalled();expect(get(owner,'preparing')).toBe(true);expect(held(owner)).toBe(true);
  await settle(owner);
  expect(present).toHaveBeenCalledOnce();expect(present).toHaveBeenCalledWith(100);
  // The preparation zeroes the frame clock for long holds; this image keeps its own.
  expect(clock).toBe(90);
  // The preparation slot is released before the image: the image may need it.
  expect(slot).toBeUndefined();
  expect(registry.dirty).toBe(false);expect(get(owner,'preparing')).toBe(false);expect(held(owner)).toBe(false);
  expect(get(owner,'reportFailure')).not.toHaveBeenCalled();
});

test('the presented image may start the next preparation; its draw then follows in the same frame',async()=>{
  const {owner,registry}=core(),present=get<ReturnType<typeof vi.fn>>(owner,'presentFrame'),draw=get<ReturnType<typeof vi.fn>>(owner,'drawFrame');
  // TEST port of the end of presentFrame: a resident writer invalidated the surfaces during this image.
  present.mockImplementation((now:number)=>{registry.dirty=true;expect(call(owner,'deferDirtySharedSurfaces')).toBe(true);call(owner,'holdDraw',now,24,true,true,321,false);});
  frame(owner,100);
  await settle(owner);
  expect(present).toHaveBeenCalledOnce();
  expect(draw).toHaveBeenCalledOnce();expect(draw).toHaveBeenCalledWith(100,24,true,true,321,false);
  expect(get(owner,'stageCoordinatedSurfaces')).toHaveBeenCalledTimes(2);
  // No preparation is left waiting for a slot that nobody will free.
  expect(get(owner,'preparing')).toBe(false);expect(get(owner,'holdSurfaceWorld')).toBe(false);expect(get(owner,'pendingSurfaceWorld')).toBeUndefined();
  frame(owner,104);
  expect(present).toHaveBeenCalledTimes(2);expect(present).toHaveBeenLastCalledWith(104);
});

test('once another frame has started, a preparation that settles later leaves the image to the ordinary loop',async()=>{
  let open!:()=>void;const gate=new Promise<void>(resolve=>{open=resolve;});
  const {owner}=core(()=>gate),present=get<ReturnType<typeof vi.fn>>(owner,'presentFrame');
  frame(owner,100);expect(held(owner)).toBe(true);
  // The next frame finds the preparation still running: no image, and the hold is no longer this frame's.
  await Promise.resolve();frame(owner,104);
  expect(present).not.toHaveBeenCalled();expect(held(owner)).toBe(false);
  open();await settle(owner);
  expect(present).not.toHaveBeenCalled();expect(get(owner,'preparing')).toBe(false);
  // A long hold restarts the frame clock.
  expect(get(owner,'lastFrame')).toBe(0);
  frame(owner,108);
  expect(present).toHaveBeenCalledOnce();expect(present).toHaveBeenCalledWith(108);
});

test('a preparation that fails presents nothing and still reports its message',async()=>{
  const {owner}=core(async()=>{throw Error('TEST GPU failure');}),present=get<ReturnType<typeof vi.fn>>(owner,'presentFrame');
  frame(owner,100);
  const job=get<Promise<void>>(owner,'sharedSurfacePreparation');await expect(job).rejects.toThrow('TEST GPU failure');
  expect(present).not.toHaveBeenCalled();
  expect(get(owner,'reportFailure')).toHaveBeenCalledWith('Préparation du dernier affichage interrompue : TEST GPU failure');
});

test('an image that fails after a hold is reported like a frame of the ordinary loop',async()=>{
  const {owner}=core(),present=get<ReturnType<typeof vi.fn>>(owner,'presentFrame');
  present.mockImplementation(()=>{throw Error('TEST draw failure');});
  frame(owner,100);
  await settle(owner);
  expect(get(owner,'reportFailure')).toHaveBeenCalledWith('TEST draw failure');
});

test('surfaces still dirty after the preparation wait for the next frame instead of drawing',async()=>{
  const {owner,registry}=core(),present=get<ReturnType<typeof vi.fn>>(owner,'presentFrame');
  frame(owner,100);
  // TEST: a writer invalidates right after the commit, before the image.
  get<ReturnType<typeof vi.fn>>(owner,'queuePausedTreeTextures').mockImplementation(()=>{registry.dirty=true;});
  await settle(owner);
  expect(present).not.toHaveBeenCalled();
});
