import {runningMachineAudioSource} from '../src/audio/continuous';
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {powerFixture} from './scenarios/power';
import type {Structure} from '../src/sim/types';
import {MEGASCREEN_442,validMegascreen442} from '../src/sim/megascreen-442';
import {footprintCells,footprintContains} from '../src/sim/definitions';
import {constructionRecipe,validConstructionMaterial} from '../src/sim/construction-materials';
import {newPowerState,powerDemand} from '../src/sim/power-rules';
import {structureMaxHp,structureFlammability} from '../src/sim/thing-damage-rules';
import {groupPackedMassGrams258} from '../src/sim/group-freight-mass-258';
import {televisionWatchCells,isTelevisionCell,televisionCapacity,televisionGain,tvActive} from '../src/sim/television-recreation';
import {canWatchTelevisionFromBed414,watchTelevisionDuringCare414} from '../src/sim/medical-television-414';
import {canDesignate} from '../src/sim/engine';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {validTelevisionState} from '../src/sim/television-save';
import {recreationSiteValid} from '../src/sim/recreation-space';
import {architectToolAvailable} from '../src/ui/architect-availability';
import {televisionParts} from '../src/render/recreation-parts';
import {pictoSvg} from '../src/ui/picto-artwork';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {convertRwsSave} from '../src/import/rimworld/convert';

function fixture(){const w=powerFixture();w.structures=[];w.jobs=[];w.resources=[];const s:Structure={id:w.nextId++,kind:'megascreen-television',x:10,z:10,orientation:0,footprint:'standard',material:'steel',power:newPowerState('megascreen-television')};w.structures.push(s);return {w,s};}

it('retains the Core megascreen physical facts and no native building recipe',()=>{
 const {w,s}=fixture();expect(MEGASCREEN_442).toMatchObject({workCore:80000,maxHitPoints:85,power:450,joyGain:1.6,massGrams:10000});
 expect(constructionRecipe(s).ingredients).toEqual([{item:'steel',quantity:260},{item:'component',quantity:22}]);expect(structureMaxHp(s,w.schemaVersion)).toBe(85);expect(structureFlammability(s)).toBe(1);expect(powerDemand(s,w)).toBe(450);expect(groupPackedMassGrams258({building:s,owner:{type:'ground',x:10,z:10}},w.schemaVersion)).toBe(10000);
 expect(architectToolAvailable(w,'megascreen-television')).toBe(false);expect(canDesignate(w,{type:'designate',kind:'megascreen-television',x:20,z:20,material:'steel'}).ok).toBe(false);
});

it('keeps three cells of footprint and the Core 7 by 6 viewing rectangle in all orientations',()=>{
 const {s}=fixture();for(const orientation of [0,1,2,3] as const){s.orientation=orientation;const cells=footprintCells(s),watch=televisionWatchCells(s);expect(cells).toHaveLength(3);for(const cell of cells)expect(footprintContains(s,cell)).toBe(true);expect(watch).toHaveLength(42);expect(new Set(watch.map(c=>c.x+','+c.z)).size).toBe(42);expect(watch.every(c=>isTelevisionCell(s,c))).toBe(true);expect(watch.some(c=>footprintContains(s,c))).toBe(false);}
 expect(televisionCapacity(s.kind)).toBe(8);expect(televisionGain(s.kind)).toBe(1.6);
});

it('requires powered viewing with same-room sight and a real free standing place',()=>{
 const {w,s}=fixture(),p=w.pawns[0]!,target=televisionWatchCells(s)[10]!;
 const task={activity:'watch-television' as const,buildingId:s.id,target,phase:'active' as const,elapsed:0};expect(tvActive(s)).toBe(false);expect(recreationSiteValid(w,task)).toBe(false);s.power!.on=true;expect(tvActive(s)).toBe(true);expect(recreationSiteValid(w,task)).toBe(true);
 p.x=target.x;p.z=target.z;p.path=[];p.moveCooldown=0;p.state='recreating';p.recreation.task=task;expect(validTelevisionState(w,w.schemaVersion)).toBe(true);expect(runningMachineAudioSource(s,w)?.kind).toBe('recreation.television');s.power!.switchOn=false;expect(recreationSiteValid(w,task)).toBe(false);
});

it('lets an awake patient see the megascreen from the occupied bed',()=>{
 const {w,s}=fixture(),p=w.pawns[0]!;p.x=10;p.z=6;s.orientation=2;s.power!.on=true;const bed:Structure={id:w.nextId++,kind:'hospital-bed',x:10,z:6,orientation:0,footprint:'standard',material:'steel'};w.structures.push(bed);p.recreation.level=10;p.recreation.bored.television=false;
 expect(canWatchTelevisionFromBed414(w,p,bed,s)).toBe(true);watchTelevisionDuringCare414(w,p,bed);expect(p.recreation.level).toBeGreaterThan(10);s.power!.on=false;const before=p.recreation.level;watchTelevisionDuringCare414(w,p,bed);expect(p.recreation.level).toBe(before);
});

it('roundtrips actual installed and minified devices and rejects earlier schemas',()=>{
 const {w,s}=fixture();expect(validMegascreen442(s,441)).toBe(false);expect(validMegascreen442(s,442)).toBe(true);expect(validConstructionMaterial(s.kind,'wood',442)).toBe(false);expect(validConstructionMaterial(s.kind,'steel',441)).toBe(false);
 expect(validateWorld(w)).toEqual([]);const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);w.structures=[];w.packed.push({building:s,owner:{type:'ground',x:s.x,z:s.z}});expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

it('renders an original three-cell screen through the existing resident furniture producer',()=>{
 const {w,s}=fixture();const off=televisionParts(w);s.power!.on=true;const on=televisionParts(w);expect(off.length).toBeGreaterThan(5);expect(on).toHaveLength(off.length);expect(on.every(p=>p.targetId===s.id)).toBe(true);expect(on.some(p=>(p.sx??0)>2.5)).toBe(true);expect(on).not.toEqual(off);
 expect(readFileSync('public/assets/ui/elsewhere/pictograms-20261107/megascreen-television.svg','utf8')).toBe(pictoSvg(s.kind)+'\n');expect(pictoSvg(s.kind)).not.toBe(pictoSvg('flatscreen-television'));
});

it('imports the real megascreen identity without substituting a tube television',()=>{
 const xml=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8').replace('</things>','<thing Class="Building"><def>MegascreenTelevision</def><id>MegascreenTelevision9001</id><pos>(10,0,10)</pos><rot>2</rot><faction>Faction_1</faction><health>85</health></thing></things>');
 const {world}=convertRwsSave(readRwsSave(xml),{planet:false}),s=world.structures.find(s=>s.kind==='megascreen-television')!;expect(s).toBeDefined();expect(footprintCells(s)).toHaveLength(3);expect(powerDemand(s,world)).toBe(450);expect(validateWorld(world)).toEqual([]);
});
