import type {Scenario655,ScenarioPart655} from './scenario-model-655.ts';

/** The four classic scenarios of Core (Scenarios_Classic.xml) as data: the
 * parts, their order and their numbers. The start itself reads them through
 * startPlan655, so these instances are the single source of a classic start.
 * Texts are written for Elsewhere. This module holds data only: it is imported
 * by the lowest layers of the starting birth. */
const starter={context:'PlayerStarter' as const};
const freeze=(scenario:Scenario655):Readonly<Scenario655>=>Object.freeze({...scenario,parts:Object.freeze(scenario.parts.map(p=>Object.freeze(p))) as unknown as ScenarioPart655[]});
export const CLASSIC_SCENARIOS_655=Object.freeze({
 crashlanded:freeze({name:'Atterrissage forcé',faction:'PlayerColony',
  summary:'Trois rescapés d’un naufrage spatial, l’expérience classique.',
  description:'Trois personnes sortent d’un caisson de cryptosommeil au milieu d’un vaisseau qui se disloque et sautent dans les dernières capsules. Il faut bâtir un abri avec ce qui est tombé autour d’elles.',
  parts:[
   {def:'ConfigPage_ConfigureStartingPawns',count:3,choices:8},{def:'PlayerPawnsArriveMethod',method:'DropPods'},
   {def:'ForcedHediff',hediff:'CryptosleepSickness',min:1,max:1,chance:.5,...starter,hideOffMap:true},
   {def:'StartingThing_Defined',item:'silver',count:800},{def:'StartingThing_Defined',item:'survival-meal',count:50},{def:'StartingThing_Defined',item:'medicine',count:30},
   {def:'StartingThing_Defined',item:'component',count:30},{def:'StartingThing_Defined',item:'bolt-action-rifle',count:1},{def:'StartingThing_Defined',item:'revolver',count:1},
   {def:'StartingThing_Defined',item:'plasteel-knife',count:1},{def:'StartingThing_Defined',item:'flak-pants',count:1},{def:'StartingThing_Defined',item:'flak-vest',count:1},
   {def:'StartingThing_Defined',item:'plasteel-flak-helmet',count:1},{def:'StartingAnimal',kind:null,count:1,bond:1},
   {def:'ScatterThingsNearPlayerStart',item:'steel',count:450,roof:true},{def:'ScatterThingsNearPlayerStart',item:'wood',count:300,roof:true},
   {def:'ScatterThingsAnywhere',item:'ship-chunk',count:3,roof:false},{def:'ScatterThingsAnywhere',item:'steel',count:720,roof:true},{def:'ScatterThingsAnywhere',item:'survival-meal',count:7,roof:true},
   {def:'GameStartDialog',text:'Vous vous réveillez dans votre caisson de cryptosommeil, au son des sirènes et du métal qui se déchire. Vous atteignez une capsule de survie juste avant que le vaisseau ne se brise.\n\nUn peu plus tard, vous touchez le sol de cette planète inconnue, au milieu des débris.\n\nIl faut maintenant un toit, de quoi manger et un moyen de repartir.'},
  ]}),
 'lost-tribe':freeze({name:'Tribu perdue',faction:'PlayerTribe',
  summary:'Cinq membres d’une tribu détruite repartent de presque rien, avec des recherches plus lentes.',
  description:'Des machines tueuses venues du ciel ont anéanti votre tribu. Cinq survivants ont fui à travers les terres sauvages, affamés, avec leurs bêtes et quelques armes simples. Ils connaissent peu de techniques.',
  parts:[
   {def:'ConfigPage_ConfigureStartingPawns',count:5,choices:8},{def:'PlayerPawnsArriveMethod',method:'Standing'},
   {def:'ForcedHediff',hediff:'Malnutrition',min:.2,max:.4,chance:.5,...starter},{def:'SetNeedLevel',need:'Food',min:0,max:.1,chance:1,...starter},
   {def:'StartingThing_Defined',item:'silver',count:200},{def:'StartingThing_Defined',item:'pemmican',count:400},{def:'StartingThing_Defined',item:'herbal-medicine',count:20},
   {def:'StartingThing_Defined',item:'wood-club',count:1},{def:'StartingThing_Defined',item:'steel-ikwa',count:1},{def:'StartingThing_Defined',item:'jade-knife',count:1},
   {def:'StartingThing_Defined',item:'short-bow',count:2},{def:'StartingThing_Defined',item:'pila',count:1},{def:'StartingAnimal',kind:null,count:3,bond:1},
   {def:'ScatterThingsNearPlayerStart',item:'wood',count:500,roof:true},
   {def:'GameStartDialog',text:'La tribu a été détruite par des machines tombées du ciel. Vous avez rassemblé quelques bêtes et des vivres, puis vous avez marché pendant des jours sans savoir où aller.\n\nCet endroit paraît sûr. Vous êtes affamés, mais vivants.\n\nC’est ici que la tribu va renaître.'},
  ]}),
 'rich-explorer':freeze({name:'Le riche explorateur',faction:'PlayerColony',
  summary:'Une seule personne, bien équipée, cherche l’aventure.',
  description:'Vous avez quitté un monde trop calme avec un bon fusil, de l’argent et un animal de compagnie. Le vaisseau vous dépose seul sur un monde que personne ne surveille.',
  parts:[
   {def:'ConfigPage_ConfigureStartingPawns',count:1,choices:8},{def:'PlayerPawnsArriveMethod',method:'DropPods'},{def:'StartingResearch',project:'gun-turrets'},
   {def:'StartingThing_Defined',item:'silver',count:2000},{def:'StartingThing_Defined',item:'gold',count:30},{def:'StartingThing_Defined',item:'survival-meal',count:40},
   {def:'StartingThing_Defined',item:'glitterworld-medicine',count:30},{def:'StartingThing_Defined',item:'component',count:30},{def:'StartingThing_Defined',item:'charge-rifle',count:1},
   {def:'StartingAnimal',kind:null,count:1,bond:1},{def:'ScatterThingsNearPlayerStart',item:'steel',count:450,roof:true},{def:'ScatterThingsNearPlayerStart',item:'wood',count:300,roof:true},
   {def:'GameStartDialog',text:'La vie confortable de votre monde d’origine ne vous suffisait plus. Vous avez acheté un passage, une arme et des provisions, et demandé à être déposé loin de tout.\n\nVotre capsule vient de se poser. Il n’y a ici ni loi ni secours.\n\nVous vouliez l’aventure : elle commence.'},
  ]}),
 'naked-brutality':freeze({name:'Brutalité nue',faction:'PlayerColony',
  summary:'Une seule personne, sans vêtements ni matériel.',
  description:'Vous vous réveillez seul dans une capsule qui tombe, sans vêtements, sans arme et sans vivres. Il faut survivre avec ce que la terre veut bien donner.',
  parts:[
   {def:'ConfigPage_ConfigureStartingPawns',count:1,choices:8},{def:'PlayerPawnsArriveMethod',method:'DropPods'},{def:'Naked',chance:1,...starter},{def:'NoPossessions'},
   {def:'GameStartDialog',text:'Vous ouvrez les yeux, nu, sur le sol froid d’une capsule. Vous ne savez pas qui vous y a mis ni pourquoi.\n\nLa porte s’ouvre sur un monde inconnu. Vous n’avez rien : ni vêtement, ni outil, ni nourriture.\n\nIl va falloir faire vite.'},
  ]}),
} satisfies Record<string,Readonly<Scenario655>>);
