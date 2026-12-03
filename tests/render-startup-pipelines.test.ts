import {expect,test,vi} from 'vitest';
import {OrthographicCamera,PerspectiveCamera,Scene,WebGPURenderer} from 'three/webgpu';
import {ReentrantRenderer} from '../src/render/ReentrantRenderer';

test('initial warm-up submits colour and shadow passes before waiting for their pipelines',async()=>{
 const pending=new Set<Promise<void>>();
 const pipelines={getForRender:(_object:unknown,queue:{push(value:Promise<void>):void}|null=null)=>queue?.push(pipeline)};
 let complete!:()=>void;
 const pipeline=new Promise<void>(resolve=>{complete=resolve;});
 const renderer=Object.assign(Object.create(ReentrantRenderer.prototype),{
  _initialized:true,_pipelines:pipelines,pendingPipelines:pending,gatheringInitialPipelines:false,
  render:()=>{passes.push('shadow');pipelines.getForRender({});},
 }) as ReentrantRenderer;
 const scene=new Scene(),orthographic=new OrthographicCamera(),perspective=new PerspectiveCamera();
 const passes:string[]=[];
 const compile=vi.spyOn(WebGPURenderer.prototype,'compileAsync').mockImplementation(async(_scene,camera)=>{
  if(camera===orthographic){passes.push('ortho');pipelines.getForRender({},[]);}
  else passes.push('perspective');
 });
 try{
  let finished=false;
  const task=renderer.gatherInitialPipelines(async()=>{
   await renderer.compileAsync(scene,orthographic);
   await renderer.compileAsync(scene,perspective);
   await renderer.renderWarmingPipelines(scene,orthographic);
  }).then(()=>{finished=true;});
  await new Promise(resolve=>setTimeout(resolve,0));
  expect(passes).toEqual(['ortho','perspective','shadow']);
  expect(finished).toBe(false);expect(pending.size).toBe(1);
  complete();await task;
  expect(finished).toBe(true);
 }finally{complete();compile.mockRestore();}
});
