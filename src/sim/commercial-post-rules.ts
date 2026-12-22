import {isSchema274OrLater} from './schema-compatibility-257.ts';
import { emptyCommercialTextiles,isCommercialProduct,isCommercialTextile,type CommercialTextileTotals,COMMERCIAL_MAX_STOCK,COMMERCIAL_RECEIPTS,type CivilianPost,type CommercialStockPile } from './commercial-state.ts';
import { ITEM_DEFINITIONS } from './items.ts';
import { pileMaxHp } from './thing-damage-rules.ts';
import type { World } from './types.ts';
import {validCommercialGifts274} from './group-gift-state-274.ts';
import {COMMERCIAL_GOODS_SCHEMA_631,goodsTotal631,validGoods631} from './commercial-goods-631.ts';
import {COMMERCIAL_ARMS_SCHEMA_636,isPostArm636} from './commercial-arms-636.ts';
import {validWeaponShape} from './equipment-save.ts';
import {validApparelShape} from './apparel-save.ts';
import {POST_BUYBACK_SCHEMA_642,isPostBuyback642} from './post-buyback-642.ts';
import {isPostBook654,isPostExtras654,postExtraIds654,validPostExtras654,type PostUnits654} from './post-extras-state-654.ts';
import {validBookState391} from './book-state-295.ts';
/** Schema 642: a post's stock and ledgers may also hold what it bought from caravans. */
const stockGood642=(version:number)=>isPostExtras654(version)?(item:string)=>isPostArm636(item)||isPostBuyback642(item)||isPostBook654(item):version>=POST_BUYBACK_SCHEMA_642?(item:string)=>isPostArm636(item)||isPostBuyback642(item):isPostArm636;
/** Schema 654: a caravan also sells its books. */
const soldGood642=(version:number)=>isPostExtras654(version)?(item:unknown)=>isPostBuyback642(item)||isPostBook654(item):isPostBuyback642;
/** Schema 654: a receipt that exchanged a building, a person or an animal. */
const validUnits654=(v:Record<string,unknown>,version:number):boolean=>!Object.hasOwn(v,'units654')||isPostExtras654(version)&&integer(v.units654,1,100000);
const validBook654=(v:Record<string,unknown>,version:number):boolean=>isPostExtras654(version)&&isPostBook654(v.item)?v.quantity===1&&validBookState391(v.book,v.item,version):!Object.hasOwn(v,'book');
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Record<string,unknown>,allowed:readonly string[]):boolean=>Object.keys(v).every(k=>allowed.includes(k));
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const validLuciferium=(v:Record<string,unknown>,version:number):boolean=>!Object.hasOwn(v,'luciferium')||version>=398&&integer(v.luciferium,1);
/** Schema 631: `goods631` is a record of purchased goods, absent when empty. */
const validGoodsField=(v:Record<string,unknown>,version:number):boolean=>!Object.hasOwn(v,'goods631')||version>=COMMERCIAL_GOODS_SCHEMA_631&&validGoods631(v.goods631,false,version>=COMMERCIAL_ARMS_SCHEMA_636?stockGood642(version):undefined);
const validSold642=(v:Record<string,unknown>,version:number):boolean=>!Object.hasOwn(v,'sold642')||version>=POST_BUYBACK_SCHEMA_642&&validGoods631(v.sold642,false,soldGood642(version));
/** Schema 636: a post unit with a state carries exactly its weapon or apparel record, valid as on the ground. */
function validUnitState636(v:Record<string,unknown>,version:number,tick:number,nextId:number):boolean {
  if(version<COMMERCIAL_ARMS_SCHEMA_636||!stockGood642(version)(v.item as string))return v.weapon===undefined&&v.apparel===undefined;
  const pile={...v,owner:{type:'ground',x:0,z:0}};
  return v.kind==='weapon'?v.apparel===undefined&&validWeaponShape(pile,version,nextId,tick):v.kind==='apparel'?v.weapon===undefined&&validApparelShape(pile,version):v.weapon===undefined&&v.apparel===undefined;
}
/** More than any one stock generation can hold of a textile the post generates (cloth 600 + a 800-silver category draw). */
const GENERATED_TEXTILE_MAX_631=2000;
const reject=(reason:string)=>({ok:false as const,reason});
const textileTotals=(v:unknown):v is CommercialTextileTotals=>object(v)&&keys(v,['cloth','muffalo-wool'])&&integer(v.cloth)&&integer(v['muffalo-wool']);

/** Shape-only check for transport and the bounded stock. No map/registry scan. */
export function validCivilianPostShape(value:unknown,tick:number,nextId=Number.MAX_SAFE_INTEGER,version=185):value is CivilianPost {
  if(!object(value)||!keys(value,['stockedAt','rng','generation','stock','transactions','silverReceived','bought','recent',...version>=185?['sold','silverPaid']:[],...isSchema274OrLater(version)?['gifts274']:[],...version>=POST_BUYBACK_SCHEMA_642?['sold642']:[],...isPostExtras654(version)?['packed654','pawns654','units654']:[]])
    ||!integer(value.stockedAt,0,tick)||!integer(value.rng,1,0xffffffff)||!integer(value.generation,1)
    ||!integer(value.transactions)||!integer(value.silverReceived)||!object(value.bought)||!keys(value.bought,['medicine','component','luciferium',...version>=COMMERCIAL_GOODS_SCHEMA_631?['goods631']:[]])||!validLuciferium(value.bought,version)||!validGoodsField(value.bought,version)
    ||!integer(value.bought.medicine)||!integer(value.bought.component)||!Array.isArray(value.stock)||!value.stock.length||value.stock.length>COMMERCIAL_MAX_STOCK
    ||!Array.isArray(value.recent)||value.recent.length!==Math.min(value.transactions,COMMERCIAL_RECEIPTS))return false;
  if(Object.hasOwn(value,'gifts274')&&!validCommercialGifts274(value.gifts274,version,tick,nextId))return false;
  const gifts=value.gifts274 as CivilianPost['gifts274'];
  const sales=Object.hasOwn(value,'sold')||Object.hasOwn(value,'silverPaid');
  if(!validSold642(value,version)||Object.hasOwn(value,'sold642')&&!sales)return false;
  if(sales&&(!textileTotals(value.sold)||!integer(value.silverPaid,1)||value.sold.cloth+value.sold['muffalo-wool']===0&&!Object.hasOwn(value,'sold642')&&!(value.units654 as PostUnits654|undefined)?.sold))return false;
  const ids=new Set<number>(),stockTextiles=emptyCommercialTextiles();
  for(const v of value.stock){
    if(!object(v)||!keys(v,['id','kind','item','quantity','damage',...version>=COMMERCIAL_ARMS_SCHEMA_636?['weapon','apparel']:[],...isPostExtras654(version)?['book']:[]])||!integer(v.id,1,nextId-1)||ids.has(v.id)
      ||!(v.item==='silver'||isCommercialProduct(v.item,version)||version>=185&&isCommercialTextile(v.item)||version>=POST_BUYBACK_SCHEMA_642&&isPostBuyback642(v.item)||isPostExtras654(version)&&isPostBook654(v.item))||v.kind!==ITEM_DEFINITIONS[v.item].kind||!integer(v.quantity,1,ITEM_DEFINITIONS[v.item].stackLimit)||!validUnitState636(v,version,tick,nextId)||!validBook654(v,version))return false;
    ids.add(v.id);
    if(isCommercialTextile(v.item))stockTextiles[v.item]+=v.quantity;
    if(v.damage!==undefined&&(!integer(v.damage,1)||v.damage>=pileMaxHp(v as unknown as CommercialStockPile,Math.max(version,193))))return false;
  }
  if(!validPostExtras654(value,tick,nextId,version,ids))return false;
  const units={bought:0,sold:0};
  let last=-1,silver=0,medicine=0,component=0,luciferium=0,silverPaid=0;const goods:Record<string,number>={},sold642:Record<string,number>={};const sold=emptyCommercialTextiles(),generationSold=emptyCommercialTextiles();
  for(const r of value.recent){
    if(!object(r)||!keys(r,['tick','pawnId','silver','medicine','component','luciferium',...version>=185?['sold']:[],...version>=COMMERCIAL_GOODS_SCHEMA_631?['goods631']:[],...version>=POST_BUYBACK_SCHEMA_642?['sold642']:[],...isPostExtras654(version)?['units654']:[]])||!integer(r.tick,0,tick)||r.tick<last||!integer(r.pawnId,1,nextId-1)
      ||!integer(r.silver,1)||!integer(r.medicine)||!integer(r.component)||!validLuciferium(r,version)||!validGoodsField(r,version)||!validSold642(r,version)||Object.hasOwn(r,'sold642')&&!Object.hasOwn(r,'sold')||!validUnits654(r,version))return false;
    const doses=Number(r.luciferium??0),receiptGoods=goodsTotal631(r.goods631 as never),exchanged=Number(r.units654??0);
    last=r.tick;
    if(Object.hasOwn(r,'sold')){
      if(!sales||!textileTotals(r.sold)||!r.sold.cloth&&!r.sold['muffalo-wool']&&!Object.hasOwn(r,'sold642')&&!exchanged||r.medicine!==0||r.component!==0||doses!==0||receiptGoods!==0)return false;
      for(const [item,n] of Object.entries(r.sold642??{}))sold642[item]=(sold642[item]??0)+Number(n);
      units.sold+=exchanged;silverPaid+=r.silver;sold.cloth+=r.sold.cloth;sold['muffalo-wool']+=r.sold['muffalo-wool'];
      if(r.tick>=value.stockedAt){generationSold.cloth+=r.sold.cloth;generationSold['muffalo-wool']+=r.sold['muffalo-wool'];}
    }else{
      if(r.medicine+r.component+doses+receiptGoods+exchanged===0)return false;
      units.bought+=exchanged;
      silver+=r.silver;medicine+=r.medicine;component+=r.component;luciferium+=doses;
      for(const [item,n] of Object.entries(r.goods631??{}))goods[item]=(goods[item]??0)+Number(n);
    }
  }
  const accumulatedSold=sales?value.sold as CommercialTextileTotals:emptyCommercialTextiles(),paid=sales?value.silverPaid as number:0;
  // Sold textiles stay in this stock until the next generation. Lifetime
  // counters bound it above; retained receipts from this generation bound it
  // below, even after older receipts have fallen out of the finite ledger.
  for(const item of ['cloth','muffalo-wool'] as const){
    // Schema 631: the post generates cloth and wool itself and sells them back, so the stock may exceed what was sold by one generation and fall short of it by what was bought.
    const v631=version>=COMMERCIAL_GOODS_SCHEMA_631,bought631=BigInt((value.bought as {goods631?:Record<string,number>}).goods631?.[item]??0);
    const upper=BigInt(accumulatedSold[item])+BigInt(gifts?.totals[item]??0)+(v631?BigInt(GENERATED_TEXTILE_MAX_631):0n),giftMinimum=gifts?.recent.filter(r=>r.tick>=Number(value.stockedAt)).reduce((n,r)=>n+BigInt(r.totals[item]),0n)??0n;
    const lower=BigInt(generationSold[item])+giftMinimum-(v631?bought631:0n);
    if(BigInt(stockTextiles[item])>upper||BigInt(stockTextiles[item])<(lower>0n?lower:0n))return false;
  }
  const boughtDoses=Number(value.bought.luciferium??0),lifetimeGoods=(value.bought as {goods631?:Record<string,number>}).goods631??{};
  for(const [item,n] of Object.entries(goods))if(n>Number(lifetimeGoods[item]??0))return false;
  // Schema 642: retained sale receipts never exceed the lifetime goods bought from caravans, and match them while none has fallen out.
  const lifetimeSold642=(value as {sold642?:Record<string,number>}).sold642??{};
  for(const [item,n] of Object.entries(sold642))if(n>Number(lifetimeSold642[item]??0))return false;
  if(value.transactions<=COMMERCIAL_RECEIPTS&&JSON.stringify(Object.entries(sold642).sort())!==JSON.stringify(Object.entries(lifetimeSold642).sort()))return false;
  // Schema 654: the same bounds for the units, exact while no receipt has fallen out.
  const lifetimeUnits=(value.units654 as PostUnits654|undefined)??{bought:0,sold:0};
  if(units.bought>lifetimeUnits.bought||units.sold>lifetimeUnits.sold||value.transactions<=COMMERCIAL_RECEIPTS&&(units.bought!==lifetimeUnits.bought||units.sold!==lifetimeUnits.sold))return false;
  if(![silver,medicine,component,luciferium,silverPaid,sold.cloth,sold['muffalo-wool']].every(Number.isSafeInteger)||silver>value.silverReceived||medicine>value.bought.medicine||component>value.bought.component||luciferium>boughtDoses
    ||silverPaid>paid||sold.cloth>accumulatedSold.cloth||sold['muffalo-wool']>accumulatedSold['muffalo-wool'])return false;
  if(value.transactions<=COMMERCIAL_RECEIPTS&&(JSON.stringify(Object.entries(goods).sort())!==JSON.stringify(Object.entries(lifetimeGoods).sort())||silver!==value.silverReceived||medicine!==value.bought.medicine||component!==value.bought.component||luciferium!==boughtDoses
    ||silverPaid!==paid||sold.cloth!==accumulatedSold.cloth||sold['muffalo-wool']!==accumulatedSold['muffalo-wool']))return false;
  return value.transactions!==0||value.silverReceived===0&&value.bought.medicine===0&&value.bought.component===0&&boughtDoses===0&&!Object.hasOwn(value.bought,'goods631');
}
/** Registers only this container's item identities in the caller's global set. */
export function validateCivilianPost(w:Pick<World,'tick'|'nextId'|'civilianPost'>,version:number,ids?:Set<number>):string[] {
  const post=w.civilianPost;if(post===undefined)return [];
  if(version<180||!validCivilianPostShape(post,w.tick,w.nextId,version))return ['Invalid civilian commercial post.'];
  const errors:string[]=[];
  if(ids)for(const id of [...post.stock.map(p=>p.id),...postExtraIds654(post)]){if(ids.has(id))errors.push('Duplicate civilian post identity.');else ids.add(id);}
  return errors;
}
