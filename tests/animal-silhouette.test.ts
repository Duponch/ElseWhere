import * as THREE from 'three/webgpu';
import {describe, expect, it} from 'vitest';
import {buildBestiaryAnimal} from '../src/render/origami/bestiary-registry';
import {referenceSurfaceHit} from '../src/render/origami/bestiary-presentation';
import {animalMesh} from '../src/render/origami/animal-sculpt';

describe('faceted animal silhouettes',()=>{
  it('embeds every short limb in the sculpted torso and preserves the authored standing bind',()=>{
    for(const species of ['rat','iguana','tortoise','capybara','chinchilla','guinea-pig','squirrel','duck']){
      const root=buildBestiaryAnimal(species)!;
      try{
        root.updateMatrixWorld(true);
        const torso=root.children.find(animalMesh)!;
        for(const limb of root.userData.legs){
          if(!animalMesh(limb))throw Error('Expected a short single-piece limb');
          const bind=limb.userData.referenceBindLocalY as number;
          expect(bind,`${species} standing bind`).toBeGreaterThan(0);
          const p=limb.geometry.getAttribute('position');
          const top=limb.geometry.boundingBox!.max.y;
          const ring=new THREE.Vector3();
          let corners=0;
          for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-top)<1e-6){
            ring.add(new THREE.Vector3().fromBufferAttribute(p,i));
            corners++;
          }
          ring.divideScalar(corners);
          const point=torso.worldToLocal(limb.localToWorld(ring));
          const below=referenceSurfaceHit(THREE,torso.geometry,1,-1,point).point;
          const above=referenceSurfaceHit(THREE,torso.geometry,1,1,point).point;
          expect(point.y,`${species} root under the skin`).toBeGreaterThan(below.y);
          expect(point.y,`${species} root below the back`).toBeLessThan(above.y);
        }
      }finally{
        root.traverse(part=>{if(animalMesh(part))part.geometry.dispose();});
      }
    }
  });

  it('joins the raised neck to the cobra skull at the original head bind',()=>{
    const root=buildBestiaryAnimal('cobra')!;
    try{
      const neck=root.children.filter(animalMesh)[1]!,skull=root.userData.headGroup.children.find(animalMesh)!;
      neck.geometry.computeBoundingBox();
      const point=neck.geometry.boundingBox!.getCenter(new THREE.Vector3());
      // The upper section is shifted forward by the cervical curve.
      point.x=neck.geometry.boundingBox!.max.x*.55;
      point.y=neck.geometry.boundingBox!.max.y;
      skull.worldToLocal(neck.localToWorld(point));
      const lower=referenceSurfaceHit(THREE,skull.geometry,1,-1,point).point;
      const upper=referenceSurfaceHit(THREE,skull.geometry,1,1,point).point;
      expect(point.y).toBeGreaterThan(lower.y);
      expect(point.y).toBeLessThan(upper.y);
    }finally{
      root.traverse(part=>{if(animalMesh(part))part.geometry.dispose();});
    }
  });
});
