import {isArchotechPart411} from './archotech-parts-411.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import { BODY_PARTS,type BodyPartId } from './body-definition.ts';
import type { MedicalRecord } from './injury-types.ts';
import type { ArtificialPart,ArtificialPartKind,ArtificialPartSite,WoodenPartKind,WoodenPartSite } from './artificial-parts-types.ts';
import {isNonReplacingImplant405,isMedicalPart405,medicalPartAvailable405} from './medical-parts-405.ts';
import {PROSTHETIC_DEFINITIONS_273,isBionicItem383,isProstheticItem273} from './prosthetic-content-273.ts';

/** Work is in Core units, shared with SurgeryTask.progress (ten per local tick
 * at neutral speed). Wooden parts are made directly from one physical log. */
export const WOODEN_PARTS:Readonly<Record<WoodenPartKind,{label:string;sites:readonly WoodenPartSite[];efficiency:number;work:number;medicineSkill:number}>>=Object.freeze({
  'peg-leg':{label:'Jambe de bois',sites:['left-leg','right-leg'],efficiency:.6,work:1500,medicineSkill:3},
  'wooden-hand':{label:'Main en bois',sites:['left-hand','right-hand'],efficiency:.6,work:1500,medicineSkill:3},
  'wooden-foot':{label:'Pied en bois',sites:['left-foot','right-foot'],efficiency:.8,work:1000,medicineSkill:3},
});
export const isWoodenPartKind=(value:unknown):value is WoodenPartKind=>typeof value==='string'&&Object.hasOwn(WOODEN_PARTS,value);
export const isWoodenPartSite=(value:unknown):value is WoodenPartSite=>typeof value==='string'&&['left-leg','right-leg','left-hand','right-hand','left-foot','right-foot'].includes(value);
/** Core InstallDenture (SurgeryInstallBodyPartArtificialBase, Medieval file): work
 * 1500, Medicine 3, the jaw, partEfficiency 0.8. Its ingredients are only the two
 * inherited medicines, and the Denture hediff spawns nothing when removed. */
export const DENTURE_SCHEMA_555=555;
export const DENTURE_555=Object.freeze({label:'Dentier',sites:Object.freeze(['jaw'] as const),efficiency:.8,work:1500,medicineSkill:3});
export const ARTIFICIAL_PARTS:Readonly<Record<ArtificialPartKind,{label:string;sites:readonly ArtificialPartSite[];efficiency:number;work:number;medicineSkill:number}>>=Object.freeze({...WOODEN_PARTS,denture:DENTURE_555,...PROSTHETIC_DEFINITIONS_273});
export const isArtificialPartKind=(value:unknown):value is ArtificialPartKind=>isWoodenPartKind(value)||value==='denture'||isProstheticItem273(value);
const addedSites=new Set<unknown>(['left-shoulder','right-shoulder','left-eye','right-eye','left-ear','right-ear','heart','brain','left-lung','right-lung','left-kidney','right-kidney','liver','spine','stomach','jaw','tongue','torso']);
export const isArtificialPartSite=(value:unknown):value is ArtificialPartSite=>isWoodenPartSite(value)||addedSites.has(value);
export const artificialPartAvailable273=(kind:unknown,version:number):kind is ArtificialPartKind=>isWoodenPartKind(kind)?version>=210:kind==='denture'?version>=DENTURE_SCHEMA_555:isArchotechPart411(kind)?version>=411:isMedicalPart405(kind)?medicalPartAvailable405(kind,version):isBionicItem383(kind)?version>=383:isProstheticItem273(kind)&&isSchema273OrLater(version);
/** The part item consumed with the two medicines; none for the denture. */
export const artificialPartIngredient273=(kind:ArtificialPartKind):'wood'|import('./prosthetic-content-273.ts').ProstheticItem273|undefined=>isProstheticItem273(kind)?kind:kind==='denture'?undefined:'wood';
/** French preparation line shared by both inspectors. */
export const artificialPartPreparation555=(kind:ArtificialPartKind,itemLabel:(item:'wood'|import('./prosthetic-content-273.ts').ProstheticItem273)=>string):string=>{const item=artificialPartIngredient273(kind);return `${item?`1 ${itemLabel(item).toLocaleLowerCase('fr-FR')} + `:''}2 médicaments du même type autorisé`;};
/** Used only at actual disease/ingestion decisions and replacement events. */
export const hasBionicPart383=(record:Pick<MedicalRecord,'artificialParts'>|undefined,kind:import('./prosthetic-content-273.ts').BionicItem383):boolean=>record?.artificialParts?.some(p=>p.kind===kind)===true;
export const bionicFoodPoisonFactor383=(record:Pick<MedicalRecord,'artificialParts'>|undefined):number=>hasBionicPart383(record,'bionic-stomach')?.5:1;
/** Nearest added root, including the root itself. Children remain anatomically
 * missing: capacity workers alone substitute their artificial ancestor. */
export function artificialPartCovering(record:Pick<MedicalRecord,'body'|'artificialParts'>,part:BodyPartId):ArtificialPart|undefined {
  if(record.body!==undefined||!record.artificialParts?.length)return;
  for(let id:BodyPartId|null=part;id!==null;id=BODY_PARTS[id]?.parent??null){
    const added=record.artificialParts.find(p=>p.part===id&&!isNonReplacingImplant405(p.kind));if(added)return added;
  }
}
export const artificialPartEfficiencies=(record:Pick<MedicalRecord,'artificialParts'>):{part:BodyPartId;efficiency:number}[]|undefined=>
  record.artificialParts?.flatMap(p=>isNonReplacingImplant405(p.kind)?[]:[{part:p.part,efficiency:ARTIFICIAL_PARTS[p.kind].efficiency}]);
export const hasMedicalImplant405=(record:Pick<MedicalRecord,'artificialParts'>|undefined,kind:'joywire'|'painstopper'):boolean=>
  record?.artificialParts?.some(p=>p.kind===kind)===true;
