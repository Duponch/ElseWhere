/** Identifiers admitted from RimWorld 1.6.4871 Data/Core.
 * Gameplay and presentation strings are authored separately. */
export const CORE_TALES_407=[
  'AteRawHumanlikeMeat','AttendedParty','Aurora','BecameLover','BondedWithAnimal','Breakup',
  'BuiltSnowman','BuriedCorpse','ButcheredHumanlikeCorpse','Captured','CaravanAmbushDefeated','CaravanAmbushedByHumanlike',
  'CaravanAmbushedByManhunter','CaravanAssaultSuccessful','CaravanDemand','CaravanFled','CaravanFormed','CaravanMeeting',
  'CaravanRemoteMining','CollapseDodged','CompletedLongConstructionProject','CompletedLongCraftingProject','CraftedArt','DefeatedHostileFactionLeader',
  'DidSurgery','Downed','Drunk','Eclipse','EndGame_ShipEscape','EnteredCryptosleep',
  'ExecutedPrisoner','Exhausted','FinishedResearchProject','Flashstorm','GainedMasterSkillWithPassion','GainedMasterSkillWithoutPassion',
  'GaveBirth','HeatstrokeRevealed','Hunted','HypothermiaRevealed','IllnessRevealed','IncreasedMenagerie',
  'Infestation','KidnappedColonist','KilledBy','KilledCapacity','KilledColonist','KilledColonyAnimal',
  'KilledLongRange','KilledMajorThreat','KilledMelee','KilledMortar','LandedInPod','LaunchedShip',
  'MajorThreat','ManhunterPack','Marriage','Meditated','MentalStateBerserk','MentalStateGaveUp',
  'MeteoriteImpact','MinedValuable','PlayedGame','Prayed','PutIntoCryptosleep','Raid',
  'ReadBook','Recruited','ShipPartCrash','SocialFight','SoldPrisoner','Stripped',
  'StruckMineable','TamedAnimal','TileSettled','Tornado','TornadoFromItem','ToxicFallout',
  'ToxicityRevealed','TradedWith','TrainedAnimal','VisitedGrave','VolcanicWinter','Vomited',
  'WalkedNaked','WasOnFire','Wounded',
] as const;
export type CoreTale407=typeof CORE_TALES_407[number];
const taleDefs=new Set<string>(CORE_TALES_407);
export const isCoreTale407=(value:unknown):value is CoreTale407=>typeof value==='string'&&taleDefs.has(value);

export const CORE_INTERACTIONS_407=[
  'AnimalChat','Breakup','BuildRapport','Chitchat','DeepTalk','Insult',
  'KindWords','MarriageProposal','Nuzzle','RecruitAttempt','ReleaseToWild','RomanceAttempt',
  'Slight','SparkJailbreak','TameAttempt','TrainAttempt',
] as const;
export type CoreInteraction407=typeof CORE_INTERACTIONS_407[number];
const interactionDefs=new Set<string>(CORE_INTERACTIONS_407);
export const isCoreInteraction407=(value:unknown):value is CoreInteraction407=>typeof value==='string'&&interactionDefs.has(value);

export const HISTORY_SERIES_407={
  Wealth_Total:{interval:30000,label:'Patrimoine total'},
  Wealth_Items:{interval:30000,label:'Valeur des objets'},
  Wealth_Buildings:{interval:30000,label:'Valeur des bâtiments'},
  Wealth_Pawns:{interval:30000,label:'Valeur des personnes'},
  FreeColonists:{interval:30000,label:'Colons libres'},
  Prisoners:{interval:30000,label:'Prisonniers'},
  ColonistMood:{interval:30000,label:'Humeur des colons'},
  Adaptation:{interval:60000,label:'Adaptation du conteur'},
  ThreatPoints:{interval:30000,label:'Points de menace'},
  PopAdaptation:{interval:60000,label:'Adaptation démographique'},
  PopIntent:{interval:60000,label:'Intention démographique'},
} as const;
export type HistorySeriesKind407=keyof typeof HISTORY_SERIES_407;
export const isHistorySeriesKind407=(value:unknown):value is HistorySeriesKind407=>typeof value==='string'&&Object.hasOwn(HISTORY_SERIES_407,value);

export const CORE_MESSAGES_407={
  ThreatBig:'Menace majeure',ThreatSmall:'Menace',PawnDeath:'Décès',NegativeHealthEvent:'Santé',
  NegativeEvent:'Mauvaise nouvelle',NeutralEvent:'Événement',TaskCompletion:'Travail terminé',
  PositiveEvent:'Bonne nouvelle',SituationResolved:'Situation résolue',RejectInput:'Action refusée',
  CautionInput:'Attention',SilentInput:'Information',
} as const;
export type CoreMessage407=keyof typeof CORE_MESSAGES_407;
export const isCoreMessage407=(v:unknown):v is CoreMessage407=>typeof v==='string'&&Object.hasOwn(CORE_MESSAGES_407,v);

/** Core 1.6 DefMap<RecordDef,float> order, Misc followed by Time. */
export const CORE_RECORD_DEFS_407=[
  'Kills','KillsHumanlikes','KillsAnimals','KillsMechanoids','PawnsDowned','PawnsDownedHumanlikes',
  'PawnsDownedAnimals','PawnsDownedMechanoids','ShotsFired','Headshots','DamageDealt','DamageTaken',
  'TimesInMentalState','TimesOnFire','FiresExtinguished','OperationsReceived','OperationsPerformed','TimesTendedTo',
  'TimesTendedOther','PeopleCaptured','PrisonersRecruited','PrisonersChatted','AnimalsTamed','AnimalsSlaughtered',
  'MealsCooked','ThingsConstructed','ThingsInstalled','ThingsRepaired','ThingsCrafted','ThingsHauled',
  'PlantsSown','PlantsHarvested','CellsMined','MessesCleaned','ResearchPointsResearched','CorpsesBuried',
  'NutritionEaten','BodiesStripped','ThingsUninstalled','ThingsDeconstructed','ArtifactsActivated','ContainersOpened',
  'SwitchesFlicked',
  'TimeAsColonistOrColonyAnimal','TimeAsQuestLodger','TimeAsPrisoner','TimeInBed','TimeInBedForMedicalReasons','TimeDowned',
  'TimeGettingFood','TimeGettingJoy','TimeUnderRoof','TimeDrafted','TimeOnFire','TimeInMentalState',
  'TimeHauling','TimeHandlingAnimals','TimeFirefighting','TimeWardening','TimeHunting','TimeConstructing',
  'TimeTreatingAndFeeding','TimeResearching','TimeCleaning','TimeRepairing','TimeMining','TimeSowingAndHarvesting',
] as const;
