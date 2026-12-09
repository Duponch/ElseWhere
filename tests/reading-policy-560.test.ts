import {beforeAll,expect,test} from 'vitest';
import {purchaseNovelScenario482} from './scenarios/novel-v482.ts';
import {deepDrillingCamp} from './helpers/deep-drilling-v280.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {processReading295,selectAutomaticReading295,readingRefusal295} from '../src/sim/reading-runtime-295.ts';
import {readingSourceAllowed295} from '../src/sim/reading-space-295.ts';
import {
 bookHitPointsPercent560,bookProvidesOutcome560,effectiveReadingPolicies560,initialReadingPolicies560,migrateReadingPolicies560,
 pawnReadingPolicy560,readingPolicyAllows560,validReadingPolicyRegistry560,type ReadingPolicy560,
} from '../src/sim/reading-policy-560.ts';
import {deepWorkProposal,processDeepWork,startDeepWork} from '../src/sim/deep-drilling.ts';
import {DEEP_WORK_EXPIRY_CORE_560} from '../src/sim/deep-drilling-rules.ts';
import {mapActorIntervalDue467} from '../src/sim/map-need-cadence-467.ts';
import {blockedCells,reachableCells,routeToCell} from '../src/sim/pathfinding.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type MaterialPile,type Pawn,type World} from '../src/sim/types.ts';
import type {NeedContext} from '../src/sim/needs.ts';

/* Core 1.6 ReadingPolicyDatabase.GenerateStartingPolicies, ThingFilter.Allows,
 * the BookEffects special filters and BookUtility.TryGetRandomBookToRead;
 * WorkGiver_DeepDrill / WorkGiver_OperateScanner jobs expire after 1500 ticks
 * with checkOverrideOnExpiry (Pawn_JobTracker.JobTrackerTickInterval). */

let purchased:ReturnType<typeof purchaseNovelScenario482>;
beforeAll(()=>{purchased=purchaseNovelScenario482();});
const fixture=()=>{
 const f=structuredClone(purchased),w=f.world,p=w.pawns.find(p=>p.id===f.ids.readerId)!,book=w.piles.find(p=>p.id===f.ids.bookId)!;
 if(book.owner.type!=='ground')throw Error('Purchased book must be on the ground');
 return {...f,w,p,book,at:{x:book.owner.x,z:book.owner.z}};
};
const context=(w:World,p:Pawn,groups=true):NeedContext=>({search:goals=>reachableCells(w,p,blockedCells(w),new Set(),goals),...groups?{searchGroups:(g:readonly ReadonlySet<number>[])=>reachableCells(w,p,blockedCells(w),new Set(),undefined,g)}:{},move:()=>{},release:()=>releaseWork(w,p),event:()=>{}});
/** A second, declared book beside the purchased novel (same cell row). */
function addBook(w:World,x:number,z:number,item:'textbook'|'schematic'|'novel',quality:MaterialPile['book'] extends infer B?B extends {quality:infer Q}?Q:never:never,extra:object):MaterialPile {
 const base={quality,title:'Livre déclaré',description:'Un livre ajouté par le test.'};
 const book=item==='novel'?{revision:1 as const,...base}:{revision:2 as const,...base,...extra};
 const pile={id:w.nextId++,item,kind:'book',quantity:1,owner:{type:'ground' as const,x,z},book} as unknown as MaterialPile;
 w.piles.push(pile);return pile;
}

test('the five Core starting policies are the default registry, read without materialising it',()=>{
 const {w,p}=fixture(),before=JSON.stringify(w);
 expect(effectiveReadingPolicies560(w).map(r=>[r.id,r.label,r.kinds])).toEqual([[1,'Tout',['textbook','schematic','novel']],[2,'Manuels',['textbook']],[3,'Schémas',['schematic']],[4,'Romans',['novel']],[5,'Aucun',[]]]);
 expect(pawnReadingPolicy560(w,p)?.id).toBe(1);expect(JSON.stringify(w)).toBe(before);expect(w).not.toHaveProperty('readingPolicies560');
 expect(validReadingPolicyRegistry560(w,SCHEMA_VERSION)).toBe(true);
});

test('ThingFilter.Allows: book kind, quality, rounded hit points and the BookEffects filters',()=>{
 const all=initialReadingPolicies560()[0]!,policy:ReadingPolicy560={...all,minQuality:'normal',maxQuality:'masterwork',minHitPointsPercent:.5,maxHitPointsPercent:1,deniedEffects:['shooting']};
 const novel={item:'novel',damage:0,book:{revision:1,quality:'good',title:'a',description:'b'}} as unknown as MaterialPile;
 const shooting={item:'textbook',damage:0,book:{revision:2,quality:'good',title:'a',description:'b',lessons:[{skill:'shooting',gain:.5},{skill:'melee',gain:.5}]}} as unknown as MaterialPile;
 const melee={...shooting,book:{...shooting.book!,lessons:[{skill:'melee',gain:.5}]}} as MaterialPile;
 const schematic={item:'schematic',damage:0,book:{revision:2,quality:'good',title:'a',description:'b',topics:[{coreDef:'Electricity',project:'electricity',gain:1}]}} as unknown as MaterialPile;
 expect(readingPolicyAllows560(policy,novel)).toBe(true);expect(readingPolicyAllows560(policy,melee)).toBe(true);
 expect(readingPolicyAllows560(policy,shooting)).toBe(false);
 expect(readingPolicyAllows560({...policy,deniedEffects:['research']},schematic)).toBe(false);expect(readingPolicyAllows560(policy,schematic)).toBe(true);
 expect(readingPolicyAllows560(policy,{...novel,book:{...novel.book!,quality:'poor'}} as MaterialPile)).toBe(false);
 expect(readingPolicyAllows560(policy,{...novel,book:{...novel.book!,quality:'legendary'}} as MaterialPile)).toBe(false);
 // 60 hit points: 30 damage is exactly 50 %, 31 is 48 % after rounding.
 expect(bookHitPointsPercent560({damage:30})).toBe(.5);expect(readingPolicyAllows560(policy,{...novel,damage:30} as MaterialPile)).toBe(true);
 expect(readingPolicyAllows560(policy,{...novel,damage:31} as MaterialPile)).toBe(false);
 expect(readingPolicyAllows560({...policy,kinds:['textbook','schematic']},novel)).toBe(false);
 expect(readingPolicyAllows560(initialReadingPolicies560()[4]!,novel)).toBe(false);
});

test('automatic reading obeys the assigned policy; ordered reading ignores it',()=>{
 const {w,p,book}=fixture();
 expect(readingSourceAllowed295(w,p,book)).toBe(true);
 for(const [policyId,allowed] of [[4,true],[2,false],[3,false],[5,false],[1,true]] as const){
  expect(applyCommand(w,{type:'reading-policy-assign-560',pawnId:p.id,policyId}).ok).toBe(true);expect(p.readingPolicy560).toBe(policyId);
  expect(readingSourceAllowed295(w,p,book)).toBe(allowed);expect(readingSourceAllowed295(w,p,book,true)).toBe(true);
  expect(readingRefusal295(w,p,book,false)).toBe(allowed?null:'La politique de lecture exclut ce livre.');expect(readingRefusal295(w,p,book,true)).toBeNull();
 }
 expect(applyCommand(w,{type:'reading-policy-assign-560',pawnId:p.id,policyId:99}).ok).toBe(false);
 expect(applyCommand(w,{type:'reading-policy-295',pawnId:p.id,policyId:2}).ok).toBe(false);
 expect(validateWorld(w)).toEqual([]);
 // A reading under way is not re-filtered (JobDriver_Reading): the pickup goes on.
 p.schedule.fill('recreation');
 expect(selectAutomaticReading295(w,p,context(w,p))).toBe(true);const task=p.recreation.task;expect(task?.activity).toBe('read');
 expect(applyCommand(w,{type:'reading-policy-assign-560',pawnId:p.id,policyId:5}).ok).toBe(true);
 expect(processReading295(w,p,context(w,p))).toBe(true);expect(p.recreation.task).toBe(task);
});

test('TryGetRandomBookToRead: a random valid book, among the ones still useful to the reader',()=>{
 const {w,p,book,at}=fixture();
 // A useless awful textbook (cap 2) right next to the reader's path, and the purchased novel.
 p.skills.shooting.level=10;
 const useless=addBook(w,at.x+1,at.z,'textbook','awful',{lessons:[{skill:'shooting',gain:.5}]});
 expect(bookProvidesOutcome560(w,p,useless)).toBe(false);expect(bookProvidesOutcome560(w,p,book)).toBe(true);
 for(let n=0;n<8;n++){
  const copy=structuredClone({w}).w,q=copy.pawns.find(x=>x.id===p.id)!;copy.rng=(0x9e3779b9*(n+1))>>>0||1;
  expect(selectAutomaticReading295(copy,q,context(copy,q))).toBe(true);
  expect(q.recreation.task?.activity==='read'&&q.recreation.task.bookId).toBe(book.id);
 }
 // Two useful books: the draw follows the world RNG and covers both.
 const novel=addBook(w,at.x+1,at.z+1,'novel','normal',{}),chosen=new Set<number>();
 for(let n=0;n<16;n++){
  const copy=structuredClone({w}).w,q=copy.pawns.find(x=>x.id===p.id)!;copy.rng=(0x85ebca6b*(n+3))>>>0||1;const rng=copy.rng;
  expect(selectAutomaticReading295(copy,q,context(copy,q))).toBe(true);expect(copy.rng).not.toBe(rng);
  const task=q.recreation.task;if(task?.activity!=='read')throw Error('no reading');chosen.add(task.bookId);
 }
 expect([...chosen].sort((a,b)=>a-b)).toEqual([book.id,novel.id].sort((a,b)=>a-b));
 // Without the grouped search (isolated caller) a full search gives the same draw.
 {const a=structuredClone({w}).w,b=structuredClone({w}).w,qa=a.pawns.find(x=>x.id===p.id)!,qb=b.pawns.find(x=>x.id===p.id)!;
  expect(selectAutomaticReading295(a,qa,context(a,qa))).toBe(true);expect(selectAutomaticReading295(b,qb,context(b,qb,false))).toBe(true);expect(qb.recreation.task).toEqual(qa.recreation.task);expect(b.rng).toBe(a.rng);}
});

test('policy commands: create, duplicate, edit, default and delete follow the Core dialog',()=>{
 const {w,p,q}=(()=>{const f=fixture();return {...f,q:f.w.pawns.find(x=>x.id===f.ids.otherReaderId)!};})();
 expect(applyCommand(w,{type:'reading-policy-create-560'}).ok).toBe(true);
 expect(w.readingPolicies560!.map(r=>r.id)).toEqual([1,2,3,4,5,6]);expect(w.readingPolicies560![5]).toMatchObject({label:'Politique de lecture 6',kinds:['textbook','schematic','novel']});expect(w.nextReadingPolicyId560).toBe(7);
 expect(applyCommand(w,{type:'reading-policy-create-560',copyFromId:4,label:'Romans choisis'}).ok).toBe(true);expect(w.readingPolicies560![6]).toMatchObject({id:7,label:'Romans choisis',kinds:['novel']});
 expect(applyCommand(w,{type:'reading-policy-update-560',policyId:7,label:'Bons romans',kinds:['novel'],minQuality:'good',maxQuality:'legendary',deniedEffects:['research']}).ok).toBe(true);
 expect(w.readingPolicies560![6]).toEqual({id:7,label:'Bons romans',kinds:['novel'],minQuality:'good',maxQuality:'legendary',minHitPointsPercent:0,maxHitPointsPercent:1,deniedEffects:['research']});
 for(const bad of [{label:'',kinds:['novel']},{label:'x',kinds:['tome']},{label:'x',kinds:['novel','novel']},{label:'x',kinds:['novel'],minQuality:'legendary',maxQuality:'awful'}])
  expect(applyCommand(w,{type:'reading-policy-update-560',policyId:7,minQuality:'awful',maxQuality:'legendary',deniedEffects:[],...bad} as never).ok).toBe(false);
 // SetDefault: people without an assignment keep the policy they were using.
 expect(p.readingPolicy560).toBeUndefined();expect(applyCommand(w,{type:'reading-policy-default-560',policyId:7}).ok).toBe(true);
 expect(w.readingPolicies560!.map(r=>r.id)).toEqual([7,2,3,4,5,6,1]);expect(p.readingPolicy560).toBe(1);expect(q.readingPolicy560).toBe(1);
 // TryDelete: refused while used by a living colonist.
 expect(applyCommand(w,{type:'reading-policy-delete-560',policyId:1}).ok).toBe(false);
 expect(applyCommand(w,{type:'reading-policy-delete-560',policyId:6}).ok).toBe(true);expect(w.readingPolicies560!.map(r=>r.id)).toEqual([7,2,3,4,5,1]);
 expect(validateWorld(w)).toEqual([]);
 const text=serializeCampaign(w),restored=deserializeCampaign(text) as World;expect(serializeCampaign(restored)).toBe(text);expect(restored.readingPolicies560).toEqual(w.readingPolicies560);
});

test('saves: the registry and assignments are validated; 560 refuses the legacy field and 559 the new ones',()=>{
 const {w,p}=fixture();
 for(const mutate of [
  (x:World)=>{x.readingPolicies560=initialReadingPolicies560();},
  (x:World)=>{x.readingPolicies560=initialReadingPolicies560();x.nextReadingPolicyId560=5;},
  (x:World)=>{x.readingPolicies560=[...initialReadingPolicies560(),{...initialReadingPolicies560()[0]!}];x.nextReadingPolicyId560=6;},
  (x:World)=>{x.readingPolicies560=[{...initialReadingPolicies560()[0]!,kinds:['tome' as never]}];x.nextReadingPolicyId560=6;},
  (x:World)=>{x.pawns.find(y=>y.id===p.id)!.readingPolicy560=9;},
  (x:World)=>{(x.pawns.find(y=>y.id===p.id) as Pawn&{readingPolicy295?:number}).readingPolicy295=1;},
 ]){const copy=structuredClone(w);mutate(copy);expect(validateWorld(copy).length).toBeGreaterThan(0);}
 const ok=structuredClone(w);ok.readingPolicies560=initialReadingPolicies560();ok.nextReadingPolicyId560=6;ok.pawns.find(y=>y.id===p.id)!.readingPolicy560=4;expect(validateWorld(ok)).toEqual([]);
 expect(validReadingPolicyRegistry560(ok,559)).toBe(false);
});

test('migration 559 → 560: Tout stays the default, the legacy "none" becomes Aucun, nothing else changes',()=>{
 const raw={schemaVersion:559,pawns:[{id:1,readingPolicy295:1,recreation:{}},{id:2,readingPolicy295:2},{id:3}],groups:[{members:[{id:4,readingPolicy295:2}]}]};
 migrateReadingPolicies560(raw);
 expect(raw).toEqual({schemaVersion:559,pawns:[{id:1,recreation:{}},{id:2,readingPolicy560:5},{id:3}],groups:[{members:[{id:4,readingPolicy560:5}]}]});
});

test('deep drill and scanner jobs expire after 1500 Core ticks on the pawn interval, then release the station',()=>{
 const f=deepDrillingCamp(),w=f.world,p=w.pawns.find(x=>x.id===f.minerId)!,d=w.structures.find(s=>s.id===f.drillId)!;
 const reach=reachableCells(w,p,blockedCells(w),new Set());
 const ctx:NeedContext={search:()=>reach,move:c=>{p.path=routeToCell(w,c,reach)??[];},release:()=>releaseWork(w,p),event:()=>{}};
 const proposal=deepWorkProposal(w,p,d,reach)!;startDeepWork(p,proposal,w);p.x=proposal.task.spot.x;p.z=proposal.task.spot.z;p.path=[];
 const start=w.tick;expect(p.deepWork?.startedAt560).toBe(start);
 let released:number|undefined;
 for(let t=start;t<=start+2*DEEP_WORK_EXPIRY_CORE_560/10&&released===undefined;t++){w.tick=t;processDeepWork(w,p,ctx);if(!p.deepWork)released=t;}
 expect(released).toBeDefined();
 const firstDue=(from:number)=>{let t=from;while(!mapActorIntervalDue467(p.id,t,DEEP_WORK_EXPIRY_CORE_560))t++;return t;};
 expect(released).toBe(firstDue(start+DEEP_WORK_EXPIRY_CORE_560/10));
 // A task from an older save (no start) expires on its next interval.
 const again=deepWorkProposal(w,p,d,reach)!;startDeepWork(p,again);p.path=[];
 let legacy:number|undefined;const from=w.tick+1;
 for(let t=from;t<=from+DEEP_WORK_EXPIRY_CORE_560/10&&legacy===undefined;t++){w.tick=t;processDeepWork(w,p,ctx);if(!p.deepWork)legacy=t;}
 expect(legacy).toBe(firstDue(from));
});
