import {ART_TALE_FACTS_408} from './art-tale-facts-408.ts';
import type {ArtInscription391} from './art-provenance-391.ts';
import type {History407,Tale407} from './history-407.ts';
import {campaignAuthority} from './secondary-site-context.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {GrammarDatabase,grammarResolve,grammarStringRule} from './verse-grammar.ts';
import {VerseRand} from './verse-rand.ts';
import {outsiderArtInscription570} from './weapon-art-kind-561.ts';
import {taleDetail659,taleScenes659,taleText659} from './tale-texts-659.ts';
import type {Pawn,World} from './types.ts';

const literal=(s:string)=>s.replace(/[\[\]{}]/g,'').trim();
const subject=(t:Tale407)=>literal(t.label??taleText659(t.def).title);
const grammar=new GrammarDatabase([{defName:'GlobalUtility',include:[],rulePack:null}],
  {worker:'LanguageWorker_French',isDefault:true});

export function resolveArtTale408(history:History407,reference:NonNullable<ArtInscription391['taleRef']>):Tale407|undefined {
  if(reference.nativeTale408!==undefined)return history.tales.find(t=>t.id===reference.nativeTale408);
  const source=reference.tale===undefined?undefined:Number(reference.tale.slice(5));
  return source===undefined?undefined:history.tales.find(t=>t.sourceId===source);
}

/** Reuse the RimWorld-style seeded rule resolver with original French text.
 * The reference supplies the event and participants, never a new simulated event. */
export function artDescription408(history:History407|undefined,ink:ArtInscription391|undefined):string|undefined {
  const reference=ink?.taleRef;
  if(!reference)return;
  const tale=history&&resolveArtTale408(history,reference);
  if(!tale&&(reference.tale!==undefined||reference.nativeTale408!==undefined))return;
  const names=tale?.actors.map(a=>a.name??a.kind).filter((v):v is string=>!!v).map(literal)??[];
  const detail=tale&&taleDetail659(tale);
  const scenes=tale&&!tale.label?taleScenes659(tale.def,{...names[0]?{a:names[0]}:{},...names[1]?{b:names[1]}:{},...detail?{d:literal(detail)}:{}}):[];
  const rules=tale?[
    // Schema 659: what the scene shows, when its names are known (Core's
    // image rules of a TaleDef); otherwise the subject and its people.
    ...scenes.length?[grammarStringRule('description','[scene] [composition]')]:[grammarStringRule('description','[ouverture] [sujet][acteurs]. [composition]')],
    ...scenes.map(scene=>grammarStringRule('scene',scene)),
    grammarStringRule('ouverture','Cette œuvre évoque'),
    grammarStringRule('ouverture','La composition prend pour sujet'),
    grammarStringRule('sujet',subject(tale)),
    grammarStringRule('acteurs',names.length?', avec '+names.join(' et '):''),
    grammarStringRule('composition','Des plans superposés donnent du relief à la scène.'),
    grammarStringRule('composition','La scène se détache d’un fond aux contours irréguliers.'),
    grammarStringRule('composition','Des formes simples ramènent le regard vers le centre.'),
  ]:[
    grammarStringRule('description','Des formes serrées s’ouvrent autour d’un espace laissé libre.'),
    grammarStringRule('description','Des volumes dissemblables trouvent leur équilibre sur un socle étroit.'),
  ];
  return grammarResolve(grammar,'description',{rules},new VerseRand(reference.seed));
}

/** Tale.Concerns for a pawn: a tale recorded here names it `Pawn_<id>`; an
 * imported one keeps the Core reference, whose number is the source ThingID. */
export function taleConcernsPawn561(t:Tale407,p:Pawn):boolean {
  const source=p.nativeHuman?.sourceThingId382;
  return t.actors.some(a=>a.reference===`Pawn_${p.id}`||source!==undefined&&a.reference!==undefined&&/^Thing_[A-Za-z_]*\d+$/.test(a.reference)&&Number(/(\d+)$/.exec(a.reference)![1])===source);
}
/** TaleManager's colony-art draw uses a taleless branch, then the live tales
 * weighted by age, base interest and reuse. Keep its stream with this artefact.
 * With `concerning` (schema 561, GetRandomTaleReferenceForArtConcerning, the
 * sarcophagus plate), only the tales about that pawn are eligible and there
 * is no taleless branch: no such tale leaves the art taleless. */
export function createArtInscription408(world:World,pawn:Pawn,objectId:number,concerning?:Pawn):ArtInscription391 {
  const history=campaignAuthority(world).history407;
  const random=new VerseRand((world.seed^Math.imul(objectId,0x9e3779b1)^Math.imul(pawn.id,0x85ebca6b))|0);
  const now=(history?.startAbsCore??0)+effectiveCore297(world);
  const eligible=history?.tales.flatMap(t=>{
    const facts=ART_TALE_FACTS_408[t.def];
    if(!facts||concerning&&!taleConcernsPawn561(t,concerning))return [];
    const life=Math.max(0,Math.floor((now-t.date)/60000)),expiry=facts[1];
    const weight=Math.max(.01,facts[0]/(1+(t.artUses408??0)*3)*Math.max(0,1-life/expiry));
    return [{t,weight}];
  })??[];
  let chosen:Tale407|undefined;
  if(eligible.length&&(concerning||random.value>=.25)){
    let remaining=random.value*eligible.reduce((n,e)=>n+e.weight,0);
    chosen=eligible.find(e=>(remaining-=e.weight)<0)?.t;
  }
  const seed=random.range(0,2147483647);
  if(chosen)chosen.artUses408=(chosen.artUses408??0)+1;
  const name=pawn.name.trim().slice(0,256);
  const title=chosen?subject(chosen):'Étude de formes';
  return {title:(title[0]?.toLocaleUpperCase('fr-FR')??'')+title.slice(1,256),...name?{author:name}:{},
    taleRef:{seed,...chosen?{nativeTale408:chosen.id}:{}}};
}
/** Schema 570: outsider art of a generated weapon (weapon-art-kind-561.ts). */
export function createOutsiderArtInscription570(world:World,objectId:number):ArtInscription391 {
  return outsiderArtInscription570(world.seed,objectId);
}
