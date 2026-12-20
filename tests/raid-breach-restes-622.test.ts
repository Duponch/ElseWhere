import {expect,test} from 'vitest';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {adoptColonyEconomy} from '../src/sim/colony-economy.ts';
import {adoptFluIncidents,FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {CASSANDRA_CYCLE_START,consumeCassandraOpportunity,enableCassandraRaids,INTRO_RAID_TICK} from '../src/sim/cassandra-raids.ts';
import {advanceRaids} from '../src/sim/raids.ts';
import {injurePawn} from '../src/sim/health.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {validComposition} from '../src/sim/raid-save.ts';
import {choosePirateComposition571,validPirateComposition571} from '../src/sim/pirate-raids-571.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {chooseMechanoidComposition,validMechanoidComposition} from '../src/sim/mechanoid-raid-composition.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {equippedWeapon,newWeaponState,type WeaponItem} from '../src/sim/equipment-rules.ts';
import {isWarVeil402} from '../src/sim/apparel-definitions.ts';
import {structureMaxHp} from '../src/sim/thing-damage-rules.ts';
import {
 RAID_KINDS_331,RAID_MAKERS_331,RAID_FAMILY_BY_DEF_331,chooseRaidComposition331,costFractionWeight,isGoodBreacherKind622,raidMaxPawnCost331,spendRaidPoints331,
 type RaidFamily331,
} from '../src/sim/raid-factions-331.ts';
import {
 assignBreachDuties614,breachMarkers614,captureBreachMap614,minGoodBreachers614,newBreachLord614,type BreachLord614,
} from '../src/sim/raid-breach-614.ts';
import {
 breachAdjustedPoints614,chooseHumanBreachComposition622,humanBreachWeight614,
} from '../src/sim/raid-breach-strategy-614.ts';
import {canDamageTarget622,currentBreachTarget622,humanBreachVerb614,updateHumanBreachLord614} from '../src/sim/raid-breach-behavior-614.ts';
import {validTrash581} from '../src/sim/raid-trash-save-581.ts';
import {validBreachLord614} from '../src/sim/raid-breach-save-614.ts';
import {drawClosedTribalWeapon491} from '../src/sim/assist-tribal-weapons-491.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import type {RaidGroup,RaidRole} from '../src/sim/raid-state.ts';
import {SCHEMA_VERSION,type Pawn,type Structure,type World} from '../src/sim/types.ts';

// The fixture of raid-breach-614.test.ts: a Cassandra colony on a 64 x 64
// grass map, three colonists shut in a walled room with an owned sleeping spot
// (RandomRaidDest's first choice), then the real world faction registry for the
// births of a raid (dropped after them).
const ROOM={x0:26,x1:34,z0:29,z1:35};
function clock(w:World,tick:number):void {
 w.tick=tick;w.fluIncidents!.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
function walledColony(material:'wood'|'steel'='wood'):{w:World;bed:Structure} {
 const w=deconstructionCamp(3,64);
 w.scenario={id:'crashlanded',revision:1,landing:{x:16,z:16}};
 w.gameProfile=crashlandedProfile();enableCassandraRaids(w);adoptColonyEconomy(w);adoptFluIncidents(w);
 clock(w,INTRO_RAID_TICK);advanceRaids(w);
 for(const p of w.pawns.filter(q=>q.raid))injurePawn(w,p,'brain','crush',99000);
 advanceRaids(w);expect(w.raids!.active).toBeUndefined();
 clock(w,w.raids!.cassandra!.pending[0]!);expect(w.tick).toBeGreaterThanOrEqual(CASSANDRA_CYCLE_START);
 expect(consumeCassandraOpportunity(w,w.raids!)).toBe(true);
 w.pawns.filter(isColonist).forEach((p,i)=>{p.x=29+i;p.z=33;p.path=[];p.state='idle';delete p.motion;});
 for(let x=ROOM.x0;x<=ROOM.x1;x++)for(const z of [ROOM.z0,ROOM.z1])Object.assign(fixtureBuilding(w,'wall',x,z),{material});
 for(let z=ROOM.z0+1;z<ROOM.z1;z++)for(const x of [ROOM.x0,ROOM.x1])Object.assign(fixtureBuilding(w,'wall',x,z),{material});
 const bed=fixtureBuilding(w,'sleeping-spot',30,31);
 w.pawns.find(isColonist)!.bedId=bed.id;
 const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
 const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:3,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
 if(!foreign.ok)throw Error(foreign.reason);
 const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
 if(!registry.ok)throw Error(registry.reason);
 w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
 return {w,bed};
}
function dropRegistry(w:World):void {
 delete w.worldFactions;
 // Schema 647: the assault Lord names a faction instance, gone with the registry.
 for(const g of [w.raids?.active,...(w.raids?.extraActive261??[])])if(g)delete g.assault647;
 for(const p of w.pawns)delete p.worldAffiliation259;
 for(const m of w.mechanoids??[])delete m.worldFaction259;
 const errors=validateWorld(w);if(errors.length)throw Error(errors.join('; '));
}
const insideRoom=(c:{x:number;z:number})=>c.x>ROOM.x0&&c.x<ROOM.x1&&c.z>ROOM.z0&&c.z<ROOM.z1;
const roomWall=(s:Structure)=>s.kind==='wall'&&s.x>=ROOM.x0&&s.x<=ROOM.x1&&s.z>=ROOM.z0&&s.z<=ROOM.z1;

/** A Cassandra raid of a human family whose ResolveRaidStrategy drew a breach. */
function humanBreach(family:RaidFamily331,points:number):{w:World;group:RaidGroup} {
 const {w:base}=walledColony();
 const faction=base.worldFactions!.factions.find(f=>RAID_FAMILY_BY_DEF_331[f.def]===family);
 if(!faction)throw Error(`No ${family} faction in the registry`);
 for(let seed=1;seed<=600;seed++){
  const w=structuredClone(base),random={rng:seed*40503+11};
  const composition=family==='pirate'?choosePirateComposition571(points,random):chooseRaidComposition331(points,family,random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)continue;
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>family==='pirate'?choosePirateComposition571(b,r):chooseRaidComposition331(b,family,r),faction331:{factionId:faction.id,family}});
  if(!group?.breach614)continue;
  dropRegistry(w);
  return {w,group};
 }
 throw Error(`No ${family} breach strategy drawn`);
}
const raidersOf=(w:World,group:RaidGroup):Pawn[]=>w.pawns.filter(p=>p.raid?.group===group.id);
function arm(w:World,p:Pawn,item:WeaponItem):void {
 const pile=w.piles.find(x=>x.owner.type==='equipment'&&x.owner.pawnId===p.id);
 if(!pile)throw Error('No weapon pile');pile.item=item;pile.weapon=newWeaponState(item);
}
const setVersion=(x:World,v:number)=>{(x as {schemaVersion:number}).schemaVersion=v;};

test('622: the tribal breach maker and the outlanders\' grenadiers are Core\'s, with their costs and weights',()=>{
 const breach=RAID_MAKERS_331['tribe-breach'];
 expect(breach.family).toBe('tribe');expect(breach.commonality).toBe(5);
 expect(breach.options.map(o=>`${o.kind}:${o.weight}`)).toEqual(['tribal-breacher:5','tribal-penitent:5','tribal-warrior:5','tribal-archer:10','tribal-hunter:10','tribal-heavy-archer:10','tribal-berserker:5','tribal-chief-ranged:3','tribal-chief-melee:1.5']);
 expect(RAID_KINDS_331['tribal-breacher']).toMatchObject({core:'Tribal_Breacher',cost:55,leader:false,weapon:'steel-breach-axe'});
 expect(RAID_MAKERS_331.outlander.options.map(o=>`${o.kind}:${o.weight}`)).toEqual(['villager:5','town-guard:10','grenadier-destructive:1.5','mercenary-slasher:7','mercenary-gunner:10','mercenary-elite:10','town-councilman:10']);
 expect(['tribal-breacher','grenadier-destructive','mercenary-elite','villager'].map(isGoodBreacherKind622)).toEqual([true,true,false,false]);
 // CanUseWith: every human family has a good breacher, from its cheapest (55, 70, 70).
 expect(humanBreachWeight614(622,'tribe',2000)).toBeCloseTo(.6,6);expect(humanBreachWeight614(622,'outlander',2000)).toBeCloseTo(.6,6);
 expect(humanBreachWeight614(622,'tribe',54)).toBe(0);expect(humanBreachWeight614(622,'outlander',69)).toBe(0);expect(humanBreachWeight614(622,undefined,2000)).toBe(0);
 // 1.05 x MinimumPoints, the cheapest breacher of the family.
 expect(breachAdjustedPoints614(40,false,'tribe')).toBeCloseTo(57.75,4);expect(breachAdjustedPoints614(40,false,'outlander')).toBeCloseTo(73.5,4);
 expect(breachAdjustedPoints614(40,false)).toBeCloseTo(73.5,4);
 // PawnWeightFactorByMostExpensivePawnCostFractionCurve: 0.2 -> 0.01, 0.3 -> 0.3, 0.5 -> 1.
 [.1,.2,.25,.3,.4,.5,.9].map(costFractionWeight).forEach((v,i)=>expect(v).toBeCloseTo([.01,.01,.155,.3,.65,1,1][i]!,6));
});

test('622: a tribal or outlander composition spends its points with the cost-fraction weights and stays valid',()=>{
 // With a 140 slasher in the group, the cheap kinds weigh little (45 / 140 = 0.32 -> 0.37).
 const ids=(r:readonly string[])=>r.join(',');
 const draws=(values:number[])=>{let i=0;return ()=>values[i++%values.length]!;};
 // The same draws pick differently once the most expensive kind seen counts.
 const a=spendRaidPoints331('outlander',1500,raidMaxPawnCost331('outlander',1500),draws([.1,.5,.9,.3,.7]));
 const b=spendRaidPoints331('outlander',1500,raidMaxPawnCost331('outlander',1500),draws([.1,.5,.9,.3,.7]));
 expect(ids(a)).toBe(ids(b));expect(a.length).toBeGreaterThan(3);
 let slashers=0,elites=0,grenadiers=0,breachMakers=0,breachers=0;
 for(const family of ['tribe','outlander'] as const)for(const budget of [60,150,400,900,1600,3000])for(let seed=1;seed<=80;seed++){
  const c=chooseRaidComposition331(budget,family,{rng:seed*7919+budget});
  expect(validComposition(c,c.roster.length,SCHEMA_VERSION,true,true,true)).toBe(true);
  slashers+=c.roster.filter(r=>r==='mercenary-slasher').length;elites+=c.roster.filter(r=>r==='mercenary-elite').length;grenadiers+=c.roster.filter(r=>r==='grenadier-destructive').length;
  if(c.group331==='tribe-breach'){breachMakers++;breachers+=c.roster.filter(r=>r==='tribal-breacher').length;}
  // The cost of a kind never exceeds the maximum pawn cost of the faction.
  for(const kind of c.roster)expect(RAID_KINDS_331[kind as keyof typeof RAID_KINDS_331].cost).toBeLessThanOrEqual(raidMaxPawnCost331(family,budget));
 }
 expect(slashers).toBeGreaterThan(0);expect(elites).toBeGreaterThan(0);expect(grenadiers).toBeGreaterThan(0);expect(breachMakers).toBeGreaterThan(0);
 // The same seed draws the same group.
 expect(chooseRaidComposition331(1600,'outlander',{rng:99})).toEqual(chooseRaidComposition331(1600,'outlander',{rng:99}));
});

test('622: a breach raid of a tribe or of outlanders has its good breachers first and a valid roster',()=>{
 for(const [family,breacher] of [['tribe','tribal-breacher'],['outlander','grenadier-destructive']] as const){
  let n=0;
  for(const budget of [74,80,150,560,700,1400,2500,4000])for(let seed=1;seed<=40;seed++){
   const c=chooseHumanBreachComposition622(family,budget,{rng:seed*7919+budget});
   const need=Math.min(c.roster.length,minGoodBreachers614(budget,false));
   expect(c.roster.slice(0,need)).toEqual(Array(need).fill(breacher));
   expect(c.group331).toBe(family==='tribe'?'tribe-breach':'outlander');
   expect(c.roster.length).toBeGreaterThan(0);
   expect(c.roster.reduce((sum,r)=>sum+RAID_KINDS_331[r as keyof typeof RAID_KINDS_331].cost,0)).toBeLessThanOrEqual(budget);
   expect(validComposition(c,c.roster.length,SCHEMA_VERSION,true,true,true)).toBe(true);n++;
  }
  expect(n).toBe(320);
 }
 // Under schema 621 nothing of this exists: the maker, the grenadiers of the outlanders.
 const tribe=chooseHumanBreachComposition622('tribe',1400,{rng:5}),outlander=chooseHumanBreachComposition622('outlander',1400,{rng:5});
 expect(validComposition(tribe,tribe.roster.length,621,true,true,true)).toBe(false);
 expect(validComposition(outlander,outlander.roster.length,621,true,true,true)).toBe(false);
 // The pirates' breach at a low budget (a 70-point grenadier above the curve's maximum cost) is valid too.
 for(const budget of [74,80,90,110])for(let seed=1;seed<=20;seed++){
  const c=choosePirateComposition571(budget,{rng:seed});
  expect(validPirateComposition571(c.group571,c.budget,c.roster)).toBe(true);
 }
});

test('622: a tribal breacher carries a breach axe and a war veil, drawn as Core does',()=>{
 // weaponMoney 150~150 keeps the one steel breach axe, with no draw.
 let draws=0;
 expect(drawClosedTribalWeapon491('tribal-breacher',()=>{draws++;return .5;})).toBe('steel-breach-axe');expect(draws).toBe(0);
 const {w,group}=humanBreach('tribe',2000);
 const breachers=raidersOf(w,group).filter(p=>p.raid?.kind334==='tribal-breacher');
 expect(breachers.length).toBeGreaterThanOrEqual(minGoodBreachers614(group.composition!.budget,false));
 for(const p of breachers){
  const weapon=equippedWeapon(w,p)!;expect(weapon.item).toBe('steel-breach-axe');
  expect(w.piles.some(x=>x.owner.type==='apparel'&&x.owner.pawnId===p.id&&isWarVeil402(x.item))).toBe(true);
  expect(humanBreachVerb614(w,p)).toMatchObject({kind:'demolish'});
 }
 expect(validateWorld(w)).toEqual([]);
});

test('622: tribal breachers open the wall with their axes and the raiders storm the room',()=>{
 const {w,group}=humanBreach('tribe',2000);
 const walls=()=>w.structures.filter(roomWall),wallsBefore=walls().length,hp=()=>walls().reduce((n,s)=>n+structureMaxHp(s)-(s.damage??0),0),hpBefore=hp();
 let struck=false,resumed=false,inside=false,roles='';
 for(let i=0;i<3500&&!(inside&&struck);i++){
  stepWorld(w);
  const lord=group.breach614!;
  if(!roles&&lord.duties.length)roles=lord.duties.map(d=>d.kind).join(',');
  if(w.pawns.some(p=>p.raid?.group===group.id&&p.raid.trash581?.giver==='breach614'&&p.raid.trash581.act==='demolish'))struck=true;
  if(struck&&!resumed){
   resumed=true;expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  }
  if(raidersOf(w,group).some(p=>p.state!=='dead'&&p.state!=='downed'&&insideRoom(p)))inside=true;
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(roles).toContain('breach');expect(struck).toBe(true);expect(resumed).toBe(true);
 expect(walls().length<wallsBefore||hp()<hpBefore).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});

test('622: an outlander breach raid is led by grenadiers who throw at the wall',()=>{
 const {w,group}=humanBreach('outlander',2000);
 const need=minGoodBreachers614(group.composition!.budget,false);
 expect(group.composition!.roster.slice(0,need)).toEqual(Array(need).fill('grenadier-destructive'));
 expect(group.composition!.group331).toBe('outlander');expect(validateWorld(w)).toEqual([]);
 let thrown=false;
 for(let i=0;i<2500&&!thrown;i++){
  stepWorld(w);
  const job=w.pawns.find(p=>p.raid?.group===group.id&&p.raid.trash581?.giver==='breach614'&&p.raid.trash581.act==='throw'&&p.raid.trash581.cast)?.raid?.trash581;
  if(job)thrown=true;
 }
 expect(thrown).toBe(true);
 // The grenade is thrown with preventFriendlyFire (the breaching job's flag).
 const flights=(w.projectiles??[]).filter(q=>raidersOf(w,group).some(p=>q.flight.launcherKey===`pawn:${p.id}`));
 if(flights.length)expect(flights.every(q=>q.flight.preventFriendlyFire)).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});

test('622: raiders without a destroyer fire their ordinary guns at the wall, from a safe position',()=>{
 const {w,group}=humanBreach('pirate',2000);
 const members=raidersOf(w,group);
 // No grenadier any more: an ordinary rifle each.
 for(const p of members)arm(w,p,'bolt-action-rifle');
 expect(members.every(p=>humanBreachVerb614(w,p)?.kind==='ranged')).toBe(true);
 const walls=()=>w.structures.filter(roomWall),hp=()=>walls().reduce((n,s)=>n+structureMaxHp(s)-(s.damage??0),0),hpBefore=hp(),wallsBefore=walls().length;
 let shooting=false,aimed=false,resumed=false,kinds='';
 for(let i=0;i<2500&&!(aimed&&resumed);i++){
  stepWorld(w);
  const lord=group.breach614!;
  if(!kinds&&lord.duties.length){
   kinds=lord.duties.map(d=>d.kind).sort().join(',');
   // With no destroyer the ranged-general members breach, and the first escorts when nobody else does.
   expect(lord.duties.some(d=>d.kind==='breach')).toBe(true);
  }
  const job=w.pawns.find(p=>p.raid?.group===group.id&&p.raid.trash581?.giver==='breach614'&&p.raid.trash581.act==='shoot')?.raid?.trash581;
  if(job){
   shooting=true;
   if(!resumed&&job.stanceCore!==undefined){
    resumed=true;expect(validateWorld(w)).toEqual([]);
    const copy=deserializeWorld(serializeWorld(w));stepWorld(w,30);stepWorld(copy,30);expect(serializeWorld(copy)).toBe(serializeWorld(w));
   }
  }
  const ids=new Set(members.map(p=>`pawn:${p.id}`));
  const shots=(w.projectiles??[]).filter(q=>ids.has(q.flight.launcherKey)&&q.flight.intendedKey?.startsWith('structure:'));
  if(shots.length){aimed=true;expect(shots.every(q=>q.flight.preventFriendlyFire)).toBe(true);}
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(kinds).toContain('breach');expect({shooting,aimed,resumed}).toEqual({shooting:true,aimed:true,resumed:true});
 // The wall takes damage from the bullets (or falls).
 for(let i=0;i<1500&&hp()>=hpBefore&&walls().length>=wallsBefore;i++)stepWorld(w);
 expect(hp()<hpBefore||walls().length<wallsBefore).toBe(true);
 expect(validateWorld(w)).toEqual([]);
});

test('622: a weapon that harms nothing leaves its holder an escort; flame needs a flammable target; a rocket launcher is a solo verb',()=>{
 const {w,group}=humanBreach('pirate',2000);
 const [a,b,c,d]=raidersOf(w,group);
 arm(w,a!,'emp-launcher');arm(w,b!,'smoke-launcher');arm(w,c!,'triple-rocket-launcher');arm(w,d!,'incendiary-launcher');
 expect(humanBreachVerb614(w,a!)).toBeUndefined();expect(humanBreachVerb614(w,b!)).toBeUndefined();
 expect(humanBreachVerb614(w,c!)).toMatchObject({kind:'ranged',solo:true});
 const flame=humanBreachVerb614(w,d!)!;expect(flame).toMatchObject({kind:'ranged',flame:true});
 const wood=w.structures.find(s=>roomWall(s))!;
 expect(canDamageTarget622(flame,wood)).toBe(true);
 expect(canDamageTarget622(flame,{...wood,material:'granite-blocks'})).toBe(false);
 expect(canDamageTarget622({kind:'ranged',range:20,rangedWeapon:true,splash:2},{...wood,material:'granite-blocks'})).toBe(true);
 // The breach Lord sorts them: no verb is an escort, the rocket launcher is a solo attacker.
 const lord=group.breach614!;
 updateHumanBreachLord614(w,group,true);
 const dutyOf=(p:Pawn)=>lord.duties.find(x=>x.id===p.id);
 expect(dutyOf(a!)?.kind).toBe('escort');expect(dutyOf(b!)?.kind).toBe('escort');
 expect(dutyOf(c!)).toMatchObject({kind:'breach',solo:true});
 expect(validBreachLord614(w,lord,group.members)).toBe(true);
});

test('622: a new target of the colony goes to the solo attacker one time in five; the others stand down',()=>{
 const {w,group}=humanBreach('pirate',2000);
 const members=raidersOf(w,group);
 for(const p of members)arm(w,p,'bolt-action-rifle');
 arm(w,members[0]!,'triple-rocket-launcher');arm(w,members[1]!,'emp-launcher');
 const lord=group.breach614!;updateHumanBreachLord614(w,group,true);
 const solo=lord.duties.find(d=>d.solo)!;expect(solo.id).toBe(members[0]!.id);
 let chosen=0;const tries=300;
 for(let i=0;i<tries;i++){
  lord.targetId=null;delete lord.soloId;
  const target=currentBreachTarget622(w,lord);expect(target).toBeDefined();
  if(lord.soloId!==undefined){chosen++;expect(lord.soloId).toBe(solo.id);}
 }
 expect(chosen).toBeGreaterThan(tries*.1);expect(chosen).toBeLessThan(tries*.32);
 // A downed solo attacker no longer holds the target.
 lord.soloId=solo.id;members[0]!.state='downed';
 currentBreachTarget622(w,lord);expect(lord.soloId===undefined||lord.soloId!==solo.id||lord.targetId!==null).toBe(true);
 members[0]!.state='idle';
 // A running solo attack: the Lord then reads valid, and the others fire nothing meanwhile.
 lord.soloId=solo.id;lord.targetId=lord.targetId??currentBreachTarget622(w,lord)?.id??null;
 expect(validBreachLord614(w,lord,group.members)).toBe(true);
 // Triple rocket launcher: the burst of three keeps its state in the job.
 let burst=false,resumed=false;
 for(let i=0;i<3000&&!(burst&&resumed);i++){
  stepWorld(w);
  const job=members[0]!.raid?.trash581;
  if(job?.act==='shoot'&&job.shots!==undefined){
   burst=true;
   if(!resumed){resumed=true;expect(validateWorld(w)).toEqual([]);const copy=deserializeWorld(serializeWorld(w));stepWorld(w,25);stepWorld(copy,25);expect(serializeWorld(copy)).toBe(serializeWorld(w));}
  }
  if(i%250===0)expect(validateWorld(w)).toEqual([]);
 }
 expect(burst).toBe(true);
});

test('622: an escort keeps the target of its former breaching and keeps painting its firing position',()=>{
 const {w}=walledColony();
 const m=captureBreachMap614(w),lord=newBreachLord614(false);
 const wall=w.structures.find(roomWall)!;
 lord.duties=[{id:1,kind:'breach',target:{id:wall.id,post:{x:wall.x,z:wall.z-3}}},{id:2,kind:'breach'}];
 // The first breacher turns escort when the group has none (BalanceAndSetDuties).
 assignBreachDuties614(lord,[{id:1,role:'ranged-destructive',range:12.9,rangedWeapon:true},{id:2,role:'ranged-destructive',range:12.9,rangedWeapon:true}],()=>.5);
 expect(lord.duties.map(d=>d.kind)).toEqual(['escort','breach']);
 expect(lord.duties[0]!.target).toEqual({id:wall.id,post:{x:wall.x,z:wall.z-3}});
 const marker=breachMarkers614(m,lord,()=>2);
 expect(marker[(wall.z-3)*m.width+wall.x]).toBe(180);
 // A solo duty needs the others to keep it company: alone it escorts the others.
 assignBreachDuties614(lord,[{id:1,role:'solo',range:35,rangedWeapon:true},{id:2,role:'ranged-general',range:20,rangedWeapon:true}],()=>.5);
 expect(lord.duties.map(d=>[d.kind,!!d.solo])).toEqual([['breach',true],['breach',false]].map(x=>x as [string,boolean]).map((x,i)=>i===0?['escort',false]:x));
});

test('622: the new fields are refused below schema 622 and the old-schema projection strips them',()=>{
 const {w,group}=humanBreach('pirate',2000);
 const members=raidersOf(w,group);
 for(const p of members)arm(w,p,'bolt-action-rifle');
 arm(w,members[0]!,'triple-rocket-launcher');
 for(let i=0;i<600&&!w.pawns.some(p=>p.raid?.trash581?.act==='shoot');i++)stepWorld(w);
 const shooter=w.pawns.find(p=>p.raid?.trash581?.act==='shoot')!;
 expect(shooter).toBeDefined();expect(validateWorld(w)).toEqual([]);
 const job=structuredClone(shooter.raid!.trash581!);
 expect(validTrash581(w,shooter,job)).toBe(true);
 const old=structuredClone(w);setVersion(old,621);
 expect(validTrash581(old,old.pawns.find(p=>p.id===shooter.id)!,job)).toBe(false);
 // A schema 621 Lord has neither the solo marks nor the targets of escorts.
 const lord=structuredClone(group.breach614!);
 const older=structuredClone(w);setVersion(older,621);
 expect(validBreachLord614(older,{...lord,soloId:lord.duties[0]!.id},group.members)).toBe(false);
 const solo:BreachLord614={...lord,duties:lord.duties.map((d,i)=>i===0?{...d,kind:'breach' as const,solo:true as const}:d)};
 expect(validBreachLord614(older,solo,group.members)).toBe(false);
 const escort=lord.duties.find(d=>d.kind==='escort');
 if(escort)expect(validBreachLord614(older,{...lord,duties:lord.duties.map(d=>d.id===escort.id?{...d,target:{id:w.structures.find(roomWall)!.id,post:null}}:d)},group.members)).toBe(false);
 if(escort)expect(validBreachLord614(w,{...lord,duties:lord.duties.map(d=>d.id===escort.id?{...d,target:{id:w.structures.find(roomWall)!.id,post:null}}:d)},group.members)).toBe(true);
 // The projection to 621 drops the job and loads; a forged one is refused.
 const json=serializeWorld(w);
 expect(()=>deserializeWorld(asOldSchema(json,621))).not.toThrow();
 const forged=JSON.parse(asOldSchema(json,621)) as World;
 forged.pawns.find(p=>p.id===shooter.id)!.raid!.trash581=job;
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
 // A breach composition of a tribe exists only from 622: the same save at 621 refuses its maker.
 const tribe=humanBreach('tribe',2000);
 const forgedTribe=JSON.parse(asOldSchema(serializeWorld(tribe.w),621)) as World;
 expect(()=>deserializeWorld(JSON.stringify(forgedTribe))).toThrow();
});

test('622: the "ranged" group of a mechanoid raid is drawn pawn by pawn as Core does, without a draw for a lone option',()=>{
 let ranged=0,pikes=0,lancers=0;
 for(const budget of [110,150,190,300,600,1200,2500])for(let seed=1;seed<=200;seed++){
  const c=chooseMechanoidComposition(budget,{rng:seed*104729+budget},true,622);
  if(!c)continue;
  expect(validMechanoidComposition(c,true,622)).toBe(true);
  if(c.roster.every(k=>k==='pikeman'||k==='lancer')){ranged++;pikes+=c.roster.filter(k=>k==='pikeman').length;lancers+=c.roster.filter(k=>k==='lancer').length;}
 }
 expect(ranged).toBeGreaterThan(100);expect(pikes).toBeGreaterThan(0);expect(lancers).toBeGreaterThan(0);
 // 110 to 189 points afford only a pikeman each: a roster of pikemen, and the draw is not consumed for them.
 let found=0;
 for(let seed=1;seed<=400&&found<5;seed++){
  const random={rng:seed*7907},c=chooseMechanoidComposition(150,random,true,622);
  if(c&&c.roster.every(k=>k==='pikeman')){found++;expect(c.roster).toEqual(['pikeman']);}
 }
 expect(found).toBeGreaterThan(0);
 expect(chooseMechanoidComposition(900,{rng:31},true,622)).toEqual(chooseMechanoidComposition(900,{rng:31},true,622));
});
