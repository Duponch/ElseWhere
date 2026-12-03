import {EXCISE_CARCINOMA_460,excisableCarcinomas460,exciseCarcinomaMedicine460} from '../../sim/excise-carcinoma-460.ts';
import {GENERAL_REMOVAL_459} from '../../sim/general-removal-459.ts';
import {medicineAllowed} from '../../sim/medicine-rules.ts';
import {pileById} from '../../sim/pile-identity-directory.ts';
import type {MedicineItem} from '../../sim/medicine-rules.ts';
import type {SurgicalIngredient,SurgeryRequest} from '../../sim/surgery-state.ts';
import type {ImportContext} from './convert.ts';
import type {ImportedMedicalBill458} from './import-medical-bills-458.ts';
import {referencedThingId} from './rws-save.ts';
import {num,text,type XmlNode} from './xml.ts';

type RemovalFront={
 request:Omit<SurgeryRequest,'requestedAt'>;
 work:number;
 acceptsMedicine:(item:MedicineItem)=>boolean;
};

/** Leave recipe-wide permissions to the native doctor and patient. A narrower
 * source choice cannot be replaced by the recipe's defaults during admission. */
export function medicalRemovalFront460(candidate:ImportedMedicalBill458):RemovalFront|{reason:string}|undefined {
 const {recipe,patient,part,allowedMedicine}=candidate;
 if(recipe!=='RemoveBodyPart'&&recipe!==EXCISE_CARCINOMA_460.recipe)return;
 if(!part)return {reason:'La facture de retrait ne désigne aucune partie anatomique identifiable.'};
 if(recipe==='RemoveBodyPart'){
  if(allowedMedicine&&allowedMedicine.length!==3)return {reason:'Le filtre particulier de médicaments du retrait ne peut pas être conservé.'};
  return {request:{part,removePart459:true},work:GENERAL_REMOVAL_459.workCore,acceptsMedicine:()=>true};
 }
 if(allowedMedicine&&(!allowedMedicine.includes('medicine')||!allowedMedicine.includes('glitterworld-medicine')))return {reason:'Le filtre particulier de médicaments de l’exérèse ne peut pas être conservé.'};
 const carcinoma=patient.health&&excisableCarcinomas460(patient.health).find(c=>c.part===part);
 if(!carcinoma)return {reason:'Le carcinome de cette partie n’est plus présent dans le dossier du patient.'};
 return {request:{part,exciseCarcinoma460:{conditionId:carcinoma.id}},work:EXCISE_CARCINOMA_460.work,acceptsMedicine:exciseCarcinomaMedicine460};
}

/** Match Core's actual staged compounds, including mixed medical potencies.
 * The surgery owner will separately admit physical bedside and reservations. */
export function readPlacedExcisionDoses460(ctx:ImportContext,candidate:ImportedMedicalBill458,placed:readonly XmlNode[]):SurgicalIngredient[]|undefined {
 const ingredients:SurgicalIngredient[]=[],seen=new Set<number>();
 let doses=0;
 for(const item of placed){
  const count=num(item,'count'),source=referencedThingId(text(item,'thing')??'');
  if(!Number.isSafeInteger(count)||count!<1||!source)return;
  const id=ctx.thingIds.get(source),pile=id===undefined?undefined:pileById(ctx.w,id);
  if(!pile||seen.has(pile.id)||pile.kind!=='medicine'||pile.owner.type!=='ground'||pile.quantity<count!
    ||!exciseCarcinomaMedicine460(pile.item)||!medicineAllowed(candidate.patient,pile.item))return;
  seen.add(pile.id);doses+=count!;
  ingredients.push({pileId:pile.id,item:pile.item,quantity:count!,stage:'placed',cell:{x:pile.owner.x,z:pile.owner.z}});
 }
 if(doses===EXCISE_CARCINOMA_460.doses-1)return ingredients;
}
