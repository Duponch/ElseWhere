import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {homeIncidentsBlocked261,escapeShipHome565} from '../src/sim/temp-map-incidents-261';
import {medicalCamp} from './scenarios/health';
import type {World} from '../src/sim/types';

// CaravanEnterMapUtility only marks the arriving pawns UnloadEverything: a
// member of an arrival still unloading is drafted at once and unloads later.
function arrival(version:number){
 const w=medicalCamp(2,32);(w as {schemaVersion:number}).schemaVersion=version;const p=w.pawns[0]!;
 const id=w.nextId++;w.piles.push({id,item:'wood',kind:'wood',quantity:10,owner:{type:'inventory',pawnId:p.id}} as World['piles'][number]);
 const state={phase:'unloading',id:w.nextId++,startedAt:w.tick,destination:1,memberIds:[p.id],pendingPileIds:[id],ledger:{foodLoaded:0,foodConsumed:0,medicineUsed:0,silverLoaded:0,silverPaid:0,silverEarned:0,cargoLoaded:{cloth:0,'muffalo-wool':0},sold:{cloth:0,'muffalo-wool':0},bought:{medicine:0,component:0}}};
 const map=w.worldMaps!.rootMapId;w.worldGroups!.groups.push({originMapId:map,localMapId:map,context:{seed:w.seed,width:w.width,height:w.height},state} as never);
 return {w,p,id};
}
test('a member of an unloading arrival is drafted at once and unloads once released (565)',()=>{
 const old=arrival(564);
 expect(applyCommand(old.w,{type:'draft',pawnIds:[old.p.id],enabled:true})).toMatchObject({ok:false,reason:expect.stringContaining('préparation du groupe')});
 const {w,p,id}=arrival(565);
 expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
 stepWorld(w,60);
 expect(w.piles.find(i=>i.id===id)?.owner).toEqual({type:'inventory',pawnId:p.id});expect(w.worldGroups!.groups[0]?.state).toMatchObject({phase:'unloading'});
 expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:false}).ok).toBe(true);
 for(let i=0;i<200&&w.worldGroups!.groups.length;i++)stepWorld(w,1);
 expect(w.worldGroups!.groups).toEqual([]);expect(w.piles.find(i=>i.id===id)?.owner.type).toBe('ground');
});
// EscapeShip (WorldObjects.xml) carries Map_PlayerHome: its map runs the home
// calendars it was generated with; other quest sites stay Map_Misc.
function site(escape:boolean,version:number):World {
 return {schemaVersion:version,tick:60001,seed:42,rng:29111,gameProfile:{},worldMaps:{rootMapId:0,sites:[{id:0,kind:'quest-site',target263:{revision:1,kind:'quest-site',siteId:1}}]},
  worldSites263:{entries:[{id:1,kind:'item-stash',...escape?{escapeShip419:{reactorId:7}}:{}}]}} as unknown as World;
}
test('the escape ship map is a player home for incidents from 565, other quest sites are not',()=>{
 expect(escapeShipHome565(site(true,565))).toBe(true);expect(homeIncidentsBlocked261(site(true,565))).toBe(false);
 expect(homeIncidentsBlocked261(site(true,564))).toBe(true);
 expect(escapeShipHome565(site(false,565))).toBe(false);expect(homeIncidentsBlocked261(site(false,565))).toBe(true);
});
