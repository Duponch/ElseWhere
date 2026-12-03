import {expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine';
import {readingSpeed471} from '../src/sim/reading-speed-471';
import {processReading295} from '../src/sim/reading-runtime-295';
import {learningFactor,XP_SCALE} from '../src/sim/skills';
import {pawnBody} from '../src/sim/health-rules';
import {createMedicalRecord} from '../src/sim/injury-state';
import {controlledInjury} from './scenarios/health';
import {RESEARCH_SCALE,researchPrerequisite,researchUnlocked} from '../src/sim/research';
import type {MaterialPile} from '../src/sim/types';
import type {NeedContext} from '../src/sim/needs';

/** Prepared active reading boundary, not a claim of acquisition or travel. */
function active(item:'novel'|'textbook'|'schematic'='textbook',intellectual=10){
  const w=createWorld(471,32,32),p=w.pawns[0]!;
  w.tiles=w.tiles.map(()=>({terrain:'grass'}));w.resources=[];w.structures=[];w.jobs=[];w.pawns=[p];
  Object.assign(p,{x:4,z:4,path:[],moveCooldown:0,state:'recreating',hunger:80,rest:80});delete p.motion;delete p.background;
  p.schedule.fill('recreation');p.recreation.level=20;p.recreation.tolerance.reading=0;
  p.skills.intellectual={level:intellectual,xp:0,dailyXp:0,passion:1};p.skills.construction={level:0,xp:0,dailyXp:0,passion:1};
  // createWorld's raw prototype has no research subsystem until it is adopted.
  // Prepare an empty tracker, with no free project or research progress.
  w.research={points:0,project:null};
  const meta={quality:'normal' as const,title:'Livre témoin',description:'Frontière préparée de lecture.'};
  const book:MaterialPile={id:w.nextId++,kind:'book',item,quantity:1,owner:{type:'pawn',pawnId:p.id},book:item==='novel'?{...meta,revision:1}:item==='textbook'?{...meta,revision:2,lessons:[{skill:'construction',gain:.1}]}:{...meta,revision:2,topics:[{coreDef:'Devilstrand',project:'devilstrand',gain:.016}]}};
  w.piles=[book];p.recreation.task={activity:'read',bookId:book.id,stage:'read',phase:'active',target:{x:p.x,z:p.z},buildingId:null,elapsed:0,manual:true};
  return {w,p,book};
}
function context(glow:number,onRead=()=>{}):NeedContext {
  return {search:()=>{throw Error('An active reader must not search');},move:()=>{throw Error('An active reader must not move');},release:()=>true,event:()=>{},recreationGlow:()=>{onRead();return glow;}};
}

test('471 ReadingSpeed follows Intellectual, actual glow, sight and consciousness, with the Core minimum',()=>{
  for(const [skill,glow,expected] of [[0,0,.64],[0,.3,.8],[10,0,.768],[10,.15,.864],[10,.3,.96],[20,1,1.12]] as const){
    const {w,p}=active('textbook',skill);const before=JSON.stringify(w);
    expect(readingSpeed471(w,p,glow)).toBeCloseTo(expected,12);expect(JSON.stringify(w)).toBe(before);
  }
  const {w,p}=active();const healthy=readingSpeed471(w,p,.3);
  controlledInjury(w,p,'left-eye',10000,'bruise');const injured=pawnBody(p).capacities;
  expect(injured.sight).toBe(.75);expect(injured.consciousness).toBe(.99);
  expect(readingSpeed471(w,p,.3)).toBeCloseTo(.96*.99*.75,12);
  p.health=createMedicalRecord(w.tick);p.health.anesthetic={bornAt:w.tick,expiresAtCore:w.tick*10+1000,severity:700_000_000,remainder:0};
  const c=pawnBody(p).capacities;expect(c.consciousness).toBeLessThan(1);
  expect(readingSpeed471(w,p,.3)).toBeCloseTo(Math.max(.1,.96*c.consciousness*Math.min(1,c.sight)),12);
  expect(readingSpeed471(w,p,.3)).toBeLessThan(healthy);
  p.health.psychicShockUntil416=w.tick*10+1000;expect(readingSpeed471(w,p,0)).toBe(.1);
  expect(readingSpeed471({schemaVersion:470 as typeof w.schemaVersion},p,0)).toBe(1);
});

test('471 actual textbook and schematic outcomes use one same-pawn light sample; joy and Intellectual driver baseline retain their own rates',()=>{
  for(const glow of [0,.15,.3])for(const item of ['novel','textbook','schematic'] as const){
    const {w,p,book}=active(item),intellect=p.skills.intellectual!,lesson=p.skills.construction;
    const baseline=Math.round(XP_SCALE*learningFactor(intellect,p)),lessonFactor=learningFactor(lesson,p);
    const joy=p.recreation.level,rng=w.rng,nextId=w.nextId;let lightReads=0;
    const rate=.96*(glow===0?.8:glow===.15?.9:1);
    if(item==='schematic'){
      expect(researchPrerequisite(w,'devilstrand')).toBeUndefined();expect(researchUnlocked(w,'devilstrand')).toBe(false);
      expect(w.research!.devilstrand).toBeUndefined();
    }
    expect(processReading295(w,p,context(glow,()=>lightReads++))).toBe(true);
    expect(lightReads).toBe(item==='novel'?0:1);
    expect(intellect.xp).toBe(baseline);expect(intellect.dailyXp).toBe(baseline);
    expect(p.recreation.level-joy).toBeCloseTo(item==='novel'?.144*1.6:.144,12);
    if(item==='textbook')expect(lesson.xp).toBe(Math.round(Math.round(.1*10*XP_SCALE*rate)*lessonFactor));
    if(item==='schematic')expect(w.research!.devilstrand!.points).toBe(Math.round(.016*10*rate*RESEARCH_SCALE));
    expect(book.owner).toEqual({type:'pawn',pawnId:p.id});expect(w.rng).toBe(rng);expect(w.nextId).toBe(nextId);
  }
});
