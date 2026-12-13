import {expect,test,vi} from 'vitest';
import {applyCommand,createWorld,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {startCorpseObsession,startGiveUpExit,startRunWild} from '../src/sim/mental-break.ts';
import {MENTAL_CRISIS_CATALOG,murderousRageWeight} from '../src/sim/mental-catalog.ts';
import {mentalCrisisView} from '../src/sim/mental-presentation.ts';
import {corpseDropCell,corpseObsessionAdmission,spotJustOutsideColony} from '../src/sim/corpse-obsession.ts';
import {giveUpExitCanOccur,giveUpExitWeight,randomExitSpot} from '../src/sim/give-up-exit.ts';
import {runWildCanOccur,runWildWeight} from '../src/sim/run-wild.ts';
import {SCHEMA_REMAINING_BREAKS,giveUpExitPopulationFactor} from '../src/sim/remaining-breaks-state.ts';
import {escapingPrisonersIgnore} from '../src/sim/malicious-state.ts';
import {finishMentalBreak} from '../src/sim/mental-state.ts';
import {initialGrave} from '../src/sim/burial.ts';
import {updateHumanCorpseTemperatures} from '../src/sim/human-corpses.ts';
import {assignPileOwner} from '../src/sim/pile-index.ts';
import {isDiningTable} from '../src/sim/dining.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {candidateAccess} from '../src/sim/candidate-access.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {aggressiveCrisisPopulation} from '../src/sim/aggressive-crisis-admission.ts';
import {wildHumanSeasonTemperature470} from '../src/sim/wild-man-470.ts';
import {funeralFixture} from './scenarios/hygiene-ui.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';

vi.mock('../src/ui/pawn-portrait', () => ({portraitDataUrl:()=>'data:image/svg+xml,%3Csvg/%3E',portraitExpressionOf:()=>'awake'}));

const valid=(w:World)=>expect(validateWorld(w).join(' | '),`tick ${w.tick}`).toBe('');
const reload=(w:World)=>deserializeWorld(serializeWorld(w));
/** The save renumbered below the schema, unstripped: strictly refused. */
const older=(w:World,version:number)=>JSON.stringify({...JSON.parse(serializeWorld(w)),schemaVersion:version});
function until(w:World,done:()=>boolean,max:number,what:string):void {
  for(let i=0;i<max&&!done();i++){stepWorld(w);if(i%20===0)valid(w);}
  expect(done(),what).toBe(true);valid(w);
}
function sameContinuation(w:World,steps=6):void {
  const copy=reload(w);expect(serializeWorld(copy)).toBe(serializeWorld(w));
  for(let i=0;i<steps;i++){stepWorld(w);stepWorld(copy);}
  expect(serializeWorld(copy)).toBe(serializeWorld(w));
}
type Obsession=Extract<NonNullable<NonNullable<Pawn['mental']>['crisis']>,{kind:'corpse-obsession'}>;
/** A dead colonist buried in a grave east of the two living ones (the burial's own commit). */
function buriedCamp(){
  const {w,actor,other,body}=funeralFixture();
  for(const p of [actor,other])p.priorities.haul=0;
  const tomb=fixtureBuilding(w,'grave',22,16) as Structure;tomb.grave=initialGrave();
  const pile=w.piles.find(p=>p.id===body.body!.pileId)!;
  assignPileOwner(pile,{type:'grave',graveId:tomb.id});tomb.grave.corpseId=pile.id;updateHumanCorpseTemperatures(w);
  for(const p of w.pawns)if(p.state!=='dead')p.mood=80;
  return {w,actor,other,body,tomb,pile};
}

test('schema 608 catalogue: Core commonalities, durations and population curves',()=>{
  expect(MENTAL_CRISIS_CATALOG['corpse-obsession']).toMatchObject({intensity:1,weight:.4,minCore:50000,maxCore:70000,recoveryMtb:.166});
  expect(MENTAL_CRISIS_CATALOG['give-up-exit']).toMatchObject({intensity:2,weight:1,minCore:10000,maxCore:99999999,recoveryMtb:.3});
  // GiveUpExit: (7, 0), (12, 1); RunWild: 0.5 × (2, 0.1), (7, 1).
  expect([6,7,9.5,12,20].map(giveUpExitPopulationFactor)).toEqual([0,0,.5,1,1]);
  const {w}=buriedCamp(),population=aggressiveCrisisPopulation(w);
  expect(population).toBe(2);
  expect(giveUpExitWeight(w)).toBe(0);
  expect(runWildWeight(w)).toBeCloseTo(.5*murderousRageWeight(2));
});

test('CorpseObsession: digs up the closest buried corpse, carries it and lays it out forbidden',()=>{
  const {w,actor,tomb,pile,body}=buriedCamp();valid(w);
  expect(corpseObsessionAdmission(w,actor)).toBe(pile);
  expect(startCorpseObsession(w,actor)).toBe(true);
  const crisis=()=>actor.mental!.crisis as Obsession;
  expect(crisis()).toMatchObject({kind:'corpse-obsession',corpseId:pile.id,hauled:false,phase:null});
  expect(escapingPrisonersIgnore(w,actor)).toBe(true);
  expect(w.events.at(-1)!.message).toContain('obsession des cadavres');
  expect(w.letters352?.archive.at(-1)).toMatchObject({cls:'negative',title:`Obsession des cadavres : ${actor.name}`});
  valid(w);
  until(w,()=>crisis().phase==='dig',200,'walks to the grave');
  expect(mentalCrisisView(w,actor)).toMatchObject({label:'Obsession des cadavres',symbol:'↝',target:{type:'structure',id:tomb.id},activity:'Déterre un corps.'});
  sameContinuation(w);
  // The old schema cannot hold the crisis: refused unstripped, removed stripped.
  expect(()=>deserializeWorld(older(w,SCHEMA_REMAINING_BREAKS-1))).toThrow();
  const stripped=deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_REMAINING_BREAKS-1));
  expect(stripped.pawns.find(p=>p.id===actor.id)!.mental?.crisis).toBeUndefined();
  until(w,()=>crisis().phase==='carry',80,'opens the grave after 300 ticks and takes the corpse');
  expect(tomb.grave!.corpseId).toBeUndefined();
  expect(pile.owner).toEqual({type:'pawn',pawnId:actor.id});
  expect(w.events.some(e=>e.message===`${actor.name} déterre le corps de ${body.name}.`)).toBe(true);
  sameContinuation(w,3);
  until(w,()=>crisis().hauled,400,'lays the corpse out');
  expect(pile.owner.type).toBe('ground');
  expect(pile.forbidden).toBe(true);
  expect(crisis()).toMatchObject({phase:null,graveId:null,drop:null});
  expect(w.events.some(e=>e.message===`${actor.name} expose le corps de ${body.name} à la vue de tous.`)).toBe(true);
  // Already hauled: the colony wander until the ordinary recovery, never a second haul.
  const laid={...pile.owner};
  for(let i=0;i<120;i++)stepWorld(w);
  expect(pile.owner).toEqual(laid);valid(w);
});

test('CorpseObsession: FindCellToDropCorpseToil prefers a free colony table cell four times out of five',()=>{
  const {w,actor}=buriedCamp();
  const table=fixtureBuilding(w,'table',16,20) as Structure;expect(isDiningTable(table.kind)).toBe(true);
  const reach=candidateAccess(w,actor,blockedCells(w),new Set(),true)!;
  let tables=0,elsewhere=0;
  for(let seed=1;seed<=60;seed++){
    const copy=structuredClone(w);copy.rng=seed*2654435761>>>0||1;
    const first=(()=>{let n=copy.rng;n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/0x100000000;})();
    const cell=corpseDropCell(copy,copy.pawns.find(p=>p.id===actor.id)!,reach);
    const onTable=footprintCells(table).some(c=>c.x===cell.x&&c.z===cell.z);
    if(first<.8)expect(onTable,`seed ${seed}`).toBe(true);
    if(onTable)tables++;else elsewhere++;
  }
  expect(tables).toBeGreaterThan(elsewhere);
  expect(elsewhere).toBeGreaterThan(0);
});

test('CorpseObsession: the spot just outside the colony is outdoors, near and in sight of its buildings',()=>{
  const {w,actor}=buriedCamp();
  // A walled hall (8..14) with a door and a table inside; the colonist inside.
  for(let i=8;i<=14;i++)for(const [x,z] of [[i,8],[i,14],[8,i],[14,i]] as const)if(!(x===14&&z===11))fixtureBuilding(w,'wall',x,z);
  const door=fixtureBuilding(w,'door',14,11) as Structure;door.material='wood';
  fixtureBuilding(w,'table',11,11);
  Object.assign(actor,{x:10,z:10});
  const reach=candidateAccess(w,actor,blockedCells(w),new Set(),true)!;
  const spot=spotJustOutsideColony(structuredClone(w),actor,reach)!;
  expect(spot).toBeDefined();
  const inside=spot.x>=8&&spot.x<=14&&spot.z>=8&&spot.z<=14;
  expect(inside,`spot ${JSON.stringify(spot)}`).toBe(false);
  expect((spot.x-11)**2+(spot.z-11)**2).toBeLessThanOrEqual(2*15*15);
});

test('CorpseObsession: needs a reachable corpse, and recovers once none is left to dig up',()=>{
  const {w,actor,tomb}=buriedCamp();
  // Walled-in grave: no corpse to dig up, the break cannot occur.
  const walls:Structure[]=[];
  for(let z=15;z<=18;z++)for(let x=21;x<=23;x++)if(!(x===22&&(z===16||z===17)))walls.push(fixtureBuilding(w,'wall',x,z) as Structure);
  expect(corpseObsessionAdmission(w,actor)).toBeUndefined();
  expect(startCorpseObsession(w,actor)).toBe(false);
  w.structures=w.structures.filter(s=>!walls.includes(s));
  expect(startCorpseObsession(w,actor)).toBe(true);
  // The grave becomes unreachable before the dig: the next 500-tick check ends it.
  for(const s of walls)w.structures.push(s);
  expect(tomb.grave!.corpseId).toBeDefined();
  let ended=-1;
  for(let i=0;i<60&&ended<0;i++){stepWorld(w);if(actor.mental?.crisis?.kind!=='corpse-obsession')ended=i;}
  expect(ended).toBeGreaterThanOrEqual(0);
  expect(w.events.some(e=>e.message===`${actor.name} se libère de son obsession des cadavres.`)).toBe(true);
  expect(actor.mental!.catharsis.length).toBe(1);
  valid(w);
});

function openCamp(){
  const w=createWorld(608,20,20),p=w.pawns[0]!;
  w.tiles=w.tiles.map(()=>({terrain:'soil' as const}));w.structures=[];w.jobs=[];w.resources=[];
  for(const q of w.pawns){q.jobId=null;q.need=null;q.haul=null;q.cooking=null;q.path=[];q.motion=null;q.moveCooldown=0;q.bedId=null;delete q.bedSlot;q.orders={active:null,queue:[]};q.planCooldown=0;q.mood=80;}
  p.x=10;p.z=10;return {w,p};
}

test('GiveUpExit: walks to a random exit spot, leaves its faction on the edge and the map',()=>{
  const {w,p}=openCamp();valid(w);
  expect(giveUpExitCanOccur(w,p)).toBe(true);
  const reach=candidateAccess(w,p,blockedCells(w),new Set(),true)!;
  const spot=randomExitSpot(structuredClone(w),p,reach)!;
  expect(spot.x===0||spot.z===0||spot.x===w.width-1||spot.z===w.height-1).toBe(true);
  expect(startGiveUpExit(w,p)).toBe(true);
  expect(p.mental!.crisis).toMatchObject({kind:'give-up-exit',exiting:false});
  expect(w.events.at(-1)!.message).toContain('renonce à cette communauté');
  expect(w.letters352?.archive.at(-1)).toMatchObject({cls:'negative',title:`Abandon : ${p.name}`});
  expect(escapingPrisonersIgnore(w,p)).toBe(true);
  until(w,()=>p.mental?.crisis?.kind==='give-up-exit'&&p.mental.crisis.exiting,40,'chooses an exit spot');
  expect(mentalCrisisView(w,p)).toMatchObject({label:'Abandon',activity:'Quitte la colonie.'});
  sameContinuation(w,4);
  expect(()=>deserializeWorld(older(w,SCHEMA_REMAINING_BREAKS-1))).toThrow();
  const stripped=deserializeWorld(asOldSchema(serializeWorld(w),SCHEMA_REMAINING_BREAKS-1));
  expect(stripped.pawns.find(q=>q.id===p.id)!.mental?.crisis).toBeUndefined();
  until(w,()=>!w.pawns.includes(p),400,'walks off the map');
  expect(p.faction).toBe('outlanders');
  expect(p.mental?.crisis).toBeUndefined();
  expect(p.mental!.catharsis).toEqual([]);
  expect(p.x===0||p.z===0||p.x===w.width-1||p.z===w.height-1).toBe(true);
  expect(w.banishedDepartures378?.some(d=>d.pawn===p)??w.worldPawns?.owners.some(r=>r.actor.id===p.id)).toBe(true);
  expect(w.events.some(e=>e.message===`${p.name} abandonne la colonie et s’en va.`)).toBe(true);
  sameContinuation(w,2);
});

test('GiveUpExit: a change of heart on the way keeps the colonist in the colony',()=>{
  const {w,p}=openCamp();
  expect(startGiveUpExit(w,p)).toBe(true);
  until(w,()=>p.mental?.crisis?.kind==='give-up-exit'&&p.mental.crisis.exiting,40,'chooses an exit spot');
  // The ordinary recovery (MTB 0.3 days past 10 000 ticks) ends the walk.
  finishMentalBreak(w,p);
  expect(w.events.at(-1)!.message).toBe(`${p.name} change d’avis et revient à la colonie.`);
  expect(p.mental!.catharsis).toHaveLength(1);
  expect(p.path).toEqual([]);
  for(let i=0;i<40;i++)stepWorld(w);
  expect(w.pawns).toContain(p);expect(p.faction).not.toBe('outlanders');expect(p.identity378?.banishedAt).toBeUndefined();
  valid(w);
});

test('RunWild: the colonist becomes a wild person without faction, with its catharsis and letter',()=>{
  const {w,p}=openCamp();
  const temperature=wildHumanSeasonTemperature470(w);
  expect(temperature>9&&temperature<33,`season ${temperature}`).toBe(true);
  expect(runWildCanOccur(w,p)).toBe(true);
  // Downed or in a mental state it cannot happen.
  p.state='downed';expect(runWildCanOccur(w,p)).toBe(false);p.state='idle';
  expect(startRunWild(w,p)).toBe(true);
  expect(p.wildMan470).toEqual({revision:1});
  expect(p.faction).toBe('outlanders');
  expect(p.bedId).toBeNull();
  expect(Object.values(p.priorities).every(v=>v===0)).toBe(true);
  if(w.worldFactions)expect(p.worldAffiliation259?.factionId).toBeNull();
  expect(p.mental!.crisis).toBeUndefined();
  expect(p.mental!.catharsis).toHaveLength(1);
  expect(w.letters352?.archive.at(-1)).toMatchObject({cls:'negative',title:`Retour à l’état sauvage : ${p.name}`});
  expect(w.events.at(-1)!.message).toContain('en a assez de la civilisation');
  valid(w);
  sameContinuation(w,20);
  expect(w.pawns).toContain(p);
  // A wild person cannot run wild again; ordering it about is refused.
  expect(runWildCanOccur(w,p)).toBe(false);
  expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(false);
});
