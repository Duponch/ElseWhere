import {canStandAt} from './furniture-travel.ts';
import {groundCapacity,groundPileCells,nearbyGround} from './ground-placement.ts';
import {inHome} from './repairs.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import type {MechanoidRaidGroup} from './mechanoid-raid-state.ts';
import type {Cell,MaterialPile,World} from './types.ts';

/** Schema 650: Pawn.DropAndForbidEverything of a destroyed raid machine
 * (Pawn.Kill): its share of the raid's loot falls next to it, forbidden
 * outside the home area. The machine's own cell stays free for its carcass,
 * for a cell holds a single pile here (GenPlace.Near lays the goods around).
 * A machine that vanished with its body takes its share along. Called by the
 * raid group's own step, never in the middle of a blow. */
export function dropMechLoot650(w:World,g:MechanoidRaidGroup):void {
  const rows=g.loot650!.filter(r=>g.lost.includes(r.id));if(!rows.length)return;
  for(const row of rows){
    const body:Cell|undefined=w.mechanoids?.find(m=>m.id===row.id)??bodyCell(w,row.id);
    if(!body)continue;
    const carcasses=new Set((w.mechanoids??[]).filter(m=>m.state==='dead').map(m=>m.z*w.width+m.x));carcasses.add(body.z*w.width+body.x);
    for(const line of row.items){
      const taken=groundPileCells(w),kind=ITEM_DEFINITIONS[line.item].kind;
      const cell=nearbyGround(w,body).find(c=>{const i=c.z*w.width+c.x;return !carcasses.has(i)&&!taken.has(i)&&canStandAt(w,c)&&groundCapacity(w,c,line.item)>=line.quantity;});
      if(!cell||w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))continue;
      const pile:MaterialPile={id:w.nextId++,kind,item:line.item,quantity:line.quantity,owner:{type:'ground',x:cell.x,z:cell.z}};
      appendPileEntries(w.piles,pile);
      if(!inHome(w,cell.z*w.width+cell.x))setMaterialForbidden256(pile,true);
    }
  }
  const left=g.loot650!.filter(r=>!rows.includes(r));
  if(left.length)g.loot650=left;else delete g.loot650;
}
function bodyCell(w:World,id:number):Cell|undefined {
  const owner=w.piles.find(p=>p.id===id&&p.mechCorpse)?.owner;
  return owner?.type==='ground'?{x:owner.x,z:owner.z}:undefined;
}
