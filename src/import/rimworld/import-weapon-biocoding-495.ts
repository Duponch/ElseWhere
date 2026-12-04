import {text} from './xml.ts';
import {referencedThingId,type RwsThing} from './rws-save.ts';
import {validWeaponBiocode495,WEAPON_BIOCODING_SCHEMA_495} from '../../sim/weapon-biocoding-495.ts';
import type {MaterialPile} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';

/** References to an unimported person remain unavailable. The retained label
 * still identifies the original lock, so that no other pawn can equip it. */
export function readWeaponBiocode495(ctx:ImportContext,source:RwsThing,item:MaterialPile['item']) {
 if(text(source.node,'biocoded')!=='True')return {ok:true as const};
 const label=text(source.node,'biocodedPawnLabel'),raw=referencedThingId(text(source.node,'codedPawn'));
 const pawnId=raw?ctx.thingIds.get(raw):undefined,code={pawnId:pawnId??null,label};
 if(ctx.w.schemaVersion<WEAPON_BIOCODING_SCHEMA_495||!validWeaponBiocode495(code,ctx.w.schemaVersion,item))return {ok:false as const,reason:'Le verrou biométrique original est illisible ou ne correspond pas à une arme représentée.'};
 return {ok:true as const,code,raw};
}
type Pending495={source:RwsThing;pile:MaterialPile;raw?:string};
const pending495=new WeakMap<ImportContext,Pending495[]>();
export function adoptWeaponBiocode495(ctx:ImportContext,source:RwsThing,pile:MaterialPile,bio:ReturnType<typeof readWeaponBiocode495>):void {
 if(!bio.ok||!bio.code||!pile.weapon)return;
 pile.weapon.biocode495=bio.code;
 const records=pending495.get(ctx)??[];records.push({source,pile,raw:bio.raw});pending495.set(ctx,records);
}
/** Local people are read one by one and secondary maps may be admitted later.
 * Resolve only after all of these identity maps are available. */
export function mergeWeaponBiocodes495(target:ImportContext,source:ImportContext):void {
 const records=pending495.get(source);if(!records)return;
 pending495.set(target,[...pending495.get(target)??[],...records]);pending495.delete(source);
}
export function finalizeWeaponBiocodes495(ctx:ImportContext):void {
 for(const {source,pile,raw} of pending495.get(ctx)??[]){
  pile.weapon!.biocode495!.pawnId=raw?ctx.thingIds.get(raw)??null:null;
  reportWeaponBiocode495(ctx,source,pile,!!raw&&pile.weapon!.biocode495!.pawnId===null);
 }
 pending495.delete(ctx);
}
function reportWeaponBiocode495(ctx:ImportContext,source:RwsThing,pile:MaterialPile,unresolved:boolean):void {
 ctx.notes.def('weapons',source.def+' : verrou biométrique',unresolved?'adapted':'exact',pile.item,
  unresolved?'Nom du propriétaire conservé. Son identité ne figure pas parmi les personnes importées.':'Même propriétaire biométrique et nom enregistré conservés.',1,unresolved?'model':undefined);
}
