import type {Structure} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';
import type {RwsThing} from './rws-save.ts';
import {at,num,isNull} from './xml.ts';

/** The special Thing retains its own inert owner rather than becoming a
 * transport building or an invented mechanoid manifest. Core null contents
 * has no ticking behaviour. Non-null manifests remain explicitly unsupported. */
export function importNullActivePod424(ctx:ImportContext,t:RwsThing):void {
  const {w,notes}=ctx,contents=at(t.node,'contents'),age=num(t.node,'age')??0,hp=t.hp??500;
  notes.countBefore('items');
  const refusal=!t.pos?'Capsule active sans position.':w.schemaVersion<424?'Propriétaire de capsule active absent de ce schéma.'
    :contents&&!isNull(contents)?'Capsule active avec manifeste : propriétaire de livraison non représenté.'
    :!Number.isSafeInteger(age)||age<0||age>2147483647||!Number.isSafeInteger(hp)||hp<1||hp>500||t.stack!==1||!Number.isInteger(t.rot)||t.rot<0||t.rot>3
      ?'État de capsule active invalide.':undefined;
  if(refusal){notes.def('items',t.def,'dropped',undefined,refusal,1,'model');return;}
  const cell=ctx.coordinates.cell(t.pos!);
  if(!ctx.inside(cell)||ctx.thingIds.has(t.id)||!Number.isSafeInteger(w.nextId+1)||w.structures.length>=w.width*w.height*2){
    notes.def('items',t.def,'dropped',undefined,'Capsule active : position, identité ou capacité indisponible.',1,'model');return;
  }
  const pod:Structure={id:w.nextId++,kind:'active-mech-drop-pod',...cell,
    orientation:ctx.coordinates.rotation(t.rot),footprint:'standard',activePod424:{age,contents:null},...hp<500?{damage:500-hp}:{}};
  // The resident structure collection provides combat targets and the static
  // pod geometry. This is still a non-edifice, standable, non-buildable Thing.
  w.structures.push(pod);ctx.thingIds.set(t.id,pod.id);notes.countAfter('items');
  notes.def('items',t.def,'adapted',pod.kind,'Capsule active conservée avec conteneur nul et âge figé ; modèle de capsule partagé.',1,'model');
}
