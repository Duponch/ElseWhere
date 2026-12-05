import {expect,test} from 'vitest';
import {CLASSIC_STARTS_436,type ClassicScenario436} from '../src/sim/classic-start-436.ts';
import {createStartingCandidateRoster,previewStartingParty} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {prepareStartingDraftPawns496} from '../src/sim/starting-draft-pawns-496.ts';
import {captureStartingWorldNames491} from '../src/sim/starting-world-names-491.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {NATIVE_STARTING_HUMAN_SCHEMA_496} from '../src/sim/native-human-identity-256.ts';
import {STARTING_LOOSE_POSSESSIONS_SCHEMA_501} from '../src/sim/starting-possessions-501.ts';
import {STARTING_POSSESSION_ITEMS_501} from '../src/sim/starting-possession-defs-501.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import {architectToolAvailable} from '../src/ui/architect-availability.ts';
import type {World} from '../src/sim/types.ts';

function drain<T>(iterator:Generator<unknown,T,void>):T {
 let next=iterator.next();
 while(!next.done)next=iterator.next();
 return next.value;
}

for(const id of Object.keys(CLASSIC_STARTS_436) as ClassicScenario436[]){
 const profile=CLASSIC_STARTS_436[id];
 test(`${id} conserve les huit dossiers et le vrai mode d’arrivée`,()=>{
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:profile.faction,playerName:'QA436'}));
  const geography=captureGeneratedGeography256(draft),start={draft,geography,tile:27029,size:200 as const,scenario:id};
  const startingNames=id==='rich-explorer'?handMadeStartingNames():undefined;
  const worldNames491=startingNames?captureStartingWorldNames491(draft.factions.leaders.map(owner=>owner.pawn)):undefined;
  const selection=prepareStartingDraftPawns496(draft,id,{seed:geography.surface.generationSeed,...startingNames?{startingNames}:{}}),roster=selection.roster;
  expect(selection.selected).toHaveLength(profile.count);
  const advertised=previewStartingParty(selection.seed,selection.selected,undefined,id);
  expect(advertised.pawns).toHaveLength(profile.count);
  expect(validStartingOriginalRequest256({...selection,selected:roster.slice(0,3)})).toBe(false);
  if(startingNames){
   expect(worldNames491!.length).toBeGreaterThan(0);
   const foreignRoster=createStartingCandidateRoster(343017,{scenario:id,startingNames,worldNames491:worldNames491!.slice(1)});
   const foreign=startingOriginalRequestFromRoster256(343017,foreignRoster,id);
   expect(validStartingOriginalRequest256(foreign)).toBe(true);
   expect(()=>createGeographicNewGame256({...start,startingParty:foreign},{shrines750:ACTUAL_SHRINES_750_256}).next()).toThrow('Le registre des noms appartient à un autre monde préparé.');
  }
  const w=drain(createGeographicNewGame256({...start,startingParty:selection},{shrines750:ACTUAL_SHRINES_750_256}));
  const receipts=selection.selected.flatMap(candidate=>(candidate.possessions501??[]).flatMap(row=>{
   const item=STARTING_POSSESSION_ITEMS_501[row.def];return item&&row.count>0?[{row,item,pawnId:candidate.birthId496}]:[];
  }));
  expect(w.scenario?.id).toBe(id);
  expect(w.worldPawns?.owners.filter(o=>o.startingPawnLeftBehind)).toHaveLength(8-profile.count);
  expect(w.worldPawns?.owners.filter(o=>o.startingPawnLeftBehind).map(o=>o.actor.id)).toEqual(roster.slice(profile.count).map(d=>d.birthId496));
  const json=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(json))).toBe(json);
  expect(()=>deserializeWorld(asOldSchema(json,435))).toThrow();
  // The projection removes the future convention for valid historic fixtures.
  // Reinsert the actual future identity to exercise this strict refusal.
  const historical=JSON.parse(asOldSchema(json,NATIVE_STARTING_HUMAN_SCHEMA_496-1)) as World;
  const owner=w.worldPawns!.owners.find(o=>o.kind==='human'&&o.startingPawnLeftBehind&&o.actor.nativeHuman?.startingName496);
  if(owner?.kind!=='human')throw Error('Missing native starting identity');
  const original=owner.actor;
  const future=historical.worldPawns!.owners.find(o=>o.actor.id===original.id)!.actor;
  Object.assign(future,{nativeHuman:original.nativeHuman,name:original.name});
  expect(()=>deserializeWorld(JSON.stringify(historical))).toThrow('Invalid version495 save');
  if(id==='lost-tribe'){
   expect(w.startingArrival).toBeUndefined();
   expect(w.pawns.map(p=>p.id)).toEqual(selection.selected.map(d=>d.birthId496));
   expect(w.pawns.map(p=>p.hunger)).toEqual(advertised.pawns.map(p=>p.hunger));
   for(const candidate of selection.selected){
    expect(w.piles.filter(p=>(p.owner.type==='apparel'||p.owner.type==='inventory')&&p.owner.pawnId===candidate.birthId496)).toEqual(candidate.birthGear496);
   }
   expect(w.wildlife?.animals.filter(a=>a.startingPet)).toHaveLength(3);
   expect(w.research?.pemmican?.completedAt).toBe(0);
   expect(w.research?.electricity?.completedAt).toBeUndefined();
   expect(architectToolAvailable(w,'bed')).toBe(false);
   expect(architectToolAvailable(w,'bedroll')).toBe(true);
   const totals=new Map<string,number>(profile.supplies);
   for(const {item,row} of receipts)totals.set(item,(totals.get(item)??0)+row.count);
   for(const [item,count] of totals)expect(w.piles.filter(p=>p.item===item&&p.owner.type==='ground').reduce((n,p)=>n+p.quantity,0),item).toBe(count);
  }else{
   const arrival=w.startingArrival;
   if(!arrival||arrival.phase==='opened'||!('animals'in arrival.pods[0]!))throw Error('Missing physical starting pod');
   expect(w.pawns).toHaveLength(0);
   expect(arrival.pods).toHaveLength(1);
   const pod=arrival.pods[0]!;
   expect(pod.pawn.id).toBe(selection.selected[0]!.birthId496);
   expect(pod.items.filter(p=>p.owner.type==='starting-pod').map(p=>[p.item,p.quantity])).toEqual([...profile.supplies,...receipts.map(({item,row})=>[item,row.count])]);
   if(receipts.length){
    expect(pod.possessions501?.map(({id,...receipt})=>({...receipt,itemId:pod.items.find(p=>p.id===id)!.item}))).toEqual(receipts.map(({row,item,pawnId})=>({...row,pawnId,itemId:item})));
    expect(()=>deserializeWorld(asOldSchema(json,STARTING_LOOSE_POSSESSIONS_SCHEMA_501-1))).toThrow(/Invalid version500 save/);
   }else expect(pod.possessions501).toBeUndefined();
   if(id==='naked-brutality')expect(selection.roster.every(candidate=>candidate.possessions501?.length===0)).toBe(true);
   expect(pod.items.filter(p=>p.owner.type!=='starting-pod')).toEqual(selection.selected[0]!.birthGear496);
   expect(pod.animals).toHaveLength(profile.pets);
   expect(w.research?.gunTurrets?.completedAt).toBe(id==='rich-explorer'?0:undefined);
   stepWorld(w,35);
   expect(w.startingArrival?.phase).toBe('opened');
   expect(w.pawns).toHaveLength(1);
   for(const item of selection.selected[0]!.birthGear496!)expect(w.piles.find(p=>p.id===item.id)).toEqual(item);
   if(startingNames)expect(w.pawns[0]!.name).toBe(advertised.pawns[0]!.name);
  }
 },180000);
}
