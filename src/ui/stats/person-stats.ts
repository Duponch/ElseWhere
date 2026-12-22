/** Statistics of a person (Core StatDefs of the pawn categories). Each value
 * is the one of the simulation function named in `value`; bases, skill and
 * capacity weights are those of the StatDef, for the explanation only. */
import {arrestSuccessChance} from '../../sim/arrest-rules.ts';
import {animalGatherSpeed,animalGatherYield} from '../../sim/animal-products.ts';
import {wornPiles} from '../../sim/pile-index.ts';
import {apparelInsulation,apparelLabel,apparelMoveFactor} from '../../sim/apparel-rules.ts';
import type {BodyCapacities} from '../../sim/body-capacities.ts';
import {bedImmunityFactor,currentMedicalBed} from '../../sim/hospital-medical-stats.ts';
import {fixBreakdownSuccessChance} from '../../sim/breakdowns.ts';
import {medicalTendQuality,medicalTendSpeed} from '../../sim/care-rules.ts';
import {carryingCapacity379} from '../../sim/carry-quantity-379.ts';
import {backgroundSkillRefusal,type BackgroundSkillId} from '../../sim/colonist-backgrounds.ts';
import {constructionSuccessChance301} from '../../sim/construction-success-301.ts';
import {butcheryEfficiency,butcherySpeed,cookingSpeed} from '../../sim/cooking-statistics.ts';
import {CRAWL_SPEED_649} from '../../sim/crawl-speed-649.ts';
import {cookFoodPoisonChance} from '../../sim/food-poisoning.ts';
import {glowIgnoredByBlindPawn} from '../../sim/glow-rules-301.ts';
import {pawnBody,physicalEatingFactor,physicalWorkFactor} from '../../sim/health-rules.ts';
import {comfortableTemperature} from '../../sim/heat-rules.ts';
import {humanAgeImmunityFactor} from '../../sim/human-age.ts';
import {HUMAN_MOVE_SPEED297} from '../../sim/human-move-core-297.ts';
import {clinicalRestRate527} from '../../sim/human-need-rates.ts';
import {immunityGainSpeed} from '../../sim/infection-rules.ts';
import {createMedicalRecord} from '../../sim/injury-state.ts';
import {moveSpeedInspirationFactor360,shootingAccuracyInspirationOffset360,tradePriceInspirationOffset360,workSpeedInspirationFactor360} from '../../sim/inspirations-360.ts';
import {sharedLightEnvironmentCache} from '../../sim/light-environment.ts';
import {biofuelProductionSpeed,medicineProductionSpeed} from '../../sim/machining.ts';
import {mechSalvageEfficiency,mechSalvageSpeed} from '../../sim/mechanoid-salvage.ts';
import {meleeDodgeChance,meleeHitChance,meleeTools,type MeleeTool} from '../../sim/melee-statistics.ts';
import {miningWorkSpeed,miningYield} from '../../sim/mining-skills.ts';
import {mortarMissFactor404} from '../../sim/mortar-404.ts';
import {pawnHuntingStealth348} from '../../sim/animal-manhunter-revenge-348.ts';
import {humanMarketValue} from '../../sim/pawn-market-value.ts';
import {peaceNegotiationAbility293} from '../../sim/peace-talks-rules-293.ts';
import {plantHarvestYield,plantWorkSpeed} from '../../sim/plant-skills.ts';
import {brewingSpeed265} from '../../sim/brewing-content-265.ts';
import {groupForagedNutritionPerDay256} from '../../sim/group-forage-256.ts';
import {psychicSensitivityWithFoil408} from '../../sim/psychic-foil-408.ts';
import {shootingAccuracy} from '../../sim/ranged-statistics.ts';
import {readingSpeed471} from '../../sim/reading-speed-471.ts';
import {researchSpeed} from '../../sim/research.ts';
import {constructionSpeed} from '../../sim/skills.ts';
import {smeltingSpeed} from '../../sim/smelting-rules.ts';
import {smoothingSpeed281} from '../../sim/smooth-floor-281.ts';
import {socialImpact,wornSocialImpactOffset353} from '../../sim/social-state.ts';
import {medicalSurgeryDoctorChance,medicalSurgerySpeed} from '../../sim/surgery-rules.ts';
import {tameChance,trainChance} from '../../sim/animal-handling.ts';
import {toxicEnvironmentResistance294} from '../../sim/toxic-fallout-dose-294.ts';
import {tradeImprovement} from '../../sim/trade-negotiator.ts';
import {TRAITS,aimingDelayFactor361,breakThresholds,globalLearningFactor,incomingDamageFactor361,meleeDodgeOffset361,meleeHitOffset361,moveSpeedFactor361,pawnBeauty361,shootingAccuracyOffset361,superImmune361,trapSpringFactor361,workSpeedGlobal361,type TraitDefinition} from '../../sim/traits.ts';
import {painShockThreshold362} from '../../sim/trait-links-362.ts';
import {effectiveSkillLevel} from '../../sim/work-types.ts';
import type {Pawn,World} from '../../sim/types.ts';
import {BACKGROUND_SKILL_LABELS} from '../background-inspection.ts';
import {meleeToolAverages} from './melee-averages.ts';
import {StatExplanation,factorText,formatStat,signedText,sortStats,type StatCategory,type StatEntry,type StatFormat} from './stat-model.ts';

export const CAPACITY_STAT_LABELS:Readonly<Record<keyof BodyCapacities,string>>={consciousness:'Conscience',moving:'Mouvement',manipulation:'Manipulation',talking:'Parole',eating:'Alimentation',sight:'Vue',hearing:'Ouïe',breathing:'Respiration',bloodFiltration:'Filtrage du sang',bloodPumping:'Pompage du sang',digestion:'Métabolisme'};

export interface PersonStatContext {
  world:World;pawn:Pawn;c:BodyCapacities;
  level(skill:BackgroundSkillId):number;
  /** StatPart_Glow at the cell where the person stands. */
  light:number;
  /** WorkSpeedGlobal: light, traits, drugs and inspiration. */
  global:number;
}
export function personStatContext(world:World,pawn:Pawn):PersonStatContext {
  const light=glowIgnoredByBlindPawn(world,pawn)?1:sharedLightEnvironmentCache(world).speedAt(world,pawn);
  return {world,pawn,c:pawnBody(pawn).capacities,light,global:light*workSpeedInspirationFactor360(pawn)*workSpeedGlobal361(pawn),
    level:skill=>effectiveSkillLevel(pawn,skill,pawn.skills[skill]?.level??0)};
}
/** Core PawnCapacityFactor: weight, maximum and allowed defect. */
interface CapacityWeight {of:keyof BodyCapacities;weight:number;max?:number;defect?:number}
function capacityFactor(c:BodyCapacities,rule:CapacityWeight):number {
  let level=c[rule.of];
  if(rule.defect&&level<1)level=Math.min(1,level/(1-rule.defect));
  if(rule.max!==undefined)level=Math.min(rule.max,level);
  return 1+(level-1)*rule.weight;
}
function capacityLine(c:BodyCapacities,rule:CapacityWeight):string {
  const notes=[`poids ${formatStat(rule.weight,'percent')}`];
  if(rule.max!==undefined&&rule.max<9)notes.push(`maximum ${formatStat(rule.max,'percent')}`);
  if(rule.defect)notes.push(`perte tolérée ${formatStat(rule.defect,'percent')}`);
  return `${CAPACITY_STAT_LABELS[rule.of]} (${formatStat(c[rule.of],'percent')}) : ${factorText(capacityFactor(c,rule))} — ${notes.join(', ')}`;
}
interface PersonStat {
  id:string;category:StatCategory;priority:number;label:string;format:StatFormat;description:string;
  /** The value of the simulation. */
  value(x:PersonStatContext):number;
  base?:number;
  /** Skill factor of Core (SkillNeed_BaseBonus or SkillNeed_Direct). */
  skill?:readonly [BackgroundSkillId,(level:number)=>number];
  capacities?:readonly CapacityWeight[];
  /** statFactors contains WorkSpeedGlobal. */
  global?:true;light?:true;
  hideAt?:number;
  /** StatDef.neverDisabled: shown even to a person who can never use the skill. */
  neverDisabled?:true;
  /** The skill which disables a statistic without a skill factor above. */
  disabledBy?:BackgroundSkillId;
  minimum?:number;maximum?:number;
  /** Lines of a statistic which is not a product of factors. */
  explain?(x:PersonStatContext,text:StatExplanation):void;
}
const linear=(base:number,bonus:number)=>(level:number)=>base+bonus*level;
const direct=(...values:readonly number[])=>(level:number)=>values[Math.max(0,Math.min(values.length-1,level))]!;
const SUCCESS=direct(.75,.8,.85,.875,.9,.925,.95,.975,1,1.01,1.02,1.03,1.04,1.05,1.06,1.07,1.08,1.09,1.1,1.12,1.13);
const HARVEST=direct(.6,.7,.75,.8,.85,.9,.95,.975,1,1.01,1.02,1.03,1.04,1.05,1.06,1.07,1.08,1.09,1.1,1.12,1.13);
const MINING=direct(.6,.7,.8,.85,.9,.925,.95,.975,1,1.01,1.02,1.03,1.04,1.05,1.06,1.07,1.08,1.09,1.1,1.12,1.13);
const DOCTOR=direct(.1,.2,.3,.4,.5,.6,.7,.75,.8,.85,.9,.92,.94,.96,.98,1,1.02,1.04,1.06,1.08,1.1);
const hands=(weight=1,max?:number,defect?:number):CapacityWeight=>({of:'manipulation',weight,...max===undefined?{}:{max},...defect===undefined?{}:{defect}});
const eyes=(weight:number,max=1):CapacityWeight=>({of:'sight',weight,max});
const talking=(weight:number,defect:number):CapacityWeight=>({of:'talking',weight,max:1,defect});
const hearing=(weight:number,defect:number):CapacityWeight=>({of:'hearing',weight,max:1,defect});

/** Lines « trait : +x » for the offsets of one field of the trait table. */
function traitLines(pawn:Pawn,key:keyof TraitDefinition,text:(value:number)=>string):string[] {
  return (pawn.traits??[]).flatMap(id=>{const value=TRAITS[id][key];return typeof value==='number'&&value?[`${TRAITS[id].label} : ${text(value)}`]:[];});
}
const offsets=(pawn:Pawn,key:keyof TraitDefinition,format:StatFormat,scale=1)=>traitLines(pawn,key,value=>signedText(value*scale,format));
const capacityOffset=(x:PersonStatContext,of:keyof BodyCapacities,scale:number,max:number):[string,number]=>{
  const value=(Math.min(max,x.c[of])-1)*scale;
  return [`${CAPACITY_STAT_LABELS[of]} (${formatStat(x.c[of],'percent')}) : ${signedText(value,'float1')}`,value];
};
const score=(text:StatExplanation,x:PersonStatContext,skill:BackgroundSkillId,lines:readonly [string,number][],extra:readonly string[]=[],extraValue=0):void=>{
  text.line('Valeur de base : 0').group('Compétences',[`${BACKGROUND_SKILL_LABELS[skill]} (${x.level(skill)}) : ${signedText(x.level(skill),'float1')}`])
    .group('Santé',lines.filter(l=>l[1]).map(l=>l[0])).group('Traits et inspiration',extra)
    .line(`Score avant la courbe : ${formatStat(x.level(skill)+lines.reduce((sum,l)=>sum+l[1],0)+extraValue,'float1')}`);
};
const meleeAverages=(x:PersonStatContext)=>meleeToolAverages(meleeTools(x.world,x.pawn));
const meleeHit=(x:PersonStatContext)=>Math.min(.99,Math.max(0,meleeHitChance(x.level('melee')+meleeHitOffset361(x.pawn),x.c.sight,x.c.manipulation)));

const NOBODY:ReadonlySet<number>=new Set();
export const PERSON_STATS:readonly PersonStat[]=[
  {id:'MarketValue',category:'BasicsImportant',priority:2510,label:'Valeur marchande',format:'money',description:'Valeur de cette personne pour un marchand. Le prix réel dépend aussi du négociateur et de la relation avec l’acheteur.',
    value:x=>humanMarketValue(x.pawn),explain:(x,text)=>{text.line('Valeur de base : 1 750 argent').line(`Santé, compétences, âge, traits et prothèses : ${factorText(humanMarketValue(x.pawn)/1750)}`);}},
  {id:'MoveSpeed',category:'BasicsPawn',priority:2500,label:'Vitesse de déplacement',format:'speed',description:'Vitesse de marche, en cases par seconde. La météo, l’état du sol, une personne portée ou des entraves la réduisent ensuite.',
    value:x=>HUMAN_MOVE_SPEED297*x.light*x.c.moving*apparelMoveFactor(x.world,x.pawn)*moveSpeedFactor361(x.pawn)*moveSpeedInspirationFactor360(x.pawn),base:HUMAN_MOVE_SPEED297,capacities:[{of:'moving',weight:1}],light:true,
    explain:(x,text)=>{const worn=apparelMoveFactor(x.world,x.pawn),frenzy=moveSpeedInspirationFactor360(x.pawn);
      text.group('Traits',offsets(x.pawn,'moveSpeed','speed')).group('Équipement porté',worn===1?[]:[`Vêtements et armures : ${factorText(worn)}`]).group('Inspiration',frenzy===1?[]:[`Frénésie de déplacement : ${factorText(frenzy)}`]);}},
  {id:'CrawlSpeed',category:'BasicsPawn',priority:2499,label:'Vitesse en rampant',format:'speed',description:'Vitesse d’une personne à terre mais consciente qui se traîne vers un abri ou un lit.',
    value:x=>CRAWL_SPEED_649*x.c.manipulation,base:CRAWL_SPEED_649,capacities:[hands()]},
  {id:'CarryingCapacity',category:'BasicsPawn',priority:2205,label:'Capacité de portage',format:'integer',description:'Quantité de matière que cette personne peut prendre dans les bras en une fois.',
    value:x=>carryingCapacity379(x.pawn),base:75,capacities:[hands()]},
  // Resistances and sensitivities.
  {id:'ComfyTemperatureMin',category:'PawnResistances',priority:4101,label:'Température confortable minimale',format:'temperature',description:'En dessous de cette température, la personne est mal à l’aise. Bien plus bas, elle risque l’hypothermie.',
    value:x=>comfortableTemperature(x.world,x.pawn).min,base:16,explain:(x,text)=>{text.group('Équipement porté',wornPiles(x.world,x.pawn.id).map(p=>[p,apparelInsulation(p).cold] as const).filter(e=>e[1]).map(([p,cold])=>`${apparelLabel(p)} : ${signedText(-cold,'temperature')}`));}},
  {id:'ComfyTemperatureMax',category:'PawnResistances',priority:4100,label:'Température confortable maximale',format:'temperature',description:'Au-dessus de cette température, la personne est mal à l’aise. Bien plus haut, elle risque le coup de chaleur.',
    value:x=>comfortableTemperature(x.world,x.pawn).max,base:26,explain:(x,text)=>{text.group('Équipement porté',wornPiles(x.world,x.pawn.id).map(p=>[p,apparelInsulation(p).heat] as const).filter(e=>e[1]).map(([p,heat])=>`${apparelLabel(p)} : ${signedText(heat,'temperature')}`));}},
  {id:'PsychicSensitivity',category:'PawnResistances',priority:4012,label:'Sensibilité psychique',format:'percent',description:'Force des effets psychiques sur l’esprit de cette personne. À 0 %, elle y est insensible.',
    value:x=>psychicSensitivityWithFoil408(x.pawn,Number(x.world.schemaVersion),wornPiles(x.world,x.pawn.id)),base:1,
    explain:(x,text)=>{const foil=wornPiles(x.world,x.pawn.id).filter(p=>p.item==='psychic-foil-helmet');text.group('Traits',offsets(x.pawn,'psychic','percent')).group('Équipement porté',foil.map(p=>`${apparelLabel(p)} : −90 %`));}},
  {id:'ToxicEnvironmentResistance',category:'PawnResistances',priority:3450,label:'Résistance à l’environnement toxique',format:'percent',description:'Part des retombées toxiques et de la puanteur de pourriture à laquelle cette personne échappe.',
    value:x=>Math.min(1,toxicEnvironmentResistance294(x.world,x.pawn)),base:0,hideAt:0},
  {id:'MentalBreakThreshold',category:'PawnResistances',priority:2000,label:'Seuil de crise mentale',format:'percent',description:'Sous cette humeur, une crise mineure peut survenir ; les crises majeures commencent à quatre septièmes du seuil et les crises extrêmes à un septième.',
    value:x=>breakThresholds(x.pawn)[0]/100,base:.35,explain:(x,text)=>{const [minor,major,extreme]=breakThresholds(x.pawn);text.group('Traits',offsets(x.pawn,'breakOffset','percent',.01)).group('Seuils',[`Crise mineure : ${formatStat(minor/100,'percent')}`,`Crise majeure : ${formatStat(major/100,'percent')}`,`Crise extrême : ${formatStat(extreme/100,'percent')}`]);}},
  {id:'PainShockThreshold',category:'PawnResistances',priority:2000,label:'Seuil de choc douloureux',format:'percent',description:'Niveau de douleur à partir duquel la personne s’effondre.',
    value:x=>painShockThreshold362(x.pawn.health??{}),base:.8,explain:(x,text)=>{if(x.pawn.health?.wimp362)text.group('Traits',['Douillet : −50 %']);}},
  // Health and food.
  {id:'GlobalLearningFactor',category:'PawnHealth',priority:3500,label:'Vitesse d’apprentissage',format:'percent',description:'Multiplicateur de toute l’expérience gagnée, avant la passion et le plafond quotidien de chaque compétence.',
    value:x=>globalLearningFactor(x.pawn),base:1,hideAt:1,explain:(x,text)=>{text.group('Traits',offsets(x.pawn,'learning','percent'));}},
  {id:'RestRateMultiplier',category:'PawnHealth',priority:2501,label:'Vitesse de repos',format:'percent',description:'Vitesse à laquelle le sommeil rend son énergie à cette personne, avant l’effet du lit.',
    value:x=>clinicalRestRate527(x.c,1+(x.pawn.traits??[]).reduce((sum,id)=>sum+(TRAITS[id].restRate??0),0)),base:1,hideAt:1,capacities:[{of:'bloodPumping',weight:.3},{of:'digestion',weight:.3},{of:'breathing',weight:.3}],minimum:.05,
    explain:(x,text)=>{text.group('Traits',offsets(x.pawn,'restRate','percent'));}},
  {id:'ImmunityGainSpeed',category:'PawnHealth',priority:2000,label:'Vitesse d’immunisation',format:'percent',description:'Vitesse à laquelle l’organisme gagne son immunité contre une infection ou une maladie.',
    value:x=>personImmunity(x).value,base:1,capacities:[{of:'bloodFiltration',weight:.5}],
    explain:(x,text)=>{text.group('État de la personne',personImmunity(x).lines);}},
  {id:'ForagedNutritionPerDay',category:'PawnFood',priority:1000,label:'Cueillette en voyage',format:'float2',hideAt:0,description:'Nutrition que cette personne trouve en un jour quand elle voyage en caravane. Le biome et l’allure de la caravane la changent ensuite.',value:x=>groupForagedNutritionPerDay256(x.pawn,NOBODY),
    explain:(x,text)=>{text.line('Valeur de base : 0').group('Compétences',[`${BACKGROUND_SKILL_LABELS.plants} (${x.level('plants')}) : ${signedText(x.level('plants')*.09,'float2')}`]).group('Santé',[capacityLine(x.c,hands(.5,1)),capacityLine(x.c,eyes(.9,9))]);}},
  {id:'EatingSpeed',category:'PawnFood',priority:1000,label:'Vitesse d’alimentation',format:'percent',description:'Vitesse à laquelle cette personne mange.',value:x=>physicalEatingFactor(x.pawn),base:1,hideAt:1,capacities:[{of:'eating',weight:.95},hands(.3)],minimum:.15},
  // Combat.
  {id:'MeleeDPS',category:'PawnCombat',priority:5100,label:'Dégâts de mêlée par seconde',format:'float2',description:'Dégâts moyens par seconde au corps à corps, chance de toucher comprise, avant l’esquive et la protection de la cible.',
    value:x=>{const m=meleeAverages(x);return m.cooldown?m.damage*meleeHit(x)/m.cooldown:0;},
    explain:(x,text)=>{const m=meleeAverages(x);
      text.group('Attaques',m.lines).line(`Dégâts moyens : ${formatStat(m.damage,'float2')}`).line(`Récupération moyenne : ${formatStat(m.cooldown,'seconds')}`)
        .group('Chance de toucher',[`${BACKGROUND_SKILL_LABELS.melee} (${x.level('melee')}) : ${signedText(x.level('melee'),'float1')}`,...[capacityOffset(x,'manipulation',12,1.5),capacityOffset(x,'sight',12,1.5)].filter(l=>l[1]).map(l=>l[0]),...offsets(x.pawn,'meleeHit','float1'),`Après la courbe : ${formatStat(meleeHit(x),'percent')}`]);}},
  {id:'MeleeArmorPenetration',category:'PawnCombat',priority:4100,label:'Pénétration d’armure en mêlée',format:'percent',description:'Pénétration moyenne des attaques de mêlée disponibles.',value:x=>meleeAverages(x).penetration,explain:(x,text)=>{text.group('Attaques',meleeAverages(x).penetrationLines);}},
  {id:'MortarMissRadiusFactor',disabledBy:'shooting',category:'PawnCombat',priority:4060,label:'Dispersion au mortier',format:'percent',description:'Multiplicateur du rayon de dispersion des obus tirés par cette personne. Plus il est bas, plus le tir est précis.',
    value:x=>mortarMissFactor404(x.pawn),explain:(x,text)=>{text.line('Valeur de base : 100 %').group('Compétences',[`${BACKGROUND_SKILL_LABELS.shooting} (${x.pawn.skills.shooting.level}) : ${signedText(.2-.025*x.pawn.skills.shooting.level,'percent1')}`])
      .group('Santé',[capacityOffset(x,'sight',-1,1),capacityOffset(x,'manipulation',-.5,9999)].filter(l=>l[1]).map(l=>l[0]));}},
  {id:'ShootingAccuracyPawn',disabledBy:'shooting',category:'PawnCombat',priority:4050,label:'Précision de tir',format:'percent1',description:'Chance de garder la cible à chaque case parcourue. À distance, elle se multiplie donc par elle-même autant de fois qu’il y a de cases, puis par la précision de l’arme, la taille de la cible, la météo et l’abri.',
    value:x=>shooting(x).perCell,explain:(x,text)=>{const extra=shootingAccuracyInspirationOffset360(x.pawn);
      score(text,x,'shooting',[capacityOffset(x,'sight',12,2),capacityOffset(x,'manipulation',8,1)],[...offsets(x.pawn,'shootingAccuracy','float1'),...extra?[`Frénésie de tir : ${signedText(extra,'float1')}`]:[]],extra+shootingAccuracyOffset361(x.pawn));
      const per=shooting(x).perCell;text.group('Chance de rester sur la cible',[3,12,25,40].map(d=>`À ${d} cases : ${formatStat(per**d,'percent')}`));}},
  {id:'IncomingDamageFactor',category:'PawnCombat',priority:4048,label:'Dégâts reçus',format:'percent',description:'Multiplicateur des dégâts reçus, après la protection des vêtements.',value:x=>incomingDamageFactor361(x.pawn),base:1,hideAt:1,explain:(x,text)=>{text.group('Traits',traitLines(x.pawn,'incomingDamageFactor',factorText));}},
  {id:'PawnTrapSpringChance',category:'PawnCombat',priority:4047,label:'Chance de déclencher un piège',format:'percent',description:'Multiplicateur de la chance de déclencher un piège en marchant dessus.',value:x=>trapSpringFactor361(x.pawn),base:1,hideAt:1,explain:(x,text)=>{text.group('Traits',traitLines(x.pawn,'trapSpringFactor',factorText));}},
  {id:'AimingDelayFactor',category:'PawnCombat',priority:4040,label:'Temps de visée',format:'percent',description:'Multiplicateur du temps passé à viser avant chaque tir. Plus il est bas, plus le tir part vite.',value:x=>aimingDelayFactor361(x.pawn),base:1,explain:(x,text)=>{text.group('Traits',offsets(x.pawn,'aimingDelay','percent'));}},
  {id:'MeleeDodgeChance',category:'PawnCombat',priority:4100,label:'Chance d’esquive en mêlée',format:'percent',description:'Chance d’éviter un coup de mêlée. Une personne qui vise avec une arme à distance n’esquive pas.',
    value:x=>meleeDodgeChance(x.level('melee')+meleeDodgeOffset361(x.pawn),x.c.moving,x.c.sight),
    explain:(x,text)=>score(text,x,'melee',[capacityOffset(x,'moving',18,9999),capacityOffset(x,'sight',8,1.4)],offsets(x.pawn,'meleeDodge','float1'),meleeDodgeOffset361(x.pawn))},
  // Social.
  {id:'NegotiationAbility',category:'PawnSocial',priority:2600,label:'Talent de négociation',format:'percent2',description:'Efficacité dans les pourparlers, le recrutement des prisonniers et les demandes faites aux autres factions.',value:x=>peaceNegotiationAbility293(x.pawn),base:1,skill:['social',linear(.4,.075)],capacities:[talking(.9,.05),hearing(.9,.2)],minimum:.4},
  {id:'TradePriceImprovement',category:'PawnSocial',priority:2599,label:'Amélioration des prix',format:'percent2',description:'Baisse des prix d’achat et hausse des prix de vente quand cette personne commerce.',
    value:x=>tradeImprovement(x.pawn,tradePriceInspirationOffset360(x.pawn)),base:1,skill:['social',linear(0,.015)],capacities:[talking(.9,.05),hearing(.9,.2)],maximum:.395},
  {id:'SocialImpact',neverDisabled:true,category:'PawnSocial',priority:2000,label:'Influence sociale',format:'percent2',description:'Force avec laquelle les échanges de cette personne changent l’opinion des autres.',
    value:x=>socialImpact(x.pawn,wornSocialImpactOffset353(x.world,x.pawn.id)),base:1,skill:['social',linear(.82,.0275)],capacities:[talking(.9,.05),hearing(.3,.05)],minimum:.2,
    explain:(x,text)=>{const hat=wornSocialImpactOffset353(x.world,x.pawn.id);if(hat)text.group('Équipement porté',[`Couvre-chef : ${signedText(hat,'percent')}`]);}},
  {id:'ArrestSuccessChance',category:'PawnSocial',priority:2000,label:'Chance de réussir une arrestation',format:'percent2',description:'Chance que la personne arrêtée se laisse faire au lieu de résister.',value:x=>arrestSuccessChance(x.pawn),base:1,skill:['social',linear(.6,.075)],capacities:[hands(.9,1,.05)],minimum:.6,maximum:1},
  {id:'PawnBeauty',category:'PawnSocial',priority:2000,label:'Beauté',format:'float1',description:'Beauté de la personne. Elle change l’opinion que les autres ont d’elle au premier regard et ses chances en amour.',value:x=>pawnBeauty361(x.pawn),base:0,explain:(x,text)=>{text.group('Traits',offsets(x.pawn,'beauty','float1'));}},
  {id:'TameAnimalChance',category:'PawnSocial',priority:1901,label:'Chance d’apprivoiser',format:'percent2',description:'Chance de base d’une tentative d’apprivoisement. La sauvagerie de l’animal la réduit ensuite.',value:x=>tameChance(x.pawn,Number(x.world.schemaVersion)),base:1,skill:['animals',linear(.04,.03)],capacities:[talking(.9,.2),hearing(.3,.05),hands(.5,1,.2)],minimum:.01},
  {id:'TrainAnimalChance',category:'PawnSocial',priority:1900,label:'Chance de dresser',format:'percent2',description:'Chance de base d’une leçon de dressage. La sauvagerie de l’animal la réduit ensuite.',value:x=>trainChance(x.pawn,Number(x.world.schemaVersion)),base:1,skill:['animals',linear(.1,.05)],capacities:[talking(.7,.2),hearing(.3,.05),hands(.5,1,.2)],minimum:.01},
  // Work.
  {id:'WorkSpeedGlobal',category:'PawnWork',priority:5000,label:'Vitesse de travail générale',format:'percent',description:'Multiplicateur appliqué à presque tous les travaux, là où la personne se trouve en ce moment.',value:x=>x.global,base:1,light:true,
    explain:(x,text)=>{const high=x.pawn.health?.drugs395?.highs?.['wake-up'],frenzy=workSpeedInspirationFactor360(x.pawn);
      text.group('Traits',offsets(x.pawn,'workSpeed','percent')).group('Santé',high?['Sous stimulant de veille : +50 %']:[]).group('Inspiration',frenzy===1?[]:[`Frénésie de travail : ${factorText(frenzy)}`]);}},
  {id:'GeneralLaborSpeed',category:'PawnWork',priority:4999,label:'Vitesse des tâches simples',format:'percent',description:'Vitesse des travaux qui ne demandent aucune compétence : raffinage, incinération, déblaiement.',value:x=>Math.max(.1,biofuelProductionSpeed(x.pawn)*x.global),base:1,capacities:[hands(),eyes(.5)],global:true,minimum:.1},
  {id:'MedicalSurgerySuccessChance',category:'PawnWork',priority:4653,label:'Chance de réussir une opération',format:'percent',description:'Chance de réussite propre au chirurgien. Le lit, la pièce, la lumière, le médicament et l’opération la modifient ensuite.',value:x=>medicalSurgeryDoctorChance(x.pawn),base:1,skill:['medicine',DOCTOR],capacities:[eyes(.4),hands()],minimum:.01},
  {id:'MedicalOperationSpeed',category:'PawnWork',priority:4652,label:'Vitesse d’opération',format:'percent',description:'Vitesse à laquelle cette personne opère.',value:x=>medicalSurgerySpeed(x.pawn,glowAt(x)),base:1,skill:['medicine',linear(.4,.06)],capacities:[eyes(.7),hands()],global:true,minimum:.1},
  {id:'MedicalTendQuality',neverDisabled:true,category:'PawnWork',priority:4651,label:'Qualité des soins',format:'percent',description:'Qualité de base des soins donnés. Le médicament et le lit la modifient, puis un tirage de plus ou moins 25 points.',value:x=>medicalTendQuality(x.pawn),base:1,skill:['medicine',linear(.2,.1)],capacities:[eyes(.7,1.4),hands(1,1.4)],
    explain:(x,text)=>{if(medicalTendQuality(x.pawn)>1)text.line('Au-delà de 100 %, la courbe réduit de moitié ce qui dépasse.');}},
  {id:'MedicalTendSpeed',neverDisabled:true,category:'PawnWork',priority:4650,label:'Vitesse des soins',format:'percent',description:'Vitesse à laquelle cette personne soigne les blessures et les maladies.',value:x=>medicalTendSpeed(x.pawn,x.global),base:1,skill:['medicine',linear(.4,.06)],capacities:[eyes(.8,1.3),hands()],global:true,minimum:.1},
  {id:'FixBrokenDownBuildingSuccessChance',category:'PawnWork',priority:4600,label:'Chance de réussir une réparation',format:'percent',description:'Chance de remplacer du premier coup le composant d’une machine en panne. Un échec le détruit.',value:x=>fixBreakdownSuccessChance(x.pawn),base:1,skill:['construction',SUCCESS],capacities:[hands(.3),eyes(.2)],minimum:0,maximum:1},
  {id:'ReadingSpeed',category:'PawnWork',priority:4600,label:'Vitesse de lecture',format:'percent',description:'Vitesse à laquelle un livre produit ses effets entre les mains de cette personne.',value:x=>readingSpeed471(x.world,x.pawn,glowAt(x)),base:.8,skill:['intellectual',linear(1,.02)],capacities:[{of:'consciousness',weight:1},eyes(1)],light:true,minimum:.1},
  {id:'ConstructSuccessChance',category:'PawnWork',priority:4601,label:'Chance de réussir une construction',format:'percent',description:'Chance de terminer un chantier sans accident. Un échec fait perdre du travail et des matériaux.',value:x=>constructionSuccessChance301(x.pawn,pawnBody(x.pawn)),base:1,skill:['construction',SUCCESS],capacities:[hands(.3),eyes(.2)],minimum:0,maximum:1},
  {id:'ConstructionSpeed',category:'PawnWork',priority:4602,label:'Vitesse de construction',format:'percent',description:'Vitesse à laquelle cette personne construit, répare et démonte.',value:x=>Math.max(.1,constructionSpeed(x.pawn)*physicalWorkFactor(x.pawn,'build')*x.global),base:1,skill:['construction',linear(.3,.0875)],capacities:[hands(),eyes(.2)],global:true,minimum:.1},
  {id:'SmoothingSpeed',category:'PawnWork',priority:4500,label:'Vitesse de lissage',format:'percent',description:'Vitesse à laquelle cette personne lisse la pierre.',value:x=>smoothingSpeed281(x.pawn,sharedLightEnvironmentCache(x.world).read(x.world).lightAt(x.pawn)),base:1,skill:['construction',linear(.3,.0875)],capacities:[hands(),eyes(.3)],global:true,minimum:.1},
  {id:'PlantHarvestYield',neverDisabled:true,category:'PawnWork',priority:4551,label:'Rendement des récoltes',format:'percent',description:'Part de la récolte réellement obtenue sur une plante.',value:x=>plantHarvestYield(x.pawn,undefined,Number(x.world.schemaVersion)),base:1,skill:['plants',HARVEST],capacities:[hands(.3),eyes(.2)],minimum:0,maximum:1.5},
  {id:'DrugHarvestYield',neverDisabled:true,category:'PawnWork',priority:4552,label:'Rendement des plantes à drogue',format:'percent',description:'Part de la récolte réellement obtenue sur une plante qui sert à fabriquer une drogue.',value:x=>plantHarvestYield(x.pawn,undefined,Number(x.world.schemaVersion)),
    explain:(x,text)=>{text.line('Valeur de base : 100 %').group('Autres statistiques',[`Rendement des récoltes : ${factorText(plantHarvestYield(x.pawn,undefined,Number(x.world.schemaVersion)))}`]);}},
  {id:'PlantWorkSpeed',neverDisabled:true,category:'PawnWork',priority:4550,label:'Vitesse du travail des plantes',format:'percent',description:'Vitesse à laquelle cette personne sème, récolte et abat.',value:x=>Math.max(.1,plantWorkSpeed(x.pawn)*x.global),base:1,skill:['plants',linear(.08,.115)],capacities:[hands(),eyes(.3)],global:true,minimum:.1},
  {id:'CookSpeed',disabledBy:'cooking',category:'PawnWork',priority:4541,label:'Vitesse de cuisine',format:'percent',description:'Vitesse à laquelle cette personne prépare les repas.',value:x=>Math.max(.1,cookingSpeed(x.pawn,Number(x.world.schemaVersion))*x.global),
    explain:(x,text)=>{score(text,x,'cooking',[capacityOffset(x,'manipulation',16,1.5),capacityOffset(x,'sight',4,1.5)]);text.line(`Après la courbe : ${formatStat(cookingSpeed(x.pawn,Number(x.world.schemaVersion)),'percent')}`).group('Autres statistiques',[`Vitesse de travail générale : ${factorText(x.global)}`]);}},
  {id:'FoodPoisonChance',category:'PawnWork',priority:4542,label:'Risque d’intoxication',format:'percent2',description:'Chance de contaminer un repas en le cuisinant. La saleté de la cuisine s’y ajoute.',value:x=>cookFoodPoisonChance(x.level('cooking')),base:1,skill:['cooking',cookFoodPoisonChance]},
  {id:'ButcheryFleshSpeed',category:'PawnWork',priority:4523,label:'Vitesse de boucherie',format:'percent',description:'Vitesse à laquelle cette personne découpe les animaux.',value:x=>Math.max(.1,butcherySpeed(x.pawn)*x.global),base:1,skill:['cooking',linear(.4,.06)],capacities:[hands(),eyes(.4)],global:true,minimum:.1},
  {id:'ButcheryFleshEfficiency',category:'PawnWork',priority:4522,label:'Rendement de la boucherie',format:'percent',description:'Part de la viande et du cuir réellement obtenue en découpant un animal.',value:x=>butcheryEfficiency(x.pawn),base:1,skill:['cooking',linear(.75,.025)],capacities:[hands(.9),eyes(.4)],minimum:0,maximum:1.5},
  {id:'ButcheryMechanoidSpeed',category:'PawnWork',priority:4521,label:'Vitesse de démontage des mécanoïdes',format:'percent',description:'Vitesse à laquelle cette personne démonte la carcasse d’un mécanoïde.',value:x=>Math.max(.1,mechSalvageSpeed(x.pawn)*x.global),base:1,skill:['crafting',linear(.4,.06)],capacities:[hands(),eyes(.4)],global:true,minimum:.1},
  {id:'ButcheryMechanoidEfficiency',category:'PawnWork',priority:4520,label:'Rendement du démontage des mécanoïdes',format:'percent',description:'Part des matériaux réellement récupérée sur la carcasse d’un mécanoïde.',value:x=>mechSalvageEfficiency(x.pawn),base:1,skill:['crafting',linear(.75,.025)],capacities:[hands(.9),eyes(.4)],minimum:0,maximum:1.5},
  {id:'DrugCookingSpeed',category:'PawnWork',priority:4510,label:'Vitesse de brassage',format:'percent',description:'Vitesse à laquelle cette personne prépare le moût et les drogues qui se cuisinent.',value:x=>Math.max(.1,brewingSpeed265(x.pawn)*x.global),base:1,skill:['cooking',linear(.4,.06)],capacities:[eyes(.3),hands()],global:true,minimum:.1},
  {id:'DrugSynthesisSpeed',neverDisabled:true,category:'PawnWork',priority:4511,label:'Vitesse de synthèse des drogues',format:'percent',description:'Vitesse de fabrication des médicaments et des drogues de laboratoire.',value:x=>Math.max(.1,medicineProductionSpeed(x.pawn)*x.global),base:1,skill:['intellectual',linear(.3,.0875)],capacities:[eyes(.6),hands()],global:true,minimum:.1},
  {id:'AnimalGatherYield',category:'PawnWork',priority:4502,label:'Rendement des animaux',format:'percent',description:'Part du lait ou de la laine réellement recueillie.',value:x=>animalGatherYield(x.pawn),base:1,skill:['animals',HARVEST],capacities:[hands(.3),eyes(.2)],minimum:0},
  {id:'AnimalGatherSpeed',category:'PawnWork',priority:4501,label:'Vitesse de traite et de tonte',format:'percent',description:'Vitesse à laquelle cette personne trait et tond les animaux.',value:x=>animalGatherSpeed(x.pawn,x.global),base:1,skill:['animals',linear(.04,.12)],capacities:[hands(),eyes(.5)],global:true,minimum:.1},
  {id:'MiningYield',category:'PawnWork',priority:4902,label:'Rendement du minage',format:'percent',description:'Part du minerai réellement extraite d’un filon.',value:x=>miningYield(x.pawn),base:1,skill:['mining',MINING],capacities:[hands(.3,1),eyes(.2)],minimum:0,maximum:1.25},
  {id:'MiningSpeed',category:'PawnWork',priority:4900,label:'Vitesse de minage',format:'percent',description:'Vitesse à laquelle cette personne frappe la roche.',value:x=>miningWorkSpeed(x.pawn,undefined,x.global),base:1,skill:['mining',linear(.04,.12)],capacities:[hands(),eyes(.5)],global:true,minimum:.1},
  {id:'DeepDrillingSpeed',category:'PawnWork',priority:4901,label:'Vitesse de forage profond',format:'percent',description:'Vitesse à laquelle cette personne fait avancer une foreuse.',value:x=>miningWorkSpeed(x.pawn,undefined,x.global),base:1,skill:['mining',linear(.04,.12)],capacities:[hands(),eyes(.5)],global:true,minimum:.1},
  {id:'ResearchSpeed',category:'PawnWork',priority:4500,label:'Vitesse de recherche',format:'percent',description:'Vitesse à laquelle cette personne fait avancer la recherche. Le banc et sa pièce la modifient ensuite.',value:x=>researchSpeed(x.pawn,x.global),base:1,skill:['intellectual',linear(.08,.115)],capacities:[hands(.5,1.1),eyes(.5,1.1)],global:true,minimum:.1},
  {id:'SmeltingSpeed',category:'PawnWork',priority:4500,label:'Vitesse de fonte',format:'percent',description:'Vitesse à laquelle cette personne fond les métaux et détruit les objets.',value:x=>Math.max(.1,smeltingSpeed(x.pawn)*x.global),base:1,capacities:[eyes(.3),hands()],global:true,minimum:.1},
  {id:'HuntingStealth',category:'PawnWork',priority:4500,label:'Discrétion à la chasse',format:'percent',description:'Réduit la chance que le gibier blessé se retourne contre le chasseur.',value:x=>pawnHuntingStealth348(x.pawn),
    explain:(x,text)=>{const raw=.05*x.level('shooting')*(.05*x.level('animals'))*x.c.moving;text.line('Valeur de base : 100 %').group('Compétences',(['shooting','animals'] as const).map(s=>`${BACKGROUND_SKILL_LABELS[s]} (${x.level(s)}) : ${factorText(.05*x.level(s))}`)).group('Santé',[capacityLine(x.c,{of:'moving',weight:1})]).line(`Avant la courbe : ${formatStat(raw,'percent')}`);}},
];
function glowAt(x:PersonStatContext):number {return sharedLightEnvironmentCache(x.world).read(x.world).lightAt(x.pawn);}
function shooting(x:PersonStatContext) {
  return shootingAccuracy(x.pawn.skills.shooting.level,x.c.sight,x.c.manipulation,shootingAccuracyInspirationOffset360(x.pawn)+shootingAccuracyOffset361(x.pawn));
}
/** Core parts Food, Rest, BedStat, Resting and Age of ImmunityGainSpeed. */
function personImmunity(x:PersonStatContext):{value:number;lines:string[]} {
  const {world,pawn}=x,resting=pawn.state==='sleeping'||pawn.state==='downed'||pawn.state==='resting',bed=resting?currentMedicalBed(world,pawn):undefined;
  const context={phase:0,hunger:pawn.hunger,rest:pawn.rest,posture:bed?'bed' as const:resting?'ground' as const:'standing' as const,starving:pawn.hunger<=0,restingBonus:!!bed||resting&&pawn.state!=='downed',
    ageImmunityFactor:humanAgeImmunityFactor(pawn.age),...superImmune361(pawn),...bed?{bedImmunityFactor:bedImmunityFactor(bed,world)}:{}};
  const record=pawn.health??createMedicalRecord(world.tick),value=immunityGainSpeed(record,context,x.c.bloodFiltration);
  const lines:string[]=[],add=(label:string,factor:number)=>{if(factor!==1)lines.push(`${label} : ${factorText(factor)}`);};
  add('Faim',pawn.hunger<=0?.7:pawn.hunger<12?.9:1);
  add('Fatigue',pawn.rest<1?.8:pawn.rest<14?.92:pawn.rest<28?.96:1);
  if(bed)add('Lit',bedImmunityFactor(bed,world));
  add('Repos',context.restingBonus?1.1:1);add('Âge',context.ageImmunityFactor);
  for(const id of pawn.traits??[])if(id==='super-immune')add(TRAITS[id].label,1.3);
  return {value,lines};
}

function personStat(rule:PersonStat,x:PersonStatContext):StatEntry|undefined {
  const skill=rule.skill?.[0]??rule.disabledBy,refusal=skill&&!rule.neverDisabled?backgroundSkillRefusal(x.pawn,skill):undefined,head={id:rule.id,category:rule.category,priority:rule.priority,label:rule.label};
  // StatWorker.IsDisabledFor: the line stays, without a value.
  if(refusal)return {...head,value:'—',raw:null,explanation:String(new StatExplanation(rule.description).line(`Cette personne ne peut jamais faire ce travail. ${refusal}`))};
  const raw=rule.value(x);if(rule.hideAt!==undefined&&Math.abs(raw-rule.hideAt)<1e-9)return;
  const value=formatStat(raw,rule.format),text=new StatExplanation(rule.description);
  if(rule.base!==undefined)text.line(`Valeur de base : ${formatStat(rule.base,rule.format)}`);
  let product=rule.base??1;
  if(rule.skill){const [id,factor]=rule.skill,level=x.level(id),f=factor(level);product*=f;text.group('Compétences',[`${BACKGROUND_SKILL_LABELS[id]} (${level}) : ${rule.format==='percent2'?`×${formatStat(f,'percent2')}`:factorText(f)}`]);}
  if(rule.capacities){product*=rule.capacities.reduce((p,c)=>p*capacityFactor(x.c,c),1);text.group('Santé',rule.capacities.map(c=>capacityLine(x.c,c)));}
  if(rule.global){product*=x.global;text.group('Autres statistiques',[`Vitesse de travail générale : ${factorText(x.global)}`]);}
  if(rule.light){product*=x.light;if(x.light!==1)text.group('Lumière',[`Éclairage de la case : ${factorText(x.light)}`]);}
  rule.explain?.(x,text);
  // The bounds of the StatDef, then whatever the lines above do not cover.
  if((rule.skill||rule.capacities)&&!rule.explain){
    if(rule.minimum!==undefined&&product<rule.minimum){product=rule.minimum;text.line(`Minimum : ${formatStat(rule.minimum,rule.format)}`);}
    if(rule.maximum!==undefined&&product>rule.maximum){product=rule.maximum;text.line(`Maximum : ${formatStat(rule.maximum,rule.format)}`);}
    text.remainder(raw,product);
  }
  return {...head,value,raw,explanation:String(text.final(value))};
}
/** Every statistic of a living person, in Core's order. */
export function personStats(world:World,pawn:Pawn):StatEntry[] {
  if(pawn.state==='dead')return [];
  const x=personStatContext(world,pawn);
  return sortStats(PERSON_STATS.flatMap(rule=>personStat(rule,x)??[]));
}
