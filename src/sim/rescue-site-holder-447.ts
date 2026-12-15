import type {Pawn,World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import type {AncientRect256} from './local-ancient-placement-256.ts';
import type {WorldPawnOwner256} from './world-pawn-state-256.ts';
import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {prepareSuspendedHumanResume271} from './suspended-human-clock-271.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {heldRescueFoodRotted619,heldRescueRotAge619} from './rescue-held-rot-619.ts';
import {HELD_FOOD_LEVEL_619,prisonerJoinerGear580,resumeHeldRescueFood580} from './prisoner-joiner-held-580.ts';
import {preparePassedToWorld256} from './world-pawn-transition-256.ts';
import {suspendWorldPawnGoods259} from './world-pawn-held-259.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {geographicPlanetClimateDefinition256,geographicLongitudeOffsetCore256} from './site-climate.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {VerseRand} from './verse-rand.ts';
import {prisonDay} from './prisoner-state.ts';
import {medicalStatus,partMissing} from './injury-state.ts';
import {medicalModel} from './body-model.ts';
import {isWithinPart} from './injury-rules.ts';
import {removeInfectionsWithin} from './infection-state.ts';
import {removeChemicalDamageWithin397} from './drug-complications-397.ts';
import {failedRescueRelative625} from './rescue-relatives-625.ts';

/** Prepare transfer of the single existing human, never another birth. This
 * commits only after the private map and the caravan have both been admitted. */
export function prepareRescueSiteTransfer447(root:CampaignState,site:ItemStash263,map:World,storage:AncientRect256):{current():boolean;commit():void}|undefined {
 const rescue=site.rescue447,held=rescue?.held;if(!rescue||!held||root.schemaVersion<447||site.mapId!==null||site.closed||map.pawns.some(p=>p.id===held.pawn.id)||held.items.some(p=>map.piles.some(local=>local.id===p.id))||map.pawns.length>=map.width*map.height||map.piles.length+held.items.length>32768)return;
 const physical=captureActualLocalDistricts256(map),cells=[];
 for(let z=storage.minZ+1;z<storage.maxZ;z++)for(let x=storage.minX+1;x<storage.maxX;x++)if(physical.standable(z*map.width+x)&&!physical.edifice(z*map.width+x)&&!map.pawns.some(p=>p.x===x&&p.z===z))cells.push({x,z});
 const cell=cells[0];if(!cell)return;
 const tick=root.tick,stamp=JSON.stringify(rescue),resume=prepareSuspendedHumanResume271(held.pawn,site.heldAtCore/10,tick),pawns=map.pawns,piles=map.piles,pawnCount=pawns.length,pileCount=piles.length;
 let used=false;const current=()=>!used&&root.tick===tick&&site.rescue447===rescue&&rescue.held===held&&JSON.stringify(rescue)===stamp&&resume.current()&&map.pawns===pawns&&pawns.length===pawnCount&&map.piles===piles&&piles.length===pileCount&&Object.isExtensible(pawns)&&Object.isExtensible(piles)&&Object.getOwnPropertyDescriptor(pawns,'length')?.writable===true&&Object.getOwnPropertyDescriptor(piles,'length')?.writable===true&&Object.getOwnPropertyDescriptor(rescue,'held')?.configurable===true;
 if(!current())return;
 return {current,commit(){if(!current())throw Error('Actual rescue Site human changed before transfer');used=true;if(!resume.commit())throw Error('Actual rescue human suspension changed');held.pawn.hunger=HELD_FOOD_LEVEL_619;held.pawn.x=cell.x;held.pawn.z=cell.z;if(held.pawn.prisoner){held.pawn.prisoner.chatDay=prisonDay(map);held.pawn.prisoner.chatCount=0;}pawns.push(held.pawn);if(prisonerJoinerGear580(root.schemaVersion)){const heldTick=Math.floor(site.heldAtCore/10);
  // Schema 619: the Site ticked the person's inventory at its tile's temperature; what rotted away is gone.
  resumeHeldRescueFood580(held.items,heldTick,tick,pile=>heldRescueRotAge619(root as World,site.tile,pile,heldTick,tick));
  held.items=held.items.filter(pile=>!heldRescueFoodRotted619(pile,tick));}
 appendPileEntries(piles,...held.items);delete rescue.held;rescue.spawnedAtCore=tick*10;}};
}
/** DownedRefugee.PostDestroy removes temporary wounds and restores missing
 * moving-limb cores with an intact parent before releasing the person. */
function recoverUnvisitedRefugee447(pawn:Pawn):void {
 const record=pawn.health;
 if(!record||record.death||pawn.state==='dead')return;
 const model=medicalModel(record);
 record.injuries=record.injuries.filter(injury=>injury.scar?.pain!==undefined);
 for(const part of ['left-leg','right-leg'] as const){
  const parent=model.byId[part].parent;
  if(!record.missing.some(missing=>missing.part===part)||parent&&partMissing(record,parent))continue;
  record.missing=record.missing.filter(missing=>!isWithinPart(missing.part,part,model));
  record.injuries=record.injuries.filter(injury=>!isWithinPart(injury.part,part,model));
  removeInfectionsWithin(record,part);
  removeChemicalDamageWithin397(record,part);
 }
 pawn.state=medicalStatus(record)==='downed'?'downed':'idle';
}

/** SitePart.PostDestroy passes its actual unspawned pawn to WorldPawns. */
export function expireRescueSite447(root:CampaignState,site:ItemStash263):boolean {
 const rescue=site.rescue447,held=rescue?.held,state=root.worldPawns,factions=root.worldFactions;
 if(!rescue||!held)return true;
 const core=root.tick*10,maps=root.worldMaps,planet=root.planet;
 if(!state||!factions||!maps||planet?.revision!==3||state.atCore!==core)return false;
 const draft=structuredClone(held.pawn),resume=prepareSuspendedHumanResume271(draft,site.heldAtCore/10,root.tick);if(!resume.commit())return false;
 if(rescue.kind==='downed-refugee')recoverUnvisitedRefugee447(draft);
 const random=VerseRand.fromState(root.worldSites263?.quest?.natural446??{seed:root.rng,iterations:0});
 // The authoritative campaign's absolute clock still exists in caravan-only
 // play. No map of origin or replacement home is manufactured for this pass.
 const longitude=geographicPlanetClimateDefinition256(planet,planet.homeTile).longitude;
 const enteredAtAbsCore=(maps.calendarOrigin+root.tick)*10-geographicLongitudeOffsetCore256(longitude)+effectiveCore297(root)-core;
 const row:WorldPawnOwner256={kind:'human',actor:draft,factionId:draft.worldAffiliation259?.factionId??null,originMapId:null,originUnrecorded391:true,context:held.context,clockCore:core,enteredAtAbsCore,mode:'active',items:held.items.map(item=>({...item})),packed:[]};
 suspendWorldPawnGoods259(row,core,root.schemaVersion);
 const conditions=factions.factions.map(f=>({factionId:f.id,defeated:f.lifecycle259?.defeated??false,temporary:f.lifecycle259?.temporary??false,techLevel:WORLD_FACTION_TECH_LEVEL_259[f.def]}));
 const pass=preparePassedToWorld256(state,row,factions,{float:(a,b)=>random.rangeFloat(a,b)},{version:root.schemaVersion,situation:'Free',conditions});if(!pass.ok)return false;
 pass.commit();const original=held.pawn;for(const key of Object.keys(original))delete (original as unknown as Record<string,unknown>)[key];Object.assign(original,pass.row.actor);pass.row.actor=original;
 for(const [index,item] of held.items.entries()){const rot=row.items[index]!.rot;if(rot!==item.rot&&rot)item.rot=rot;}
 pass.row.items=held.items;
 delete rescue.held;rescue.passedAtCore=core;
 // Schema 625 (PostDestroy of the downed refugee part): Notify_FailedRescueQuest, for the relative of the refugee.
 if(rescue.kind==='downed-refugee')failedRescueRelative625(root as unknown as World,site,original);
 if(root.worldSites263?.quest?.natural446)root.worldSites263.quest.natural446={...root.worldSites263.quest.natural446,...random.state};
 return true;
}
