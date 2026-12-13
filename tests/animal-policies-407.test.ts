import {resolveAnimalImmuneDisease420} from '../src/sim/flu-incidents.ts';
import {immuneDiseaseTargets} from '../src/sim/immune-diseases-state.ts';
import {describe,expect,it} from 'vitest';
import {createWorld,applyCommand} from '../src/sim/engine.ts';
import {validateAnimalPens} from '../src/sim/animal-pens-save.ts';
import {advancePenCut407} from '../src/sim/pen-settings-407.ts';
import {checkAnimalMiscarriage407} from '../src/sim/animal-miscarriage-407.ts';
import {followMaster407} from '../src/sim/animal-master-follow-407.ts';
import {validAnimalTrainingField282} from '../src/sim/animal-training-save-282.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {groupPawnInterval256} from '../src/sim/group-core-cadence-256.ts';
import {MALNUTRITION_UNIT} from '../src/sim/malnutrition.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {initializeAnimalEggLayer256} from '../src/sim/animal-egg-local-v256.ts';
import {attachGeneratedAnimalGrowth256} from '../src/sim/animal-growth-runtime-256.ts';
import {validateWildlife} from '../src/sim/wildlife-save.ts';
import type {Cell,Structure,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';

function animal(world:World,species:WildAnimal['species']):WildAnimal {
  return {id:world.nextId++,x:2,z:2,ageTicks:adultAgeTicks(species)+500,food:.3,rest:1,nextDecision:world.tick,
    species,sex:'female',path:[],state:'idle',domestic:{since:world.tick,care:'herbal',tameness:5,nextDecay:world.tick+4500}};
}

describe('Core animal rules added at 407',()=>{
  it('renames an enclosure and designates only its accepted uncultivated plants',()=>{
    const world=createWorld(40615,16,16);
    world.tiles=world.tiles.map(()=>({terrain:'grass'}));
    const building=(kind:Structure['kind'],x:number,z:number):Structure=>({id:world.nextId++,kind,x,z,orientation:0,footprint:'standard'});
    world.nextId=Math.ceil(world.nextId/200)*200+world.tick%200; // the marker is reviewed at its own phase (schema 564): this tick
    const marker={...building('pen-marker',5,5),pen:{accepted:[] as WildAnimal['species'][],cut407:{enabled:false,allowed:['Plant_TreeOak']}}};
    world.structures=[marker];
    for(let z=3;z<=8;z++)for(let x=3;x<=8;x++)if(x===3||x===8||z===3||z===8)world.structures.push(building('fence',x,z));
    world.resources=[
      {id:world.nextId++,x:4,z:4,kind:'tree',species:'oak',amount:50,growth:1},
      {id:world.nextId++,x:5,z:6,kind:'tree',species:'poplar',amount:50,growth:1},
      {id:world.nextId++,x:6,z:6,kind:'tree',species:'oak',amount:50,growth:1,sown291:true},
      {id:world.nextId++,x:2,z:2,kind:'tree',species:'oak',amount:50,growth:1},
    ];
    // Core DeliberatelyCultivated: the sown oak stands in a growing zone set to oaks.
    world.growingZones=[{id:world.nextId++,plant:'oak',cells:[6*16+6],allowSow:false,allowCut:true}];
    const cut:Cell[]=[];
    expect(applyCommand(world,{type:'pen-rename',markerId:marker.id,name:'Enclos du ruisseau'}).ok).toBe(true);
    advancePenCut407(world,cell=>cut.push({x:cell.x,z:cell.z}));
    expect(cut).toEqual([]);
    expect(applyCommand(world,{type:'pen-auto-cut',markerId:marker.id,enabled:true}).ok).toBe(true);
    advancePenCut407(world,cell=>cut.push({x:cell.x,z:cell.z}));
    expect(cut).toEqual([{x:4,z:4}]);
    expect(validateAnimalPens(world,407)).toEqual([]);
    expect(validateAnimalPens(world,406)).toContain('Invalid pen marker policy.');
  });

  it('dispatches a follow path for the independently enabled master orders',()=>{
    const world=createWorld(40715,16,16),master=world.pawns[0]!,dog=animal(world,'husky');
    Object.assign(master,{x:10,z:8});
    dog.training={revision:1,sinceCore:0,lastLocalCore:0,nextDecayCore:45000,tamenessWanted:true,
      masterId:master.id,obedience:{steps:3,learned:true,wanted:true},followDrafted407:true};
    const route=(goals:Cell[])=>{expect(goals.every(c=>(c.x-master.x)**2+(c.z-master.z)**2<=9)).toBe(true);return [goals[0]!];};
    expect(followMaster407(world,dog,()=>true,()=>true,route)).toBe(false);
    master.draft={lastActiveTick:0,target:null,queue:[]};
    expect(followMaster407(world,dog,()=>true,()=>true,route)).toBe(true);
    expect(dog.path).toHaveLength(1);
    expect(validAnimalTrainingField282(dog,407,0,world.nextId)).toBe(true);
    expect(validAnimalTrainingField282(dog,406,0,world.nextId)).toBe(false);
  });

  it('rolls hashed gestation risk only above the starvation or fresh trauma thresholds',()=>{
    const world=createWorld(40915,16,16),doe=animal(world,'muffalo');
    doe.pregnancy={fatherId:world.nextId++,progress:100};
    while(!groupPawnInterval256(doe.id,world.tick*10,1000,10))world.tick++;
    doe.health=createAnimalMedicalRecord256(world,doe);
    doe.food=0;
    doe.health.malnutrition=.1*MALNUTRITION_UNIT;
    const random={rng:1};
    expect(checkAnimalMiscarriage407(world,doe,random)).toBe(false);
    expect(random.rng).toBe(1);
    doe.health.malnutrition++;
    // A full log keeps its last 80 entries (an 81st blocked the save, siege of Yes).
    world.events.length=0;for(let i=0;i<80;i++)world.events.push({tick:world.tick,type:'job',message:`entrée ${i}`});
    expect(checkAnimalMiscarriage407(world,doe,random)).toBe(true);
    expect(doe.pregnancy).toBeUndefined();
    expect(world.events.at(-1)?.message).toContain('famine');
    expect(world.events).toHaveLength(80);
    expect(world.events[0]!.message).toBe('entrée 1');
  });

  it('admits two unreserved approaches to the same adult female only from 407',()=>{
    const world=createWorld(40719,16,16),female=animal(world,'duck'),first=animal(world,'duck'),second=animal(world,'duck');
    Object.assign(first,{x:3,sex:'male',mating:{femaleId:female.id,progress:29}});
    Object.assign(second,{x:5,sex:'male',mating:{femaleId:female.id,progress:0}});
    const animals=[female,first,second];
    for(const a of animals){
      attachGeneratedAnimalGrowth256(a,0,world.schemaVersion);
      initializeAnimalEggLayer256(a);
    }
    world.wildlife={profile:'temperate-hares-v1',rng:1,animals,eatenItems:0,eatenNutrition:0,eatenPlants:0};
    expect(validateWildlife(world,407,new Set())).toEqual([]);
    expect(validateWildlife(world,406,new Set())).toContain('Invalid animal mating.');
  });
});

it('an actual Core animal disease incident chooses one herd and creates treatable physical episodes',()=>{
 const world=createWorld(42015,16,16);
 const goat=animal(world,'goat'),muffalo=animal(world,'muffalo'),wild=animal(world,'muffalo');
 delete wild.domestic;
 world.wildlife={profile:'temperate-hares-v1',rng:1,animals:[goat,muffalo,wild],eatenItems:0,eatenNutrition:0,eatenPlants:0};
 const rolls=[.99,0,0,0];
 expect(resolveAnimalImmuneDisease420(world,'animal-plague',()=>rolls.shift()!)).toBe(1);
 expect(rolls).toEqual([]);
 expect(goat.health).toBeUndefined();
 expect(wild.health).toBeUndefined();
 expect(immuneDiseaseTargets(muffalo.health!)).toEqual([{disease:'animal-plague',priority:.025,severity:1}]);
});
