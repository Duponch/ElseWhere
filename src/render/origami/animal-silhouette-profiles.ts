import type {AnimalProfile} from './animal-sculpt';

const fox: AnimalProfile = [[0,.32,.78,.52],[.28,.18,.91,.83],[.70,0,1,1],[1,.26,.86,.61]];
const hare: AnimalProfile = [[0,.29,.69,.52],[.32,0,1,1],[1,.28,.75,.65]];
const wolf: AnimalProfile = [[0,.31,.78,.57],[.34,.22,.90,.74],[.74,0,1,1],[1,.21,.90,.68]];
const cat: AnimalProfile = [[0,.27,.80,.59],[.23,.11,.95,.95],[.56,.22,.94,.74],[.81,0,1,1],[1,.22,.86,.67]];
const smallRodent: AnimalProfile = [[0,.24,.77,.55],[.37,0,1,1],[1,.20,.79,.71]];
const galliform: AnimalProfile = [[0,.49,.83,.36],[.44,0,1,1],[1,.25,.69,.48]];
const equine: AnimalProfile = [[0,.16,.82,.60],[.24,.02,.98,1],[.78,0,1,.91],[1,.24,.89,.65]];
const ratite: AnimalProfile = [[0,.36,.79,.39],[.42,0,1,1],[1,.21,.73,.53]];
const deer: AnimalProfile = [[0,.21,.83,.55],[.26,.13,.96,.92],[.72,0,1,1],[1,.19,.82,.64]];

/** Posterior to anterior, using the build recipe's local X. The relative
 * positions of the ribs, withers, belly and croup are authored independently
 * of the adult scale, clinical rig and species paint. */
export const animalTorsoProfiles: Readonly<Record<string, AnimalProfile>> = {
  'red-fox':fox, 'fennec-fox':fox,
  'arctic-fox':[[0,.22,.83,.58],[.28,.05,.95,.92],[.70,0,1,1],[1,.18,.89,.73]],
  'timber-wolf':wolf, 'arctic-wolf':wolf,
  hare, 'snow-hare':hare,
  'labrador-retriever':[[0,.24,.75,.64],[.24,.04,.95,.96],[.71,0,1,1],[1,.12,.89,.78]],
  husky:wolf,
  'yorkshire-terrier':[[0,.16,.81,.69],[.60,0,1,1],[1,.14,.89,.73]],
  dromedary:[[0,.18,.78,.50],[.22,.03,.94,.80],[.55,0,1,1],[.85,.04,.90,.85],[1,.21,.76,.59]],
  muffalo:[[0,.23,.71,.60],[.30,.08,.87,.83],[.70,0,1,1],[1,.12,.89,.78]],
  bison:[[0,.29,.65,.60],[.27,.12,.80,.78],[.68,0,1,1],[1,.12,.83,.73]],
  yak:[[0,.18,.76,.72],[.30,.04,.87,.91],[.71,0,1,1],[1,.12,.87,.76]],
  gazelle:[[0,.23,.88,.49],[.26,.21,.97,.82],[.69,0,1,1],[1,.25,.83,.53]],
  deer,
  caribou:[[0,.17,.82,.63],[.25,.12,.93,.90],[.70,0,1,1],[1,.20,.92,.70]],
  elk:deer,
  elephant:[[0,.18,.81,.66],[.24,.05,.98,.96],[.76,0,1,1],[1,.18,.91,.74]],
  rhinoceros:[[0,.17,.76,.59],[.28,.05,.96,1],[.72,0,1,.98],[1,.18,.85,.73]],
  thrumbo:[[0,.23,.77,.65],[.30,.14,.89,.82],[.72,0,1,1],[1,.11,.95,.76]],
  boomalope:[[0,.22,.78,.58],[.30,.06,.96,.86],[.69,0,1,1],[1,.22,.83,.65]],
  boomrat:smallRodent,
  megasloth:[[0,.12,.77,.76],[.24,0,.94,1],[.71,.06,1,.94],[1,.22,.93,.77]],
  warg:[[0,.25,.67,.50],[.33,.19,.81,.71],[.74,0,1,1],[1,.15,.83,.72]],
  'grizzly-bear':[[0,.22,.74,.68],[.23,.05,.90,.95],[.73,0,1,1],[1,.21,.84,.76]],
  'polar-bear':[[0,.17,.76,.59],[.27,0,1,1],[.72,.02,.95,.95],[1,.22,.77,.68]],
  cougar:cat, panther:cat,
  lynx:[[0,.18,.87,.64],[.23,.03,1,.95],[.70,0,.92,1],[1,.14,.85,.76]],
  cat,
  horse:equine,
  donkey:[[0,.19,.77,.63],[.26,.03,.95,.95],[.65,0,1,1],[1,.17,.85,.72]],
  alpaca:[[0,.19,.83,.62],[.27,.02,1,1],[.69,0,.97,.97],[1,.18,.82,.70]],
  ibex:[[0,.25,.86,.62],[.26,.15,.96,.84],[.73,0,1,1],[1,.16,.86,.69]],
  goat:[[0,.24,.80,.62],[.31,0,1,1],[.68,.04,.93,.96],[1,.20,.86,.65]],
  pig:[[0,.22,.75,.58],[.29,0,1,1],[.69,.04,.97,.98],[1,.22,.78,.67]],
  'wild-boar':[[0,.33,.78,.56],[.30,.20,.93,.74],[.76,0,1,1],[1,.09,.88,.79]],
  ostrich:ratite, emu:ratite,
  cassowary:[[0,.29,.80,.49],[.43,0,1,1],[1,.21,.74,.66]],
  turkey:galliform,
  duck:[[0,.45,.74,.30],[.52,0,1,1],[1,.20,.71,.65]],
  tortoise:[[0,.15,.53,.58],[.25,0,1.16,.93],[.58,0,1.42,1],[1,.14,.54,.65]],
  iguana:[[0,.21,.73,.49],[.33,0,1,1],[.73,.10,.89,.83],[1,.20,.79,.52]],
  cobra:[[0,.15,.76,.55],[.37,0,1,1],[.74,0,1,.93],[1,.13,.85,.59]],
  capybara:[[0,.22,.78,.62],[.42,0,1,1],[1,.19,.86,.77]],
  chinchilla:smallRodent, 'guinea-pig':smallRodent,
  squirrel:[[0,.16,.79,.62],[.33,0,1,1],[1,.29,.71,.55]],
  raccoon:[[0,.20,.80,.66],[.34,0,1,1],[1,.19,.80,.65]],
  rat:[[0,.29,.78,.51],[.38,0,1,1],[1,.20,.77,.65]],
  monkey:[[0,.21,.86,.68],[.33,0,1,.89],[.74,.10,.96,1],[1,.22,.82,.66]],
  megaspider:[[0,.15,.78,.73],[.48,0,1,1],[1,.15,.76,.71]],
  spelopede:[[0,.15,.75,.61],[.49,0,1,1],[1,.16,.74,.66]],
  megascarab:[[0,.26,.81,.68],[.53,0,1,1],[1,.19,.78,.80]],
};

const rounded: AnimalProfile = [[0,.15,.83,.74],[.48,0,1,1],[1,.18,.83,.72]];
const pointed: AnimalProfile = [[0,.13,.94,.76],[.31,0,1,1],[1,.24,.63,.44]];
const longFace: AnimalProfile = [[0,.15,.87,.80],[.28,0,1,1],[1,.04,.62,.72]];
const broadMuzzle: AnimalProfile = [[0,.14,.87,.86],[.31,0,1,1],[1,.09,.68,.78]];

export const animalHeadProfiles: Readonly<Record<string, AnimalProfile>> = {
  'red-fox':pointed, 'arctic-fox':rounded, 'fennec-fox':pointed,
  'timber-wolf':pointed, 'arctic-wolf':rounded, warg:broadMuzzle,
  hare:pointed, 'snow-hare':pointed,
  'labrador-retriever':broadMuzzle, husky:pointed, 'yorkshire-terrier':rounded,
  'grizzly-bear':rounded, 'polar-bear':longFace,
  cougar:rounded, panther:rounded, lynx:rounded, cat:rounded,
  dromedary:longFace, horse:longFace, donkey:longFace, alpaca:rounded,
  muffalo:broadMuzzle, bison:broadMuzzle, yak:broadMuzzle,
  deer:pointed, gazelle:pointed, caribou:longFace, elk:longFace,
  goat:longFace, ibex:longFace, elephant:[[0,.19,.77,.63],[.40,0,1,1],[1,.13,.82,.72]],
  rhinoceros:longFace, thrumbo:longFace,
  pig:broadMuzzle, 'wild-boar':[[0,.09,.95,.88],[.30,0,1,1],[1,.04,.43,.60]],
  boomalope:longFace, boomrat:pointed, megasloth:rounded,
  ostrich:rounded, emu:rounded, cassowary:longFace, turkey:rounded, duck:rounded,
  tortoise:broadMuzzle, iguana:longFace, cobra:broadMuzzle,
  capybara:broadMuzzle, chinchilla:rounded, raccoon:pointed, squirrel:rounded, 'guinea-pig':rounded, rat:pointed, monkey:rounded,
  megaspider:broadMuzzle, spelopede:longFace, megascarab:rounded,
};
