import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {caveRadialPattern256} from './local-cave-radial-256.ts';
import {meteoriteMineable465,meteoriteRockHp465,type MeteoriteRock465} from './meteorite-state-465.ts';
import {meteoriteSubstrate465} from './meteorite-cells-465.ts';
import {NATURAL_TERRAIN_DEFINITIONS_256,type NaturalTerrainId256} from './local-terrain-definitions-256.ts';
import {damageResource,resourceMaxHp} from './thing-damage.ts';
import {markTerrainCellChanged} from './terrain-mutation-journal.ts';
import {FLOOR_DEFINITIONS} from './flooring.ts';
import {neutralLossPlan} from './destruction-losses.ts';
import {destroyBridge} from './bridge.ts';
import {refreshDuckWaterCell256} from './duck-water-256.ts';
import {reconcileRoofSupport} from './roofing.ts';
import type {World,Cell,Tile} from './types.ts';

/** Mineables are Buildings, not loose item stacks. GenPlace's three radial
 * passes keep the first best quality, returning early only for Perfect. */
export function meteoritePlaceCell465(w:World,centre:Cell):Cell|undefined {
 const physical=captureActualLocalDistricts256(w),pattern=caveRadialPattern256(12.9),middle=caveRadialPattern256(3).count,root=centre.z*w.width+centre.x;
 const rootDistrict=physical.district(root)?.id;
 const quality=(c:Cell):number=>{
  if(c.x<0||c.z<0||c.x>=w.width||c.z>=w.height)return 0;
  const i=c.z*w.width+c.x,tile=w.tiles[i]!;
  if(!physical.normalWalkable(i)||!meteoriteSubstrate465(w,i)||w.geysers?.items.some(g=>c.x>=g.x&&c.x<=g.x+1&&c.z>=g.z&&c.z<=g.z+1))return 0;
  // Both incoming and existing Mineables are saveCompressible: never replace
  // an existing natural rock just to place the next block in this holder.
  if(tile.mineable||tile.collapsedRock)return 0;
  if(w.piles.some(p=>p.owner.type==='ground'&&p.owner.x===c.x&&p.owner.z===c.z)
    ||w.packed.some(p=>p.owner.type==='ground'&&p.owner.x===c.x&&p.owner.z===c.z)
    ||w.stockpiles.some(p=>p.x===c.x&&p.z===c.z)||w.growingZones.some(zone=>zone.cells.includes(i))
    ||w.jobs.some(j=>j.x===c.x&&j.z===c.z))return 0;
  // There is no generic native RecoverFromUnwalkablePositionOrKill yet.
  // Never teleport a resident actor or silently cancel its clinical driver.
  if(w.pawns.some(p=>p.x===c.x&&p.z===c.z&&p.state!=='dead')||w.wildlife?.animals.some(p=>p.x===c.x&&p.z===c.z&&p.state!=='dead')||w.mechanoids?.some(p=>p.x===c.x&&p.z===c.z&&p.state!=='dead'))return 0;
  // Generic GenSpawn.WipeExistingThings(Vanish) has no native equivalent for
  // every Elsewhere building yet. The caller declares this boundary rather
  // than substituting Bomb destruction, salvage and different quest signals.
  if(physical.edifice(i))return 0;
  if(physical.district(i)?.id!==rootDistrict)return 2;
  if(w.resources.some(r=>r.x===c.x&&r.z===c.z))return 3;
  return 4;
 };
 let best:Cell|undefined,score=0;
 for(const end of [9,middle,pattern.count]){
  for(let i=0;i<end;i++){
   const offset=pattern.offsets[i]!,c={x:centre.x+offset[0],z:centre.z+offset[1]},q=quality(c);
   if(q>score){best=c;score=q;}if(score===4)break;
  }
  if(score>=3)return best;
 }
 return best;
}
/** One authoritative no-salvage transition; the retained substrate is the
 * original terrain, never a new rough-stone floor inferred from its ore. */
export function placeMeteoriteRock465(w:World,rock:MeteoriteRock465,cell:Cell,centre:Cell):boolean {
 const index=cell.z*w.width+cell.x,tile=w.tiles[index],facts=meteoriteMineable465(rock.def);
 if(!facts||!tile||!Object.hasOwn(NATURAL_TERRAIN_DEFINITIONS_256,tile.terrain)||!meteoriteSubstrate465(w,index))return false;
 for(const plant of [...w.resources])if(plant.x===cell.x&&plant.z===cell.z&&!damageResource(w,plant,resourceMaxHp(plant),'replacement'))return false;
 if((cell.x-centre.x)**2+(cell.z-centre.z)**2<=16){
  if(tile.bridge&&!destroyBridge(w,cell,'bomb',50))return false;
  const current=w.tiles[index]!;
  if(current.floor){
   const recipe=FLOOR_DEFINITIONS[current.floor],items=recipe.ingredients?Object.fromEntries(recipe.ingredients.map(c=>[c.item,c.quantity])):recipe.item&&recipe.quantity?{[recipe.item]:recipe.quantity}:{},loss=neutralLossPlan(w,{items});
   if(!loss)return false;w.destroyed=loss;delete current.floor;delete current.paint438;
  }
 }
 const current=w.tiles[index]!,stone=facts.stone??current.stone??w.site!.stones[0]!,next:Tile={...current,terrain:'rock',stone,mineable:{id:rock.id,def:rock.def,terrain:current.terrain as NaturalTerrainId256},...facts.ore?{ore:facts.ore}:{},...rock.damage?{miningDamage:rock.damage}:{}};
 delete next.smoothedWall367;delete next.collapsedRock;
 if(!facts.ore)delete next.ore;if(!rock.damage)delete next.miningDamage;delete next.miningYield;
 if(rock.damage!==undefined&&rock.damage>=meteoriteRockHp465(rock.def))return false;
 w.tiles[index]=next;markTerrainCellChanged(w.tiles,index);refreshDuckWaterCell256(w,cell);reconcileRoofSupport(w);
 return true;
}
