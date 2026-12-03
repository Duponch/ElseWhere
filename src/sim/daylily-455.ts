/** Mechanical facts from Core4871 Plant_Daylily and PlantBase. Ground plants
 * are Resources; the existing pot retains its independent historical owner. */
export const DAYLILY_455=Object.freeze({
 label:'Hémérocalle',beauty:18,maxHitPoints:85,nutrition:.05,sowWorkCore:540,
 harvestWorkCore:200,minGlow:.3,growDays:1.5,lifespanDays:4.5,
 lifespanMultiplier:3,minFertility:.7,sensitivity:1,afterHarvest:0,yield:0,
});
export const validDaylilyResource455=(r:Pick<import('./types.ts').Resource,'kind'|'amount'|'species'>,version:number):boolean=>
 r.kind!=='daylily'||version>=455&&r.amount===0&&r.species===undefined;
export const daylilyHelp455='Hémérocalle décorative : beauté 18 dès le semis, aucune récolte. Semis 54 ticks nominaux ; croissance 1,5 jour pondéré et durée de vie 4,5 jours. Fertilité minimale 70 %, lumière minimale 30 %. Sol ou pot de fleurs, sans hydroponie.';
