import {isNewMetalKnife502} from './metal-knife-content-502.ts';
import {isNeolithicWeapon403,neolithicWeapon403} from './neolithic-weapons-403.ts';
import {validWeaponBiocodeField495} from './weapon-biocoding-495.ts';
import {validWeaponArtField561} from './weapon-art-561.ts';
import {isBreachAxe402} from './breach-axe-402.ts';
import {isOrdnance402,ordnanceHasQuality402} from './ordnance-402.ts';
import {isFirearm401} from './firearms-401.ts';
import {isUltratechArtifact411,ULTRATECH_ARTIFACTS_411} from './ultratech-artifacts-411.ts';
import {PULSER_USE_CORE_405} from './psychic-pulser-content-405.ts';
import {NEUROTRAINER_FACTS_400} from './neurotrainers-400.ts';
import {isGun342} from './guns-342.ts';
import {isSchema272OrLater} from './schema-compatibility-257.ts';
import {isSpearItem272} from './spear-content-272.ts';
import {isLongswordItem270} from './longsword-content-270.ts';
import {isMaceItem269} from './mace-content-269.ts';
import { WEAPON_QUALITIES,equippedWeapon,isWeaponItem,weaponMaxHitPoints } from './equipment-rules.ts';
import { equipmentReason } from './equipment.ts';
import { dressReason633 } from './dress-633.ts';
import { administerReason640,ADMINISTERED_DRUGS_640 } from './administer-drug-640.ts';
import { PICK_UP_DELAY_657,stockTaskReason657 } from './personal-stock-657.ts';
import { pawnBody } from './health-rules.ts';
import { reservedSource } from './materials.ts';
import type { World } from './types.ts';

const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const id=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
export function validEquipmentShape(p:Record<string,unknown>,version:number):boolean {
  if(version<52)return p.equipmentTask===undefined&&p.equipmentDropPending===undefined&&p.droppedWeaponId===undefined;
  if(p.equipmentDropPending!==undefined&&p.equipmentDropPending!==true||p.droppedWeaponId!==undefined&&!id(p.droppedWeaponId))return false;
  const t=p.equipmentTask;if(t===undefined)return true;
  if(record(t)&&t.action==='dress')return version>=633&&Object.keys(t).length===6&&Object.keys(t).every(k=>['itemId','action','targetId','phase','progress','duration'].includes(k))&&id(t.itemId)&&id(t.targetId)
    &&(t.phase==='pickup'||t.phase==='carry'||t.phase==='dress')&&id(t.duration)&&Number(t.duration)<=600&&typeof t.progress==='number'&&Number.isInteger(t.progress)&&t.progress>=0&&t.progress<Number(t.duration)&&(t.phase==='dress'||t.progress===0);
  // Schema 640: a doctor making a person take a drug (administer-drug-640).
  if(record(t)&&t.action==='administer640')return version>=640&&Object.keys(t).length===6&&Object.keys(t).every(k=>['itemId','action','targetId','phase','progress','duration'].includes(k))&&id(t.itemId)&&id(t.targetId)
    &&(t.phase==='pickup'||t.phase==='carry'||t.phase==='administer')&&Object.values(ADMINISTERED_DRUGS_640).some(d=>d.workTicks===t.duration)&&typeof t.progress==='number'&&Number.isInteger(t.progress)&&t.progress>=0&&t.progress<Number(t.duration)&&(t.phase==='administer'||t.progress===0);
  // Schema 657: a count of a pile taken into the inventory (personal-stock-657).
  if(record(t)&&t.action==='stock657')return version>=657&&Object.keys(t).every(k=>['itemId','action','count','progress','duration','automatic'].includes(k))&&id(t.itemId)&&id(t.count)
    &&(t.automatic===true?t.duration===undefined&&t.progress===0:t.automatic===undefined&&t.duration===PICK_UP_DELAY_657&&typeof t.progress==='number'&&Number.isInteger(t.progress)&&t.progress>=0&&t.progress<PICK_UP_DELAY_657);
  // V267 can exchange two90-tick plates; a vest+duster replacement takes138.
  // Older envelopes retain their132/60 bounds. validateApparel still checks
  // the exact captured duration against the versioned compatible wardrobe.
  if(record(t)&&t.action==='use-artifact411')return version>=411&&Object.keys(t).length===3&&Object.keys(t).every(k=>['itemId','action','progress'].includes(k))&&id(t.itemId)&&typeof t.progress==='number'&&t.progress>=0&&t.progress<600&&t.progress%10===0;
  if(record(t)&&t.action==='use-pulser')return version>=405&&Object.keys(t).length===3&&Object.keys(t).every(k=>['itemId','action','progress'].includes(k))&&id(t.itemId)&&typeof t.progress==='number'&&t.progress>=0&&t.progress<PULSER_USE_CORE_405&&t.progress%10===0;
  if(record(t)&&t.action==='use-neurotrainer')return version>=400&&Object.keys(t).every(k=>['itemId','action','progress'].includes(k))&&id(t.itemId)&&typeof t.progress==='number'&&Number.isInteger(t.progress)&&t.progress>=0&&t.progress<NEUROTRAINER_FACTS_400.useTicks;
  if(record(t)&&(t.action==='wear'||t.action==='remove'))return version>=63&&Object.keys(t).every(k=>['itemId','action','progress','duration',...(version>=90?['automatic']:[])].includes(k))&&id(t.itemId)&&id(t.duration)&&Number(t.duration)<=(version>=267?180:version>=241?132:60)&&typeof t.progress==='number'&&Number.isInteger(t.progress)&&t.progress>=0&&t.progress<Number(t.duration)
    &&(t.automatic===undefined||version>=90&&t.automatic===true);
  return record(t)&&Object.keys(t).every(k=>['itemId','action','progress','automatic'].includes(k))&&id(t.itemId)
    &&(t.action==='equip'?t.progress===0:t.action==='drop'&&typeof t.progress==='number'&&Number.isInteger(t.progress)&&t.progress>=0&&t.progress<3)
    &&(t.automatic===undefined||t.action==='equip'&&t.automatic===true);
}
export function validWeaponShape(p:Record<string,unknown>,version:number,nextId?:number,tick=Number.MAX_SAFE_INTEGER):boolean {
  if(version<399&&p.item==='pila')return false;
  if(p.kind!=='weapon')return p.weapon===undefined;
  const w=p.weapon;
  return version>=52&&isWeaponItem(p.item)&&(version>=502||!isNewMetalKnife502(p.item))&&(version>=412||p.item!=='elephant-tusk')&&(version>=382||p.item!=='thrumbo-horn')&&(version>=269||!isMaceItem269(p.item))&&(version>=270||!isLongswordItem270(p.item))&&(isSchema272OrLater(version)||!isSpearItem272(p.item))&&(version>=208||p.item!=='emp-launcher')&&(version>=316||p.item!=='short-bow')&&(version>=326||p.item!=='recurve-bow'&&p.item!=='greatbow')&&(version>=322||p.item!=='pump-shotgun')&&(version>=340||p.item!=='autopistol'&&p.item!=='machine-pistol')&&(version>=342||!isGun342(p.item))&&(version>=401||!isFirearm401(p.item))&&(!isNeolithicWeapon403(p.item)||version>=403&&(neolithicWeapon403(p.item).family!=='club'||record(w)&&w.quality==='normal'))&&(version>=402||!isOrdnance402(p.item)&&!isBreachAxe402(p.item))&&(version>=88||p.item==='revolver')&&record(p.owner)&&p.owner.type!=='job'&&record(w)&&(!isOrdnance402(p.item)||ordnanceHasQuality402(p.item,version)||record(w)&&w.quality==='normal')&&Object.keys(w).every(k=>k==='quality'||k==='hitPoints'||k==='forbidden'||version>=495&&k==='biocode495'||version>=561&&k==='art561')
    &&typeof w.quality==='string'&&(WEAPON_QUALITIES as readonly string[]).includes(w.quality)&&(p.item!=='thrumbo-horn'&&p.item!=='elephant-tusk'||record(w)&&w.quality==='normal')
    &&typeof w.hitPoints==='number'&&Number.isInteger(w.hitPoints)&&w.hitPoints>0&&w.hitPoints<=weaponMaxHitPoints(p.item)
    &&(version<495||validWeaponBiocodeField495(w,version,p.item,nextId))&&validWeaponArtField561(w,version,p.item,tick,nextId)&&(w.forbidden===undefined||w.forbidden===true)&&(p.item==='elephant-tusk'&&p.owner.type!=='equipment'?typeof p.quantity==='number'&&Number.isInteger(p.quantity)&&p.quantity>=1&&p.quantity<=10:p.quantity===1);
}
export function validateEquipment(world:World):string[] {
  const errors:string[]=[];
  errors.push(...validateEquipmentOwners259(world.pawns,world.piles));
  for(const p of world.pawns){
    const weapon=equippedWeapon(world,p),t=p.equipmentTask;
    if(p.equipmentDropPending&&!weapon)errors.push('Pending equipment drop without weapon.');
    if(weapon&&!p.equipmentDropPending&&(p.state==='dead'||p.state==='downed'&&!(p.need?.kind==='sleep'&&p.need.phase==='sleep'&&p.need.bedId!==null)||pawnBody(p).capacities.manipulation===0))errors.push('Incapacitated pawn retains active weapon.');
    if(p.droppedWeaponId!==undefined&&(weapon||!world.piles.some(i=>i.id===p.droppedWeaponId&&i.kind==='weapon'&&i.owner.type==='ground')))errors.push('Invalid remembered weapon.');
    if(!t)continue;
    const pile=world.piles.find(i=>i.id===t.itemId);
    if(t.action==='dress'){
      if(dressReason633(world,p,world.pawns.find(q=>q.id===t.targetId),pile,true)||reservedSource(world,t.itemId)>1)errors.push('Invalid dressing target or reservation.');
      if(p.need||p.haul||p.cooking||p.rescue||p.tend||p.ward||p.feed||p.recreation.task||p.jobId!==null||p.orders.active!=='equipment')errors.push('Equipment conflicts with another activity.');
      if(t.progress>0?p.state!=='working'||p.moveCooldown>0||p.path.length:p.state!=='moving'&&p.state!=='working')errors.push('Invalid equipment phase.');
      continue;
    }
    if(t.action==='administer640'){
      const item=pile&&(pile.item as keyof typeof ADMINISTERED_DRUGS_640);
      if(administerReason640(world,p,world.pawns.find(q=>q.id===t.targetId),pile,true)||reservedSource(world,t.itemId)>(pile?.quantity??0)||ADMINISTERED_DRUGS_640[item!]?.workTicks!==t.duration)errors.push('Invalid drug administration target or reservation.');
      if(p.need||p.haul||p.cooking||p.rescue||p.tend||p.ward||p.feed||p.recreation.task||p.jobId!==null||p.orders.active!=='equipment')errors.push('Equipment conflicts with another activity.');
      if(t.phase==='administer'?p.state!=='working'||p.moveCooldown>0||p.path.length:p.state!=='moving')errors.push('Invalid equipment phase.');
      continue;
    }
    if(t.action==='stock657'){
      if(stockTaskReason657(world,p,pile)||reservedSource(world,t.itemId)>(pile?.quantity??0))errors.push('Invalid personal stock source or reservation.');
      if(p.need||p.haul||p.cooking||p.rescue||p.tend||p.ward||p.feed||p.recreation.task||p.jobId!==null)errors.push('Equipment conflicts with another activity.');
      if(t.automatic?p.orders.active!==null:p.orders.active!=='equipment')errors.push('Equipment order intent mismatch.');
      if(t.progress>0?p.state!=='working'||p.moveCooldown>0||p.path.length:p.state!=='moving')errors.push('Invalid equipment phase.');
      continue;
    }
    if(t.action==='use-artifact411'&&isUltratechArtifact411(pile?.item)&&t.progress>=ULTRATECH_ARTIFACTS_411[pile.item].useCore)errors.push('Invalid artifact use progress.');
    if(equipmentReason(world,p,pile,t.action,true)||(t.action!=='drop'&&t.action!=='remove')&&reservedSource(world,t.itemId)>1)errors.push('Invalid equipment target or reservation.');
    if(p.need||p.haul||p.cooking||p.rescue||p.tend||p.ward||p.feed||p.recreation.task||p.jobId!==null)errors.push('Equipment conflicts with another activity.');
    if(t.automatic?p.orders.active!==null:p.orders.active!=='equipment')errors.push('Equipment order intent mismatch.');
    if(t.action==='equip'?p.state!=='moving':t.progress>0?(p.state!=='working'||p.moveCooldown>0||p.path.length):p.state!=='moving')errors.push('Invalid equipment phase.');
  }
  return errors;
}

/** Same actual gear owners, without local task/clinical projection. */
export function validateEquipmentOwners259(pawns:readonly {id:number}[],piles:readonly import('./types.ts').MaterialPile[]):string[]{const errors:string[]=[],owners=new Set<number>();
  for(const pile of piles)if(pile.owner.type==='equipment'){
    const owner=pile.owner.pawnId;
    if(pile.kind!=='weapon'||!pawns.some(p=>p.id===owner)||owners.has(owner)||pile.weapon?.forbidden)errors.push('Invalid primary equipment owner.');
    owners.add(owner);
  }
return errors;}
