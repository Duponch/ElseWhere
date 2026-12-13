/** Names of the planet's regions (schema 607): the game's name generator
 * (`NameGenerator.GenerateName(def.nameMaker, extantNames, false, "r_name")`)
 * on the ported grammar (`verse-grammar.ts`), with Elsewhere's own French
 * rule packs.
 *
 * The packs keep the structure of the game's world-feature namers
 * (`RulePacks_Namers_WorldFeatures.xml`, `TribalWordUtility`,
 * `OutlanderPlaceNameUtility`): the same packs and includes, the same
 * keywords, the same number of rules per keyword with the same weights, the
 * same file-rule and person-name keywords. The words are Elsewhere's, written
 * in French for it (nothing of the game's text, English or translated, is
 * copied), and French word order puts the terrain word first and the
 * adjective after its noun. Consequences, stated in the lot note:
 * - each name takes as many draws as the game's, but two parts of a rule may be
 *   drawn in the other order, and a word list of another length draws another
 *   index: names differ from the game's, by design;
 * - adjectives and colours are words of one form for both genders (rouge,
 *   sauvage, pourpre…), so no agreement is needed;
 * - a syllable placed first is drawn from a capitalized copy of its list
 *   (same length), French titles capitalizing only the first letter;
 * - the person names are Elsewhere's French first names, drawn like the
 *   game's `Rule_NamePerson` (a gender, then 51 names).
 *
 * Pure and deterministic: the caller supplies the generator. */
import {GrammarDatabase,grammarFileRule,parseGrammarRuleString,type GrammarPackDef,type GrammarRule,type GrammarRandom} from './verse-grammar.ts';
import {generateName} from './verse-name-generator.ts';
import type {WorldFeatureDef607} from './world-features-607.ts';

const words=(text:string)=>text.trim().split(/\s*,\s*/);
const capitalized=(list:readonly string[])=>list.map(w=>w.charAt(0).toUpperCase()+w.slice(1));

const ANIMALS=words(`loup, renard, ours, lynx, cerf, biche, sanglier, lièvre, blaireau, castor, loutre, belette, hermine, martre, chamois, bouquetin,
 élan, renne, bison, aurochs, chacal, hyène, guépard, panthère, jaguar, puma, tigre, lion, éléphant, rhinocéros, girafe, zèbre, chameau, lama, yack,
 mouflon, hérisson, taupe, écureuil, marmotte, phoque, morse, baleine, dauphin, orque, requin, raie, murène, saumon, brochet, anguille, tortue, lézard,
 salamandre, crapaud, grenouille, couleuvre, vipère, crocodile, aigle, faucon, buse, chouette, hibou, corbeau, corneille, pie, héron, cigogne, grue,
 cygne, oie, mouette, albatros, pélican, flamant, paon, perdrix, colibri, scarabée, sauterelle, libellule, frelon, guêpe, abeille, fourmi, araignée,
 scorpion, mante, luciole, papillon, gecko, iguane, bouvreuil`);
// Colours of one form for both genders.
const COLORS=words(`rouge, jaune, rose, mauve, pourpre, orange, ocre, marron, turquoise, carmin, vermillon, safran, ivoire, émeraude, indigo, kaki,
 céladon, olive, sépia, azur, ébène, cendre`);
const NATURAL_OBJECTS=words(`pierre, rocher, galet, sable, dune, roche, falaise, source, ruisseau, cascade, glacier, neige, givre, brume, nuage,
 orage, éclair, tonnerre, vent, soleil, lune, étoile, comète, aube, crépuscule, braise, écume, vague, marée, racine, chêne, saule, mousse, fougère,
 épine, ronce, cristal, ambre, sel`);
const BODY_PARTS=words(`crâne, dent, croc, griffe, corne, aile, plume, écaille, queue, patte, sabot, œil, oreille, mâchoire, échine, côte, cœur,
 poing, main, doigt, genou, épaule, bec, nageoire, crinière, museau, gorge, langue, front`);
// Adjectives of one form for both genders.
const NATURAL_ADJECTIVES=words(`sauvage, rude, sombre, fertile, humide, aride, rapide, calme, libre, farouche, agile, paisible, fragile, immobile,
 robuste, tranquille, docile, rebelle, solitaire, fidèle, timide, féroce`);
const GORE=words(`sang, os, chair, moelle, carcasse, plaie`);
const STORY_RESULTS=words(`folie, caprice, méprise, égarement, bévue, entêtement, mirage, joie, ivresse, émerveillement, orgueil, trésor,
 récompense, aubaine, gloire, fortune, conquête, vanité, superbe, dernier carré, perte, dette, naufrage, déroute, désastre, chute, ruine, détresse,
 défaite, adieu, exil, exploit, triomphe, pari, leurre, mensonge, imposture, serment`);
const TRIBAL_WORDS=words(`Ankaru, Bethoru, Chakwe, Dorumba, Ekhani, Faruko, Gwenda, Halumi, Ishoka, Jarubu, Kethwa, Lomuri, Mabeko, Nashu,
 Ombara, Pukari, Quenda, Rhotu, Sakhani, Ulwani, Vashki, Wekuro, Xamba, Yaruk, Zhenko, Akori, Bashwe, Duruka, Emberi, Ghamu, Hekari, Iruwa,
 Khemba, Lutanu, Morro, Nakwe, Orunde, Pashka, Rakimbe, Selu, Tashuro, Unguli, Varek, Wahoki, Yembe, Zanthu, Aloku, Brakhu, Choroa, Dweni, Esuka,
 Trogal, Umbesi, Kirowa, Mantuk, Olwe, Pirangu, Saruvi`);
const SYLLABLES_G=words(`a, ba, bo, ca, da, do, e, fe, ga, go, i, la, lo, ma, mo, na, no, o, pa, po, ra, ro, sa, so, ta, to, u, va, xa, xo, za,
 an, ar, as, el, en, es, ir, or, os, ul, bel, cal, cor, dal, fer, gal, mar, nor, sal, tor, val, ver`);
const SYLLABLES_E=words(`bel, bois, bour, cha, cour, fon, gre, lan, mar, mon, nor, roche, sau, ver, vil, ar, bri, cler, dam, est, flo, gal,
 her, jou, lor, mau, pres, ran, sen, tal, aub, bar, cor, dor, hau, lu, mer, pon, sal, tour`);
const PLACE_ENDINGS=words(`ville, court, mont, val, bourg, lieu, ac, y, ière, ange, ons, aux, ois, ais, ard, eau, ette, ou, at, ien, ence, oire,
 ade, ay, é, ès, iers, ine`);
const MALE_NAMES=words(`Abel, Adrien, Albin, Anatole, Armand, Arsène, Augustin, Basile, Bastien, Clovis, Côme, Damien, Désiré, Edmond, Élie,
 Émile, Ernest, Eugène, Félix, Gaspard, Gustave, Hector, Hugo, Isidore, Joachim, Jules, Léon, Lucien, Marius, Octave, Oscar, Paulin, Raphaël,
 Sylvain, Théodore, Valentin`);
const FEMALE_NAMES=words(`Adèle, Agathe, Albane, Alice, Amélie, Anaïs, Apolline, Aurore, Bérénice, Blanche, Capucine, Céleste, Clémence,
 Colette, Constance, Eugénie, Faustine, Hortense, Irène, Joséphine, Juliette, Léonie, Lucie, Madeleine, Margaux, Mathilde, Odile, Pauline, Rose,
 Salomé, Solange, Suzanne, Victoire, Zélie`);

const strings=(text:string)=>text.trim().split('\n').map(line=>parseGrammarRuleString(line.trim()));
const pack=(defName:string,rules:readonly GrammarRule[],include:readonly string[]=[]):GrammarPackDef=>({defName,include,rulePack:{rules,untranslatedRules:[],include:[]}});
const PERSON:GrammarRule={kind:'person',keyword:'NamePerson',gender:'None',tag:null,requiredTag:null,usesLimit:null,constraints:null};

/** The packs: Elsewhere's words in the structure of the game's namers. */
function packs():GrammarPackDef[] {
 const common=[...strings(`r_name->[terrain_word] [narrative_name]
r_name(p=0.05)->[terrain_word] [storyname]
narrative_name(p=12)->[WordTribal]
narrative_name(p=12)->[PlaceOutlander]
narrative_name->[NaturalObject] [Color]
narrative_name->[BodyPart] [AdjectiveNatural]
narrative_name->[Animal]
narrative_name->[Color]
narrative_name->[Animal]-[Color]
narrative_name->[Animal]-[AdjectiveNatural]
narrative_name->[BodyPart]-[Animal]
narrative_name->[Animal] [Color]
narrative_name->[Animal] [AdjectiveNatural]
narrative_name->[BodyPart] de [Animal]
storyname(p=50)->[story_result] de [subject]
storyname(p=2)->[BodyPart] de [subject]
storyname->[Gore] de [subject]
subject(p=5)->[NamePerson]
subject->[Animal]
subject->[WordTribal]
subject->[PlaceOutlander]`),...STORY_RESULTS.map(w=>parseGrammarRuleString(`story_result->${w}`))];
 const namer=(defName:string,text:string)=>pack(defName,strings(text),['ElsewhereWorldFeatureNamerCommon']);
 const adjectives=(keyword:string,list:string)=>words(list).map(w=>`${keyword}->${w}`).join('\n');
 return [
  pack('GlobalUtility',[grammarFileRule('SylE',SYLLABLES_E),grammarFileRule('SylG',SYLLABLES_G),grammarFileRule('Color',COLORS),grammarFileRule('Animal',ANIMALS),
   grammarFileRule('NaturalObject',NATURAL_OBJECTS),grammarFileRule('Gore',GORE),grammarFileRule('BodyPart',BODY_PARTS),grammarFileRule('AdjectiveNatural',NATURAL_ADJECTIVES),PERSON]),
  pack('ElsewhereTribalWordUtility',[...strings(`WordTribal(p=3)->[tribal_word_file]
WordTribal(p=3)->[SylG_first][SylG]
WordTribal(p=2)->[SylG_first][SylG][SylG]
WordTribal->[SylG_first][SylG][SylG][SylG]`),grammarFileRule('tribal_word_file',TRIBAL_WORDS),grammarFileRule('SylG_first',capitalized(SYLLABLES_G))]),
  pack('ElsewhereOutlanderPlaceNameUtility',[...strings(`PlaceOutlander->[SylE_first][place_end]
PlaceOutlander->[SylE_first][place_end]
PlaceOutlander->[SylE_first][place_end]
PlaceOutlander->[SylE_first][SylE][place_end]
PlaceOutlander->[SylE_first][SylE][place_end]
PlaceOutlander->[SylE_first][SylE][SylE][place_end]`),grammarFileRule('place_end',PLACE_ENDINGS),grammarFileRule('SylE_first',capitalized(SYLLABLES_E))]),
  pack('ElsewhereWorldFeatureNamerCommon',common,['ElsewhereTribalWordUtility','ElsewhereOutlanderPlaceNameUtility']),
  namer('NamerMountainRange',`r_name(p=0.2)->mont [narrative_name]
terrain_word(p=5)->monts
terrain_word(p=2)->cordillère
terrain_word->aiguilles
terrain_word->crêtes
terrain_word->escarpements`),
  namer('NamerArchipelago',`r_name(p=0.2)->île [narrative_name]
terrain_word(p=4)->îles
terrain_word(p=3)->îlots
terrain_word(p=3)->archipel
terrain_word->récifs
terrain_word->atolls
terrain_word->brisants
terrain_word->écueils
terrain_word->pointes
terrain_word->chapelet`),
  namer('NamerIsland',`r_name(p=0.2)->île [narrative_name]
terrain_word(p=4)->île
terrain_word(p=2)->îlot
terrain_word->récif
terrain_word->atoll
terrain_word->rocher
terrain_word->écueil
terrain_word->pointe`),
  namer('NamerPeninsula',`r_name(p=0.2)->pointe [narrative_name]
r_name(p=0.2)->cap [narrative_name]
terrain_word(p=5)->péninsule
terrain_word(p=2)->pointe
terrain_word->cap
terrain_word->promontoire
terrain_word->bec`),
  namer('NamerBay',`r_name(p=0.2)->golfe de [narrative_name]
terrain_word(p=6)->baie
terrain_word->anse
terrain_word->golfe
terrain_word->rade
terrain_word->crique`),
  namer('NamerLake',`r_name->lac [narrative_name]
terrain_word(p=6)->lac
terrain_word->étang
terrain_word->bassin
terrain_word->réservoir
terrain_word(p=0.3)->mare
terrain_word(p=0.3)->gour`),
  namer('NamerSea',`terrain_word(p=6)->mer
terrain_word->lagune
terrain_word->océan`),
  namer('NamerOcean',`r_name(p=0.4)->[narrative_name] [ocean_adjective]
${adjectives('ocean_adjective','calme, vaste, immense, sauvage, paisible, immobile, limpide, sombre, glauque, tranquille, lisse, pâle, morne')}
terrain_word(p=6)->océan
terrain_word(p=3)->mer
terrain_word->étendue`),
  namer('NamerDesert',`r_name(p=0.4)->[narrative_name] [desert_adjective]
${adjectives('desert_adjective','aride, torride, stérile, morne, immense, vide, rude, pâle, féroce, impitoyable, interminable, implacable, fauve, blême')}
terrain_word(p=6)->désert
terrain_word->plateau
terrain_word->cuvette
terrain_word->erg
terrain_word->reg
terrain_word->friches
terrain_word->solitudes`),
  namer('NamerSwamp',`r_name(p=0.1)->tourbière [narrative_name]
r_name(p=0.3)->[narrative_name] [swamp_adjective]
${adjectives('swamp_adjective','humide, moite, putride, fétide, insalubre, sauvage, sombre, trouble, glauque')}
terrain_word(p=6)->marais
terrain_word->marécages
terrain_word->bayou
terrain_word->fondrière
terrain_word->palud
terrain_word->tourbière
terrain_word->noues`),
  namer('NamerTropicalRainforest',`r_name(p=0.3)->[narrative_name] [rainforest_adjective]
${adjectives('rainforest_adjective','humide, moite, sauvage, sombre, impénétrable, inextricable, vierge')}
terrain_word(p=6)->forêt tropicale
terrain_word(p=3)->jungle
terrain_word->forêt
terrain_word->bosquet
terrain_word->sylve
terrain_word->entrelacs`),
  namer('NamerForest',`terrain_word(p=6)->forêt
terrain_word->bosquet
terrain_word->bois
terrain_word->futaie`),
  namer('NamerBorealForest',`terrain_word(p=6)->forêt
terrain_word(p=3)->taïga
terrain_word->bosquet
terrain_word->sylve
terrain_word->bois
terrain_word->ronceraie
terrain_word->fourré`),
  namer('NamerAridShrubland',`terrain_word(p=4)->steppe
terrain_word(p=4)->brousse
terrain_word(p=2)->plateau
terrain_word(p=2)->causse
terrain_word->désert
terrain_word->broussailles
terrain_word->lande
terrain_word->friches`),
  namer('NamerIceSheet',`terrain_word->inlandsis
terrain_word->calotte
terrain_word(p=0.5)->confins
terrain_word(p=0.3)->champ de glace
terrain_word(p=0.3)->glacier
terrain_word(p=0.3)->névé
terrain_word(p=0.3)->banquise
terrain_word(p=0.3)->plaine gelée`),
  namer('NamerTundra',`terrain_word(p=4)->toundra
terrain_word(p=4)->plateau
terrain_word(p=2)->taïga
terrain_word->lande
terrain_word->steppe
terrain_word->brousse
terrain_word->broussailles
terrain_word->fourrés
terrain_word->landes
terrain_word->étendue
terrain_word->prairie
terrain_word->plaines`),
 ];
}

/** Each def's name maker (`FeatureDef.nameMaker`). */
export const WORLD_FEATURE_NAMERS_607:Readonly<Record<WorldFeatureDef607,string>>={Island:'NamerIsland',Archipelago:'NamerArchipelago',Peninsula:'NamerPeninsula',
 Bay:'NamerBay',Lake:'NamerLake',Sea:'NamerSea',OceanBay:'NamerOcean',Ocean:'NamerOcean',OuterOcean:'NamerOcean',MountainRange:'NamerMountainRange',
 Desert:'NamerDesert',TemperateSwamp:'NamerSwamp',TropicalSwamp:'NamerSwamp',ColdBog:'NamerSwamp',TemperateForest:'NamerForest',
 TropicalRainforest:'NamerTropicalRainforest',BorealForest:'NamerBorealForest',AridShrubland:'NamerAridShrubland',IceSheet:'NamerIceSheet',Tundra:'NamerTundra'};

let database:GrammarDatabase|undefined;
/** The French rule packs (built once; immutable). */
export function worldFeatureNameDatabase607():GrammarDatabase {
 return database??=new GrammarDatabase(packs(),{worker:'LanguageWorker_French',isDefault:true},{male:MALE_NAMES,female:FEMALE_NAMES});
}
/** `NameGenerator.GenerateName(def.nameMaker, extantNames, false, "r_name")`. */
export function generateWorldFeatureName607(def:WorldFeatureDef607,extantNames:ReadonlySet<string>,random:GrammarRandom):string {
 return generateName(worldFeatureNameDatabase607(),WORLD_FEATURE_NAMERS_607[def],random,{validator:name=>!extantNames.has(name),appendNumberIfNameUsed:false,rootKeyword:'r_name'});
}
