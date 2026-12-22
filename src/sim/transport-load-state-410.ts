import type {World} from './types.ts';

export type PodLoadOrder410=
  |{podId:number;kind:'item';id:number;remaining:number}
  |{podId:number;kind:'human';id:number;walking?:true}
  |{podId:number;kind:'animal';id:number}
  /** Schema 654: a packed building, by the identity of the building. */
  |{podId:number;kind:'packed654';id:number};

export type PodLoadCommand410=
  |{type:'pod-queue410';podId:number;target:{kind:'item'|'human'|'animal'|'packed654';id:number};quantity?:number}
  |{type:'pod-cancel-load410';podId:number};

export function removePodLoadOrder410(world:World,line:PodLoadOrder410):void {
  const queue=world.podLoadOrders410;
  if(!queue)return;
  const position=queue.indexOf(line);
  if(position>=0)queue.splice(position,1);
  if(!queue.length)delete world.podLoadOrders410;
}
