import type {WorldGenerationRandom} from './world-generation-random.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {captureInfestationCells461,chooseInfestationCell461} from './infestation-cells-461.ts';
import {INFESTATION_SCHEMA_461,type InfestationWorld461,type InfestationTunnel461} from './infestation-state-461.ts';
import {captureHiveClosewalk256} from './cave-hive-closewalk-256.ts';
import {createFunctionalHiveInsect256,enabledHiveChildCell256} from './temple-hive-production-256.ts';
import {spawnActualHive256} from './cave-hive-spawn-256.ts';
import {animalClinicalRandom256} from './animal-condition-medical-frontier-256.ts';
import {healthRandom} from './health.ts';
import {hiveMtbOccurs256} from './cave-hive-think-256.ts';
import {tryRandomClosewalkCellNear256,captureRandomClosewalk256} from './random-closewalk-256.ts';
import {hiveReproductionFactor256} from './cave-hive-profile-256.ts';
import {registeredCampaign} from './world-map-context.ts';
import {captureCampaignLordIds256} from './cave-hive-lord-ids-256.ts';
import {captureMapGenerationRuntime256,finishMapGenerationRuntime256} from './map-generation-runtime-256.ts';
import {addFilth} from './filth.ts';
import {damageResource,resourceMaxHp} from './thing-damage.ts';
import {CAVE_INSECT_DATA_256} from './cave-insect-data-256.ts';
import {randomClosewalkCellNear256} from './random-closewalk-256.ts';
import {MAX_WILDLIFE} from './wildlife-state.ts';
import {duckPhysicalOwnerCount256} from './duck-flyer-runtime-256.ts';

const F=Math.fround;
type Random=Pick<WorldGenerationRandom,'value'|'integer'|'float'>;
export const infestationHiveCount461=(points:number,draw:()=>number):number=>{
 if(!Number.isFinite(points)||points<0)throw RangeError('Invalid actual infestation points');
 const factor=F(F(.7)+F(F(.45-.7)*F(Math.min(1,points/5000)))),scaled=F(F(points*factor)/220),whole=Math.floor(scaled);
 return Math.max(1,whole+(draw()<F(scaled-whole)?1:0));
};
/** Ordinary Infestation: a Hive and no tunnel insects. Schema 580's deep drill
 * passes {spawnHive:false,insectsPoints,spawnedByInfestationThingComp:true}. */
export function createInfestationTunnel461(w:InfestationWorld461,cell:number,random:Random,cargo:{spawnHive:boolean;insectsPoints:number;spawnedByInfestationThingComp:boolean}={spawnHive:true,insectsPoints:0,spawnedByInfestationThingComp:false}):InfestationTunnel461 {
 const now=effectiveCore297(w);
 if(w.schemaVersion<INFESTATION_SCHEMA_461||!Number.isSafeInteger(w.nextId+1)||!Number.isSafeInteger(now+1800)||!Number.isSafeInteger(cell)||cell<0||cell>=w.width*w.height)throw Error('Invalid real infestation tunnel frontier');
 if(!Number.isFinite(cargo.insectsPoints)||cargo.insectsPoints<0||F(cargo.insectsPoints)!==cargo.insectsPoints||cargo.spawnedByInfestationThingComp&&Number(w.schemaVersion)<580)throw Error('Invalid real infestation tunnel cargo');
 return {id:w.nextId++,x:cell%w.width,z:Math.floor(cell/w.width),madeAtCore:now,lastCore:now,spawnAtCore:now+random.integer(1560,1801),spawnHive:cargo.spawnHive,insectsPoints:cargo.insectsPoints,spawnedByInfestationThingComp:cargo.spawnedByInfestationThingComp,filthSpawnMtb:F(.3),filthSpawnRadius:3};
}
/** Core child search operates around a real previous tunnel position. Only
 * the cell is read from this projection, whose components are never stepped. */
function nextTunnelCell(w:InfestationWorld461,cell:number,random:Random,pending:readonly InfestationTunnel461[]):number|null {
 const source={x:cell%w.width,z:Math.floor(cell/w.width)};
 return enabledHiveChildCell256(w,source,random,{allowUnreachable:true,forbidden:at=>pending.some(t=>Math.max(Math.abs(t.x-at%w.width),Math.abs(t.z-Math.floor(at/w.width)))<=1)});
}
export interface InfestationAdmission461 {fire():boolean}
/** Eligibility is evaluated only for an actual big-threat opportunity. Core
 * CanFireNow draws a candidate independently of its later execution draw. */
export function captureHomeInfestation461(w:InfestationWorld461,points:number,draw:()=>number):InfestationAdmission461|undefined {
 const now=effectiveCore297(w),state=w.infestation461;
 if(w.schemaVersion<INFESTATION_SCHEMA_461||points<400||!w.worldFactions?.factions.some(f=>f.def==='Insect')||w.structures.filter(s=>s.kind==='insect-hive').length>=30||state?.lastIncidentCore!==undefined&&now-state.lastIncidentCore<1200000||w.site?.revision!==3||w.planet?.revision!==3)return;
 const candidates=captureInfestationCells461(w);if(chooseInfestationCell461(w,draw,candidates)===undefined)return;
 let used=false;
 return {fire(){
  if(used||effectiveCore297(w)!==now)return false;used=true;
  const count=infestationHiveCount461(points,draw),root=chooseInfestationCell461(w,draw,candidates);if(root===undefined)return false;
  const random=animalClinicalRandom256(draw),tunnels:InfestationTunnel461[]=[];
  let cell=root;
  for(let i=0;i<count;i++){
   if(i){const near=nextTunnelCell(w,cell,random,tunnels);if(near===null)continue;cell=near;}
   if(w.infestation461?.tunnels.some(t=>t.x===cell%w.width&&t.z===Math.floor(cell/w.width))||tunnels.some(t=>t.x===cell%w.width&&t.z===Math.floor(cell/w.width)))continue;
   if((state?.tunnels.length??0)+tunnels.length>=30)break;
   tunnels.push(createInfestationTunnel461(w,cell,random));
  }
  if(!tunnels.length)return false;
  w.infestation461={revision:1,tunnels:[...state?.tunnels??[],...tunnels],lastIncidentCore:now};
  return true;
 }};
}
function spawnTunnelAssault461(w:InfestationWorld461,tunnel:InfestationTunnel461,random:Random,lordIds:{nextId:number}):boolean {
 if(tunnel.insectsPoints<=0)return false;
 const kinds=['megascarab','spelopede','megaspider'] as const,faction=w.worldFactions?.factions.find(f=>f.def==='Insect');
 if(!faction)throw Error('Missing actual Insect faction at tunnel assault');
 const minimum=Math.min(...kinds.map(k=>CAVE_INSECT_DATA_256[k].kind.combatPower));
 if(duckPhysicalOwnerCount256(w)+Math.floor(Math.max(tunnel.insectsPoints,minimum)/minimum)>MAX_WILDLIFE)throw Error('Tunnel assault cannot fit complete insect cohort');
 w.wildlife??={profile:'geographic-fauna-v3',rng:((w.seed^0x632be5ab)>>>0)||1,animals:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 const ids:number[]=[],close=captureRandomClosewalk256(w,captureHiveClosewalk256(w).reach),root=tunnel.z*w.width+tunnel.x;let points=F(Math.max(tunnel.insectsPoints,minimum));
 while(points>0){const available=kinds.filter(k=>CAVE_INSECT_DATA_256[k].kind.combatPower<=points);if(!available.length)break;const species=available[random.integer(0,available.length)]!,cell=randomClosewalkCellNear256(close,root,2,random);
  const animal=createFunctionalHiveInsect256({species,id:w.nextId++,cell:{x:cell%w.width,z:Math.floor(cell/w.width)},tick:w.tick,random});animal.hive={factionId:faction.id,lordId:lordIds.nextId,spawnerId:null};w.wildlife.animals.push(animal);ids.push(animal.id);points=F(points-CAVE_INSECT_DATA_256[species].kind.combatPower);
 }
 if(ids.length)(w.wildlife.hiveLords??=[]).push({id:lordIds.nextId++,factionId:faction.id,aggressive:true,phase:'assault',lastHarmCore:effectiveCore297(w),memberIds:ids,assignedHives:[],...Number(w.schemaVersion)>=580&&tunnel.spawnedByInfestationThingComp?{drillSpawned580:true as const}:{}});return ids.length>0;
}
export interface InfestationChange461 {tunnelsChanged:boolean;structuresChanged:boolean;actorsChanged:boolean;plantsChanged:boolean}
const NONE:InfestationChange461=Object.freeze({tunnelsChanged:false,structuresChanged:false,actorsChanged:false,plantsChanged:false});

/** Current committed Core frontier only. The absent lane has one property
 * check and no scan. Actual tunnels alone run GroundSpawner's per-Core MTB. */
export function advanceInfestation461(w:InfestationWorld461):InfestationChange461 {
 const state=w.infestation461;if(!state?.tunnels.length)return NONE;
 const now=effectiveCore297(w),changed:InfestationChange461={...NONE},random=animalClinicalRandom256(()=>healthRandom(w));
 for(const tunnel of [...state.tunnels]){
  if(tunnel.lastCore>now)throw Error('Infestation tunnel is ahead of its actual map');
  let closewalk:ReturnType<typeof captureRandomClosewalk256>|undefined;
  for(let core=tunnel.lastCore+1;core<=now;core++){
   if(hiveMtbOccurs256(tunnel.filthSpawnMtb,60,1,random)){
    closewalk??=captureRandomClosewalk256(w,captureHiveClosewalk256(w).reach);
    const root=tunnel.z*w.width+tunnel.x,near=tryRandomClosewalkCellNear256(closewalk,root,tunnel.filthSpawnRadius,random);
    if(near!==null)addFilth(w,{x:near%w.width,z:Math.floor(near/w.width)},random.integer(0,4)===3?'rock-rubble':'dirt');
    const plant=w.resources.find(p=>p.x===tunnel.x&&p.z===tunnel.z);
    if(plant&&damageResource(w,plant,resourceMaxHp(plant),'replacement'))changed.plantsChanged=true;
   }
   if(core>=tunnel.spawnAtCore){
    const campaign=registeredCampaign(w),maps=campaign.worldMaps,owner=maps?.generationRuntime;
    if(!maps||!owner)throw Error('Infestation emergence lacks its actual map runtime owner');
    const lordIds=captureCampaignLordIds256(campaign);
    if(tunnel.spawnHive){
     const frontier={...captureMapGenerationRuntime256(owner,w.width,w.height),adjacentUses:0,lordIds,runtimeWildlifeRng:w.wildlife?.rng??((w.seed^0x632be5ab)>>>0||1),enemyReproductionRateFactor:hiveReproductionFactor256(w),atCore:core};
     const animalCount=w.wildlife?.animals.length??0;
     const result=spawnActualHive256(w,tunnel.z*w.width+tunnel.x,random,frontier,{spawnInsectsImmediately:false,canSpawnHives:true,canSpawnInsects:true,dormant:false,aggressive:true,spawnJellyImmediately:true,runtime:true,infestation461:true});
     if(result.status!=='ready')throw Error('Infestation emergence refused: '+result.reason);
     maps.generationRuntime=finishMapGenerationRuntime256(owner,frontier);maps.nextLordId=frontier.lordIds.nextId;
     changed.structuresChanged=true;if((w.wildlife?.animals.length??0)!==animalCount)changed.actorsChanged=true;
    }
    if(spawnTunnelAssault461(w,tunnel,random,lordIds))changed.actorsChanged=true;maps.nextLordId=lordIds.nextId;
    state.tunnels=state.tunnels.filter(t=>t!==tunnel);changed.tunnelsChanged=true;break;
   }
   tunnel.lastCore=core;
  }
 }
 return changed;
}
