import {EXPOSURE_UNIT632,LUNG_ROT_SIDES632,LUNG_ROT_UNIT632,lungRotStage632,lungRotTendable632,type LungSide632} from '../sim/lung-rot-state-632';
import type {MedicalRecord} from '../sim/injury-types';

/** Schema 632: lung rot of each lung, and the rot stink exposure that brings it
 * (Core Hediff_RotStinkExposure is hidden once lung rot is there). */
export interface LungRotRow632 {id:string;label:string;value:string;detail:string}
const STAGE={minor:'légère',major:'grave',extreme:'extrême'} as const;
const PAIN={minor:'douleur +5 % · respiration −5 points',major:'douleur +5 % · respiration −10 points',extreme:'douleur +10 % · respiration −15 points · conscience −10 points'} as const;
const KIND=(side:LungSide632)=>side==='left'?'lung-rot-left' as const:'lung-rot-right' as const;
export function lungRotRows632(record:MedicalRecord|undefined):LungRotRow632[] {
  if(!record)return [];
  const rows:LungRotRow632[]=[];
  for(const side of LUNG_ROT_SIDES632){
    const state=record.lungRot632?.[side];if(!state)continue;
    const stage=lungRotStage632(state.severity),now=record.tick*10;
    const left=Math.max(0,(state.tend?.expiresAtCore??0)-now);
    const care=left>0?`soin de qualité ${((state.tend?.quality??0)/10).toFixed(0)} %, encore ${(left/2500).toFixed(1)} h`:lungRotTendable632(record,KIND(side))?'à soigner':'soin terminé';
    rows.push({id:`lung-rot-${side}`,label:`Pourriture du poumon ${side==='left'?'gauche':'droit'}`,
      value:`${(state.severity*100/LUNG_ROT_UNIT632).toFixed(0)} % · ${STAGE[stage]}`,
      detail:`${PAIN[stage]} · ${care} · mortelle à 100 %`});
  }
  if(record.rotExposure632!==undefined&&!record.lungRot632){
    rows.push({id:'rot-exposure',label:'Exposition à la puanteur',value:`${(record.rotExposure632*100/EXPOSURE_UNIT632).toFixed(0)} %`,
      detail:'Sans effet direct. À partir de 50 %, rester dans le gaz peut provoquer une pourriture des poumons. Elle baisse hors du gaz.'});
  }
  return rows;
}
export function createLungRotInspection632(parent:HTMLElement):void {
  const section=document.createElement('div');section.dataset.health='lung-rot';section.hidden=true;parent.append(section);
}
export function updateLungRotInspection632(parent:Element,record:MedicalRecord|undefined):boolean {
  const section=parent.querySelector<HTMLElement>('[data-health="lung-rot"]');if(!section)return false;
  const rows=lungRotRows632(record),signature=JSON.stringify(rows);section.hidden=!rows.length;
  if(section.dataset.signature!==signature){
    section.dataset.signature=signature;
    section.replaceChildren(...rows.map(row=>{const p=document.createElement('p');p.textContent=`${row.label} · ${row.value} · ${row.detail}`;return p;}));
  }
  return rows.length>0;
}
