import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {sendLetter352} from './letters-352.ts';
import {createBattlefieldPressureHumanRaid261} from './caravan-pressure-261.ts';
import type {CampaignState} from './world-map-state.ts';
import type {World} from './types.ts';
import {registeredCampaign,registeredMap,flushRegisteredMap} from './world-map-context.ts';
import {raidRandom} from './raid-state.ts';
import {tempMapThreatPoints261} from './temp-map-incidents-261.ts';
import {DETECTION_NEXT_HOURS_658,DETECTION_RAID_FACTOR_658,detectionKind658} from './camp-pressure-state-260.ts';
import {detectionRaidFaction658,launchDetectionRaid658} from './detection-raids-658.ts';
import {worldFactionPlural658} from './detection-raids-658.ts';
import {createCampPressureMechanoidRaid260} from './mechanoid-raids.ts';
const notice=(root:CampaignState,map:World,message:string)=>{for(const rows of [map.events,root.worldGroups!.events]){rows.push({tick:root.tick,type:'command',message});if(rows.length>80)rows.splice(0,rows.length-80);}};
/** TimedDetectionRaids.RaidThreatPointsMultiplier: half as much again as the map's own points. */
export function campThreatPoints260(w:World):number|undefined {
 const points=tempMapThreatPoints261(w);return points===undefined?undefined:points*DETECTION_RAID_FACTOR_658;
}
/** Once per real campaign tick, after local actors, in stable map order. No catch-up loop. */
export function advanceCampPressure260(input:CampaignState):void {
 const root=registeredCampaign(input);if(root.schemaVersion<260||!root.worldMaps||!root.worldGroups)return;
 const core=root.tick*10;
 for(const site of root.worldMaps.sites.slice().sort((a,b)=>a.id-b.id)){
  const p=site.campPressure;if(!p)continue;
  const map=registeredMap(root,site.id);if(!(site.kind==='camp'||(Number(root.schemaVersion)===261||(Number(root.schemaVersion)===262||isSchema263OrLater(Number(root.schemaVersion))))&&site.kind==='battlefield'||detectionKind658(site.kind,Number(root.schemaVersion)))||!map){delete site.campPressure;continue;}
  if(p.notifyAtCore!==null&&core>=p.notifyAtCore){p.notifyAtCore=null;p.alert=true;
   const days=(Math.max(0,p.raidAtCore-core)/60000).toLocaleString('fr-FR',{maximumFractionDigits:1}),who=worldFactionPlural658(root,detectionRaidFaction658(root,site)),camp=site.kind==='camp';
   notice(root,map,camp?`Camp ${site.id} · détecté. Première tentative d’attaque dans ${days} jour(s).`:`La caravane est repérée. Premiers renforts dans ${days} jour(s).`);
   // Core TimedDetectionRaids.NotifyPlayer: a ThreatBig letter.
   sendLetter352(map,{cls:'threat-big',title:camp?'Camp détecté':'Caravane repérée',text:camp?`Des ennemis ont repéré ce camp. Une première attaque est attendue dans ${days} jour(s) : partez avant, ou préparez la défense.`
    :`Votre caravane a été repérée. Dans ${days} jour(s), des renforts ${who} commenceront à arriver. Reformez la caravane et partez avant eux, ou préparez la défense ; le temps qui reste est maintenant affiché.`});}
  if(core>=p.raidAtCore){
   // Real timer attempt spends its draw BEFORE producer failure/success, like Core.
   if(!Number.isSafeInteger(core+60000)||!Number.isSafeInteger(p.raidsSent+1))continue;
   const [from,to]=DETECTION_NEXT_HOURS_658,delay=from*2500+Math.floor(raidRandom(root)*(to-from)*2500);p.raidAtCore=core+delay;
   const points=campThreatPoints260(map),draft={rng:root.rng};
   const raid=points===undefined?null:detectionKind658(site.kind,Number(root.schemaVersion))?launchDetectionRaid658(root,site,map,points):site.battlefield261?.factionId!==undefined&&site.battlefield261.factionId!==null?createBattlefieldPressureHumanRaid261(map,points,draft):createCampPressureMechanoidRaid260(map,points,draft);
   if(raid){root.rng=detectionKind658(site.kind,Number(root.schemaVersion))?root.rng:draft.rng;p.raidsSent++;const next=(delay/2500).toLocaleString('fr-FR',{maximumFractionDigits:1});
    // MessageCaravanDetectedRaidArrived.
    notice(root,map,site.kind==='camp'?`Camp ${site.id} · des adversaires arrivent réellement. Nouvelle tentative possible dans ${next} h.`:`Des renforts ${worldFactionPlural658(root,detectionRaidFaction658(root,site))} arrivent et attaquent. D’autres sont en route : ${next} h.`);}
  }
  flushRegisteredMap(map);
 }
}
