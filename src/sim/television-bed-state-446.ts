import type {Cell,Pawn} from './types.ts';
/** Read the real active WatchBuilding bed without creating a concurrent need.
 * Shared by care and health; ordinary pawns take the first, constant guard. */
export function televisionBedRest446(p:Pawn):{bedId:number;target:Cell}|undefined {
 if(p.state!=='recreating'||p.moveCooldown!==0)return;
 const t=p.recreation?.task;
 if(t?.activity==='watch-television'&&t.televisionBedId446!==undefined&&t.phase==='active'
   &&p.x===t.target.x&&p.z===t.target.z)return {bedId:t.televisionBedId446,target:t.target};
}
