import {expect,test} from 'vitest';
import {processHandling} from '../src/sim/animal-handling.ts';
import {designateSlaughter,slaughterProposal,startSlaughter,SLAUGHTER_WORK_TICKS} from '../src/sim/animal-slaughter.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {opinionCauses} from '../src/sim/social-state.ts';
import {damageAnimalWithBullet} from '../src/sim/wildlife-health.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {SCHEMA_592} from '../src/sim/schema-592.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {animalCombatCamp} from './scenarios/animal-combat.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const valid=(w:World)=>expect(validateWorld(w)).toEqual([]);
/** Three colonists and a colony hare bonded to the second one; the first stands next to it. */
function camp(version:number=SCHEMA_VERSION):{w:World;killer:Pawn;bonded:Pawn;third:Pawn;a:WildAnimal} {
 const w=animalCombatCamp(),[killer,bonded,third]=w.pawns as [Pawn,Pawn,Pawn],a=w.wildlife!.animals[0]!;
 Object.assign(killer,{x:a.x-1,z:a.z,path:[]});
 a.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+45000,lastTraining:w.tick};
 a.startingPet={revision:1,name:'Pistache',bondedPawnId:bonded.id,obedience:{steps:3,wanted:true}};
 refreshStock(w);valid(w);(w as {schemaVersion:number}).schemaVersion=version;
 return {w,killer,bonded,third,a};
}
const killedMemories=(p:Pawn)=>(p.social?.memories??[]).filter(m=>m.kind==='killed-my-bonded-animal');

test('a colonist who shoots a bonded animal is remembered by the person bonded to it (KilledMyBondedAnimal)',()=>{
 const {w,killer,bonded,third,a}=camp();
 damageAnimalWithBullet(w,a,{part:'heart',damage:50},undefined,undefined,killer.id);
 expect(a.state).toBe('dead');
 expect(killedMemories(bonded)).toEqual([expect.objectContaining({otherId:killer.id,offset:-10,at:w.tick})]);
 // Only the bonded person; the killer and the others gain nothing.
 expect(killedMemories(killer)).toEqual([]);expect(killedMemories(third)).toEqual([]);
 expect(opinionCauses(bonded,killer.id,w.tick,w).find(c=>c.kind==='killed-my-bonded-animal')).toMatchObject({count:1,value:-10,label:'A tué mon compagnon lié'});
 valid(w);
 const back=deserializeWorld(serializeWorld(w));
 expect(killedMemories(back.pawns.find(p=>p.id===bonded.id)!)).toEqual(killedMemories(bonded));
 // A schema 591 save cannot hold the memory.
 expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_592-1))).toThrow();
});

test('no memory when the bonded person kills it, when no person is the instigator, or before schema 592',()=>{
 {const {w,bonded,a}=camp();damageAnimalWithBullet(w,a,{part:'heart',damage:50},undefined,undefined,bonded.id);
  expect(a.state).toBe('dead');expect(killedMemories(bonded)).toEqual([]);}
 {const {w,bonded,a}=camp();damageAnimalWithBullet(w,a,{part:'heart',damage:50});
  expect(a.state).toBe('dead');expect(killedMemories(bonded)).toEqual([]);}
 {const {w,killer,bonded,a}=camp(SCHEMA_592-1);damageAnimalWithBullet(w,a,{part:'heart',damage:50},undefined,undefined,killer.id);
  expect(a.state).toBe('dead');expect(killedMemories(bonded)).toEqual([]);}
});

test('the slaughterer of a bonded animal is remembered too (ExecutionUtility keeps the executioner)',()=>{
 const {w,killer,bonded,a}=camp();
 // The firing camp drafts its colonists; an abattage is ordinary work.
 delete killer.draft;delete killer.background;for(const key of Object.keys(killer.priorities) as (keyof typeof killer.priorities)[])killer.priorities[key]=0;killer.priorities.handle=1;
 expect(designateSlaughter(w,{type:'slaughter',animalId:a.id,enabled:true})).toEqual({ok:true});
 const proposal=slaughterProposal(w,killer,reachableCells(w,killer,blockedCells(w),new Set()));
 expect(proposal).toBeDefined();startSlaughter(killer,proposal!);
 const ctx={search:()=>null,candidates:()=>null,blocked:()=>blockedCells(w),move:()=>{throw Error('Unexpected movement in physical contact fixture');},release:()=>releaseWork(w,killer),event:()=>{}};
 for(let i=0;i<=SLAUGHTER_WORK_TICKS&&a.state!=='dead';i++)processHandling(w,killer,ctx as never);
 expect(a.state).toBe('dead');
 expect(killedMemories(bonded)).toEqual([expect.objectContaining({otherId:killer.id,offset:-10})]);
 valid(w);
});
