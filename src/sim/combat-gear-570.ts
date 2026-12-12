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
import {RAID_KINDS_331,isCorePirateRole571,isRaidKind331,type CombatKind571} from './raid-factions-331.ts';
import {RAIDER_GEAR_SCHEMA_574,drawCombatDrugs574,drawCoreImplant574,type CoreRandom574} from './raider-gear-574.ts';
import {drawPirateApparel571,drawSlaveApparel580,drawSpaceRefugeeApparel576,drawTownTraderApparel575,hasPirateApparel571,PIRATE_APPAREL_SCHEMA_571} from './assist-villager-apparel-53.ts';
import {BIRTH_GEAR_SCHEMA_580,CIVILIAN_GEAR_SCHEMA_575,isTraderKind575,TRADER_CORE_575,type GearKind575} from './trader-kinds-575.ts';
import {drawPirateWeapon571,hasPirateWeaponSet571,PIRATE_BIOCODE_CHANCE_571,PIRATE_WEAPONS_SCHEMA_571} from './pirate-weapons-571.ts';
import {weaponCanBeBiocoded495} from './weapon-biocoding-495.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {freshRot} from './food-preservation.ts';
import {outsiderArtInscription570,weaponBecomesArt561} from './weapon-art-kind-561.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

export const RAIDER_CORE_GEAR_SCHEMA_570=570;
const outlanderApparel={villager:drawVillagerApparel53,'town-guard':drawTownGuardApparel54,'town-councilman':drawCouncilmanApparel54,'mercenary-gunner':drawMercenaryGunnerApparel54,'town-trader':drawTownTraderApparel575,'space-refugee':drawSpaceRefugeeApparel576,slave:drawSlaveApparel580};
// Schema 580: the Slave's apparel exists only from its own schema.
export const usesNativeApparel490=(version:number,kind:string):boolean=>kind==='villager'?version>=ASSIST_VILLAGER_APPAREL_SCHEMA_498:
  kind==='slave'?version>=BIRTH_GEAR_SCHEMA_580:version>=ASSIST_TOWN_APPAREL_SCHEMA_504&&Object.hasOwn(outlanderApparel,kind)||version>=ASSIST_TRIBAL_APPAREL_SCHEMA_505&&hasClosedTribalApparel55(kind)
  ||version>=PIRATE_APPAREL_SCHEMA_571&&hasPirateApparel571(kind);
/** Schema 571: a raider of the pirate faction draws its Core gear, the four
 * historical pirate roles included (the drifter keeps its 529 producer). */
export const usesPirateGear571=(version:number,kind:unknown):kind is CombatKind571=>version>=PIRATE_WEAPONS_SCHEMA_571&&(isRaidKind331(kind)||isCorePirateRole571(kind));
/** BaseMakeableGrenade and the single-use BaseGun launchers have no CompQuality. */
const QUALITYLESS_571=new Set<string>(['frag-grenades','molotovs','emp-grenades','triple-rocket-launcher','doomsday-rocket-launcher']);
/** Core inventoryOptions skipChance (one industrial medicine) of the kinds
 * that have one, from schema 571. */
const MEDICINE_SKIP_571:Readonly<Record<string,number>>={thrasher:.95,scavenger:.95,pirate:.9,'grenadier-destructive':.95,'grenadier-emp':.95,'grenadier-smoke':.95,
  'mercenary-gunner':.9,'mercenary-slasher':.9,'mercenary-sniper':.9,'mercenary-elite':.9};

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
  const pirateWeapon=w.schemaVersion>=PIRATE_WEAPONS_SCHEMA_571&&drawn&&hasPirateWeaponSet571(kind);
  const mercenaryWeapon=w.schemaVersion>=WEAPON_BIOCODING_SCHEMA_495&&kind==='mercenary-gunner';
  const basicWeapon=w.schemaVersion>=ASSIST_BASIC_WEAPONS_SCHEMA_502&&hasClosedBasicWeaponSet502(kind);
  // Schema 575: the two trader kinds draw their Core weapon (Gun, NeolithicRangedDecent).
  const closedWeapon=pirateWeapon||w.schemaVersion>=CIVILIAN_GEAR_SCHEMA_575&&drawn&&isTraderKind575(kind)||w.schemaVersion>=ASSIST_TRIBAL_WEAPONS_SCHEMA_491&&drawn&&isRaidKind331(kind)
    &&(basicWeapon||hasClosedTribalWeaponSet491(kind)||w.schemaVersion>=ASSIST_OUTLANDER_WEAPONS_SCHEMA_492&&hasClosedOutlanderWeaponSet492(kind)||mercenaryWeapon);
  const nativeApparel=apparelEnvironment!==undefined&&usesNativeApparel490(w.schemaVersion,kind);
  return {nativeApparel,closedWeapon,mercenaryWeapon,basicWeapon};
}

/** Core PawnKindDef of a combat kind (the four historical pirate roles
 * are Core's Drifter, Thrasher, Scavenger and Pirate). */
export const combatKindCore574=(kind:GearKind575):string=>kind==='space-refugee'?'SpaceRefugee':kind==='slave'?'Slave':isTraderKind575(kind)?TRADER_CORE_575[kind]:isRaidKind331(kind)?RAID_KINDS_331[kind].core:kind==='thrasher'?'Thrasher':kind==='scavenger'?'Scavenger':'Pirate';
/** Value and Range(int,int) over a gear stream drawing Rand.Value. */
export function coreRandom574(draw:()=>number):CoreRandom574 {
  const integerValue=()=>Math.trunc(draw()*0x100000000)|0;
  return {value:()=>Math.fround(draw()),integer:(min,max)=>max<=min?min:min+Math.abs(integerValue()%(max-min))};
}
/** GenerateGearFor on a body made without its apparel (when native) and
 * without its weapon (when drawn from a closed set). */
export function equipCombatPawn490(w:World,made:{pawn:Pawn;piles:MaterialPile[];nextId:number},kind:GearKind575,plan:CombatGearPlan490,roleWeapon:WeaponItem|undefined,rationDraw:()=>number,apparelEnvironment:VillagerApparelEnvironment53|undefined):void {
  const id=made.pawn.id,{nativeApparel,closedWeapon,mercenaryWeapon,basicWeapon}=plan;
  // Schema 574: GenerateInitialHediffs (tech hediffs) precedes the gear.
  const core=combatKindCore574(kind),random574=coreRandom574(rationDraw);
  if(w.schemaVersion>=RAIDER_GEAR_SCHEMA_574)drawCoreImplant574(w,made.pawn,core,random574);
  // GenerateGearFor gives/postprocesses apparel, then inventory, then weapon.
  if(nativeApparel){
    const value=()=>Math.fround(rationDraw());
    const random={value,float:(min:number,max:number)=>min===max?min:Math.fround(Math.fround(value()*Math.fround(max-min))+min),
      integerValue:()=>Math.trunc(rationDraw()*0x100000000)|0};
    const outlander=outlanderApparel[kind as keyof typeof outlanderApparel];
    const wearing=outlander?outlander(made.pawn,apparelEnvironment!,random,w.schemaVersion):
      hasClosedTribalApparel55(kind)?drawClosedTribalApparel55(kind,made.pawn,apparelEnvironment!,random,w.schemaVersion):
      hasPirateApparel571(kind)?drawPirateApparel571(kind,made.pawn,apparelEnvironment!,random,w.schemaVersion):[];
    for(const {item,maximum,apparel,wearable} of wearing){
      const apparelId=made.nextId++;
      if(!wearable)continue;
      const localMaximum=apparelMaximum525(item,apparel);
      if(localMaximum!==maximum)apparel.hitPoints=Math.max(1,Math.min(localMaximum,roundToInt(Math.fround(apparel.hitPoints/maximum*localMaximum))));
      made.piles.push({id:apparelId,kind:'apparel',item,quantity:1,owner:{type:'apparel',pawnId:id},apparel});
    }
  }else for(const item of made.piles)if(item.apparel)Object.assign(item.apparel,drawAssistGearState490(kind,item.apparel.hitPoints,rationDraw));
  // Schema 571: inventoryOptions precede the food (GenerateInventoryFor):
  // the skip test, then the single sub-option's own zero skip chance.
  const inventory:MaterialPile[]=[];
  const skip=w.schemaVersion>=PIRATE_WEAPONS_SCHEMA_571?MEDICINE_SKIP_571[kind]:undefined;
  if(skip!==undefined&&Math.fround(rationDraw())>=Math.fround(skip)){
    rationDraw();
    inventory.push({id:0,kind:ITEM_DEFINITIONS.medicine.kind,item:'medicine',quantity:1,owner:{type:'inventory',pawnId:id},...freshRot('medicine',w.tick)});
  }
  const weaponIndex=made.piles.findIndex(item=>item.owner.type==='equipment');
  const ration=makeAssistRation490(kind,id,0,w.tick,rationDraw);
  if(ration)inventory.push(ration);
  // Schema 574: GiveCombatEnhancingDrugs closes GenerateInventoryFor.
  if(w.schemaVersion>=RAIDER_GEAR_SCHEMA_574)drawCombatDrugs574(w,made.pawn,core,random574,inventory);
  if(inventory.length){
    // The local gear constructor has no weapon-stream draw; reserve the
    // real inventory Things before its weapon, matching GenerateGearFor order.
    const first=weaponIndex<0?made.nextId:made.piles[weaponIndex]!.id;
    inventory.forEach((item,i)=>{item.id=first+i;});
    if(weaponIndex<0)made.piles.push(...inventory);
    else {for(let i=weaponIndex;i<made.piles.length;i++)made.piles[i]!.id+=inventory.length;made.piles.splice(weaponIndex,0,...inventory);}
    made.nextId+=inventory.length;
  }
  if(closedWeapon){
    const capable=pawnBody(made.pawn).capacities.manipulation>0&&violentWorkRefusal(made.pawn)===undefined;
    const canUseRanged=backgroundSkillRefusal(made.pawn,'shooting')===undefined;
    let selected:WeaponItem|undefined;
    if(capable&&w.schemaVersion>=PIRATE_WEAPONS_SCHEMA_571&&hasPirateWeaponSet571(kind))selected=drawPirateWeapon571(kind,rationDraw,canUseRanged);
    else if(capable&&isRaidKind331(kind)&&hasClosedTribalWeaponSet491(kind))selected=drawClosedTribalWeapon491(kind,rationDraw,canUseRanged);
    else if(capable&&isRaidKind331(kind)&&hasClosedOutlanderWeaponSet492(kind))selected=drawClosedOutlanderWeapon492(kind,rationDraw,canUseRanged);
    else if(capable&&mercenaryWeapon)selected=drawClosedMercenaryWeapon495(rationDraw,canUseRanged);
    // Tribal_Trader inherits Tribal_Hunter's weapon; Town_Trader's Gun money is the councilman's 200.
    else if(capable&&isTraderKind575(kind))selected=kind==='tribal-trader'?drawClosedTribalWeapon491('tribal-hunter',rationDraw,canUseRanged):drawClosedOutlanderWeapon492('town-councilman',rationDraw,canUseRanged);
    else if(capable&&basicWeapon&&hasClosedBasicWeaponSet502(kind))selected=drawClosedBasicWeapon502(kind,rationDraw,canUseRanged);
    if(selected)made.piles.push({id:made.nextId++,kind:'weapon',item:selected,quantity:1,owner:{type:'equipment',pawnId:id},weapon:newWeaponState(selected)});
  }else if(nativeApparel&&roleWeapon)made.piles.push({id:made.nextId++,kind:'weapon',item:roleWeapon,quantity:1,owner:{type:'equipment',pawnId:id},weapon:newWeaponState(roleWeapon)});
  for(const item of made.piles)if(item.weapon){
    // Clubs (BaseMeleeWeapon_Blunt), grenades and single-use launchers have
    // no CompQuality; from schema 571 any such drawn weapon skips that draw.
    const club=isNeolithicWeapon403(item.item)&&neolithicWeapon403(item.item).family==='club';
    const hasQuality=w.schemaVersion>=PIRATE_WEAPONS_SCHEMA_571?!club&&!QUALITYLESS_571.has(item.item):!(basicWeapon&&club);
    Object.assign(item.weapon,drawAssistGearState490(kind,item.weapon.hitPoints,rationDraw,hasQuality));
    // PawnWeaponGenerator tests Value even with zero chance. The closed
    // tribal/town kinds inherit zero; the mercenary branch uses 0.2.
    // Schema 571: each pirate-faction kind has its own chance; only a
    // biocodable weapon (CompBiocodable) takes the code.
    const pirateChance=w.schemaVersion>=PIRATE_WEAPONS_SCHEMA_571?PIRATE_BIOCODE_CHANCE_571[kind]:undefined;
    if(closedWeapon||pirateChance!==undefined){
      const code=Math.fround(rationDraw());
      if(pirateChance!==undefined?code<Math.fround(pirateChance)&&weaponCanBeBiocoded495(item.item):mercenaryWeapon&&code<Math.fround(.2))
        item.weapon.biocode495={pawnId:id,label:made.pawn.name};
    }
    // Schema 570: CompQuality.SetQuality(…, ArtGenerationContext.Outsider):
    // an Excellent weapon of another faction is art, untitled by a tale and
    // without an author (CompArt.InitializeArt with a taleless reference).
    if(w.schemaVersion>=RAIDER_CORE_GEAR_SCHEMA_570&&weaponBecomesArt561(w.schemaVersion,item.item,item.weapon.quality))
      item.weapon.art561={inscription391:outsiderArtInscription570(w.seed,item.id)};
  }
}
