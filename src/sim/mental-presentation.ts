import {knownCell256} from './exploration-visibility-256.ts';
import type { Cell,Pawn,Structure,World } from './types.ts';
import { MENTAL_CRISIS_CATALOG,mentalCrisisLabel } from './mental-catalog.ts';
import { animalSpecies } from './animal-species.ts';
import { structureById } from './structure-navigation.ts';
import { isAggressiveMentalCrisis } from './mental-state.ts';

export { mentalCrisisLabel } from './mental-catalog.ts';
export type MentalCrisisKind=keyof typeof MENTAL_CRISIS_CATALOG;

const descriptions:Readonly<Record<MentalCrisisKind,string>>={
  'sad-wander':'ne travaille plus et refuse les ordres. Cherche encore nourriture et sommeil en cas de besoin extrême.',
  'food-binge':'cherche à manger même rassasié, sans suivre son régime ; les repas restent physiques.',
  'drug-binge':'cherche de la bière sans suivre sa politique de drogues ; chaque prise exige une bière physique, un déplacement et le contact. Refuse les ordres sans devenir hostile.',
  'confused-wander':'se déplace sans but pendant un épisode de confusion lié à la santé.',
  tantrum:'Refuse les ordres et s’en prend aux bâtiments accessibles.',
  berserk:'Refuse les ordres et devient hostile à tous. Ne poursuit pas une victime à terre.',
  'murderous-rage':'Refuse les ordres et cherche à tuer sa cible, même à terre.',
  'psychotic-wander':'erre sans but pendant plusieurs jours et refuse les ordres. Cherche encore nourriture et sommeil en cas de besoin extrême ; dormir ne met pas fin à la crise.',
  'wander-own-room':'se cache dans sa chambre, autour de son lit, et refuse les ordres. Cherche encore nourriture et sommeil en cas de besoin extrême.',
  'insulting-spree':'erre dans la colonie et va insulter les personnes proches, une insulte toutes les deux minutes au plus. Refuse les ordres sans devenir violent.',
  'targeted-insulting-spree':'suit une seule personne pour l’insulter, sans devenir violent. Refuse les ordres ; la crise peut cesser après une première insulte.',
  'fire-starting-spree':'Refuse les ordres et erre en mettant le feu à ce qui brûle autour de lui : bâtiments, objets et plantes.',
  'targeted-tantrum':'Refuse les ordres et s’acharne sur un seul bâtiment de valeur jusqu’à le détruire ; la crise cesse avec lui.',
  'bedroom-tantrum':'Refuse les ordres et casse le mobilier, les murs et les portes de sa propre chambre.',
  'sadistic-rage':'Refuse les ordres et frappe à mains nues les prisonniers de la colonie ; sept coups mettent fin à la crise.',
  jailbreaker:'Refuse les ordres et va pousser un prisonnier de la colonie à s’évader, puis se cache dans sa chambre.',
  slaughterer:'Refuse les ordres et abat les animaux de la colonie, au plus un par heure et demie ; le quatrième met fin à la crise.',
  'corpse-obsession':'Refuse les ordres, déterre le corps le plus proche et l’expose sur une table ou juste à l’extérieur de la colonie, puis erre dans la colonie. Cherche encore nourriture et sommeil en cas de besoin extrême ; dormir met fin à la crise.',
  'give-up-exit':'Refuse les ordres et marche vers le bord de la carte pour quitter la colonie pour de bon. L’arrêter avant son départ le retient.',
};
export interface MentalTargetView {type:'pawn'|'animal'|'structure';id:number;cell:Cell;label:string}
export interface MentalCrisisView {
  kind:MentalCrisisKind;label:string;symbol:string;description:string;activity:string;
  target?:MentalTargetView;
}

/** Pure projection of a confirmed snapshot. No navigation, phase inference,
 * retargeting, random call or durable personal history is produced here. */
export function mentalCrisisView(world:World,pawn:Pawn,structureLabel?:(structure:Structure)=>string):MentalCrisisView|undefined {
  const crisis=pawn.mental?.crisis;if(!crisis)return;
  const kind=crisis.kind;
  let target:MentalTargetView|undefined;
  if((kind==='tantrum'||kind==='targeted-tantrum'||kind==='bedroom-tantrum')&&crisis.targetId!==null){
    const structure=structureById(world,crisis.targetId);
    if(structure)target={type:'structure',id:structure.id,cell:{x:structure.x,z:structure.z},label:structureLabel?.(structure)??`Bâtiment ${structure.id}`};
  }else if((kind==='berserk'||kind==='murderous-rage'||kind==='sadistic-rage')&&crisis.targetId!==null){
    const person=world.pawns.find(p=>p.id===crisis.targetId);
    if(person)target={type:'pawn',id:person.id,cell:{x:person.x,z:person.z},label:person.name};
    else if(kind==='berserk'){
      const animal=world.wildlife?.animals.find(a=>a.id===crisis.targetId);
      if(animal)target={type:'animal',id:animal.id,cell:{x:animal.x,z:animal.z},label:`${animalSpecies(animal.species).label} ${animal.id}`};
    }
  }
  // Malicious breaks: the prisoner to free, the animal being slaughtered.
  if(kind==='jailbreaker'&&crisis.prisonerId!==null){
    const person=world.pawns.find(p=>p.id===crisis.prisonerId);
    if(person)target={type:'pawn',id:person.id,cell:{x:person.x,z:person.z},label:person.name};
  }
  if(kind==='slaughterer'&&pawn.animalHandling?.kind==='slaughter'){
    const animal=world.wildlife?.animals.find(a=>a.id===pawn.animalHandling!.animalId);
    if(animal)target={type:'animal',id:animal.id,cell:{x:animal.x,z:animal.z},label:`${animalSpecies(animal.species).label} ${animal.id}`};
  }
  // Schema 368: the thing the spree means to set on fire, when a building.
  if(kind==='fire-starting-spree'&&crisis.igniteId!==null){
    const structure=structureById(world,crisis.igniteId);
    if(structure)target={type:'structure',id:structure.id,cell:{x:structure.x,z:structure.z},label:structureLabel?.(structure)??`Bâtiment ${structure.id}`};
  }
  // Schema 608: the grave being dug up.
  if(kind==='corpse-obsession'&&crisis.graveId!==null){
    const structure=structureById(world,crisis.graveId);
    if(structure)target={type:'structure',id:structure.id,cell:{x:structure.x,z:structure.z},label:structureLabel?.(structure)??`Tombe ${structure.id}`};
  }
  const aggressive=isAggressiveMentalCrisis(crisis);
  const remaining=kind==='corpse-obsession'?{grave:'Va déterrer un corps.',dig:'Déterre un corps.',fetch:'Va chercher le corps.',carry:'Transporte le corps pour l’exposer.'}[crisis.phase??'grave']??'':'';
  const leaving=kind==='give-up-exit'&&crisis.exiting?'Quitte la colonie.':'';
  const igniting=kind==='fire-starting-spree'?crisis.stanceCore!==null&&!crisis.cast?'Met le feu.':'':'';
  const activity=igniting||(kind==='corpse-obsession'&&crisis.phase!==null?remaining:'')||leaving||(!aggressive?'':pawn.interruptedCargo?'Cargaison conservée : attend un dépôt sûr.':pawn.melee?.strike?'Récupère après sa frappe.':pawn.path.length||pawn.moveCooldown>0?'Se déplace.':'');
  if(target&&!knownCell256(world,target.cell.z*world.width+target.cell.x))target=undefined;
  const chemical=kind==='drug-binge'?crisis.withdrawalBinge398?.chemical:undefined;
  const description=chemical&&chemical!=='alcohol'?'Cherche cette substance indépendamment de sa politique de drogues et refuse les ordres.':descriptions[kind];
  return {kind,label:mentalCrisisLabel(kind,chemical),symbol:aggressive||kind==='fire-starting-spree'||kind==='slaughterer'||kind==='jailbreaker'?'!':'↝',description,activity,...target?{target}:{}};
}

export function mentalCrisisStatus(world:World,pawn:Pawn):string {
  const view=mentalCrisisView(world,pawn);if(!view)return '';
  const target=view.target?` Cible : ${view.target.label}${view.target.type==='structure'?` (${view.target.cell.x}, ${view.target.cell.z})`:''}.`:'';
  return `${view.label} : ${view.description}${target}${view.activity?` ${view.activity}`:''}`;
}
export const mentalCrisisRefusal=(pawn:Pawn):string=>pawn.mental?.crisis?`${mentalCrisisLabel(pawn.mental.crisis.kind)} : ce colon ne peut pas obéir pendant sa crise.`:'';
