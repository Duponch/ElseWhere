import { animalById379 } from './animal-identity-directory-379.ts';
import { attachGeneratedAnimalGrowth256 } from './animal-growth-runtime-256.ts';
import { adultAgeTicks } from './animal-life.ts';
import { animalSpecies } from './animal-species.ts';
import { duckPhysicalOwnerCount256 } from './duck-flyer-runtime-256.ts';
import { humanById379 } from './human-roster-379.ts';
import { filterPileEntries } from './pile-identity-directory.ts';
import { processCarrierBreach390, visitorBreachPlan390 } from './visitor-digging-390.ts';
import { visitorAtEdge } from './visitor-navigation.ts';
import { moveAnimal, type AnimalNavigationReader } from './wildlife-navigation.ts';
import { MAX_WILDLIFE, type WildAnimal } from './wildlife-state.ts';
import type { PackedFurniture } from './furniture-rules.ts';
import type { CaravanFamily332 } from './trader-caravans-332.ts';
import type { Cell, MaterialPile, Pawn, World } from './types.ts';
import type { VisitorGroup } from './visitor-state.ts';

export const MAX_CARRIERS_390=32;
export const CARRIER_SPECIES_390=['muffalo','dromedary','alpaca','elephant'] as const;
type CarrierSpecies=typeof CARRIER_SPECIES_390[number];
export interface CarrierDeparture390 {
  group:number;
  tick:number;
  animalId:number;
  species:WildAnimal['species'];
  forSale407?:true;
  items:MaterialPile[];
  packed?:PackedFurniture[];
}

const BIOME_CARRIERS:Record<string,readonly CarrierSpecies[]>={
  'boreal-forest':['muffalo'], tundra:['muffalo'], 'cold-bog':['muffalo'], 'ice-sheet':['muffalo'], 'sea-ice':['muffalo'],
  'temperate-forest':['muffalo','alpaca'], 'temperate-swamp':['muffalo','alpaca'],
  'tropical-rainforest':['muffalo','elephant','alpaca'], 'tropical-swamp':['muffalo','elephant','alpaca'],
  'arid-shrubland':CARRIER_SPECIES_390, desert:['muffalo','dromedary'], 'extreme-desert':['muffalo','dromedary'],
};
export function carrierSpecies390(w:World,family:CaravanFamily332,draw:()=>number):CarrierSpecies|undefined {
  const biome=w.site?.revision===3?w.site.biome:w.wildlife?.population?.biome??'temperate-forest';
  const allowed=BIOME_CARRIERS[biome]??[];
  const weights:Record<CarrierSpecies,number>={muffalo:6,dromedary:5,alpaca:family==='tribe'?2.5:2,elephant:family==='tribe'?2:1};
  let ticket=draw()*allowed.reduce((sum,species)=>sum+weights[species],0);
  return allowed.find(species=>(ticket-=weights[species])<0);
}

/** Non-pawn wares, shuffled once, one opening stack per animal. */
export function planCarriers390(w:World,species:CarrierSpecies,group:number,nextId:number,sites:Cell[],parking:Cell[],stock:MaterialPile[],draw:()=>number):WildAnimal[]|null {
  if(!carrierCapacity390(w,sites.length))return null;
  const profile=animalSpecies(species);
  const animals=sites.map((cell,i):WildAnimal=>{
    const animal:WildAnimal={...cell,id:nextId+i,species,sex:draw()<.5?'female':'male',ageTicks:adultAgeTicks(species),
      food:profile.nutrition,rest:1,state:'idle',path:[],nextDecision:w.tick,traderCarrier390:{group,parking:parking[i]!}};
    attachGeneratedAnimalGrowth256(animal,w.tick*10,w.schemaVersion);
    return animal;
  });
  const shuffled=stock.slice();
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(draw()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j]!,shuffled[i]!];
  }
  for(let i=0;i<shuffled.length;i++){
    const carrier=animals[i<animals.length?i:Math.floor(draw()*animals.length)]!;
    shuffled[i]!.owner={type:'inventory',pawnId:carrier.id};
  }
  return animals;
}

export function carrierCapacity390(w:World,count:number):boolean {
  const visitors=w.visitors;
  return visitors?.profile==='cassandra-visitors-v1'&&duckPhysicalOwnerCount256(w)+count<=MAX_WILDLIFE
    &&(visitors.carrierDepartures390?.length??0)+visitors.groups.reduce((n,g)=>n+(g.carrierIds390?.length??0),0)+count<=w.width*w.height;
}

export function admitCarriers390(w:World,animals:WildAnimal[]):void {
  w.wildlife??={profile:'temperate-hares-v1',rng:((w.seed^0x390ca77)>>>0)||1,animals:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};
  w.wildlife.animals.push(...animals);
}

export function caravanTradeHolders390(w:World,trader:Pawn,g:VisitorGroup|undefined):Set<number> {
  const ids=new Set([trader.id]);
  for(const id of g?.carrierIds390??[]){
    const animal=animalById379(w,id);
    if(animal?.traderCarrier390?.group===g!.id&&!animal.traderCarrier390.forSale407&&animal.state!=='dead'&&animal.state!=='downed')ids.add(id);
  }
  return ids;
}

export function detachCarrier390(w:World,a:WildAnimal,lost=false):void {
  const g=w.visitors?.groups.find(g=>g.id===a.traderCarrier390?.group);
  delete a.traderCarrier390;
  if(!g?.carrierIds390)return;
  const index=g.carrierIds390.indexOf(a.id);
  if(index>=0){
    g.carrierIds390.splice(index,1);
    if(lost)g.carrierLosses390=(g.carrierLosses390??0)+1;
  }
  if(!g.carrierIds390.length)delete g.carrierIds390;
}

/** Only the caravan duty owns this path. Health, fire and panic keep priority. */
export function processCarrier390(w:World,a:WildAnimal,getNav:AnimalNavigationReader,moving:number,takeSearch:()=>boolean,depart:()=>void):void {
  const duty=a.traderCarrier390!,g=w.visitors!.groups.find(g=>g.id===duty.group);
  if(!g){delete a.traderCarrier390;return;}
  if(a.flee)return;
  if(g.phase==='leaving'&&visitorAtEdge(w,a)){depart();return;}

  if(duty.dig){
    if(g.digExit390&&processCarrierBreach390(w,a,duty.dig,getNav,moving,takeSearch))return;
    delete duty.dig;
    a.path=[];
  }

  const exit=g.lord389?.exit;
  const pathGoal=a.path.at(-1);
  if(g.phase==='leaving'&&pathGoal&&pathGoal.x===duty.parking.x&&pathGoal.z===duty.parking.z)a.path=[];
  const reached=a.x===duty.parking.x&&a.z===duty.parking.z;
  if(!a.path.length&&(g.phase==='leaving'||!reached)&&w.tick>=a.nextDecision&&takeSearch()){
    if(g.phase==='leaving'){
      let leader:Pawn|undefined;
      if(!g.digExit390&&g.lord389?.duty!=='exit-fighting')for(const id of g.members){
        const person=humanById379(w.pawns,id);
        if(person?.visitor?.role==='trader'&&person.state!=='dead'&&person.state!=='downed'){leader=person;break;}
      }
      if(leader&&!visitorAtEdge(w,leader)){
        const outside=(a.x-leader.x)**2+(a.z-leader.z)**2>25;
        a.path=outside?getNav(a).route(a,[leader])??[]:[];
        a.nextDecision=w.tick+(outside?10:5);
      }else{
        const nav=getNav(a);
        const common=exit&&nav.route(a,[exit]);
        a.path=common??nav.thermalRefugeRoute(a,i=>i<w.width||i>=w.width*(w.height-1)||i%w.width===0||i%w.width===w.width-1)??[];
        if(!a.path.length&&g.digExit390){
          const plan=visitorBreachPlan390(w,a,nav.blockedGrid());
          if(plan)duty.dig=plan;
        }
        a.nextDecision=w.tick+(a.path.length?1:20);
      }
    }else if(!reached){
      a.path=getNav(a).route(a,[duty.parking])??[];
      a.nextDecision=w.tick+(a.path.length?1:20);
    }
  }
  if(a.path.length){
    const nav=getNav(a);
    moveAnimal(w,a,nav.step,moving,nav.geometry,g.phase==='leaving');
  }else a.state='idle';
}

/** Cross the map boundary with the same inventory identities and conditions. */
export function finishCarrierDepartures390(w:World,departures:ReadonlySet<number>):void {
  if(!departures.size)return;
  const s=w.visitors;
  if(s?.profile!=='cassandra-visitors-v1')return;
  // Same map-bound history budget as the original visitor departure ledger.
  if((s.carrierDepartures390?.length??0)+departures.size>w.width*w.height)return;
  const receipts=new Map<number,CarrierDeparture390>();
  for(const id of departures){
    const a=animalById379(w,id);
    if(!a?.traderCarrier390)continue;
    receipts.set(id,{group:a.traderCarrier390.group,tick:w.tick,animalId:id,species:a.species,items:[],...a.traderCarrier390.forSale407?{forSale407:true}:{}});
    detachCarrier390(w,a);
  }
  if(!receipts.size)return;
  w.piles=filterPileEntries(w.piles,pile=>{
    const receipt=pile.owner.type==='inventory'?receipts.get(pile.owner.pawnId):undefined;
    if(!receipt)return true;
    receipt.items.push(pile);return false;
  });
  w.packed=w.packed.filter(pack=>{
    const receipt=pack.owner.type==='inventory'?receipts.get(pack.owner.pawnId):undefined;
    if(!receipt)return true;
    (receipt.packed??=[]).push(pack);return false;
  });
  (s.carrierDepartures390??=[]).push(...receipts.values());
  w.wildlife!.animals=w.wildlife!.animals.filter(a=>!receipts.has(a.id));
  if(w.hunting)w.hunting.targets=w.hunting.targets.filter(id=>!receipts.has(id));
  s.groups=s.groups.filter(g=>g.members.length||g.carrierIds390?.length);
}
