import {factionCommsTask298} from './faction-comms-state-298.ts';
import {orderedTargetClaimed378} from './order-types.ts';
import { blockedCells,inBounds } from './pathfinding.ts';
import { allowedAreaReason } from './allowed-area-state.ts';
import { footprintCells } from './definitions.ts';
import { isPassageDoor } from './door-rules.ts';
import { isPowerActive } from './power-rules.ts';
import { canStandAt } from './furniture-travel.ts';
import { reservedServiceCells } from './service-reservations.ts';
import { carrierOf } from './rescue-state.ts';
import { negotiatorRefusal,tradeImprovement } from './trade-negotiator.ts';
import { tradePriceInspirationOffset360 } from './inspirations-360.ts';
import { tradeCatalogueEntry } from './trade-catalogue.ts';
import { roundTradeSilver,tradeUnitPrice } from './trade-prices.ts';
import { ticksUntilRot } from './food-preservation.ts';
import { reservedSource } from './materials.ts';
import { orbitalBeerCatalogue265,orbitalNovelCatalogue295,ORBITAL_STOCK } from './orbital-stock.ts';
import { orbitalItemRefusal338 } from './orbital-trade-338.ts';
import { ORBITAL_PAWN_SALE_SCHEMA_636,orbitalPawnGoods636 } from './orbital-pawn-sale-636.ts';
import type { PawnTradeGood615 } from './pawn-trade-615.ts';
import type { PackedTradeGood,TradeGood } from './trade-goods.ts';
import type { TradeLine } from './trade-state.ts';
import type { OrbitalShip } from './orbital-state.ts';
import type { Cell,MaterialPile,Pawn,Structure,World } from './types.ts';
import { structureById } from './structure-navigation.ts';
import { isOrbitalPawns639,orbitalShipPawnGoods639,type OrbitalPawnGood639 } from './orbital-pawns-639.ts';
import { isTraderPacks654,orbitalPackSellable654,traderPackPrice654 } from './trader-packs-654.ts';

export function orbitalConsoleSpot(s:Structure):Cell {return s.orientation===0?{x:s.x,z:s.z+2}:s.orientation===1?{x:s.x+2,z:s.z}:s.orientation===2?{x:s.x,z:s.z-2}:{x:s.x-2,z:s.z};}
export function orbitalPoweredBeacon(w:World):boolean {return w.structures.some(s=>s.kind==='orbital-beacon'&&isPowerActive(s));}
function beaconBarriers(w:World):ReturnType<typeof blockedCells> {
  const blocked=blockedCells(w,true);
  for(const s of w.structures)if(isPassageDoor(s.kind))for(const c of footprintCells(s))blocked[c.z*w.width+c.x]=1;
  return blocked;
}
/** Building_OrbitalTradeBeacon.TradeableCellsAround, powered or not. Local
 * connected topology replaces Core regions. Doors are barriers even open;
 * roofing and storage designations do not affect launchable ground things. */
export function orbitalBeaconCells(w:World,beacon:Cell,blocked=beaconBarriers(w)):Set<number> {
  const origin=beacon.z*w.width+beacon.x,seen=new Set<number>();if(!inBounds(w,beacon.x,beacon.z)||blocked[origin])return seen;
  const queue=[origin];seen.add(origin);
  for(let i=0;i<queue.length;i++){
    const key=queue[i]!,x=key%w.width,z=Math.floor(key/w.width);
    for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){const nx=x+dx!,nz=z+dz!,next=nz*w.width+nx;
      if(inBounds(w,nx,nz)&&(nx-beacon.x)**2+(nz-beacon.z)**2<=7.9**2&&!blocked[next]&&!seen.has(next)){seen.add(next);queue.push(next);}}
  }
  return seen;
}
export function orbitalCoverage(w:World):Set<number> {
  const result=new Set<number>();let blocked:ReturnType<typeof blockedCells>|undefined;
  for(const beacon of w.structures)if(beacon.kind==='orbital-beacon'&&isPowerActive(beacon))for(const key of orbitalBeaconCells(w,beacon,blocked??=beaconBarriers(w)))result.add(key);
  return result;
}
export function orbitalTradeReason(w:World,p:Pawn,ship:OrbitalShip,console?:Structure):string|undefined {
  if(w.schemaVersion<216||!w.orbital)return 'Le commerce orbital n’est pas encore adopté.';
  if(!w.orbital.ships.includes(ship)||w.tick>=ship.departAt)return 'Le vaisseau a quitté l’orbite.';
  const reason=negotiatorRefusal(p,w.schemaVersion,'comms');if(reason)return reason;
  if(!w.pawns.includes(p)||p.state==='dead'||p.state==='downed'||p.state==='sleeping'||p.flee||carrierOf(w,p.id)||p.hunger<=24||p.rest<=15)return 'Négociateur indisponible.';
  if(!orbitalPoweredBeacon(w))return 'Une balise orbitale alimentée est nécessaire.';
  console??=structureById(w,p.orbitalTrade?.consoleId);
  if(!console||console.kind!=='comms-console'||!w.structures.includes(console))return 'Console de communication introuvable.';
  const areaReason=allowedAreaReason(w,p,console);if(areaReason)return areaReason;
  if(!isPowerActive(console))return 'La console n’est pas alimentée.';
  if(w.jobs.some(j=>(j.kind==='deconstruct'||j.kind==='uninstall')&&(j.deconstruction?.structureId??j.furniture?.structureId)===console.id))return 'Retrait de la console demandé.';
  if(w.fires?.items.some(f=>footprintCells(console!).some(c=>c.x===f.x&&c.z===f.z)))return 'La console est en feu.';
  const spot=orbitalConsoleSpot(console);
  if(!canStandAt(w,spot))return 'La cellule de contact est inaccessible.';
  if(orderedTargetClaimed378(w,'structure',console.id,p.id)||orderedTargetClaimed378(w,'orbital-ship',ship.id,p.id)||w.pawns.some(q=>q!==p&&(q.orbitalTrade?.consoleId===console.id||q.orbitalTrade?.shipId===ship.id||factionCommsTask298(q)?.consoleId===console.id))||reservedServiceCells(w,p.id).has(spot.z*w.width+spot.x))return 'La console ou le vaisseau est déjà réservé.';
}
export function orbitalAtContact(w:World,p:Pawn,ship:OrbitalShip):boolean {
  const task=p.orbitalTrade;
  if(!task||task.shipId!==ship.id||task.phase!=='ready'||orbitalTradeReason(w,p,ship))return false;
  const s=structureById(w,task.consoleId)!,spot=orbitalConsoleSpot(s);
  return task.spot.x===spot.x&&task.spot.z===spot.z&&p.x===spot.x&&p.z===spot.z&&!p.path.length&&p.moveCooldown===0&&(p.motion?.end??0)<=w.tick&&(p.stun?.untilCore??0)<=w.tick*10
    &&!orbitalOtherActivity(w,p);
}
export function orbitalOtherActivity(w:World,p:Pawn):boolean {return !!(factionCommsTask298(p)||p.need||p.jobId!==null||p.orders.active!==null||p.orders.queue.length||p.haul||p.cooking||p.brewing||p.deepWork||p.trade||p.research||p.hunting||p.animalHandling||p.rescue||p.tend||p.feed||p.ward||p.surgery||p.animalCare||p.animalFeed||p.animalRescue||p.equipmentTask||p.burial||p.cleaning||p.firefighting||p.shooting||p.melee||p.tactics||p.flee||p.heatRefuge||p.bombRefuge||p.recreation.task||w.piles.some(i=>i.owner.type==='pawn'&&i.owner.pawnId===p.id));}
export const ORBITAL_BULK_EXTRAS=new Set(['light-leather','muffalo-wool','foxfur','berries','rice','potato','corn','hare-meat','red-fox-meat','survival-meal']);
export function orbitalItemRefusal(pile:MaterialPile,side:'buy'|'sell',w:World,ship:OrbitalShip):string|undefined {
  if(w.schemaVersion>=338)return orbitalItemRefusal338(pile,side,w.tick,ship.kind,w.schemaVersion);
  const e=tradeCatalogueEntry(pile.item);
  if(!e||pile.quantity<=0||ticksUntilRot(pile,w.tick)<=0)return 'Objet indisponible ou sans profil commercial.';
  if(pile.kind==='weapon'||pile.kind==='apparel'||pile.unfinished||pile.corpse||pile.humanCorpse||pile.mechCorpse)return 'Ce profil orbital ne commerce pas cet objet.';
  if(side==='sell'&&!e.playerCanSell||side==='buy'&&!e.playerCanBuy)return 'Cet objet ne peut pas être échangé dans ce sens.';
  if(!orbitalNovelCatalogue295(w.schemaVersion,ship.kind,pile.item)&&!orbitalBeerCatalogue265(w.schemaVersion,ship.kind,pile.item)&&!ORBITAL_STOCK[ship.kind].some(([item])=>item===pile.item)&&!(side==='sell'&&ship.kind==='bulk'&&ORBITAL_BULK_EXTRAS.has(pile.item)))return 'Ce profil orbital ne commerce pas cette catégorie.';
}
/** `pawnGoods` (schema 636): the colony's prisoners and animals this ship is shown. */
/** `shipPawns639` (schema 639): the people and animals the ship sells. */
/** `artGoods` (schema 654): the packed buildings, aboard or lying under a powered beacon. */
export function orbitalTradeGoods(w:World,p:Pawn,ship:OrbitalShip):{goods:TradeGood[];silver:MaterialPile[];merchantSilver:MaterialPile[];pawnGoods:PawnTradeGood615[];shipPawns639:OrbitalPawnGood639[];artGoods:PackedTradeGood[]} {
  const covered=orbitalCoverage(w),improvement=tradeImprovement(p,tradePriceInspirationOffset360(p)),goods:TradeGood[]=[],silver:MaterialPile[]=[],merchantSilver:MaterialPile[]=[];
  for(const pile of w.piles){const o=pile.owner,held=o.type==='orbital-ship'&&o.shipId===ship.id,ground=o.type==='ground'&&covered.has(o.z*w.width+o.x);if(!held&&!ground)continue;
    const available=held?pile.quantity:Math.max(0,pile.quantity-reservedSource(w,pile.id));if(!available)continue;
    if(pile.item==='silver'){(held?merchantSilver:silver).push({...pile,quantity:available});continue;}
    const side=held?'buy':'sell',unitPrice=tradeUnitPrice(pile,side,improvement,0,w.schemaVersion),refusal=orbitalItemRefusal(pile,side,w,ship)??(unitPrice===undefined?'Objet non négociable.':undefined);
    goods.push({pile,side,available,unitPrice:unitPrice??0,...refusal?{refusal}:{}});
  }
  const artGoods:PackedTradeGood[]=[];
  if(isTraderPacks654(w.schemaVersion)){
    for(const pack of ship.packs654??[]){const unitPrice=traderPackPrice654(pack.building,'buy',improvement);
      if(unitPrice!==undefined)artGoods.push({packed:{...pack,owner:{type:'inventory',pawnId:ship.id}},side:'buy',available:1,unitPrice});}
    for(const packed of w.packed){const o=packed.owner,id=packed.building.id;
      if(o.type!=='ground'||!covered.has(o.z*w.width+o.x)||!orbitalPackSellable654(w,ship,packed)||reservedSource(w,id)>0||w.jobs.some(j=>j.furniture?.structureId===id))continue;
      const unitPrice=traderPackPrice654(packed.building,'sell',improvement);if(unitPrice!==undefined)artGoods.push({packed,side:'sell',available:1,unitPrice});}
  }
  return {goods,silver,merchantSilver,pawnGoods:orbitalPawnGoods636(w,ship,improvement),shipPawns639:orbitalShipPawnGoods639(w,ship,improvement),artGoods};
}
export function quoteOrbitalTrade(w:World,pawnId:number,shipId:number,lines:TradeLine[]) {
  const fail=(reason:string)=>({ok:false as const,reason}),p=w.pawns.find(p=>p.id===pawnId),ship=w.orbital?.ships.find(s=>s.id===shipId);
  if(!p||!ship||!orbitalAtContact(w,p,ship))return fail('Le négociateur doit rejoindre la console alimentée et rester disponible.');
  // Schema 636: a line may also sell a colony prisoner or animal (quantity -1).
  const pawnLine=(l:TradeLine)=>w.schemaVersion>=ORBITAL_PAWN_SALE_SCHEMA_636&&('prisonerId' in l||'animalId' in l)&&Object.keys(l).length===2&&l.quantity===-1&&Number.isSafeInteger('prisonerId' in l?l.prisonerId:l.animalId);
  // Schema 639: a line may also buy one of the ship's people (slaveId) or animals (animalId), quantity 1.
  const shipLine=(l:TradeLine)=>isOrbitalPawns639(w.schemaVersion)&&('slaveId' in l||'animalId' in l)&&Object.keys(l).length===2&&l.quantity===1&&Number.isSafeInteger('slaveId' in l?l.slaveId:l.animalId);
  // Schema 654: a line may also exchange one packed building (quantity 1 or -1).
  const packLine=(l:TradeLine)=>isTraderPacks654(w.schemaVersion)&&'packedId' in l&&Object.keys(l).length===2&&(l.quantity===1||l.quantity===-1)&&Number.isSafeInteger(l.packedId);
  if(!Array.isArray(lines)||!lines.length||lines.length>128||lines.some(l=>!l||!pawnLine(l)&&!shipLine(l)&&!packLine(l)&&(Object.keys(l).some(k=>!['pileId','quantity'].includes(k))||!('pileId' in l)||!Number.isSafeInteger(l.pileId)||!Number.isSafeInteger(l.quantity)||l.quantity===0||Math.abs(l.quantity)>250000))
    ||new Set(lines.map(l=>'prisonerId' in l?`prisoner:${l.prisonerId}`:'slaveId' in l?`slave:${l.slaveId}`:'animalId' in l?`animal:${l.animalId}:${l.quantity}`:'packedId' in l?`packed:${l.packedId}`:`pile:${l.pileId}`)).size!==lines.length)return fail('Panier orbital invalide.');
  const stock=orbitalTradeGoods(w,p,ship),selected:{good:TradeGood;quantity:number}[]=[],selectedPawns:PawnTradeGood615[]=[],selectedShipPawns:OrbitalPawnGood639[]=[],selectedArt:{good:PackedTradeGood;quantity:1|-1}[]=[];let net=0;
  for(const line of lines){
    if(shipLine(line)){
      const id='slaveId' in line?line.slaveId:line.animalId,offer=stock.shipPawns639.find(g=>g.spec.id===id&&g.spec.kind===('slaveId' in line?'slave':'animal'));
      if(!offer||offer.refusal)return fail(offer?.refusal??('slaveId' in line?'Cette personne n’est plus à vendre.':'Cet animal n’est plus à vendre.'));
      selectedShipPawns.push(offer);net+=offer.unitPrice;continue;
    }
    if('prisonerId' in line||'animalId' in line){
      const offer=stock.pawnGoods.find(g=>'prisonerId' in line?g.kind==='prisoner'&&g.pawn.id===line.prisonerId:g.kind==='animal'&&g.animal.id===line.animalId);
      if(!offer||offer.refusal)return fail(offer?.refusal??('prisonerId' in line?'Ce prisonnier n’est plus disponible.':'Cet animal n’est plus disponible.'));
      selectedPawns.push(offer);net-=offer.unitPrice;continue;
    }
    if('packedId' in line){
      const good=stock.artGoods.find(g=>g.packed.building.id===line.packedId);
      if(!good||(line.quantity>0)!==(good.side==='buy'))return fail('Ce meuble ou cette œuvre n’est plus disponible.');
      selectedArt.push({good,quantity:line.quantity as 1|-1});net+=line.quantity*good.unitPrice;continue;
    }
    const good=stock.goods.find(g=>g.pile.id===line.pileId);
    if(!good||good.refusal||Math.abs(line.quantity)>good.available||(line.quantity>0)!==(good.side==='buy'))return fail(good?.refusal??'Le stock ou une réservation a changé.');
    selected.push({good,quantity:line.quantity});net+=line.quantity*good.unitPrice;}
  net=roundTradeSilver(net);if(!Number.isSafeInteger(net))return fail('Le montant dépasse les limites du commerce.');
  const silver=stock.silver.reduce((n,p)=>n+p.quantity,0),merchantSilver=stock.merchantSilver.reduce((n,p)=>n+p.quantity,0);
  if(net>silver)return fail('La colonie ne dispose pas d’assez d’argent couvert par les balises.');
  const forgone=Math.max(0,-net-merchantSilver),paid=Math.max(net,-merchantSilver);
  const signature=JSON.stringify([pawnId,shipId,p.orbitalTrade!.consoleId,selected.map(({good:g,quantity})=>[g.pile.id,g.pile.item,g.available,quantity,g.unitPrice,g.pile.damage,g.pile.rot,g.pile.foodPoison,...g.pile.book?[g.pile.book]:[]]),stock.silver.map(s=>[s.id,s.quantity]),stock.merchantSilver.map(s=>[s.id,s.quantity]),net,forgone,
    ...selectedPawns.length?[selectedPawns.map(g=>g.kind==='prisoner'?['prisoner',g.pawn.id,g.unitPrice]:['animal',g.animal.id,g.unitPrice])]:[],
    ...selectedShipPawns.length?[selectedShipPawns.map(g=>[g.spec.kind,g.spec.id,g.unitPrice])]:[],
    ...selectedArt.length?[selectedArt.map(({good:g,quantity})=>{const b=g.packed.building;return ['packed',b.id,b.kind,b.material,b.quality,b.damage??0,quantity,g.unitPrice];})]:[]]);
  return {ok:true as const,p,ship,stock,selected,selectedPawns,selectedShipPawns,selectedArt,net,paid,forgone,signature};
}
