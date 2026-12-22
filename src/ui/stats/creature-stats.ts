/** Statistics of an animal and of a mechanoid. */
import {actualAnimalMoveSpeedFactor256,actualAnimalProfile256} from '../../sim/actual-animal-profile-256.ts';
import {animalCore256,isAnimalSpecies256} from '../../sim/animal-core-v256.ts';
import {animalWildness315} from '../../sim/animal-domestic-v256.ts';
import {handlingSkill} from '../../sim/animal-handling.ts';
import {roamMtbDays304} from '../../sim/animal-idle-wander-304.ts';
import {animalBodySize,animalFoodPerDay,animalLifeStage,animalNutritionMax,gestationTicks} from '../../sim/animal-life.ts';
import {manhunterOnDamageChance348,manhunterOnTameFailChance348} from '../../sim/animal-manhunter-revenge-348.ts';
import {animalProductDefinition,productKind} from '../../sim/animal-products.ts';
import {animalSpecies} from '../../sim/animal-species.ts';
import {animalThermalProfile466} from '../../sim/animal-thermal-v466.ts';
import {carryingCapacity379} from '../../sim/carry-quantity-379.ts';
import {corpseProducts,corpseYield,type CorpseState} from '../../sim/corpses.ts';
import {butcherYieldFactor646} from '../../sim/game-profile.ts';
import {animalCaravanCapacityGrams256,animalCaravanRidingFactor256} from '../../sim/group-animal-capacity-256.ts';
import {createAnimalMedicalRecord256} from '../../sim/animal-clinical-age-v256.ts';
import {ITEM_DEFINITIONS} from '../../sim/items.ts';
import {animalTrainability593} from '../../sim/legacy-pets-593.ts';
import {mechanoidMeleeTools} from '../../sim/mechanoid-combat.ts';
import {mechanoidDefinition} from '../../sim/mechanoid-definition.ts';
import {mechanoidView} from '../../sim/mechanoid-presentation.ts';
import {mechanoidRangedProfile} from '../../sim/mechanoid-ranged-profile.ts';
import type {Mechanoid} from '../../sim/mechanoid-state.ts';
import {mechaMeleeHitChance,meleeHitChance,type MeleeTool} from '../../sim/melee-statistics.ts';
import {naturalArmor321} from '../../sim/natural-armor-321.ts';
import {livingAnimalMarketValue} from '../../sim/pawn-market-value.ts';
import {toxicEnvironmentResistance294} from '../../sim/toxic-fallout-dose-294.ts';
import {toxicResistance256} from '../../sim/toxic-victim-256.ts';
import {TICKS_PER_DAY,type World} from '../../sim/types.ts';
import {animalBody} from '../../sim/wildlife-health.ts';
import {animalMeleeTools} from '../../sim/wildlife-melee.ts';
import type {WildAnimal} from '../../sim/wildlife-state.ts';
import {rangedProfileStats} from './item-stats.ts';
import {meleeToolAverages} from './melee-averages.ts';
import {StatExplanation,factorText,formatStat,simpleStat,sortStats,textStat,type StatEntry} from './stat-model.ts';

const ARMOR=[['sharp','ArmorRating_Sharp',100,'Protection (tranchant)'],['blunt','ArmorRating_Blunt',99,'Protection (contondant)'],['heat','ArmorRating_Heat',98,'Protection (chaleur)']] as const;
const armorStats=(armor:Readonly<Partial<Record<'sharp'|'blunt'|'heat',number>>>|undefined):StatEntry[]=>ARMOR.flatMap(([type,id,priority,label])=>armor?.[type]
  ?[simpleStat(id,'PawnCombat',priority,label,armor[type],'percent','Protection naturelle du corps entier. Un nombre au hasard entre 0 et 100 lui est comparé, après la pénétration de l’attaque.')]:[]);
function meleeStats(tools:readonly MeleeTool[],hit:number):StatEntry[] {
  const averages=meleeToolAverages(tools);if(!averages.cooldown)return [];
  const dps=averages.damage*hit/averages.cooldown,description='Dégâts moyens par seconde au corps à corps, chance de toucher comprise, avant l’esquive et la protection de la cible.';
  return [
    {id:'MeleeDPS',category:'PawnCombat',priority:5010,label:'Dégâts de mêlée par seconde',raw:dps,value:formatStat(dps,'float2'),explanation:String(new StatExplanation(description).group('Attaques',averages.lines).line(`Dégâts moyens : ${formatStat(averages.damage,'float2')}`).line(`Récupération moyenne : ${formatStat(averages.cooldown,'seconds')}`).line(`Chance de toucher : ${formatStat(hit,'percent')}`).final(formatStat(dps,'float2')))},
    {id:'MeleeArmorPenetration',category:'PawnCombat',priority:5009,label:'Pénétration d’armure en mêlée',raw:averages.penetration,value:formatStat(averages.penetration,'percent'),explanation:String(new StatExplanation('Part de la protection que ces attaques ignorent, en moyenne.').group('Attaques',averages.penetrationLines).final(formatStat(averages.penetration,'percent')))},
  ];
}
const TRAINABILITY={Advanced:'Élevée',Intermediate:'Intermédiaire',None:'Aucune'} as const;
const label=(item:string):string=>(ITEM_DEFINITIONS as Readonly<Record<string,{label:string}|undefined>>)[item]?.label??item;
const yesNo=(value:boolean):string=>value?'Oui':'Non';

/** Cells per second of an adult in good health on bare ground: `moveTicks` is
 * local ticks (ten Core ticks) per cardinal cell, as in wildlife-navigation. */
export const animalBaseSpeed=(a:WildAnimal):number=>6/actualAnimalProfile256(a).moveTicks;
export function animalStats(world:World,a:WildAnimal):StatEntry[] {
  const out:StatEntry[]=[],species=animalSpecies(a.species),dead=a.state==='dead'||!!a.health?.death,core=isAnimalSpecies256(a.species)?animalCore256(a.species):undefined;
  out.push(textStat('Race','BasicsPawn',4205,'Espèce',species.label,'Espèce de cet animal.'),textStat('Sex','BasicsPawn',4204,'Sexe',a.sex==='female'?'Femelle':'Mâle','Sexe de cet animal.'));
  const value=dead?undefined:livingAnimalMarketValue(a);
  if(value!==undefined)out.push(simpleStat('MarketValue','BasicsPawnImportant',2510,'Valeur marchande',value,'money','Valeur de cet animal pour un marchand. L’âge et les blessures la changent.'));
  const size=animalBodySize(a);
  out.push(simpleStat('BodySize','BasicsPawn',3600,'Taille du corps',size,'float2','Taille par rapport à un humain adulte. Elle compte dans la chance d’être touché par un tir, la viande et la charge portée.',actualAnimalProfile256(a).bodySize));
  if(!dead){
    const base=animalBaseSpeed(a),stage=actualAnimalMoveSpeedFactor256(a),moving=animalBody(a).capacities.moving,speed=base*stage*moving;
    const text=new StatExplanation('Vitesse de marche sur un sol nu, sans la météo ni les obstacles.').line(`Valeur de base : ${formatStat(base,'speed')}`);
    if(stage!==1)text.line(`Âge : ${factorText(stage)}`);if(moving!==1)text.line(`Déplacement (${formatStat(moving,'percent')}) : ${factorText(moving)}`);
    out.push({id:'MoveSpeed',category:'BasicsPawn',priority:2500,label:'Vitesse de déplacement',raw:speed,value:formatStat(speed,'speed'),explanation:String(text.final(formatStat(speed,'speed')))});
    out.push(...meleeStats(animalMeleeTools(a,world.schemaVersion),meleeHitChance(4,animalBody(a).capacities.sight,animalBody(a).capacities.manipulation)));
    out.push(simpleStat('CarryingCapacity','Animals',2205,'Charge transportable',carryingCapacity379(a),'integer','Volume que cet animal peut porter quand il transporte un objet.'));
  }
  // Meat and leather of the corpse it would leave now (Core MeatAmount, LeatherAmount).
  const corpse={corpse:{...a,health:a.health??createAnimalMedicalRecord256(world,a)} as unknown as CorpseState},yields=corpseYield(corpse,butcherYieldFactor646(world)),products=corpseProducts(corpse);
  out.push(simpleStat('MeatAmount','BasicsPawn',3552,'Quantité de viande',yields.meat,'integer',`Viande obtenue en dépeçant son cadavre frais (${products?label(products.meat.item):'viande'}), avant l’adresse du boucher.`));
  if(yields.leather&&products?.leather.item)out.push(simpleStat('LeatherAmount','BasicsPawn',3551,'Quantité de cuir',yields.leather,'integer','Cuir obtenu en dépeçant son cadavre, avant l’adresse du boucher.'),
    textStat('LeatherType','BasicsPawn',3550,'Type de cuir',ITEM_DEFINITIONS[products.leather.item].label,'Cuir ou fourrure que donne cette espèce.'));
  out.push(...armorStats(naturalArmor321(a)));
  const comfort=animalThermalProfile466(a);
  if(comfort)out.push(simpleStat('ComfyTemperatureMin','BasicsPawn',2502,'Température confortable minimale',comfort.min,'temperature','Sous cette température, l’animal finit par souffrir d’hypothermie.'),
    simpleStat('ComfyTemperatureMax','BasicsPawn',2501,'Température confortable maximale',comfort.max,'temperature','Au-dessus de cette température, l’animal finit par souffrir d’un coup de chaleur.'));
  const toxic=toxicResistance256(a),environment=toxicEnvironmentResistance294(world,a);
  if(toxic)out.push(simpleStat('ToxicResistance','PawnResistances',3451,'Résistance toxique',toxic,'percent','Part des poisons reçus par attaque que ce corps ignore.'));
  if(environment)out.push(simpleStat('ToxicEnvironmentResistance','PawnResistances',3450,'Résistance à la toxicité ambiante',environment,'percent','Part de l’exposition aux retombées toxiques et à la puanteur que ce corps ignore.'));
  out.push(simpleStat('MaxNutrition','PawnFood',2501,'Nutrition maximale',animalNutritionMax(a),'float2','Quantité de nourriture que l’animal peut avoir dans l’estomac.'),
    simpleStat('FoodConsumption','PawnFood',1600,'Consommation de nourriture',animalFoodPerDay(a),'float2','Nutrition consommée chaque jour à cet âge, tant que l’animal n’a pas faim.'));
  const wildness=animalWildness315(a.species),trainability=animalTrainability593(a.species) as keyof typeof TRAINABILITY,roam=roamMtbDays304(a.species);
  out.push(simpleStat('Wildness','Animals',2050,'Caractère sauvage',wildness,'percent','Une espèce plus sauvage s’apprivoise et se dresse moins bien, et oublie plus vite.'),
    simpleStat('MinimumHandlingSkill','Animals',1500,'Dressage minimal',handlingSkill(a.species),'integer','Niveau d’Animaux nécessaire pour apprivoiser, dresser ou soigner la familiarité de cette espèce.'),
    textStat('Trainability','Animals',2500,'Aptitude au dressage',TRAINABILITY[trainability]??'Aucune','Elle détermine les ordres que cette espèce peut apprendre.'),
    simpleStat('HarmedRevengeChance','Animals',510,'Vengeance quand on le blesse',manhunterOnDamageChance348(world,a),'percent','Chance de devenir enragé quand un humain le blesse, avant la distance et la discrétion du chasseur.'),
    simpleStat('TameFailedRevengeChance','Animals',511,'Vengeance quand l’apprivoisement échoue',manhunterOnTameFailChance348(a),'percent','Chance de devenir enragé à chaque tentative d’apprivoisement ratée.'),
    textStat('BlockedByFences','Animals',2040,'Arrêté par les clôtures',yesNo(roam!==null),'Un animal d’enclos ne franchit pas les clôtures, sauf affolé ou enragé.'));
  if(roam!==null)out.push(simpleStat('RoamInterval','Animals',2030,'Intervalle d’errance',roam,'days','Temps moyen avant qu’un animal laissé hors d’un enclos quitte la colonie.'));
  const capacity=animalCaravanCapacityGrams256(a);
  out.push(textStat('PackAnimal','Animals',2202,'Animal de bât',yesNo(capacity>0),capacity>0?`Il porte jusqu’à ${formatStat(capacity/1000,'mass')} dans une caravane.`:'Il ne porte pas de charge dans une caravane.'));
  const riding=animalCaravanRidingFactor256(a);
  if(riding!==1)out.push(simpleStat('CaravanRidingSpeedFactor','Animals',2203,'Vitesse de monte en caravane',riding,'percent','Multiplicateur de la vitesse d’une caravane dont les membres le montent.'));
  if(core)out.push(simpleStat('LifeExpectancy','PawnHealth',4300,'Espérance de vie',core.race.lifeExpectancy,'integer','Âge, en années, autour duquel les maladies de vieillesse deviennent fréquentes.'));
  const product=animalProductDefinition(a),kind=productKind(a);
  if(product)out.push(simpleStat('ProductAmount','AnimalProductivity',2000,kind==='milk'?'Lait par traite':'Laine par tonte',product.quantity,'integer',`${ITEM_DEFINITIONS[product.item].label} obtenue à chaque récolte complète, avant l’adresse de l’éleveur.`),
    simpleStat('ProductInterval','AnimalProductivity',1999,kind==='milk'?'Intervalle entre les traites':'Intervalle entre les tontes',product.days,'days','Temps nécessaire pour une nouvelle récolte si l’animal mange à sa faim.'));
  const gestation=gestationTicks(a.species,world.schemaVersion);
  if(gestation&&a.sex==='female'&&animalLifeStage(a)==='adult')out.push(simpleStat('GestationTime','AnimalProductivity',3000,'Durée de gestation',gestation/TICKS_PER_DAY,'days','Temps entre l’accouplement et la naissance si la mère mange à sa faim.'));
  return sortStats(out);
}

export function mechanoidStats(world:World,m:Mechanoid):StatEntry[] {
  const d=mechanoidDefinition(m.mechKind),view=mechanoidView(world,m),out:StatEntry[]=[];
  const moving=view.capacities.moving,speed=d.moveSpeed*moving,text=new StatExplanation('Vitesse de marche sur un sol nu, sans la météo ni les obstacles.').line(`Valeur de base : ${formatStat(d.moveSpeed,'speed')}`);
  if(moving!==1)text.line(`Déplacement (${formatStat(moving,'percent')}) : ${factorText(moving)}`);
  out.push(textStat('Race','BasicsPawn',4205,'Modèle',d.label,'Modèle de cette machine.'),
    {id:'MoveSpeed',category:'BasicsPawn',priority:2500,label:'Vitesse de déplacement',raw:speed,value:formatStat(speed,'speed'),explanation:String(text.final(formatStat(speed,'speed')))},
    simpleStat('Mass','BasicsPawn',1500,'Masse',view.mass,'mass','Masse de ce qui reste de la machine.',d.mass),
    simpleStat('BodySize','BasicsPawn',3600,'Taille du corps',d.bodySize,'float2','Taille par rapport à un humain adulte. Elle compte dans la chance d’être touché par un tir.'),
    simpleStat('CombatPower','Mechanoid',2100,'Puissance de combat',d.combatPower,'integer','Part de cette machine dans la force d’une menace.'),
    ...armorStats(view.armor),...meleeStats(mechanoidMeleeTools(m),mechaMeleeHitChance(view.capacities.sight,view.capacities.manipulation)));
  const gun=mechanoidRangedProfile(m.mechKind);if(gun)out.push(...rangedProfileStats(gun));
  return sortStats(out);
}
