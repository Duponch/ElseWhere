import {simpleCurveEvaluate,type CurvePoints} from './verse-rand.ts';
import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import type {WorldFactionRegistry256} from './world-faction-state.ts';
import type {ItemStashThreat263} from './world-sites-state-263.ts';

/** Util_AdjustPointsForDistantFight without the Odyssey grav-engine branch:
 * a fight the colony must reach by caravan is lowered by this curve. */
export const DISTANT_FIGHT_POINTS_CURVE:CurvePoints=[[35,35],[400,175],[1000,300],[2000,425],[3000,700],[4000,800],[5000,900],[10000,1250]];
export const distantFightPoints=(points:number):number=>simpleCurveEvaluate(DISTANT_FIGHT_POINTS_CURVE,points);

/** TechLevel.Industrial, the minFactionTechLevel of the Turrets site part. */
export const INDUSTRIAL_TECH_LEVEL=4;
/** QuestNode_WorldObjectTimeout delayTicks $(randInt(12,28)*60000) of the
 * item stash and the bandit camp, disabled once the site map exists. */
export const QUEST_SITE_TIMEOUT_DAYS=Object.freeze({min:12,max:28});
export type QuestThreatPartKind=Exclude<ItemStashThreat263['kind'],'none'>;
export interface QuestThreatPart {
 readonly kind:QuestThreatPartKind;
 /** SitePartDef.minThreatPoints. */
 readonly minThreatPoints:number;
 /** SitePartDef.requiresFaction. */
 readonly requiresFaction:boolean;
 /** SitePartDef.minFactionTechLevel (0: none). */
 readonly minTechLevel:number;
 /** SitePartWorker_SleepingMechanoids.IsAvailable: Faction.OfMechanoids. */
 readonly needsMechanoids:boolean;
}
/** The six Core SitePartDefs tagged MineralScannerPreciousLumpThreat (the
 * same six carry ItemStashQuestThreat and DownedRefugeeQuestThreat), in the
 * order of Core's XML files, which is DefDatabase order. All six want threat
 * points; none excludes PreciousLump. */
export const QUEST_THREAT_PARTS:readonly QuestThreatPart[]=Object.freeze([
 {kind:'ambush-edge',minThreatPoints:0,requiresFaction:false,minTechLevel:0,needsMechanoids:false},
 {kind:'ambush-hidden',minThreatPoints:0,requiresFaction:false,minTechLevel:0,needsMechanoids:false},
 {kind:'manhunters',minThreatPoints:0,requiresFaction:false,minTechLevel:0,needsMechanoids:false},
 {kind:'outpost',minThreatPoints:300,requiresFaction:true,minTechLevel:0,needsMechanoids:false},
 {kind:'sleeping-mechanoids',minThreatPoints:400,requiresFaction:false,minTechLevel:0,needsMechanoids:true},
 {kind:'turrets',minThreatPoints:300,requiresFaction:true,minTechLevel:INDUSTRIAL_TECH_LEVEL,needsMechanoids:false},
] as const);

/** One draw per Rand call of the Core node, on the caller's stream. */
export interface QuestPartRandom {value():number;range(min:number,max:number):number;chance(chance:number):boolean}
export function questPartRandom(draw:()=>number):QuestPartRandom {
 return {
  value:draw,
  range:(min,max)=>max<=min?min:min+Math.min(max-min-1,Math.floor(draw()*(max-min))),
  chance:chance=>chance<=0?false:chance>=1?true:draw()<chance,
 };
}
type Faction=WorldFactionRegistry256['factions'][number];
const hostileToPlayer=(registry:WorldFactionRegistry256,id:number)=>{
 const player=registry.playerFactionId;
 return registry.relations.some(r=>r.aId===Math.min(id,player)&&r.bId===Math.max(id,player)&&r.kind==='hostile');
};
/** SiteMakerHelper.FactionCanOwn(part, faction, disallowNonHostileFactions:
 * true, no extra validator). A null part is PreciousLump: it asks nothing. */
function factionCanOwn(registry:WorldFactionRegistry256,part:QuestThreatPart|null,faction:Faction|null):boolean {
 if(faction===null)return !part||!part.requiresFaction&&part.minTechLevel===0;
 if(faction.lifecycle259?.temporary)return false;
 if(part?.minTechLevel&&WORLD_FACTION_TECH_LEVEL_259[faction.def]<part.minTechLevel)return false;
 if(faction.id===registry.playerFactionId||faction.lifecycle259?.defeated||faction.hidden)return false;
 return hostileToPlayer(registry,faction.id);
}
export interface QuestSiteParts {threat:QuestThreatPart|null;factionId:number|null;threatPoints:number}
/** QuestNode_GetSitePartDefsByTagsAndFaction for {PreciousLump (chance 1),
 * threat tag (threatChance)}, then SiteMakerHelper.GenerateDefaultParams.
 * Two passes: the second keeps only the certain tags, though its threat
 * chance is still drawn. Each TryRandomElement draws one Range, even over a
 * single candidate. A part whose minimum exceeds the points is dropped unless
 * none qualifies. The site faction is null when every part allows it. */
export function chooseQuestSiteParts(registry:WorldFactionRegistry256,points:number,threatChance:number,random:QuestPartRandom):QuestSiteParts|undefined {
 const factions=registry.factions,mechanoids=factions.some(f=>f.def==='Mechanoid');
 for(let pass=0;pass<2;pass++){
  const wantsThreat=random.chance(threatChance)&&(pass!==1||threatChance>=1);
  // PreciousLump: one candidate, still one Range draw.
  random.range(0,1);
  let threat:QuestThreatPart|null=null;
  if(wantsThreat){
   const qualified=QUEST_THREAT_PARTS.filter(part=>points>=part.minThreatPoints);
   const pool=(qualified.length?qualified:QUEST_THREAT_PARTS).filter(part=>(!part.needsMechanoids||mechanoids)
    &&[null,...factions].some(f=>factionCanOwn(registry,null,f)&&factionCanOwn(registry,part,f)));
   if(!pool.length)continue;
   threat=pool[random.range(0,pool.length)]!;
  }
  let factionId:number|null=null;
  if(threat&&!factionCanOwn(registry,threat,null)){
   const owners=factions.filter(f=>factionCanOwn(registry,null,f)&&factionCanOwn(registry,threat,f));
   if(!owners.length)continue;
   factionId=owners[random.range(0,owners.length)]!.id;
  }
  // GenerateDefaultParams: the threat points are shared by the parts that
  // want them, and every part draws its randomValue (Rand.Int).
  random.value();
  if(threat){random.value();if(threat.kind==='turrets')random.range(0,2);}
  return {threat,factionId,threatPoints:threat?points:0};
 }
 return undefined;
}
/** The site's threat record. Each local controller applies its own Core
 * worker adjustment when the map is generated (ambush 0.8, minimum groups). */
export function questThreatRecord(parts:QuestSiteParts):ItemStashThreat263 {
 const threat=parts.threat;
 if(!threat)return {kind:'none'};
 if(threat.kind==='outpost'||threat.kind==='turrets'){
  if(parts.factionId===null)throw Error('Faction-owned site part without its faction');
  return {kind:threat.kind,factionId:parts.factionId,points:parts.threatPoints};
 }
 return {kind:threat.kind,points:parts.threatPoints};
}
