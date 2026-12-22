import {emptyPodContents409,podPayloadCount409,type PodContents409} from '../../sim/transport-flight-409.ts';
import type {Cell,MaterialOwner} from '../../sim/types.ts';
import {placeGear,type ImportContext} from './convert.ts';
import {placeRwsMaterial} from './convert-items.ts';
import {importPodAnimal410} from './convert-pawns.ts';
import {importPodHuman410,isolated,sourceWorldHumans} from './import-world-people.ts';
import {APPAREL_MAP,WEAPON_MAP} from './map-items.ts';
import {readThing,referencedThingId,type RwsThing} from './rws-save.ts';
import {items,num,text} from './xml.ts';

/** CompTransporter has a deep ThingOwner and can also serialize pawns by
 * reference. Import each owner in isolation before committing any IDs. */
export function importTransportPods410(ctx:ImportContext):void {
 const {w,notes}=ctx,pods=w.structures.filter(s=>s.kind==='transport-pod');
 if(!pods.length)return;
 const byId=new Map(pods.map(s=>[s.id,s])),groups=new Map<number,typeof pods>();
 for(const source of ctx.map.things){
  if(source.def!=='TransportPod')continue;
  const pod=byId.get(ctx.thingIds.get(source.id)??-1);
  if(!pod)continue;
  const payload=emptyPodContents409();
  const direct=items(source.node,'innerContainer/innerList').map(n=>readThing(n));
  const references=items(source.node,'tmpSavedPawns').map(n=>referencedThingId(text(n)));
  const referenced=references.length?sourceWorldHumans(ctx):[];
  const lost=importPodPayload410(ctx,pod,payload,[...direct,...references.map(id=>referenced.find(r=>r.thing.id===id)?.thing)]);
  if(podPayloadCount409(payload))pod.podContents409=payload;
  const groupId=num(source.node,'groupID')??-1,pending=items(source.node,'leftToLoad').length>0;
  if(groupId>=0)groups.set(groupId,[...groups.get(groupId)??[],pod]);
  const override=num(source.node,'massCapacityOverride')??-1;
  if(lost)notes.def('building-state','TransportPod (propriétaire embarqué)','dropped',undefined,'Propriétaire absent, dupliqué ou non représentable.',lost);
  notes.def('building-state','TransportPod',pending||override>=0?'adapted':'exact','transport-pod',
   pending?'Demandes de chargement en attente non rejouées.':override>=0?'Capacité personnalisée Core non reprise.':undefined);
 }
 // Schema 658: CompTransporter.groupID, named here by the smallest pod of the group.
 for(const group of groups.values()){const id=Math.min(...group.map(p=>p.id));for(const pod of group)pod.podGroup658=id;}
}

/** Project actual pawn or stack owners without leaving any of them spawned on
 * the map. A flight calls this against its private whole-manifest draft. */
export function importPodPayload410(ctx:ImportContext,pod:Cell&{id:number},payload:PodContents409,
 things:readonly (RwsThing|undefined)[],rejectCargoLoss=false):number {
 const {w,notes}=ctx;
 let lost=0;
 for(const thing of things){
  if(!thing?.id||ctx.thingIds.has(thing.id)){lost++;continue;}
  const local=isolated(ctx);
  if(local.w.wildlife)local.w.wildlife={...local.w.wildlife,animals:[],flyers:undefined};
  const temporary:MaterialOwner={type:'starting-pod',podId:pod.id};
  const human=thing.cls==='Pawn'&&thing.def==='Human';
  const person=human?importPodHuman410(local,thing,pod):undefined;
  const animal=thing.cls==='Pawn'&&!human?importPodAnimal410(local,thing,pod):undefined;
  const pile=thing.cls!=='Pawn'?(Object.hasOwn(APPAREL_MAP,thing.def)||Object.hasOwn(WEAPON_MAP,thing.def)
   ?placeGear(local,thing,temporary):placeRwsMaterial(local,thing,temporary)):undefined;
  const cargoLoss=rejectCargoLoss&&(['items','weapons','apparel'] as const).some(family=>{
   const misses=local.notes.summary(family);
   return misses.dropped>0||misses.unknown>0;
  });
  const animalGoods=rejectCargoLoss&&animal&&items(thing.node,'inventory/innerContainer/innerList').length;
  if(!person&&!animal&&!pile||pile?.kind==='plant'||payload.piles.length+local.w.piles.length>4096
    ||person&&payload.people.length>=256||animal&&payload.animals.length>=256||cargoLoss||animalGoods
    ||[...local.thingIds.keys()].some(id=>ctx.thingIds.has(id))){lost++;continue;}
  if(person)payload.people.push(person);
  if(animal)payload.animals.push(animal);
  if(animal&&!w.wildlife&&local.w.wildlife)w.wildlife={...local.w.wildlife,animals:[]};
  for(const p of local.w.piles){
   if(p.owner.type==='starting-pod')p.owner={type:'ground',x:pod.x,z:pod.z};
   payload.piles.push(p);
  }
  w.nextId=local.w.nextId;
  for(const [id,mapped] of local.thingIds)ctx.thingIds.set(id,mapped);
  for(const [family,table] of local.notes.tallies)for(const row of table.values())
   notes.def(family,row.def,row.status,row.to,row.note,row.count,row.origin);
  for(const [family,count] of local.notes.before)notes.countBefore(family,count);
  for(const [family,count] of local.notes.after)notes.countAfter(family,count);
  if(person)notes.def('colonists','Passager en capsule','exact','transport-pod');
  if(animal)notes.def('animals','Animal en capsule','exact',animal.species);
 }
 return lost;
}
