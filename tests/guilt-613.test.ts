import {expect,test} from 'vitest';
import {arrestAcceptChance,arrestSuccessChance} from '../src/sim/arrest-rules.ts';
import {damagePawnWithBomb} from '../src/sim/bomb-medical.ts';
import {damageUnarmoredPawnWithBullet} from '../src/sim/bullet-damage.ts';
import {commitEuthanasia458} from '../src/sim/common-surgery-458.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {validDeathThoughtsShape} from '../src/sim/death-thoughts-save.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {commitExecution364} from '../src/sim/execute-release-364.ts';
import {expireGuilt613,guiltInspectLine613,isGuilty613,noteDownedGuilt613,noteEscapeGuilt613,notifyGuilty613,SCHEMA_GUILT_613,validGuiltField613} from '../src/sim/guilt-613.ts';
import {noteOrganHarvest405} from '../src/sim/harvest-consequences-405.ts';
import {strikeLivingTarget} from '../src/sim/living-melee.ts';
import {moodThoughts} from '../src/sim/mood.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {TICKS_PER_DAY,type Pawn,type World} from '../src/sim/types.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

const fist={id:'left-fist',damage:1,penetration:0,kind:'blunt',cooldownCore:120,weight:1} as const;
const strike=(w:World,attacker:Pawn,target:Pawn)=>{
  attacker.melee={order:null,strike:null};
  strikeLivingTarget(w,attacker,target,fist,effectiveCore297(w),{rng:w.rng},undefined,{surprise:true});
  delete attacker.melee;
};
const thought=(w:World,p:Pawn,id:string)=>moodThoughts(w,p).find(t=>t.id===id);
const kinds=(p:Pawn)=>(p.deathThoughts??[]).map(m=>m.kind);
function imprison(w:World,p:Pawn){p.faction='outlaws';delete p.worldAffiliation259;p.prisoner=createPrisonerState(w,p);}
/** A save holding the 613 fields is refused one schema earlier; the neutral projection is valid. */
function refusedBefore613(w:World){
  const raw=JSON.parse(serializeWorld(w)) as World;Object.assign(raw,{schemaVersion:SCHEMA_GUILT_613-1});
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_GUILT_613-1));
  expect(validateWorld(old)).toEqual([]);
  expect(old.pawns.some(p=>p.guilt613)).toBe(false);
}

test('Notify_Guilty: a blow, a shot or a grenade on a colonist makes the undrafted human instigator guilty for one day',()=>{
  const w=medicalCamp(5),[victim,friend,shooter,soldier,grenadier]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
  strike(w,friend,victim);
  expect(friend.guilt613).toEqual({until:w.tick+6000});expect(isGuilty613(w,friend)).toBe(true);
  damageUnarmoredPawnWithBullet(w,victim,{damage:1,part:'torso'},0,{launcherKey:`pawn:${shooter.id}`,intendedKey:null,core:effectiveCore297(w)});
  expect(isGuilty613(w,shooter)).toBe(true);
  // InstigatorGuilty: a drafted shooter is not guilty.
  soldier.draft={lastActiveTick:w.tick,target:null,queue:[]};
  damageUnarmoredPawnWithBullet(w,victim,{damage:1,part:'torso'},0,{launcherKey:`pawn:${soldier.id}`,intendedKey:null,core:effectiveCore297(w)});
  expect(soldier.guilt613).toBeUndefined();
  damagePawnWithBomb(w,victim,effectiveCore297(w),1,`pawn:${grenadier.id}`);
  expect(isGuilty613(w,grenadier)).toBe(true);
  // The victim was not harmed by anyone guilty-making: it stays innocent.
  expect(isGuilty613(w,victim)).toBe(false);
  // The inspection pane shows the time left, as MainTabWindow_Inspect.
  expect(guiltInspectLine613(w,friend)).toMatchObject({label:'Coupable',value:'encore 1 jour'});
  expect(guiltInspectLine613(w,victim)).toBeUndefined();
  // A second blow sets the countdown again, never adds to it.
  for(let i=0;i<30;i++)stepWorld(w);
  strike(w,friend,victim);expect(friend.guilt613).toEqual({until:w.tick+6000});
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  refusedBefore613(w);
  // One day later the pawn is innocent and the record goes.
  w.tick+=6000;expect(isGuilty613(w,friend)).toBe(false);expireGuilt613(friend,w.tick);expect(friend.guilt613).toBeUndefined();
});

test('aggressive mental states: a berserk victim makes nobody guilty, a berserker is guilty while it lasts',()=>{
  const w=medicalCamp(3),[victim,attacker,berserker]=w.pawns as [Pawn,Pawn,Pawn];
  victim.mental!.crisis={kind:'berserk',age:0,target:null,waitUntil:w.tick,targetId:null,jobUntilCore:null};
  strike(w,attacker,victim);
  expect(attacker.guilt613).toBeUndefined();
  delete victim.mental!.crisis;
  berserker.mental!.crisis={kind:'berserk',age:0,target:null,waitUntil:w.tick,targetId:null,jobUntilCore:null};
  expect(isGuilty613(w,berserker)).toBe(true);
  expect(guiltInspectLine613(w,berserker)).toMatchObject({value:'pendant sa crise'});
  delete berserker.mental!.crisis;
  expect(isGuilty613(w,berserker)).toBe(false);
  // Below the schema nothing reads or writes guilt.
  const old=medicalCamp(2);Object.assign(old,{schemaVersion:SCHEMA_GUILT_613-1});
  strike(old,old.pawns[1]!,old.pawns[0]!);expect(old.pawns[1]!.guilt613).toBeUndefined();
});

test('GuiltyOnDowned and the prison break: a downed assault raider and every escapee are guilty',()=>{
  const w=medicalCamp(3),[colonist,raider,escapee]=w.pawns as [Pawn,Pawn,Pawn];
  raider.faction='outlaws';delete raider.worldAffiliation259;raider.raid={group:999,exiting:false,goal:null};
  controlledInjury(w,raider,'left-leg',30000);controlledInjury(w,raider,'right-leg',30000);
  expect(raider.state).toBe('downed');expect(raider.guilt613).toEqual({until:w.tick+6000});
  noteDownedGuilt613(w,colonist);expect(colonist.guilt613).toBeUndefined();
  imprison(w,escapee);escapee.prisoner!.breakout={active:true} as never;
  noteEscapeGuilt613(w);expect(isGuilty613(w,escapee)).toBe(true);
  w.tick+=10;noteEscapeGuilt613(w);expect(escapee.guilt613).toEqual({until:w.tick+6000});
});

test('GiveThoughtsForPawnExecuted: a guilty victim gives the justified stage (-2) of the warden\'s cut, euthanasia and deadly harvest',()=>{
  const w=medicalCamp(5),[warden,guilty,innocent,observer,psychopath]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
  psychopath.traits=['psychopath'];
  imprison(w,guilty);imprison(w,innocent);notifyGuilty613(w,guilty);
  commitExecution364(w,warden,guilty);
  expect(guilty.health?.death).toBeDefined();
  expect(kinds(observer)).toEqual(['guest-executed-justified613']);
  expect(kinds(warden)).toEqual([]);expect(kinds(psychopath)).toEqual([]);
  expect(thought(w,observer,'death-guest-executed-justified613')).toMatchObject({label:'Exécution justifiée',offset:-2});
  commitExecution364(w,warden,innocent);
  expect(kinds(observer)).toEqual(['guest-executed-justified613','guest-executed']);
  expect(validateWorld(w)).toEqual([]);
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
  refusedBefore613(w);
  // Six days later the memory is gone.
  w.tick+=6*TICKS_PER_DAY;expect(thought(w,observer,'death-guest-executed-justified613')).toBeUndefined();
  // Euthanasia of a guilty colonist: KnowColonistExecuted stage 0.
  const e=medicalCamp(3),[doctor,patient,witness]=e.pawns as [Pawn,Pawn,Pawn];
  notifyGuilty613(e,patient);commitEuthanasia458(e,doctor,patient,{event:()=>{}});
  expect(patient.health?.death).toBeDefined();
  expect(kinds(witness)).toEqual(['colonist-executed-justified613']);
  expect(thought(e,witness,'death-colonist-executed-justified613')).toMatchObject({label:'Exécution justifiée d’un colon',offset:-2});
  // A deadly organ harvest on a guilty prisoner.
  const h=medicalCamp(3),[surgeon,donor,nurse]=h.pawns as [Pawn,Pawn,Pawn];
  imprison(h,donor);notifyGuilty613(h,donor);
  controlledInjury(h,donor,'neck',30000,'cut');expect(donor.health?.death).toBeDefined();
  const before=kinds(nurse).length;
  noteOrganHarvest405(h,surgeon,donor,true,false);
  expect(kinds(nurse).slice(before)).toEqual(['guest-executed-justified613']);
  expect(nurse.roomMemories?.some(m=>m.kind==='guest-harvested-to-death')).not.toBe(true);
});

test('KnowPrisonerDiedInnocent: an innocent prisoner\'s death saddens all but the responsible colonist; a guilty one saddens nobody',()=>{
  const w=medicalCamp(5),[near,observer,bloodlust,prisoner,far]=w.pawns as [Pawn,Pawn,Pawn,Pawn,Pawn];
  bloodlust.traits=['bloodlust'];
  imprison(w,prisoner);
  Object.assign(near,{x:prisoner.x+1,z:prisoner.z});Object.assign(far,{x:prisoner.x+6,z:prisoner.z});Object.assign(observer,{x:prisoner.x+4,z:prisoner.z});
  controlledInjury(w,prisoner,'neck',30000,'cut');
  expect(prisoner.health?.death).toBeDefined();
  expect(kinds(near)).not.toContain('prisoner-died-innocent613');
  expect(kinds(observer)).toContain('prisoner-died-innocent613');expect(kinds(far)).toContain('prisoner-died-innocent613');
  expect(kinds(bloodlust)).not.toContain('prisoner-died-innocent613');
  expect(thought(w,observer,'death-prisoner-died-innocent613')).toMatchObject({label:'Mort d’un prisonnier innocent',offset:-5});
  expect(validateWorld(w)).toEqual([]);
  refusedBefore613(w);
  // A guilty prisoner who dies the same way leaves no such thought.
  const g=medicalCamp(3),[a,b,captive]=g.pawns as [Pawn,Pawn,Pawn];
  imprison(g,captive);notifyGuilty613(g,captive);
  controlledInjury(g,captive,'neck',30000,'cut');
  expect(captive.health?.death).toBeDefined();
  expect([...kinds(a),...kinds(b)]).not.toContain('prisoner-died-innocent613');
});

test('banishing a guilty colonist gives no banishment thought; a guilty colonist always accepts arrest',()=>{
  const w=medicalCamp(3),[banished,other]=w.pawns as [Pawn,Pawn];
  notifyGuilty613(w,banished);
  expect(applyCommand(w,{type:'pawn-banish',pawnId:banished.id})).toEqual({ok:true});
  expect(other.roomMemories?.some(m=>m.kind==='colonist-banished'||m.kind==='colonist-banished-to-die')).not.toBe(true);
  const a=medicalCamp(2),[suspect,officer]=a.pawns as [Pawn,Pawn];
  expect(arrestAcceptChance(officer,suspect,a)).toBe(arrestSuccessChance(officer));
  notifyGuilty613(a,suspect);
  expect(arrestAcceptChance(officer,suspect,a)).toBe(1);
});

test('save boundary: guilt and the new death memories are strictly checked',()=>{
  const now=3000;
  expect(validGuiltField613({guilt613:{until:now+6000}},SCHEMA_GUILT_613,now)).toBe(true);
  expect(validGuiltField613({guilt613:{until:now+6001}},SCHEMA_GUILT_613,now)).toBe(false);
  expect(validGuiltField613({guilt613:{until:now,extra:1}},SCHEMA_GUILT_613,now)).toBe(false);
  expect(validGuiltField613({guilt613:{until:1.5}},SCHEMA_GUILT_613,now)).toBe(false);
  expect(validGuiltField613({guilt613:{until:now}},SCHEMA_GUILT_613-1,now)).toBe(false);
  expect(validGuiltField613({},SCHEMA_GUILT_613-1,now)).toBe(true);
  for(const kind of ['guest-executed-justified613','colonist-executed-justified613','prisoner-died-innocent613']){
    const memory=[{kind,otherId:7,at:now}];
    expect(validDeathThoughtsShape(memory,SCHEMA_GUILT_613,now)).toBe(true);
    expect(validDeathThoughtsShape(memory,SCHEMA_GUILT_613-1,now)).toBe(false);
  }
  const w=medicalCamp(2),p=w.pawns[0]!;
  p.guilt613={until:w.tick+6001};
  expect(()=>deserializeWorld(serializeWorld(w))).toThrow();
});
