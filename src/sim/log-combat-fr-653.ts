/** Schema 653: the sentences of the battle log (Core rule packs `Combat_*`,
 * `Maneuver_*`, `Damage_*`, `DamageEvent_*`, `Transition_*`, `Event_*` and
 * `Battle_*`), written in French for Elsewhere. Same choices, same weights and
 * at least as many variants; the wording follows French grammar: an adverb
 * after the verb, « à la jambe gauche », « son bras », agreements by calls such
 * as `{SUBJECT_gender ? tombé : tombée}`.
 *
 * Symbols given by `log-phrases-653.ts`: `X_definite` (Ana, le mufalo),
 * `X_le` (le/la), `WEAPON_poss/_indef/_def` (son fusil, un fusil, le fusil),
 * `TOOL_poss/_def`, `PROJECTILE_def/_indef`, and for each part hit
 * `recipient_part0_at/_def/_poss` (à la jambe, la jambe, sa jambe). */
import {framePack653} from './log-interactions-fr-653.ts';
import {frenchPairs653} from './log-text-fr-653.ts';
import type {GrammarPackDef} from './verse-grammar.ts';

const agree=(who:string,male:string,female=`${male}e`)=>`{${who}_gender ? ${male} : ${female}}`;
/** « keyword->a|2*b|c?X!=Y »: one line per output, `2*` its weight, `?` its condition. */
const each=(keyword:string,outputs:string)=>outputs.split('|').map(o=>{
  const m=/^(?:([\d.]+)\*)?(.*?)(?:\?([A-Za-z_0-9]+(?:==|!=|<=|>=).*))?$/s.exec(o)!;
  const params=[...m[1]?[`p=${m[1]}`]:[],...m[3]?[m[3]]:[]];
  return `${keyword}${params.length?`(${params.join(',')})`:''}->${m[2]}`;
}).join('\n');
/** Verbs as « blesser », « fendre/fendu/fendant » or « percer de coups/... »;
 * gives `_inf`, `_past` (a blessé), `_present` (blessant) and `_pp`, the
 * passive agreeing with the one who is hit. */
function verbs(prefix:string,text:string):string {
  return text.split('|').map(o=>{
    const m=/^(?:([\d.]+)\*)?(.*?)(?:\?(.*))?$/s.exec(o)!;
    let [inf,pp,present]=m[2]!.split('/') as [string,string?,string?];
    if(!pp){
      const [verb,...rest]=inf.split(' ') as [string,...string[]],tail=rest.length?` ${rest.join(' ')}`:'',stem=verb.slice(0,-2);
      pp=`${stem}é${tail}`;present=`${/g$/.test(stem)?`${stem}e`:/c$/.test(stem)?`${stem.slice(0,-1)}ç`:stem}ant${tail}`;
    }
    const params=[...m[1]?[`p=${m[1]}`]:[],...m[3]?[m[3]]:[]],head=params.length?`(${params.join(',')})`:'';
    const [first,...more]=pp.split(' ') as [string,...string[]],end=more.length?` ${more.join(' ')}`:'';
    return `${prefix}_inf${head}->${inf}\n${prefix}_past${head}->a ${pp}\n${prefix}_present${head}->${present}\n${prefix}_pp${head}->${agree('RECIPIENT',first)}${end}`;
  }).join('\n');
}
/** Nouns of a blow: `blow_indef` and `blow_def`. */
const blows=(text:string)=>text.split('|').map(o=>{
  const m=/^(?:([\d.]+)\*)?(.*?)(?:\?(.*))?$/s.exec(o)!,params=[...m[1]?[`p=${m[1]}`]:[],...m[3]?[m[3]]:[]],head=params.length?`(${params.join(',')})`:'';
  const {def,indef}=frenchPairs653(m[2]!);
  return `blow_indef${head}->${indef}\nblow_def${head}->${def}`;
}).join('\n');
const HARM='deflected!=True',FLESH='RECIPIENT_flesh!=Mechanoid',METAL='RECIPIENT_flesh==Mechanoid',NORMAL='RECIPIENT_flesh==Normal';

/** « sa main gauche, son bras et sa tête », for each of the three forms. */
const lists=(name:string,part:string,count:string)=>['def','poss'].map(form=>`
${name}_${form}(${count}==1)->[${part}0_${form}]
${name}_${form}(${count}==2)->[${part}0_${form}] et [${part}1_${form}]
${name}_${form}(${count}==3)->[${part}0_${form}], [${part}1_${form}] et [${part}2_${form}]
${name}_${form}(${count}>=4)->[${part}0_${form}], [${part}1_${form}], [${part}2_${form}] et [${part}3_${form}]`).join('\n');
const WOUND=framePack653('Combat_WoundIncludes',`
${lists('destroyed_targets','recipient_part_destroyed','recipient_part_destroyed_count')}
${lists('damaged_targets','recipient_part_damaged','recipient_part_damaged_count')}
`);
const MELEE=framePack653('Combat_MeleeIncludes',`
r_logentry->[action], [result].
r_logentry(priority=-10)->[action].
implement(IMPLEMENTOWNER_type==weapon,p=2)->[TOOL_def] de [WEAPON_poss]
implement(IMPLEMENTOWNER_type==weapon,p=1)->[WEAPON_poss]
implement(IMPLEMENTOWNER_type==weapon,p=1)->[TOOL_def] de [WEAPON_indef]
implement(IMPLEMENTOWNER_type==weapon,p=0.5)->[WEAPON_indef]
implement(IMPLEMENTOWNER_type==bodypart,p=2)->[TOOL_poss]
implement(IMPLEMENTOWNER_type==hediff,p=2)->[TOOL_def] de [WEAPON_poss]
implement(IMPLEMENTOWNER_type==hediff,p=1)->[WEAPON_poss]
implement(IMPLEMENTOWNER_type==hediff,p=1)->[TOOL_poss]
${lists('targetlist','recipient_part','recipient_part_count')}
damaged_present(${HARM})->blessant
damaged_present(${HARM})->meurtrissant
${each('wince',`grimacer?${NORMAL}|pâlir?${NORMAL}|tressaillir?${NORMAL}|gémir?${NORMAL}|hurler?${FLESH}|crier?${FLESH}|reculer|trébucher`)}
${each('painevent',`de douleur?${FLESH}|d'agonie?${FLESH}|de désespoir?${NORMAL}|sous le coup|sous l'effet de la blessure`)}
`);
const MELEE_DAMAGE=framePack653('Combat_MeleeDamageIncludes',`
result(p=1)->[damaged_present] [targetlist_poss]
result(p=0.2)->[damaged_present] [targetlist_poss] et [flavortext_consequence]
result(p=0.1)->[damaged_present] [strikeAdv] [targetlist_poss]
${each('strikeAdv','douloureusement|horriblement|sauvagement|férocement')}
flavortext_consequence(${FLESH})->laissant une plaie répugnante
flavortext_consequence->laissant une blessure affreuse
flavortext_consequence(${FLESH})->[RECIPIENT_le] faisant [wince] [painevent]
flavortext_consequence(p=0.2)->lui faisant perdre l'équilibre
`);
const SKILL=framePack653('Combat_SkillIncludes',`
skillDescMelee->[wielding] [WEAPON_poss] [skillAdv]
skillDescMelee->[using] [implement] [skillAdv]
${each('wielding','4*maniant|3*employant|2*tenant|brandissant|manipulant')}
${each('using','4*employant|balançant|poussant en avant|utilisant|remuant')}
${each('skillAdv','n\'importe comment?INITIATOR_skill<=3|avec ineptie?INITIATOR_skill<=3|à l\'aveuglette?INITIATOR_skill<=3|au hasard?INITIATOR_skill<=3|à grands moulinets?INITIATOR_skill<=3|gauchement?INITIATOR_skill<=4|maladroitement?INITIATOR_skill<=4|craintivement?INITIATOR_skill<=5|d\'un geste mal assuré?INITIATOR_skill<=5|sottement?INITIATOR_skill<=5|avec hésitation?INITIATOR_skill<=6|à contrecœur?INITIATOR_skill<=6|lentement?INITIATOR_skill<=6|prudemment?INITIATOR_skill<=6|sans expérience?INITIATOR_skill<=6|en amateur?INITIATOR_skill<=6|timidement?INITIATOR_skill<=6|avec enthousiasme?INITIATOR_skill<=8')}
skillAdv(INITIATOR_skill>=6,INITIATOR_skill<=10)->correctement
skillAdv(INITIATOR_skill>=6,INITIATOR_skill<=10)->avec compétence
${each('skillAdv','avec professionnalisme?INITIATOR_skill>=8|habilement?INITIATOR_skill>=8|avec justesse?INITIATOR_skill>=8|intelligemment?INITIATOR_skill>=8|avec dextérité?INITIATOR_skill>=8|adroitement?INITIATOR_skill>=8|avec aisance?INITIATOR_skill>=10|avec brio?INITIATOR_skill>=10|avec maîtrise?INITIATOR_skill>=12|avec précision?INITIATOR_skill>=12|magistralement?INITIATOR_skill>=14|avec art?INITIATOR_skill>=16|avec grâce?INITIATOR_skill>=16|mécaniquement?INITIATOR_flesh==Mechanoid|comme un automate?INITIATOR_flesh==Mechanoid|sans détour?INITIATOR_flesh==Mechanoid')}
skillAdvMaybe->
skillAdvMaybe->[skillAdv]
`);
const FAIL=framePack653('Combat_FailIncludes',`
action->[INITIATOR_definite] [tried] de [damaged_inf] [RECIPIENT_definite]
action->[INITIATOR_definite] [tried] de [damaged_inf] [RECIPIENT_definite] avec [implement]
action->[INITIATOR_definite] a voulu se servir de [implement] pour [damaged_inf] [RECIPIENT_definite]
action->[INITIATOR_definite] a lancé [WEAPON_poss] vers [RECIPIENT_definite]
action(p=0.3)->[INITIATOR_definite] [verb_genericattack] [towardsat] [RECIPIENT_definite] avec [implement]
action(p=0.3)->[INITIATOR_definite] [verb_genericattack] [towardsat] [RECIPIENT_definite]
action(p=0.3)->[INITIATOR_definite] [verb_genericattack] avec [implement]
${each('towardsat','vers|en direction de')}
${each('verb_genericattack',`a frappé|a fait de grands gestes|s'est ${agree('INITIATOR','démené')}`)}
${each('tried','a tenté|a essayé')}
`);

const HIT=framePack653('Combat_Hit',`
r_logentry(p=1.0)->[INITIATOR_definite] [damaged_past] [RECIPIENT_definite] [recipient_part0_at].
r_logentry(p=0.4)->[INITIATOR_definite] [damaged_past] [strikeAdv] [RECIPIENT_definite] [recipient_part0_at].
r_logentry(p=0.4)->[INITIATOR_definite] [damaged_past] [RECIPIENT_definite] [recipient_part0_at], [flavortext_consequence].
r_logentry(p=0.4)->[INITIATOR_definite], [skillDescMelee], [damaged_past] [RECIPIENT_definite] [recipient_part0_at].
r_logentry(p=0.2)->[INITIATOR_definite], [skillDescMelee], [damaged_past] [strikeAdv] [RECIPIENT_definite] [recipient_part0_at].
r_logentry(p=0.4)->[INITIATOR_definite] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry(p=0.4)->[INITIATOR_definite] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite] [destroyed_suffix].
r_logentry(p=0.4)->[INITIATOR_definite] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite] avec [implement].
r_logentry(p=1,recipient_part_count==0)->[INITIATOR_definite] [damaged_past] [RECIPIENT_definite] avec [implement].
r_logentry(p=0.4,recipient_part_count==0)->[INITIATOR_definite] [damaged_past] [skillAdv] [RECIPIENT_definite] avec [implement].
result(p=1,recipient_part_damaged_count==0)->[destroyed_present] [destroyed_targets_poss]
result(p=1,recipient_part_destroyed_count==0)->[damaged_present] [damaged_targets_poss]
result(p=1)->[destroyed_present] [destroyed_targets_poss] et [damaged_present] [damaged_targets_poss]
action(p=1.0)->[INITIATOR_definite] [damaged_past] [RECIPIENT_definite] avec [implement]
action(p=0.3)->[INITIATOR_definite] [damaged_past] [RECIPIENT_definite]
action(p=0.3)->[INITIATOR_definite], [skillDescMelee], [damaged_past] [RECIPIENT_definite]
action(p=0.3)->[INITIATOR_definite] a infligé [blow_indef] à [RECIPIENT_definite] avec [implement]
action(p=0.3)->[INITIATOR_definite], [skillDescMelee], a infligé [blow_indef] à [RECIPIENT_definite]
action(p=0.3)->[INITIATOR_definite] s'est ${agree('INITIATOR','servi')} de [implement] pour [damaged_inf] [RECIPIENT_definite]
action(p=0.3)->[INITIATOR_definite] s'est ${agree('INITIATOR','servi')} [skillAdv] de [implement] pour [damaged_inf] [RECIPIENT_definite]
`,['Combat_MeleeIncludes','Combat_MeleeDamageIncludes','Combat_WoundIncludes','Combat_SkillIncludes']);
const DEFLECT=framePack653('Combat_Deflect',`
r_logentry(p=0.5)->[INITIATOR_definite] [damaged_past] [RECIPIENT_definite] [recipient_part0_at][deflected_result].
r_logentry(p=0.3)->[INITIATOR_definite] [damaged_past] [skillAdvMaybe] [RECIPIENT_definite] avec [implement][deflected_result].
r_logentry(p=0.3)->[INITIATOR_definite] [damaged_past] [skillAdvMaybe] [RECIPIENT_definite][deflected_result].
r_logentry(p=0.1)->[INITIATOR_definite], [skillDescMelee], [damaged_past] [RECIPIENT_definite] [recipient_part0_at][deflected_result].
r_logentry(p=0.1)->[INITIATOR_definite] a asséné [blow_indef] à [RECIPIENT_definite] avec [implement][deflected_result].
r_logentry(p=0.1)->[INITIATOR_definite] s'est ${agree('INITIATOR','servi')} [skillAdvMaybe] de [implement] pour [damaged_inf] [RECIPIENT_definite][deflected_result].
deflected_result->, mais [TOOL_def] [deflected] [harmlessly_opt]
deflected_result->, le coup [deflecting] sur [RECIPIENT_armor] [harmlessly_opt]
harmlessly_opt(p=4)->
harmlessly_opt->[harmlessly]
${each('harmlessly','sans faire de mal|en pure perte')}
deflected(TOOL_plural!=True)->a [deflect_pp]
deflected(TOOL_plural==True)->ont [deflect_pp]
${each('deflect_pp','dévié|raclé la surface|glissé|dérapé|rebondi|ricoché')}
${each('deflecting','déviant|raclant|glissant|dérapant|rebondissant|ricochant')}
`,['Combat_MeleeIncludes','Combat_SkillIncludes']);
const MISS=framePack653('Combat_Miss',`
r_logentry(p=0.3)->[RECIPIENT_definite] a évité [WEAPON_def] de [INITIATOR_definite].
r_logentry(p=0.3)->[INITIATOR_definite] a manqué [RECIPIENT_definite] en portant [blow_indef] avec [implement].
r_logentry(p=0.3)->[INITIATOR_definite] [failtype] en voulant [damaged_inf] [RECIPIENT_definite] avec [implement].
r_logentry(p=0.3)->[INITIATOR_definite] [failtype] en voulant [damaged_inf] [RECIPIENT_definite].
r_logentry(p=0.3)->[INITIATOR_definite] a essayé [skillAdvMaybe] de [damaged_inf] [RECIPIENT_definite], mais [failtype].
${each('failtype','5*a manqué son coup|a trébuché|s\'est emmêlé les pieds|a battu l\'air|a perdu l\'équilibre')}
${each('result','4*mais a manqué son coup|mais n\'a frappé que le vide|mais le coup est parti trop large|mais a trébuché au dernier instant|mais a hésité au dernier instant?INITIATOR_flesh!=Mechanoid')}
`,['Combat_MeleeIncludes','Combat_FailIncludes','Combat_SkillIncludes']);
const DODGE=framePack653('Combat_Dodge',`
r_logentry(p=0.5)->[RECIPIENT_definite] a esquivé [blow_def] que [INITIATOR_definite] portait avec [implement].
r_logentry(p=0.5)->[RECIPIENT_definite] a esquivé [blow_def] de [INITIATOR_definite].
result->mais [RECIPIENT_definite] a bondi de côté
result->mais une feinte de [RECIPIENT_definite] l'a ${agree('INITIATOR','trompé')}
result->mais l'attaque a été habilement évitée
`,['Combat_MeleeIncludes','Combat_FailIncludes','Combat_SkillIncludes']);

const PIECES=`en morceaux|en miettes|en bouillie?${FLESH}|en éclats`;
const KNOCKED=`flavortext_consequence(${FLESH})->laissant un énorme bleu
flavortext_consequence->laissant une déformation bien visible
flavortext_consequence->lui faisant perdre l'équilibre
flavortext_consequence->[RECIPIENT_le] projetant sur le côté`;
const OPENED=`flavortext_consequence(${FLESH})->mettant la chair à nu
flavortext_consequence(${METAL})->mettant les rouages à nu
flavortext_consequence(${FLESH})->laissant [woundname]
woundname->une plaie sanglante
woundname(p=0.3)->une ouverture béante`;
const SMASH_DAMAGE=framePack653('Maneuver_Smash_Damage',`
${verbs('damaged',`frapper|cogner|heurter|percuter|marteler|malmener`)}
damaged_present(${HARM})->couvrant de bleus
${verbs('destroyed','fracasser|broyer|briser')}
`);
const SCRATCH_DAMAGE=framePack653('Maneuver_Scratch_Damage',`
${verbs('damaged',`4*griffer|lacérer?${HARM}|déchirer?${HARM}|écorcher`)}
${verbs('destroyed','mutiler|lacérer|déchirer|déchiqueter|arracher')}
`);
const MANEUVERS:readonly GrammarPackDef[]=[
  framePack653('Maneuver_Slash',`
${verbs('damaged',`4*taillader|couper|entailler|hacher|balafrer|lacérer?${HARM}`)}
${verbs('destroyed','trancher|sectionner|fendre/fendu/fendant|scinder|cisailler')}
${blows(`4*coup de taille|coup tranchant|revers|coup de lame|moulinet|_taillade?${HARM}`)}
${OPENED}
${each('destroyed_suffix','en morceaux bien nets|d\'un coup net|jusqu\'à l\'os?RECIPIENT_flesh!=Mechanoid|en deux?recipient_part_destroyed_count==1')}
`),
  framePack653('Maneuver_Stab',`
${verbs('damaged',`4*piquer|estoquer|percer?${HARM}|transpercer?${HARM}|embrocher?${HARM}`)}
${verbs('destroyed','empaler|perforer|embrocher')}
${blows('4*coup d\'estoc|coup de pointe|_estocade|_botte|coup droit')}
flavortext_consequence(${FLESH})->laissant [woundname] sanglant
flavortext_consequence(${FLESH})->laissant [woundname] aux bords déchirés
flavortext_consequence(${FLESH})->laissant [woundname] qui saigne
${each('woundname','un trou|un orifice|un sillon')}
${each('destroyed_suffix','de part en part|en y laissant un trou net|dans un flot de sang?RECIPIENT_flesh!=Mechanoid|dans un flot de liquide méconnaissable?RECIPIENT_flesh==Mechanoid')}
`),
  framePack653('Maneuver_Smash',`
${blows('coup|coup violent|coup sourd|coup pesant|coup de plein fouet|coup massif')}
${KNOCKED}
${each('destroyed_suffix',PIECES)}
`,['Maneuver_Smash_Damage']),
  framePack653('Maneuver_Scratch',`
${blows(`4*coup de griffe|_griffure?${HARM}|_déchirure?${HARM}|coup tranchant`)}
${OPENED}
${each('destroyed_suffix',`en lambeaux sanglants?${FLESH}|en lambeaux|en charpie?${FLESH}|en morceaux|en fragments|en bouillie sanglante?${FLESH}`)}
`,['Maneuver_Scratch_Damage']),
  framePack653('Maneuver_Poke',`
${verbs('damaged','2*piquer|2*tamponner|pousser|bousculer|heurter')}
${verbs('destroyed','fracasser|broyer|pulvériser|anéantir/anéanti/anéantissant|briser')}
${blows('2*coup de pointe|2*_bourrade|coup sec|_poussée|coup d\'estoc')}
${KNOCKED}
${each('destroyed_suffix',PIECES)}
`),
  framePack653('Maneuver_Bite',`
${verbs('damaged',`mordre/mordu/mordant|croquer|mordiller|ronger|déchirer?${HARM}`)}
${verbs('destroyed','arracher|déchiqueter|dévorer')}
${blows('_morsure|coup de dents|0.5*coup de mâchoire')}
flavortext_consequence(${FLESH})->mettant la chair à nu
flavortext_consequence(${METAL})->mettant les rouages à nu
flavortext_consequence(${FLESH})->laissant d'horribles déchirures dans la peau
flavortext_consequence(${METAL})->laissant d'horribles déchirures dans le métal
${each('destroyed_suffix',`en morceaux|en miettes|par bouchées|en lambeaux?${FLESH}|en charpie?${FLESH}|en lambeaux sanglants?${FLESH}|en une bouillie méconnaissable?${FLESH}`)}
`),
];

const RANGED_BASE=framePack653('Combat_RangedBase',`
projectile_def->[PROJECTILE_def]
projectile_indef->[PROJECTILE_indef]
`);
const RANGED_FIRE=framePack653('Combat_RangedFire',`
r_logentry->[INITIATOR_definite] [shotat] [RECIPIENT_definite] avec [WEAPON_poss].
r_logentry->[INITIATOR_definite] [shot] [WEAPON_poss] sur [RECIPIENT_definite].
r_logentry->[INITIATOR_definite] [shotat] [RECIPIENT_definite].
r_logentry->[INITIATOR_definite] [shot_a] sur [RECIPIENT_definite].
r_logentry(RECIPIENT_missing==True)->[INITIATOR_definite] [shot_a].
r_logentry(RECIPIENT_missing==True)->[INITIATOR_definite] [shot] [WEAPON_poss].
shot_a(p=2)->[verb_shot] [projectiles]
shot_a->[verb_shot] [skillAdv] [projectiles]
shot(p=2)->[verb_discharged]
shot->[verb_discharged] [skillAdv]
shotat->a tiré [aburst] sur
shotat->a tiré [skillAdv] [aburst] sur
shotat(p=0.5)->a tenté de tirer [aburst] sur
shotat(p=0.3)->a tenté sa chance sur
shotat(p=0.2)->a tenté [skillAdv] sa chance sur
shotat->a fait feu sur
shotat->a fait feu [skillAdv] sur
shotat(p=0.5)->a visé et tiré [aburst] sur
shotat(p=0.5)->a visé [skillAdv] et tiré [aburst] sur
shotat(p=0.3)->a ouvert le feu sur
aburst->
aburst(BURST==True,p=3)->une rafale
projectiles->[projectile_indef]
projectiles(BURST==True,p=3)->une rafale
${each('verb_shot','a tiré|a envoyé|0.2*a lâché')}
${each('verb_discharged','a déchargé|a braqué et déchargé|0.2*a fait parler')}
`,['Combat_RangedBase','Combat_SkillIncludes']);
const RANGED_THROWN=framePack653('Combat_RangedFire_Thrown',`
r_logentry->[INITIATOR_definite] [threw] [PROJECTILE_poss] sur [RECIPIENT_definite].
r_logentry->[INITIATOR_definite] [threw] [projectile_indef] sur [RECIPIENT_definite].
r_logentry(RECIPIENT_missing==True)->[INITIATOR_definite] [threw] [PROJECTILE_poss].
r_logentry(RECIPIENT_missing==True)->[INITIATOR_definite] [threw] [projectile_indef].
threw(p=2)->[verb_threw]
threw->[verb_threw] [adverb_threw]
${each('verb_threw','a lancé|a jeté|a projeté')}
${each('adverb_threw','soigneusement|vivement|avec précision|délibérément|avec précaution?INITIATOR_flesh!=Mechanoid|d\'un geste sûr|avec méfiance?INITIATOR_flesh!=Mechanoid')}
`,['Combat_RangedBase']);
const RANGED_DAMAGE=framePack653('Combat_RangedDamage',`
r_logentry->[projectile_def] de [INITIATOR_definite] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry->[projectile_def] de [INITIATOR_definite] a réduit [destroyed_suffix] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry(p=2)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry(p=2)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite], [destroyed_present] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry->[RECIPIENT_definite] a perdu [destroyed_targets_poss], ${agree('RECIPIENT','touché')} par [projectile_def] de [INITIATOR_definite].
r_logentry->[RECIPIENT_definite] a vu [projectile_def] de [INITIATOR_definite] réduire [destroyed_suffix] [destroyed_targets_poss].
r_logentry(recipient_part_destroyed_count==0)->[projectile_def] de [INITIATOR_definite] [damaged_past] [damaged_targets_def] de [RECIPIENT_definite].
r_logentry(recipient_part_destroyed_count==0,p=2)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et [damaged_past] [damaged_targets_def] de [RECIPIENT_definite].
r_logentry(recipient_part_destroyed_count==0,p=2)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite], [damaged_present] [damaged_targets_def] de [RECIPIENT_definite].
r_logentry(recipient_part_destroyed_count==0)->[RECIPIENT_definite] a été [damaged_pp] [recipient_part_damaged0_at] par [projectile_def] de [INITIATOR_definite].
r_logentry(p=3)->[projectile_def] de [INITIATOR_definite] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite] et [damaged_past] [damaged_targets_poss].
r_logentry(p=6)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite], [destroyed_present] [destroyed_targets_def] de [RECIPIENT_definite] et [damaged_present] [damaged_targets_poss].
r_logentry(p=0.2)->[INITIATOR_definite] a touché [RECIPIENT_definite] avec [projectile_indef].
r_logentry(p=0.2)->[projectile_def] de [INITIATOR_definite] a touché [RECIPIENT_definite].
r_logentry(p=0.4)->[INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et a touché [RECIPIENT_definite] avec [projectile_indef].
r_logentry(p=0.4)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et a touché [RECIPIENT_definite].
r_logentry(p=0.2)->[INITIATOR_definite] a touché [RECIPIENT_definite] avec [PROJECTILE_indef] ${agree('PROJECTILE','destiné')} à [ORIGINALTARGET_definite].
projectile_def(p=0.05)->le tir
${verbs('destroyed','fracasser|broyer|pulvériser|anéantir/anéanti/anéantissant|transpercer|perforer|crever')}
${each('destroyed_suffix',`en morceaux|en miettes|en une fine bruine|en fragments|0.5*en passoire|0.2*en viande hachée?${FLESH}`)}
${verbs('damaged','blesser|meurtrir/meurtri/meurtrissant|percer|abîmer|toucher')}
${each('missed','a manqué|a frôlé')}
`,['Combat_RangedBase','Combat_WoundIncludes']);
const RANGED_DEFLECT=framePack653('Combat_RangedDeflect',`
r_logentry->[projectile_def] de [INITIATOR_definite] [damaged_past] [RECIPIENT_definite] [damaged_at_opt][deflected_result].
r_logentry(p=2)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et [damaged_past] [RECIPIENT_definite] [damaged_at_opt][deflected_result].
r_logentry->[RECIPIENT_definite] a été [damaged_pp] [damaged_at_opt] par [projectile_def] de [INITIATOR_definite][deflected_result].
r_logentry(p=0.2)->[INITIATOR_definite] a touché [RECIPIENT_definite] [damaged_at_opt] avec [projectile_indef][deflected_result].
r_logentry(p=0.2)->[projectile_def] de [INITIATOR_definite] a touché [RECIPIENT_definite] [damaged_at_opt][deflected_result].
r_logentry(p=0.4)->[INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et a touché [RECIPIENT_definite] [damaged_at_opt] avec [projectile_indef][deflected_result].
r_logentry(p=0.4)->[projectile_def] de [INITIATOR_definite] [missed] [ORIGINALTARGET_definite] et a touché [RECIPIENT_definite] [damaged_at_opt][deflected_result].
r_logentry(p=0.2)->[INITIATOR_definite] a touché [RECIPIENT_definite] [damaged_at_opt] avec [PROJECTILE_indef] ${agree('PROJECTILE','destiné')} à [ORIGINALTARGET_definite][deflected_result].
projectile_def(p=0.05)->le tir
damaged_at_opt->
damaged_at_opt(recipient_part_damaged0_outside==True)->[recipient_part_damaged0_at]
deflected_result-> [adverb_deflected]
deflected_result->, [deflected_consequence]
adverb_deflected_opt(p=4)->
adverb_deflected_opt->[adverb_deflected]
${each('adverb_deflected','sans faire de mal|en pure perte')}
deflected_consequence->mais le coup a ricoché [adverb_deflected_opt]
deflected_consequence->le projectile ricochant sur [RECIPIENT_armor] [adverb_deflected_opt]
${verbs('damaged','atteindre/atteint/atteignant|toucher|heurter')}
${each('missed','a manqué|a frôlé')}
`,['Combat_RangedBase']);
const projectile=(pp:string)=>agree('PROJECTILE',pp);
const RANGED_MISS=framePack653('Combat_RangedMiss',`
r_logentry->[projectile_def] de [INITIATOR_definite] [missed].
r_logentry->[INITIATOR_definite] a manqué [ORIGINALTARGET_definite].
r_logentry->[ORIGINALTARGET_definite] [avoidance], [projectile_def] de [INITIATOR_definite] [missing].
missed(p=4)->a manqué sa cible
missed(p=2)->a manqué sa cible de peu
missed(p=2)->a manqué sa cible de beaucoup
missed->est ${projectile('parti')} trop large
missed->s'est ${projectile('perdu')} dans les airs
missed->est ${projectile('monté')} très haut dans les airs
missed->s'est ${projectile('fiché')} dans le sol
missed->a ricoché sur le sol et s'est ${projectile('perdu')} au loin
missed->a fait voler une motte de terre
missed(p=0.2)->est ${projectile('passé')} à quelques millimètres de [ORIGINALTARGET_definite]
missed->est ${projectile('passé')} à quelques centimètres de [ORIGINALTARGET_definite]
missed->est ${projectile('passé')} à moins d'un mètre de [ORIGINALTARGET_definite]
missed->a dévié de sa trajectoire
missing->manquant sa cible
missing->manquant sa cible de peu
missing->manquant sa cible de beaucoup
missing->partant trop large
missing->se perdant dans les airs
missing->montant très haut dans les airs
missing->se fichant dans le sol
missing->ricochant sur le sol avant de se perdre au loin
missing->faisant voler une motte de terre
missing(p=0.2)->passant à quelques millimètres
missing->passant à quelques centimètres
missing->passant à moins d'un mètre
missing->déviant de sa trajectoire
avoidance(ORIGINALTARGET_mobile==True,p=2)->[moved] [moment]
avoidance(ORIGINALTARGET_mobile==True,p=0.3)->[ducked] derrière [COVER_definite]
${each('moved',`s'est ${agree('ORIGINALTARGET','écarté')}|a fait un écart|a sursauté|s'est ${agree('ORIGINALTARGET','baissé')}`)}
${each('moment','au dernier moment|à la dernière seconde|au dernier instant')}
${each('ducked',['baissé','accroupi','penché','caché'].map(x=>`s'est ${agree('ORIGINALTARGET',x)}`).join('|'))}
`,['Combat_RangedBase']);
const EXPLOSION=framePack653('Combat_ExplosionImpact',`
prefix->[blast_def] de [projectile_def] de [INITIATOR_definite]
prefix->[blast_def] de [WEAPON_def] de [INITIATOR_definite]
prefix->[blast_def] causée par [INITIATOR_definite]
prefix->[blast_def] que [INITIATOR_definite] a provoquée
prefix->[projectile_def] de [INITIATOR_definite]
prefix->[projectile_def] de [INITIATOR_definite], en explosant,
prefix->[WEAPON_def] de [INITIATOR_definite]
prefix(INITIATOR_missing==True)->[blast_def]
prefix(INITIATOR_missing==True)->[blast_def] de [projectile_def]
r_logentry->[prefix] [damaged_past] [RECIPIENT_definite].
r_logentry->[prefix] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry->[prefix] [destroyed_past] [strikeAdv] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry->[prefix], avec une violence inouïe, [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite].
r_logentry->[prefix] [destroyed_past] [destroyed_targets_def] de [RECIPIENT_definite] et [damaged_past] [damaged_targets_poss].
r_logentry(recipient_part_destroyed_count==0)->[prefix] [damaged_past] [damaged_targets_def] de [RECIPIENT_definite].
r_logentry(recipient_part_destroyed_count==0)->[prefix] [damaged_past] [strikeAdv] [damaged_targets_def] de [RECIPIENT_definite].
r_logentry(recipient_part_destroyed_count==0)->[prefix], avec une violence inouïe, [damaged_past] [damaged_targets_def] de [RECIPIENT_definite].
r_logentry->[RECIPIENT_definite] a été [damaged_pp] par [INITIATOR_definite].
r_logentry->[RECIPIENT_definite] a été [damaged_pp] [strikeAdv] par [INITIATOR_definite].
r_logentry->[RECIPIENT_definite] a été [damaged_pp].
r_logentry(p=0.001)->[RECIPIENT_definite] s'est ${agree('RECIPIENT','retrouvé')} au milieu d'une explosion.
r_logentry(p=0.001)->[RECIPIENT_definite] a été ${agree('RECIPIENT','touché')} par une explosion.
${each('blast_def','l\'explosion|la déflagration|l\'onde de choc|la détonation|la décharge|la secousse')}
`,['Combat_RangedBase','Combat_MeleeIncludes','Combat_MeleeDamageIncludes','Combat_WoundIncludes']);

const DAMAGES:readonly GrammarPackDef[]=[
  framePack653('Damage_Bomb',`
${verbs('damaged','2*souffler|2*cribler d\'éclats|blesser|abîmer|meurtrir/meurtri/meurtrissant|mettre à mal/mis à mal/mettant à mal')}
${verbs('destroyed','fracasser|broyer|pulvériser|anéantir/anéanti/anéantissant|faire voler en éclats/fait voler en éclats/faisant voler en éclats')}
`),
  framePack653('Damage_Flame',`
${verbs('damaged','2*souffler|2*roussir/roussi/roussissant|2*brûler|2*couvrir de cloques/couvert de cloques/couvrant de cloques|2*enflammer|2*griller|blesser|abîmer|mettre à mal/mis à mal/mettant à mal|meurtrir/meurtri/meurtrissant')}
${verbs('destroyed','réduire en cendres/réduit en cendres/réduisant en cendres|incinérer|carboniser|pulvériser|anéantir/anéanti/anéantissant|faire voler en éclats/fait voler en éclats/faisant voler en éclats')}
`),
  framePack653('Damage_Extinguish',`
${verbs('damaged','asperger|inonder|tremper|doucher')}
`),
  framePack653('Damage_Stun',`
${verbs('damaged','étourdir/étourdi/étourdissant|désorienter|arrêter net|sonner')}
`),
  framePack653('Damage_EMP',`
${verbs('damaged','électriser|foudroyer|court-circuiter')}
`),
  framePack653('Damage_Smoke',`
${verbs('damaged','enfumer|envelopper de fumée|aveugler')}
`),
];

const DAMAGE_EVENT=framePack653('DamageEvent_Include',`
r_logentry->[damage_source] [RECIPIENT_definite], [destroyed_present] [destroyed_targets_poss].
r_logentry->[damage_source] [RECIPIENT_definite], [destroyed_present] [destroyed_targets_poss] et [damaged_present] [damaged_targets_poss].
r_logentry(recipient_part_destroyed_count==0)->[damage_source] [RECIPIENT_definite], [damaged_present] [damaged_targets_poss].
r_logentry(p=0.1)->[damage_source] [RECIPIENT_definite].
`,['Combat_WoundIncludes']);
const DAMAGE_EVENTS:readonly GrammarPackDef[]=[DAMAGE_EVENT,
  framePack653('DamageEvent_Ceiling',`
damage_source->[roof] [collapsed] sur
${each('roof','le toit|le plafond|un pan du toit')}
${each('collapsed','s\'est effondré|est tombé|s\'est écroulé')}
${each('damaged_present','écrasant|heurtant|meurtrissant|lacérant')}
${each('destroyed_present','fracassant|broyant|pulvérisant|anéantissant|brisant')}
`,['DamageEvent_Include']),
  framePack653('DamageEvent_Fire',`
damage_source->[fire] a brûlé
${each('fire','3*le feu|3*un feu|3*l\'incendie|la chaleur|un brasier|une fournaise')}
${each('damaged_present','roussissant|grillant|saisissant|flambant')}
${each('destroyed_present','carbonisant|rôtissant|cuisant|réduisant en cendres')}
`,['DamageEvent_Include']),
  framePack653('DamageEvent_TrapSpike',`
damage_source->[spiketrap] a transpercé
damage_source->[spiketrap] a frappé
damage_source->[spiketrap] a jailli sur
${each('spiketrap','3*un piège à pointes|3*le piège à pointes|un pieu|un piège acéré|un piège hérissé de pointes')}
${each('damaged_present','perforant|harponnant|pénétrant|piquant')}
${each('destroyed_present','mettant en pièces|déchiquetant|éventrant|faisant voler en éclats')}
`,['DamageEvent_Include']),
  framePack653('DamageEvent_PowerBeam',`
damage_source->[sky] au-dessus de
damage_source->un rayon d'une [power] inouïe [damaged_past]
damage_source->une colonne de [light] [damaged_past]
${each('sky','le ciel s\'est ouvert|les nuages se sont ouverts|les cieux se sont ouverts')}
${each('power','puissance|énergie|chaleur')}
${each('light','lumière|chaleur|feu|0.2*incandescence')}
`,['DamageEvent_Include','Damage_Flame']),
  framePack653('DamageEvent_Tornado',`
damage_source->une tornade [spiraling] [enveloped]
destroyed_present(p=3)->arrachant
${each('spiraling','tourbillonnante|tournoyante|vrombissante|10*')}
${each('enveloped','8*a enveloppé|a englouti|a encerclé')}
`,['DamageEvent_Include','Maneuver_Scratch_Damage','Maneuver_Smash_Damage']),
];

const subject=(pp:string)=>agree('SUBJECT',pp);
const EVENTS:readonly GrammarPackDef[]=[
  framePack653('Event_Stun',`
r_logentry->[SUBJECT_definite] a été [stunned] par l'attaque.
r_logentry->[SUBJECT_definite] a été [stunned] par l'attaque de [INITIATOR_definite].
r_logentry->[SUBJECT_definite] [staggered].
r_logentry->[SUBJECT_definite] [staggered] sous l'attaque.
r_logentry->[SUBJECT_definite] [staggered] sous l'attaque de [INITIATOR_definite].
r_logentry->[SUBJECT_definite] [stumbled], l'air hagard.
r_logentry->[SUBJECT_definite] [stumbled] sans plus savoir où aller.
${each('stunned',`3*${subject('étourdi')}|${subject('sonné')}|${subject('désorienté')}|${subject('assommé')}`)}
${each('staggered','3*a chancelé|a fléchi|a vacillé|a titubé')}
${each('stumbled','3*a trébuché|a vacillé|a flageolé|a titubé')}
`),
  framePack653('Event_ItemUsed',`
r_logentry->[INITIATOR_definite] a utilisé [ITEM_indef] sur [SUBJECT_definite].
`),
];

const MACHINE='SUBJECT_flesh==Mechanoid',ALIVE='SUBJECT_flesh!=Mechanoid';
const DIED=framePack653('Transition_DiedInclude',`
r_logentry(p=1.5)->[CULPRIT_noun] [killed] [SUBJECT_definite].
r_logentry(p=1.5)->[CULPRIT_pretty] [killed] [SUBJECT_definite].
r_logentry->[SUBJECT_definite] [died] [duetoa] [CULPRIT_noun][flavorsuffix].
r_logentry->[SUBJECT_definite] [died] [duetoa] [CULPRIT_pretty][flavorsuffix].
r_logentry->[SUBJECT_definite] [died].
r_logentry->[SUBJECT_definite] [died][flavorsuffix].
`,['Transition_Include']);
const TRANSITIONS:readonly GrammarPackDef[]=[
  framePack653('Transition_Include',each('duetoa','à cause de|0.5*en raison de|0.5*des suites de')),
  framePack653('Transition_Downed',`
r_logentry->[CULPRIT_noun] a fait [collapse] [SUBJECT_definite] [helpless_opt].
r_logentry->[CULPRIT_pretty] a fait [collapse] [SUBJECT_definite] [helpless_opt].
r_logentry->[CULPRIT_noun] [floored] [SUBJECT_definite].
r_logentry->[CULPRIT_pretty] [floored] [SUBJECT_definite].
r_logentry->[SUBJECT_definite] [collapsed] [helpless_opt] [duetoa] [CULPRIT_noun].
r_logentry->[SUBJECT_definite] [collapsed] [helpless_opt] [duetoa] [CULPRIT_pretty].
r_logentry(p=0.1)->[SUBJECT_definite] [collapsed] [helpless_opt].
${each('collapse',`s'effondrer|tomber|s'écrouler?${ALIVE}|basculer?${MACHINE}|caler?${MACHINE}|disjoncter?${MACHINE}`)}
${each('floored',`a mis à terre|a mis hors de combat|a terrassé?${ALIVE}|a mis en panne?${MACHINE}|a bloqué?${MACHINE}|a privé d'énergie?${MACHINE}`)}
${each('collapsed',`s'est ${subject('effondré')}|est ${subject('tombé')} à terre|s'est ${subject('écroulé')}?${ALIVE}|a basculé?${MACHINE}|a calé?${MACHINE}|a perdu son énergie principale?${MACHINE}`)}
helpless_opt(p=2)->
helpless_opt->[helplessly]
${each('helplessly',`sans défense|sans connaissance?${ALIVE}|sans force?${ALIVE}|dans un souffle?${ALIVE}|sans contrôle?${MACHINE}`)}
`,['Transition_Include']),
  DIED,
  framePack653('Transition_Died',`
${each('killed',`2*a tué?${ALIVE}|a emporté?${ALIVE}|a causé la mort de?${ALIVE}|a détruit?${MACHINE}|a mis hors service?${MACHINE}|a éteint pour de bon?${MACHINE}`)}
${each('died',`2*est ${subject('mort')}?${ALIVE}|a péri?${ALIVE}|s'est ${subject('éteint')}?${ALIVE}|s'est ${subject('éteint')}?${MACHINE}|a cessé de fonctionner?${MACHINE}|a perdu toute énergie?${MACHINE}`)}
flavorsuffix->
`,['Transition_DiedInclude']),
  framePack653('Transition_DiedExplosive',`
${each('killed','3*a fait exploser|a fait détoner|a fait éclater')}
${each('died','3*a explosé [flavor]|a détoné [flavor]|a éclaté [flavor]')}
flavor(p=0.2)->dans [fireball] chimique
flavor->dans [fireball] [color]
flavor->dans une énorme déflagration
flavor(p=4)->dans [fireball]
flavor(p=4)->
flavorsuffix->, projetant [pieces] [everywhere]
flavorsuffix(${ALIVE},p=2)->, projetant [gore] [everywhere]
flavorsuffix(${ALIVE})->, ne laissant qu'un petit tas de viscères
flavorsuffix->, laissant un petit cratère
flavorsuffix(p=4)->
${each('fireball','3*une boule de feu|une gerbe de flammes|une onde de choc|une fournaise')}
${each('color','orange|rouge|jaune|écarlate|pourpre|bleue|blanche')}
${each('pieces','des morceaux|des fragments')}
${each('gore','des viscères|du sang|des lambeaux de chair|des éclats d\'os|des entrailles')}
${each('everywhere','partout|aux quatre vents')}
`,['Transition_DiedInclude']),
];
const BATTLES:readonly GrammarPackDef[]=[
  framePack653('Battle_Solo','r_battlename->rapport de [PARTICIPANT1_nameDef]'),
  framePack653('Battle_Duel','r_battlename->[PARTICIPANT1_nameDef] contre [PARTICIPANT2_nameDef]'),
  framePack653('Battle_Internal','r_battlename->conflit interne : [FACTION1_name]'),
  framePack653('Battle_War','r_battlename->[FACTION1_name] contre [FACTION2_name]'),
  framePack653('Battle_Brawl','r_battlename->mêlée générale'),
];
/** One pack of a manoeuvre and its outcome (Maneuver_Slash_MeleeHit...). */
const MELEE_OUTCOMES:readonly GrammarPackDef[]=['Slash','Stab','Smash','Scratch','Poke','Bite'].flatMap(m=>(['Hit','Deflect','Miss','Dodge'] as const).map(outcome=>
  ({defName:`Maneuver_${m}_Melee${outcome}`,include:[`Maneuver_${m}`,`Combat_${outcome}`],rulePack:null})));

export const COMBAT_PACKS_653:readonly GrammarPackDef[]=[WOUND,MELEE,MELEE_DAMAGE,SKILL,FAIL,HIT,DEFLECT,MISS,DODGE,SMASH_DAMAGE,SCRATCH_DAMAGE,...MANEUVERS,...MELEE_OUTCOMES,
  RANGED_BASE,RANGED_FIRE,RANGED_THROWN,RANGED_DAMAGE,RANGED_DEFLECT,RANGED_MISS,EXPLOSION,...DAMAGES,...DAMAGE_EVENTS,...EVENTS,...TRANSITIONS,...BATTLES];
