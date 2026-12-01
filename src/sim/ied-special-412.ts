import type {SpecializedShell404} from './mortar-shells-404.ts';

/** Core TrapIEDBase specializations. Radius belongs to each trap, not the
 * projectile fired from the same material shell. */
export const IED_SPECIAL_412={
 'ied-emp':{defName:'TrapIED_EMP',label:'Piège EEI à IEM',shell:'shell-emp',shellCount:2,radius:10.9,damage:'emp',amount:50,color:0x7aa4a8},
 'ied-smoke':{defName:'TrapIED_Smoke',label:'Piège EEI fumigène',shell:'shell-smoke',shellCount:2,radius:8.6,damage:'smoke',amount:0,color:0xb9a893},
 'ied-firefoam':{defName:'TrapIED_Firefoam',label:'Piège EEI à mousse',shell:'shell-firefoam',shellCount:2,radius:9.9,damage:'foam',amount:999999,color:0x8db5a5},
 'ied-antigrain':{defName:'TrapIED_AntigrainWarhead',label:'Piège EEI à ogive antigrain',shell:'shell-antigrain',shellCount:1,radius:14.9,damage:'bomb',amount:550,color:0xba9c68},
} as const satisfies Record<string,{defName:string;label:string;shell:SpecializedShell404;shellCount:number;radius:number;damage:string;amount:number;color:number}>;
export type IedSpecial412=keyof typeof IED_SPECIAL_412;
export const IED_SPECIAL_KINDS_412=Object.keys(IED_SPECIAL_412) as IedSpecial412[];
export const isIedSpecial412=(kind:unknown):kind is IedSpecial412=>typeof kind==='string'&&Object.hasOwn(IED_SPECIAL_412,kind);
