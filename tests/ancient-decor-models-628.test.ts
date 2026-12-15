import {afterEach,describe,expect,it} from 'vitest';
import * as THREE from 'three/webgpu';
import {ANCIENT_DECOR_628,ANCIENT_DECOR_KINDS_628,ancientDecorCells628,type AncientDecorKind628} from '../src/sim/ancient-decor-data-628.ts';
import {createAncientDecor628} from '../src/sim/ancient-decor-628.ts';
import {ModelBuilder} from '../src/render/new-assets/model-builder';
import {ANCIENT_DECOR_MODELS_628} from '../src/render/new-assets/ancient-decor-models-628';
import {NEW_MODEL_KINDS,drawsNewModel,newModelParts} from '../src/render/new-assets/catalog';
import {ancientDecorParts628} from '../src/render/ancient-decor-parts-628';
import {setCurrentAssetSet} from '../src/render/asset-set';
import type {Structure} from '../src/sim/types.ts';

afterEach(()=>setCurrentAssetSet('classic'));
const corners=[-.5,.5];
/** Conservative bounds of a model: the unit box every resident primitive fits in, through the part matrix. */
function bounds(kind:AncientDecorKind628){
  const b=new ModelBuilder();ANCIENT_DECOR_MODELS_628[kind](b);
  const min=new THREE.Vector3(Infinity,Infinity,Infinity),max=new THREE.Vector3(-Infinity,-Infinity,-Infinity),v=new THREE.Vector3();
  for(const part of b.parts)for(const x of corners)for(const y of corners)for(const z of corners){v.set(x,y,z).applyMatrix4(part.matrix);min.min(v);max.max(v);}
  return {parts:b.parts.length,min,max};
}

describe('Original models of the ruined buildings',()=>{
  it('draws every kind with at least one part inside its own footprint, on the ground',()=>{
    const bad:string[]=[];
    for(const k of ANCIENT_DECOR_KINDS_628){
      const f=ANCIENT_DECOR_628[k],{parts,min,max}=bounds(k);
      // Bounds count the unit box of each primitive: a rotated or round part may overshoot by half a cell.
      if(parts<1||parts>24)bad.push(`${k}: ${parts} parts`);
      if(min.x<-f.width/2-.55||max.x>f.width/2+.55||min.z<-f.depth/2-.55||max.z>f.depth/2+.55)bad.push(`${k}: footprint ${min.x.toFixed(2)}..${max.x.toFixed(2)} x ${min.z.toFixed(2)}..${max.z.toFixed(2)}`);
      if(min.y<-.15||max.y>3.2||max.y<.2)bad.push(`${k}: height ${min.y.toFixed(2)}..${max.y.toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });
  it('is registered in the new asset set, and the classic set draws the same ruins as boxes',()=>{
    for(const k of ANCIENT_DECOR_KINDS_628)expect(NEW_MODEL_KINDS.has(k),k).toBe(true);
    const structures:Structure[]=ANCIENT_DECOR_KINDS_628.map((k,i)=>createAncientDecor628(k,i+1,20+(i%8)*8,20+Math.floor(i/8)*8,0) as Structure);
    setCurrentAssetSet('classic');
    for(const s of structures)expect(drawsNewModel(s)).toBe(false);
    const classic=ancientDecorParts628({structures});expect(classic.length).toBeGreaterThan(structures.length);
    for(const p of classic){expect(p.shape).toBeUndefined();expect(Number.isFinite(p.x+p.y+p.z)).toBe(true);expect(p.targetId).toBeGreaterThan(0);}
    expect(new Set(classic.map(p=>p.targetId)).size).toBe(structures.length);
    setCurrentAssetSet('new');
    for(const s of structures)expect(drawsNewModel(s)).toBe(true);
    const fresh=newModelParts({structures});expect(fresh.boxes.length+fresh.shapes.length).toBe(classic.length);
  });
  it('turns a wreck with its quarter turn and stays on its footprint centre',()=>{
    for(const o of [0,1,2,3] as const){
      const s=createAncientDecor628('ancient-rusted-car',1,30,30,o) as Structure,cells=ancientDecorCells628(s as never);
      const cx=cells.reduce((n,c)=>n+c.x,0)/cells.length,cz=cells.reduce((n,c)=>n+c.z,0)/cells.length;
      const parts=ancientDecorParts628({structures:[s]});
      const mx=parts.reduce((n,p)=>n+p.x,0)/parts.length,mz=parts.reduce((n,p)=>n+p.z,0)/parts.length;
      expect(Math.abs(mx-cx)).toBeLessThan(.9);expect(Math.abs(mz-cz)).toBeLessThan(.9);
      // A 2x4 car is long along z at turn 0 and 2, along x at turns 1 and 3.
      const xs=parts.map(p=>p.x),zs=parts.map(p=>p.z),spanX=Math.max(...xs)-Math.min(...xs),spanZ=Math.max(...zs)-Math.min(...zs);
      expect(o%2?spanX>spanZ:spanZ>spanX).toBe(true);
    }
  });
});
