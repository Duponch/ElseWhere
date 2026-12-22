/** Schema 653: from an entry of a log to its sentence (Core LogEntry.
 * ToGameStringFromPOV). The number of the entry seeds a private generator
 * (Rand.PushState, Rand.Seed = logID), so the same entry always reads the same
 * and nothing is taken from the world's random stream; sentences are worked
 * out when a tab asks for them, never stored. */
import type {BattleActor653,Battle653,BattleEntry653,LogKey653} from './battle-log-653.ts';
import {BODY_TOOL_653,isBattleActor653} from './battle-log-653.ts';
import {animalSpecies,isAnimalSpecies} from './animal-species.ts';
import type {PlayLog407} from './history-407.ts';
import {INJURY_RULES} from './injury-rules.ts';
import {isInsectColdSpecies534} from './insect-cold-534.ts';
import {COMBAT_PACKS_653} from './log-combat-fr-653.ts';
import {INTERACTION_PACKS_653,SENTENCE_PACKS_653,WORD_PACKS_653} from './log-interactions-fr-653.ts';
import {defNoun653,frenchSentence653,indefNoun653,itemNoun653,mechNoun653,nounOf653,partNoun653,partOutside653,plainName653,possNoun653,speciesNoun653,type Noun653} from './log-text-fr-653.ts';
import {pawnShortName} from './pawn-short-name.ts';
import {GrammarDatabase,grammarResolve,grammarStringRule,type GrammarRule} from './verse-grammar.ts';
import {VerseRand} from './verse-rand.ts';

/** Names of things that only the interface knows. */
export interface PhraseLabels653 {
  structure(kind:string):string;
  /** Plant or rock. */
  resource(kind:string):string;
}
export interface PhraseContext653 {
  readonly labels:PhraseLabels653;
  readonly actors:ReadonlyMap<LogKey653,BattleActor653>;
  faction(id:number):string|undefined;
}
/* The French sentences need no language worker of the game: their contractions
 * and elisions are made by frenchSentence653. */
const LANGUAGE={worker:'LanguageWorker_Default',isDefault:true} as const;
let interactions:GrammarDatabase|undefined,combats:GrammarDatabase|undefined;
const interactionRules=()=>interactions??=new GrammarDatabase([...WORD_PACKS_653,...INTERACTION_PACKS_653,...SENTENCE_PACKS_653],LANGUAGE);
const combatRules=()=>combats??=new GrammarDatabase(COMBAT_PACKS_653,LANGUAGE);

interface Request {rules:GrammarRule[];constants:Map<string,string>}
const request=():Request=>({rules:[],constants:new Map()});
const say=(r:Request,keyword:string,text:string)=>r.rules.push(grammarStringRule(keyword,text));
const nounForms=(r:Request,prefix:string,x:Noun653)=>{say(r,`${prefix}_def`,defNoun653(x));say(r,`${prefix}_indef`,indefNoun653(x));say(r,`${prefix}_poss`,possNoun653(x));r.constants.set(`${prefix}_gender`,x.f?'Female':'Male');};

interface Party {/** Name.ToStringShort. */name?:string|undefined;female:boolean;noun?:Noun653|undefined}
/** Core GrammarUtility.RulesForPawn, the symbols that French needs. An animal
 * without a name takes the gender of the name of its species. */
function party(r:Request,symbol:string,p:Party):void {
  const named=p.name!==undefined&&p.name!=='',female=named||!p.noun?p.female:!!p.noun.f;
  const definite=named?plainName653(p.name!):p.noun?defNoun653(p.noun):'quelqu\'un',indefinite=named?definite:p.noun?indefNoun653(p.noun):'quelqu\'un';
  for(const [form,text] of [['nameDef',definite],['definite',definite],['nameIndef',indefinite],['indefinite',indefinite],['pronoun',female?'elle':'il'],['tonic',female?'elle':'lui'],['le',female?'la':'le']] as const)say(r,`${symbol}_${form}`,text);
  r.constants.set(`${symbol}_gender`,female?'Female':'Male');
}

/* ------------------------------------------------------ interactions */
export interface InteractionParty653 {name?:string|undefined;/** `m`, `f`, `<species>:m`, `<species>:f`. */facts?:string|undefined}
/** PlayLogEntry_Interaction.ToGameStringFromPOV_Worker. No interaction of the
 * base game has rules of its own for the recipient: both read the same. */
export function interactionPhrase653(entry:Pick<PlayLog407,'id'|'sourceId'|'def'|'extras'>,initiator:InteractionParty653,recipient:InteractionParty653):string {
  const db=interactionRules();if(!db.has(entry.def))return '';
  const random=new VerseRand((entry.sourceId??entry.id)|0),r=request();
  for(const [symbol,p] of [['INITIATOR',initiator],['RECIPIENT',recipient]] as const){
    const facts=p.facts??'m',at=facts.indexOf(':'),species=at<0?undefined:facts.slice(0,at);
    party(r,symbol,{name:species===undefined&&p.name?pawnShortName(p.name):p.name,female:facts.endsWith('f'),noun:species===undefined?undefined:speciesNoun653(species)});
  }
  let text=grammarResolve(db,'r_logentry',{includes:[entry.def],...r},random);
  for(const extra of entry.extras)if(db.has(extra))text+=` ${grammarResolve(db,db.firstRuleKeyword(extra,false),{includes:[extra],...r},random)}`;
  return frenchSentence653(text);
}

/* ----------------------------------------------------------- weapons */
const GUNS:Readonly<Record<string,string>>={'lancer-gun':'_lance à charge','pikeman-gun':'lance-aiguilles','inferno-gun':'canon infernal','heavy-charge-blaster':'blaster lourd','mech-minigun':'_mitrailleuse rotative','thump-cannon':'canon à percussion',
  'mini-turret-gun':'canon','autocannon-turret-gun':'autocanon','uranium-slug-turret-gun':'canon à uranium','rocket-swarm-turret-gun':'lance-roquettes',pila:'pila','frag-grenades':'_grenade à fragmentation','emp-grenades':'_grenade IEM',molotovs:'cocktail Molotov'};
const marked=(word:string):Noun653=>word.startsWith('_')?{n:word.slice(1),f:true}:{n:word};
export const weaponNoun653=(id:string):Noun653=>GUNS[id]?marked(GUNS[id]!):itemNoun653(id);
const PROJECTILES:Readonly<Record<string,string>>={'short-bow':'_flèche','recurve-bow':'_flèche',greatbow:'_flèche',pila:'pila','frag-grenades':'_grenade','emp-grenades':'_grenade IEM','emp-launcher':'_grenade IEM',molotovs:'cocktail Molotov',
  'incendiary-launcher':'projectile incendiaire','smoke-launcher':'_grenade fumigène','triple-rocket-launcher':'_roquette','doomsday-rocket-launcher':'_roquette','rocket-swarm-turret-gun':'_roquette','pump-shotgun':'_volée de plombs','chain-shotgun':'_volée de plombs',
  'charge-rifle':'_décharge','charge-lance':'_décharge','lancer-gun':'_décharge','heavy-charge-blaster':'_décharge','pikeman-gun':'_aiguille','inferno-gun':'projectile incendiaire','thump-cannon':'obus','autocannon-turret-gun':'obus','uranium-slug-turret-gun':'_balle d\'uranium'};
export const projectileNoun653=(weapon:string):Noun653=>/^shell-/.test(weapon)?itemNoun653(weapon):marked(PROJECTILES[weapon]??'_balle');
/** Combat_RangedFire_Thrown: verbs of the grenades and of the pila. */
const THROWN=new Set(['frag-grenades','emp-grenades','molotovs','pila']);

/* ------------------------------------------------------------- tools */
const TOOL_WORDS:readonly (readonly [RegExp,string])[]=[
  [/^(left|right)-claw$/,'_griffe'],[/^(left|right)-bionic-fist$/,'poing'],[/^(left|right)-fist$/,'poing'],[/^(left|right)-blade-(?:cut|stab)$/,'_lame'],
  [/^head$/,'_tête'],[/^teeth$/,'dents'],[/^grip$/,'_crosse'],[/^(?:minigun-)?barrel(?:-poke)?$/,'canon'],
  [/^pila-shaft$|-shaft-(?:blunt|poke)$|-haft-(?:blunt|poke)$/,'_hampe'],[/^pila-point$|-(?:point|tip)$|^(?:tusk|thrumbo-point)-(?:scratch|stab)$/,'_pointe'],[/-handle$/,'manche'],[/-(?:blade|edge)$/,'_lame'],[/-head$|-demolish$/,'_tête'],[/^(?:tusk|thrumbo)-base$/,'_base'],
];
/** ToolCapacity to manoeuvre (ManeuverDef.requiredCapacity). */
const MANEUVERS:Readonly<Record<string,string>>={cut:'Slash',stab:'Stab',blunt:'Smash',scratch:'Scratch',poke:'Poke',bite:'Bite','toxic-bite':'Bite',demolish:'Smash'};
function toolNoun(tool:string|undefined,kind:string|undefined,weapon:string|undefined,facts:BattleActor653|undefined):Noun653 {
  if(tool?.startsWith('animal256-')){
    // The label of the part that strikes: horn, hoof, claw, beak.
    if(facts?.s&&isAnimalSpecies(facts.s)){const part=animalSpecies(facts.s).melee.find(m=>m.id===tool)?.sourcePart;if(part){const x=partNoun653({species:facts.s},part);return /^mâchoire/.test(x.n)?{n:'dents',f:true,pl:true}:x;}}
    return /bite/.test(kind??'')?{n:'dents',f:true,pl:true}:{n:'corps'};
  }
  if(/power-claw$/.test(tool??''))return {n:'lames',f:true,pl:true};
  if(tool&&/^(?:short-bow|recurve-bow|greatbow)$/.test(weapon??'')&&/barrel/.test(tool))return {n:'branche',f:true};
  const neolithic=/-tool-(\d+)$/.exec(tool??'');
  if(neolithic)return kind==='cut'?{n:'lame',f:true}:kind==='stab'?{n:'pointe',f:true}:/club/.test(weapon??'')&&kind==='blunt'?{n:'tête',f:true}:{n:'manche'};
  for(const [pattern,word] of TOOL_WORDS){
    const m=pattern.exec(tool??'');if(!m)continue;
    if(word==='dents')return {n:'dents',f:true,pl:true};
    const x=marked(word),side=m[1];
    return side?{...x,n:`${x.n} ${side==='left'?'gauche':x.f?'droite':'droit'}`}:x;
  }
  return kind==='cut'||kind==='scratch'?{n:'lame',f:true}:{n:'manche'};
}

/* ------------------------------------------------------------ combats */
const CAUSES:Readonly<Record<string,Noun653|string>>={execution:'une exécution','blood-loss':'l\'hémorragie',heatstroke:'un coup de chaleur',hypothermia:'l\'hypothermie',infection:'une infection',malnutrition:'la malnutrition',flu:'la grippe',malaria:'le paludisme',plague:'la peste',
  'sleeping-sickness':'la maladie du sommeil','animal-flu':'la grippe animale','animal-plague':'la peste animale','heart-artery-blockage':'une artère bouchée','heart-attack':'une crise cardiaque','toxic-buildup':'une intoxication','drug-overdose':'une surdose','lung-rot':'la pourriture des poumons',
  scaria:'la scaria','resurrection-psychosis':'la psychose de résurrection','surgery-failure':'une opération ratée','psychic-shock':'un choc psychique',anesthetic:'l\'anesthésie'};
const INJURY_FEMININE=/^(?:gelure|lacération|brûlure|entaille|morsure|plaie|coupure|griffure|incision|fissure|contusion|blessure)/;
const bodyOf=(facts:BattleActor653|undefined,key:LogKey653|undefined)=>key?.startsWith('animal:')?{species:facts?.s}:key?.startsWith('mech:')?{mech:facts?.s??'scyther'}:{};

function subjectSymbols(r:Request,symbol:string,key:LogKey653|undefined,c:PhraseContext653,skill?:'r'|'m'):void {
  if(key===undefined){r.constants.set(`${symbol}_missing`,'True');return;}
  const facts=c.actors.get(key),species=key.startsWith('animal:'),mech=key.startsWith('mech:'),id=key.slice(2);
  if(isBattleActor653(key)){
    party(r,symbol,{name:facts?.n&&!species&&!mech?pawnShortName(facts.n):facts?.n,female:facts?.g===1,noun:species?speciesNoun653(facts?.s??''):mech?mechNoun653(facts?.s??''):undefined});
    r.constants.set(`${symbol}_flesh`,mech?'Mechanoid':species&&isInsectColdSpecies534(facts?.s)?'Insectoid':'Normal');
    say(r,`${symbol}_armor`,mech?'son blindage':species?isInsectColdSpecies534(facts?.s)?'sa carapace':'son cuir épais':'son armure');
    const level=skill&&facts?.[skill];if(level!==undefined)r.constants.set(`${symbol}_skill`,String(level));
    return;
  }
  const noun=key.startsWith('b:')?nounOf653(c.labels.structure(id)):key.startsWith('i:')?itemNoun653(id):key.startsWith('r:')?nounOf653(c.labels.resource(id)):id==='pod'?{n:'capsule',f:true as const}:{n:'objet'};
  party(r,symbol,{female:false,noun});say(r,`${symbol}_armor`,'sa surface');
}
/** PlayLogEntryUtility.RulesForDamagedParts. */
function damagedParts(r:Request,entry:BattleEntry653,body:{species?:string|undefined;mech?:string|undefined}):void {
  let destroyed=0,damaged=0;
  (entry.d??[]).forEach((value,i)=>{
    const gone=value.startsWith('!'),part=gone?value.slice(1):value,x=partNoun653(body,part),def=defNoun653(x),poss=possNoun653(x),outside=partOutside653(body,part);
    for(const name of [`recipient_part${i}`,gone?`recipient_part_destroyed${destroyed}`:`recipient_part_damaged${damaged}`]){
      say(r,`${name}_def`,def);say(r,`${name}_poss`,poss);say(r,`${name}_at`,`à ${def}`);r.constants.set(`${name}_outside`,outside?'True':'False');
    }
    if(gone)destroyed++;else damaged++;
  });
  r.constants.set('recipient_part_count',String(destroyed+damaged));r.constants.set('recipient_part_destroyed_count',String(destroyed));r.constants.set('recipient_part_damaged_count',String(damaged));
}
function weaponSymbols(r:Request,weapon:string|undefined):void {
  if(!weapon){r.constants.set('WEAPON_missing','True');return;}
  if(!/^shell-/.test(weapon))nounForms(r,'WEAPON',weaponNoun653(weapon));
  nounForms(r,'PROJECTILE',projectileNoun653(weapon));
}
const EXPLOSIONS:Readonly<Record<string,string>>={bomb:'Damage_Bomb',thump:'Damage_Bomb',flame:'Damage_Flame',extinguish:'Damage_Extinguish',emp:'Damage_EMP',smoke:'Damage_Smoke'};
const HARMS:Readonly<Record<string,string>>={ceiling:'DamageEvent_Ceiling',fire:'DamageEvent_Fire','spike-trap':'DamageEvent_TrapSpike','power-beam':'DamageEvent_PowerBeam',tornado:'DamageEvent_Tornado'};
const TRANSITIONS:Readonly<Record<string,string>>={downed:'Transition_Downed',died:'Transition_Died',exploded:'Transition_DiedExplosive'};

/** LogEntry.GenerateGrammarRequest of each kind of entry. */
export function battlePhrase653(entry:BattleEntry653,c:PhraseContext653):string {
  const db=combatRules(),r=request(),includes:string[]=[];
  const facts=(key:LogKey653|undefined)=>key===undefined?undefined:c.actors.get(key);
  switch(entry.k){
    case 'fire':
      includes.push(entry.w&&THROWN.has(entry.w)?'Combat_RangedFire_Thrown':'Combat_RangedFire');
      subjectSymbols(r,'INITIATOR',entry.a,c,'r');subjectSymbols(r,'RECIPIENT',entry.b,c);weaponSymbols(r,entry.w);
      r.constants.set('BURST',entry.u?'True':'False');
      break;
    case 'hit':
      includes.push(entry.y==='deflect'?'Combat_RangedDeflect':entry.b!==undefined?'Combat_RangedDamage':'Combat_RangedMiss');
      if(entry.a===undefined)party(r,'INITIATOR',{female:false,name:'quelqu\'un'});else subjectSymbols(r,'INITIATOR',entry.a,c,'r');
      subjectSymbols(r,'RECIPIENT',entry.b,c);
      if(entry.o!==undefined&&entry.o!==entry.b){subjectSymbols(r,'ORIGINALTARGET',entry.o,c);r.constants.set('ORIGINALTARGET_mobile',entry.v?'False':'True');}
      if(entry.c!==undefined)subjectSymbols(r,'COVER',entry.c,c);
      weaponSymbols(r,entry.w??'revolver');damagedParts(r,entry,bodyOf(facts(entry.b),entry.b));
      break;
    case 'melee':{
      const outcome=entry.y==='miss'?'Miss':entry.y==='dodge'?'Dodge':entry.y==='deflect'?'Deflect':'Hit';
      includes.push(`Maneuver_${MANEUVERS[entry.x??'blunt']??'Smash'}_Melee${outcome}`);
      subjectSymbols(r,'INITIATOR',entry.a,c,'m');subjectSymbols(r,'RECIPIENT',entry.b,c);
      const body=!entry.w,tool=toolNoun(entry.q,entry.x,entry.w,facts(entry.a)),implant=body&&/power-claw|bionic-fist/.test(entry.q??'');
      nounForms(r,'TOOL',tool);r.constants.set('TOOL_plural',tool.pl?'True':'False');
      if(!body)nounForms(r,'WEAPON',weaponNoun653(entry.w!));
      else if(implant)nounForms(r,'WEAPON',/power-claw/.test(entry.q!)?{n:'griffe énergétique',f:true}:{n:'bras bionique'});
      r.constants.set('IMPLEMENTOWNER_type',!body?'weapon':implant?'hediff':'bodypart');
      r.constants.set('deflected',entry.y==='deflect'?'True':'False');
      damagedParts(r,entry,bodyOf(facts(entry.b),entry.b));
      break;
    }
    case 'blast':
      includes.push('Combat_ExplosionImpact',EXPLOSIONS[entry.x??'bomb']??'Damage_Bomb');
      subjectSymbols(r,'INITIATOR',entry.a,c);subjectSymbols(r,'RECIPIENT',entry.b,c);
      if(entry.w)weaponSymbols(r,entry.w);else r.constants.set('WEAPON_missing','True');
      damagedParts(r,entry,bodyOf(facts(entry.b),entry.b));
      break;
    case 'harm':
      includes.push(HARMS[entry.x??'']??'DamageEvent_Fire');
      subjectSymbols(r,'RECIPIENT',entry.b,c);damagedParts(r,entry,bodyOf(facts(entry.b),entry.b));
      break;
    case 'state':{
      includes.push(TRANSITIONS[entry.x??'downed']??'Transition_Downed');
      subjectSymbols(r,'SUBJECT',entry.b,c);if(entry.a!==undefined)subjectSymbols(r,'INITIATOR',entry.a,c);
      if(entry.h!==undefined){
        const rule=(INJURY_RULES as Readonly<Record<string,{label:string}|undefined>>)[entry.h],cause=CAUSES[entry.h];
        const label=rule&&rule.label[0]!.toLowerCase()+rule.label.slice(1),noun=typeof cause==='string'?cause:label?indefNoun653({n:label,...INJURY_FEMININE.test(label)?{f:true as const}:{}}):undefined;
        if(noun){
          say(r,'CULPRIT_noun',noun);
          say(r,'CULPRIT_pretty',entry.q===undefined?noun:`${noun} à ${defNoun653(partNoun653(bodyOf(facts(entry.b),entry.b),entry.q))}`);
        }
      }
      break;
    }
    case 'stun':includes.push('Event_Stun');subjectSymbols(r,'SUBJECT',entry.b,c);if(entry.a!==undefined)subjectSymbols(r,'INITIATOR',entry.a,c);break;
    case 'item':includes.push('Event_ItemUsed');subjectSymbols(r,'INITIATOR',entry.a,c);subjectSymbols(r,'SUBJECT',entry.b,c);nounForms(r,'ITEM',itemNoun653(entry.w??''));break;
  }
  return frenchSentence653(grammarResolve(db,'r_logentry',{includes,...r},new VerseRand(entry.i|0)));
}

/** Battle.GetName: who took part names the battle. Core fixes the name the
 * first time it is asked for; here it follows the battle as it stands. */
export function battleName653(battle:Battle653,c:PhraseContext653):string {
  const concerned:LogKey653[]=[];
  for(const entry of battle.e)for(const key of [entry.a,entry.b,entry.o])if(isBattleActor653(key)&&!concerned.includes(key))concerned.push(key);
  const factions=[...new Set(concerned.map(key=>c.actors.get(key)?.f))];
  // Without a faction: beasts almost always.
  const wild=concerned.filter(key=>c.actors.get(key)?.f===undefined).every(key=>key.startsWith('animal:'))?'la faune sauvage':'des inconnus';
  const r=request(),first=concerned[0],last=concerned.at(-1),nameOf=(id:number|undefined)=>id===undefined?wild:plainName653(c.faction(id)||'faction inconnue');
  let pack:string;
  if(concerned.length===1){pack='Battle_Solo';subjectSymbols(r,'PARTICIPANT1',first,c);}
  else if(concerned.length===2){pack='Battle_Duel';subjectSymbols(r,'PARTICIPANT1',first,c);subjectSymbols(r,'PARTICIPANT2',last,c);}
  else if(factions.length===1){pack='Battle_Internal';say(r,'FACTION1_name',nameOf(factions[0]));}
  else if(factions.length===2){pack='Battle_War';say(r,'FACTION1_name',nameOf(factions[0]));say(r,'FACTION2_name',nameOf(factions[1]));}
  else pack='Battle_Brawl';
  return frenchSentence653(grammarResolve(combatRules(),'r_battlename',{includes:[pack],...r},new VerseRand(battle.i|0)));
}
