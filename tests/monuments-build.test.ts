import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {addGroundMaterial} from '../src/sim/materials';
import {COMPLEX_FURNITURE_RESEARCH_COST} from '../src/sim/research';
import {serializeWorld,deserializeWorld} from '../src/sim/serialization';
import {architectToolAvailable} from '../src/ui/architect-availability';
import {CORE_BUILD_CATEGORY} from '../src/ui/architect-order';
import type {StructureKind,World} from '../src/sim/types';
import {deconstructionCamp} from './scenarios/deconstruction';

const camp=():World=>{const w=deconstructionCamp(2,32);w.research={project:null,points:0} as World['research'];for(const p of w.pawns)p.skills.construction.level=12;return w;};
const unlock=(w:World)=>{w.research!.complexFurniture={points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:w.tick};};

test('a column needs no research; sarcophagus and steles need Complex furniture',()=>{
  const w=camp(),order=(kind:StructureKind)=>applyCommand(w,{type:'designate',kind,x:20,z:20,orientation:0,material:'granite-blocks'} as never);
  for(const kind of ['sarcophagus','stele-large','stele-grand'] as const)expect(order(kind)).toMatchObject({ok:false,reason:expect.stringContaining('Mobilier complexe')});
  expect(order('column')).toMatchObject({ok:true});
  expect(CORE_BUILD_CATEGORY.get('column')).toBe('structure');expect(CORE_BUILD_CATEGORY.get('sarcophagus')).toBe('misc');
  expect(architectToolAvailable(w,'column')).toBe(true);expect(architectToolAvailable(w,'stele-grand')).toBe(false);unlock(w);expect(architectToolAvailable(w,'stele-grand')).toBe(true);
});

test('colonists build them with their stone; the sarcophagus takes a quality and its corpse settings',()=>{
  const w=camp();unlock(w);
  for(const [x,z] of [[8,8],[9,8],[10,8],[11,8],[8,9],[9,9],[10,9]] as const)addGroundMaterial(w,'blocks',75,{x,z},'granite-blocks');
  const orders=[['column',20,20],['sarcophagus',14,20],['stele-large',14,12],['stele-grand',20,12]] as const;
  for(const [kind,x,z] of orders)expect(applyCommand(w,{type:'designate',kind,x,z,orientation:0,material:'granite-blocks'} as never)).toMatchObject({ok:true});
  for(let i=0;i<240&&w.jobs.length;i++)stepWorld(w,100);
  const built=(kind:StructureKind)=>w.structures.find(s=>s.kind===kind);
  expect(orders.map(([kind])=>!!built(kind))).toEqual([true,true,true,true]);
  expect(built('column')!.material).toBe('granite-blocks');expect(built('sarcophagus')!.quality).toBeDefined();
  expect(built('sarcophagus')!.grave).toBeDefined();
  // The stones paid are gone: 20 + 60 + 125 + 250.
  expect(w.piles.filter(p=>p.item==='granite-blocks').reduce((n,p)=>n+p.quantity,0)).toBe(525-455);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});
