import {penRegion} from './animal-pens.ts';
import {resourceAt} from './farming.ts';
import {STARTING_PLACE_PLANTS_256} from './starting-place-facts-256.ts';
import {plantCoreDef562} from './plant-core-def-562.ts';
import {AUTO_CUT_SCHEMA_564,autoCutDesignates564,editAutoCutFilter564,penCutDefault564} from './auto-cut-564.ts';
import {structureById,structuresOfKind} from './structure-navigation.ts';
import {targetBuildingPlayerUse263} from './world-target-building-263.ts';
import type {Cell,CommandResult,Structure,World} from './types.ts';

/** Data/Core wild plant and stump defs accepted by the pen cutting filter. */
const plantDefs=new Set<string>([
  'Agarilux','Bryolux','BurnedTree','ChoppedStump','Glowstool','Plant_Agave',
  'Plant_Alocasia','Plant_Astragalus','Plant_Berry','Plant_Brambles','Plant_Bush','Plant_Chokevine',
  'Plant_Clivia','Plant_Dandelion','Plant_Grass','Plant_Moss','Plant_PincushionCactus','Plant_Rafflesia',
  'Plant_SaguaroCactus','Plant_ShrubLow','Plant_TallGrass','Plant_Timbershroom','Plant_TreeBamboo','Plant_TreeBirch',
  'Plant_TreeCecropia','Plant_TreeCocoa','Plant_TreeCypress','Plant_TreeDrago','Plant_TreeMaple','Plant_TreeOak',
  'Plant_TreePalm','Plant_TreePine','Plant_TreePoplar','Plant_TreeTeak','Plant_TreeWillow','SmashedStump'
]);
export const isPenCutDef407=(def:unknown):def is string=>typeof def==='string'&&plantDefs.has(def);
export const penCutDefault407=(def:string):boolean=>def.startsWith('Plant_Tree')&&def!=='Plant_TreeCocoa'
  ||def==='Plant_SaguaroCactus'||def==='Plant_Timbershroom'||def==='Bryolux'||def==='BurnedTree'||def==='ChoppedStump'||def==='SmashedStump';
export const validPenName407=(name:unknown):name is string=>typeof name==='string'&&name.length>=1&&name.length<=80
  &&name.trim()===name&&!/[\u0000-\u001f\u007f-\u009f]/.test(name);
export interface PenCut407 {enabled:boolean;allowed?:string[]}
export function validPenCut407(value:unknown):value is PenCut407 {
  if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false;
  const cut=value as PenCut407;
  return Object.keys(cut).every(k=>k==='enabled'||k==='allowed')&&typeof cut.enabled==='boolean'
    &&(!Object.hasOwn(cut,'allowed')||Array.isArray(cut.allowed)&&cut.allowed.length<=plantDefs.size
      &&new Set(cut.allowed).size===cut.allowed.length&&[...cut.allowed].every(isPenCutDef407));
}
export type PenCommand407={type:'pen-rename';markerId:number;name:string}
  |{type:'pen-auto-cut';markerId:number;enabled:boolean}
  |{type:'pen-auto-cut-filter';markerId:number;defs:string[];allowed:boolean}
  |{type:'pen-auto-cut-now';markerId:number};
type Designate=(cell:Cell,kind:'cut'|'chop')=>void;
export function changePen407(world:World,c:PenCommand407,designate?:Designate):CommandResult {
  const marker=structureById(world,c.markerId);
  if(world.schemaVersion<407||!marker?.pen||!targetBuildingPlayerUse263(world,marker))
    return {ok:false,code:'missing-target',reason:'Marqueur d’enclos indisponible.'};
  if(c.type==='pen-auto-cut-filter'||c.type==='pen-auto-cut-now'){
    if(world.schemaVersion<AUTO_CUT_SCHEMA_564)return {ok:false,code:'invalid-command',reason:'Réglage de coupe indisponible.'};
    const current=marker.pen.cut407?.allowed??penCutDefault564(world);
    if(c.type==='pen-auto-cut-now'){
      // ITab_PenAutoCut offers the button only for an enclosed pen.
      if(!designate||!designatePenCut564(world,marker,current,designate))return {ok:false,code:'invalid-command',reason:'L’enclos n’est pas fermé.'};
      return {ok:true};
    }
    const next=editAutoCutFilter564(world,current,c.defs,c.allowed);
    if(!next)return {ok:false,code:'invalid-command',reason:'Plantes à couper invalides.'};
    marker.pen.cut407={enabled:!!marker.pen.cut407?.enabled,allowed:next};
    return {ok:true};
  }
  if(c.type==='pen-rename'){
    if(!validPenName407(c.name))return {ok:false,code:'invalid-command',reason:'Nom d’enclos invalide.'};
    marker.pen.name407=c.name;
  }else{
    if(typeof c.enabled!=='boolean')return {ok:false,code:'invalid-command',reason:'Réglage de coupe invalide.'};
    marker.pen.cut407={...marker.pen.cut407,enabled:c.enabled};
  }
  return {ok:true};
}

/** CompAutoCut.DesignatePlantsToCut over the enclosed pen (schema 564). */
function designatePenCut564(world:World,marker:Structure,allowed:readonly string[],designate:Designate):boolean {
  const region=penRegion(world,marker.id);
  if(!region?.closed)return false;
  for(const index of region.cells){
    const plant=resourceAt(world,index);
    if(plant&&autoCutDesignates564(world,plant,allowed))designate(plant,'cut');
  }
  return true;
}
/** Schema 564: PenMarker has tickerType Long, so each marker is reviewed once
 * per 2 000 Core ticks at its own phase (TickList buckets by thing id). */
function advancePenCut564(world:World,designate:Designate):void {
  for(const marker of structuresOfKind(world,'pen-marker')){
    if(world.tick%200!==marker.id%200)continue;
    const pen=marker.pen;if(!pen||!targetBuildingPlayerUse263(world,marker))continue;
    // Core PostSpawnSetup: the marker takes its own copy of this map's default.
    if(!pen.cut407?.allowed)pen.cut407={enabled:!!pen.cut407?.enabled,allowed:penCutDefault564(world)};
    if(pen.cut407.enabled)designatePenCut564(world,marker,pen.cut407.allowed!,designate);
  }
}
/** CompAutoCut.CompTickLong, using existing plant cells and cut designations. */
export function advancePenCut407(world:World,designate:Designate):void {
  if(world.schemaVersion>=AUTO_CUT_SCHEMA_564){advancePenCut564(world,designate);return;}
  if(world.schemaVersion<407||world.tick%250!==0)return;
  for(const marker of structuresOfKind(world,'pen-marker')){
    const cut=marker.pen?.cut407;
    if(!cut?.enabled||!targetBuildingPlayerUse263(world,marker))continue;
    const region=penRegion(world,marker.id);
    if(!region?.closed)continue;
    const allowed=cut.allowed?new Set(cut.allowed):undefined;
    for(const index of region.cells){
      const plant=resourceAt(world,index);
      if(!plant||plant.sown291)continue;
      const def=world.schemaVersion>=562?plantCoreDef562(plant):plant.species==='timbershroom'?'Plant_Timbershroom':plant.species?(STARTING_PLACE_PLANTS_256 as Readonly<Record<string,{defId:string}|undefined>>)[plant.species]?.defId:undefined;
      if(def&&isPenCutDef407(def)&&(allowed?allowed.has(def):penCutDefault407(def)))designate(plant,plant.kind==='tree'?'chop':'cut');
    }
  }
}
