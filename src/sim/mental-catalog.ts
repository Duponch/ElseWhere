import type {BingeChemical398} from './withdrawal-binge-398.ts';

export type MentalCrisisKind='sad-wander'|'food-binge'|'drug-binge'|'tantrum'|'berserk'|'murderous-rage'|'psychotic-wander'|'wander-own-room'|'insulting-spree'|'targeted-insulting-spree'|'fire-starting-spree'|'targeted-tantrum'|'bedroom-tantrum'|'sadistic-rage'|'jailbreaker'|'slaughterer'|'corpse-obsession'|'give-up-exit';
export const MENTAL_CRISIS_CATALOG={
  'confused-wander':{label:'Errance confuse',intensity:0,weight:0,minCore:3500,maxCore:120000,recoveryMtb:.2},
  'sad-wander':{label:'Errance triste',intensity:0,weight:.5,minCore:40000,maxCore:60000,recoveryMtb:.166},
  'food-binge':{label:'Frénésie alimentaire',intensity:0,weight:.8,minCore:25000,maxCore:45000,recoveryMtb:.166},
  'drug-binge':{label:'Frénésie alcoolique',intensity:1,weight:1,minCore:40000,maxCore:60000,recoveryMtb:.133},
  tantrum:{label:'Crise de destruction',intensity:1,weight:.333,minCore:8000,maxCore:12000,recoveryMtb:.033},
  berserk:{label:'Fureur violente',intensity:2,weight:1,minCore:40000,maxCore:60000,recoveryMtb:.166},
  'murderous-rage':{label:'Colère meurtrière',intensity:2,weight:1,minCore:100000,maxCore:100000,recoveryMtb:0},
  // Schema 350 (MentalStates_Mood.xml), see mental-breaks-350.
  'psychotic-wander':{label:'Errance psychotique',intensity:1,weight:1,minCore:70000,maxCore:90000,recoveryMtb:.166},
  'wander-own-room':{label:'Retraite dans sa chambre',intensity:0,weight:.5,minCore:40000,maxCore:60000,recoveryMtb:.166},
  'insulting-spree':{label:'Série d’insultes',intensity:0,weight:.5,minCore:25000,maxCore:45000,recoveryMtb:.166},
  'targeted-insulting-spree':{label:'Série d’insultes ciblée',intensity:0,weight:.5,minCore:25000,maxCore:45000,recoveryMtb:.166},
  // Schema 368 (MentalStates_Mood.xml FireStartingSpree, Pyromaniac only), see fire-spree-368.
  'fire-starting-spree':{label:'Frénésie incendiaire',intensity:2,weight:1,minCore:6000,maxCore:10000,recoveryMtb:.033},
  // Tantrum variants (MentalStates_Mood.xml TargetedTantrum, BedroomTantrum
  // and SadisticRage, all ParentName Tantrum), see tantrum-variants.
  'targeted-tantrum':{label:'Crise de destruction ciblée',intensity:1,weight:.333,minCore:40000,maxCore:60000,recoveryMtb:.166},
  'bedroom-tantrum':{label:'Crise de destruction dans sa chambre',intensity:1,weight:.333,minCore:8000,maxCore:12000,recoveryMtb:.033},
  'sadistic-rage':{label:'Rage sadique',intensity:1,weight:1,minCore:8000,maxCore:30000,recoveryMtb:.033},
  // Extreme malicious breaks (MentalStates_Mood.xml Jailbreaker and
  // Slaughterer), see malicious-breaks.
  jailbreaker:{label:'Incitation à l’évasion',intensity:2,weight:1,minCore:60000,maxCore:60000,recoveryMtb:.3},
  slaughterer:{label:'Crise d’abattage',intensity:2,weight:.75,minCore:8000,maxCore:12000,recoveryMtb:.033},
  // Schema 608 (MentalStates_Mood.xml CorpseObsession, major, and
  // GiveUpExit, extreme, whose weight is multiplied by its population curve;
  // GiveUpExit has no maximum duration), see remaining-breaks-state.
  'corpse-obsession':{label:'Obsession des cadavres',intensity:1,weight:.4,minCore:50000,maxCore:70000,recoveryMtb:.166},
  'give-up-exit':{label:'Abandon',intensity:2,weight:1,minCore:10000,maxCore:99999999,recoveryMtb:.3},
} as const;
const bingeLabels398:Record<BingeChemical398,string>={
  alcohol:'Frénésie alcoolique',ambrosia:'Frénésie d’ambroisie','go-juice':'Frénésie de go-juice',
  luciferium:'Frénésie de luciférium',psychite:'Frénésie de psychite',smokeleaf:'Frénésie de fumefeuille','wake-up':'Frénésie de wake-up',
};
export const mentalCrisisLabel=(kind:MentalCrisisKind|'confused-wander',chemical?:BingeChemical398):string=>
  kind==='drug-binge'&&chemical?bingeLabels398[chemical]:MENTAL_CRISIS_CATALOG[kind].label;
/** Core population curve; local population is living free colonists on this map. */
export const murderousRageWeight=(population:number):number=>Math.max(.1,Math.min(1,.1+(population-2)*.18));
