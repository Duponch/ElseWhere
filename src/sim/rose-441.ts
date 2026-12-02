import type {World,CommandResult} from './types.ts';
/** Core4871 Plants_Cultivated_Decorative.xml, Plant_Rose. */
export const ROSE_441=Object.freeze({label:'Rosier',beauty:14,maxHitPoints:85,sowWorkCore:750,minGlow:.3,growDays:1.5,lifespanDays:7.5,growCoreTicks:90000,lifespanCoreTicks:450000,dyingDamagePerCoreTick:.005,minFertility:.7,sensitivity:1,nutrition:.05});
export type FlowerPotPlantCommand441={type:'flower-pot-plant';structureId:number;species:'daylily'|'rose'};
export function applyFlowerPotPlant441(w:World,c:FlowerPotPlantCommand441):CommandResult {
 if(w.schemaVersion<441||!Number.isSafeInteger(c.structureId)||!['daylily','rose'].includes(c.species)||Object.keys(c).some(k=>!['type','structureId','species'].includes(k)))return {ok:false,code:'invalid-command',reason:'Fleur à semer invalide.'};
 const pot=w.structures.find(s=>s.id===c.structureId&&s.kind==='flower-pot');if(!pot?.flower)return {ok:false,code:'missing-target',reason:'Pot de fleurs introuvable.'};
 const {selectedSpecies:_,...state}=pot.flower;pot.flower={...state,...c.species==='rose'?{selectedSpecies:'rose' as const}:{}};
 for(const p of w.pawns)p.planCooldown=0;
 return {ok:true};
}

/** A decorative flower never carries a manufactured harvest stock. */
export const validRoseResource441=(r:Pick<import('./types.ts').Resource,'kind'|'amount'>,version:number):boolean=>r.kind!=='rose'||version>=441&&r.amount===0;
