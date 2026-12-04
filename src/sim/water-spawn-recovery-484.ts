import {blockedCells} from './pathfinding.ts';
import {captureStructureNavigation} from './structure-navigation.ts';
import {isPassageDoor} from './door-rules.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelMechanoidRanged} from './mechanoid-ranged-state.ts';
import {mechanicalOrder256} from './temple-mech-duty-256.ts';
import {mechRaidGroup261} from './mechanical-raid-groups-261.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {cleanMapRemovedMechanical259} from './world-pawn-mechanical-259.ts';
import {actualCampRemovalAbsCore256} from './world-pawn-map-removed-256.ts';
import {preparePassedToWorld256} from './world-pawn-transition-256.ts';
import {worldPawnsPhysicalCore297} from './world-pawn-physical-clock-297.ts';
import {nativeWorldPawnOrderCurrent256,commitNativeWorldPawnOrder256} from './world-pawn-native-order-256.ts';
import {cancelWorldPawnGC256} from './world-pawn-gc-256.ts';
import {prepareShipCasketDespawn277} from './ship-casket-notifications-277.ts';
import type {WorldPawnOwner256,WorldPawnsState256} from './world-pawn-state-256.ts';
import type {Cell,World} from './types.ts';
import type {Mechanoid} from './mechanoid-state.ts';

/** Local proof of an actual SpawnSetup, not a held request or a fabricated
 * path. No second position/clock: carrying the original keeps this provenance. */
export interface WaterSpawnRecovery484 {spawnedAtCore:number}
export function validWaterSpawnRecovery484(value:unknown,version:number,core:number):boolean {
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||version<484)return false;
 const keys=Reflect.ownKeys(value),d=Object.getOwnPropertyDescriptor(value,'spawnedAtCore');
 return keys.length===1&&keys[0]==='spawnedAtCore'&&d?.enumerable===true&&Object.hasOwn(d,'value')&&Number.isSafeInteger(d.value)&&d.value>=0&&d.value<=core;
}
/** PawnCanOccupy: no actor occupancy, furniture standability, reachability,
 * water requirement, allowed area, danger, fog or diagonal-corner test. */
export function waterRecoveryCellAllowed484(w:World,c:Cell,physical:Uint8Array):boolean {
 if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height||physical[c.z*w.width+c.x])return false;
 return !captureStructureNavigation(w).at(c).some(s=>isPassageDoor(s.kind)&&!s.door?.open);
}
export function markWaterSpawnRecovery484(w:World,m:Mechanoid,core:number,physical?:Uint8Array):void {
 if(w.schemaVersion>=484&&!waterRecoveryCellAllowed484(w,m,physical??blockedCells(w,true)))m.waterSpawnRecovery484={spawnedAtCore:core};
}
/** GenRadial builds x,z=-80..79, sorts with Mono's unstable introsort and
 * keeps exactly20,000 cells. This existing rewrite preserves its tie order.
 * Core north-positive z becomes Elsewhere south-positive z exactly once. */
export function waterRecoveryDestination484(w:World,origin:Cell,physical:Uint8Array):Cell|undefined {
 const offsets=caveRadialPattern256(1000).offsets;
 for(const [dx,dz] of offsets){const c={x:origin.x+dx,z:origin.z-dz};if(waterRecoveryCellAllowed484(w,c,physical))return c;}
}
function stopRecovered(m:Mechanoid):void {
 delete m.waterSpawnRecovery484;delete m.motion;m.moveCooldown=0;m.planCooldown=0;m.path=[];m.state='idle';
 cancelMelee(m);cancelMechanoidRanged(m);const duty=mechanicalOrder256(m);if(duty)duty.goal=null;
}
/** Prepare only the additional real WorldPawn transfer. A legacy map without
 * its geographic authority still performs local Destroy(Vanish) below. */
function prepareDestroyedWorldPawn(w:World,m:Mechanoid):(()=>void)|undefined {
 const root=registeredCampaign(w),state=root.worldPawns,factions=root.worldFactions,mapId=registeredMapId(w),core=effectiveCore297(w);
 const now=w.tick*10;
 // At a macro boundary the local controller can precede the global pass:
 // only the new terminal row is staged at now, never the existing owners.
 if(!state||!factions||mapId===undefined||(state.atCore!==now&&state.atCore!==now-10)||
  !(worldPawnsPhysicalCore297(state,w.schemaVersion)===core||state.atCore===now-10&&core===now&&state.physicalClockCore297===core)||
  !m.worldFaction259||!nativeWorldPawnOrderCurrent256(state,state.nativeOrder)||root.planet?.revision!==3||w.climate?.revision!==4||w.site?.revision!==3||!root.worldMaps)return;
 const enteredAtAbsCore=actualCampRemovalAbsCore256(root,w),draft=structuredClone(m),native=state.nativeOrder;
 stopRecovered(draft);cleanMapRemovedMechanical259(draft,w.tick);
 const context={seed:w.seed,width:w.width,height:w.height,...w.climate?{climate:w.climate}:{},...w.site?{site:w.site}:{},...w.scenario?{scenario:w.scenario}:{}};
 const row:WorldPawnOwner256={kind:'mechanical',actor:draft,factionId:m.worldFaction259.factionId,originMapId:mapId,context,
  clockCore:now,physicalClockCore297:core,enteredAtAbsCore,mode:'dead',destroyed:true,items:[],packed:[],mechanicalTimersAtCore259:core};
 const staged:WorldPawnsState256={...state,atCore:now,physicalClockCore297:core,owners:state.owners.slice()},pass=preparePassedToWorld256(staged,row,factions,
  {float(){throw Error('Destroyed mechanical original cannot draw a faction.');}},{version:w.schemaVersion,situation:'Free'});
 if(!pass.ok)throw Error(pass.reason);
 pass.commit();
 return ()=>{
 cancelWorldPawnGC256(state);
 for(const key of Object.keys(m))delete (m as unknown as Record<string,unknown>)[key];Object.assign(m,pass.row.actor);
 if(pass.row.kind!=='mechanical')throw Error('Destroyed mechanical transition changed kind.');
 pass.row.actor=m;state.owners.push(pass.row);commitNativeWorldPawnOrder256(state,native,staged.nativeOrder);
 };
}
/** True Destroy(Vanish), never medical death or a corpse. WorldPawn authority
 * retains the original when available. Legacy maps retain the lost/destroyed
 * scalar in their real raid instead of inventing an off-map payload owner. */
function vanishUnrecoverable(w:World,m:Mechanoid):void {
 const attachWorld=prepareDestroyedWorldPawn(w,m),group=mechRaidGroup261(w,m.raid?.group),despawn=prepareShipCasketDespawn277(w,{kind:'mechanical',mech:m});
 if(attachWorld)attachWorld();else{stopRecovered(m);cleanMapRemovedMechanical259(m,w.tick);}
 if(group){
  if(!group.lost.includes(m.id)){group.lost.push(m.id);group.lost.sort((a,b)=>a-b);}
  const vanished=group.vanished484??=[];if(!vanished.includes(m.id)){vanished.push(m.id);vanished.sort((a,b)=>a-b);}
 }
 if(!despawn.commit())throw Error('Destroyed mechanical combat notification changed within commit.');
 w.mechanoids=w.mechanoids!.filter(a=>a!==m);
 w.events.push({tick:w.tick,type:'command',message:`Le mécanoïde ${m.id} disparaît : aucune case praticable dans le parcours radial.`});if(w.events.length>80)w.events.shift();
}
/** Called ONLY when this actor requests a real path/edge. Returns true when
 * it moved or vanished, so the caller abandons its old-origin route. */
export function recoverWaterSpawnOnPath484(w:World,m:Mechanoid,physical:Uint8Array):boolean {
 if(w.schemaVersion<484||!m.waterSpawnRecovery484)return false;
 const destination=waterRecoveryDestination484(w,m,physical);
 if(!destination){vanishUnrecoverable(w,m);return true;}
 delete m.waterSpawnRecovery484;
 if(destination.x===m.x&&destination.z===m.z)return false;
 stopRecovered(m);m.x=destination.x;m.z=destination.z;return true;
}
