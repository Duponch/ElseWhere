/** Schema 658: leaving goods of a travelling caravan behind, read from RimWorld
 * 1.6 Core (CaravanAbandonOrBanishUtility, CaravanThingsTabUtility).
 *
 * Every thing of the caravan's inventories (Items tab) has two buttons, asked
 * in a dialog: leave it all, or a chosen count from 1 to the stack. The thing
 * is destroyed on the spot (Notify_AbandonedAtTile, Destroy), nobody gets it.
 * Clothes and equipment in use belong to the Gear tab and are not offered.
 * People and animals are banished instead (caravan-banish-616). */
import {exchangeGroupPackedBalance256} from './group-packed-balance-256.ts';
import {openGroupReorganization,withGroupExchange} from './group-reorganization-balance.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
import {registeredCampaign} from './world-map-context.ts';
import type {AwayGroup} from './group-capture.ts';
import type {GroupReorganization} from './group-reorganization-state.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {CommandResult,MaterialPile} from './types.ts';
import type {CampaignState} from './world-map-state.ts';

export const CARAVAN_ABANDON_SCHEMA_658=658;
/** `thingId`: a pile, or a minified building by its own number (count 1). */
export interface CaravanAbandonCommand658 {type:'caravan-abandon658';groupId:number;thingId:number;quantity:number}
export function validCaravanAbandonCommand658(v:unknown):v is CaravanAbandonCommand658 {
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype)return false;
 const keys=Reflect.ownKeys(v);if(keys.length!==4||keys.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value')))return false;
 const c=v as Record<string,unknown>,id=(n:unknown)=>Number.isSafeInteger(n)&&Number(n)>0;
 return c.type==='caravan-abandon658'&&id(c.groupId)&&id(c.thingId)&&id(c.quantity);
}
export type AbandonableThing658={kind:'pile';pile:MaterialPile}|{kind:'pack';pack:PackedFurniture};
/** CaravanInventoryUtility.AllInventoryItems: held in an inventory, not worn. */
export function abandonableThing658(g:AwayGroup,thingId:number):AbandonableThing658|undefined {
 const pile=g.items.find(p=>p.id===thingId&&p.owner.type==='inventory');if(pile)return {kind:'pile',pile};
 const pack=g.packed?.find(p=>p.building.id===thingId&&p.owner.type==='inventory');return pack&&{kind:'pack',pack};
}
/** The caravan an immediate order may change: on the world map, its step done,
 * no meeting waiting. `history` opens the register that keeps its goods. */
export function roadCaravan658(input:CampaignState,groupId:number,elsewhere:string):{ok:false;reason:string}|{ok:true;root:CampaignState;registry:NonNullable<CampaignState['worldGroups']>;g:AwayGroup;history():GroupReorganization} {
 const fail=(reason:string)=>({ok:false as const,reason}),root=registeredCampaign(input),registry=root.worldGroups,record=registry?.groups.find(r=>r.state.id===groupId);
 if(Number(root.schemaVersion)<CARAVAN_ABANDON_SCHEMA_658)return fail('Cette action demande une sauvegarde actuelle.');
 if(!registry||!record)return fail('Cette caravane n’existe plus.');
 if(record.pending261)return fail('Cette rencontre attend sa décision.');
 const g=record.state;if(!('members'in g)||record.localMapId!==null)return fail(elsewhere);
 if(g.lastPersonalTick!==root.tick)return fail('La caravane doit d’abord terminer son pas en cours.');
 return {ok:true,root,registry,g,history:()=>g.reorganization??openGroupReorganization(g,registry.losses,root.tick,g.members.map(p=>({pawnId:p.id,originMapId:record.originMapId,context:record.context})))};
}
export function applyCaravanAbandon658(input:CampaignState,c:CaravanAbandonCommand658):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason}),road=roadCaravan658(input,c.groupId,'Seule une caravane en route abandonne des biens.');if(!road.ok)return fail(road.reason);
 const {root,registry,g}=road;
 const thing=abandonableThing658(g,c.thingId);if(!thing)return fail('Ce bien n’est plus dans la caravane.');
 const available=thing.kind==='pile'?thing.pile.quantity:1;if(c.quantity>available)return fail('La caravane n’en porte pas autant.');
 let history;
 try{
  const base=road.history();
  history=thing.kind==='pile'?withGroupExchange(base,'sent',[{...thing.pile,quantity:c.quantity}]):{...base,packed:exchangeGroupPackedBalance256(base.packed,'sent',[thing.pack])};
 }catch{return fail('Le registre des biens de la caravane est indisponible.');}
 if(thing.kind==='pack')g.packed=g.packed!.filter(p=>p!==thing.pack);
 else if(c.quantity===available)g.items=g.items.filter(p=>p!==thing.pile);
 else markPileContentWrite379(thing.pile).quantity-=c.quantity;
 g.reorganization=history;
 const label=thing.kind==='pile'?thing.pile.book?.title??ITEM_DEFINITIONS[thing.pile.item].label:'un meuble emballé';
 registry.events.push({tick:root.tick,type:'command',message:`La caravane abandonne ${thing.kind==='pile'?`${label} ×${c.quantity}`:label}.`});if(registry.events.length>80)registry.events.splice(0,registry.events.length-80);
 return {ok:true};
}
