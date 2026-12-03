import {expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine';
import {CORE_SCHEMATIC_PROJECTS,drawCoreSchematicTopics,schematicParents,SCHEMATIC_QUALITY_POINTS} from '../src/sim/schematic-subjects';
import {createOrbitalShip} from '../src/sim/orbital';
import {researchUnlocked,projectProgress,researchCost} from '../src/sim/research';
import {RESEARCH_MAP} from '../src/import/rimworld/map-colony';
import {WEAPON_QUALITIES} from '../src/sim/equipment-rules';
import {VerseRand,hashCombineInt} from '../src/sim/verse-rand';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';

test('ordinary Core schematic subjects have their actual import mapping and exact parent sets',()=>{
 expect(CORE_SCHEMATIC_PROJECTS.map(([core])=>core).sort()).toEqual(Object.keys(RESEARCH_MAP).filter(core=>'to'in RESEARCH_MAP[core]!).sort());
 for(const [core,project] of CORE_SCHEMATIC_PROJECTS){
  expect(RESEARCH_MAP[core]).toMatchObject({to:project});
  const parents=schematicParents(project);
  expect(new Set(parents).size).toBe(parents.length);
 }
 expect(schematicParents('packaged-survival-meals')).toEqual(['nutrient-paste']);
 expect(schematicParents('hospital-bed')).toEqual(['microelectronics','sterile-materials','complex-furniture']);
});

test('single and double subjects follow exact ordered shrinking-list draws, prerequisites, completion, float gains and no state writes',()=>{
 const w=createWorld(473,32,32);w.research={points:0,project:null};
 const before=JSON.stringify(w),draws:number[][]=[];
 const two=drawCoreSchematicTopics(w,'normal',{chance:value=>{expect(value).toBe(.25);return true;},range:(min,max)=>{draws.push([min,max]);return 0;}});
 const eligible=CORE_SCHEMATIC_PROJECTS.filter(([,project])=>!researchUnlocked(w,project)&&schematicParents(project).every(parent=>researchUnlocked(w,parent)));
 expect(two.map(row=>row.coreDef)).toEqual([eligible[0]![0],eligible.at(-1)![0]]);
 expect(draws).toEqual([[0,eligible.length],[0,eligible.length-1]]);
 expect(two.map(row=>row.gain)).toEqual(Array(2).fill(Math.fround(Math.fround(Math.fround(.016)*1.25)/2)));
 expect(JSON.stringify(w)).toBe(before);
 for(let i=0;i<WEAPON_QUALITIES.length;i++){
  const one=drawCoreSchematicTopics(w,WEAPON_QUALITIES[i]!,{chance:()=>false,range:()=>0});
  expect(one).toEqual([{coreDef:eligible[0]![0],project:eligible[0]![1],gain:Math.fround(SCHEMATIC_QUALITY_POINTS[i]!)}]);
 }
});

test('a sole unfinished eligible project consumes one selection draw and keeps full gain; all-finished fallback keeps the complete Core pool',()=>{
 const w=createWorld(473,32,32);w.research={points:0,project:null};
 for(const [,project] of CORE_SCHEMATIC_PROJECTS){Object.assign(projectProgress(w.research,project),{points:researchCost(project),completedAt:0});}
 const remaining=w.research.psychoidBrewing!;remaining.points=0;delete remaining.completedAt;
 let ranges=0;
 expect(drawCoreSchematicTopics(w,'normal',{chance:()=>true,range:(min,max)=>{ranges++;expect([min,max]).toEqual([0,1]);return 0;}}))
  .toEqual([{coreDef:'PsychoidBrewing',project:'psychoid-brewing',gain:Math.fround(.016)}]);
 expect(ranges).toBe(1);remaining.points=researchCost('psychoid-brewing');remaining.completedAt=0;
 const fallback=drawCoreSchematicTopics(w,'normal',{chance:()=>false,range:(min,max)=>{expect([min,max]).toEqual([0,CORE_SCHEMATIC_PROJECTS.length]);return max-1;}});
 expect(fallback[0]!.coreDef).toBe('ShipSensorCluster');
});

test('orbital subjects depend on research and use their own Verse stream without changing the commercial draw',()=>{
 const current=createWorld(473,32,32),control=structuredClone(current);
 control.research={points:0,project:null};
 for(const [,project] of CORE_SCHEMATIC_PROJECTS)Object.assign(projectProgress(control.research,project),{points:researchCost(project),completedAt:0});
 const leftShip=createOrbitalShip(control,'bulk'),rightShip=createOrbitalShip(current,'bulk');
 expect(leftShip).toBeDefined();expect(rightShip).toEqual(leftShip);
 const left=control.piles.filter(row=>row.owner.type==='orbital-ship'),right=current.piles.filter(row=>row.owner.type==='orbital-ship');
 expect(current.orbital!.rng).toBe(control.orbital!.rng);expect(current.nextId).toBe(control.nextId);
 const commercialFields=(rows:typeof left)=>rows.map(row=>row.item==='schematic'?{...row,book:{quality:row.book!.quality}}:row);
 expect(commercialFields(right)).toEqual(commercialFields(left));
 const currentBook=right.find(row=>row.item==='schematic')!,local=new VerseRand(hashCombineInt(currentBook.id,0));local.rangeFloat(100,200);
 if(currentBook.book!.revision!==2||!currentBook.book!.topics)throw Error('Current native schematic has no subjects');
 expect(currentBook.book!.topics).toEqual(drawCoreSchematicTopics(current,currentBook.book!.quality,local));
 const fullPoolBook=left.find(row=>row.item==='schematic')!.book!;
 if(fullPoolBook.revision!==2||!fullPoolBook.topics)throw Error('Control schematic has no subjects');
 const sameSeed=new VerseRand(hashCombineInt(currentBook.id,0));sameSeed.rangeFloat(100,200);
 expect(fullPoolBook.topics).toEqual(drawCoreSchematicTopics(control,fullPoolBook.quality,sameSeed));
 expect(validateWorld(current)).toEqual([]);expect(deserializeWorld(serializeWorld(current))).toEqual(current);
 // The helper uses Verse.Range signed modulo rather than scaling a Value.
 const random=new VerseRand(5432),copy=VerseRand.fromState(random.state);
 const expected=copy.chance(.25)?2:1,eligible=CORE_SCHEMATIC_PROJECTS.filter(([,project])=>!researchUnlocked(current,project)&&schematicParents(project).every(parent=>researchUnlocked(current,parent)));
 for(let n=0;n<Math.min(expected,eligible.length);n++)copy.range(0,eligible.length-n);
 drawCoreSchematicTopics(current,'normal',random);expect(random.state).toEqual(copy.state);
});

test('keeps already saved schematic subjects and rejects invalid stored gains',()=>{
 const w=createWorld(473,32,32);expect(createOrbitalShip(w,'bulk')).toBeDefined();
 const pile=w.piles.find(row=>row.item==='schematic')!;
 const saved={revision:2 as const,quality:'normal' as const,title:'Schéma · Portes automatiques',description:'Dossier déjà enregistré.',
  topics:[{coreDef:'Autodoors',project:'autodoors' as const,gain:.02}]};
 pile.book=structuredClone(saved);
 expect(deserializeWorld(serializeWorld(w)).piles.find(row=>row.id===pile.id)?.book).toEqual(saved);
 pile.book.topics[0]!.gain=-.01;
 expect(()=>deserializeWorld(JSON.stringify(w))).toThrow();
});
