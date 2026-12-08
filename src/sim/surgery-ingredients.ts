import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {validMixedSurgeryLedger493,mixedSurgerySplitBudget493,type MixedSurgeryLedger493} from './mixed-surgery-ledger-493.ts';
import {validExciseCarcinomaChoice460,type ExciseCarcinomaChoice460} from './excise-carcinoma-460.ts';
import {animalSurgeryDoses466,sameAnimalSurgery466,validAnimalSurgeryOperation466,type AnimalSurgeryOperation466} from './animal-surgery-466.ts';
import {pileById,appendPileEntries,splicePileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {artificialPartIngredient273} from './artificial-parts-rules.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import { allowedAreaAllows } from './allowed-area-state.ts';
import {shelfAt} from './shelf-storage.ts';
import {MEDICINES,isMedicine,medicineAllowed,type MedicineItem} from './medicine-rules.ts';
import {medicineClaims} from './medicine-logistics.ts';
import {reservedSource,refreshStock} from './materials.ts';
import {groundCapacity,groundPile,nearbyGround} from './ground-placement.ts';
import {adjacent,routeToJob,type Reachability} from './pathfinding.ts';
import {copyPileCondition} from './pile-condition.ts';
import type {SurgicalIngredient,SurgeryTask} from './surgery-state.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {NeedContext} from './needs.ts';

type IngredientTask425=Pick<SurgeryTask,'ingredients'|'consumedMedicine'|'medicine'|'implant'|'removeArtificial273'|'cureScaria425'|'spot'>&{phase:string;ledger493?:MixedSurgeryLedger493;exciseCarcinoma460?:ExciseCarcinomaChoice460;operation466?:AnimalSurgeryOperation466};
const excision=(p:Pawn|WildAnimal)=>'species'in p?p.surgery466?.exciseCarcinoma460:(p.surgeryRequest as (NonNullable<Pawn['surgeryRequest']>&{exciseCarcinoma460?:ExciseCarcinomaChoice460})|undefined)?.exciseCarcinoma460;
const cure=(p:Pawn|WildAnimal)=>'species'in p?!p.surgery466:p.surgeryRequest?.cureScaria425===true;
const permitted=(p:Pawn|WildAnimal,item:MedicineItem)=>'species'in p?(p.domestic?.care==='best'||p.domestic?.care==='industrial'&&MEDICINES[item].potency<=1||!!p.surgery466&&p.domestic?.care==='herbal'&&item==='herbal-medicine'):medicineAllowed(p,item);
const near=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z||adjacent(a,b);
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

/** One plan reserves every dose and its physical staging cell. Two small stacks
 * are valid; no synthetic medicine, hidden escrow or inventory owner is used. */
export function planImplantIngredients(w:World,doctor:Pawn,patient:Pawn|WildAnimal,spot:Cell,reach:Reachability):{ingredients:SurgicalIngredient[];path:Cell[]}|undefined {
  const excise=excision(patient);
  if(excise&&(!validExciseCarcinomaChoice460(excise,w.schemaVersion)||('species'in patient?w.schemaVersion<466:patient.surgeryRequest?.implant||patient.surgeryRequest?.removeArtificial273||patient.surgeryRequest?.cureScaria425)))return;
  const distance=(p:MaterialPile)=>p.owner.type==='ground'?(p.owner.x-patient.x)**2+(p.owner.z-patient.z)**2:Infinity;
  const sources=w.piles.filter(p=>materialAllowedForPlayer256(p)&&p.owner.type==='ground'&&allowedAreaAllows(w,doctor,p.owner)&&p.quantity>reservedSource(w,p.id)&&routeToJob(w,p.owner,reach,true));
  sources.sort((a,b)=>distance(a)-distance(b)||a.id-b.id);
  const implant='species'in patient?undefined:patient.surgeryRequest?.implant;
  const required=implant?artificialPartIngredient273(implant):undefined;
  const component=required?sources.find(p=>p.item===required):undefined;if(required&&!component)return;
  const candidates=excise?[...sources].sort((a,b)=>(isMedicine(b.item)?MEDICINES[b.item].potency:0)-(isMedicine(a.item)?MEDICINES[a.item].potency:0)||distance(a)-distance(b)||a.id-b.id):sources;
  for(const item of (excise?[undefined]:(Object.keys(MEDICINES) as MedicineItem[]).sort((a,b)=>MEDICINES[b].potency-MEDICINES[a].potency))){
    if(item!==undefined&&(!permitted(patient,item)||cure(patient)&&item==='herbal-medicine'))continue;
    let needed='species'in patient&&patient.surgery466?animalSurgeryDoses466(patient.surgery466):excise?4:cure(patient)?3:2;const selected:{pile:MaterialPile;quantity:number}[]=component?[{pile:component,quantity:1}]:[];
    for(const pile of candidates){
      if((excise?!isMedicine(pile.item)||pile.item==='herbal-medicine'||!permitted(patient,pile.item):pile.item!==item)||medicineClaims(w,pile.id)>=10)continue;
      const quantity=Math.min(needed,pile.quantity-reservedSource(w,pile.id));if(quantity<=0)continue;
      selected.push({pile,quantity});needed-=quantity;if(!needed)break;
    }
    if(needed)continue;
    const cells=nearbyGround(w,spot,2).filter(c=>!same(c,spot)&&!shelfAt(w,c)&&allowedAreaAllows(w,doctor,c)),used=new Set<string>(),ingredients:SurgicalIngredient[]=[];
    for(const {pile,quantity} of selected){
      const cell=cells.find(c=>!used.has(`${c.x}:${c.z}`)&&!groundPile(w,c)&&groundCapacity(w,c,pile.item,doctor.id)>=quantity&&routeToJob(w,c,reach,true));
      if(!cell)break;
      used.add(`${cell.x}:${cell.z}`);
      ingredients.push({pileId:pile.id,item:pile.item as SurgicalIngredient['item'],quantity,stage:'source',cell:{...cell}});
    }
    if(ingredients.length!==selected.length)continue;
    const path=routeToJob(w,selected[0]!.pile.owner as Cell,reach,true);if(path)return {ingredients,path};
  }
}

/** A deposited human dose is a ground item until the doctor reaches the bed. */
export function placedSingleSurgicalMedicine485(w:World,doctor:Pawn,patient:Pawn,task:IngredientTask425):MedicineItem|undefined {
  const i=task.ingredients?.[0];
  if(w.schemaVersion<485||task.phase!=='approach'||!task.spot||task.ingredients?.length!==1||!i||i.stage!=='placed'||i.quantity!==1
    ||!isMedicine(i.item)||!permitted(patient,i.item)||Math.abs(i.cell.x-task.spot.x)+Math.abs(i.cell.z-task.spot.z)>2||shelfAt(w,i.cell))return;
  const pile=pileById(w,i.pileId);
  if(!pile||pile.kind!=='medicine'||pile.item!==i.item||pile.quantity<1||pile.owner.type!=='ground'||!same(pile.owner,i.cell)
    ||!materialAllowedForPlayer256(pile)||reservedSource(w,pile.id)+Number(i.claim485==='none')>pile.quantity
    ||w.piles.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id))return;
  return i.item;
}

/** Shared runtime/save ownership check. Clinical eligibility and bedside
 * reservation remain the caller's responsibility. It performs no mutation. */
export function validImplantTaskRelations(w:World,doctor:Pawn,patient:Pawn|WildAnimal|undefined,task:IngredientTask425):boolean {
  if(!patient||!task.spot||!task.implant&&!task.removeArtificial273&&!task.cureScaria425&&!task.exciseCarcinoma460&&!task.operation466||task.medicine)return false;
  if(task.ledger493&&(!isProstheticItem273(task.implant)||!validMixedSurgeryLedger493(w,doctor,task)))return false;
  const operation=task.operation466;
  if(operation&&(!validAnimalSurgeryOperation466(operation,w.schemaVersion)||!('species'in patient)||!patient.surgery466||!sameAnimalSurgery466(patient.surgery466,operation)||task.implant||task.removeArtificial273||task.cureScaria425||task.exciseCarcinoma460))return false;
  const excise=operation?.exciseCarcinoma460??task.exciseCarcinoma460;
  if(excise&&(!validExciseCarcinomaChoice460(excise,w.schemaVersion)||'species'in patient&&!operation||task.implant||task.removeArtificial273||task.cureScaria425||excision(patient)?.conditionId!==excise.conditionId))return false;
  const cargo=w.piles.filter(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id);
  // Ingredient-free Sterilize: no dose staged, held nor consumed at any phase.
  if(operation?.sterilize556)return !task.ingredients?.length&&task.consumedMedicine===undefined&&cargo.length===0&&(task.phase==='approach'||task.phase==='treat');
  const retained=(task.phase==='work'||task.phase==='treat')&&(isProstheticItem273(task.implant)||task.cureScaria425===true||!!excise||!!operation);
  if(operation&&!excise&&task.phase==='treat')return !!task.consumedMedicine&&permitted(patient,task.consumedMedicine)&&cargo.length===0&&!task.ingredients?.length;
  if((task.phase==='work'||task.phase==='treat')&&!retained)return task.ingredients===undefined&&!!task.consumedMedicine&&permitted(patient,task.consumedMedicine)&&cargo.length===0;
  if(retained? !task.consumedMedicine||!permitted(patient,task.consumedMedicine)||cargo.length!==0:task.consumedMedicine!==undefined)return false;
  if(!task.ingredients?.length)return false;
  const first=task.ingredients[0]!;
  if(!task.ledger493&&!retained&&first.claim485==='whole'&&first.quantity===1&&operation?.common458!=='anesthetize'
    &&(!first.corePlaced488||(pileById(w,first.pileId)?.quantity??0)>1))return false;
  if(task.ingredients.some(i=>!i.corePlaced488&&shelfAt(w,i.cell)))return false;
  let held=0,open=false;const cells=new Set<string>();let medicine:MedicineItem|undefined,component=0,doses=0;const required=task.implant?artificialPartIngredient273(task.implant):undefined;
  for(const i of task.ingredients){
    const key=`${i.cell.x}:${i.cell.z}`;
    if(!i.corePlaced488&&(cells.has(key)||same(i.cell,task.spot)||Math.abs(i.cell.x-task.spot.x)+Math.abs(i.cell.z-task.spot.z)>2))return false;
    cells.add(key);
    if(required&&i.item===required)component+=i.quantity;
    else if(isMedicine(i.item)&&permitted(patient,i.item)&&(!(task.cureScaria425||excise)||i.item!=='herbal-medicine')){
      if(!excise&&medicine&&medicine!==i.item)return false;medicine=i.item;doses+=i.quantity;
    }else return false;
    if(i.stage==='placed'){if(open)return false;}else {if(i.stage==='held'&&open)return false;open=true;}
    const pile=pileById(w,i.pileId);if(!pile||pile.item!==i.item||pile.quantity<i.quantity||isProstheticItem273(task.implant)&&!materialAllowedForPlayer256(pile))return false;
    if(i.stage==='held'){
      held++;if(pile.owner.type!=='pawn'||pile.owner.pawnId!==doctor.id||pile.quantity!==i.quantity)return false;
    }else {
      if(pile.owner.type!=='ground'||i.stage==='placed'&&!same(pile.owner,i.cell)
        ||reservedSource(w,pile.id)+(i.claim485==='none'?i.quantity:0)>pile.quantity
        ||i.claim485&&!materialAllowedForPlayer256(pile))return false;
      if(i.stage==='source'&&isMedicine(i.item)&&medicineClaims(w,pile.id)>10)return false;
      if(i.stage==='source'&&(groundCapacity(w,i.cell,i.item,doctor.id)<i.quantity||groundPile(w,i.cell)))return false;
    }
  }
  return component===(required?1:0)&&doses===(operation?animalSurgeryDoses466(operation)-Number(retained):excise?retained?3:4:task.cureScaria425?retained?2:3:retained?1:2)&&(!retained||(excise?task.consumedMedicine!=='herbal-medicine':medicine===task.consumedMedicine))&&held<=1&&cargo.length===held
    &&((task.phase==='work'||task.phase==='treat')?retained&&task.ingredients.every(i=>i.stage==='placed'):task.phase==='pickup'?held===0&&task.ingredients.some(i=>i.stage==='source'):task.phase==='approach'&&(held===1||task.ingredients.every(i=>i.stage==='placed')));
}

/** One existing carry owner at a time, with the same bounded split as cooking
 * and medical hauling. The provider handles conservative release on false. */
export function gatherImplantIngredient(w:World,doctor:Pawn,task:IngredientTask425,context:NeedContext):boolean {
  const ingredient=task.ingredients?.find(i=>i.stage!=='placed');if(!ingredient)return true;
  if(!allowedAreaAllows(w,doctor,ingredient.cell))return false;
  const pile=pileById(w,ingredient.pileId);if(!pile)return false;
  if(ingredient.stage==='source'){
    if(!materialAllowedForPlayer256(pile)||pile.owner.type!=='ground'||!allowedAreaAllows(w,doctor,pile.owner)||reservedSource(w,pile.id)>pile.quantity)return false;
    if(!near(doctor,pile.owner)){context.move(pile.owner,false);return true;}
    if(doctor.moveCooldown>0)return true;
    if(w.piles.some(p=>p.owner.type==='pawn'&&p.owner.pawnId===doctor.id))return false;
    if(pile.quantity===ingredient.quantity)assignPileOwner(pile,{type:'pawn',pawnId:doctor.id});
    else {
      if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))return false;
      const carried:MaterialPile={id:w.nextId++,item:pile.item,kind:pile.kind,quantity:ingredient.quantity,owner:{type:'pawn',pawnId:doctor.id},...copyPileCondition(pile)};
      markPileContentWrite379(pile).quantity-=ingredient.quantity;appendPileEntries(w.piles,carried);ingredient.pileId=carried.id;
    }
    ingredient.stage='held';task.phase='approach';doctor.path=[];doctor.state='moving';refreshStock(w);return true;
  }
  if(ingredient.stage!=='held'||pile.owner.type!=='pawn'||pile.owner.pawnId!==doctor.id)return false;
  if(!near(doctor,ingredient.cell)){context.move(ingredient.cell,false);return true;}
  if(doctor.moveCooldown>0)return true;
  if(groundPile(w,ingredient.cell)||groundCapacity(w,ingredient.cell,ingredient.item,doctor.id)<ingredient.quantity)return false;
  assignPileOwner(pile,{type:'ground',...ingredient.cell});ingredient.stage='placed';
  task.phase=task.ingredients!.some(i=>i.stage==='source')?'pickup':'approach';doctor.path=[];doctor.state='moving';refreshStock(w);return true;
}

/** Preflight the whole staged ledger before the anesthesia RNG or any removal. */
export function implantIngredientsReady(w:World,doctor:Pawn,patient:Pawn|WildAnimal,task:IngredientTask425):MedicineItem|undefined {
  if(!validImplantTaskRelations(w,doctor,patient,task)||!task.ingredients?.every(i=>i.stage==='placed')||!mixedSurgerySplitBudget493(w,task,!task.consumedMedicine))return;
  const medicine=task.ingredients.find(i=>isMedicine(i.item))?.item;
  return medicine&&isMedicine(medicine)?medicine:undefined;
}
export function consumeImplantIngredients(w:World,task:IngredientTask425):void {
  for(const i of task.ingredients!){
    const pile=pileById(w,i.pileId)!;
    if(task.ledger493&&pile.quantity>i.quantity)w.nextId++;
    markPileContentWrite379(pile).quantity-=i.quantity;
    if(!pile.quantity)splicePileEntries(w.piles,w.piles.indexOf(pile),1);
  }
  delete task.ingredients;refreshStock(w);
}
/** New industrial surgery consumes the first real dose at anesthesia. The
 * piece and the remaining dose stay physically staged until the final toil. */
export function consumeImplantAnestheticDose273(w:World,task:IngredientTask425):void {
  const i=task.ingredients!.find(i=>isMedicine(i.item))!,pile=pileById(w,i.pileId)!;
  if(task.ledger493&&pile.quantity>1){
    w.nextId++;
    if(i.quantity===1&&i.claim485==='whole')task.ledger493.holds.push({pileId:pile.id,item:i.item as MedicineItem,cell:{...i.cell}});
  }
  markPileContentWrite379(pile).quantity--;markPileContentWrite379(i).quantity--;
  if(!pile.quantity)splicePileEntries(w.piles,w.piles.indexOf(pile),1);
  if(!i.quantity)task.ingredients=task.ingredients!.filter(j=>j!==i);
  if(task.operation466&&!task.ingredients?.length)delete task.ingredients;
  refreshStock(w);
}

/** Core SurgeryOutcomeComp_MedicineQuality groups every consumed dose by
 * ThingDef and divides the Single weighted sum by the complete prescription.
 * Read the three real remaining doses BEFORE their final consumption; the
 * saved anesthetic item is the fourth. Existing recipes retain their contract. */
export function exciseCarcinomaPotency460(task:IngredientTask425):number|undefined {
  if(!task.exciseCarcinoma460&&!task.operation466?.exciseCarcinoma460||!task.consumedMedicine||task.consumedMedicine==='herbal-medicine'||!task.ingredients?.length)return;
  const counts=new Map<MedicineItem,number>([[task.consumedMedicine,1]]);let count=1;
  for(const i of task.ingredients){
    if(i.stage!=='placed'||!isMedicine(i.item)||i.item==='herbal-medicine'||!Number.isSafeInteger(i.quantity)||i.quantity<1)return;
    counts.set(i.item,(counts.get(i.item)??0)+i.quantity);count+=i.quantity;
  }
  if(count!==4)return;
  let total=Math.fround(0);for(const [item,n] of counts)total=Math.fround(total+Math.fround(Math.fround(MEDICINES[item].potency)*n));
  return Math.fround(total/count);
}
