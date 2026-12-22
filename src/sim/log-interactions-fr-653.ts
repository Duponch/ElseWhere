/** Schema 653: the sentences of the play log (Core InteractionDef.logRulesInitiator
 * and the `Sentence_*` rule packs), written in French for Elsewhere. The
 * structure is Core's: the same choices with the same weights, at least as
 * many variants, resolved by the same grammar (`verse-grammar.ts`).
 * `X_nameDef`: the name or « le mufalo »; `X_tonic`: lui/elle; `X_le`: le/la. */
import {FIERCE_ADJECTIVES_653,CHARACTERISTICS_DEF_653,CHARACTERISTICS_OWN_653,CHARACTERISTICS_POSS_653,FAMILY_653,HEAVY_TOPICS_653,LIGHT_PATTERNS_653,LIGHT_TOPICS_653,POSITIVE_653,RARE_CHARACTERISTICS_DEF_653,RARE_CHARACTERISTICS_OWN_653,RARE_CHARACTERISTICS_POSS_653,RARE_HEAVY_TOPICS_653,
  ROMANTIC_ADJECTIVES_653,ROMANTIC_NATURAL_653,ROMANTIC_PLAIN_653,ROMANTIC_TERRAIN_653,ROMANTIC_TREE_653} from './log-words-fr-653.ts';
import {grammarFileRule,parseGrammarRuleString,type GrammarPackDef,type GrammarRule} from './verse-grammar.ts';

/** A pack from its raw rules, one per line, plus its word lists. */
export function framePack653(defName:string,raw:string,include:readonly string[]=[],lists:readonly (readonly [string,readonly string[]])[]=[]):GrammarPackDef {
  const rules:GrammarRule[]=[...lists.map(([keyword,lines])=>grammarFileRule(keyword,lines)),...raw.split('\n').map(line=>line.trim()).filter(Boolean).map(line=>{
    const rule=parseGrammarRuleString(line);
    if(rule.keyword===null)throw Error(`Règle illisible : ${line}`);
    return rule;
  })];
  return {defName,include:[...include],rulePack:{rules,untranslatedRules:rules,include:[]}};
}
/** Repeats one line for a list of outputs. */
const each=(keyword:string,outputs:string)=>outputs.split('|').map(o=>{const m=/^(?:([\d.]+)\*)?(.*)$/s.exec(o)!;return `${keyword}${m[1]?`(p=${m[1]})`:''}->${m[2]}`;}).join('\n');
const agree=(who:string,male:string,female:string)=>`{${who}_gender ? ${male} : ${female}}`;

const TOPICS=framePack653('TalkTopicsUtility',`
TalkTopicAny->[TalkTopicLight]
TalkTopicAny->[TalkTopicHeavy]
TalkTopicHeavy->[talktopicheavyfile]
TalkTopicHeavy(p=0.08)->le lien entre [talktopicheavyfile] et [talktopicheavyfile]
TalkTopicHeavy(p=0.08)->le rapport entre [talktopicheavyfile] et [talktopicheavyfile]
TalkTopicHeavy(p=0.08)->la relation entre [talktopicheavyfile] et [talktopicheavyfile]
TalkTopicLight(p=25)->[talktopiclightfile]
TalkTopicLight->[Vegetables_the]
TalkTopicLight->la façon de manger [Vegetables_some]
TalkTopicLight->la façon de cuisiner [Vegetables_the]
TalkTopicLight->[Game]
TalkTopicLight->les meilleurs souvenirs de parties, [Game] en tête
TalkTopicLight->les progrès à faire pour maîtriser [Game]
TalkTopicLight->la meilleure façon d'apprendre [Game]
TalkTopicLight->[Animals_the]
TalkTopicLight->la façon de dresser [Animals_some]
TalkTopicLight->la façon d'apprivoiser [Animals_some]
TalkTopicLight->la façon de se défendre contre [Animals_the]
TalkTopicLight->la folie qui prend parfois [Animals_the]
TalkTopicLight->[Weapons_the]
TalkTopicLight->la façon de manier [Weapons_the]
TalkTopicLight->l'entraînement avec [Weapons_some]
TalkTopicLight->[Terrain_the]
TalkTopicLight->[Natural_the]
TalkTopicLight->[Trees_the]
TalkTopicLight->[Jobs_the]
TalkTopicLight->[Jobs_the] sympathiques
TalkTopicLight->[Jobs_the] désagréables
TalkTopicLight->[Enemies_the]
TalkTopicLight->la façon de combattre [Enemies_some]
TalkTopicLight->[Apparel_the]
TalkTopicLight->la façon de porter [Apparel_some]
TalkTopicLight->la fabrication de [Apparel_some]
`,[],[['talktopicheavyfile',HEAVY_TOPICS_653],['talktopiclightfile',LIGHT_TOPICS_653]]);

const topicRare=RARE_HEAVY_TOPICS_653.map(t=>`talktopicheavyfile(p=0.15)->${t}`).join('\n');
const GLOBAL=framePack653('GlobalUtility',`
${topicRare}
${RARE_CHARACTERISTICS_DEF_653.map(t=>`PersonalCharacteristic(p=0.15)->${t}`).join('\n')}
${RARE_CHARACTERISTICS_POSS_653.map(t=>`PersonalCharacteristic_poss(p=0.15)->${t}`).join('\n')}
${RARE_CHARACTERISTICS_OWN_653.map(t=>`PersonalCharacteristic_own(p=0.15)->${t}`).join('\n')}
`,[],[...Object.entries(LIGHT_PATTERNS_653),['PersonalCharacteristic',CHARACTERISTICS_DEF_653],['PersonalCharacteristic_poss',CHARACTERISTICS_POSS_653],['PersonalCharacteristic_own',CHARACTERISTICS_OWN_653],['PersonFamily',FAMILY_653],['ConceptPositive',POSITIVE_653]]);

const CHITCHAT=framePack653('Chitchat',`
r_logentry->[INITIATOR_nameDef] et [RECIPIENT_nameDef] ont [talkedabout] [subject].
r_logentry->[INITIATOR_nameDef] a [talkedabout] [subject] avec [RECIPIENT_nameDef].
r_logentry(p=0.8)->[INITIATOR_nameDef] a [commentedabout] [subject] devant [RECIPIENT_nameDef].
subject->[TalkTopicLight]
${each('talkedabout','4*bavardé de|échangé quelques mots à propos de|parlé de|papoté à propos de|discuté de|plaisanté à propos de|échangé des bons mots sur')}
${each('commentedabout','lâché un mot à propos de|dit deux mots de|fait une remarque sur|commenté|raconté une blague sur')}
`,['TalkTopicsUtility']);

const DEEP_TALK=framePack653('DeepTalk',`
r_logentry->[INITIATOR_nameDef] et [RECIPIENT_nameDef] ont [talkedabout] [subject].
r_logentry->[INITIATOR_nameDef] a [talkedabout] [subject] avec [RECIPIENT_nameDef].
subject->[TalkTopicHeavy]
${each('talkedabout','partagé des pensées sur|échangé des réflexions sur|échangé des idées sur|confronté des points de vue sur|partagé des convictions sur|abordé en profondeur la question de|parlé à cœur ouvert de|parlé à voix basse de|parlé longuement de|trouvé un terrain d\'entente à propos de')}
`,['TalkTopicsUtility']);

const TARGET=`
target(p=4)->[RECIPIENT_nameDef]
target->[PersonFamily] de [RECIPIENT_nameDef]
`;
const SLIGHT=framePack653('Slight',`
r_logentry->[INITIATOR_nameDef] [madefunof] [characteristic] de [target].
characteristic->[PersonalCharacteristic]
${TARGET}
${each('madefunof',`s'est ${agree('INITIATOR','moqué','moquée')} de|a manqué de respect envers|a dédaigné à mots couverts|a raillé discrètement|a mal parlé de|a critiqué|a ri de|a ricané en évoquant|a glissé un sous-entendu déplaisant sur|a rabaissé|a fait une remarque méprisante sur|a fait un faux compliment sur`)}
`);
const INSULT=framePack653('Insult',`
r_logentry(p=3)->[INITIATOR_nameDef] [insulted] [characteristic] de [target].
r_logentry->[INITIATOR_nameDef] a comparé [target] à [insultcomparison].
r_logentry->[INITIATOR_nameDef] a dit de [target] : « Quelle honte, on dirait [insultcomparison] ! »
characteristic->[PersonalCharacteristic]
${TARGET}
${each('insulted','3*a insulté|a insulté ouvertement|a insulté à voix haute|a insulté sans aucune retenue|a insulté sans détour|a insulté méchamment|a conspué|a calomnié|a couvert d\'injures|a tourné en ridicule')}
insultcomparison(p=2)->[Animal_a]
insultcomparison->[Enemy_a]
`);
const KIND_WORDS=framePack653('KindWords',`
r_logentry->[INITIATOR_nameDef] [complimented] [characteristic] de [RECIPIENT_nameDef].
characteristic->[PersonalCharacteristic]
${each('complimented','3*a complimenté|a vanté|a félicité ouvertement|a loué|a applaudi|a célébré|a salué|a parlé avec gentillesse de|a dit du bien de|a eu un mot aimable sur|a dit apprécier|a exprimé son admiration pour|a dit de belles choses sur')}
`);

const ROMANCE=framePack653('RomanceAttempt',`
r_logentry->[INITIATOR_nameDef] [wooed] [RECIPIENT_nameDef] [wootactic].
${each('wooed','a tenté de séduire|a flirté avec|a voulu attirer l\'attention de|a tenté une approche romantique auprès de|a essayé de conquérir|a fait la cour à|a poursuivi de ses assiduités|a déployé son charme auprès de|a courtisé')}
wootactic(p=4)->en [complimenting] [PersonalCharacteristic_poss]
wootactic->en racontant une histoire sur [TalkTopicAny]
wootactic->en évoquant une vieille légende sur [TalkTopicAny]
wootactic->en plaisantant sur [TalkTopicAny]
wootactic->en faisant une remarque sur [TalkTopicAny]
wootactic(p=2)->en [boasting] [PersonalCharacteristic_own]
wootactic->en [RECIPIENT_le] comparant à [romantic]
wootactic->en [RECIPIENT_le] décrivant comme [romantic]
${each('boasting','vantant|mentionnant|mettant en valeur|exagérant les mérites de|parlant longuement de|attirant l\'attention sur')}
${each('complimenting','3*complimentant|complimentant à demi-mot|louant|admirant|disant du bien de|2*taquinant gentiment|chinant gentiment|complimentant à moitié, pour rire,|interrogeant avec malice|raillant avec bonne humeur')}
romantic(p=8)->[romantic_plain]
romantic->[romantic_tree]
romantic(p=2)->[romantic_terrain]
romantic(p=2)->[romantic_natural]
${ROMANTIC_ADJECTIVES_653.flatMap(a=>[`romantic_adj_m->${a.m}`,`romantic_adj_f->${a.f}`]).join('\n')}
romantic_adj_m(p=3)->[AdjectiveBadass_m]
romantic_adj_f(p=3)->[AdjectiveBadass_f]
`,['TalkTopicsUtility'],[['romantic_plain',ROMANTIC_PLAIN_653],['romantic_tree',ROMANTIC_TREE_653],['romantic_terrain',ROMANTIC_TERRAIN_653],['romantic_natural',ROMANTIC_NATURAL_653],
  ['AdjectiveBadass_m',FIERCE_ADJECTIVES_653.map(a=>a.m)],['AdjectiveBadass_f',FIERCE_ADJECTIVES_653.map(a=>a.f)]]);
const ROMANCE_YES=framePack653('Sentence_RomanceAttemptAccepted',`
sent->Le charme a opéré : [RECIPIENT_nameDef] et [INITIATOR_nameDef] s'aiment désormais.
sent->[RECIPIENT_nameDef] a bien réagi et partage désormais la vie de [INITIATOR_nameDef].
sent->Le désir s'en est mêlé, et [RECIPIENT_nameDef] a accepté de vivre cet amour avec [INITIATOR_nameDef].
`);
const ROMANCE_NO=framePack653('Sentence_RomanceAttemptRejected',`
sent->[RECIPIENT_nameDef] a repoussé ces avances.
sent->[RECIPIENT_nameDef] a ignoré ces avances.
sent->[RECIPIENT_nameDef] lui a tourné le dos.
sent->[RECIPIENT_nameDef] s'est ${agree('RECIPIENT','détourné','détournée')}.
sent->[RECIPIENT_nameDef] a répondu du bout des lèvres.
sent->[RECIPIENT_nameDef] n'a rien répondu.
sent->[RECIPIENT_nameDef] a dit non.
`);
const PROPOSAL=framePack653('MarriageProposal',`
r_logentry->[INITIATOR_nameDef] a demandé [RECIPIENT_nameDef] en mariage.
r_logentry->[INITIATOR_nameDef] a proposé à [RECIPIENT_nameDef] de s'engager pour toute la vie.
r_logentry->[INITIATOR_nameDef] a dit à [RECIPIENT_nameDef] vouloir passer le reste de sa vie avec [RECIPIENT_tonic].
`);
const PROPOSAL_YES=framePack653('Sentence_MarriageProposalAccepted',`
sent->[RECIPIENT_nameDef] a accepté : les voilà fiancés.
`);
const PROPOSAL_NO=framePack653('Sentence_MarriageProposalRejected',`
sent->[RECIPIENT_nameDef] a refusé.
`);
const PROPOSAL_END=framePack653('Sentence_MarriageProposalRejectedBrokeUp',`
sent->C'en était trop pour leur couple, qui s'est séparé.
`);
const BREAKUP=framePack653('Breakup',`
r_logentry->[INITIATOR_nameDef] a demandé à [RECIPIENT_nameDef] de faire une pause.
r_logentry->[INITIATOR_nameDef] a dit à [RECIPIENT_nameDef] avoir besoin de prendre ses distances.
r_logentry->[INITIATOR_nameDef] a dit à [RECIPIENT_nameDef] que cela ne marchait plus entre eux.
r_logentry->[INITIATOR_nameDef] a dit à [RECIPIENT_nameDef] qu'il valait mieux que chacun rencontre quelqu'un d'autre.
`);
const FIGHT=framePack653('Sentence_SocialFightStarted',`
sent->${agree('RECIPIENT','Fou','Folle')} de rage à ces mots, [RECIPIENT_nameDef] en est ${agree('RECIPIENT','venu','venue')} aux mains !
`);

const RAPPORT=framePack653('BuildRapport',`
r_logentry->[INITIATOR_nameDef] a [toldastoryabout] [subject] à [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a parlé à [RECIPIENT_nameDef] de [subject].
r_logentry->[INITIATOR_nameDef] a décrit [subject] à [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a encouragé [RECIPIENT_nameDef] à [talkabout] [subject].
r_logentry->[INITIATOR_nameDef] a laissé à [RECIPIENT_nameDef] une occasion de [talkabout] [subject].
r_logentry->[INITIATOR_nameDef] a montré de l'intérêt pour [PersonalCharacteristic] de [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a interrogé [RECIPIENT_nameDef] sur [PersonalCharacteristic_poss].
${each('toldastoryabout','2*raconté une histoire sur|raconté une histoire drôle sur|raconté une histoire touchante sur|raconté une vieille histoire sur|raconté une histoire de famille sur|raconté un souvenir d\'enfance sur|glissé une anecdote sur')}
${each('talkabout','parler de|discuter de|débattre de|poser des questions sur|réfléchir à|trouver un terrain d\'entente sur')}
${each('subject','la colonie|la communauté|la vie parmi les colons|un changement de camp|les amis que l\'on se fait ici|les nouvelles rencontres|la remise en cause de ses idées|la loyauté qui peut changer|la santé|l\'avenir|la manière de tourner la page|4*[ConceptPositive]|2*[PersonalCharacteristic_own]|8*[TalkTopicLight]')}
`,['TalkTopicsUtility']);
const RECRUIT=framePack653('RecruitAttempt',`
r_logentry->[INITIATOR_nameDef] a demandé à [RECIPIENT_nameDef] de rejoindre la colonie.
r_logentry->[INITIATOR_nameDef] a promis [goodthing] à [RECIPIENT_nameDef] en échange de son ralliement.
goodthing(p=15)->[ConceptPositive]
goodthing->[Vegetables_some] à volonté
`);
const RECRUIT_YES=framePack653('Sentence_RecruitAttemptAccepted',`
sent->[RECIPIENT_nameDef] a accepté et a rejoint la communauté de [INITIATOR_nameDef].
`);
const RECRUIT_NO=framePack653('Sentence_RecruitAttemptRejected',`
sent->[RECIPIENT_nameDef] a refusé.
`);
const JAILBREAK=framePack653('SparkJailbreak',`
r_logentry->[INITIATOR_nameDef] a parlé à [RECIPIENT_nameDef] du bonheur que donne [freedom], puis lui a offert un moyen de s'évader.
r_logentry->[INITIATOR_nameDef] a raconté à [RECIPIENT_nameDef] combien [Terrain_def] est magnifique au-dehors, puis lui a offert la liberté.
r_logentry->[INITIATOR_nameDef] a montré à [RECIPIENT_nameDef] un moyen de s'évader, en lui promettant [freedom].
r_logentry->[INITIATOR_nameDef] a soufflé à [RECIPIENT_nameDef] que la garde était relâchée, et l'a ${agree('RECIPIENT','poussé','poussée')} à s'enfuir.
${each('freedom','la liberté|une nouvelle chance|le retour au pays|le droit de choisir sa vie')}
`);

const ANIMAL_CHAT=framePack653('AnimalChat',`
r_logentry(p=5)->[INITIATOR_nameDef] [tamed] [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a pris place près de [RECIPIENT_nameDef] en parlant ${agree('INITIATOR','tout seul','toute seule')} de [TalkTopicAny].
r_logentry->[INITIATOR_nameDef] s'est ${agree('INITIATOR','approché','approchée')} de [RECIPIENT_nameDef] en se murmurant des choses sur [TalkTopicAny].
r_logentry->[INITIATOR_nameDef] est ${agree('INITIATOR','venu','venue')} près de [RECIPIENT_nameDef] en se parlant à soi-même de [TalkTopicAny].
${each('tamed',`a murmuré des sons apaisants à|a fait des gestes lents et amicaux devant|a fait « chut » tout bas à|a claqué joyeusement de la langue devant|a tendu doucement la main vers|a marché lentement vers|a touché avec douceur|a calmé et encouragé|a calé sa respiration sur celle de|s'est ${agree('INITIATOR','baissé','baissée')} pour approcher|n'a montré ni peur ni colère à|a fait semblant de ne pas voir|a fredonné une chanson à|a chanté une vieille berceuse à|a posé une main ferme et douce sur|a gardé une attitude détendue devant|a patienté tranquillement près de|a chuchoté une histoire sur [TalkTopicAny] à`)}
`,['TalkTopicsUtility']);
const TAME=framePack653('TameAttempt',`
r_logentry->[INITIATOR_nameDef] a essayé d'apprivoiser [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a essayé de faire obéir [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a tenté de passer un collier à [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a exigé l'obéissance de [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a appelé [RECIPIENT_nameDef] à ses pieds.
r_logentry->[INITIATOR_nameDef] a essayé de faire asseoir [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a saisi [RECIPIENT_nameDef] d'un geste vif en criant un ordre.
r_logentry->[INITIATOR_nameDef] a tenté d'immobiliser [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a crié un ordre à [RECIPIENT_nameDef].
r_logentry->[INITIATOR_nameDef] a donné une tape à [RECIPIENT_nameDef] pour montrer qui commande.
r_logentry->[INITIATOR_nameDef] a poussé [RECIPIENT_nameDef] vers la communauté.
r_logentry->[INITIATOR_nameDef] a appelé [RECIPIENT_nameDef] pour rentrer vers la communauté.
r_logentry->[INITIATOR_nameDef] a posé la main sur un endroit sensible de [RECIPIENT_nameDef] en exigeant l'obéissance.
r_logentry->[INITIATOR_nameDef] a montré le sol du doigt en ordonnant à [RECIPIENT_nameDef] de venir.
r_logentry->[INITIATOR_nameDef] a donné un premier ordre à [RECIPIENT_nameDef].
`);
const TRAIN=framePack653('TrainAttempt',`
r_logentry->[INITIATOR_nameDef] [trained] [RECIPIENT_nameDef].
trained(p=2)->[tried] de dresser
trained->[tried] d'enseigner un nouveau tour à
trained->[tried] de discipliner
trained->[tried] d'instruire
trained->[tried] d'éveiller un nouveau talent chez
trained->a montré un exercice à
trained->a encouragé une nouvelle réaction chez
tried->a essayé
tried->a tenté
`);
const NUZZLE=framePack653('Nuzzle',`
r_logentry(p=2)->[INITIATOR_nameDef] [nuzzled] [RECIPIENT_nameDef] [nuzzleadverb].
r_logentry->[INITIATOR_nameDef] a frotté [nuzzleadverb] son museau contre [rubbedpart] de [RECIPIENT_nameDef].
nuzzled(p=2)->a câliné
nuzzled->est ${agree('INITIATOR','venu','venue')} se blottir contre
${each('nuzzleadverb','4*|doucement|pour l\'encourager|joyeusement|tendrement|avec sollicitude|du bout du nez|chaleureusement|d\'un air plaintif|avec amour|affectueusement')}
${each('rubbedpart','la jambe|le genou|le pied|le coude|la hanche|l\'épaule|la main|le flanc|le bras')}
`);
const RELEASE=framePack653('ReleaseToWild',`
r_logentry->[farewell] [released]
farewell->[INITIATOR_nameDef] a caressé [RECIPIENT_nameDef] une dernière fois
farewell->[INITIATOR_nameDef] a dit quelques mots chaleureux à [RECIPIENT_nameDef]
farewell->[INITIATOR_nameDef] a retiré le collier de [RECIPIENT_nameDef]
farewell->[INITIATOR_nameDef] s'est rappelé les bons moments passés avec [RECIPIENT_nameDef]
released->puis l'a ${agree('RECIPIENT','rendu','rendue')} à la nature.
released->et lui a rendu la liberté.
released->et l'a ${agree('RECIPIENT','renvoyé','renvoyée')}.
released->et l'a ${agree('RECIPIENT','laissé','laissée')} partir.
released->puis lui a tourné le dos, ${agree('RECIPIENT','le','la')} laissant quitter la colonie.
released->avant de l'envoyer vivre en liberté.
`);

/** Interaction name to its pack: every one of `CORE_INTERACTIONS_407`. */
export const INTERACTION_PACKS_653:readonly GrammarPackDef[]=[CHITCHAT,DEEP_TALK,SLIGHT,INSULT,KIND_WORDS,ROMANCE,PROPOSAL,BREAKUP,RAPPORT,RECRUIT,JAILBREAK,ANIMAL_CHAT,TAME,TRAIN,NUZZLE,RELEASE];
export const SENTENCE_PACKS_653:readonly GrammarPackDef[]=[ROMANCE_YES,ROMANCE_NO,PROPOSAL_YES,PROPOSAL_NO,PROPOSAL_END,FIGHT,RECRUIT_YES,RECRUIT_NO];
export const WORD_PACKS_653:readonly GrammarPackDef[]=[GLOBAL,TOPICS];
