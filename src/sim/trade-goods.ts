import { caravanTradeHolders390 } from './visitor-carriers-390.ts';
import { storageCells } from './shelf-storage.ts';
import { tradeImprovement } from './trade-negotiator.ts';
import { tradePriceInspirationOffset360 } from './inspirations-360.ts';
export { tradeImprovement } from './trade-negotiator.ts';
import { reservedSource } from './materials.ts';
import { adjacent,blockedCells,reachableCells,routeToJob } from './pathfinding.ts';
import { sculptureTradeUnitPrice,tradeRefusal,tradeUnitPrice } from './trade-prices.ts';
import { isSculptureKind } from './furniture-stats.ts';
import { structureRoomMarketValue } from './room-market-value.ts';
import { tradingAtContact } from './trade-contact.ts';
import { caravanDealsIn332 } from './trader-caravans-332.ts';
import {isTribalVisitor631} from './visitor-tribal-631.ts';
import type { MaterialPile,Pawn,World } from './types.ts';
import type { PackedFurniture } from './furniture-rules.ts';
import type { TradeLine } from './trade-state.ts';

import {availableAnimalPrice407} from './trader-animals-407.ts';
import {animalById379} from './animal-identity-directory-379.ts';
import type {WildAnimal} from './wildlife-state.ts';
import {colonyPawnGoods615,isPawnTrade615,type PawnTradeGood615} from './pawn-trade-615.ts';
import {caravanSlaveGoods626,isSlaveTrade626,type SlaveTradeGood626} from './slave-trade-626.ts';

export interface AnimalTradeGood407 {animal:WildAnimal;unitPrice:number}
export interface TradeGood { pile:MaterialPile; side:'buy'|'sell'; available:number; unitPrice:number; refusal?:string }
export interface PackedTradeGood { packed:PackedFurniture; side:'buy'|'sell'; available:1; unitPrice:number }

export function tradeGoods(w:World,p:Pawn,t:Pawn):{goods:TradeGood[];artGoods:PackedTradeGood[];animalGoods:AnimalTradeGood407[];pawnGoods:PawnTradeGood615[];slaveGoods626:SlaveTradeGood626[];silver:MaterialPile[];merchantSilver:MaterialPile[];carriers?:Set<number>} {
  const improvement=tradeImprovement(p,tradePriceInspirationOffset360(p)),goods:TradeGood[]=[],artGoods:PackedTradeGood[]=[],silver:MaterialPile[]=[],merchantSilver:MaterialPile[]=[];
  const home=new Set(w.home??[]),zones=new Set(storageCells(w).map(z=>z.z*w.width+z.x));
  let reach:ReturnType<typeof reachableCells>|undefined;
  // Schema 332: a caravan trader deals in its own Core kind's goods.
  const group=t.visitor?.role==='trader'?w.visitors?.groups.find(g=>g.id===t.visitor!.group):undefined;
  const holders=group?.carrierIds390?.length?caravanTradeHolders390(w,t,group):undefined,carriers=holders?new Set<number>():undefined;
  const caravan=group?.caravan332,deals=caravan?caravanDealsIn332(caravan.traderKind,w.schemaVersion):undefined,tribal631=!caravan&&isTribalVisitor631(w,t);
  for(const pile of w.piles) {
    const held=pile.owner.type==='inventory'&&(pile.owner.pawnId===t.id?!t.visitor?.personalFoodIds.includes(pile.id):holders?.has(pile.owner.pawnId)===true);
    if(held&&pile.owner.type==='inventory'&&pile.owner.pawnId!==t.id)carriers?.add(pile.owner.pawnId);
    const o=pile.owner,colonial=o.type==='ground'&&(home.has(o.z*w.width+o.x)||zones.has(o.z*w.width+o.x));
    if(!held&&!colonial)continue;
    const available=held?pile.quantity:Math.max(0,pile.quantity-reservedSource(w,pile.id));
    if(!available)continue;
    if(colonial&&o.type==='ground'&&!adjacent(t,o)){
      reach??=reachableCells(w,t,blockedCells(w),new Set());
      if(routeToJob(w,o,reach,true)===null)continue;
    }
    if(pile.item==='silver'){(held?merchantSilver:silver).push({...pile,quantity:available});continue;}
    const side=held?'buy':'sell',refusal=tradeRefusal(pile,side,w.tick,t.visitor?.merchantKind,'visitor',w.schemaVersion,deals,tribal631),unitPrice=tradeUnitPrice(pile,side,improvement,0,w.schemaVersion);
    goods.push({pile,side,available,unitPrice:unitPrice??0,...refusal?{refusal}:unitPrice===undefined?{refusal:'Objet non négociable.'}:{}});
  }
  for(const packed of w.packed) {
    const b=packed.building,o=packed.owner;
    if(b.kind==='telescope'){
      if(w.schemaVersion<396||w.visitors?.groups.find(g=>g.id===t.visitor?.group)?.caravan332?.traderKind!=='outlander-exotic')continue;
    }else if(!isSculptureKind(b.kind)||!b.art)continue;
    const held=o.type==='inventory'&&(o.pawnId===t.id||holders?.has(o.pawnId)===true);
    if(held&&o.pawnId!==t.id)carriers?.add(o.pawnId);
    const colonial=o.type==='ground'&&(home.has(o.z*w.width+o.x)||zones.has(o.z*w.width+o.x));
    if(!held&&!colonial||reservedSource(w,b.id)>0||w.jobs.some(j=>j.furniture?.structureId===b.id))continue;
    if(colonial&&o.type==='ground'&&!adjacent(t,o)){
      reach??=reachableCells(w,t,blockedCells(w),new Set());
      if(routeToJob(w,o,reach,true)===null)continue;
    }
    const side=held?'buy':'sell',unitPrice=sculptureTradeUnitPrice(structureRoomMarketValue(b),side,improvement);
    if(unitPrice!==undefined)artGoods.push({packed,side,available:1,unitPrice});
  }
  const animalGoods:AnimalTradeGood407[]=[];
  if(w.schemaVersion>=407)for(const id of group?.carrierIds390??[]){
    const animal=animalById379(w,id);
    if(animal?.traderCarrier390?.group!==group!.id)continue;
    const unitPrice=availableAnimalPrice407(animal,improvement);
    if(unitPrice!==undefined)animalGoods.push({animal,unitPrice});
  }
  // Schema 615: the colony's prisoners and animals the merchant may buy.
  const pawnGoods=colonyPawnGoods615(w,t,group,improvement);
  // Schema 626: the slaves of a slaver caravan, bought as Core's Chattel of the lord.
  const slaveGoods626=caravanSlaveGoods626(w,group,improvement);
  return {goods,artGoods,animalGoods,pawnGoods,slaveGoods626,silver,merchantSilver,...carriers?{carriers}:{}};
}
export const roundTradeBalance=(n:number):number=>{const low=Math.floor(n);return n-low===.5?low+Math.abs(low%2):Math.round(n);};
export function quoteTrade(w:World,pawnId:number,traderId:number,lines:TradeLine[]) {
  const reject=(reason:string)=>({ok:false as const,reason});
  const p=w.pawns.find(p=>p.id===pawnId),t=w.pawns.find(p=>p.id===traderId);
  if(!p||!t||!tradingAtContact(w,p,t))return reject('Le négociateur doit rejoindre le marchand et rester disponible.');
  if(!Array.isArray(lines)||!lines.length||lines.length>128
    ||lines.some(l=>!l||!Number.isSafeInteger(l.quantity)||l.quantity===0||Math.abs(l.quantity)>250000
      ||('prisonerId' in l?!isPawnTrade615(w.schemaVersion)||Object.keys(l).some(k=>k!=='prisonerId'&&k!=='quantity')||!Number.isSafeInteger(l.prisonerId)||l.quantity!==-1
        :'slaveId' in l?!isSlaveTrade626(w.schemaVersion)||Object.keys(l).some(k=>k!=='slaveId'&&k!=='quantity')||!Number.isSafeInteger(l.slaveId)||l.quantity!==1
        :'animalId' in l?w.schemaVersion<407||Object.keys(l).some(k=>k!=='animalId'&&k!=='quantity')||!Number.isSafeInteger(l.animalId)||l.quantity!==1&&!(l.quantity===-1&&isPawnTrade615(w.schemaVersion))
        :'pileId' in l?Object.keys(l).some(k=>!['pileId','quantity'].includes(k))||!Number.isSafeInteger(l.pileId):Object.keys(l).some(k=>!['packedId','quantity'].includes(k))||!Number.isSafeInteger(l.packedId)||Math.abs(l.quantity)!==1))
    ||new Set(lines.map(l=>'prisonerId' in l?`prisoner:${l.prisonerId}`:'slaveId' in l?`slave:${l.slaveId}`:'animalId' in l?`animal:${l.animalId}`:'pileId' in l?`pile:${l.pileId}`:`packed:${l.packedId}`)).size!==lines.length)return reject('Panier invalide.');
  const stock=tradeGoods(w,p,t),selected: {good:TradeGood;quantity:number}[]=[],selectedArt:{good:PackedTradeGood;quantity:1|-1}[]=[];
  const selectedAnimals:AnimalTradeGood407[]=[],selectedPawns:PawnTradeGood615[]=[],selectedSlaves:SlaveTradeGood626[]=[];
  let net=0;
  for(const line of lines){
    if('slaveId' in line){
      const offer=stock.slaveGoods626.find(g=>g.pawn.id===line.slaveId);
      if(!offer||offer.refusal)return reject(offer?.refusal??'Cette personne n’est plus à vendre.');
      selectedSlaves.push(offer);net+=offer.unitPrice;
    }else if('prisonerId' in line||'animalId' in line&&line.quantity===-1){
      const offer=stock.pawnGoods.find(g=>'prisonerId' in line?g.kind==='prisoner'&&g.pawn.id===line.prisonerId:g.kind==='animal'&&g.animal.id===line.animalId);
      if(!offer||offer.refusal)return reject(offer?.refusal??('prisonerId' in line?'Ce prisonnier n’est plus disponible.':'Cet animal n’est plus disponible.'));
      selectedPawns.push(offer);net-=offer.unitPrice;
    }else if('animalId' in line){
      const offer=stock.animalGoods.find(g=>g.animal.id===line.animalId);
      if(!offer)return reject('Cet animal n’est plus disponible.');
      selectedAnimals.push(offer);net+=offer.unitPrice;
    }else if('pileId' in line){
      const g=stock.goods.find(g=>g.pile.id===line.pileId);
      if(!g||g.refusal||Math.abs(line.quantity)>g.available||(line.quantity>0)!==(g.side==='buy'))return reject(g?.refusal??'Le stock ou une réservation a changé.');
      selected.push({good:g,quantity:line.quantity});net+=line.quantity*g.unitPrice;
    }else{
      const g=stock.artGoods.find(g=>g.packed.building.id===line.packedId);
      if(!g||(line.quantity>0)!==(g.side==='buy'))return reject('La sculpture n’est plus disponible.');
      selectedArt.push({good:g,quantity:line.quantity as 1|-1});net+=line.quantity*g.unitPrice;
    }
  }
  net=roundTradeBalance(net);
  const silver=stock.silver.reduce((n,x)=>n+x.quantity,0),merchantSilver=stock.merchantSilver.reduce((n,x)=>n+x.quantity,0);
  if(!Number.isSafeInteger(net))return reject('Le montant dépasse les limites du commerce.');
  if(net>silver)return reject('La colonie ne dispose pas d’assez d’argent accessible dans son foyer ou ses réserves.');
  const forgone=Math.max(0,-net-merchantSilver),paid=Math.max(net,-merchantSilver);
  // Only the participating quantities, condition, capacity-derived prices and
  // available currency form the quote. Unrelated ticks do not stale a basket.
  const signature=JSON.stringify([pawnId,traderId,t.visitor?.group,selected.map(({good:g,quantity})=>[g.pile.id,g.pile.item,g.available,quantity,g.unitPrice,g.pile.weapon,g.pile.apparel,g.pile.damage,g.pile.owner]),
    selectedArt.map(({good:g,quantity})=>{const b=g.packed.building;return [b.id,b.kind,b.material,b.quality,b.damage??0,b.art?.authorId,b.art?.createdAt,g.packed.owner,quantity,g.unitPrice];}),
    ...selectedAnimals.length?[selectedAnimals.map(({animal:a,unitPrice})=>[a.id,a.species,a.sex,a.traderCarrier390?.group,unitPrice])]:[],
    ...selectedPawns.length?[selectedPawns.map(g=>g.kind==='prisoner'?['prisoner',g.pawn.id,g.unitPrice]:['animal',g.animal.id,g.animal.species,g.unitPrice])]:[],
    ...selectedSlaves.length?[selectedSlaves.map(g=>['slave',g.pawn.id,g.unitPrice,g.pawn.visitor?.group])]:[],
    stock.silver.map(s=>[s.id,s.quantity]),stock.merchantSilver.map(s=>[s.id,s.quantity,s.owner]),net,forgone]);
  return {ok:true as const,p,t,stock,selected,selectedArt,selectedAnimals,selectedPawns,selectedSlaves,net,paid,forgone,signature};
}
