import {CORE_DIFFICULTIES_646,CUSTOM_DIFFICULTY_SECTIONS_646,DIFFICULTY_DESCRIPTIONS_646,DIFFICULTY_FIELD_LABELS_646,DIFFICULTY_IDS_646,DIFFICULTY_LABELS_646,
  STORYTELLER_IDS_646,STORYTELLER_NAMES_646,copyDifficulty646,customSliderValue646,customStartingValues646,reciprocal646,type CoreDifficulty646,type DifficultyField646,type DifficultyId646,type PresetDifficultyId646,type StorytellerId646} from '../sim/difficulty-646';
import type {NativeControl,NativeRow} from './native-contract';

/** Schema 646: the difficulty part of Core's StorytellerUI, shared by the
 * creation page (Page_SelectStoryteller) and the game menu
 * (Page_SelectStorytellerInGame). Data only: the caller applies the choice. */
export interface DifficultyChoice646 {difficulty:DifficultyId646;custom?:CoreDifficulty646}
export interface DifficultyRowsOptions646 {
  prefix:string;
  choice:DifficultyChoice646;
  disabled:boolean;
  /** The Custom panel is open. */
  expanded:boolean;
  toggle:()=>void|Promise<unknown>;
  apply:(next:DifficultyChoice646)=>void|Promise<unknown>;
}
export const STORYTELLER_LABELS_646=STORYTELLER_NAMES_646;
export const STORYTELLER_DESCRIPTIONS_646={
  cassandra:'Des menaces de plus en plus fortes, avec des pauses régulières.',
  phoebe:'De longues périodes calmes entre les menaces ; le reste comme Cassandra.',
  randy:'Aucune logique : des incidents au hasard, parfois plusieurs d’affilée, parfois rien pendant longtemps.',
} as const;
/** The storyteller list of Page_SelectStorytellerInGame, as a selector. */
export function storytellerSelect646(id:string,current:StorytellerId646,disabled:boolean,apply:(next:StorytellerId646)=>void|Promise<unknown>):NativeControl {
  return {id,label:STORYTELLER_LABELS_646[current],disabled,onActivate:()=>undefined,
    select:{value:current,options:STORYTELLER_IDS_646.map(value=>({value,label:STORYTELLER_LABELS_646[value],hint:STORYTELLER_DESCRIPTIONS_646[value]})),
      onChange:value=>{const next=STORYTELLER_IDS_646.find(candidate=>candidate===value);if(next&&next!==current&&!disabled)return apply(next);}}};
}
/** The Custom values shown: the stored record, else Rough's (StorytellerUI). */
export const customValues646=(choice:DifficultyChoice646):CoreDifficulty646=>choice.custom?{...choice.custom}:choice.difficulty==='custom'?customStartingValues646():copyDifficulty646(choice.difficulty);
const percent=(v:number)=>`${Math.round(v*100)} %`;
function formatValue(field:DifficultyField646,style:'percent'|'integer'|'offset',v:number):string {
  if(field==='diseaseIntervalFactor')return v<=0?'Aucune':percent(v);
  return style==='percent'?percent(v):style==='offset'?(v>0?`+${v}`:String(v)):String(v);
}

export function difficultyRows646(o:DifficultyRowsOptions646):NativeRow[] {
  const {prefix,choice,disabled}=o,rows:NativeRow[]=[];
  const button=(id:string,label:string,run:()=>void|Promise<unknown>,active=false):NativeControl=>({id,label,disabled,active,onActivate:()=>{if(!disabled)return run();}});
  const select:NativeControl={...button(`${prefix}-difficulty`,DIFFICULTY_LABELS_646[choice.difficulty],()=>undefined),
    select:{value:choice.difficulty,options:DIFFICULTY_IDS_646.map(id=>({value:id,label:DIFFICULTY_LABELS_646[id],hint:DIFFICULTY_DESCRIPTIONS_646[id]})),
      onChange:value=>{
        if(disabled||value===choice.difficulty)return;
        const id=DIFFICULTY_IDS_646.find(candidate=>candidate===value);if(!id)return;
        return o.apply(id==='custom'?{difficulty:'custom',custom:customValues646({difficulty:'custom'})}:{difficulty:id});
      }}};
  rows.push({id:`${prefix}-difficulty-row`,label:'Difficulté',detail:DIFFICULTY_DESCRIPTIONS_646[choice.difficulty],controls:[select],compact:true} as NativeRow);
  if(choice.difficulty!=='custom')return rows;
  const values=customValues646(choice),set=(field:DifficultyField646,value:number|boolean)=>o.apply({difficulty:'custom',custom:{...values,[field]:value}});
  rows.push({id:`${prefix}-custom-toggle`,label:'Réglages personnalisés',compact:true,controls:[
    button(`${prefix}-custom-toggle-button`,o.expanded?'Masquer les réglages':'Afficher les réglages',o.toggle,o.expanded),
    {...button(`${prefix}-custom-reset`,'Repartir de…',()=>undefined),select:{value:'',options:[{value:'',label:'Repartir de…'},
      ...(Object.keys(CORE_DIFFICULTIES_646) as PresetDifficultyId646[]).map(id=>({value:id,label:DIFFICULTY_LABELS_646[id]}))],
      onChange:value=>{const id=(Object.keys(CORE_DIFFICULTIES_646) as PresetDifficultyId646[]).find(c=>c===value);if(id&&!disabled)return o.apply({difficulty:'custom',custom:copyDifficulty646(id)});}}},
  ]} as NativeRow);
  if(!o.expanded)return rows;
  for(const section of CUSTOM_DIFFICULTY_SECTIONS_646){
    rows.push({id:`${prefix}-custom-${section.id}`,label:section.label,emphasis:'heading',compact:true} as NativeRow);
    for(const [field,control] of section.fields){
      const id=`${prefix}-custom-${field}`,label=DIFFICULTY_FIELD_LABELS_646[field];
      if(control.kind==='checkbox'){
        const raw=values[field] as boolean,shown=control.invert?!raw:raw;
        rows.push({id,label,compact:true,controls:[button(`${id}-value`,shown?'Oui':'Non',()=>set(field,!raw),shown)]} as NativeRow);
        continue;
      }
      const stored=values[field] as number,cutoff=control.reciprocal;
      const shown=cutoff!==undefined?Math.min(control.max,reciprocal646(stored,cutoff)):stored;
      rows.push({id,label,compact:true,controls:[{...button(`${id}-value`,label,()=>undefined),kind:'slider',slider:{min:control.min,max:control.max,step:control.precision,value:shown,
        format:(v:number)=>formatValue(field,control.style,v),
        update:(next:number)=>{
          if(disabled||!Number.isFinite(next))return;
          const rounded=customSliderValue646(field,cutoff!==undefined?Math.min(control.max,Math.max(control.min,next)):next);
          // StorytellerUI: the disease slider sets a frequency; 0 means none (the factor's cutoff).
          const value=cutoff!==undefined?Math.min(cutoff*10,reciprocal646(Math.round(Math.min(control.max,Math.max(control.min,next))*100)/100,cutoff)):rounded;
          return set(field,value);
        }}}]} as NativeRow);
    }
  }
  return rows;
}
