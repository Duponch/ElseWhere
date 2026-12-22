import {expect,it} from 'vitest';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {CORE_RECORD_DEFS_407} from '../src/sim/history-core-defs-407.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {addToRecord652,incrementRecord652,noteKill652,recordValues652,type RecordDef652} from '../src/sim/pawn-records-652.ts';
import {SCHEMA_VERSION,type Command,type World} from '../src/sim/types.ts';
import {RECORD_TEXTS,recordView} from '../src/ui/stats/record-view.ts';
import {huntingCamp} from './scenarios/hunting.ts';
import {miningCamp} from './scenarios/mining.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {meleeCamp} from './scenarios/melee.ts';
import {selfTendingCamp} from './scenarios/self-tending.ts';

const count=(w:World,id:number,def:RecordDef652)=>recordValues652(w,id)?.[CORE_RECORD_DEFS_407.indexOf(def)]??0;
const order=(w:World,command:Command)=>expect(applyCommand(w,command),JSON.stringify(command)).toMatchObject({ok:true});
function until(w:World,done:()=>boolean,limit=3000){for(let i=0;i<limit&&!done();i++)stepWorld(w);expect(done(),`tick ${w.tick}`).toBe(true);expect(validateWorld(w)).toEqual([]);}

it('counts a real hunt: shots, damage and kill of the hunter, the same after a reload in the middle and at a replay',()=>{
  const play=(reload:boolean)=>{
    let w=huntingCamp();const hunter=w.pawns[0]!.id,prey=w.wildlife!.animals[0]!.id;order(w,{type:'hunt',animalId:prey,enabled:true});
    until(w,()=>count(w,hunter,'ShotsFired')>0);
    if(reload)w=deserializeWorld(serializeWorld(w));
    until(w,()=>!w.wildlife!.animals.some(animal=>animal.id===prey));
    return {w,hunter};
  };
  const {w,hunter}=play(false);
  expect(count(w,hunter,'Kills')).toBe(1);expect(count(w,hunter,'KillsAnimals')).toBe(1);expect(count(w,hunter,'KillsHumanlikes')).toBe(0);
  expect(count(w,hunter,'ShotsFired')).toBeGreaterThan(0);expect(count(w,hunter,'DamageDealt')).toBeGreaterThan(0);expect(count(w,hunter,'DamageTaken')).toBe(0);
  const again=play(false),reloaded=play(true);
  expect(again.w.history407!.pawnRecords).toEqual(w.history407!.pawnRecords);
  expect(reloaded.w.tick).toBe(w.tick);expect(reloaded.w.history407!.pawnRecords).toEqual(w.history407!.pawnRecords);
});

it('counts mined cells, built and dismantled things at their real completion',()=>{
  const w=miningCamp(),miner=w.pawns[0]!.id,cells=[[11,11],[11,12]] as const;
  for(const [x,z]of cells)w.tiles[z*w.width+x]={terrain:'rock',stone:'granite'};
  for(const [x,z]of cells)order(w,{type:'designate',kind:'mine',x,z});
  until(w,()=>cells.every(([x,z])=>w.tiles[z*w.width+x]!.terrain!=='rock'));
  expect(count(w,miner,'CellsMined')).toBe(2);expect(count(w,miner,'ThingsConstructed')).toBe(0);
  const site=deconstructionCamp(),builder=site.pawns[0]!;builder.skills.construction={level:20,xp:0,dailyXp:0,passion:0};
  const chair=fixtureBuilding(site,'campfire',14,14);order(site,{type:'designate',kind:'deconstruct',x:14,z:14});
  until(site,()=>!site.structures.includes(chair)&&!site.structures.some(s=>s.id===chair.id));
  expect(count(site,builder.id,'ThingsDeconstructed')).toBe(1);expect(count(site,builder.id,'ThingsConstructed')).toBe(0);
  addMaterial(site,'wood',50,{type:'ground',x:12,z:15},'wood');refreshStock(site);
  order(site,{type:'designate',kind:'wall',x:16,z:14,material:'wood'} as Command);
  until(site,()=>site.structures.some(s=>s.kind==='wall'));
  expect(count(site,builder.id,'ThingsConstructed')).toBe(1);
});

it('counts the wounds given and taken in a melee and the times a doctor tends himself',()=>{
  const w=meleeCamp(),[fighter,,,enemy]=w.pawns;
  order(w,{type:'melee',pawnIds:[fighter!.id],targetId:enemy!.id});
  until(w,()=>count(w,fighter!.id,'DamageDealt')>0);
  expect(count(w,enemy!.id,'DamageTaken')).toBe(count(w,fighter!.id,'DamageDealt'));
  const camp=selfTendingCamp(),doctor=camp.pawns[0]!;order(camp,{type:'self-tend-policy',pawnId:doctor.id,enabled:true});
  until(camp,()=>count(camp,doctor.id,'TimesTendedTo')>0);
  // TendUtility.DoTend counts both sides, the doctor who tends himself too.
  expect(count(camp,doctor.id,'TimesTendedOther')).toBe(count(camp,doctor.id,'TimesTendedTo'));
});

it('rounds counts, keeps the two decimal records, ignores non-human instigators and older saves',()=>{
  const w=createWorld(6520,16,16),pawn=w.pawns[0]!;expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(652);
  addToRecord652(w,pawn,'DamageDealt',2.6);addToRecord652(w,pawn,'ResearchPointsResearched',2.5);addToRecord652(w,pawn,'MealsCooked',0);incrementRecord652(w,undefined,'Kills');
  expect(count(w,pawn.id,'DamageDealt')).toBe(3);expect(count(w,pawn.id,'ResearchPointsResearched')).toBe(2.5);
  noteKill652(w,'human','animal:4');expect(w.history407!.pawnRecords).toHaveLength(1);
  noteKill652(w,'mechanoid',`pawn:${pawn.id}`);expect([count(w,pawn.id,'Kills'),count(w,pawn.id,'KillsMechanoids'),count(w,pawn.id,'KillsHumanlikes')]).toEqual([1,1,0]);
  expect(validateWorld(w)).toEqual([]);expect(deserializeWorld(serializeWorld(w)).history407!.pawnRecords).toEqual(w.history407!.pawnRecords);
  const old={...createWorld(6521,16,16),schemaVersion:407} as unknown as World;incrementRecord652(old,old.pawns[0],'Kills');expect(old.history407?.pawnRecords??[]).toEqual([]);
});

it('lists the durations on the left and the counts on the right, at zero too, in Core order',()=>{
  const w=createWorld(6522,16,16),pawn=w.pawns[0]!;
  const empty=recordView(w,pawn.id);expect(empty.time.length+empty.misc.length).toBe(Object.keys(RECORD_TEXTS).length);
  expect(Object.keys(RECORD_TEXTS).sort()).toEqual([...CORE_RECORD_DEFS_407].sort());
  expect(empty.misc.slice(0,4).map(line=>line.def)).toEqual(['Kills','KillsHumanlikes','KillsAnimals','KillsMechanoids']);
  expect(empty.misc.every(line=>line.value==='0')).toBe(true);
  addToRecord652(w,pawn,'TimeAsColonistOrColonyAnimal',60_000*1.5);incrementRecord652(w,pawn,'MealsCooked');
  const view=recordView(w,pawn.id);expect(view.time.find(line=>line.def==='TimeAsColonistOrColonyAnimal')!.value).toBe('1,5 jour');expect(view.misc.find(line=>line.def==='MealsCooked')!.value).toBe('1');
});
