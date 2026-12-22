import {caravanObjects587} from './caravan-objects-schema-587.ts';
import {isCoreDrug395} from './core-drugs-395.ts';
import {isIedSchema357,isShellItem357} from './ied-traps-357.ts';
import {isCoreStartingApparel256} from './starting-gear-256.ts';
import {animalContentsOwner256} from './animal-local-contents-256.ts';
import {isTradeAnimal407} from './trader-animals-407.ts';
import { CARRIER_SPECIES_390 } from './visitor-carriers-390.ts';
import { tradeCatalogueEntry } from './trade-catalogue.ts';
import { roundTradeSilver } from './trade-prices.ts';
import {groupCaravanPileMass256} from './group-caravan-mass-256.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { isColonist } from './affiliation.ts';
import { isArtMaterial,isArtRecipe } from './art-rules.ts';
import {validArtProvenance} from './art-provenance-391.ts';
import {isTradedBuilding654,isTraderPacks654,validTradePackReceipt654} from './trader-packs-654.ts';
import { isFurnitureQuality,sculptureMaxHitPoints } from './furniture-stats.ts';
import type { MaterialPile,World } from './types.ts';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(n:unknown,min=0,max=Number.MAX_SAFE_INTEGER):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
const keys=(x:Record<string,unknown>,ks:string[])=>Object.keys(x).every(k=>ks.includes(k));
export function validTradeShape(p:Record<string,unknown>,version:number,w:World):boolean {
  const t=p.trade;if(t===undefined)return true;
  return version>=88&&object(t)&&keys(t,['traderId','phase','startedAt',...version>=657?['dismiss657']:[]])&&(t.dismiss657===undefined||t.dismiss657===true&&t.phase==='approach')&&int(t.traderId,1,w.nextId-1)&&int(t.startedAt,0,w.tick)&&['approach','ready'].includes(String(t.phase));
}
/** Same inventory custodian rule for RAW and a targeted prospective reader.
 * This never validates a ledger or grants source/merchant permission. */
export function validTradeInventoryCustody(w:World,pile:MaterialPile,version:number):boolean {
  if(pile.owner.type!=='inventory')return true;
    const p=w.pawns.find(p=>p.id===('pawnId' in pile.owner?pile.owner.pawnId:-1));
    const scoutRation=version>=171&&!!p&&isColonist(p)&&!p.prisoner&&pile.item==='survival-meal'&&pile.quantity<=3&&pile.foodPoison===undefined;
    const commercialInventory=version>=180&&!!p&&isColonist(p)&&!p.prisoner&&(['silver','medicine','component'].includes(pile.item)||version>=185&&['cloth','muffalo-wool'].includes(pile.item));
    // A cancelled or returned group keeps its real possessions on the local
    // human owner, even after death or a later change of affiliation.
    const groupInventory=version>=196&&!!p&&!Object.hasOwn(p,'mechKind')&&p.health?.body===undefined
      &&(['survival-meal','silver','medicine','component','cloth','muffalo-wool'].includes(pile.item)||version>=395&&isCoreDrug395(pile.item)||version>=250&&pile.item==='pemmican'||version>=253&&(pile.item==='wood'||pile.item==='steel')||version>=256&&(pile.item==='berries'||pile.item==='agave-fruit'));
    const animal=version>=256?animalContentsOwner256(w,('pawnId'in pile.owner?pile.owner.pawnId:-1)):undefined;
    const prospectiveInventory=version>=256&&(animal!==undefined||!!p&&!Object.hasOwn(p,'mechKind')&&p.health?.body===undefined)&&groupCaravanPileMass256(pile,true,version,w)!==undefined;
    // Local merchant inventories can contain wares outside the player's
    // caravan freight catalogue. The same pack species can hold its original
    // inventory after a failed ground deposit, including through its corpse.
    const species=animal?.kind==='animal'?animal.animal.species:animal?.pile.corpse?.species;
    const packWares=version>=390&&species!==undefined&&(CARRIER_SPECIES_390 as readonly string[]).includes(species)
      &&tradeCatalogueEntry(pile.item)!==undefined;
    // Schema 587: a caravan carries corpses and workpieces with their mass.
    return !(!p?.visitor&&!scoutRation&&!commercialInventory&&!groupInventory&&!prospectiveInventory&&!packWares||(pile.kind==='corpse'||pile.kind==='mech-corpse'||pile.kind==='unfinished')&&!(prospectiveInventory&&caravanObjects587(version)));
}
export function validateTrade(w:World,version:number):string[] {
  const errors:string[]=[],claimed=new Set<number>();
  if(version<88)return w.trade!==undefined||w.pawns.some(p=>p.trade)||w.piles.some(p=>p.owner.type==='inventory')?['Legacy save contains trade.']:[];
  for(const p of w.pawns)if(p.trade){
    const t=w.pawns.find(t=>t.id===p.trade!.traderId);
    if(!isColonist(p)||p.prisoner||p.draft||p.jobId!==null||p.haul||p.need||p.ward||p.cooking||p.feed||p.tend||p.rescue||p.equipmentTask||p.research||p.firefighting||p.hunting||p.orders.active!==null||p.orders.queue.length||p.recreation.task||p.mental?.crisis||!t?.visitor||t.visitor.role!=='trader'||claimed.has(t.id))errors.push('Invalid trade contact or reservation.');
    claimed.add(p.trade.traderId);
  }
  for(const pile of w.piles)if(pile.owner.type==='inventory'&&!validTradeInventoryCustody(w,pile,version))errors.push('Invalid inventory ownership.');
  const ledger:unknown=w.trade;if(ledger===undefined)return errors;
  if(!object(ledger)||!keys(ledger,version>=105?['count','silverPaid','silverReceived','forgone','bought','sold','artBought','artSold','recent']:['count','silverPaid','silverReceived','forgone','bought','sold','recent'])||!int(ledger.count,1)||!int(ledger.silverPaid)||!int(ledger.silverReceived)||!int(ledger.forgone)||!object(ledger.bought)||!object(ledger.sold)||!Array.isArray(ledger.recent)||!ledger.recent.length||ledger.recent.length>80||ledger.recent.length!==Math.min(80,ledger.count))return [...errors,'Invalid trade ledger.'];
  for(const totals of [ledger.bought,ledger.sold])for(const [item,n] of Object.entries(totals))if(version<256&&isCoreStartingApparel256(item)||!Object.hasOwn(ITEM_DEFINITIONS,item)||!isIedSchema357(version)&&isShellItem357(item)||version<227&&['hay','kibble'].includes(item)||version<217&&item==='nutrient-paste-meal'||version<206&&item==='neutroamine'||item==='silver'||version<152&&item==='fine-meal'||version<154&&item==='lavish-meal'||version<155&&item==='vegetarian-fine-meal'||version<156&&item==='carnivore-fine-meal'||version<157&&item==='vegetarian-lavish-meal'||version<159&&item==='carnivore-lavish-meal'||version<123&&['gold','plasteel','advanced-component'].includes(item)||version<141&&item==='flak-helmet'||version<148&&['recon-helmet','unfinished-recon-helmet'].includes(item)||!int(n,1))errors.push('Invalid trade item totals.');
  for(const totals of [ledger.artBought,ledger.artSold])if(totals!==undefined){
    if(version<105||!object(totals))errors.push('Invalid art trade totals.');
    else for(const [kind,n] of Object.entries(totals))if(!(isArtRecipe(kind)||version>=396&&kind==='telescope'||isTraderPacks654(version)&&isTradedBuilding654(kind))||!int(n,1))errors.push('Invalid art trade totals.');
  }
  let last=-1,paid=0,received=0,forgone=0;
  const bought:Record<string,number>={},sold:Record<string,number>={},artBought:Record<string,number>={},artSold:Record<string,number>={};
  for(const r of ledger.recent){
    if(!object(r)||!keys(r,['tick','negotiatorId','traderId','silver','forgone','lines'])||!int(r.tick,0,w.tick)||r.tick<last||!int(r.negotiatorId,1,w.nextId-1)||!int(r.traderId,1,w.nextId-1)||r.traderId===r.negotiatorId||!int(r.silver,-Number.MAX_SAFE_INTEGER)||!int(r.forgone)||!Array.isArray(r.lines)||!r.lines.length||r.lines.length>128){errors.push('Invalid trade receipt.');continue;}
    last=r.tick;let balance=0;paid+=Math.max(0,r.silver);received+=Math.max(0,-r.silver);forgone+=r.forgone;
    for(const l of r.lines){
      if(!object(l)){errors.push('Invalid traded line.');continue;}
      if('slaveId' in l){
        // Schema 626: a slave bought from a slaver caravan.
        if(version<626||!keys(l,['slaveId','name','quantity','unitPrice'])||!int(l.slaveId,1,w.nextId-1)||typeof l.name!=='string'||!l.name.trim()||l.name.length>80
          ||l.quantity!==1||typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<.5){errors.push('Invalid bought slave.');continue;}
        balance+=l.unitPrice;
      }else if('prisonerId' in l){
        // Schema 615: a prisoner sold to the merchant.
        if(version<615||!keys(l,['prisonerId','name','quantity','unitPrice'])||!int(l.prisonerId,1,w.nextId-1)||typeof l.name!=='string'||!l.name.trim()||l.name.length>80
          ||l.quantity!==-1||typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<.01){errors.push('Invalid sold prisoner.');continue;}
        balance-=l.unitPrice;
      }else if('animalId' in l){
        // Quantity 1 bought a trader's animal; -1 sold a colony animal (615).
        const sold=l.quantity===-1&&version>=615;
        if(version<407||!keys(l,['animalId','species','quantity','unitPrice'])||!int(l.animalId,1,w.nextId-1)
          ||!isTradeAnimal407(l.species)||l.quantity!==1&&!sold||typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<(sold?.01:.5)){errors.push('Invalid traded animal.');continue;}
        balance+=sold?-l.unitPrice:l.unitPrice;
      }else if('packedId' in l){
        if(l.kind==='telescope'){
          if(version<396||!keys(l,['packedId','kind','damage','quantity','unitPrice'])||!int(l.packedId,1,w.nextId-1)||!int(l.damage,0,74)||l.quantity!==1&&l.quantity!==-1||typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<0){errors.push('Invalid telescope trade receipt.');continue;}
          balance+=l.quantity*l.unitPrice;const total=l.quantity>0?artBought:artSold;total.telescope=(total.telescope??0)+1;
          continue;
        }
        if(!Object.hasOwn(l,'art')){
          // Schema 654: any other packed building, and every one exchanged with a ship.
          if(!validTradePackReceipt654(l,w.nextId,version)){errors.push('Invalid packed building trade receipt.');continue;}
          balance+=Number(l.quantity)*Number(l.unitPrice);const total=Number(l.quantity)>0?artBought:artSold;total[String(l.kind)]=(total[String(l.kind)]??0)+1;
          continue;
        }
        if(version<105||!keys(l,['packedId','kind','material','quality','damage','art','quantity','unitPrice'])||!int(l.packedId,1,w.nextId-1)||!isArtRecipe(l.kind)||!isArtMaterial(l.material,version)||!isFurnitureQuality(l.quality)||!int(l.damage,0)||!(l.damage<sculptureMaxHitPoints(l.kind,l.material,version))||!validArtProvenance(l.art,version,r.tick,w.nextId)||![-1,1].includes(Number(l.quantity))||typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<=0){errors.push('Invalid traded sculpture line.');continue;}
        balance+=Number(l.quantity)*l.unitPrice;const total=Number(l.quantity)>0?artBought:artSold;total[l.kind]=(total[l.kind]??0)+1;
      }else{
        if(version<256&&isCoreStartingApparel256(l.item)||!keys(l,['item','quantity','unitPrice'])||typeof l.item!=='string'||!Object.hasOwn(ITEM_DEFINITIONS,l.item)||!isIedSchema357(version)&&isShellItem357(l.item)||version<217&&l.item==='nutrient-paste-meal'||version<206&&l.item==='neutroamine'||l.item==='silver'||version<152&&l.item==='fine-meal'||version<154&&l.item==='lavish-meal'||version<155&&l.item==='vegetarian-fine-meal'||version<156&&l.item==='carnivore-fine-meal'||version<157&&l.item==='vegetarian-lavish-meal'||version<159&&l.item==='carnivore-lavish-meal'||version<123&&['gold','plasteel','advanced-component'].includes(l.item)||version<141&&l.item==='flak-helmet'||version<148&&['recon-helmet','unfinished-recon-helmet'].includes(l.item)||!int(l.quantity,-250000,250000)||l.quantity===0||typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<=0){errors.push('Invalid traded line.');continue;}
        balance+=l.quantity*l.unitPrice;const total=l.quantity>0?bought:sold;total[l.item]=(total[l.item]??0)+Math.abs(l.quantity);
      }
    }
    if(!Number.isSafeInteger(Math.round(balance))||roundTradeSilver(balance)!==r.silver-r.forgone||r.forgone>0&&r.silver>0)errors.push('Inconsistent trade receipt balance.');
  }
  const artBoughtTotals=object(ledger.artBought)?ledger.artBought:{},artSoldTotals=object(ledger.artSold)?ledger.artSold:{};
  if(ledger.count<=80&&(paid!==ledger.silverPaid||received!==ledger.silverReceived||forgone!==ledger.forgone||JSON.stringify(Object.entries(bought).sort())!==JSON.stringify(Object.entries(ledger.bought).sort())||JSON.stringify(Object.entries(sold).sort())!==JSON.stringify(Object.entries(ledger.sold).sort())||JSON.stringify(Object.entries(artBought).sort())!==JSON.stringify(Object.entries(artBoughtTotals).sort())||JSON.stringify(Object.entries(artSold).sort())!==JSON.stringify(Object.entries(artSoldTotals).sort())))errors.push('Trade totals disagree with complete history.');
  if(paid>ledger.silverPaid||received>ledger.silverReceived||forgone>ledger.forgone||Object.entries(bought).some(([k,n])=>n>Number((ledger.bought as Record<string,number>)[k]??0))||Object.entries(sold).some(([k,n])=>n>Number((ledger.sold as Record<string,number>)[k]??0))||Object.entries(artBought).some(([k,n])=>n>Number(artBoughtTotals[k]??0))||Object.entries(artSold).some(([k,n])=>n>Number(artSoldTotals[k]??0)))errors.push('Trade history exceeds cumulative totals.');
  return errors;
}
