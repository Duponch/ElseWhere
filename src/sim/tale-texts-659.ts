import type {CoreTale407} from './history-core-defs-407.ts';
import {RESEARCH_PARENT_LABELS} from './research-prerequisites.ts';

/* What each Core tale tells, in French written for Elsewhere (schema 659).
 * `label`: the line of the History tab (Tale.ShortSummary). `title`: the name
 * a work of art takes from it. `scene`: what the work shows, one complete
 * sentence per variant. In a scene {a} is the first person or animal of the
 * tale (Core's firstPawnSymbol), {b} the second one, {d} the def of the tale
 * (weapon, illness, skill, material). The sentence is only used when every
 * name it needs is known, so an imported tale with fewer facts still reads. */
export interface TaleText659 {label:string;title:string;scene:readonly string[]}

export const TALE_TEXTS_659:Readonly<Partial<Record<CoreTale407,TaleText659>>>=Object.freeze({
  CaravanFormed:{label:'Caravane formée',title:'le départ d’une caravane',scene:['{a} s’éloigne de la colonie, un sac sur l’épaule.','Une file de voyageurs quitte les murs ; {a} ferme la marche.']},
  CaravanFled:{label:'Caravane en fuite',title:'une fuite',scene:['{a} court vers le bord de la carte sans se retourner.','Derrière {a}, des silhouettes hostiles se rapprochent.']},
  CaravanAmbushDefeated:{label:'Embuscade repoussée',title:'une embuscade repoussée',scene:['{a} se tient debout au milieu des assaillants vaincus.','La poussière retombe autour de {a} et des chariots intacts.']},
  CaravanRemoteMining:{label:'Extraction en caravane',title:'une expédition minière',scene:['Loin de la colonie, {a} extrait du sol {d}.','{a} frappe une paroi isolée où affleure {d}.']},
  CaravanAssaultSuccessful:{label:'Assaut réussi',title:'un assaut victorieux',scene:['{a} lève une arme au-dessus des défenses ennemies.','Un établissement brûle ; {a} en franchit la porte.']},
  Captured:{label:'Capture',title:'une capture',scene:['{a} emmène {b} vers une cellule.','{b}, à genoux, tend les poignets à {a}.']},
  Recruited:{label:'Recrue convaincue',title:'une nouvelle recrue',scene:['{a} tend la main à {b}, qui la saisit.','{b} franchit la porte de la colonie aux côtés de {a}.']},
  Hunted:{label:'Animal chassé',title:'une chasse',scene:['{a} se penche sur {b}, à la fin de la traque.','{b} s’immobilise dans les herbes ; {a} vise.']},
  DidSurgery:{label:'Opération',title:'une opération',scene:['{a} opère {b} sous une lumière crue.','Des instruments entourent {b} ; les mains de {a} ne tremblent pas.']},
  ExecutedPrisoner:{label:'Prisonnier exécuté',title:'une exécution',scene:['{a} se tient devant {b}, tête baissée.','{b} attend le geste de {a}.']},
  KidnappedColonist:{label:'Enlèvement',title:'un enlèvement',scene:['{a} s’enfuit en portant {b}.','{b} tend un bras vers la colonie tandis que {a} l’emporte.']},
  TamedAnimal:{label:'Animal apprivoisé',title:'un apprivoisement',scene:['{b} mange dans la main de {a}.','{a} s’accroupit, immobile, devant {b}.']},
  KilledBy:{label:'Mort violente',title:'une mort',scene:['{a} s’effondre devant {b}.','L’ombre de {b} couvre {a}.','{a} s’effondre, seul.']},
  SoldPrisoner:{label:'Prisonnier vendu',title:'une vente',scene:['{a} compte des pièces ; {b} regarde ailleurs.','{b} suit un marchand, sous les yeux de {a}.']},
  TrainedAnimal:{label:'Animal dressé',title:'un dressage',scene:['{a} montre un geste à {b}, qui l’imite.','{b} attend l’ordre de {a}, les oreilles dressées.']},
  KilledColonist:{label:'Colon tué',title:'un colon tué',scene:['{a} a tué {b}.']},
  KilledColonyAnimal:{label:'Animal de la colonie tué',title:'un animal tué',scene:['{a} a tué {b}.']},
  DefeatedHostileFactionLeader:{label:'Chef ennemi vaincu',title:'la chute d’un chef',scene:['{a} a vaincu {b}.']},
  TradedWith:{label:'Échange commercial',title:'un échange',scene:['{a} et {b} se penchent sur une même balance.','{b} déballe ses marchandises devant {a}.']},
  BondedWithAnimal:{label:'Lien avec un animal',title:'un lien',scene:['{b} pose la tête sur les genoux de {a}.','{a} et {b} dorment dos à dos.']},
  BecameLover:{label:'Nouvel amour',title:'un amour',scene:['{a} et {b} se tiennent par la main.','{a} et {b} s’embrassent, à l’écart des autres.']},
  Breakup:{label:'Rupture',title:'une rupture',scene:['{a} tourne le dos à {b}.','{b} reste seul près d’une porte que {a} vient de fermer.']},
  Marriage:{label:'Mariage',title:'un mariage',scene:['{a} et {b} échangent leurs vœux devant l’assemblée.','{a} et {b} marchent côte à côte entre deux rangs d’invités.']},
  LaunchedShip:{label:'Départ du vaisseau',title:'le départ du vaisseau',scene:['{a} dort derrière une vitre ; au-dehors, la planète rapetisse.','Un vaisseau s’arrache au sol dans un nuage de feu, {a} à son bord.']},
  SocialFight:{label:'Bagarre',title:'une bagarre',scene:['{a} et {b} roulent au sol, les poings serrés.','{a} attrape {b} par le col ; une table vacille.']},
  CollapseDodged:{label:'Effondrement évité',title:'un effondrement évité',scene:['Des rochers tombent à un pas de {a}.','{a} bondit hors de la poussière d’un toit qui cède.']},
  Wounded:{label:'Blessure',title:'une blessure',scene:['{b} blesse {a}.','{a} serre une plaie sous le regard de {b}.','{a} regarde sa blessure sans un mot.']},
  Downed:{label:'Mis à terre',title:'une chute',scene:['{a} tombe sous les coups de {b}.','{a} rampe tandis que {b} s’avance.','{a} gît au sol et tend la main.']},
  KilledLongRange:{label:'Tué à distance',title:'un tir lointain',scene:['De très loin, {a} abat {b}.','{b} s’écroule ; à l’horizon, {a} abaisse une arme encore fumante.']},
  KilledMelee:{label:'Tué au corps à corps',title:'un corps à corps',scene:['{a} porte à {b} le coup décisif.','{a} et {b} s’affrontent de si près que leurs ombres se confondent.']},
  KilledMajorThreat:{label:'Menace majeure abattue',title:'une victoire',scene:['{a} se dresse devant la masse vaincue de {b}.','{b} domine toute la scène, mais c’est {a} qui reste debout.']},
  KilledCapacity:{label:'Mise à mort',title:'une mise à mort',scene:['{a} met fin aux jours de {b}.','{b} rend son dernier souffle devant {a}.']},
  KilledMortar:{label:'Tué au mortier',title:'un tir de mortier',scene:['Un obus de {a} s’abat sur {b}.','{a} règle un mortier ; au loin, {b} lève les yeux.']},
  Exhausted:{label:'Épuisement',title:'un épuisement',scene:['{a} s’endort debout, puis s’écroule.','{a} dort à même le sol, un outil encore en main.']},
  IllnessRevealed:{label:'Maladie déclarée',title:'une maladie',scene:['{a} tremble sous une couverture.','Le mal ronge {a} : {d}.']},
  HeatstrokeRevealed:{label:'Coup de chaleur',title:'la chaleur',scene:['Un soleil énorme écrase {a}.','{a} titube dans un air qui ondule.']},
  HypothermiaRevealed:{label:'Hypothermie',title:'le froid',scene:['La neige recouvre peu à peu {a}.','{a} souffle sur des doigts bleuis.']},
  ToxicityRevealed:{label:'Empoisonnement',title:'un poison',scene:['Une brume malsaine enveloppe {a}.','{a} tousse, une main sur la gorge.']},
  GaveBirth:{label:'Naissance',title:'une naissance',scene:['{a} lèche {b}, qui vient de naître.','{b} tente de se lever contre le flanc de {a}.']},
  CaravanAmbushedByHumanlike:{label:'Embuscade',title:'une embuscade',scene:['Des assaillants surgissent de part et d’autre de {a}.','{a} porte la main à une arme ; le chemin est barré.']},
  CaravanAmbushedByManhunter:{label:'Attaque d’animaux enragés',title:'une attaque de bêtes',scene:['Des bêtes enragées encerclent {a}.','{a} recule devant des gueules ouvertes.']},
  CaravanMeeting:{label:'Rencontre de caravanes',title:'une rencontre',scene:['{a} salue des voyageurs au croisement de deux pistes.','Deux caravanes se font face ; {a} avance d’un pas.']},
  CaravanDemand:{label:'Rançon exigée sur la route',title:'une rançon',scene:['{a} fait face à une main tendue et à dix canons.','Des bandits fouillent les bagages de {a}.']},
  MeteoriteImpact:{label:'Chute de météorite',title:'une météorite',scene:['Une traînée de feu traverse le ciel au-dessus de {a}.','{a} contemple un cratère qui fume encore.']},
  ToxicFallout:{label:'Retombées toxiques',title:'des retombées toxiques',scene:['Une neige verdâtre tombe sur {a}.','{a} regarde par une fenêtre un ciel malade.']},
  VolcanicWinter:{label:'Hiver volcanique',title:'un hiver volcanique',scene:['Un ciel de cendre pèse sur {a}.','{a} cherche un soleil devenu gris.']},
  Aurora:{label:'Aurore',title:'une aurore',scene:['Des rubans de lumière dansent au-dessus de {a}.','{a}, la tête renversée, regarde le ciel s’embraser sans bruit.']},
  Flashstorm:{label:'Orage de foudre',title:'un orage de foudre',scene:['La foudre frappe tout autour de {a}.','Des éclairs découpent la silhouette de {a}.']},
  Raid:{label:'Raid',title:'un raid',scene:['Des pillards franchissent la crête ; {a} donne l’alerte.','{a} se tient derrière un muret, face à une ligne d’assaillants.']},
  Infestation:{label:'Infestation',title:'une infestation',scene:['Le sol s’ouvre sous {a} et des insectes en jaillissent.','{a} brandit une lampe devant des dizaines d’yeux.']},
  ManhunterPack:{label:'Meute enragée',title:'une meute enragée',scene:['Une meute enragée fonce vers {a}.','{a} ferme une porte sur des griffes.']},
  ShipPartCrash:{label:'Chute d’un fragment de vaisseau',title:'la chute d’un fragment de vaisseau',scene:['Un fragment de vaisseau, planté dans le sol, domine {a}.','{a} observe une machine ancienne qui bourdonne.']},
  Eclipse:{label:'Éclipse',title:'une éclipse',scene:['Un disque noir couvre le soleil au-dessus de {a}.','{a} allume une torche en plein jour.']},
  EndGame_ShipEscape:{label:'Offre de voyage',title:'une promesse de départ',scene:['{a} écoute une voix venue des étoiles.','{a} suit du doigt une route qui mène à un vaisseau.']},
  Tornado:{label:'Tornade',title:'une tornade',scene:['Une colonne de vent soulève tout autour de {a}.','{a} s’agrippe à un poteau, les pieds dans le vide.']},
  TornadoFromItem:{label:'Tornade provoquée',title:'une tornade provoquée',scene:['{a} lève un appareil et le vent se met à tourner.','{b} voit grandir la tornade que {a} vient d’appeler.']},
  MinedValuable:{label:'Minerai précieux extrait',title:'un minerai précieux',scene:['{a} soulève à deux mains {d}.','Une veine brillante, {d}, court autour de {a}.']},
  CompletedLongConstructionProject:{label:'Construction terminée',title:'la fin d’un long chantier',scene:['{a} recule d’un pas devant son ouvrage : {d}.','{a} pose la dernière pièce : {d}.']},
  CompletedLongCraftingProject:{label:'Fabrication terminée',title:'la fin d’un long ouvrage',scene:['{a} lève à la lumière l’objet enfin achevé : {d}.','L’atelier est en désordre ; au centre, {a} et son ouvrage, {d}.']},
  AttendedParty:{label:'Fête',title:'une fête',scene:['{a} lève un verre à la santé de {b}.','{a} danse près du feu ; {b} bat la mesure.','{a} invite tout le monde à table.']},
  Meditated:{label:'Méditation',title:'une méditation',scene:['{a}, les yeux clos, respire lentement.','Autour de {a}, tout s’est arrêté.']},
  Prayed:{label:'Prière',title:'une prière',scene:['{a} murmure, les mains jointes.','{a} s’incline devant une lumière sans source.']},
  BuiltSnowman:{label:'Bonhomme de neige',title:'un bonhomme de neige',scene:['{a} coiffe un bonhomme de neige d’un vieux casque.','{a} et un bonhomme de neige se regardent.']},
  VisitedGrave:{label:'Visite d’une tombe',title:'une visite au cimetière',scene:['{a} se recueille devant la tombe de {b}.','{a} dépose un objet sur la terre où repose {b}.']},
  PlayedGame:{label:'Partie jouée',title:'une partie',scene:['{a} se penche sur le jeu : {d}.','{a} joue un coup décisif : {d}.','{a} joue, l’air grave.']},
  BuriedCorpse:{label:'Enterrement',title:'un enterrement',scene:['{a} referme la terre sur {b}.','{a} porte {b} vers une fosse ouverte.']},
  EnteredCryptosleep:{label:'Entrée en cryptosommeil',title:'un long sommeil',scene:['{a} se couche dans un caisson et ferme les yeux.','Le givre gagne la vitre derrière laquelle dort {a}.']},
  PutIntoCryptosleep:{label:'Mise en cryptosommeil',title:'un sommeil imposé',scene:['{a} referme un caisson sur {b}.','{a} porte {b} jusqu’à un caisson ouvert.']},
  Stripped:{label:'Dépouillement',title:'un dépouillement',scene:['{a} prend jusqu’à la dernière chemise de {b}.','{a} s’éloigne, les bras pleins des affaires de {b}.']},
  GainedMasterSkillWithPassion:{label:'Compétence maîtrisée',title:'une vocation',scene:['{a} atteint la maîtrise de son art : {d}.','Des années de passion se lisent dans les gestes de {a} : {d}.']},
  GainedMasterSkillWithoutPassion:{label:'Compétence maîtrisée',title:'une discipline',scene:['{a} atteint, à force de travail, la maîtrise : {d}.','{a} répète un geste mille fois refait : {d}.']},
  IncreasedMenagerie:{label:'Ménagerie agrandie',title:'une ménagerie',scene:['{b} rejoint la troupe d’animaux qui suit {a}.','{a} marche entouré de bêtes ; {b} ouvre la voie.']},
  MajorThreat:{label:'Menace majeure',title:'une menace majeure',scene:[]},
  TileSettled:{label:'Nouvelle colonie',title:'la fondation de la colonie',scene:[]},
  LandedInPod:{label:'Atterrissage en capsule',title:'un atterrissage en capsule',scene:['{a} sort d’une capsule encore brûlante.','Une capsule éventre le sol ; {a} en écarte la porte.']},
  Vomited:{label:'Malaise',title:'un malaise',scene:['{a} se plie en deux.','{a} se détourne des autres, la main sur la bouche.']},
  Drunk:{label:'Ivresse',title:'une ivresse',scene:['{a} discute avec un tonneau vide.','{a} marche de travers entre deux tables.']},
  WasOnFire:{label:'En feu',title:'une personne en flammes',scene:['Des flammes entourent {a}, qui court.','{a} se roule au sol pour étouffer le feu.']},
  MentalStateBerserk:{label:'Fureur',title:'une fureur',scene:['{a} hurle, les yeux révulsés.','{a} frappe tout ce qui bouge.']},
  MentalStateGaveUp:{label:'Abandon',title:'un abandon',scene:['{a} s’éloigne de la colonie sans se retourner.','{a} laisse tomber ses affaires et s’en va.']},
  WalkedNaked:{label:'Promenade sans vêtements',title:'une promenade sans vêtements',scene:['{a} marche nu parmi des gens habillés.','{a} avance sans vêtement et sans gêne.']},
  AteRawHumanlikeMeat:{label:'Chair humaine crue',title:'un repas interdit',scene:['{a} mord dans une viande crue dont la forme est trop familière.','{a} mange seul, dans l’ombre.']},
  CraftedArt:{label:'Œuvre remarquable',title:'une œuvre remarquable',scene:['{a} sculpte une œuvre qui représente elle-même {a}.','{a} s’éloigne pour juger son travail d’un œil.']},
  StruckMineable:{label:'Filon mis au jour',title:'un filon',scene:['La pioche de {a} découvre {d}.','{a} approche une lampe de la roche, où brille {d}.']},
  FinishedResearchProject:{label:'Recherche achevée',title:'une découverte',scene:['{a} trace le dernier trait d’un schéma : {d}.','{a} lève les bras au milieu de ses notes : {d}.']},
  ButcheredHumanlikeCorpse:{label:'Corps humain dépecé',title:'un acte interdit',scene:['{a} a dépecé un corps humain.']},
  ReadBook:{label:'Lecture',title:'une lecture',scene:['{a} lit à la lueur d’une lampe : {d}.','{a} lit, absorbé, un livre épais.']},
});
const FALLBACK:TaleText659={label:'Récit',title:'un moment de la colonie',scene:[]};
export const taleText659=(def:CoreTale407):TaleText659=>TALE_TEXTS_659[def]??FALLBACK;

/** The French name of the tale's def, when it is known: text recorded here
 * (`type` Label), a research project, or the title of the thing. */
export function taleDetail659(tale:{subject?:{def:string;type?:string};thing?:{def:string;title?:string}}):string|undefined {
  if(tale.thing?.title)return tale.thing.title;
  if(tale.subject?.type==='Label')return tale.subject.def;
  return tale.subject?.type==='ResearchProjectDef'?(RESEARCH_PARENT_LABELS as Readonly<Record<string,string|undefined>>)[tale.subject.def]:undefined;
}
export interface TaleNames659 {readonly a?:string;readonly b?:string;readonly d?:string}
/** The scenes whose names are all known, already filled in. */
export function taleScenes659(def:CoreTale407,names:TaleNames659):string[] {
  const out:string[]=[];
  for(const scene of taleText659(def).scene){
    let missing=false;
    const text=scene.replace(/\{([abd])\}/g,(_,key:'a'|'b'|'d')=>{const name=names[key];if(!name)missing=true;return name??'';});
    if(!missing)out.push(text);
  }
  // A shorter sentence (without the second party) only serves when it is missing.
  const full=names.b?out.filter(text=>text.includes(names.b!)):out;
  return full.length?full:out;
}
