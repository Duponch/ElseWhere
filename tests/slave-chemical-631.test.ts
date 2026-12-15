import {expect,test} from 'vitest';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {arriveTraderCaravan332,enableVisitors} from '../src/sim/visitors.ts';
import {CARAVAN_TRADER_KINDS_332} from '../src/sim/trader-caravans-332.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import type {HomeVisitorCalendar} from '../src/sim/visitor-state.ts';
import type {World} from '../src/sim/types.ts';

/** The first slaver caravan of a seed, born at the given schema (the world then goes on at the current one). */
function slavers(seed:number,version?:number):World|undefined {
  const w=deconstructionCamp(2,48),current=w.schemaVersion;
  if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
  w.seed+=seed;
  w.tick=60000;if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;if(w.deterioration)w.deterioration.lastTick=w.tick;
  enableVisitors(w);
  const arrived=arriveTraderCaravan332(w);(w as {schemaVersion:number}).schemaVersion=current;
  if(!arrived)return undefined;
  const group=(w.visitors as HomeVisitorCalendar).groups[0]!;
  return CARAVAN_TRADER_KINDS_332[group.caravan332!.traderKind].slaver?w:undefined;
}
const isDrug=(item:string)=>{const kind=ITEM_DEFINITIONS[item as keyof typeof ITEM_DEFINITIONS]?.kind;return kind==='drug'||kind==='beer';};
const slaveIds=(w:World)=>(w.visitors as HomeVisitorCalendar).groups[0]!.slaveIds626??[];
const doses=(w:World,id:number)=>w.piles.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===id&&isDrug(i.item));

test('about one slave in twenty is born addicted, with two to five doses of what he is addicted to in his pocket',()=>{
  let total=0,addicted=0,sample:World|undefined;
  for(let seed=0;seed<260;seed++){
    const w=slavers(seed);if(!w)continue;
    for(const id of slaveIds(w)){
      total++;
      const own=doses(w,id);
      if(own.length){
        addicted++;sample??=w;
        const units=own.reduce((n,i)=>n+i.quantity,0);
        expect(units).toBeGreaterThanOrEqual(2);expect(units).toBeLessThanOrEqual(5*own.length);
        const slave=w.pawns.find(q=>q.id===id)!;
        expect(slave.visitor?.personalFoodIds.every(f=>w.piles.some(i=>i.id===f&&i.owner.type==='inventory'&&i.owner.pawnId===id))).toBe(true);
        expect(own.every(i=>!i.owner||i.id>0)).toBe(true);
      }
    }
  }
  expect(total).toBeGreaterThan(150);
  expect(addicted/total).toBeGreaterThan(.015);expect(addicted/total).toBeLessThan(.11);
  expect(sample).toBeDefined();
  // A caravan with an addicted slave is a valid world and saves as it is.
  const errors=validateWorld(sample!);if(errors.length)throw Error(errors.join('\n'));
  const text=serializeWorld(sample!);expect(serializeWorld(deserializeWorld(text))).toBe(text);
},600000);

test('the dependency has its own draws: before 631 no slave is born addicted and the caravan is otherwise the same',()=>{
  let compared=0;
  for(let seed=0;seed<260&&compared<8;seed++){
    const now=slavers(seed),before=slavers(seed,630);
    if(!now||!before)continue;
    compared++;
    // Same people, same gear, same identities for everything but the doses of a dependent.
    const names=(w:World)=>slaveIds(w).map(id=>w.pawns.find(q=>q.id===id)!.name);
    expect(names(now)).toEqual(names(before));
    for(const id of slaveIds(before))expect(doses(before,id)).toHaveLength(0);
    const base=(w:World)=>w.piles.filter(i=>!isDrug(i.item)||i.owner.type!=='inventory').map(i=>[i.id,i.item,i.quantity]);
    if(slaveIds(now).every(id=>doses(now,id).length===0))expect(base(now)).toEqual(base(before));
  }
  expect(compared).toBeGreaterThan(3);
},600000);
