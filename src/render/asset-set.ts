/** Which models the renderer draws: the historical (« anciens ») assets or the
 * new asset set, kind by kind as new models exist. A browser display
 * preference only: it never enters a World, a save or the simulation. Both
 * sets are painted by the same Pastel/Gouache surfaces and contours. */
export type AssetSet='classic'|'new';
export const ASSET_SET_PREFERENCE_KEY='elsewhere.asset-set.v1';
export const DEFAULT_ASSET_SET:AssetSet='classic';
export function parseAssetSet(raw:string|null|undefined):AssetSet {
  return raw==='new'||raw==='"new"'?'new':DEFAULT_ASSET_SET;
}

let current:AssetSet=DEFAULT_ASSET_SET;
let revision=0;
/** Model set read by the presentation producers of the current renderer. */
export function currentAssetSet():AssetSet {return current;}
/** Changes on each switch; renderers rebuild static models when it moves. */
export function assetSetRevision():number {return revision;}
export function setCurrentAssetSet(next:AssetSet):boolean {
  if(next===current)return false;
  current=next;revision++;return true;
}
/** Run a producer with a given set, then restore the previous one. Used by
 * the asset page to draw both sets side by side. */
export function withAssetSet<T>(set:AssetSet,run:()=>T):T {
  const previous=current;current=set;
  try{return run();}finally{current=previous;}
}
