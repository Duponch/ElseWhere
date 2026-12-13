import {expect,test,vi} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startCatatonicBreak,startMoodDrugBinge,updateMentalBreak,withdrawalMentalPlan398} from '../src/sim/mental-break.ts';
import {mentalState} from '../src/sim/mental-state.ts';
import {mentalCrisisView} from '../src/sim/mental-presentation.ts';
import {chooseDrugBinge,moodDrugBingeAdmission,moodDrugBingeWeight} from '../src/sim/drug-binges-mood.ts';
import {CATATONIC_MAX_LOCAL,SCHEMA_BINGES_CATATONIA} from '../src/sim/catatonic-state.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import type {Pawn,World} from '../src/sim/types.ts';
/** The save renumbered below the schema, unstripped: strictly refused. */
const older=(w:World,version:number)=>JSON.stringify({...JSON.parse(serializeWorld(w)),schemaVersion:version});

vi.mock('../src/ui/pawn-portrait', () => ({portraitDataUrl:()=>'data:image/svg+xml,%3Csvg/%3E',portraitExpressionOf:()=>'awake'}));

const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
/** Prepared fixture: three idle colonists on grass, nothing else. */
function camp():World {
 const w=deconstructionCamp(3);
 for(const p of w.pawns){for(const k of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[k]=0;delete p.traits;delete p.background;}
 return w;
}
/** States of the mental stream whose first draw passes the extreme break MTB. */
function extremeSeeds(count:number):number[] {
 const chance=150/(.7*60000),seeds:number[]=[];
 for(let s=1;seeds.length<count;s++){let n=s;n^=n<<13;n^=n>>>17;n^=n<<5;if((n>>>0)/0x100000000<chance)seeds.push(s);}
 return seeds;
}
function until(w:World,done:()=>boolean,limit:number,what:string){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`${what} by tick ${w.tick}`).toBe(true);}

test('CanBingeOnNow: category, Social fallback of the Hard binge, no luciferium, fog and distance',()=>{
 const w=camp(),p=w.pawns[0]!;
 expect(SCHEMA_BINGES_CATATONIA).toBe(600);
 expect(moodDrugBingeAdmission(w,p,'social')).toBe(false);
 addGroundMaterial(w,'drug',1,{x:p.x+2,z:p.z},'luciferium');
 expect(moodDrugBingeAdmission(w,p,'hard')).toBe(false);
 addGroundMaterial(w,'drug',2,{x:p.x+3,z:p.z},'yayo');
 expect(moodDrugBingeAdmission(w,p,'social')).toBe(false);
 expect(moodDrugBingeAdmission(w,p,'hard')).toBe(true);
 addGroundMaterial(w,'drug',2,{x:p.x,z:p.z+3},'smokeleaf-joint');
 expect(moodDrugBingeAdmission(w,p,'social')).toBe(true);
 w.tiles[(p.z+3)*w.width+p.x]!.fogged=true;
 expect(moodDrugBingeAdmission(w,p,'social')).toBe(false);
 // Binging_DrugExtreme: a Hard binge also admits a Social drug.
 const v=camp(),q=v.pawns[0]!;addGroundMaterial(v,'beer',3,{x:q.x+1,z:q.z},'beer');
 expect(moodDrugBingeAdmission(v,q,'hard')).toBe(true);
 // Far (over 45 cells) and unroofed: not a candidate.
 const far=deconstructionCamp(1,100),r=far.pawns[0]!;addGroundMaterial(far,'drug',1,{x:r.x+46,z:r.z},'yayo');
 expect(moodDrugBingeAdmission(far,r,'hard')).toBe(false);
});

test('CommonalityFor and ChooseRandomChemical: addictions first, ×1.4 each, then the trait',()=>{
 const w=camp(),p=w.pawns[0]!;
 addGroundMaterial(w,'drug',2,{x:p.x+2,z:p.z},'yayo');addGroundMaterial(w,'drug',2,{x:p.x+3,z:p.z},'smokeleaf-joint');
 expect(moodDrugBingeWeight(w,p)).toBe(1);
 p.traits=['chemical-interest'];expect(moodDrugBingeWeight(w,p)).toBe(2.5);
 p.traits=['chemical-fascination'];expect(moodDrugBingeWeight(w,p)).toBe(5);delete p.traits;
 p.health=createMedicalRecord(w.tick);p.health.drugs395={addictions:{smokeleaf:{severity:.5,need:.5},'go-juice':{severity:.5,need:.5}}};
 // Only the smokeleaf addiction can binge now (no go-juice on the map).
 expect(moodDrugBingeWeight(w,p)).toBeCloseTo(1.4,10);
 expect(chooseDrugBinge(w,p,'hard',()=>.99)).toEqual({chemical:'smokeleaf',category:'any'});
 delete p.health.drugs395;
 expect(chooseDrugBinge(w,p,'hard',()=>0)).toEqual({chemical:'psychite',category:'hard'});
 expect(chooseDrugBinge(w,p,'social',()=>0)).toEqual({chemical:'smokeleaf',category:'social'});
});

test('the extreme pool draws the drug binge and catatonia between berserk and murderous rage',()=>{
 const w=camp(),p=w.pawns[0]!;
 addGroundMaterial(w,'drug',3,{x:p.x+2,z:p.z+2},'yayo');
 valid(w);
 while((w.tick+p.id)%15!==0)stepWorld(w);
 const base=serializeWorld(w),counts=new Map<string,number>(),seeds=extremeSeeds(600);
 for(const seed of seeds){
  const copy=deserializeWorld(base),q=copy.pawns.find(x=>x.id===p.id)!;
  const m=mentalState(q);m.below=[2100,2100,2100];m.cooldown=0;q.mood=1;copy.rng=seed;
  updateMentalBreak(copy,q);
  const kind=q.mental?.crisis?.kind??(q.health?.catatonic600!==undefined?'catatonic':q.wildMan470?'run-wild':'none');
  counts.set(kind,(counts.get(kind)??0)+1);
 }
 // Berserk 1, Binging_DrugExtreme 1, Catatonic 1, MurderousRage 1×0.28, RunWild 0.5×0.28 (3 colonists, schema 608).
 expect([...counts.keys()].sort()).toEqual(['berserk','catatonic','drug-binge','murderous-rage','run-wild']);
 const share=(k:string)=>counts.get(k)!/seeds.length;
 for(const k of ['berserk','catatonic','drug-binge'])expect(share(k)).toBeGreaterThan(.24),expect(share(k)).toBeLessThan(.37);
 expect(share('murderous-rage')).toBeGreaterThan(.04);expect(share('murderous-rage')).toBeLessThan(.15);
 expect(share('run-wild')).toBeGreaterThan(.01);expect(share('run-wild')).toBeLessThan(.09);
});

test('a mood binge names its Social drug, ingests it, saves exactly and recovers with catharsis',()=>{
 const w=camp(),p=w.pawns[0]!;
 addGroundMaterial(w,'drug',4,{x:p.x+2,z:p.z},'smokeleaf-joint');
 expect(startMoodDrugBinge(w,p,'social')).toBe(true);
 expect(p.mental!.crisis).toEqual({kind:'drug-binge',age:0,target:null,waitUntil:w.tick,withdrawalBinge398:{chemical:'smokeleaf',category:'social'}});
 expect(mentalCrisisView(w,p)?.label).toBe('Frénésie de fumefeuille');
 valid(w);expect(serializeWorld(reload(w))).toBe(serializeWorld(w));
 expect(()=>deserializeWorld(older(w,SCHEMA_BINGES_CATATONIA-1))).toThrow();
 until(w,()=>!!p.health?.drugs395?.highs?.['smokeleaf-joint'],600,'the joint is smoked');
 valid(w);
 p.mental!.crisis!.age=59_970;
 until(w,()=>!p.mental?.crisis,6,'the binge ends');
 expect(p.mental!.catharsis.length).toBe(1);
});

test('the withdrawal binge no longer picks luciferium nor a drug in an inventory',()=>{
 const w=camp(),p=w.pawns[0]!;
 p.health=createMedicalRecord(w.tick);
 p.health.drugs395={addictions:{luciferium:{severity:.5,need:.001}}};
 addGroundMaterial(w,'drug',1,{x:p.x+1,z:p.z},'luciferium');
 expect(withdrawalMentalPlan398(w,p,'drug-binge-hard',()=>0)).toBeUndefined();
 addGroundMaterial(w,'drug',1,{x:p.x+2,z:p.z},'flake');
 expect(withdrawalMentalPlan398(w,p,'drug-binge-hard',()=>0)).toMatchObject({kind:'drug-binge',withdrawalBinge398:{chemical:'psychite',category:'hard'},notMood362:true});
});

test('catatonia: the person collapses unconscious, saves exactly, then recovers with catharsis',()=>{
 const w=camp(),p=w.pawns[0]!;
 expect(startCatatonicBreak(w,p)).toBe(true);
 const until598=p.health!.catatonic600!;
 expect(until598-p.health!.tick).toBeGreaterThanOrEqual(10000);expect(until598-p.health!.tick).toBeLessThanOrEqual(CATATONIC_MAX_LOCAL);
 expect(p.state).toBe('downed');expect(pawnBody(p).capacities.consciousness).toBeLessThanOrEqual(.1);
 expect(p.mental?.crisis).toBeUndefined();
 expect(w.letters352?.archive.at(-1)).toMatchObject({cls:'negative',title:`Catatonie : ${p.name}`});
 expect(startCatatonicBreak(w,p)).toBe(false);
 valid(w);expect(serializeWorld(reload(w))).toBe(serializeWorld(w));
 expect(()=>deserializeWorld(older(w,SCHEMA_BINGES_CATATONIA-1))).toThrow();
 for(let i=0;i<30;i++)stepWorld(w);
 expect(p.state).toBe('downed');valid(w);
 // HediffComp_Disappears: shorten the prepared remainder, then play it out.
 p.health!.catatonic600=p.health!.tick+5;
 until(w,()=>p.health?.catatonic600===undefined,20,'the breakdown disappears');
 until(w,()=>p.state!=='downed',20,'the person gets up');
 expect(p.mental!.catharsis.length).toBe(1);
 valid(w);
});
