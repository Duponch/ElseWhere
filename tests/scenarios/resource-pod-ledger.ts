import {ITEM_DEFINITIONS,type ItemId} from '../../src/sim/items.ts';

/** Deliveries enter the physical ledger only once their pod actually opens. */
export interface ResourcePodLedger {
  podSteel?:number;
  podComponents?:number;
  podFood?:number;
}

export function recordResourcePodDelivery(ledger:ResourcePodLedger,message:string):void {
  const match=message.match(/^Les capsules se sont ouvertes : (\d+) × (.+) à récupérer/);
  if(!match)return;
  const item=(Object.keys(ITEM_DEFINITIONS) as ItemId[]).find(id=>ITEM_DEFINITIONS[id].label===match[2]);
  if(!item)throw Error(`Unknown delivered item: ${message}`);
  const quantity=Number(match[1]);
  if(item==='steel')ledger.podSteel=(ledger.podSteel??0)+quantity;
  else if(item==='component')ledger.podComponents=(ledger.podComponents??0)+quantity;
  else if(ITEM_DEFINITIONS[item].kind==='food')ledger.podFood=(ledger.podFood??0)+quantity;
}
