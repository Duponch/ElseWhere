import type {BackgroundDefinition,BackgroundSkillId} from './colonist-backgrounds.ts';

type Theme=readonly [title:string,childTitle:string,adult:string,child:string];
const THEMES:Readonly<Record<BackgroundSkillId,Theme>>={
 shooting:['Tir de précision','Initiation au tir','Au champ de tir, la première leçon était de relâcher la détente dès que la cible disparaissait.','A appris à attendre le bon moment avant de lâcher une flèche ou de presser la détente.'],
 melee:['Combat rapproché','Exercices de lutte','A appris à sortir d’une prise sans céder de terrain et à laisser l’autre se fatiguer.','Les jeux de cour se terminaient souvent par un concours de lutte. Il fallait savoir tomber et se relever.'],
 construction:['Chantiers de fortune','Jeunesse sur les chantiers','A repris des toits de travers, étayé des galeries et appris à reconnaître une poutre qui allait céder.','A porté les outils avant de découvrir pourquoi certains murs tenaient sans mortier.'],
 mining:['Travail sous la roche','Enfance près des mines','A appris à lire les veines dans la poussière et à rentrer quand la roche craquait.','Reconnaissait les instruments de la mine au bruit que faisait chacun dans la galerie.'],
 cooking:['Cuisine de réserve','Aide en cuisine','A appris à nourrir une tablée quand les provisions ne permettaient aucun gaspillage.','Avait le droit de goûter le bouillon et finissait toujours par aider à préparer le repas.'],
 plants:['Saisons de culture','Enfance aux cultures','A conduit des récoltes sur des sols capricieux et appris à conserver les semences des meilleures saisons.','Savait quelles pousses épargner en désherbant et gardait des graines dans ses poches.'],
 animals:['Vie auprès des bêtes','Jeunesse dans les enclos','A pris l’habitude d’observer un troupeau avant d’ouvrir le premier portail.','Passait de longues heures dans les enclos à distinguer les cris et les allures des bêtes.'],
 crafting:['Travail d’atelier','Apprentissage des outils','A appris à reprendre les pièces ratées pour économiser une matière première difficile à remplacer.','Les adultes confiaient d’abord les pièces de rebut. Certaines ont fini par servir à de vraies réparations.'],
 artistic:['Création et commandes','Jeunesse de création','A dessiné, taillé et composé pour que les lieux de passage gardent quelque chose de leurs habitants.','Fabriquait des figures avec les chutes de bois que personne ne réclamait.'],
 medicine:['Soins de terrain','Premiers soins','A appris la médecine là où une mauvaise décision pouvait coûter la seule trousse de soins disponible.','A commencé par tenir une lampe et laver des linges. Au bout d’un temps, les gestes ont pris un sens.'],
 social:['Affaires et médiation','Jeunesse au milieu du monde','S’est souvent retrouvé à faire asseoir autour d’une même table des gens qui s’étaient promis de ne plus se parler.','Écoutait les négociations des adultes, puis inventait ses propres accords pour finir les disputes.'],
 intellectual:['Étude et recherche','Enfance studieuse','A tenu des carnets pour retrouver le chemin des expériences qui avaient échoué.','Remplissait des cahiers de questions, quitte à apprendre comment fabriquer les instruments pour y répondre.'],
};

const PLACE_TEXTS:readonly (readonly [RegExp,Theme])[]=[
 [/^(?:Abandoned|Orphan|Street|Runaway|Feral|WildChild)/,['Vie sans attache','Jeunesse sans foyer stable','A longtemps changé de refuge au gré des saisons et des gens disposés à ouvrir leur porte.','A appris quels seuils restaient ouverts le soir et quels adultes tiendraient parole.']],
 [/^(?:Space|Starship|Ship|Spacer|Navy|SpaceStation)/,['Vie à bord','Enfance à bord','Les quarts rythmaient la vie sur le vaisseau. Une panne aux heures calmes restait une affaire collective.','A grandi avec le bourdonnement des machines derrière les cloisons. Le silence était signe de panne.']],
 [/^(?:Tribal|Nomad|Clan|Village)/,['Vie de clan','Jeunesse dans le clan','Les décisions se prenaient au retour des équipes, autour des ressources que tout le monde avait contribué à rapporter.','A accompagné les adultes dans leurs tournées et appris très tôt les chemins que la saison rendait dangereux.']],
 [/^(?:Prison|Slave|Captive|Convict|Inmate)/,['Années sous surveillance','Jeunesse sous tutelle','Les journées se réglaient sur les rondes. Il fallait trouver du travail utile avec ce qui passait entre les portes.','A grandi sous des règles qu’on lui expliquait rarement. Les petits services rendaient parfois les journées plus supportables.']],
 [/^(?:Refugee|WarOrphan|WarChild|Survivor|Disaster)/,['Départ forcé','Jeunesse en déplacement','A quitté des lieux devenus inhabitables et appris à recommencer dans des abris provisoires.','Les premiers souvenirs sont ceux de sacs toujours prêts et de gens qui partageaient leur feu pour une nuit.']],
];
const FALLBACK:Theme=['Vie de communauté','Jeunesse dans la communauté','A vécu parmi des gens qui partageaient les travaux et les réserves, avec des responsabilités qui changeaient avec les saisons.','A grandi dans une petite communauté et appris auprès de celles et ceux qui y assuraient le quotidien.'];

/** Original Elsewhere prose for the solid catalogue. Scene and learned
 * practice follow the stable story identifier and its recorded skill gains. */
export function solidBackstoryText487(id:string,slot:'childhood'|'adulthood',gains:BackgroundDefinition['gains']):{label:string;labelShort:string;description:string} {
 const skills=(Object.entries(gains) as [BackgroundSkillId,number][]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
 const practice=skills[0]?THEMES[skills[0][0]]:undefined,place=PLACE_TEXTS.find(([pattern])=>pattern.test(id))?.[1];
 const theme=place??practice??FALLBACK,child=slot==='childhood',label=theme[child?1:0];
 const secondary=place&&practice?practice:skills[1]?THEMES[skills[1][0]]:undefined;
 return {label,labelShort:label,description:theme[child?3:2]+(secondary?' '+secondary[child?3:2]:'')};
}
