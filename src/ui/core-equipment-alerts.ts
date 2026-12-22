import {isColonist} from '../sim/affiliation';
import {footprintCells} from '../sim/definitions';
import {isDiningSeat} from '../sim/dining';
import {isRangedWeaponItem} from '../sim/equipment-rules';
import {captureStandability} from '../sim/furniture-travel';
import {heatStage} from '../sim/heat-rules';
import {billiardsAllSidesStandable354} from '../sim/joy-table-recreation-354';
import {joyTableCardinal354} from '../sim/joy-tables-354';
import {isRoofed} from '../sim/roof-rules';
import {nakedThought634} from '../sim/thoughts-634';
import {workPriority} from '../sim/work-types';
import type {MaterialPile,Pawn,Structure,World} from '../sim/types';
import {knownBuilding256} from './exploration-readers-256';
import {objectNotificationTarget,personNotificationTarget,type NotificationTarget} from './notification-focus';
import type {StatusAlert} from './status-alerts';

/** Alerts lot D: what colonists carry, and furniture nobody can use. Same
 * contract as the earlier lots: one confirmed snapshot, never mutated, no
 * randomness, a cheap guard before any inner loop. */

const present=<T>(value:T|undefined):value is T=>value!==undefined;
const byId=(a:{id:number},b:{id:number})=>a.id-b.id;
const people=(world:World,pawns:readonly Pawn[]):NotificationTarget[]=>[...pawns].sort(byId).map(p=>personNotificationTarget(world,p.id)).filter(present);
const buildings=(list:readonly Structure[]):NotificationTarget[]=>[...list].sort(byId).map(s=>objectNotificationTarget('structure',s.id,s));
const names=(pawns:readonly Pawn[])=>[...pawns].sort(byId).map(p=>p.name).join(', ');

/** The four alerts about what a free colonist holds and wears, from one pass
 * over the piles: Alert_BrawlerHasRangedWeapon, Alert_ShieldUserHasRangedWeapon
 * (the shield belt is Core's only shield that blocks ranged weapons, and every
 * ranged weapon of ours launches a projectile), Alert_HunterHasShieldAndRanged
 * Weapon, and Alert_UnhappyNudity, which reads the thought itself. */
export function readEquipmentAlerts(world:World,free:readonly Pawn[]):StatusAlert[] {
  if(!free.length)return [];
  const ranged=new Set<number>(),shielded=new Set<number>(),worn=new Map<number,MaterialPile[]>();
  for(const pile of world.piles){
    if(pile.owner.type==='equipment'){if(isRangedWeaponItem(pile.item))ranged.add(pile.owner.pawnId);}
    else if(pile.owner.type==='apparel'){
      const id=pile.owner.pawnId,list=worn.get(id);if(list)list.push(pile);else worn.set(id,[pile]);
      if(pile.item==='shield-belt')shielded.add(id);
    }
  }
  const rows:StatusAlert[]=[],brawlers:Pawn[]=[],users:Pawn[]=[],hunters:Pawn[]=[],naked:Pawn[]=[];
  for(const p of free){
    if(ranged.has(p.id)){
      if(p.traits?.includes('brawler'))brawlers.push(p);
      if(shielded.has(p.id)){users.push(p);if(workPriority(p,'hunt')>0)hunters.push(p);}
    }
    if(p.mood&&nakedThought634(p,worn.get(p.id)??[],world.seed))naked.push(p);
  }
  if(naked.length)rows.push({key:'unhappy-nudity',text:`Nudité mal vécue${naked.length>1?` ×${naked.length}`:''}`,targets:people(world,naked),tab:'needs',explanation:
    `Ces colons sont nus et en souffrent : ${names(naked)}. Donnez-leur des vêtements : ils se taillent à un point d’artisanat ou à une table de couture, et s’achètent aux marchands.`});
  if(brawlers.length)rows.push({key:'brawler-ranged',text:'Bagarreur armé à distance',targets:people(world,brawlers),explanation:
    `Un bagarreur porte une arme à distance, ce qui le rend très malheureux : ${names(brawlers)}. Donnez-lui une arme de mêlée.`});
  if(users.length)rows.push({key:'shield-ranged',text:'Bouclier et arme à distance',targets:people(world,users),explanation:
    `Une ceinture bouclier empêche de tirer : ${names(users)}. Retirez la ceinture, ou donnez une arme de mêlée.`});
  if(hunters.length)rows.push({key:'hunter-shield',text:'Chasseur gêné par son bouclier',targets:people(world,hunters),explanation:
    `Un chasseur a une arme à distance et une ceinture bouclier, qui empêche de tirer : ${names(hunters)}. Il ne chassera pas tant qu’il la porte.`});
  return rows;
}

/** Alert_BilliardsTableOnWall, Alert_ChessTableNoChairs, Alert_PokerTableNo
 * Chairs, Alert_CannotBeUsedRoofed (telescope and the two mineral scanners):
 * one pass over the buildings, then only the ones that exist are examined. */
export function readFurnitureUseAlerts(world:World):StatusAlert[] {
  const billiards:Structure[]=[],chess:Structure[]=[],poker:Structure[]=[],roofed:Structure[]=[];
  for(const s of world.structures){
    const list=s.kind==='billiards-table'?billiards:s.kind==='chess-table'?chess:s.kind==='poker-table'?poker:s.kind==='telescope'||s.kind==='ground-scanner'||s.kind==='long-range-scanner'?roofed:undefined;
    if(!list||!knownBuilding256(world,s)||list===roofed&&!footprintCells(s).some(c=>isRoofed(world,c.z*world.width+c.x)))continue;
    list.push(s);
  }
  const rows:StatusAlert[]=[];
  if(billiards.length){
    const standable=captureStandability(world),bad=billiards.filter(s=>!billiardsAllSidesStandable354(world,s,standable));
    if(bad.length)rows.push({key:'billiards-space',text:'Billard trop à l’étroit',targets:buildings(bad),explanation:
      'Un billard touche un mur ou un meuble, et personne ne peut y jouer. Il lui faut de la place libre sur tous ses côtés, coins compris.'});
  }
  if(chess.length||poker.length){
    const seats=new Set<number>();
    for(const s of world.structures)if(isDiningSeat(s.kind))for(const c of footprintCells(s))seats.add(c.z*world.width+c.x);
    const alone=(s:Structure)=>!joyTableCardinal354(footprintCells(s)).some(c=>c.x>=0&&c.z>=0&&c.x<world.width&&c.z<world.height&&seats.has(c.z*world.width+c.x));
    const noChess=chess.filter(alone),noPoker=poker.filter(alone);
    if(noChess.length)rows.push({key:'chess-chairs',text:'Table d’échecs sans siège',targets:buildings(noChess),context:{panel:'architect',category:'furniture'},explanation:
      'Une table d’échecs n’a aucun siège contre elle. Placez une chaise ou un tabouret à côté : deux personnes peuvent y jouer ensemble.'});
    if(noPoker.length)rows.push({key:'poker-chairs',text:'Table de poker sans siège',targets:buildings(noPoker),context:{panel:'architect',category:'furniture'},explanation:
      'Une table de poker n’a aucun siège contre elle. Placez des chaises ou des tabourets à côté pour que les colons puissent y jouer.'});
  }
  if(roofed.length)rows.push({key:'unusable-roofed',text:'Bâtiment inutilisable sous un toit',targets:buildings(roofed),explanation:
    'Un télescope ou un scanner minéral ne sert qu’à ciel ouvert, et un toit le couvre. Il restera inutilisable tant que ce toit n’est pas retiré.'});
  return rows;
}

/** Alert_Heatstroke (High): every person of the colony on this map with a
 * visible heatstroke. */
export function readHeatstroke(world:World):StatusAlert|undefined {
  const hot=world.pawns.filter(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&heatStage(p.health?.heatstroke)>0);
  if(!hot.length)return;
  return {key:'heatstroke',text:`Coup de chaleur${hot.length>1?` ×${hot.length}`:''}`,targets:people(world,hot),tab:'health',explanation:
    `Ces personnes souffrent d’un coup de chaleur : ${names(hot)}. Menez-les au frais : un refroidisseur passif ou un climatiseur rafraîchit une pièce, et les lieux creusés loin sous la roche restent frais derrière une porte.`};
}
