import {readFileSync} from 'node:fs';
import {beforeAll,describe,expect,it,vi} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {ImportContext,buildStructure} from '../src/import/rimworld/convert.ts';
import {importRwsInfestationTunnel461} from '../src/import/rimworld/import-infestation-461.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {validHiveLordHeader256} from '../src/sim/cave-hive-save-256.ts';
import {processHivePriority256} from '../src/sim/cave-hive-lord-256.ts';
import {hiveMtbOccurs256} from '../src/sim/cave-hive-think-256.ts';
import {clearShotSegment} from '../src/sim/combat-space.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {validDeepDrillingTransport} from '../src/sim/deep-drilling-save.ts';
import {advanceDeepDrillInfestation580,usableDeepDrills580} from '../src/sim/deep-drill-infestation-580.ts';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import type {PackedFurniture} from '../src/sim/furniture-rules.ts';
import {deepDrillInfestationFactor580} from '../src/sim/game-profile.ts';
import {emptyGeographicLandscape256} from '../src/sim/generation.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {validInfestation461,type InfestationWorld461} from '../src/sim/infestation-state-461.ts';
import {caveRadialPattern256} from '../src/sim/local-cave-radial-256.ts';
import {initialMapGenerationRuntime256} from '../src/sim/map-generation-runtime-256.ts';
import {raidRandom} from '../src/sim/raid-state.ts';
import {HOME_RECENT_INCIDENTS_341,validRecentIncidents341} from '../src/sim/recent-incidents-341.ts';
import {campaignAuthority} from '../src/sim/secondary-site-context.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {registeredCampaign} from '../src/sim/world-map-context.ts';
import {asOldSchema} from './scenarios/old-schema.ts';

/** The engine's consultations, recorded by wrapping the real function (the
 * engine imports this module, so the wrapper is what it calls). */
const consultations=vi.hoisted(()=>({worlds:[] as {tick:number;usable:number}[]}));
vi.mock('../src/sim/deep-drill-infestation-580.ts',async importOriginal=>{
 const real=await importOriginal<typeof import('../src/sim/deep-drill-infestation-580.ts')>();
 return {...real,advanceDeepDrillInfestation580:(w:Parameters<typeof real.advanceDeepDrillInfestation580>[0])=>{consultations.worlds.push({tick:w.tick,usable:real.usableDeepDrills580(w).length});return real.advanceDeepDrillInfestation580(w);}};
});

const F=Math.fround;
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
/** The campaign's raid stream is set to the first state whose next draw makes
 * the consultation's first MTB succeed. No other draw is forced. */
function forceFirstSuccess(w:World,chance=F(deepDrillInfestationFactor580(w))):void {
 const mtb=F(20/chance);
 for(let s=1;;s++){const probe={rng:s};if(hiveMtbOccurs256(mtb,60000,1000,{value:()=>raidRandom(probe)})){registeredCampaign(w).rng=s;return;}}
}
const drill=(w:World,x:number,z:number,lastUsedAt?:number):Structure=>{
 const s:Structure={id:w.nextId++,kind:'deep-drill',x,z,orientation:0,footprint:'standard',material:'steel',power:{on:false,parentId:null},deepDrill:{progress:0,yieldPct:0,rng:1,...lastUsedAt!==undefined?{lastUsedAt}:{}}};
 w.structures.push(s);return s;
};

/** Prepared event-only map (as tests/infestation-461.test.ts): a geographic
 * landscape, an Insect faction and the generation runtime the tunnel needs.
 * It is not a saved campaign and makes no world validation claim. */
function landscape(difficulty:'adventure-story'|'community-builder'|'strive-to-survive'='strive-to-survive'):InfestationWorld461 {
 const w=emptyGeographicLandscape256(58001,32,32) as InfestationWorld461;
 w.tiles=Array.from({length:32*32},()=>({terrain:'soil-natural'}));w.nextId=100;w.phaseCore297=0;w.tick=1000;
 w.site={revision:3,tileId:0,mapSeed:58001,biome:'temperate-forest',hilliness:'flat',river:'none',stones:['granite'],coastAngle:null,mutatorCode:0};
 w.planet={revision:3} as World['planet'];
 w.worldFactions={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:8,nextSettlementId:1,relations:[],settlements:[],leaders:[],factions:[{id:7,def:'Insect',hidden:true,name:'Insectes préparés',randomKey:7,colorFromSpectrum:0,leaderOwnerId:null}]};
 w.gameProfile={revision:1,storyteller:'cassandra-partial',difficulty,saveMode:'reloadable'};
 w.worldMaps={generationRuntime:initialMapGenerationRuntime256(),nextLordId:0} as World['worldMaps'];
 w.structures=[];w.events=[];
 return w;
}

describe('deep drill infestation: usable drills and storyteller admission',()=>{
 it('lists only player drills worked at the previous tick, refused through the 420 000th tick and near a recent one',()=>{
  const w=landscape(),now=effectiveCore297(w),a=drill(w,10,10,w.tick-1);
  expect(usableDeepDrills580(w,now)).toEqual([a]);
  a.deepDrill!.lastUsedAt=w.tick-2;expect(usableDeepDrills580(w,now)).toEqual([]);
  a.deepDrill!.lastUsedAt=w.tick;expect(usableDeepDrills580(w,now)).toEqual([a]);
  a.factionId=null;expect(usableDeepDrills580(w,now)).toEqual([]);delete a.factionId;
  // CompCreatesInfestations: refused while now <= last + 420 000.
  a.deepDrill!.lastInfestationCore580=now-420000;expect(usableDeepDrills580(w,now)).toEqual([]);
  a.deepDrill!.lastInfestationCore580=now-420010;expect(usableDeepDrills580(w,now)).toEqual([a]);
  // InHorDistOf(10): a drill 10 cells away that created recently blocks; 11 does not.
  const near=drill(w,20,10);near.deepDrill!.lastInfestationCore580=now-100;
  expect(usableDeepDrills580(w,now)).toEqual([]);
  near.x=21;expect(usableDeepDrills580(w,now)).toEqual([a]);
  near.x=16;near.z=18;expect(usableDeepDrills580(w,now)).toEqual([]); // 6²+8²=100
 });
 it('never fires without a difficulty factor or with the Tutor, and Core factors divide the 20-day MTB',()=>{
  expect(deepDrillInfestationFactor580({gameProfile:{revision:1,storyteller:'cassandra-partial',difficulty:'adventure-story',saveMode:'reloadable'}} as World)).toBe(.75);
  expect(deepDrillInfestationFactor580({gameProfile:{revision:1,storyteller:'phoebe-partial',difficulty:'community-builder',saveMode:'reloadable'}} as World)).toBe(.25);
  expect(deepDrillInfestationFactor580({gameProfile:{revision:1,storyteller:'cassandra-partial',difficulty:'strive-to-survive',saveMode:'reloadable'}} as World)).toBe(1);
  expect(deepDrillInfestationFactor580({} as World)).toBe(0);
  for(const profile of [undefined,{revision:1,storyteller:'tutor',difficulty:'community-builder',saveMode:'reloadable'}] as const){
   const w=landscape();drill(w,10,10,w.tick-1);forceFirstSuccess(w,1);
   if(profile)w.gameProfile=profile as World['gameProfile'];else delete w.gameProfile;
   const before=JSON.stringify(w);expect(advanceDeepDrillInfestation580(w)).toBe(false);expect(JSON.stringify(w)).toBe(before);
  }
  // Off the 1 000-Core cadence, or with no drill worked, nothing is drawn.
  const off=landscape();drill(off,10,10,off.tick-1);off.tick=1001;off.structures[0]!.deepDrill!.lastUsedAt=1000;
  const rng=off.rng;expect(advanceDeepDrillInfestation580(off)).toBe(false);expect(off.rng).toBe(rng);
  const idle=landscape();drill(idle,10,10,idle.tick-5);const idleRng=idle.rng;expect(advanceDeepDrillInfestation580(idle)).toBe(false);expect(idle.rng).toBe(idleRng);
 });
 it('draws one MTB per listed drill and fires nothing without an Insect faction',()=>{
  const w=landscape();drill(w,10,10,w.tick-1);drill(w,25,25,w.tick-1);
  w.worldFactions!.factions=[];forceFirstSuccess(w,1);
  const s=registeredCampaign(w).rng,probe={rng:s};raidRandom(probe);raidRandom(probe);
  expect(advanceDeepDrillInfestation580(w)).toBe(false);
  // Two MTB draws, no category draw (CanFireNow is false).
  expect(registeredCampaign(w).rng).toBe(probe.rng);expect(w.infestation461).toBeUndefined();
 });
});

describe('deep drill infestation: tunnel cell',()=>{
 const offsets=caveRadialPattern256(2);
 it('fails without letter or date when the 13 radial cells are walled, and skips a cell behind a wall',()=>{
  const w=landscape(),d=drill(w,15,15,w.tick-1);
  for(let i=1;i<offsets.count;i++){const [dx,dz]=offsets.offsets[i]!;w.structures.push({id:w.nextId++,kind:'wall',x:15+dx,z:15+dz,orientation:0,footprint:'standard',material:'wood'} as Structure);}
  forceFirstSuccess(w,1);
  expect(advanceDeepDrillInfestation580(w)).toBe(false);
  expect(w.infestation461).toBeUndefined();expect(d.deepDrill!.lastInfestationCore580).toBeUndefined();expect(campaignAuthority(w).letters352?.archive.length??0).toBe(0);
  // Ring one and the diagonals are deep water (seen over, not walkable); the
  // first distance-2 cell is seen only through the ring cell between them.
  const open=landscape(),o=drill(open,15,15,open.tick-1),first=offsets.offsets[9]!,second=offsets.offsets[10]!;
  expect(first[2]).toBe(2);expect(second[2]).toBe(2);
  for(let i=1;i<9;i++){const [dx,dz]=offsets.offsets[i]!;open.tiles[(15+dz)*32+15+dx]={terrain:'water-deep'} as World['tiles'][number];}
  const control=structuredClone(open);
  const between={x:15+first[0]/2,z:15+first[1]/2};
  open.structures.push({id:open.nextId++,kind:'wall',x:between.x,z:between.z,orientation:0,footprint:'standard',material:'wood'} as Structure);
  forceFirstSuccess(open,1);expect(advanceDeepDrillInfestation580(open)).toBe(true);
  expect(open.infestation461!.tunnels.map(t=>[t.x-15,t.z-15])).toEqual([[second[0],second[1]]]);expect(o.deepDrill!.lastInfestationCore580).toBe(effectiveCore297(open));
  forceFirstSuccess(control,1);expect(advanceDeepDrillInfestation580(control)).toBe(true);
  expect(control.infestation461!.tunnels.map(t=>[t.x-15,t.z-15])).toEqual([[first[0],first[1]]]);
 });
});

describe('deep drill infestation: assault spares the drill',()=>{
 const insect=():WildAnimal=>({id:1,species:'megascarab',sex:'female',ageTicks:600000,x:5,z:5,food:1,rest:1,state:'idle',path:[],nextDecision:0,hive:{factionId:7,lordId:9,spawnerId:null}});
 const scene=(flag:boolean)=>{
  const a=insect();
  const w={tick:10,rng:123,width:11,height:11,schemaVersion:SCHEMA_VERSION,phaseCore297:0,pawns:[],structures:[
   {id:20,kind:'deep-drill',x:6,z:5,orientation:0,footprint:'standard',material:'steel'},
   {id:21,kind:'battery',x:4,z:5,orientation:0,footprint:'standard'}],
   worldFactions:{factions:[{id:7,def:'Insect'}],playerFactionId:1},
   wildlife:{rng:456,animals:[a],hiveLords:[{id:9,factionId:7,aggressive:true,phase:'assault',lastHarmCore:0,memberIds:[1],assignedHives:[],...flag?{drillSpawned580:true}:{}}]}} as unknown as World;
  return {w,a};
 };
 const nav=()=>({wanderSearch:()=>({canReach:()=>false}),humanPursuitRoute:()=>null,route:()=>[]}) as never;
 it('trashes another player building and never the drill, and stays assaulting without harm',()=>{
  const flagged=scene(true);
  expect(processHivePriority256(flagged.w,flagged.a,nav,()=>new Uint8Array(121),()=>true)).toBe(true);
  expect(flagged.a.hiveJob).toEqual({kind:'attack',targetId:21,structure:true});
  // LordJob_AssaultColony never settles back to defending (2 000 Core idle).
  expect(flagged.w.wildlife!.hiveLords![0]!.phase).toBe('assault');
  const ordinary=scene(false);
  expect(processHivePriority256(ordinary.w,ordinary.a,nav,()=>new Uint8Array(121),()=>true)).toBe(true);
  expect(ordinary.a.hiveJob).toEqual({kind:'attack',targetId:20,structure:true});
 });
});

describe('deep drill infestation on a generated geographic colony',()=>{
 let initial='';
 beforeAll(()=>{
  const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
  const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Foreuse'}));
  const geography=captureGeneratedGeography256(draft),scenario='crashlanded';
  const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
  const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
  w.gameProfile={revision:1,storyteller:'cassandra-partial',difficulty:'strive-to-survive',saveMode:'reloadable'};
  stepWorld(w,99);
  // A prepared steel drill (no deposit claim) on open ground near the colonists.
  const cell=openCell(w);drill(w,cell.x,cell.z);
  initial=serializeWorld(w);
 },240000);
 function openCell(w:World){
  const pattern=caveRadialPattern256(2),taken=new Set(w.structures.map(s=>s.z*w.width+s.x));
  for(let r=4;r<60;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   const x=w.pawns[0]!.x+dx,z=w.pawns[0]!.z+dz;
   if(pattern.offsets.slice(0,pattern.count).every(([ox,oz])=>{const i=(z+oz)*w.width+x+ox,t=w.tiles[i];return x+ox>=0&&z+oz>=0&&x+ox<w.width&&z+oz<w.height&&!!t&&(t.terrain==='soil-natural'||t.terrain==='soil'||t.terrain==='grass')&&!t.floor&&!taken.has(i)&&!w.resources.some(p=>p.x===x+ox&&p.z===z+oz)&&!w.piles.some(p=>p.owner.type==='ground'&&p.owner.x===x+ox&&p.owner.z===z+oz);}))return {x,z};
  }
  throw Error('No open drill cell');
 }
 it('fires on the 1 000-Core consultation: tunnel, date, letter, tale, recent incident; the engine calls it',()=>{
  let w=deserializeWorld(initial),d=w.structures.find(s=>s.kind==='deep-drill')!;
  expect(w.tick%100).toBe(99);expect(validateWorld(w)).toEqual([]);
  // Engine wiring: a drill worked at this step is consulted at the next one,
  // the step whose tick is a multiple of 100 (1 000 Core ticks), and only then.
  d.deepDrill!.lastUsedAt=w.tick;consultations.worlds.length=0;
  stepWorld(w);expect(w.tick%100).toBe(0);
  expect(consultations.worlds).toEqual([{tick:w.tick,usable:1}]);
  stepWorld(w,99);expect(consultations.worlds.length).toBe(1);
  // Back to the consultation tick, the drill worked at the previous step.
  w=deserializeWorld(initial);d=w.structures.find(s=>s.kind==='deep-drill')!;stepWorld(w);
  // The consultation itself, its first MTB forced.
  d.deepDrill!.lastUsedAt=w.tick-1;forceFirstSuccess(w);
  const now=effectiveCore297(w),tales=campaignAuthority(w).history407?.tales.length??0;
  expect(advanceDeepDrillInfestation580(w)).toBe(true);
  const tunnel=w.infestation461!.tunnels.at(-1)!;
  expect(Math.max(Math.abs(tunnel.x-d.x),Math.abs(tunnel.z-d.z))).toBeLessThanOrEqual(2);
  expect((tunnel.x-d.x)**2+(tunnel.z-d.z)**2).toBeLessThanOrEqual(4);
  expect(tunnel).toMatchObject({spawnHive:false,spawnedByInfestationThingComp:true,madeAtCore:now});
  expect(tunnel.insectsPoints).toBeGreaterThanOrEqual(200);expect(tunnel.insectsPoints).toBeLessThanOrEqual(1000);expect(F(tunnel.insectsPoints)).toBe(tunnel.insectsPoints);
  expect(tunnel.spawnAtCore-now).toBeGreaterThanOrEqual(1560);expect(tunnel.spawnAtCore-now).toBeLessThanOrEqual(1800);
  expect(w.infestation461!.lastIncidentCore).toBeUndefined();
  expect(d.deepDrill!.lastInfestationCore580).toBe(now);
  expect(w.miscIncidents!.recent341![0]).toBe('deep-drill-infestation');
  const letter=campaignAuthority(w).letters352!.archive.at(-1)!;
  expect(letter).toMatchObject({cls:'threat-big',title:'Trop profond : infestation',targets:[{kind:'cell',x:tunnel.x,z:tunnel.z}]});
  expect('text'in letter?letter.text:'').toContain('foreuses');
  const tale=campaignAuthority(w).history407!.tales.at(-1)!;expect(campaignAuthority(w).history407!.tales.length).toBe(tales+1);
  expect(tale.def).toBe('Infestation');expect(w.pawns.map(p=>`Pawn_${p.id}`)).toContain(tale.actors[0]!.reference);
  // The drill and its neighbours wait 7 days: the next consultation draws nothing.
  expect(usableDeepDrills580(w,now)).toEqual([]);
  // Sauvegarde et relecture identiques.
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  const checkpoint=structuredClone(new SnapshotEncoder().encode(w,0,1,true));expect(new SnapshotDecoder().adopt(checkpoint).status).toBe('applied');
  // Emergence: insects under an assault Lord marked as the drill's.
  stepWorld(w,200);
  expect(w.infestation461?.tunnels.length??0).toBe(0);
  const lord=w.wildlife!.hiveLords!.find(l=>l.drillSpawned580)!;
  expect(lord).toMatchObject({phase:'assault',aggressive:true,drillSpawned580:true,assignedHives:[]});
  expect(lord.memberIds.length).toBeGreaterThan(0);
  expect(w.structures.some(s=>s.kind==='insect-hive')).toBe(false);
  expect(validateWorld(w)).toEqual([]);
  const after=serializeWorld(w);expect(serializeWorld(deserializeWorld(after))).toBe(after);
 },240000);
 it('is absent before 580: no infestation, the new fields refused and stripped',()=>{
  const w=deserializeWorld(initial),d=w.structures.find(s=>s.kind==='deep-drill')!;
  stepWorld(w);d.deepDrill!.lastUsedAt=w.tick-1;forceFirstSuccess(w);
  expect(advanceDeepDrillInfestation580(w)).toBe(true);
  stepWorld(w,200);
  expect(w.wildlife!.hiveLords!.some(l=>l.drillSpawned580)).toBe(true);
  const raw=serializeWorld(w),old=JSON.parse(asOldSchema(raw,579)) as InfestationWorld461;
  expect(old.schemaVersion).toBe(579);
  const oldDrill=old.structures.find(s=>s.kind==='deep-drill')!;
  expect(oldDrill.deepDrill!.lastInfestationCore580).toBeUndefined();
  expect(old.wildlife!.hiveLords!.some(l=>'drillSpawned580'in l)).toBe(false);
  expect(old.miscIncidents?.recent341??[]).not.toContain('deep-drill-infestation');
  // The stripped file loads as a 579 save (number-only migration to 580).
  const reloaded=deserializeWorld(JSON.stringify(old));
  expect(reloaded.structures.find(s=>s.kind==='deep-drill')!.deepDrill!.lastInfestationCore580).toBeUndefined();
  expect(validateWorld(reloaded)).toEqual([]);
  // The 580 fields are refused under 579.
  expect(validDeepDrillingTransport(w,579)).toBe(false);expect(validDeepDrillingTransport(w,580)).toBe(true);
  expect(validHiveLordHeader256(w.wildlife,579,w.nextId,w.tick,w.phaseCore297)).toBe(false);
  expect(validHiveLordHeader256(w.wildlife,580,w.nextId,w.tick,w.phaseCore297)).toBe(true);
  expect(validRecentIncidents341(['deep-drill-infestation'],579,HOME_RECENT_INCIDENTS_341)).toBe(false);
  expect(validRecentIncidents341(['deep-drill-infestation'],580,HOME_RECENT_INCIDENTS_341)).toBe(true);
  // A 579 world never consults the drills.
  const oldTick=old.tick;old.tick=Math.ceil((oldTick+1)/100)*100;old.phaseCore297=0;oldDrill.deepDrill!.lastUsedAt=old.tick-1;delete oldDrill.deepDrill!.lastInfestationCore580;forceFirstSuccess(old);
  const before=JSON.stringify(old);expect(advanceDeepDrillInfestation580(old)).toBe(false);expect(JSON.stringify(old)).toBe(before);
 },240000);
});

describe('deep drill infestation: transport and drill tunnel shape',()=>{
 it('keeps the date in a packed drill, bounded by the package clock',()=>{
  const ctx={tick:500,width:20,height:20,nextId:50};
  const building={id:10,kind:'deep-drill',x:1,z:1,orientation:0,footprint:'standard',material:'steel',deepDrill:{progress:1,yieldPct:0,rng:3,lastUsedAt:400,lastInfestationCore580:5009}} as Structure;
  const packs=[{building} as PackedFurniture];
  expect(validDeepDrillingTransport(ctx,580,packs,500)).toBe(true);
  expect(validDeepDrillingTransport(ctx,579,packs,500)).toBe(false);
  building.deepDrill!.lastInfestationCore580=5010;expect(validDeepDrillingTransport(ctx,580,packs,500)).toBe(false);
  building.deepDrill!.lastInfestationCore580=-1;expect(validDeepDrillingTransport(ctx,580,packs,500)).toBe(false);
 });
 it('refuses a drill tunnel and a drill Lord before 580',()=>{
  const w=landscape(),tunnel={id:99,x:3,z:3,madeAtCore:10000,lastCore:10000,spawnAtCore:11600,spawnHive:false,insectsPoints:F(300),spawnedByInfestationThingComp:true,filthSpawnMtb:F(.3),filthSpawnRadius:3};
  expect(validInfestation461({infestation461:{revision:1,tunnels:[tunnel]}},580,w)).toBe(true);
  expect(validInfestation461({infestation461:{revision:1,tunnels:[tunnel]}},579,{...w,schemaVersion:579 as World['schemaVersion']})).toBe(false);
  const lord={id:3,factionId:7,aggressive:true,phase:'assault',lastHarmCore:0,memberIds:[],assignedHives:[],drillSpawned580:true};
  expect(validHiveLordHeader256({hiveLords:[lord]},580,50,10)).toBe(true);
  expect(validHiveLordHeader256({hiveLords:[lord]},579,50,10)).toBe(false);
  expect(validHiveLordHeader256({hiveLords:[{...lord,drillSpawned580:false}]},580,50,10)).toBe(false);
  expect(validHiveLordHeader256({hiveLords:[{...lord,phase:'defend-expand'}]},580,50,10)).toBe(false);
 });
});

describe('deep drill infestation: import',()=>{
 const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
 it('takes the drill’s last infestation date on the local Core clock and the drill tunnel',()=>{
  const save=readRwsSave(fixture),w=createWorld(17,20,20);w.pawns=[];w.structures=[];w.piles=[];w.packed=[];
  // The importer's local Core clock equals ticksGame.
  w.tick=Math.floor(save.ticksGame/10);w.phaseCore297=save.ticksGame%10;
  const ctx=new ImportContext(save,save.maps[0]!,w,new ImportNotes(),false),core=effectiveCore297(w);
  expect(core).toBe(save.ticksGame);
  const make=(extra:string)=>buildStructure(ctx,readThing(parseXml(`<thing Class="Building"><def>DeepDrill</def><id>DeepDrill12</id><pos>(10, 0, 10)</pos>${extra}</thing>`)),'deep-drill',{x:10,z:10,orientation:0})!;
  const recent=make(`<portionProgress>12</portionProgress><portionYieldPct>0.5</portionYieldPct><lastCreatedInfestationTick>${save.ticksGame-1000}</lastCreatedInfestationTick>`);
  expect(recent.deepDrill!.lastInfestationCore580).toBe(core-1000);
  expect(make(`<portionProgress>12</portionProgress><lastCreatedInfestationTick>${save.ticksGame-420001}</lastCreatedInfestationTick>`).deepDrill!.lastInfestationCore580).toBeUndefined();
  expect(make('<portionProgress>12</portionProgress>').deepDrill!.lastInfestationCore580).toBeUndefined();
  expect(make(`<lastCreatedInfestationTick>${save.ticksGame-10}</lastCreatedInfestationTick>`).deepDrill).toMatchObject({progress:0,yieldPct:0,lastInfestationCore580:core-10});
  expect(validDeepDrillingTransport({...w,structures:[recent]},580)).toBe(true);
  const messages=(ctx.notes as unknown as {messages:{text:string}[]}).messages.map(m=>m.text);
  expect(messages.some(t=>t.includes('date reprise'))).toBe(true);expect(messages.some(t=>t.includes('jamais'))).toBe(true);
 });
 it('imports a tunnel created by a drill from 580 and refuses it before',()=>{
  const save=readRwsSave(fixture),w=landscape(),source=readThing(parseXml('<thing Class="TunnelHiveSpawner"><def>TunnelHiveSpawner</def><id>TunnelHiveSpawner733</id><pos>(20,0,20)</pos><secondarySpawnTick>11777</secondarySpawnTick><spawnHive>False</spawnHive><insectsPoints>420</insectsPoints><spawnedByInfestationThingComp>True</spawnedByInfestationThingComp></thing>'));
  const ctx=new ImportContext(save,{...save.maps[0]!,width:w.width,height:w.height},w,new ImportNotes(),false);
  expect(importRwsInfestationTunnel461(ctx,source)).toBe(true);
  expect(w.infestation461!.tunnels).toEqual([expect.objectContaining({spawnHive:false,insectsPoints:420,spawnedByInfestationThingComp:true,spawnAtCore:11777})]);
  const old=landscape();old.schemaVersion=579 as World['schemaVersion'];const before=JSON.stringify(old);
  expect(importRwsInfestationTunnel461(new ImportContext(save,{...save.maps[0]!,width:old.width,height:old.height},old,new ImportNotes(),false),source)).toBe(true);
  expect(JSON.stringify(old)).toBe(before);
 });
});

it('radial cells are seen through clearShotSegment without their end cells',()=>{
 const grid={width:5,height:5,coverAt:()=>undefined,blocksSight:(x:number,z:number)=>x===2&&z===2};
 expect(clearShotSegment(grid,{x:2,z:2},{x:4,z:2})).toBe(true);
 expect(clearShotSegment(grid,{x:0,z:2},{x:2,z:2})).toBe(true);
 expect(clearShotSegment(grid,{x:0,z:2},{x:4,z:2})).toBe(false);
});
