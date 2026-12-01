import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { PawnLayer } from '../src/render/PawnLayer';
import { WildlifeLayer } from '../src/render/WildlifeLayer';
import { PAWN_SURFACE } from '../src/render/actor-surface';
import { createStylizedSurfaceTexture } from '../src/render/stylized-surfaces';
import { createWorld } from '../src/sim/index';
import {ANIMAL_SPECIES_IDS} from '../src/sim/animal-species';
import {animalPresentationSpecies403} from '../src/render/wildlife-presentation-groups';
import {animalCombatCamp} from './scenarios/animal-combat';
import {actorFragmentTextureReader} from './helpers/actor-pigment-bindings';
import {GraphicsStyleContext,withGraphicsStyle} from '../src/render/graphics-style';
import {settlePreparedStrokes} from './fixtures/settle-prepared-strokes';

function hasPigmentSample(color:THREE.Node|null|undefined): boolean {
  let found = false;
  color?.traverse(node => { if ('isTextureNode' in node && node.isTextureNode) found = true; });
  return found;
}

test('actor texture switch preserves resident rigs and leaves plain color shaders free of pigment sampling', () => {
  const world=createWorld(42,32,32),pawns=new PawnLayer(),context=new GraphicsStyleContext();
  const wildlife=withGraphicsStyle(context,()=>new WildlifeLayer()),readTextures=actorFragmentTextureReader();
  try {
    pawns.setTexturesEnabled(false); // A saved preference may arrive before the first world.
    pawns.update(world, 1, true);
    const human = pawns.group.children[0] as THREE.Mesh;
    const humanGeometry = human.geometry, humanPlain = human.material as THREE.MeshStandardNodeMaterial;
    expect(hasPigmentSample(humanPlain.colorNode)).toBe(false);
    // Shared models retain real Source UVs even when their selected material
    // has no pigment sampling. Geometry presence no longer identifies style.
    const humanUv=humanGeometry.getAttribute('uv');expect(humanUv.itemSize).toBe(2);
    pawns.setTexturesEnabled(true);
    const humanTextured = human.material as THREE.MeshStandardNodeMaterial;
    expect(humanTextured).not.toBe(humanPlain);
    expect(hasPigmentSample(humanTextured.colorNode)).toBe(true);
    expect(human.geometry).toBe(humanGeometry);
    expect(human.geometry.getAttribute('uv')).toBe(humanUv);
    const poses = humanGeometry.getAttribute('aFrom');
    world.pawns.reverse(); pawns.update(world, 1, false);
    expect(human.material).toBe(humanTextured);
    expect(human.geometry.getAttribute('aFrom')).toBe(poses);
    pawns.setTexturesEnabled(false);
    expect(human.material).toBe(humanPlain);

    const animals = wildlife.mesh.children.filter(mesh => mesh.name.startsWith('Wild ')) as THREE.Mesh[];
    const residentSpecies=ANIMAL_SPECIES_IDS.filter(species=>animalPresentationSpecies403(species)===species);
    expect(animals).toHaveLength(residentSpecies.length);
    expect(animals.map(mesh=>mesh.name)).toEqual(residentSpecies.map(species=>`Wild ${species} — GPU rig`));
    const animalGeometry = animals.map(mesh => mesh.geometry);
    const animalTextured = animals.map(mesh => mesh.material as THREE.MeshStandardNodeMaterial);
    const shared=wildlife.sharedSurfaceStatus().species;
    expect(shared.map(rig=>rig.species)).toEqual(residentSpecies);
    wildlife.update(animalCombatCamp(),undefined,true);
    settlePreparedStrokes(context);
    const sources=wildlife.bodySurfaceBakeSources();
    expect(sources.length).toBeGreaterThan(0);
    for(const source of sources){
      expect(source.sourceMaterial.uuid).toBe(shared.find(rig=>rig.species===source.species)?.material);
      const mesh=animals.find(mesh=>mesh.name===`Wild ${source.species} — GPU rig`)!;
      expect(mesh.geometry).toBe(source.geometry);
      expect(readTextures(mesh,mesh.material as THREE.Material).filter(texture=>texture===source.pastelTexture)).toHaveLength(1);
    }
    const animalUv=animalGeometry.map(geometry=>geometry.getAttribute('uv'));
    expect(animalUv.every(uv=>uv.itemSize===2)).toBe(true);
    wildlife.setTexturesEnabled(false);
    const animalPlain = animals.map(mesh => mesh.material as THREE.MeshStandardNodeMaterial);
    expect(animalPlain.every(material => !hasPigmentSample(material.colorNode))).toBe(true);
    for(const source of sources){
      const mesh=animals.find(mesh=>mesh.name===`Wild ${source.species} — GPU rig`)!;
      expect(readTextures(mesh,mesh.material as THREE.Material)).not.toContain(source.pastelTexture);
    }
    animals.forEach((mesh, index) => {expect(mesh.material).not.toBe(animalTextured[index]);expect(mesh.geometry).toBe(animalGeometry[index]);expect(mesh.geometry.getAttribute('uv')).toBe(animalUv[index]);});
    wildlife.setTexturesEnabled(true);
    animals.forEach((mesh, index) => expect(mesh.material).toBe(animalTextured[index]));
    wildlife.setTexturesEnabled(false);
    animals.forEach((mesh, index) => expect(mesh.material).toBe(animalPlain[index]));
  } finally {
    pawns.dispose(); wildlife.dispose();context.dispose();
  }
});

test('the painted pawn torso contains broad visible tonal zones while keeping a neutral RGB shade', () => {
  const map = createStylizedSurfaceTexture();
  try {
    const data = map.image.data as Uint8Array, width = map.image.width as number, height = map.image.height as number;
    const tone = (x: number, y: number, z: number): number => {
      const u = Math.max(0, Math.min(1, (x + z * PAWN_SURFACE.depthShift) * PAWN_SURFACE.horizontalScale + .5));
      const v = Math.max(0, Math.min(1, y * PAWN_SURFACE.verticalScale + PAWN_SURFACE.verticalOffset));
      const pixel = (Math.round(v * (height - 1)) * width + Math.round(u * (width - 1))) * 4;
      expect(data[pixel]).toBe(data[pixel + 1]);
      expect(data[pixel]).toBe(data[pixel + 2]);
      return Math.max(PAWN_SURFACE.minShade, Math.min(PAWN_SURFACE.maxShade,
        (data[pixel]! / 255 - PAWN_SURFACE.grayPivot) * PAWN_SURFACE.grayGain + PAWN_SURFACE.grayBase));
    };
    // The torso is roughly x ±0.175, y 0.60–1.04, front z 0.11.
    const tones = [0.65, .75, .85, .95, 1].flatMap(y => [-.17, -.08, 0, .08, .17].map(x => tone(x, y, .11)));
    expect(Math.max(...tones) - Math.min(...tones)).toBeGreaterThan(.2);
    expect(Math.min(...tones)).toBeGreaterThan(.74);
    expect(Math.max(...tones)).toBeLessThanOrEqual(1.02);
  } finally { map.dispose(); }
});
