import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {createWorld} from '../src/sim/engine.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {sleepingCrashedShipMech462,wakeCrashedShipMechs462} from '../src/sim/crashed-ship-mechs-462.ts';
import {validateMechanoids} from '../src/sim/mechanoid-save.ts';
import {mechanicalDuty256,sleepingTempleMech256,validTempleMechField256} from '../src/sim/temple-mech-duty-256.ts';
import {finishExplorationReveal256} from '../src/sim/exploration-runtime-256.ts';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {coreMechanoidPart,importRwsMechanoids} from '../src/import/rimworld/convert-mechanoids.ts';
import {admitRwsCrashedShip462} from '../src/import/rimworld/import-crashed-ships-462.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const context=(sourceClock?:number,factionIds?:ReadonlyMap<string,number>)=>{
 const original=readRwsSave(fixture),save=sourceClock===undefined?original:{...original,ticksGame:sourceClock},w=createWorld(17,20,20);
 w.pawns=[];w.structures=[];w.worldMaps={nextLordId:9} as World['worldMaps'];
 return new ImportContext(save,save.maps[0]!,w,new ImportNotes(),true,factionIds);
};
const mech=(def:string,id:string,extra='',pos='(10, 0, 10)')=>readThing(parseXml(`<thing Class="Pawn"><def>${def}</def><id>${id}</id><pos>${pos}</pos>${extra}</thing>`));

describe('RWS original mechanical actors',()=>{
 it('uses Core preorder, including the non-interleaved sensor indexes',()=>{
  expect(coreMechanoidPart('lancer','Lancer',5)).toBe('lancer-right-sight-sensor');
  expect(coreMechanoidPart('lancer','Lancer',6)).toBe('lancer-left-hearing-sensor');
  expect(coreMechanoidPart('scyther','Scyther',11)).toBe('scyther-left-blade');
  expect(coreMechanoidPart('pikeman','Pikeman',16)).toBe('pikeman-right-rear-foot');
  expect(coreMechanoidPart('lancer','Scyther',5)).toBeUndefined();
 });
 it('replaces generated substitutes with the original actors and their real sleeping assault group',()=>{
  const ctx=context(),w=ctx.w,lancer=mech('Mech_Lancer','Lancer1','<wokeUpTick>0</wokeUpTick><wakeUpSignalTag>CompCanBeDormant.WakeUp</wakeUpSignalTag><mindState><duty><def>AssaultColony</def></duty></mindState>');
  ctx.map.things.push(lancer,mech('Mech_CentipedeBurner','Burner1','<wokeUpTick>0</wokeUpTick><wakeUpSignalTag>CompCanBeDormant.WakeUp</wakeUpSignalTag>','(13, 0, 10)'));
  ctx.map.node.children.push(parseXml('<lordManager><lords><li><ownedPawns><li>Thing_Lancer1</li><li>Thing_Burner1</li></ownedPawns><lordJob Class="LordJob_AssaultColony"/><curLordToilIdx>0</curLordToilIdx><ticksInToil>12305756</ticksInToil></li></lords></lordManager>'));
  w.mechanoids=[{id:w.nextId++,mechKind:'scyther',x:15,z:15,path:[],heading:0,state:'idle',moveCooldown:0,planCooldown:0}];
  w.tiles[9*20+10]={terrain:'soil-natural',fogged:true};
  w.tiles[9*20+13]={terrain:'soil-natural',fogged:true};
  importRwsMechanoids(ctx);
  expect(w.mechanoids).toHaveLength(2);const a=w.mechanoids![0]!;
  expect(a).toMatchObject({mechKind:'lancer',x:10,z:9,heading:Math.PI,state:'idle',temple:{group:9,madeAtCore:0,awakeAtCore:null,goal:null}});
  expect(ctx.thingIds.get('Lancer1')).toBe(a.id);expect(ctx.thingIds.get('Burner1')).toBe(w.mechanoids![1]!.id);expect(w.mechanoids![1]!.mechKind).toBe('centipede-burner');
  expect(w.worldMaps?.nextLordId).toBe(10);expect(sleepingTempleMech256(a)).toBe(true);
  expect(validateMechanoids(w)).toEqual([]);
  expect([...ctx.notes.tallies.get('colonists')!.values()].find(x=>x.def==='Mech_CentipedeBurner')?.status).toBe('exact');
 });
 it('retains a localized injury and removes only the outermost missing limb; no raid invented for an unrelated lord',()=>{
  const ctx=context(),w=ctx.w;
  ctx.map.things.push(mech('Mech_Lancer','Lancer2',`<rot>1</rot><healthTracker><healthState>Mobile</healthState><hediffSet><hediffs>
   <li Class="Hediff_Injury"><def>Gunshot</def><part><body>Lancer</body><index>5</index></part><severity>2.5</severity></li>
   <li Class="Hediff_MissingPart"><def>MissingBodyPart</def><part><body>Lancer</body><index>17</index></part></li>
   <li Class="Hediff_MissingPart"><def>MissingBodyPart</def><part><body>Lancer</body><index>18</index></part></li>
  </hediffs></hediffSet></healthTracker>`));
  w.tiles[9*20+10]={terrain:'soil-natural'};
  importRwsMechanoids(ctx);const a=w.mechanoids![0]!;
  expect(a.heading).toBe(Math.PI/2);expect(a.temple).toBeUndefined();expect(mechanicalDuty256(w,a)).toBeUndefined();
  expect(a.health?.injuries).toMatchObject([{part:'lancer-right-sight-sensor',kind:'gunshot',severity:2500}]);
  expect(a.health?.missing).toMatchObject([{part:'lancer-right-arm'}]);expect(validateMechanoids(w)).toEqual([]);
 });
 it('resumes forced LayDown and SleepForever, then wakes on reveal of the occupied cell',()=>{
  const ctx=context(103),w=ctx.w;
  w.tick=10;w.phaseCore297=3;w.exploration={revision:1};
  w.worldFactions={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:3,nextSettlementId:1,factions:[
   {id:2,def:'Mechanoid',hidden:true,name:'Machines en attente',randomKey:0,colorFromSpectrum:0,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]};
  ctx.save.factions.push({loadId:'Faction_2',def:'Mechanoid',hidden:true,relations:[],defeated:false});
  ctx.map.things.push(mech('Mech_Pikeman','PikemanTest',`<faction>Faction_2</faction><mindState><duty><def>SleepForever</def></duty></mindState>
   <jobs><curJob><def>LayDown</def><startTick>9</startTick><forceSleep>True</forceSleep><targetA>(10, 0, 10)</targetA></curJob>
   <curDriver Class="JobDriver_LayDown"><curToilIndex>1</curToilIndex><startTick>9</startTick><asleep>True</asleep></curDriver></jobs>
   <pather><moving>False</moving><nextCell>(10, 0, 10)</nextCell><nextCellCostInitial>1</nextCellCostInitial></pather>`));
  ctx.map.node.children.push(parseXml(`<lordManager><lords><li><faction>Faction_2</faction><ownedPawns><li>Thing_PikemanTest</li></ownedPawns>
    <lordJob Class="LordJob_SleepThenAssaultColony"><faction>Faction_2</faction><wakeOnPawnUnfogged>True</wakeOnPawnUnfogged></lordJob>
    <curLordToilIdx>0</curLordToilIdx><ticksInToil>103</ticksInToil></li></lords></lordManager>`));
  const occupied=9*20+10;w.tiles[occupied]={terrain:'soil-natural',fogged:true};
  importRwsMechanoids(ctx);const body=w.mechanoids![0]!;
  expect(body).toMatchObject({path:[],state:'idle',temple:{group:9,madeAtCore:0,awakeAtCore:null,goal:null,sleepThenAssault446:{wakeWhenRevealed:true,sendWakeMessage:true,layDownAtCore:9}}});
  expect(ctx.notes.messages.filter(n=>n.kind==='lost')).toEqual([]);expect(validateMechanoids(w)).toEqual([]);
  expect(validTempleMechField256(body,445,w.tick,103)).toBe(false);
  finishExplorationReveal256(w,{changedCells:[occupied-1],interiorCells:[occupied-1]});expect(sleepingTempleMech256(body)).toBe(true);
  delete w.tiles[occupied]!.fogged;
  finishExplorationReveal256(w,{changedCells:[occupied],interiorCells:[occupied]});
  expect(body.temple?.awakeAtCore).toBe(103);expect(body.temple?.sleepThenAssault446?.layDownAtCore).toBeUndefined();
  expect(mechanicalDuty256(w,body)?.phase).toBe('assault');expect(validateMechanoids(w)).toEqual([]);
  expect(w.events.at(-1)?.message).toContain('s’éveillent');
 });
 it.each([0,1] as const)('retains the single-hull ship Lord in source toil %i and wakes its original cohort',phase=>{
  const ctx=context(103,new Map([['Faction_2',2]])),w=ctx.w;
  w.tick=10;w.phaseCore297=3;
  w.worldFactions={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:3,nextSettlementId:1,
   factions:[{id:2,def:'Mechanoid',hidden:true,name:'Machines en attente',randomKey:0,colorFromSpectrum:0,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]};
  ctx.save.factions.push({loadId:'Faction_2',def:'Mechanoid',hidden:true,relations:[],defeated:false});
  const source=readThing(parseXml('<thing><def>DefoliatorShipPart</def><id>Fragment1</id><faction>Faction_2</faction><pos>(9, 0, 8)</pos><plantHarmAge>20</plantHarmAge></thing>'));
  const hull:Structure={id:w.nextId++,kind:'defoliator-ship-part',x:10,z:11,orientation:0,footprint:'standard'};
  expect(admitRwsCrashedShip462(ctx,source,hull)).toBe(true);
  ctx.thingIds.set(source.id,hull.id);w.structures.push(hull);
  for(const [kind,id,position] of [['Mech_Scyther','Scyther1','(5, 0, 10)'],['Mech_Pikeman','Pikeman1','(6, 0, 10)']] as const){
   ctx.map.things.push(mech(kind,id,`<faction>Faction_2</faction>${phase?'<wokeUpTick>95</wokeUpTick>':''}<mindState><duty><def>${phase?'Defend':'SleepForever'}</def></duty></mindState>`,position));
  }
  ctx.map.node.children.push(parseXml(`<lordManager><lords><li><faction>Faction_2</faction><ownedPawns><li>Thing_Scyther1</li><li>Thing_Pikeman1</li></ownedPawns>
   <lordJob Class="LordJob_SleepThenMechanoidsDefend"><faction>Faction_2</faction><things><li>Thing_Fragment1</li></things><defSpot>(9, 0, 8)</defSpot><defendRadius>28</defendRadius></lordJob>
   <curLordToilIdx>${phase}</curLordToilIdx><ticksInToil>${phase?8:28}</ticksInToil></li></lords></lordManager>`));
  for(const x of [5,6])w.tiles[9*20+x]={terrain:'soil-natural'};
  importRwsMechanoids(ctx);
  expect(w.mechanoids).toHaveLength(2);expect(w.worldMaps?.nextLordId).toBe(10);
  for(const actor of w.mechanoids!){
   expect(actor.crashedShip462).toEqual({revision:1,group:9,partId:hull.id,point:{x:9,z:11},goal:null,phase:'defend',
    bornAtCore:phase?83:75,awakeAtCore:phase?95:null});
   expect(sleepingCrashedShipMech462(actor)).toBe(phase===0);
   expect(actor.temple).toBeUndefined();
  }
  expect(ctx.notes.messages.filter(n=>n.kind==='lost')).toEqual([]);expect(validateMechanoids(w)).toEqual([]);
  wakeCrashedShipMechs462(w,hull.id,103,true);
  expect(w.mechanoids!.map(m=>mechanicalDuty256(w,m)?.phase)).toEqual(['assault','assault']);
 });
});
