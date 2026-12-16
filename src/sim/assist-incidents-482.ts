import {createAssistGroup482} from './assist-colony-482.ts';
import {activeThreat,hostileTo,isColonist,playerCombatFaction} from './affiliation.ts';
import {activeCombatThreat} from './combat-target.ts';
import {actualAnimalProfile256} from './actual-animal-profile-256.ts';
import {mechanoidDefinition} from './mechanoid-definition.ts';
import {RAID_ROLE_COST,raidRandom} from './raid-state.ts';
import {RAID_KINDS_331,RAID_FAMILY_BY_DEF_331} from './raid-factions-331.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import {registeredCampaign,registeredMapId} from './world-map-context.ts';
import {isRandy629,storytellerIncidents347} from './game-profile.ts';
import {tempMapThreatPoints261,homeIncidentsBlocked261,tempMapTarget261} from './temp-map-incidents-261.ts';
import {outdoorTemperature} from './temperature.ts';
import {climateTick,siteClimateDefinition,seasonTemperature,geographicSeasonTemperature256,geographicLongitudeOffsetCore256} from './site-climate.ts';
import {VerseRand} from './verse-rand.ts';
import {recentColonistExternalHarm486} from './colonist-harm-486.ts';
import type {World,Pawn} from './types.ts';

const F=Math.fround, YEAR=3600, SPACING=24, COUNT=15;
/** Core-only BaseStoryteller contributes five enabled components. Both home
 * storytellers put RaidFriendly at their own index eight, hence salt13. */
const COMPONENT=13;
/** Schema 629: Randy's RaidFriendly comp is his fifth (index 4, so 9 with the
 * five base comps) and comes ten times a year, not fifteen. */
const RANDY_COMPONENT=9;
export const RANDY_ASSIST_COUNT_629=10;
interface CalendarSource482 {worldRandom:number;mapId:number}
const mix=(n:number,v:number)=>((n<<5)+n+(n>>27))^v;
function seed(source:CalendarSource482,cycle:number,component=COMPONENT):number {
 const a=mix(mix(352654597,source.worldRandom),component),b=mix(mix(352654597,source.mapId^0xfda252),cycle);
 return (a+Math.imul(b,1566083941))|0;
}
/** IncidentCycleUtility, including its forward relaxation, final inclusive
 * endpoint, annual carry and list-level acceptance. Pure, no World RNG. */
export function assistIncidentHits482(source:CalendarSource482,cycle:number,fraction:number,randy=false):number[] {
 let hits:number[]=[],fixed=-9999999;
 for(let year=0;year<=cycle;year++){
  if(hits.length)fixed=hits[hits.length-1]!;
  const random=new VerseRand(seed(source,year,randy?RANDY_COMPONENT:COMPONENT)),start=year*YEAR;
  void random.value; // RoundRandom(Rand.Range(15f,15f)): Range consumes nothing.
  for(let attempt=0;;attempt++){
   hits=[];
   if(attempt>100)break;
   for(let i=0;i<(randy?RANDY_ASSIST_COUNT_629:COUNT);i++)hits.push(start+random.range(0,YEAR));
   hits.sort((a,b)=>a-b);
   for(let i=0;i<hits.length;i++){
    const difference=Math.abs(hits[i]!-(i?hits[i-1]!:fixed));
    if(difference>=SPACING)continue;
    hits[i]!+=SPACING-difference;
    for(let j=i+1;j<hits.length;j++)if(hits[j]!<hits[i]!+j)hits[j]=hits[i]!+j;
   }
   if(hits[hits.length-1]!<=start+YEAR)break;
  }
  if(fraction<1){
   const wanted=F(hits.length*fraction),whole=Math.trunc(wanted),count=whole+(random.value<wanted%1?1:0);
   for(let i=hits.length-1;i>0;i--){const j=random.rangeInclusive(0,i);[hits[i],hits[j]]=[hits[j]!,hits[i]!];}
   hits.splice(count);
  }
 }
 return hits;
}

/** SeasonalTemp has no daily oscillation or weather/incident offsets. */
export function assistSeasonalTemperature482(w:World):number {
 const d=siteClimateDefinition(w),civil=climateTick(w);
 return w.climate?.revision===4?geographicSeasonTemperature256(d,civil*10-geographicLongitudeOffsetCore256(d.longitude)):
  w.climate?seasonTemperature(d.latitude,d.meanTemperature,civil):21;
}
/** Every represented Core human source uses -40..45 degrees. The radio
 * separately contracts this range by four degrees. */
export const assistTemperatureAllowed482=(w:World):boolean=>{
 const seasonal=assistSeasonalTemperature482(w),outside=outdoorTemperature(w);
 return seasonal>=-40&&seasonal<=45&&outside>=-40&&outside<=45;
};
function relation(w:World,a:number,b:number){return registeredCampaign(w).worldFactions?.relations.find(r=>r.aId===Math.min(a,b)&&r.bId===Math.max(a,b));}
function humanPower(p:Pawn):number {
 const role=p.raid?.kind334;
 return role&&role in RAID_KINDS_331?RAID_KINDS_331[role as keyof typeof RAID_KINDS_331].cost:
  role&&role in RAID_ROLE_COST?RAID_ROLE_COST[role as keyof typeof RAID_ROLE_COST]:35;
}
interface Threats482 {power:number;forceHigh:boolean;factions:Set<number|null>}
function threats(w:World):Threats482 {
 const registry=registeredCampaign(w).worldFactions!,result:Threats482={power:0,forceHigh:false,factions:new Set()};
 const humans=[...w.raids?.active?[w.raids.active]:[],...w.raids?.extraActive261??[]];
 for(const p of w.pawns)if(activeThreat(p)&&!p.health?.death&&hostileTo(playerCombatFaction,p,w)){
  result.power+=humanPower(p);result.factions.add(p.worldAffiliation259?.factionId??null);
  if(p.raid&&!p.raid.exiting&&humans.some(g=>g.id===p.raid!.group&&g.phase==='assault'))result.forceHigh=true;
 }
 const mechs=[...w.raids?.mechActive?[w.raids.mechActive]:[],...w.raids?.extraMechActive261??[]];
 const mechFaction=registry.factions.find(f=>f.def==='Mechanoid')?.id??null;
 for(const m of w.mechanoids??[])if(activeCombatThreat(m)&&m.shipCryptosleepHeldAt277===undefined){
  result.power+=mechanoidDefinition(m.mechKind).combatPower;result.factions.add(mechFaction);
  if(m.raid&&mechs.some(g=>g.id===m.raid!.group))result.forceHigh=true;
 }
 for(const a of w.wildlife?.animals??[])if(activeCombatThreat(a)&&!['dead','downed','sleeping'].includes(a.state)){
  result.power+=actualAnimalProfile256(a).combatPower;result.factions.add(a.hive?.factionId??null);
 }
 return result;
}
function highDanger(w:World,t:Threats482):boolean {
 const standing=w.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!['dead','downed'].includes(p.state)).length;
 if(t.power===0||t.power<150&&t.power<=standing*18)return false;
 // Unmanned mortar combatPower remains outside the represented threat sum.
 return t.power>400||recentColonistExternalHarm486(w)||t.forceHigh;
}
function fraction(w:World):number {
 const registry=registeredCampaign(w).worldFactions;if(!registry)return -1;
 let possible=0,allies=0;
 for(const faction of registry.factions){
  if(faction.hidden||faction.id===registry.playerFactionId||faction.lifecycle259?.temporary)continue;
  if(!WORLD_FACTION_DEFINITIONS_256[faction.def].permanentEnemy)possible++;
  if(relation(w,registry.playerFactionId,faction.id)?.kind==='ally')allies++;
 }
 if(!allies)return -1;
 const x=F(allies/Math.max(1,possible));
 return x<=.25?F(.6):x>=1?1:F(.6+(x-.25)*(.4/.75));
}
function candidates(w:World,t:Threats482):{id:number;weight:number}[] {
 const r=registeredCampaign(w).worldFactions;if(!r||!assistTemperatureAllowed482(w))return [];
 return r.factions.flatMap(f=>{
  const family=RAID_FAMILY_BY_DEF_331[f.def],rel=relation(w,r.playerFactionId,f.id);
  if(f.id===r.playerFactionId||f.hidden||f.lifecycle259?.temporary||f.lifecycle259?.defeated||!family||family==='mechanoid'||rel?.kind!=='ally')return [];
  // FactionUtility.HostileTo(null, ally) is false. A manhunter contributes
  // power but cannot by itself supply the allied faction’s common enemy.
  if(t.factions.size&&![...t.factions].some(id=>id!==null&&relation(w,id,f.id)?.kind==='hostile'))return [];
  return [{id:f.id,weight:F(rel.goodwill+120.00001)}];
 });
}
export function assistIncidentEligible482(w:World):boolean {
 if(w.schemaVersion<482||!registeredCampaign(w).worldFactions||!storytellerIncidents347(w))return false;
 const t=threats(w);return t.power>120&&highDanger(w,t)&&candidates(w,t).length>0;
}
const calendars=new WeakMap<World,{key:string;hits:Set<number>}>();
/** No new calendar/save owner. Reconstruct only at the actual 1000-Core
 * storyteller checks and reuse immutable hits while their inputs agree.
 * Source fallback retains the existing calendar adaptation; native Phoebe
 * preserves the Core calendar seed. Generation consumes the caller's
 * ongoing draws from schema 510. */
export function advanceAssistIncidents482(w:World):void {
 if(w.schemaVersion<482||w.tick===0||w.tick%100||!storytellerIncidents347(w)||homeIncidentsBlocked261(w)&&!tempMapTarget261(w)||!registeredCampaign(w).worldFactions)return;
 const share=fraction(w);if(share<=0)return;
 const t=threats(w);if(!highDanger(w,t))return;
 const root=registeredCampaign(w),native=w.raids?.cassandra?.nativePhoebe382,mapId=registeredMapId(w)??0;
 const source={worldRandom:native?.worldRandom??w.seed,mapId:native?.mapUniqueId??mapId};
 // Existing campaign tick is the settlement-clock projection. Relocated and
 // imported settlements without Core TicksSinceSettle retain that adaptation.
 const randy=isRandy629(w),interval=Math.floor(w.tick/100),cycle=Math.floor(interval/YEAR),key=`${source.worldRandom}:${source.mapId}:${cycle}:${share}:${randy}`;
 let calendar=calendars.get(w);
 if(calendar?.key!==key){calendar={key,hits:new Set(assistIncidentHits482(source,cycle,share,randy))};calendars.set(w,calendar);}
 if(!calendar.hits.has(interval)||t.power<=120)return;
 const choices=candidates(w,t);if(!choices.length)return;
 const points=tempMapThreatPoints261(w);if(points===undefined)return;
 const draw=()=>raidRandom(root);let pick=draw()*choices.reduce((sum,c)=>sum+c.weight,0),selected=choices.at(-1)!;
 for(const choice of choices){pick-=choice.weight;if(pick<0){selected=choice;break;}}
 createAssistGroup482(w,selected.id,points,draw,'natural');
}
