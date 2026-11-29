import {expect,test} from 'vitest';
import {applyCommand,createWorld,queryArea} from '../src/sim/index.ts';
import {dragMeasures} from '../src/render/drag-measurements';
import {cycleDrawStyle,drawStyleCategory,drawStyleCells,drawStyleEnd,readDrawStyleMemory,type DrawStyle} from '../src/ui/designator-draw-styles';
import {uninstallStrokeTargets} from '../src/ui/designator-uninstall';

const cell=(x:number,z:number)=>({x,z});
const raster=(style:DrawStyle,dx:number,dz:number)=>drawStyleCells(style,cell(3,3),cell(3+dx,3+dz),20,20).cells.map(i=>[i%20-3,Math.floor(i/20)-3]);

test('rectangles pleins et périmètres Core, sens inverse et largeur un',()=>{
  expect(raster('rectangle',-2,1)).toEqual([[-2,0],[-1,0],[0,0],[-2,1],[-1,1],[0,1]]);
  expect(raster('perimeter',3,2)).toEqual([[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[2,2],[1,2],[0,2],[0,1]]);
  expect(raster('perimeter',0,-3)).toEqual([[0,-3],[0,-2],[0,-1],[0,0]]);
  expect(raster('perimeter',-3,0)).toEqual([[-3,0],[-2,0],[-1,0],[0,0]]);
  expect(raster('perimeter',0,0)).toEqual([[0,0]]);
});

test('ligne sur l’axe majeur et ligne coudée cardinale depuis son milieu',()=>{
  expect(raster('line',-2,-2)).toEqual([[-2,0],[-1,0],[0,0]]);
  expect(raster('line',1,-3)).toEqual([[0,-3],[0,-2],[0,-1],[0,0]]);
  expect(raster('angled',3,3)).toEqual([[2,1],[1,1],[2,2],[1,0],[3,2],[0,0],[3,3]]);
  expect(raster('angled',1,-2)).toEqual([[0,-1],[0,0],[1,-1],[1,-2]]);
  expect(raster('angled',0,0)).toEqual([[0,0]]);
});

test.each(['oval','ring'] as const)('%s comparé à la définition Core sur tous les rapports de 1 à 33',style=>{
  // Oracle direct, huit voisins, sans recherche de bord ni symétrie partagée.
  const f=Math.fround;
  for(let w=1;w<=33;w++)for(let h=1;h<=33;h++){
    const inside=(x:number,z:number)=>{
      const square=(value:number)=>f(Math.pow(value,2));
      const ratio=f(w/h),radius=f(w/2+f(.4));
      return f(square(x-(w-1)/2)+square(f((z-(h-1)/2)*ratio)))<=square(radius);
    };
    const expected:number[]=[];
    for(let z=0;z<h;z++)for(let x=0;x<w;x++){
      if(!inside(x,z))continue;
      if(style==='ring'&&[-1,0,1].every(dz=>[-1,0,1].every(dx=>inside(x+dx,z+dz))))continue;
      expected.push(z*40+x);
    }
    expect(drawStyleCells(style,cell(w-1,h-1),cell(0,0),40,40).cells,`${w} × ${h}`).toEqual(expected);
  }
});

test('Ctrl, mesure de la forme brute et découpe à la frontière de carte',()=>{
  const from=cell(5,1),pointer=cell(1,1);
  expect(drawStyleEnd('line',from,pointer,true)).toBe(pointer);
  const end=drawStyleEnd('perimeter',from,pointer,true);
  expect(end).toEqual(cell(1,5));
  const clipped=drawStyleCells('perimeter',from,end,6,4);
  expect(clipped).toEqual({count:16,cells:[7,8,9,10,11,17,23,19,13]});
  expect(dragMeasures(from,end,false,true,clipped.count).map(m=>m.label)).toEqual(['5','5','16']);
});

test('ordre des catégories Core et mémoire validée indépendamment pour chaque famille',()=>{
  expect(drawStyleCategory('stockpile')).toBe(drawStyleCategory('growing'));
  expect(drawStyleCategory('home')).toBe(drawStyleCategory('allowed-shrink'));
  expect(drawStyleCategory('mine')).not.toBe(drawStyleCategory('deconstruct'));
  expect(drawStyleCategory('fence')).toBe(drawStyleCategory('barricade'));
  expect(drawStyleCategory('wall')).not.toBe(drawStyleCategory('hidden-conduit'));
  expect(drawStyleCategory('door')).toBeUndefined();
  expect(cycleDrawStyle('walls','line',-1)).toBe('ring');
  expect(cycleDrawStyle('plants','rectangle',1)).toBe('oval');
  expect(cycleDrawStyle('rectangle','rectangle',1)).toBe('rectangle');
  expect(readDrawStyleMemory('{"walls":"perimeter","conduits":"oval","floors":"oval","other":"line"}')).toEqual({walls:'perimeter',floors:'oval'});
});

test('le Worker pose le contour et conserve une seule zone ovale, avec validation avant écriture',()=>{
  const world=createWorld(42,20,20);
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];
  const from=cell(4,4),to=cell(10,8),cells=drawStyleCells('perimeter',from,to,20,20).cells;
  const wall={type:'build-line',kind:'wall',material:'wood',from,to,cells} as const;
  expect(applyCommand(world,{...wall,cells:[...cells,cells[0]!]}).ok).toBe(false);
  expect(world.jobs).toHaveLength(0);
  expect(applyCommand(world,wall)).toMatchObject({ok:true,affected:cells.length});
  expect(world.jobs.map(j=>j.z*20+j.x)).toEqual(cells);

  const fieldFrom=cell(4,11),fieldTo=cell(12,17);
  const field=drawStyleCells('oval',fieldFrom,fieldTo,20,20).cells;
  const growing={type:'area',action:'growing',from:fieldFrom,to:fieldTo,cells:field} as const;
  expect(queryArea(world,growing)).toMatchObject({ok:true,cells:field});
  expect(applyCommand(world,growing)).toMatchObject({ok:true,affected:field.length});
  expect(world.growingZones.map(zone=>zone.cells)).toEqual([field]);

  const opposite=cell(16,8),angle=drawStyleCells('angled',cell(12,4),opposite,20,20).cells;
  expect(applyCommand(world,{...wall,kind:'barricade',from:cell(12,4),to:opposite,cells:angle})).toMatchObject({ok:true,affected:angle.length});
  expect(world.jobs.filter(j=>j.kind==='barricade').map(j=>j.z*20+j.x)).toEqual(angle);
});

test('annuler et retirer un plan limité aux cases tracées',()=>{
  const world=createWorld(42,16,16);
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];
  const from=cell(3,3),to=cell(7,7),cells=drawStyleCells('perimeter',from,to,16,16).cells;
  expect(applyCommand(world,{type:'area',action:'plan',from,to})).toMatchObject({ok:true,affected:25});
  expect(applyCommand(world,{type:'area',action:'remove-plan',from,to,cells})).toMatchObject({ok:true,affected:16});
  expect(world.plans369?.plans.flatMap(plan=>plan.cells)).toEqual([68,69,70,84,85,86,100,101,102]);
  expect(applyCommand(world,{type:'build-line',kind:'wall',material:'wood',from,to,cells}).ok).toBe(true);
  expect(applyCommand(world,{type:'designate',kind:'wall',material:'wood',x:5,z:5}).ok).toBe(true);
  expect(applyCommand(world,{type:'area',action:'cancel',from,to,cells})).toMatchObject({ok:true,affected:16});
  expect(world.jobs.map(({x,z})=>({x,z}))).toEqual([cell(5,5)]);
});

test('zone autorisée et désinstallation emploient leurs commandes existantes',()=>{
  const world=createWorld(42,16,16);
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];
  const from=cell(3,3),to=cell(9,7),cells=drawStyleCells('oval',from,to,16,16).cells;
  expect(applyCommand(world,{type:'allowed-area-create',label:'Cour'}).ok).toBe(true);
  const areaId=world.allowedAreas!.at(-1)!.id;
  expect(applyCommand(world,{type:'allowed-area-paint',areaId,enabled:true,from,to,cells}).ok).toBe(true);
  expect(world.allowedAreas?.find(area=>area.id===areaId)?.cells).toEqual(cells);
  const id=world.nextId++;
  world.structures.push({id,kind:'bed',x:5,z:5,orientation:0,footprint:'standard',quality:'normal'});
  const removal=uninstallStrokeTargets(world,{from,to});
  expect(removal.commands.map(command=>command.targetId)).toEqual([id]);
  expect(applyCommand(world,removal.commands[0]!).ok).toBe(true);
});
