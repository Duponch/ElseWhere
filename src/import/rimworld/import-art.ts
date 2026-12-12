import type {MaterialPile,Structure} from '../../sim/types.ts';
import {isArtRecipe} from '../../sim/art-rules.ts';
import {validArtProvenance,type ArtInscription391} from '../../sim/art-provenance-391.ts';
import {weaponBecomesArt561} from '../../sim/weapon-art-561.ts';
import type {ImportContext} from './convert.ts';
import type {RwsThing} from './rws-save.ts';
import {at,num,text} from './xml.ts';
import {plainCoreText} from './core-text.ts';

/** CompArt writes title, authorName and taleRef directly on the Thing; a
 * thing made elsewhere has a title and no author. */
function readInscription(source:RwsThing):ArtInscription391|undefined {
  // CompArt stores authorName as the artist's coloured name (TaggedString): keep
  // the visible text, and treat a string that is empty once cleaned as absent.
  const visible=(v:string|undefined)=>v===undefined?undefined:plainCoreText(v).trim()||undefined;
  const title=visible(text(source.node,'title')),author=visible(text(source.node,'authorName')),taleNode=at(source.node,'taleRef');
  const hasTale=!!taleNode&&taleNode.attrs?.IsNull!=='True';
  if(!title&&!author&&!hasTale)return;
  const tale=text(taleNode,'tale'),seed=num(taleNode,'seed')??0;
  return {...title?{title}:{},...author?{author}:{},...hasTale?{taleRef:{seed,...tale&&tale!=='null'?{tale}:{}}}:{}};
}
/** CompArt persists the signature as text and the tale as a load reference.
 * The signature alone says nothing about which pawn instance produced it. */
export function importArt391(ctx:ImportContext,source:RwsThing,target:Structure):void {
  const read=readInscription(source),sculpture=isArtRecipe(target.kind);
  if(!sculpture&&!read)return;
  if(ctx.w.schemaVersion<391||!sculpture&&!target.quality){
    ctx.notes.def('building-state',`Œuvre : ${source.def}`,'dropped',undefined,'Ce meuble ne porte pas de notice d’œuvre dans le modèle courant.');
    return;
  }
  const inscription391=read??{};
  if(!validArtProvenance({inscription391},ctx.w.schemaVersion,ctx.w.tick)){
    ctx.notes.def('building-state',`Œuvre : ${source.def}`,'dropped',undefined,'Titre, signature ou référence de récit hors du format admis.');
    if(sculpture)target.art={inscription391:{}};
    return;
  }
  target.art={inscription391};
  ctx.notes.def('building-state',`Œuvre : ${source.def}`,'exact',target.kind);
}

/** Schema 561: CompArt of a weapon. */
export function importWeaponArt561(ctx:ImportContext,source:RwsThing,pile:MaterialPile):void {
  const inscription391=readInscription(source),weapon=pile.weapon;
  if(!inscription391||!weapon)return;
  if(!weaponBecomesArt561(ctx.w.schemaVersion,pile.item,weapon.quality)){
    ctx.notes.def('weapons',`Œuvre : ${source.def}`,'dropped',pile.item,'Cette arme ne porte pas d’œuvre à cette qualité dans le modèle courant.');return;
  }
  if(!validArtProvenance({inscription391},ctx.w.schemaVersion,ctx.w.tick)){
    ctx.notes.def('weapons',`Œuvre : ${source.def}`,'dropped',pile.item,'Titre, signature ou référence de récit hors du format admis.');return;
  }
  weapon.art561={inscription391};
  ctx.notes.def('weapons',`Œuvre : ${source.def}`,'exact',pile.item);
}
