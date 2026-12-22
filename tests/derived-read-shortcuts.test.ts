import { describe,expect,it } from 'vitest';
import { footprintCells,STRUCTURE_DEFINITIONS } from '../src/sim/definitions.ts';
import { FOOTPRINT_REACH } from '../src/sim/room-quality.ts';
import { advanceCropBlight,infectCrop } from '../src/sim/plant-blight.ts';
import { PLANT_DEFINITIONS } from '../src/sim/plants.ts';
import type { Resource,StructureKind,World } from '../src/sim/types.ts';
import { healrootCamp } from './helpers/healroot-domestic-v195.ts';

describe('raccourcis des lectures dérivées',()=>{
  it('aucune emprise ne dépasse la portée qui écarte les bâtiments loin d’une pièce',()=>{
    for(const kind of Object.keys(STRUCTURE_DEFINITIONS) as StructureKind[]){
      let measured=0;
      for(const orientation of [0,1,2,3] as const){
        let cells;try{cells=footprintCells({kind,x:50,z:50,orientation,footprint:'standard'} as Parameters<typeof footprintCells>[0]);}catch{continue;/* a kind with fixed orientations */}
        measured++;for(const c of cells)expect(Math.max(Math.abs(c.x-50),Math.abs(c.z-50)),`${kind} ${orientation}`).toBeLessThanOrEqual(FOOTPRINT_REACH);
      }
      expect(measured,kind).toBeGreaterThan(0);
    }
  });
  it('la maladie se propage de la même façon quand la liste des plantes a été suivie ou relue en entier',()=>{
    const play=(rebuild:boolean):string=>{
      const w=healrootCamp(32),add=(x:number,z:number,kind:'rice'|'tree'='rice'):Resource=>{
        const p:Resource=kind==='tree'?{id:w.nextId++,kind,x,z,amount:10}:{id:w.nextId++,kind,x,z,amount:PLANT_DEFINITIONS.rice.yield,growth:.4,growthTick:w.tick};
        w.resources=[...w.resources,p];return p;};
      const read=()=>{if(rebuild)w.resources=[...w.resources].reverse().reverse();advanceCropBlight(w);};
      const first=add(8,8);read();
      // The list changes while no crop is ill: plants appear, one crop leaves, another takes its cell.
      const gone=add(9,8);read();add(20,20,'tree');read();w.resources=w.resources.filter(p=>p!==gone);read();
      for(const [x,z] of [[9,8],[10,8],[8,9],[9,9],[7,8]] as const){add(x,z);read();}
      expect(infectCrop(w,first,7)).toBe(true);
      for(let i=0;i<60;i++){w.tick=Math.min(...w.resources.filter(p=>p.blight).map(p=>p.blight!.nextCheck));advanceCropBlight(w);}
      expect(w.resources.filter(p=>p.blight).length).toBeGreaterThan(1);
      return JSON.stringify((w as World).resources);
    };
    expect(play(false)).toBe(play(true));
  });
});
