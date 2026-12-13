/** World generation step 1000, the named regions (RimWorld
 * `WorldGenStep_Features`, seed part 26611132, Core 1.6.4871), rewritten
 * from the decompiled `FeatureWorker`, `FeatureWorker_FloodFill`,
 * `FeatureWorker_Cluster`, `FeatureWorker_Protrusion`,
 * `FeatureWorker_OuterOcean` and their seven subclasses,
 * `GenPlanetMorphology` and `WorldFloodFiller`, with the twenty Core
 * `FeatureDef` of `Features.xml`; no code copied.
 *
 * How the game finds regions, each def in turn (by `order`):
 * - flood fill (island, lake, sea, ocean, the ten biome regions): roots and
 *   « possibly allowed » tiles; a possibly allowed patch joins a root group
 *   only if it is at most 30 tiles and half the group; a group of the def's
 *   size whose members are still free becomes a region;
 * - cluster (archipelago, mountain range): roots closed by the def's gap
 *   (dilated then eroded), then clusters of enough root groups;
 * - protrusion (peninsula, bay, ocean bay): roots opened by the passage width
 *   (eroded then dilated), each remaining part dilated back over the roots,
 *   kept if it is a small enough share of its whole root group;
 * - outer ocean: the water reachable from the edge of the generated area.
 * A region takes only tiles no earlier region holds. It gets the next id, a
 * name (`world-feature-names-607.ts`), then the tile farthest inside it
 * closest to its centroid as the centre of its name, with twice that depth
 * × 1.2 as the largest size of the name in tiles.
 *
 * Same tiles, same neighbour order (geometry revision 2), same flood order,
 * same thresholds and float rounding as the game: on the same planet the
 * regions, their ids, tiles, centres and sizes are the game's. The only
 * draws are the names' and, when a region has no edge tile, the game's
 * `RandomElement`; they use this step's own stream
 * (`HashCombineInt(seed, 26611132)`), so nothing else of the planet moves. */
import type {WorldSurfaceTile} from './world-surface-geography.ts';
import type {WorldBiome} from './world-biome-selection.ts';
import {WorldGenerationRandom,combineWorldSeed} from './world-generation-random.ts';
import {grammarRandomOf} from './world-faction-core-names.ts';
import {generateWorldFeatureName607} from './world-feature-names-607.ts';
import {storedFloat607,WORLD_FEATURE_MAX_ID_607,type StoredWorldFeature607,type StoredWorldFeatures607,type WorldFeatureDef607} from './world-features-607.ts';

export const WORLD_FEATURES_SEED_PART_607=26611132;
const f=Math.fround,INT_MAX=2147483647;

type Worker='island'|'archipelago'|'peninsula'|'bay'|'biome'|'outer-ocean'|'mountain-range';
interface FeatureDefFacts {
 readonly def:WorldFeatureDef607;readonly worker:Worker;readonly minSize:number;readonly maxSize:number;readonly canTouchWorldEdge:boolean;
 readonly maxPossiblyAllowedSizeToTake:number;readonly maxPossiblyAllowedSizePctOfMeToTake:number;
 readonly rootBiomes:readonly WorldBiome[];readonly acceptableBiomes:readonly WorldBiome[];
 readonly maxSpaceBetweenRootGroups:number;readonly minRootGroupsInCluster:number;readonly minRootGroupSize:number;readonly maxRootGroupSize:number;
 readonly maxPassageWidth:number;readonly maxPctOfWholeArea:number;
}
/** `FeatureDef` defaults. */
export const WORLD_FEATURE_DEFAULTS_607={minSize:50,maxSize:INT_MAX,canTouchWorldEdge:true,maxPossiblyAllowedSizeToTake:30,maxPossiblyAllowedSizePctOfMeToTake:f(.5),rootBiomes:[],acceptableBiomes:[],
 maxSpaceBetweenRootGroups:5,minRootGroupsInCluster:3,minRootGroupSize:10,maxRootGroupSize:INT_MAX,maxPassageWidth:3,maxPctOfWholeArea:f(.1)} as const;
/** `AssignBestDrawPos`: the name's largest size is twice the depth × this. */
export const WORLD_FEATURE_DRAW_SIZE_FACTOR_607=1.2;
const def=(d:WorldFeatureDef607,worker:Worker,own:Partial<Omit<FeatureDefFacts,'def'|'worker'>>={}):FeatureDefFacts=>({...WORLD_FEATURE_DEFAULTS_607,...own,def:d,worker});
/** The Core defs in generation order (expansion biomes, `MayRequire`, left out). */
export const CORE_WORLD_FEATURE_DEFS_607:readonly FeatureDefFacts[]=[
 def('Island','island',{minSize:15,maxSize:350}),
 def('Archipelago','archipelago',{minRootGroupSize:3,maxRootGroupSize:75}),
 def('Peninsula','peninsula',{minSize:30,maxSize:400}),
 def('Bay','bay',{minSize:30,maxSize:1500,canTouchWorldEdge:false}),
 def('Lake','biome',{minSize:3,rootBiomes:['lake']}),
 def('Sea','biome',{minSize:15,maxSize:1500,rootBiomes:['ocean'],canTouchWorldEdge:false}),
 def('OceanBay','bay',{minSize:8000,maxPctOfWholeArea:f(.5),maxPassageWidth:12,rootBiomes:['ocean']}),
 def('Ocean','biome',{minSize:1500,rootBiomes:['ocean']}),
 def('OuterOcean','outer-ocean',{minSize:15}),
 def('MountainRange','mountain-range',{minRootGroupSize:3,minRootGroupsInCluster:1,maxSpaceBetweenRootGroups:1,minSize:150}),
 def('Desert','biome',{rootBiomes:['desert','extreme-desert'],acceptableBiomes:['arid-shrubland']}),
 def('TemperateSwamp','biome',{rootBiomes:['temperate-swamp'],acceptableBiomes:['tropical-swamp','cold-bog']}),
 def('TropicalSwamp','biome',{rootBiomes:['tropical-swamp'],acceptableBiomes:['temperate-swamp','cold-bog']}),
 def('ColdBog','biome',{rootBiomes:['cold-bog'],acceptableBiomes:['temperate-swamp','tropical-swamp']}),
 def('TemperateForest','biome',{rootBiomes:['temperate-forest','temperate-swamp'],acceptableBiomes:['boreal-forest','tropical-rainforest','tropical-swamp']}),
 def('TropicalRainforest','biome',{rootBiomes:['tropical-rainforest','tropical-swamp'],acceptableBiomes:['temperate-forest','temperate-swamp']}),
 def('BorealForest','biome',{rootBiomes:['boreal-forest'],acceptableBiomes:['temperate-forest','temperate-swamp']}),
 def('AridShrubland','biome',{rootBiomes:['arid-shrubland'],acceptableBiomes:['tundra','desert','extreme-desert']}),
 def('IceSheet','biome',{rootBiomes:['ice-sheet','sea-ice'],acceptableBiomes:['tundra']}),
 def('Tundra','biome',{rootBiomes:['tundra'],acceptableBiomes:['arid-shrubland','ice-sheet','sea-ice']}),
];

/** A flood's condition: a mask (pass where non-zero), a test, or none. */
type Pass=Uint8Array|((tile:number)=>boolean)|null;

/** `WorldFloodFiller`: breadth first; a tile is marked and given its
 * distance when queued, processed when dequeued, its neighbours queued in
 * the grid's order. With a single root that fails the check nothing is
 * processed; extra roots are queued without the check. */
class FloodFiller {
 readonly #distance:Int32Array;readonly #queue:Int32Array;readonly #offsets:Int32Array;readonly #neighbours:Int32Array;
 /** Queued tiles of the last fill (`queue[0, used)`), reset at the next one. */
 #used=0;
 constructor(tiles:readonly WorldSurfaceTile[]){
  const n=tiles.length;this.#distance=new Int32Array(n).fill(-1);this.#queue=new Int32Array(n*2+1);
  // The grid's neighbour lists, packed in their order.
  const offsets=new Int32Array(n+1);for(let t=0;t<n;t++)offsets[t+1]=offsets[t]!+tiles[t]!.neighbours.length;
  const neighbours=new Int32Array(offsets[n]!);for(let t=0;t<n;t++)neighbours.set(tiles[t]!.neighbours,offsets[t]!);
  this.#offsets=offsets;this.#neighbours=neighbours;
 }
 /** The neighbours of a tile, `neighbours[offsets[t], offsets[t + 1])`. */
 get offsets():Int32Array{return this.#offsets;}
 get neighbours():Int32Array{return this.#neighbours;}
 fill(root:number,pass:Pass,processor:(tile:number,distance:number)=>boolean|void,extraRoots?:readonly number[]):void {
  const distance=this.#distance,queue=this.#queue,offsets=this.#offsets,neighbours=this.#neighbours;
  for(let i=0;i<this.#used;i++)distance[queue[i]!]=-1;this.#used=0;
  if(root>=0&&!extraRoots&&pass&&!(typeof pass==='function'?pass(root):pass[root]!==0))return;
  // Each tile is queued once; extra roots are distinct tiles of the planet.
  let head=0,tail=0;
  if(root>=0){distance[root]=0;queue[tail++]=root;}
  if(extraRoots){const count=extraRoots.length;for(let i=0;i<count;i++){const t=extraRoots[i]!;distance[t]=0;queue[tail++]=t;}}
  const mask=pass&&typeof pass!=='function'?pass:null,test=typeof pass==='function'?pass:null;
  while(head<tail){
   const tile=queue[head++]!,at=distance[tile]!;
   if(processor(tile,at)===true)break;
   const end=offsets[tile+1]!;
   if(mask){for(let k=offsets[tile]!;k<end;k++){const next=neighbours[k]!;if(distance[next]===-1&&mask[next]!==0){queue[tail++]=next;distance[next]=at+1;}}}
   else if(test){for(let k=offsets[tile]!;k<end;k++){const next=neighbours[k]!;if(distance[next]===-1&&test(next)){queue[tail++]=next;distance[next]=at+1;}}}
   else for(let k=offsets[tile]!;k<end;k++){const next=neighbours[k]!;if(distance[next]===-1){queue[tail++]=next;distance[next]=at+1;}}
  }
  this.#used=tail;
 }
}

interface Context {
 readonly tiles:readonly WorldSurfaceTile[];readonly filler:FloodFiller;
 /** Biome of each tile, as its index in `BIOMES`. */
 readonly biome:Uint8Array;
 /** `WorldGrid.IsOnEdge`: fewer neighbours than the polygon has corners. */
 readonly onEdge:Uint8Array;readonly water:Uint8Array;readonly hilly:Uint8Array;
 /** Region index of each tile, −1 when free. */
 readonly feature:Int32Array;
 readonly features:StoredWorldFeature607[];readonly names:Set<string>;
 readonly random:WorldGenerationRandom;
 /** A zeroed mask for one use at a time, zeroed again after. */
 readonly scratch:Uint8Array;
}
const BIOMES:readonly WorldBiome[]=['ocean','lake','sea-ice','ice-sheet','tundra','boreal-forest','cold-bog','temperate-forest','temperate-swamp','tropical-rainforest','tropical-swamp','arid-shrubland','desert','extreme-desert'];
const OCEAN=0,LAKE=1;
const maskOf=(n:number,list:readonly number[])=>{const set=new Uint8Array(n);for(let i=0;i<list.length;i++)set[list[i]!]=1;return set;};
const tilesWhere=(mask:Uint8Array)=>{const out:number[]=[];for(let t=0;t<mask.length;t++)if(mask[t])out.push(t);return out;};
const touchesEdge=(ctx:Context,group:readonly number[])=>{for(let i=0;i<group.length;i++)if(ctx.onEdge[group[i]!])return true;return false;};

/** `GenPlanetMorphology.Erode`: the tiles at least `count` steps inside, in
 * the order the flood reaches them (unchanged when nothing is on an edge). */
function erode(ctx:Context,list:number[],count:number):number[] {
 if(count<=0)return list;
 const {filler}=ctx,set=maskOf(ctx.tiles.length,list),edges:number[]=[],offsets=filler.offsets,neighbours=filler.neighbours;
 for(const t of list)for(let k=offsets[t]!,end=offsets[t+1]!;k<end;k++)if(!set[neighbours[k]!]){edges.push(t);break;}
 if(!edges.length)return list;
 const out:number[]=[];
 filler.fill(-1,set,(tile,at)=>{if(at>=count)out.push(tile);return false;},edges);
 return out;
}
/** `GenPlanetMorphology.Dilate`: appends the tiles within `count` steps. */
function dilate(ctx:Context,list:number[],count:number,pass:Pass=null):number[] {
 if(count<=0)return list;
 ctx.filler.fill(-1,pass,(tile,at)=>{if(at>count)return true;if(at!==0)list.push(tile);return false;},list);
 return list;
}

/** `FeatureWorker.AddFeature`: next id, a name, the members' tiles, then
 * `AssignBestDrawPos` over the given tiles. */
function addFeature(ctx:Context,facts:FeatureDefFacts,members:readonly number[],drawTiles:readonly number[]):void {
 const index=ctx.features.length;if(index>WORLD_FEATURE_MAX_ID_607)throw Error('Trop de régions pour la planète.');
 const name=generateWorldFeatureName607(facts.def,ctx.names,grammarRandomOf(ctx.random));
 for(let i=0;i<members.length;i++)ctx.feature[members[i]!]=index;
 const {tiles,filler,scratch:set}=ctx,offsets=filler.offsets,neighbours=filler.neighbours,edges:number[]=[],count=drawTiles.length;
 for(let i=0;i<count;i++)set[drawTiles[i]!]=1;
 let sx=0,sy=0,sz=0;
 for(let i=0;i<count;i++){
  const t=drawTiles[i]!,c=tiles[t]!.center;sx=f(sx+c[0]!);sy=f(sy+c[1]!);sz=f(sz+c[2]!);
  let edge=ctx.onEdge[t]===1;
  if(!edge)for(let k=offsets[t]!,end=offsets[t+1]!;k<end;k++)if(!set[neighbours[k]!]){edge=true;break;}
  if(edge)edges.push(t);
 }
 sx=f(sx/count);sy=f(sy/count);sz=f(sz/count);
 if(!edges.length)edges.push(drawTiles[ctx.random.integer(0,count)]!);
 const traversed:number[]=[];let best=0;
 filler.fill(-1,set,(tile,at)=>{traversed.push(tile,at);best=at;return false;},edges);
 for(let i=0;i<count;i++)set[drawTiles[i]!]=0;
 let chosen=-1,nearest=-1;
 for(let i=0;i<traversed.length;i+=2){
  if(traversed[i+1]!==best)continue;
  const c=tiles[traversed[i]!]!.center,dx=f(c[0]!-sx),dy=f(c[1]!-sy),dz=f(c[2]!-sz),square=f(dx*dx+dy*dy+dz*dz);
  if(chosen<0||square<nearest){chosen=traversed[i]!;nearest=square;}
 }
 const center=tiles[chosen]!.center;
 ctx.features.push({def:facts.def,id:index,name,drawCenter:[storedFloat607(center[0]!),storedFloat607(center[1]!),storedFloat607(center[2]!)],maxDrawSizeInTiles:storedFloat607(best*2*f(WORLD_FEATURE_DRAW_SIZE_FACTOR_607))});
 ctx.names.add(name);
}
/** The draw tiles: the group without the tiles already held, when any is free. */
const freeDrawTiles=(ctx:Context,group:readonly number[])=>group.some(t=>ctx.feature[t]!<0)?group.filter(t=>ctx.feature[t]!<0):group;

/** `FeatureWorker_FloodFill`. */
function floodFillFeatures(ctx:Context,facts:FeatureDefFacts,rootSet:Uint8Array,allowedSet:Uint8Array):void {
 const {tiles,filler,feature}=ctx,n=tiles.length,roots=tilesWhere(rootSet),allowed=tilesWhere(allowedSet);
 const visited=new Uint8Array(n),groupSize=new Int32Array(n),allowedOnly=new Uint8Array(n);
 for(let t=0;t<n;t++)allowedOnly[t]=allowedSet[t]!&&!rootSet[t]?1:0;
 const {minSize,maxSize}=facts;
 for(const t of allowed){
  if(visited[t]||rootSet[t])continue;
  const group:number[]=[];filler.fill(t,allowedOnly,x=>{visited[x]=1;group.push(x);});
  for(const x of group)groupSize[x]=group.length;
 }
 // A possibly allowed patch small enough to be taken by any group.
 const takeable=new Uint8Array(n);
 for(let t=0;t<n;t++)takeable[t]=allowedSet[t]&&groupSize[t]!<=facts.maxPossiblyAllowedSizeToTake&&groupSize[t]!<maxSize?1:0;
 for(const root of roots){
  if(visited[root])continue;
  let initialMembers=0;
  filler.fill(root,x=>(rootSet[x]===1||allowedSet[x]===1)&&feature[x]!<0,x=>{visited[x]=1;initialMembers++;return initialMembers>=minSize;});
  if(initialMembers<minSize)continue;
  let initialRoots=0;
  filler.fill(root,rootSet,x=>{visited[x]=1;initialRoots++;});
  if(initialRoots<minSize||initialRoots>maxSize)continue;
  let traversedRoots=0;const group:number[]=[],pct=facts.maxPossiblyAllowedSizePctOfMeToTake;
  filler.fill(root,x=>rootSet[x]===1||takeable[x]===1&&groupSize[x]!<=pct*Math.max(traversedRoots,initialRoots),
   x=>{visited[x]=1;if(rootSet[x])traversedRoots++;group.push(x);});
  if(group.length<minSize||group.length>maxSize||!facts.canTouchWorldEdge&&touchesEdge(ctx,group))continue;
  const members=group.filter(t=>feature[t]!<0);
  if(members.length<minSize)continue;
  addFeature(ctx,facts,members,freeDrawTiles(ctx,group));
 }
}

/** `FeatureWorker_Cluster`. `mustMatch`: a root of a group of the wrong size
 * is neither crossed nor a member (archipelago). */
function clusterFeatures(ctx:Context,facts:FeatureDefFacts,rootSet:Uint8Array,canTraverse:Uint8Array|null,mustMatch:boolean):void {
 const {tiles,filler,feature}=ctx,n=tiles.length,roots=tilesWhere(rootSet);
 const between=maskOf(n,erode(ctx,dilate(ctx,roots.slice(),facts.maxSpaceBetweenRootGroups),facts.maxSpaceBetweenRootGroups));
 const visited=new Uint8Array(n),groupSize=new Int32Array(n),groupId=new Int32Array(n);
 const {minRootGroupSize:minRoot,maxRootGroupSize:maxRoot,minSize,maxSize}=facts,sized=(t:number)=>groupSize[t]!>=minRoot&&groupSize[t]!<=maxRoot;
 roots.forEach((root,i)=>{
  if(visited[root])return;
  let anyMember=false;const group:number[]=[];
  filler.fill(root,rootSet,x=>{visited[x]=1;group.push(x);if(!anyMember&&feature[x]!<0)anyMember=true;});
  for(const x of group){groupSize[x]=group.length;if(anyMember)groupId[x]=i+1;}
 });
 visited.fill(0);
 const traverse=new Uint8Array(n);
 for(let t=0;t<n;t++)traverse[t]=between[t]&&(!canTraverse||canTraverse[t])&&(!mustMatch||!rootSet[t]||sized(t))?1:0;
 for(const root of roots){
  if(visited[root]||groupSize[root]!<minRoot||groupSize[root]!>maxRoot||groupSize[root]!>maxSize)continue;
  const group:number[]=[],validGroups=new Set<number>();
  filler.fill(root,traverse,x=>{visited[x]=1;group.push(x);if(groupId[x]!==0&&sized(x))validGroups.add(groupId[x]!);});
  if(group.length<minSize||group.length>maxSize||validGroups.size<facts.minRootGroupsInCluster||!facts.canTouchWorldEdge&&touchesEdge(ctx,group))continue;
  const members=group.filter(t=>feature[t]!<0&&(!mustMatch||!rootSet[t]||sized(t)));
  if(members.length<minSize)continue;
  addFeature(ctx,facts,members,freeDrawTiles(ctx,group));
 }
}

/** `FeatureWorker_Protrusion`. */
function protrusionFeatures(ctx:Context,facts:FeatureDefFacts,rootSet:Uint8Array):void {
 const {tiles,filler,feature}=ctx,n=tiles.length,roots=tilesWhere(rootSet),width=facts.maxPassageWidth;
 const opened=dilate(ctx,erode(ctx,roots.slice(),width),width),openedSet=maskOf(n,opened);
 const visited=new Uint8Array(n),groupSize=new Int32Array(n);
 for(const root of roots){
  if(visited[root])continue;
  const group:number[]=[];filler.fill(root,rootSet,x=>{visited[x]=1;group.push(x);});
  for(const x of group)groupSize[x]=group.length;
 }
 visited.fill(0);
 for(const start of opened){
  if(visited[start])continue;
  const group:number[]=[];filler.fill(start,openedSet,x=>{visited[x]=1;group.push(x);});
  if(group.length<facts.minSize)continue;
  dilate(ctx,group,width*2,rootSet);
  // A start that is not a root has no group: the share is infinite, as in the game.
  if(group.length>facts.maxSize||group.length/groupSize[start]!>facts.maxPctOfWholeArea||!facts.canTouchWorldEdge&&touchesEdge(ctx,group))continue;
  const members=group.filter(t=>feature[t]!<0);
  if(members.length<facts.minSize)continue;
  addFeature(ctx,facts,members,freeDrawTiles(ctx,group));
 }
}

/** `FeatureWorker_OuterOcean`. */
function outerOceanFeature(ctx:Context,facts:FeatureDefFacts):void {
 const {tiles,filler,feature,water,onEdge}=ctx,edges:number[]=[];
 for(let t=0;t<tiles.length;t++)if(onEdge[t]&&water[t]&&feature[t]!<0)edges.push(t);
 if(!edges.length)return;
 const group:number[]=[];
 filler.fill(-1,water,x=>{group.push(x);return false;},edges);
 const free=group.filter(t=>feature[t]!<0);
 if(free.length>=facts.minSize&&free.length<=facts.maxSize)addFeature(ctx,facts,free,free);
}

/** Tiles whose biome is one of the given. */
function biomeMask(ctx:Context,biomes:readonly WorldBiome[]):Uint8Array {
 const wanted=new Uint8Array(BIOMES.length);for(const b of biomes)wanted[BIOMES.indexOf(b)]=1;
 const out=new Uint8Array(ctx.biome.length);for(let t=0;t<out.length;t++)out[t]=wanted[ctx.biome[t]!]!;
 return out;
}
const invert=(mask:Uint8Array)=>mask.map(v=>v?0:1);
/** Generates the regions of a planet (`WorldGenStep_Features.GenerateFresh`).
 * Yields after each def; draws only from its own stream. */
export function* generateCoreWorldFeatures607(tiles:readonly WorldSurfaceTile[],rootSeed:number):Generator<{phase:string;completed:number;total:number},StoredWorldFeatures607,void> {
 const n=tiles.length,biome=new Uint8Array(n),onEdge=new Uint8Array(n),water=new Uint8Array(n),hilly=new Uint8Array(n);
 for(let t=0;t<n;t++){
  const tile=tiles[t]!,b=BIOMES.indexOf(tile.biome);if(b<0)throw Error(`Biome inconnu des régions : ${tile.biome}`);
  biome[t]=b;onEdge[t]=tile.neighbours.length<tile.corners.length?1:0;water[t]=b===OCEAN||b===LAKE?1:0;hilly[t]=tile.hilliness!=='flat'?1:0;
 }
 const ctx:Context={tiles,filler:new FloodFiller(tiles),biome,onEdge,water,hilly,feature:new Int32Array(n).fill(-1),features:[],names:new Set(),
  random:new WorldGenerationRandom(combineWorldSeed(rootSeed,WORLD_FEATURES_SEED_PART_607)),scratch:new Uint8Array(n)};
 const land=invert(water),lake=biomeMask(ctx,['lake']),notOcean=invert(biomeMask(ctx,['ocean']));
 const defs=CORE_WORLD_FEATURE_DEFS_607;
 for(let i=0;i<defs.length;i++){
  const facts=defs[i]!;
  switch(facts.worker){
   case 'island':floodFillFeatures(ctx,facts,land,lake);break;
   case 'biome':floodFillFeatures(ctx,facts,biomeMask(ctx,facts.rootBiomes),biomeMask(ctx,facts.acceptableBiomes));break;
   case 'archipelago':clusterFeatures(ctx,facts,land,null,true);break;
   case 'mountain-range':clusterFeatures(ctx,facts,hilly,notOcean,false);break;
   case 'peninsula':protrusionFeatures(ctx,facts,land);break;
   case 'bay':protrusionFeatures(ctx,facts,water);break;
   case 'outer-ocean':outerOceanFeature(ctx,facts);break;
  }
  yield {phase:'world-features',completed:i+1,total:defs.length};
 }
 return {revision:1,features:ctx.features,tiles:Array.from(ctx.feature),nextId:ctx.features.length};
}
/** The whole step at once (tests and tools). */
export function generateCoreWorldFeaturesNow607(tiles:readonly WorldSurfaceTile[],rootSeed:number):StoredWorldFeatures607 {
 const run=generateCoreWorldFeatures607(tiles,rootSeed);let next=run.next();while(!next.done)next=run.next();return next.value;
}
