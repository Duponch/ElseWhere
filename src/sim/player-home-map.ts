import type {World} from './types.ts';

/** Core Map.IsPlayerHome: the colony's settled map, never a camp, battlefield or
 * visited site. A world without a campaign registry is its own historical home. */
export function isPlayerHomeMap(world:World):boolean {
  const campaign=world.campaignMap;
  if(!campaign)return true;
  if(campaign.revision!==2)return campaign.active==='home';
  const current=campaign.maps.find(map=>map.id===campaign.activeMapId);
  return !current||current.kind==='settlement';
}
