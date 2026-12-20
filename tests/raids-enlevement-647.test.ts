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
import {deserializeWorld,serializeWorld,validateWorld,hashWorld} from '../src/sim/serialization.ts';
import {choosePirateComposition571} from '../src/sim/pirate-raids-571.ts';
import {injurePawn} from '../src/sim/health.ts';
import {HP_UNIT} from '../src/sim/injury-rules.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import {damageStructure} from '../src/sim/thing-damage.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {registeredCampaign} from '../src/sim/world-map-context.ts';
import {appendStructureEntries} from '../src/sim/structure-navigation.ts';
import {blockedCells} from '../src/sim/pathfinding.ts';
import {SATISFIED_FRACTION_647,SATISFIED_MIN_DAMAGE_647,colonyHealthTotal647,stealThreshold647,colonyBuilding647} from '../src/sim/raid-assault-647.ts';
import {STEAL_MIN_VALUE_647,findStealTarget647,stealValue647} from '../src/sim/raid-steal-647.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';

function clock(w:World,tick:number):void {
 w.tick=tick;if(w.fluIncidents)w.fluIncidents.nextCheck=Math.max(FLU_FIRST_CHECK,(Math.floor(tick/FLU_CHECK_INTERVAL)+1)*FLU_CHECK_INTERVAL);
 if(w.corePathBudget297)w.corePathBudget297.tick=tick;
 if(w.deterioration)w.deterioration.lastTick=tick;
 const wp=w.worldPawns as unknown as {atCore:number;physicalClockCore297?:number}|undefined;if(wp){wp.atCore=tick*10;if(wp.physicalClockCore297!==undefined)wp.physicalClockCore297=tick*10;}
 const e=w.economy;if(e){e.sampledAt=Math.floor(tick/501)*501;e.nextSampleAt=e.sampledAt+501;e.nextAdaptAt=Math.ceil((tick+1)/3000)*3000;}
}
void clock;
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
let cached:string|undefined;
/** A real geographic new game (as siege-644.test.ts), its three colonists past the first steps. */
function colony():World {
 if(!cached){
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Enlèvement'}));
  const geography=captureGeneratedGeography256(draft),scenario='crashlanded';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty,storyteller:'randy'},{shrines750:ACTUAL_SHRINES_750_256}));
  stepWorld(w,homeRaidFloor629(w)+10);
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('; '));
  cached=serializeWorld(w);
 }
 return deserializeWorld(cached);
}
const pirateFaction=(w:World)=>w.worldFactions!.factions.find(f=>f.def==='Pirate')!;
/** An immediate pirate assault (no siege, staging or breach) at the map edge. */
function pirateAssault(points=400):{w:World;group:RaidGroup} {
 for(let seed=1;seed<=400;seed++){
  const w=colony(),random={rng:seed*40503+11},composition=choosePirateComposition571(points,random);
  if(!composition.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:0,z:0});if(!sites)continue;
  const group=createRaidGroup(w,{count:sites.length,sites,random,composition,recompose333:(b,r)=>choosePirateComposition571(b,r),faction331:{factionId:pirateFaction(w).id,family:'pirate'}});
  if(!group||group.siege644||group.stage330||group.breach614||group.arrival333?.pods)continue;
  return {w,group};
 }
 throw Error('No immediate assault drawn');
}
const raiders=(w:World,g:RaidGroup):Pawn[]=>w.pawns.filter(p=>p.raid?.group===g.id);
const errorsOf=(w:World)=>{const e=validateWorld(w);if(e.length)throw Error(e.join('; '));};

test('647: the assault Lord is born as Core’s LordJob_AssaultColony (threshold, fraction, health)',()=>{
 // StartStealingMarketValueThreshold: sum of Max(combatPower, 100) × Rand(2, 10) seeded by the Lord.
 const t=stealThreshold647(7,[35,150,85]);
 expect(t).toBeGreaterThanOrEqual(2*(100+150+100));expect(t).toBeLessThanOrEqual(10*(100+150+100));
 expect(stealThreshold647(7,[35,150,85])).toBe(t);
 expect(SATISFIED_FRACTION_647).toEqual([.25,.35]);expect(SATISFIED_MIN_DAMAGE_647).toBe(900);
 expect(STEAL_MIN_VALUE_647).toBe(320);
 const {w,group}=pirateAssault();
 const l=group.assault647!;
 expect(l.factionId).toBe(pirateFaction(w).id);
 expect(l.kidnapLord261?.phase).toBe('assault');
 expect(l.satisfy.fraction).toBeGreaterThanOrEqual(.25);expect(l.satisfy.fraction).toBeLessThanOrEqual(.35);
 expect(l.satisfy.taken).toBe(0);
 // WealthWatcher.HealthTotal: building hit points plus round(health × 100) per free colonist.
 expect(l.satisfy.initialHealth).toBe(colonyHealthTotal647(w));
 expect(l.satisfy.initialHealth).toBeGreaterThanOrEqual(w.pawns.filter(p=>isColonist(p)).length*100);
 errorsOf(w);
 // Save and reload keep the Lord exactly.
 const again=deserializeWorld(serializeWorld(w));expect(again.raids!.active!.assault647).toEqual(l);
},900_000);

test('647: damage to the colony (DamageWatcher) sends the raid home satisfied',()=>{
 const {w,group}=pirateAssault();
 // Two wooden walls built by the colony (a crash-landed start has none yet).
 const home=w.pawns.find(p=>isColonist(p))!,grid=blockedCells(w,true);
 const cells:{x:number;z:number}[]=[];
 for(let dz=-4;dz<=4&&cells.length<2;dz++)for(let dx=-4;dx<=4&&cells.length<2;dx++){const x=home.x+dx,z=home.z+dz;if((dx||dz)&&x>0&&z>0&&x<w.width-1&&z<w.height-1&&!grid[z*w.width+x]&&!w.pawns.some(p=>p.x===x&&p.z===z)&&!w.resources.some(r=>r.x===x&&r.z===z)&&!w.piles.some(i=>i.owner.type==='ground'&&i.owner.x===x&&i.owner.z===z))cells.push({x,z});}
 for(const c of cells)appendStructureEntries(w,{id:w.nextId++,kind:'wall',x:c.x,z:c.z,orientation:0,footprint:'standard',material:'wood'} as Structure);
 const [building,second]=w.structures.slice(-2);
 expect(colonyBuilding647(w,building!)&&colonyBuilding647(w,second!)).toBe(true);
 // A real hit on a colony building counts its damage.
 expect(damageStructure(w,building!,10,'bullet')).toBe(true);
 expect(w.raids!.active!.assault647!.satisfy.taken).toBe(10);
 // A colonist hit by a bullet counts the localized damage of the hit.
 const lord=w.raids!.active!.assault647!;
 const needed=Math.max(Math.fround(lord.satisfy.initialHealth*lord.satisfy.fraction),SATISFIED_MIN_DAMAGE_647);
 lord.satisfy.taken=needed; // just at the bound: Core asks for more than the bound
 stepWorld(w,1);
 expect(w.raids!.active?.phase).toBe('assault');
 expect(damageStructure(w,second!,1,'melee')).toBe(true);
 stepWorld(w,1);
 const g=w.raids!.active!;
 expect(g.phase).toBe('withdraw');expect(g.reason).toBe('satisfied');
 expect(raiders(w,group).every(p=>p.raid!.exiting)).toBe(true);
 expect(w.events.some(e=>e.message.includes('satisfaits'))).toBe(true);
 errorsOf(w);
 expect(deserializeWorld(serializeWorld(w)).raids!.active!.reason).toBe('satisfied');
},900_000);

test('647: a raid whose faction stops being hostile leaves (Trigger_BecameNonHostileToPlayer)',()=>{
 const {w}=pirateAssault();
 const f=registeredCampaign(w).worldFactions!,id=w.raids!.active!.assault647!.factionId,player=f.playerFactionId;
 const r=f.relations.find(x=>x.aId===Math.min(id,player)&&x.bId===Math.max(id,player))!;
 r.kind='neutral';
 stepWorld(w,1);
 expect(w.raids!.active!.phase).toBe('withdraw');expect(w.raids!.active!.reason).toBe('non-hostile');
},900_000);

test('647: raiders kidnap a downed colonist from the colony map and take them to their faction',()=>{
 const {w,group}=pirateAssault();
 const colonists=w.pawns.filter(p=>isColonist(p)&&p.state!=='dead');
 const victim=colonists[0]!,thief=raiders(w,group)[0]!;
 // The others stay out of the way (dangerous combat is any hostile within 12 cells).
 const edge=thief.x===0?{x:3,dz:0}:thief.x===w.width-1?{x:w.width-4,dz:0}:{x:thief.x,dz:thief.z===0?3:-3};
 victim.x=edge.x;victim.z=thief.z+edge.dz;victim.path=[];victim.motion=null;
 injurePawn(w,victim,'left-leg','crush',40*HP_UNIT);injurePawn(w,victim,'right-leg','crush',40*HP_UNIT);
 expect(victim.state).toBe('downed');
 for(const p of raiders(w,group))if(p!==thief){p.x=thief.x;p.z=Math.min(w.height-1,Math.max(0,thief.z+(p.id%2?1:-1)*0));}
 // No recent harm for 300 Core ticks, then the trigger checks one member each 120 ticks.
 let left=false;
 for(let i=0;i<1500&&!left;i++){
  stepWorld(w,1);
  left=!w.pawns.includes(victim);
 }
 const lord=w.raids?.active?.assault647?.kidnapLord261;
 expect(left,`kidnap phase ${lord?.phase}, victim ${victim.state}, thief raid ${JSON.stringify(thief.raid)}`).toBe(true);
 const row=registeredCampaign(w).worldPawns!.owners.find(r=>r.actor.id===victim.id) as {captivity261?:{factionId:number}}|undefined;
 expect(row?.captivity261?.factionId).toBe(pirateFaction(w).id);
 expect(w.events.some(e=>e.message.includes('enlevé'))).toBe(true);
 errorsOf(w);
},900_000);

test('647: raiders steal valuable stacks near them and walk out with it',()=>{
 const {w,group}=pirateAssault();
 // Keep the colonists far away and quiet.
 const thief=raiders(w,group)[0]!;
 const cell=thief.x===0?{x:2,z:thief.z}:thief.x===w.width-1?{x:w.width-3,z:thief.z}:{x:thief.x,z:thief.z===0?2:w.height-3};
 // The whole band stands by the thief; a stack of gold for each lies around them: Core sums one item per
 // member, and the Lord's threshold is at most 10 × Σ max(combat power, 100).
 for(const p of raiders(w,group))if(p!==thief){p.x=thief.x;p.z=thief.z;p.path=[];}
 const lord=w.raids!.active!.assault647!,grid=blockedCells(w,true);
 const stacks=raiders(w,group).length+1;
 const placed:{x:number;z:number}[]=[cell];
 for(let r=1;r<=6&&placed.length<stacks;r++)for(let dz=-r;dz<=r&&placed.length<stacks;dz++)for(let dx=-r;dx<=r&&placed.length<stacks;dx++){const x=cell.x+dx,z=cell.z+dz;if(Math.max(Math.abs(dx),Math.abs(dz))===r&&x>=0&&z>=0&&x<w.width&&z<w.height&&!grid[z*w.width+x]&&(x-thief.x)**2+(z-thief.z)**2<=49&&!w.piles.some(i=>i.owner.type==='ground'&&i.owner.x===x&&i.owner.z===z))placed.push({x,z});}
 expect(placed.length).toBe(stacks);
 for(const c of placed)addMaterial(w,'gold',500,{type:'ground',...c},'gold');
 const pile=w.piles.find(p=>p.item==='gold'&&p.owner.type==='ground'&&p.owner.x===cell.x&&p.owner.z===cell.z)!;
 expect(stealValue647(w,pile)).toBeGreaterThanOrEqual(STEAL_MIN_VALUE_647);
 expect(stealValue647(w,pile)*raiders(w,group).length).toBeGreaterThan(lord.stealThreshold);
 expect(findStealTarget647(w,thief,7)).toBeDefined();
 const before=w.piles.filter(p=>p.item==='gold').reduce((n,p)=>n+p.quantity,0);
 let gone=false;
 let started=false;
 const departedBefore=w.raids!.departed.flatMap(d=>d.items).filter(i=>i.item==='gold').reduce((n,i)=>n+i.quantity,0);
 const stolen=()=>w.raids!.departed.flatMap(d=>d.items).filter(i=>i.item==='gold').reduce((n,i)=>n+i.quantity,0);
 for(let i=0;i<1500&&!gone;i++){stepWorld(w,1);started||=!!w.raids?.active?.assault647?.steal647;gone=stolen()>0;}
 expect(started).toBe(true);
 expect(w.events.some(e=>e.message.includes('voler'))).toBe(true);
 expect(gone,`thieves ${JSON.stringify(raiders(w,group).map(p=>p.raid?.steal647))}`).toBe(true);
 expect(w.events.some(e=>e.message.includes('(volé)'))).toBe(true);
 // No gold is created or lost: it lies on the ground, is carried, or left with a thief.
 const now=w.piles.filter(p=>p.item==='gold').reduce((n,p)=>n+p.quantity,0)+stolen();
 expect(now).toBe(before+departedBefore);
 errorsOf(w);
},900_000);

test('647: replay is identical and the Lord is refused below schema 647',()=>{
 const a=pirateAssault().w,b=pirateAssault().w;
 stepWorld(a,200);stepWorld(b,200);
 expect(hashWorld(a)).toBe(hashWorld(b));
 const old=asOldSchema(serializeWorld(a),646);
 expect(old).not.toContain('assault647');
 expect(validateWorld(deserializeWorld(old))).toEqual([]);
 const forged=JSON.parse(serializeWorld(a));forged.schemaVersion=646;
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
},900_000);
