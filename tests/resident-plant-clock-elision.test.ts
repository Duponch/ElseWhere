import {expect,test} from 'vitest';
import {SnapshotEncoder,type SnapshotMessage} from '../src/bridge/snapshots';
import {ResidentPresentationAssembler} from '../src/bridge/resident-presentation-assembler';
import {createPlantLife,PLANT_LIFE_INTERVAL,type PlantLife} from '../src/sim/plant-life';
import {ordinaryPlantClock,plantAgeAt} from '../src/sim/plant-life-clock';
import {adoptSiteClimate} from '../src/sim/site-climate';
import {plantInspection} from '../src/ui/plant-inspection';
import type {Resource,World} from '../src/sim/types';
import {fixture} from './resident-presentation-fixtures-v427';

// The game Worker does not publish an ordinary plant whose clock alone advanced
// (SnapshotEncoder.elidesOrdinaryPlantClock). Real encoder with that producer
// rule and the resident assembler: the display keeps the record of the row's
// last complete publication, and the age is read from the tick.
type Delta=Extract<SnapshotMessage<true>,{kind:'delta'}>;
class GameEncoder extends SnapshotEncoder<true> {protected override elidesOrdinaryPlantClock=true;}
const options={structureDelta:true as const,minimumStructures:0,plantLifeDelta:true,pileRotDelta:true};
function harness(elide=true){
 const world=fixture(),encoder=elide?new GameEncoder(options):new SnapshotEncoder(options),reader=new ResidentPresentationAssembler();
 adoptSiteClimate(world);for(const r of world.resources)r.plantLife??=createPlantLife(world,r);
 const packet=()=>structuredClone(encoder.encode(world,0,1));
 const adopt=(value:SnapshotMessage<true>):World=>{const result=reader.adopt(value);expect(result.status,result.status==='resync'?result.reason:undefined).toBe('applied');if(result.status!=='applied')throw Error('Resident reader refused');return result.world;};
 /** The periodic check of the simulation (advancePlantLife) for the next
  * `count` due plants, in due order. Returns their indices. */
 const check=(count:number,dark:readonly number[]=[]):number[]=>{
  const done:number[]=[];
  for(let n=0;n<count;n++){
   const index=world.resources.reduce((best,r,i)=>r.plantLife!.nextCheck<world.resources[best]!.plantLife!.nextCheck?i:best,0),life=world.resources[index]!.plantLife!;
   world.tick=life.nextCheck;if(world.corePathBudget297)world.corePathBudget297.tick=world.tick;if(world.deterioration)world.deterioration.lastTick=world.tick;
   const elapsed=world.tick-Math.max(life.since,life.nextCheck-PLANT_LIFE_INTERVAL);
   life.nextCheck+=PLANT_LIFE_INTERVAL;life.age+=elapsed;life.darkTicks=dark.includes(index)?life.darkTicks+elapsed:0;done.push(index);
  }
  return done;
 };
 return{world,encoder,reader,packet,adopt,check};
}
function delta(packet:SnapshotMessage<true>):Delta{expect(packet.kind).toBe('delta');if(packet.kind!=='delta')throw Error('Expected real delta');return packet;}
/** A row without the three counters the producer does not publish. */
const beyondClock=(r:Resource)=>{const {age:_a,darkTicks:_d,nextCheck:_n,...life}=r.plantLife!;return{...r,plantLife:life};};

test('the age read from the tick is the age the simulation holds, at every tick',()=>{
 for(const [since,first] of [[0,37],[150,237],[500,512],[40,40+PLANT_LIFE_INTERVAL],[1000,1001]] as const){
  // `first` is the plant's first check after the copy; a copy at tick `since`.
  const live:PlantLife={since,age:Math.max(0,first-PLANT_LIFE_INTERVAL-since),darkTicks:0,nextCheck:first},copy={...live};
  expect(ordinaryPlantClock(copy)).toBe(true);
  for(let tick=Math.max(since,first-PLANT_LIFE_INTERVAL);tick<first+5*PLANT_LIFE_INTERVAL+3;tick++){
   if(tick===live.nextCheck){live.age+=tick-Math.max(live.since,live.nextCheck-PLANT_LIFE_INTERVAL);live.nextCheck+=PLANT_LIFE_INTERVAL;}
   expect(plantAgeAt(copy,tick),`since ${since}, first check ${first}, tick ${tick}`).toBe(live.age);
   // A record copied at any later tick gives the same answer.
   expect(plantAgeAt({...live},tick)).toBe(live.age);
  }
 }
 // A replanted tree's paused clock is published whole and read as stored.
 const paused:PlantLife={since:0,age:120,darkTicks:0,nextCheck:400,pausedTicks:80,ageTick:200};
 expect(ordinaryPlantClock(paused)).toBe(false);expect(plantAgeAt(paused,5000)).toBe(120);
});

test('a clock that alone advanced is not published, and the display still reads the live age',()=>{
 const h=harness(),a=h.adopt(h.packet()),copied=a.resources.map(r=>({...r.plantLife!}));
 h.check(2,[1]);
 const packet=delta(h.packet());
 // No resource section at all: nothing for the display to copy or check.
 expect(Object.hasOwn(packet,'resources')).toBe(false);
 const b=h.adopt(packet);
 expect(b.tick).toBe(h.world.tick);expect(b.resources).toBe(a.resources);
 for(const [i,r] of b.resources.entries()){
  const live=h.world.resources[i]!;
  expect(r.plantLife).toEqual(copied[i]);expect(live.plantLife!.age).toBeGreaterThan(0);
  expect(plantAgeAt(r.plantLife!,b.tick)).toBe(live.plantLife!.age);
  expect(beyondClock(r)).toEqual(beyondClock(live));
 }
 // The public producer still sends the three numbers.
 const plain=harness(false);plain.adopt(plain.packet());plain.check(2,[1]);
 expect([...delta(plain.packet()).resources!.life!]).toEqual(plain.world.resources.flatMap(r=>[r.id,r.plantLife!.age,r.plantLife!.darkTicks,r.plantLife!.nextCheck]));
});

test('growth still travels as numbers over a record whose clock was not published',()=>{
 const h=harness(),a=h.adopt(h.packet()),[aged]=h.check(1) as [number];
 h.adopt(delta(h.packet()));
 // Several checks later the same plant grows: the producer's own cache
 // followed every clock, so this is a growth tuple, not a complete record.
 h.check(3);const silent=delta(h.packet());expect(Object.hasOwn(silent,'resources')).toBe(false);h.adopt(silent);
 const plant=h.world.resources[aged]!;plant.growth=.77;plant.growthTick=h.world.tick;
 const packet=delta(h.packet());
 expect(packet.resources!.upserted).toEqual([]);expect(Object.hasOwn(packet.resources!,'life')).toBe(false);
 expect([...packet.resources!.growth!].slice(0,3)).toEqual([plant.id,.77,h.world.tick]);
 const b=h.adopt(packet),row=b.resources[aged]!;
 expect(row.growth).toBe(.77);expect(row.growthTick).toBe(h.world.tick);
 expect(row.plantLife).toEqual(a.resources[aged]!.plantLife);
 expect(plantAgeAt(row.plantLife!,b.tick)).toBe(plant.plantLife!.age);
 expect(beyondClock(row)).toEqual(beyondClock(plant));
});

test('any other change sends the complete record, with the current clock',()=>{
 const h=harness();h.adopt(h.packet());
 const [first,second]=h.check(2) as [number,number];
 h.adopt(delta(h.packet()));
 h.check(2);
 // Foliage lost at this check, or a quantity changed: complete records.
 h.world.resources[first]!.plantLife!.leaflessAt=h.world.resources[first]!.plantLife!.nextCheck-PLANT_LIFE_INTERVAL;
 h.world.resources[second]!.amount+=1;
 const packet=delta(h.packet());
 expect(Object.hasOwn(packet.resources!,'life')).toBe(false);expect(packet.resources!.upserted.map(r=>r.id).sort()).toEqual(h.world.resources.map(r=>r.id).sort());
 const b=h.adopt(packet);
 expect(JSON.stringify(b.resources)).toBe(JSON.stringify(h.world.resources));
 // And the next ordinary check of those plants is silent again.
 h.check(2);
 const next=delta(h.packet());expect(Object.hasOwn(next,'resources')).toBe(false);
 const c=h.adopt(next);expect(c.resources).toBe(b.resources);
 for(const [i,r] of c.resources.entries())expect(plantAgeAt(r.plantLife!,c.tick)).toBe(h.world.resources[i]!.plantLife!.age);
});

test('a paused clock keeps its three numbers',()=>{
 const h=harness();
 // The transport form only: a clock with a pause field is never elided.
 const [index]=[0],plant=h.world.resources[index]!;
 Object.assign(plant.plantLife!,{pausedTicks:0,ageTick:h.world.tick});
 h.encoder.encode(h.world,0,1);
 const life=plant.plantLife!;life.age+=1;life.nextCheck+=PLANT_LIFE_INTERVAL;
 const packet=delta(h.encoder.encode(h.world,0,1));
 expect([...packet.resources!.life!]).toEqual([plant.id,life.age,life.darkTicks,life.nextCheck]);
});

test('the plant inspector shows the age of the tick, not of the copied record',()=>{
 const h=harness();
 for(const r of h.world.resources)r.plantLife!.initialAgeCore=120000;
 const a=h.adopt(h.packet());
 for(let n=0;n<40;n++)h.check(2);
 const b=h.adopt(delta(h.packet())),row=b.resources[0]!,live=h.world.resources[0]!;
 expect(row.plantLife!.age).toBe(a.resources[0]!.plantLife!.age);expect(live.plantLife!.age).toBeGreaterThan(row.plantLife!.age+1000);
 const age=(text:string)=>/Âge : ([\d.]+) jours/.exec(text)?.[1];
 expect(age(plantInspection(b,row))).toBeDefined();
 expect(age(plantInspection(b,row))).toBe(age(plantInspection(h.world,live)));
 expect(age(plantInspection(b,row))).toBe(((120000+live.plantLife!.age*10)/60000).toFixed(1));
});
