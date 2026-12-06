import {expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine';
import type {Job,Resource,World} from '../src/sim/types';
import {DesignationIconLayer,type DesignationTreeLookup} from '../src/render/DesignationIconLayer';

function fixture():World {
  const world=createWorld(306,16,16);
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));
  world.resources=[];world.structures=[];world.jobs=[];world.piles=[];world.stockpiles=[];world.growingZones=[];delete world.roofing;
  return world;
}
const tree=(world:World,x:number,z:number,extra:Partial<Resource>={}):Resource=>({id:world.nextId++,kind:'tree',x,z,amount:1,growth:1,growthTick:world.tick,...extra});
const job=(world:World,kind:Job['kind'],x:number,z:number):Job=>({id:world.nextId++,kind,x,z,orientation:0,footprint:'standard',
  status:'pending',reservedBy:null,progress:0,escrow:{wood:0,food:0}});
const drawn=(layer:DesignationIconLayer)=>{
  const geometry=layer.mesh.geometry,count=geometry.instanceCount;
  return {positions:Array.from(geometry.getAttribute('designationPosition').array.slice(0,count*3)),icons:Array.from(geometry.getAttribute('designationIcon').array.slice(0,count))};
};
/** What a layer that lists every resource at every call draws for this World. */
const listed=(world:World,preview?:readonly number[])=>{
  const layer=new DesignationIconLayer(()=>undefined);
  if(preview)layer.updatePreview(world,'chop',preview);else layer.update(world);
  return drawn(layer);
};
/** The scene's index: the last tree of a cell in the order of the World. The
 * resources are then frozen as a published World's are, with their listings counted. */
function publish(world:World):{treeAt:DesignationTreeLookup;asked:number[];listings:()=>number} {
  let listings=0;
  const resources=[...world.resources];
  Object.defineProperty(resources,'filter',{value(this:Resource[],...args:Parameters<Resource[]['filter']>){listings++;return Array.prototype.filter.apply(this,args);}});
  world.resources=Object.freeze(resources) as Resource[];
  const byCell=new Map(resources.flatMap(r=>r.kind==='tree'?[[r.z*world.width+r.x,r] as const]:[])),asked:number[]=[];
  return {treeAt:cell=>{asked.push(cell);return byCell.get(cell);},asked,listings:()=>listings};
}

function grove():World {
  const world=fixture();
  world.resources=[tree(world,2,2,{species:'oak',growth:.4}),tree(world,5,2),{...tree(world,7,2),kind:'berries'},
    // Two rows on one cell: the last one is the tree a listing keeps.
    tree(world,9,2,{species:'oak',growth:.2}),tree(world,9,2,{species:'poplar',growth:.9}),
    tree(world,3,6,{species:'pine',growth:.7}),tree(world,11,6)];
  world.jobs=[job(world,'chop',2,2),job(world,'chop',5,2),job(world,'chop',9,2),job(world,'extract-tree',3,6),
    // A mark whose tree is gone, and marks that never read a tree.
    job(world,'chop',13,13),job(world,'mine',1,1),job(world,'harvest',7,2)];
  return world;
}

test('felling marks drawn through the tree index equal those of a listing, during and after the application',()=>{
  const world=grove(),expected=listed(world);
  expect(new Set(expected.positions.filter((_,index)=>index%3===1)).size).toBeGreaterThan(3);
  const layer=new DesignationIconLayer(()=>undefined),index=publish(world);
  // The application: the index answers for every marked tree cell, nothing is listed.
  layer.adoptTrees(world,index.treeAt);layer.update(world,undefined,index.treeAt);
  expect(drawn(layer)).toEqual(expected);expect(index.listings()).toBe(0);
  expect([...new Set(index.asked)].sort((a,b)=>a-b)).toEqual([2*16+2,2*16+5,2*16+9,6*16+3,13*16+13]);
  // Later calls for the same World (a frame, a preview) have no index: the answers are kept.
  const asked=index.asked.length;
  layer.update(world);expect(drawn(layer)).toEqual(expected);
  expect(index.asked).toHaveLength(asked);expect(index.listings()).toBe(0);
  // A mark on a cell never asked before lists the trees once, then no more.
  const listings=(run:()=>void)=>{const from=index.listings();run();return index.listings()-from;};
  world.jobs=[...world.jobs,job(world,'chop',11,6)];
  expect(listings(()=>layer.update(world))).toBe(1);expect(drawn(layer)).toEqual(listed(world));
  world.jobs=[...world.jobs,job(world,'chop',4,4)];
  expect(listings(()=>layer.update(world))).toBe(0);expect(drawn(layer)).toEqual(listed(world));
  // The preview of the felling tool reads the same trees.
  const cells=[2*16+5,6*16+11,2*16+7];
  layer.updatePreview(world,'chop',cells);expect(drawn(layer)).toEqual(listed(world,cells));
});

test('the next World replaces every kept tree: felled, grown or new ones follow',()=>{
  const world=grove(),layer=new DesignationIconLayer(()=>undefined),first=publish(world);
  layer.adoptTrees(world,first.treeAt);layer.update(world,undefined,first.treeAt);
  const before=drawn(layer);
  // The oak grew, the poplar was felled (the older row of its cell remains), a tree appeared under the stale mark.
  const next={...world,resources:world.resources.flatMap(r=>r.species==='poplar'?[]:[r.species==='oak'&&r.growth===.4?{...r,growth:.95}:r]).concat(tree(world,13,13,{species:'pine',growth:.5}))};
  const expected=listed(next);expect(expected).not.toEqual(before);
  const second=publish(next);
  layer.adoptTrees(next,second.treeAt);layer.update(next,undefined,second.treeAt);
  expect(drawn(layer)).toEqual(expected);expect(second.listings()).toBe(0);expect(first.asked.length).toBeGreaterThan(0);
  layer.update(next);expect(drawn(layer)).toEqual(expected);expect(second.listings()).toBe(0);
  // The former World applied again is read again, not answered from the kept rows.
  layer.adoptTrees(world,first.treeAt);layer.update(world,undefined,first.treeAt);
  expect(drawn(layer)).toEqual(before);
});

test('a World whose resources may still change is listed at every call',()=>{
  const world=grove(),layer=new DesignationIconLayer(()=>undefined);
  const asked:number[]=[],treeAt:DesignationTreeLookup=cell=>{asked.push(cell);return undefined;};
  layer.adoptTrees(world,treeAt);layer.update(world,undefined,treeAt);
  expect(drawn(layer)).toEqual(listed(world));expect(asked).toEqual([]);
  world.resources.push(tree(world,13,13,{species:'oak',growth:1}));
  layer.update(world);expect(drawn(layer)).toEqual(listed(world));
  // Without an index the layer keeps nothing, frozen or not.
  const frozen=publish(world);
  layer.adoptTrees(world,undefined);layer.update(world);
  expect(drawn(layer)).toEqual(listed(world));expect(frozen.listings()).toBeGreaterThan(0);
});
