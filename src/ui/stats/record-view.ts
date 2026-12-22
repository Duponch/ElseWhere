/** The « Bilans » tab of a person (Core RecordsCardUtility): durations on the
 * left, counts on the right, every record shown even at zero. */
import {CORE_RECORD_DEFS_407} from '../../sim/history-core-defs-407.ts';
import {isTimeRecord652,recordIndex652,recordValues652,type RecordDef652} from '../../sim/pawn-records-652.ts';
import type {World} from '../../sim/types.ts';

/** Label and description, written for Elsewhere. */
export const RECORD_TEXTS:Readonly<Record<RecordDef652,readonly [string,string]>>={
  Kills:['Victimes','Êtres vivants et machines que cette personne a tués ou détruits.'],
  KillsHumanlikes:['Humains tués','Humains que cette personne a tués.'],
  KillsAnimals:['Animaux tués','Animaux que cette personne a tués, à la chasse ou au combat.'],
  KillsMechanoids:['Mécanoïdes détruits','Machines de guerre que cette personne a détruites.'],
  PawnsDowned:['Adversaires mis à terre','Êtres vivants que cette personne a mis hors d’état de se tenir debout.'],
  PawnsDownedHumanlikes:['Humains mis à terre','Humains que cette personne a mis hors d’état de se tenir debout.'],
  PawnsDownedAnimals:['Animaux mis à terre','Animaux que cette personne a mis hors d’état de se tenir debout.'],
  PawnsDownedMechanoids:['Mécanoïdes mis à terre','Machines que cette personne a immobilisées.'],
  ShotsFired:['Coups tirés','Projectiles tirés par cette personne avec une arme à distance.'],
  Headshots:['Tirs en pleine tête','Coups à distance de cette personne qui ont touché une tête.'],
  DamageDealt:['Dégâts infligés','Total des dégâts que cette personne a causés.'],
  DamageTaken:['Dégâts subis','Total des dégâts que cette personne a reçus.'],
  TimesInMentalState:['Crises','Nombre de fois où cette personne a perdu le contrôle d’elle-même.'],
  TimesOnFire:['Fois en feu','Nombre de fois où cette personne a pris feu.'],
  FiresExtinguished:['Feux éteints','Foyers que cette personne a éteints.'],
  OperationsReceived:['Opérations subies','Opérations chirurgicales faites sur cette personne.'],
  OperationsPerformed:['Opérations faites','Opérations chirurgicales faites par cette personne.'],
  TimesTendedTo:['Soins reçus','Nombre de fois où les blessures ou les maladies de cette personne ont été soignées.'],
  TimesTendedOther:['Soins donnés','Nombre de fois où cette personne a soigné quelqu’un d’autre.'],
  PeopleCaptured:['Personnes capturées','Personnes que celle-ci a faites prisonnières.'],
  PrisonersRecruited:['Prisonniers recrutés','Prisonniers que cette personne a convaincus de rejoindre la colonie.'],
  PrisonersChatted:['Conversations avec des prisonniers','Discussions de cette personne avec un prisonnier pour le recruter ou affaiblir sa résistance.'],
  AnimalsTamed:['Animaux apprivoisés','Animaux sauvages que cette personne a apprivoisés.'],
  AnimalsSlaughtered:['Animaux abattus','Animaux de la colonie que cette personne a abattus.'],
  MealsCooked:['Repas cuisinés','Repas préparés par cette personne.'],
  ThingsConstructed:['Constructions','Bâtiments et sols construits par cette personne.'],
  ThingsInstalled:['Objets installés','Meubles que cette personne a installés.'],
  ThingsRepaired:['Réparations','Bâtiments que cette personne a remis en état.'],
  ThingsCrafted:['Objets fabriqués','Objets fabriqués par cette personne à un poste de travail.'],
  ThingsHauled:['Objets transportés','Piles que cette personne a portées jusqu’à une destination.'],
  PlantsSown:['Plantes semées','Plantes semées par cette personne.'],
  PlantsHarvested:['Plantes récoltées','Plantes récoltées ou coupées par cette personne.'],
  CellsMined:['Cases minées','Cases de roche ou de minerai que cette personne a creusées.'],
  MessesCleaned:['Saletés nettoyées','Saletés que cette personne a nettoyées.'],
  ResearchPointsResearched:['Points de recherche','Travail de recherche fourni par cette personne.'],
  CorpsesBuried:['Corps enterrés','Corps que cette personne a mis dans une tombe ou un sarcophage.'],
  NutritionEaten:['Nutrition consommée','Nourriture mangée par cette personne.'],
  BodiesStripped:['Corps dépouillés','Corps ou personnes à terre que celle-ci a dépouillés de leurs affaires.'],
  ThingsUninstalled:['Objets désinstallés','Meubles que cette personne a désinstallés.'],
  ThingsDeconstructed:['Démontages','Bâtiments et sols que cette personne a démontés.'],
  ArtifactsActivated:['Artefacts activés','Artefacts psychiques que cette personne a utilisés.'],
  ContainersOpened:['Conteneurs ouverts','Caissons et caisses que cette personne a ouverts.'],
  SwitchesFlicked:['Interrupteurs actionnés','Interrupteurs et appareils que cette personne a allumés ou éteints.'],
  TimeAsColonistOrColonyAnimal:['Dans la colonie','Temps passé comme membre de la colonie.'],
  TimeAsQuestLodger:['Comme hôte','Temps passé comme hôte de la colonie pour une quête.'],
  TimeAsPrisoner:['En prison','Temps passé comme prisonnier.'],
  TimeInBed:['Au lit','Temps passé couché.'],
  TimeInBedForMedicalReasons:['Au lit pour raison médicale','Temps passé couché pour guérir ou recevoir des soins.'],
  TimeDowned:['À terre','Temps passé hors d’état de se tenir debout.'],
  TimeGettingFood:['À manger','Temps passé à chercher et prendre un repas.'],
  TimeGettingJoy:['À se divertir','Temps passé à des loisirs.'],
  TimeUnderRoof:['Sous un toit','Temps passé à l’abri d’un toit.'],
  TimeDrafted:['Mobilisé','Temps passé mobilisé.'],
  TimeOnFire:['En feu','Temps passé à brûler.'],
  TimeInMentalState:['En crise','Temps passé hors de son propre contrôle.'],
  TimeHauling:['À transporter','Temps de travail passé à transporter.'],
  TimeHandlingAnimals:['Auprès des animaux','Temps de travail passé à s’occuper des animaux.'],
  TimeFirefighting:['Contre le feu','Temps de travail passé à lutter contre le feu.'],
  TimeWardening:['Auprès des prisonniers','Temps de travail passé à s’occuper des prisonniers.'],
  TimeHunting:['À chasser','Temps de travail passé à chasser.'],
  TimeConstructing:['À construire','Temps de travail passé à construire.'],
  TimeTreatingAndFeeding:['À soigner','Temps de travail passé à soigner et nourrir des patients.'],
  TimeResearching:['À chercher','Temps de travail passé à la recherche.'],
  TimeCleaning:['À nettoyer','Temps de travail passé à nettoyer.'],
  TimeRepairing:['À réparer','Temps de travail passé à réparer.'],
  TimeMining:['À miner','Temps de travail passé à miner.'],
  TimeSowingAndHarvesting:['Aux cultures','Temps de travail passé à semer et récolter.'],
};
/** RecordDef.displayOrder: the kills first, then the downed, then the rest. */
const order=(def:RecordDef652):number=>def.startsWith('Kills')?0:def.startsWith('PawnsDowned')?1:2;

/** GenDate.ToStringTicksToPeriod of a number of Core ticks. */
export function periodLabel(ticks:number):string {
  const plain=(value:number,one:string,many:string)=>{const text=(Math.round(value*10)/10).toLocaleString('fr-FR',{maximumFractionDigits:1});return `${text} ${Math.round(value*10)/10>=2?many:one}`;};
  if(ticks<2500&&(ticks<600||Math.round(ticks/2500*10)===0)){const seconds=Math.round(ticks/60);return `${seconds} seconde${seconds>=2?'s':''}`;}
  if(ticks<2500)return plain(ticks/2500,'heure','heures');
  if(ticks<60000){const hours=Math.round(ticks/2500);return `${hours} heure${hours>=2?'s':''}`;}
  return ticks<3600000?plain(ticks/60000,'jour','jours'):plain(ticks/3600000,'an','ans');
}
export interface RecordLine {def:RecordDef652;label:string;value:string;description:string}
export function recordView(world:World,actorId:number):{time:RecordLine[];misc:RecordLine[]} {
  const values=recordValues652(world,actorId),time:RecordLine[]=[],misc:RecordLine[]=[];
  for(const def of [...CORE_RECORD_DEFS_407].sort((a,b)=>order(a)-order(b)||recordIndex652(a)-recordIndex652(b))){
    const amount=values?.[recordIndex652(def)]??0,[label,description]=RECORD_TEXTS[def];
    if(isTimeRecord652(def))time.push({def,label,description,value:periodLabel(amount)});
    else misc.push({def,label,description,value:amount.toLocaleString('fr-FR',{maximumFractionDigits:2})});
  }
  return {time,misc};
}
