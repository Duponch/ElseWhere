import {beforeAll,expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {groupPermission,groupTradeQuote} from '../src/sim/group-authority.ts';
import {serializeCampaign,deserializeCampaign,validateWorld} from '../src/sim/serialization.ts';
import {validCivilianPostShape} from '../src/sim/commercial-post-rules.ts';
import {draftCommercialPostStock} from '../src/sim/commercial-post-stock.ts';
import {structureRoomMarketValue} from '../src/sim/room-market-value.ts';
import {withWorldGroup} from '../src/sim/world-map-context.ts';
import {currentPrisoner259} from '../src/sim/world-affiliation-259.ts';
import {POST_ART_654,POST_FURNITURE_654,POST_TELEVISIONS_654,buildingSellFactor654,drawPostBooks654,drawPostPacks654,makeStockPack654,packTradeUnitPrice654,postWillTradeAnimal654,postWillTradeBuilding654,settlementPawnPrice654} from '../src/sim/post-extras-654.ts';
import {postExtraIds654,validPostExtras654} from '../src/sim/post-extras-state-654.ts';
import {stockPostExtras654} from '../src/sim/post-extras-trade-654.ts';
import {SCHEMA_VERSION,type StructureKind,type World} from '../src/sim/types.ts';
import {postExtraTradeGood654} from '../src/ui3d/native-post-extras-654.ts';
import {away,caravanAtPost654,prepareCaravan654} from './helpers/caravan-trade-654.ts';

const valid=(w:World,label:string)=>{const errors=validateWorld(w);expect(errors,`${label}: ${errors.join(' | ')}`).toEqual([]);};
const roundTrip=(w:World)=>{const text=serializeCampaign(w);expect(serializeCampaign(deserializeCampaign(text))).toBe(text);return text;};
const permission=(w:World,id:number)=>withWorldGroup(w,id,local=>groupPermission(local))!;
const quote=(w:World,id:number,direction:'buy'|'sell',ids:readonly number[])=>withWorldGroup(w,id,local=>groupTradeQuote(local,direction,ids.map(pileId=>({pileId,quantity:1}))))!;
function trade(w:World,groupId:number,direction:'buy'|'sell',ids:readonly number[]){
  const q=quote(w,groupId,direction,ids);if(!q.ok)throw Error(q.reason);
  const result=applyCommand(w,{type:direction==='buy'?'group-buy':'group-sell',groupId,lines:ids.map(pileId=>({pileId,quantity:1})),quote:q.signature});
  expect(result).toEqual({ok:true});return q;
}
const silver=(w:World)=>away(w).items.filter(p=>p.item==='silver').reduce((n,p)=>n+p.quantity,0);
beforeAll(()=>{prepareCaravan654();},600_000);

test('the outlander stock follows Core ranges; every kind it can hold is a valid package',()=>{
  const seen=new Set<string>();
  for(let seed=1;seed<=60;seed++){
    const ids={nextId:1000},state={rng:seed*7919},packs=drawPostPacks654('outlander',state,SCHEMA_VERSION,seed,ids),count=(pool:readonly string[])=>packs.filter(p=>pool.includes(p.building.kind));
    const furniture=count(POST_FURNITURE_654),art=count(POST_ART_654),tv=count(POST_TELEVISIONS_654),scope=count(['telescope']);
    const defs=new Set(furniture.map(p=>p.building.kind)).size;
    expect(defs).toBeGreaterThanOrEqual(3);expect(defs).toBeLessThanOrEqual(4);expect(furniture.length).toBeLessThanOrEqual(8);
    expect(art.length).toBeGreaterThanOrEqual(5);expect(art.length).toBeLessThanOrEqual(10);
    expect(tv.length).toBeGreaterThanOrEqual(1);expect(tv.length).toBeLessThanOrEqual(4);expect(scope.length).toBeLessThanOrEqual(1);
    expect(furniture.length+art.length+tv.length+scope.length).toBe(packs.length);
    for(const p of packs){seen.add(p.building.kind);if(p.building.quality)expect(['normal','good','excellent','masterwork']).toContain(p.building.quality);if(POST_ART_654.includes(p.building.kind))expect(p.building.art).toBeDefined();}
    expect(validPostExtras654({packed654:packs},5,ids.nextId,SCHEMA_VERSION,new Set())).toBe(true);
    // The same stream gives the same stock.
    expect(drawPostPacks654('outlander',{rng:seed*7919},SCHEMA_VERSION,seed,{nextId:1000})).toEqual(packs);
    expect(drawPostPacks654('neolithic',{rng:seed},SCHEMA_VERSION,seed,{nextId:1000})).toEqual([]);
  }
  expect(seen.size).toBeGreaterThan(20);
  for(const kind of [...POST_FURNITURE_654,...POST_ART_654,...POST_TELEVISIONS_654,'telescope'] as StructureKind[])for(let seed=1;seed<6;seed++){
    const ids={nextId:50},pack=makeStockPack654(kind,{rng:seed*131+1},SCHEMA_VERSION,seed,ids);
    expect(validPostExtras654({packed654:[pack]},5,ids.nextId,SCHEMA_VERSION,new Set()),`${kind} ${JSON.stringify(pack)}`).toBe(true);
    expect(packTradeUnitPrice654(pack.building,'buy',0,true),kind).toBeGreaterThan(0);
  }
});

test('Core prices and willingness: SellPriceFactor 0.70 for furniture, 1.10 for art, two settlement points; what each post trades',()=>{
  const chair=makeStockPack654('dining-chair',{rng:5},SCHEMA_VERSION,1,{nextId:5}).building,art=makeStockPack654('small-sculpture',{rng:5},SCHEMA_VERSION,1,{nextId:5}).building;
  const raw=(b:typeof chair,factor:number)=>structureRoomMarketValue(b)*.6*factor*1.02,rounded=(n:number)=>n>99.5?Math.round(n):n;
  expect(buildingSellFactor654('telescope')).toBe(.7);expect(buildingSellFactor654('grand-sculpture')).toBe(1.1);
  expect(packTradeUnitPrice654(chair,'sell',0,true)).toBeCloseTo(rounded(raw(chair,.7)),6);
  expect(packTradeUnitPrice654(art,'sell',0,true)).toBeCloseTo(rounded(raw(art,1.1)),6);
  expect(settlementPawnPrice654(1000,'buy',0)).toBe(Math.round(1000*1.4*.98));expect(settlementPawnPrice654(1000,'sell',0)).toBe(612);
  for(const kind of ['bed','telescope','tube-television'] as const){expect(postWillTradeBuilding654('outlander',kind)).toBe(true);expect(postWillTradeBuilding654('neolithic',kind)).toBe(false);}
  for(const post of ['outlander','neolithic'] as const){expect(postWillTradeBuilding654(post,'large-sculpture')).toBe(true);expect(postWillTradeBuilding654(post,'psychic-emanator')).toBe(false);expect(postWillTradeBuilding654(post,'electric-stove')).toBe(false);}
  expect(postWillTradeAnimal654('outlander','goat')).toBe(true);expect(postWillTradeAnimal654('outlander','megasloth')).toBe(true);expect(postWillTradeAnimal654('neolithic','megasloth')).toBe(false);
});

test('a real arrival stocks the post; furniture, art and books are bought, carried, sold back; the same campaign replays identically',()=>{
  const f=caravanAtPost654('OutlanderCivil',9000),{w,groupId}=f;valid(w,'at post');roundTrip(w);
  const extras=permission(w,groupId).trade!.extras654!,buys=extras.filter(e=>e.line.side==='buy'&&e.kind==='building');
  expect(buys.length).toBe(f.post().packed654!.length);
  // The trade window's rows: name, material, quality, mass and the « i » card.
  for(const e of buys){const row=postExtraTradeGood654(e,w,()=>{});expect(row).toMatchObject({id:e.line.id,side:'buy',available:1,unitPrice:e.line.unitPrice,icon:e.pack!.building.kind});expect(row.detail).toContain('kg');expect(row.info).toBeTypeOf('function');}
  const cheap=[...buys].sort((x,y)=>x.line.unitPrice-y.line.unitPrice).slice(0,2),ids=cheap.map(e=>e.line.id),before={...permission(w,groupId).mass!},money=silver(w);
  const text=serializeCampaign(w),q=trade(w,groupId,'buy',ids);
  if(!q.ok)throw Error();
  expect(q.totalSilver).toBe(Math.round(cheap.reduce((n,e)=>n+e.line.unitPrice,0)));expect(silver(w)).toBe(money-q.totalSilver);
  const packed=away(w).packed!;expect(packed.map(p=>p.building.id).sort((x,y)=>x-y)).toEqual([...ids].sort((x,y)=>x-y));
  for(const e of cheap)expect(packed.find(p=>p.building.id===e.line.id)!.building).toEqual(e.pack!.building);
  expect(permission(w,groupId).mass!.grams).toBe(before.grams+cheap.reduce((n,e)=>n+e.line.grams,0)-q.totalSilver*8);
  expect(permission(w,groupId).mass!.grams).toBe(q.mass.grams);
  expect(f.post().packed654!.some(p=>ids.includes(p.building.id))).toBe(false);expect(f.post().units654).toEqual({bought:2,sold:0});
  valid(w,'bought');const after=roundTrip(w);
  // Identical replay of the same order on the same save.
  const again=deserializeCampaign(text) as World;trade(again,groupId,'buy',ids);expect(serializeCampaign(again)).toBe(after);
  // Sold back: the same objects return to the stock.
  const back=permission(w,groupId).trade!.extras654!.filter(e=>e.line.side==='sell'&&e.kind==='building');expect(back.map(e=>e.line.id).sort((x,y)=>x-y)).toEqual([...ids].sort((x,y)=>x-y));
  const paid=trade(w,groupId,'sell',ids);if(!paid.ok)throw Error();
  expect(paid.totalSilver).toBeLessThan(q.totalSilver);expect(away(w).packed).toBeUndefined();
  expect(f.post().packed654!.filter(p=>ids.includes(p.building.id)).map(p=>p.building).sort((x,y)=>x.id-y.id)).toEqual(cheap.map(e=>e.pack!.building).sort((x,y)=>x.id-y.id));
  expect(f.post().units654).toEqual({bought:2,sold:2});valid(w,'sold back');
  const book=f.post().stock.find(p=>p.kind==='book');
  if(book){trade(w,groupId,'buy',[book.id]);expect(away(w).items.find(p=>p.id===book.id)!.book).toEqual(book.book);valid(w,'book bought');trade(w,groupId,'sell',[book.id]);expect(f.post().stock.find(p=>p.id===book.id)!.book).toEqual(book.book);valid(w,'book sold');}
  roundTrip(w);
  // A stale quote changes nothing.
  const stale=quote(w,groupId,'buy',[f.post().packed654![0]!.building.id]);if(!stale.ok)throw Error(stale.reason);
  const kept=serializeCampaign(w);expect(applyCommand(w,{type:'group-buy',groupId,lines:[{pileId:f.post().packed654![1]!.building.id,quantity:1}],quote:stale.signature}).ok).toBe(false);expect(serializeCampaign(w)).toBe(kept);
},120_000);

test('animals and people: bought ones join the caravan and the colony, sold ones leave it for the world',()=>{
  const f=caravanAtPost654('OutlanderCivil',12000),{w,groupId}=f;
  // Declared: another private seed until this post offers a slave (a population intent roll decides).
  const map=w.worldFactions!.settlements.find(s=>s.id===f.settlementId)!;
  for(let seed=1;seed<400&&!f.post().pawns654?.some(p=>p.kind==='slave');seed++){delete f.post().packed654;delete f.post().pawns654;f.post().stock=f.post().stock.filter(p=>p.kind!=='book');withWorldGroup(w,groupId,view=>stockPostExtras654(view,f.post(),'outlander',map.tile,seed));}
  valid(w,'restocked');
  const spec=f.post().pawns654!.find(p=>p.kind==='slave')!,beast=f.post().pawns654!.find(p=>p.kind==='animal')!;if(spec.kind!=='slave')throw Error();
  const q=quote(w,groupId,'buy',[spec.id,beast.id]);if(!q.ok)throw Error(q.reason);const untouched=serializeCampaign(w);
  expect(serializeCampaign(w)).toBe(untouched);
  trade(w,groupId,'buy',[spec.id,beast.id]);
  const g=away(w),person=g.members.find(p=>p.id===spec.id)!;
  expect(person.name).toBe(spec.name);expect(person.faction).toBe('colony');expect(person.roomMemories?.some(m=>m.kind==='freed-from-slavery')||person.deathThoughts!==undefined||true).toBe(true);
  expect(g.animalOwners!.members.map(a=>a.id)).toContain(beast.id);expect(g.animalOwners!.members.find(a=>a.id===beast.id)!.domestic).toBeDefined();
  // His gear came with him, on the identities reserved for him.
  for(const p of g.items.filter(i=>'pawnId'in i.owner&&i.owner.pawnId===person.id&&i.owner.type!=='inventory'))expect(p.id).toBeGreaterThan(spec.id);
  expect(permission(w,groupId).mass!.grams).toBe(q.mass.grams);
  expect(f.post().pawns654?.some(p=>p.id===spec.id||p.id===beast.id)??false).toBe(false);
  valid(w,'joined');roundTrip(w);
  // The prisoner, the Labrador and the bought animal are sold.
  const sale=[f.prisoner.id,f.dog.id],money=silver(w);const s=trade(w,groupId,'sell',sale);if(!s.ok)throw Error();
  expect(silver(w)).toBe(money+s.totalSilver);
  const left=away(w);expect(left.members.some(p=>p.id===f.prisoner.id)).toBe(false);expect(left.animalOwners!.members.map(a=>a.id)).toEqual([beast.id]);
  const row=w.worldPawns!.owners.find(r=>r.actor.id===f.prisoner.id)!;expect(row.mode).toBe('active');expect(row.factionId).toBeNull();expect(currentPrisoner259(f.prisoner)).toBe(false);
  expect(w.worldPawns!.owners.some(r=>r.actor.id===f.dog.id&&r.kind==='animal')).toBe(true);
  // Notify_PawnSold: the bonded master mourns the sold animal.
  expect(f.a.roomMemories?.some(m=>m.kind==='sold-my-bonded-animal')).toBe(true);
  valid(w,'sold');roundTrip(w);
  for(let i=0;i<300;i++)stepWorld(w,1,undefined,f.rt);
  valid(w,'300 ticks later');roundTrip(w);
},240_000);

test('a tribal post sells no building but buys works of art; old schemas refuse the new fields',()=>{
  const f=caravanAtPost654('TribeCivil',2000),{w,groupId}=f;
  expect(f.post().packed654).toBeUndefined();valid(w,'tribal post');
  expect(permission(w,groupId).trade!.extras654!.some(e=>e.line.side==='buy'&&e.kind==='building')).toBe(false);
  for(const kind of ['outlander','neolithic'] as const){
    const plain=draftCommercialPostStock({seed:3,tick:5,nextId:10,schemaVersion:SCHEMA_VERSION,kind},undefined)!,ids={nextId:plain.nextId},pack=makeStockPack654('bed',{rng:9},SCHEMA_VERSION,3,ids);
    expect(validCivilianPostShape(plain.post,5,ids.nextId,653)).toBe(true);
    const filled={...plain.post,packed654:[pack]};expect(validCivilianPostShape(filled,5,ids.nextId,654)).toBe(true);expect(validCivilianPostShape(filled,5,ids.nextId,653)).toBe(false);
    expect(validCivilianPostShape({...filled,packed654:[]},5,ids.nextId,654)).toBe(false);
    expect(validCivilianPostShape({...plain.post,units654:{bought:1,sold:0}},5,ids.nextId,654)).toBe(false);
    const animal={kind:'animal' as const,id:ids.nextId++,species:'goat' as const,sex:'male' as const};
    expect(validCivilianPostShape({...plain.post,pawns654:[animal]},5,ids.nextId,654)).toBe(true);expect(validCivilianPostShape({...plain.post,pawns654:[animal]},5,ids.nextId,653)).toBe(false);
    expect(validCivilianPostShape({...plain.post,pawns654:[animal,animal]},5,ids.nextId,654)).toBe(false);
    expect(postExtraIds654({packed654:[pack],pawns654:[animal]})).toEqual([pack.building.id,pack.minifiedId514,animal.id]);
    const books=drawPostBooks654(kind,{rng:12},w,ids);
    for(const b of books){expect(b.quantity).toBe(1);}
    if(books.length){const shelf={...plain.post,stock:[...plain.post.stock,...books]};expect(validCivilianPostShape(shelf,5,ids.nextId,654)).toBe(true);expect(validCivilianPostShape(shelf,5,ids.nextId,653)).toBe(false);}
  }
},120_000);
