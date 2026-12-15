import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {moodThoughts,personalMoodThoughts} from '../src/sim/mood.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {opinionCauses,opinionOf,addSocialMemory} from '../src/sim/social-state.ts';
import {coreSocialSituationIndex382,coreThoughtIndex382} from '../src/sim/core-thought-indices-382.ts';
import {moodPoolKindInVersion} from '../src/sim/mood-pool-memories-350.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {wornPiles} from '../src/sim/pile-index.ts';
import {medicalCamp} from './scenarios/health.ts';
import {firingCamp} from './scenarios/shooting.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {COMPLEX_FURNITURE_RESEARCH_COST} from '../src/sim/research.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import type {Pawn,World} from '../src/sim/types.ts';

const thought=(w:World,p:Pawn,id:string)=>moodThoughts(w,p).find(t=>t.id===id);
/** The same pawn read as a caravan member: Core keeps only validWhileDespawned thoughts. */
function offMap(w:World,p:Pawn){
  return personalMoodThoughts(p,{tick:w.tick,people:{get:id=>w.pawns.find(q=>q.id===id)},items:w.piles.filter(q=>(q.owner.type==='apparel'||q.owner.type==='equipment')&&q.owner.pawnId===p.id),difficultyMood:0,schemaVersion:Number(w.schemaVersion),despawned313:true});
}

test('AnestheticHigh: +10 only at the woozy stage of the anesthetic, on the map and off it',()=>{
  const w=medicalCamp(1),p=w.pawns[0]!;p.health??=createMedicalRecord(w.tick);
  const set=(severity:number)=>{p.health!.anesthetic={bornAt:w.tick,expiresAtCore:w.tick*10+60000,severity,remainder:0};};
  expect(thought(w,p,'anesthetic-high')).toBeUndefined();
  set(1_000_000_000);expect(thought(w,p,'anesthetic-high')).toBeUndefined();   // sedated
  set(800_000_000);expect(thought(w,p,'anesthetic-high')).toBeUndefined();     // sedated from 0.8
  set(799_999_999);expect(thought(w,p,'anesthetic-high')).toMatchObject({offset:10,kind:'situation',label:'Ivresse de l’anesthésique'});
  set(600_000_000);expect(thought(w,p,'anesthetic-high')?.offset).toBe(10);
  set(599_999_999);expect(thought(w,p,'anesthetic-high')).toBeUndefined();     // wearing off
  set(700_000_000);
  expect(offMap(w,p).find(t=>t.id==='anesthetic-high')?.offset).toBe(10);        // validWhileDespawned
  expect(coreThoughtIndex382('anesthetic-high')).toBe(15);
});

test('MissingTongue: -8 while the tongue is missing and nothing added stands on it, map only',()=>{
  const w=medicalCamp(1),p=w.pawns[0]!;const record=p.health??=createMedicalRecord(w.tick);
  expect(thought(w,p,'missing-tongue')).toBeUndefined();
  record.missing.push({part:'tongue',bornAt:w.tick});
  expect(thought(w,p,'missing-tongue')).toMatchObject({offset:-8,kind:'situation'});
  expect(offMap(w,p).some(t=>t.id==='missing-tongue')).toBe(false);              // not valid while despawned
  // An added part on the jaw (an ancestor of the tongue) hides the loss; so does one on the tongue.
  record.artificialParts=[{part:'jaw',kind:'bionic-jaw',installedAt:w.tick}];
  expect(thought(w,p,'missing-tongue')).toBeUndefined();
  record.artificialParts=[{part:'tongue',kind:'bionic-tongue',installedAt:w.tick}];
  expect(thought(w,p,'missing-tongue')).toBeUndefined();
  record.artificialParts=[{part:'left-eye',kind:'bionic-eye',installedAt:w.tick}];
  expect(thought(w,p,'missing-tongue')?.offset).toBe(-8);
  // A missing jaw alone is no missing tongue (PartIsMissing is exact).
  record.missing=[{part:'jaw',bornAt:w.tick}];record.artificialParts=[];
  expect(thought(w,p,'missing-tongue')).toBeUndefined();
  expect(coreThoughtIndex382('missing-tongue')).toBe(254);
});

function doubleBed(){
  const w=medicalCamp(2),bed=fixtureBuilding(w,'double-bed',10,10,0);
  Object.assign(bed,{material:'wood',quality:'normal'});
  w.research={points:0,project:null,complexFurniture:{points:COMPLEX_FURNITURE_RESEARCH_COST,completedAt:w.tick}};
  const [a,b]=w.pawns as [Pawn,Pawn];
  expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:a.id,slot:0}).ok).toBe(true);
  expect(applyCommand(w,{type:'assign-bed',bedId:bed.id,pawnId:b.id,slot:1}).ok).toBe(true);
  return {w,a,b,bed};
}
test('SharedBed: min(0.05 x opinion of the most disliked other owner - 5, 0), none for a love partner',()=>{
  const {w,a,b}=doubleBed();
  expect(thought(w,a,'shared-bed')).toMatchObject({offset:-5+.05*opinionOf(a,b.id,w.tick,w),kind:'situation'});
  expect(thought(w,a,'shared-bed')?.label).toContain(b.name);
  // A worse opinion weighs more, down to -10 at -100 (0.05 x -100 - 5).
  a.social??={rng:1,memories:[]};
  for(let i=0;i<6;i++)addSocialMemory(a.social,b.id,'insult',w.tick,1,{pawn:a,world:w});
  const opinion=opinionOf(a,b.id,w.tick,w);expect(opinion).toBeLessThan(-20);
  expect(thought(w,a,'shared-bed')?.offset).toBeCloseTo(Math.min(.05*opinion-5,0),9);
  expect(opinionOf(b,a.id,w.tick,w)).toBeGreaterThan(opinion);
  // A lover, a fiance or a spouse is no problem.
  for(const kind of ['lover','fiance','spouse'] as const){
    w.relationships={links:[{kind,aId:Math.min(a.id,b.id),bId:Math.max(a.id,b.id),recordedAt:w.tick}]};
    expect(thought(w,a,'shared-bed')).toBeUndefined();expect(thought(w,b,'shared-bed')).toBeUndefined();
  }
  delete w.relationships;
  // Sleeping alone in the other place of the bed: nobody to share with.
  expect(applyCommand(w,{type:'assign-bed',bedId:w.structures.find(s=>s.kind==='double-bed')!.id,pawnId:null,slot:1}).ok).toBe(true);
  expect(thought(w,a,'shared-bed')).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  expect(coreThoughtIndex382('shared-bed')).toBe(245);
});

test('ApparelDamaged ignores the shield belt (careIfDamaged false) but counts any other worn clothing',()=>{
  const w=medicalCamp(1),p=w.pawns[0]!;
  addMaterial(w,'apparel',1,{type:'apparel',pawnId:p.id},'shield-belt');
  const belt=wornPiles(w,p.id).find(q=>q.item==='shield-belt')!;belt.apparel!.hitPoints=1;
  expect(thought(w,p,'tattered-apparel')).toBeUndefined();expect(thought(w,p,'ratty-apparel')).toBeUndefined();
  addMaterial(w,'apparel',1,{type:'apparel',pawnId:p.id},'cloth-shirt');
  const shirt=wornPiles(w,p.id).find(q=>q.item==='cloth-shirt')!;
  shirt.apparel!.hitPoints=Math.floor(shirt.apparel!.hitPoints*.1);
  expect(thought(w,p,'tattered-apparel')).toMatchObject({offset:-5});
});

test('PyromaniacHappy: +2 while the primary weapon is incendiary, off the map too, pyromaniac only',()=>{
  const w=medicalCamp(2),[p,q]=w.pawns as [Pawn,Pawn];
  p.traits=['pyromaniac'];q.traits=['sanguine'];
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:p.id},'revolver');
  expect(thought(w,p,'pyromaniac-happy')).toBeUndefined();
  w.piles=w.piles.filter(x=>!(x.owner.type==='equipment'&&x.owner.pawnId===p.id));
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:p.id},'molotovs');
  expect(thought(w,p,'pyromaniac-happy')).toMatchObject({offset:2,kind:'situation'});
  expect(offMap(w,p).find(t=>t.id==='pyromaniac-happy')?.offset).toBe(2);
  w.piles=w.piles.filter(x=>!(x.owner.type==='equipment'&&x.owner.pawnId===p.id));
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:p.id},'incendiary-launcher');
  expect(thought(w,p,'pyromaniac-happy')?.offset).toBe(2);
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:q.id},'molotovs');
  expect(thought(w,q,'pyromaniac-happy')).toBeUndefined();
  expect(coreThoughtIndex382('pyromaniac-happy')).toBe(263);
});

/** An enemy person: not drafted, which a person of another faction cannot be. */
const raider=(p:Pawn)=>{p.faction='outlaws';delete p.draft;};
function pyroShot(){
  const w=firingCamp(),shooter=w.pawns[0]!,target=w.pawns[1]!;
  shooter.traits=['pyromaniac'];w.piles=[];
  addMaterial(w,'weapon',1,{type:'equipment',pawnId:shooter.id},'molotovs');
  return {w,shooter,target,bystander:w.pawns[2]!};
}
test('PyroUsed: +8 for 0.333 day after a pyromaniac throws an incendiary at a hostile person, one memory',()=>{
  const {w,shooter,target}=pyroShot();raider(target);
  expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
  advanceUntil(w,()=>!!shooter.roomMemories?.some(m=>m.kind==='pyro-used'),60);
  const memory=shooter.roomMemories!.find(m=>m.kind==='pyro-used')!;
  expect(memory.expiresAt-w.tick).toBeLessThanOrEqual(1998);expect(memory.expiresAt-w.tick).toBeGreaterThan(1990);
  const used=moodThoughts(w,shooter).find(t=>t.id==='mood350-pyro-used');
  expect(used).toMatchObject({label:'A usé d’une arme incendiaire',offset:8,kind:'memory',expiresAt:memory.expiresAt});
  expect(offMap(w,shooter).some(t=>t.id==='mood350-pyro-used')).toBe(true);      // validWhileDespawned: the memory goes along
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w),restored=deserializeWorld(saved);
  expect(serializeWorld(restored)).toBe(saved);
  stepWorld(w,30);stepWorld(restored,30);expect(serializeWorld(restored)).toBe(serializeWorld(w));
  // Forgotten after 0.333 day.
  const latest=shooter.roomMemories!.filter(m=>m.kind==='pyro-used');expect(latest).toHaveLength(1);
  w.tick=latest[0]!.expiresAt+1;expect(moodThoughts(w,shooter).some(t=>t.id==='mood350-pyro-used')).toBe(false);
});
test('PyroUsed: a friendly target gives nothing unless a hostile person stands within range of it; other shooters and weapons give nothing',()=>{
  const {w,shooter,target,bystander}=pyroShot();
  // Friendly target, no hostile person anywhere: nothing.
  const quiet=structuredClone(w),qs=quiet.pawns[0]!;
  expect(applyCommand(quiet,{type:'shoot',pawnIds:[qs.id],targetId:target.id}).ok).toBe(true);
  stepWorld(quiet,80);
  expect(qs.roomMemories?.some(m=>m.kind==='pyro-used')).not.toBe(true);
  // A hostile person within the range of the target cell: the memory.
  raider(bystander);bystander.x=target.x;bystander.z=target.z+3;
  expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
  advanceUntil(w,()=>!!shooter.roomMemories?.some(m=>m.kind==='pyro-used'),60);
  // Not a pyromaniac: nothing.
  const plain=pyroShot();plain.shooter.traits=['sanguine'];raider(plain.target);
  expect(applyCommand(plain.w,{type:'shoot',pawnIds:[plain.shooter.id],targetId:plain.target.id}).ok).toBe(true);
  stepWorld(plain.w,80);expect(plain.shooter.roomMemories?.some(m=>m.kind==='pyro-used')).not.toBe(true);
  // A revolver: nothing.
  const gun=pyroShot();raider(gun.target);gun.w.piles=[];addMaterial(gun.w,'weapon',1,{type:'equipment',pawnId:gun.shooter.id},'revolver');
  expect(applyCommand(gun.w,{type:'shoot',pawnIds:[gun.shooter.id],targetId:gun.target.id}).ok).toBe(true);
  stepWorld(gun.w,80);expect(gun.shooter.roomMemories?.some(m=>m.kind==='pyro-used')).not.toBe(true);
});
test('PyroUsed is refused in a save of an older schema, and the kind is gated at 620',()=>{
  const {w,shooter,target}=pyroShot();raider(target);
  expect(applyCommand(w,{type:'shoot',pawnIds:[shooter.id],targetId:target.id}).ok).toBe(true);
  advanceUntil(w,()=>!!shooter.roomMemories?.some(m=>m.kind==='pyro-used'),60);
  expect(moodPoolKindInVersion('pyro-used',619)).toBe(false);expect(moodPoolKindInVersion('pyro-used',620)).toBe(true);
  const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};raw.schemaVersion=619;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  // The honest older save has no such memory and loads.
  expect(validateWorld(deserializeWorld(asOldSchema(serializeWorld(w),619)))).toEqual([]);
});

test('Teetotaler observer: Drunk -10 for a visible alcohol high, TeetotalerVsAddict -25 for any addiction; only between people who know each other',()=>{
  const w=medicalCamp(3),[teetotaler,other,third]=w.pawns as [Pawn,Pawn,Pawn];
  teetotaler.traits=['teetotaler'];other.traits=[];third.traits=['teetotaler'];
  const causes=(observer:Pawn,subject:Pawn)=>opinionCauses(observer,subject.id,w.tick,w).filter(c=>c.kind==='trait-drunk'||c.kind==='trait-teetotaler-vs-addict');
  expect(causes(teetotaler,other)).toEqual([]);
  other.health??=createMedicalRecord(w.tick);
  other.health.alcohol={high:.3,hangover:0,tolerance:0} as never;
  expect(causes(teetotaler,other)).toMatchObject([{kind:'trait-drunk',value:-10}]);
  other.health.alcohol={high:0,hangover:0,tolerance:0,addiction:{severity:.5,need:.5}} as never;
  expect(causes(teetotaler,other)).toMatchObject([{kind:'trait-teetotaler-vs-addict',value:-25}]);
  other.health.alcohol={high:.3,hangover:0,tolerance:0,addiction:{severity:.5,need:.5}} as never;
  expect(causes(teetotaler,other).map(c=>c.value).sort((x,y)=>x-y)).toEqual([-25,-10]);
  // Not for an observer without the trait, and not about oneself.
  expect(causes(third,teetotaler)).toEqual([]);
  other.traits=['sanguine'];expect(causes(other,third)).toEqual([]);
  expect(coreSocialSituationIndex382('trait-teetotaler-vs-addict')).toBe(224);expect(coreSocialSituationIndex382('trait-drunk')).toBe(227);
});

function caravan(){
  const f=animalHaulingCamp459(),w=f.world;initialWorldRegistry(w);
  expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
  const food=w.piles.find(p=>p.item==='survival-meal'&&p.owner.type==='ground'&&p.quantity>=2)!;
  const cell=food.owner.type==='ground'?{x:food.owner.x,z:food.owner.z}:{x:0,z:0};
  expect(applyCommand(w,{type:'area',action:'home',from:cell,to:cell}).ok).toBe(true);
  expect(applyCommand(w,{type:'group-start',originMapId:0,memberIds:[f.handlerId],animalIds:[],sources:[{pileId:food.id,quantity:2}],destination:52}).ok).toBe(true);
  const group=w.worldGroups!.groups.map(r=>r.state).find(g=>'manifest' in g)!;
  return {w,group,member:w.pawns.find(p=>p.id===f.handlerId)!};
}
test('TravelAnticipation: +5 after 8 hours of forming a caravan, +10 after 16 hours, none for a drafted member',()=>{
  const {w,group,member}=caravan();
  expect(group.travelPreparation).toBe(true);
  const at=(hours:number)=>{w.tick=group.startedAt+Math.floor(hours*250);return thought(w,member,'travel-anticipation-0')??thought(w,member,'travel-anticipation-1');};
  expect(at(7.99)).toBeUndefined();
  expect(at(8)).toMatchObject({offset:5,label:'Impatient de voyager'});
  expect(at(15.99)?.offset).toBe(5);
  expect(at(16)).toMatchObject({offset:10});
  expect(at(60)?.offset).toBe(10);
  // Drafting takes the member out of the formation (SetFormingCaravanTick(clear)).
  member.draft={target:null,queue:[],lastActiveTick:w.tick} as never;expect(at(16)).toBeUndefined();delete member.draft;
  // Not an off-map thought, and not for a pawn outside the formation.
  expect(offMap(w,member).some(t=>t.id.startsWith('travel-anticipation'))).toBe(false);
  group.memberIds=[];expect(at(16)).toBeUndefined();
  expect(coreThoughtIndex382('travel-anticipation-1')).toBe(134);
});
