import {expect,test,vi} from 'vitest';
import {prepareStartingDraftPawns496} from '../src/sim/starting-draft-pawns-496.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import {asOldSchema,withHistoricalTamenessDeadlines593,withoutAncientDecor628} from './scenarios/old-schema.ts';
import {STARTING_BOOK_REDRESS_SCHEMA_521} from '../src/sim/starting-book-redress-521.ts';
import {STARTING_BOOK_RELATIONS_SCHEMA_522} from '../src/sim/starting-book-relations-522.ts';
import {mapObjectActions,mapSelectionShortcut} from '../src/ui/map-object-actions.ts';
import {applyMaterialPermission256} from '../src/sim/material-permission-256.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';

/** A fixture controls only the advertised possession draw after the true
 * native human exists. The original constructor and its RNG work still run;
 * the map, envelope, inner, book and transfer have no mocked implementation. */
vi.mock('../src/sim/starting-possession-defs-501.ts',async importOriginal=>{
 const core=await importOriginal<typeof import('../src/sim/starting-possession-defs-501.ts')>();
 return {...core,drawPawnStartingPossessions501:(...args:Parameters<typeof core.drawPawnStartingPossessions501>)=>{
  core.drawPawnStartingPossessions501(...args);
  return {possessions:[{def:'TextBook',count:1},{def:'Urn',count:1}],unrepresented:[]};
 }};
});
const controlled=vi.hoisted(()=>({childId:0}));
vi.mock('../src/sim/starting-origin-relations-496.ts',async importOriginal=>{
 const core=await importOriginal<typeof import('../src/sim/starting-origin-relations-496.ts')>();
 return {...core,drawOriginRelation496:(...args:Parameters<typeof core.drawOriginRelation496>)=>{
  const [state,,people,kinds,request]=args;
  if(controlled.childId&&!request.player&&(request.version??0)>=STARTING_BOOK_RELATIONS_SCHEMA_522){
   if(!kinds.includes('sibling'))return;
   const person=people.find(slot=>slot.player&&!state.links.some(link=>link.kind==='parent'&&link.aId===slot.pawn.id));
   if(!person)throw Error('Missing a real candidate with no known parents');
   controlled.childId=person.pawn.id;return {person,kind:'sibling' as const};
  }
  return core.drawOriginRelation496(...args);
 }};
});
function drain<T>(iterator:Generator<unknown,T,void>):T {let next=iterator.next();while(!next.done)next=iterator.next();return next.value;}

test('a native selected owner carries a real book and minified furniture through pending save, capsule opening and normal packed save',()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA514'}));
 const geography=captureGeneratedGeography256(draft),selection=prepareStartingDraftPawns496(draft,'rich-explorer',{seed:geography.surface.generationSeed,startingNames:handMadeStartingNames()});
 const originalId=selection.selected[0]!.birthId496;
 controlled.childId=originalId!;
 const world=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'rich-explorer',startingParty:selection},{shrines750:ACTUAL_SHRINES_750_256}));
 const arrival=world.startingArrival;if(!arrival||arrival.phase==='opened'||!('packed514'in arrival.pods[0]!))throw Error('Missing actual packed capsule');
 const pod=arrival.pods[0]!,pack=pod.packed514![0]!,receipt=pod.receiptsPacked514![0]!,book=pod.items.find(p=>p.book)!;
 expect(pod.pawn.id).toBe(originalId);expect(receipt.pawnId).toBe(originalId);expect(pod.possessions501![0]!.pawnId).toBe(originalId);
 // The transient author and its gear are born between these real objects.
 expect(pack.building.id).toBeGreaterThan(book.id+1);expect(pack.minifiedId514).toBe(pack.building.id+1);
 const parents=world.relationships!.links.filter(link=>link.kind==='parent'&&link.aId===controlled.childId);
 expect(parents).toHaveLength(2);
 for(const {bId} of parents){
  expect(bId).toBeGreaterThan(book.id+1);expect(bId).toBeLessThan(pack.building.id);
  expect(world.worldPawns!.owners.find(row=>row.actor.id===bId)?.kind).toBe('human');
 }
 expect(world.relationships!.links.some(link=>link.aId===book.id+1||link.bId===book.id+1)).toBe(false);
 expect(pod.order.slice(-2)).toEqual([{kind:'item',id:book.id},{kind:'packed',id:pack.minifiedId514}]);
 expect(world.packed).not.toContain(pack);expect(world.structures).not.toContain(pack.building);expect(world.piles).not.toContain(book);
 expect(validateWorld(world)).toEqual([]);
 const json=serializeWorld(world),restored=deserializeWorld(json);expect(serializeWorld(restored)).toBe(json);
 // Below 593 the pet's first Tameness deadline is the historical 7.5 days (legacy-pets-593.ts).
 const historical=(()=>{
  // The named regions of the planet (607) are absent below their schema, like the ruined decor of a new map (628).
  const strip=(o:unknown):void=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(strip);return;}
   const r=o as Record<string,unknown>;
   if(r.revision===3&&r.geography&&typeof r.geography==='object')delete (r.geography as Record<string,unknown>).features;
   Object.values(r).forEach(strip);};
  const parsed=JSON.parse(withoutAncientDecor628(withHistoricalTamenessDeadlines593(json)));strip(parsed);return JSON.stringify(parsed);
 })();
 expect(serializeWorld(deserializeWorld(asOldSchema(json,517)))).toBe(historical);
 expect(serializeWorld(deserializeWorld(asOldSchema(json,518)))).toBe(historical);
 expect(serializeWorld(deserializeWorld(asOldSchema(json,519)))).toBe(historical);
 expect(serializeWorld(deserializeWorld(asOldSchema(json,STARTING_BOOK_REDRESS_SCHEMA_521-1)))).toBe(historical);
 expect(serializeWorld(deserializeWorld(asOldSchema(json,STARTING_BOOK_RELATIONS_SCHEMA_522-1)))).toBe(historical);
 expect(()=>deserializeWorld(asOldSchema(json,513))).toThrow(/Invalid version513 save/);
 const old=JSON.parse(json);old.startingArrival.pods[0].packed514[0].building.id=book.id;expect(()=>deserializeWorld(JSON.stringify(old))).toThrow();
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
 expect(decoder.adopt(structuredClone(encoder.encode(restored,0,0,true))).status).toBe('applied');
 stepWorld(restored,35);expect(restored.startingArrival?.phase).toBe('opened');
 const openedFrame=decoder.adopt(structuredClone(encoder.encode(restored,0,1)));
 expect(openedFrame.status,openedFrame.status==='resync'?openedFrame.reason:undefined).toBe('applied');
 const opened=restored.packed.find(p=>p.minifiedId514===receipt.id)!;
 expect(opened).toMatchObject({building:pack.building,minifiedId514:receipt.id,forbidden514:true,owner:{type:'ground'}});
 expect(restored.piles.find(p=>p.id===book.id)?.book).toEqual(book.book);expect(restored.pawns.some(p=>p.id===originalId)).toBe(true);
 expect(validateWorld(restored)).toEqual([]);
 const saved=serializeWorld(restored);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 const actions=mapObjectActions(restored,{kind:'packed',id:opened.building.id});expect(actions.find(a=>a.id==='material-permission')?.label).toBe('Autoriser');
 const shortcut=mapSelectionShortcut(restored,[{kind:'packed',id:opened.building.id}],'f');expect(shortcut?.commands).toEqual([{type:'material-forbid',pileId:receipt.id,forbidden:false}]);
 expect(applyMaterialPermission256(restored,shortcut!.commands[0] as Parameters<typeof applyMaterialPermission256>[1])).toEqual({ok:true});
 expect(opened).not.toHaveProperty('forbidden514');expect(validateWorld(restored)).toEqual([]);
// About 210 s on this machine at schema 594 (session 593 measured it), past
// the former 180 s.
},400000);
