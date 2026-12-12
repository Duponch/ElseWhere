import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {growingWorkBurning581} from '../src/sim/farming.ts';
import {startFire} from '../src/sim/fire.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import type {Job,World} from '../src/sim/types.ts';

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
/** Wood on the ground is flammable: retry the ignition chance (declared fixture). */
function ignite(w:World,x:number,z:number):boolean {
  addGroundMaterial(w,'wood',20,{x,z});
  for(let i=0;i<200;i++)if(startFire(w,{x,z},.5))return true;
  return false;
}

test('581: WorkGiver_Grower offers no growing work in a zone holding a static fire; 580 does',()=>{
  const w=deconstructionCamp(2,32);
  expect(applyCommand(w,{type:'area',action:'growing',from:{x:6,z:20},to:{x:12,z:26}}).ok).toBe(true);
  const zone=w.growingZones.at(-1)!;
  let job:Job|undefined;
  for(let i=0;i<400&&!job;i++){stepWorld(w);job=w.jobs.find(j=>j.growingZoneId===zone.id&&j.reservedBy===null);}
  expect(job).toBeDefined();
  expect(growingWorkBurning581(w,job!)).toBe(false);
  // A fire outside the zone is not ContainsStaticFire.
  expect(ignite(w,20,5)).toBe(true);
  expect(growingWorkBurning581(w,job!)).toBe(false);
  // A fire on any cell of the zone, not only the job's cell, closes the whole zone.
  const far=zone.cells.find(c=>c!==job!.z*w.width+job!.x)!;
  expect(ignite(w,far%w.width,Math.floor(far/w.width))).toBe(true);
  expect(growingWorkBurning581(w,job!)).toBe(true);
  setVersion(w,580);expect(growingWorkBurning581(w,job!)).toBe(false);setVersion(w,581);
  // While the zone burns, no colonist takes a new growing job in it.
  const reserved=new Set(w.jobs.filter(j=>j.growingZoneId===zone.id&&j.reservedBy!==null).map(j=>j.id));
  for(let i=0;i<120;i++){
    const before=growingWorkBurning581(w,job!);
    stepWorld(w);
    const after=growingWorkBurning581(w,job!);
    for(const j of w.jobs)if(j.growingZoneId===zone.id&&j.reservedBy!==null&&!reserved.has(j.id)){
      expect(before&&after,`job ${j.id} reserved at tick ${w.tick} in a burning zone`).toBe(false);
      reserved.add(j.id);
    }
  }
});
