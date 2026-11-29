import type {World} from '../sim/types';
import {registeredMapId} from '../sim/world-map-context';

export const COLONIST_ORDER_PREFERENCE_KEY='elsewhere.colonist-bar.order.v1';

/** Stable map identity across save slots and autosaves of the same colony. */
export function colonistOrderKey(world:World):string{
  return `${COLONIST_ORDER_PREFERENCE_KEY}:${JSON.stringify([
    world.seed,world.planet?.homeTile??null,registeredMapId(world)??null,world.expeditionSite?.createdAt??null,
  ])}`;
}

export function parseColonistOrder(text:string|null):number[]{
  try{
    const value:unknown=JSON.parse(text??'null');
    return Array.isArray(value)?[...new Set(value.filter((id):id is number=>Number.isSafeInteger(id)&&id>0))]:[];
  }catch{return [];}
}

export function moveColonistPortrait(ids:readonly number[],from:number,to:number):number[]{
  const order=[...ids],first=order.indexOf(from),last=order.indexOf(to);
  if(first<0||last<0||first===last)return order;
  order.splice(first,1);order.splice(last,0,from);
  return order;
}
