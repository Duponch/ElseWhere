/** Schema 654: the packed buildings, people and animals of a settlement's post
 * between that post and a caravan, as Core 1.6 (facts read from the decompiled
 * `Settlement_TraderTracker`, `Pawn.PreTraded`, `StockGenerator_Slaves`,
 * `StockGenerator_Animals`, `CaravanInventoryUtility`; rewritten here).
 *
 * - The caravan offers its whole inventory and everyone who is not an owner of
 *   it: prisoners and animals.
 * - Bought: a building goes to a random member able to carry more, else able to
 *   carry (`FindPawnToMoveInventoryTo`); a person gains FreedFromSlavery, joins
 *   the colony and the caravan with his gear; an animal joins both.
 * - Sold: a building enters the post's stock and can be bought back; a prisoner
 *   or an animal leaves the caravan, his inventory going to the others, and
 *   keeps what he wears. Core puts the animal in the settlement's stock; here it
 *   leaves for the world like the person, and cannot be bought back.
 * Every refusal comes before the first write. */
import {isColonist} from './affiliation.ts';
import {unclaimDetachedActorBed256} from './actor-map-bed-256.ts';
import {adoptAsColonyAnimal} from './animal-handling.ts';
import {notifyBillWorkerUnavailable283} from './bill-worker-owners-283.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {animalMarketValue261} from './caravan-animal-value-261.ts';
import {caravanPawnCapacityGrams256} from './group-animal-capacity-256.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {draftSplitInventory,commitSplitInventory} from './group-inventory-reorganization.ts';
import {groupPhysicalPawns256} from './group-mixed-pawns-256.ts';
import {exchangeGroupPackedBalance256} from './group-packed-balance-256.ts';
import {openGroupReorganization,withGroupExchange} from './group-reorganization-balance.ts';
import {biologicalYears} from './human-age.ts';
import {initialSnowTwelfthMean256} from './initial-snow-256.ts';
import {passNativeWorldPawnOrder256} from './native-world-pawn-order-256.ts';
import {bornSlave639,joinColony639,mix639,orbitalAnimal639,slaveFactions639} from './orbital-pawns-639.ts';
import {healthRandom} from './health.ts';
import {humanMarketValue,livingAnimalMarketValue} from './pawn-market-value.ts';
import {notifyAnimalSold615,notifyPrisonerSold615} from './pawn-trade-615.ts';
import {planetAbsoluteCore256,planetHomeCivilCore} from './planet-navigation.ts';
import {populationIntent320} from './population-intent-320.ts';
import {POST_ANIMALS_654,POST_SLAVES_654,drawPostBooks654,drawPostPacks654,packTradeUnitPrice654,postWillTradeAnimal654,postWillTradeBuilding654,settlementPawnPrice654} from './post-extras-654.ts';
import {POST_SLAVE_SPAN_MAX_654,isPostExtras654,type PostPack654,type PostPawn654} from './post-extras-state-654.ts';
import {geographicLongitudeOffsetCore256,geographicOutdoorTemperature262,geographicPlanetClimateDefinition256,geographicSeasonTemperature256} from './site-climate.ts';
import {slaveName626} from './slave-trade-626.ts';
import {integer,random} from './trade-stock.ts';
import {tradeImprovement} from './trade-negotiator.ts';
import {drawAnimalOffers407} from './trader-animals-407.ts';
import {clearActualGuest259} from './world-affiliation-259.ts';
import {registeredCampaign,registeredMap} from './world-map-context.ts';
import {cancelWorldPawnGC256} from './world-pawn-gc-256.ts';
import {suspendWorldPawnGoods259} from './world-pawn-held-259.ts';
import {worldPawnActiveBoundary256} from './world-pawn-life-256.ts';
import {commitNativeWorldPawnOrder256,nativeWorldPawnOrderCurrent256} from './world-pawn-native-order-256.ts';
import {worldPawnsPhysicalCore297} from './world-pawn-physical-clock-297.ts';
import type {VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import type {PostKind631} from './commercial-goods-631.ts';
import type {CivilianPost} from './commercial-state.ts';
import type {OwnerExtra654} from './commercial-owner-kernel.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {AwayGroup} from './group-capture.ts';
import type {GroupMemberOrigin,GroupReorganization} from './group-reorganization-state.ts';
import type {MaterialPile,Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {WorldPawnOwner256} from './world-pawn-state-256.ts';

/** Core clock of the settlement's tile at `tick`, and its climate. */
function tileClimate(w:World,tile:number,tick:number) {
  const planet=registeredCampaign(w).planet;if(planet?.revision!==3)return;
  const definition=geographicPlanetClimateDefinition256(planet,tile),absolute=planetAbsoluteCore256(planet,planetHomeCivilCore(w)-(w.tick-tick)*10);
  return {definition,absolute,local:absolute+geographicLongitudeOffsetCore256(definition.longitude)};
}
/** The two twelfths of the settlement's tile when it was stocked (`PawnGenerationRequest.Tile`, for the free warm layer). */
function slaveEnvironment(w:World,tile:number,stockedAt:number):VillagerApparelEnvironment53 {
  const climate=tileClimate(w,tile,stockedAt);if(!climate)return {};
  const twelfth=((Math.floor(climate.local/300000)%12)+12)%12;
  return {twelfthTemperatures:[initialSnowTwelfthMean256(climate.definition,twelfth),initialSnowTwelfthMean256(climate.definition,(twelfth+1)%12)]};
}
/** Free colonists and prisoners of every map and caravan. */
const populationIntent=(w:World):number=>populationIntent320({tick:w.tick,...w.populationGainCore320!==undefined?{populationGainCore320:w.populationGainCore320}:{},pawns:campaignLivingObservers(w).map(o=>o.pawn)} as unknown as World);
/** The animals of every map, for `PlayerHasReproductivePair`. */
const mapAnimals=(w:World):WildAnimal[]=>{const root=registeredCampaign(w);return (root.worldMaps?.sites??[]).flatMap(s=>registeredMap(root,s.id)?.wildlife?.animals??[]);};

/** `RegenerateStock` for what is not a pile, after the piles of the same
 * restock, on a private stream: books, furniture, works of art, televisions,
 * the telescope, then the people and the animals. Takes its identities after
 * the piles' (`w.nextId`). */
export function stockPostExtras654(w:World,post:CivilianPost,kind:PostKind631,tile:number,seed:number):void {
  if(!isPostExtras654(w.schemaVersion))return;
  const state={rng:mix639(seed,Math.imul(post.generation,0x9e3779b1)^0x654b0c1d)},ids={nextId:w.nextId},version=Number(w.schemaVersion);
  post.stock.push(...drawPostBooks654(kind,state,w,ids));
  const packs=drawPostPacks654(kind,state,version,seed,ids),pawns:PostPawn654[]=[];
  if(packs.length)post.packed654=packs;
  if(random(state)<=populationIntent(w)&&w.foodPolicies?.[0]){
    const environment=slaveEnvironment(w,tile,post.stockedAt);
    for(let n=integer(state,POST_SLAVES_654[0],POST_SLAVES_654[1]);n>0;n--){
      const factions=slaveFactions639(w);if(!factions.length)break;
      const factionId=factions[Math.min(factions.length-1,Math.floor(random(state)*factions.length))]!,name=slaveName626(()=>random(state)),id=ids.nextId;
      const made=bornSlave639(w,id,name,factionId,{x:0,z:0},environment);
      if(!made||!Number.isSafeInteger(made.nextId)||made.nextId-id>POST_SLAVE_SPAN_MAX_654)break;
      const value=humanMarketValue(made.pawn),grams=gearGrams(made.piles,version);
      if(!Number.isFinite(value)||value<=0||grams===undefined)break;
      ids.nextId=made.nextId;pawns.push({kind:'slave',id,name,span:made.nextId-id,value,years:made.pawn.age?biologicalYears(made.pawn.age):0,factionId,grams});
    }
  }
  const climate=tileClimate(w,tile,w.tick);
  if(climate){
    const temperatures={season:geographicSeasonTemperature256(climate.definition,climate.absolute),outdoors:geographicOutdoorTemperature262(climate.definition,tile,climate.absolute)};
    const view={schemaVersion:w.schemaVersion,wildlife:{animals:mapAnimals(w)}} as unknown as World;
    for(const {species,sex} of drawAnimalOffers407(view,POST_ANIMALS_654[kind],state,temperatures))pawns.push({kind:'animal',id:ids.nextId++,species,sex});
  }
  if(pawns.length)post.pawns654=pawns;
  w.nextId=ids.nextId;
}
function gearGrams(piles:readonly MaterialPile[],version:number):number|undefined {
  let grams=0;for(const p of piles){const unit=groupCaravanPileMass256(p,true,version);if(unit===undefined)return;grams+=unit*p.quantity;}return grams;
}

export interface PostExtraGood654 {line:OwnerExtra654;kind:'building'|'slave'|'prisoner'|'animal';
  /** Name and age of a person, or of an animal; a building is labelled by the interface. */
  label:string;pack?:PostPack654;species?:string;sex?:string}
/** Every line that is not a pile, both ways, priced for this negotiator. */
export function postExtraGoods654(w:World,g:AwayGroup,post:CivilianPost,kind:PostKind631,negotiator:Pawn|undefined):PostExtraGood654[] {
  if(!isPostExtras654(w.schemaVersion)||!negotiator)return [];
  const version=Number(w.schemaVersion),improvement=tradeImprovement(negotiator),goods:PostExtraGood654[]=[];
  const add=(side:'buy'|'sell',id:number,price:number|undefined,grams:number|undefined,capacityGrams:number,refusal:string|undefined,rest:Omit<PostExtraGood654,'line'>&{keep?:true})=>{
    const {keep,...good}=rest,reason=refusal??(price===undefined||price<=0?'Valeur marchande inconnue.':grams===undefined?'Cet objet n’a pas de masse commerciale.':undefined);
    goods.push({...good,line:{id,side,unitPrice:price??0,grams:grams??0,capacityGrams,...reason?{refusal:reason}:{},...keep&&good.pack?{pack:good.pack}:{}}});
  };
  for(const pack of post.packed654??[])add('buy',pack.building.id,packTradeUnitPrice654(pack.building,'buy',improvement,true),groupPackedMassGrams258({...pack,owner:{type:'inventory',pawnId:negotiator.id}},version),0,undefined,{kind:'building',label:pack.building.kind,pack});
  for(const spec of post.pawns654??[]){
    if(spec.kind==='slave'){
      add('buy',spec.id,settlementPawnPrice654(spec.value,'buy',improvement),spec.grams,35000,!w.foodPolicies?.[0]||!w.apparelPolicies?.[0]?'La colonie n’a pas de politique de nourriture et de vêtements.':undefined,{kind:'slave',label:`${spec.name} · esclave · ${spec.years} ans`});
      continue;
    }
    const animal=orbitalAnimal639(w,spec,{x:0,z:0}),value=animalMarketValue261(animal);
    add('buy',spec.id,value.ok?settlementPawnPrice654(value.value,'buy',improvement):undefined,0,caravanPawnCapacityGrams256(animal),undefined,{kind:'animal',label:spec.species,species:spec.species,sex:spec.sex});
  }
  for(const {owner:_owner,...pack} of g.packed??[]){
    const building=pack.building,refusal=!postWillTradeBuilding654(kind,building.kind)?'Ce comptoir n’achète pas cette catégorie d’objets.':undefined;
    add('sell',building.id,packTradeUnitPrice654(building,'sell',improvement,true),groupPackedMassGrams258({...pack,owner:_owner},version),0,refusal,{kind:'building',label:building.kind,pack,keep:true});
  }
  for(const p of g.members){
    if(!p.prisoner||p.state==='dead'||p.health?.death)continue;
    const worn=g.items.filter(i=>(i.owner.type==='apparel'||i.owner.type==='equipment')&&i.owner.pawnId===p.id);
    add('sell',p.id,settlementPawnPrice654(humanMarketValue(p),'sell',improvement),gearGrams(worn,version),caravanPawnCapacityGrams256(p),isColonist(p)?'Un colon arrêté ne peut pas encore être vendu.':undefined,{kind:'prisoner',label:`${p.name} · prisonnier${p.age?` · ${biologicalYears(p.age)} ans`:''}`});
  }
  for(const a of g.animalOwners?.members??[]){
    if(!a.domestic||a.state==='dead'||a.health?.death)continue;
    const value=livingAnimalMarketValue(a);
    add('sell',a.id,value===undefined?undefined:settlementPawnPrice654(value,'sell',improvement),0,caravanPawnCapacityGrams256(a),!postWillTradeAnimal654(kind,a.species)?'Ce comptoir n’achète pas cette espèce.':undefined,{kind:'animal',label:a.species,species:a.species,...a.sex?{sex:a.sex}:{}});
  }
  return goods;
}

/** CaravanInventoryUtility.FindPawnToMoveInventoryTo on the draft's inventories. */
function carrier(g:AwayGroup,packed:readonly PackedFurniture[],rng:{rng:number},version:number):number {
  const pawns=groupPhysicalPawns256(g).filter(p=>p.state!=='dead'&&!p.health?.death),grams=new Map(pawns.map(p=>[p.id,0]));
  for(const p of g.items)if('pawnId'in p.owner&&grams.has(p.owner.pawnId))grams.set(p.owner.pawnId,grams.get(p.owner.pawnId)!+(groupCaravanPileMass256(p,true,version)??0)*p.quantity);
  for(const p of packed)if('pawnId'in p.owner&&grams.has(p.owner.pawnId))grams.set(p.owner.pawnId,grams.get(p.owner.pawnId)!+(groupPackedMassGrams258(p,version)??0));
  const capable=pawns.filter(p=>caravanPawnCapacityGrams256(p)>0),light=capable.filter(p=>grams.get(p.id)!<=caravanPawnCapacityGrams256(p)),pool=light.length?light:capable.length?capable:pawns;
  return pool[Math.min(pool.length-1,Math.floor(healthRandom(rng)*pool.length))]!.id;
}
/** Absolute world entry of a person or animal who joins the caravan now. */
function entryAbsCore(w:World,o:GroupMemberOrigin):number|undefined {
  const c=o.context.climate;if(o.enteredAtAbsCore===undefined||c?.revision!==4)return;
  return (c.calendarOrigin+registeredCampaign(w).tick-c.adoptedAt)*10-geographicLongitudeOffsetCore256(c.definition.longitude);
}

export type PostExtrasPlan654={ok:false;reason:string}|{ok:true;commit():void};
type Moved={bought:{packs:PostPack654[];pawns:PostPawn654[]};soldIds:number[]};
/** The caravan's side of the exchange. `before` is the caravan as it stood,
 * `after` the kernel's draft (piles and silver already moved), `firstId` the
 * draft's next identity: `commit` runs once the draft is adopted as `w.group`. */
export function planPostExtras654(w:World,before:AwayGroup,after:AwayGroup,moved:Moved,trader:{tile:number;stockedAt:number;factionId:number|undefined},negotiator:Pawn,firstId:number):PostExtrasPlan654 {
  const fail=(reason:string):PostExtrasPlan654=>({ok:false,reason}),root=registeredCampaign(w),version=Number(w.schemaVersion);
  const template=before.reorganization?.memberOrigins.find(o=>o.pawnId===negotiator.id);
  if(!template&&before.admission?.revision===2)return fail('Le registre de cette caravane est incomplet.');
  const record=root.worldGroups?.groups.find(r=>r.state.id===before.id);if(!record)return fail('Cette caravane n’est pas enregistrée.');
  const history:GroupReorganization=before.reorganization??openGroupReorganization(before,root.worldGroups!.losses,w.tick,before.members.map(p=>({pawnId:p.id,originMapId:record.originMapId,context:record.context})));
  const origin:GroupMemberOrigin=template??history.memberOrigins.find(o=>o.pawnId===negotiator.id)!;
  if(moved.soldIds.length)return planSale(w,before,after,moved.soldIds,history,trader,negotiator,firstId);

  // ---- births are pure until `commit`.
  const environment=slaveEnvironment(w,trader.tile,trader.stockedAt),people:{pawn:Pawn;piles:MaterialPile[]}[]=[],animals:WildAnimal[]=[],cell={x:negotiator.x,z:negotiator.z};
  let nextId=firstId;
  for(const spec of moved.bought.pawns){
    if(spec.kind==='animal'){animals.push(orbitalAnimal639(w,spec,cell));continue;}
    let made=bornSlave639(w,spec.id,spec.name,spec.factionId,cell,environment);
    // The reserved identities no longer hold his birth (a faction vanished): fresh ones.
    if(!made||made.nextId!==spec.id+spec.span){made=bornSlave639(w,nextId,spec.name,spec.factionId,cell,environment);if(!made)return fail('Cette personne ne peut pas rejoindre la caravane.');nextId=made.nextId;}
    if(!made.pawn)return fail('Cette personne ne peut pas rejoindre la caravane.');
    people.push(made);
  }
  if(!Number.isSafeInteger(nextId))return fail('Le nombre d’identités disponibles est dépassé.');
  return {ok:true,commit(){
    const g=w.group as AwayGroup,rng={rng:w.rng},packed=[...g.packed??[]],received:PackedFurniture[]=[];
    for(const pack of moved.bought.packs){const row:PackedFurniture={...pack,owner:{type:'inventory',pawnId:carrier(g,packed,rng,version)}};packed.push(row);received.push(row);}
    w.rng=rng.rng;if(nextId>w.nextId)w.nextId=nextId;
    const entered=entryAbsCore(w,origin),born=(id:number):GroupMemberOrigin=>({pawnId:id,originMapId:origin.originMapId,context:origin.context,...entered!==undefined?{enteredAtAbsCore:entered}:{}});
    for(const {pawn} of people){
      joinColony639(w,pawn);
      pawn.path=[];pawn.planCooldown=0;pawn.moveCooldown=0;pawn.need=null;pawn.motion=null;
    }
    for(const a of animals){adoptAsColonyAnimal(w,a);a.path=[];a.nextDecision=w.tick;}
    const piles=people.flatMap(p=>p.piles),balance=withGroupExchange(history,'received',piles),exchanged=exchangeGroupPackedBalance256(balance.packed,'received',received);
    if(exchanged)balance.packed=exchanged;
    balance.memberOrigins=[...balance.memberOrigins,...people.map(p=>born(p.pawn.id))];
    const next:AwayGroup={...g,members:[...g.members,...people.map(p=>p.pawn)],items:[...g.items,...piles],...packed.length?{packed}:{},reorganization:balance};
    if(animals.length||g.animalOwners){
      const old=g.animalOwners??{revision:1 as const,members:[],origins:[],order:g.members.map(p=>p.id),...!g.travel?{interval:{revision:1 as const,startedAt:w.tick,atCore:w.tick*10,tickDelta:0}}:{}};
      next.animalOwners={...old,members:[...old.members,...animals],origins:[...old.origins,...animals.map(a=>born(a.id))],order:[...old.order,...people.map(p=>p.pawn.id),...animals.map(a=>a.id)]};
    }
    w.group=next;
  }};
}

function planSale(w:World,before:AwayGroup,after:AwayGroup,ids:readonly number[],history:GroupReorganization,trader:{factionId:number|undefined},negotiator:Pawn,firstId:number):PostExtrasPlan654 {
  const fail=(reason:string):PostExtrasPlan654=>({ok:false,reason}),root=registeredCampaign(w),state=root.worldPawns,version=Number(w.schemaVersion),now=w.tick;
  const sold=new Set(ids),packs=(before.packed??[]).filter(p=>sold.has(p.building.id)),keptPacks=(before.packed??[]).filter(p=>!sold.has(p.building.id));
  const people=before.members.filter(p=>sold.has(p.id)),animals=(before.animalOwners?.members??[]).filter(a=>sold.has(a.id)),actors:(Pawn|WildAnimal)[]=[...people,...animals];
  if(packs.length+actors.length!==ids.length)return fail('La caravane ne porte plus ce qui est vendu.');
  let inventory:ReturnType<typeof draftSplitInventory>|undefined;const rows:{actor:Pawn|WildAnimal;row(items:MaterialPile[]):WorldPawnOwner256}[]=[];
  if(actors.length){
    if(!state||!nativeWorldPawnOrderCurrent256(state,state.nativeOrder)||state.owners.some(r=>sold.has(r.actor.id)))return fail('Le registre des personnes du monde est indisponible.');
    const physical=worldPawnsPhysicalCore297(state,version);
    // MoveAllInventoryToSomeoneElse on what remains after the packs left.
    inventory=draftSplitInventory(groupPhysicalPawns256(after),after.items,new Set(actors.map(a=>a.id)),[],firstId,w.rng,now,keptPacks,[],undefined,version);
    if(!inventory||inventory.childPacked.length||inventory.child.some(p=>p.owner.type==='inventory'))return fail('L’inventaire de ce membre ne peut pas rejoindre les autres.');
    for(const actor of actors){
      const human=people.includes(actor as Pawn),p=actor as Pawn;
      if(human&&(p.mental?.crisis||p.need||p.melee||p.shooting||p.trade||p.interruptedCargo||p.burning||p.path.length||p.motion))return fail('Le dossier de cette personne doit d’abord terminer son action en cours.');
      const o=human?history.memberOrigins.find(q=>q.pawnId===actor.id):before.animalOwners!.origins.find(q=>q.pawnId===actor.id);
      if(!o||!Number.isSafeInteger(o.enteredAtAbsCore))return fail('La vraie date d’entrée mondiale de ce membre est absente.');
      const row=(items:MaterialPile[],who:Pawn|WildAnimal=actor):WorldPawnOwner256=>({kind:human?'human':'animal',actor:who,factionId:null,originMapId:o.originMapId,context:o.context,clockCore:now*10,enteredAtAbsCore:o.enteredAtAbsCore!,entryKind259:'caravan-exit',mode:'active',free:true,items,packed:[],...physical!==now*10?{physicalClockCore297:physical}:{}} as WorldPawnOwner256);
      const probe=row(structuredClone(inventory.child.filter(i=>'pawnId'in i.owner&&i.owner.pawnId===actor.id)) as MaterialPile[],structuredClone(actor));
      suspendWorldPawnGoods259(probe,now*10,version,physical);
      const boundary=worldPawnActiveBoundary256(probe,version,physical);if(boundary)return fail(boundary);
      rows.push({actor,row:items=>row(items)});
    }
  }
  return {ok:true,commit(){
    const g=w.group as AwayGroup,balance={...history,memberOrigins:history.memberOrigins.filter(o=>!sold.has(o.pawnId))},exchanged=exchangeGroupPackedBalance256(balance.packed,'sent',packs);
    if(exchanged)balance.packed=exchanged;
    const next:AwayGroup={...g,members:g.members.filter(p=>!sold.has(p.id)),reorganization:balance};
    let packed=keptPacks;
    if(inventory){
      commitSplitInventory(inventory);next.items=inventory.source;packed=inventory.sourcePacked;
      w.nextId=inventory.nextId;w.rng=inventory.rng;
    }
    if(packed.length)next.packed=packed;else delete next.packed;
    if(g.animalOwners){const members=g.animalOwners.members.filter(a=>!sold.has(a.id));if(members.length)next.animalOwners={...g.animalOwners,members,origins:g.animalOwners.origins.filter(o=>!sold.has(o.pawnId)),order:g.animalOwners.order.filter(id=>!sold.has(id))};else delete next.animalOwners;}
    w.group=next;
    for(const {actor,row} of rows){
      if(people.includes(actor as Pawn)){
        const p=actor as Pawn;
        notifyPrisonerSold615(w,negotiator,p,trader.factionId,campaignLivingObservers(w).map(o=>o.pawn));
        unclaimDetachedActorBed256(p);delete p.allowedAreaId;p.path=[];p.planCooldown=0;p.moveCooldown=0;
        clearActualGuest259(p);p.worldAffiliation259={...p.worldAffiliation259!,factionId:null};
      }else{
        const a=actor as WildAnimal;notifyAnimalSold615(w,negotiator,a);
        delete a.animalThermalRefuge288;delete a.animalMapAreas287;delete a.animalAreaReturn287;delete a.taming;delete a.animalRest;delete a.haul;a.path=[];delete a.domestic;
      }
      const owned=inventory!.child.filter(i=>'pawnId'in i.owner&&i.owner.pawnId===actor.id) as MaterialPile[],entry=row(owned);
      suspendWorldPawnGoods259(entry,now*10,version,worldPawnsPhysicalCore297(state!,version));
      const order=state!.nativeOrder,passed=order?passNativeWorldPawnOrder256(order,actor.id,false):order;
      cancelWorldPawnGC256(state!);state!.owners.push(entry);commitNativeWorldPawnOrder256(state!,order,passed);
      notifyBillWorkerUnavailable283(w,actor.id);
    }
  }};
}
