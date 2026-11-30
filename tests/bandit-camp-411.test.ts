import {expect,it} from 'vitest';
import {advanceBanditCamp411} from '../src/sim/bandit-camp-411.ts';
import {captureLocalMap,initialWorldRegistry} from '../src/sim/world-map-context.ts';
import type {PackedFurniture} from '../src/sim/furniture-rules.ts';
import type {ItemStash263} from '../src/sim/world-sites-state-263.ts';
import {medicalCamp} from './scenarios/health.ts';

it('keeps the original camp commission in escrow while a defender is asleep, then pays once on defeat',()=>{
 const home=medicalCamp(),camp=medicalCamp(),foe=camp.pawns[0]!;
 initialWorldRegistry(home);
 foe.worldAffiliation259={revision:1,factionId:6,hostFactionId:null,guestStatus:'Guest'};
 foe.state='sleeping';
 home.worldMaps!.sites.push({id:1,tile:12,kind:'quest-site',createdAt:home.tick,map:captureLocalMap(camp),visit:null});
 const pile={id:home.nextId++,kind:'gold' as const,item:'gold' as const,quantity:73,owner:{type:'world-site263' as const,siteId:1}};
 const packed:PackedFurniture={building:{id:home.nextId++,kind:'small-sculpture',x:0,z:0,orientation:0,footprint:'standard',material:'steel',quality:'normal'},owner:{type:'ground',x:0,z:0}};
 const site:ItemStash263={id:1,kind:'item-stash',tile:12,factionId:6,mapId:1,createdAtCore:home.tick*10,
  expiresAtCore:null,heldAtCore:home.tick*10,items:[pile],threat:{kind:'outpost',factionId:6,points:220},
  bandit411:{requesterId:3,rewardMapId:0,packedRewards:[packed]}};
 advanceBanditCamp411(home,site);
 expect(site.items).toEqual([pile]);expect(home.piles.some(p=>p.id===pile.id)).toBe(false);
 expect(home.packed).toEqual([]);
 foe.state='downed';
 advanceBanditCamp411(home,site);
 expect(site.bandit411?.paidAtCore).toBe(home.tick*10);
 expect(site.items).toEqual([]);
 expect(home.piles.find(p=>p.id===pile.id)).toBe(pile);
 expect(home.packed).toEqual([packed]);
 expect(home.packed[0]).toBe(packed);
 expect(pile.owner).toMatchObject({type:'ground'});
 advanceBanditCamp411(home,site);
 expect(home.piles.filter(p=>p.id===pile.id)).toHaveLength(1);
});
