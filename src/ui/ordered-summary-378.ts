import type {Pawn,World} from '../sim/types';
import {isCookingOrder} from '../sim/order-types';
import {WORK_ORDER_LABELS_660} from '../sim/work-order-state-660';
/** Player-facing descriptions of accepted jobs, independent from the command
 * discriminants used by the Worker. No target becomes a new work order. */
const labels:Readonly<Record<string,string>>={
 'order-job':'Travail prioritaire','order-cook':'Production','order-haul':'Transport',
 'order-consume':'Consommer','order-capture':'Capturer','order-arrest':'Arrêter',
 'order-feed':'Nourrir','order-tend':'Soigner','order-drafted-tend':'Soigner en étant mobilisé',
 'order-rescue':'Secourir','order-equipment':'Équipement','order-bury':'Enterrer',
 'clean-room':'Nettoyer','order-strip':'Déshabiller','order-open-casket':'Ouvrir le caisson',
 'order-animal-rescue':'Secourir un animal','order-extinguish':'Éteindre',
 'read-book-295':'Lire','order-open-cryptosleep':'Ouvrir le caisson',
 'order-enter-cryptosleep':'Entrer dans le caisson','order-carry-cryptosleep':'Porter au caisson',
 'order-enter-ship-casket':'Entrer dans le caisson du vaisseau','order-carry-ship-casket':'Porter au vaisseau',
 'firefoam-trigger':'Déclencher la mousse','draft-move':'Se déplacer','shoot':'Tirer','melee':'Attaquer au contact',
 'order-trade':'Aller voir le marchand','order-orbital-trade':'Commercer avec le vaisseau','order-faction-comms':'Contacter la faction',
};
export function queuedOrderLabels378(w:World,p:Pawn):string[] {
 const legacy=p.orders.queue.map(order=>typeof order==='number'
  ?w.jobs.some(job=>job.id===order)?'Travail prioritaire':'Travail planifié'
  :isCookingOrder(order)?'Production':'Transport');
 const personal=(p.orderedQueue378??[]).map(c=>c.type==='order-animal-378'?({hunt:'Chasser',tame:'Apprivoiser',slaughter:'Abattre'})[c.action]:c.type==='order-work-660'?WORK_ORDER_LABELS_660[c.giver]:labels[c.type]??'Travail imposé');
 return [...legacy,...(p.draft?.queue??[]).map(()=> 'Se déplacer'),...personal];
}
