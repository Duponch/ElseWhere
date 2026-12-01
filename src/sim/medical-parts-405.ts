/** Core 1.6.4871 body-part items and surgery facts. No runtime dependencies. */
export const DEATH_ACIDIFIER_SCHEMA_418=418;
const part = <S extends string>(label:string,sites:readonly S[],efficiency:number,massGrams:number,medicineSkill:number,market:number) =>
  ({label,sites,efficiency,massGrams,medicineSkill,market,work:2500,hitPoints:50,flammability:.7});

export const MEDICAL_PARTS_405 = {
  'simple-prosthetic-heart':part('Cœur prothétique',['heart'],.8,2000,4,229.5),
  'cochlear-implant':part('Implant cochléaire',['left-ear','right-ear'],.65,1000,4,220),
  'power-claw':part('Griffe motorisée',['left-hand','right-hand'],1,4000,4,386),
  joywire:part('Fil de joie',['brain'],1,1000,5,220),
  painstopper:part('Inhibiteur de douleur',['brain'],1,1000,5,220),
  'death-acidifier':part('Implant de dissolution',['torso'],1,1000,5,400),
  heart:part('Cœur',['heart'],1,1000,8,1200),
  lung:part('Poumon',['left-lung','right-lung'],1,1000,5,1000),
  kidney:part('Rein',['left-kidney','right-kidney'],1,1000,5,900),
  liver:part('Foie',['liver'],1,2000,5,1200)
} as const;
export type MedicalPart405 = keyof typeof MEDICAL_PARTS_405;
export type Organ405 = 'heart'|'lung'|'kidney'|'liver';
export const isMedicalPart405=(value:unknown):value is MedicalPart405=>typeof value==='string'&&Object.hasOwn(MEDICAL_PARTS_405,value);
export const medicalPartAvailable405=(value:unknown,version:number):value is MedicalPart405=>
  isMedicalPart405(value)&&version>=(value==='death-acidifier'?DEATH_ACIDIFIER_SCHEMA_418:405);
export const isOrgan405=(value:unknown):value is Organ405=>value==='heart'||value==='lung'||value==='kidney'||value==='liver';
export const isNonReplacingImplant405=(value:unknown):value is 'joywire'|'painstopper'|'death-acidifier'=>
  value==='joywire'||value==='painstopper'||value==='death-acidifier';
export const MEDICAL_RECIPES_405=['make-simple-prosthetic-heart','make-cochlear-implant'] as const;
export const isMedicalRecipe405=(value:unknown):value is typeof MEDICAL_RECIPES_405[number]=>value==='make-simple-prosthetic-heart'||value==='make-cochlear-implant';
export type OrganSite405='heart'|'liver'|'left-kidney'|'right-kidney'|'left-lung'|'right-lung';
export function organForSite405(site:unknown):Organ405|undefined {
  switch(site){
    case 'heart':case 'liver':return site;
    case 'left-lung':case 'right-lung':return 'lung';
    case 'left-kidney':case 'right-kidney':return 'kidney';
    default:return undefined;
  }
}
export const MEDICAL_ITEMS_405=Object.keys(MEDICAL_PARTS_405) as MedicalPart405[];
