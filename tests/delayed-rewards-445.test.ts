import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {foodWorkstationCamp} from './scenarios/food-workstations';
import {advanceWorldCore297} from '../src/sim/engine';
import {effectiveCore297} from '../src/sim/core-phase-297';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots';
import {registerDelayedRewards445} from '../src/sim/delayed-reward-save-445';
import {delayedRewardPodsForMap445} from '../src/sim/delayed-rewards-445';
import {ImportContext} from '../src/import/rimworld/convert';
import {ImportNotes} from '../src/import/rimworld/notes';
import {readRwsSave} from '../src/import/rimworld/rws-save';
import {at,parseXml} from '../src/import/rimworld/xml';
import {importDelayedReward445} from '../src/import/rimworld/import-delayed-rewards-445';
import {importRwsWorldQuests} from '../src/import/rimworld/import-world-quests';
import type {World} from '../src/sim/types';

const cargo='<li><def>ComponentIndustrial</def><id>ComponentIndustrial991</id><health>60</health><stackCount>5</stackCount></li><li Class="ThingWithComps"><def>Gun_BoltActionRifle</def><id>Gun_BoltActionRifle992</id><health>70</health><quality>Good</quality><stackCount>1</stackCount></li>';
function fixture(contents=cargo){
 const w=foodWorkstationCamp(),save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')),ctx=new ImportContext(save,save.maps[0]!,w,new ImportNotes(),false);
 const signal='Quest77.OuterNodeCompleted0';
 const q=parseXml(`<li><id>77</id><root>DelayedRewardDropPods</root><name>Promesse tenue</name><description>Les objets promis.</description><hidden>True</hidden><appearanceTick>359000</appearanceTick><acceptanceTick>359000</acceptanceTick><parts>
 <li Class="QuestPart_DropPods"><inSignal>${signal}</inSignal><mapParent>${save.maps[0]!.parent}</mapParent><destroyItemsOnCleanup>True</destroyItemsOnCleanup><items>${contents}</items></li>
 <li Class="QuestPart_QuestEnd"><inSignal>${signal}</inSignal><outcome>Unknown</outcome></li>
 <li Class="QuestPart_Delay"><state>Enabled</state><enableTick>${save.ticksGame-127}</enableTick><delayTicks>134</delayTicks><outSignalsCompleted><li>${signal}</li></outSignalsCompleted></li></parts></li>`);
 return {w,ctx,q};
}
function valid(w:World){expect(validateWorld(w)).toEqual([]);const save=serializeWorld(w);expect(serializeWorld(deserializeWorld(save))).toBe(save);expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,0,true))).status).toBe('applied');}
function core(w:World,count=1){for(let i=0;i<count;i++)advanceWorldCore297(w);}

it('imports the actual queued Core graph and transfers its original goods through real timed capsules exactly once',()=>{
 const {w,ctx,q}=fixture();
 ctx.save.game.children.push(parseXml('<questManager><quests/></questManager>'));at(ctx.save.game,'questManager/quests')!.children.push(q);
 importRwsWorldQuests(ctx);
 const queued=w.delayedRewards445!.waiting[0]!,ids=queued.packages.flatMap(p=>p.items.map(i=>i.id));
 expect(queued.dueAtCore-effectiveCore297(w)).toBe(7);expect(queued.packages).toHaveLength(2);expect(w.piles.some(p=>ids.includes(p.id))).toBe(false);valid(w);
 core(w,6);expect(w.delayedRewards445!.pods).toEqual([]);core(w);
 expect(w.delayedRewards445!.waiting).toEqual([]);expect(w.delayedRewards445!.pods).toHaveLength(2);
 expect(w.history407!.quests408!.find(q=>q.id===77)).toMatchObject({root:'DelayedRewardDropPods',outcome:'Unknown',hidden:true});
 expect(delayedRewardPodsForMap445(w)).toHaveLength(2);expect(new Set(w.delayedRewards445!.pods.map(p=>`${p.cell.x},${p.cell.z}`)).size).toBe(2);
 for(const p of w.delayedRewards445!.pods){expect(p.landAtCore-p.dispatchedAtCore).toBeGreaterThanOrEqual(120);expect(p.openAtCore-p.landAtCore).toBe(111);}
 valid(w);const copy=deserializeWorld(serializeWorld(w));
 for(const state of [w,copy]){for(let i=0;i<400&&state.delayedRewards445;i++)core(state);expect(state.delayedRewards445).toBeUndefined();valid(state);}
 expect(serializeWorld(copy)).toBe(serializeWorld(w));expect(w.piles.filter(p=>ids.includes(p.id))).toHaveLength(2);
 expect(w.piles.find(p=>p.id===ctx.thingIds.get('ComponentIndustrial991'))).toMatchObject({item:'component',quantity:5});
 expect(w.piles.find(p=>p.id===ctx.thingIds.get('Gun_BoltActionRifle992'))).toMatchObject({item:'bolt-action-rifle',weapon:{quality:'good',hitPoints:70}});
 expect(w.piles.some(p=>p.item==='slag-steel-chunk')).toBe(false);const after=serializeWorld(w);core(w,30);expect(w.piles.filter(p=>ids.includes(p.id))).toHaveLength(2);expect(after).not.toBe(serializeWorld(w));
});

it('rejects altered signals, unsupported Things and duplicate originals without allocating a partial owner',()=>{
 for(const kind of ['signal','unsupported','duplicate'] as const){
  const {w,ctx,q}=fixture(kind==='unsupported'?cargo+'<li><def>UnsupportedReward</def><id>UnsupportedReward993</id></li>':kind==='duplicate'?cargo+cargo:cargo);
  if(kind==='signal')at(q,'parts')!.children[0]!.children.find(n=>n.name==='inSignal')!.text='AnotherQuest.Signal';
  const before=serializeWorld(w),ids=[...ctx.thingIds];expect(importDelayedReward445(ctx,q)).toBeTypeOf('string');expect(serializeWorld(w)).toBe(before);expect([...ctx.thingIds]).toEqual(ids);
 }
});

it('strictly validates holder identity, empty fields and closed future ownership',()=>{
 const {w,ctx,q}=fixture();expect(importDelayedReward445(ctx,q)).toBeUndefined();valid(w);
 const saved=structuredClone(w),p=saved.delayedRewards445!.waiting[0]!.packages[0]!;
 expect(registerDelayedRewards445(saved,444,new Set()).length).toBeGreaterThan(0);
 expect(registerDelayedRewards445(saved,445,new Set([p.id])).length).toBeGreaterThan(0);
 p.items[0]!.id=p.id;expect(registerDelayedRewards445(saved,445,new Set()).length).toBeGreaterThan(0);
 const extra=structuredClone(w);Object.assign(extra.delayedRewards445!,{receiptOnly:true});expect(registerDelayedRewards445(extra,445,new Set()).length).toBeGreaterThan(0);
});

it('does not generate the hidden root as an ordinary storyteller opportunity',()=>{
 const {w}=fixture();core(w,100);expect(w.delayedRewards445).toBeUndefined();expect(w.history407?.quests408?.some(q=>q.root==='DelayedRewardDropPods')).not.toBe(true);
});
