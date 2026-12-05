import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {at,parseXml} from '../src/import/rimworld/xml.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {captureCoupleMapContext285} from '../src/sim/couple-save-285.ts';
import {opinionOfLoverThought350} from '../src/sim/mood-pool-350.ts';
import {relationshipHousingThought} from '../src/sim/relationship-housing.ts';
import {captureRelationshipPeople} from '../src/sim/relationship-namespace.ts';
import {relationshipIndex,replaceRelationshipLinks} from '../src/sim/relationship-runtime.ts';
import {validateRelationships} from '../src/sim/relationship-save.ts';
import {COMPLETE_DIRECT_RELATIONS_SCHEMA_499,CONCURRENT_PARTNER_VERSION,livingPartnerId,relationshipLinkCompare,type RelationshipLink} from '../src/sim/relationship-state.ts';
import {performRomanceExchange} from '../src/sim/romance.ts';
import {addRomanceMemory} from '../src/sim/romance-memories.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {Pawn} from '../src/sim/types.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

const link=(kind:RelationshipLink['kind'],a:Pawn,b:Pawn,at:number):RelationshipLink=>
 ({kind,aId:Math.min(a.id,b.id),bId:Math.max(a.id,b.id),recordedAt:at});

test('concurrent direct partners are valid facts; legacy schema and endpoints stay strict',()=>{
 const w=medicalCamp(4),[a,b,c,d]=w.pawns as [Pawn,Pawn,Pawn,Pawn];
 const links=[link('spouse',a,b,0),link('lover',a,c,w.tick),link('fiance',a,d,w.tick)].sort(relationshipLinkCompare);
 const context={tick:w.tick,nextId:w.nextId,people:captureRelationshipPeople(w)};
 expect(validateRelationships({links},context,CONCURRENT_PARTNER_VERSION-1)).toBe(false);
 expect(validateRelationships({links},context,CONCURRENT_PARTNER_VERSION)).toBe(true);
 const away=new Map(context.people);away.set(b.id,{...away.get(b.id)!,status:'away'});
 expect(validateRelationships({links},{...context,people:away},CONCURRENT_PARTNER_VERSION)).toBe(true);
 expect(replaceRelationshipLinks(w,links)).toBe(true);
 for(const p of [b,c,d])expect(relationshipIndex(w).kinds(a.id,p.id)).toHaveLength(1);
 expect(livingPartnerId(relationshipIndex(w),context.people,a.id)).toBeDefined();
 const before=serializeWorld(w);
 const old=asOldSchema(before,CONCURRENT_PARTNER_VERSION-1);
 expect(serializeWorld(deserializeWorld(old))).toBe(serializeWorld(numberOnlyWorld(JSON.parse(old))));
 const forged=JSON.parse(old);forged.relationships.links=links;
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/contradictory living partners/);
 for(const bad of [link('spouse',a,c,w.tick),link('ex-lover',a,c,w.tick)]){
  expect(validateRelationships({links:[...links,bad].sort(relationshipLinkCompare)},context,COMPLETE_DIRECT_RELATIONS_SCHEMA_499-1)).toBe(false);
 }
 for(const bad of [link('lover',a,c,w.tick),{...link('lover',a,c,w.tick),bId:w.nextId+1}]){
  expect(replaceRelationshipLinks(w,[...links,bad])).toBe(false);expect(serializeWorld(w)).toBe(before);
 }
 expect(deserializeWorld(before)).toEqual(w);
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
});

test('direct family, present and past couple links survive save and transport while the previous schema refuses them',()=>{
 const w=medicalCamp(2),[a,b]=w.pawns as [Pawn,Pawn];
 const old=asOldSchema(serializeWorld(w),COMPLETE_DIRECT_RELATIONS_SCHEMA_499-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const sibling=link('sibling',a,b,0),spouse=link('spouse',a,b,4),ex=link('ex-lover',a,b,1);
 expect(replaceRelationshipLinks(w,[sibling,spouse,ex])).toBe(true);
 addRomanceMemory(a,b.id,'breakup-opinion',w.tick);
 expect(relationshipIndex(w).kinds(a.id,b.id)).toEqual(['spouse','sibling','ex-lover']);
 const encoded=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(encoded))).toBe(encoded);
 const decoder=new SnapshotDecoder();
 expect(decoder.adopt(structuredClone(new SnapshotEncoder().encode(w,0,0))).status).toBe('applied');
 expect(()=>deserializeWorld(asOldSchema(encoded,COMPLETE_DIRECT_RELATIONS_SCHEMA_499-1))).toThrow(/Close family has a contradictory couple link/);
 expect(performRomanceExchange(w,a,b,'breakup')).toBe('broken-up');
 expect(w.relationships!.links).toEqual([sibling,ex,link('ex-spouse',a,b,w.tick)].sort(relationshipLinkCompare));
});

test.each([['lover','spouse'],['lover','fiance'],['fiance','spouse']] as const)(
 'the same pair cannot have both %s and %s even with different dates',(first,second)=>{
  const w=medicalCamp(2),[a,b]=w.pawns as [Pawn,Pawn];
  const current=link(first,a,b,1),conflict=link(second,a,b,2);
  expect(replaceRelationshipLinks(w,[current])).toBe(true);
  const before=serializeWorld(w);
  expect(replaceRelationshipLinks(w,[current,conflict])).toBe(false);
  expect(serializeWorld(w)).toBe(before);
  const corrupt={...w,relationships:{links:[current,conflict].sort(relationshipLinkCompare)}};
  expect(()=>serializeWorld(corrupt)).toThrow(/Contradictory couple history/);
  expect(()=>deserializeWorld(JSON.stringify(corrupt))).toThrow(/Contradictory couple history/);
 });

test.each([[1,'engaged'],[15400,'declined']] as const)('a proposal replaces the current relation and preserves the earlier split date (%s)',(rng,result)=>{
 const w=medicalCamp(2),[a,b]=w.pawns as [Pawn,Pawn];
 const lover=link('lover',a,b,20),ex=link('ex-lover',a,b,0);
 expect(replaceRelationshipLinks(w,[lover,ex])).toBe(true);
 a.social={rng,memories:[]};
 expect(performRomanceExchange(w,a,b,'marriage-proposal')).toBe(result);
 expect(w.relationships!.links).toEqual(result==='engaged'?[link('fiance',a,b,w.tick),ex]:[ex]);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

test('a later partner sharing another owned bed in the same room satisfies housing',()=>{
 const w=medicalCamp(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];
 for(let x=10;x<=20;x++){fixtureBuilding(w,'wall',x,10);fixtureBuilding(w,'wall',x,20);}
 for(let z=11;z<20;z++){fixtureBuilding(w,'wall',10,z);fixtureBuilding(w,'wall',20,z);}
 const own=fixtureBuilding(w,'bed',12,12),shared=fixtureBuilding(w,'bed',14,12),outside=fixtureBuilding(w,'bed',4,4);
 a.bedId=own.id;b.bedId=outside.id;c.bedId=shared.id;
 expect(replaceRelationshipLinks(w,[link('spouse',a,b,0),link('lover',a,c,0)])).toBe(true);
 expect(relationshipHousingThought(w,a)).toBeUndefined();
 c.bedId=null;
 expect(relationshipHousingThought(w,a)).toMatchObject({offset:-4});
});

test('a breakup changes only its actual pair and preserves every other living partner',()=>{
 const w=medicalCamp(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];
 const spouse=link('spouse',a,b,0);
 expect(replaceRelationshipLinks(w,[spouse,link('lover',a,c,0)])).toBe(true);
 expect(performRomanceExchange(w,a,c,'breakup')).toBe('broken-up');
 expect(w.relationships!.links).toContainEqual(spouse);
 expect(relationshipIndex(w).kinds(a.id,c.id)).toEqual(['ex-lover']);
 expect(validateWorld(w)).toEqual([]);
 expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('any eligible partner sharing the owned bed satisfies housing, including the later fiancé',()=>{
 const w=medicalCamp(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn],bed=fixtureBuilding(w,'double-bed',12,12);
 expect(replaceRelationshipLinks(w,[link('spouse',a,b,0),link('fiance',a,c,0)])).toBe(true);
 Object.assign(a,{bedId:bed.id,bedSlot:0});Object.assign(c,{bedId:bed.id,bedSlot:1});
 let reads=0;
 expect(relationshipHousingThought(w,a,()=>{reads++;throw Error('Shared bed needs no topology');})).toBeUndefined();
 expect(reads).toBe(0);
 expect(captureCoupleMapContext285(w).partners.get(a.id)).toEqual(new Set([b.id,c.id]));
 c.bedId=null;delete c.bedSlot;
 expect(relationshipHousingThought(w,a)).toMatchObject({offset:-4});
 c.state='dead';b.state='dead';
 expect(relationshipHousingThought(w,a)).toBeUndefined();
});

test('partner mood selects the most liked living direct partner, including fiancé',()=>{
 const w=medicalCamp(3),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];
 expect(replaceRelationshipLinks(w,[link('spouse',a,b,0),link('fiance',a,c,0)])).toBe(true);
 // Equal base profiles: fiancé has Core +35 while spouse has +30.
 expect(opinionOfLoverThought350(w,a)?.id).toBe(`opinion-of-lover-${c.id}`);
 c.state='dead';
 expect(opinionOfLoverThought350(w,a)?.id).toBe(`opinion-of-lover-${b.id}`);
});

test('RWS import retains different direct facts on one pair and a concurrent lover without duplicating reciprocal records',()=>{
 const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),map=save.maps[0]!;
 const humans=map.things.filter(t=>t.def==='Human'),third=structuredClone(humans[1]!.node);
 at(third,'id')!.text='Human3';at(third,'name/first')!.text='Camille';at(third,'name/nick')!.text='Camille';
 const nodes=[humans[0]!.node,humans[1]!.node,third];
 for(const node of nodes)node.children.splice(0,node.children.length,...node.children.filter(c=>c.name!=='social'));
 const rows=(kind:string,id:number,start:number)=>`<li><def>${kind}</def><otherPawn>Thing_Human${id}</otherPawn><startTicks>${start}</startTicks></li>`;
 nodes[0]!.children.push(parseXml(`<social><directRelations>${rows('Spouse',2,2000)}${rows('ExLover',2,0)}${rows('Lover',3,2000)}</directRelations></social>`));
 nodes[1]!.children.push(parseXml(`<social><directRelations>${rows('Spouse',1,2000)}${rows('ExLover',1,0)}</directRelations></social>`));
 third.children.push(parseXml(`<social><directRelations>${rows('Lover',1,2000)}</directRelations></social>`));
 map.things.push(readThing(third,'Pawn'));
 const conversion=convertRwsSave(save,{planet:false}),w=conversion.world;
 expect(w.relationships?.links.map(l=>l.kind).sort()).toEqual(['ex-lover','lover','spouse']);
 const tallies=[...conversion.notes.tallies.get('social')!.values()];
 for(const kind of ['Spouse','ExLover','Lover'])expect(tallies).toContainEqual(expect.objectContaining({def:`Relation : ${kind}`,status:'exact',count:1}));
 expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});
