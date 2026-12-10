/** Core gear of a combat pawn kind (PawnGenerator.GenerateGearFor): apparel,
 * then inventory food, then weapon, each post-processed (quality and wear,
 * PostProcessGeneratedGear; biocoding). Written for the allied bodies
 * (schemas 490 to 510, assist-colony-482.ts) and shared, from schema 570,
 * with every hostile raider of a tribal or outlander kind. */
import {drawAssistGearState490} from './assist-gear-490.ts';
import {ASSIST_BASIC_WEAPONS_SCHEMA_502,drawClosedBasicWeapon502,hasClosedBasicWeaponSet502} from './assist-basic-weapons-502.ts';
import {isNeolithicWeapon403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {ASSIST_TRIBAL_WEAPONS_SCHEMA_491,drawClosedTribalWeapon491,hasClosedTribalWeaponSet491} from './assist-tribal-weapons-491.ts';
import {newWeaponState,type WeaponItem} from './equipment-rules.ts';
import {ASSIST_OUTLANDER_WEAPONS_SCHEMA_492,drawClosedOutlanderWeapon492,drawClosedMercenaryWeapon495,hasClosedOutlanderWeaponSet492} from './assist-outlander-weapons-492.ts';
import {WEAPON_BIOCODING_SCHEMA_495} from './weapon-biocoding-495.ts';
import {ASSIST_TOWN_APPAREL_SCHEMA_504,ASSIST_TRIBAL_APPAREL_SCHEMA_505,ASSIST_VILLAGER_APPAREL_SCHEMA_498,drawClosedTribalApparel55,drawCouncilmanApparel54,drawMercenaryGunnerApparel54,drawTownGuardApparel54,drawVillagerApparel53,hasClosedTribalApparel55,type VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import {apparelMaximum525} from './apparel-durability-525.ts';
import {calendarTick} from './calendar.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import {siteClimateDefinition,TICKS_PER_YEAR} from './site-climate.ts';
import {roundToInt} from './verse-rand.ts';
import {backgroundSkillRefusal,violentWorkRefusal} from './colonist-backgrounds.ts';
import {pawnBody} from './health-rules.ts';
import {makeAssistRation490} from './assist-rations-490.ts';
import {isRaidKind331,type RaidKind331} from './raid-factions-331.ts';
import {outsiderArtInscription570,weaponBecomesArt561} from './weapon-art-kind-561.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export const RAIDER_CORE_GEAR_SCHEMA_570=570;
const outlanderApparel={villager:drawVillagerApparel53,'town-guard':drawTownGuardApparel54,'town-councilman':drawCouncilmanApparel54,'mercenary-gunner':drawMercenaryGunnerApparel54};
export const usesNativeApparel490=(version:number,kind:string):boolean=>kind==='villager'?version>=ASSIST_VILLAGER_APPAREL_SCHEMA_498:
  version>=ASSIST_TOWN_APPAREL_SCHEMA_504&&Object.hasOwn(outlanderApparel,kind)||version>=ASSIST_TRIBAL_APPAREL_SCHEMA_505&&hasClosedTribalApparel55(kind);

/** The two twelfths of the map tile, for warm or cool apparel requests. */
export function combatApparelEnvironment490(w:World):VillagerApparelEnvironment53 {
  const environment:VillagerApparelEnvironment53={};
  if(w.climate?.revision===4){
    const definition=siteClimateDefinition(w),year=((calendarTick(w)%TICKS_PER_YEAR)+TICKS_PER_YEAR)%TICKS_PER_YEAR;
    const twelfth=Math.floor(year/(TICKS_PER_YEAR/12));
    environment.twelfthTemperatures=[initialSnowTwelfthMean256(definition,twelfth),initialSnowTwelfthMean256(definition,(twelfth+1)%12)];
  }
  return environment;
}

export interface CombatGearPlan490 {nativeApparel:boolean;closedWeapon:boolean;mercenaryWeapon:boolean;basicWeapon:boolean}
export function combatGearPlan490(w:World,kind:string,drawn:boolean,apparelEnvironment:VillagerApparelEnvironment53|undefined):CombatGearPlan490 {
  const mercenaryWeapon=w.schemaVersion>=WEAPON_BIOCODING_SCHEMA_495&&kind==='mercenary-gunner';
  const basicWeapon=w.schemaVersion>=ASSIST_BASIC_WEAPONS_SCHEMA_502&&hasClosedBasicWeaponSet502(kind);
  const closedWeapon=w.schemaVersion>=ASSIST_TRIBAL_WEAPONS_SCHEMA_491&&drawn&&isRaidKind331(kind)
    &&(basicWeapon||hasClosedTribalWeaponSet491(kind)||w.schemaVersion>=ASSIST_OUTLANDER_WEAPONS_SCHEMA_492&&hasClosedOutlanderWeaponSet492(kind)||mercenaryWeapon);
  const nativeApparel=apparelEnvironment!==undefined&&usesNativeApparel490(w.schemaVersion,kind);
  return {nativeApparel,closedWeapon,mercenaryWeapon,basicWeapon};
}

/** GenerateGearFor on a body made without its apparel (when native) and
 * without its weapon (when drawn from a closed set). */
export function equipCombatPawn490(w:World,made:{pawn:Pawn;piles:MaterialPile[];nextId:number},kind:RaidKind331,plan:CombatGearPlan490,roleWeapon:WeaponItem|undefined,rationDraw:()=>number,apparelEnvironment:VillagerApparelEnvironment53|undefined):void {
  const id=made.pawn.id,{nativeApparel,closedWeapon,mercenaryWeapon,basicWeapon}=plan;
  // GenerateGearFor gives/postprocesses apparel, then inventory, then weapon.
  if(nativeApparel){
    const value=()=>Math.fround(rationDraw());
    const random={value,float:(min:number,max:number)=>min===max?min:Math.fround(Math.fround(value()*Math.fround(max-min))+min),
      integerValue:()=>Math.trunc(rationDraw()*0x100000000)|0};
    const outlander=outlanderApparel[kind as keyof typeof outlanderApparel];
    const wearing=outlander?outlander(made.pawn,apparelEnvironment!,random,w.schemaVersion):
      hasClosedTribalApparel55(kind)?drawClosedTribalApparel55(kind,made.pawn,apparelEnvironment!,random,w.schemaVersion):[];
    for(const {item,maximum,apparel,wearable} of wearing){
      const apparelId=made.nextId++;
      if(!wearable)continue;
      const localMaximum=apparelMaximum525(item,apparel);
      if(localMaximum!==maximum)apparel.hitPoints=Math.max(1,Math.min(localMaximum,roundToInt(Math.fround(apparel.hitPoints/maximum*localMaximum))));
      made.piles.push({id:apparelId,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:id},apparel});
    }
  }else for(const item of made.piles)if(item.apparel)Object.assign(item.apparel,drawAssistGearState490(kind,item.apparel.hitPoints,rationDraw));
  const weaponIndex=made.piles.findIndex(item=>item.owner.type==='equipment');
  const rationId=weaponIndex<0?made.nextId:made.piles[weaponIndex]!.id;
  const ration=makeAssistRation490(kind,id,rationId,w.tick,rationDraw);
  if(ration){
    // The local gear constructor has no weapon-stream draw; reserve the
    // real food Thing before its weapon, matching GenerateGearFor order.
    if(weaponIndex<0)made.piles.push(ration);
    else {for(let i=weaponIndex;i<made.piles.length;i++)made.piles[i]!.id++;made.piles.splice(weaponIndex,0,ration);}
    made.nextId++;
  }
  if(closedWeapon){
    const capable=pawnBody(made.pawn).capacities.manipulation>0&&violentWorkRefusal(made.pawn)===undefined;
    const canUseRanged=backgroundSkillRefusal(made.pawn,'shooting')===undefined;
    let selected:WeaponItem|undefined;
    if(capable&&hasClosedTribalWeaponSet491(kind))selected=drawClosedTribalWeapon491(kind,rationDraw,canUseRanged);
    else if(capable&&hasClosedOutlanderWeaponSet492(kind))selected=drawClosedOutlanderWeapon492(kind,rationDraw,canUseRanged);
    else if(capable&&mercenaryWeapon)selected=drawClosedMercenaryWeapon495(rationDraw,canUseRanged);
    else if(capable&&basicWeapon&&hasClosedBasicWeaponSet502(kind))selected=drawClosedBasicWeapon502(kind,rationDraw,canUseRanged);
    if(selected)made.piles.push({id:made.nextId++,kind:'weapon',item:selected,quantity:1,owner:{type:'equipment',pawnId:id},weapon:newWeaponState(selected)});
  }else if(nativeApparel&&roleWeapon)made.piles.push({id:made.nextId++,kind:'weapon',item:roleWeapon,quantity:1,owner:{type:'equipment',pawnId:id},weapon:newWeaponState(roleWeapon)});
  for(const item of made.piles)if(item.weapon){
    const hasQuality=!(basicWeapon&&isNeolithicWeapon403(item.item)&&neolithicWeapon403(item.item).family==='club');
    Object.assign(item.weapon,drawAssistGearState490(kind,item.weapon.hitPoints,rationDraw,hasQuality));
    // PawnWeaponGenerator tests Value even with zero chance. The closed
    // tribal/town kinds inherit zero; the mercenary branch uses 0.2.
    if(closedWeapon){
      const code=Math.fround(rationDraw());
      if(mercenaryWeapon&&code<Math.fround(.2))item.weapon.biocode495={pawnId:id,label:made.pawn.name};
    }
    // Schema 570: CompQuality.SetQuality(…, ArtGenerationContext.Outsider):
    // an Excellent weapon of another faction is art, untitled by a tale and
    // without an author (CompArt.InitializeArt with a taleless reference).
    if(w.schemaVersion>=RAIDER_CORE_GEAR_SCHEMA_570&&weaponBecomesArt561(w.schemaVersion,item.item,item.weapon.quality))
      item.weapon.art561={inscription391:outsiderArtInscription570(w.seed,item.id)};
  }
}
