import {expect,test,vi} from 'vitest';
import * as THREE from 'three/webgpu';
vi.mock('../src/render/origami/reference-resident-paint-library',async original=>{
 const actual=await original<typeof import('../src/render/origami/reference-resident-paint-library')>(),stub=await import('./fixtures/reference-paint-bake-stub');
 return {...actual,bakeResidentPaintToSink:stub.stubResidentPaintToSink};
});
import {WildlifeLayer} from '../src/render/WildlifeLayer';
import {GraphicsStyleContext,withGraphicsStyle} from '../src/render/graphics-style';
import {DEFAULT_GRAPHICS_STYLE_PREFERENCES} from '../src/ui3d/native-preferences';
import {withAssetSet} from '../src/render/asset-set';
import {animalPresentationSpecies} from '../src/render/animal-presentation-species';
import {wildlifePresentationGroups} from '../src/render/wildlife-presentation-groups';
import {commonAnimalPresentationGeometry} from '../src/render/origami/animal-geometry';
import {animalCombatCamp} from './scenarios/animal-combat';

// The historical set draws chickens with the turkey's model and geese with
// the duck's; the new set gives both their own model, rig and group. The
// World and the groups the Worker reads keep the historical classification.
test('the new asset set draws chickens and geese with their own models',()=>{
 expect(withAssetSet('classic',()=>[animalPresentationSpecies('chicken'),animalPresentationSpecies('goose')])).toEqual(['turkey','duck']);
 expect(withAssetSet('new',()=>[animalPresentationSpecies('chicken'),animalPresentationSpecies('goose')])).toEqual(['chicken','goose']);
 for(const [bird,host] of [['chicken','turkey'],['goose','duck']] as const){
  const own=withAssetSet('new',()=>commonAnimalPresentationGeometry(1,bird,false))!,other=withAssetSet('new',()=>commonAnimalPresentationGeometry(1,host,false))!;
  own.computeBoundingBox();other.computeBoundingBox();
  expect(own.getAttribute('position').count,bird).toBeGreaterThan(0);
  expect(own.boundingBox!.equals(other.boundingBox!),bird).toBe(false);
 }
 const world=animalCombatCamp(),base=world.wildlife!.animals[0]!;
 world.wildlife!.animals=[{...structuredClone(base),id:900,species:'chicken'},{...structuredClone(base),id:901,species:'goose'},{...structuredClone(base),id:902,species:'turkey'}];
 world.piles=[];
 const before=structuredClone(world);
 const kinds=(set:'classic'|'new')=>[...wildlifePresentationGroups(world,undefined,world.piles,species=>animalPresentationSpecies(species,set))].map(([species,rows])=>[species,rows.map(a=>a.id)]);
 expect(kinds('classic')).toEqual([['turkey',[900,902]],['duck',[901]]]);
 expect(kinds('new')).toEqual([['chicken',[900]],['goose',[901]],['turkey',[902]]]);
 // The Worker's default classification is unchanged.
 expect([...wildlifePresentationGroups(world).keys()]).toEqual(['turkey','duck']);
 expect(world).toEqual(before);
});

test.each(['classic','new'] as const)('the wildlife layer builds the rigs of the %s set once',set=>{
 const context=new GraphicsStyleContext({...DEFAULT_GRAPHICS_STYLE_PREFERENCES,style:'origami',impasto:0,wear:0});
 const paint=vi.spyOn(context,'flushPaint').mockImplementation(()=>{});
 let layer:WildlifeLayer|undefined;
 try{
  layer=withAssetSet(set,()=>withGraphicsStyle(context,()=>new WildlifeLayer()));
  const rigs=(Reflect.get(layer,'rigs') as {species:string;mesh:THREE.Mesh<THREE.InstancedBufferGeometry>}[]).map(rig=>rig.species);
  expect(rigs.includes('chicken'),set).toBe(set==='new');expect(rigs.includes('goose'),set).toBe(set==='new');
  expect(rigs).toContain('turkey');expect(rigs).toContain('duck');
 }finally{layer?.dispose();context.dispose();paint.mockRestore();}
},120000);
