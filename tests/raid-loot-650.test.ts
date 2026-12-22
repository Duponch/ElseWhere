import {expect,test} from 'vitest';
import {dropRegistry650,enemyRaid650,members650,raidCamp650,valid650} from './scenarios/raid-camp-650.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {crashlandedProfile} from '../src/sim/game-profile.ts';
import {injurePawn} from '../src/sim/health.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {ITEM_DEFINITIONS} from '../src/sim/items.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {raidEntries} from '../src/sim/raid-space.ts';
import {createMechanoidRaid,enableMechanoidRaids} from '../src/sim/mechanoid-raids.ts';
import {chooseMechanoidComposition} from '../src/sim/mechanoid-raid-composition.ts';
import {damageMechanoidWithBomb} from '../src/sim/mechanoid-impact.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {mechRaidGroup261} from '../src/sim/mechanical-raid-groups-261.ts';
import {RAID_LOOT_GOODS_650,RAID_LOOT_MAKERS_650,distributeRaidLoot650,makeRaidLoot650,raidLootDifficulty650,raidLootShares650,raidLootValue650,type LootLine650,type RaidLootFamily650} from '../src/sim/raid-loot-650.ts';
import type {RaidGroup} from '../src/sim/raid-state.ts';
import type {MechanoidRaidGroup} from '../src/sim/mechanoid-raid-state.ts';
import type {Pawn,World} from '../src/sim/types.ts';

const worth=(lines:readonly LootLine650[])=>lines.reduce((sum,l)=>sum+RAID_LOOT_GOODS_650[l.item as keyof typeof RAID_LOOT_GOODS_650].value*l.quantity,0);
const count=(lines:readonly LootLine650[])=>{const out:Record<string,number>={};for(const l of lines)out[l.item]=(out[l.item]??0)+l.quantity;return out;};
/** The goods of the raid's maker carried in these raiders' inventories. */
const carried=(w:World,pawns:readonly Pawn[])=>w.piles.filter(p=>p.owner.type==='inventory'&&pawns.some(q=>q.id===(p.owner as {pawnId:number}).pawnId));

test('650: the loot value, the four makers and the difficulty are Core\'s',()=>{
 // raidLootValueFromPointsCurve of FactionBase and of the Mechanoid faction.
 expect([35,100,1000,2000,4000,9000].map(p=>raidLootValue650('pirate',p,1))).toEqual([15,120,500,800,1000,1000]);
 expect([35,100,1000,2000,4000,9000].map(p=>raidLootValue650('mechanoid',p,1))).toEqual([8,60,250,400,500,500]);
 expect(raidLootValue650('tribe',550,1)).toBeCloseTo(310,4);
 // Siege: raidLootValueFactor 0.
 expect(raidLootValue650('pirate',2000,1,0)).toBe(0);
 // Difficulty.EffectiveRaidLootPointsFactor: a hard threat scale does not enrich the raid.
 const at=(difficulty:'peaceful'|'community-builder'|'adventure-story'|'strive-to-survive'|'losing-is-fun')=>raidLootDifficulty650({gameProfile:{...crashlandedProfile(),difficulty}} as never);
 expect(raidLootDifficulty650({} as never)).toBeCloseTo(1/.6,5);
 expect(at('peaceful')).toBeCloseTo(1/.3,5);expect(at('community-builder')).toBeCloseTo(1/.3,5);expect(at('adventure-story')).toBeCloseTo(1/.6,5);
 expect(at('strive-to-survive')).toBe(1);expect(at('losing-is-fun')).toBeCloseTo(1/2.2,5);
 expect(RAID_LOOT_MAKERS_650).toEqual({
  outlander:['silver','medicine','component','survival-meal','neutroamine'],tribe:['silver','jade','herbal-medicine','pemmican'],
  pirate:['silver','medicine','survival-meal','flake','yayo','go-juice','wake-up','smokeleaf-joint','luciferium'],mechanoid:['plasteel','component']});
 for(const good of Object.values(RAID_LOOT_GOODS_650)){
  expect(ITEM_DEFINITIONS[good.item].stackLimit,good.item).toBe(good.stack);
 }
});

test('650: ThingSetMaker_MarketValue fills the value without passing it; RaidLootDistributor shares every item',()=>{
 for(const family of ['pirate','outlander','tribe','mechanoid'] as RaidLootFamily650[])for(let seed=1;seed<=150;seed++){
  const value=raidLootValue650(family,100+seed*25,1),loot=makeRaidLoot650(family,value,new VerseRand(seed));
  expect(loot.length).toBeGreaterThan(0);
  expect(worth(loot)).toBeLessThanOrEqual(value*1.0001);expect(worth(loot)).toBeGreaterThan(value*.6);
  for(const l of loot){expect(RAID_LOOT_MAKERS_650[family]).toContain(l.item);expect(l.quantity).toBeLessThanOrEqual(RAID_LOOT_GOODS_650[l.item as keyof typeof RAID_LOOT_GOODS_650].stack);}
  const raiders=Array.from({length:1+seed%9},(_,i)=>({combatPower:50+(i*37)%90,bodySize:1}));
  const shares=distributeRaidLoot650(loot,raiders,new VerseRand(seed+7));
  expect(count(shares.flat())).toEqual(count(loot));
  // The strongest kind is served first.
  const strongest=raiders.reduce((best,r,i)=>r.combatPower>raiders[best]!.combatPower?i:best,0);
  expect(shares[strongest]!.length).toBeGreaterThan(0);
  expect(distributeRaidLoot650(loot,raiders,new VerseRand(seed+7))).toEqual(shares);
 }
 // Ten kilograms a head: 40 units of plasteel (0.25 kg) for the first, the rest for the next one.
 expect(distributeRaidLoot650([{item:'plasteel',quantity:55}],[{combatPower:10,bodySize:1},{combatPower:5,bodySize:1}],new VerseRand(3)))
  .toEqual([[{item:'plasteel',quantity:40}],[{item:'plasteel',quantity:15}]]);
 expect(distributeRaidLoot650([{item:'silver',quantity:30}],[],new VerseRand(3))).toEqual([]);
});

const walkIn=(g:RaidGroup)=>!g.arrival333?.pods&&!g.siege644&&!g.stage330&&!g.breach614&&!g.sapper650;
let camp:World|undefined;
const base=()=>camp??=raidCamp650('none');

test('650: raiders carry their share; the dead and the downed drop it, whoever flees keeps it; save, reload and replay agree',()=>{
 const {w,group}=enemyRaid650(base(),'pirate',900,walkIn);
 const raiders=members650(w,group);
 const shares=raidLootShares650(w,{raidId:group.id,family:'pirate',points:900,raiders:raiders.map(()=>({combatPower:0,bodySize:1}))})!;
 expect(shares).toBeDefined();
 // The whole loot is in their inventories (some kinds are also born with their own goods).
 const held=count(carried(w,raiders).map(p=>({item:p.item,quantity:p.quantity}))),loot=count(shares.flat());
 for(const [item,n] of Object.entries(loot))expect(held[item]??0,item).toBeGreaterThanOrEqual(n);
 expect(w.raids!.active!.assault647).toBeUndefined();
 // Nothing of it is a theft from the colony.
 expect(raiders.every(p=>!p.raid!.steal647)).toBe(true);
 const copy=deserializeWorld(serializeWorld(w));stepWorld(w,20);stepWorld(copy,20);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 // Death: what the raider carried lies around the body, forbidden outside the home area.
 const rich=members650(w,group).filter(p=>carried(w,[p]).some(i=>i.item in loot));
 expect(rich.length).toBeGreaterThan(0);
 const victim=rich[0]!,own=carried(w,[victim]).map(p=>({id:p.id,item:p.item,quantity:p.quantity}));
 injurePawn(w,victim,'brain','crush',99000);stepWorld(w,3);
 expect(victim.state).toBe('dead');
 expect(carried(w,[victim])).toEqual([]);
 for(const [item,n] of Object.entries(count(own as LootLine650[])))
  expect(w.piles.filter(p=>p.owner.type==='ground'&&p.item===item&&Math.max(Math.abs(p.owner.x-victim.x),Math.abs(p.owner.z-victim.z))<=8).reduce((sum,p)=>sum+p.quantity,0),item).toBeGreaterThanOrEqual(n);
 valid650(w);
 // The others flee with their share: it leaves the map with them.
 const total=()=>w.piles.filter(p=>p.item==='silver').reduce((sum,p)=>sum+p.quantity,0);
 const living=members650(w,group).filter(p=>p.state!=='dead'&&p.state!=='downed'),bag=count(carried(w,living).map(p=>({item:p.item,quantity:p.quantity})));
 const beforeSilver=total();
 group.phase='withdraw';group.reason='losses';for(const p of living){p.raid!.exiting=true;p.raid!.goal=null;p.path=[];delete p.tactics;delete p.shooting;delete p.melee;delete p.raid!.trash581;delete p.raid!.sap638;p.x=0;p.z=5+living.indexOf(p);p.moveCooldown=0;delete p.motion;}
 for(let i=0;i<200&&members650(w,group).some(p=>living.includes(p));i++)stepWorld(w);
 expect(members650(w,group).filter(p=>living.includes(p))).toEqual([]);
 const gone=count(w.raids!.departed.filter(d=>living.some(p=>p.id===d.pawnId)).flatMap(d=>d.items.filter(i=>i.kind!=='apparel'&&i.item in bag).map(i=>({item:i.item,quantity:i.quantity})))as LootLine650[]);
 for(const [item,n] of Object.entries(bag))expect(gone[item]??0,item).toBeGreaterThanOrEqual(n);
 expect(total()).toBe(beforeSilver-(bag.silver??0));
 valid650(w);
});

test('650: a downed raider can be stripped of what it still holds; a siege and an older game bring no loot',()=>{
 const {w,group}=enemyRaid650(base(),'outlander',1200,walkIn);
 const raiders=members650(w,group),maker=RAID_LOOT_MAKERS_650.outlander as readonly string[];
 expect(carried(w,raiders).some(p=>maker.includes(p.item))).toBe(true);
 const victim=raiders.find(p=>carried(w,[p]).some(i=>maker.includes(i.item)))!;
 injurePawn(w,victim,'left-leg','crush',99000);injurePawn(w,victim,'right-leg','crush',99000);stepWorld(w,2);
 if(victim.state==='downed'){
  // Pawn_InventoryTracker.DropAllNearPawn when it falls; its clothes are left to strip.
  expect(carried(w,[victim]).some(p=>maker.includes(p.item))).toBe(false);
  expect(applyCommand(w,{type:'strip-designate',targetId:victim.id,enabled:true} as never)).toMatchObject({ok:true});
 }
 valid650(w);
 const siege=enemyRaid650(base(),'pirate',2000,g=>!!g.siege644);
 expect(raidLootShares650(siege.w,{raidId:siege.group.id,family:'pirate',points:2000,siege:true,raiders:[{combatPower:1,bodySize:1}]})).toBeUndefined();
 expect(carried(siege.w,members650(siege.w,siege.group)).some(p=>p.item==='silver')).toBe(false);
 const old={...siege.w,schemaVersion:649} as unknown as World;
 expect(raidLootShares650(old,{raidId:1,family:'pirate',points:2000,raiders:[{combatPower:1,bodySize:1}]})).toBeUndefined();
});

test('650: the share of a raider still in its pod is saved, given at the opening and refused before 650',()=>{
 const {w,group}=enemyRaid650(base(),'pirate',1500,g=>!!g.arrival333?.pods&&!g.siege644&&!g.sapper650);
 const pods=group.arrival333!.pods!,rows=pods.filter(p=>p.loot650);
 expect(rows.length).toBeGreaterThan(0);
 const loot=count(rows.flatMap(p=>p.loot650!));
 const text=serializeWorld(w);
 expect(deserializeWorld(text).raids!.active!.arrival333!.pods!.map(p=>p.loot650)).toEqual(pods.map(p=>p.loot650));
 // An older schema refuses the field, and the old projection of the same game loads.
 const forged=JSON.parse(text);(forged.world??forged).schemaVersion=649;
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
 const old=deserializeWorld(asOldSchema(text,649));
 expect(old.raids!.active!.arrival333!.pods!.every(p=>!p.loot650)).toBe(true);
 const copy=deserializeWorld(text);
 for(let i=0;i<600&&group.arrival333?.pods?.some(p=>p.openedAtCore===undefined);i++)stepWorld(w);
 const raiders=members650(w,group);expect(raiders.length).toBeGreaterThan(0);
 const held=count(w.piles.filter(p=>p.owner.type==='inventory'||p.owner.type==='ground').map(p=>({item:p.item,quantity:p.quantity})) as LootLine650[]);
 for(const [item,n] of Object.entries(loot))expect(held[item]??0,item).toBeGreaterThanOrEqual(n);
 valid650(w);
 stepWorld(copy,30);const again=deserializeWorld(text);stepWorld(again,30);expect(serializeWorld(again)).toBe(serializeWorld(copy));
});

test('650: a raid of machines keeps its loot until one is destroyed, then it falls next to the carcass',()=>{
 const w=structuredClone(base());expect(enableMechanoidRaids(w)).toBe(true);
 let group:MechanoidRaidGroup|null=null;
 for(let seed=1;seed<60&&!group;seed++){
  const random={rng:seed*977+5},composition=chooseMechanoidComposition(1500,random,true,w.schemaVersion);if(!composition?.roster.length)continue;
  const sites=raidEntries(w,seed,composition.roster.length,{x:w.width-1,z:0});if(!sites)continue;
  group=createMechanoidRaid(w,composition,random,sites,false,undefined,1500);
 }
 dropRegistry650(w);
 const rows=group!.loot650!;expect(rows.length).toBeGreaterThan(0);
 expect(rows.flatMap(r=>r.items).every(l=>l.item==='plasteel'||l.item==='component')).toBe(true);
 expect(worth(rows.flatMap(r=>r.items))).toBeLessThanOrEqual(raidLootValue650('mechanoid',1500,raidLootDifficulty650(w))*1.0001);
 const text=serializeWorld(w);
 const forged=structuredClone(w);(forged as {schemaVersion:number}).schemaVersion=649;expect(validateWorld(forged).length).toBeGreaterThan(0);
 expect(()=>deserializeWorld(asOldSchema(text,649))).not.toThrow();
 const row=structuredClone(rows[0]!),machine=w.mechanoids!.find(m=>m.id===row.id)!,before=count(w.piles.filter(p=>p.owner.type==='ground').map(p=>({item:p.item,quantity:p.quantity})) as LootLine650[]);
 for(let k=0;k<60&&machine.state!=='dead';k++)damageMechanoidWithBomb(w,machine,effectiveCore297(w),200,1);
 stepWorld(w,3);
 const after=count(w.piles.filter(p=>p.owner.type==='ground').map(p=>({item:p.item,quantity:p.quantity})) as LootLine650[]);
 for(const [item,n] of Object.entries(count(row.items)))expect((after[item]??0)-(before[item]??0),item).toBe(n);
 expect((mechRaidGroup261(w,group!.id)?.loot650??[]).some(r=>r.id===row.id)).toBe(false);
 valid650(w);
});
