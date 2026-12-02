import type {Job,Structure} from './types.ts';
/** Core Buildings_Joy.xml MegascreenTelevision. No designation category or
 * research prerequisite: an acquired device, installed from its real package. */
export const MEGASCREEN_442=Object.freeze({width:3,depth:1,steel:260,components:22,workCore:80000,maxHitPoints:85,massGrams:10000,power:450,joyGain:1.6,distance:7,watchWidth:7});
export function validMegascreen442(s:Pick<Structure|Job,'kind'|'material'|'orientation'|'footprint'>,version:number):boolean {
 return s.kind!=='megascreen-television'||version>=442&&s.material==='steel'&&s.footprint==='standard'&&Number.isInteger(s.orientation)&&s.orientation>=0&&s.orientation<=3;
}
