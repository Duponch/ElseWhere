import type {Structure} from '../../sim/types.ts';
import {isArtRecipe} from '../../sim/art-rules.ts';
import {validArtProvenance} from '../../sim/art-provenance-391.ts';
import type {ImportContext} from './convert.ts';
import type {RwsThing} from './rws-save.ts';
import {at,num,text} from './xml.ts';

/** CompArt persists the signature as text and the tale as a load reference.
 * The signature alone says nothing about which pawn instance produced it. */
export function importArt391(ctx:ImportContext,source:RwsThing,target:Structure):void {
  const title=text(source.node,'title'),author=text(source.node,'authorName'),taleNode=at(source.node,'taleRef');
  const hasTale=!!taleNode&&taleNode.attrs?.IsNull!=='True';
  const sculpture=isArtRecipe(target.kind);
  if(!sculpture&&!title&&!author&&!hasTale)return;
  if(ctx.w.schemaVersion<391||!sculpture&&!target.quality){
    ctx.notes.def('building-state',`Œuvre : ${source.def}`,'dropped',undefined,'Ce meuble ne porte pas de notice d’œuvre dans le modèle courant.');
    return;
  }
  const tale=text(taleNode,'tale'),seed=num(taleNode,'seed')??0;
  const inscription391={...title?{title}:{},...author?{author}:{},...hasTale?{taleRef:{seed,...tale&&tale!=='null'?{tale}:{}}}:{}};
  if(!validArtProvenance({inscription391},ctx.w.schemaVersion,ctx.w.tick)){
    ctx.notes.def('building-state',`Œuvre : ${source.def}`,'dropped',undefined,'Titre, signature ou référence de récit hors du format admis.');
    if(sculpture)target.art={inscription391:{}};
    return;
  }
  target.art={inscription391};
  ctx.notes.def('building-state',`Œuvre : ${source.def}`,'exact',target.kind);
}
