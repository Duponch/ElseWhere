import {notices659} from './notices-659.ts';
import {apparelDefinition,hasApparelParts,wornApparel} from './apparel-rules.ts';
import {beginAutomaticEquipment} from './equipment.ts';
import {comfortableTemperature} from './heat-rules.ts';
import {TemperatureView,thermalLayout} from './temperature.ts';
import {groundFire} from './fire-rules.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {prisonerAllowedCell} from './prison-space.ts';
import type {RoomTopology} from './room-topology.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';

/* JobGiver_PrisonerGetDressed (schema 659): a secure prisoner with bare legs,
 * then a bare chest, puts on a garment lying in the cell, forbidden or not. */

/** Pawn.SafeTemperatureRange: ten degrees beyond the comfortable range. */
export const SAFE_MARGIN_659=10;
const GROUPS=[['left-leg','right-leg'],['torso']] as const;
const covers=(pile:MaterialPile,group:readonly string[]):boolean=>(apparelDefinition(pile).coverage.parts as readonly string[]).some(p=>group.includes(p));

/** A nudist stays bare as long as the cold is not dangerous. */
const staysBare=(world:World,p:Pawn):boolean=>!!p.traits?.includes('nudist')
  &&new TemperatureView(world,thermalLayout(world)).at(world,p)>=comfortableTemperature(world,p).min-SAFE_MARGIN_659;

/** `true` when the decision of this tick is taken: a garment chosen, or the
 * search for its route put off for want of budget. */
export function prisonerGetsDressed659(world:World,p:Pawn,context:NeedContext,topology:()=>RoomTopology):boolean {
  // Read when a new occupation is chosen, not at each step of a walk.
  if(p.path.length||!notices659(world)||p.need||p.equipmentTask||p.prisoner?.escape||p.prisoner?.releasedAt!==undefined)return false;
  const worn=wornApparel(world,p),bare=GROUPS.filter(group=>!worn.some(w=>covers(w,group)));
  if(!bare.length)return false;
  let garments:MaterialPile[]|undefined;
  for(const group of bare){
    garments??=world.piles.filter(i=>i.kind==='apparel'&&!!i.apparel&&i.owner.type==='ground'&&prisonerAllowedCell(world,p,i.owner,topology()))
      .sort((a,b)=>(a.owner as Cell).z-(b.owner as Cell).z||(a.owner as Cell).x-(b.owner as Cell).x);
    for(const pile of garments){
      const cell=pile.owner as Cell;
      if(!covers(pile,group)||!hasApparelParts(p,pile)||world.fires?.items.some(f=>groundFire(f)&&f.x===cell.x&&f.z===cell.z))continue;
      if(staysBare(world,p))return false;
      const reach=context.search(new Set([cell.z*world.width+cell.x]));
      if(!reach)return true;
      const forbidden=pile.apparel!.forbidden;
      if(forbidden)delete markPileContentWrite379(pile.apparel!).forbidden;
      if(beginAutomaticEquipment(world,p,pile.id,'wear',reach))return true;
      if(forbidden)markPileContentWrite379(pile.apparel!).forbidden=true;
    }
  }
  return false;
}
