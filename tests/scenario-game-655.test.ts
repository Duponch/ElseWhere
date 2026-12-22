import {beforeAll,expect,test} from 'vitest';
import {advanceWorldCore297,applyCommand,stepWorld} from '../src/sim/engine';
import {reconcilePawnHealth} from '../src/sim/health';
import {MALNUTRITION_UNIT} from '../src/sim/malnutrition';
import {researchUnlocked} from '../src/sim/research';
import {buildingAllowed655,incidentDisabled655,planetDestroyed655,questDisabled655} from '../src/sim/scenario-rules-655';
import {permanent655} from '../src/sim/scenario-map-state-655';
import {bindScenarioStats655,scenarioStat655} from '../src/sim/scenario-stats-655';
import type {Scenario655,ScenarioPart655} from '../src/sim/scenario-model-655';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {TICKS_PER_DAY,type World} from '../src/sim/types';
import {asOldSchema} from './scenarios/old-schema';
import {scenarioGame655} from './helpers/scenario-game-655';

const scenario=(parts:ScenarioPart655[]):Scenario655=>({name:'Essai',summary:'s',description:'d',faction:'PlayerColony',parts:[
 {def:'ConfigPage_ConfigureStartingPawns',count:2,choices:4},{def:'PlayerPawnsArriveMethod',method:'Standing'},...parts]});
const RULES=scenario([
 {def:'StartingThing_Defined',item:'survival-meal',count:30},{def:'StartingThing_Defined',item:'silver',count:700},{def:'StartingAnimal',kind:'husky',count:2,bond:0},{def:'StartingResearch',project:'gun-turrets'},{def:'NoPossessions'},
 {def:'PawnFilter_Age',min:30,max:40},{def:'ForcedTrait',trait:'pessimist',chance:1,context:'PlayerStarter'},{def:'SetNeedLevel',need:'Food',min:.4,max:.4,chance:1,context:'PlayerStarter'},{def:'Naked',chance:1,context:'PlayerStarter'},
 {def:'PermanentGameCondition',condition:'Eclipse'},{def:'PermanentGameCondition',condition:'ToxicFallout'},{def:'StatFactor',stat:'MoveSpeed',factor:1.5},{def:'OnPawnDeathExplode',radius:3.9,damage:'Flame'},
 {def:'CreateIncident',incident:'VisitorGroup',intervalDays:0,minDays:.02,maxDays:0,repeat:true},{def:'ForcedTrait',trait:'tough',chance:1,context:'NonPlayer'},
 {def:'DisableIncident',incident:'Infestation'},{def:'DisableQuest',quest:'TradeRequest'},{def:'Rule_DisallowBuilding',building:'campfire'},
 {def:'Rule_DisallowDesignator_Mine'},{def:'Rule_DisallowDesignator_Hunt'},{def:'Rule_DisallowDesignator_Tame'},{def:'Rule_DisallowDesignator_ZoneAdd_Growing'},
]);
let start:World;
const copy=()=>deserializeWorld(serializeWorld(start));
beforeAll(()=>{start=scenarioGame655(RULES).world;},60_000);

test('the start gives what the parts say, and the game keeps its scenario',()=>{
 expect(start.scenario).toMatchObject({id:'custom'});expect(start.gameProfile?.scenario655).toEqual(RULES);expect(validateWorld(start)).toEqual([]);
 expect(start.pawns).toHaveLength(2);
 for(const pawn of start.pawns){
  expect(pawn.traits).toContain('pessimist');const years=pawn.age!.biologicalTicks/(60*TICKS_PER_DAY);expect(years>=30&&years<41,String(years)).toBe(true);
  expect(start.piles.some(pile=>pile.owner.type==='apparel'&&pile.owner.pawnId===pawn.id)).toBe(false);
 }
 const total=(item:string)=>start.piles.filter(pile=>pile.item===item).reduce((sum,pile)=>sum+pile.quantity,0);
 expect([total('silver')>=700,total('survival-meal')>=30]).toEqual([true,true]);
 expect(start.wildlife!.animals.filter(animal=>animal.domestic)).toHaveLength(2);
 for(const project of ['machining','gun-turrets'] as const)expect(researchUnlocked(start,project),project).toBe(true);
 expect(researchUnlocked(start,'geothermal-power')).toBe(false);
});

test('permanent conditions, bans, suppressed incidents and factors are read from the scenario',()=>{
 const w=copy();
 expect([permanent655(w,'Eclipse'),permanent655(w,'ToxicFallout'),permanent655(w,'SolarFlare')]).toEqual([true,true,false]);
 expect([buildingAllowed655(w,'campfire'),buildingAllowed655(w,'wall')]).toEqual([false,true]);
 expect([incidentDisabled655(w,'Infestation'),incidentDisabled655(w,'Eclipse'),questDisabled655(w,'TradeRequest'),questDisabled655(w,'BanditCamp' as never)]).toEqual([true,false,true,false]);
 const animal=w.wildlife!.animals.find(a=>!a.domestic)!,before=serializeWorld(w);
 for(const command of [{type:'hunt',animalId:animal.id,enabled:true},{type:'tame',animalId:animal.id,enabled:true},{type:'designate',kind:'mine',cells:[{x:1,z:1}]},{type:'area',action:'growing',cells:[{x:5,z:5}]}])
  expect(applyCommand(w,command as never),command.type).toMatchObject({ok:false});
 expect(serializeWorld(w)).toBe(before);
 bindScenarioStats655(w);expect([scenarioStat655('MoveSpeed'),scenarioStat655('ResearchSpeed')]).toEqual([1.5,1]);
 bindScenarioStats655({});expect(scenarioStat655('MoveSpeed')).toBe(1);
});

test('created visitors come back, get the modifiers of the others, and a reload continues the same game',()=>{
 const a=copy(),b=copy();
 stepWorld(a,320);stepWorld(b,160);const c=deserializeWorld(serializeWorld(b));stepWorld(c,160);
 expect(validateWorld(a)).toEqual([]);expect(serializeWorld(c)).toBe(serializeWorld(a));
 const guests=a.pawns.filter(pawn=>pawn.visitor);expect(guests.length).toBeGreaterThan(0);
 for(const guest of guests)expect(guest.traits).toContain('tough');
 expect(a.miscIncidents!.scenario655!.incidents![0]!.fired).toBeGreaterThan(1);
},60_000);

test('a body explodes where it falls, once, whatever the Core phase of the death, and the wave survives a reload',()=>{
 for(const phase of [0,4]){
  const w=copy(),victim=w.pawns[0]!;for(let i=0;i<phase;i++)advanceWorldCore297(w);
  victim.hunger=0;victim.health!.malnutrition=phase?MALNUTRITION_UNIT:MALNUTRITION_UNIT-1;
  if(phase){victim.health!.death={tick:w.tick,cause:'malnutrition'};reconcilePawnHealth(w,victim);}
  else for(let i=0;i<12&&victim.state!=='dead';i++)stepWorld(w,1);
  expect(victim.state).toBe('dead');const cell={x:victim.x,z:victim.z},seen=new Set<number>();
  for(let i=0;i<10;i++)advanceWorldCore297(w);
  const waves=(w.bombWaves??[]).filter(wave=>wave.scenarioDeath655);
  expect(waves.map(wave=>[wave.scenarioDeath655,wave.center]),`phase ${phase}`).toEqual([[{damage:'flame',radius:3.9},cell]]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  const bad=JSON.parse(raw) as World;bad.bombWaves!.find(wave=>wave.scenarioDeath655)!.scenarioDeath655!.radius=51;expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  const old=JSON.parse(asOldSchema(raw,654)) as Partial<World>;expect((old.bombWaves??[]).some(wave=>wave.scenarioDeath655)).toBe(false);
  for(let i=0;i<200;i++){for(const wave of w.bombWaves??[])if(wave.scenarioDeath655&&wave.sourceId===waves[0]!.sourceId)seen.add(wave.id);advanceWorldCore297(w);}
  expect(seen.size).toBe(1);expect(validateWorld(w)).toEqual([]);
 }
},120_000);

test('the planetkiller ends the game on its date, on the clock of the Worker too, and nothing moves afterwards',()=>{
 const w=scenarioGame655(scenario([{def:'GameCondition_Planetkiller',days:.1}])).world;expect(planetDestroyed655(w)).toBe(false);
 stepWorld(w,599);for(let i=0;i<9;i++)advanceWorldCore297(w);expect(planetDestroyed655(w)).toBe(false);
 expect(advanceWorldCore297(w).localTickCompleted).toBe(true);expect([w.tick,planetDestroyed655(w)]).toEqual([600,true]);
 const end=serializeWorld(w);stepWorld(w,200);expect(advanceWorldCore297(w)).toEqual({core:6000,localTickCompleted:false,maps:[]});expect(serializeWorld(w)).toBe(end);
},60_000);

test('below schema 655 every field of the scenario is refused; the same game without them migrates',()=>{
 const raw=serializeWorld(start);
 expect(()=>deserializeWorld(raw.replace(/"schemaVersion":\d+/,'"schemaVersion":654'))).toThrow();
 const old=JSON.parse(asOldSchema(raw,654)) as {gameProfile:Record<string,unknown>;miscIncidents:Record<string,unknown>;scenario:{id:string}};
 expect([old.gameProfile.scenario655,old.miscIncidents.scenario655,old.scenario.id]).toEqual([undefined,undefined,'crashlanded']);
 const migrated=deserializeWorld(JSON.stringify(old));expect(migrated.gameProfile?.scenario655).toBeUndefined();expect(validateWorld(migrated)).toEqual([]);
 for(const forge of [(o:typeof old)=>{o.gameProfile.scenario655=RULES;},(o:typeof old)=>{o.miscIncidents.scenario655=start.miscIncidents!.scenario655;},(o:typeof old)=>{o.scenario.id='custom';}]){
  const forged=structuredClone(old);forge(forged);expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
 }
 // At the current schema a scenario out of the model is refused as well.
 const bad=JSON.parse(raw) as World;(bad.gameProfile!.scenario655!.parts as ScenarioPart655[]).push({def:'NoPossessions'});expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
},60_000);
