import type {World} from '../sim/types';
import {projectProgress,researchCost,type ResearchProject} from '../sim/research';
import {PRODUCTION_RECIPES,type ProductionRecipe} from '../sim/production-recipes';
import {productionResearchUnlocked} from '../sim/machining';
import {isCropKindInVersion} from '../sim/crops';
import {PLANT_DEFINITIONS} from '../sim/plants';
import {FLORA_DEFINITIONS} from '../sim/biome-flora';
import {devilstrandUnlocked358} from '../sim/devilstrand-358';
import {FORESTRY_SPECIES_291,cocoaUnlocked395,treeSowingUnlocked291} from '../sim/forestry-content-291';
import {architectToolAvailable} from '../ui/architect-availability';
import type {Tool} from '../ui/layout';
import {toolDefinitions} from './native-catalog';

/** Core ResearchProjectDef.UnlockedDefs, read from Elsewhere's own rules:
 * the buildings of the Architect, the bills and the sown plants that a
 * colony with every other project finished still lacks without this one.
 * Core groups a def that also needs other unfinished projects under
 * « Débloqué avec … » (MainTabWindow_Research.UnlockedDefsGroupedByPrerequisites). */
export type ResearchUnlockKind='building'|'recipe'|'plant';
export interface ResearchUnlock {readonly kind:ResearchUnlockKind;readonly id:string;readonly label:string;readonly with:readonly ResearchProject[]}
interface Candidate {readonly kind:ResearchUnlockKind;readonly id:string;readonly label:string;readonly available:(world:World)=>boolean}

const SOWN_PLANTS=['devilstrand',...FORESTRY_SPECIES_291,'cocoa'] as const;
const plantLabel=(plant:string):string=>(PLANT_DEFINITIONS as Readonly<Record<string,{label:string}>>)[plant]?.label??(FLORA_DEFINITIONS as Readonly<Record<string,{label:string}>>)[plant]?.label??plant;
const plantSowable=(world:World,plant:string):boolean=>plant==='devilstrand'?devilstrandUnlocked358(world)
  :plant==='cocoa'?treeSowingUnlocked291(world)&&cocoaUnlocked395(world):treeSowingUnlocked291(world);

function candidates(world:World):readonly Candidate[] {
  const list:Candidate[]=[];
  for(const tool of toolDefinitions){
    if(tool.id==='select'||tool.category==='orders'||tool.category==='zones')continue;
    list.push({kind:'building',id:tool.id,label:tool.title,available:w=>architectToolAvailable(w,tool.id as Tool)});
  }
  for(const recipe of Object.keys(PRODUCTION_RECIPES) as ProductionRecipe[])
    list.push({kind:'recipe',id:recipe,label:PRODUCTION_RECIPES[recipe].label,available:w=>productionResearchUnlocked(w,recipe)});
  for(const plant of SOWN_PLANTS){
    if(plant==='devilstrand'&&!isCropKindInVersion(plant,world.schemaVersion))continue;
    list.push({kind:'plant',id:plant,label:plantLabel(plant),available:w=>plantSowable(w,plant)});
  }
  return list;
}

/** The same world with every listed project finished but `missing`: only
 * the research record differs, cloned so the snapshot is never touched. */
function researchedExcept(world:World,projects:readonly ResearchProject[],missing:ResearchProject|undefined):World {
  const state=structuredClone(world.research??{}) as NonNullable<World['research']>;
  for(const project of projects){
    const progress=projectProgress(state,project);
    if(project===missing){progress.points=0;delete progress.completedAt;}
    else{progress.points=researchCost(project);progress.completedAt=0;}
  }
  state.project=null;
  return {...world,research:state};
}

const cache=new Map<string,readonly ResearchUnlock[]>();
const factionKey=(world:World)=>{const registry=world.worldFactions;return registry?.factions.find(f=>f.id===registry.playerFactionId)?.def??'';};
const KIND_ORDER:Readonly<Record<ResearchUnlockKind,number>>={building:0,recipe:1,plant:2};

/** Unlocked contents of one project, sorted like Core (by label), each with
 * the other projects it still needs. Cached by the facts the rules read. */
export function researchUnlocks(world:World,project:ResearchProject,projects:readonly ResearchProject[]):readonly ResearchUnlock[] {
  const key=`${world.schemaVersion}:${world.snow?1:0}:${factionKey(world)}:${projects.length}:${project}`;
  const cached=cache.get(key);if(cached)return cached;
  const all=researchedExcept(world,projects,undefined),without=researchedExcept(world,projects,project);
  const unlocked=candidates(world).filter(candidate=>{try{return candidate.available(all)&&!candidate.available(without);}catch{return false;}});
  const others=!unlocked.length?[]:projects.filter(other=>other!==project).map(other=>({other,world:researchedExcept(world,projects,other)}));
  const result=Object.freeze(unlocked.map(candidate=>Object.freeze({kind:candidate.kind,id:candidate.id,label:candidate.label,
    with:Object.freeze(others.filter(entry=>{try{return !candidate.available(entry.world);}catch{return false;}}).map(entry=>entry.other))}))
    .sort((a,b)=>KIND_ORDER[a.kind]-KIND_ORDER[b.kind]||a.label.localeCompare(b.label,'fr')));
  if(cache.size>256)cache.clear();
  cache.set(key,result);return result;
}
