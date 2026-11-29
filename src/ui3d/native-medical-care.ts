import {MEDICAL_CARE,type MedicalCare} from '../sim/medicine-rules';
import type {NativeControl} from './native-contract';
import type {CardBuilder} from './native-tab-card';

/** Core MedicalCareSetter: five direct choices; the label remains the full
 * accessible policy name while the compact cell shows its pictogram. */
export function nativeMedicalCare(id:string,current:MedicalCare,apply:(care:MedicalCare)=>void|Promise<unknown>,disabled=false,group='medical-care'):NativeControl {
 const icons:Record<MedicalCare,string>={none:'forbid',dry:'plus',herbal:'herbal-medicine',industrial:'medicine',best:'glitterworld-medicine'};
 const cells=(Object.keys(MEDICAL_CARE) as MedicalCare[]).map((care):NativeControl=>({id:`${id}-${care}`,label:MEDICAL_CARE[care],hint:MEDICAL_CARE[care],icon:icons[care],presentation:'icon',active:current===care,disabled,onActivate:()=>disabled?undefined:apply(care),paint:{group,value:care,apply:value=>{if(!disabled&&typeof value==='string'&&Object.hasOwn(MEDICAL_CARE,value))return apply(value as MedicalCare);}}}));
 return {id,label:MEDICAL_CARE[current],hint:MEDICAL_CARE[current],disabled,cells,onActivate:()=>{}};
}

/** Inspector cards share the same direct policies and measured targets. */
export function layoutNativeMedicalCare(builder:CardBuilder,control:NativeControl,x:number,y:number,width:number,height=24):void {
 const cells=control.cells??[],gap=2,w=(width-gap*Math.max(0,cells.length-1))/Math.max(1,cells.length);
 cells.forEach((cell,index)=>{const left=x+index*(w+gap);builder.button(left,y,w,height,'',{active:cell.active,disabled:cell.disabled});builder.glyph('item',left+3,y+3,w-6,height-6,{itemIcon:cell.icon,disabled:cell.disabled});builder.target({id:cell.id,x:left,y,w,h:height,hint:cell.hint,control:cell});});
}
