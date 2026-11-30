import {isRoofed,roofIndex} from './roof-rules.ts';
import type {Cell,Structure,World} from './types.ts';

export const TELESCOPE_396={gainFactor:1.2,weight:2,intellectualXp:40} as const;

/** Core's north interaction marker, rotated with the installed telescope. */
export function telescopeSpot396(s:Pick<Structure,'x'|'z'|'orientation'>):Cell {
  return {x:s.x+(s.orientation===1?1:s.orientation===3?-1:0),z:s.z+(s.orientation===0?1:s.orientation===2?-1:0)};
}

export function telescopeUnroofed396(w:Pick<World,'width'|'height'|'roofing'>,s:Cell):boolean {
  return s.x>=0&&s.z>=0&&s.x<w.width&&s.z<w.height&&!isRoofed(w,roofIndex(w,s));
}
