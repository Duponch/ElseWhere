import {expect,test} from 'vitest';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {equipCivilian575} from '../src/sim/civilian-gear-575';
import {combatApparelEnvironment490} from '../src/sim/combat-gear-570';
import {startingPawn} from '../src/sim/starting-pawns';
import {apparelMaximum525} from '../src/sim/apparel-durability-525';
import {advancePodRescues,resolveSelectedPodRescue} from '../src/sim/pod-rescue';
import {offerWandererJoin464,answerWandererJoin464,type WandererWorld464,type WandererOwner464} from '../src/sim/wanderer-join-464';
import {VerseRand} from '../src/sim/verse-rand';
import {deconstructionCamp} from './scenarios/deconstruction';
import {damagePile} from '../src/sim/thing-damage';
import {pileDamage,pileMaxHp} from '../src/sim/thing-damage-rules';
import {newApparelState} from '../src/sim/apparel-rules';
import {addMaterial} from '../src/sim/materials';
import {malariaGeographicCamp454} from './scenarios/malaria-geography-v454';
import {SCHEMA_VERSION,type MaterialPile,type World} from '../src/sim/types';

const setVersion=(w:World,v:number)=>{(w as {schemaVersion:number}).schemaVersion=v;};
const xorshift=(seed:number)=>{let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};};
const owned=(piles:readonly MaterialPile[],id:number)=>piles.filter(i=>'pawnId' in i.owner&&i.owner.pawnId===id);
/** IndustrialBasic, never headgear (apparelAllowHeadgearChance 0). */
const REFUGEE_FAMILIES=/-(parka|pants|tshirt|shirt)$/;

test('a space refugee wears only IndustrialBasic clothes of forced normal quality, with no weapon, food or headgear',()=>{
  const w=deconstructionCamp(1,32),environment=combatApparelEnvironment490(w);
  let dressed=0,worn=0;
  for(let seed=1;seed<=300;seed++){
    const p=startingPawn(w.nextId,`R${seed}`,1,1,0,55,seed,w.tick,w.schemaVersion);
    const gear=equipCivilian575(w,p,'space-refugee',w.nextId+1,xorshift(seed*7919),environment);
    expect(gear.foodIds).toEqual([]);
    expect(gear.piles.every(i=>i.kind==='apparel'&&i.owner.type==='apparel')).toBe(true);
    for(const item of gear.piles){
      expect(item.item,item.item).toMatch(REFUGEE_FAMILIES);
      expect(item.apparel!.quality).toBe('normal');
      const maximum=apparelMaximum525(item.item as never,item.apparel!);
      expect(item.apparel!.hitPoints).toBeLessThanOrEqual(maximum);
      expect(item.apparel!.hitPoints).toBeGreaterThanOrEqual(Math.floor(maximum*.4)-1);
      if(item.apparel!.hitPoints<maximum)worn++;
    }
    if(gear.piles.length)dressed++;
    expect(gear.nextId).toBe(w.nextId+1+gear.piles.length);
  }
  // Budget 0~1000: almost every refugee wears something, and the wear range reaches below new.
  expect(dressed).toBeGreaterThan(250);expect(worn).toBeGreaterThan(0);
});

test('a refugee pod opens on a downed SpaceRefugee dressed by Core, a shirt before 576',()=>{
  const open=(version?:number)=>{
    const w=deconstructionCamp(1);if(version!==undefined)setVersion(w,version);
    expect(resolveSelectedPodRescue(w,187)).toBe(true);
    w.tick=w.podRescues!.pending!.openAt;advancePodRescues(w);
    const p=w.pawns.find(q=>q.podRescue)!;expect(p).toBeDefined();expect(p.state).toBe('downed');
    return {w,p,items:owned(w.piles,p.id)};
  };
  const {w,p,items}=open();
  expect(items.length).toBeGreaterThan(0);
  expect(items.every(i=>i.kind==='apparel'&&REFUGEE_FAMILIES.test(i.item)&&i.apparel!.quality==='normal')).toBe(true);
  expect(items.some(i=>i.item==='cloth-shirt')).toBe(false);
  // The fixture jumps the clock to the opening (as the pod tests do): only
  // its registry frontier differs; the same check holds for the old shirt.
  const old=open(575);
  expect(validateWorld(w)).toEqual(validateWorld(old.w).filter(e=>!/apparel/i.test(e)));
  expect(validateWorld(w).some(e=>/apparel|pile|owner/i.test(e))).toBe(false);
  void p;
  expect(old.items.map(i=>i.item)).toEqual(['cloth-shirt']);
});

test('a wanderer is born with the Villager gear in its WorldPawn possessions and brings it on arrival',()=>{
  const offer=(version?:number)=>{
    const w=malariaGeographicCamp454('temperate-forest',1).w as WandererWorld464;
    if(version!==undefined)setVersion(w,version);
    w.worldPawns={revision:1,atCore:w.tick*10,lastSuccessfulCore:0,currentRate:1,owners:[]};
    expect(offerWandererJoin464(w,new VerseRand(464))).toBe(true);
    const pending=w.wandererJoins464!.pending!,row=w.worldPawns!.owners.find(r=>r.actor.id===pending.pawnId) as WandererOwner464;
    if(version!==undefined)setVersion(w,SCHEMA_VERSION);
    return {w,pending,row};
  };
  const {w,pending,row}=offer();
  expect(row.items.length).toBeGreaterThan(1);
  expect(row.items.some(i=>i.item==='cloth-shirt'&&row.items.length===1)).toBe(false);
  expect(row.items.every(i=>'pawnId' in i.owner&&i.owner.pawnId===pending.pawnId)).toBe(true);
  expect(row.items.some(i=>i.kind==='food'&&i.owner.type==='inventory')).toBe(true);
  expect(w.nextId).toBe(pending.pawnId+1+row.items.length);
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
  const ids=row.items.map(i=>i.id).sort((a,b)=>a-b);
  expect(answerWandererJoin464(w,pending.id,true).ok).toBe(true);
  const arrived=w.pawns.find(p=>p.id===pending.pawnId);
  if(arrived)expect(owned(w.piles,arrived.id).map(i=>i.id).sort((a,b)=>a-b)).toEqual(ids);
  expect(validateWorld(w)).toEqual([]);
  const old=offer(575);
  expect(old.row.items.map(i=>i.item)).toEqual(['cloth-shirt']);
});

test('a hit on worn flak pants or a plasteel flak helmet wears it down instead of adding hit points',()=>{
  const w=deconstructionCamp(1),wearer=w.pawns[0]!;
  for(const item of ['flak-pants','plasteel-flak-helmet'] as const){
    const id=w.nextId;addMaterial(w,'apparel',1,{type:'apparel',pawnId:wearer.id},item);
    const pile=w.piles.find(p=>p.id===id)!;pile.apparel={...newApparelState(item,undefined,w.schemaVersion),...pile.apparel!};
    const max=pileMaxHp(pile,w.schemaVersion);pile.apparel!.hitPoints=max-20;
    expect(pileDamage(pile)).toBe(20);
    expect(damagePile(w,pile,5,'fire')).toBe(true);
    expect(pile.apparel!.hitPoints).toBe(max-25);
    expect(pileDamage(pile)).toBe(25);
  }
  expect(validateWorld(w).filter(e=>/apparel/i.test(e))).toEqual([]);
});

test('a stockpile hit-point range applies to steel, smithed armor and flak pieces as in Core ThingFilter',async()=>{
  const {storageConditionAccepts}=await import('../src/sim/storage-condition');
  const zone={hitPoints:{min:50,max:100}};
  const steel={id:1,kind:'steel',item:'steel',quantity:10,owner:{type:'ground',x:1,z:1},damage:70} as unknown as import('../src/sim/types').MaterialPile;
  const armor=(item:string,id:number)=>{const p={id,kind:'apparel',item,quantity:1,owner:{type:'ground',x:1,z:1},apparel:{quality:'normal',hitPoints:1,material:'steel'}} as unknown as import('../src/sim/types').MaterialPile;
    p.apparel!.hitPoints=Math.round(pileMaxHp(p,576)*.3);return p;};
  for(const pile of [steel,armor('steel-plate-armor',2),armor('flak-pants',3),armor('plasteel-flak-helmet',4)]){
    expect(pileMaxHp(pile,576)).toBeGreaterThan(0);
    expect(storageConditionAccepts(zone,pile,0,576)).toBe(false); // 30 % < 50 %
    expect(storageConditionAccepts(zone,pile,0,575)).toBe(true);  // historical reading ignored the range
    expect(storageConditionAccepts({hitPoints:{min:20,max:40}},pile,0,576)).toBe(true);
  }
});
