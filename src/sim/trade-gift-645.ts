import {isDiplomacy645,playerRelation645} from './diplomacy-645.ts';
import {diplomaticGiftGainFromBase274} from './diplomatic-gift-value-274.ts';
import {tradingAtContact} from './trade-contact.ts';
import {quoteTrade,tradeGoods,type PackedTradeGood,type TradeGood} from './trade-goods.ts';
import {initialWorldGoodwill256} from './world-faction-catalog.ts';
import type {PawnTradeGood615} from './pawn-trade-615.ts';
import type {TradeLine} from './trade-state.ts';
import type {Pawn,World} from './types.ts';

/** Schema 645: Dialog_Trade's gift mode (TradeSession.giftMode). The player
 * only gives: goods, art, prisoners, animals and silver go to the trader as
 * in a sale, nothing is paid, and the faction gains
 * FactionGiftUtility.GetGoodwillChange: the sum over the given lines of
 * count × sell price / 40 (a prisoner of the trader's own faction counts
 * twice), passed through the gift curve of the relation and capped at 200.
 * A gift is no trade: no trade goodwill, and an inspired trade is kept. */
const f32=Math.fround;
export interface GiftFaction645 {factionId:number;name:string;goodwill:number}
/** Dialog_Trade shows the gift button for a trader of a faction that is not
 * a permanent enemy. */
export function giftFaction645(w:World,t:Pawn):GiftFaction645|undefined {
 if(!isDiplomacy645(w.schemaVersion))return;
 const r=w.worldFactions,group=w.visitors?.groups.find(g=>g.id===t.visitor?.group),id=group?.caravan332?.factionId??t.worldAffiliation259?.factionId;
 const faction=r&&id!=null?r.factions.find(f=>f.id===id):undefined,player=r?.factions.find(f=>f.id===r.playerFactionId);
 if(!r||!faction||!player||faction===player||faction.hidden||initialWorldGoodwill256(player.def,faction.def)===-100)return;
 const rel=playerRelation645(r,faction.id);if(!rel)return;
 return {factionId:faction.id,name:faction.name,goodwill:rel.goodwill};
}
export type GiftQuote645={ok:false;reason:string}|{ok:true;p:Pawn;t:Pawn;faction:GiftFaction645;stock:ReturnType<typeof tradeGoods>;
 selected:{good:TradeGood;quantity:number}[];selectedArt:{good:PackedTradeGood;quantity:1|-1}[];selectedPawns:PawnTradeGood615[];silver:number;gain:number;signature:string};
export function quoteTradeGift645(w:World,pawnId:number,traderId:number,lines:TradeLine[],silver:number):GiftQuote645 {
 const reject=(reason:string):GiftQuote645=>({ok:false,reason});
 const p=w.pawns.find(p=>p.id===pawnId),t=w.pawns.find(p=>p.id===traderId);
 if(!p||!t||!tradingAtContact(w,p,t))return reject('Le négociateur doit rejoindre le marchand et rester disponible.');
 const faction=giftFaction645(w,t);if(!faction)return reject('Ce marchand n’appartient à aucune faction qui accepte des cadeaux.');
 if(!Array.isArray(lines)||!Number.isSafeInteger(silver)||silver<0||silver>250000)return reject('Cadeau invalide.');
 if(lines.some(l=>!l||l.quantity>=0))return reject('Un cadeau ne contient que des biens donnés par la colonie.');
 if(!lines.length&&!silver)return reject('Choisissez ce que vous offrez.');
 let stock:ReturnType<typeof tradeGoods>,selected:{good:TradeGood;quantity:number}[]=[],selectedArt:{good:PackedTradeGood;quantity:1|-1}[]=[],selectedPawns:PawnTradeGood615[]=[];
 if(lines.length){
  const q=quoteTrade(w,pawnId,traderId,lines);if(!q.ok)return reject(q.reason);
  stock=q.stock;selected=q.selected;selectedArt=q.selectedArt;selectedPawns=q.selectedPawns;
 }else stock=tradeGoods(w,p,t);
 const held=stock.silver.reduce((n,s)=>n+s.quantity,0);
 if(silver>held)return reject('La colonie ne dispose pas d’autant d’argent accessible.');
 // GetBaseGoodwillChange per tradeable, summed in Float32.
 let base=0;
 const add=(count:number,price:number,factor=1)=>{base=f32(base+f32(f32(f32(f32(price)*f32(count))*factor)/40));};
 for(const {good,quantity} of selected)add(-quantity,good.unitPrice);
 for(const {good} of selectedArt)add(1,good.unitPrice);
 for(const g of selectedPawns)add(1,g.unitPrice,g.kind==='prisoner'&&g.pawn.worldAffiliation259?.factionId===faction.factionId?2:1);
 if(silver)add(silver,1);
 const gain=diplomaticGiftGainFromBase274(faction.goodwill,base);
 const signature=JSON.stringify(['gift645',pawnId,traderId,t.visitor?.group,faction.factionId,faction.goodwill,
  selected.map(({good:g,quantity})=>[g.pile.id,g.pile.item,g.available,quantity,g.unitPrice,g.pile.owner]),
  selectedArt.map(({good:g})=>[g.packed.building.id,g.unitPrice]),selectedPawns.map(g=>g.kind==='prisoner'?['prisoner',g.pawn.id,g.unitPrice]:['animal',g.animal.id,g.unitPrice]),
  silver,stock.silver.map(s=>[s.id,s.quantity]),gain]);
 return {ok:true,p,t,faction,stock,selected,selectedArt,selectedPawns,silver,gain,signature};
}
