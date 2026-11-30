/** Core Items_Exotic: use time in Core ticks and physical trade stats. */
export const ULTRATECH_ARTIFACTS_411={
 'techprof-subpersona-core':{label:'Noyau de savoir',market:1000,hitPoints:100,mass:2000,useCore:100,color:0x708796},
 'healer-mech-serum':{label:'Sérum de guérison',market:1300,hitPoints:80,mass:200,useCore:600,color:0x87a5a4},
} as const;
export type UltratechArtifact411=keyof typeof ULTRATECH_ARTIFACTS_411;
export const isUltratechArtifact411=(v:unknown):v is UltratechArtifact411=>
 typeof v==='string'&&Object.hasOwn(ULTRATECH_ARTIFACTS_411,v);
export const ULTRATECH_ARTIFACT_ITEMS_411=Object.keys(ULTRATECH_ARTIFACTS_411) as UltratechArtifact411[];
export const ULTRATECH_ARTIFACT_DEFS_411=Object.fromEntries(ULTRATECH_ARTIFACT_ITEMS_411.map(item=>{
 const {label,color}=ULTRATECH_ARTIFACTS_411[item];
 return [item,{label,color,kind:'artifact',stackLimit:1,nutrition:0,maxIngest:0}];
})) as Record<UltratechArtifact411,{label:string;color:number;kind:'artifact';stackLimit:1;nutrition:0;maxIngest:0}>;
