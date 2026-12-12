import {expect,it} from 'vitest';
import {stepWorld} from '../src/sim/engine.ts';
import {deserializeCampaign,serializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {validateRoofing} from '../src/sim/roof-save.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {captureStartingPlacePhysics256} from '../src/sim/starting-place-physics-256.ts';
import {emptyGeographicLandscape256} from '../src/sim/generation.ts';
import {createWildPlantResource256} from '../src/sim/wild-plant-acquisition-v256.ts';
import {CORE_STARTING_ARRIVAL_PROFILE_256,type CoreStartingArrivalPending256} from '../src/sim/starting-pod-state-256.ts';
import {FLORA_DEFINITIONS,PLANT_SPECIES} from '../src/sim/biome-flora.ts';
import {spawnActualHive256} from '../src/sim/cave-hive-spawn-256.ts';
import {planActualHiveRuntime256} from '../src/sim/cave-hive-runtime-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import type {Resource,StructureKind,World} from '../src/sim/types.ts';

const drain=<Y,T>(it:Generator<Y,T,void>):T=>{let s=it.next();while(!s.done)s=it.next();return s.value;};

const PLANET='Camp2274 preview 256 🌲';
/** A real new game on one fixed site, nothing retried nor repaired. */
const start=(tile:number):World=>{
 const draft=drain(generateGeographicWorldDraft256({seed:PLANET,settings:{...defaultWorldGenerationSettings(),rainfall:4,temperature:2},tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'Grottes'}));
 const geography=captureGeneratedGeography256(draft);
 return drain(createGeographicNewGame256({draft,geography,tile,size:200,scenario:'crashlanded',startQuests:true,
  startingParty:startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017))},{shrines750:ACTUAL_SHRINES_750_256})) as World;
};
const openPods=(w:World):void=>{
 expect(validateWorld(w)).toEqual([]);
 for(let t=0;t<400;t++)stepWorld(w);
 expect(w.pawns.filter(p=>p.state!=='dead')).toHaveLength(3);expect(validateWorld(w)).toEqual([]);
 const raw=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(raw))).toBe(raw);
};

/** Temperate mountain with caves (mutator 3): refused until 12 December 2026 by
 * « Roof intersects a tree. », then its pods could not open. */
it('starts a colony on a cave site whose timbershrooms grow below the mountain roof',()=>{
 const w=start(99873),roofs=new Set([...w.roofing!.natural!.thin,...w.roofing!.natural!.thick]);
 const below=()=>w.resources.filter(r=>r.species==='timbershroom'&&r.kind==='tree'&&roofs.has(r.z*w.width+r.x)).length;
 expect(below()).toBeGreaterThan(0);openPods(w);expect(below()).toBeGreaterThan(0);
},300000);

/** The starting pet drawn here is a red fox: refused until 12 December 2026 by
 * « Invalid actual initial pet ». */
it('starts a colony with a red fox as its pet',()=>{
 const w=start(93865),pets=(w.startingArrival as CoreStartingArrivalPending256).pods.flatMap(p=>p.animals);
 expect(pets.map(a=>a.species)).toEqual(['red-fox']);openPods(w);
 expect(w.wildlife!.animals.find(a=>a.id===pets[0]!.id)).toMatchObject({species:'red-fox',domestic:{tameness:5}});
},300000);

it('accepts a tree below a roof since the timbershroom (408), and still refuses it in an older save',()=>{
 const w=deconstructionCamp(1,32),tree=createWildPlantResource256(w,w.nextId++,11,10,'timbershroom',.5,true)!;
 w.resources.push(tree);w.roofing={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[],thick:[tree.z*w.width+tree.x]}};
 expect(validateRoofing(w,w.schemaVersion)).not.toContain('Roof intersects a tree.');
 expect(validateRoofing(w,408)).not.toContain('Roof intersects a tree.');
 expect(validateRoofing(w,407)).toContain('Roof intersects a tree.');
});

const empty=()=>{const w=emptyGeographicLandscape256(50388,32,32);w.tiles=Array.from({length:1024},()=>({terrain:'soil-natural' as const}));w.resources=[];w.structures=[];w.nextId=100;
 w.site={revision:3,tileId:0,mapSeed:50388,biome:'temperate-forest',hilliness:'flat',river:'none',stones:['granite','slate'],coastAngle:null,mutatorCode:0};w.planet={revision:3} as World['planet'];return w;};
const arrival:CoreStartingArrivalPending256={profile:CORE_STARTING_ARRIVAL_PROFILE_256,phase:'landed',start:0,landAt:0,openAt:110,personalTick:0,atCore:0,pods:[],openedCells:[]};
const item={id:900,category:'item' as const,quantity:1,stackLimit:75,downed:false,saveCompressible:false},person={...item,category:'pawn' as const};

it('never drops a stack on a column, an urn or a stele, where a person may still stand',()=>{
 const w=empty();let x=2;
 const kinds:StructureKind[]=['column','urn','stele-large'];
 for(const kind of kinds){w.structures.push({id:w.nextId++,kind,x,z:9,orientation:0,footprint:'standard'});x+=5;}
 const read=captureStartingPlacePhysics256(w,arrival,{x:16,z:16},new Map(),[]);
 for(const s of w.structures)expect([s.kind,read(s,item).canSpawn]).toEqual([s.kind,false]);
 expect(read({x:2,z:9},person).canSpawn).toBe(true);
 expect(read({x:3,z:9},item).canSpawn).toBe(true);
});

it('reads every species and crop around a pod, all selectable but the grasses Core leaves out',()=>{
 const w=empty(),crops=['rice','potato','corn','cotton','healroot','haygrass','hops','devilstrand','tinctoria','psychoid','smokeleaf','strawberry','rose','daylily'] as const;
 const all:readonly Partial<Resource>[]=[...PLANT_SPECIES.map(species=>({kind:FLORA_DEFINITIONS[species].kind,species})),...crops.map(kind=>({kind}))];
 all.forEach((plant,i)=>w.resources.push({id:w.nextId++,x:1+i%30,z:2+Math.floor(i/30),amount:1,growth:.5,growthTick:0,...plant} as Resource));
 const read=captureStartingPlacePhysics256(w,arrival,{x:16,z:16},new Map(),[]);
 const selectable=(name:string)=>read(w.resources.find(r=>(r.species??r.kind)===name)!,item).selectablePlant;
 for(const name of ['timbershroom','cocoa','ambrosia','oak','chopped-stump','hops','devilstrand','rose'])expect([name,selectable(name)]).toEqual([name,true]);
 expect(selectable('grass')).toBe(false);
 expect(read({x:16,z:20},item).selectablePlant).toBe(false);
});

/** Glowstools everywhere around one hive: « Resource overlaps a structure »
 * refused the map, or the next save once the colony had started. */
it('clears the plant below a hive and its glow pods, at their birth and in play',()=>{
 const w=empty();w.gameProfile={revision:1,storyteller:'cassandra-partial',difficulty:'adventure-story',saveMode:'reloadable'};
 w.worldFactions={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:1,nextFactionId:8,nextSettlementId:1,relations:[],settlements:[],leaders:[],
  factions:[{id:7,def:'Insect',hidden:true,name:'Insectes préparés',randomKey:7,colorFromSpectrum:0,leaderOwnerId:null}]};
 for(let z=6;z<27;z++)for(let x=6;x<27;x++)w.resources.push({id:w.nextId++,x,z,kind:'wild-plant',species:'glowstool',amount:20,growth:1,growthTick:0} as Resource);
 const context={adjacentPermutation:[0,1,2,3,4,5,6,7],adjacentUses:0,runtimeWildlifeRng:w.rng,enemyReproductionRateFactor:.5,lordIds:{nextId:0}};
 const overlaps=()=>w.structures.filter(s=>w.resources.some(r=>r.x===s.x&&r.z===s.z)).map(s=>s.kind);
 const random=new WorldGenerationRandom(17);let pods=0;
 const made=spawnActualHive256(w,16*32+16,random,context,{spawnInsectsImmediately:false,canSpawnHives:true,canSpawnInsects:true,dormant:false,aggressive:true,spawnJellyImmediately:false});
 if(made.status!=='ready')throw Error(made.reason);
 pods=w.structures.filter(s=>s.kind==='glow-pod').length;expect(pods).toBeGreaterThan(0);
 expect(overlaps()).toEqual([]);expect(w.resources).toHaveLength(21*21-1-pods);
 // The periodic pod needs a clear neighbourhood: give the first cells back.
 for(const s of w.structures)if(s.kind==='glow-pod')w.resources.push({id:w.nextId++,x:s.x,z:s.z,kind:'wild-plant',species:'glowstool',amount:20,growth:1,growthTick:0} as Resource);
 w.structures=w.structures.filter(s=>s.kind!=='glow-pod');const plants=w.resources.length;expect(plants).toBe(21*21-1);
 Object.assign(made.hive.caveHive,{awakeAtCore:0,wasActivated:true,nextPawnSpawnCore:1000000,nextHiveSpawnCore:1000000,jellyLeftCore:1000000,podLeftCore:1,lastCore:0});w.tick=1;
 const plan=planActualHiveRuntime256(w,context);if(plan.status!=='ready')throw Error(plan.reason);
 expect(w.resources).toHaveLength(plants);expect(plan.commit()).toBe(true);
 expect(w.structures.filter(s=>s.kind==='glow-pod')).toHaveLength(1);expect(overlaps()).toEqual([]);expect(w.resources).toHaveLength(plants-1);
});
