import type {CampaignState} from './world-map-state.ts';
import type {HumanOwnershipCapture,HumanOwnerSlot} from './human-owners.ts';
import type {RelationshipPerson} from './relationship-state.ts';
/** Sole campaign capture of SitePart.things, never one capture per map. */
export function captureRescueSiteHumans447(root:CampaignState):HumanOwnershipCapture {
 const slots:HumanOwnerSlot[]=[],byId=new Map<number,HumanOwnerSlot>(),people=new Map<number,RelationshipPerson>();
 if(root.schemaVersion>=447)for(const site of root.worldSites263?.entries??[]){
  if(site.kind!=='item-stash'||!site.rescue447?.held)continue;
  const {pawn,items}=site.rescue447.held;
  if(byId.has(pawn.id)||site.closed||site.mapId!==null)throw Error('Rescue human has conflicting physical ownership');
  const slot:HumanOwnerSlot={id:pawn.id,name:pawn.name,kind:'quest-site',simulation:'frozen',place:{kind:'planet',tile:site.tile},status:'away',validationTick:site.heldAtCore/10,pawn,items,packed:[]};
  slots.push(slot);byId.set(pawn.id,slot);people.set(pawn.id,{id:pawn.id,name:pawn.name,status:'away'});
 }
 return {byId,people,slots,pawnOwners:slots,local:[],away:[],contained:slots,terminals:[],frozen:[],census:{localOwned:0,localLiving:0,localDead:0,containedOwned:slots.length,containedLiving:slots.length,containedPiles:slots.reduce((n,s)=>n+s.items.length,0),legacyAwayOwned:0,legacyAwayLiving:0,groupAwayOwned:0,groupAwayLiving:0,terminalOwned:0,frozenPawnArchives:0,simpleDepartureIdentities:0,knownHumans:people.size,mapPiles:0,legacyTravelPiles:0,groupTravelPiles:0,terminalPiles:0,archivedPiles:0,postPiles:0,archivedPacked:0}};
}
