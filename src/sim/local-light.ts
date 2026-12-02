import { lightSources, type LightSource } from './light-sources.ts';
import { RoomTopology } from './room-topology.ts';
import type { World } from './types.ts';

const RADIUS = 12;
const directions = [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]] as const;

/** A finite light path cannot cross outside these conservative source bounds.
 * Room IDs/connectivity may change far away without changing local opacity. */
function sameLightObstacles(sources:readonly LightSource[],before:RoomTopology,after:RoomTopology):boolean {
  if(before.width!==after.width||before.height!==after.height)return false;
  let minX=after.width,minZ=after.height,maxX=-1,maxZ=-1;
  for(const s of sources) {
    const x=s.cell%after.width,z=Math.floor(s.cell/after.width);
    minX=Math.min(minX,x-s.radius);maxX=Math.max(maxX,x+s.radius);
    minZ=Math.min(minZ,z-s.radius);maxZ=Math.max(maxZ,z+s.radius);
  }
  const x0=Math.max(0,minX),x1=Math.min(after.width-1,maxX),width=after.width;
  if(before instanceof RoomTopology&&after instanceof RoomTopology){
    // Same comparison on the label arrays, without a lookup per cell.
    for(let z=Math.max(0,minZ);z<=Math.min(after.height-1,maxZ);z++)for(let i=z*width+x0,end=z*width+x1;i<=end;i++)
      if(before.isSpaceIndex(i)!==after.isSpaceIndex(i))return false;
    return true;
  }
  for(let z=Math.max(0,minZ);z<=Math.min(after.height-1,maxZ);z++)for(let x=x0;x<=x1;x++)
    if((before.at(x,z)?.kind==='space')!==(after.at(x,z)?.kind==='space'))return false;
  return true;
}

/** Small integer-priority heap. Independent of movement costs/reservations. */
function push(heap:number[],value:number):void {
  let i=heap.length;heap.push(value);
  while(i>0){const parent=(i-1)>>1;if(heap[parent]!<=value)break;heap[i]=heap[parent]!;i=parent;}heap[i]=value;
}
function pop(heap:number[]):number {
  const result=heap[0]!,last=heap.pop()!;if(!heap.length)return result;
  let i=0;
  while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1]!<heap[child]!)child++;if(heap[child]!>=last)break;heap[i]=heap[child]!;i=child;}
  heap[i]=last;return result;
}

/** Warm-only worlds retain the original scalar fast path. A blue source can
 * make green or blue win after overlap, so those worlds sum quantized RGB
 * channels separately before taking their maximum. */
export class LocalLightCache {
  private topology?:RoomTopology;
  /* Emitter fields of the last build. Equivalent to the former text key
   * `cell:radius:red[:green:blue][:overlit:r]` joined by commas: two keys are
   * equal exactly when the mixed flag, the count and every listed field are
   * equal, numbers comparing like their String() (0 and -0 equal, NaN equal
   * to NaN). Compared field by field instead of building the string. */
  private emitters?:{mixed:boolean;values:number[]};
  private light=new Float32Array(0);
  /* A source array whose emitters are those of the last build. The shared
   * source arrays are frozen, so the same array has the same emitters. */
  private sources?:readonly LightSource[];
  /** Optional render-only RGB ratios; ordinary simulation reads keep their
   * original scalar path and allocate no colour field. */
  rgb:Uint8Array|undefined;
  private captureRgb=false;
  rebuilds=0;

  private sameEmitters(sources:readonly LightSource[],mixed:boolean):boolean {
    const e=this.emitters;if(!e||e.mixed!==mixed||e.values.length!==sources.length*7)return false;
    const same=(a:number,b:number)=>a===b||a!==a&&b!==b,v=e.values;
    for(let i=0;i<sources.length;i++){const s=sources[i]!,o=i*7;
      if(!same(v[o]!,s.cell)||!same(v[o+1]!,s.radius)||!same(v[o+2]!,s.red))return false;
      if(mixed&&(!same(v[o+3]!,s.green)||!same(v[o+4]!,s.blue)))return false;
      const over=s.overlightRadius!==undefined;if((v[o+5]===1)!==over||over&&!same(v[o+6]!,s.overlightRadius!))return false;
    }
    return true;
  }
  read(world:World,topology:RoomTopology,sources:readonly LightSource[]=lightSources(world),captureRgb=false):Float32Array {
    // A shared frozen source array identical to the last one has its emitters.
    const sameCapture=captureRgb===this.captureRgb,known=sameCapture&&sources===this.sources&&Object.isFrozen(sources);
    if(known&&this.topology===topology)return this.light;
    const mixed=captureRgb||sources.some(s=>s.green>s.red||s.blue>s.red),sameKey=sameCapture&&(known||this.sameEmitters(sources,mixed));
    if(this.topology===topology&&sameKey){this.sources=sources;return this.light;}
    if(this.topology&&sameKey&&sameLightObstacles(sources,this.topology,topology)) {
      this.topology=topology;this.sources=sources;return this.light;
    }
    // Retain the original work area and heap ordering without a larger source.
    const localRadius=sources.reduce((radius,s)=>Math.max(radius,s.radius>RADIUS?Math.max(14,Math.ceil(s.radius)):RADIUS),RADIUS),SIDE=localRadius*2+1,AREA=SIDE*SIDE;
    const overlight=sources.some(s=>s.overlightRadius!==undefined)?new Uint8Array(world.width*world.height):undefined;
    const sum=new Uint16Array(world.width*world.height),green=mixed?new Uint16Array(world.width*world.height):undefined,
      blue=mixed?new Uint16Array(world.width*world.height):undefined,distance=new Uint16Array(AREA);
    const rgb=captureRgb?new Uint8Array(sum.length*4):undefined;
    const blocked=(x:number,z:number)=>topology.at(x,z)?.kind!=='space';
    for(const {cell:source,radius,red,green:sourceGreen,blue:sourceBlue,overlightRadius=0,colored} of sources) {
      distance.fill(65535);
      const sx=source%world.width,sz=Math.floor(source/world.width),root=localRadius*SIDE+localRadius;
      const heap:number[]=[];distance[root]=100;push(heap,100*AREA+root);
      if(green&&blue)while(heap.length) {
        const entry=pop(heap),cost=Math.floor(entry/AREA),local=entry%AREA;
        if(distance[local]!==cost)continue;
        const x=sx+local%SIDE-localRadius,z=sz+Math.floor(local/SIDE)-localRadius,index=z*world.width+x;
        const d=cost/100,attenuation=.6*(1-d/radius)+.4/(d*d);
        // Alpha confines the new tint to a custom source's actual influence.
        // Ordinary lamp areas keep the historical artistic warm response.
        if(rgb&&colored&&Math.floor(Math.max(red,sourceGreen,sourceBlue)*attenuation)>0)rgb[index*4+3]=255;
        sum[index]=Math.min(255,sum[index]!+Math.floor(red*attenuation));
        green[index]=Math.min(255,green[index]!+Math.floor(sourceGreen*attenuation));
        blue[index]=Math.min(255,blue[index]!+Math.floor(sourceBlue*attenuation));
        if(overlight&&cost<overlightRadius*100&&(Math.floor(red*attenuation)>0||Math.floor(sourceGreen*attenuation)>0||Math.floor(sourceBlue*attenuation)>0))overlight[index]=1;
        for(const [dx,dz] of directions) {
          const next=local+dx+dz*SIDE,nextCost=cost+(dx&&dz?141:100);
          if(nextCost>radius*100||blocked(x+dx,z+dz)||nextCost>=distance[next]!)continue;
          // Light can round a single corner. Two opaque sides close a diagonal.
          if(dx&&dz&&blocked(x+dx,z)&&blocked(x,z+dz))continue;
          distance[next]=nextCost;push(heap,nextCost*AREA+next);
        }
      } else while(heap.length) {
        const entry=pop(heap),cost=Math.floor(entry/AREA),local=entry%AREA;
        if(distance[local]!==cost)continue;
        const x=sx+local%SIDE-localRadius,z=sz+Math.floor(local/SIDE)-localRadius,index=z*world.width+x;
        const d=cost/100,attenuation=.6*(1-d/radius)+.4/(d*d);
        sum[index]=Math.min(255,sum[index]!+Math.floor(red*attenuation));
        if(overlight&&cost<overlightRadius*100&&Math.floor(red*attenuation)>0)overlight[index]=1;
        for(const [dx,dz] of directions) {
          const next=local+dx+dz*SIDE,nextCost=cost+(dx&&dz?141:100);
          if(nextCost>radius*100||blocked(x+dx,z+dz)||nextCost>=distance[next]!)continue;
          if(dx&&dz&&blocked(x+dx,z)&&blocked(x,z+dz))continue;
          distance[next]=nextCost;push(heap,nextCost*AREA+next);
        }
      }
    }
    const light=new Float32Array(sum.length);
    if(green&&blue)for(let i=0;i<sum.length;i++)light[i]=Math.min(.5,Math.max(sum[i]!,green[i]!,blue[i]!)/255*3.6);
    else for(let i=0;i<sum.length;i++)light[i]=Math.min(.5,sum[i]!/255*3.6);
    // Core keeps ordinary accumulated RGB capped at .5. A qualifying source
    // marks full light in this same flood, independently of other sources.
    if(overlight)for(let i=0;i<overlight.length;i++)if(overlight[i])light[i]=1;
    this.captureRgb=captureRgb;this.rgb=rgb;
    if(rgb&&green&&blue){
      for(let i=0;i<sum.length;i++){const max=Math.max(sum[i]!,green[i]!,blue[i]!)||1;rgb[i*4]=Math.round(sum[i]!/max*255);rgb[i*4+1]=Math.round(green[i]!/max*255);rgb[i*4+2]=Math.round(blue[i]!/max*255);}
    }
    this.topology=topology;this.emitters={mixed,values:sources.flatMap(s=>[s.cell,s.radius,s.red,s.green,s.blue,s.overlightRadius===undefined?0:1,s.overlightRadius??0])};this.light=light;this.sources=sources;this.rebuilds++;
    return light;
  }
}
