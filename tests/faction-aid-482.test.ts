import {beforeAll,beforeEach,describe,expect,it,vi} from 'vitest';
vi.mock('../src/sim/assist-colony-482.ts',async importOriginal=>{
 const actual=await importOriginal<typeof import('../src/sim/assist-colony-482.ts')>();
 return {...actual,createAssistGroup482:vi.fn(actual.createAssistGroup482)};
});
import {createAssistGroup482} from '../src/sim/assist-colony-482.ts';
import {readMilitaryAid482,MILITARY_AID_COOLDOWN_CORE_482} from '../src/sim/faction-aid-482.ts';
import {factionCommsAtContact298} from '../src/sim/faction-comms-298.ts';
import {factionCommsTask298} from '../src/sim/faction-comms-state-298.ts';
import {consoleSpot298} from '../src/sim/console-service-298.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {applyCommand,advanceWorldCore297,stepWorld} from '../src/sim/engine.ts';
import {backgroundSkillRefusal} from '../src/sim/colonist-backgrounds.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {captureStandability} from '../src/sim/furniture-travel.ts';
import {fuelLimit,newBuildingFuel} from '../src/sim/fuel.ts';
import {isNaturalTerrain256,naturalTerrainHas256} from '../src/sim/local-terrain-definitions-256.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {isPowerActive} from '../src/sim/power-rules.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster,previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';

const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
let baseline='',pawnId=0,factionId=0,consoleId=0;
const relation=(w:World)=>w.worldFactions!.relations.find(r=>r.aId===Math.min(factionId,w.worldFactions!.playerFactionId)&&r.bId===Math.max(factionId,w.worldFactions!.playerFactionId))!;
const faction=(w:World)=>w.worldFactions!.factions.find(f=>f.id===factionId)!;
const colony=()=>deserializeWorld(baseline);
function offer(w:World){
 const result=readMilitaryAid482(w,pawnId,factionId,consoleId);
 expect(result.quote,result.reason).toBeDefined();
 return result;
}
const command=(quote:string)=>({type:'request-military-aid' as const,pawnId,factionId,consoleId,quote});
function roundTrip(w:World):World {
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 expect(serializeWorld(copy)).toBe(saved);
 return copy;
}

/** Prepared property only: one completed console and a fueled generator,
 * plus an existing faction relation prepared as an alliance. The original
 * geographic map, native person, needs, ailments, goods and clocks survive.
 * Contact, call, capsule landing and subsequent movement use the real engine. */
beforeAll(()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Radio482'}));
 const geography=captureGeneratedGeography256(draft),scenario='naked-brutality',seed=343017;
 const roster=createStartingCandidateRoster(seed),capable=roster.findIndex(d=>!backgroundSkillRefusal(previewStartingCandidate(seed,d,SCHEMA_VERSION,scenario),'social'));
 expect(capable).toBeGreaterThanOrEqual(0);
 [roster[0],roster[capable]]=[roster[capable]!,roster[0]!];
 const startingParty=startingOriginalRequestFromRoster256(seed,roster,scenario);
 const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 stepWorld(w,35);
 const p=w.pawns[0]!,r=w.worldFactions!,ally=r.factions.find(f=>f.def==='OutlanderCivil'&&f.leaderOwnerId!==null)!;
 expect(ally).toBeDefined();pawnId=p.id;factionId=ally.id;
 relation(w).goodwill=75;relation(w).kind='ally';
 const stands=captureStandability(w),occupied=new Set(w.structures.flatMap(s=>footprintCells(s)).concat(w.resources.map(q=>({x:q.x,z:q.z}))).map(c=>c.z*w.width+c.x));
 const clear=(c:{x:number;z:number})=>{
  if(!stands(c)||occupied.has(c.z*w.width+c.x))return false;
  const ground=w.tiles[c.z*w.width+c.x]!.terrain;
  return ground==='soil'||isNaturalTerrain256(ground)&&naturalTerrainHas256(ground,'Heavy');
 };
 const choices=Array.from({length:w.tiles.length},(_,i)=>({x:i%w.width,z:Math.floor(i/w.width)})).sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-((b.x-p.x)**2+(b.z-p.z)**2));
 let devices:{console:Structure;generator:Structure}|undefined;
 for(const cell of choices){
  const console:Structure={id:w.nextId,kind:'comms-console',...cell,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:w.nextId+1}};
  const generator:Structure={id:w.nextId+1,kind:'wood-generator',x:cell.x-3,z:cell.z,orientation:0,footprint:'standard',material:'steel',power:{on:true,parentId:null},fuel:{...newBuildingFuel('wood-generator'),ticks:fuelLimit('wood-generator')}};
  const cells=[...footprintCells(console),...footprintCells(generator),consoleSpot298(console)];
  if(cells.every(clear)&&new Set(cells.map(c=>c.z*w.width+c.x)).size===cells.length){devices={console,generator};break;}
 }
 expect(devices,'native terrain must contain an unobstructed nearby console site').toBeDefined();
 w.nextId+=2;w.structures.push(devices!.console,devices!.generator);consoleId=devices!.console.id;reconcilePower(w);
 expect(isPowerActive(devices!.console)).toBe(true);
 expect(applyCommand(w,{type:'order-faction-comms',pawnId,factionId,consoleId})).toEqual({ok:true});
 for(let i=0;i<300&&!factionCommsAtContact298(w,p,factionId,consoleId);i++)stepWorld(w);
 expect(factionCommsAtContact298(w,p,factionId,consoleId)).toBe(true);
 expect(offer(w)).toMatchObject({cost:31,mutualEnemies:[]});
 baseline=serializeWorld(roundTrip(w));
},120000);

beforeEach(()=>{vi.clearAllMocks();});

describe('physical faction radio military aid',()=>{
 it('quotes without mutation, charges +75 to +44, reserves the daily request and lands the original allied group',()=>{
  const w=colony(),p=w.pawns.find(p=>p.id===pawnId)!;
  for(let i=0;i<7;i++)advanceWorldCore297(w);
  const at=effectiveCore297(w),before=serializeWorld(w),quote=offer(w).quote!;
  expect(at%10).toBe(7);expect(serializeWorld(w)).toBe(before);
  const contact=structuredClone(factionCommsTask298(p));
  expect(applyCommand(w,command(quote))).toEqual({ok:true,affected:1});
  expect(relation(w)).toMatchObject({goodwill:44,kind:'ally'});
  expect(faction(w).lastMilitaryAidRequestCore482).toBe(at);
  expect(MILITARY_AID_COOLDOWN_CORE_482).toBe(60000);
  expect(factionCommsTask298(p)).toEqual(contact);
  expect(factionCommsAtContact298(w,p,factionId,consoleId)).toBe(true);
  const group=w.assistColony482!.groups.find(g=>g.origin==='radio')!;
  expect(group).toBeDefined();expect(group.factionId).toBe(factionId);expect(group.members.length).toBeGreaterThan(0);
  expect(group.arrival?.pods?.length).toBe(group.members.length);
  const charged=serializeWorld(w);
  expect(applyCommand(w,command(quote)).ok).toBe(false);
  expect(readMilitaryAid482(w,pawnId,factionId,consoleId).quote).toBeUndefined();
  expect(serializeWorld(w)).toBe(charged);
  const copy=roundTrip(w),ids=[...group.members];
  let elapsed=0;
  while(elapsed<3000&&!ids.every(id=>w.pawns.some(p=>p.id===id))){advanceWorldCore297(w);advanceWorldCore297(copy);elapsed++;}
  expect(ids.every(id=>w.pawns.some(p=>p.id===id))).toBe(true);
  for(const id of ids)expect(w.pawns.find(p=>p.id===id)).toMatchObject({assist482:group.id,faction:'outlanders',worldAffiliation259:{factionId}});
  expect(createAssistGroup482).toHaveBeenCalledTimes(1);
  expect(serializeWorld(w)).toBe(serializeWorld(copy));
  roundTrip(w);
 },120000);

 it.each(['contact','quote'] as const)('refuses an unproven %s before goodwill, deadline, RNG or group admission',kind=>{
  const w=colony(),quote=offer(w).quote!;
  if(kind==='contact')expect(applyCommand(w,{type:'cancel-faction-comms',pawnId})).toEqual({ok:true});
  const before=serializeWorld(w);
  expect(applyCommand(w,command(kind==='quote'?quote+'-stale':quote)).ok).toBe(false);
  expect(serializeWorld(w)).toBe(before);
  expect(relation(w)).toMatchObject({goodwill:75,kind:'ally'});
  expect(faction(w).lastMilitaryAidRequestCore482).toBeUndefined();
  expect(createAssistGroup482).not.toHaveBeenCalled();
  roundTrip(w);
 });

 it('keeps the diplomatic charge and physical deadline after a failed admission and across a reload',()=>{
  const w=colony(),at=effectiveCore297(w),quote=offer(w).quote!,nextId=w.nextId;
  // Fault injection at the incident admission only. The map/contact/save stay
  // valid; this does not remove a campaign owner or invent impassable terrain.
  vi.mocked(createAssistGroup482).mockReturnValueOnce(false);
  expect(applyCommand(w,command(quote))).toEqual({ok:true,affected:0});
  expect(createAssistGroup482).toHaveBeenCalledTimes(1);
  expect(relation(w)).toMatchObject({goodwill:44,kind:'ally'});
  expect(faction(w).lastMilitaryAidRequestCore482).toBe(at);
  expect(w.assistColony482?.groups??[]).toEqual([]);expect(w.nextId).toBe(nextId);
  expect(w.events.at(-1)?.message).toContain('coût diplomatique');
  const copy=roundTrip(w),after=serializeWorld(copy);
  expect(readMilitaryAid482(copy,pawnId,factionId,consoleId)).toMatchObject({reason:expect.stringContaining('24 heures')});
  expect(applyCommand(copy,command(quote)).ok).toBe(false);
  expect(serializeWorld(copy)).toBe(after);
  expect(faction(copy).lastMilitaryAidRequestCore482!+MILITARY_AID_COOLDOWN_CORE_482-at).toBe(60000);
 });
});
