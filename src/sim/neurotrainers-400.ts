import type {PawnSkills,SkillRecord} from './skills.ts';

export const NEUROTRAINER_SKILLS_400 = {
  Shooting:'shooting', Melee:'melee', Construction:'construction', Mining:'mining',
  Cooking:'cooking', Plants:'plants', Animals:'animals', Crafting:'crafting',
  Artistic:'artistic', Medicine:'medicine', Social:'social', Intellectual:'intellectual',
} as const satisfies Record<string,Exclude<keyof PawnSkills,'lastResetTick'>>;
export type NeurotrainerSkill400 = typeof NEUROTRAINER_SKILLS_400[keyof typeof NEUROTRAINER_SKILLS_400];
export type NeurotrainerItem400 = `neurotrainer-${NeurotrainerSkill400}`;
const labels:Readonly<Record<NeurotrainerSkill400,string>> = {
  shooting:'tir', melee:'mêlée', construction:'construction', mining:'minage',
  cooking:'cuisine', plants:'plantes', animals:'animaux', crafting:'artisanat',
  artistic:'art', medicine:'médecine', social:'relations sociales', intellectual:'recherche',
};
export const NEUROTRAINER_ITEMS_400 = Object.freeze(Object.values(NEUROTRAINER_SKILLS_400).map(skill=>`neurotrainer-${skill}` as const));
export const NEUROTRAINER_FACTS_400 = Object.freeze({
  marketValue:750, maxHitPoints:80, massGrams:200, deteriorationRate:2,
  flammability:.2, useTicks:10, experience:50000,
});
type Definition = {label:string;kind:'neurotrainer';stackLimit:1;nutrition:0;maxIngest:0;color:number};
export const NEUROTRAINER_DEFINITIONS_400 = Object.freeze(Object.fromEntries(NEUROTRAINER_ITEMS_400.map(item=>[
  item, Object.freeze({label:`Neurotrainer de ${labels[item.slice(13) as NeurotrainerSkill400]}`,kind:'neurotrainer',stackLimit:1,nutrition:0,maxIngest:0,color:0x89a593}),
]))) as Readonly<Record<NeurotrainerItem400,Definition>>;
export const isNeurotrainer400 = (item:unknown):item is NeurotrainerItem400=>typeof item==='string'&&Object.hasOwn(NEUROTRAINER_DEFINITIONS_400,item);
export const neurotrainerSkill400 = (item:NeurotrainerItem400):NeurotrainerSkill400=>item.slice(13) as NeurotrainerSkill400;
export const newTrainableSkill400 = ():SkillRecord=>({level:0,xp:0,dailyXp:0,passion:0});
