import {isColonist} from './affiliation.ts';
import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {animalClinicalRandom256} from './animal-condition-medical-frontier-256.ts';
import {kidnapCarrierOf261} from './caravan-kidnap-261.ts';
import {hiveMtbOccurs256} from './cave-hive-think-256.ts';
import {CAVE_INSECT_DATA_256} from './cave-insect-data-256.ts';
import {clearShotSegment,type ShotGrid} from './combat-space.ts';
import {captureWorldShotGrid} from './combat-world.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {duckPhysicalOwnerCount256} from './duck-flyer-runtime-256.ts';
import {deepDrillInfestationFactor580,storytellerIncidents347} from './game-profile.ts';
import {appendIncidentTale580} from './history-407.ts';
import {createInfestationTunnel461} from './infestation-461.ts';
import type {InfestationWorld461} from './infestation-state-461.ts';
import {cell352,journalLetter352} from './letter-producers-352.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {raidRandom} from './raid-state.ts';
import {recordHomeIncident341} from './recent-incidents-341.ts';
import {carrierOf} from './rescue-state.ts';
import {captureStructureNavigation,structuresOfKind} from './structure-navigation.ts';
import {tempMapThreatPoints261} from './temp-map-incidents-261.ts';
import type {Pawn,Structure,World} from './types.ts';
import {threatsBlocked627} from './game-ender-state-627.ts';
import {MAX_WILDLIFE} from './wildlife-state.ts';
import {registeredCampaign} from './world-map-context.ts';

/** Schema 580: Core StorytellerComp_DeepDrillInfestation and
 * IncidentWorker_DeepDrillInfestation, rewritten for Elsewhere.
 *
 * Every 1 000 Core ticks (100 local ticks) the storyteller lists the player's
 * deep drills worked at the previous tick that have not created an
 * infestation for 7 days (nor a drill within 10 cells). Each listed drill gets
 * one MTB draw (20 days / deepDrillInfestationChanceFactor); a success fires
 * at once: a random usable drill, a tunnel among the 13 radial cells within 2
 * that it can see, without a Hive or hive tunnel (no Hive, insects worth 30 to
 * 60 % of the map's threat points, 200 to 1 000), a ThreatBig letter and the
 * Infestation tale on a free colonist. It is not a big threat for the
 * storyteller's cycles. Nothing runs per tick beyond the clock test and the
 * drill index read; the cell search runs only when an incident fires. */
export const DEEP_DRILL_INFESTATION_SCHEMA_580=580;
const F=Math.fround;
const BASE_MTB_DAYS=20,REFIRE_CORE=420000,NEIGHBOUR_SQUARED=100,MAX_TUNNELS=30;
const INSECTS=['megascarab','spelopede','megaspider'] as const;
const MIN_INSECT_POWER=Math.min(...INSECTS.map(k=>CAVE_INSECT_DATA_256[k].kind.combatPower));

const playerOwned=(w:World,s:Structure)=>s.factionId===undefined||s.factionId===w.worldFactions?.playerFactionId;
/** CompCreatesInfestations.CantFireBecauseCreatedInfestationRecently. */
const createdRecently=(s:Structure,now:number)=>{const last=s.deepDrill?.lastInfestationCore580;return last!==undefined&&now<=last+REFIRE_CORE;};
/** CompDeepDrill.UsedLastTick: Core's storyteller runs after the pawns' work
 * of its tick; Elsewhere's runs before this step's work, so the previous
 * step's work (lastUsedAt = tick-1) stands for it. */
const usedLastTick=(w:World,s:Structure)=>{const at=s.deepDrill?.lastUsedAt;return at!==undefined&&at>=w.tick-1;};

/** DeepDrillInfestationIncidentUtility.GetUsableDeepDrills, in the index's
 * structure order. A neighbour within 10 cells counts whatever its owner. */
export function usableDeepDrills580(w:World,now=effectiveCore297(w)):Structure[] {
 const drills=structuresOfKind(w,'deep-drill');
 if(!drills.some(s=>usedLastTick(w,s)))return [];
 return drills.filter(s=>playerOwned(w,s)&&usedLastTick(w,s)&&!createdRecently(s,now)
  &&!drills.some(o=>o!==s&&(o.x-s.x)**2+(o.z-s.z)**2<=NEIGHBOUR_SQUARED&&createdRecently(o,now)));
}

/** map.mapPawns.FreeColonistsSpawned().RandomElementWithFallback(): no draw
 * without a free colonist on the map (a carried person is not spawned). */
export function randomFreeColonistSpawned580(w:World,draw:()=>number):Pawn|undefined {
 const free=w.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!carrierOf(w,p.id)&&!kidnapCarrierOf261(w,p.id));
 return free.length?free[Math.floor(draw()*free.length)]:undefined;
}

/** CellFinder.FindNoWipeSpawnLocNear(drill, radius 2) with the worker's
 * validator. The tunnel is ethereal and standable: it wipes nothing, so the
 * first valid radial cell wins; none (the drill's own cell) is a failure. */
function tunnelCell(w:InfestationWorld461,drill:Structure):number|undefined {
 const pattern=caveRadialPattern256(2),geometry=captureStructureNavigation(w);
 let sight:ShotGrid|undefined,physical:ReturnType<typeof captureActualLocalDistricts256>|undefined;
 for(let i=0;i<pattern.count;i++){
  const [dx,dz]=pattern.offsets[i]!,x=drill.x+dx,z=drill.z+dz;
  if(x<0||z<0||x>=w.width||z>=w.height)continue;
  if(geometry.at({x,z}).some(s=>s.kind==='deep-drill'||s.kind==='insect-hive')||w.infestation461?.tunnels.some(t=>t.x===x&&t.z===z))continue;
  if(!sight){
   const grid=captureWorldShotGrid(w,{minX:drill.x-2,minZ:drill.z-2,maxX:drill.x+2,maxZ:drill.z+2});
   sight={width:w.width,height:w.height,coverAt:()=>undefined,blocksSight:(cx,cz)=>!!w.tiles[cz*w.width+cx]?.collapsedRock||grid.blocksSight(cx,cz)};
  }
  // GenSight.LineOfSight(skipFirstCell): neither end cell is tested.
  if(!clearShotSegment(sight,drill,{x,z}))continue;
  physical??=captureActualLocalDistricts256(w);
  if(!physical.normalWalkable(z*w.width+x))continue;
  return z*w.width+x;
 }
 return undefined;
}

/** IncidentWorker.CanFireNowSub for the category, evaluated at the first
 * success of a consultation and cached for its tick like Core's
 * lastCheckCanRunTick. Elsewhere's tunnel then needs a geographic map. */
function canFireNow(w:InfestationWorld461,now:number):boolean {
 return !threatsBlocked627(w as unknown as World,true)&&!!w.worldFactions?.factions.some(f=>f.def==='Insect')&&w.site?.revision===3&&w.planet?.revision===3
  &&!!registeredCampaign(w).worldMaps?.generationRuntime&&usableDeepDrills580(w,now).length>0;
}

/** TryExecuteWorker, then the tale and the recent-incident record of
 * Storyteller.TryFire. Draws: drill, points factor, tunnel delay, tale. */
function fire(w:InfestationWorld461,now:number,points:number,draw:()=>number):boolean {
 const random=animalClinicalRandom256(draw),drills=usableDeepDrills580(w,now);if(!drills.length)return false;
 const drill=drills[random.integer(0,drills.length)]!,cell=tunnelCell(w,drill);if(cell===undefined)return false;
 // Elsewhere's limits: 30 pending tunnels, and room for the largest cohort.
 if((w.infestation461?.tunnels.length??0)>=MAX_TUNNELS||duckPhysicalOwnerCount256(w)+Math.floor(1000/MIN_INSECT_POWER)>MAX_WILDLIFE)return false;
 const factor=random.float(.3,.6),insectsPoints=Math.min(1000,Math.max(200,F(F(points)*factor)));
 const tunnel=createInfestationTunnel461(w,cell,random,{spawnHive:false,insectsPoints:F(insectsPoints),spawnedByInfestationThingComp:true});
 const state=w.infestation461;
 w.infestation461={revision:1,tunnels:[...state?.tunnels??[],tunnel],...state?.lastIncidentCore!==undefined?{lastIncidentCore:state.lastIncidentCore}:{}};
 drill.deepDrill={...drill.deepDrill!,lastInfestationCore580:now};
 recordHomeIncident341(w,'deep-drill-infestation');
 w.events.push({tick:w.tick,type:'command',message:'Trop profond : les vibrations des foreuses ont réveillé des insectes souterrains. Ils remontent par un tunnel pour attaquer la base.'});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
 journalLetter352(w,'threat-big','Trop profond : infestation',[cell352(tunnel)]);
 appendIncidentTale580(w,'Infestation',randomFreeColonistSpawned580(w,draw));
 return true;
}

/** Called by the engine at each step, before the colonists' work. The
 * component targets Map_PlayerHome, Map_TempIncident, Map_Misc and
 * Map_RaidBeacon: every map, quest sites included, unlike the home-only
 * incidents (no homeIncidentsBlocked261 gate). */
export function advanceDeepDrillInfestation580(w:InfestationWorld461):boolean {
 if(Number(w.schemaVersion)<DEEP_DRILL_INFESTATION_SCHEMA_580||w.tick===0||w.tick%100||!storytellerIncidents347(w))return false;
 const now=effectiveCore297(w),initial=usableDeepDrills580(w,now);if(!initial.length)return false;
 const chance=F(deepDrillInfestationFactor580(w));if(!(chance>0))return false;
 const mtb=F(BASE_MTB_DAYS/chance),root=registeredCampaign(w),draw=()=>raidRandom(root),random=animalClinicalRandom256(draw);
 let usable:boolean|undefined,fired=false;
 for(let i=0;i<initial.length;i++){
  if(!hiveMtbOccurs256(mtb,60000,1000,random))continue;
  // StorytellerUtility.DefaultParmsNow: the map's threat points, no draw.
  const points=tempMapThreatPoints261(w);if(points===undefined)continue;
  usable??=canFireNow(w,now);if(!usable)continue;
  // UsableIncidentsInCategory(...).TryRandomElement: one incident, one draw.
  draw();
  if(fire(w,now,points,draw))fired=true;
 }
 return fired;
}
