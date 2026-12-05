import {afterEach,expect,test} from 'vitest';
import * as THREE from 'three/webgpu';
import {createWorld} from '../src/sim/engine';
import type {Structure} from '../src/sim/types';
import {ITEM_SHAPES,createItemGeometry} from '../src/render/item-geometry';
import {ItemMeshAtlas} from '../src/render/item-mesh-atlas';
import {PROP_SHAPES,cylinderShape,taperShape} from '../src/render/new-assets/prop-shapes';
import {ModelBuilder,placeModel} from '../src/render/new-assets/model-builder';
import {NEW_MODEL_KINDS,newModelParts} from '../src/render/new-assets/catalog';
import {setCurrentAssetSet,parseAssetSet,withAssetSet} from '../src/render/asset-set';
import {buildFurniture} from '../src/render/FurnitureLayer';
import {newWallTrimParts} from '../src/render/new-assets/wall-trims';
import type {BoxBatches} from '../src/render/BoxBatches';
import type {Placement} from '../src/render/primitives';

afterEach(()=>setCurrentAssetSet('classic'));

test('the new primitives join the shared item vocabulary without raising its slot size',()=>{
  for(const shape of PROP_SHAPES)expect(ITEM_SHAPES).toContain(shape);
  const counts=ITEM_SHAPES.map(shape=>{const g=createItemGeometry(shape),n=g.index?.count??g.getAttribute('position').count;
    expect(g.getAttribute('normal').count).toBe(g.getAttribute('position').count);expect(g.getAttribute('uv')).toBeDefined();g.dispose();return [shape,n] as const;});
  const historical=Math.max(...counts.filter(([shape])=>!(PROP_SHAPES as readonly string[]).includes(shape)).map(([,n])=>n));
  for(const [shape,n] of counts)if((PROP_SHAPES as readonly string[]).includes(shape))expect(n,shape).toBeLessThanOrEqual(historical);
  expect(new ItemMeshAtlas().verticesPerSlot).toBe(historical);
});

test('authored cylinders and tapers pick the nearest resident primitive',()=>{
  expect(cylinderShape(8,1)).toBe('prop-cyl8');
  expect(cylinderShape(7,1)).toBe('prop-cyl8');
  expect(cylinderShape(6,.98)).toBe('prop-cyl6');
  expect(cylinderShape(12,1)).toBe('prop-cyl12');
  expect(cylinderShape(10,.8)).toBe('prop-cyl8-75');
  expect(cylinderShape(8,0)).toBe('prop-cone8');
  expect(cylinderShape(5,1.2)).toBe('prop-cyl6-133');
  expect(taperShape(1.02)).toBeUndefined();
  expect(taperShape(1.27)).toBe('prop-taper-125');
  expect(taperShape(.62)).toBe('prop-taper-60');
});

test('placement keeps the authored transform of every part in the world',()=>{
  const b=new ModelBuilder();
  b.box(.4,.2,.6,0x123456,{pos:[.3,.5,-.2],rot:[.3,-.4,.5]});
  b.cyl(.1,.2,.5,8,0x654321,{pos:[-.3,.25,.1],rot:[Math.PI/2,0,.2],mat:'metal'});
  const boxes:Placement[]=[],shapes:Placement[]=[];
  placeModel(b.parts,10,0,20,Math.PI/2,7,{stuff:undefined,lit:true},boxes,shapes);
  expect(boxes).toHaveLength(1);expect(shapes).toHaveLength(1);expect(shapes[0]!.shape).toBe('prop-cyl8-50');
  const world=new THREE.Matrix4().makeTranslation(10,0,20).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2));
  for(const [p,part] of [[boxes[0]!,b.parts[0]!],[shapes[0]!,b.parts[1]!]] as const){
    const expected=world.clone().multiply(part.matrix);
    const object=new THREE.Object3D();object.position.set(p.x,p.y,p.z);object.rotation.set(p.rx??0,p.ry??0,p.rz??0,'YXZ');object.scale.set(p.sx??1,p.sy??1,p.sz??1);object.updateMatrix();
    for(let i=0;i<16;i++)expect(object.matrix.elements[i]).toBeCloseTo(expected.elements[i]!,9);
    expect(p.targetId).toBe(7);
  }
});

test('unpowered machines darken their lights and screens; stone parts take the stuff colour',()=>{
  const b=new ModelBuilder();
  b.box(.5,.1,.5,0x52ff9b,{mat:'emissive'});b.box(.5,.5,.5,0xebe8df);b.box(.5,.5,.5,0x8c5e3a,{mat:'wood'});
  const lit:Placement[]=[],off:Placement[]=[],shapes:Placement[]=[];
  placeModel(b.parts,0,0,0,0,1,{stuff:0x777777,stuffColors:new Set([0xebe8df]),lit:true},lit,shapes);
  placeModel(b.parts,0,0,0,0,1,{stuff:0x777777,stuffColors:new Set([0xebe8df]),lit:false},off,shapes);
  expect(lit[0]!.color).toBe(0x52ff9b);expect(off[0]!.color).not.toBe(0x52ff9b);
  expect(lit[1]!.color).toBe(0x777777);expect(lit[2]!.color).not.toBe(0x8c5e3a);
  expect(off.slice(1)).toEqual(lit.slice(1));
});

test('the preference is a display choice that defaults to the historical models',()=>{
  expect(parseAssetSet(null)).toBe('classic');expect(parseAssetSet('new')).toBe('new');expect(parseAssetSet('bogus')).toBe('classic');
  const world=createWorld(3,24,24);
  world.structures=[{id:900,kind:'research-bench',x:8,z:8,orientation:0,footprint:'standard',material:'wood'} as Structure];
  expect(newModelParts(world).boxes).toHaveLength(0);
  const fresh=withAssetSet('new',()=>newModelParts(world));
  expect(fresh.boxes.length+fresh.shapes.length).toBeGreaterThan(20);
  for(const p of [...fresh.boxes,...fresh.shapes])expect(p.targetId).toBe(900);
  expect(NEW_MODEL_KINDS.has('research-bench')).toBe(true);
});

test('new fences link to the same neighbours and sandbags leave their historical batch',()=>{
  const world=createWorld(3,24,24);
  world.structures=[{id:910,kind:'fence',x:5,z:5,orientation:0,footprint:'standard',material:'wood'} as Structure,
    {id:911,kind:'fence',x:6,z:5,orientation:0,footprint:'standard',material:'wood'} as Structure,
    {id:912,kind:'fence',x:12,z:12,orientation:1,footprint:'standard',material:'wood'} as Structure,
    {id:913,kind:'sandbags',x:3,z:18,orientation:0,footprint:'standard',material:'cloth'} as Structure];
  const capture=()=>{const out=new Map<string,Placement[]>();buildFurniture(world,new THREE.Group(),false,{set:(_g:THREE.Group,key:string,items:Placement[])=>out.set(key,items)} as unknown as BoxBatches);return out;};
  const classic=capture();
  expect(classic.get('sandbags')!.length).toBeGreaterThan(0);
  const fresh=withAssetSet('new',capture);
  expect(fresh.get('sandbags')).toEqual([]);
  // The tapered bags are primitives of the shape batch.
  expect([...fresh.get('furniture')!,...fresh.get('furniture-shapes')!].filter(p=>p.targetId===913).length).toBeGreaterThan(6);
  // Linked pair: rails only towards each other (one side each, two heights).
  const rails=(id:number)=>fresh.get('furniture')!.filter(p=>p.targetId===id&&(p.sy??1)<.1&&Math.max(p.sx??1,p.sz??1)>.3);
  expect(rails(910).every(p=>p.x>5)).toBe(true);expect(rails(911).every(p=>p.x<6)).toBe(true);
  expect(rails(910)).toHaveLength(2);expect(rails(911)).toHaveLength(2);
  // Isolated post: short rails on both sides of the axis the historical
  // fences compute (x without any neighbour).
  expect(rails(912)).toHaveLength(4);expect(rails(912).every(p=>Math.abs(p.z-12)<1e-9)).toBe(true);
  expect(classic.get('furniture')!.some(p=>p.targetId===910)).toBe(true);
});

test('new conduits reach the same transmitters; wall appliances leave with the cut walls',()=>{
  const world=createWorld(3,24,24);
  world.structures=[{id:920,kind:'power-conduit',x:5,z:5,orientation:0,footprint:'standard'} as Structure,
    {id:921,kind:'power-conduit',x:5,z:6,orientation:0,footprint:'standard'} as Structure,
    {id:922,kind:'hidden-conduit',x:9,z:9,orientation:0,footprint:'standard'} as Structure,
    {id:923,kind:'cooler',x:14,z:14,orientation:0,footprint:'standard',material:'steel'} as Structure];
  const capture=(cutaway:boolean)=>{const out=new Map<string,Placement[]>();buildFurniture(world,new THREE.Group(),cutaway,{set:(_g:THREE.Group,key:string,items:Placement[])=>out.set(key,items)} as unknown as BoxBatches);return out;};
  const all=(m:Map<string,Placement[]>,id:number)=>[...m.get('furniture')??[],...m.get('furniture-shapes')??[]].filter(p=>p.targetId===id);
  const fresh=withAssetSet('new',()=>capture(false));
  // One cable towards the other conduit, along z, on each side.
  const cables=(id:number)=>all(fresh,id).filter(p=>p.shape==='prop-cyl6');
  expect(cables(920)).toHaveLength(1);expect(cables(920)[0]!.z).toBeGreaterThan(5);
  expect(cables(921)).toHaveLength(1);expect(cables(921)[0]!.z).toBeLessThan(6);
  expect(all(fresh,922)).toEqual([]);
  expect(all(fresh,923).length).toBeGreaterThan(4);
  expect(all(withAssetSet('new',()=>capture(true)),923)).toEqual([]);
});

test('wall relief follows the material, the cut and only real wall changes',()=>{
  const world=createWorld(3,24,24);
  const wall=(id:number,x:number,z:number,material:string)=>({id,kind:'wall',x,z,orientation:0,footprint:'standard',material}) as Structure;
  world.structures=[wall(930,4,4,'wood'),wall(931,5,4,'wood'),wall(932,8,8,'granite-blocks'),wall(933,12,12,'plasteel')];
  const full=newWallTrimParts(world,false);
  expect(newWallTrimParts(world,false)).toBe(full);
  const by=(parts:Placement[],id:number)=>parts.filter(p=>p.targetId===id);
  // The joint between the two timber cells is framed once (two face posts).
  const posts=(id:number)=>by(full,id).filter(p=>(p.sy??1)>2);
  expect(posts(930)).toHaveLength(2);expect(posts(931)).toHaveLength(4);
  expect(by(full,932).length).toBeGreaterThanOrEqual(15);
  expect(by(full,933).some(p=>p.color===0x52e8ff)).toBe(true);
  const cut=newWallTrimParts(world,true);
  expect(Math.max(...cut.map(p=>p.y+(p.sy??1)/2))).toBeLessThanOrEqual(0.72+1e-9);
  world.structures=[...world.structures,wall(934,13,12,'plasteel')];
  expect(newWallTrimParts(world,false)).not.toBe(full);
});

test('furniture builds route the new models and leave the historical set untouched',()=>{
  const world=createWorld(3,24,24);
  world.structures=[{id:900,kind:'research-bench',x:8,z:8,orientation:0,footprint:'standard',material:'wood'} as Structure,
    {id:901,kind:'stool',x:14,z:14,orientation:0,footprint:'standard',material:'wood'} as Structure];
  const capture=()=>{const out=new Map<string,Placement[]>();buildFurniture(world,new THREE.Group(),false,{set:(_g:THREE.Group,key:string,items:Placement[])=>out.set(key,items)} as unknown as BoxBatches);return out;};
  const classic=capture();
  expect(classic.has('furniture-shapes')).toBe(false);
  const classicResearch=classic.get('furniture')!.filter(p=>p.targetId===900);
  expect(classicResearch.length).toBeGreaterThan(0);
  const fresh=withAssetSet('new',capture);
  const newResearch=fresh.get('furniture')!.filter(p=>p.targetId===900);
  expect(newResearch).not.toEqual(classicResearch);
  expect(fresh.get('furniture-shapes')!.every(p=>(p.targetId===900||p.targetId===901)&&p.shape)).toBe(true);
  // Every structure now has a new model; the historical set is drawn again
  // unchanged once the preference returns to it.
  expect(classic.get('furniture')!.filter(p=>p.targetId===901).length).toBeGreaterThan(0);
  expect(fresh.get('furniture-shapes')!.some(p=>p.targetId===901)).toBe(true);
  expect(capture()).toEqual(classic);
});

test('created models show the real fuel, switch and sheet state of their structure',()=>{
  const base={orientation:0,footprint:'standard'} as const;
  const world={structures:[
    {...base,id:940,kind:'wall-torch',x:3,z:3,fuel:{ticks:200}} as unknown as Structure,
    {...base,id:941,kind:'wall-torch',x:6,z:3,fuel:{ticks:0}} as unknown as Structure,
    {...base,id:942,kind:'fueled-smithy',x:10,z:3,material:'steel',fuel:{ticks:300}} as unknown as Structure,
    {...base,id:943,kind:'fueled-smithy',x:10,z:8,material:'steel',fuel:{ticks:0}} as unknown as Structure,
    {...base,id:944,kind:'power-switch',x:3,z:8,power:{switchOn:true}} as unknown as Structure,
    {...base,id:945,kind:'power-switch',x:6,z:8,power:{switchOn:false}} as unknown as Structure,
    {...base,id:946,kind:'bedroll',x:3,z:12,material:'cloth'} as unknown as Structure]};
  const {boxes,shapes}=withAssetSet('new',()=>newModelParts(world));
  const of=(id:number)=>[...boxes,...shapes].filter(p=>p.targetId===id);
  // Flames only on the fuelled torch, embers and coal only in the fuelled smithy.
  expect(of(940).length).toBeGreaterThan(of(941).length);
  expect(of(942).length).toBeGreaterThan(of(943).length);
  // The switch lever leans the other way once open.
  const lever=(id:number)=>of(id).find(p=>Math.abs((p.sx??0)-.10)<1e-6&&Math.abs((p.sz??0)-.30)<1e-6)!;
  expect(lever(944).z).not.toBeCloseTo(lever(945).z,3);
  // The bedroll border takes the owner's sheet colour like the historical model.
  expect(of(946).some(p=>p.color===0x3e6f7a)).toBe(false);
  for(const kind of ['stool','bedroll','double-bedroll','flood-light','power-switch','hopper','flatscreen-television','megascreen-television','telescope','fueled-smithy','electric-crematorium','wall-torch','moisture-pump'] as const)expect(NEW_MODEL_KINDS.has(kind)).toBe(true);
});

test('every item has a new model in the new set; the historical geometry is unchanged',async()=>{
  const {ITEM_DEFINITIONS}=await import('../src/sim/items');
  const {itemGeometry}=await import('../src/render/item-presentation');
  const {NEW_ITEM_MODEL_IDS}=await import('../src/render/new-assets/item-models');
  const ids=(Object.keys(ITEM_DEFINITIONS) as (keyof typeof ITEM_DEFINITIONS)[]).filter(id=>!id.endsWith('-corpse')&&id!=='minified-tree');
  expect(ids.filter(id=>!NEW_ITEM_MODEL_IDS.has(id))).toEqual([]);
  const classic=itemGeometry('steel');
  const fresh=withAssetSet('new',()=>itemGeometry('steel'));
  expect(fresh).not.toEqual(classic);expect(fresh.length).toBeGreaterThan(0);
  expect(itemGeometry('steel')).toEqual(classic);
  // A dyed garment shows its own colour on the cloth, buttons stay gold.
  const red=withAssetSet('new',()=>itemGeometry('cloth-duster',1,undefined,undefined,0xb83c38));
  const near=(c:number|undefined,t:number)=>c!==undefined&&[16,8,0].every(s=>Math.abs((c>>s&255)-(t>>s&255))<=12);
  expect(red.some(p=>near(p.color,0xb83c38))).toBe(true);expect(red.some(p=>p.color===0xe3b448)).toBe(true);
  // Tilted parts carry their rotation order for offline portraits.
  expect(fresh.every(p=>p.rx===undefined&&p.rz===undefined||p.yxz===true)).toBe(true);
});

test('crops take the new plants in the new set, painted or plain; the old ones are unchanged',async()=>{
  const {cropGeometry}=await import('../src/render/CropLayer');
  const {RESIDENT_CROP_KINDS}=await import('../src/render/flora-presentation');
  for(const kind of RESIDENT_CROP_KINDS){
    const classic=cropGeometry(kind,true),again=cropGeometry(kind,true);
    expect(Array.from(again.getAttribute('position').array)).toEqual(Array.from(classic.getAttribute('position').array));
    for(const painted of [false,true]){
      const fresh=withAssetSet('new',()=>cropGeometry(kind,painted));
      expect(fresh.getAttribute('position').count).toBeGreaterThan(0);
      if(painted){expect(fresh.getAttribute('cropArtworkUv')).toBeDefined();expect(fresh.getAttribute('cropArtworkToneUv')).toBeDefined();}
      fresh.dispose();
    }
    classic.dispose();again.dispose();
  }
});

test('new trees fit the fixed tree atlas for every species and keep their slots after a later change',async()=>{
  const {TreeModels,TREE_MODEL_SPECIES}=await import('../src/render/models/TreeModels');
  const tree=(species:string)=>({id:7,kind:'tree',species,x:3,z:4,amount:1,growth:1}) as never;
  for(const set of ['classic','new'] as const){
    const library=withAssetSet(set,()=>new TreeModels());
    for(const species of TREE_MODEL_SPECIES)for(const variant of ['broadleaf','conical'] as const){
      const model=library.get(species,variant);
      // Placing after the option changed keeps the library's own composition.
      const placed=withAssetSet(set==='new'?'classic':'new',()=>model.place(tree(species),.3,1.1));
      expect(placed?.length).toBe(model.parts.length);
    }
    library.dispose();
  }
  const classic=withAssetSet('classic',()=>new TreeModels()),fresh=withAssetSet('new',()=>new TreeModels());
  expect(fresh.get('oak','broadleaf').parts.length).toBeGreaterThan(classic.get('oak','broadleaf').parts.length);
  classic.dispose();fresh.dispose();
});

test('wild plants take their new composition from the same primitives',async()=>{
  const {appendFlora}=await import('../src/render/flora-presentation');
  const world=createWorld(3,24,24);
  const count=(set:'classic'|'new',resource:object)=>withAssetSet(set,()=>{const p={trunks:[],crowns:[],cones:[],bushes:[],blades:[],cacti:[],fruit:[]};appendFlora(p,world,resource as never,0,1);return Object.values(p).reduce((n,a)=>n+a.length,0);});
  const berry={id:9,kind:'berries',x:2,z:2,amount:1,growth:1};
  const heal={id:10,kind:'healroot',x:3,z:2,amount:1,growth:1};
  expect(count('new',berry)).toBeGreaterThan(count('classic',berry));
  expect(count('new',heal)).toBeGreaterThan(count('classic',heal));
  for(const resource of [{id:11,kind:'rose',x:4,z:2,amount:1,growth:1},{id:12,kind:'tree',species:'chopped-stump',x:5,z:2,amount:1,growth:1},{id:13,kind:'wild-plant',species:'glowstool',x:6,z:2,amount:1,growth:1}])
    expect(count('new',resource)).toBeGreaterThan(count('classic',resource));
});

test('every animal species compiles from the kit in the new set, with its native limbs',async()=>{
  const {commonAnimalPresentationGeometry,origamiAnimalBodyCenter}=await import('../src/render/origami/animal-geometry');
  const {KIT_ANIMAL_SPECIES}=await import('../src/render/new-assets/animal-kit');
  const {ANIMAL_SPECIES}=await import('../src/sim/animal-species');
  const failures:string[]=[];
  for(const species of Object.keys(ANIMAL_SPECIES)){
    if(!KIT_ANIMAL_SPECIES.has(species)&&!['hare','snow-hare','deer','muffalo','gazelle','dromedary','red-fox'].includes(species)){failures.push(`${species}: no recipe`);continue;}
    try{
      const geometry=withAssetSet('new',()=>commonAnimalPresentationGeometry(2,species));
      if(!geometry||!(geometry.index?.count??geometry.getAttribute('position').count))failures.push(`${species}: empty`);
      geometry?.dispose();
      const center=withAssetSet('new',()=>origamiAnimalBodyCenter(species));if(!(center!>0))failures.push(`${species}: centre ${center}`);
    }catch(error){failures.push(`${species}: ${(error as Error).message}`);}
  }
  expect(failures).toEqual([]);
});

test('mechanoids keep their parts, bones and the resident box limit in the new set',async()=>{
  const {SCYTHER_VISUAL_PARTS,SCYTHER_MAX_VISUAL_BOXES}=await import('../src/render/scyther-geometry');
  const {LANCER_VISUAL_PARTS,PIKEMAN_VISUAL_PARTS}=await import('../src/render/ranged-mech-geometry');
  const {newMechParts}=await import('../src/render/new-assets/mech-models');
  for(const parts of [SCYTHER_VISUAL_PARTS,LANCER_VISUAL_PARTS,PIKEMAN_VISUAL_PARTS]){
    const fresh=newMechParts(parts);
    expect(fresh.length).toBeLessThanOrEqual(SCYTHER_MAX_VISUAL_BOXES);
    expect(new Set(fresh.map(p=>`${p.part}:${p.bone}`))).toEqual(new Set(parts.map(p=>`${p.part}:${p.bone}`)));
    expect(fresh.some(p=>p.color===0xff3b30||p.color===0xff4c42)).toBe(true);
  }
});

test('held weapons take the reference palette only in the new set',async()=>{
  const {newHeldWeaponColor}=await import('../src/render/new-assets/held-weapons');
  expect(newHeldWeaponColor(0x5596bf)).toBe(0x52f2ff);
  expect(newHeldWeaponColor(0x725740)).toBe(0x6b472b);
  expect(newHeldWeaponColor(0x667277)).toBe(0x454e59);
  const {origamiHumanParts}=await import('../src/render/origami/human-geometry');
  const classic=origamiHumanParts().filter(p=>p.id.startsWith('weapon-')).map(p=>p.color);
  const fresh=withAssetSet('new',()=>origamiHumanParts().filter(p=>p.id.startsWith('weapon-')).map(p=>p.color));
  expect(fresh.length).toBe(classic.length);expect(fresh).not.toEqual(classic);
});

test('construction ghosts of new models preview their round pieces as blocks',async()=>{
  const {constructionGhostParts}=await import('../src/render/construction-preview-parts');
  const world=createWorld(3,24,24);
  for(const kind of ['stool','research-bench','mini-turret','electric-crematorium'] as const){
    const parts=withAssetSet('new',()=>constructionGhostParts(world,[{kind,x:8,z:8,orientation:0,material:'steel'} as never]));
    expect(parts.boxes.length).toBeGreaterThan(0);
    expect(parts.boxes.some(p=>String((p as {shape?:unknown}).shape??'').startsWith('prop-'))).toBe(false);
  }
});

test('the designer kit gets every animal in its rest pose, as the game compiles it',async()=>{
  const {animalRestMeshes}=await import('../src/dev/asset-catalog-animal-rest');
  const {commonAnimalPresentationGeometry}=await import('../src/render/origami/animal-geometry');
  const {animalPresentationSpecies403}=await import('../src/render/wildlife-presentation-groups');
  const {animalParts}=await import('../src/render/animal-shape');
  const {ANIMAL_SPECIES_IDS}=await import('../src/sim/animal-species');
  const wrong:string[]=[];
  for(const set of ['classic','new'] as const)for(const species of ANIMAL_SPECIES_IDS){
    const meshes=withAssetSet(set,()=>animalRestMeshes(species));
    if(!meshes?.length){wrong.push(`${set} ${species}: aucun maillage`);continue;}
    const box=new THREE.Box3();
    for(const {mesh,matrix} of meshes){const placed=mesh.geometry.clone().applyMatrix4(matrix);placed.computeBoundingBox();box.union(placed.boundingBox!);placed.dispose();mesh.geometry.dispose();}
    // The resident rig's compiled triangles hold the same rest pose (the
    // species drawn with another's model keeps its own adult size).
    const shown=animalPresentationSpecies403(species),compiled=withAssetSet(set,()=>commonAnimalPresentationGeometry(1,shown,false));
    if(!compiled){wrong.push(`${set} ${species}: pas de géométrie du jeu`);continue;}
    compiled.computeBoundingBox();
    const ratio=animalParts(species)[0]!.size[2]/animalParts(shown)[0]!.size[2];
    const game=compiled.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(ratio),size=box.getSize(new THREE.Vector3());
    if(size.distanceTo(game)>.01*game.length())wrong.push(`${set} ${species}: ${size.toArray().map(v=>v.toFixed(2))} contre ${game.toArray().map(v=>v.toFixed(2))}`);
  }
  expect(wrong).toEqual([]);
});
