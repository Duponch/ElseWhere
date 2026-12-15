import {describe,expect,test} from 'vitest';
import {captureRelationshipIndex,closestFamilyRelation,relationshipOpinionOffset,knownRomanceChanceFactor,DERIVED_RELATIONSHIP_KINDS_617,
  RELATIONSHIP_IMPORTANCE,RELATIONSHIP_OPINION,RELATIONSHIP_INCEST_OPINION,type RelationshipLink,type RelationshipViewKind} from '../src/sim/relationship-state.ts';
import {relationshipIndex,tryAddRelationship} from '../src/sim/relationship-runtime.ts';
import {familyBereavementThoughts,familyDeathLabel} from '../src/sim/family-bereavement.ts';
import {validFamilyBereavement} from '../src/sim/family-bereavement-save.ts';
import {GENDERED_RELATION_LABELS_617,relationLabel617,DERIVED_RELATION_LABELS_617} from '../src/sim/relationship-labels-617.ts';
import {captureHumanOwners} from '../src/sim/human-owners.ts';
import {notifyPawnDeath} from '../src/sim/bereavement.ts';
import {opinionCauses,opinionOf,OPINION_RELATION_LABELS} from '../src/sim/social-state.ts';
import {incestOpinionOffsetFor617} from '../src/sim/incest-opinion-617.ts';
import {appearanceOf} from '../src/sim/pawn-appearance.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {relationshipInspectionRows,relationshipRowLabels,RELATIONSHIP_LABELS} from '../src/ui/relationship-inspection.ts';
import {socialOpinionRows} from '../src/ui/social-inspection.ts';
import {NATIVE_RELATION_LABELS} from '../src/ui3d/native-inspector.ts';
import {STARTING_RELATION_LABELS} from '../src/ui/starting-social-rows.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import type {Pawn,World} from '../src/sim/types.ts';

const link=(kind:RelationshipLink['kind'],a:number,b:number):RelationshipLink=>kind==='parent'?{kind,aId:a,bId:b,recordedAt:0}:{kind,aId:Math.min(a,b),bId:Math.max(a,b),recordedAt:0};
const parent=(child:number,of:number)=>link('parent',child,of);
const index617=(links:readonly RelationshipLink[])=>captureRelationshipIndex({links:[...links]},{implied617:true});

/** Core PawnRelationWorker_Stepparent / Stepchild / ParentInLaw / ChildInLaw cases.
 *   1 ♀ + 2 ♂ → 4          3 (spouse of 1) → 5        4 + 6 spouses, 6 → child of 7
 *   8 ex-spouse of 1       9 lover of 1               10 fiance of 4      11 second spouse of 4 */
const FAMILY:readonly RelationshipLink[]=[parent(4,1),parent(4,2),link('spouse',1,3),parent(5,3),link('spouse',4,6),parent(6,7),
  link('ex-spouse',1,8),link('lover',1,9),link('fiance',4,10),link('spouse',4,11)];

describe('Schema 617 — Core step and in-law relations',()=>{
  test('1. the four derived views follow the Core workers, both ways, on spouses of any state',()=>{
    const index=index617(FAMILY);
    expect(index.implied617).toBe(true);expect(index.implied580).toBe(true);
    // Spouse of one of my parents, not my own parent: stepparent, and its reverse.
    expect(index.kinds(4,3)).toEqual(['stepparent']);expect(index.kinds(3,4)).toEqual(['stepchild']);
    // Child of my spouse, not my own child.
    expect(index.kinds(1,5)).toEqual(['stepchild']);expect(index.kinds(5,1)).toEqual(['stepparent']);
    // My spouse's parents, and the spouse of my child.
    expect(index.kinds(6,1)).toEqual(['parent-in-law']);expect(index.kinds(6,2)).toEqual(['parent-in-law']);
    expect(index.kinds(1,6)).toEqual(['child-in-law']);expect(index.kinds(2,6)).toEqual(['child-in-law']);
    expect(index.kinds(4,7)).toEqual(['parent-in-law']);expect(index.kinds(7,4)).toEqual(['child-in-law']);
    // A second spouse is a spouse too (Core keeps every Spouse relation).
    expect(index.kinds(11,1)).toEqual(['parent-in-law']);expect(index.kinds(1,11)).toEqual(['child-in-law']);
    // The direct relation of the couple itself is untouched.
    expect(index.kinds(1,3)).toEqual(['spouse']);expect(index.kinds(4,6)).toEqual(['spouse']);
    // Own parents are never step or in-law; step-siblings have no relation in Core.
    expect(index.kinds(4,1)).toEqual(['parent']);expect(index.kinds(1,4)).toEqual(['child']);
    expect(index.kinds(4,5)).toEqual([]);expect(index.kinds(5,4)).toEqual([]);
    // Ex-spouses, lovers and fiances do not make a step or in-law relation.
    expect(index.kinds(4,8)).toEqual([]);expect(index.kinds(4,9)).toEqual([]);expect(index.kinds(10,1)).toEqual([]);expect(index.kinds(1,10)).toEqual([]);
    expect(index.kinds(8,1)).toEqual(['ex-spouse']);
    // Strangers and oneself.
    expect(index.kinds(4,99)).toEqual([]);expect(index.kinds(4,4)).toEqual([]);
  });

  test('2. a spouse who is also my parent stays a parent; the legacy gate of the implied views still hides the four',()=>{
    const links=[parent(4,1),parent(4,2),link('spouse',1,2),link('spouse',1,3)];
    const index=index617(links);
    expect(index.kinds(4,2)).toEqual(['parent']);expect(index.kinds(4,1)).toEqual(['parent']);
    expect(index.kinds(4,3)).toEqual(['stepparent']);
    const old=captureRelationshipIndex({links:[...FAMILY]},{implied580:true});
    expect(old.implied617).toBe(false);
    for(const a of [1,2,3,4,5,6,7,8,9,10,11])for(const b of [1,2,3,4,5,6,7,8,9,10,11]){
      expect(old.kinds(a,b).filter(kind=>(DERIVED_RELATIONSHIP_KINDS_617 as readonly string[]).includes(kind))).toEqual([]);
    }
    expect(captureRelationshipIndex({links:[...FAMILY]}).kinds(4,3)).toEqual([]);
    // The runtime index follows the world schema.
    const w=medicalCamp(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];delete w.relationships;
    expect(tryAddRelationship(w,parent(a.id,b.id))).toBe(true);expect(tryAddRelationship(w,link('spouse',b.id,c.id))).toBe(true);
    expect(relationshipIndex(w).kinds(a.id,c.id)).toEqual(['stepparent']);
    expect(relationshipIndex({...w,schemaVersion:579}).kinds(a.id,c.id)).toEqual([]);
  });

  test('3. Core importance, opinion offset and romance factor of the four relations',()=>{
    expect(DERIVED_RELATIONSHIP_KINDS_617.map(kind=>RELATIONSHIP_IMPORTANCE[kind])).toEqual([150,145,140,135]);
    for(const kind of DERIVED_RELATIONSHIP_KINDS_617)expect(RELATIONSHIP_OPINION[kind]).toBe(5);
    const index=index617(FAMILY);
    expect(relationshipOpinionOffset(index,4,3)).toBe(5);expect(relationshipOpinionOffset(index,1,6)).toBe(5);
    // Core's romanceChanceFactor of these relations is the default one.
    expect(knownRomanceChanceFactor(index,4,3)).toBe(1);expect(knownRomanceChanceFactor(index,6,1)).toBe(1);
    // Views combine by importance, and every offset adds: an uncle who married the child's parent.
    const uncle=index617([link('sibling',20,21),parent(22,20),link('spouse',20,21)]);
    expect(uncle.kinds(22,21)).toEqual(['uncle-or-aunt','stepparent']);
    expect(relationshipOpinionOffset(uncle,22,21)).toBe(10+5);
    // Kin comes with the step view (Core: Kin is excluded only by a blood relation).
    const links=[parent(4,1),parent(4,2),parent(5,2),parent(5,3),parent(8,4),parent(8,7),parent(9,5),parent(9,10),parent(11,6),parent(12,8),parent(13,9),parent(15,12),parent(16,13)];
    expect(captureRelationshipIndex({links},{implied580:true}).kinds(15,16)).toEqual(['kin']);
    const kinStep=index617([...links,link('spouse',12,16)]);
    expect(kinStep.kinds(15,16)).toEqual(['stepparent','kin']);
    // The most important relation has no thought: no grief, as Core's Stepparent has no diedThought.
    expect(closestFamilyRelation(captureRelationshipIndex({links},{implied580:true}),15,16)).toBe('kin');
    expect(closestFamilyRelation(kinStep,15,16)).toBeUndefined();
    expect(closestFamilyRelation(captureRelationshipIndex({links:[...links,link('spouse',12,16)]},{implied580:true}),15,16)).toBe('kin');
  });

  test('4. every view has a label in every table, and the feminine and masculine labels are distinct',()=>{
    const views=Object.keys(RELATIONSHIP_IMPORTANCE) as RelationshipViewKind[];
    expect(views).toHaveLength(25);
    for(const table of [OPINION_RELATION_LABELS,RELATIONSHIP_LABELS,STARTING_RELATION_LABELS,NATIVE_RELATION_LABELS] as Readonly<Record<string,string>>[])
      for(const view of views){expect(table[view],view).toMatch(/^[^?]+$/u);}
    for(const view of DERIVED_RELATIONSHIP_KINDS_617)expect(DERIVED_RELATION_LABELS_617[view]).toBeTruthy();
    for(const [view,labels] of Object.entries(GENDERED_RELATION_LABELS_617)){
      expect(labels.male,view).not.toBe(labels.female);expect(labels.male+labels.female).not.toContain('?');
      expect(RELATIONSHIP_IMPORTANCE).toHaveProperty(view);
    }
    // Core has no feminine for lover, ex-lover and kin: they stay neutral.
    for(const view of ['lover','ex-lover','kin'] as const){expect(GENDERED_RELATION_LABELS_617[view]).toBeUndefined();expect(relationLabel617(RELATIONSHIP_LABELS,view,'female')).toBe(RELATIONSHIP_LABELS[view]);}
    expect(relationLabel617(RELATIONSHIP_LABELS,'parent','female')).toBe('Mère');expect(relationLabel617(RELATIONSHIP_LABELS,'parent','male')).toBe('Père');
    expect(relationLabel617(RELATIONSHIP_LABELS,'parent')).toBe('Parent');
    expect(relationLabel617(RELATIONSHIP_LABELS,'uncle-or-aunt','female')).toBe('Tante');
    expect(relationLabel617(RELATIONSHIP_LABELS,'child-in-law','female')).toBe('Bru');expect(relationLabel617(RELATIONSHIP_LABELS,'child-in-law','male')).toBe('Gendre');
    expect(familyDeathLabel('grandparent-died','female')).toBe('grand-mère');expect(familyDeathLabel('grandparent-died')).toBe('grand-parent');
    expect(familyDeathLabel('kin-died','female')).toBe('parent éloigné');expect(familyDeathLabel('lover-died','male')).toBe('partenaire');
    // Core incestOpinionOffset: an uncle has one, a nephew does not.
    expect(RELATIONSHIP_INCEST_OPINION['uncle-or-aunt']).toBe(-15);expect(RELATIONSHIP_INCEST_OPINION['nephew-or-niece']).toBeUndefined();
  });
});

function camp(count:number):World {
  const w=medicalCamp(count);delete w.relationships;
  for(const [n,p] of w.pawns.entries()){
    p.x=10+n;p.z=12;delete p.background;p.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:1000*HUMAN_YEAR_TICKS};
    p.social={rng:1,memories:[]};p.priorities.basic=0;
  }
  return w;
}
const setSex=(w:World,p:Pawn,sex:'male'|'female')=>{p.appearance={...appearanceOf(p,w.seed),sex,headType:sex==='male'?'Male_AverageNormal':'Female_AverageNormal',bodyType:sex==='male'?'Male':'Female'} as Pawn['appearance'];};
const kill=(w:World,p:Pawn)=>{controlledInjury(w,p,'heart',20000,'cut');expect(p.state).toBe('dead');notifyPawnDeath(w,p);};

describe('Schema 617 — consequences in the colony',()=>{
  test('5. a step or in-law relation gives opinion and a gendered label, but no grief; blood and spouses still grieve',()=>{
    const w=camp(5),[observer,mother,stepfather,grandmother,wifeOfObserver]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
    setSex(w,mother,'female');setSex(w,stepfather,'male');setSex(w,grandmother,'female');setSex(w,wifeOfObserver,'female');
    for(const l of [parent(observer.id,mother.id),link('spouse',mother.id,stepfather.id),parent(mother.id,grandmother.id),link('spouse',observer.id,wifeOfObserver.id)])
      expect(tryAddRelationship(w,l)).toBe(true);
    expect(validateWorld(w)).toEqual([]);
    const index=relationshipIndex(w);
    expect(index.kinds(observer.id,stepfather.id)).toEqual(['stepparent']);expect(index.kinds(wifeOfObserver.id,mother.id)).toEqual(['parent-in-law']);
    const causes=opinionCauses(observer,stepfather.id,w.tick,w).filter(c=>c.kind.startsWith('relation-'));
    expect(causes).toEqual([expect.objectContaining({kind:'relation-stepparent',value:5,label:'Beau-père (remariage)'})]);
    expect(opinionCauses(wifeOfObserver,mother.id,w.tick,w).filter(c=>c.kind.startsWith('relation-')))
      .toEqual([expect.objectContaining({kind:'relation-parent-in-law',value:5,label:'Belle-mère'})]);
    expect(opinionOf(observer,stepfather.id,w.tick,w)).toBe(5);
    // The step-parent dies: the spouse mourns, the stepchild does not (no MyXDied for Stepparent).
    kill(w,stepfather);
    expect(mother.familyBereavement?.map(m=>m.kind)).toEqual(['spouse-died']);
    expect(observer.familyBereavement).toBeUndefined();
    // The grandmother dies: grief with Core's feminine label for the relative.
    kill(w,grandmother);
    expect(observer.familyBereavement).toEqual([{otherId:grandmother.id,kind:'grandparent-died',at:w.tick}]);
    expect(familyBereavementThoughts(w,observer)).toEqual([expect.objectContaining({offset:-4,label:`Mort de ${grandmother.name} (grand-mère)`})]);
    expect(familyBereavementThoughts(w,mother)).toEqual([expect.objectContaining({offset:-20,label:`Mort de ${stepfather.name} (mari)`}),expect.objectContaining({offset:-8,label:`Mort de ${grandmother.name} (mère)`})]);
    expect(validateWorld(w)).toEqual([]);
    const resumed=deserializeWorld(serializeWorld(w));expect(resumed).toEqual(w);
    stepWorld(w,60);stepWorld(resumed,60);expect(resumed).toEqual(w);expect(validateWorld(w)).toEqual([]);
  });

  test('6. inspection rows show the relative\'s sex: Bio social list, relation list and the people registry',()=>{
    const w=camp(4),[me,uncle,stepson,daughterInLaw]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
    setSex(w,uncle,'male');setSex(w,stepson,'male');setSex(w,daughterInLaw,'female');
    // me ← mother(not a pawn: uses ids) ... keep to what the camp holds: uncle is my sibling's, stepson my spouse's child.
    for(const l of [link('sibling',me.id,uncle.id),link('spouse',me.id,daughterInLaw.id),parent(stepson.id,daughterInLaw.id)])expect(tryAddRelationship(w,l)).toBe(true);
    const rows=relationshipInspectionRows(w,me);
    const byId=new Map(rows.map(r=>[r.id,r]));
    expect(byId.get(uncle.id)).toMatchObject({kinds:['sibling'],sex:'male'});expect(relationshipRowLabels(byId.get(uncle.id)!)).toBe('Frère');
    expect(relationshipRowLabels(byId.get(daughterInLaw.id)!)).toBe('Épouse');
    expect(byId.get(stepson.id)).toMatchObject({kinds:['stepchild'],sex:'male'});expect(relationshipRowLabels(byId.get(stepson.id)!)).toBe('Beau-fils (remariage)');
    const social=socialOpinionRows(w,me);
    expect(social.find(r=>r.id===stepson.id)!.relationships).toBe('Beau-fils (remariage)');
    expect(social.find(r=>r.id===daughterInLaw.id)!.relationships).toBe('Épouse');
    // The sex of a person known only by identity is not invented: the neutral label stays.
    expect(relationshipRowLabels({kinds:['sibling'],sex:undefined})).toBe('Fratrie');
    expect(captureHumanOwners(w).sexes?.get(uncle.id)).toBe('male');
    // The saved records of the campaign people carry no sex.
    expect(Reflect.ownKeys(captureHumanOwners(w).people.get(uncle.id)!).sort()).toEqual(['id','name','status']);
  });

  test('7. ThoughtWorker_Incestuous: the worst incest offset of the love partners of the other, partner excluded, dead partners ignored',()=>{
    const w=camp(4),[niece,uncle,sibling,third]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
    // niece and her parent (a sibling of the uncle, held off map by id) — the uncle is her mother's brother.
    expect(tryAddRelationship(w,link('sibling',sibling.id,uncle.id))).toBe(true);
    expect(tryAddRelationship(w,parent(niece.id,sibling.id))).toBe(true);
    expect(relationshipIndex(w).kinds(niece.id,uncle.id)).toEqual(['uncle-or-aunt']);
    expect(relationshipIndex(w).kinds(uncle.id,niece.id)).toEqual(['nephew-or-niece']);
    const before=opinionOf(third,niece.id,w.tick,w);
    expect(tryAddRelationship(w,link('lover',niece.id,uncle.id))).toBe(true);
    expect(opinionOf(third,niece.id,w.tick,w)-before).toBe(-15);
    // Seen from the niece, her partner is her uncle: -15. Seen from the uncle, the niece has no offset.
    expect(incestOpinionOffsetFor617(w,niece,third)).toBe(-15);expect(incestOpinionOffsetFor617(w,uncle,third)).toBe(0);
    // The partner himself does not hold it against her.
    expect(incestOpinionOffsetFor617(w,niece,uncle)).toBe(0);
    const cause=opinionCauses(third,niece.id,w.tick,w).find(c=>c.kind==='trait-incestuous');
    expect(cause).toMatchObject({value:-15,label:'Relation incestueuse'});
    expect(opinionCauses(third,uncle.id,w.tick,w).some(c=>c.kind==='trait-incestuous')).toBe(false);
    expect(opinionCauses(uncle,niece.id,w.tick,w).some(c=>c.kind==='trait-incestuous')).toBe(false);
    // A dead partner no longer counts (Pawn.Dead).
    kill(w,uncle);
    expect(incestOpinionOffsetFor617(w,niece,third)).toBe(0);
    expect(opinionCauses(third,niece.id,w.tick,w).some(c=>c.kind==='trait-incestuous')).toBe(false);
  });

  test('8. a grief memory kept from before schema 617 still validates when a step relation now comes first',()=>{
    // great-grandparent C (kin-died) who is also the spouse of the observer's parent A (a step view of importance 150 > 120).
    const w=camp(4),[observer,a,b,c]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
    for(const l of [parent(observer.id,a.id),parent(a.id,b.id),parent(b.id,c.id)])expect(tryAddRelationship(w,l)).toBe(true);
    expect(relationshipIndex(w).kinds(observer.id,c.id)).toEqual(['great-grandparent']);
    expect(tryAddRelationship(w,link('spouse',a.id,c.id))).toBe(true);
    expect(relationshipIndex(w).kinds(observer.id,c.id)).toEqual(['stepparent','great-grandparent']);
    // A death today gives no grief to the observer: the most important relation is the step one.
    const today=structuredClone(w),cToday=today.pawns[3]!;kill(today,cToday);
    expect(today.pawns[0]!.familyBereavement).toBeUndefined();expect(validateWorld(today)).toEqual([]);
    // A memory drawn before schema 617 (MyKinDied for a great-grandparent) still validates.
    controlledInjury(w,c,'heart',20000,'cut');expect(c.state).toBe('dead');
    observer.familyBereavement=[{otherId:c.id,kind:'kin-died',at:w.tick}];
    expect(validFamilyBereavement(observer.familyBereavement,observer.id,w.schemaVersion,w)).toBe(true);
    expect(validateWorld(w)).toEqual([]);
    // A kind that neither rule set gives is still refused.
    observer.familyBereavement=[{otherId:c.id,kind:'grandparent-died',at:w.tick}];
    expect(validFamilyBereavement(observer.familyBereavement,observer.id,w.schemaVersion,w)).toBe(false);
    observer.familyBereavement=[{otherId:c.id,kind:'kin-died',at:w.tick}];
    expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  });
});
