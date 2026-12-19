import {expect,test} from 'vitest';
import {asOldSchema} from './scenarios/old-schema.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {createRaidGroup} from '../src/sim/raid-spawn.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {homeRaidFloor629} from '../src/sim/game-profile.ts';
import {FLU_CHECK_INTERVAL,FLU_FIRST_CHECK} from '../src/sim/flu-incidents.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {choosePirateComposition571,PIRATE_MAKERS_571,pirateRoleCost571} from '../src/sim/pirate-raids-571.ts';
import {validComposition} from '../src/sim/raid-save.ts';
import {SIEGE_CORE_644,SIEGE_SHELLS_644,chooseSiegeComposition644,siegeMaxPawnCost644,siegeAdjustedPoints644,siegeSelectionWeight644} from '../src/sim/raid-siege-644.ts';
import {raidArrivalAllowed333} from '../src/sim/raid-arrival-333.ts';
import {mortarAdjustedMiss404,mortarContact404,mortarMissFactor404,newMortar404} from '../src/sim/mortar-404.ts';
import {caveRadialPattern256} from '../src/sim/local-cave-radial-256.ts';
import {roofKindAt} from '../src/sim/roof-rules.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {medicalCamp} from './scenarios/health.ts';
import {advanceUntil} from './scenarios/machining-v101.ts';
import {targetBuildingCanClaim263} from '../src/sim/world-target-building-263.ts';
import {injurePawn} from '../src/sim/health.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {Structure,World} from '../src/sim/types.ts';

function clock(w:World,tick:number):void {
 w.tick=tick;if(w.fluIncidents)w.fluIncidents.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 // The off-map WorldPawns pass keeps its own clock at the map's Core tick.
 const wp=w.worldPawns as unknown as {atCore:number;physicalClockCore297?:number}|undefined;if(wp){wp.atCore=tick*10;if(wp.physicalClockCore297!==undefined)wp.physicalClockCore297=tick*10;}
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
let cached:string|undefined;
/** A real geographic new game (as assist-colony-482.test.ts), its three colonists past the first steps. */
function colony():World {
 if(!cached){
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Siège'}));
  const geography=captureGeneratedGeography256(draft),scenario='crashlanded';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  // Randy's home raids may start from day 1 (homeRaidFloor629).
  const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty,storyteller:'randy'},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(w,homeRaidFloor629(w)+10);
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('; '));
  cached=serializeWorld(w);
 }
 return deserializeWorld(cached);
}
const pirateFaction=(w:World)=>w.worldFactions!.factions.find(f=>f.def==='Pirate')!;
function pirateSiege(points:number):{w:World;group:RaidGroup;seed:number} {
 for(let seed=1;seed<=400;seed++){
  const w=colony(),random={rng:seed*40503+11},composition=choosePirateComposition571(points,random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)continue;
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>choosePirateComposition571(b,r),faction331:{factionId:pirateFaction(w).id,family:'pirate'}});
  if(!group?.siege644)continue;
  return {w,group,seed};
 }
 throw Error('No siege strategy drawn');
}

test('644: the Siege strategy weighs, adjusts its points and composes its roster as Core',()=>{
 // selectionWeightPerPointsCurve (500, 0) (1000, 1.6); canSiege: pirates and outlanders only.
 expect(siegeSelectionWeight644(646,'pirate',500)).toBe(0);
 expect(siegeSelectionWeight644(646,'pirate',750)).toBeCloseTo(.8,6);
 expect(siegeSelectionWeight644(646,'outlander',1000)).toBeCloseTo(1.6,6);
 expect(siegeSelectionWeight644(646,'outlander',4000)).toBeCloseTo(1.6,6);
 expect(siegeSelectionWeight644(646,'tribe',2000)).toBe(0);
 expect(siegeSelectionWeight644(643,'pirate',2000)).toBe(0);
 // pointsFactorCurve (0, 0.8) (5000, 0.65), then 1.05 x the faction's minimum.
 expect(siegeAdjustedPoints644(2000,'pirate')).toBeCloseTo(1480,2);
 expect(siegeAdjustedPoints644(5000,'outlander')).toBeCloseTo(3250,2);
 expect(siegeAdjustedPoints644(20,'pirate')).toBeCloseTo(36.75,6);
 // RaidStrategies_Siege arriveModes: EdgeDrop and EdgeWalkIn only.
 expect(raidArrivalAllowed333('edge-drop','pirate','siege')).toBe(true);
 expect(raidArrivalAllowed333('edge-walk-in','outlander','siege')).toBe(true);
 for(const mode of ['center-drop','random-drop','edge-drop-groups','edge-walk-in-groups'] as const)expect(raidArrivalAllowed333(mode,'pirate','siege')).toBe(false);
 // The melee-only and explosive pirate makers disallow the Siege.
 expect(PIRATE_MAKERS_571['pirate-melee'].commonality).toBe(30);
 const makers=new Set<string>();
 for(let seed=1;seed<=300;seed++){
  const c=chooseSiegeComposition644('pirate',400+seed*20,{rng:seed*7919});makers.add(c.group571!);
  expect(c.roster.length).toBeGreaterThan(0);
  // MaxPawnCost min(curve, points / 4): every raider within it, and the save admits the roster.
  expect(c.roster.every(r=>pirateRoleCost571(r as never)<=siegeMaxPawnCost644('pirate',c.budget))).toBe(true);
  expect(validComposition(c,c.roster.length,646,true,true,true)).toBe(true);
  const o=chooseSiegeComposition644('outlander',400+seed*20,{rng:seed*104729});
  expect(o.group331).toBe('outlander');expect(validComposition(o,o.roster.length,646,true,true,true)).toBe(true);
 }
 expect(makers.has('pirate-melee')).toBe(false);expect(makers.has('pirate-explosive')).toBe(false);
 expect(makers.size).toBeGreaterThan(1);
 // TryFindRandomShellDef: the explosive and incendiary shells (harm, market 55).
 expect(SIEGE_SHELLS_644).toEqual(['shell-high-explosive','shell-incendiary']);
 expect(SIEGE_CORE_644).toMatchObject({startBuildingDelayCore:450,initialShellsPerCannon:5,replenishAtShells:4,shellReplenishCount:6,replenishAtMeals:5,mealReplenishCount:12,harmChance:.08,lostFraction:.3});
});

test('644: a mortar shot lands on a cell of the GenRadial pattern and brings down a constructed roof, unless a full building stands there',()=>{
 const w=medicalCamp(1,60),p=w.pawns[0]!;
 w.piles=[];w.jobs=[];w.structures=[];w.resources=[];
 if(w.fires)w.fires.clockCore=w.tick*10;
 w.roofing??={constructed:[],build:[],remove:[],cursor:0};
 const mortar:Structure={id:w.nextId++,kind:'mortar',x:6,z:6,orientation:0,material:'steel',footprint:'standard',mortar404:newMortar404()};
 w.structures.push(mortar);
 Object.assign(p,mortarContact404(mortar),{path:[],state:'idle'});delete p.motion;
 expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
 // MortarMissRadiusFactor: 1 + (0.2 - 0.025 x Shooting) + Sight and Manipulation offsets.
 p.skills.shooting.level=8;
 expect(mortarMissFactor404(p)).toBeCloseTo(1,6);
 expect(mortarAdjustedMiss404(9,{x:2,z:2})).toBe(0);
 expect(mortarAdjustedMiss404(9,{x:4,z:0})).toBe(4.5);
 expect(mortarAdjustedMiss404(9,{x:6,z:0})).toBeCloseTo(7.2,6);
 expect(mortarAdjustedMiss404(9,{x:30,z:0})).toBe(9);
 const target={x:43,z:35},pattern=caveRadialPattern256(9);
 const shoot=(wall:boolean)=>{
  addMaterial(w,'shell',1,{type:'ground',x:p.x+1,z:p.z},'shell-smoke');
  expect(applyCommand(w,{type:'mortar-load',structureId:mortar.id,item:'shell-smoke'}).ok).toBe(true);
  mortar.mortar404!.cooldownUntilCore=0;
  // Schema 649: only a manned mortar fires (JobDriver_ManTurret).
  expect(applyCommand(w,{type:'mortar-man',structureId:mortar.id,pawnId:p.id}).ok).toBe(true);
  expect(applyCommand(w,{type:'mortar-fire',structureId:mortar.id,target}).ok).toBe(true);
  advanceUntil(w,()=>w.projectiles?.some(q=>q.mortarShell404==='shell-smoke'&&!q.arrival)===true,40);
  const {destination}=w.projectiles!.find(q=>q.mortarShell404==='shell-smoke'&&!q.arrival)!.flight,hit={x:Math.floor(destination.x),z:Math.floor(destination.z)};
  const offset=[hit.x-target.x,hit.z-target.z];
  expect(pattern.offsets.slice(0,pattern.count).some(o=>o[0]===offset[0]&&o[1]===offset[1])).toBe(true);
  // A constructed roof over the landing cell, held by a wall beside it.
  const i=hit.z*w.width+hit.x;
  const support:Structure={id:w.nextId++,kind:'wall',x:hit.x+1,z:hit.z,orientation:0,footprint:'standard',material:'wood'} as Structure;
  w.structures=[...w.structures,support];
  if(wall)w.structures=[...w.structures,{id:w.nextId++,kind:'wall',x:hit.x,z:hit.z,orientation:0,footprint:'standard',material:'wood'} as Structure];
  w.roofing!.constructed=[...new Set([...w.roofing!.constructed,i])].sort((a,b)=>a-b);
  advanceUntil(w,()=>w.projectiles?.some(q=>q.mortarShell404==='shell-smoke')!==true,120);
  return roofKindAt(w,i);
 };
 expect(shoot(false)).toBeUndefined();
 expect(shoot(true)).toBe('constructed');
 expect(validateWorld(w)).toEqual([]);
});

test('644: a pirate siege travels to its camp, builds sandbags and mortars from dropped resources, shells the colony, then assaults; save, reload and replay agree',()=>{
 const {w,group}=pirateSiege(2000);
 const lord=group.siege644!;
 expect(['edge-drop','edge-walk-in']).toContain(group.arrival333?.mode);
 expect(group.stage330).toBeUndefined();expect(group.breach614).toBeUndefined();
 expect(lord.toil).toBe('travel');
 expect(lord.points).toBeGreaterThanOrEqual(60);
 expect(lord.assaultAfterCore).toBeGreaterThanOrEqual(90000);expect(lord.assaultAfterCore).toBeLessThanOrEqual(180000);
 // RCellFinder.FindSiegePositionFrom: at least 20 cells from every colonist.
 for(const c of w.pawns.filter(isColonist))expect((c.x-lord.spot.x)**2+(c.z-lord.spot.z)**2).toBeGreaterThanOrEqual(10*10);
 expect(validateWorld(w)).toEqual([]);
 const deadline=group.deadline!;
 let inited=false,shots=new Set<number>(),saved=false;
 for(let i=0;i<5000&&!(saved&&shots.size>=4);i++){
  stepWorld(w);
  if(!inited&&lord.toil==='siege'){
   inited=true;
   // LordToil_Siege.Init: base radius 14, 2 to 4 cover lines, 1 or 2 mortars, forbidden supplies.
   expect(lord.radius).toBe(14);
   const mortars=lord.blueprints.filter(b=>b.kind==='mortar');
   expect(mortars.length).toBe(Math.min(2,Math.max(1,Math.round(lord.points/60))));
   const cover=lord.blueprints.filter(b=>b.kind!=='mortar');
   expect(cover.length).toBeGreaterThan(0);
   expect(new Set(cover.map(b=>b.kind+b.material)).size).toBe(1);
   for(const b of cover){expect(Math.abs(b.x-lord.spot.x)).toBeLessThanOrEqual(14+7);expect(Math.abs(b.z-lord.spot.z)).toBeLessThanOrEqual(14+7);}
   for(const b of mortars){expect(Math.abs(b.x-lord.spot.x)).toBeLessThanOrEqual(8);expect(Math.abs(b.z-lord.spot.z)).toBeLessThanOrEqual(8);}
   const near=w.piles.filter(q=>q.forbidden&&q.owner.type==='ground'&&(q.owner.x-lord.spot.x)**2+(q.owner.z-lord.spot.z)**2<=30*30);
   expect(near.filter(q=>SIEGE_SHELLS_644.includes(q.item as never)).reduce((n,q)=>n+q.quantity,0)).toBeGreaterThanOrEqual(5*mortars.length);
   expect(near.filter(q=>q.item==='survival-meal').reduce((n,q)=>n+q.quantity,0)).toBeGreaterThanOrEqual(group.members.length);
   expect(validateWorld(w)).toEqual([]);
  }
  for(const q of w.projectiles??[])if(q.mortarShell404&&q.flight.launcherKey.startsWith('structure:'))shots.add(q.id);
  if(!saved&&shots.size>=2){
   saved=true;expect(validateWorld(w)).toEqual([]);
   const copy=deserializeWorld(serializeWorld(w));stepWorld(w,40);stepWorld(copy,40);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  }
 }
 expect({inited,saved}).toEqual({inited:true,saved:true});
 expect(shots.size).toBeGreaterThanOrEqual(4);
 // The camp is made of real buildings of the pirates' faction.
 const camp=w.structures.filter(s=>lord.built.includes(s.id));
 expect(camp.some(s=>s.kind==='mortar')).toBe(true);
 expect(camp.every(s=>s.factionId===lord.factionId)).toBe(true);
 expect(targetBuildingCanClaim263(w,camp[0]!)).toBe(false);
 // Strictly refused below its schema.
 const old=JSON.parse(asOldSchema(serializeWorld(w),643)) as World;
 expect(old.raids!.active!.siege644).toBeUndefined();
 old.raids!.active!.siege644=structuredClone(lord);
 expect(()=>deserializeWorld(JSON.stringify(old))).toThrow();
 // Trigger_FractionPawnsLost(0.3): the siegers assault, the camp loses its faction.
 const alive=w.pawns.filter(p=>group.members.includes(p.id)&&p.state!=='dead'&&p.state!=='downed');
 for(const p of alive.slice(0,Math.ceil(group.members.length*.3)))injurePawn(w,p,'brain','crush',99000);
 const tick=w.tick;stepWorld(w,2);
 expect(lord.toil).toBe('assault');
 expect(lord.blueprints).toEqual([]);expect(lord.builders).toEqual([]);
 expect(lord.assaultTick).toBeGreaterThanOrEqual(tick);
 expect(group.deadline).toBe(deadline+lord.assaultTick!-group.startedAt);
 expect(w.structures.filter(s=>lord.built.includes(s.id)).every(s=>s.factionId===null)).toBe(true);
 expect(w.events.some(e=>e.message==='Les assiégeants passent à l’assaut.')).toBe(true);
 expect(validateWorld(w)).toEqual([]);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,30);stepWorld(copy,30);expect(serializeWorld(copy)).toBe(serializeWorld(w));
},600000);
