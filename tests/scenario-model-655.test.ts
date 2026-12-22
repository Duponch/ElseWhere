import {expect,test} from 'vitest';
import {SCENARIO_BUILDINGS_655,SCENARIO_HEDIFFS_655,scenarioCatalog655} from '../src/sim/scenario-catalog-655';
import {CLASSIC_SCENARIOS_655} from '../src/sim/scenario-classics-655';
import {SCENARIO_PART_DEFS_655,canMovePart655,mergeParts655,partsCoexist655,scenarioIssue655,validScenario655,validScenarioPart655,type Scenario655,type ScenarioPart655} from '../src/sim/scenario-model-655';
import {offeredResearch655,randomScenario655,validAges655} from '../src/sim/scenario-random-655';
import {copyScenario655,decodeScenarioFile655,deleteScenario655,encodeScenarioFile655,readScenarioLibrary655,saveScenario655,scenarioFileName655} from '../src/ui/scenario-library-655';
import {scenarioInformation655,SCENARIO_PART_LABELS_655,scenarioBuildingLabel655} from '../src/ui/scenario-text-655';
import {CORE_BUILD_CATEGORY} from '../src/ui/architect-order';
import {validStartingOriginalRequest256} from '../src/sim/starting-original-request-256';

const own=(parts:ScenarioPart655[]=[]):Scenario655=>({name:'Essai',summary:'',description:'',faction:'PlayerColony',parts:[{def:'ConfigPage_ConfigureStartingPawns',count:2,choices:4},{def:'PlayerPawnsArriveMethod',method:'Standing'},...parts]});

test('unknown parts, fields, contents and values are refused',()=>{
 expect(validScenario655(own([{def:'StartingThing_Defined',item:'silver',count:10}]))).toBe(true);
 const bad:unknown[]=[
  {def:'StartingThing_Defined',item:'silver',count:0},{def:'StartingThing_Defined',item:'nuclear-bomb',count:1},{def:'StartingThing_Defined',item:'silver',count:10,extra:1},{def:'Nothing'},{def:'constructor'},
  {def:'PawnFilter_Age',min:20,max:22},{def:'PawnFilter_Age',min:14,max:60},{def:'ForcedTrait',trait:'brawler',chance:1.1,context:'All'},{def:'Naked',chance:1,context:'All',hideOffMap:true},
  {def:'ForcedHediff',hediff:'Malnutrition',min:.2,max:1,chance:1,context:'All'},{def:'ForcedHediff',hediff:'Flu',min:0,max:1,chance:1,context:'All'},{def:'CreateIncident',incident:'GiveQuest_Random',intervalDays:0,minDays:0,maxDays:0,repeat:false},
  {def:'Rule_DisallowBuilding',building:'camp'},{def:'StatFactor',stat:'MarketValue',factor:1},{def:'PermanentGameCondition',condition:'HeatWave'},{def:'GameStartDialog',text:'a\u0007b'},
 ];
 for(const part of bad)expect(validScenarioPart655(part),JSON.stringify(part)).toBe(false);
 expect(validScenario655({...own(),script:'x'})).toBe(false);expect(validScenario655({...own(),name:' '})).toBe(false);expect(validScenario655({...own(),name:'x'.repeat(56)})).toBe(false);
 // The two fixed pages exist once each (maxUses 1).
 expect(scenarioIssue655(own().parts.slice(1))).toEqual({part:-1,reason:'missing'});
 expect(scenarioIssue655(own([{def:'NoPossessions'},{def:'NoPossessions'}]).parts)).toEqual({part:3,reason:'uses'});
});

test('CanCoexistWith, TryMerge and CanReorder follow each class',()=>{
 const trait=(context:'All'|'PlayerStarter'|'NonPlayer',id='brawler'):ScenarioPart655=>({def:'ForcedTrait',trait:id as never,chance:1,context});
 expect(partsCoexist655(trait('PlayerStarter'),trait('NonPlayer'))).toBe(true);expect(partsCoexist655(trait('All'),trait('NonPlayer'))).toBe(false);expect(partsCoexist655(trait('All'),trait('All','tough'))).toBe(true);
 const condition=(c:string):ScenarioPart655=>({def:'PermanentGameCondition',condition:c as never});
 expect(partsCoexist655(condition('Eclipse'),condition('Eclipse'))).toBe(false);expect(partsCoexist655(condition('PsychicDrone'),condition('PsychicSoothe'))).toBe(false);expect(partsCoexist655(condition('Eclipse'),condition('Flashstorm'))).toBe(true);
 expect(partsCoexist655({def:'DisableIncident',incident:'Eclipse'},{def:'CreateIncident',incident:'Eclipse',intervalDays:1,minDays:1,maxDays:0,repeat:true})).toBe(false);
 expect(mergeParts655({def:'StartingThing_Defined',item:'silver',count:3},{def:'StartingThing_Defined',item:'silver',count:4})).toMatchObject({count:7});
 expect(mergeParts655({def:'StatFactor',stat:'MoveSpeed',factor:2},{def:'StatFactor',stat:'MoveSpeed',factor:.5})).toMatchObject({factor:1});
 expect(mergeParts655({def:'SetNeedLevel',need:'Food',min:0,max:1,chance:.5,context:'All'},{def:'SetNeedLevel',need:'Food',min:0,max:1,chance:.5,context:'All'})).toMatchObject({chance:.75});
 const parts=own([{def:'NoPossessions'},{def:'StartingThing_Defined',item:'silver',count:1}]).parts;
 expect([canMovePart655(parts,0,1),canMovePart655(parts,2,-1),canMovePart655(parts,2,1),canMovePart655(parts,3,1)]).toEqual([false,false,true,false]);
});

test('GenerateNewRandomScenario: a seed writes one valid scenario, within the counts and ranges of Core',()=>{
 const seen=new Set<string>();let drop=0,total=0;
 for(let i=0;i<250;i++){
  const scenario=randomScenario655('graine '+i);expect(validScenario655(scenario),'graine '+i).toBe(true);
  const people=scenario.parts[0];expect(people?.def==='ConfigPage_ConfigureStartingPawns'&&people.count>=1&&people.count<=6&&people.choices===10).toBe(true);
  total++;if(scenario.parts.some(p=>p.def==='PlayerPawnsArriveMethod'&&p.method==='DropPods'))drop++;
  for(const part of scenario.parts){
   seen.add(part.def);
   if(part.def==='GameCondition_Planetkiller')expect(part.days>=90&&part.days<=500&&Number.isInteger(part.days)).toBe(true);
   if(part.def==='StatFactor')expect(part.factor>=.1&&part.factor<=9).toBe(true);
   if(part.def==='StartingAnimal')expect(part.bond).toBe(0);
   if(part.def==='ForcedHediff'){expect(part.hideOffMap).toBeUndefined();expect(part.max<=SCENARIO_HEDIFFS_655[part.hediff].max*.95+1e-6&&part.min<=part.max*.95+1e-9).toBe(true);}
   if(part.def==='StartingResearch')expect(offeredResearch655(scenario.faction)).toContain(part.project);
  }
 }
 expect(drop/total).toBeGreaterThan(.38);expect(drop/total).toBeLessThan(.62);
 // Everything but the two quest parts and the start text (canBeRandomlyAdded false).
 expect(SCENARIO_PART_DEFS_655.filter(def=>!seen.has(def)).sort()).toEqual(['CreateQuest','DisableQuest','GameStartDialog']);
 expect(randomScenario655('Marais')).toEqual(randomScenario655('Marais'));expect(randomScenario655('Marais')).not.toEqual(randomScenario655('Marée'));
 expect(validAges655(59,40)).toEqual({min:36,max:40});expect(validAges655(15,15)).toEqual({min:15,max:19});
});

test('the offered buildings are those the Architect can build, and every part has a name',()=>{
 const buildable=([...CORE_BUILD_CATEGORY.keys()] as string[]).filter(id=>!['build-bridge','remove-bridge','smooth-wall'].includes(id));
 expect([...SCENARIO_BUILDINGS_655].sort()).toEqual(buildable.sort());
 for(const kind of SCENARIO_BUILDINGS_655)expect(scenarioBuildingLabel655(kind),kind).not.toBe(kind);
 for(const def of SCENARIO_PART_DEFS_655)expect(SCENARIO_PART_LABELS_655[def]).toBeTruthy();
 expect(scenarioCatalog655().animals.has('megaspider')).toBe(false);
});

test('GetFullInformationText: importance first, lists grouped once',()=>{
 const text=scenarioInformation655(own([{def:'StartingThing_Defined',item:'silver',count:10},{def:'Rule_DisallowDesignator_Mine'},{def:'StartingAnimal',kind:null,count:2,bond:0},{def:'StartingThing_Defined',item:'steel',count:5}]));
 expect(text.lines.map(line=>line.heading??line.text)).toEqual(['Faction : nouveaux arrivants.','Vous commencez avec 2 personnes.','Le minage est interdit.','Vous commencez avec']);
 expect(text.lines.at(-1)!.text.split('\n')).toEqual(['Animal de compagnie au hasard × 2','Argent × 10','Acier × 5']);
});

test('the library keeps valid scenarios only, and a file is data that is checked whole',()=>{
 const kept=new Map<string,string>(),storage={getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>void kept.set(k,v)};
 const scenario=own([{def:'NoPossessions'}]);
 expect(readScenarioLibrary655(storage)).toEqual([]);expect(saveScenario655(storage,scenario)).toBe(true);expect(saveScenario655(storage,{...scenario,summary:'bis'})).toBe(true);
 expect(readScenarioLibrary655(storage).map(s=>[s.name,s.summary])).toEqual([['Essai','bis']]);
 expect(saveScenario655(storage,{...scenario,name:''})).toBe(false);expect(saveScenario655({getItem:()=>null,setItem:()=>{throw Error('plein');}},scenario)).toBe(false);
 const [key,raw]=[...kept][0]!;kept.set(key,JSON.stringify([...JSON.parse(raw) as unknown[],{name:'Abîmé'}]));expect(readScenarioLibrary655(storage)).toHaveLength(1);
 expect(deleteScenario655(storage,'Essai')).toBe(true);expect(readScenarioLibrary655(storage)).toEqual([]);
 expect(decodeScenarioFile655(encodeScenarioFile655(scenario))).toEqual(scenario);
 for(const text of ['{','[]','{"format":"elsewhere-scenario","version":2,"scenario":{}}',encodeScenarioFile655({...scenario,parts:[...scenario.parts,{def:'Script'} as never]}),encodeScenarioFile655(scenario).replace('"NoPossessions"','"NoPossessions","run":"alert(1)"')])
  expect(()=>decodeScenarioFile655(text)).toThrow();
 expect(scenarioFileName655({name:'Été / brûlant ?'})).toBe('ete-brulant.scenario.json');
 const copy=copyScenario655(CLASSIC_SCENARIOS_655.crashlanded,['Atterrissage forcé (copie)']);
 expect(copy.name).toBe('Atterrissage forcé (copie 2)');expect(validScenario655(copy)).toBe(true);expect(Object.isFrozen(copy.parts)).toBe(false);
});
test('no start request names a candidate past those its scenario offers',()=>{
 const request=(scenario436:Scenario655|undefined,count:number,serials:readonly number[])=>{
  const roster=serials.map(serial=>({serial,generation:0}));
  return {version:1,seed:7,selected:roster.slice(0,count).map(d=>({...d})),roster,...scenario436?{scenario436}:{}};
 },eight=[1,2,3,4,5,6,7,8],ten=[...eight,9,10];
 expect(validStartingOriginalRequest256(request(undefined,3,eight))).toBe(true);
 expect(validStartingOriginalRequest256(request(undefined,3,[1,2,3,4,5,6,7,9]))).toBe(false);
 const own=structuredClone(CLASSIC_SCENARIOS_655.crashlanded) as Scenario655;own.parts=own.parts.map(p=>p.def==='ConfigPage_ConfigureStartingPawns'?{...p,count:4,choices:10}:p);
 expect(validScenario655(own)).toBe(true);
 expect(validStartingOriginalRequest256(request(own,4,ten))).toBe(true);
 expect(validStartingOriginalRequest256(request(own,3,ten))).toBe(false);
 expect(validStartingOriginalRequest256(request(own,4,[...eight,9,11]))).toBe(false);
});
