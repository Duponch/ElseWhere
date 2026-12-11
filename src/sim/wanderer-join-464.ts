import {arrivalEntry} from './arrival-entry.ts';
import {ARRIVAL_NAMES} from './arrival-state.ts';
import {startingPawn} from './starting-pawns.ts';
import {assignOfferedBackground,offeredBornBackground} from './background-generation.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {enableAndInitializeWork} from './work-initialization.ts';
import {newApparelState} from './apparel-rules.ts';
import {bindBornHumanFaction259,commitJoinedPlayer259} from './world-affiliation-259.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {actualCampRemovalAbsCore256} from './world-pawn-map-removed-256.ts';
import {preparePassedToWorld256} from './world-pawn-transition-256.ts';
import {prepareWorldPawnRemoval256} from './world-pawn-life-256.ts';
import {suspendWorldPawnGoods259} from './world-pawn-held-259.ts';
import {worldPawnsPhysicalCore297} from './world-pawn-physical-clock-297.ts';
import {nativeWorldPawnOrderCurrent256,commitNativeWorldPawnOrder256} from './world-pawn-native-order-256.ts';
import {removeNativeWorldPawnOrder256} from './native-world-pawn-order-256.ts';
import {cancelWorldPawnGC256} from './world-pawn-gc-256.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {sendLetter352,resolveDecisionLetter352} from './letters-352.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {isPerishable,rotAge} from './food-preservation.ts';
import {civilianAdmissionFits} from './civilian-away.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {isColonist} from './affiliation.ts';
import {chooseOfferedRelationship,prepareRelationshipAdmission,relationshipOfferCandidates} from './relationship-generation.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {VerseRand} from './verse-rand.ts';
import {equipCivilian575} from './civilian-gear-575.ts';
import {combatApparelEnvironment490} from './combat-gear-570.ts';
import {SOLO_BIRTH_GEAR_SCHEMA_576} from './trader-kinds-575.ts';
import {visitorRandom} from './visitor-state.ts';
import {TICKS_PER_DAY,type CommandResult,type MaterialPile,type World} from './types.ts';
import type {WorldPawnOwner256} from './world-pawn-state-256.ts';

/** Core QuestNode_Root_WandererJoin_WalkIn / ChoiceLetter_AcceptJoiner.
 * One real person is born at the offer, PassedToWorld, then transferred once.
 * The existing human birth and entry constructors remain their declared
 * adaptations; deciding never regenerates the announced identity or gear. */
export const WANDERER_JOIN_TIMEOUT_464=60000/10;
export interface WandererQuestBirth464 {kind:'wanderer-join';atCore:number;mapId:number}
export interface WandererOffer464 {id:number;pawnId:number;openedAt:number;expiresAt:number}
export interface WandererJoins464 {serial:number;pending?:WandererOffer464}
export type WandererWorld464=World&{wandererJoins464?:WandererJoins464};
export type WandererOwner464=Extract<WorldPawnOwner256,{kind:'human'}>&{questBirth464?:WandererQuestBirth464};
const log=(w:World,message:string)=>{w.events.push({tick:w.tick,type:'command',message});if(w.events.length>80)w.events.splice(0,w.events.length-80);};
const original=(w:World,id:number)=>registeredCampaign(w).worldPawns?.owners.find((r):r is WandererOwner464=>r.kind==='human'&&r.actor.id===id);
const letterSkills464=[['shooting','Tir'],['melee','Mêlée'],['construction','Construction'],['mining','Minage'],['cooking','Cuisine'],['plants','Culture'],['animals','Animaux'],['crafting','Artisanat'],['artistic','Art'],['medicine','Médecine'],['social','Social'],['intellectual','Recherche']] as const;

export function canOfferWandererJoin464(w:WandererWorld464):boolean {
 const root=registeredCampaign(w),mapId=registeredMapId(w);
 return w.schemaVersion>=464&&!!w.gameProfile&&!!root.worldPawns&&!!root.worldFactions&&mapId!==undefined
  &&root.tick===w.tick&&root.worldPawns.atCore===w.tick*10&&!w.wandererJoins464?.pending
  &&(w.wandererJoins464?.serial??0)<Number.MAX_SAFE_INTEGER&&Number.isSafeInteger(w.nextId+2)
  &&Number.isSafeInteger(w.tick+WANDERER_JOIN_TIMEOUT_464)&&!!w.foodPolicies[0]&&civilianAdmissionFits(w,1,1)
  &&!!arrivalEntry(w,w.seed)&&nativeWorldPawnOrderCurrent256(root.worldPawns,root.worldPawns.nativeOrder);
}
/** Takes the incident/quest stream only at execution. No draw or geometry read
 * is repeated while the letter waits. Villager, adult, force-new, recruitable,
 * relations allowed and no violence requirement are the Core request. */
export function offerWandererJoin464(w:WandererWorld464,random:VerseRand):boolean {
 if(!canOfferWandererJoin464(w))return false;
 const root=registeredCampaign(w),state=root.worldPawns!,factions=root.worldFactions!,mapId=registeredMapId(w)!;
 if(factions.factions.some(f=>!f.lifecycle259))return false;
 let absolute:number;try{absolute=actualCampRemovalAbsCore256(root,w);}catch{return false;}
 const seed=random.int>>>0,id=w.nextId,profile=random.range(0,3) as 0|1|2,name=random.randomElement(ARRIVAL_NAMES)!;
 const background=offeredBornBackground(w,seed,id,{kind:'Villager',faction:'random'});
 const pawn=startingPawn(id,name,0,0,profile,55,seed,w.tick,w.schemaVersion);
 assignOfferedBackground(pawn,background,seed,w.tick,w.schemaVersion);giveBornTraits361(w,pawn);
 if(!bindBornHumanFaction259(w,pawn,null))return false;
 pawn.hunger=75;pawn.rest=80;pawn.foodPolicyId=w.foodPolicies[0]!.id;
 // Schema 576: the Villager's Core gear (implants, apparel, food, weapon) on
 // a private stream of the offer, instead of a single shirt.
 const gear=w.schemaVersion>=SOLO_BIRTH_GEAR_SCHEMA_576?equipCivilian575(w as World,pawn,'villager',id+1,(r=>()=>visitorRandom(r))({rng:(seed^0x5eed5760)>>>0||1}),combatApparelEnvironment490(w as World)):undefined;
 if(gear&&!civilianAdmissionFits(w,1,gear.piles.length))return false;
 const items:MaterialPile[]=gear?gear.piles:[{id:id+1,kind:'apparel',item:'cloth-shirt',quantity:1,owner:{type:'apparel',pawnId:id},apparel:newApparelState('cloth-shirt',undefined,w.schemaVersion)}];
 // Commit the actual announced relation now, while this is a fresh identity;
 // the same graph survives acceptance, refusal and timeout.
 const relationRandom={rng:random.int>>>0||1},relationship=chooseOfferedRelationship(relationshipOfferCandidates(w,background.age),relationRandom);
 const relationships=prepareRelationshipAdmission(w,pawn,relationship);if(relationships===null)return false;
 const context={seed:w.seed,width:w.width,height:w.height,...w.climate?{climate:w.climate}:{},...w.site?{site:w.site}:{},...w.scenario?{scenario:w.scenario}:{}};
 const physical=worldPawnsPhysicalCore297(state,w.schemaVersion);
 const row:WandererOwner464={kind:'human',actor:pawn,factionId:null,originMapId:null,context,clockCore:w.tick*10,enteredAtAbsCore:absolute,mode:'active',keepForever:true,items,packed:[],questBirth464:{kind:'wanderer-join',atCore:w.tick*10,mapId},...physical!==w.tick*10?{physicalClockCore297:physical}:{}};
 suspendWorldPawnGoods259(row,w.tick*10,w.schemaVersion,physical);
 const nativeBefore=state.nativeOrder,staged={...state,owners:state.owners.slice()};
 const conditions=factions.factions.map(f=>({factionId:f.id,...f.lifecycle259!,techLevel:WORLD_FACTION_TECH_LEVEL_259[f.def]}));
 const pass=preparePassedToWorld256(staged,row,factions,{float:(min,max)=>random.rangeFloat(min,max)},{version:w.schemaVersion,situation:'Free',conditions});
 if(!pass.ok)return false;pass.commit();
 const calendar=w.wandererJoins464??{serial:0},offer={id:calendar.serial+1,pawnId:id,openedAt:w.tick,expiresAt:w.tick+WANDERER_JOIN_TIMEOUT_464};
 cancelWorldPawnGC256(state);state.owners.push(pass.row);commitNativeWorldPawnOrder256(state,nativeBefore,staged.nativeOrder);
 w.nextId=gear?gear.nextId:w.nextId+2;if(relationships!==undefined)w.relationships=relationships;
 calendar.serial=offer.id;calendar.pending=offer;w.wandererJoins464=calendar;
 log(w,`${name} demande à rejoindre la colonie. Vous disposez d’une journée pour répondre.`);
 let best:{label:string;level:number}|undefined;
 for(const [key,label] of letterSkills464){const skill=pawn.skills[key];if(skill&&(!best||skill.level>best.level))best={label,level:skill.level};}
 const relationText=relationship?` Un lien familial existe avec ${w.pawns.find(p=>p.id===relationship.otherId)?.name??'une personne de la colonie'}.`:'';
 sendLetter352(w,{cls:'positive',title:`Demande d’accueil : ${name}`,text:`${name} demande à rejoindre la colonie. Consultez sa biographie avant de décider.${relationText}${best?` Meilleure compétence : ${best.label}, niveau ${best.level}.`:''}`,offer:{kind:'arrival',id:offer.id,expiresAt:offer.expiresAt}});
 return true;
}

/** Deadline only. The real WorldPawn civil lane owns health, age and needs. */
export function advanceWandererJoin464(w:WandererWorld464):void {
 const offer=w.wandererJoins464?.pending;if(!offer||w.tick<offer.expiresAt)return;
 const row=original(w,offer.pawnId);if(row)delete row.keepForever;
 delete w.wandererJoins464!.pending;resolveDecisionLetter352(w,'arrival',offer.id,'expired');
 log(w,'La demande d’accueil a expiré. Le voyageur poursuit sa route.');
}
/** Existing answer-arrival command / ChoiceLetter button, same offer ID. */
export function answerWandererJoin464(w:WandererWorld464,offerId:number,accept:boolean):CommandResult {
 const refuse=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 const offer=w.wandererJoins464?.pending;
 if(!offer||offer.id!==offerId||typeof accept!=='boolean'||w.tick>=offer.expiresAt)return refuse('Cette demande n’est plus disponible.');
 const root=registeredCampaign(w),state=root.worldPawns,row=original(w,offer.pawnId);
 if(!state||!row||row.actor.state==='dead'||row.actor.health?.death||!row.keepForever)return refuse('La personne annoncée n’est plus disponible.');
 if(!accept){
  for(const {pawn:p} of campaignLivingObservers(w))if(isColonist(p)&&p.state!=='dead'&&!p.traits?.includes('psychopath'))p.deniedJoining=[...new Set([...(p.deniedJoining??[]).filter(t=>t>w.tick),w.tick+6*TICKS_PER_DAY])].slice(-5);
  delete row.keepForever;delete w.wandererJoins464!.pending;resolveDecisionLetter352(w,'arrival',offer.id,'rejected');
  log(w,`La demande de ${row.actor.name} a été refusée.`);return {ok:true};
 }
 if(!civilianAdmissionFits(w,1,0)||state.atCore!==w.tick*10||root.tick!==w.tick)return refuse('La carte ne peut pas accueillir cette personne maintenant.');
 const entry=arrivalEntry(w,row.actor.id);if(!entry)return refuse('Aucune entrée accessible. La demande reste ouverte.');
 const nativeBefore=state.nativeOrder;if(!nativeWorldPawnOrderCurrent256(state,nativeBefore))return refuse('Le registre des voyageurs n’est pas disponible.');
 // The optional263 authority is specifically animal redress (its Food/Rest
 // reset), not a generic removal token. Humans follow the same unchanged
 // original/removal path as prepareSettlementInhabitants263.
 const removal=prepareWorldPawnRemoval256(row,state.atCore);
 if(!removal.ok||removal.draft.kind!=='human')return refuse('La personne annoncée ne peut pas encore rejoindre la carte.');
 const draft=removal.draft.actor;draft.x=entry.x;draft.z=entry.z;draft.path=[];draft.moveCooldown=0;draft.planCooldown=0;delete draft.motion;
 draft.state=draft.state==='downed'?'downed':'idle';draft.faction='colony';commitJoinedPlayer259(w,draft);enableAndInitializeWork(draft);
 draft.foodPolicyId=w.foodPolicies[0]!.id;
 const nativeAfter=nativeBefore?removeNativeWorldPawnOrder256(nativeBefore,row.actor.id):undefined;
 cancelWorldPawnGC256(state);
 // Preserve actor and possession identities. This is physical ownership
 // transfer, never a regeneration or a copy into two live owners.
 const p=row.actor;for(const key of Object.keys(p))delete(p as unknown as Record<string,unknown>)[key];Object.assign(p,draft);
 for(const item of row.items)if(isPerishable(item.item)&&item.rot)item.rot={progress:rotAge(item,w.tick),atTick:w.tick};
 state.owners=state.owners.filter(r=>r!==row);commitNativeWorldPawnOrder256(state,nativeBefore,nativeAfter);
 w.pawns.push(p);appendPileEntries(w.piles,...row.items);w.packed.push(...row.packed);
 delete w.wandererJoins464!.pending;resolveDecisionLetter352(w,'arrival',offer.id,'accepted');notePopulationGain320(w);
 log(w,`${p.name} rejoint la colonie avec ses biens.`);
 // The root sets the faction before PawnsArrive(joinPlayer=false), so Core
 // sends the generic PositiveEvent arrival letter, not RefugeeJoins.
 sendLetter352(w,{cls:'positive',title:'Arrivée',text:`${p.name} arrive à la colonie.`,targets:[{kind:'actor',id:p.id}]});return {ok:true};
}
