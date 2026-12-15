import {newApparelState} from './apparel-rules.ts';
import {apparelBirthDurability525} from './apparel-durability-525.ts';
import {isUtilityApparel416} from './utility-apparel-content-416.ts';
import {isCorePhysicalSchema297} from './physical-schema-297.ts';
import {generateNovelBook295,generateStudyBook391} from './book-state-295.ts';
import { ITEM_DEFINITIONS,type ItemId } from './items.ts';
import { freshRot } from './food-preservation.ts';
import { tradeCatalogueEntry } from './trade-catalogue.ts';
import { APPAREL,type ApparelItem } from './apparel-definitions.ts';
import {drawPulserStock405} from './psychic-pulser-content-405.ts';
import { orbitalClothing338,orbitalTechHediff338 } from './orbital-trade-338.ts';
import {orbitalTextileStock383,exoticHyperweaveStock383,exoticStock400} from './textile-stock-383.ts';
import {drawDrugStock398} from './drug-stock-398.ts';
import {orbitalArmsStock626,orbitalArtifactStock626,orbitalBeerCount626,isOrbitalArmsKind626} from './orbital-arms-626.ts';
import type { OrbitalKind,OrbitalShip,OrbitalState } from './orbital-state.ts';
import type { MaterialPile,World } from './types.ts';

export const ORBITAL_STOCK:Readonly<Record<OrbitalKind,readonly (readonly [ItemId,number,number])[]>>={
  bulk:[['silver',2000,4000],['component',15,30],['advanced-component',1,2],['steel',500,800],['wood',500,800],['plasteel',100,400],['cloth',200,600],['medicine',20,30],['gold',50,200],['neutroamine',100,200]],
  exotic:[['silver',2000,4000],['component',5,30],['advanced-component',3,8],['plasteel',100,400],['gold',200,400],['neutroamine',100,500],['glitterworld-medicine',5,30]],
  // Schema 626: Orbital_CombatSupplier and Orbital_PirateMerchant SingleDef rows (their other generators follow, in orbital-arms-626.ts).
  combat:[['silver',2000,4000],['component',5,10],['medicine',30,50]],
  pirate:[['silver',2000,4000],['component',5,10],['medicine',5,15],['neutroamine',100,400],['chemfuel',50,200],['chocolate',50,200]],
};
export function orbitalRandom(state:Pick<OrbitalState,'rng'>):number {let n=state.rng;n^=n<<13;n^=n>>>17;n^=n<<5;state.rng=n>>>0;return state.rng/0x100000000;}
/** Core BulkGoods Beer uses a total-price range, including no-stock draws.
 * The product keeps its existing independent orbital random stream. */
export function orbitalBeerCount265(random:number):number {
  return orbitalPriceCount(random,270,12);
}
function orbitalPriceCount(random:number,priceSpan:number,unitPrice:number):number {
  const value=Math.fround(Math.fround(-70+Math.fround(priceSpan*Math.fround(random)))/unitPrice);
  const lo=Math.floor(value),fraction=value-lo;
  return Math.max(0,fraction>.5||fraction===.5&&lo%2!==0?lo+1:lo);
}
export const orbitalBeerCatalogue265=(version:number,kind:OrbitalKind,item:ItemId):boolean=>version>=265&&kind==='bulk'&&item==='beer';
export const orbitalNovelCatalogue295=(version:number,kind:OrbitalKind,item:ItemId):boolean=>(version===295||(version===296||isCorePhysicalSchema297(version)))&&(kind==='bulk'||kind==='exotic')&&item==='novel';
export function orbitalDrugStock398(kind:OrbitalKind,state:Pick<OrbitalState,'rng'>):{item:ItemId;quantity:number}[] {
  const random=()=>orbitalRandom(state);
  // Schema 626: the combat supplier's Drugs category has no count (it only buys); the slave ship sells three to six for 2000~3000.
  if(kind==='combat')return [];
  if(kind==='pirate')return drawDrugStock398(random,3,6,2000,3000);
  return kind==='bulk'?drawDrugStock398(random,2,4,1000,2000):drawDrugStock398(random,3,4,2000,3000);
}
/** Direct supported Core stock only. Every draw and physical identity is once. */
export function orbitalStock(w:World,ship:OrbitalShip,state:Pick<OrbitalState,'rng'>):MaterialPile[] {
  const result:MaterialPile[]=[];
  for(const [item,min,max] of ORBITAL_STOCK[ship.kind]){
    let quantity=min+Math.floor(orbitalRandom(state)*(max-min+1));
    while(quantity){const n=Math.min(quantity,ITEM_DEFINITIONS[item].stackLimit);result.push({id:w.nextId++,item,kind:ITEM_DEFINITIONS[item].kind,quantity:n,owner:{type:'orbital-ship',shipId:ship.id},...freshRot(item,w.tick)});quantity-=n;}
  }
  // Schema 338: Core Orbital_BulkGoods Chemfuel 200~600, right after Neutroamine.
  if(w.schemaVersion>=338&&ship.kind==='bulk'){
    let quantity=200+Math.floor(orbitalRandom(state)*401);
    while(quantity){const n=Math.min(quantity,ITEM_DEFINITIONS.chemfuel.stackLimit);result.push({id:w.nextId++,item:'chemfuel',kind:ITEM_DEFINITIONS.chemfuel.kind,quantity:n,owner:{type:'orbital-ship',shipId:ship.id},...freshRot('chemfuel',w.tick)});quantity-=n;}
  }
  if(w.schemaVersion>=265&&ship.kind==='bulk'){
    if(w.schemaVersion>=394){
      const count=orbitalPriceCount(orbitalRandom(state),170,3);
      if(count)result.push({id:w.nextId++,item:'chocolate',kind:'food',quantity:count,owner:{type:'orbital-ship',shipId:ship.id}});
    }
    let quantity=orbitalBeerCount265(orbitalRandom(state));
    while(quantity>0){const n=Math.min(quantity,ITEM_DEFINITIONS.beer.stackLimit);result.push({id:w.nextId++,item:'beer',kind:'beer',quantity:n,owner:{type:'orbital-ship',shipId:ship.id}});quantity-=n;}
  }
  // New stock only, after every historical draw and identity. Existing ships
  // are never backfilled by loading, quoting or inspecting their old stock.
  if(orbitalNovelCatalogue295(w.schemaVersion,ship.kind,'novel')){
    // createOrbitalShip rejects an overflowing draft without committing its
    // identities or RNG. Keep that ordinary refusal rather than throw late.
    const id=w.nextId++;if(!Number.isSafeInteger(id)||!Number.isSafeInteger(w.nextId))return result;
    const book=generateNovelBook295(id,()=>orbitalRandom(state));
    result.push({id,item:'novel',kind:'book',quantity:1,owner:{type:'orbital-ship',shipId:ship.id},book});
  }
  // Schema 338, after the novel as in Core: bulk BasicClothing/Clothing
  // garments, exotic TechHediff parts (unrepresented defs keep their weight).
  if(w.schemaVersion>=338){
    for(const {item,quality} of ship.kind==='bulk'?orbitalClothing338(state,w.schemaVersion):[])
      result.push({id:w.nextId++,item,kind:'apparel',quantity:1,owner:{type:'orbital-ship',shipId:ship.id},apparel:{quality,...apparelBirthDurability525(item as ApparelItem,w.schemaVersion),material:APPAREL[item as ApparelItem].material,corpseWear284:false}});
    for(const item of ship.kind==='exotic'?orbitalTechHediff338(state,w.schemaVersion):[])
      result.push({id:w.nextId++,item,kind:ITEM_DEFINITIONS[item].kind,quantity:1,owner:{type:'orbital-ship',shipId:ship.id}});
  }
  if(w.schemaVersion>=383&&!isOrbitalArmsKind626(ship.kind)){
    const exotic=ship.kind==='exotic'&&w.schemaVersion>=400?exoticStock400(()=>orbitalRandom(state),true,w.schemaVersion):undefined;
    const stock=ship.kind==='bulk'?orbitalTextileStock383(()=>orbitalRandom(state),w.schemaVersion):[{item:'hyperweave' as const,quantity:exotic?.hyperweave??exoticHyperweaveStock383(()=>orbitalRandom(state),true)}];
    for(const {item,quantity:total} of stock)for(let quantity=total;quantity>0;){const n=Math.min(quantity,ITEM_DEFINITIONS[item].stackLimit);result.push({id:w.nextId++,item,kind:'textile',quantity:n,owner:{type:'orbital-ship',shipId:ship.id}});quantity-=n;}
    for(const {item,quantity} of exotic?.trainers??[])for(let i=0;i<quantity;i++)result.push({id:w.nextId++,item,kind:'neurotrainer',quantity:1,owner:{type:'orbital-ship',shipId:ship.id}});
    if(exotic?.tusks)result.push({id:w.nextId++,item:'elephant-tusk',kind:'weapon',quantity:exotic.tusks,owner:{type:'orbital-ship',shipId:ship.id},weapon:{hitPoints:150,quality:'normal'}});
  }
  if(w.schemaVersion>=391&&(ship.kind==='bulk'||ship.kind==='exotic')){
    const textbookCount=orbitalRandom(state)<.5?1:2;
    for(const item of [...Array<'textbook'>(textbookCount).fill('textbook'),'schematic'] as const){
      const id=w.nextId++;if(!Number.isSafeInteger(id)||!Number.isSafeInteger(w.nextId))return result;
      const book=generateStudyBook391(item,id,()=>orbitalRandom(state),w);
      result.push({id,item,kind:'book',quantity:1,owner:{type:'orbital-ship',shipId:ship.id},book});
    }
  }
  if(w.schemaVersion>=405&&ship.kind==='exotic'){
    const artifacts={rng:((state.rng^0x6c53a405)>>>0)||1};
    for(const item of drawPulserStock405(()=>orbitalRandom(artifacts),2,4,w.schemaVersion))
      result.push({id:w.nextId++,item,kind:ITEM_DEFINITIONS[item].kind,quantity:1,owner:{type:'orbital-ship',shipId:ship.id},
        ...isUtilityApparel416(item)?{apparel:newApparelState(item,undefined,w.schemaVersion)}:{}});
  }
  if(w.schemaVersion>=398)for(const {item,quantity:total} of orbitalDrugStock398(ship.kind,state)){
    const definition=ITEM_DEFINITIONS[item];
    for(let quantity=total;quantity>0;){
      const n=Math.min(quantity,definition.stackLimit);
      result.push({id:w.nextId++,item,kind:definition.kind,quantity:n,owner:{type:'orbital-ship',shipId:ship.id},...freshRot(item,w.tick)});
      quantity-=n;
    }
  }
  // Schema 626, last, in the ship's own stream: what the combat supplier and the slave ship sell beyond the table.
  if(w.schemaVersion>=626&&isOrbitalArmsKind626(ship.kind)){
    if(ship.kind==='pirate'){
      let quantity=orbitalBeerCount626(orbitalRandom(state));
      while(quantity>0){const n=Math.min(quantity,ITEM_DEFINITIONS.beer.stackLimit);result.push({id:w.nextId++,item:'beer',kind:'beer',quantity:n,owner:{type:'orbital-ship',shipId:ship.id}});quantity-=n;}
    }
    result.push(...orbitalArmsStock626(w,ship,state));
    if(ship.kind==='pirate'){
      for(const item of orbitalTechHediff338(state,w.schemaVersion,[-4,5]))result.push({id:w.nextId++,item,kind:ITEM_DEFINITIONS[item].kind,quantity:1,owner:{type:'orbital-ship',shipId:ship.id}});
      for(const item of orbitalArtifactStock626(state,w.schemaVersion))
        result.push({id:w.nextId++,item,kind:ITEM_DEFINITIONS[item].kind,quantity:1,owner:{type:'orbital-ship',shipId:ship.id},
          ...isUtilityApparel416(item)?{apparel:newApparelState(item,undefined,w.schemaVersion)}:{}});
    }
  }
  return result;
}
