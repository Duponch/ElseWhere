import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { chunkParts, CHUNK_ITEMS } from '../src/render/chunk-presentation';
import { BoxBatches } from '../src/render/BoxBatches';
import { BoxMesh } from '../src/render/BoxMesh';
import { createChunkGeometry } from '../src/render/chunk-shape';
import { createChunkSurfacePaint } from '../src/render/chunk-surface-paint';
import type { Placement } from '../src/render/primitives';

// Independent recurrence and projection of the shader's deformed primitives;
// do not reuse the production CPU contact helper.
function contourVertices(part: Placement, geometry: THREE.BufferGeometry): THREE.Vector3[] {
  let state = part.key! | 0;
  const coefficients = Array.from({ length: 4 }, () => {
    state = Math.imul(state ^ (state >>> 16), 0x45d9f3b) + 1013904223 | 0;
    return Math.fround(((state >>> 0) / 0xffffffff - .5) * .05);
  });
  const positions = geometry.getAttribute('position'), c = Math.cos(part.ry!), s = Math.sin(part.ry!);
  return Array.from({ length: positions.count }, (_, i) => {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const radius = Math.max(.88, Math.min(1, .945 + x * coefficients[0]! + y * coefficients[1]!
      + z * coefficients[2]! + x * z * coefficients[3]!));
    return new THREE.Vector3(part.x + (x * c + z * s) * radius * part.sx!,
      part.y + y * radius * part.sy!, part.z + (z * c - x * s) * radius * part.sz!);
  });
}

test('one centered piece per fragment preserves deterministic variation and ground contact', () => {
  const large=createChunkGeometry();
  try {
  for (const item of CHUNK_ITEMS) {
    const slag=item==='slag-steel-chunk';
    const variants=Array.from({length:100},(_,i)=>chunkParts(i%10+2,Math.floor(i/10)+2,item));
    const shapes=variants.map(parts=>parts.map(p=>[p.sx,p.sy,p.sz,p.ry,p.x-Math.floor(p.x),p.z-Math.floor(p.z)]));
    expect(new Set(shapes.map(v=>JSON.stringify(v))).size).toBe(100);
    variants.forEach((parts,i)=>{
      expect(parts).toEqual(chunkParts(i%10+2,Math.floor(i/10)+2,item));
      expect(parts).toHaveLength(1);
      const [part]=parts;
      expect(part).toMatchObject({x:i%10+2,z:Math.floor(i/10)+2});
      let ground:number;
      if(slag){
        expect(part!.shape).toBeUndefined();
        expect(part!.sy!).toBeLessThan(part!.sz!);
        ground=part!.y-part!.sy!*.5;
      }else{
        expect(part!.shape).toBe('rounded-rock');
        expect(part!.key!).toBeGreaterThanOrEqual(0);
        expect(part!.sx).toBe(part!.sy);expect(part!.sy).toBe(part!.sz);
        expect(large.getAttribute('position').count/3).toBe(36);
        ground=Math.min(...contourVertices(part!,large).map(p=>p.y));
      }
      expect(ground).toBeGreaterThanOrEqual(0);expect(ground).toBeLessThan(.001);
    });
  }
  }finally{large.dispose();}
});

test('every facet has a finite paint chart and the mineral tile stays fully pigmented',()=>{
  for(const small of [false,true]){
    const geometry=createChunkGeometry(small),uv=geometry.getAttribute('uv');
    try{
      const corner=(i:number)=>new THREE.Vector2(uv.getX(i),uv.getY(i));
      for(let i=0;i<uv.count;i+=3){
        const a=corner(i),b=corner(i+1).sub(a),c=corner(i+2).sub(a);
        expect(Math.abs(b.cross(c))).toBeGreaterThan(.01);
      }
    }finally{geometry.dispose();}
  }
  const paint=createChunkSurfacePaint();
  try{
    const data=paint.image.data as Uint8Array;
    expect(data.length).toBe(64*64*4);
    for(let i=0;i<data.length;i+=4){
      expect(data[i]).toBeGreaterThan(180);
      expect(data[i]).toBeLessThan(255);
      expect(data[i+3]).toBe(255);
    }
  }finally{paint.dispose();}
});

test('variation retains both resident rock pipelines, contour buffers, normals and texture fallback', () => {
  const group=new THREE.Group(),batches=new BoxBatches();
  const fragments=(x:number)=>{
    const large=chunkParts(x,4,'marble-chunk')[0]!;
    return [large,{...large,z:5,key:-25,sx:.3,sy:.3,sz:.3}];
  };
  batches.set(group,'fragments',fragments(4));
  const rocks=['rounded-rock','small-rock'].map(suffix=>group.getObjectByName(`fragments:${suffix}`) as BoxMesh);
  const resident=rocks.map(rock=>({geometry:rock.geometry,material:rock.material,
    attributes:{...rock.geometry.attributes},matrix:rock.instanceMatrix,index:rock.geometry.index}));
  const first=Array.from(rocks[0]!.instanceMatrix.array.slice(0,16));
  try{
    const next=fragments(5);batches.set(group,'fragments',next);
    expect(rocks.reduce((sum,rock)=>sum+rock.activeCount,0)).toBe(next.length);
    expect(Array.from(rocks[0]!.instanceMatrix.array.slice(0,16))).not.toEqual(first);
    for(const [i,rock] of rocks.entries()){
      const saved=resident[i]!;
      expect(rock.geometry).toBe(saved.geometry);expect(rock.material).toBe(saved.material);
      expect(rock.geometry.index).toBe(saved.index);expect(rock.instanceMatrix).toBe(saved.matrix);
      expect(Object.keys(rock.geometry.attributes)).toEqual(Object.keys(saved.attributes));
      for(const [name,attribute] of Object.entries(saved.attributes))expect(rock.geometry.getAttribute(name)).toBe(attribute);
      expect(rock.castShadow).toBe(true);
      expect(rock.geometry.getAttribute('normal').count).toBe(rock.geometry.getAttribute('position').count);
      let samples=0;
      (rock.material as THREE.MeshStandardNodeMaterial).colorNode!.traverse(node=>{if('isTextureNode' in node && node.isTextureNode)samples++;});
      expect(samples).toBe(1);
    }
    batches.setTexturesEnabled(false);
    for(const rock of rocks){
      expect((rock.material as THREE.MeshStandardNodeMaterial).map).toBeNull();
      expect((rock.material as THREE.MeshStandardNodeMaterial).positionNode).not.toBeNull();
      let samples=0;
      (rock.material as THREE.MeshStandardNodeMaterial).colorNode!.traverse(node=>{if('isTextureNode' in node && node.isTextureNode)samples++;});
      expect(samples).toBe(0);
    }
    batches.setTexturesEnabled(true);rocks.forEach((rock,i)=>expect(rock.material).toBe(resident[i]!.material));
    batches.set(group,'fragments',[]);expect(rocks.map(rock=>rock.activeCount)).toEqual([0,0]);
  }finally{batches.dispose();}
});
