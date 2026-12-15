import {beforeAll,expect,test} from 'vitest';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {prepareRescueSite447} from '../src/sim/rescue-site-447.ts';
import {prepareItemStashTransfer263} from '../src/sim/world-site-holder-263.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {applyOfferHelp447,processOfferHelp447} from '../src/sim/offer-help-447.ts';
import {injurePawn} from '../src/sim/health.ts';
import {medicalCamp} from './scenarios/health.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {romanceMoodThoughts} from '../src/sim/romance-memories.ts';
import {rescueNobodyWeight625,RESCUE_COLONIST_WEIGHT_625} from '../src/sim/rescue-relatives-625.ts';
import {relationshipIndex} from '../src/sim/relationship-runtime.ts';
import {isColonist} from '../src/sim/affiliation.ts';
import type {World} from '../src/sim/types.ts';
import {SCHEMA_VERSION,TICKS_PER_DAY} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

function drain<T>(it:Generator<unknown,T,void>):T {for(;;){const next=it.next();if(next.done)return next.value;}}
let raw:string;
beforeAll(()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4 as const,temperature:2 as const};
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Parenté du secours 625'}));
 const geography=captureGeneratedGeography256(draft),startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),'crashlanded');
 const root=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario:'crashlanded',startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 for(let elapsed=0;elapsed<500&&root.startingArrival?.phase!=='opened';elapsed++)stepWorld(root);
 expect(root.startingArrival?.phase).toBe('opened');
 root.worldSites263??={revision:1,nextId:1,entries:[]};raw=serializeCampaign(root);
},180000);

/** A refugee born at a Site of this campaign, with the draw of its relatives. */
function born(seed:number){
 const root=deserializeCampaign(raw) as World;
 // The relative is drawn on a stream seeded by the refugee's identity: each birth takes its own id, as a real campaign does.
 root.nextId+=seed-318777;
 const offer=prepareRescueSite447(root,'downed-refugee',500,new VerseRand(seed));
 if(!offer.ok)throw Error(offer.reason);
 offer.commit();
 return {root,site:offer.site};
}
/** The first seeds that give a relative, and one that gives none. */
function seeds():{with:number;without:number;stats:string} {
 let withSeed=-1,withoutSeed=-1,n=0;
 for(let k=0;k<80&&(withSeed<0||withoutSeed<0);k++){
  const {site}=born(318777+k);n++;
  if(site.rescue447!.relative625!==undefined){if(withSeed<0)withSeed=318777+k;}else if(withoutSeed<0)withoutSeed=318777+k;
 }
 return {with:withSeed,without:withoutSeed,stats:`${n} births`};
}
let picked:{with:number;without:number;stats:string};
const pick=()=>picked??=seeds();

test('Core weights: relationWithColonistWeight 20 and the nobody weight of 45 plus 2.7 per colonist',()=>{
 expect(RESCUE_COLONIST_WEIGHT_625).toBe(20);
 expect(rescueNobodyWeight625(0)).toBe(45);expect(rescueNobodyWeight625(10)).toBeCloseTo(72,10);
});

test('a downed refugee is born with a colonist relative in the graph, or with none; the relative is kept apart and saved',()=>{
 const p=pick();
 if(p.with<0||p.without<0)throw Error(`The draw is certain, not weighted (${p.stats}, with ${p.with}, without ${p.without})`);
 const {root,site}=born(p.with),rescue=site.rescue447!,relative=root.pawns.find(x=>x.id===rescue.relative625)!;
 expect(relative).toBeDefined();expect(isColonist(relative)).toBe(true);
 const links=root.relationships!.links.filter(l=>l.aId===rescue.pawnId||l.bId===rescue.pawnId);
 expect(links).toHaveLength(1);
 expect(['parent','sibling']).toContain(links[0]!.kind);
 expect(links[0]!.aId===relative.id||links[0]!.bId===relative.id).toBe(true);
 expect(relationshipIndex(root).kinds(rescue.pawnId,relative.id).length).toBe(1);
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(JSON.parse(saved).worldSites263.entries.at(-1).rescue447.relative625).toBe(relative.id);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 // The registry records stay as they were: no key was added to a person of the registry.
 const people=JSON.stringify(JSON.parse(saved).campaignPeople??[]);expect(people).not.toContain('relative625');
 const none=born(p.without);expect(none.site.rescue447!.relative625).toBeUndefined();
 expect(none.root.relationships?.links.some(l=>l.aId===none.site.rescue447!.pawnId||l.bId===none.site.rescue447!.pawnId)??false).toBe(false);
 expect(validateWorld(none.root)).toEqual([]);
 // Nothing at 624: the same birth keeps its draws and gives no relative.
 const old=deserializeCampaign(raw) as World;(old as {schemaVersion:number}).schemaVersion=624;
 const before=prepareRescueSite447(old,'downed-refugee',500,new VerseRand(p.with));expect(before.ok).toBe(true);
 if(before.ok){before.commit();expect(before.site.rescue447!.relative625).toBeUndefined();}
},120000);

test('the relative who sees the refugee rescued gains RescuedRelative (+18, 30 days) once; the refugee dying removes it',()=>{
 const p=pick(),{root,site}=born(p.with),rescue=site.rescue447!,refugee=rescue.held!.pawn;
 // A bounded admission map as the 447 tests do; the relative is the actor, which reads the same table.
 const map=medicalCamp(2,32,root.tick);map.schemaVersion=SCHEMA_VERSION;map.worldFactions=root.worldFactions;map.worldSites263=root.worldSites263;map.nextId=root.nextId;map.structures=[];map.resources=[];map.site={revision:3} as World['site'];map.tiles=map.tiles.map(()=>({terrain:'soil-natural'}));
 const transfer=prepareItemStashTransfer263(root,site,map,1,{minX:14,minZ:14,maxX:18,maxZ:18});expect(transfer).not.toBeNull();transfer!.commit();
 const actor=map.pawns[0]!;rescue.relative625=actor.id;
 actor.x=refugee.x-1;actor.z=refugee.z;
 expect(applyOfferHelp447(map,{pawnId:actor.id,patientId:refugee.id}).ok).toBe(true);
 const context={search:()=>null,move:()=>{},release:()=>releaseWork(map,actor),event:()=>{}};
 processOfferHelp447(map,actor,context);
 expect(refugee.faction).toBe('colony');expect(rescue.relative625).toBeUndefined();
 expect(actor.romanceMemories?.filter(m=>m.kind==='rescued-relative-mood'&&m.otherId===refugee.id)).toHaveLength(1);
 const thought=romanceMoodThoughts(map,actor).find(t=>t.id===`romance-rescued-relative-mood-${refugee.id}`)!;
 expect(thought.offset).toBe(18);expect(thought.label).toContain(refugee.name);
 expect(thought.expiresAt!-map.tick).toBe(30*TICKS_PER_DAY);
 // Nobody is rewarded twice for the same rescue.
 processOfferHelp447(map,actor,context);expect(actor.romanceMemories?.filter(m=>m.kind==='rescued-relative-mood')).toHaveLength(1);
 // Pawn.Kill: RemoveResuedRelativeThought.
 injurePawn(map,refugee,'heart','bruise',15000);expect(refugee.state).toBe('dead');
 expect(actor.romanceMemories?.some(m=>m.kind==='rescued-relative-mood')??false).toBe(false);
});

test('the refugee dying on the map before the rescue gives FailedToRescueRelative (-18, 30 days) once',()=>{
 const p=pick(),{root,site}=born(p.with),rescue=site.rescue447!,refugee=rescue.held!.pawn;
 const map=medicalCamp(2,32,root.tick);map.schemaVersion=SCHEMA_VERSION;map.worldFactions=root.worldFactions;map.worldSites263=root.worldSites263;map.nextId=root.nextId;map.structures=[];map.resources=[];map.site={revision:3} as World['site'];map.tiles=map.tiles.map(()=>({terrain:'soil-natural'}));
 const transfer=prepareItemStashTransfer263(root,site,map,1,{minX:14,minZ:14,maxX:18,maxZ:18});expect(transfer).not.toBeNull();transfer!.commit();
 const actor=map.pawns[0]!;rescue.relative625=actor.id;
 injurePawn(map,refugee,'heart','bruise',15000);expect(refugee.state).toBe('dead');
 expect(rescue.relative625).toBeUndefined();
 expect(actor.romanceMemories?.filter(m=>m.kind==='failed-rescue-relative-mood'&&m.otherId===refugee.id)).toHaveLength(1);
 const thought=romanceMoodThoughts(map,actor).find(t=>t.id===`romance-failed-rescue-relative-mood-${refugee.id}`)!;
 expect(thought.offset).toBe(-18);expect(thought.expiresAt!-map.tick).toBe(30*TICKS_PER_DAY);expect(thought.label).toContain(refugee.name);
});

test('a Site that expires unvisited fails the rescue of the relative; save, replay and strict refusal under 625',()=>{
 const p=pick(),{root,site}=born(p.with),rescue=site.rescue447!,relativeId=rescue.relative625!;
 const relative=root.pawns.find(x=>x.id===relativeId)!;
 site.expiresAtCore=(root.tick+1)*10;stepWorld(root);
 expect(site.closed?.reason).toBe('expired');expect(rescue.relative625).toBeUndefined();
 expect(relative.romanceMemories?.filter(m=>m.kind==='failed-rescue-relative-mood'&&m.otherId===rescue.pawnId)).toHaveLength(1);
 expect(validateWorld(root)).toEqual([]);
 const saved=serializeCampaign(root);expect(serializeCampaign(deserializeCampaign(saved))).toBe(saved);
 // Replay: the same birth, the same expiry, the same result.
 const again=born(p.with);again.site.expiresAtCore=(again.root.tick+1)*10;stepWorld(again.root);
 expect(serializeCampaign(again.root)).toBe(saved);
 // The memories and the relative of the table do not exist before 625.
 const fresh=born(p.with),text=serializeCampaign(fresh.root);
 const forged=JSON.parse(text);forged.schemaVersion=624;
 expect(()=>deserializeCampaign(JSON.stringify(forged))).toThrow();
 const stripped=asOldSchema(text,624);expect(stripped).not.toContain('relative625');
 // A prisoner has no relative, a dead or unknown identity is refused.
 const bad=JSON.parse(text);bad.worldSites263.entries.at(-1).rescue447.relative625=bad.worldSites263.entries.at(-1).rescue447.pawnId;
 expect(()=>deserializeCampaign(JSON.stringify(bad))).toThrow();
 const worse=JSON.parse(text);worse.worldSites263.entries.at(-1).rescue447.relative625='x';
 expect(()=>deserializeCampaign(JSON.stringify(worse))).toThrow();
},180000);
