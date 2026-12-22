import {expect,test} from 'vitest';
import {applyCommand} from '../src/sim/engine';
import {strokeOfCells} from '../src/sim/designation-stroke';
import {miniTurretRadiusCells} from '../src/sim/mini-turret-presentation';
import {orbitalBeaconCells} from '../src/sim/orbital-rules';
import {SUN_LAMP_DISPLAY_RADIUS} from '../src/sim/sun-lamp';
import {storagePreset} from '../src/ui/storage-presets';
import {buildingGuides,GUIDE_COLORS,hasBuildingGuides} from '../src/render/building-guides';
import {FacilityLinkLayer} from '../src/render/FacilityLinkLayer';
import {workPlacementWarning} from '../src/ui/work-placement-warning';
import {reconcileTemperature} from '../src/sim/temperature';
import {newPowerState} from '../src/sim/power-rules';
import type {Structure,StructureKind,World} from '../src/sim/types';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction';
import {roomCamp} from './scenarios/rooms';

const place=(w:World,kind:StructureKind,x:number,z:number,orientation:0|1|2|3=0)=>buildingGuides(w,{kind,x,z,orientation});
const select=(w:World,s:Structure)=>buildingGuides(w,{kind:s.kind,x:s.x,z:s.z,orientation:s.orientation??0,structure:s});
const reach=(w:World,cells:readonly number[],x:number)=>Math.max(...cells.map(i=>Math.abs(i%w.width-x)));

test('turrets, mortars and radius buildings draw the ranges of their Core defs',()=>{
  const w=deconstructionCamp(0,120),at=60;
  const reaches=(kind:StructureKind)=>place(w,kind,at,at).contours.filter(c=>c.cells.length>1).map(c=>reach(w,c.cells,at));
  expect(reaches('mini-turret')).toEqual([28]);
  expect(reaches('autocannon-turret')).toEqual([32,8]);
  expect(reaches('uranium-slug-turret')).toEqual([45,11]);
  expect(reaches('foam-turret')).toEqual([19]);
  expect(reaches('rocket-swarm-turret')).toEqual([29]);
  expect(reaches('firefoam-popper')).toEqual([9]);
  expect(reaches('ied-antigrain')).toEqual([14]);
  // A mortar shows its dead zone once built, nothing under the cursor.
  expect(reaches('mortar')).toEqual([]);
  expect(select(w,fixtureBuilding(w,'mortar',at,at) as Structure).contours.filter(c=>c.cells.length>1).map(c=>reach(w,c.cells,at))).toEqual([29]);
  // The glow ring is a placement aid only.
  expect(place(w,'standing-lamp',at,at).contours[0]!.color).toBe(GUIDE_COLORS.light);
  expect(select(w,fixtureBuilding(w,'standing-lamp',at,at) as Structure).contours).toEqual([]);
  expect(hasBuildingGuides('standing-lamp',false)).toBe(false);expect(hasBuildingGuides('wall',true)).toBe(false);
});

test('a heater outlines the closed room it would warm, a cooler the rooms of its two faces',()=>{
  const w=roomCamp();const roof:number[]=[];
  for(let z=11;z<20;z++)for(let x=11;x<20;x++)roof.push(z*w.width+x);
  w.roofing={...(w.roofing??{noRoof:[]}),constructed:roof} as NonNullable<World['roofing']>;
  reconcileTemperature(w);
  const warm=place(w,'heater',12,12).contours;
  expect(warm).toHaveLength(1);expect(warm[0]!.color).toBe(GUIDE_COLORS.hot);
  expect(warm[0]!.cells).toHaveLength(36);expect(warm[0]!.cells).not.toContain(12*w.width+17);
  expect(place(w,'passive-cooler',17,12).contours[0]!.color).toBe(GUIDE_COLORS.cold);
  expect(place(w,'heater',3,3).contours).toEqual([]);
  // In the wall between the two rooms: one face each; in an outer wall, one room.
  const between=place(w,'cooler',15,12,1).contours;
  expect(between.map(c=>c.color)).toEqual([GUIDE_COLORS.hot,GUIDE_COLORS.cold]);
  expect(between[0]!.cells).toContain(12*w.width+14);expect(between[1]!.cells).toContain(12*w.width+16);
  expect(place(w,'cooler',10,12,1).contours.map(c=>c.color)).toEqual([GUIDE_COLORS.cold]);
});

test('a pen marker outlines the ground its planned fence would close, and nothing when it leaks',()=>{
  const w=deconstructionCamp(0,32);
  for(let x=5;x<=9;x++)for(let z=5;z<=9;z++)if(x===5||x===9||z===5||z===9)
    if(x===9&&z===7)w.jobs.push({id:w.nextId++,kind:'fence',x,z,orientation:0} as World['jobs'][number]);else fixtureBuilding(w,'fence',x,z);
  expect([...place(w,'pen-marker',7,7).contours[0]!.cells].sort((a,b)=>a-b)).toEqual([6,7,8].flatMap(z=>[6,7,8].map(x=>z*w.width+x)));
  w.jobs=[];expect(place(w,'pen-marker',7,7).contours).toEqual([]);
});

test('facility links follow the count, the nearest first, and show in red what a placement supplants',()=>{
  const w=deconstructionCamp(0,32),bed=fixtureBuilding(w,'bed',10,10) as Structure;
  const far=fixtureBuilding(w,'dresser',14,10) as Structure;
  expect(select(w,bed).links).toHaveLength(1);expect(select(w,far).links).toHaveLength(1);
  const nearer=place(w,'dresser',12,10).links;
  expect(nearer.filter(l=>l.inactive)).toHaveLength(1);expect(nearer.filter(l=>!l.inactive)).toHaveLength(1);
  // Farther than the one already linked: no link at all.
  expect(place(w,'dresser',15,10).links).toEqual([]);
  expect(place(w,'end-table',20,20).links).toEqual([]);
  const hospital=fixtureBuilding(w,'hospital-bed',22,22) as Structure,monitor=fixtureBuilding(w,'vitals-monitor',23,22) as Structure;
  monitor.power=newPowerState('vitals-monitor');
  // Without power the monitor stays linked, in red.
  expect(select(w,hospital).links).toEqual([expect.objectContaining({inactive:true})]);
  const before=JSON.stringify(w);select(w,monitor);place(w,'bed',8,10);expect(JSON.stringify(w)).toBe(before);
  const layer=new FacilityLinkLayer();
  try{layer.update(nearer);expect(layer.mesh.visible).toBe(true);layer.update([]);expect(layer.mesh.visible).toBe(false);}finally{layer.dispose();}
});

test('a bookcase and a research bench link inside one closed room only',()=>{
  const w=roomCamp(),bench=fixtureBuilding(w,'research-bench',12,17) as Structure;
  const inside=place(w,'bookcase',12,12);
  expect(inside.contours[0]!.cells).toHaveLength(36);expect(inside.links).toHaveLength(1);
  expect(place(w,'bookcase',17,12).links).toEqual([]);expect(place(w,'bookcase',3,3).contours).toEqual([]);
  expect(select(w,bench).contours.map(c=>c.cells.length)).toEqual([1]);
});

test('an orbital beacon and a watermill show the cells they use',()=>{
  const w=deconstructionCamp(0,40),open=place(w,'orbital-beacon',20,20).contours[0]!.cells;
  expect(reach(w,open,20)).toBe(7);
  for(let z=10;z<=30;z++)fixtureBuilding(w,'wall',22,z);
  const walled=place(w,'orbital-beacon',20,20).contours[0]!.cells;
  expect(walled.length).toBeLessThan(open.length);expect(walled).not.toContain(20*w.width+24);
  const dry=place(w,'watermill-generator',12,12).contours;
  expect(dry.some(c=>c.color===GUIDE_COLORS.bad)).toBe(true);
});

test('each use cell drawn is the one the work goes to, hidden under a seat',()=>{
  const w=deconstructionCamp(0,32),plain=(kind:StructureKind,orientation:0|1|2|3)=>place(w,kind,16,16,orientation).contours.filter(c=>c.cells.length===1).map(c=>[c.cells[0]!%w.width-16,Math.floor(c.cells[0]!/w.width)-16]);
  expect([0,1,2,3].map(o=>plain('electric-stove',o as 0)[0])).toEqual([[0,-1],[-1,0],[0,1],[1,0]]);
  expect(plain('comms-console',0)).toEqual([[0,2]]);expect(plain('telescope',0)).toEqual([[0,1]]);
  expect(plain('nutrient-paste-dispenser',0)).toEqual([[0,3]]);
  fixtureBuilding(w,'dining-chair',16,15);expect(plain('electric-stove',0)).toEqual([]);
});

test('placing a work table outdoors, in the cold or in the wrong room says that the work will be slower',()=>{
  const w=roomCamp(),at={x:12,z:12};
  expect(workPlacementWarning(w,'electric-stove',{x:3,z:3})).toContain('à l’extérieur');
  expect(workPlacementWarning(w,'wall',at)).toBeUndefined();expect(workPlacementWarning(w,'campfire',{x:3,z:3})).toBeUndefined();
  const roof:number[]=[];for(let z=11;z<20;z++)for(let x=11;x<20;x++)roof.push(z*w.width+x);
  w.roofing={...(w.roofing??{noRoof:[]}),constructed:roof} as NonNullable<World['roofing']>;reconcileTemperature(w);
  for(const region of w.thermal!.regions)region.temperature=20;
  // An empty room becomes a kitchen with the stove itself.
  expect(workPlacementWarning(w,'electric-stove',at)).toBeUndefined();
  for(const region of w.thermal!.regions)region.temperature=2;
  expect(workPlacementWarning(w,'electric-stove',at)).toContain('mauvaise température');
  for(const region of w.thermal!.regions)region.temperature=20;
  fixtureBuilding(w,'research-bench',12,17);
  expect(workPlacementWarning(w,'electric-stove',at)).toContain('« Cuisine »');expect(workPlacementWarning(w,'drug-lab',at)).toBeUndefined();
});

test('the zone buttons of a beacon and a sun lamp create one zone on the free cells they serve',()=>{
  const w=deconstructionCamp(1,40),beacon=fixtureBuilding(w,'orbital-beacon',20,20) as Structure,cells=[...orbitalBeaconCells(w,beacon)];
  fixtureBuilding(w,'wall',23,20);
  const command={type:'area' as const,action:'stockpile' as const,...strokeOfCells(w,cells),...storagePreset('stockpile')};
  expect(applyCommand(w,command)).toMatchObject({ok:true});
  const zones=new Set(w.stockpiles.map(s=>s.zoneId));expect(zones.size).toBe(1);
  expect(w.stockpiles.some(s=>s.x===23&&s.z===20)).toBe(false);expect(w.stockpiles.every(s=>cells.includes(s.z*w.width+s.x))).toBe(true);
  expect(w.stockpiles.length).toBeGreaterThan(150);
  const garden=deconstructionCamp(1,40);
  expect(applyCommand(garden,{type:'area',action:'growing',...strokeOfCells(garden,miniTurretRadiusCells(garden,{x:20,z:20},SUN_LAMP_DISPLAY_RADIUS))})).toMatchObject({ok:true});
  expect(garden.growingZones).toHaveLength(1);
  const farthest=Math.max(...garden.growingZones[0]!.cells.map(c=>Math.hypot(c%40-20,Math.floor(c/40)-20)));
  expect(farthest).toBeLessThanOrEqual(5.8);expect(farthest).toBeGreaterThan(5);
});
