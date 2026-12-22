/** Statistics of a thing that can be carried: weapons, apparel, materials,
 * food, medicine and the rest. Values come from the functions the simulation
 * applies; the quality and wear lines compare the same function on the same
 * object in normal quality and undamaged, so they cannot diverge from it. */
import {APPAREL_MATERIAL_DEFINITIONS,apparelDefinition,apparelHitPointsMaximum525,apparelInsulation,apparelMaterial,armorPiece,isApparelItem,isApparelMaterial,newApparelState} from '../../sim/apparel-rules.ts';
import {BODY_PARTS} from '../../sim/body-definition.ts';
import {DETERIORATION_RATES} from '../../sim/deterioration-content.ts';
import {QUALITY_LABELS,isRangedWeaponItem,isWeaponItem,newWeaponState,weaponMeleeQualityFactor,type WeaponQuality} from '../../sim/equipment-rules.ts';
import {rawFoodPoisonChance} from '../../sim/food-poisoning.ts';
import {FURNITURE_MATERIALS,furnitureBeautyFactor311,isFurnitureMaterial} from '../../sim/furniture-stats.ts';
import {ITEM_DEFINITIONS,type ItemId} from '../../sim/items.ts';
import {MEDICINES,isMedicine} from '../../sim/medicine-rules.ts';
import {weaponMeleeTools,type MeleeTool} from '../../sim/melee-statistics.ts';
import {PRODUCTION_RECIPES,isRecipeProduct,recipeHasProducts,stationRecipes,type ProductionRecipe} from '../../sim/production-recipes.ts';
import {rangedWeaponProfile} from '../../sim/ranged-statistics.ts';
import {pileDamage,pileFlammability,pileMaxHp} from '../../sim/thing-damage-rules.ts';
import {SHIELD_BELT_396,maxShieldEnergy396,shieldRechargePerTick396} from '../../sim/shield-belt-content-396.ts';
import {tradeCatalogueEntry} from '../../sim/trade-catalogue.ts';
import {isMinifiedTree} from '../../sim/tree-transfer-state.ts';
import {physicalTravelUnitMass} from '../../sim/tree-transfer-mass.ts';
import {pileMarketValue} from '../../sim/trade-prices.ts';
import {buildingLabels} from '../building-labels.ts';
import {SCHEMA_VERSION,type MaterialPile,type StructureKind} from '../../sim/types.ts';
import {STRUCTURE_DEFINITIONS} from '../../sim/definitions.ts';
import {isStove} from '../../sim/food-workstations.ts';
import {meleeToolAverages} from './melee-averages.ts';
import {StatExplanation,factorText,formatStat,simpleStat,sortStats,textStat,type StatCategory,type StatEntry,type StatFormat} from './stat-model.ts';

/** An object of the definition alone (Architect, bills, research): normal
 * quality, undamaged, one unit. */
export function sampleItem(item:ItemId):MaterialPile {
  const definition=ITEM_DEFINITIONS[item],pile={id:0,item,kind:definition.kind,quantity:1,owner:{type:'ground',x:0,z:0}} as MaterialPile;
  if(isWeaponItem(item))pile.weapon=newWeaponState(item);
  if(isApparelItem(item))pile.apparel=newApparelState(item);
  return pile;
}
const qualityOf=(pile:MaterialPile):WeaponQuality|undefined=>pile.weapon?.quality??pile.apparel?.quality??pile.book?.quality;
/** The same object in normal quality. */
const normal=(pile:MaterialPile):MaterialPile=>({...pile,...pile.weapon?{weapon:{...pile.weapon,quality:'normal' as const}}:{},...pile.apparel?{apparel:{...pile.apparel,quality:'normal' as const}}:{},...pile.book?{book:{...pile.book,quality:'normal' as const}}:{}});
/** The same garment, never worn by a corpse. */
const worn=(pile:MaterialPile):MaterialPile=>{if(!pile.apparel?.corpseWear284)return pile;const {corpseWear284,...apparel}=pile.apparel;void corpseWear284;return {...pile,apparel};};
const intact=(pile:MaterialPile):MaterialPile=>{const {damage,...rest}=pile;void damage;return {...rest,...pile.weapon?{weapon:{...pile.weapon,hitPoints:pileMaxHp(pile)}}:{},...pile.apparel?{apparel:{...pile.apparel,hitPoints:apparelHitPointsMaximum525(pile)}}:{}};};

/** One statistic read by a function of the pile, explained by the same
 * function on the normal-quality pile. */
function qualityStat(pile:MaterialPile,id:string,category:StatCategory,priority:number,label:string,format:StatFormat,description:string,read:(pile:MaterialPile)=>number,notes:readonly string[]=[]):StatEntry {
  const raw=read(pile),base=read(normal(pile)),quality=qualityOf(pile),value=formatStat(raw,format),text=new StatExplanation(description);
  text.line(`Valeur de base : ${formatStat(base,format)}`);for(const note of notes)text.line(note);
  if(quality&&base&&raw!==base)text.line(`Qualité (${QUALITY_LABELS[quality]}) : ${factorText(raw/base)}`);
  return {id,category,priority,label,raw,value,explanation:String(text.final(value))};
}
function marketValue(pile:MaterialPile,version:number):StatEntry|undefined {
  const raw=pileMarketValue(pile,version);if(raw===undefined)return;
  const clean=worn(intact(normal(pile)));
  const base=pileMarketValue(clean,version),fresh=pileMarketValue(intact(pile),version),text=new StatExplanation('Valeur de cet objet pour un marchand. Le prix réel dépend aussi du négociateur, de l’acheteur et de la relation avec sa faction.');
  if(base!==undefined){
    text.line(`Valeur de base : ${formatStat(base,'money')}`);
    const quality=qualityOf(pile),withQuality=pileMarketValue(worn(intact(pile)),version);
    if(quality&&withQuality!==undefined&&withQuality!==base)text.line(`Qualité (${QUALITY_LABELS[quality]}) : ${factorText(withQuality/base)}`);
    if(pile.apparel?.corpseWear284&&withQuality&&fresh!==undefined&&fresh!==withQuality)text.line(`Porté par un mort : ${factorText(fresh/withQuality)}`);
    if(fresh&&raw!==fresh)text.line(`État (${pileMaxHp(pile)-pileDamage(pile)} / ${pileMaxHp(pile)}) : ${factorText(raw/fresh)}`);
  }
  return {id:'MarketValue',category:'BasicsImportant',priority:2510,label:'Valeur marchande',raw,value:formatStat(raw,'money'),explanation:String(text.final(formatStat(raw,'money')))};
}
/** Recovering a material from an object is not making it. */
export const RECOVERY=/^(smelt|smash|shred|burn|destroy|cremate|butcher)-/;
/** Recipes whose product is this item (StatDrawEntry « Créé à »). */
export const recipesFor=(item:ItemId):ProductionRecipe[]=>(Object.keys(PRODUCTION_RECIPES) as ProductionRecipe[]).filter(recipe=>recipeHasProducts(recipe)&&!RECOVERY.test(recipe)&&isRecipeProduct(recipe,item));
/** The buildings whose bills offer a recipe, read once from their lists. */
let stations:Map<ProductionRecipe,StructureKind[]>|undefined;
export function recipeStations(recipe:ProductionRecipe):readonly StructureKind[] {
  if(!stations){
    stations=new Map();
    for(const kind of Object.keys(STRUCTURE_DEFINITIONS) as StructureKind[]){
      const list=stationRecipes({kind});
      // The list of any other building falls back on the campfire's.
      if(!list.some(entry=>PRODUCTION_RECIPES[entry]?.station===kind)&&!isStove(kind))continue;
      for(const entry of list){const known=stations.get(entry);if(known)known.push(kind);else stations.set(entry,[kind]);}
    }
  }
  return stations.get(recipe)??[PRODUCTION_RECIPES[recipe].station];
}

type RangedProfile=NonNullable<ReturnType<typeof rangedWeaponProfile>>;
/** The profile a shot is resolved with, for a weapon (against its normal
 * quality) or for the gun of a turret. */
export function rangedProfileStats(now:RangedProfile,base:RangedProfile=now,quality?:WeaponQuality):StatEntry[] {
  const out:StatEntry[]=[];
  const add=(id:string,priority:number,label:string,format:StatFormat,description:string,read:(p:RangedProfile)=>number)=>{
    const raw=read(now),from=read(base),value=formatStat(raw,format),text=new StatExplanation(description).line(`Valeur de base : ${formatStat(from,format)}`);
    if(quality&&from&&raw!==from)text.line(`Qualité (${QUALITY_LABELS[quality]}) : ${factorText(raw/from)}`);
    out.push({id,category:'Weapon_Ranged',priority,label,raw,value,explanation:String(text.final(value))});
  };
  add('Damage',5500,'Dégâts','integer','Dégâts d’un projectile qui touche, avant la protection de la cible.',p=>p.damage);
  if(now.burst)out.push(simpleStat('BurstShotCount','Weapon_Ranged',5391,'Tirs par rafale',now.burst.shots,'integer','Nombre de projectiles tirés à la suite après chaque visée.'),
    simpleStat('BurstFireRate','Weapon_Ranged',5395,'Cadence de rafale',3600/now.burst.ticksBetween,'integer','Projectiles par minute pendant la rafale.'));
  add('ArmorPenetration',5400,'Pénétration d’armure','percent','Part de la protection de la cible que le projectile ignore.',p=>p.armorPenetration);
  if(now.stoppingPower)add('StoppingPower',5402,'Puissance d’arrêt','float1','Une cible dont la taille ne dépasse pas cette valeur est ralentie par l’impact.',p=>p.stoppingPower);
  add('Range',5390,'Portée','cells','Distance maximale de tir, en cases.',p=>p.range);
  for(const [index,id,label,distance] of [[0,'AccuracyTouch','Précision (à bout portant)',3],[1,'AccuracyShort','Précision (courte)',12],[2,'AccuracyMedium','Précision (moyenne)',25],[3,'AccuracyLong','Précision (longue)',40]] as const)
    add(id,5110-index,label,'percent',`Chance de toucher propre à l’arme à ${distance} cases. Elle se multiplie par la précision du tireur.`,p=>p.accuracy[index]!);
  add('RangedWeapon_Cooldown',5106,'Récupération','seconds','Temps nécessaire après chaque tir ou chaque rafale avant de viser de nouveau.',p=>p.cooldownCoreTicks/60);
  if(now.warmupCoreTicks)add('WarmupTime',3555,'Temps de visée','seconds','Temps de visée de l’arme avant chaque tir ou chaque rafale. Le tireur le modifie ensuite.',p=>p.warmupCoreTicks/60);
  return out;
}
function rangedStats(pile:MaterialPile):StatEntry[] {
  if(!isRangedWeaponItem(pile.item)||!pile.weapon)return [];
  const now=rangedWeaponProfile(pile.item,pile.weapon.quality),base=rangedWeaponProfile(pile.item,'normal');
  return now?rangedProfileStats(now,base,pile.weapon.quality):[];
}
/** Core VerbProperties.AdjustedMeleeSelectionWeight of a weapon alone. */
const weaponWeights=(tools:readonly MeleeTool[]):MeleeTool[]=>tools.map(t=>({...t,weight:t.damage*t.damage}));
function meleeStats(pile:MaterialPile,version:number):StatEntry[] {
  if(!isWeaponItem(pile.item)||!pile.weapon)return [];
  const averages=(p:MaterialPile)=>meleeToolAverages(weaponWeights(weaponMeleeTools(version,p.item,p.weapon!.quality))),now=averages(pile);
  if(!now.cooldown)return [];
  const factor=weaponMeleeQualityFactor(pile.weapon.quality);
  return [
    qualityStat(pile,'MeleeWeapon_AverageDPS','Weapon_Melee',5010,'Dégâts de mêlée par seconde','float2','Dégâts moyens par seconde des attaques de cette arme, sans compter la chance de toucher, l’esquive ni la protection de la cible.',p=>{const a=averages(p);return a.damage/a.cooldown;},[`Attaques :\n${now.lines.map(l=>`    ${l}`).join('\n')}`]),
    qualityStat(pile,'MeleeWeapon_AverageArmorPenetration','Weapon_Melee',5009,'Pénétration d’armure en mêlée','percent','Part de la protection que ces attaques ignorent, en moyenne.',p=>averages(p).penetration),
    ...factor===1?[]:[simpleStat('MeleeWeapon_DamageMultiplier','Weapon_Melee',5008,'Multiplicateur de dégâts',factor,'percent',`Multiplicateur des dégâts de mêlée dû à la qualité (${QUALITY_LABELS[pile.weapon.quality]}).`,1)],
  ];
}
function apparelStats(pile:MaterialPile):StatEntry[] {
  if(!isApparelItem(pile.item)||!pile.apparel)return [];
  const d=apparelDefinition(pile),material=apparelMaterial(pile),out:StatEntry[]=[],notes=material&&isApparelMaterial(material)?[`Matière comprise dans la base : ${APPAREL_MATERIAL_DEFINITIONS[material].label}`]:[];
  for(const [type,id,priority,label,text] of [['sharp','ArmorRating_Sharp',100,'Protection (tranchant)','les coups tranchants, les perforations et les balles'],['blunt','ArmorRating_Blunt',99,'Protection (contondant)','les chocs'],['heat','ArmorRating_Heat',98,'Protection (chaleur)','les brûlures']] as const)
    if(d.ratings[type])out.push(qualityStat(pile,id,'Apparel',priority,label,'percent1',`Protection de cette pièce contre ${text}. Un nombre au hasard entre 0 et 100 lui est comparé, après la pénétration de l’attaque : sous la moitié de la protection, le coup est arrêté ; sous la protection, ses dégâts sont réduits de moitié. Le plafond est de 200 %.`,p=>armorPiece(p).ratings[type],notes));
  if(d.coldInsulation)out.push(qualityStat(pile,'Insulation_Cold','Apparel',90,'Isolation (froid)','temperatureOffset','Baisse de la température confortable minimale de la personne qui porte ce vêtement.',p=>-apparelInsulation(p).cold,notes));
  if(d.heatInsulation)out.push(qualityStat(pile,'Insulation_Heat','Apparel',89,'Isolation (chaleur)','temperatureOffset','Hausse de la température confortable maximale de la personne qui porte ce vêtement.',p=>apparelInsulation(p).heat,notes));
  out.push(simpleStat('EquipDelay','Apparel',50,'Temps d’habillage',d.equipTicks*10/60,'seconds','Temps nécessaire pour mettre ou retirer cette pièce.'));
  if(pile.item===SHIELD_BELT_396.item)out.push(
    qualityStat(pile,'EnergyShieldEnergyMax','Apparel',70,'Énergie maximale du bouclier','percent','Énergie que le bouclier peut contenir. Plus il en a, plus il absorbe de dégâts avant de céder.',p=>maxShieldEnergy396(qualityOf(p)??'normal')),
    qualityStat(pile,'EnergyShieldRechargeRate','Apparel',69,'Recharge du bouclier','percentPerSecond','Énergie regagnée par seconde tant que le bouclier n’a pas cédé.',p=>shieldRechargePerTick396(qualityOf(p)??'normal')*60));
  const layers={skin:'Peau',middle:'Couche moyenne',shell:'Couche extérieure',belt:'Ceinture',headgear:'Tête',eyes:'Yeux'} as Readonly<Record<string,string>>;
  out.push(textStat('Covers','Apparel',2750,'Parties couvertes',d.coverage.parts.length?d.coverage.parts.map(part=>BODY_PARTS[part].label).join(', '):'Aucune partie','Parties du corps protégées par cette pièce.'),
    textStat('Layer','Apparel',2751,'Couche',d.coverage.layers.map(l=>layers[l]??l).join(', '),'Deux pièces qui couvrent la même partie sur la même couche ne se portent pas ensemble.'));
  if(d.moveOffset)out.push(simpleStat('EquippedMoveSpeed','EquippedStatOffsets',2500,'Vitesse de déplacement',d.moveOffset,'speed','Changement de la vitesse de marche de la personne qui porte cette pièce.'));
  return out;
}
/** Core StuffStatFactors and StuffStatOffsets of a material. */
function stuffStats(item:ItemId):StatEntry[] {
  const out:StatEntry[]=[];
  if(isApparelMaterial(item)){
    const d=APPAREL_MATERIAL_DEFINITIONS[item];
    for(const [type,id,priority,label] of [['sharp','StuffPower_Armor_Sharp',4510,'Protection (tranchant)'],['blunt','StuffPower_Armor_Blunt',4509,'Protection (contondant)'],['heat','StuffPower_Armor_Heat',4508,'Protection (chaleur)']] as const)
      out.push(simpleStat(id,'StuffStatFactors',priority,label,d.armor[type],'percent','Protection donnée par cette matière. Chaque vêtement n’en reçoit qu’une part, selon sa coupe.'));
    if(d.coldInsulation)out.push(simpleStat('StuffPower_Insulation_Cold','StuffStatFactors',4507,'Isolation (froid)',-d.coldInsulation,'temperatureOffset','Isolation donnée par cette matière. Chaque vêtement n’en reçoit qu’une part, selon sa coupe.'));
    if(d.heatInsulation)out.push(simpleStat('StuffPower_Insulation_Heat','StuffStatFactors',4506,'Isolation (chaleur)',d.heatInsulation,'temperatureOffset','Isolation donnée par cette matière. Chaque vêtement n’en reçoit qu’une part, selon sa coupe.'));
  }
  if(isFurnitureMaterial(item)){
    const m=FURNITURE_MATERIALS[item],beauty=furnitureBeautyFactor311(item,SCHEMA_VERSION);
    const factor=(id:string,priority:number,label:string,value:number,text:string)=>out.push({...simpleStat(id,'StuffStatFactors',priority,label,value,'percent',text),value:factorText(value)});
    factor('StuffFactor_MaxHitPoints',4400,'Points de vie',m.hitPointsFactor,'Multiplicateur des points de vie de ce qui est fait dans cette matière.');
    factor('StuffFactor_Flammability',4300,'Inflammabilité',m.flammabilityFactor,'Multiplicateur de l’inflammabilité de ce qui est fait dans cette matière.');
    factor('StuffFactor_Beauty',4200,'Beauté',beauty,'Multiplicateur de la beauté de ce qui est fait dans cette matière, quand sa beauté de base est positive.');
    factor('StuffFactor_WorkToBuild',4100,'Travail de construction',m.workFactor,'Multiplicateur du travail nécessaire pour construire dans cette matière.');
    if(m.restFactor!==1)factor('StuffFactor_BedRestEffectiveness',4000,'Efficacité du repos',m.restFactor,'Multiplicateur du repos donné par un lit fait dans cette matière.');
    if(m.beautyOffset)out.push(simpleStat('StuffOffset_Beauty','StuffStatOffsets',4200,'Beauté',m.beautyOffset,'integer','Beauté ajoutée à tout ce qui est fait dans cette matière.'));
    if(m.workOffset)out.push(simpleStat('StuffOffset_WorkToBuild','StuffStatOffsets',4100,'Travail de construction',m.workOffset,'work','Travail ajouté à chaque construction dans cette matière.'));
  }
  return out;
}

/** Every statistic of one pile, or of a definition (`sampleItem`). */
export function itemStats(pile:MaterialPile,version:number=SCHEMA_VERSION):StatEntry[] {
  const out:StatEntry[]=[],item=pile.item,definition=ITEM_DEFINITIONS[item],quality=qualityOf(pile);
  const value=marketValue(pile,version);if(value)out.push(value);
  if(quality)out.push(textStat('Quality','BasicsNonPawnImportant',99999,'Qualité',QUALITY_LABELS[quality],'La qualité dépend de l’adresse de l’artisan et de la chance. Elle change la valeur, l’efficacité, la beauté et le confort selon l’objet.'));
  const maximum=pileMaxHp(pile,version);
  if(maximum)out.push({id:'HitPoints',category:'BasicsNonPawnImportant',priority:99998,label:'Points de vie',raw:maximum-pileDamage(pile),value:`${maximum-pileDamage(pile)} / ${maximum}`,explanation:'Points de vie actuels et maximum. À zéro, l’objet est détruit. Un objet abîmé vaut moins cher.'});
  if(isMedicine(item))out.push(
    simpleStat('MedicalPotency','BasicsNonPawnImportant',4000,'Efficacité médicale',MEDICINES[item].potency,'percent','Multiplicateur de la qualité des soins et de la réussite des opérations faits avec ce remède.'),
    simpleStat('MedicalQualityMax','BasicsNonPawnImportant',4010,'Qualité maximale des soins',MEDICINES[item].maxQuality,'percent','Qualité que des soins donnés avec ce remède ne peuvent pas dépasser.'));
  if(definition.nutrition)out.push(simpleStat('Nutrition','BasicsNonPawnImportant',3000,'Nutrition',definition.nutrition/100,'float2','Valeur nutritive d’une unité. Un adulte consomme environ 1,6 par jour.'));
  const mass=pile.mechCorpse||isMinifiedTree(pile)&&!pile.innerResource?undefined:physicalTravelUnitMass(pile,version);
  if(mass!==undefined)out.push(simpleStat('Mass','Basics',1500,'Masse',mass/1000,'mass','Masse d’une unité. Elle compte dans la charge des caravanes et des capsules.'));
  out.push(simpleStat('Flammability','Basics',3000,'Inflammabilité',pileFlammability(pile),'percent','Facilité avec laquelle l’objet prend feu et force avec laquelle il brûle. À 0 %, il ne brûle pas.'));
  const trade=tradeCatalogueEntry(item,version);
  if(trade&&trade.sellPriceFactor!==1)out.push(simpleStat('SellPriceFactor','BasicsNonPawn',2509,'Multiplicateur du prix de vente',trade.sellPriceFactor,'percent','Multiplicateur appliqué au prix quand la colonie vend cet objet.'));
  const rate=(DETERIORATION_RATES as Readonly<Partial<Record<ItemId,number>>>)[item];
  if(rate)out.push(simpleStat('DeteriorationRate','BasicsNonPawn',2500,'Détérioration',rate,'perDay','Points de vie perdus par jour à l’extérieur, sans toit. La pluie l’accélère ; un intérieur couvert ou une étagère l’arrête.'));
  const poison=rawFoodPoisonChance(item);
  if(poison)out.push(simpleStat('FoodPoisonChanceFixedHuman','BasicsNonPawn',4000,'Risque d’intoxication',poison,'percent','Chance qu’une personne s’intoxique en mangeant cet aliment tel quel.'));
  const recipes=recipesFor(item);
  if(recipes.length){
    const work=recipes.filter(recipe=>(PRODUCTION_RECIPES[recipe] as {outputUnits?:number}).outputUnits===1)[0]??recipes[0]!;
    out.push(simpleStat('WorkToMake','BasicsNonPawn',3100,'Travail de fabrication',PRODUCTION_RECIPES[work].workTicks*10,'work','Quantité de travail nécessaire pour fabriquer cet objet, avant la matière et la vitesse de l’artisan.'));
    out.push(textStat('CreatedAt','BasicsNonPawn',1103,'Créé à',[...new Set(recipes.flatMap(recipe=>recipeStations(recipe).map(kind=>buildingLabels[kind])))].join(', '),'Postes de travail où cet objet se fabrique.'));
  }
  if(definition.stackLimit>1)out.push(simpleStat('StackLimit','BasicsNonPawn',1000,'Taille maximale d’une pile',definition.stackLimit,'integer','Quantité que peut contenir une seule case.'));
  out.push(...rangedStats(pile),...meleeStats(pile,version),...apparelStats(pile),...stuffStats(item));
  return sortStats(out);
}
