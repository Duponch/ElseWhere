import {recordTale659} from './tales-659.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {assignPileOwner} from './pile-index.ts';
import {useInspiration360} from './inspirations-360.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { copyPileCondition } from './pile-condition.ts';
import { groundCapacity,nearbyGround } from './ground-placement.ts';
import { furnitureDropCell } from './furniture-transfer.ts';
import { refreshStock,transferPile } from './materials.ts';
import {adoptAsColonyAnimal} from './animal-handling.ts';
import {detachCarrier390} from './visitor-carriers-390.ts';
import {completeAnimalSale615,completePrisonerSale615,dropSoldPawnGoods615} from './pawn-trade-615.ts';
import {completeSlavePurchase626} from './slave-trade-626.ts';
import { orderTrade } from './trade-contact.ts';
import { quoteTrade } from './trade-goods.ts';
import { enableVisitors } from './visitors.ts';
import { applyTradeGoodwill338,planTradeGoodwill338,soldSilver338 } from './trade-goodwill-338.ts';
import { quoteTradeGift645 } from './trade-gift-645.ts';
import { tradePackReceipt654 } from './trader-packs-654.ts';
import { tryAffectGoodwill645 } from './diplomacy-645.ts';
import type { TradeCommand,TradeLedger,TradeReceipt } from './trade-state.ts';
import type { CommandResult,MaterialOwner,MaterialPile,World } from './types.ts';

const emptyLedger=():TradeLedger=>({count:0,silverPaid:0,silverReceived:0,forgone:0,bought:{},sold:{},artBought:{},artSold:{},recent:[]});
/** Split without refreshing age, rolling quality or turning goods into cargo. */
function take(w:World,id:number,quantity:number):MaterialPile|null {
  const pile=w.piles.find(p=>p.id===id);if(!pile||quantity<=0||quantity>pile.quantity)return null;
  if(quantity===pile.quantity)return pile;
  if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))return null;
  markPileContentWrite379(pile).quantity-=quantity;
  const part={...pile,id:w.nextId++,quantity,owner:{...pile.owner},...copyPileCondition(pile),...pile.weapon?{weapon:{...pile.weapon}}:{}};
  appendPileEntries(w.piles,part);return part;
}
function move(w:World,id:number,quantity:number,owner:MaterialOwner):boolean {
  const part=take(w,id,quantity);if(!part)return false;
  if(owner.type!=='ground'){assignPileOwner(part,owner);return true;}
  return transferPile(w,part,owner);
}
/** Schema 636: also the drop of a pawn sold to a ship in orbit (orbital.ts). */
export function purchase(w:World,id:number,quantity:number,origin:{x:number;z:number}):boolean {
  const pile=w.piles.find(p=>p.id===id);if(!pile)return false;
  // Earlier goods already occupy the draft, so every deposit is planned as one
  // basket. A failed last item cannot commit the first one or its payment.
  for(const cell of nearbyGround(w,origin)){
    const count=Math.min(quantity,groundCapacity(w,cell,pile));
    if(count>0){if(!move(w,id,count,{type:'ground',...cell}))return false;quantity-=count;}
    if(!quantity)return true;
  }
  return false;
}
export function applyTrade(w:World,c:TradeCommand):CommandResult {
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(c.type==='enable-visitors'){enableVisitors(w);return {ok:true};}
  if(c.type==='order-trade')return c.dismiss657!==undefined&&(c.dismiss657!==true||Number(w.schemaVersion)<657)?{ok:false,code:'invalid-command',reason:'Ordre au marchand invalide.'}:orderTrade(w,c.pawnId,c.traderId,false,c.dismiss657===true);
  if(c.type==='trade-gift')return applyTradeGift645(w,c);
  if(c.type==='cancel-trade'){
    const p=w.pawns.find(p=>p.id===c.pawnId);if(!p)return fail('Négociateur introuvable.');
    if(p.trade){delete p.trade;p.path=[];p.state='idle';p.planCooldown=0;}return {ok:true};
  }
  if(typeof c.acceptShortfall!=='boolean'||typeof c.quote!=='string')return fail('Confirmation du panier invalide.');
  const q=quoteTrade(w,c.pawnId,c.traderId,c.lines);if(!q.ok)return fail(q.reason);
  if(q.signature!==c.quote)return fail('Le panier a changé. Vérifiez de nouveau les prix et quantités.');
  if(q.forgone&&!c.acceptShortfall)return fail(`Le marchand manque de ${q.forgone} argent. Acceptez explicitement cette perte ou réduisez les ventes.`);
  const draft:World={...w,piles:w.piles.map(p=>({...p,owner:{...p.owner},...copyPileCondition(p)})),packed:q.selectedArt.length?structuredClone(w.packed):w.packed,jobs:w.jobs.map(j=>({...j,escrow:{...j.escrow}})),trade:structuredClone(w.trade??emptyLedger())};
  const ledger=draft.trade!,receipt:TradeReceipt={tick:w.tick,negotiatorId:q.p.id,traderId:q.t.id,silver:q.paid,forgone:q.forgone,lines:[]};
  const carriers=[...(q.stock.carriers??[])];
  const receive=(id:number):Extract<MaterialOwner,{type:'inventory'}>=>{
    const roll=(w.seed^Math.imul(ledger.count+1,0x9e3779b1)^Math.imul(id,0x85ebca6b))>>>0;
    return {type:'inventory',pawnId:carriers.length?carriers[roll%carriers.length]!:q.t.id};
  };
  for(const {good,quantity} of q.selected)if(quantity<0&&!move(draft,good.pile.id,-quantity,receive(good.pile.id)))return fail('Stock de vente indisponible.');
  for(const {good,quantity} of q.selectedArt)if(quantity<0){
    const pack=draft.packed.find(x=>x.building.id===good.packed.building.id);
    if(!pack||pack.owner.type!=='ground')return fail('Sculpture de vente indisponible.');
    assignPileOwner(pack,receive(pack.building.id));
  }
  // Schema 615: a sold prisoner or animal drops what it carries, forbidden.
  for(const g of q.selectedPawns){const sold=g.kind==='prisoner'?g.pawn:g.animal;
    if(!dropSoldPawnGoods615(draft,sold.id,{x:sold.x,z:sold.z},(id,n,origin)=>purchase(draft,id,n,origin)))return fail('Sol encombré : aucune transaction n’a été effectuée.');}
  // Schema 626: a bought slave drops what he carries, forbidden (Pawn.PreTraded, DropAndForbidEverything); his apparel stays worn.
  for(const g of q.selectedSlaves)if(!dropSoldPawnGoods615(draft,g.pawn.id,{x:g.pawn.x,z:g.pawn.z},(id,n,origin)=>purchase(draft,id,n,origin)))return fail('Sol encombré : aucune transaction n’a été effectuée.');
  for(const {good,quantity} of q.selected)if(quantity>0&&!purchase(draft,good.pile.id,quantity,q.p))return fail('Sol encombré : aucune transaction n’a été effectuée.');
  for(const {good,quantity} of q.selectedArt)if(quantity>0){
    const pack=draft.packed.find(x=>x.building.id===good.packed.building.id);
    if(!pack||pack.owner.type!=='inventory'||pack.owner.pawnId!==(good.packed.owner.type==='inventory'?good.packed.owner.pawnId:undefined))return fail('Sculpture à acheter indisponible.');
    const cell=furnitureDropCell(draft,q.p);
    if(!cell)return fail('Sol encombré : aucune transaction n’a été effectuée.');
    assignPileOwner(pack,{type:'ground',...cell});
  }
  let money=Math.abs(q.paid);
  for(const s of q.paid>=0?q.stock.silver:q.stock.merchantSilver){
    const n=Math.min(money,s.quantity);if(!n)continue;
    if(q.paid>=0?!move(draft,s.id,n,receive(s.id)):!purchase(draft,s.id,n,q.p))return fail('Impossible de transférer physiquement l’argent.');
    money-=n;if(!money)break;
  }
  if(money)return fail('L’argent n’est plus disponible.');
  ledger.count++;ledger.silverPaid+=Math.max(0,q.paid);ledger.silverReceived+=Math.max(0,-q.paid);ledger.forgone+=q.forgone;
  for(const {good,quantity} of q.selected){const target=quantity>0?ledger.bought:ledger.sold,item=good.pile.item;target[item]=(target[item]??0)+Math.abs(quantity);receipt.lines.push({item,quantity,unitPrice:good.unitPrice});}
  for(const {good,quantity} of q.selectedArt){
    const b=good.packed.building,kind=b.kind;
    if(kind!=='small-sculpture'&&kind!=='large-sculpture'&&kind!=='grand-sculpture'){
      // The telescope (396); schema 654: furniture, televisions and exotic buildings.
      receipt.lines.push(tradePackReceipt654(ledger,b,quantity,good.unitPrice));
      continue;
    }
    if(!b.material||!b.quality||!b.art)return fail('Sculpture invalide.');
    const target=quantity>0?(ledger.artBought??={}):(ledger.artSold??={});target[kind]=(target[kind]??0)+1;
    receipt.lines.push({packedId:b.id,kind,material:b.material as import('./art-rules.ts').ArtMaterial,quality:b.quality,damage:b.damage??0,art:{...b.art},quantity,unitPrice:good.unitPrice});
  }
  if([ledger.count,ledger.silverPaid,ledger.silverReceived,ledger.forgone,...Object.values(ledger.bought),...Object.values(ledger.sold),...Object.values(ledger.artBought??{}),...Object.values(ledger.artSold??{})].some(n=>!Number.isSafeInteger(n)||n<0))return fail('Compteurs du commerce hors limites.');
  if(draft.piles.length>32768||draft.piles.some(p=>p.quantity>ITEM_DEFINITIONS[p.item].stackLimit))return fail('Capacité physique dépassée.');
  for(const {animal,unitPrice} of q.selectedAnimals)receipt.lines.push({animalId:animal.id,species:animal.species,quantity:1,unitPrice});
  for(const g of q.selectedPawns)receipt.lines.push(g.kind==='prisoner'?{prisonerId:g.pawn.id,name:g.pawn.name,quantity:-1,unitPrice:g.unitPrice}:{animalId:g.animal.id,species:g.animal.species,quantity:-1,unitPrice:g.unitPrice});
  for(const g of q.selectedSlaves)receipt.lines.push({slaveId:g.pawn.id,name:g.pawn.name,quantity:1,unitPrice:g.unitPrice});
  ledger.recent.push(receipt);if(ledger.recent.length>80)ledger.recent.shift();
  // Schema 338: Core Faction.Notify_PlayerTraded on the trader's world faction.
  const goodwill=planTradeGoodwill338(w.worldFactions,q.t.worldAffiliation259?.factionId,soldSilver338([
    ...q.selected.filter(l=>l.quantity<0).map(l=>({count:-l.quantity,unitPrice:l.good.unitPrice})),
    ...q.selectedArt.filter(l=>l.quantity<0).map(l=>({count:1,unitPrice:l.good.unitPrice})),...q.selectedPawns.map(g=>({count:1,unitPrice:g.unitPrice}))]),w.schemaVersion);
  w.piles=draft.piles;w.packed=draft.packed;w.nextId=draft.nextId;w.trade=ledger;refreshStock(w);
  recordTale659(w,'TradedWith',[q.p,q.t]);
  for(const {animal} of q.selectedAnimals){
    detachCarrier390(w,animal);adoptAsColonyAnimal(w,animal);animal.path=[];animal.nextDecision=w.tick;
  }
  const group=w.visitors?.groups.find(g=>g.id===q.t.visitor?.group),traderFaction=group?.caravan332?.factionId??q.t.worldAffiliation259?.factionId??undefined;
  for(const g of q.selectedPawns){
    if(g.kind==='prisoner')completePrisonerSale615(w,q.p,g.pawn,traderFaction,group);
    else if(group)completeAnimalSale615(w,q.p,g.animal,group,q.t);
    w.events.push({tick:w.tick,type:'command',message:g.kind==='prisoner'?`${q.p.name} a vendu ${g.pawn.name} à ${q.t.name}.`:`${q.p.name} a vendu un animal de la colonie à ${q.t.name}.`});if(w.events.length>80)w.events.shift();
  }
  // Schema 626: Pawn.PreTraded and GiveSoldThingToPlayer: the slave joins the colony.
  for(const g of q.selectedSlaves){
    if(group)completeSlavePurchase626(w,g.pawn,group);
    w.events.push({tick:w.tick,type:'command',message:`${q.p.name} a acheté ${g.pawn.name} à ${q.t.name} : ${g.pawn.name} rejoint la colonie.`});if(w.events.length>80)w.events.shift();
  }
  delete q.p.trade;q.p.path=[];q.p.state='idle';q.p.planCooldown=0;
  w.events.push({tick:w.tick,type:'command',message:`${q.p.name} a conclu un échange avec ${q.t.name} (${q.paid>=0?q.paid+' argent payé':-q.paid+' argent reçu'}).`});if(w.events.length>80)w.events.shift();
  if(goodwill){w.events.push({tick:w.tick,type:'command',message:applyTradeGoodwill338(goodwill)});if(w.events.length>80)w.events.shift();}
  // Schema 360: TradeDeal.TryExecute ends an Inspired_Trade once a deal is done.
  useInspiration360(w,q.p,'trade');
  return {ok:true};
}

/** Schema 645: TradeDeal.TryExecute in gift mode, then FactionGiftUtility.GiveGift.
 * The given lots reach the trader as sold goods do (a prisoner joins the
 * merchant's group); no silver is paid, the given silver is handed over too.
 * The ledger records trades only: a gift adds no receipt. */
function applyTradeGift645(w:World,c:Extract<TradeCommand,{type:'trade-gift'}>):CommandResult {
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(typeof c.quote!=='string'||!Array.isArray(c.lines)||c.lines.length>128)return fail('Cadeau invalide.');
  const q=quoteTradeGift645(w,c.pawnId,c.traderId,c.lines,c.silver);if(!q.ok)return fail(q.reason);
  if(q.signature!==c.quote)return fail('Le cadeau a changé. Vérifiez de nouveau les biens et la bonne volonté.');
  const draft:World={...w,piles:w.piles.map(p=>({...p,owner:{...p.owner},...copyPileCondition(p)})),packed:q.selectedArt.length?structuredClone(w.packed):w.packed,jobs:w.jobs.map(j=>({...j,escrow:{...j.escrow}}))};
  const carriers=[...(q.stock.carriers??[])],count=w.trade?.count??0;
  const receive=(id:number):Extract<MaterialOwner,{type:'inventory'}>=>{
    const roll=(w.seed^Math.imul(count+1,0x9e3779b1)^Math.imul(id,0x85ebca6b))>>>0;
    return {type:'inventory',pawnId:carriers.length?carriers[roll%carriers.length]!:q.t.id};
  };
  for(const {good,quantity} of q.selected)if(!move(draft,good.pile.id,-quantity,receive(good.pile.id)))return fail('Bien offert indisponible.');
  for(const {good} of q.selectedArt){
    const pack=draft.packed.find(x=>x.building.id===good.packed.building.id);
    if(!pack||pack.owner.type!=='ground')return fail('Sculpture offerte indisponible.');
    assignPileOwner(pack,receive(pack.building.id));
  }
  for(const g of q.selectedPawns){const given=g.kind==='prisoner'?g.pawn:g.animal;
    if(!dropSoldPawnGoods615(draft,given.id,{x:given.x,z:given.z},(id,n,origin)=>purchase(draft,id,n,origin)))return fail('Sol encombré : aucun cadeau n’a été remis.');}
  let money=q.silver;
  for(const s of q.stock.silver){const n=Math.min(money,s.quantity);if(!n)continue;if(!move(draft,s.id,n,receive(s.id)))return fail('Impossible de remettre physiquement l’argent.');money-=n;if(!money)break;}
  if(money)return fail('L’argent n’est plus disponible.');
  if(draft.piles.length>32768||draft.piles.some(p=>p.quantity>ITEM_DEFINITIONS[p.item].stackLimit))return fail('Capacité physique dépassée.');
  w.piles=draft.piles;w.packed=draft.packed;w.nextId=draft.nextId;refreshStock(w);
  const group=w.visitors?.groups.find(g=>g.id===q.t.visitor?.group);
  for(const g of q.selectedPawns){
    if(g.kind==='prisoner')completePrisonerSale615(w,q.p,g.pawn,q.faction.factionId,group);
    else if(group)completeAnimalSale615(w,q.p,g.animal,group,q.t);
  }
  delete q.p.trade;q.p.path=[];q.p.state='idle';q.p.planCooldown=0;
  w.events.push({tick:w.tick,type:'command',message:`${q.p.name} a offert des cadeaux à ${q.t.name} au nom de la colonie (${q.faction.name}).`});if(w.events.length>80)w.events.shift();
  // SendGiftNotAppreciatedMessage: at 100 the gift changes nothing.
  if(q.faction.goodwill===100){w.events.push({tick:w.tick,type:'command',message:`${q.faction.name} accepte le cadeau, mais vos relations sont déjà au plus haut.`});if(w.events.length>80)w.events.shift();}
  tryAffectGoodwill645(w,q.faction.factionId,q.gain,'cadeau',{actors:[q.t.id]});
  return {ok:true};
}
