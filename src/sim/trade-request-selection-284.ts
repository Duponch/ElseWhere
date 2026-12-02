import {isSchema284OrLater} from './schema-compatibility-257.ts';
import {registeredMapForValidation} from './world-map-context.ts';
import {isColonist} from './affiliation.ts';
import {worldSettlementAccess256} from './world-faction-access.ts';
import {planetGeography256} from './planet-geography-256.ts';
import {worldSurfaceApproxDistance} from './world-surface-distances.ts';
import {geographicAverageTileSize256} from './planet-route-256.ts';
import {TRADE_REQUEST_CONTENT_284} from './trade-request-content-284.ts';
import {captureTradeRequestAvailability284} from './trade-request-accessibility-284.ts';
import {captureTradeRequestWealth284,tradeRequestCountDraw284,tradeRequestQuantity284} from './trade-request-rules-284.ts';
import type {World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';

/** Read-only GetMap candidates, in the actual registered map order. The
 * represented home model has no pocket/space maps. Suspended occupants do
 * not become spawned free colonists merely to make a quest possible. */
export function tradeRequestHomeCandidates447(root:CampaignState):readonly {id:number;tile:number;home:World}[] {
 if(root.schemaVersion<447||!root.worldMaps)return [];
 const candidates:{id:number;tile:number;home:World}[]=[];
 for(const row of root.worldMaps.sites){
  if(row.kind!=='settlement'||row.tile===null)continue;
  const home=registeredMapForValidation(root,row.id);if(!home)continue;
  if(home.pawns.some(p=>isColonist(p)&&!p.prisoner&&!p.visitor&&p.state!=='dead'&&!p.health?.death))candidates.push({id:row.id,tile:row.tile,home});
 }
 return candidates;
}

/** Existing nearby-settlement adapter, shared by birth and its dry TestRun.
 * It reads real diplomacy, leaders and open requests; it creates no offer. */
export function tradeRequestSettlementCandidates284(root:CampaignState,homeTile:number){
 const factions=root.worldFactions,planet=root.planet,registry=root.tradeRequests284;
 if(!isSchema284OrLater(root.schemaVersion)||!factions||planet?.revision!==3||!registry)return [];
 const surface=planetGeography256(planet).surface,average=geographicAverageTileSize256(planet),center=surface.tiles[homeTile]!.center;
 return factions.settlements.filter(s=>{
  const access=worldSettlementAccess256(factions,s.id),faction=factions.factions.find(f=>f.id===s.factionId),leader=factions.leaders.find(l=>l.factionId===s.factionId);
  return access.ok&&access.canTrade&&faction&&leader&&leader.pawn.state!=='dead'&&!leader.pawn.health?.death
   &&worldSurfaceApproxDistance(center,surface.tiles[s.tile]!.center,average)<32
   &&!registry.entries.some(q=>q.settlementId===s.id&&(q.status==='offered'||q.status==='accepted'));
 });
}

/** No reward generation or identity allocation. The finite family catalogue,
 * private quantity seed, valuation and accessibility retain their existing
 * documented adapters; this is not allGeneratableItems/ThingDef hash parity. */
export function tradeRequestProductCandidates284(root:CampaignState,home:World){
 const wealth=captureTradeRequestWealth284(home),availability=captureTradeRequestAvailability284(root,home),seed=root.worldMaps!.campaignSeed;
 const eligible=TRADE_REQUEST_CONTENT_284.map(def=>({def,quantity:tradeRequestQuantity284(def.baseMarketValue,wealth.value,tradeRequestCountDraw284(seed,root.tick*10,def.family))}))
  .filter(({def,quantity})=>{const a=availability.get(def.family);return a?.makeable&&a.potential>=quantity;});
 return {wealth,eligible};
}
