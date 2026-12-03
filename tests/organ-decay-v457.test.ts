import {expect,it} from 'vitest';
import {acquireOrganDecay457,advanceOrganDecayCore457,clearOrganDecayWithin457,eligibleOrganDecayParts457,organDecayEffects457,validOrganDecay457,type OrganDecay457} from '../src/sim/organ-decay-457.ts';
import {createMedicalRecord,assessMedical,medicalPain} from '../src/sim/injury-state.ts';
import {advanceMedical} from '../src/sim/injury-evolution.ts';
import {validateMedicalRecord} from '../src/sim/injury-validation.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {installArtificialPart} from '../src/sim/artificial-parts.ts';
import {resolveOrganDecayIncident457,type ImmuneDiseaseIncidentCalendar} from '../src/sim/flu-incidents.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {importStoredHumanMedicalState} from '../src/import/rimworld/import-human-medical-state.ts';
import type {ImportContext} from '../src/import/rimworld/convert.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {worstSerumCondition411} from '../src/sim/ultratech-artifact-use-411.ts';

const F=Math.fround;
const condition=(part:OrganDecay457['part']='left-kidney',severity=.4,perDay=.02):OrganDecay457=>({part,severity:F(severity),perDay:F(perDay),bornAt:0});
const medical=(h:ReturnType<typeof createMedicalRecord>,version=457)=>validateMedicalRecord(h,true,true,true,true,false,false,true,true,true,true,true,version,true);
function camp(count=1){const w=medicalCamp(count);for(const p of w.pawns){delete p.background;delete p.traits;delete p.health;delete p.idleWander300;delete p.motion;p.path=[];p.moveCooldown=0;}return w;}
const stream=():ImmuneDiseaseIncidentCalendar=>({adoptedAt:1,rng:1234567,draws:0,episodes:0,cases:0});

it('chooses a real remaining natural organ by its actual coverage and samples a saved Single daily speed',()=>{
 const h=createMedicalRecord(100);h.missing=[{part:'left-lung',bornAt:0}];
 expect(installArtificialPart(h,'heart','bionic-heart')).toBe(true);
 const choices=[0,.5];expect(acquireOrganDecay457(h,()=>choices.shift()!)).toBe(true);
 expect(h.organDecay457).toEqual([{part:'right-lung',severity:F(.001),perDay:F(F(.5*F(F(.0334)-F(.0166)))+F(.0166)),bornAt:100}]);
 expect(eligibleOrganDecayParts457(h)).toEqual(['left-kidney','right-kidney']);expect(medical(h)).toBeNull();
});

it.each([[.001,.05,-.1],[.2,.1,-.25],[.4,.15,-.5],[.6,.25,-.75]])('applies Core stage %s pain and selected organ efficiency', (severity,pain,offset)=>{
 const h=createMedicalRecord(100);h.organDecay457=[condition('heart',severity)];
 expect(organDecayEffects457(h)).toEqual({pain:F(pain),partOffsets:[{part:'heart',offset:F(offset)}]});
 expect(medicalPain(h)).toBeCloseTo(pain);expect(assessMedical(h).capacities.bloodPumping).toBeLessThan(1);expect(medical(h)).toBeNull();
});

it('advances only at actual hash200 Core frontiers, preserving the saved speed and Single arithmetic',()=>{
 const h=createMedicalRecord(0);h.organDecay457=[condition()];const expected=structuredClone(h.organDecay457[0]!);
 for(let core=1;core<=400;core++)if(groupPawnInterval256(17,core,200,1))expected.severity=F(expected.severity+F(expected.perDay*F(.0033333334)));
 advanceMedical(h,40,{phase:17,posture:'standing',starving:false,schemaVersion:457,alcoholOwner:{id:17,spawned:true,awake:true}},()=>.5);
 expect(h.organDecay457).toEqual([expected]);expect(medical(h)).toBeNull();
 const before=JSON.stringify(h);expect(()=>advanceOrganDecayCore457(h,17,h.tick*10+1,h.tick*10+1)).toThrow(/actual human clinical/);expect(JSON.stringify(h)).toBe(before);
});

it('commits a decayed kidney as real local missing anatomy, retaining its healthy sibling and avoiding fictive wounds',()=>{
 const h=createMedicalRecord(100);h.organDecay457=[condition('left-kidney',1),condition('right-kidney',.2)];h.tick++;
 advanceOrganDecayCore457(h,17,h.tick*10-9,h.tick*10-9);
 expect(h.missing).toEqual([{part:'left-kidney',bornAt:101}]);expect(h.injuries).toEqual([]);expect(h.organDecay457).toEqual([condition('right-kidney',.2)]);expect(h.death).toBeUndefined();expect(medical(h)).toBeNull();
});

it('reconciles heart destruction through native vital failure and validates its unchanged terminal proof',()=>{
 const h=createMedicalRecord(100);h.organDecay457=[condition('heart',1)];h.tick++;
 advanceOrganDecayCore457(h,17,h.tick*10-9,h.tick*10-9);
 expect(h.organDecay457).toBeUndefined();expect(h.missing).toEqual([{part:'heart',bornAt:101}]);expect(h.death?.cause).toBe('vital-failure');expect(medical(h)).toBeNull();
});

it('supports natural replacement and real cures without curing an unrelated diseased organ',()=>{
 const h=createMedicalRecord(100);h.organDecay457=[condition('left-kidney'),condition('right-kidney')];
 expect(installArtificialPart(h,'left-kidney','kidney')).toBe(true);expect(h.organDecay457).toEqual([condition('right-kidney')]);
 const cure=worstSerumCondition411(h);expect(cure).toBeDefined();cure!.apply();expect(h.organDecay457).toBeUndefined();expect(medical(h)).toBeNull();
 h.organDecay457=[condition('heart')];clearOrganDecayWithin457(h,'torso');expect(h.organDecay457).toBeUndefined();
});

it('persists clinical state and gives an imported actor the same real resumed evolution after reload',()=>{
 const w=camp(),p=w.pawns[0]!;p.health=createMedicalRecord(w.tick);p.health.organDecay457=[{...condition(),bornAt:w.tick}];
 expect(validateWorld(w)).toEqual([]);const saved=serializeWorld(w),copy=deserializeWorld(saved);expect(serializeWorld(copy)).toBe(saved);
 stepWorld(w,25);stepWorld(copy,25);expect(copy).toEqual(w);expect(validateWorld(w)).toEqual([]);
});

it('limits a selected native incident to one eligible physical human and leaves pre457 opportunities unchanged',()=>{
 const w=camp(4),state=stream(),rng=w.rng,first=w.pawns[0]!,originalAge=first.age;first.age={biologicalTicks:2*HUMAN_YEAR_TICKS,chronologicalTicks:2*HUMAN_YEAR_TICKS};
 expect(resolveOrganDecayIncident457(w,state)).toBe(1);expect(w.pawns.filter(p=>p.health?.organDecay457?.length)).toHaveLength(1);expect(w.pawns[0]!.health?.organDecay457).toBeUndefined();expect(state.episodes).toBe(1);expect(w.rng).toBe(rng);
 // Check the Core child gate independently of which ages Elsewhere can save.
 first.age=originalAge;expect(validateWorld(w)).toEqual([]);
 const old=JSON.parse(asOldSchema(serializeWorld(camp()),456)),oldState=stream();const before=JSON.stringify(old),stateBefore=JSON.stringify(oldState);
 expect(resolveOrganDecayIncident457(old,oldState)).toBe(0);expect(JSON.stringify(old)).toBe(before);expect(JSON.stringify(oldState)).toBe(stateBefore);
});

it.each(['future','duplicate','missing','artificial','wrong part','unreadable speed','animal'])('rejects invalid OrganDecay anatomy and schema: %s',scenario=>{
 const h=createMedicalRecord(100);h.organDecay457=[condition()];let version=457;
 if(scenario==='future')version=456;
 if(scenario==='duplicate')h.organDecay457.push(condition());
 if(scenario==='missing')h.missing.push({part:'left-kidney',bornAt:0});
 if(scenario==='artificial'){delete h.organDecay457;expect(installArtificialPart(h,'heart','bionic-heart')).toBe(true);h.organDecay457=[condition('heart')];}
 if(scenario==='wrong part')Object.assign(h.organDecay457![0]!,{part:'brain'});
 if(scenario==='unreadable speed')h.organDecay457![0]!.perDay=0;
 if(scenario==='animal')h.body='muffalo';
 expect(validOrganDecay457(h,version)).toBe(false);expect(medical(h,version)).not.toBeNull();
});

function imported(extra:string){
 const w=camp(),p=w.pawns[0]!;p.health=createMedicalRecord(w.tick);const notes=new ImportNotes(),ctx={w,notes} as ImportContext;
 const node=parseXml(`<thing><healthTracker><hediffSet><hediffs>${extra}</hediffs></hediffSet></healthTracker></thing>`);return {w,p,notes,ctx,node};
}
const row=(part:number,extra='')=>`<li Class="HediffWithComps"><def>OrganDecay</def><part><body>Human</body><index>${part}</index></part><severity>0.42</severity><tickAdded>1000</tickAdded>${extra}</li>`;
it('imports the exact source organ, Single severity and serialized per-day speed without rerolling',()=>{
 const a=imported(row(9,'<severityPerDay>0.0271</severityPerDay>')),rng=a.w.rng;
 importStoredHumanMedicalState(a.ctx,a.p,a.node);expect(a.p.health!.organDecay457).toEqual([{part:'left-kidney',severity:F(.42),perDay:F(.0271),bornAt:100}]);expect(a.w.rng).toBe(rng);expect(validateWorld(a.w)).toEqual([]);
 expect([...a.notes.tallies.get('health')!.values()]).toContainEqual(expect.objectContaining({def:'OrganDecay',status:'adapted'}));
});

it.each([row(9),row(15,'<severityPerDay>0.0271</severityPerDay>'),'<li><def>Decayed</def><part><body>Human</body><index>6</index></part><severity>1</severity></li>'])('declares unavailable source effects without inventing their organ or component',extra=>{
 const a=imported(extra),before=JSON.stringify(a.p.health);importStoredHumanMedicalState(a.ctx,a.p,a.node);
 expect(JSON.stringify(a.p.health)).toBe(before);expect([...a.notes.tallies.get('health')!.values()]).toContainEqual(expect.objectContaining({status:'dropped'}));
});
