import {isColonist} from './affiliation.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {actors352,journalLetter352} from './letter-producers-352.ts';
import {medicalBleed} from './injury-state.ts';
import {CARAVAN_FAMILY_BY_DEF_332,CARAVAN_TRADER_KINDS_332,type CaravanTraderKind332} from './trader-caravans-332.ts';
import {WORLD_FACTION_DEFINITIONS_256,initialWorldGoodwill256,type WorldFactionRelationKind256} from './world-faction-catalog.ts';
import {worldGoodwillChange274,worldNaturalGoodwill274} from './world-diplomacy-274.ts';
import {registeredMapId} from './world-map-context.ts';
import {actualConsoleHome298} from './console-service-298.ts';
import {arriveTraderCaravan332,groupOf,visitorGroupDanger} from './visitors.ts';
import type {WorldFactionInstance256,WorldFactionRegistry256,WorldFactionRelation256} from './world-faction-state.ts';
import type {Pawn,World} from './types.ts';

export * from './diplomacy-state-645.ts';
import {isDiplomacy645,NATURAL_GOODWILL_RANGE_645,NATURAL_GOODWILL_INTERVAL_CORE_645,NATURAL_GOODWILL_STEP_645,EXIT_HEALTHY_GAIN_645,EXIT_LEADER_GAIN_645,EXIT_TEND_CAP_645,FRIENDLY_EXIT_MIN_GAIN_645,TRADER_REQUEST_RETRY_CORE_645,QUEUED_INCIDENT_RETRY_PERIOD_645} from './diplomacy-state-645.ts';

const relationWith=(r:WorldFactionRegistry256,id:number):WorldFactionRelation256|undefined=>{
 const a=Math.min(id,r.playerFactionId),b=Math.max(id,r.playerFactionId);
 return r.relations.find(x=>x.aId===a&&x.bId===b);
};
export const playerRelation645=relationWith;
/** Faction.HasGoodwill (not hidden, not temporary). */
const hasGoodwill=(f:WorldFactionInstance256)=>!f.hidden&&!f.lifecycle259?.temporary;
/** Faction.CanChangeGoodwillFor between the player and a faction. */
export function canChangeGoodwill645(r:WorldFactionRegistry256,faction:WorldFactionInstance256,change:number):boolean {
 const player=r.factions.find(f=>f.id===r.playerFactionId);
 if(!player||player===faction||!hasGoodwill(player)||!hasGoodwill(faction)||player.lifecycle259?.defeated||faction.lifecycle259?.defeated)return false;
 if(initialWorldGoodwill256(player.def,faction.def)===-100)return false;
 if(change>0&&r.settlements.some(s=>s.factionId===faction.id&&s.attack263&&s.attack263.mapId!==null))return false;
 return true;
}
/** Faction.CalculateAdjustedGoodwillChange, as the dialogs show it. */
export function adjustedGoodwillChange645(r:WorldFactionRegistry256,factionId:number,change:number):number|undefined {
 const faction=r.factions.find(f=>f.id===factionId),rel=relationWith(r,factionId),natural=faction&&worldNaturalGoodwill274(faction);
 if(!faction||!rel||natural===undefined)return;
 return worldGoodwillChange274(rel.goodwill,rel.kind,natural,change)?.adjustedGain;
}

const KIND_LETTER={
 hostile:(n:string)=>({cls:'negative' as const,title:`${n} devient hostile`}),
 ally:(n:string)=>({cls:'positive' as const,title:`${n} devient votre alliée`}),
 neutralFromHostile:(n:string)=>({cls:'positive' as const,title:`Paix avec ${n}`}),
 neutralFromAlly:(n:string)=>({cls:'neutral' as const,title:`Fin de l’alliance avec ${n}`}),
};
const KIND_LABEL:Record<WorldFactionRelationKind256,string>={hostile:'hostile',neutral:'neutre',ally:'alliée'};
function event(w:World,message:string):void {
 w.events.push({tick:w.tick,type:'command',message});
 if(w.events.length>80)w.events.splice(0,w.events.length-80);
}
export interface GoodwillOptions645 {message?:boolean;hostilityLetter?:boolean;actors?:readonly number[]}
export interface GoodwillOutcome645 {before:number;after:number;kindBefore:WorldFactionRelationKind256;kindAfter:WorldFactionRelationKind256}
/** Faction.TryAffectGoodwillWith from the player's side: CanChangeGoodwillFor,
 * a zero change does nothing, natural-goodwill bonus, clamp to ±100, kind
 * thresholds (hostile at -75, ally at 75, back to neutral at 0). A kind
 * change sends its letter (and no message); otherwise the message names the
 * reason. Visitors of a faction that turns hostile turn on the colony. */
export function tryAffectGoodwill645(w:World,factionId:number,change:number,reason:string,o:GoodwillOptions645={}):GoodwillOutcome645|undefined {
 const r=w.worldFactions,faction=r?.factions.find(f=>f.id===factionId);
 if(!r||!faction||!Number.isSafeInteger(change)||!canChangeGoodwill645(r,faction,change)||change===0)return;
 const rel=relationWith(r,factionId),natural=worldNaturalGoodwill274(faction);
 if(!rel||natural===undefined)return;
 const result=worldGoodwillChange274(rel.goodwill,rel.kind,natural,change);
 if(!result||result.goodwillAfter===rel.goodwill)return;
 const before=rel.goodwill,kindBefore=rel.kind;
 rel.goodwill=result.goodwillAfter;rel.kind=result.kindAfter;
 const outcome={before,after:rel.goodwill,kindBefore,kindAfter:rel.kind};
 if(kindBefore!==rel.kind){
  if(o.hostilityLetter!==false){
   const letter=rel.kind==='hostile'?KIND_LETTER.hostile(faction.name):rel.kind==='ally'?KIND_LETTER.ally(faction.name):kindBefore==='hostile'?KIND_LETTER.neutralFromHostile(faction.name):KIND_LETTER.neutralFromAlly(faction.name);
   event(w,`${faction.name} est désormais ${KIND_LABEL[rel.kind]} (${reason}) : relations ${before} → ${rel.goodwill}.`);
   journalLetter352(w,letter.cls,letter.title,actors352(o.actors??[]));
  }else if(o.message!==false)event(w,`Relations avec ${faction.name} : ${before} → ${rel.goodwill} (${reason}).`);
  if(rel.kind==='hostile')turnVisitorsHostile645(w,factionId);
  return outcome;
 }
 if(o.message!==false)event(w,`Relations avec ${faction.name} : ${before} → ${rel.goodwill} (${reason}).`);
 return outcome;
}
/** Faction.Notify_RelationKindChanged: the faction's guests on the map join
 * the hostile side (the existing visitor response, as for an arrest). */
function turnVisitorsHostile645(w:World,factionId:number):void {
 for(const p of w.pawns.slice())if(p.visitor&&!p.prisoner&&p.worldAffiliation259?.factionId===factionId&&!groupOf(w,p)?.hostile)visitorGroupDanger(w,p,'hostile');
}

/** PawnUtility.IsFactionLeader. */
export const isFactionLeader645=(r:WorldFactionRegistry256,p:Pawn):boolean=>r.factions.some(f=>f.leaderOwnerId===p.id);
/** Faction.GetGoodwillGainForExit. */
export function goodwillGainForExit645(w:World,p:Pawn,freed:boolean):number {
 const r=w.worldFactions,factionId=p.worldAffiliation259?.factionId;
 const tended=p.visitor?.tended645??0,hostile=r&&factionId!=null?relationWith(r,factionId)?.kind==='hostile':false;
 const friendlyTended=!freed&&!hostile&&tended>0;
 let gain=0;
 if((!p.health||medicalBleed(p.health)<.001)&&(freed||friendlyTended)&&!p.mental?.crisis){
  gain+=EXIT_HEALTHY_GAIN_645;
  if(r&&isFactionLeader645(r,p))gain+=EXIT_LEADER_GAIN_645;
 }
 return gain+Math.min(tended,EXIT_TEND_CAP_645);
}
/** Faction.Notify_MemberExitedMap, called when a person of a foreign faction
 * really leaves the map: a released prisoner (freed) or a non-hostile guest
 * (visitor, trader, medical guest). The tend counter is reset on exit. */
export function notifyMemberExitedMap645(w:World,p:Pawn,freed:boolean):void {
 if(!isDiplomacy645(w.schemaVersion))return;
 const r=w.worldFactions,factionId=p.worldAffiliation259?.factionId;
 if(r&&factionId!=null&&factionId!==r.playerFactionId){
  const hostile=relationWith(r,factionId)?.kind==='hostile';
  if(freed||!hostile){
   const gain=goodwillGainForExit645(w,p,freed);
   if(freed||gain>=FRIENDLY_EXIT_MIN_GAIN_645)
    tryAffectGoodwill645(w,factionId,gain,freed?'membre libéré en bonne santé':'soins prodigués à un membre',{actors:[]});
  }
 }
 if(p.visitor)delete p.visitor.tended645;
}
/** TendUtility.DoTend: a tend by a colonist to a person of another faction
 * who is not a prisoner counts toward the exit gain (timesGuestTendedToByPlayer). */
export function countGuestTend645(w:World,doctor:Pawn,patient:Pawn):void {
 if(!isDiplomacy645(w.schemaVersion)||!patient.visitor||patient.prisoner||!isColonist(doctor)||doctor.prisoner)return;
 const r=w.worldFactions,factionId=patient.worldAffiliation259?.factionId;
 if(!r||factionId==null||factionId===r.playerFactionId)return;
 const count=(patient.visitor.tended645??0)+1;
 if(count<=2147483647)patient.visitor.tended645=count;
}

/** Requestable caravans of a faction (TraderKindDef.requestable: every
 * caravan except the slavers), in the order of the faction's list. */
export function requestableTraderKinds645(faction:WorldFactionInstance256):CaravanTraderKind332[] {
 const family=CARAVAN_FAMILY_BY_DEF_332[faction.def];if(!family)return [];
 return (Object.keys(CARAVAN_TRADER_KINDS_332) as CaravanTraderKind332[]).filter(k=>CARAVAN_TRADER_KINDS_332[k].family===family&&!CARAVAN_TRADER_KINDS_332[k].slaver);
}
const cleanup=(f:WorldFactionInstance256)=>{const d=f.diplomacy645;if(d&&d.naturalSinceCore===undefined&&d.lastTraderRequestCore===undefined&&!d.queuedTrader)delete f.diplomacy645;};

/** Once per local map tick, after the visitor calendar. The natural goodwill
 * check runs on the home settlement only and is idempotent at a given Core
 * tick; a queued caravan arrives on the map where it was requested. */
export function advanceDiplomacy645(w:World):void {
 const r=w.worldFactions;if(!r||!isDiplomacy645(w.schemaVersion))return;
 let homeMap:boolean|undefined;const home=()=>homeMap??=actualConsoleHome298(w)!==undefined;
 const now=effectiveCore297(w),mapId=registeredMapId(w);
 for(const f of r.factions){
  const q=f.diplomacy645?.queuedTrader;
  if(q&&q.mapId===mapId&&now>=q.fireCore){
   const first=now-10<q.fireCore,retry=!first&&Math.floor((now-q.fireCore%QUEUED_INCIDENT_RETRY_PERIOD_645)/QUEUED_INCIDENT_RETRY_PERIOD_645)!==Math.floor((now-10-q.fireCore%QUEUED_INCIDENT_RETRY_PERIOD_645)/QUEUED_INCIDENT_RETRY_PERIOD_645);
   const expired=q.fireCore+TRADER_REQUEST_RETRY_CORE_645<=now;
   if(!expired&&(first||retry)&&w.visitors?.profile==='cassandra-visitors-v1'&&arriveTraderCaravan332(w,false,{factionId:f.id,kind:q.traderKind}))delete f.diplomacy645!.queuedTrader;
   else if(expired)delete f.diplomacy645!.queuedTrader;
   cleanup(f);
  }
  if(f.id===r.playerFactionId||!hasGoodwill(f)||WORLD_FACTION_DEFINITIONS_256[f.def]?.permanentEnemy||!home())continue;
  const rel=relationWith(r,f.id),natural=worldNaturalGoodwill274(f);if(!rel||natural===undefined)continue;
  const min=natural-NATURAL_GOODWILL_RANGE_645,max=natural+NATURAL_GOODWILL_RANGE_645;
  if(rel.goodwill>=min&&rel.goodwill<=max){if(f.diplomacy645?.naturalSinceCore!==undefined){delete f.diplomacy645.naturalSinceCore;cleanup(f);}continue;}
  const d=f.diplomacy645??={};
  if(d.naturalSinceCore===undefined){d.naturalSinceCore=now;continue;}
  if(now-d.naturalSinceCore<NATURAL_GOODWILL_INTERVAL_CORE_645)continue;
  const change=rel.goodwill<min?Math.min(NATURAL_GOODWILL_STEP_645,min-rel.goodwill):-Math.min(NATURAL_GOODWILL_STEP_645,rel.goodwill-max);
  tryAffectGoodwill645(w,f.id,change,'tendance vers la bonne volonté naturelle',{hostilityLetter:!f.lifecycle259?.temporary});
  d.naturalSinceCore=now;
 }
}

