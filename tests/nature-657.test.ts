/** Wild animals that leave the map, pens and their food (Core 1.6.4871
 * ThinkTreeDefs Animal.xml, WorkGiver_RebalanceAnimalsInPens,
 * PenFoodCalculator). Prepared yards, then the real game transitions. */
import {expect,test} from 'vitest';
import {createWorld,stepWorld} from '../src/sim/engine.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {TAMENESS_DECAY} from '../src/sim/animal-handling.ts';
import {rebalanceWanted} from '../src/sim/animal-leading.ts';
import {adultAgeTicks,animalNutritionMax} from '../src/sim/animal-life.ts';
import {invalidateAnimalPens,penRegion} from '../src/sim/animal-pens.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {balancedPen,currentPen,penBalance} from '../src/sim/pen-balance.ts';
import {adultFoodPerDay,pastureNutritionPerDay,penCapacity,penFood} from '../src/sim/pen-food.ts';
import {animalFoods,animalMealTarget} from '../src/sim/wildlife-food.ts';
import {grazingResult,plantNutrition} from '../src/sim/biome-flora.ts';
import {readAnimalPenAlerts} from '../src/ui/core-animal-alerts.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {seasonalTemperature} from '../src/sim/seasonal-temperature.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {animalComfortRange,leavesInHaste,wildLeaveCause,wildLeaveClimate} from '../src/sim/wildlife-leaving.ts';
import {animalActivity} from '../src/ui/animal-activity.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import type {Structure,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

function field(size=40):World {
  const world=createWorld(657,size,size),colonist=world.pawns[0]!;
  world.pawns=[colonist];
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.resources=[];world.jobs=[];world.structures=[];world.piles=[];world.stockpiles=[];world.growingZones=[];
  refreshStock(world);Object.assign(colonist,{x:3,z:3,path:[],hunger:100,rest:100});
  for(const work of Object.keys(colonist.priorities) as (keyof typeof colonist.priorities)[])colonist.priorities[work]=0;
  world.wildlife={profile:'temperate-hares-v1',rng:657,animals:[],eatenPlants:0,eatenItems:0,eatenNutrition:0};
  return world;
}
function beast(world:World,species:WildAnimal['species'],x:number,z:number,food=.8):WildAnimal {
  const a:WildAnimal={id:world.nextId++,species,sex:'female',x,z,ageTicks:adultAgeTicks(species)+6000,food:0,rest:1,state:'idle',path:[],nextDecision:world.tick+1};
  attachGeneratedAnimalGrowth256(a,world.tick*10,world.schemaVersion);a.food=Math.fround(animalNutritionMax(a)*food);
  world.wildlife!.animals.push(a);return a;
}
const cold=(world:World):void=>{world.climate={revision:1,profile:'tundra-preset',adoptedAt:0,calendarOrigin:1500};};
const valid=(w:World)=>expect(validateWorld(w),`tick ${w.tick}`).toEqual([]);

test('a gazelle walks off the map when the season is too cold for it, a muffalo stays, and a saved departure resumes',()=>{
  const world=field();cold(world);
  const gazelle=beast(world,'gazelle',20,20),muffalo=beast(world,'muffalo',12,20);
  const season=seasonalTemperature(world);
  expect(animalComfortRange('gazelle')).toEqual({min:-10,max:40});
  expect(season).toBeLessThan(-10);expect(season).toBeGreaterThan(-55);
  expect(wildLeaveCause(world,gazelle,wildLeaveClimate(world))).toBe('season');
  expect(wildLeaveCause(world,muffalo,wildLeaveClimate(world))).toBeUndefined();
  for(let i=0;i<20&&!gazelle.exiting;i++)stepWorld(world);
  expect(gazelle.exiting).toBeDefined();expect(gazelle.food).toBeGreaterThan(0);
  expect(animalActivity(world,gazelle)).toBe('Quitte la carte');
  // The prepared cold spell ends: a departure already begun goes on, and the
  // yard is again one that a save accepts.
  delete world.climate;valid(world);
  const text=serializeWorld(world),resumed=deserializeWorld(text);
  for(let i=0;i<400&&world.wildlife!.animals.some(a=>a.id===gazelle.id);i++){stepWorld(world);stepWorld(resumed);}
  expect(world.wildlife!.animals.map(a=>a.id)).toEqual([muffalo.id]);
  expect(JSON.parse(serializeWorld(resumed))).toEqual(JSON.parse(serializeWorld(world)));
  // No notice: Core removes the animal silently.
  expect(world.events.some(e=>e.message.includes('a quitté la carte'))).toBe(false);
  valid(world);
  const old=JSON.parse(asOldSchema(text,656)) as World;
  expect(old.wildlife!.animals.find(a=>a.id===gazelle.id)!.exiting).toBeUndefined();
});

test('dangerous outdoor air sends an animal away at a jog, but not one sheltered under a roof or tamed',()=>{
  const world=field(),gazelle=beast(world,'gazelle',20,20);
  expect(wildLeaveCause(world,gazelle,{season:21,outdoor:-21})).toBe('temperature');
  expect(wildLeaveCause(world,gazelle,{season:21,outdoor:-19})).toBeUndefined();
  expect(wildLeaveCause(world,gazelle,{season:40,outdoor:21})).toBe('season');
  gazelle.exiting={destination:{x:0,z:20},nextFoodCheck:100};
  expect(leavesInHaste(world,gazelle)).toBe(false);cold(world);
  expect(leavesInHaste(world,gazelle)).toBe(true);
  gazelle.domestic={since:0,care:'herbal',tameness:5,nextDecay:9000,productFullness:0};
  expect(wildLeaveCause(world,gazelle,{season:-40,outdoor:-40})).toBeUndefined();
});

test('one wild animal in sixty days on average leaves at random, by hourly draws of its own',()=>{
  const world=field(),hare=beast(world,'hare',20,20),climate={season:21,outdoor:21};let drawn=0;const hours=200000;
  for(let h=0;h<hours;h++){world.tick=h*250;if(wildLeaveCause(world,hare,climate)==='chance')drawn++;}
  expect(drawn/hours).toBeGreaterThan(1/1440*.7);expect(drawn/hours).toBeLessThan(1/1440*1.3);
});

/** Two enclosed pens of different sizes, the small one crowded. */
function twoPens(){
  const world=field(),handler=world.pawns[0]!;handler.priorities.handle=1;handler.skills.animals={level:10,xp:0,dailyXp:0,passion:0};
  const add=(kind:Structure['kind'],x:number,z:number):Structure=>{
    const s:Structure={id:world.nextId++,kind,x,z,orientation:0,footprint:'standard',material:'wood'};
    if(kind==='door')s.door=newDoorState(world.tick);
    if(kind==='pen-marker')s.pen={accepted:['muffalo']};
    world.structures.push(s);return s;
  };
  const pen=(x0:number,x1:number):Structure=>{
    for(let z=8;z<=16;z++)for(let x=x0;x<=x1;x++)if(x===x0||x===x1||z===8||z===16)add(x===x0+3&&z===8?'door':'wall',x,z);
    return add('pen-marker',x0+3,12);
  };
  const small=pen(4,10),large=pen(14,28);
  const herd=[0,1,2,3].map(i=>{
    const a=beast(world,'muffalo',6+i%2*2,10+Math.floor(i/2)*3);
    a.domestic={since:0,care:'herbal',tameness:5,nextDecay:world.tick+TAMENESS_DECAY,productFullness:0,penMarkerId:small.id};
    return a;
  });
  invalidateAnimalPens(world);return {world,handler,small,large,herd};
}
test('handlers move animals from a crowded pen to a roomier one until a fifth of difference remains, never back',()=>{
  const {world,handler,small,large,herd}=twoPens(),cells=(s:Structure)=>penRegion(world,s.id)!.cells;
  expect(cells(small).size).toBeLessThan(cells(large).size);
  expect(currentPen(world,herd[0]!)?.id).toBe(small.id);
  expect(balancedPen(world,herd[0]!,small,penBalance(world,()=>true),()=>true)?.id).toBe(large.id);
  expect(rebalanceWanted(world,handler)).toBe(true);
  let lead=false;
  for(let i=0;i<4000&&(rebalanceWanted(world,handler)||handler.animalHandling);i++){
    stepWorld(world);
    if(handler.animalHandling?.balanced657&&!lead){
      lead=true;valid(world);
      const text=serializeWorld(world);expect(serializeWorld(deserializeWorld(text))).toBe(text);
      expect(JSON.parse(asOldSchema(text,656)).pawns[0].animalHandling.balanced657).toBeUndefined();
    }
  }
  expect(lead).toBe(true);expect(handler.animalHandling).toBeUndefined();
  const inside=(s:Structure)=>herd.filter(a=>cells(s).has(a.z*world.width+a.x)).length;
  // A third departure would leave 1 body on 35 cells against 3 on 91, raised by
  // a fifth: the small pen is then the better one, so two stay in each.
  expect([cells(small).size,cells(large).size]).toEqual([35,91]);
  expect([inside(small),inside(large)]).toEqual([2,2]);
  expect(rebalanceWanted(world,handler)).toBe(false);valid(world);
});

test('the pen marker states what grows back, what its animals eat and how long the hay lasts',()=>{
  const {world,small,large,herd}=twoPens();
  // Grass at full growth rate: 0.5 × (0.5 + 0.5 × 0.65), over 20 / 0.65 + 2.5 × 0.65 days.
  expect(pastureNutritionPerDay('grass',1,5/15.9,20,.65)).toBeCloseTo(.4125/(20/.65+1.625)*5/15.9*.85,12);
  expect(pastureNutritionPerDay('grass',0,1,20,.65)).toBe(0);
  const bare=penFood(world,small.id)!;
  expect(bare).toMatchObject({growthToday:0,size:'Très petit enclos',stockNutrition:0});expect(bare.daysLeft).toBeUndefined();
  expect(bare.animals).toEqual([{species:'muffalo',count:4,perDay:bare.consumption}]);
  expect(bare.consumption).toBeCloseTo(4*adultFoodPerDay('muffalo'),2);
  world.piles.push({id:world.nextId++,item:'hay',kind:'food',quantity:75,hp:60,owner:{type:'ground',x:5,z:15}} as World['piles'][number]);
  const fed=penFood(world,small.id)!;
  expect(fed.stock).toEqual([{item:'hay',count:75,nutrition:3.75}]);expect(fed.daysLeft).toBe(Math.floor(3.75/fed.consumption));
  // The same ground in a temperate forest: growth follows the soil cells and the season.
  world.site={revision:2,biome:'temperate-forest'} as World['site'];
  const wild=penFood(world,large.id)!,narrow=penFood(world,small.id)!;
  expect(wild.growthToday).toBeGreaterThan(0);expect(wild.growthToday/wild.soilCells).toBeCloseTo(narrow.growthToday/narrow.soilCells,9);
  expect(penCapacity(wild,'muffalo')).toBe(Math.floor(wild.growthToday/adultFoodPerDay('muffalo')));
  expect(herd).toHaveLength(4);
});

test('a plant is grazed once 65 % grown, a young one feeding less, and a tree at any age',()=>{
  const world=field(),deer=beast(world,'deer',4,4,.2),grass={id:world.nextId++,kind:'wild-plant' as const,species:'grass' as const,x:6,z:4,amount:0,growth:.6,growthTick:0};
  world.resources=[grass];expect(animalFoods(world,deer)).toEqual([]);
  world.resources=[{...grass,growth:.66}];expect(animalFoods(world,deer).map(f=>f.id)).toEqual([grass.id]);
  world.resources=[{...grass,kind:'tree',species:'oak',growth:.2}];expect(animalFoods(world,deer)).toEqual([]);
  expect(plantNutrition(grass,.8)).toBeCloseTo(.5*.8*.9,12);expect(plantNutrition({kind:'haygrass'},.8)).toBeCloseTo(.3*.8*.8,12);
  const bite=grazingResult(grass,.8,.18);expect(bite.removes).toBe(false);expect(bite.growthConsumed).toBeCloseTo(.4,12);
});

test('a game saved while an animal eats a young plant or a tree loads, then the meal is given up',()=>{
  const world=field(),deer=beast(world,'deer',4,4,.2),rice={id:world.nextId++,kind:'rice' as const,x:4,z:4,amount:6,growth:.2,growthTick:0};
  world.resources=[rice];deer.state='eating';deer.meal={kind:'plant',id:rice.id,quantity:1,progress:1};
  valid(world);const loaded=deserializeWorld(serializeWorld(world));
  stepWorld(loaded,1);expect(loaded.wildlife!.animals[0]!.meal).toBeUndefined();valid(loaded);
  world.resources=[{id:rice.id,kind:'tree',species:'oak',x:4,z:4,amount:20,growth:.8,growthTick:0}];
  expect(animalMealTarget(world,deer)).toBeUndefined();
  expect(animalMealTarget(world,deer,undefined,undefined,undefined,true)).toMatchObject({x:4,z:4});
});

test('an animal tied to a caravan spot raises an alert once it starves',()=>{
  const {world,herd}=twoPens(),spot:Structure={id:world.nextId++,kind:'caravan-spot' as Structure['kind'],x:25,z:4,orientation:0,footprint:'standard',material:'wood'};
  world.structures.push(spot);const a=herd[0]!;a.x=25;a.z=5;a.food=0;a.domestic!.rope643={spotId:spot.id} as NonNullable<typeof a.domestic>['rope643'];
  const alert=()=>readAnimalPenAlerts(world,world.pawns).find(r=>r.key==='hitched-animal-hungry');
  expect(alert()).toBeUndefined();
  a.health={...a.health,malnutrition:300_000_000} as typeof a.health;
  expect(alert()?.targets).toHaveLength(1);
});
