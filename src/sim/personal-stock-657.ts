/** What a colonist keeps on it, as Core 1.6 does (facts read from
 * JobGiver_PackFood, JobGiver_TakeForInventoryStock, Pawn_InventoryStockTracker,
 * JobGiver_DropUnusedInventory, FloatMenuOptionProvider_PickUpItem,
 * JobDriver_TakeInventory, JobDriver_TakeCountToInventory, ITab_Pawn_Gear and
 * FoodUtility.IngestFromInventoryNow):
 *
 *  - a colonist fed above 60 % packs a meal lying within 20 cells when it
 *    carries at most 0.4 nutrition and the stores hold 1.5 per colonist;
 *  - the player asks each colonist to carry up to three doses of one medicine;
 *  - standing in the home area, a colonist puts down raw food and the drugs
 *    its policy, stock and addictions give it no reason to carry;
 *  - "pick up" orders: medicine and drugs at home (three of each group), any
 *    haulable thing elsewhere;
 *  - drop or ingest a thing from the gear tab.
 *
 * Every pick-up is an equipment task ('stock657') with a reserved count. */
import {isColonist} from './affiliation.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {ambrosiaPolicyOf383,coreDrugPolicyOf395,drugPolicyFor265,penoxycylinePolicyOf337} from './alcohol-policy-265.ts';
import {CORE_DRUGS_395,CORE_DRUG_ITEMS_395,isCoreDrug395} from './core-drugs-395.ts';
import {drugCategory657,refusesDrug657} from './drug-category-657.ts';
import {ITEM_DEFINITIONS,mealQuantity,nutritionOf,type ItemId} from './items.ts';
import {isMedicine,MEDICINES,type MedicineItem} from './medicine-rules.ts';
import {inventoryMeal567} from './inventory-food-567.ts';
import {pileFoodScore} from './food-selection.ts';
import {FOOD_TASTE_MOOD,foodTasteThought,humanMeatIngestionThought} from './food-ingestion-thoughts.ts';
import {MOOD_POOL_MEMORIES_350} from './mood-pool-memories-350.ts';
import {createSelfFoodAccessibilityQuery379,selfAllowedFood} from './prison-food.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {captureGroupMass} from './group-capture.ts';
import {dropRetainingIdentity} from './ground-placement.ts';
import {commitInventoryPickup,planInventoryPickup} from './inventory-pickup.ts';
import {copyPileCondition} from './pile-condition.ts';
import {appendPileEntries,pileById} from './pile-identity-directory.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {assignPileOwner,inventoryPiles657,indexedGroundFood} from './pile-index.ts';
import {isPlayerHomeMap} from './player-home-map.ts';
import {inHome} from './repairs.ts';
import {refreshStock,reservedSource} from './materials.ts';
import {storageCells} from './shelf-storage.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {heldByTravel657} from './travel-hold-657.ts';
import {carrierOf} from './rescue-state.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {consumeActorReason657} from './consuming.ts';
import {adjacent,blockedCells,reachableCells,routeToJob,type Reachability} from './pathfinding.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,CommandResult,MaterialPile,Pawn,World} from './types.ts';

export const PERSONAL_STOCK_SCHEMA_657=657;
/** Core InventoryStockGroupDefOf.Medicine: min 0, max 3, industrial by default. */
export const MEDICINE_STOCK_MAX_657=3;
export const DEFAULT_STOCK_MEDICINE_657:MedicineItem='medicine';
/** Core OrderedTakeGroupDef Drug and Medicine. */
export const TAKE_GROUP_MAX_657=3;
/** Core JobGiver_PackFood, in hundredths of nutrition. */
export const PACK_FOOD_657=Object.freeze({hungerAbove:60,maxCarried:40,minFinal:80,storedPerColonist:150,radius:20,capacity:100});
/** Core takeInventoryDelay 120: twelve ticks of ours. */
export const PICK_UP_DELAY_657=12;
/** Core InventoryStockCheckInterval 6000 to 9000. */
export const STOCK_CHECK_657=Object.freeze({min:600,max:900});
/** Core RawFoodDropDelay 150000 after the last raw food taken from it. */
export const RAW_FOOD_DROP_TICK_657=15_000;

export interface PersonalStock657 {medicine?:{item:MedicineItem;count:number};nextCheckAt?:number}
declare module './types.ts' {
 interface Pawn {/** Schema 657: the medicine to carry (personal-stock-657.ts); absent = none. */personalStock657?:PersonalStock657}
}
export type PersonalStockCommand657=
 |{type:'order-pick-up657';pawnId:number;pileId:number;count:number}
 |{type:'order-ingest-carried657';pawnId:number;pileId:number}
 |{type:'carried-drop657';pawnId:number;pileId:number}
 |{type:'medicine-stock657';pawnId:number;item:MedicineItem;count:number};
export const isPersonalStockCommand657=(c:{type:string}):c is PersonalStockCommand657=>
 c.type==='order-pick-up657'||c.type==='order-ingest-carried657'||c.type==='carried-drop657'||c.type==='medicine-stock657';

/** Core Pawn_InventoryStockTracker: none by default, industrial medicine chosen. */
export const medicineStockOf657=(pawn:Pick<Pawn,'personalStock657'>):{item:MedicineItem;count:number}=>pawn.personalStock657?.medicine??{item:DEFAULT_STOCK_MEDICINE_657,count:0};
const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const available=(world:Pick<World,'schemaVersion'>)=>Number(world.schemaVersion)>=PERSONAL_STOCK_SCHEMA_657;
const near=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z||adjacent(a,b);
function report(world:World,message:string):void {world.events.push({tick:world.tick,type:'job',message});if(world.events.length>80)world.events.shift();}
const label=(pile:Pick<MaterialPile,'item'>,count=1)=>`${ITEM_DEFINITIONS[pile.item].label}${count>1?` ×${count}`:''}`;

/** Goods of a formation, of an arrival being unloaded or of a lone trip are
 * counted again by those records: this module leaves them alone. */
/** Core MassUtility.CountToPickUpUntilOverEncumbered. */
export function countUntilEncumbered657(world:World,pawn:Pawn,pile:MaterialPile):number {
 const unit=groupCaravanPileMass256(pile,true,world.schemaVersion,world);if(unit===undefined)return 0;
 const held=world.piles.filter(p=>['inventory','equipment','apparel'].includes(p.owner.type)&&'pawnId'in p.owner&&p.owner.pawnId===pawn.id),
  packed=world.packed.filter(p=>p.owner.type==='inventory'&&p.owner.pawnId===pawn.id);
 const mass=captureGroupMass([pawn],held,true,world.schemaVersion,packed,[],world);if(!mass)return 0;
 const free=mass.capacityGrams-mass.grams;
 return free<=0?0:unit<=0?pile.quantity:Math.floor(free/unit);
}
export type TakeGroup657='medicine'|'drug';
/** Core ThingDef.orderedTakeGroup: the three medicines, and every DrugBase. */
export const takeGroup657=(item:ItemId):TakeGroup657|undefined=>isMedicine(item)?'medicine':drugCategory657(item)?'drug':undefined;
const inventoryOf=(world:World,pawnId:number):readonly MaterialPile[]=>inventoryPiles657(world,pawnId);
export const carriedCount657=(world:World,pawnId:number,test:(p:MaterialPile)=>boolean):number=>inventoryOf(world,pawnId).reduce((n,p)=>n+(test(p)?p.quantity:0),0);

function addicted(pawn:Pawn,item:ItemId):boolean {
 const h=pawn.health;if(!h)return false;
 if(item==='beer')return !!h.alcohol?.addiction;
 if(item==='ambrosia')return !!h.ambrosia382?.addiction;
 return isCoreDrug395(item)&&!!h.drugs395?.addictions?.[CORE_DRUGS_395[item].chemical];
}
/** Core JobGiver_DropUnusedInventory.ShouldKeepDrugInInventory. */
export function keepDrug657(world:World,pawn:Pawn,item:ItemId):boolean {
 if(!drugCategory657(item)||!isColonist(pawn)||pawn.prisoner)return true;
 const policy=drugPolicyFor265(world,pawn);
 const entry:{allowScheduled:boolean;takeToInventory?:number}=item==='beer'?policy.beer:item==='ambrosia'?ambrosiaPolicyOf383(policy):item==='penoxycyline'?penoxycylinePolicyOf337(policy):isCoreDrug395(item)?coreDrugPolicyOf395(policy,item):{allowScheduled:true};
 return entry.allowScheduled&&!refusesDrug657(pawn,item)||(entry.takeToInventory??0)>0||addicted(pawn,item);
}

/** A person of the colony able to receive an order about its own things. */
function actorReason(world:World,pawn:Pawn|undefined):string|undefined {
 if(!available(world))return 'Cette action demande une sauvegarde actuelle.';
 if(!pawn||!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.raid||pawn.podRescue)return 'Choisissez un colon libre.';
 const medical=medicalWorkRefusal(pawn);if(medical)return medical;
 if(carrierOf(world,pawn.id)||pawn.mental?.crisis||pawn.equipmentDropPending)return 'Ce colon n’est pas disponible.';
 if(heldByTravel657(world,pawn.id)&&isPlayerHomeMap(world))return 'Ce colon prépare ou termine un voyage.';
}
const PORTABLE_EXCLUDED:ReadonlySet<string>=new Set(['corpse','mech-corpse','chunk','plant','unfinished']);
/** Core PawnUtility.CanPickUp and the home map's drug test: false hides the
 * option, as Core yields nothing. */
export function mayPickUp657(world:World,pawn:Pawn,pile:MaterialPile,home=isPlayerHomeMap(world)):boolean {
 if(pile.owner.type!=='ground'||PORTABLE_EXCLUDED.has(pile.kind)||groupCaravanPileMass256(pile,true,world.schemaVersion,world)===undefined)return false;
 return !home||takeGroup657(pile.item)!==undefined&&keepDrug657(world,pawn,pile.item);
}
/** Core GetMaxAllowedToPickUp. */
export function maxAllowed657(world:World,pawn:Pawn,pile:MaterialPile,home=isPlayerHomeMap(world)):number {
 if(!home)return Number.MAX_SAFE_INTEGER;
 const group=takeGroup657(pile.item);return group?Math.max(0,TAKE_GROUP_MAX_657-carriedCount657(world,pawn.id,p=>takeGroup657(p.item)===group)):0;
}
const groupLabel=(item:ItemId)=>takeGroup657(item)==='medicine'?'médicaments':'drogues';

export interface PickUpOption657 {command?:Extract<PersonalStockCommand657,{type:'order-pick-up657'}>;label:string;reason?:string;/** "Some": the slider's upper bound. */upTo?:number}
/** The float menu lines of one pile, in Core's order. */
export function pickUpOptions657(world:World,pawn:Pawn,pile:MaterialPile,reach:()=>Reachability):PickUpOption657[] {
 if(!available(world)||!isColonist(pawn)||pawn.prisoner||heldByTravel657(world,pawn.id)&&isPlayerHomeMap(world)||!mayPickUp657(world,pawn,pile))return [];
 const name=label(pile),stack=label(pile,pile.quantity),command=(count:number)=>({type:'order-pick-up657' as const,pawnId:pawn.id,pileId:pile.id,count});
 const actor=actorReason(world,pawn);if(actor)return [{label:`Ramasser ${stack}`,reason:actor}];
 if(!routeToJob(world,pile.owner as Cell,reach(),true))return [{label:`Ramasser ${stack}`,reason:'Aucun trajet praticable.'}];
 const encumbrance=countUntilEncumbered657(world,pawn,pile);if(encumbrance<1)return [{label:`Ramasser ${stack}`,reason:'Trop lourd.'}];
 const allowed=maxAllowed657(world,pawn,pile),maximum=`Au plus ${TAKE_GROUP_MAX_657} ${groupLabel(pile.item)} sur soi.`;
 if(allowed<1)return [{label:`Ramasser ${stack}`,reason:maximum}];
 const free=pile.quantity-reservedSource(world,pile.id,pawn.id);
 if(free<1||orderedTargetClaimed378(world,'pile',pile.id,pawn.id))return [{label:`Ramasser ${stack}`,reason:'Cet objet est réservé par un autre travail.'}];
 if(pile.quantity===1||allowed===1)return [{label:`Ramasser ${name} ×1`,command:command(1)}];
 const all:PickUpOption657=allowed<pile.quantity?{label:`Ramasser tout (${stack})`,reason:maximum}
  :encumbrance<pile.quantity?{label:`Ramasser tout (${stack})`,reason:'Trop lourd.'}
  :free<pile.quantity?{label:`Ramasser tout (${stack})`,reason:'Une partie est réservée par un autre travail.'}
  :{label:`Ramasser tout (${stack})`,command:command(pile.quantity)};
 return [all,{label:`Ramasser une partie (${name})…`,command:command(1),upTo:Math.min(allowed,encumbrance,free)}];
}

/** The accepted task: Core's fail conditions (gone, forbidden, over-encumbered). */
export function stockTaskReason657(world:World,pawn:Pawn,pile:MaterialPile|undefined):string|undefined {
 const task=pawn.equipmentTask;
 if(!available(world)||!isColonist(pawn)||pawn.prisoner)return 'Choisissez un colon libre.';
 const medical=medicalWorkRefusal(pawn);if(medical)return medical;
 if(carrierOf(world,pawn.id)||pawn.equipmentDropPending||pawn.interruptedCargo)return 'Ce colon n’est pas disponible.';
 if(!task||!Number.isSafeInteger(task.count)||task.count!<1)return 'Quantité invalide.';
 if(!pile||pile.owner.type!=='ground'||PORTABLE_EXCLUDED.has(pile.kind))return 'Cet objet n’est plus au sol.';
 if(!materialAllowedForPlayer256(pile))return 'Cet objet est interdit.';
 if(reservedSource(world,pile.id,pawn.id)+1>pile.quantity)return 'Cet objet est réservé par un autre travail.';
}
export function processStock657(world:World,pawn:Pawn,context:Pick<NeedContext,'move'>):void {
 const task=pawn.equipmentTask!,pile=pileById(world,task.itemId);
 if(stockTaskReason657(world,pawn,pile)||task.duration&&countUntilEncumbered657(world,pawn,pile!)<1){releaseWork(world,pawn);return;}
 const cell=pile!.owner as Cell;
 if(!near(pawn,cell)){if(task.progress>0)releaseWork(world,pawn);else {pawn.state='moving';context.move(cell,false);}return;}
 if(task.duration){
  if(pawn.moveCooldown>0)return;
  pawn.path=[];pawn.state='working';task.progress++;
  if(task.progress<task.duration)return;
 }
 // Core Toils_Haul.TakeToInventory: what the person can still carry.
 const count=Math.min(task.count!,countUntilEncumbered657(world,pawn,pile!),pile!.quantity-reservedSource(world,pile!.id,pawn.id));
 const plan=count>0?planInventoryPickup(world,pile!,pawn.id,count):undefined,taken=pile!.item;
 if(plan&&commitInventoryPickup(world,plan)){refreshStock(world);if(!task.automatic)report(world,`${pawn.name} ramasse ${label({item:taken},count)}.`);}
 releaseWork(world,pawn);pawn.planCooldown=0;
}
function begin(pawn:Pawn,pileId:number,count:number,path:Cell[],automatic:boolean):void {
 pawn.equipmentTask={itemId:pileId,action:'stock657',count,progress:0,...automatic?{automatic:true as const}:{duration:PICK_UP_DELAY_657}};
 pawn.path=path;pawn.state='moving';pawn.planCooldown=0;if(!automatic)pawn.orders.active='equipment';
}

export function applyPersonalStock657(world:World,command:PersonalStockCommand657):CommandResult {
 const pawn=world.pawns.find(p=>p.id===command.pawnId);
 if(command.type==='medicine-stock657'){
  if(!available(world)||!pawn||!isColonist(pawn)||pawn.prisoner||pawn.state==='dead')return fail('Colon introuvable.');
  if(typeof command.item!=='string'||!isMedicine(command.item)||!Number.isSafeInteger(command.count)||command.count<0||command.count>MEDICINE_STOCK_MAX_657)return fail('Réserve de médicaments invalide.');
  // Core keeps the chosen medicine of a zero count; our default needs no record.
  if(command.count===0&&command.item===DEFAULT_STOCK_MEDICINE_657)delete pawn.personalStock657;
  else pawn.personalStock657={medicine:{item:command.item,count:command.count}};
  return {ok:true};
 }
 if(command.type==='carried-drop657'){
  // Core CanControl: a colonist or a prisoner of the colony, neither downed,
  // in a mental state nor carried. The thing falls at once beside the person.
  if(!available(world)||!pawn||pawn.state==='dead'||!isColonist(pawn)&&!pawn.prisoner)return fail('Colon introuvable.');
  if(pawn.state==='downed'||pawn.mental?.crisis||carrierOf(world,pawn.id))return fail('Cette personne ne peut pas poser ses affaires maintenant.');
  if(heldByTravel657(world,pawn.id)&&isPlayerHomeMap(world))return fail('Ce colon prépare ou termine un voyage.');
  const pile=pileById(world,command.pileId);
  if(!pile||pile.owner.type!=='inventory'||pile.owner.pawnId!==pawn.id)return fail('Cet objet n’est plus dans l’inventaire.');
  if(reservedSource(world,pile.id)>0)return fail('Cet objet est en cours d’utilisation.');
  if(!dropRetainingIdentity(world,pile,pawn))return fail('Pas de place au sol pour poser cet objet.');
  refreshStock(world);report(world,`${pawn.name} pose ${label(pile,pile.quantity)}.`);return {ok:true};
 }
 const reason=actorReason(world,pawn);if(reason)return fail(reason);
 if(command.type==='order-ingest-carried657')return applyIngestCarried657(world,pawn!,command);
 const pile=pileById(world,command.pileId);
 if(!pile||!mayPickUp657(world,pawn!,pile))return fail('Cet objet ne peut pas être ramassé.');
 if(!Number.isSafeInteger(command.count)||command.count<1||command.count>pile.quantity)return fail('Quantité invalide.');
 if(command.count>maxAllowed657(world,pawn!,pile))return fail(`Au plus ${TAKE_GROUP_MAX_657} ${groupLabel(pile.item)} sur soi.`);
 if(countUntilEncumbered657(world,pawn!,pile)<command.count)return fail('Trop lourd.');
 if(orderedTargetClaimed378(world,'pile',pile.id,pawn!.id)||reservedSource(world,pile.id,pawn!.id)+command.count>pile.quantity)return fail('Cet objet est réservé par un autre travail.');
 const path=routeToJob(world,pile.owner as Cell,reachableCells(world,pawn!,blockedCells(world),new Set()),true);if(!path)return fail('Aucun chemin praticable vers cet objet.');
 const drops=planCommandDrops(world,command);if(!drops||!releaseWork(world,pawn!,drops))return fail('Pas de place pour déposer la cargaison.');
 clearQueuedOrders(world,pawn!);delete pawn!.priorityWork;releaseDraftForOrder346(world,pawn!);
 // Core clickedThing.SetForbidden(false).
 delete markPileContentWrite379(pile).forbidden;if(pile.weapon)delete markPileContentWrite379(pile.weapon).forbidden;if(pile.apparel)delete markPileContentWrite379(pile.apparel).forbidden;
 begin(pawn!,pile.id,command.count,path,false);return {ok:true};
}

/** Core FoodUtility.WillIngestFromInventoryNow. */
export function willIngestCarried657(world:World,pawn:Pawn,pile:MaterialPile):boolean {
 if(pile.owner.type!=='inventory'||pile.owner.pawnId!==pawn.id||ticksUntilRot(pile,world.tick)<=0)return false;
 if(drugCategory657(pile.item))return !refusesDrug657(pawn,pile.item);
 return pile.kind==='food'&&mealQuantity(pawn,pile,pile.quantity)>0&&(selfAllowedFood(world,pawn) as readonly string[]).includes(pile.item);
}
function applyIngestCarried657(world:World,pawn:Pawn,command:Extract<PersonalStockCommand657,{type:'order-ingest-carried657'}>):CommandResult {
 const pile=pileById(world,command.pileId);
 if(!pile||!willIngestCarried657(world,pawn,pile))return fail('Ce colon ne consommera pas cet objet.');
 const actor=consumeActorReason657(world,pawn);if(actor)return fail(actor);
 if(pawn.interruptedCargo)return fail('Déposez d’abord la cargaison interrompue.');
 const drug=drugCategory657(pile.item),quantity=drug?1:mealQuantity(pawn,pile,pile.quantity),split=quantity<pile.quantity;
 if(split&&(world.piles.length>=32768||!Number.isSafeInteger(world.nextId+1)))return fail('Pas de place pour séparer la portion.');
 const drops=planCommandDrops(world,command);if(!drops||!releaseWork(world,pawn,drops))return fail('Impossible de déposer la cargaison avant de consommer.');
 clearQueuedOrders(world,pawn);delete pawn.priorityWork;delete pawn.flee;releaseDraftForOrder346(world,pawn);
 const owner={type:'pawn' as const,pawnId:pawn.id},sourceId=pile.id;let carryId=pile.id;
 if(split){
  markPileContentWrite379(pile).quantity-=quantity;carryId=world.nextId++;
  appendPileEntries(world.piles,{...pile,id:carryId,quantity,owner,...copyPileCondition(pile)});
 }else assignPileOwner(pile,owner);
 refreshStock(world);
 pawn.need={kind:'eat',forced:true,...pile.item==='beer'?{alcoholReason:'ordered' as const}:pile.item==='ambrosia'?{ambrosiaReason383:'ordered' as const}:isCoreDrug395(pile.item)?{coreDrug395:{item:pile.item,reason:'ordered' as const}}:{},
  phase:'choose-spot',sourcePileId:sourceId,carryPileId:carryId,quantity,progress:0,dining:null};
 pawn.orders.active='consume';pawn.path=[];pawn.state='moving';pawn.planCooldown=0;pawn.needCooldown=0;
 return {ok:true};
}

/* ---- the automatic jobs of an idle colonist ---- */

/** Core ResourceCounter.TotalHumanEdibleNutrition, in hundredths: fresh food
 * for people in stockpiles, shelves and hoppers. One count per tick. */
const storedNutrition=new WeakMap<World,{tick:number;piles:readonly MaterialPile[];value:number}>();
export function storedEdible657(world:World):number {
 const known=storedNutrition.get(world);if(known?.tick===world.tick&&known.piles===world.piles)return known.value;
 let value=0,stored:Set<number>|undefined;
 for(const pile of world.piles){
  if(pile.owner.type!=='ground'||pile.quantity<=0||!(pile.kind==='food'&&pile.item!=='hay'&&pile.item!=='hops'||pile.item==='beer')||!ITEM_DEFINITIONS[pile.item].nutrition)continue;
  if(!stored){
   stored=new Set(storageCells(world).map(c=>c.z*world.width+c.x));
   for(const s of world.structures)if(s.kind==='hopper'&&targetBuildingPlayerUse263(world,s))stored.add(s.z*world.width+s.x);
  }
  const cell=pile.owner.z*world.width+pile.owner.x;
  if(!stored.has(cell)||world.tiles[cell]?.fogged||ticksUntilRot(pile,world.tick)<=0)continue;
  value+=nutritionOf(pile);
 }
 storedNutrition.set(world,{tick:world.tick,piles:world.piles,value});return value;
}
/** A meal that gives this person no bad ingestion thought. */
function pleasant(pile:MaterialPile,pawn:Pawn):boolean {
 const taste=foodTasteThought(pile.item,pawn);if(taste&&FOOD_TASTE_MOOD[taste]<0)return false;
 if(pile.item==='nutrient-paste-meal'&&!pawn.traits?.includes('ascetic'))return false;
 const human=humanMeatIngestionThought(pile.item,pile.humanIngredient422,pawn);if(human&&MOOD_POOL_MEMORIES_350[human].offset<0)return false;
 return !pile.insectIngredient456;
}
function packFood(world:World,pawn:Pawn,search:()=>Reachability|null):boolean {
 if(pawn.hunger<=PACK_FOOD_657.hungerAbove)return false;
 let carried=0,allowed:readonly string[]|undefined;
 for(const pile of inventoryOf(world,pawn.id))if(inventoryMeal567(pile.item)&&(allowed??=selfAllowedFood(world,pawn)).includes(pile.item))carried+=nutritionOf(pile);
 if(carried>PACK_FOOD_657.maxCarried)return false;
 let near:MaterialPile[]|undefined;
 const radius=PACK_FOOD_657.radius**2;
 for(const pile of indexedGroundFood(world)??world.piles){
  const o=pile.owner;if(o.type!=='ground'||!inventoryMeal567(pile.item)||(o.x-pawn.x)**2+(o.z-pawn.z)**2>radius)continue;
  if(carried+nutritionOf(pile)<PACK_FOOD_657.minFinal||world.tiles[o.z*world.width+o.x]?.fogged||!(allowed??=selfAllowedFood(world,pawn)).includes(pile.item)||!pleasant(pile,pawn)||ticksUntilRot(pile,world.tick)<=0)continue;
  (near??=[]).push(pile);
 }
 if(!near||storedEdible657(world)<PACK_FOOD_657.storedPerColonist*world.pawns.reduce((n,p)=>n+Number(isColonist(p)&&!p.prisoner&&p.state!=='dead'),0))return false;
 const accessible=createSelfFoodAccessibilityQuery379(world,pawn);
 const sources=near.filter(pile=>accessible(pile)&&reservedSource(world,pile.id,pawn.id)===0&&countUntilEncumbered657(world,pawn,pile)>0);
 if(!sources.length)return false;
 const distance=(p:MaterialPile)=>((p.owner as Cell).x-pawn.x)**2+((p.owner as Cell).z-pawn.z)**2;
 const ranked=sources.map(pile=>({pile,score:pileFoodScore(world,pile,0,pawn),d:distance(pile)})).sort((a,b)=>b.score-a.score||a.d-b.d||a.pile.id-b.pile.id);
 const reach=search();if(!reach)return true;
 for(const {pile} of ranked){
  const path=routeToJob(world,pile.owner as Cell,reach,true);if(!path)continue;
  begin(pawn,pile.id,Math.max(1,Math.min(pile.quantity,Math.floor((PACK_FOOD_657.capacity-carried)/ITEM_DEFINITIONS[pile.item].nutrition))),path,true);return true;
 }
 return false;
}
function takeMedicine(world:World,pawn:Pawn,search:()=>Reachability|null):boolean {
 const stock=pawn.personalStock657,wanted=stock?.medicine;
 if(!wanted?.count||(stock!.nextCheckAt??0)>world.tick)return false;
 const missing=wanted.count-carriedCount657(world,pawn.id,p=>p.item===wanted.item);if(missing<1)return false;
 const sources=world.piles.filter(p=>p.item===wanted.item&&p.owner.type==='ground'&&materialAllowedForPlayer256(p)&&allowedAreaAllows(world,pawn,p.owner)&&!world.tiles[p.owner.z*world.width+p.owner.x]?.fogged&&reservedSource(world,p.id,pawn.id)===0);
 if(sources.length){
  const reach=search();if(!reach)return true;
  const d=(p:MaterialPile)=>((p.owner as Cell).x-pawn.x)**2+((p.owner as Cell).z-pawn.z)**2;
  for(const pile of sources.sort((a,b)=>d(a)-d(b)||a.id-b.id)){
   const path=routeToJob(world,pile.owner as Cell,reach,true);if(!path)continue;
   begin(pawn,pile.id,Math.min(missing,pile.quantity),path,true);return true;
  }
 }
 let value=(world.seed^pawn.id*31^world.tick)>>>0;value=Math.imul(value^value>>>16,0x45d9f3b)>>>0;
 stock!.nextCheckAt=world.tick+STOCK_CHECK_657.min+value%(STOCK_CHECK_657.max-STOCK_CHECK_657.min);
 return false;
}
/** Core JobGiver_MoveDrugsToInventory for the drugs of the policy's catalogue;
 * beer and ambrosia keep their own provider. Only an unscheduled drug of
 * which nothing is carried. */
function takePolicyDrugs(world:World,pawn:Pawn,search:()=>Reachability|null):boolean {
 const policy=drugPolicyFor265(world,pawn);if(!policy.coreDrugs395)return false;
 for(const item of CORE_DRUG_ITEMS_395){
  const entry=coreDrugPolicyOf395(policy,item);
  if(entry.allowScheduled||entry.takeToInventory<1||refusesDrug657(pawn,item)||carriedCount657(world,pawn.id,p=>p.item===item)>0)continue;
  const sources=world.piles.filter(p=>p.item===item&&p.owner.type==='ground'&&materialAllowedForPlayer256(p)&&allowedAreaAllows(world,pawn,p.owner)&&!world.tiles[p.owner.z*world.width+p.owner.x]?.fogged
   &&p.quantity-reservedSource(world,p.id,pawn.id)>=Math.min(p.quantity,entry.takeToInventory)&&countUntilEncumbered657(world,pawn,p)>0);
  if(!sources.length)continue;
  const reach=search();if(!reach)return true;
  const d=(p:MaterialPile)=>((p.owner as Cell).x-pawn.x)**2+((p.owner as Cell).z-pawn.z)**2;
  for(const pile of sources.sort((a,b)=>d(a)-d(b)||a.id-b.id)){
   const path=routeToJob(world,pile.owner as Cell,reach,true);if(!path)continue;
   begin(pawn,pile.id,Math.min(entry.takeToInventory,pile.quantity,countUntilEncumbered657(world,pawn,pile)),path,true);return true;
  }
 }
 return false;
}
/** Raw food (Core preferability at most RawTasty) and drugs without a reason. */
function dropUnused(world:World,pawn:Pawn):void {
 const held=inventoryOf(world,pawn.id);if(!held.length||!inHome(world,pawn.z*world.width+pawn.x))return;
 for(const pile of held.slice().reverse()){
  const raw=world.tick>RAW_FOOD_DROP_TICK_657&&pile.kind==='food'&&!inventoryMeal567(pile.item);
  if((raw||!keepDrug657(world,pawn,pile.item))&&reservedSource(world,pile.id)===0&&dropRetainingIdentity(world,pile,pawn))refreshStock(world);
 }
}
const personalJob=(pawn:Pawn):boolean=>pawn.state!=='idle'||pawn.orders.active!==null||pawn.orders.queue.length>0||pawn.jobId!==null||!!(pawn.haul||pawn.cooking||pawn.need||pawn.recreation.task||pawn.research||pawn.hunting||pawn.burial||pawn.cleaning
 ||pawn.orbitalTrade||pawn.trade||pawn.firefighting||pawn.ward||pawn.feed||pawn.tend||pawn.rescue||pawn.equipmentTask||pawn.draft||pawn.flee||pawn.mental?.crisis||pawn.interruptedCargo);
/** Between the outfit check and work, as Core's Humanlike tree: unused things
 * go down, then the policy's drugs, the medicine to carry and a meal. */
export function considerPersonalStock657(world:World,pawn:Pawn,search:()=>Reachability|null):boolean {
 if(!available(world)||!isColonist(pawn)||pawn.prisoner||pawn.visitor||pawn.state==='dead'||personalJob(pawn))return false;
 const home=isPlayerHomeMap(world);
 if(home&&heldByTravel657(world,pawn.id))return false;
 if(home)dropUnused(world,pawn);
 return takePolicyDrugs(world,pawn,search)||takeMedicine(world,pawn,search)||packFood(world,pawn,search);
}

export function validPersonalStock657(pawn:object,version:number,clock:number):boolean {
 const d=Object.getOwnPropertyDescriptor(pawn,'personalStock657');if(!d)return !('personalStock657'in pawn);
 const v=d.value as Record<string,unknown>|null|undefined;
 if(version<PERSONAL_STOCK_SCHEMA_657||!v||typeof v!=='object'||Array.isArray(v)||!Object.keys(v).length||!Object.keys(v).every(k=>k==='medicine'||k==='nextCheckAt'))return false;
 if('nextCheckAt'in v&&(!Number.isSafeInteger(v.nextCheckAt)||Number(v.nextCheckAt)<0||Number(v.nextCheckAt)>clock+STOCK_CHECK_657.max))return false;
 if(!('medicine'in v))return false;
 const m=v.medicine as Record<string,unknown>|null;
 return !!m&&typeof m==='object'&&Object.keys(m).length===2&&typeof m.item==='string'&&Object.hasOwn(MEDICINES,m.item)
  &&typeof m.count==='number'&&Number.isSafeInteger(m.count)&&m.count>=0&&m.count<=MEDICINE_STOCK_MAX_657;
}
