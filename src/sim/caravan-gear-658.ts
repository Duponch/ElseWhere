/** Schema 658: the gear of a travelling caravan, read from RimWorld 1.6 Core
 * (WITab_Caravan_Gear, EquipmentUtility.CanEquip,
 * CaravanInventoryUtility.FindPawnToMoveInventoryTo).
 *
 * On the road, weapons and clothes change hands at once, without any work:
 * from an inventory or from somebody to a colonist or a prisoner, or back to
 * an inventory. What does not fit any more goes to the inventory of somebody
 * drawn among those who are not overloaded, else among those who can carry,
 * else among everybody. Clothes put on this way are worn by force.
 *
 * Dialog_AssignCaravanDrugPolicies: a member's drug policy changes on the
 * road too (CaravanDrugPolicyUtility already follows it). */
import {apparelLabel,conflictsWith,hasApparelParts} from './apparel-rules.ts';
import {isCarePatient,isColonist} from './affiliation.ts';
import {effectiveDrugPolicies265} from './alcohol-policy-265.ts';
import {caravanPawnCapacityGrams256} from './group-animal-capacity-256.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {groupPhysicalPawns256} from './group-mixed-pawns-256.ts';
import {backgroundSkillRefusal,violentWorkRefusal} from './colonist-backgrounds.ts';
import {isRangedWeaponItem,weaponLabel} from './equipment-rules.ts';
import {healthRandom} from './health.ts';
import {pawnBody} from './health-rules.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {assignPileOwner} from './pile-index.ts';
import {roadCaravan658} from './caravan-abandon-658.ts';
import {startWearingShield396,stopWearingShield396} from './shield-belt-396.ts';
import {weaponBiocodeRefusal495} from './weapon-biocoding-495.ts';
import {withGroupExchange} from './group-reorganization-balance.ts';
import type {AwayGroup} from './group-capture.ts';
import type {CommandResult,MaterialPile,Pawn,World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';

/** `pawnId` null: back to an inventory. */
export interface CaravanGearCommand658 {type:'caravan-gear658';groupId:number;pileId:number;pawnId:number|null}
export function validCaravanGearCommand658(v:unknown):v is CaravanGearCommand658 {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(v);if(keys.length!==4||keys.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value')))return false;
 const c=v as Record<string,unknown>,id=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0;
 return c.type==='caravan-gear658'&&id(c.groupId)&&id(c.pileId)&&(c.pawnId===null||id(c.pawnId));
}
/** The rows of the tab: weapons and clothes, in the inventories or in use. */
export const caravanGearPiles658=(g:AwayGroup):MaterialPile[]=>g.items.filter(p=>(p.kind==='weapon'&&!!p.weapon||p.kind==='apparel'&&!!p.apparel)&&(p.owner.type==='inventory'||p.owner.type==='equipment'||p.owner.type==='apparel'));
/** DoPawnRows: the colonists, then the prisoners. */
export const caravanGearPeople658=(g:AwayGroup):Pawn[]=>{const alive=g.members.filter(p=>p.state!=='dead'&&!p.health?.death);return [...alive.filter(p=>isColonist(p)),...alive.filter(p=>!isColonist(p)&&!!p.prisoner)];};
/** TryEquipDraggedItem's refusals. A person on the ground holds no weapon here. */
export function caravanGearRefusal658(g:AwayGroup,pile:MaterialPile,pawn:Pawn):string|undefined {
 if(!caravanGearPeople658(g).includes(pawn))return 'Seuls les colons et les prisonniers de la caravane s’équipent ainsi.';
 const owner=pile.owner;if(owner.type!=='inventory'&&'pawnId'in owner&&owner.pawnId===pawn.id)return `${pawn.name} s’en sert déjà.`;
 if(pile.kind==='weapon'){
  const coded=weaponBiocodeRefusal495(pile,pawn.id);if(coded)return coded;
  if(pawn.prisoner)return 'Un prisonnier ne peut pas porter d’arme.';
  const violence=violentWorkRefusal(pawn);if(violence)return violence;
  if(isRangedWeaponItem(pile.item)&&backgroundSkillRefusal(pawn,'shooting'))return 'Cette personne ne peut pas tirer.';
  if(pawn.state==='downed'||!(pawnBody(pawn).capacities.manipulation>0))return 'Cette personne ne peut rien tenir en main.';
  return;
 }
 if(!hasApparelParts(pawn,pile))return 'Aucune partie du corps ne peut porter ce vêtement.';
}
/** FindPawnToMoveInventoryTo over the living members and animals. */
function keeper(g:AwayGroup,items:readonly MaterialPile[],random:{rng:number},version:number):number {
 const pawns=groupPhysicalPawns256(g).filter(p=>p.state!=='dead'&&!p.health?.death),grams=new Map(pawns.map(p=>[p.id,0]));
 const add=(o:MaterialPile['owner'],mass:number)=>{if('pawnId'in o&&grams.has(o.pawnId))grams.set(o.pawnId,grams.get(o.pawnId)!+mass);};
 for(const p of items)add(p.owner,(groupCaravanPileMass256(p,true,version)??0)*p.quantity);
 for(const p of g.packed??[])add(p.owner,groupPackedMassGrams258(p,version)??0);
 const capable=pawns.filter(p=>caravanPawnCapacityGrams256(p)>0),light=capable.filter(p=>grams.get(p.id)!<=caravanPawnCapacityGrams256(p)),pool=light.length?light:capable.length?capable:pawns;
 return pool[Math.min(pool.length-1,Math.floor(healthRandom(random)*pool.length))]!.id;
}
export function applyCaravanGear658(input:CampaignState,c:CaravanGearCommand658):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason}),road=roadCaravan658(input,c.groupId,'Seule une caravane en route s’équipe ainsi.');if(!road.ok)return fail(road.reason);
 const {root,registry,g}=road,version=Number(root.schemaVersion),pile=caravanGearPiles658(g).find(p=>p.id===c.pileId);if(!pile)return fail('Cet objet n’est plus dans la caravane.');
 const pawn=c.pawnId===null?undefined:g.members.find(p=>p.id===c.pawnId);if(c.pawnId!==null&&!pawn)return fail('Cette personne n’est plus dans la caravane.');
 if(pawn){const refusal=caravanGearRefusal658(g,pile,pawn);if(refusal)return fail(refusal);}
 else if(pile.owner.type==='inventory')return fail('Cet objet est déjà dans un inventaire.');
 const slot=pile.kind==='weapon'?'equipment' as const:'apparel' as const,split=!!pawn&&pile.quantity>1,random={rng:root.rng};
 if(split&&!Number.isSafeInteger(root.nextId+1))return fail('Le registre des objets est plein.');
 // What leaves its place, in the order worn, each to a drawn keeper.
 const displaced=pawn?g.items.filter(p=>p.owner.type===slot&&p.owner.pawnId===pawn.id&&(slot==='equipment'||conflictsWith(p,pile))):[pile];
 let items=[...g.items];const keepers=new Map<number,number>();
 for(const p of displaced){const id=keeper(g,items,random,version);keepers.set(p.id,id);items=items.map(q=>q===p?{...p,owner:{type:'inventory' as const,pawnId:id}}:q);}
 let history;
 try{
  history=withGroupExchange(road.history(),'received',displaced.map(p=>({...p,owner:{type:'inventory' as const,pawnId:keepers.get(p.id)!}})));
  if(pawn&&pile.owner.type==='inventory')history=withGroupExchange(history,'sent',[{...pile,quantity:1}]);
 }catch{return fail('Le registre des biens de la caravane est indisponible.');}
 for(const p of displaced){
  assignPileOwner(p,{type:'inventory',pawnId:keepers.get(p.id)!});stopWearingShield396(root as World,p);if(p.apparel){delete markPileContentWrite379(p.apparel).forced;delete p.apparel.forbidden;}else delete markPileContentWrite379(p.weapon!).forbidden;
 }
 if(pawn){
  let gear=pile;
  if(split){markPileContentWrite379(pile).quantity--;gear={...structuredClone(pile),id:root.nextId++,quantity:1};g.items=[...g.items,gear];}
  assignPileOwner(gear,{type:slot,pawnId:pawn.id});
  if(gear.apparel){
   delete markPileContentWrite379(gear.apparel).forbidden;if(isColonist(pawn))gear.apparel.forced=true;else delete gear.apparel.forced;
   startWearingShield396(root as World,gear);
  }else{delete markPileContentWrite379(gear.weapon!).forbidden;delete pawn.droppedWeaponId;}
 }
 root.rng=random.rng;g.reorganization=history;
 const label=pile.apparel?apparelLabel(pile):weaponLabel(pile);
 registry.events.push({tick:root.tick,type:'command',message:pawn?`${pawn.name} prend ${label}.`:`${label} rejoint les bagages de la caravane.`});if(registry.events.length>80)registry.events.splice(0,registry.events.length-80);
 return {ok:true};
}

export interface CaravanDrugPolicyCommand658 {type:'caravan-drug-policy658';groupId:number;pawnId:number;policyId:number}
export function validCaravanDrugPolicyCommand658(v:unknown):v is CaravanDrugPolicyCommand658 {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(v);if(keys.length!==4||keys.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value')))return false;
 const c=v as Record<string,unknown>;
 return c.type==='caravan-drug-policy658'&&[c.groupId,c.pawnId,c.policyId].every(n=>Number.isSafeInteger(n)&&Number(n)>0);
}
export function applyCaravanDrugPolicy658(input:CampaignState,c:CaravanDrugPolicyCommand658):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason}),road=roadCaravan658(input,c.groupId,'Cette caravane n’est plus en route.');if(!road.ok)return fail(road.reason);
 const pawn=road.g.members.find(p=>p.id===c.pawnId&&isCarePatient(p));if(!pawn)return fail('Cette personne n’est plus dans la caravane.');
 const policy=effectiveDrugPolicies265(road.root as World).find(p=>p.id===c.policyId);if(!policy)return fail('Politique introuvable.');
 pawn.drugPolicyId=policy.id;pawn.needCooldown=0;return {ok:true};
}
