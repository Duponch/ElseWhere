/** Schema 653: French words of the journal: gender, articles, possessives,
 * elisions. The names of parts, weapons, animals and buildings come from the
 * definitions of the game; their gender is that of their first word. */
import {animalBodyModel,HUMAN_MODEL} from './body-model.ts';
import {mechanoidBodyModel} from './mechanoid-anatomy.ts';
import {ANIMAL_SPECIES,animalSpecies,type AnimalSpeciesId} from './animal-species.ts';
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {mechanoidDefinition,type MechanoidKind} from './mechanoid-definition.ts';
import {dotNetTrim,mergeMultipleSpaces} from './verse-text.ts';

/** A noun with its gender: `n` as written in a sentence, without article. */
export interface Noun653 {readonly n:string;readonly f?:true;readonly pl?:true}

/** Words that keep their `h`: no elision in front of them. */
const ASPIRATED=/^(?:hach|haie|hain|hall|halt|hamac|hamster|hanch|hanneton|hareng|hargn|haricot|harnais|harpi|harpon|hasard|haut|hérisson|héron|hêtre|heur[t]|hibou|hiérarchi|hobb|homard|hont|hoquet|hors|houe|houx|hublot|huit|hurl|husky|hutt|hyène?s)/i;
const VOWEL=/^[aàâäæeéèêëiîïoôöœuùûü]/i;
/** Whether « le », « de »... lose their vowel in front of this word. */
export const elides653=(word:string):boolean=>VOWEL.test(word)||/^h/i.test(word)&&!ASPIRATED.test(word)||/^y(?:eux|euse)/i.test(word);

export const defNoun653=(x:Noun653):string=>x.pl?`les ${x.n}`:elides653(x.n)?`l'${x.n}`:`${x.f?'la':'le'} ${x.n}`;
export const indefNoun653=(x:Noun653):string=>x.pl?`des ${x.n}`:`${x.f?'une':'un'} ${x.n}`;
export const possNoun653=(x:Noun653):string=>x.pl?`ses ${x.n}`:`${x.f&&!elides653(x.n)?'sa':'son'} ${x.n}`;

/** Both forms of « _estocade »: `_` marks a feminine noun. */
export function frenchPairs653(word:string):{def:string;indef:string} {
  const x:Noun653=word.startsWith('_')?{n:word.slice(1),f:true}:{n:word};
  return {def:defNoun653(x),indef:indefNoun653(x)};
}

/** Plural of a French noun phrase: every word up to the first preposition. */
export function pluralNoun653(phrase:string):string {
  let stop=false;
  const words=phrase.split(' ');
  return words.map(word=>{
    if(stop||/^(?:de|du|des|à|au|aux|en|sans|pour|avec)$|^d['’]/i.test(word)){stop=true;return word;}
    return word.split('-').map(part=>/[sxz]$/i.test(part)?part:/(?:eau|eu|au)$/i.test(part)?`${part}x`
      :/al$/i.test(part)&&!/^(?:chacal|narval|serval|gavial|bal|festival|naval)$/i.test(part)?`${part.slice(0,-2)}aux`:`${part}s`).join('-');
  }).join(' ');
}

/** Contractions and elisions of a finished sentence. Unlike the game's French
 * worker, which writes « de le mur », every « de le » here is an article. */
export function frenchSentence653(text:string):string {
  let s=mergeMultipleSpaces(text);
  // Elisions first: « de le ours » is « de l'ours », not « du ours ».
  s=s.replace(/(?<!\p{L})([dlmnst]|qu|jusqu|lorsqu|puisqu)(e|a) (?=([\p{L}'’-]+))/giu,(m,head:string,vowel:string,word:string)=>
    elides653(word)&&(vowel!=='a'||/^l$/i.test(head))&&!(/^h/i.test(word)&&/^\p{Lu}/u.test(word))?`${head}'`:m);
  s=s.replace(/(?<!\p{L})([dD])e (?:des|du)(?!\p{L})/gu,'$1e').replace(/(?<!\p{L})([dD])e de (l'|la(?!\p{L}))/gu,'$1e $2');
  s=s.replace(/(?<!\p{L})([dD])e de (?=\p{L})/gu,'$1e ');
  s=s.replace(/(?<!\p{L})([dD])e le(?!\p{L})/gu,'$1u').replace(/(?<!\p{L})([dD])e les(?!\p{L})/gu,'$1es');
  s=s.replace(/(?<!\p{L})([àÀ]) le(?!\p{L})/gu,(_,a:string)=>a==='À'?'Au':'au').replace(/(?<!\p{L})([àÀ]) les(?!\p{L})/gu,(_,a:string)=>a==='À'?'Aux':'aux');
  s=s.replace(/(?<!\p{L})(s)i (?=ils?(?!\p{L}))/giu,"$1'").replace(/ +([,.])/g,'$1').replace(/,{2,}/g,',');
  return dotNetTrim(s).replaceAll('\'','’');
}
/** A name typed by the player, without the marks of the grammar. */
export const plainName653=(name:string):string=>name.replace(/[[\]{}]/g,'')||'?';

/* ---------------------------------------------------- nouns of the game */
const FEMININE=new Set(('vache|oie|mégaraignée|chèvre|autruche|panthère|tortue|gazelle|cage|colonne|tête|oreille|mâchoire|langue|épaule|clavicule|main|jambe|patte|queue|carapace|antenne|griffe|corne|bosse|bouche|trompe|défense|lame|narine|crête|aile|nageoire|hanche|peau|cervelle|crinière|'
  +'masse|hache|massue|épée|lance|mitraillette|mitrailleuse|ogive|carabine|arbalète|dague|machette|grenade|tourelle|barricade|porte|paroi|table|chaise|torche|lampe|cuve|station|batterie|turbine|éolienne|génératrice|centrale|boîte|statue|sculpture|plaque|stèle|tombe|clôture|barrière|console|antichambre|cheminée|cuisinière|scierie|forge|marmite|niche|litière|mangeoire|auge|commode|armoire|étagère|bibliothèque|baignoire|horloge|télévision|radio|cloche|capsule|balise|pompe|foreuse|vanne|climatisation|grille|bouche|couchette|ruche|cellule|caisse|conduite|roche|broussaille|herbe|plante|baie|fleur|mousse|fougère|rose|marguerite|vigne|serre|pierre|chute|poutre|unité|enceinte|cible|planche|palissade|fosse|trappe|colonne|échelle|passerelle|allumette|dalle|jardinière|sentinelle|réserve|arme|ampoule|bombe|roquette|soute|coque|petite|grande|grosse|machine|roue|voiture|jeep|carcasse|pince|borne|rangée|poche|trémie|fonderie|brasserie|raffinerie|chatière|applique|structure|chambre|barre|poubelle|plateforme|urne').split('|'));
/** Nouns that only exist in the plural, and those masculine in spite of the list. */
const PLURAL=new Set('mandibules|dents|grenades|cocktails|sacs|griffes|fleurs|côtes|poumons|reins|yeux|cocktails|conduits|toilettes|éclats|barbelés|escaliers|restes|tuyaux|blocs'.split('|'));
const MASCULINE=/^(?:lance-|porte-)/i;
/** The noun of a label of the game: « Jambe gauche » gives « la jambe gauche ». */
export function nounOf653(label:string):Noun653 {
  const n=/^\p{Lu}[\p{Ll}'’-]/u.test(label)&&!/^[A-Z]-/.test(label)?label[0]!.toLowerCase()+label.slice(1):label,first=n.split(/[ '’]/)[0]!.toLowerCase();
  if(MASCULINE.test(n))return {n};
  const single=first.replace(/s$/,''),f=FEMININE.has(first)||FEMININE.has(first.replace(/^mini-/,'').split('-')[0]!)||PLURAL.has(first)&&(FEMININE.has(single)||first==='mandibules'||first==='dents'||first==='grenades'||first==='fleurs'||first==='côtes'||first==='toilettes');
  return {n,...f?{f:true as const}:{},...PLURAL.has(first)?{pl:true as const}:{}};
}
export const speciesNoun653=(species:string):Noun653=>Object.hasOwn(ANIMAL_SPECIES,species)?nounOf653(animalSpecies(species as AnimalSpeciesId).label):{n:'animal'};
export function mechNoun653(kind:string):Noun653 {
  try{return nounOf653(mechanoidDefinition(kind as MechanoidKind).label);}catch{return {n:'mécanoïde'};}
}
export const itemNoun653=(item:string):Noun653=>Object.hasOwn(ITEM_DEFINITIONS,item)?nounOf653(ITEM_DEFINITIONS[item as ItemId].label):{n:'objet'};

interface Body653 {species?:string|undefined;mech?:string|undefined}
function partOf(body:Body653,part:string):{label:string;depth:string}|undefined {
  type Parts=Record<string,{label:string;depth:string}|undefined>;
  try{
    const model=body.species?animalBodyModel(body.species as AnimalSpeciesId):body.mech?mechanoidBodyModel(body.mech as MechanoidKind):HUMAN_MODEL;
    return (model.byId as Parts)[part]??(HUMAN_MODEL.byId as Parts)[part];
  }catch{return (HUMAN_MODEL.byId as Parts)[part];}
}
export function partNoun653(body:Body653,part:string):Noun653 {
  const found=partOf(body,part);
  return found?nounOf653(found.label):{n:'corps'};
}
export const partOutside653=(body:Body653,part:string):boolean=>partOf(body,part)?.depth==='outside';
