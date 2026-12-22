/** Statistics of a plant and of the ground of one cell. */
import {floorBeauty} from '../../sim/room-beauty.ts';
import {floraDefinition,plantNutrition} from '../../sim/biome-flora.ts';
import {coverBase} from '../../sim/combat-report.ts';
import {resourceShotFill} from '../../sim/combat-content.ts';
import {FLOOR_DEFINITIONS} from '../../sim/flooring.ts';
import {ITEM_DEFINITIONS} from '../../sim/items.ts';
import {PLANT_DEFINITIONS,berryYield,harvestProductLabel,plantFertility,plantGrowth,plantHarvestMinGrowth} from '../../sim/plants.ts';
import {floorRoomMarketValue} from '../../sim/room-market-value.ts';
import {soilFertility} from '../../sim/soil.ts';
import {resourceFlammability,resourceMaxHp} from '../../sim/thing-damage-rules.ts';
import type {Resource,Tile,World} from '../../sim/types.ts';
import {terrainSurfaceLabel,terrainSurfaceSpeed} from '../terrain-inspection.ts';
import {simpleStat,sortStats,textStat,type StatEntry} from './stat-model.ts';

export function plantStats(world:World,r:Resource):StatEntry[] {
  const out:StatEntry[]=[],maximum=resourceMaxHp(r),left=Math.max(0,maximum-(r.damage??0)),flora=floraDefinition(r),crop=(PLANT_DEFINITIONS as Readonly<Record<string,{growDays:number;minFertility:number;sensitivity:number}|undefined>>)[r.kind],facts=flora??crop;
  if(maximum)out.push({id:'HitPoints',category:'BasicsNonPawnImportant',priority:99998,label:'Points de vie',raw:left,value:`${left} / ${maximum}`,explanation:'Points de vie actuels et maximum. Une plante abîmée donne une récolte plus faible.'});
  out.push(simpleStat('Flammability','Basics',3000,'Inflammabilité',resourceFlammability(r),'percent','Facilité avec laquelle la plante prend feu et force avec laquelle elle brûle.'));
  const fill=resourceShotFill(r);
  if(fill>0)out.push(simpleStat('CoverEffectiveness','Building',2000,'Efficacité de l’abri',coverBase({fill:Math.min(1,fill),full:fill>.99} as Parameters<typeof coverBase>[0]),'percent','Chance que cet obstacle arrête un tir quand une personne s’abrite juste derrière.'));
  if(!facts)return sortStats(out);
  const growth=plantGrowth(world,r);
  out.push(simpleStat('Growth','Basics',4159,'Croissance',growth,'percent','Avancement de la croissance. Elle dépend de la lumière, de la température, de la fertilité et de l’heure.'));
  if(facts.growDays)out.push(simpleStat('GrowingTime','Basics',4158,'Durée de croissance',facts.growDays,'days','Temps de croissance dans des conditions parfaites. Les plantes se reposent la nuit : comptez presque le double.'));
  out.push(simpleStat('FertilityRequirement','Basics',4156,'Fertilité minimale',facts.minFertility,'percent','Fertilité en dessous de laquelle cette plante ne pousse pas.'),
    simpleStat('FertilitySensitivity','Basics',4155,'Sensibilité à la fertilité',facts.sensitivity,'percent','Part de la fertilité du sol qui compte dans la vitesse de croissance. À 0 %, un sol riche ne change rien.'),
    simpleStat('Fertility','Basics',4154,'Fertilité ici',plantFertility(world,r),'percent','Fertilité de la case où pousse cette plante.'));
  const amount=berryYield(world,r);
  if(r.amount>0){
    out.push(simpleStat('HarvestYield','Basics',4150,'Récolte à maturité',r.amount,'integer',`Quantité (${harvestProductLabel(r)}) donnée par une plante mûre et saine, avant l’adresse du cultivateur.`),
      simpleStat('HarvestNow','Basics',4149,'Récolte maintenant',amount,'float1',`Quantité donnée si on la récoltait maintenant. Il faut au moins ${Math.round(plantHarvestMinGrowth(r)*100)} % de croissance.`));
  }
  const nutrition=plantNutrition(r,growth);
  if(nutrition)out.push(simpleStat('Nutrition','BasicsNonPawnImportant',3000,'Nutrition',nutrition,'float2','Valeur nutritive pour un animal qui broute cette plante maintenant.'));
  return sortStats(out);
}

/** StatDefs of a TerrainDef on the cell read, as the walk, the room and the
 * crops use them. */
export function terrainStats(world:World,cell:{x:number;z:number}):StatEntry[] {
  const index=cell.z*world.width+cell.x,tile=world.tiles[index];if(!tile)return [];
  const out:StatEntry[]=[],floor=tile.floor?FLOOR_DEFINITIONS[tile.floor]:undefined;
  out.push(textStat('Terrain','BasicsImportant',3000,'Sol',terrainSurfaceLabel(tile),'Surface de cette case.'));
  if(!floor)out.push(simpleStat('Fertility','Terrain',2100,'Fertilité',tile.bridge||tile.collapsedRock?0:soilFertility(tile.terrain),'percent','Vitesse de croissance des plantes sur ce sol. Chaque plante a une fertilité minimale.'));
  const speed=terrainSurfaceSpeed(world,index);
  out.push(simpleStat('WalkSpeed','Terrain',2300,'Vitesse de marche',speed/100,'percent','Vitesse d’une personne qui traverse cette case, meubles compris. À 0 %, on ne passe pas.'));
  const beauty=floorBeauty(tile as Tile);
  if(beauty)out.push(simpleStat('Beauty','BasicsNonPawn',3000,'Beauté',beauty,'float1','Effet de ce sol sur la beauté de ce qui l’entoure.'));
  if(floor){
    if(floor.cleanliness)out.push(simpleStat('Cleanliness','BasicsNonPawn',2999,'Propreté',floor.cleanliness,'float1','Effet de ce sol sur la propreté de la pièce.'));
    out.push(simpleStat('CleaningTimeFactor','Terrain',2000,'Temps de nettoyage',floor.cleaningTime,'percent','Multiplicateur du temps nécessaire pour nettoyer cette case.'),
      simpleStat('Flammability','Basics',3000,'Inflammabilité',floor.flammability,'percent','Facilité avec laquelle ce sol prend feu et force avec laquelle il brûle.'),
      simpleStat('MarketValue','BasicsImportant',2510,'Valeur marchande',floorRoomMarketValue(tile),'money','Valeur de ce sol dans la richesse de la colonie et de la pièce.'));
    if(floor.coreWork>1)out.push(simpleStat('WorkToBuild','Building',3101,'Travail de construction',floor.coreWork,'work','Quantité de travail nécessaire pour poser ce sol, avant la vitesse de l’ouvrier.'));
    if(floor.skill)out.push(simpleStat('SkillRequiredToBuild','Building',1100,'Construction minimale',floor.skill,'integer','Niveau de Construction en dessous duquel une personne ne peut pas poser ce sol.'));
    const parts=floor.ingredients??(floor.item?[{item:floor.item,quantity:floor.quantity}]:[]);
    if(parts.length)out.push(textStat('ResourcesToMake','Building',4405,'Ressources nécessaires',parts.map(p=>`${ITEM_DEFINITIONS[p.item].label} ×${p.quantity}`).join(', '),'Matériaux consommés pour une case.'));
  }
  return sortStats(out);
}
