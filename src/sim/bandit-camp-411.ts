import {isGunTurret406} from './autocannon-406.ts';
import {rotAge} from './food-preservation.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {nearbyGround,groundCapacity} from './ground-placement.ts';
import {healthRandom} from './health.ts';
import {refreshStock} from './materials.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {shelfAt} from './shelf-storage.ts';
import {assignPileOwner} from './pile-index.ts';
import {flushRegisteredMap,registeredMap} from './world-map-context.ts';
import type {CampaignState} from './world-map-state.ts';
import {draftItemStashGoods263,itemStashValue263} from './world-site-goods-263.ts';
import {campaignAiCoreRewardChance559,isTribalFactionDef559} from './ai-core-reward-559.ts';
import type {ItemStash263} from './world-sites-state-263.ts';

/** Separate quest purpose on the same physical Site/map admission. Its items
 * are the escrowed fee, never the objects in the outpost's own room. */
export interface BanditCamp411 {
 requesterId:number|null;
 rewardMapId:number;
 paidAtCore?:number;
 packedRewards?:PackedFurniture[];
 lostPackedIds?:number[];
}

export function retireBanditPacks411(site:ItemStash263):void {
 const commission=site.bandit411;
 if(!commission?.packedRewards)return;
 commission.lostPackedIds=commission.packedRewards.map(p=>p.building.id);
 delete commission.packedRewards;
}

export function prepareBanditCamp411(root:CampaignState,points:number,chooseTile:(home:number,draw:()=>number)=>number|undefined,questRandom?:import('./quest-generation-random-447.ts').QuestGenerationRandom447):
 {site:ItemStash263;commit():void}|undefined {
 const registry=root.worldSites263,factions=root.worldFactions,home=root.worldMaps?.sites.find(s=>s.kind==='settlement'&&s.tile!==null);
 if(root.schemaVersion<411||!registry||registry.entries.length>=256||!factions||!home||home.tile===null||points<350)return;
 const {playerFactionId:player}=factions;
 const relation=(a:number,b:number)=>factions.relations.find(r=>r.aId===Math.min(a,b)&&r.bId===Math.max(a,b))?.kind;
 const actual=factions.factions.filter(f=>f.id!==player&&!f.hidden&&!f.lifecycle259?.defeated&&factions.leaders.some(l=>l.factionId===f.id));
 const enemies=actual.filter(f=>relation(f.id,player)==='hostile');
 const requests=actual.filter(f=>relation(f.id,player)!=='hostile'&&enemies.some(enemy=>relation(enemy.id,f.id)==='hostile'));
 if(!requests.length)return;
 const stream={rng:root.rng},draw=()=>questRandom?questRandom.draw():healthRandom(stream);
 const asker=requests[Math.floor(draw()*requests.length)]!;
 const foes=enemies.filter(enemy=>relation(enemy.id,asker.id)==='hostile');
 const factionId=foes[Math.floor(draw()*foes.length)]!.id,tile=chooseTile(home.tile,draw);
 if(tile===undefined)return;
 const id=registry.nextId,atCore=root.tick*10;
 const threatPoints=Math.min(10000,points*.6);
 // Schema 559: the GiveRewards choice draws Reward_ItemsStandard for the asker.
 const aiCoreChance=campaignAiCoreRewardChance559(root,itemStashValue263(threatPoints*1.75)*1.3,isTribalFactionDef559(asker.def));
 const reward=draftItemStashGoods263(id,root.nextId,threatPoints*1.75,root.tick,stream.rng,root.schemaVersion,questRandom,aiCoreChance);
 if(!reward)return;
 stream.rng=reward.rng;
 const durationDays=questRandom?questRandom.integerInclusive(12,28):12+Math.floor(draw()*17);
 const site:ItemStash263={kind:'item-stash',id,tile,factionId,threat:{kind:'outpost',factionId,points:threatPoints},
  createdAtCore:atCore,heldAtCore:atCore,expiresAtCore:atCore+durationDays*60_000,mapId:null,items:reward.items,
  bandit411:{requesterId:asker.id,rewardMapId:home.id}};
 return {site,commit(){root.rng=stream.rng;root.nextId=reward.nextId;registry.nextId++;registry.entries.push(site);}};
}

/** BanditCamp reacts to the actual defeat signal of its admitted outpost.
 * The payout preflights every stack before freeing its original owner. */
export function advanceBanditCamp411(root:CampaignState,site:ItemStash263):void {
 const quest=site.bandit411;
 if(!quest||quest.paidAtCore!==undefined||site.mapId===null||site.closed)return;
 const camp=registeredMap(root,site.mapId);
 if(!camp||camp.pawns.some(p=>p.worldAffiliation259?.factionId===site.factionId&&p.state!=='dead'&&p.state!=='downed')
   ||camp.structures.some(s=>s.factionId===site.factionId&&(isGunTurret406(s.kind)||s.kind==='mortar')))return;
 const home=registeredMap(root,quest.rewardMapId);
 if(!home||home.piles.length+site.items.length>32768||home.packed.length+(quest.packedRewards?.length??0)>4096)return;
 const anchor=home.pawns.find(p=>p.state!=='dead')??{x:Math.floor(home.width/2),z:Math.floor(home.height/2)};
 const cells=nearbyGround(home,anchor),used=new Set<number>(),placements=[];
 for(const pile of home.piles)if(pile.owner.type==='ground')used.add(pile.owner.x+pile.owner.z*home.width);
 for(const pack of home.packed)if(pack.owner.type==='ground')used.add(pack.owner.x+pack.owner.z*home.width);
 for(const pile of site.items){
  const place=cells.find(c=>!used.has(c.x+c.z*home.width)&&groundCapacity(home,c,pile.item)>=pile.quantity);
  if(!place)return;
  used.add(place.x+place.z*home.width);
  placements.push({pile,place});
 }
 const packages=[];
 for(const pack of quest.packedRewards??[]){
  const place=cells.find(c=>!used.has(c.x+c.z*home.width)&&!shelfAt(home,c)&&groundCapacity(home,c,'wood')>0);
  if(!place)return;
  used.add(place.x+place.z*home.width);packages.push({pack,place});
 }
 for(const {pile,place} of placements){
  assignPileOwner(pile,{type:'ground',...place});
  if(pile.rot)pile.rot={progress:rotAge(pile,Math.floor(site.heldAtCore/10)),atTick:home.tick};
 }
 appendPileEntries(home.piles,...site.items);
 for(const {pack,place} of packages){pack.owner={type:'ground',...place};home.packed.push(pack);}
 delete quest.packedRewards;
 quest.paidAtCore=root.tick*10;site.items=[];
 refreshStock(home);flushRegisteredMap(home);
 const events=root.worldGroups?.events;
 if(events){
  events.push({tick:root.tick,type:'command',message:'Le camp de bandits est neutralisé. La récompense a été livrée.'});
  if(events.length>80)events.splice(0,events.length-80);
 }
}
