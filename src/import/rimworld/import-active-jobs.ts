import {isMedicineRecipe} from '../../sim/core-bulk-recipes-551.ts';
import {importMedicalRequests458,isImportedMedicalDoBill458,bindImportedMedicalWork458} from './import-medical-bills-458.ts';
import {isVeterinaryDoBill466} from './import-veterinary-bills-466.ts';
import {smeltOrDestroyTotal433} from '../../sim/smelt-or-destroy-content-433.ts';
import {bindImportedPaint438} from './import-paint-438.ts';
import {bindImportedService439} from './import-service-jobs-439.ts';
import {bindImportedTelevision446} from './import-television-446.ts';
import {resumeImportedJobMovement446} from './import-job-movement-446.ts';
import {billCargoPickup449} from '../../sim/bill-cargo-pickup-449.ts';
import {bindImportedContainerHaul452} from './import-container-hauling.ts';
import {bindImportedConstruction452} from './import-construction-jobs-452.ts';
import {bindImportedCareHunt452} from './import-care-hunt-jobs-452.ts';
import {bindImportedRecreation452} from './import-recreation-jobs-452.ts';
/** Resume only jobs whose actual actor, target and present stage can be
 * expressed by the simulation. Core does not save the complete path; the
 * local motor will find its next route from the already imported cell. */
import type {ImportContext} from './convert.ts';
import type {GapOrigin} from './gap-origin.ts';
import type {Cell,Job,Pawn,HaulDestination} from '../../sim/types.ts';
import type {CookingIngredient,CookingTask} from '../../sim/cooking-types.ts';
import type {ProductionIngredient} from '../../sim/production-recipes.ts';
import {at,items,num,text,type XmlNode} from './xml.ts';
import {referencedThingId,type RwsThing} from './rws-save.ts';
import {workPriority,haulingWork,workType} from '../../sim/work-types.ts';
import {storageCells,storageCellAccepts} from '../../sim/shelf-storage.ts';
import {groundCapacity,storageCapacity} from '../../sim/ground-placement.ts';
import {reservedSource} from '../../sim/materials.ts';
import {fuelCapacity,fuelItem} from '../../sim/fuel.ts';
import {hopperAccepts,hopperCapacity} from '../../sim/nutrient-paste.ts';
import {cookingSpot,ingredientPlaceFree,ingredientWithinReach,componentWorkpiecePlaceFree} from '../../sim/cooking-bills.ts';
import {existingProductionAllowed,productionWorkerQualified} from '../../sim/machining.ts';
import {billWork,PRODUCTION_RECIPES,productionWorkTotal} from '../../sim/production-recipes.ts';
import {validateCooking} from '../../sim/cooking-save.ts';
import {validateResearch} from '../../sim/research-save.ts';
import {nearbyResearchFacility,needsResearchAnalyzer} from '../../sim/research.ts';
import {validateRecreation} from '../../sim/recreation-save.ts';
import {isDiningSeat,seatAt} from '../../sim/dining.ts';
import {recreationSiteValid} from '../../sim/recreation-space.ts';
import {footprintCells} from '../../sim/definitions.ts';
import {growingJobValid,jobDuration,reserveHarvestQueue429} from '../../sim/farming.ts';
import {setWorkUnits} from '../../sim/work-progress.ts';
import {canStandAt} from '../../sim/furniture-travel.ts';
import {pawnBedSlot,bedSlotCell,bedSlotsCount,occupiedMedicalBed401} from '../../sim/bed-slots.ts';
import {isColonist} from '../../sim/affiliation.ts';
import {medicalWorkRefusal} from '../../sim/health-rules.ts';
import {validateFilth} from '../../sim/filth-save.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {patientWork} from '../../sim/patient-rest.ts';
import {validateCare} from '../../sim/care-save.ts';
import {LAY_DOWN_WAKE_SCHEMA_541} from '../../sim/lay-down-541.ts';
import {deepWorkReason,deepWorkSpot} from '../../sim/deep-drilling-rules.ts';
import {isDrugRecipe395} from '../../sim/core-drugs-395.ts';
import {asideCapacity,findAsideDestination} from '../../sim/haul-aside.ts';
import {blockedCells,reachableCells,routeToJob} from '../../sim/pathfinding.ts';
import {allowedAreaAllows} from '../../sim/allowed-area-state.ts';
import {carryStackLimit379} from '../../sim/carry-quantity-379.ts';
import {validHaulOpportunity379} from '../../sim/haul-opportunity-379.ts';
import {divisibleStorageStack431,PARTIAL_STORAGE_HAUL_VERSION} from '../../sim/storage-haul-431.ts';
import {bindImportedRescue418} from './import-rescue-418.ts';
import {TRAINING_RESERVE_SCHEMA_533,validTrainingFoodSource533} from '../../sim/animal-training-reserve-533.ts';
import {animalTrainingHandlerAvailable282} from '../../sim/animal-training-service-282.ts';
import {validateDomesticAnimals} from '../../sim/domestic-save.ts';
import type {MaterialPile} from '../../sim/types.ts';

const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const parseCell=(ctx:ImportContext,raw:string|undefined):Cell|undefined=>{
 const m=raw&&/^\(\s*(-?\d+),\s*-?\d+,\s*(-?\d+)\s*\)$/.exec(raw);
 if(!m)return;const p=ctx.coordinates.cell({x:Number(m[1]),z:Number(m[2])});return ctx.inside(p)?p:undefined;
};
const ownerId=(ctx:ImportContext,ref:string|undefined)=>ref?ctx.thingIds.get(referencedThingId(ref)??''):undefined;
const pileAt=(ctx:ImportContext,ref:string|undefined)=>{const id=ownerId(ctx,ref);return id===undefined?undefined:ctx.w.piles.find(p=>p.id===id);};
const stationAt=(ctx:ImportContext,ref:string|undefined)=>{const id=ownerId(ctx,ref);return id===undefined?undefined:ctx.w.structures.find(s=>s.id===id);};
type JobContext={ctx:ImportContext;p:Pawn;node:XmlNode;job:XmlNode;driver:XmlNode|undefined;def:string;forced:boolean;toil:number|undefined};
type Outcome={ok:true;detail?:string}|{ok:false;reason:string;origin?:GapOrigin};
const reject=(reason:string,origin?:GapOrigin):Outcome=>({ok:false,reason,...origin?{origin}:{}});
const accept=(detail?:string):Outcome=>({ok:true,...detail?{detail}:{}});
const moving=(p:Pawn)=>{p.path=[];p.moveCooldown=0;p.state='moving';};
const working=(p:Pawn)=>{p.path=[];p.moveCooldown=0;p.state='working';};
/** Pure domain guards check the exact same transport invariants as the save
 * decoder; if a converted geometry or policy clashes, leave the actor and
 * its actual carried object untouched. No synthetic reservation is made. */
function guarded(p:Pawn,apply:()=>void,check:()=>string[]):Outcome {
 const old={...p,orders:{...p.orders},recreation:{...p.recreation}};
 apply();const errors=check();if(!errors.length)return accept();
 for(const key of Object.keys(p) as (keyof Pawn)[])if(!Object.hasOwn(old,key))delete (p as unknown as Record<string,unknown>)[key];
 Object.assign(p,old);return reject(errors.join(' '));
}

/** TakeInventory carries no animal reservation. Only the work giver and the
 * actual ground target identify a reserve issued for an animal lesson. */
function trainingReserve(j:JobContext):Outcome {
 const {ctx,p,job,driver,toil}=j,w=ctx.w;
 if(w.schemaVersion<TRAINING_RESERVE_SCHEMA_533||text(job,'workGiverDef')!=='Train')return reject('Origine de la prise en inventaire différente du dressage ou indéterminable.');
 if(driver?.attrs?.Class!=='JobDriver_TakeInventory'||(toil??-1)!==0&&(toil??-1)!==-1
   ||toil===undefined&&text(driver,'curToilIndex')!==undefined
   ||text(job,'checkEncumbrance')==='True'||(num(job,'takeInventoryDelay')??0)!==0)return reject('Étape de collecte de la réserve animale non reprenable.');
 const source=ownerId(ctx,text(job,'targetA')),quantity=num(job,'count');
 if(source===undefined||quantity===undefined||!Number.isSafeInteger(quantity)||quantity<1)return reject('Pile ou quantité de la réserve de dressage absente.');
 const task={animalId:0,kind:'gather-training-food',phase:'pickup',sourcePileId:source,carryPileId:null,quantity,step:0,progress:0} as const;
 const pile=validTrainingFoodSource533(w,task,p.id);
 if(pile?.owner.type!=='ground'||!allowedAreaAllows(w,p,pile.owner)||!animalTrainingHandlerAvailable282(p)||p.animalHandling)return reject('Pile, réserve ou dresseur indisponible sur la carte chargée.','model');
 const path=routeToJob(w,pile.owner,reachableCells(w,p,blockedCells(w),new Set()),true);
 if(!path)return reject('La réserve de dressage est inaccessible sur la carte chargée.','model');
 const result=guarded(p,()=>{moving(p);p.path=path;p.animalHandling=task;},()=>validateDomesticAnimals(w,w.schemaVersion));
 return result.ok?accept('Collecte de dressage reprise avant la prise de la pile, sans réserver un animal.'):result;
}

/** A carried stack may no longer fit after conversion of its slot group.
 * Core retries a better store cell, then tries a haul-aside destination. */
function replacementHaulDestination(ctx:ImportContext,p:Pawn,pile:MaterialPile):HaulDestination|undefined {
 const w=ctx.w,blocked=blockedCells(w),reach=reachableCells(w,p,blocked,new Set());
 const distance=(cell:Cell)=>(cell.x-p.x)**2+(cell.z-p.z)**2;
 const alternatives=storageCells(w).filter(cell=>allowedAreaAllows(w,p,cell)&&storageCellAccepts(w,cell,pile))
  .sort((a,b)=>b.priority-a.priority||distance(a)-distance(b)||a.id-b.id);
 for(const cell of alternatives){
  if(storageCapacity(w,cell,pile,p.id)<pile.quantity||!routeToJob(w,cell,reach,true))continue;
  return {type:'stockpile',stockpileId:cell.id};
 }
 return findAsideDestination(w,p,pile,pile.quantity,blocked,{pairs:128},p)??undefined;
}

function haul(j:JobContext):Outcome {
 const {ctx,p,job,def,forced}=j,w=ctx.w,pile=pileAt(ctx,text(job,'targetA'));
 if(!pile)return reject('Pile exacte absente.');
 const held=pile.owner.type==='pawn'&&pile.owner.pawnId===p.id;
 if(!held&&pile.owner.type!=='ground')return reject('La pile n’est ni au sol ni portée par son acteur.');
 const duplicate=!held&&p.interruptedCargo&&def==='HaulToCell'&&text(job,'haulOpportunisticDuplicates')==='True'?
  w.piles.find(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id&&i.item===pile.item):undefined;
 if(!held&&p.interruptedCargo&&!duplicate)return reject('Un autre objet est réellement porté.');
 let destination:HaulDestination|undefined,capacity=0,replacement=false,partial=false;
 if(def==='Refuel'){
  // Core Refuel has the building in A and the fuel in B; its dispatch below
  // normalizes them to the same real references used by this function.
  const s=stationAt(ctx,text(job,'targetB'));
  if(!s?.fuel||fuelItem(s.kind)!==pile.item)return reject('Combustible ou réservoir non représenté.');
  destination={type:'fuel',structureId:s.id,...forced?{forced:true}:{}};capacity=fuelCapacity(w,s.id,p.id,forced);
 }else{
  const target=parseCell(ctx,text(job,'targetB'));
  if(!target)return reject('Case de destination absente.');
  if(pile.owner.type==='ground'&&same(pile.owner,target))return reject('La source correspond déjà à la destination.');
  if(text(job,'haulMode')==='ToCellNonStorage'){
   destination={type:'aside',...target};capacity=asideCapacity(w,target,pile,p.id);
  }else{
   // Core's CookFillHopper also issues HaulToCell/ToCellStorage. Hoppers
   // own their ground stack through the native hopper destination, rather
   // than appearing in Elsewhere's stockpile/shelf slot list.
   const hopper=w.structures.find(s=>s.kind==='hopper'&&same(target,s));
   const zone=storageCells(w).find(s=>same(target,s));
   if(hopper&&hopperAccepts(pile.item)){
    destination={type:'hopper',structureId:hopper.id};capacity=hopperCapacity(w,hopper.id,pile.item,p.id);
   }else if(zone&&storageCellAccepts(w,zone,pile)){
    destination={type:'stockpile',stockpileId:zone.id};capacity=storageCapacity(w,zone,pile,p.id);
   }
  }
  partial=held&&destination?.type==='stockpile'&&w.schemaVersion>=PARTIAL_STORAGE_HAUL_VERSION&&capacity>0&&capacity<pile.quantity&&divisibleStorageStack431(pile);
  if(held&&!partial&&(!destination||capacity<pile.quantity)){
   destination=replacementHaulDestination(ctx,p,pile);
   if(!destination)return reject('Aucun dépôt accessible ne peut recevoir la cargaison réelle.');
   capacity=pile.quantity;replacement=true;
  }
 }
 if(!destination)return reject('La case de stockage exacte n’accepte pas cette pile dans le modèle actuel.');
 if(!forced&&!workPriority(p,haulingWork(destination)))return reject('Priorité de transport interdite à cet acteur.');
 if(!held&&pile.forbidden)return reject('Pile source interdite.');
 const requested=num(job,'count');if(!held&&(!Number.isSafeInteger(requested)||requested!<=0))return reject('Quantité source absente.');
 const available=held?pile.quantity:pile.quantity-reservedSource(w,pile.id);
 if(duplicate){
  const added=Math.min(available,requested!,capacity-duplicate.quantity,carryStackLimit379(w,p,pile.item)-duplicate.quantity);
  if(!Number.isSafeInteger(added)||added<=0)return reject('Le complément opportuniste ne tient plus avec la pile portée.');
  const task={sourcePileId:pile.id,quantity:duplicate.quantity+added,phase:'pickup' as const,destination,carryPileId:duplicate.id,haulOpportunity379:{quantity:added}};
  const result=guarded(p,()=>{p.haul=task;delete p.interruptedCargo;if(forced)p.orders.active='haul';moving(p);},()=>
   validHaulOpportunity379(w,p,task,w.schemaVersion)?[]:['La pile complémentaire ou son dépôt ne peut pas être réservé.']);
  return result.ok?accept('Reprise de la seconde collecte avec sa pile déjà portée, sa réservation et son dépôt.'):result;
 }
 const quantity=held?available:Math.min(available,capacity,requested!);
 if(!Number.isSafeInteger(quantity)||quantity<=0||(!partial&&capacity<quantity))return reject('La réservation exacte excède la capacité disponible.');
 p.haul={sourcePileId:pile.id,quantity,phase:held?'deliver':'pickup',destination,carryPileId:held?pile.id:null,...partial?{partialStorage431:true}:{}};
 if(held)delete p.interruptedCargo;
 if(forced)p.orders.active='haul';moving(p);
 if(partial)return accept('La case Core reçoit sa part disponible avant la recherche d’un dépôt pour le reliquat.');
 if(replacement)return accept('Cargaison réelle conservée. Dépôt de remplacement choisi parmi les stockages accessibles ou les cases de dégagement.');
 return accept(requested!==quantity?`Quantité réelle ${quantity}; quota Core ${requested??'absent'} (la suite opportuniste est recalculée).`:undefined);
}

function research(j:JobContext):Outcome {
 const {ctx,p,job,driver,toil}=j,w=ctx.w,s=stationAt(ctx,text(job,'targetA'));
 if(!s||!['research-bench','hi-tech-research-bench'].includes(s.kind)||!w.research?.project)return reject('Table ou projet de recherche absent.');
 if(p.interruptedCargo||!workPriority(p,'research')||j.forced)return reject('Occupation, priorité ou recherche forcée incompatible.');
 const spot=cookingSpot(s),ticks=num(driver,'ticksLeftThisToil');
 if(!canStandAt(w,spot))return reject('Place de travail non accessible.');
 if(toil!==0&&toil!==1)return reject('Stade de recherche inconnu.');
 if(toil===1&&(ticks===undefined||ticks<1||ticks>4000))return reject('Horloge de recherche non identifiable.');
 const worked=toil===1?Math.floor((4000-ticks!)/10):0,facility=needsResearchAnalyzer(w.research.project)?nearbyResearchFacility(w,s):undefined;
 const result=guarded(p,()=>{p.research={stationId:s.id,spot,worked,...facility?{facilityId:facility.id}:{}};if(toil===1&&same(p,spot))working(p);else moving(p);},()=>validateResearch(w,w.schemaVersion));
 if(!result.ok)return result;
 return accept(toil===1&&!same(p,spot)?'Le poste Core diffère de la place de travail Elsewhere; reprise vers le poste réel.':undefined);
}

function recreation(j:JobContext):Outcome {
 const {ctx,p,job,driver,toil,def}=j,w=ctx.w,building=stationAt(ctx,text(job,'targetA')),target=parseCell(ctx,text(job,'targetB'));
 if(!building||!target||p.interruptedCargo)return reject('Jeu, place ou occupation originale indisponible.');
 const activity=def==='WatchTelevision'?'watch-television':def==='Play_Chess'?'chess':'horseshoes',seat=activity==='chess'||activity==='watch-television'?w.structures.find(s=>isDiningSeat(s.kind)&&seatAt(s,target)):undefined;
 if(activity==='chess'&&!seat)return reject('Le siège exact de jeu d’échecs n’existe pas.');
 const ticks=num(driver,'ticksLeftThisToil');
 if(toil!==0&&toil!==1||toil===1&&(ticks===undefined||ticks<=0||ticks>4000||!same(p,target)))return reject('Phase de jeu non représentable à la position actuelle.');
 const task={activity,buildingId:building.id,target,...seat?{seatId:seat.id}:{},phase:toil===1?'active':'travel',elapsed:toil===1?Math.floor((4000-ticks!)/10):0} as const;
 if(!recreationSiteValid(w,task))return reject('Le jeu ou la place Core contrevient à la géométrie Elsewhere.');
 return guarded(p,()=>{p.recreation.task=task;if(toil===1){working(p);p.state='recreating';}else moving(p);},()=>validateRecreation(w,w.schemaVersion));
}

function growing(j:JobContext):Outcome {
 const {ctx,p,job,driver,def,toil}=j,w=ctx.w,id=ownerId(ctx,text(job,'targetA'));
 const resource=w.resources.find(r=>r.id===id),target=resource??parseCell(ctx,text(job,'targetA'));
 if(!target||p.interruptedCargo||def!=='Sow'&&!resource)return reject('Plante/case exacte absente.');
 const zone=w.growingZones.find(z=>z.cells.includes(ctx.index(target)));
 const existing=w.jobs.find(t=>same(t,target)&&t.kind===(def==='Sow'?'sow':def==='CutPlant'?'cut':'harvest')&&t.status==='pending'&&t.reservedBy===null&&(!resource||t.plantTarget?.resourceId===resource.id));
 const kind=existing?.kind??(def==='Sow'?'sow':def==='CutPlant'?(resource?.kind==='tree'?'chop':'cut'):'harvest');
 if(!existing&&w.jobs.some(t=>same(t,target)))return reject('Une autre désignation existe déjà pour cette case.');
 const order:Job=existing?{...existing,status:'active',reservedBy:p.id}:{id:w.nextId,kind,x:target.x,z:target.z,orientation:0,footprint:'standard',status:'active',reservedBy:p.id,progress:0,escrow:{wood:0,food:0},
  ...zone?{growingZoneId:zone.id}:{},...resource?{plantTarget:{resourceId:resource.id}}:{}};
 if(!j.forced&&!workPriority(p,workType(order)))return reject('Priorité de culture interdite.');
 if(!growingJobValid(w,order))return reject('La plante ou la zone ne permet pas ce travail selon le moteur actuel.');
 const work=num(driver,'workDone');
 if(work!==undefined){if(work<0)return reject('Progression Core invalide.');setWorkUnits(order,Math.round(work*1000));}
 if(order.progress>=jobDuration(w,order))return reject('Progression source au-delà de la durée locale.');
 const here=Math.abs(p.x-target.x)+Math.abs(p.z-target.z)<=1;
 if(work!==undefined&&work>0&&!here)return reject('Travail déjà engagé, mais hors de portée locale.');
 if(existing)Object.assign(existing,order);else{w.nextId++;w.jobs.push(order);}p.jobId=order.id;if(j.forced)p.orders.active=order.id;
 const queue=items(job,'targetQueueA'),retained=def==='Harvest'&&!j.forced?reserveHarvestQueue429(w,p,existing??order,queue.flatMap(n=>{const id=ownerId(ctx,text(n));return id===undefined?[]:[id];})):[];
 if(toil===5&&here)working(p);else moving(p);
 return accept(queue.length?`Tournée automatique : ${retained.length}/${queue.length} cibles suivantes conservées avec le même propriétaire natif.`:undefined);
}

function sleeping(j:JobContext):Outcome {
 const {ctx,p,job,driver,toil}=j,w=ctx.w,bed=stationAt(ctx,text(job,'targetA'));
 if(p.interruptedCargo)return reject('Un objet est encore porté.');
 const medicalTag=text(j.node,'mindState/lastJobTag')==='RestingForMedicalReasons';
 const medical=medicalTag&&bed&&p.state!=='downed'?patientWork(p,w.schemaVersion):undefined;
 const asleep=text(driver,'asleep')==='True';
 const target=bed?(()=>{const slot=pawnBedSlot(p,bed);if(slot!==undefined)return bedSlotCell(bed,slot);
  if(!bed.medical||!(medical||p.state==='downed'||asleep&&toil===2&&occupiedMedicalBed401(w.schemaVersion,p,bed)))return;
  // A medical bed has no owner: the place lain in, else the first free one.
  const places=([0,1] as const).slice(0,bedSlotsCount(bed)).map(n=>bedSlotCell(bed,n)!);
  return places.find(c=>same(c,p))??places.find(c=>!w.pawns.some(o=>o.id!==p.id&&o.need?.kind==='sleep'&&same(o.need.target,c)))??places[0];})():parseCell(ctx,text(job,'targetA'));
 if(!target)return reject('Attribution du lit ou case de repos exacte absente.');
 if(w.pawns.some(o=>o.id!==p.id&&o.need?.kind==='sleep'&&same(o.need.target,target)))return reject('Place de sommeil déjà réservée.');
 const downed=p.state==='downed',layToil=bed?2:downed&&text(driver,'canMoveOrCrawl')!=='True'?0:1;
 const lying=toil===layToil;
 if(!lying&&toil!==layToil-1)return reject('Stade de sommeil inconnu.');
 if(medicalTag&&!medical&&!downed&&!lying)return reject('Déplacement vers un soin dont la condition est absente du modèle.');
 const awakeLayDown=lying&&!asleep&&!medical&&!downed;
 if(awakeLayDown&&(w.schemaVersion<LAY_DOWN_WAKE_SCHEMA_541||bed?.medical||text(job,'forceSleep')==='True'))return reject('Acteur étendu et éveillé sans mandat de repos représentable.');
 if(lying&&!same(p,target))return reject('Dormeur hors de sa vraie place dans le modèle Elsewhere.');
 if(!bed&&!canStandAt(w,target))return reject('Case de sommeil libre inaccessible.');
 if(downed&&!lying)return reject('Patient au sol incapable de poursuivre le déplacement.');
 return guarded(p,()=>{p.need={kind:'sleep',phase:lying?'sleep':'travel',bedId:bed?.id??null,target,...medical?{medical}:{}};
  if(lying){working(p);p.state=downed?'downed':medical||awakeLayDown?'resting':'sleeping';if(asleep&&(downed||medical))p.medicalSleep=true;}else moving(p);},()=>validateCare(w));
}

function cleaning(j:JobContext):Outcome {
 const {ctx,p,job,driver,forced}=j,w=ctx.w;
 if(p.interruptedCargo||!forced&&!workPriority(p,'clean'))return reject('Nettoyage interdit ou objet porté.');
 const ids=[text(job,'targetA'),...items(job,'targetQueueA').map(n=>text(n))].map(ref=>ownerId(ctx,ref));
 if(!ids.length||ids.some(id=>id===undefined||!w.filth?.items.some(f=>f.id===id)))return reject('Une salissure exacte est absente du modèle.');
 const progress=num(driver,'cleaningWorkDone')??0;
 if(progress<0)return reject('Progression de nettoyage invalide.');
 return guarded(p,()=>{p.cleaning={targets:[...new Set(ids as number[])],forced,phase:progress>0?'clean':'approach',progress};if(progress>0)working(p);else moving(p);},()=>validateFilth(w,w.schemaVersion));
}

function idleWait(j:JobContext):Outcome {
 const {ctx,p,job,node,toil}=j;
 const startedAtCore=num(job,'startTick'),expiryIntervalCore=num(job,'expiryInterval'),alternation=text(node,'mindState/nextMoveOrderIsWait');
 if(toil!==0||startedAtCore===undefined||!Number.isSafeInteger(startedAtCore)||startedAtCore<0||startedAtCore>effectiveCore297(ctx.w)||expiryIntervalCore===undefined||!Number.isSafeInteger(expiryIntervalCore)||expiryIntervalCore<125||expiryIntervalCore>200||!p.mental?.wander||!['True','False'].includes(alternation??'')||p.interruptedCargo)return reject('Intervalle, alternance ou propriétaire du repos de promenade absent.');
 p.mental.wander.nextMoveOrderIsWait=alternation==='True';p.idleWander300={kind:'wait',at:{x:p.x,z:p.z},startedAtCore,expiryIntervalCore};p.path=[];p.moveCooldown=0;p.state='idle';return accept('Pause de promenade: début, intervalle et alternance repris dans les ticks Core.');
}

function deepWork(j:JobContext):Outcome {
 const {ctx,p,job,toil,def}=j,s=stationAt(ctx,text(job,'targetA'));
 if(!s||(def==='OperateDeepDrill'?s.kind!=='deep-drill':s.kind!=='ground-scanner'&&s.kind!=='long-range-scanner')||toil!==0&&toil!==1)return reject('Installation ou stade de travail de prospection absent.');
 const reason=deepWorkReason(ctx.w,p,s);if(reason)return reject(reason);
 const spot=deepWorkSpot(s);p.deepWork={structureId:s.id,spot,kind:s.kind==='deep-drill'?'drill':'scan'};
 if(toil===1&&same(p,spot))working(p);else moving(p);return accept(toil===1&&!same(p,spot)?'Place de travail recalculée par la géométrie locale.':undefined);
}

function production(j:JobContext):Outcome {
 const {ctx,p,job,toil}=j,w=ctx.w,s=stationAt(ctx,text(job,'targetA')),billId=ctx.thingIds.get(text(job,'bill')??''),bill=s?.bills?.find(b=>b.id===billId);
 if(!s||!bill)return reject('Établi/facture exacts absents.');
 const recipe=bill.recipe;
 if(bill.suspended)return reject('Facture source suspendue ou suspendue explicitement lors de la conversion de ses restrictions.','model');
 if(!existingProductionAllowed(w,recipe))return reject('Recette existante encore verrouillée par ses prérequis locaux ; aucune recherche ni dérogation ajoutée.','model');
 if(!productionWorkerQualified(p,recipe))return reject('Compétence effective de l’acteur inférieure au prérequis de la recette.','model');
 if(!j.forced&&!workPriority(p,billWork(bill,s)))return reject('Priorité du travail de cette facture désactivée pour son acteur.','model');
 if(toil!==4&&toil!==7&&toil!==12&&toil!==14)return reject('Stade de facture autre que collecte ou travail.');
 const targetB=pileAt(ctx,text(job,'targetB')),resumingWork=toil===14,returningToStation=toil===12;
 const workpiece=targetB&&(targetB.unfinished??targetB.artWork??targetB.smithingWork??targetB.gunWork??targetB.flakWork??targetB.prostheticWork273??targetB.componentWork);
 const boundPiece=workpiece&&workpiece.recipe===recipe&&workpiece.authorId===p.id&&(workpiece.billId===undefined||workpiece.billId===bill.id);
 const placed=items(job,'placedThings').map(n=>({ref:text(n,'thing'),quantity:num(n,'count'),placed:true}));
 const gatheredRefs=[text(job,'targetB'),...items(job,'targetQueueB').map(n=>text(n))];
 const gatheredQuantities=[num(job,'count'),...items(job,'countQueue').map(n=>Number(text(n)))];
 if(gatheredRefs.length!==gatheredQuantities.length)return reject('Compte d’ingrédients non identifiable.');
 // The opportunistic pickup toil advances targetB/count before starting the
 // next approach, while carryTracker still owns the preceding ingredient.
 const carried=toil===4&&p.interruptedCargo&&targetB?.owner.type==='ground'
  ?w.piles.find(pile=>pile.owner.type==='pawn'&&pile.owner.pawnId===p.id&&pile.item===targetB.item):undefined;
 const previousPickup=carried&&![...gatheredRefs,...placed.map(i=>i.ref)].some(ref=>ownerId(ctx,ref)===carried.id)?carried:undefined;
 // After collecting, targetB still names the last deposited ingredient.
 // Only placedThings owns the inputs on the final approach to the bench.
 const entries:{ref?:string;pile?:MaterialPile;quantity?:number;placed:boolean}[]=boundPiece
  ?[{ref:text(job,'targetB'),quantity:1,placed:resumingWork||returningToStation}]
  :[...placed,...previousPickup?[{pile:previousPickup,quantity:previousPickup.quantity,placed:false}]:[],...resumingWork||returningToStation?[]:gatheredRefs.map((ref,i)=>({ref,quantity:gatheredQuantities[i],placed:false}))];
 if(!entries.length)return reject('Ni ouvrage existant ni ingrédients placés identifiables.');
 const spot=cookingSpot(s);if(!canStandAt(w,spot))return reject('Place de travail inaccessible.');
 const ingredients:CookingIngredient[]=[],incoming=new Map<number,{item:string;quantity:number}>();
 let actionCell:Cell|undefined;
 for(const entry of entries){
  const pile=entry.pile??pileAt(ctx,entry.ref);if(!pile)return reject('Ingrédient exact absent.');
  const held=pile.owner.type==='pawn'&&pile.owner.pawnId===p.id;
  const quantity=held&&!entry.placed?pile.quantity:entry.quantity;
  if(quantity===undefined||!Number.isSafeInteger(quantity)||quantity<=0)return reject('Quantité exacte absente.');
  if(!held&&(pile.owner.type!=='ground'||pile.forbidden||pile.quantity-reservedSource(w,pile.id)<quantity))return reject('Quantité ou possession de l’ingrédient non conforme.');
  if(!boundPiece&&!PRODUCTION_RECIPES[recipe].inputs.includes(pile.item as ProductionIngredient))return reject('Ingrédient Core non accepté par cette recette Elsewhere.');
  const legalPlace=(c:Cell)=>ctx.inside(c)&&(pile.item==='unfinished-component'?componentWorkpiecePlaceFree(w,c,spot,recipe,s):ingredientWithinReach(c,spot,s,recipe)&&ingredientPlaceFree(w,c,spot,recipe,s));
  if(entry.placed&&pile.owner.type==='ground'&&legalPlace(pile.owner)){
   ingredients.push({pileId:pile.id,item:pile.item as ProductionIngredient,quantity,stage:'placed',cell:{x:pile.owner.x,z:pile.owner.z}});continue;
  }
  if(entry.placed&&pile.owner.type!=='ground')return reject('Le dépôt Core ne correspond pas à une pile au sol.');
  const sourceDestination=held?parseCell(ctx,text(job,'targetC')):undefined;
  const candidates=[...recipe==='grand-sculpture'?[-1,1].flatMap(x=>[-1,1].map(z=>({x:spot.x+x,z:spot.z+z}))):[],...sourceDestination?[sourceDestination]:[],{x:s.x,z:s.z},spot,...footprintCells(s),{x:spot.x+1,z:spot.z},{x:spot.x-1,z:spot.z},{x:spot.x,z:spot.z+1},{x:spot.x,z:spot.z-1}];
  const cell=candidates.find(c=>{if(!legalPlace(c))return false;const old=incoming.get(ctx.index(c));return (!old||old.item===pile.item)&&groundCapacity(w,c,pile,p.id)>=quantity+(old?.quantity??0);});
  if(!cell)return reject('Réservation réelle impossible dans la géométrie de dépôt de l’établi.');
  const old=incoming.get(ctx.index(cell));incoming.set(ctx.index(cell),{item:pile.item,quantity:(old?.quantity??0)+quantity});
  ingredients.push({pileId:pile.id,item:pile.item as ProductionIngredient,quantity,stage:held?'held':'source',cell:{x:cell.x,z:cell.z}});
  if(!actionCell)actionCell=held?cell:pile.owner.type==='ground'?{x:pile.owner.x,z:pile.owner.z}:undefined;
 }
 if(new Set(ingredients.map(i=>i.pileId)).size!==ingredients.length||p.interruptedCargo&&!ingredients.some(i=>i.stage==='held'))return reject('Une autre possession ou réservation empêche la reprise.');
 let phase:'gather'|'work'='gather',progress=0,workTicks:number|undefined;
 if(resumingWork){
  const remaining=num(j.driver,'workLeft')??0;
  const helmetStuff=recipe==='make-flak-helmet'&&w.schemaVersion>=FLAK_HELMET_CRAFTING_SCHEMA_508?flakHelmetMaterial508(targetB?.flakWork?.parts??ingredients):undefined;
  const total=helmetStuff?flakHelmetWork508(helmetStuff):recipe==='smelt-or-destroy'?smeltOrDestroyTotal433(ingredients[0]?.item??''):productionWorkTotal(recipe);
  const done=boundPiece?workpiece.progress:Math.round(total-remaining*1000);
  if(done<0||!boundPiece&&done>total)return reject('Progression source au-delà du total local.');
  if(same(p,spot)&&ingredients.every(i=>i.stage==='placed'))phase='work';
  progress=phase==='work'||!boundPiece?done:0;
  const work=num(j.driver,'ticksSpentDoingRecipeWork');
  if((phase==='work'||progress>0)&&(billWork(bill)==='cook'||isMedicineRecipe(recipe)||recipe==='smash-mechanoid'||recipe==='shred-mechanoid'||isDrugRecipe395(recipe)))workTicks=work!==undefined&&work>=10?Math.floor(work/10):undefined;
 }
 const task:CookingTask={...recipe==='simple-meal'?{}:{recipe},stationId:s.id,billId:bill.id,spot,actionCell:actionCell??spot,phase,ingredients,progress,productId:null,storageId:null,...workTicks!==undefined?{workTicks}:{}};
 if(w.schemaVersion>=449&&previousPickup&&targetB){
  const pair=billCargoPickup449(w,p,task,ingredients.find(i=>i.stage==='held'),targetB.id);
  if(pair){task.pickupWithCargo449=targetB.id;task.actionCell={x:pair.cell.x,z:pair.cell.z};}
 }
 const result=guarded(p,()=>{p.cooking=task;if(ingredients.some(i=>i.stage==='held'))delete p.interruptedCargo;if(j.forced)p.orders.active='cook';if(phase==='work')working(p);else moving(p);},()=>validateCooking(w,w.schemaVersion,new Set()));
 return result.ok?accept(task.pickupWithCargo449!==undefined?'La collecte reprend vers la source réservée avec la pile déjà portée.':previousPickup?'Ingrédient déjà porté et prochain prélèvement repris. Le moteur livre la pile portée avant de repartir vers la source.':phase==='work'?'Progression et ingrédients déjà déposés conservés.':resumingWork?'Progression conservée pendant le trajet vers la place locale ou le déplacement physique des ingrédients.':'Quantités et propriétaires conservés; cases de dépôt compatibles réservées par le moteur, trajet recalculé.'):result;
}

/** Public hook, called after owners/absolute clock/final geometry. */
export function importActiveJobs(ctx:ImportContext):void {
 importMedicalRequests458(ctx);
 const medical:{source:RwsThing;job:XmlNode}[]=[];
 const tending:{source:RwsThing;job:XmlNode}[]=[];
 for(const source of ctx.map.things){
  if(source.cls!=='Pawn'||source.def!=='Human')continue;
  const job=at(source.node,'jobs/curJob'),def=text(job,'def');if(!job||!def)continue;
  if(def==='DoBill'&&isVeterinaryDoBill466(ctx,job))continue;
  // The patient's actual LayDown owns its bed slot before another pawn's
  // tending task can reserve that service. Source Thing order is immaterial.
  if(def==='DoBill'&&isImportedMedicalDoBill458(ctx,job))medical.push({source,job});else if(def==='TendPatient')tending.push({source,job});else importActiveJob(ctx,source,job,def);
 }
 for(const {source,job} of medical)importActiveJob(ctx,source,job,'DoBill');
 for(const {source,job} of tending)importActiveJob(ctx,source,job,'TendPatient');
}

function importActiveJob(ctx:ImportContext,t:RwsThing,job:XmlNode,def:string):void {
 const {w,notes}=ctx;
  const p=w.pawns.find(p=>p.id===ctx.thingIds.get(t.id));
  if(t.faction!==undefined&&ctx.save.playerFaction!==undefined?t.faction!==ctx.save.playerFaction:!p||!isColonist(p))return;
  notes.countBefore('active-jobs');
  if(!p||!isColonist(p)){notes.def('active-jobs',def,'dropped',undefined,'Acteur d’origine non repris.');return;}
  let result:Outcome;
  const driver=at(t.node,'jobs/curDriver'),j={ctx,p,node:t.node,job,driver,def,toil:num(driver,'curToilIndex'),forced:text(job,'playerForced')==='True'};
  if(p.state==='downed'&&def!=='LayDown'||p.state==='dead'||p.mental?.crisis||p.draft||p.jobId!==null||p.haul||p.cooking||p.need||p.research||p.recreation.task||p.cleaning||p.orders.active!==null||medicalWorkRefusal(p)&&def!=='LayDown'&&!(def==='WatchTelevision'&&w.schemaVersion>=446))result=reject('Acteur déjà occupé, mobilisé ou incapable dans le modèle chargé.');
  else switch(def){
   case 'Open':case 'EjectFuel':case 'FillIn':result=bindImportedService439(ctx,p,job,driver,def,t.node);break;
   case 'PaintBuilding':case 'PaintFloor':case 'RemovePaintBuilding':case 'RemovePaintFloor':result=bindImportedPaint438(ctx,p,job,driver,def);break;
   case 'Rescue': result=bindImportedRescue418(ctx,p,t.node,job,j.toil,j.forced);break;
   case 'HaulToCell': result=haul(j);break;
   case 'HaulToContainer': result=bindImportedContainerHaul452(j);break;
   case 'Mine':case 'ConstructFinishFrame':case 'Repair':result=bindImportedConstruction452(j);break;
   case 'TendPatient':case 'Hunt':result=bindImportedCareHunt452(j);break;
   case 'TakeInventory':result=trainingReserve(j);break;
   case 'Train':result=reject('Les étapes de contact, les distributions de nourriture et leur durée ne peuvent pas encore être raccordées.');break;
   case 'SocialRelax':case 'Play_Billiards':case 'Play_Poker':result=bindImportedRecreation452(j);break;
   case 'Refuel':{
    // Keep original job and swap only the field names to our haul helper.
    const a=at(job,'targetA'),b=at(job,'targetB');
    if(!a||!b){result=reject('Cibles exactes de réapprovisionnement absentes.');break;}
    const normalized={...job,children:job.children.map(n=>n===a?{...n,text:b.text}:n===b?{...n,text:a.text}:n)};
    result=haul({...j,job:normalized});break;
   }
   case 'Research':result=research(j);break;
   case 'WatchTelevision':result=bindImportedTelevision446(ctx,p,t.node,job,driver);break;
   case 'Play_Horseshoes':case 'Play_Chess':result=recreation(j);break;
   case 'Harvest':case 'Sow':case 'CutPlant':result=growing(j);break;
   case 'LayDown':result=sleeping(j);break;
   case 'Clean':result=cleaning(j);break;
   case 'Wait_Wander':result=idleWait(j);break;
   case 'OperateDeepDrill':case 'OperateScanner':case 'UseGroundPenetratingScanner':result=deepWork(j);break;
   case 'DoBill':result=isImportedMedicalDoBill458(ctx,job)?bindImportedMedicalWork458(j):production(j);break;
   default: result=reject('Type ou stade du JobDriver Core non traduit.');
  }
  if(result.ok){const movement=resumeImportedJobMovement446(ctx,p,t.node);if(movement)result.detail=(result.detail?result.detail+' ':'')+movement;notes.countAfter('active-jobs');notes.def('active-jobs',def,'adapted',def,result.detail??'Tâche reprise sur ses cibles réelles; chemin Core recalculé.');}
  else {notes.def('active-jobs',def,'dropped',undefined,result.reason,1,result.origin);notes.lost('active-jobs',`${p.name} — ${def}: ${result.reason}`);}
  const queued=items(t.node,'jobs/jobQueue/jobs');if(queued.length)notes.lost('active-jobs',`${p.name} — ${queued.length} jobs en file Core, non transformés en ordres forcés.`);
}
import {FLAK_HELMET_CRAFTING_SCHEMA_508,flakHelmetMaterial508,flakHelmetWork508} from '../../sim/flak-helmet-crafting-508.ts';
