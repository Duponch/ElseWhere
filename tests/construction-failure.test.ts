import {expect,test} from 'vitest';
import {addGroundMaterial,applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {constructionCanFail,constructionStepFails,failConstructionFrame} from '../src/sim/construction-failure.ts';
import {constructionSuccessChance301} from '../src/sim/construction-success-301.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {jobDuration} from '../src/sim/farming.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import type {Job,World} from '../src/sim/types.ts';

/** A camp whose only builder has the wanted level, with a supplied steel wall frame. */
function frame(level:number,seed=1):{w:World;job:Job} {
  const w=deconstructionCamp(1),p=w.pawns[0]!;w.seed=seed;
  p.skills.construction.level=level;p.priorities.build=1;p.priorities.haul=1;
  addGroundMaterial(w,'steel',5,{x:11,z:16},'steel');
  expect(applyCommand(w,{type:'designate',kind:'wall',material:'steel',x:14,z:16}).ok).toBe(true);
  for(let i=0;i<400&&!(w.jobs[0]?.construction==='frame'&&w.jobs[0].progress>0);i++)stepWorld(w);
  return {w,job:w.jobs[0]!};
}
test('a failed frame keeps half of each stack, at least one, and leaves a new blueprint',()=>{
  const {w,job}=frame(8);
  expect(job).toMatchObject({kind:'wall',material:'steel',construction:'frame'});
  const rng=w.rng,p=w.pawns[0]!;
  expect(failConstructionFrame(w,p,job)).toBe(true);
  const left=w.piles.filter(x=>x.item==='steel').reduce((n,x)=>n+x.quantity,0);
  expect([2,3]).toContain(left);
  expect(w.jobs).toHaveLength(1);
  expect(w.jobs[0]).toMatchObject({kind:'wall',material:'steel',construction:'blueprint',progress:0,reservedBy:null,x:job.x,z:job.z});
  expect(w.jobs[0]!.id).not.toBe(job.id);
  expect(p.jobId).toBeNull();
  // The world stream does not move: a colony without failure plays as before.
  expect(w.rng).toBe(rng);
  expect(validateWorld(w)).toEqual([]);
  expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});
test('the roll of one step follows the success chance and the share of work paid',()=>{
  const {w,job}=frame(8),p=w.pawns[0]!,duration=jobDuration(w,job),rate=duration/4;
  // Level 8 succeeds always; the same frame under a beginner fails about as Core says.
  let failed=0;const from=w.tick;
  for(let i=0;i<4000;i++){w.tick=from+i;if(constructionStepFails(w,p,job,rate))failed++;}
  expect(failed).toBe(0);
  p.skills.construction.level=0;
  const success=constructionSuccessChance301(p,pawnBody(p));expect(success).toBeCloseTo(.75,2);
  for(let i=0;i<4000;i++){w.tick=from+i;if(constructionStepFails(w,p,job,rate))failed++;}
  expect(failed/4000).toBeCloseTo(1-Math.pow(success,.25),1);
  expect(failed).toBeGreaterThan(180);expect(failed).toBeLessThan(380);
  w.gameProfile={...(w.gameProfile??{}),storyteller:'tutor'} as World['gameProfile'];
  failed=0;for(let i=0;i<500;i++){w.tick=from+i;if(constructionStepFails(w,p,job,duration))failed++;}
  expect(failed).toBe(0);
});
test('a beginner fails sometimes, starts again and ends the wall with more steel',()=>{
  let failures=0,finished=0;
  for(let seed=1;seed<=12;seed++){
    const w=deconstructionCamp(1),p=w.pawns[0]!;w.seed=seed;p.skills.construction.level=0;
    p.priorities.build=1;p.priorities.haul=1;
    addGroundMaterial(w,'steel',40,{x:11,z:16},'steel');
    applyCommand(w,{type:'designate',kind:'wall',material:'steel',x:14,z:16});
    const first=w.jobs[0]!.id;let id=first,lost=0;
    for(let i=0;i<900&&w.jobs.some(j=>j.kind==='wall');i++){
      stepWorld(w);const now=w.jobs.find(j=>j.kind==='wall');
      if(now&&now.id!==id){id=now.id;failures++;lost++;expect(validateWorld(w)).toEqual([]);}
    }
    if(w.structures.some(s=>s.kind==='wall'&&s.x===14&&s.z===16))finished++;
    const steel=w.piles.filter(x=>x.item==='steel').reduce((n,x)=>n+x.quantity,0);
    if(!lost)expect(steel).toBe(35);else expect(steel).toBeLessThan(35);
  }
  expect(finished).toBe(12);
  expect(failures).toBeGreaterThan(0);
});
test('placing furniture and wood walls are left to their own rules',()=>{
  const base={kind:'wall',material:'steel',construction:'frame'} as unknown as Job;
  expect(constructionCanFail(base)).toBe(true);
  expect(constructionCanFail({...base,material:'wood'})).toBe(false);
  expect(constructionCanFail({...base,kind:'install'} as Job)).toBe(false);
  expect(constructionCanFail({...base,kind:'lay-floor'} as Job)).toBe(true);
  expect(constructionCanFail({...base,kind:'harvest'} as Job)).toBe(false);
});
