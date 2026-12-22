import {isColonist} from './affiliation.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {hitSkyfallerRoof256} from './roofing.ts';
import {podImpactCells658} from './transport-landing-421.ts';
import {applyPodGroupCommand658,connectedLaunchers658,isPodGroupCommand658,placeAutoPod658,planPodGroupRelease658,podGroupOf658,podRoomGrams658,podShareIds658,podShares658,releasePodHaulers658} from './transport-group-658.ts';
import {trackedAnimalBodySize256} from './animal-growth-runtime-256.ts';
import {ANIMAL_SPECIES} from './animal-species.ts';
import {captureStandability} from './furniture-travel.ts';
import {FUEL_UNIT_TICKS,fuelStationReserved} from './fuel.ts';
import {footprintCells} from './definitions.ts';
import {groupCaravanUnitMass256} from './group-caravan-mass-256.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {materialCanFit,refreshStock,reservedSource} from './materials.ts';
import {appendPileEntries,filterPileEntries,pileById} from './pile-identity-directory.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {isRoofed} from './roof-rules.ts';
import {groupDestinationValid} from './group-capture.ts';
import {planetTile} from './planet-geography-256.ts';
import {registeredCampaign,registeredMap,registeredMapId,flushRegisteredMap,pawnWorldGroup} from './world-map-context.ts';
import type {CampaignState} from './world-map-state.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import {launcherAtPod409,podLauncherPort409,POD_FUEL_CAPACITY_409,POD_MASS_GRAMS_409} from './transport-pod-content-409.ts';
import {emptyPodContents409,podDistance409,podFuelCost409,podPayloadCount409,podTravelMacroTicks409} from './transport-flight-409.ts';
import type {PodArrival409,PodContents409,PodFlight409,TransportCommand409} from './transport-flight-409.ts';
import type {Cell,CommandResult,MaterialPile,Pawn,Structure,World} from './types.ts';
import {validPodArrival409} from './transport-save-409.ts';
import {planPackedDrop654,podPackedGrams654} from './transport-packed-654.ts';
import {joinPodContents654} from './transport-flight-409.ts';
import {completePodWorldArrival409,podFallback658,podNews658,validPodWorldArrival409} from './transport-arrival-409.ts';
import {rememberLocalActorBedDeparture256,prepareLocalActorBedReturn256} from './actor-bed-local-256.ts';
import {commitActorBedEntry256} from './actor-map-bed-256.ts';
import {rememberMapAreaDeparture,applyMapAreaEntryAlias,mapAreaEntryAlias} from './pawn-map-areas.ts';
import {releaseIdleWander300} from './idle-wander-300.ts';
import {advancePodPassengers410,resumePodClinicalClock410} from './transport-passengers-410.ts';
import {removePodLoadOrder410} from './transport-load-state-410.ts';
import {MAX_WILDLIFE,type WildAnimal} from './wildlife-state.ts';
import {releaseStructureMelee} from './melee-state.ts';

const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
const ok:CommandResult={ok:true};
const touch=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)<=1&&Math.abs(a.z-b.z)<=1;
const inBounds=(w:World,c:Cell)=>Number.isInteger(c.x)&&Number.isInteger(c.z)&&c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const bodyGrams=(animal:WildAnimal)=>Math.round(70_000*(animal.growthTracker?
  trackedAnimalBodySize256(animal.species,animal.growthTracker):ANIMAL_SPECIES[animal.species].bodySize));
export const itemGrams409=(item:MaterialPile['item'],version:number)=>commercialItemMassGrams(item,version)??groupCaravanUnitMass256(item,true,version);

export function podMass409(contents:PodContents409,version:number):number|undefined {
  let grams=contents.people.length*70_000;
  for(const animal of contents.animals)grams+=bodyGrams(animal);
  for(const pile of contents.piles){
    const unit=itemGrams409(pile.item,version);
    if(unit===undefined)return;
    grams+=unit*pile.quantity;
  }
  const packed=podPackedGrams654(contents.packed654,version);
  return packed===undefined?undefined:grams+packed;
}

export function freeHandler409(pawn:Pawn):boolean {
  return isColonist(pawn)&&!pawn.prisoner&&!pawn.visitor&&!pawn.draft&&!pawn.moveCooldown
    &&(pawn.state==='idle'||pawn.state==='moving')&&!pawn.path.length&&pawn.jobId===null&&!pawn.haul&&!pawn.need
    &&!pawn.cooking&&!pawn.research&&!pawn.deepWork&&!pawn.equipmentTask&&!pawn.animalHandling&&!pawn.animalRescue&&!pawn.rescue
    &&!pawn.surgery&&!pawn.cleaning&&!pawn.recreation.task&&!pawn.interruptedCargo&&!pawn.mental?.crisis
    &&pawn.orders.active===null&&pawn.orders.queue.length===0;
}

export function podAlreadyOwned409(world:World,id:number):MaterialPile[] {
  return world.piles.filter(p=>(p.owner.type==='apparel'||p.owner.type==='equipment'||p.owner.type==='inventory')&&p.owner.pawnId===id);
}

/** Issue only at the door's real touch site. A load is a single owner
 * transfer and a partial stack allocates exactly one new Thing identity. */
function load409(world:World,command:Extract<TransportCommand409,{type:'pod-load409'}>,fromQueue=false):CommandResult {
  const pod=world.structures.find(s=>s.id===command.podId&&s.kind==='transport-pod');
  const actor=world.pawns.find(p=>p.id===command.pawnId);
  const carriedOrder=world.schemaVersion>=421&&fromQueue&&command.target?.kind==='animal'&&actor?.animalRescue?.transportPod421===true
    &&actor.animalRescue.phase==='carry'&&actor.animalRescue.animalId===command.target.id&&actor.animalRescue.spotId===command.podId;
  // Schema 643: a downed person carried from the arms of a drafted colonist.
  const carriedPerson=world.schemaVersion>=643&&fromQueue&&command.target?.kind==='human'&&!!actor&&command.target.id!==actor.id
    &&actor.rescue?.phase==='carry'&&actor.rescue.patientId===command.target.id&&(!!actor.rescue.hold633&&actor.rescue.pod643===command.podId||actor.rescue.load658===command.podId);
  if(!pod||!targetBuildingPlayerUse263(world,pod)||!launcherAtPod409(world,pod)||!actor||!carriedOrder&&!carriedPerson&&!freeHandler409(actor)||!touch(actor,pod))
    return fail('Un colon disponible doit être au contact de la capsule reliée.');
  if(!fromQueue&&world.podLoadOrders410?.some(o=>o.podId===pod.id))return fail('Terminez ou annulez le chargement déjà demandé.');
  // A person carried in is one of several haulers at work (schema 658).
  if(!carriedOrder&&actor.rescue?.load658===undefined&&world.podLoadOrders410&&world.pawns.some(p=>p.haul?.destination.type==='transport-pod410'&&p.haul.destination.structureId===pod.id))
    return fail('Un chargement est en cours dans cette capsule.');
  const payload=pod.podContents409??emptyPodContents409();
  const {kind,id}=command.target??{};
  let carried=emptyPodContents409(),source:MaterialPile|undefined,whole=true;
  const boarded=carriedPerson?world.pawns.find(p=>p.id===id):actor;
  if(carriedPerson){
    const reason=boarded&&carriedPersonPodRefusal643(world,boarded);if(!boarded||reason)return fail(reason??'Personne portée introuvable.');
    carried={people:[boarded],animals:[],piles:podAlreadyOwned409(world,boarded.id)};
  }else if(kind==='human'&&id===actor.id){
    if(actor.burning||actor.cryptosleepHeldAt271!==undefined||actor.shipCryptosleepHeldAt277!==undefined)
      return fail('Ce colon ne peut pas embarquer dans son état actuel.');
    if(pawnWorldGroup(world,actor.id)||world.pawns.some(p=>p.tend?.patientId===actor.id||p.rescue?.patientId===actor.id||p.surgery?.patientId===actor.id))
      return fail('Ce colon est attendu par un service ou par un groupe.');
    carried={people:[actor],animals:[],piles:podAlreadyOwned409(world,actor.id)};
  }else if(kind==='animal'){
    const animal=world.wildlife?.animals.find(a=>a.id===id);
    if(!animal?.domestic||animal.traderCarrier390||animal.state==='dead'||(!carriedOrder&&(animal.state==='downed'||animal.state==='sleeping'))
      ||animal.flight||animal.exitFlight||animal.burning||animal.motion&&!carriedOrder||animal.haul||animal.mating||animal.eggLay
      ||!touch(animal,actor)||!touch(animal,pod)||world.wildlife?.animals.some(a=>a.mating?.femaleId===id))
      return fail('L’animal apprivoisé doit être disponible au contact.');
    carried={people:[],animals:[animal],piles:podAlreadyOwned409(world,id)};
  }else if(kind==='item'){
    source=pileById(world,id);
    if(!source||source.owner.type!=='ground'||source.forbidden||source.apparel?.forbidden||!touch(actor,source.owner)
      ||!touch(pod,source.owner)||source.kind==='corpse'||source.kind==='unfinished'||source.kind==='plant'
      ||source.kind==='mech-corpse'||reservedSource(world,source.id)>0)return fail('La pile libre doit être au contact du colon et de la capsule.');
    const quantity=command.quantity??source.quantity;
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>source.quantity)return fail('Quantité à charger invalide.');
    whole=quantity===source.quantity;
    if(!whole&&!Number.isSafeInteger(world.nextId+1))return fail('Identifiants épuisés.');
    carried.piles=[whole?source:{...structuredClone(source),id:world.nextId,quantity}];
  }else return fail('Cible de chargement invalide.');

  if(kind!=='item'&&world.packed.some(p=>p.owner.type==='inventory'&&p.owner.pawnId===id))
    return fail('Déposez le mobilier emballé avant d’embarquer son porteur.');
  const room=podRoomGrams658(world,pod),added=podMass409(carried,world.schemaVersion);
  if(room===undefined||added===undefined||added>room)return fail('La charge de la capsule dépasse 150 kg, ou sa masse reste inconnue.');
  if(carried.people.length){
    const person=boarded!;
    if(world.schemaVersion>=410){
      if(person.bedId!==null)rememberLocalActorBedDeparture256(world,person);
      rememberMapAreaDeparture(world,person);
      releaseIdleWander300(person);
      person.planCooldown=0;
    }
    // Schema 643: a downed person stays downed in the pod (CompTransporter keeps the pawn as is).
    if(!carriedPerson||person.state!=='downed')person.state='idle';
    person.path=[];delete person.motion;delete person.crawl649;person.moveCooldown=0;
    if(carriedPerson){delete actor.rescue;actor.orders.active=null;actor.path=[];actor.state='idle';actor.planCooldown=0;}
    world.pawns=world.pawns.filter(p=>p!==person);
  }
  const animal=carried.animals[0];
  if(animal){
    if(!carriedOrder||animal.state!=='downed')animal.state='idle';
    if(carriedOrder&&animal.domestic?.bedId!==undefined)rememberLocalActorBedDeparture256(world,animal);
    animal.path=[];delete animal.motion;delete animal.meal;delete animal.animalRest;delete animal.wander;
    world.wildlife!.animals=world.wildlife!.animals.filter(a=>a!==animal);
  }
  if(!whole&&source){markPileContentWrite379(source).quantity-=carried.piles[0]!.quantity;world.nextId++;}
  else if(carried.piles.length){
    const remove=new Set(carried.piles);
    world.piles=filterPileEntries(world.piles,p=>!remove.has(p));
  }
  pod.podContents409=joinPodContents654([payload,carried]);
  refreshStock(world);
  return ok;
}

export function canFitPodAnimal421(world:World,pod:Structure,animal:WildAnimal):boolean {
  const room=podRoomGrams658(world,pod),added=podMass409({people:[],animals:[animal],piles:podAlreadyOwned409(world,animal.id)},world.schemaVersion);
  return room!==undefined&&added!==undefined&&added<=room
    &&!world.packed.some(p=>p.owner.type==='inventory'&&p.owner.pawnId===animal.id);
}

export function boardCarriedAnimal421(world:World,pawn:Pawn,pod:Structure,animal:WildAnimal):CommandResult {
  return load409(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'animal',id:animal.id}},true);
}

/** Schema 643: what keeps a held person out of a pod (Core HaulToTransporter
 * of a carried pawn): fire, a casket, a group, or another service on them. */
export function carriedPersonPodRefusal643(world:World,person:Pawn):string|undefined {
  if(person.burning||person.cryptosleepHeldAt271!==undefined||person.shipCryptosleepHeldAt277!==undefined)return 'Cette personne ne peut pas embarquer dans son état actuel.';
  if(person.state==='dead'||person.health?.death)return 'Cette personne est morte.';
  if(pawnWorldGroup(world,person.id)||world.pawns.some(p=>p.tend?.patientId===person.id||p.surgery?.patientId===person.id))return 'Cette personne est attendue par un service ou par un groupe.';
  if(world.packed.some(p=>p.owner.type==='inventory'&&p.owner.pawnId===person.id))return 'Déposez le mobilier emballé avant d’embarquer son porteur.';
}
export function canFitPodPerson643(world:World,pod:Structure,person:Pawn):boolean {
  const room=podRoomGrams658(world,pod),added=podMass409({people:[person],animals:[],piles:podAlreadyOwned409(world,person.id)},world.schemaVersion);
  return room!==undefined&&added!==undefined&&added<=room;
}
export function boardCarriedPerson643(world:World,carrier:Pawn,pod:Structure,person:Pawn):CommandResult {
  return load409(world,{type:'pod-load409',podId:pod.id,pawnId:carrier.id,target:{kind:'human',id:person.id}},true);
}
export function boardTransportPerson410(world:World,pawn:Pawn,pod:Structure):CommandResult {
  return load409(world,{type:'pod-load409',podId:pod.id,pawnId:pawn.id,target:{kind:'human',id:pawn.id}},true);
}

function landingMap409(root:CampaignState,tile:number):World|undefined {
  if(!root.worldMaps)return 'pawns' in root&&root.planet?.homeTile===tile?root:undefined;
  const site=root.worldMaps.sites.find(m=>m.tile===tile);
  return site?registeredMap(root,site.id):undefined;
}

function visibleLandingCell409(world:World,cell:Cell):boolean {
  if(!inBounds(world,cell))return false;
  const index=cell.x+cell.z*world.width;
  return !world.tiles[index]!.fogged&&!isRoofed(world,index);
}

/** Plan every position before moving any owner. A blocked bed, animal cap
 * or packed floor leaves the entire landing manifest in the same holder. */
export const prepareDrop409=(world:World,contents:PodContents409,anchor:Cell,fromOtherMap:boolean):{commit():void}|undefined=>prepareDrops658(world,[{contents,anchor}],fromOtherMap);
/** Schema 658: several pods at once, each around its own cell. */
export function prepareDrops658(world:World,drops:readonly {contents:PodContents409;anchor:Cell}[],fromOtherMap:boolean):{commit():void}|undefined {
  const contents=joinPodContents654(drops.map(d=>d.contents));
  if(contents.animals.length&&(!world.wildlife||world.wildlife.animals.length+contents.animals.length>MAX_WILDLIFE))return;
  if(world.pawns.length+contents.people.length>256)return;
  const canStand=captureStandability(world),occupied=new Set<string>(),wholePiles=[...world.piles];
  const cellKey=(c:Cell)=>`${c.x},${c.z}`;
  for(const pawn of world.pawns)if(pawn.state!=='dead')occupied.add(cellKey(pawn));
  for(const animal of world.wildlife?.animals??[])if(animal.state!=='dead')occupied.add(cellKey(animal));
  const positions=new Map<number,Cell>(),packedPlans:{commit():void}[]=[];
  const ground=new Set(wholePiles.flatMap(p=>p.owner.type==='ground'?[cellKey(p.owner)]:[]));
  for(const {contents:load,anchor} of drops){
  const cells:Cell[]=[];
  for(let distance=0;distance<=12;distance++)for(let dz=-distance;dz<=distance;dz++){
    const dx=distance-Math.abs(dz);
    for(const side of dx===0?[0]:[-dx,dx]){
      const cell={x:anchor.x+side,z:anchor.z+dz};
      if(inBounds(world,cell)&&canStand(cell)&&!world.tiles[cell.x+cell.z*world.width]!.fogged)cells.push(cell);
    }
  }
  for(const actor of [...load.people,...load.animals]){
    const target=cells.find(c=>!occupied.has(cellKey(c)));
    if(!target)return;
    occupied.add(cellKey(target));positions.set(actor.id,target);
  }
  for(const pile of load.piles){
    if(pile.owner.type!=='ground')continue;
    const target=cells.find(c=>!ground.has(cellKey(c)));
    if(!target||!materialCanFit({...world,piles:wholePiles},pile.kind,pile.quantity,{type:'ground',...target},pile.item,pile))return;
    positions.set(pile.id,target);ground.add(cellKey(target));wholePiles.push({...pile,owner:{type:'ground',...target}});
  }
  const packed=planPackedDrop654(world,load.packed654,cells,ground);if(!packed)return;
  packedPlans.push(packed);
  }
  return {commit(){
    for(const p of contents.people){
      Object.assign(p,positions.get(p.id));
      if(world.schemaVersion>=410){
        const bed=p.mapBed?prepareLocalActorBedReturn256(world,p):undefined;
        if(bed)commitActorBedEntry256(p,bed);
        applyMapAreaEntryAlias(p,mapAreaEntryAlias(world,p));
        resumePodClinicalClock410(p,world.tick);
      }else if(fromOtherMap){p.bedId=null;delete p.mapBed;delete p.allowedAreaId;}
    }
    for(const a of contents.animals){
      Object.assign(a,positions.get(a.id));
      if(fromOtherMap){
        delete a.mapBed;delete a.animalMapAreas287;delete a.animalAreaReturn287;
        if(a.domestic){delete a.domestic.bedId;delete a.domestic.penMarkerId;}
      }
    }
    world.pawns.push(...contents.people);
    if(contents.animals.length)world.wildlife!.animals.push(...contents.animals);
    for(const pile of contents.piles){
      const cell=positions.get(pile.id);
      if(pile.owner.type==='ground'&&cell)pile.owner={type:'ground',...cell};
      appendPileEntries(world.piles,pile);
    }
    for(const packed of packedPlans)packed.commit();
    refreshStock(world);
    if(registeredMapId(world)!==undefined)flushRegisteredMap(world);
  }};
}

function unload409(world:World,pod:Structure):CommandResult {
  if(world.podLoadOrders410?.some(o=>o.podId===pod.id))return fail('Terminez ou annulez le chargement déjà demandé.');
  if(!pod.podContents409||!targetBuildingPlayerUse263(world,pod))return fail('Cette capsule est vide.');
  // CompTransporter.CancelLoad: a group empties and ends as a whole.
  const plan=planPodGroupRelease658(world,podGroupOf658(world,pod));
  if(!plan)return fail('Il manque de la place pour décharger toute la capsule.');
  plan.commit();
  return ok;
}

export function preparePodRetirement409(world:World,structure:Structure):false|{commit():void}|undefined {
  const port=structure.kind==='pod-launcher'?podLauncherPort409(structure):undefined;
  const pod=port?world.structures.find(s=>s.kind==='transport-pod'&&s.x===port.x&&s.z===port.z):structure;
  if(!pod)return;
  // Schema 658 (CompTransporter.PostDeSpawn): losing one pod cancels its group.
  const group=podGroupOf658(world,pod),ids=new Set(group.map(p=>p.id));
  if(pod.podGroup658===undefined&&!pod.podContents409&&!world.podLoadOrders410?.some(o=>ids.has(o.podId)))return;
  return planPodGroupRelease658(world,group)??false;
}

function tileAtMap409(root:CampaignState,world:World):number|undefined {
  const mapId=registeredMapId(world)??root.worldMaps?.rootMapId;
  return root.worldMaps?.sites.find(s=>s.id===mapId)?.tile??root.planet?.homeTile;
}

/** The world tile the pods of this map leave from. */
export const podOriginTile658=(world:World):number|undefined=>tileAtMap409(registeredCampaign(world),world);

function validArrivalChoice409(root:CampaignState,arrival:PodArrival409,contents:PodContents409):boolean {
  if(!root.planet||!groupDestinationValid(root.planet,arrival.tile))return false;
  if(arrival.kind!=='land')return validPodWorldArrival409(root,arrival,contents);
  const world=landingMap409(root,arrival.tile);
  return !!world&&(!arrival.cell||(world.schemaVersion>=421
    ?inBounds(world,arrival.cell)&&!world.tiles[arrival.cell.z*world.width+arrival.cell.x]!.fogged
    :visibleLandingCell409(world,arrival.cell)))&&podPayloadCount409(contents)>0;
}

function launch409(world:World,podIds:readonly number[],arrival:PodArrival409,partial=false):CommandResult {
  const root=registeredCampaign(world),planet=root.planet;
  if(!planet||!validPodArrival409(arrival,root)||!Array.isArray(podIds)
    ||!podIds.length||podIds.length>64||new Set(podIds).size!==podIds.length||!Number.isSafeInteger(world.nextId+1))
    return fail('Choisissez les capsules et une case du monde.');
  const pending=world.podLoadOrders410?.some(o=>podIds.includes(o.podId));
  if(pending&&!partial)return fail('Terminez ou annulez le chargement avant le départ.');
  const pods:Structure[]=[],launchers:Structure[]=[];
  for(const id of podIds){
    const pod=world.structures.find(s=>s.id===id&&s.kind==='transport-pod');
    const launcher=pod&&launcherAtPod409(world,pod);
    if(!pod||!targetBuildingPlayerUse263(world,pod)||!launcher?.fuel||!targetBuildingPlayerUse263(world,launcher)
      ||!visibleLandingCell409(world,pod)||footprintCells(launcher).some(c=>!visibleLandingCell409(world,c)))
      return fail('Chaque capsule doit être reliée à son lanceur et à ciel ouvert.');
    pods.push(pod);launchers.push(launcher);
  }
  // Schema 658 (CompLaunchable.TryLaunch): the pods loaded together leave together.
  if(pods.some(p=>podGroupOf658(world,p).some(q=>!podIds.includes(q.id))))return fail('Les capsules chargées ensemble partent ensemble.');
  if(new Set(launchers).size!==launchers.length)return fail('Chaque capsule doit disposer de son propre lanceur.');
  if(connectedLaunchers658(launchers).size!==launchers.length)return fail('Les lanceurs du départ groupé doivent se toucher.');
  const tile=tileAtMap409(root,world);
  if(tile===undefined)return fail('La carte de départ ne possède pas de case du monde.');
  const distance=podDistance409(planet,tile,arrival.tile);
  if(distance===undefined)return fail('La destination est hors de portée.');
  const fuel=podFuelCost409(distance)*FUEL_UNIT_TICKS;
  if(launchers.some(s=>s.fuel!.ticks<fuel))return fail('Le lanceur le moins rempli limite la portée du groupe.');
  const loads=pods.flatMap(s=>s.podContents409?[s.podContents409]:[]),contents=joinPodContents654(loads);
  if(!validArrivalChoice409(root,arrival,contents))return fail('Cette destination ne permet pas de recevoir ce chargement.');
  const flights=root.podFlights409??[];
  if(flights.length>=64)return fail('Trop de vols simultanés.');
  // Leaving with a list still open: what was not brought stays here.
  if(pending){
    if(!releasePodHaulers658(world,new Set(podIds)))return fail('Un porteur ne peut pas poser son chargement ici.');
    for(const order of (world.podLoadOrders410??[]).filter(o=>podIds.includes(o.podId)))removePodLoadOrder410(world,order);
  }
  const arrivesAt=world.tick+podTravelMacroTicks409(planet,tile,arrival.tile)+11;
  const flight:PodFlight409={id:world.nextId++,launchedAt:world.tick,arrivesAt,retryAt:arrivesAt,originTile:tile,
    originMapId:registeredMapId(world)??root.worldMaps?.rootMapId??0,arrival:structuredClone(arrival),contents,...Number(world.schemaVersion)>=658&&loads.length>1?{pods658:loads.map(podShareIds658)}:{}};
  for(const launcher of launchers){launcher.fuel!.ticks-=fuel;launcher.fuel!.burned+=fuel;}
  const launched=new Set(pods);
  world.structures=world.structures.filter(s=>!launched.has(s));
  // Schema 581: a launched pod may be a raider's trash target.
  if(Number(world.schemaVersion)>=581)for(const s of launched)releaseStructureMelee(world,s.id);
  (root.podFlights409??=[]).push(flight);
  // Building_PodLauncher.Notify_LaunchableLaunched, once every pod has left.
  for(const launcher of launchers)placeAutoPod658(world,launcher);
  return ok;
}

export function applyTransportCommand409(world:World,command:TransportCommand409):CommandResult {
  if(world.schemaVersion<409)return fail('Les capsules de transport exigent le schéma 409.');
  if(command.type==='pod-load409')return load409(world,command);
  if(command.type==='pod-launch409')return launch409(world,command.podIds,command.arrival,command.partial658===true);
  if(isPodGroupCommand658(command))return applyPodGroupCommand658(world,command);
  if(command.type==='pod-unload409'){
    const pod=world.structures.find(s=>s.id===command.podId&&s.kind==='transport-pod');
    return pod?unload409(world,pod):fail('Capsule introuvable.');
  }
  const launcher=world.structures.find(s=>s.id===command.launcherId&&s.kind==='pod-launcher');
  if(!launcher?.fuel||!targetBuildingPlayerUse263(world,launcher)||!Number.isSafeInteger(command.quantity)
    ||command.quantity<0||command.quantity>POD_FUEL_CAPACITY_409||fuelStationReserved(world,launcher.id))
    return fail('Quantité cible invalide ou ravitaillement déjà engagé.');
  launcher.fuel.targetTicks409=command.quantity*FUEL_UNIT_TICKS;
  return ok;
}

export function advancePodFlights409(root:CampaignState):void {
  const flights=root.podFlights409;
  if(!flights?.length)return;
  for(let i=flights.length-1;i>=0;i--){
    const flight=flights[i]!;
    advancePodPassengers410(root,flight);
    if(root.tick<flight.retryAt)continue;
    const arrival=flight.arrival,map=landingMap409(root,arrival.tile);
    if(arrival.kind!=='land'&&completePodWorldArrival409(root,flight)){
      flights.splice(i,1);continue;
    }
    // Lots 624 and 658 (TravellingTransporters.Arrived): an action that is no
    // longer valid falls back on the map, a new caravan, or one standing there.
    // No new field: it applies to every game.
    if(root.worldMaps&&(arrival.kind==='land'?!map&&!root.worldMaps.sites.some(s=>s.tile===arrival.tile):!validPodWorldArrival409(root,arrival,flight.contents))){
      const fallback=podFallback658(root,flight);
      if(fallback==='lost'){podNews658(root,'Les capsules de transport sont arrivées sans personne pour les accueillir : leur contenu est perdu.');flights.splice(i,1);continue;}
      if(fallback){
        flight.arrival=fallback;
        if(fallback.kind==='land'){podNews658(root,'La destination des capsules n’est plus valable : elles atterrissent sur la carte de cette case.');continue;}
        if(validPodWorldArrival409(root,fallback,flight.contents)&&completePodWorldArrival409(root,flight)){
          if(fallback.kind==='caravan')podNews658(root,arrival.kind==='land'?'Aucune carte ne se trouve plus sur la case visée : les passagers des capsules y forment une caravane.'
            :'La destination des capsules n’est plus valable : leurs passagers y forment une caravane.');
          flights.splice(i,1);continue;
        }
        flight.arrival=arrival;
      }
    }
    if(arrival.kind==='land'&&map){
      const anchor=arrival.cell??{x:Math.floor(map.width/2),z:Math.floor(map.height/2)};
      const loads=podShares658(flight.contents,flight.pods658);
      const cells=map.schemaVersion>=421?podImpactCells658(map,anchor,flight.id,loads.length):[anchor];
      const drop=cells?prepareDrops658(map,loads.map((contents,i)=>({contents,anchor:cells[i]!})),flight.originTile!==arrival.tile):undefined;
      if(drop&&(map.schemaVersion<421||cells!.every(cell=>hitSkyfallerRoof256(map,cell,effectiveCore297(map))))){
        drop.commit();flights.splice(i,1);continue;
      }
    }
    flight.retryAt=root.tick+30;
  }
  if(!flights.length)delete root.podFlights409;
}
