import {expect,test} from 'vitest';
import {dropRegistry650,raidCamp650} from './scenarios/raid-camp-650.ts';
import {distanceSquared} from '../src/sim/affiliation.ts';
import {chooseMechanoidComposition,createMechanoidRaid,enableMechanoidRaids} from '../src/sim/mechanoid-raids.ts';
import {drawMechArrival657,raidStagePoints657} from '../src/sim/mech-arrival-657.ts';
import {RaidArrivalSpace333,raidPodsPending333,type RaidArrivalMode333} from '../src/sim/raid-arrival-333.ts';
import type {MechanoidRaidGroup} from '../src/sim/mechanoid-raid-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {validateMechanoidRaids} from '../src/sim/mechanoid-raid-save.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {mechanicalRaidState} from '../src/ui/raids.ts';
import type {World} from '../src/sim/types.ts';

/** Declared fixture: the prepared 64 x 64 colony of the 650 raids, with the machines' raids adopted. */
function colony():World {const w=raidCamp650('none');enableMechanoidRaids(w);return w;}
/** The first staged machine raid of `points` that arrives as `mode`; `shooters` leaves out the
 * scythers, which chase a visible enemy across the map even while the raid gathers (Core Defend). */
function raid(mode:RaidArrivalMode333,points=1000,shooters=false):{w:World;g:MechanoidRaidGroup} {
  const base=colony();
  for(let seed=1;seed<200;seed++){
    const random={rng:seed*40503+7},plan=drawMechArrival657(base,points,random);if(plan.resolved.mode!==mode)continue;
    const w=structuredClone(base),composition=chooseMechanoidComposition(plan.points,random,true,w.schemaVersion);if(!composition||shooters&&composition.roster.includes('scyther'))continue;
    plan.space=new RaidArrivalSpace333(w);
    const g=createMechanoidRaid(w,composition,random,undefined,false,undefined,points,plan);
    // The registry's campaign is not in the fixture: a whole save goes without it.
    if(g){dropRegistry650(w);return {w,g};}
  }
  throw Error('No such arrival');
}

test('the four edge modes of StageThenAttack are drawn for the machines; groups leave nine tenths of the points',()=>{
  const w=colony(),modes=new Map<string,number>();
  for(let seed=1;seed<400;seed++){const plan=drawMechArrival657(w,1000,{rng:seed*7919+3});modes.set(plan.resolved.mode,(modes.get(plan.resolved.mode)??0)+1);
    expect(plan.points).toBeCloseTo(plan.resolved.mode.endsWith('groups')?900:1000,9);}
  expect([...modes.keys()].sort()).toEqual(['edge-drop','edge-drop-groups','edge-walk-in','edge-walk-in-groups']);
  // Weights 0.3, 0.4, 0.5 and 0.5 from 700 points.
  expect(modes.get('edge-drop')!/399).toBeGreaterThan(.1);expect(modes.get('edge-drop')!/399).toBeLessThan(.25);
});

test('machines fall in pods, come out one by one with their reserved identity, and gather together',()=>{
  const {w,g}=raid('edge-drop',1000,true),before=w.mechanoids?.length??0;
  expect(before).toBe(0);expect(raidPodsPending333(g.arrival657)).toBe(g.members.length);
  expect(mechanicalRaidState([g],[]).summary).toMatch(/capsules en approche · regroupement$/);
  expect((w.letters352!.archive.at(-1) as {targets?:unknown[]}).targets?.[0]).toMatchObject({kind:'cell'});
  expect(validateWorld(w)).toEqual([]);
  const loaded=deserializeWorld(serializeWorld(w)),other=loaded.raids!.mechActive!;
  for(let i=0;i<40;i++){stepWorld(w,1);stepWorld(loaded,1);if(i%8===0)expect(validateWorld(w)).toEqual([]);}
  expect(serializeWorld(loaded)).toBe(serializeWorld(w));
  expect(raidPodsPending333(other.arrival657)).toBe(0);
  expect(w.mechanoids!.map(m=>[m.id,m.mechKind]).sort((a,b)=>Number(a[0])-Number(b[0]))).toEqual(g.members.map((id,i)=>[id,g.composition.roster[i]]));
  expect(w.piles.filter(p=>p.item==='slag-steel-chunk').length).toBe(g.members.length);
  const point=g.stage.point;for(let i=0;i<400&&g.phase==='staging';i++)stepWorld(w,1);
  for(const m of w.mechanoids!)if(m.state!=='dead'&&m.state!=='downed')expect(distanceSquared(m,point)).toBeLessThanOrEqual(29**2);
  expect(validateWorld(w)).toEqual([]);
});

test('separate groups enter by several sides, each with its own staging point far from the colony',()=>{
  const {w,g}=raid('edge-walk-in-groups',1400),a=g.arrival657!;
  expect(a.centers.length).toBeGreaterThan(1);expect(a.stages657!.length).toBe(a.centers.length);expect(a.stages657![0]).toEqual(g.stage.point);
  expect(w.mechanoids!.length).toBe(g.members.length);expect(validateWorld(w)).toEqual([]);
  const colonists=w.pawns.filter(p=>p.state!=='dead');
  for(const stage of a.stages657!)expect(Math.min(...colonists.map(p=>Math.sqrt(distanceSquared(p,stage))))).toBeGreaterThanOrEqual(20);
  // A machine may step a little out of the 28 cells after a colonist who came close, then walks back.
  for(let i=0;i<300&&g.phase==='staging';i++)stepWorld(w,1);
  g.members.forEach((id,i)=>{const m=w.mechanoids!.find(q=>q.id===id)!;if(g.phase==='staging'&&m.state!=='dead'&&m.state!=='downed')expect(distanceSquared(m,a.stages657![a.memberGroups![i]!]!)).toBeLessThanOrEqual(35**2);});
  expect(validateWorld(w)).toEqual([]);
});

test('the staging point keeps away from the colony, and draws nothing from the raid stream',()=>{
  const w=colony(),random={rng:12345},entry={x:32,z:0},before=random.rng;
  const [point]=raidStagePoints657(w,new RaidArrivalSpace333(w),{centers:[entry]},[entry],random);
  expect(random.rng).toBe(before);expect(point).not.toEqual(entry);
  const near=Math.min(...w.pawns.map(p=>Math.sqrt(distanceSquared(p,point!))),...w.structures.map(s=>Math.sqrt(distanceSquared(s,point!))));
  expect(near).toBeGreaterThanOrEqual(20);
});

test('a forged arrival is refused, and so is any before schema 657',()=>{
  const {w}=raid('edge-drop');
  const forge=(edit:(g:MechanoidRaidGroup)=>void)=>{const v=structuredClone(w);edit(v.raids!.mechActive!);return validateWorld(v).join(' ');};
  expect(forge(g=>{g.arrival657!.pods![0]!.openAtCore++;})).toContain('Invalid mechanoid raid arrival.');
  expect(forge(g=>{g.arrival657!.pods![0]!.openedAtCore=g.arrival657!.pods![0]!.openAtCore;})).toContain('Invalid mechanoid raid arrival.');
  expect(forge(g=>{g.arrival657!.mode='center-drop';})).toContain('Invalid mechanoid raid arrival.');
  expect(forge(g=>{g.arrival657!.stages657!.pop();})).toContain('Invalid mechanoid raid arrival.');
  expect(forge(g=>{delete g.arrival657;})).toContain('Missing or inconsistent mechanoid raid participant.');
  expect(validateMechanoidRaids(w,657)).toEqual([]);expect(validateMechanoidRaids(w,656)).toEqual(['Invalid mechanoid raid group.']);
});
