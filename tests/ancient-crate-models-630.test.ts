import {afterEach,describe,expect,it} from 'vitest';
import * as THREE from 'three/webgpu';
import {ANCIENT_RUINS_630,ANCIENT_ACTIVE_KINDS_630} from '../src/sim/ancient-decor-data-628.ts';
import {createAncientCrate630} from '../src/sim/ancient-crate-630.ts';
import {createAncientFuelNode630} from '../src/sim/ancient-fuel-node-630.ts';
import {ModelBuilder} from '../src/render/new-assets/model-builder';
import {ANCIENT_DECOR_MODELS_628,hermeticCrateModel630} from '../src/render/new-assets/ancient-decor-models-628';
import {NEW_MODEL_KINDS,drawsNewModel,newModelParts} from '../src/render/new-assets/catalog';
import {ancientDecorParts628} from '../src/render/ancient-decor-parts-628';
import {setCurrentAssetSet} from '../src/render/asset-set';
import type {Structure} from '../src/sim/types.ts';

afterEach(()=>setCurrentAssetSet('classic'));
const corners=[-.5,.5];
function bounds(build:(b:ModelBuilder)=>void){
  const b=new ModelBuilder();build(b);
  const min=new THREE.Vector3(Infinity,Infinity,Infinity),max=new THREE.Vector3(-Infinity,-Infinity,-Infinity),v=new THREE.Vector3();
  for(const part of b.parts)for(const x of corners)for(const y of corners)for(const z of corners){v.set(x,y,z).applyMatrix4(part.matrix);min.min(v);max.max(v);}
  return {parts:b.parts.length,min,max};
}

describe('Original models of the hermetic crate and the fuel node',()=>{
  it('draws each kind inside its own footprint, on the ground',()=>{
    for(const k of ANCIENT_ACTIVE_KINDS_630){
      const f=ANCIENT_RUINS_630[k],{parts,min,max}=bounds(ANCIENT_DECOR_MODELS_628[k]);
      expect(parts,k).toBeGreaterThanOrEqual(3);expect(parts,k).toBeLessThanOrEqual(24);
      expect(min.x,k).toBeGreaterThan(-f.width/2-.55);expect(max.x,k).toBeLessThan(f.width/2+.55);expect(min.z,k).toBeGreaterThan(-f.depth/2-.55);expect(max.z,k).toBeLessThan(f.depth/2+.55);
      expect(min.y,k).toBeGreaterThan(-.15);expect(max.y,k).toBeGreaterThan(.4);expect(max.y,k).toBeLessThan(2);
    }
    // The emptied crate shows its lid up instead of the glowing seam.
    expect(bounds(b=>hermeticCrateModel630(b,true)).parts).toBeGreaterThanOrEqual(3);
  });
  it('is registered in the new asset set and drawn by the classic set, the emptied crate with its open graphic',()=>{
    for(const k of ANCIENT_ACTIVE_KINDS_630)expect(NEW_MODEL_KINDS.has(k),k).toBe(true);
    const full=createAncientCrate630(1,20,20,0,[{id:50,item:'gold',quantity:5}]) as Structure,empty=createAncientCrate630(2,28,20,0,[],true) as Structure,node=createAncientFuelNode630(3,36,20) as Structure;
    setCurrentAssetSet('classic');
    for(const s of [full,empty,node])expect(drawsNewModel(s)).toBe(false);
    const closed=ancientDecorParts628({structures:[full]}),open=ancientDecorParts628({structures:[empty]}),barrel=ancientDecorParts628({structures:[node]});
    expect(closed.length).toBeGreaterThan(3);expect(open.length).toBeGreaterThan(3);expect(barrel.length).toBeGreaterThan(3);
    expect(closed.map(p=>p.color)).not.toEqual(open.map(p=>p.color));
    setCurrentAssetSet('new');
    for(const s of [full,empty,node])expect(drawsNewModel(s)).toBe(true);
    const fresh=newModelParts({structures:[full,node]});expect(fresh.boxes.length+fresh.shapes.length).toBe(closed.length+barrel.length);
  });
});
