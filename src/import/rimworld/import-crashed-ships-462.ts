import type {ImportContext} from './convert.ts';
import {readThing,type RwsThing} from './rws-save.ts';
import {at,items,num,text} from './xml.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {actualMechanicalBirthFaction259} from '../../sim/mechanoid-world-faction-259.ts';
import {isCrashedShipKind462,type ActualCrashedShip462,type CrashedShipIncoming462,type CrashedShipKind462} from '../../sim/crashed-ship-state-462.ts';
import {placeRwsFootprint} from './local-coordinates.ts';
import type {Structure} from '../../sim/types.ts';

const droneLevels:Readonly<Record<string,2|3|4|5>>={BadLow:2,BadMedium:3,BadHigh:4,BadExtreme:5};
const sourceParts:Readonly<Partial<Record<string,CrashedShipKind462>>>={DefoliatorShipPart:'defoliator-ship-part',PsychicDronerShipPart:'psychic-droner-ship-part'};

export function importRwsCrashedShipIncoming462(ctx:ImportContext,source:RwsThing):boolean {
  if(source.def!=='CrashedShipPartIncoming')return false;
  const {w,notes}=ctx,now=effectiveCore297(w),faction=actualMechanicalBirthFaction259(w.worldFactions);
  notes.countBefore('buildings');
  const reject=(reason:string)=>{notes.def('buildings',source.def,'dropped',undefined,reason,1,'model');return true;};
  const contents=items(at(source.node,'innerContainer/innerList'));
  if(contents.length!==1||!source.pos)return reject('La coque originale en chute est introuvable.');
  const payload=readThing(contents[0]!),kind=Object.hasOwn(sourceParts,payload.def)?sourceParts[payload.def]:undefined;
  if(w.schemaVersion<462||!kind||!faction||!payload.faction||ctx.factionIds?.get(payload.faction)!==faction.factionId)
    return reject('La définition ou la faction de la coque en chute n’est pas représentée.');
  const left=num(source.node,'ticksToImpact'),age=num(source.node,'ageTicks')??0,roofHit=text(source.node,'hasHitRoof')==='True';
  const placed=placeRwsFootprint(ctx.coordinates,kind,source.pos,source.rot,[6,3]);
  const total=Number(left)+age,born=now-age;
  if(!placed||!Number.isSafeInteger(left)||left===undefined||left<1||!Number.isSafeInteger(age)||born<0||total<60||total>120||roofHit&&left>15||text(source.node,'hasImpacted')==='True'||text(source.node,'hasLeftMap')==='True'||w.crashedShipIncoming462?.some(p=>p.kind===kind))
    return reject('L’emprise ou les phases de chute enregistrées sont incompatibles.');
  if(text(payload.node,'siteLink')||items(payload.node,'questTags').length||!Number.isSafeInteger(w.nextId+2))
    return reject('Les liens de site ou de quête de cette coque dépassent le modèle local.');
  const gender=text(payload.node,'gender'),initialLevel=droneLevels[text(payload.node,'droneLevel')??''];
  if(kind==='psychic-droner-ship-part'&&(gender!=='Male'&&gender!=='Female'||initialLevel!==2))
    return reject('Le genre visé ou le niveau initial de l’onde n’est pas lisible.');
  const part:ActualCrashedShip462={
    id:w.nextId+1,kind,x:placed.x,z:placed.z,orientation:0,footprint:'standard',factionId:faction.factionId,
    crashedShip462:kind==='defoliator-ship-part'?{revision:1,kind:'defoliator',landedAtCore:born,ageCore:0,ageAtCore:born,nextHarmCore:born+1}
      :{revision:1,kind:'psychic',landedAtCore:born,gender:gender==='Male'?'male':'female',level:2,nextIncreaseCore:born+150000,nextPulseCore:born+60000},
  };
  if(payload.hp!==undefined&&payload.hp>0&&payload.hp<1200)part.damage=1200-payload.hp;
  const incoming:CrashedShipIncoming462={revision:1,id:w.nextId,bornAtCore:born,impactCore:now+left,partId:part.id,kind,cell:{x:part.x,z:part.z},part,defenders:[],pods:[],sourcePodOwnersElsewhere:true,...roofHit?{partRoofHit:true}:{}};
  w.nextId+=2;
  (w.crashedShipIncoming462??=[]).push(incoming);
  w.shipCrashHistory462??={};
  if(source.id)ctx.thingIds.set(source.id,incoming.id);
  if(payload.id)ctx.thingIds.set(payload.id,part.id);
  notes.countAfter('buildings');
  notes.def('buildings',source.def,'adapted',kind,'Coque et échéance conservées. Les capsules séparées ne fournissent pas, sur la coque, leur ordre de défense.');
  return true;
}

/** Source faction and the serialized comp clocks belong to the original hull.
 * The engine has a separate owner for each active wave of arriving defenders. */
export function admitRwsCrashedShip462(ctx:ImportContext,source:RwsThing,structure:Structure):boolean {
  if(!isCrashedShipKind462(structure.kind))return true;
  const {w,notes}=ctx,now=effectiveCore297(w),faction=actualMechanicalBirthFaction259(w.worldFactions);
  const refuse=(reason:string)=>{
    notes.def('buildings',source.def,'dropped',structure.kind,reason,1,'model');
    return false;
  };
  if(w.schemaVersion<462||!faction||!source.faction||ctx.factionIds?.get(source.faction)!==faction.factionId)
    return refuse('La faction mécanoïde de ce fragment doit être identifiée dans la sauvegarde.');
  if(text(source.node,'siteLink')||items(source.node,'questTags').length)
    return refuse('Les liens de site ou de quête de ce fragment sortent du modèle local.');
  if(structure.kind==='defoliator-ship-part'){
    const age=num(source.node,'plantHarmAge')??0,left=num(source.node,'ticksToPlantHarm')??0;
    if(!Number.isSafeInteger(age)||age<0||!Number.isSafeInteger(left)||left<0||!Number.isSafeInteger(now+Math.max(1,left)))
      return refuse('Les compteurs de défoliation source sont invalides.');
    structure.crashedShip462={revision:1,kind:'defoliator',landedAtCore:Math.max(0,now-age),ageCore:age,ageAtCore:now,nextHarmCore:now+Math.max(1,left)};
  }else{
    const gender=text(source.node,'gender'),level=droneLevels[text(source.node,'droneLevel')??''];
    const left=num(source.node,'ticksToIncreaseDroneLevel')??0,pulse=num(source.node,'ticksToInsanityPulse')??0;
    if((gender!=='Male'&&gender!=='Female')||level===undefined||!Number.isSafeInteger(left)||left<0||left>150000||!Number.isSafeInteger(pulse)||pulse<0||pulse>150000||!Number.isSafeInteger(now+Math.max(1,left,pulse)))
      return refuse('Le genre visé, le niveau ou le délai psychique source sont invalides.');
    structure.crashedShip462={revision:1,kind:'psychic',landedAtCore:now,gender:gender==='Male'?'male':'female',level,nextIncreaseCore:now+Math.max(1,left),nextPulseCore:now+Math.max(1,pulse)};
  }
  structure.factionId=faction.factionId;
  // An admitted hull can be active even if the RWS omitted the last incident.
  w.shipCrashHistory462??={};
  return true;
}
