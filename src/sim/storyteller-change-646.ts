import {campaignAuthority} from './secondary-site-context.ts';
import {restartThreatAgenda646} from './cassandra-raids.ts';
import {restartSmallIncidents646} from './cassandra-small.ts';
import {WORLD_CHECK_INTERVAL,worldFirstCheck629} from './cassandra-world.ts';
import {STORYTELLER_IDS_646,STORYTELLER_NAMES_646,isDifficultySchema646,type StorytellerId646} from './difficulty-646.ts';
import {FLU_CHECK_INTERVAL,fluFirstCheck382} from './flu-incidents.ts';
import {isRandy629,tutorialMode347,type GameProfile} from './game-profile.ts';
import {adoptRandyMain629} from './randy-main-629.ts';
import type {CommandResult,World} from './types.ts';
import {flushRegisteredMap,registeredMaps} from './world-map-context.ts';

/** Page_SelectStorytellerInGame (Options, "Changer de narrateur"): the def is
 * replaced and Storyteller.Notify_DefChanged builds the new storyteller's
 * comps, which read the current date at once: nothing past is replayed, and
 * StoryState (last big threat, last fire of an incident) stays. Elsewhere's
 * calendars hold the same facts, so each is brought to the new storyteller's
 * windows here. The difficulty and every other setting are kept. */
export interface SetStorytellerCommand646 {type:'set-storyteller-646';storyteller:StorytellerId646}
export const isSetStorytellerCommand646=(c:unknown):c is SetStorytellerCommand646=>!!c&&typeof c==='object'&&(c as {type?:unknown}).type==='set-storyteller-646';
const refuse=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

/** StoryState.LastThreatBigTick as the raid calendar knows it: the start of a
 * raid still on the map, else the end of the last one; -1 without any. */
function lastBigThreat(w:World):number {
  const s=w.raids;if(!s)return -1;
  let last=s.last?.tick??-1;
  for(const group of [s.active,s.mechActive,...s.extraActive261??[],...s.extraMechActive261??[]])if(group)last=Math.max(last,group.startedAt);
  return last;
}
const nextInterval=(tick:number,first:number,interval:number):number=>Math.max(first,(Math.floor(tick/interval)+1)*interval);

/** Replaces the storyteller of the campaign and moves every map's calendars. */
export function changeStoryteller646(w:World,storyteller:StorytellerId646):void {
  const root=campaignAuthority(w),before=root.gameProfile!,next:GameProfile={...before,storyteller:`${storyteller}-partial`};
  root.gameProfile=next;if(w!==root&&w.gameProfile!==next)w.gameProfile=next;
  for(const map of registeredMaps(root)){
    const big=lastBigThreat(map),randy=map.randyMain629;
    restartThreatAgenda646(map,{gameProfile:before});
    restartSmallIncidents646(map,randy?.lastSmallTick);
    if(map.fluIncidents)map.fluIncidents.nextCheck=nextInterval(map.tick,fluFirstCheck382(map),FLU_CHECK_INTERVAL);
    if(isRandy629(map)){
      const born=adoptRandyMain629(map);
      if(born){born.lastThreatBigTick=big;born.lastSmallTick=map.smallIncidents?.lastIncidentTick??-1;}
    }else if(randy)delete map.randyMain629;
    flushRegisteredMap(map);
  }
  if(root.worldIncidents)root.worldIncidents.nextCheck=nextInterval(root.tick,worldFirstCheck629(root),WORLD_CHECK_INTERVAL);
}

export function applySetStoryteller646(w:World,c:SetStorytellerCommand646):CommandResult {
  if(!isDifficultySchema646(w.schemaVersion))return refuse('Le narrateur ne se change pas dans cette version de la partie.');
  if(Object.keys(c).length!==2||!STORYTELLER_IDS_646.includes(c.storyteller))return refuse('Narrateur invalide.');
  const profile=campaignAuthority(w).gameProfile;
  if(!profile)return refuse('Cette partie historique n’a pas de narrateur à changer.');
  // TutorSystem.AllowAction("ChooseStoryteller"): only the tutorial's own handover step.
  if(tutorialMode347(w))return refuse('Pendant le tutoriel, le choix du narrateur se fait à sa dernière étape.');
  if(profile.storyteller===`${c.storyteller}-partial`)return {ok:true};
  changeStoryteller646(w,c.storyteller);
  w.events.push({tick:w.tick,type:'command',message:`Narrateur : ${STORYTELLER_NAMES_646[c.storyteller]}.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);
  return {ok:true};
}
