import * as THREE from 'three/webgpu';
import {expect, it} from 'vitest';
import {ORIGAMI_ANIMAL_REFERENCES, ORIGAMI_ANIMAL_SPECIES, commonAnimalPresentationGeometry, origamiAnimalPresentationGeometry} from '../src/render/origami/animal-geometry';
import {buildOrigamiAnimalPresentation} from '../src/render/origami/animal-presentation';
import {animalMesh} from '../src/render/origami/animal-sculpt';
import {extendAnimalNeck, isAnimalNeckBase} from '../src/render/origami/animal-silhouette-neck';
import {referenceSurfaceHit} from '../src/render/origami/bestiary-presentation';
import {buildBestiaryAnimal} from '../src/render/origami/bestiary-registry';

it('retains the three sculpted insectoids and their paper eyes in the product geometry', () => {
  for (const [species, bodyTriangles, wearTriangles] of [
    ['megascarab',196,672], ['spelopede',172,568], ['megaspider',172,572],
  ] as const) {
    const body = origamiAnimalPresentationGeometry(1,species)!;
    const wear = body.userData.origamiWear as THREE.BufferGeometry;
    try {
      const eye = body.getAttribute('eyeMark');
      const marks = Array.from({length:eye.count},(_,i)=>eye.getX(i));
      expect(marks.filter(mark=>mark===0)).toHaveLength(12);
      expect(marks.filter(mark=>mark===1)).toHaveLength(24);
      expect(body.getAttribute('position').count / 3).toBe(bodyTriangles);
      expect(wear.getAttribute('position').count / 3).toBe(wearTriangles);
    } finally {
      body.dispose();
      wear.dispose();
    }
  }
});

it('shares the diagonal of every animal wear quad without changing any submitted corner', () => {
  for (const species of ORIGAMI_ANIMAL_SPECIES) {
    const body = commonAnimalPresentationGeometry(1,species,true)!;
    const wear = body.userData.origamiWear as THREE.BufferGeometry;
    try {
      const index = wear.getIndex()!;
      const attributes = ['position','normal','animalPart','animalPaint','bindPivot','uv'].map(name=>wear.getAttribute(name));
      const streams = [wear.userData.referenceWearBasePositions,wear.userData.referenceWearExpandDirections] as Float32Array[];
      expect(index.count,species).toBe(attributes[0]!.count);
      let different = 0;
      for (let i=0;i<index.count;i++) {
        const source = index.getX(i);
        if (source===i) continue;
        for (const attribute of attributes)for (let c=0;c<attribute.itemSize;c++) {
          if (!Object.is(attribute.getComponent(i,c),attribute.getComponent(source,c))) different++;
        }
        for (const stream of streams)for (let c=0;c<3;c++) {
          if (!Object.is(stream[i*3+c],stream[source*3+c])) different++;
        }
      }
      expect(different,species).toBe(0);
    } finally {
      body.userData.origamiLines?.dispose();
      body.dispose();
      wear.dispose();
    }
  }
});

it('buries the base of each long neck in its shoulder and keeps both render streams attached', () => {
  const separate = [
    'gazelle','alpaca','deer','elk','dromedary','donkey','caribou','horse',
    'thrumbo','ostrich','emu','cassowary','turkey','duck',
  ];
  const fused = ['ibex','goat','boomalope'];
  for (const species of [...separate,...fused]) {
    const reference = ORIGAMI_ANIMAL_REFERENCES[species];
    const root = reference ? buildOrigamiAnimalPresentation(reference) : buildBestiaryAnimal(species)!;
    if (reference) extendAnimalNeck(species,root);
    const body = origamiAnimalPresentationGeometry(1,species)!;
    const wear = body.userData.origamiWear as THREE.BufferGeometry;
    const lines = body.userData.origamiLines as THREE.BufferGeometry | undefined;
    try {
      const torso = root.children.find(animalMesh)!;
      const head = root.userData.headGroup as THREE.Group;
      const neck = head.children.filter(animalMesh).find(part=>part.userData.referenceNeckBase)!;
      expect(neck.geometry.getAttribute('position').count,species).toBe(36);
      const p = neck.geometry.getAttribute('position');
      const scale = body.userData.origamiReferenceScale as number;
      const floor = body.userData.origamiReferenceFloor as number;
      const corners = new Map<string,THREE.Vector3>();
      for (let i=0;i<p.count;i++) {
        const point = new THREE.Vector3().fromBufferAttribute(p,i);
        if (!isAnimalNeckBase(neck.userData.referenceNeckBase,point)) continue;
        const world = neck.localToWorld(point);
        const sample = torso.worldToLocal(world.clone());
        const back = referenceSurfaceHit(THREE,torso.geometry,0,-1,sample).point;
        const front = referenceSurfaceHit(THREE,torso.geometry,0,1,sample).point;
        expect(sample.x,species).toBeGreaterThan(back.x);
        expect(sample.x,species).toBeLessThan(front.x);
        corners.set(sample.toArray().join('/'),new THREE.Vector3(-world.z*scale,(world.y-floor)*scale,world.x*scale));
      }
      expect(corners.size,species).toBe(fused.includes(species)?2:4);

      const position = body.getAttribute('position'), bones = body.getAttribute('boneId');
      const pivot = body.getAttribute('bindPivot');
      const part = body.getAttribute('animalPart'), headOwners = new Set<number>();
      const point = new THREE.Vector3(), joint = head.getWorldPosition(new THREE.Vector3());
      joint.set(-joint.z*scale,(joint.y-floor)*scale,joint.x*scale);
      for (let i=0;i<position.count;i++) {
        if (bones.getX(i)!==3) continue;
        expect(point.fromBufferAttribute(pivot,i).distanceTo(joint),species).toBeLessThan(1e-6);
        headOwners.add(part.getY(i));
      }
      for (const corner of corners.values()) {
        let attached = false;
        for (let i=0;i<position.count;i++) {
          if (point.fromBufferAttribute(position,i).distanceToSquared(corner)>1e-10) continue;
          expect(bones.getX(i),species).toBe(0);
          expect(point.fromBufferAttribute(pivot,i).distanceTo(joint),species).toBeLessThan(1e-6);
          expect(headOwners.has(part.getY(i)),species).toBe(true);
          attached = true;
        }
        expect(attached,species).toBe(true);
      }
      const wearBase = wear.userData.referenceWearBasePositions as Float32Array;
      const wearBones = wear.getAttribute('boneId');
      expect([...corners.values()].some(corner=>{
        for (let i=0;i<wearBones.count;i++) {
          if (wearBones.getX(i)===0 && point.fromArray(wearBase,i*3).distanceTo(corner)<.0023*scale) return true;
        }
        return false;
      }),species).toBe(true);
    } finally {
      root.traverse(part=>{if(animalMesh(part))part.geometry.dispose();});
      body.dispose();
      wear.dispose();
      lines?.dispose();
    }
  }
});
