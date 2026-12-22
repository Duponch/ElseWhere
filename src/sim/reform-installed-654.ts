/** Schema 654: `Dialog_FormCaravan` on a reform offers `AllReachableColonyItems`
 * with `canMinify`: every minifiable building standing on the map, of the player
 * or of nobody, not under fog, leaves as a package without anyone taking it
 * apart (Core 1.6 facts, rewritten here; the source checks neither reach nor
 * reservation for a building). The package is what an uninstall would leave:
 * the same identity, material, quality, damage, work of art and contents,
 * without the states that `DeSpawn` ends. No new saved field. */
import {pauseGlowPod256} from './cave-glowpod-minification-256.ts';
import {footprintCells} from './definitions.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {createFlowerPotState,flowerPotCanUninstall} from './flower-pot.ts';
import {minifiable,type PackedFurniture} from './furniture-rules.ts';
import {validGroupFreightPack258} from './group-freight-contract-258.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {Structure,World} from './types.ts';

/** `t.def.Minifiable`, `Faction == null || Faction.IsPlayer`, not fogged. */
function offered(w:World,s:Structure):boolean {
  return minifiable(s.kind)&&!s.ancientBed409&&(s.factionId===null||targetBuildingPlayerUse263(w,s))
    &&!footprintCells(s).some(c=>foggedCell256(w,c.z*w.width+c.x));
}
/** The package of a standing building; the original is not written. */
export function reformInstalledPack654(w:World,s:Structure):{ok:true;pack:PackedFurniture}|{ok:false;reason:string} {
  if(!offered(w,s))return {ok:false,reason:'Ce bâtiment ne peut pas être emballé par la caravane.'};
  if(s.kind==='flower-pot'&&!flowerPotCanUninstall(s.flower??createFlowerPotState()))return {ok:false,reason:'Coupez la plante avant d’emporter ce pot.'};
  if(s.shelf?.linked286)return {ok:false,reason:'Retirez cette étagère de son groupe de rangement avant de l’emporter.'};
  const building=structuredClone(s);
  if(building.factionId===null)delete building.factionId;
  if(building.spikeTrap)building.spikeTrap.touching=[];
  delete building.iedWick357;delete building.chemfuelSpawn641;
  if(building.firefoam290)delete building.firefoam290.wick;
  if(building.power){building.power.parentId=null;building.power.on=false;}
  pauseGlowPod256(w,building);
  const pack:PackedFurniture={building,owner:{type:'ground',x:s.x,z:s.z}};
  return validGroupFreightPack258(pack,w,Number(w.schemaVersion))?{ok:true,pack}:{ok:false,reason:'Ce bâtiment ne peut pas voyager emballé.'};
}
/** Every standing building the reform window lists, in map order. */
export function reformInstalledChoices654(w:World):{pack:PackedFurniture;installed:true;ok:boolean;reason?:string}[] {
  return w.structures.filter(s=>offered(w,s)).map(s=>{const r=reformInstalledPack654(w,s);
    return r.ok?{pack:r.pack,installed:true as const,ok:true}:{pack:{building:s,owner:{type:'ground' as const,x:s.x,z:s.z}},installed:true as const,ok:false,reason:r.reason};});
}
/** The package lines of the reform window: those already packed, then the standing buildings. */
export function reformPackChoices654(w:World):{pack:PackedFurniture;ok:boolean;reason?:string;installed?:true}[] {
  const packed=w.packed.filter(p=>p.owner.type==='ground'||p.owner.type==='inventory').map(pack=>{const ok=validGroupFreightPack258(pack,w,Number(w.schemaVersion));return {pack,ok,...!ok?{reason:'Miniature ou composants inadmissibles.'}:{}};});
  return [...packed,...reformInstalledChoices654(w)];
}
