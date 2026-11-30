export interface NativeWorldMarker {
  key:string;
  kind:'caravan'|'map'|'settlement'|'site';
  type:string;
  id:number;
  tile:number;
  label:string;
  color:number;
}

export interface NativeWorldPoint {x:number;y:number}
export interface NativeWorldRectangle {left:number;top:number;width:number;height:number}
export interface NativeWorldRoutePreview {
  tile:number;
  paths:readonly (readonly number[])[];
  hint:string;
  reachable:readonly number[];
  durationCore:number;
}

export function worldSelectionRectangle(start:NativeWorldPoint,end:NativeWorldPoint):NativeWorldRectangle {
  return {left:Math.min(start.x,end.x),top:Math.min(start.y,end.y),width:Math.abs(start.x-end.x),height:Math.abs(start.y-end.y)};
}

export function worldMarkersInRectangle<T extends NativeWorldMarker>(visible:readonly {marker:T;x:number;y:number}[],box:NativeWorldRectangle):T[] {
  const inside=visible.filter(({x,y})=>x>=box.left&&y>=box.top&&x<=box.left+box.width&&y<=box.top+box.height).map(({marker})=>marker);
  const caravans=inside.filter(marker=>marker.kind==='caravan');
  return caravans.length?caravans:inside;
}

export function selectNativeWorldObjects(selected:readonly string[],hits:readonly NativeWorldMarker[],visible:readonly NativeWorldMarker[],
  mode:'click'|'double'|'rectangle',shift:boolean):string[] {
  if(mode==='rectangle')return [...new Set([...(shift?selected:[]),...hits.map(marker=>marker.key)])];
  const first=hits[0];
  if(!first)return shift?[...selected]:[];
  if(mode==='double')return [...new Set([...(shift?selected:[]),first.key,...visible.filter(marker=>marker.type===first.type).map(marker=>marker.key)])];
  const index=hits.findIndex(marker=>selected.includes(marker.key));
  if(!shift)return [hits[(index+1)%hits.length]!.key];
  if(index>=0)return selected.filter(key=>!hits.some(marker=>marker.key===key));
  return [...selected,first.key];
}
