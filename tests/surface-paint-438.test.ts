import type {Structure} from '../src/sim/types';
import {newCorePathBudget297} from '../src/sim/core-path-budget-297';
import {readFileSync} from 'node:fs';
import {it,expect,vi} from 'vitest';
import {powerFixture} from './scenarios/power';
import {applyCommand} from '../src/sim/engine';
import {addGroundMaterial,reservedSource,reservedSourcesByPile,createSourceReservationRead379} from '../src/sim/materials';
import {blockedCells,reachableCells} from '../src/sim/pathfinding';
import {applySurfacePaint438,paintProposal438,startPaint438,processPaint438,validateSurfacePaint438,queryPaintArea438} from '../src/sim/surface-paint-438';
import {validPaintTaskField438,validSurfacePaintField438,paintableFloor438,PAINT_COLORS_438} from '../src/sim/surface-paint-state-438';
import {serializeWorld,deserializeWorld} from '../src/sim/serialization';
import {TileSnapshotCache} from '../src/bridge/tile-snapshot-cache';
import {pictoSvg} from '../src/ui/picto-artwork';
import {paintFloorParts438,floorPartsForKind} from '../src/render/HygieneLayer';
import {readWallGrid,wallBodyColor} from '../src/render/wall-network';
import {decorateFurniturePlacements} from '../src/render/furniture-surface-design';
import {designationIconInstances,designationPreviewIconInstances} from '../src/render/DesignationIconLayer';
import {furnitureStructureValues} from '../src/render/furniture-zones';
import {bindImportedPaint438} from '../src/import/rimworld/import-paint-438';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';
import {parseXml} from '../src/import/rimworld/xml';
import type {ImportContext} from '../src/import/rimworld/convert';
import type {NeedContext} from '../src/sim/needs';

function fixture(){const w=powerFixture(),p=w.pawns[0]!;p.x=10;p.z=10;p.moveCooldown=0;delete p.motion;p.path=[];w.structures=[];w.jobs=[];w.piles=[];w.packed=[];
 const s:Structure={id:w.nextId++,kind:'wall' as const,x:11,z:10,orientation:0 as const,footprint:'standard' as const,material:'wood' as const};w.structures.push(s);w.tiles[10*w.width+10]!.floor='wood-planks';
 const ctx={move:vi.fn(),event:vi.fn(),release:()=>true} as unknown as NeedContext;return {w,p,s,ctx};}
function propose(f:ReturnType<typeof fixture>,giver:'PaintBuilding'|'PaintFloor'|'RemovePaintBuilding'|'RemovePaintFloor'='PaintBuilding'){return paintProposal438(f.w,f.p,reachableCells(f.w,f.p,blockedCells(f.w),new Set()),()=>true,giver);}
function advance(f:ReturnType<typeof fixture>,n:number){for(let i=0;i<n;i++){f.w.tick++;f.w.corePathBudget297=newCorePathBudget297(f.w.tick);processPaint438(f.w,f.p,f.ctx);}}

it('collects actual dye at contact, reserves it in all readers and consumes it after 60 work',()=>{
 const f=fixture(),{w,p,s}=f;addGroundMaterial(w,'dye',3,{x:10,z:11},'dye');const source=w.piles[0]!;
 expect(applyCommand(w,{type:'surface-paint',target:'building',ids:[s.id],color:'Structure_Blue'}).ok).toBe(true);
 const plan=propose(f)!;expect(plan).toBeDefined();startPaint438(w,p,plan);
 expect(reservedSource(w,source.id)).toBe(3);expect(reservedSourcesByPile(w).get(source.id)).toBe(3);expect(createSourceReservationRead379(w)(source.id)).toBe(3);
 p.moveCooldown=1;advance(f,1);expect(source.quantity).toBe(3);expect(s.paint438).toBeUndefined();p.moveCooldown=0;
 advance(f,1);expect(source.quantity).toBe(2);expect(w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===p.id&&q.quantity===1)).toBe(true);
 advance(f,1);advance(f,5);expect(s.paint438).toBeUndefined();expect(p.paintTask438?.progress).toBe(50);
 const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 advance(f,1);expect(s.paint438).toBe('Structure_Blue');expect(w.paint438).toBeUndefined();expect(p.paintTask438).toBeUndefined();expect(w.piles.reduce((n,q)=>n+q.quantity,0)).toBe(2);expect(p.skills.artistic!.xp).toBeGreaterThan(0);
});

it('never paints across a pending movement edge or a distant contact',()=>{
 const f=fixture();f.s.paint438='Structure_Red';applySurfacePaint438(f.w,{type:'surface-paint',target:'building',ids:[f.s.id]});startPaint438(f.w,f.p,propose(f,'RemovePaintBuilding')!);
 f.p.x=3;f.p.z=3;advance(f,10);expect(f.s.paint438).toBe('Structure_Red');expect(f.ctx.move).toHaveBeenCalled();expect(f.p.paintTask438?.progress).toBe(0);
});

it('gathers two real dye sources into the one physical carried stack',()=>{
 const f=fixture(),{w,p,s}=f;const other:Structure={...s,id:w.nextId++,x:10,z:12};w.structures.push(other);
 addGroundMaterial(w,'dye',1,{x:10,z:11},'dye');addGroundMaterial(w,'dye',1,{x:9,z:10},'dye');
 applySurfacePaint438(w,{type:'surface-paint',target:'building',ids:[s.id,other.id],color:'Structure_Blue'});startPaint438(w,p,propose(f)!);
 expect(p.paintTask438!.dyes).toHaveLength(2);advance(f,2);expect(w.piles.filter(q=>q.owner.type==='pawn')).toHaveLength(1);expect(w.piles[0]!.quantity).toBe(2);expect(validateSurfacePaint438(w,w.schemaVersion)).toEqual([]);
});

it('accepts physical contact on the far edge of a large building footprint',()=>{
 const f=fixture(),{w,p,s}=f;s.kind='table-long';s.paint438='Structure_Blue';p.x=11;p.z=13;
 applySurfacePaint438(w,{type:'surface-paint',target:'building',ids:[s.id]});startPaint438(w,p,propose(f,'RemovePaintBuilding')!);advance(f,7);expect(s.paint438).toBeUndefined();
});

it('removes building and floor paint with one reclaimed dye each',()=>{
 const f=fixture(),{w,p,s}=f,i=10*w.width+10;s.paint438='Structure_Blue';w.tiles[i]!.paint438='Structure_Red';
 for(const [target,id,giver] of [['building',s.id,'RemovePaintBuilding'],['floor',i,'RemovePaintFloor']] as const){expect(applySurfacePaint438(w,{type:'surface-paint',target,ids:[id]}).ok).toBe(true);startPaint438(w,p,propose(f,giver)!);advance(f,7);}
 expect(s.paint438).toBeUndefined();expect(w.tiles[i]!.paint438).toBeUndefined();expect(w.piles.filter(q=>q.item==='dye').reduce((n,q)=>n+q.quantity,0)).toBe(2);
});

it('batches nearby work, prevents a second worker taking its dye and target, and cancels physically',()=>{
 const f=fixture(),{w,p,s}=f;addGroundMaterial(w,'dye',5,{x:10,z:11},'dye');const other={...s,id:w.nextId++,x:10,z:12};w.structures.push(other);
 applySurfacePaint438(w,{type:'surface-paint',target:'building',ids:[s.id,other.id],color:'Structure_Red'});startPaint438(w,p,propose(f)!);expect(p.paintTask438!.targets).toHaveLength(2);expect(reservedSource(w,w.piles[0]!.id)).toBe(5);
 const second={...p,id:w.nextId++};delete second.paintTask438;w.pawns.push(second);expect(paintProposal438(w,second,reachableCells(w,second,blockedCells(w),new Set()),()=>true,'PaintBuilding')).toBeUndefined();
 advance(f,1);expect(applyCommand(w,{type:'surface-paint',target:'building',ids:[s.id,other.id],cancel:true}).ok).toBe(true);expect(p.paintTask438).toBeUndefined();expect(w.piles.every(q=>q.owner.type==='ground')).toBe(true);expect(w.piles.reduce((n,q)=>n+q.quantity,0)).toBe(5);
});

it('does not pull forbidden dye, assign bare ground, carpet or spots, or paint foreign buildings',()=>{
 const f=fixture();addGroundMaterial(f.w,'dye',1,{x:10,z:11},'dye');f.w.piles[0]!.forbidden=true;
 applySurfacePaint438(f.w,{type:'surface-paint',target:'building',ids:[f.s.id],color:'Structure_Blue'});expect(propose(f)).toBeUndefined();
 expect(paintableFloor438({terrain:'soil-natural'})).toBe(false);expect(paintableFloor438({terrain:'soil-natural',floor:'carpet-red'})).toBe(false);
 f.s.factionId=999;expect(applySurfacePaint438(f.w,{type:'surface-paint',target:'building',ids:[f.s.id],color:'Structure_Red'}).ok).toBe(false);
});

it('rejects malformed or future state and shared reservations',()=>{
 const f=fixture();expect(validSurfacePaintField438({paint438:'Structure_Blue'},437,true)).toBe(false);expect(validSurfacePaintField438(Object.create({paint438:'Structure_Blue'}),438,true)).toBe(false);
 const holder={};Object.defineProperty(holder,'paint438',{enumerable:true,get:()=>{throw Error('must not read accessor');}});expect(validSurfacePaintField438(holder,438,true)).toBe(false);
 f.p.paintTask438={targets:[{target:'building',id:f.s.id,color:'Structure_Blue'}],dyes:[],phase:'work',progress:12.5,lastWorkedAt:f.w.tick};
 expect(validPaintTaskField438(f.p,438,f.w.tick,f.w.nextId,f.w.tiles.length)).toBe(true);expect(validateSurfacePaint438(f.w,438)).not.toEqual([]);
 f.p.paintTask438.progress=60;expect(validPaintTaskField438(f.p,438,f.w.tick,f.w.nextId,f.w.tiles.length)).toBe(false);
});

it('queries shaped surface strokes and exposes permanent and preview work marks',()=>{
 const f=fixture(),{w,s}=f;const q=queryPaintArea438(w,{type:'area',action:'paint-building',from:s,to:s,paintColor438:'Structure_Blue'});expect(q.ok&&q.orders).toEqual([{target:'building',id:s.id,color:'Structure_Blue'}]);
 expect(designationPreviewIconInstances(w,'paint-building',[s.z*w.width+s.x])[0]?.icon).toBe(84);
 expect(applyCommand(w,{type:'area',action:'paint-building',from:s,to:s,paintColor438:'Structure_Blue'}).ok).toBe(true);expect(designationIconInstances(w).some(q=>q.icon===84)).toBe(true);expect(designationPreviewIconInstances(w,'paint-building',[s.z*w.width+s.x])).toEqual([]);
});

it('publishes floor color changes/removal and colors existing floor, furniture and wall placements',()=>{
 const f=fixture(),{w,s}=f,i=10*w.width+10,cache=new TileSnapshotCache();cache.reset(w.tiles);w.tiles[i]!.paint438='Structure_Blue';expect(cache.diff(w.tiles)).toContainEqual([i,w.tiles[i]!.terrain,undefined,undefined,undefined,'wood-planks',undefined,undefined,undefined,undefined,undefined,undefined,undefined,'Structure_Blue']);
 delete w.tiles[i]!.paint438;expect(cache.diff(w.tiles).map(t=>t[0])).toContain(i);
 const before=furnitureStructureValues(s);s.paint438='Structure_Blue';expect(furnitureStructureValues(s)).not.toEqual(before);
 expect(wallBodyColor(readWallGrid(w,false).codes[s.z*w.width+s.x]!)).toBe(PAINT_COLORS_438.Structure_Blue);
 expect(decorateFurniturePlacements(w,[{targetId:s.id,x:s.x,y:0,z:s.z}])[0]!.color).toBe(PAINT_COLORS_438.Structure_Blue);
 expect(paintFloorParts438(floorPartsForKind('wood-planks',10,10),'Structure_Blue').every(p=>p.color===PAINT_COLORS_438.Structure_Blue)).toBe(true);
});

it('imports actual paint work queues and carried dye without minting substitutes',()=>{
 const f=fixture(),{w,p,s}=f;w.paint438=[{target:'building',id:s.id,color:'Structure_Blue'}];addGroundMaterial(w,'dye',1,{x:10,z:11},'dye');const dye=w.piles[0]!;dye.owner={type:'pawn',pawnId:p.id};
 const ctx={w,thingIds:new Map([['Wall9',s.id]]),coordinates:{cell:(c:unknown)=>c},inside:()=>true,index:(c:{x:number;z:number})=>c.z*w.width+c.x} as unknown as ImportContext;
 expect(bindImportedPaint438(ctx,p,parseXml('<job><targetA>Thing_Wall9</targetA></job>'),parseXml('<driver><paintingTime>0.5</paintingTime></driver>'),'PaintBuilding').ok).toBe(true);expect(p.paintTask438?.progress).toBe(30);expect(w.piles).toHaveLength(1);
 advance(f,3);expect(s.paint438).toBe('Structure_Blue');expect(w.piles).toHaveLength(0);
});

it('ships the four original paint and removal SVG pictograms',()=>{
 for(const id of ['paint-building','paint-floor','remove-building-paint','remove-floor-paint'])expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/'+id+'.svg','utf8')).toBe(pictoSvg(id)+'\n');
 expect(pictoSvg('paint-building')).not.toBe(pictoSvg('paint-floor'));expect(pictoSvg('paint-floor')).not.toBe(pictoSvg('remove-floor-paint'));
});

it('imports finished building paint and pending recolor as distinct source states',()=>{
 const xml=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('</things>','<thing Class="Building"><def>Wall</def><id>Wall9001</id><pos>(10,0,10)</pos><rot>0</rot><faction>Faction_1</faction><stuff>WoodLog</stuff><health>195</health><paintColorDef>Structure_Red</paintColorDef></thing></things>').replace('</li></maps>','<designationManager><allDesignations><li><def>PaintBuilding</def><target>Thing_Wall9001</target><colorDef>Structure_Blue</colorDef></li></allDesignations></designationManager></li></maps>');
 const {world}=convertRwsSave(readRwsSave(xml),{planet:false}),s=world.structures.find(s=>s.paint438==='Structure_Red');expect(s).toBeDefined();expect(world.paint438).toContainEqual({target:'building',id:s!.id,color:'Structure_Blue'});
});
