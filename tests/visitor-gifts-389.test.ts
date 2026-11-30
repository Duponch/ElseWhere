import {expect,test} from 'vitest';
import {isLetter352} from '../src/sim/letters-352';
import {ITEM_DEFINITIONS} from '../src/sim/items';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {reconcilePawnHealth} from '../src/sim/health';
import {pileMarketValue} from '../src/sim/trade-prices';
import {generateVisitorGift389,visitorGiftChance389} from '../src/sim/visitor-gifts-389';
import {visitorRandom} from '../src/sim/visitor-state';
import {advanceVisitors,visitorGroupDanger} from '../src/sim/visitors';
import {bindBornHumanFaction259} from '../src/sim/world-affiliation-259';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings';
import {WorldGenerationRandom} from '../src/sim/world-generation-random';
import {controlledInjury} from './scenarios/health';
import {visitorTradeFixture} from './scenarios/visitors';

function giftFixture(){
  const {world:w,traderId}=visitorTradeFixture(),group=w.visitors!.groups[0]!;
  const tiles=Array.from({length:128},(_,i)=>({biome:'temperate-forest' as const,hilliness:'flat' as const,neighbours:[(i+127)%128,(i+1)%128]}));
  const draft=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,
    population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
  if(!draft.ok)throw Error(draft.reason);
  const result=completeWorldFactionRegistry256({version:w.schemaVersion,draft:draft.draft,playerDef:'PlayerColony',
    name:'Colonie',postWorldRandom:new WorldGenerationRandom(991)});
  if(!result.ok)throw Error(result.reason);
  w.worldFactions=result.registry;
  const {factions,relations,playerFactionId}=result.registry;
  const id=factions.find(f=>f.def==='OutlanderCivil')!.id;
  const relation=relations.find(r=>r.aId===Math.min(id,playerFactionId)&&r.bId===Math.max(id,playerFactionId))!;
  relation.kind='neutral';relation.goodwill=0;
  const visitors=w.pawns.filter(p=>p.visitor?.group===group.id);
  for(const p of visitors){
    expect(bindBornHumanFaction259(w,p,id)).toBe(true);
    p.visitor!.phase='staying';p.visitor!.goal=null;
  }
  const donor=visitors.find(p=>p.id===traderId)!;
  group.phase='staying';group.arrivedAt=w.tick;
  // Prepare the first private draw, retaining the genuine selection and drop.
  w.seed=(Math.imul(group.id,0x9e3779b1)^group.startedAt^0xa32e389^1)>>>0;
  const due=()=>{w.tick=group.arrivedAt!+Math.floor(group.durationCore/10)+1;};
  return {w,group,donor,relation,due};
}

test('Core gift curves clamp at −30 goodwill and 300,000 wealth',()=>{
  expect(visitorGiftChance389(30000,0)).toBe(.25);
  expect(visitorGiftChance389(80000,-15)).toBeCloseTo(.0125);
  expect(visitorGiftChance389(300000,100)).toBe(0);
  expect(visitorGiftChance389(0,-30)).toBe(0);
});

test('the represented Core branches yield real, bounded trade items',()=>{
  const kinds=new Set<string>();
  for(let seed=1;seed<=40;seed++){
    const state={rng:Math.imul(seed,0x97ab3211)>>>0};
    const gifts=generateVisitorGift389(100000,()=>visitorRandom(state),389);
    expect(gifts.length).toBeGreaterThan(0);
    let value=0;
    for(const gift of gifts){
      expect(gift.quantity).toBeGreaterThan(0);
      expect(gift.quantity).toBeLessThanOrEqual(ITEM_DEFINITIONS[gift.item].stackLimit);
      if(gift.weapon||gift.apparel)expect((gift.weapon??gift.apparel)!.quality).not.toMatch(/awful|poor/);
      kinds.add(gift.item==='silver'?'silver':gift.weapon?'weapon':gift.apparel?'apparel':
        ['plasteel','uranium','gold'].includes(gift.item)?'raw':'supplies');
      value+=pileMarketValue(gift,389)!*gift.quantity;
    }
    expect(value).toBeLessThanOrEqual(500);
  }
  expect(kinds).toEqual(new Set(['silver','raw','apparel','weapon','supplies']));
});

test('a normal departure places the same stock and letter once on replay',()=>{
  const {w,group,due}=giftFixture();
  due();
  const peer=structuredClone(w),before=new Set(w.piles.map(p=>p.id));
  advanceVisitors(w);advanceVisitors(peer);
  expect(peer).toEqual(w);
  expect(group.reason).toBe('timeout');
  const gifts=w.piles.filter(p=>!before.has(p.id));
  expect(gifts.length).toBeGreaterThan(0);
  expect(gifts.every(p=>p.owner.type==='ground')).toBe(true);
  expect(w.letters352?.archive.filter(l=>isLetter352(l)&&l.title.startsWith('Cadeaux de '))).toHaveLength(1);
  advanceVisitors(w);
  expect(w.piles.filter(p=>!before.has(p.id))).toEqual(gifts);
});

test('a recovered casualty or a hostile departure suppresses the gift',()=>{
  const casualty=giftFixture(),w=casualty.w,donor=casualty.donor;
  controlledInjury(w,donor,'left-arm',1000);
  donor.health!.bloodLoss=BLOOD_UNIT*.66;reconcilePawnHealth(w,donor);advanceVisitors(w);
  donor.health!.bloodLoss=0;reconcilePawnHealth(w,donor);
  expect(casualty.group.lord389?.lostMembers).toContain(donor.id);
  casualty.due();advanceVisitors(w);
  expect(casualty.group.reason).toBe('timeout');
  expect(w.letters352?.archive.some(l=>isLetter352(l)&&l.title.startsWith('Cadeaux de '))).toBe(false);

  const hostile=giftFixture();
  hostile.relation.kind='hostile';hostile.relation.goodwill=-75;
  visitorGroupDanger(hostile.w,hostile.donor,'hostile');
  hostile.due();advanceVisitors(hostile.w);
  expect(hostile.group.reason).toBe('hostile');
  expect(hostile.w.letters352?.archive.some(l=>isLetter352(l)&&l.title.startsWith('Cadeaux de '))).toBe(false);
});
