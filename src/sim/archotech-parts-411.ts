/** Core non-craftable archotech replacements and their install sites. */
const part=<S extends string,I extends string>(ingredient:I,label:string,sites:readonly S[],massGrams:number)=>
 Object.freeze({ingredient,label,sites,massGrams,market:2800,efficiency:1.5,work:2500,medicineSkill:5,hitPoints:50,flammability:.7});
export const ARCHOTECH_PARTS_411={
 'archotech-arm':part('archotech-arm','Bras archotech',['left-shoulder','right-shoulder'],4000),
 'archotech-eye':part('archotech-eye','Œil archotech',['left-eye','right-eye'],300),
 'archotech-leg':part('archotech-leg','Jambe archotech',['left-leg','right-leg'],7000),
} as const;
export type ArchotechPart411=keyof typeof ARCHOTECH_PARTS_411;
export const isArchotechPart411=(v:unknown):v is ArchotechPart411=>typeof v==='string'&&Object.hasOwn(ARCHOTECH_PARTS_411,v);
export const ARCHOTECH_ITEMS_411=Object.keys(ARCHOTECH_PARTS_411) as ArchotechPart411[];
export const ARCHOTECH_ITEM_DEFS_411=Object.fromEntries(ARCHOTECH_ITEMS_411.map(id=>[id,{
 label:ARCHOTECH_PARTS_411[id].label,kind:'prosthesis',stackLimit:1,nutrition:0,maxIngest:0,color:0x9eaead
}])) as Record<ArchotechPart411,{label:string;kind:'prosthesis';stackLimit:1;nutrition:0;maxIngest:0;color:number}>;
