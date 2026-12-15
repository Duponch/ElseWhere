import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {BUILDING_MAP} from '../src/import/rimworld/map-buildings.ts';
import {coreOccupiedCells} from '../src/import/rimworld/local-coordinates.ts';
import {ANCIENT_DECOR_628,ANCIENT_DECOR_KINDS_628,isAncientDecor628} from '../src/sim/ancient-decor-data-628.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {structureMaxHp} from '../src/sim/thing-damage.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
/** A hand-written fragment of Core's map things, injected on free cells of the small colony. */
const thing=(def:string,id:number,x:number,z:number,rot:number,extra='')=>`<thing Class="Building"><def>${def}</def><id>${def}${id}</id><map>0</map><pos>(${x}, 0, ${z})</pos><rot>${rot}</rot>${extra}</thing>`;
const fragment=[
  thing('AncientTank',1,16,6,0,'<health>1500</health>'),
  thing('AncientRustedCar',2,14,9,1,'<health>600</health>'),
  thing('AncientFence',3,19,10,0,'<health>20</health>'),
  thing('AncientLargeContainer',4,17,2,0,'<health>500</health>'),
  thing('AncientLamp',5,19,6,0,'<health>50</health><faction>Faction_9</faction>'),
  thing('AncientSecurityCrate',6,12,2,0,'<health>600</health>'),
].join('\n');
const text=fixture.replace('<things>','<things>'+fragment);

describe('Importing the ruined Ancient* buildings of a RimWorld save',()=>{
  it('maps every Def of the lot to its kind and footprint, none twice',()=>{
    const defs=ANCIENT_DECOR_KINDS_628.map(k=>ANCIENT_DECOR_628[k].def);expect(new Set(defs).size).toBe(defs.length);
    for(const k of ANCIENT_DECOR_KINDS_628){
      const f=ANCIENT_DECOR_628[k];
      expect(BUILDING_MAP[f.def],f.def).toEqual({to:{kind:k,size:[f.width,f.depth]}});
    }
  });
  it('takes the Core footprint of every ruin at every turn',()=>{
    // The anchor and turn are searched for the same cells as the Core rectangle, reflected.
    for(const k of ANCIENT_DECOR_KINDS_628){
      const f=ANCIENT_DECOR_628[k];
      for(const rot of f.rotatable?[0,1,2,3]:[0]){
        const core=new Set(coreOccupiedCells({x:30,z:30},rot,[f.width,f.depth]).map(c=>`${c.x},${c.z}`));
        const options:string[]=[];
        for(const o of [0,1,2,3] as const)for(const c of coreOccupiedCells({x:30,z:30},rot,[f.width,f.depth])){
          const cells=footprintCells({kind:k,x:c.x,z:c.z,orientation:f.rotatable?o:0,footprint:'standard'});
          if(cells.length===core.size&&cells.every(q=>core.has(`${q.x},${q.z}`)))options.push(`${c.x},${c.z},${o}`);
        }
        expect(options.length,`${k} turn ${rot}`).toBeGreaterThan(0);
      }
    }
  });
  it('converts a fragment of a save: ruins stay neutral, hit points kept, a crate of an extension reported',()=>{
    const conversion=convertRwsSave(readRwsSave(text),{planet:false}),w=conversion.world;
    const ruins=w.structures.filter(s=>isAncientDecor628(s.kind)),byKind=new Map(ruins.map(s=>[s.kind,s]));
    const why=JSON.stringify([...conversion.notes.tallies.values()].flatMap(v=>[...v.values()]).filter(n=>String(n.def).startsWith('Ancient')));
    expect([...byKind.keys()].sort(),why).toEqual(['ancient-fence','ancient-lamp','ancient-large-container','ancient-rusted-car','ancient-tank']);
    expect(ruins.every(s=>s.factionId===null)).toBe(true);
    const tank=byKind.get('ancient-tank')!;expect(tank.damage).toBe(structureMaxHp(tank)-1500);expect(tank.orientation).toBe(0);
    expect(footprintCells(tank)).toHaveLength(15);
    expect(byKind.get('ancient-fence')!.damage).toBe(30);expect(byKind.get('ancient-large-container')!.damage).toBeUndefined();
    const car=byKind.get('ancient-rusted-car')!;expect(footprintCells(car)).toHaveLength(8);
    // The rotated car lies along the map's x axis, like Core's turn east.
    const xs=footprintCells(car).map(c=>c.x);expect(Math.max(...xs)-Math.min(...xs)).toBe(3);
    // The foreign owner of the lamp is not carried over; the unlisted Hermetic crate is reported, not imported.
    const notes=JSON.stringify([...conversion.notes.tallies.values()].flatMap(v=>[...v.values()]));
    expect(notes).toContain('AncientLamp');expect(notes).toContain('AncientSecurityCrate');expect(w.structures.some(s=>s.x===12)).toBe(false);
    expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
  });
});
