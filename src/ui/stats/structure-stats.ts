/** Statistics of a building, read from the functions the simulation applies.
 * `world` is absent for a building of the catalogue (Architect): only what
 * does not depend on a place is then shown. */
import {bedImmunityFactor,bedSurgeryFactor,bedTendOffset} from '../../sim/hospital-medical-stats.ts';
import {isAnimalFurnitureKind440} from '../../sim/animal-beds-440.ts';
import {isBedKind} from '../../sim/bed-kinds.ts';
import {clearShotSegment} from '../../sim/combat-space.ts';
import {coverBase} from '../../sim/combat-report.ts';
import {STRUCTURE_SHOT_FILL} from '../../sim/combat-content.ts';
import {captureWorldShotGrid} from '../../sim/combat-world.ts';
import {constructionRecipe,constructionSkillRequired} from '../../sim/construction-materials.ts';
import {tailoringTemperatureFactor} from '../../sim/crafting-quality.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {doorOpenTicks,isPassageDoor} from '../../sim/door-rules.ts';
import {QUALITY_LABELS} from '../../sim/equipment-rules.ts';
import {FURNITURE_MATERIALS,bedRestEffectiveness,comfortForStructure,furnitureBeautyFactor311,isFurnitureMaterial,isFurnitureQuality,seatComfort} from '../../sim/furniture-stats.ts';
import {ITEM_DEFINITIONS} from '../../sim/items.ts';
import {isJoyTableKind354,joyTableGainFactor354} from '../../sim/joy-tables-354.ts';
import {turretProfile} from '../../sim/mini-turret.ts';
import {isGunTurret406} from '../../sim/autocannon-406.ts';
import {powerDemand,powerPotential,isPowerTrader} from '../../sim/power-rules.ts';
import {stationRecipes} from '../../sim/production-recipes.ts';
import {benchSpeedFactor} from '../../sim/research.ts';
import {structureBeauty} from '../../sim/room-beauty.ts';
import {structureRoomMarketValue} from '../../sim/room-market-value.ts';
import {spikeTrapMeleeDamage} from '../../sim/spike-trap-impact.ts';
import {TemperatureView} from '../../sim/temperature.ts';
import {structureFlammability,structureMaxHp} from '../../sim/thing-damage-rules.ts';
import {toolCabinetWorkSpeedOffset355} from '../../sim/tool-cabinet-355.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../../sim/types.ts';
import {WorkEnvironmentCache} from '../../sim/work-environment.ts';
import {rangedProfileStats,recipeStations} from './item-stats.ts';
import {StatExplanation,factorText,formatStat,signedText,simpleStat,sortStats,textStat,type StatCategory,type StatEntry,type StatFormat} from './stat-model.ts';

const environments=new WorkEnvironmentCache();
export const isWorkTable=(s:Pick<Structure,'kind'>):boolean=>stationRecipes(s).some(recipe=>recipeStations(recipe).includes(s.kind));
const isResearchBench=(s:Pick<Structure,'kind'>):boolean=>s.kind==='research-bench'||s.kind==='hi-tech-research-bench';

/** Quality compared with normal quality and material with its Core factor,
 * both on the function the simulation applies. */
function thingStat(s:Structure,id:string,category:StatCategory,priority:number,label:string,format:StatFormat,description:string,read:(s:Structure)=>number,material?:number,offset=0):StatEntry {
  const raw=read(s),quality=isFurnitureQuality(s.quality)?s.quality:undefined,normal=quality?read({...s,quality:'normal'}):raw,value=formatStat(raw,format),text=new StatExplanation(description);
  const base=material?(normal-offset)/material:normal;
  text.line(`Valeur de base : ${formatStat(base,format)}`);
  if(s.material&&material&&material!==1)text.line(`Matière (${ITEM_DEFINITIONS[s.material].label}) : ${factorText(material)}`);
  if(s.material&&offset)text.line(`Matière (${ITEM_DEFINITIONS[s.material].label}) : ${signedText(offset,format)}`);
  if(quality&&normal&&raw!==normal)text.line(`Qualité (${QUALITY_LABELS[quality]}) : ${factorText(raw/normal)}`);
  return {id,category,priority,label,raw,value,explanation:String(text.final(value))};
}
function comfort(world:World|undefined,s:Structure):number {
  if(!world)return isBedKind(s.kind)?comfortForStructure({structures:[]},s):seatComfort(s);
  let grid:ReturnType<typeof captureWorldShotGrid>|undefined;
  // The same query as the comfort need (wellbeing.ts), sight read only when a
  // facility is close enough to matter.
  return comfortForStructure({structures:world.structures,cellsOf:other=>footprintCells(other as unknown as Structure),lineOfSight:(from,to)=>clearShotSegment(grid??=captureWorldShotGrid(world),from,to)},s);
}

export function structureStats(world:World|undefined,s:Structure,version:number=world?.schemaVersion??SCHEMA_VERSION):StatEntry[] {
  const out:StatEntry[]=[],m=isFurnitureMaterial(s.material)?FURNITURE_MATERIALS[s.material]:undefined;
  const value=structureRoomMarketValue(s);
  if(value)out.push(thingStat(s,'MarketValue','BasicsImportant',2510,'Valeur marchande','money','Valeur de ce bâtiment dans la richesse de la colonie et de la pièce.',structureRoomMarketValue));
  if(isFurnitureQuality(s.quality))out.push(textStat('Quality','BasicsNonPawnImportant',99999,'Qualité',QUALITY_LABELS[s.quality],'La qualité dépend de l’adresse de l’artisan et de la chance. Elle change la valeur, l’efficacité, la beauté et le confort selon l’objet.'));
  const maximum=structureMaxHp(s,version);
  if(maximum){
    const left=Math.max(0,maximum-(s.damage??0)),text=new StatExplanation('Points de vie actuels et maximum. À zéro, le bâtiment est détruit. Un ouvrier ayant le travail Construction le répare dans la zone résidentielle.');
    const base=m?maximum/m.hitPointsFactor:maximum;
    // The base is only shown when it is the whole number the material multiplies.
    if(m&&m.hitPointsFactor!==1&&Math.abs(Math.round(base)*m.hitPointsFactor-maximum)<1)text.line(`Valeur de base : ${Math.round(base)}`).line(`Matière (${ITEM_DEFINITIONS[s.material!].label}) : ${factorText(m.hitPointsFactor)}`).final(String(maximum));
    out.push({id:'HitPoints',category:'BasicsNonPawnImportant',priority:99998,label:'Points de vie',raw:left,value:`${left} / ${maximum}`,explanation:String(text)});
  }
  out.push(simpleStat('Flammability','Basics',3000,'Inflammabilité',structureFlammability(s),'percent','Facilité avec laquelle le bâtiment prend feu et force avec laquelle il brûle. À 0 %, il ne brûle pas.'));
  const beauty=structureBeauty(s,version);
  if(beauty)out.push(thingStat(s,'Beauty','BasicsNonPawn',3000,'Beauté','integer','Effet de ce bâtiment sur la beauté de ce qui l’entoure et sur l’humeur de ceux qui le voient.',other=>structureBeauty(other,version),beauty>0&&m?furnitureBeautyFactor311(s.material!,version):undefined,beauty>0?m?.beautyOffset:0));
  const recipe=constructionRecipe(s);
  if(recipe?.coreWork){
    const text=new StatExplanation('Quantité de travail nécessaire pour construire, avant la vitesse de l’ouvrier.');
    if(m&&(m.workFactor!==1||m.workOffset)){const base=(recipe.coreWork-m.workOffset)/m.workFactor;if(Math.abs(base-Math.round(base))<.01){text.line(`Valeur de base : ${formatStat(base,'work')}`);text.line(`Matière (${ITEM_DEFINITIONS[s.material!].label}) : ${factorText(m.workFactor)}`);if(m.workOffset)text.line(`Matière (${ITEM_DEFINITIONS[s.material!].label}) : +${formatStat(m.workOffset,'work')}`);}}
    out.push({id:'WorkToBuild',category:'Building',priority:3101,label:'Travail de construction',raw:recipe.coreWork,value:formatStat(recipe.coreWork,'work'),explanation:String(text.final(formatStat(recipe.coreWork,'work')))});
  }
  if(recipe?.ingredients.length)out.push(textStat('ResourcesToMake','Building',4405,'Ressources nécessaires',recipe.ingredients.map(i=>`${ITEM_DEFINITIONS[i.item].label} ×${i.quantity}`).join(', '),'Matériaux consommés par la construction.'));
  const skill=constructionSkillRequired(s.kind,version);
  if(skill)out.push(simpleStat('SkillRequiredToBuild','Building',1100,'Construction minimale',skill,'integer','Niveau de Construction en dessous duquel une personne ne peut pas construire ce bâtiment.'));
  const fill=STRUCTURE_SHOT_FILL[s.kind],full=fill>.99;
  if(fill>0)out.push(simpleStat('CoverEffectiveness','Building',2000,'Efficacité de l’abri',coverBase({fill:Math.min(1,fill),full} as Parameters<typeof coverBase>[0]),'percent','Chance que cet obstacle arrête un tir quand une personne s’abrite juste derrière. L’angle et la distance du tireur la réduisent.'));
  const bed=isBedKind(s.kind)||isAnimalFurnitureKind440(s.kind),ease=comfort(world,s);
  if(ease)out.push(thingStat(s,'Comfort','BasicsNonPawn',3000,'Confort','percent','Confort que donne ce meuble à celui qui l’utilise. Le besoin de confort monte vers cette valeur.',other=>comfort(world,other)));
  if(bed){
    out.push(thingStat(s,'BedRestEffectiveness','Building',4000,'Efficacité du repos','percent','Vitesse à laquelle on se repose dans ce lit.',bedRestEffectiveness,m?.restFactor));
    if(isBedKind(s.kind)){
      const immunity=bedImmunityFactor(s,world),surgery=bedSurgeryFactor(s,world),tend=bedTendOffset(s,world);
      if(immunity!==1)out.push(simpleStat('ImmunityGainSpeedFactor','Building',4000,'Vitesse d’immunité',immunity,'percent','Multiplicateur de la vitesse à laquelle un patient couché ici développe une immunité.'));
      if(surgery!==1)out.push(simpleStat('SurgerySuccessChanceFactor','Building',4100,'Réussite chirurgicale',surgery,'percent','Multiplicateur de la chance de réussite d’une opération faite ici.'));
      if(tend)out.push({...simpleStat('MedicalTendQualityOffset','Building',2000,'Qualité des soins',tend,'percent','Qualité ajoutée aux soins donnés à un patient couché ici.'),value:signedText(tend,'percent')});
    }
  }
  // Building_Door.TicksToOpenNow = 45 / DoorOpenSpeed Core ticks.
  if(isPassageDoor(s.kind)){const ticks=doorOpenTicks(s)*10;if(ticks>0)out.push(simpleStat('DoorOpenSpeed','Building',3102,'Vitesse d’ouverture',45/ticks,'percent','Vitesse à laquelle une personne ouvre cette porte. Elle attend devant pendant ce temps.'));}
  const damage=s.kind==='spike-trap'?spikeTrapMeleeDamage(s.material):undefined;
  if(damage!==undefined)out.push(simpleStat('TrapMeleeDamage','Building',5001,'Dégâts du piège',damage,'integer','Dégâts moyens de ce piège, partagés entre cinq coups dont chacun varie de 80 à 120 %.',100),
    simpleStat('TrapArmorPenetration','Building',3000,'Pénétration d’armure',damage/5*.015,'percent','Part de la protection que chaque coup du piège ignore, en moyenne.'));
  if(isGunTurret406(s.kind))out.push(...rangedProfileStats(turretProfile(s.kind)));
  const demand=powerDemand(s,world);
  if(demand>0)out.push(simpleStat('PowerConsumption','Building',5000,'Consommation électrique',demand,'watts','Puissance consommée quand le bâtiment fonctionne.'));
  if(isPowerTrader(s.kind)&&(world||s.kind!=='watermill-generator')){const power=powerPotential(s,world);if(power>0)out.push(simpleStat('PowerPlantMaxPowerOutput','Building',1000,'Production électrique maximale',power,'watts','Puissance que ce générateur peut fournir au plus, ici.'));}
  if(isJoyTableKind354(s.kind))out.push(thingStat(s,'JoyGainFactor','Building',4010,'Divertissement','percent','Multiplicateur du loisir gagné en utilisant ce meuble.',other=>joyTableGainFactor354(s.kind as Parameters<typeof joyTableGainFactor354>[0],other.quality)));
  if(isWorkTable(s))out.push(workTable(world,s));
  if(isResearchBench(s)&&world)out.push(researchBench(world,s));
  return sortStats(out);
}
/** StatDef WorkTableWorkSpeedFactor with its StatParts, as production uses it.
 * The light on the worker counts in the worker's own speed. */
function workTable(world:World|undefined,s:Structure):StatEntry {
  const text=new StatExplanation('Multiplicateur de la vitesse de tout travail fait à ce poste. L’éclairage compte dans la vitesse de l’ouvrier.');
  if(!world){
    const base=s.kind==='campfire'||s.kind==='crafting-spot'||s.kind==='tailor-bench'?.5:1;
    return {id:'WorkTableWorkSpeedFactor',category:'Building',priority:3000,label:'Vitesse de travail',raw:base,value:formatStat(base,'percent'),explanation:String(text.final(formatStat(base,'percent')))};
  }
  const offset=toolCabinetWorkSpeedOffset355(world,s),p=environments.read(world).production(s,s,true,offset),warmth=new TemperatureView(world).at(world,s),temperature=tailoringTemperatureFactor(warmth),raw=p.total*temperature;
  text.line(`Valeur de base : ${formatStat(p.station-(p.station>offset?offset:0),'percent')}`);
  if(offset)text.line(`Armoires à outils : ${signedText(offset,'percent')}`);
  if(p.outdoors!==1)text.line(`À l’extérieur : ${factorText(p.outdoors)}`);
  if(p.roomRole!==1)text.line(`Dans une pièce d’un autre rôle : ${factorText(p.roomRole)}`);
  if(temperature!==1)text.line(`Température (${formatStat(warmth,'temperature')}) : ${factorText(temperature)}`);
  return {id:'WorkTableWorkSpeedFactor',category:'Building',priority:3000,label:'Vitesse de travail',raw,value:formatStat(raw,'percent'),explanation:String(text.final(formatStat(raw,'percent')))};
}
function researchBench(world:World,s:Structure):StatEntry {
  const warmth=new TemperatureView(world).at(world,s),temperature=tailoringTemperatureFactor(warmth),bench=benchSpeedFactor(world,s,environments.read(world)),raw=Math.max(.25,bench*temperature);
  const text=new StatExplanation('Multiplicateur de la vitesse des recherches faites à ce banc.').line(`Banc, analyseur, bibliothèques, propreté et rôle de la pièce : ${formatStat(bench,'percent')}`);
  if(temperature!==1)text.line(`Température (${formatStat(warmth,'temperature')}) : ${factorText(temperature)}`);
  return {id:'ResearchSpeedFactor',category:'Building',priority:1000,label:'Vitesse de recherche',raw,value:formatStat(raw,'percent'),explanation:String(text.final(formatStat(raw,'percent')))};
}
