/** Schema 644: strict shape of a raid group's siege Lord (raid-siege-644.ts). */
import {SIEGE_CORE_644,isSiegeKind644,siegeRecipe644,type SiegeBlueprint644} from './raid-siege-644.ts';
import {RAID_MAKERS_331} from './raid-factions-331.ts';
import type {RaidGroup} from './raid-state.ts';
import type {World} from './types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const only=(v:Record<string,unknown>,allowed:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k));
const LORD_KEYS=['factionId','spot','points','assaultAfterCore','toil','sinceCore','radius','builderFraction','blueprints','builders','built','harmSeen','assaultTick'];
const BLUEPRINT_KEYS=['kind','x','z','orientation','material','delivered','work'];
const MATERIALS:Readonly<Record<string,readonly string[]>>={sandbags:['cloth'],barricade:['steel','wood'],mortar:['steel']};

function validBlueprint(w:World,b:unknown):b is SiegeBlueprint644 {
  if(!object(b)||!only(b,BLUEPRINT_KEYS)||!isSiegeKind644(b.kind)||!MATERIALS[b.kind]!.includes(String(b.material)))return false;
  const size=b.kind==='mortar'?2:1;
  if(!integer(b.x,0,w.width-size)||!integer(b.z,0,w.height-size)||!integer(b.orientation,0,3)||b.kind!=='mortar'&&b.orientation!==0)return false;
  const recipe=siegeRecipe644(b as unknown as SiegeBlueprint644);
  if(!Array.isArray(b.delivered)||b.delivered.length!==recipe.ingredients.length||!b.delivered.every((n,k)=>integer(n,0,recipe.ingredients[k]!.quantity)))return false;
  return finite(b.work,0,recipe.coreWork)&&(b.work===0||b.delivered.every((n,k)=>n===recipe.ingredients[k]!.quantity));
}
/** The Lord of a pirate or outlander raid group, its toil, camp and records. */
export function validSiegeLord644(w:World,group:RaidGroup):boolean {
  const l:unknown=group.siege644,registry=w.worldFactions;
  if(Number(w.schemaVersion)<644||!object(l)||!only(l,LORD_KEYS)||!registry)return false;
  const family=group.composition?.group571!==undefined?'pirate':group.composition?.group331?RAID_MAKERS_331[group.composition.group331]?.family:undefined;
  if(family!=='pirate'&&family!=='outlander'||group.stage330!==undefined||group.breach614!==undefined||group.smart477!==undefined||group.caravan261!==undefined
    ||group.originQuestId!==undefined||group.forcedDowned347!==undefined||group.shipReactor275!==undefined)return false;
  if(!integer(l.factionId,1)||l.factionId===registry.playerFactionId||!registry.factions.some(f=>f.id===l.factionId))return false;
  if(!object(l.spot)||!only(l.spot,['x','z'])||!integer(l.spot.x,0,w.width-1)||!integer(l.spot.z,0,w.height-1))return false;
  if(!finite(l.points,60,3000)||!integer(l.assaultAfterCore,SIEGE_CORE_644.dayCore*1.5,SIEGE_CORE_644.dayCore*3))return false;
  if(!['travel','siege','assault'].includes(String(l.toil))||!integer(l.sinceCore,group.startedAt*10,w.tick*10)||!integer(l.harmSeen,0))return false;
  const ids=(v:unknown,max:number)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(id=>integer(id,1,max));
  if(!ids(l.builders,w.nextId-1)||!(l.builders as number[]).every(id=>group.members.includes(id))||!ids(l.built,w.nextId-1))return false;
  if(!Array.isArray(l.blueprints)||l.blueprints.length>64||!l.blueprints.every(b=>validBlueprint(w,b)))return false;
  if(l.toil==='travel')return l.radius===undefined&&l.builderFraction===undefined&&!l.blueprints.length&&!(l.builders as number[]).length&&!(l.built as number[]).length&&l.assaultTick===undefined;
  if(l.radius!==SIEGE_CORE_644.baseRadius[0]||!finite(l.builderFraction,SIEGE_CORE_644.builderFraction[0],SIEGE_CORE_644.builderFraction[1]))return false;
  if(l.toil==='siege')return l.assaultTick===undefined;
  return integer(l.assaultTick,group.startedAt,w.tick)&&!l.blueprints.length&&!(l.builders as number[]).length&&l.sinceCore===l.assaultTick*10;
}
