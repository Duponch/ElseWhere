import {COMMERCIAL_MAX_STOCK,COMMERCIAL_RESTOCK_TICKS,type CivilianPost,type CommercialProduct,type CommercialStockPile} from './commercial-state.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {validCivilianPostShape} from './commercial-post-rules.ts';
import {drawDrugStock398} from './drug-stock-398.ts';
import {COMMERCIAL_GOODS_SCHEMA_631,type PostKind631} from './commercial-goods-631.ts';
import {drawPostGoods631,type PostGood631} from './commercial-stock-631.ts';
import type {ItemId} from './items.ts';
import {COMMERCIAL_ARMS_SCHEMA_636,drawPostArms636,postUnitState636} from './commercial-arms-636.ts';
import {POST_BUYBACK_SCHEMA_642,drawPostExotic642} from './post-buyback-642.ts';
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
function random(state:{rng:number}):number {
  let n=state.rng;n^=n<<13;n^=n>>>17;n^=n<<5;state.rng=n>>>0;return state.rng/0x100000000;
}
/** `kind`: the Core trader kind of the settlement (schema 631); absent means the outlander post. */
export interface CommercialPostStockHeader {seed:number;tick:number;nextId:number;schemaVersion?:number;kind?:PostKind631}
/** Same finite producer as the historical arrival wrapper, with scalar input.
 * Draft refusal commits no identities; no World, map or local owner fabricated. */
export function draftCommercialPostStock(header:CommercialPostStockHeader,old?:CivilianPost):{post:CivilianPost;nextId:number;changed:boolean}|undefined {

  
  if(!integer(header.tick)||!integer(header.nextId,1)||!Number.isInteger(header.seed))return undefined;
  if(old&&!validCivilianPostShape(old,header.tick,header.nextId,header.schemaVersion??185))return undefined;
  if(old&&header.tick-old.stockedAt<=COMMERCIAL_RESTOCK_TICKS)return {post:old!,nextId:header.nextId,changed:false};
  if(old&&!Number.isSafeInteger(old.generation+1))return undefined;
  const state={rng:old?.rng??(((header.seed^0x43a71d9b)>>>0)||1)},stock:CommercialStockPile[]=[];
  let nextId=header.nextId;
  const add=(item:'silver'|CommercialProduct|ItemId,total:number):boolean=>{
    while(total>0){
      if(!integer(nextId,1)||!Number.isSafeInteger(nextId+1)||stock.length>=COMMERCIAL_MAX_STOCK)return false;
      const quantity=Math.min(total,ITEM_DEFINITIONS[item].stackLimit);
      stock.push({id:nextId++,kind:ITEM_DEFINITIONS[item].kind,item,quantity});total-=quantity;
    }
    return true;
  };
  const amount=(min:number,max:number)=>min+Math.floor(random(state)*(max-min+1));
  const goods631=(header.schemaVersion??0)>=COMMERCIAL_GOODS_SCHEMA_631,neolithic=goods631&&header.kind==='neolithic';
  // Core Base_Neolithic_Standard: 3~10 components, no industrial medicine, no luciferium.
  if(!add('silver',amount(800,3000))||!add('component',neolithic?amount(3,10):amount(20,70)))return undefined;
  if(!neolithic&&!add('medicine',amount(25,50)))return undefined;
  let drugs:PostGood631[]=[];
  if(!neolithic&&(header.schemaVersion??0)>=398){
    drugs=drawDrugStock398(()=>random(state),3,4,700,1500);
    const luciferium=drugs.find(def=>def.item==='luciferium');
    if(luciferium&&!add('luciferium',luciferium.quantity))return undefined;
  }
  if(goods631){
    const draw={integer:amount,random:()=>random(state)};
    for(const g of drawPostGoods631(neolithic?'neolithic':'outlander',draw,drugs))if(!add(g.item,g.quantity))return undefined;
  }
  // Schema 636: weapons, garments, armour, implants and artefacts, one pile a unit with its own state.
  if((header.schemaVersion??0)>=COMMERCIAL_ARMS_SCHEMA_636){
    for(const unit of drawPostArms636(neolithic?'neolithic':'outlander',state,header.schemaVersion!)){
      if(!integer(nextId,1)||!Number.isSafeInteger(nextId+1)||stock.length>=COMMERCIAL_MAX_STOCK)return undefined;
      const id=nextId++;
      stock.push({id,kind:ITEM_DEFINITIONS[unit.item].kind,item:unit.item,quantity:1,...postUnitState636(unit.item,unit.quality,header.schemaVersion!,header.seed,id)});
    }
  }
  // Schema 642: the outlander post's ExoticMisc goods, after the units of 636 on the same stream.
  if((header.schemaVersion??0)>=POST_BUYBACK_SCHEMA_642&&!neolithic){
    for(const g of drawPostExotic642(state)){
      if(ITEM_DEFINITIONS[g.item].kind!=='weapon'){if(!add(g.item,g.quantity))return undefined;continue;}
      // A weapon stack keeps one state record; a unit stack limit gives one pile a unit.
      for(let left=g.quantity;left>0;){
        if(!integer(nextId,1)||!Number.isSafeInteger(nextId+1)||stock.length>=COMMERCIAL_MAX_STOCK)return undefined;
        const id=nextId++,quantity=Math.min(left,ITEM_DEFINITIONS[g.item].stackLimit);left-=quantity;
        stock.push({id,kind:'weapon',item:g.item,quantity,...postUnitState636(g.item,'normal',header.schemaVersion!,header.seed,id)});
      }
    }
  }
  const post:CivilianPost={stockedAt:header.tick,rng:state.rng,generation:(old?.generation??0)+1,stock,
    transactions:old?.transactions??0,silverReceived:old?.silverReceived??0,bought:old?{...old.bought}:{medicine:0,component:0},recent:old?structuredClone(old.recent):[],
    ...old?.sold?{sold:{...old.sold},silverPaid:old.silverPaid!}:{},
    ...old?.units654?{units654:{...old.units654}}:{},
    ...old?.sold642?{sold642:{...old.sold642}}:{},
    ...old?.gifts274?{gifts274:structuredClone(old.gifts274)}:{}};
  return {post,nextId,changed:true};

}
