import {describe,expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {captureRelationshipIndex,knownRomanceChanceFactor,relationshipOpinionOffset,IMPLIED_FAMILY_THOUGHTS_580,IMPLIED_RELATIONSHIP_KINDS_580,RELATIONSHIP_IMPORTANCE,
  type RelationshipLink,type RelationshipViewKind} from '../src/sim/relationship-state.ts';
import {relationshipIndex,tryAddRelationship} from '../src/sim/relationship-runtime.ts';
import {captureRelationshipPeople} from '../src/sim/relationship-namespace.ts';
import {FAMILY_DEATH_LABELS,FAMILY_DEATH_LIMIT,familyBereavementThoughts,type FamilyDeathMemory} from '../src/sim/family-bereavement.ts';
import {validFamilyBereavementShape} from '../src/sim/family-bereavement-save.ts';
import {notifyMapLost,lostThoughtsAt,validLostMemories} from '../src/sim/world-map-lost.ts';
import {isCaravanCessionLoss261} from '../src/sim/caravan-person-lost-save-261.ts';
import {detachMapOwners} from '../src/sim/world-lost-owners.ts';
import {validWorldMapRegistry} from '../src/sim/world-map-save.ts';
import {bindBornHumanFaction259} from '../src/sim/world-affiliation-259.ts';
import {initialWorldPawns256} from '../src/sim/world-pawn-state-256.ts';
import {preparePassedToWorld256} from '../src/sim/world-pawn-transition-256.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import {opinionCauses,OPINION_RELATION_LABELS} from '../src/sim/social-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {RELATIONSHIP_LABELS} from '../src/ui/relationship-inspection.ts';
import {STARTING_RELATION_LABELS} from '../src/ui/starting-social-rows.ts';
import {NATIVE_RELATION_LABELS} from '../src/ui3d/native-inspector.ts';
import {IMPLIED_RELATION_LABELS_580} from '../src/sim/relationship-labels-580.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {notifyPawnDeath} from '../src/sim/bereavement.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {registryCamp,preparedMap} from './helpers/world-maps-v255.ts';
import type {Pawn,World} from '../src/sim/types.ts';

/** Synthetic family tree (Core PawnRelationWorker_* cases). Parent links are
 * child → parent; IDs are local test numbers, never a source save.
 *   1 ♀ + 2 ♂ → 4, 5 (full siblings)      1 ♀ + 3 ♂ → 6 (half sibling of 4, 5)
 *   4 + 7 → 8        5 + 10 → 9        6 → 11
 *   8 → 12           9 → 13
 *   12 → 15          13 → 16 */
const parent=(child:number,of:number):RelationshipLink=>({kind:'parent',aId:child,bId:of,recordedAt:0});
const TREE:readonly RelationshipLink[]=[parent(4,1),parent(4,2),parent(5,1),parent(5,2),parent(6,1),parent(6,3),
  parent(8,4),parent(8,7),parent(9,5),parent(9,10),parent(11,6),parent(12,8),parent(13,9),parent(15,12),parent(16,13)];
const TREE_IDS=[1,2,3,4,5,6,7,8,9,10,11,12,13,15,16];
/** me, other, other is my …, and other's view of me. */
const VIEWS:readonly [number,number,RelationshipViewKind,RelationshipViewKind][]=[
  [4,6,'half-sibling','half-sibling'],[8,1,'grandparent','grandchild'],[4,9,'nephew-or-niece','uncle-or-aunt'],[4,11,'nephew-or-niece','uncle-or-aunt'],
  [8,9,'cousin','cousin'],[8,11,'cousin','cousin'],[12,1,'great-grandparent','great-grandchild'],[12,5,'granduncle-or-grandaunt','grandnephew-or-grandniece'],
  [12,9,'cousin-once-removed','cousin-once-removed'],[12,13,'second-cousin','second-cousin'],[15,16,'kin','kin'],
];

describe('Schema 580 — Core implied blood relations',()=>{
  test('1. a four-generation tree finds every implied view both ways, ordered by importance; kin only without another view',()=>{
    const index=captureRelationshipIndex({links:[...TREE]},{implied580:true});
    expect(index.implied580).toBe(true);
    for(const [me,other,view,reverse] of VIEWS){
      expect(index.kinds(me,other),`${me}→${other}`).toEqual([view]);
      expect(index.kinds(other,me),`${other}→${me}`).toEqual([reverse]);
    }
    expect(index.kinds(4,5)).toEqual(['sibling']);
    expect(index.kinds(4,1)).toEqual(['parent']);expect(index.kinds(1,4)).toEqual(['child']);
    // A half uncle is an uncle: UncleOrAunt accepts a half sibling of my parent.
    expect(index.kinds(8,6)).toEqual(['uncle-or-aunt']);
    // Spouses of the family are not blood relations; strangers stay empty.
    expect(index.kinds(7,10)).toEqual([]);expect(index.kinds(7,4)).toEqual([]);expect(index.kinds(4,99)).toEqual([]);
    // Every implied view of the table is reached by the tree.
    const found=new Set(TREE_IDS.flatMap(a=>TREE_IDS.flatMap(b=>[...index.kinds(a,b)])));
    for(const view of IMPLIED_RELATIONSHIP_KINDS_580)expect(found.has(view),view).toBe(true);
    // Order and kin exclusivity over every pair.
    for(const a of TREE_IDS)for(const b of TREE_IDS){
      const kinds=index.kinds(a,b);
      for(let n=1;n<kinds.length;n++)expect(RELATIONSHIP_IMPORTANCE[kinds[n-1]!]).toBeGreaterThan(RELATIONSHIP_IMPORTANCE[kinds[n]!]);
      if(kinds.includes('kin'))expect(kinds).toEqual(['kin']);
      if(a!==b&&index.knownBloodRelated(a,b))expect(kinds.length,`${a}→${b}`).toBeGreaterThan(0);
    }
    // A direct relation and an implied one, by importance (lover 200 > cousin 155).
    const withLover=captureRelationshipIndex({links:[...TREE,{kind:'lover',aId:8,bId:9,recordedAt:0}]},{implied580:true});
    expect(withLover.kinds(8,9)).toEqual(['lover','cousin']);
  });

  test('2. without the option (schema 579) no implied view appears and kinds keep their earlier answers',()=>{
    const old=captureRelationshipIndex({links:[...TREE]}),implied=captureRelationshipIndex({links:[...TREE]},{implied580:true});
    expect(old.implied580).toBe(false);
    for(const a of [...TREE_IDS,99])for(const b of [...TREE_IDS,99]){
      expect(old.kinds(a,b)).toEqual(implied.kinds(a,b).filter(kind=>!(IMPLIED_RELATIONSHIP_KINDS_580 as readonly string[]).includes(kind)));
      expect(old.knownBloodRelated(a,b)).toBe(implied.knownBloodRelated(a,b));
    }
    expect(old.kinds(4,6)).toEqual([]);expect(old.kinds(8,1)).toEqual([]);
    // The runtime index follows the world schema.
    const w=medicalCamp(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];delete w.relationships;
    expect(tryAddRelationship(w,parent(b.id,a.id))).toBe(true);expect(tryAddRelationship(w,parent(c.id,b.id))).toBe(true);
    expect(relationshipIndex(w).kinds(c.id,a.id)).toEqual(['grandparent']);
    expect(relationshipIndex({...w,schemaVersion:579}).kinds(c.id,a.id)).toEqual([]);
  });

  test('3. opinion adds the Core offset of every relation (half sibling +15, great-grandparent +5)',()=>{
    const index=captureRelationshipIndex({links:[...TREE]},{implied580:true});
    expect(relationshipOpinionOffset(index,4,6)).toBe(15);expect(relationshipOpinionOffset(index,12,1)).toBe(5);
    expect(relationshipOpinionOffset(index,8,1)).toBe(15);expect(relationshipOpinionOffset(index,4,9)).toBe(10);expect(relationshipOpinionOffset(index,15,16)).toBe(5);
    expect(relationshipOpinionOffset(captureRelationshipIndex({links:[...TREE]}),4,6)).toBe(0);
    const w=medicalCamp(4),[mother,first,second,father2]=w.pawns as [Pawn,Pawn,Pawn,Pawn];delete w.relationships;
    for(const link of [parent(first.id,mother.id),parent(second.id,mother.id),parent(second.id,father2.id)])expect(tryAddRelationship(w,link)).toBe(true);
    const causes=opinionCauses(first,second.id,w.tick,w).filter(cause=>cause.kind.startsWith('relation-'));
    expect(causes).toEqual([expect.objectContaining({kind:'relation-half-sibling',value:15,label:expect.stringMatching(/^Demi-(frère|sœur)$/u)})]);
    expect(opinionCauses(first,second.id,w.tick,{...w,schemaVersion:579} as unknown as World).filter(cause=>cause.kind.startsWith('relation-'))).toEqual([]);
  });

  test('4. deaths give the thought of the most important relation; the seven distant views share MyKinDied and its limit',()=>{
    // 1,2 great-grandparents → 3 grandparent and 4 granduncle; 3 → 5 parent → 6 observer; 4 → 7 cousin once removed.
    const w=medicalCamp(7);delete w.relationships;
    const [gg1,gg2,grand,granduncle,mother,observer,removed]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn,Pawn,Pawn];
    for(const [n,p] of w.pawns.entries()){p.x=10+n;p.z=12;delete p.background;p.age={biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:1000*HUMAN_YEAR_TICKS};p.social={rng:1,memories:[]};p.priorities.basic=0;}
    for(const link of [parent(grand.id,gg1.id),parent(grand.id,gg2.id),parent(granduncle.id,gg1.id),parent(granduncle.id,gg2.id),
      parent(mother.id,grand.id),parent(observer.id,mother.id),parent(removed.id,granduncle.id)])expect(tryAddRelationship(w,link)).toBe(true);
    const index=relationshipIndex(w);
    expect(index.kinds(observer.id,grand.id)).toEqual(['grandparent']);expect(index.kinds(observer.id,gg1.id)).toEqual(['great-grandparent']);
    expect(index.kinds(observer.id,granduncle.id)).toEqual(['granduncle-or-grandaunt']);expect(index.kinds(observer.id,removed.id)).toEqual(['cousin-once-removed']);
    const kill=(p:Pawn)=>{controlledInjury(w,p,'heart',20000,'cut');expect(p.state).toBe('dead');notifyPawnDeath(w,p);};
    kill(grand);
    expect(observer.familyBereavement).toEqual([{otherId:grand.id,kind:'grandparent-died',at:w.tick}]);
    expect(familyBereavementThoughts(w,observer)).toEqual([expect.objectContaining({offset:-4,label:expect.stringMatching(new RegExp(`^Mort de ${grand.name} \\(grand-(père|mère)\\)$`,'u'))})]);
    // The grandparent's own relatives grieve with their own Core thought.
    expect(mother.familyBereavement?.map(m=>m.kind)).toEqual(['parent-died']);
    expect(granduncle.familyBereavement?.map(m=>m.kind)).toEqual(['sibling-died']);
    expect(removed.familyBereavement?.map(m=>m.kind)).toEqual(['uncle-or-aunt-died']);
    for(const p of [gg1,gg2,removed])kill(p);
    const kin=observer.familyBereavement!.filter(m=>m.kind==='kin-died');
    expect(kin.map(m=>m.otherId).sort((x,y)=>x-y)).toEqual([gg1.id,gg2.id,removed.id].sort((x,y)=>x-y));
    for(const thought of familyBereavementThoughts(w,observer).filter(t=>t.id.startsWith('family-kin-died')))expect(thought.offset).toBe(-4);
    expect(validateWorld(w)).toEqual([]);
    const resumed=deserializeWorld(serializeWorld(w));expect(resumed).toEqual(w);
    // One shared counter: ten distant deaths fit, an eleventh does not.
    const ten:FamilyDeathMemory[]=Array.from({length:FAMILY_DEATH_LIMIT},(_,n)=>({otherId:100+n,kind:'kin-died',at:w.tick}));
    expect(validFamilyBereavementShape(ten,580,w.tick)).toBe(true);
    expect(validFamilyBereavementShape([...ten,{otherId:200,kind:'kin-died',at:w.tick}],580,w.tick)).toBe(false);
    expect(validFamilyBereavementShape(observer.familyBereavement,580,w.tick)).toBe(true);
    expect(validFamilyBereavementShape(observer.familyBereavement,579,w.tick)).toBe(false);
    expect(validFamilyBereavementShape([{otherId:grand.id,kind:'parent-died',at:w.tick}],579,w.tick)).toBe(true);
    const old=JSON.parse(asOldSchema(serializeWorld(w),579)) as World;
    expect(old.pawns.find(p=>p.id===observer.id)!.familyBereavement).toBeUndefined();
    expect(old.pawns.find(p=>p.id===mother.id)!.familyBereavement?.map(m=>m.kind)).toEqual(['parent-died']);
    expect(old.pawns.find(p=>p.id===removed.id)!.familyBereavement).toBeUndefined();
    expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),579))).not.toThrow();
  });

  test('5. a fiancé left on a lost map gives MyFianceLost −18 and the map registry stays valid; a fiancé ceded to a caravan is admitted',()=>{
    const root=registryCamp();
    const factions:WorldFactionRegistry256={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:3,nextSettlementId:1,factions:[{id:1,def:'PlayerColony',hidden:false,name:'Prepared player',randomKey:1,colorFromSpectrum:0,leaderOwnerId:null,lifecycle259:{revision:1,defeated:false,temporary:false}},{id:2,def:'Pirate',hidden:false,name:'Prepared foreign',randomKey:2,colorFromSpectrum:.5,leaderOwnerId:null,lifecycle259:{revision:1,defeated:false,temporary:false}}],relations:[],settlements:[],leaders:[]};
    root.worldFactions=factions;root.worldPawns=initialWorldPawns256();
    const map=preparedMap(root,52,'camp'),victim=map.pawns[0]!,observer=root.pawns[0]!;
    expect(bindBornHumanFaction259(root,victim,1)).toBe(true);
    expect(tryAddRelationship(root,{kind:'fiance',aId:Math.min(observer.id,victim.id),bId:Math.max(observer.id,victim.id),recordedAt:root.tick})).toBe(true);
    notifyMapLost(root,map,1,false);
    const memories=root.worldGroups!.lostMemories;
    expect(memories).toContainEqual({receiverId:observer.id,mapId:1,otherId:victim.id,kind:'fiance-lost',at:root.tick});
    const fiance=lostThoughtsAt(observer,root.tick,memories.filter(m=>m.kind==='fiance-lost'),captureRelationshipPeople(root));
    expect(fiance).toEqual([expect.objectContaining({offset:-18})]);
    expect(validLostMemories(memories,root.tick,root.nextId,580)).toBe(true);
    // The defect: up to 579 the same memory makes the world unsavable.
    expect(validLostMemories(memories,root.tick,root.nextId,579)).toBe(false);
    expect(validLostMemories(memories.filter(m=>m.kind!=='fiance-lost'),root.tick,root.nextId,579)).toBe(true);
    // The actual removal of the map, as in the loss receipt test (declared preparation
    // of its archive): the campaign map registry, the save validator of these memories.
    const compact=detachMapOwners(map,1,52),human=compact.humans.find(h=>h.pawn===victim)!;
    const plan=preparePassedToWorld256(root.worldPawns!,{kind:'human',actor:victim,factionId:1,originMapId:1,context:compact.context,clockCore:0,enteredAtAbsCore:0,mode:'active',items:human.items,packed:human.packed},factions,{float(){return 0;}},{version:259,situation:'Free',conditions:[{factionId:1,defeated:false,temporary:false,techLevel:4},{factionId:2,defeated:false,temporary:false,techLevel:5}]});
    expect(plan.ok).toBe(true);if(!plan.ok)throw Error(plan.reason);plan.commit();
    compact.lostColonistIds259=[victim.id];compact.humans=compact.humans.filter(h=>h.pawn!==victim);map.pawns=map.pawns.filter(p=>p!==victim);
    root.worldGroups!.abandonedContents.push(compact);root.worldMaps!.sites=root.worldMaps!.sites.filter(m=>m.id!==1);root.worldMaps!.retired.push({id:1,tile:52,kind:'camp',createdAt:0,removedAt:0,reason:'abandon',markerUntilCore:1800000});
    expect(validWorldMapRegistry(root)).toBe(true);
    expect(validWorldMapRegistry({...root,schemaVersion:579})).toBe(false);
    root.worldGroups!.lostMemories=memories.filter(m=>m.kind!=='fiance-lost');expect(validWorldMapRegistry({...root,schemaVersion:579})).toBe(true);root.worldGroups!.lostMemories=memories;
    // Caravan cession (Give of a demanded person): its full validator needs a
    // geographic planet; the memory kinds it admits are checked here.
    expect(isCaravanCessionLoss261('fiance-lost',580)).toBe(true);expect(isCaravanCessionLoss261('fiance-lost',579)).toBe(false);
    expect(isCaravanCessionLoss261('sibling-lost',579)).toBe(true);expect(isCaravanCessionLoss261('kin-died',580)).toBe(false);
    for(const relation of IMPLIED_FAMILY_THOUGHTS_580){
      expect(isCaravanCessionLoss261(`${relation}-lost`,580)).toBe(true);expect(isCaravanCessionLoss261(`${relation}-lost`,579)).toBe(false);
    }
  });

  test('6. the romance factor is the product of every relation factor (grandparent and cousin once removed: 0.25 × 0.5)',()=>{
    // 1 → 2, 3 (siblings); 2 → 7 (Q); 3 → 5 → 6 (P); 6, 7 → 8 (me).
    // 1 is my great-grandparent through 7, so 3 is my granduncle; 5 is my
    // grandparent through 6, and my cousin once removed: its parent 3 is my granduncle.
    const links=[parent(2,1),parent(3,1),parent(5,3),parent(6,5),parent(7,2),parent(8,6),parent(8,7)];
    const index=captureRelationshipIndex({links},{implied580:true});
    expect(index.kinds(8,5)).toEqual(['grandparent','cousin-once-removed']);
    expect(knownRomanceChanceFactor(index,8,5)).toBeCloseTo(.125,12);
    expect(knownRomanceChanceFactor(captureRelationshipIndex({links}),8,5)).toBe(.25);
    // Close kin stays refused; distant kin alone weighs 0.5.
    const tree=captureRelationshipIndex({links:[...TREE]},{implied580:true});
    expect(knownRomanceChanceFactor(tree,4,5)).toBe(0);expect(knownRomanceChanceFactor(tree,15,16)).toBe(.5);
    expect(knownRomanceChanceFactor(tree,4,6)).toBeCloseTo(.03,12);expect(knownRomanceChanceFactor(tree,7,10)).toBe(1);
  });

  test('7. import: two people sharing both virtual parent records become siblings; a shared record alone is noted, not linked',()=>{
    const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=save.maps[0]!;
    const humans=map.things.filter(t=>t.def==='Human'),third=structuredClone(humans[1]!.node);
    at(third,'id')!.text='Human3';at(third,'name/first')!.text='Camille';at(third,'name/nick')!.text='Camille';
    const nodes=[humans[0]!.node,humans[1]!.node,third];
    for(const node of nodes)node.children.splice(0,node.children.length,...node.children.filter(c=>c.name!=='social'));
    const virtual=(...rows:[number,number][])=>`<social><directRelations /><virtualRelations>${rows.map(([record,start])=>`<li><def>Parent</def><record>RelationshipRecord_${record}</record><startTicks>${start}</startTicks></li>`).join('')}</virtualRelations></social>`;
    nodes[0]!.children.push(parseXml(virtual([901,1000],[902,2000])));
    nodes[1]!.children.push(parseXml(virtual([901,1500],[902,1500])));
    nodes[2]!.children.push(parseXml(virtual([901,1000],[903,1000],[999,1000])));
    map.things.push(readThing(third,'Pawn'));
    const record=(id:number,gender?:string)=>`<li><id>${id}</id>${gender?`<gender>${gender}</gender>`:''}<name>Fiche ${id}</name><references /></li>`;
    save.game.children.push(parseXml(`<relationshipRecords><records><keys><li>901</li><li>902</li><li>903</li></keys><values>${record(901,'Female')}${record(902,'Male')}${record(903)}</values></records></relationshipRecords>`));
    const conversion=convertRwsSave(save,{planet:false}),w=conversion.world;
    const [one,two,three]=['Human1','Human2','Human3'].map(id=>conversion.thingIds.get(id)!) as [number,number,number];
    expect(w.relationships?.links).toEqual([{kind:'sibling',aId:Math.min(one,two),bId:Math.max(one,two),recordedAt:200}]);
    const index=relationshipIndex(w);
    expect(index.kinds(one,two)).toEqual(['sibling']);expect(index.kinds(two,one)).toEqual(['sibling']);
    expect(index.kinds(one,three)).toEqual([]);expect(index.kinds(three,two)).toEqual([]);
    const tallies=[...conversion.notes.tallies.get('social')!.values()];
    expect(tallies).toContainEqual(expect.objectContaining({def:'Relation : fratrie par parents virtuels',status:'adapted',to:'sibling',count:1}));
    expect(tallies).toContainEqual(expect.objectContaining({def:'Relation : demi-fratrie par parent virtuel',status:'dropped',count:2}));
    expect(tallies).toContainEqual(expect.objectContaining({def:'Parent virtuel',status:'adapted',count:5}));
    expect(tallies.filter(t=>t.def==='Parent virtuel'&&t.status==='dropped').reduce((n,t)=>n+t.count,0)).toBe(2);
    expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  });

  test('7b. import: the same real mother and the same virtual father make Core full siblings (HasSameParent, gender by gender)',()=>{
    const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=save.maps[0]!;
    const humans=map.things.filter(t=>t.def==='Human'),mother=structuredClone(humans[1]!.node);
    at(mother,'id')!.text='Human4';at(mother,'name/first')!.text='Lou';at(mother,'name/nick')!.text='Lou';at(mother,'gender')!.text='Female';
    const nodes=[humans[0]!.node,humans[1]!.node,mother];
    for(const node of nodes)node.children.splice(0,node.children.length,...node.children.filter(c=>c.name!=='social'));
    const child=`<social><directRelations><li><def>Parent</def><otherPawn>Thing_Human4</otherPawn><startTicks>0</startTicks></li></directRelations><virtualRelations><li><def>Parent</def><record>RelationshipRecord_902</record><startTicks>0</startTicks></li></virtualRelations></social>`;
    nodes[0]!.children.push(parseXml(child));nodes[1]!.children.push(parseXml(child));nodes[2]!.children.push(parseXml('<social><directRelations /></social>'));
    map.things.push(readThing(mother,'Pawn'));
    save.game.children.push(parseXml('<relationshipRecords><records><keys><li>902</li></keys><values><li><id>902</id><gender>Male</gender><name>Fiche 902</name><references /></li></values></records></relationshipRecords>'));
    const conversion=convertRwsSave(save,{planet:false}),w=conversion.world;
    const [one,two,lou]=['Human1','Human2','Human4'].map(id=>conversion.thingIds.get(id)!) as [number,number,number];
    const index=relationshipIndex(w);
    expect(index.kinds(one,two)).toEqual(['sibling']);expect(index.kinds(one,lou)).toEqual(['parent']);expect(index.kinds(lou,two)).toEqual(['child']);
    expect([...conversion.notes.tallies.get('social')!.values()]).toContainEqual(expect.objectContaining({def:'Relation : fratrie par parents virtuels',status:'adapted',to:'sibling',count:1}));
    expect(validateWorld(w)).toEqual([]);
  });

  test('8. labels: no table shows « ?? », every view has a label',()=>{
    const views=Object.keys(RELATIONSHIP_IMPORTANCE);
    expect(views).toHaveLength(25);
    for(const table of [OPINION_RELATION_LABELS,RELATIONSHIP_LABELS,STARTING_RELATION_LABELS,NATIVE_RELATION_LABELS] as Readonly<Record<string,string>>[]){
      for(const view of views)expect(table[view],view).toMatch(/^[^?]+$/u);
      expect(Object.values(table).join('|')).not.toContain('??');
    }
    for(const view of IMPLIED_RELATIONSHIP_KINDS_580)expect(IMPLIED_RELATION_LABELS_580[view]).toBeTruthy();
    expect(Object.values(FAMILY_DEATH_LABELS).join('|')).not.toContain('??');
    expect(FAMILY_DEATH_LABELS['fiance-died']).toBe('fiancé·e');expect(FAMILY_DEATH_LABELS['kin-died']).toBe('parent éloigné');
    expect(OPINION_RELATION_LABELS.fiance).toBe('Fiancé·e');
  });
});
