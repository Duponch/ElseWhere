import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {CLASSIC_SCENARIOS_655} from '../src/sim/scenario-classics-655';
import {validScenario655} from '../src/sim/scenario-model-655';
import {startPlan655,type ClassicScenarioId655} from '../src/sim/scenario-start-655';
import {prepareStartingDraftPawns496,rerollStartingDraftPawns496} from '../src/sim/starting-draft-pawns-496';
import {stepWorld} from '../src/sim/engine';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings';
import {scenarioGame655} from './helpers/scenario-game-655';

const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,16);
const SEED='Camp2274 preview 256 🌲';
/** Measured on the code before schema 655 (commit 106728ef6): the prepared
 * candidates, then the same after renewing the first one. */
const BEFORE:Readonly<Record<ClassicScenarioId655,readonly [string,string]>>={
 crashlanded:['773852d7549eee5f','54244b2e8c244e7d'],'lost-tribe':['d23787f81caa2e06','cd8a4bdb15451a15'],
 'rich-explorer':['1ca275602e98eb8e','186e3b8d16b90206'],'naked-brutality':['43b2d5f94f2fd683','f73eb6b8c8578e02'],
};

test('the four classic scenarios are valid instances of the model with the numbers of Core',()=>{
 for(const scenario of Object.values(CLASSIC_SCENARIOS_655))expect(validScenario655(structuredClone(scenario)),scenario.name).toBe(true);
 const plan=(id:ClassicScenarioId655)=>startPlan655(id);
 expect([plan('crashlanded').count,plan('lost-tribe').count,plan('rich-explorer').count,plan('naked-brutality').count]).toEqual([3,5,1,1]);
 expect([plan('crashlanded').standing,plan('lost-tribe').standing,plan('lost-tribe').tribal,plan('rich-explorer').tribal]).toEqual([false,true,true,false]);
 expect(plan('rich-explorer').research).toEqual(['gun-turrets']);
 expect([plan('naked-brutality').naked,plan('naked-brutality').noPossessions,plan('crashlanded').noPossessions]).toEqual([true,true,false]);
 expect(plan('crashlanded').things.slice(0,4)).toEqual([{item:'silver',quantity:800},{item:'survival-meal',quantity:50},{item:'medicine',quantity:30},{item:'component',quantity:30}]);
 expect(plan('crashlanded').scatter).toEqual([{item:'steel',count:450,near:true,roof:true},{item:'wood',count:300,near:true,roof:true},{item:'ship-chunk',count:3,near:false,roof:false},{item:'steel',count:720,near:false,roof:true},{item:'survival-meal',count:7,near:false,roof:true}]);
});

test('read through the model, each classic start draws exactly the same people as before',()=>{
 const drafts=new Map<string,ReturnType<typeof draftFor>>();
 function draftFor(playerDef:'PlayerColony'|'PlayerTribe'){
  const iterator=generateGeographicWorldDraft256({seed:SEED,settings:{...defaultWorldGenerationSettings(),rainfall:4,temperature:2},tick:0,nextThingId:1,playerDef,playerName:'QA436'} as never);
  let next=iterator.next();while(!next.done)next=iterator.next();return next.value;
 }
 for(const id of Object.keys(BEFORE) as ClassicScenarioId655[]){
  const faction=startPlan655(id).faction;if(!drafts.has(faction))drafts.set(faction,draftFor(faction));
  const draft=structuredClone(drafts.get(faction)!),seed=captureGeneratedGeography256(draft).surface.generationSeed;
  const first=prepareStartingDraftPawns496(draft,id,{seed}),renewed=rerollStartingDraftPawns496(draft,first.roster,1);
  expect([hash(first),hash(renewed)],id).toEqual(BEFORE[id]);
 }
},60_000);

/** Same commit: people and next identifier 60 ticks after the landing, with
 * the renewed candidates. */
test('the same classic makes the same number of people and things as before',()=>{
 const {world}=scenarioGame655('crashlanded',SEED,undefined,true);stepWorld(world,60);
 expect([world.scenario?.id,world.pawns.length,world.nextId,world.gameProfile?.scenario655]).toEqual(['crashlanded',3,22916,undefined]);
 expect(world.miscIncidents?.scenario655).toBeUndefined();
},60_000);
