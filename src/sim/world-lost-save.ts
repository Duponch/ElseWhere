import {validGuiltField613} from './guilt-613.ts';
import {validRaiderDrugFields574} from './raider-gear-574.ts';
import {heldPawnLaterKeys565} from './held-pawn-keys-565.ts';
import {validCoreGestation399} from './animal-gestation-399.ts';
import {validAnimalParents} from './animal-parentage-399.ts';
import {isResistanceKindAt334,resistanceBounds334} from './prisoner-resistance-334.ts';
import {isMoodBasics345} from './room-size-need-345.ts';
import {isOutdoors359} from './outdoors-need-359.ts';import {isInspirations360} from './inspirations-360.ts';import {isTraitLinks362} from './trait-links-362.ts';
import {isFinishFrameSchema301} from './wall-frame-kind-301.ts';
import {hasPartyMemoryField292} from './party-memories-292.ts';
import {isSchema299OrLater} from './schema-compatibility-257.ts';
import {isSchema287OrLater} from './schema-compatibility-257.ts';
import {validAnimalAreaField287} from './animal-area-save-287.ts';
import {animalThermalFields466} from './animal-thermal-v466.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import {hasCoupleFields285} from './couple-owner-save-285.ts';
import {validCouplePawnContext285} from './couple-save-285.ts';
import {isSchema263OrLater} from '../sim/schema-compatibility-257.ts';
import {validCaravanRestField266} from './caravan-rest-state-266.ts';
import {targetBuilding263} from './world-target-building-263.ts';
import {validWorldAffiliationForeignKeys259} from './world-affiliation-259.ts';
import {validateGroupPackedComponents258} from './group-packed-components-258.ts';
import {validHiveRuntimeFields256} from './cave-hive-runtime-save-256.ts';
import {validDetachedHiveInsect256} from './cave-hive-save-256.ts';
import {validToxicBuildupTransport256} from './toxic-buildup-save-256.ts';
import {validAnimalMindFields256} from './animal-condition-mental-state-256.ts';
import {validArrivalRotation256} from './arrival-rotation-256.ts';
import {validAnimalAgeCoreRemainder256} from './initial-animal-age-owner-256.ts';
import {validRetainedCorpseDamage256} from './retained-corpse-damage-256.ts';
import {validHumanBodyShape} from './burial-save.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import {validAnimalClinicalOwner256} from './animal-clinical-age-v256.ts';
import {validAnimalEggState256} from './animal-egg-save-v256.ts';
import {animalMechanicalReadiness256} from './animal-readiness-v256.ts';
import {validPawnMapAreaBindings} from './pawn-map-areas.ts';
import {validBillSettings} from './cooking-bills.ts';
import {stationRecipe,stationAccepts} from './production-recipes.ts';
import {isFurnitureQuality} from './furniture-stats.ts';
import {validateFlowerPotState} from './flower-pot.ts';
import {structureMaxHp} from './thing-damage-rules.ts';
import type {CampaignState,AbandonedMapContents,AbandonedWorldPawn} from './world-map-state.ts';
import type {Pawn,World,MaterialPile} from './types.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import {validGroupMapContext} from './world-map-context-save.ts';
import {validateDetachedPawnRecordShape} from './pawn-record-save.ts';
import {sleepClamorKeys545} from './sleep-clamor-state-545.ts';
import {validatePawnHealthRecord} from './health-save.ts';
import {validChemicalDesire392} from './chemical-desire-392.ts';
import {validColonyOptimism392} from './colony-optimism-392.ts';
import {validatePileRecordShape} from './material-record-save.ts';
import {validatePackedFurnitureRecords} from './furniture-transfer-save.ts';
import {validateRecreationRecordShape} from './recreation-save.ts';
import {validateHumanSocial} from './social-save.ts';
import {validHumanBereavement} from './bereavement-save.ts';
import {validMentalShape} from './mental-save.ts';
import {validSchedule} from './schedule.ts';
import {captureLostOwners} from './world-lost-owners.ts';
import {validDetachedDomesticAnimal} from './domestic-save.ts';
import {validateMedicalRecord} from './injury-validation.ts';
import {medicalStatus} from './injury-state.ts';
import {animalSpecies,isAnimalSpeciesInVersion} from './animal-species.ts';
import {adultAgeTicks,gestationTicks,animalNutritionMax} from './animal-life.ts';
import {validCorpseRot} from './corpse-save.ts';
import {APPAREL_POLICY_INTERVAL} from './apparel-renewal.ts';
import {conflictsWith,isApparelItem} from './apparel-rules.ts';
import {validFilthFeet} from './filth-save.ts';
import {pileMaxHp} from './thing-damage-rules.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {isPerishable,ROT_DAYS,ticksUntilRot} from './food-preservation.ts';
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const keys=(v:Record<string,unknown>,required:string[],optional:string[]=[])=>required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
const dense=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&v.length<=max&&Reflect.ownKeys(v).length===v.length+1&&Array.from({length:v.length},(_,i)=>Object.hasOwn(v,i)&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,String(i))!,'value')).every(Boolean);
/** Descriptor admission precedes every nested getter and domain reader. */
function plain(v:unknown,budget:{left:number},depth=0):boolean {if(--budget.left<0||depth>28)return false;if(v===null)return true;if(typeof v!=='object')return ['undefined','string','boolean'].includes(typeof v)||typeof v==='number'&&Number.isFinite(v);if(Array.isArray(v))return dense(v,1000000)&&v.every(x=>plain(x,budget,depth+1));return obj(v)&&Object.values(v).every(x=>plain(x,budget,depth+1));}
const requiredPawn=['id','name','x','z','skills','orders','recreation','foodPolicyId','schedule','restZeroTicks','collapsePending','hunger','rest','mood','comfort','beauty','memories','jobId','haul','cooking','need','bedId','needCooldown','state','priorities','path','moveCooldown','planCooldown'];
const passivePawn=['partyMemories292','coupleClock285','coupleMemories285','age','appearance','roomMemories','filthFeet','recruitment','social','bereavement','familyBereavement','romanceMemories','deathThoughts','traits','background','mental','faction','hostilityResponse','careDisabled','medicalCare','selfTend','health','apparelPolicyId','apparelAutomation','nextApparelCheckAt','deniedJoining','originQuestId','podRescue','motion','lastAttack','meleeThreat','disturbance','droppedWeaponId','allowedAreaId','visitor','prisoner','raid','body','interruptedCargo','mapAreas'];
function guestValid(g:AbandonedWorldPawn['guest'],tick:number,nextId:number,version:number):boolean {
 if(!g)return true;const p=g.prisoner;
 if(p){if(!obj(p)||!keys(p,['capturedAt','initialResistance','resistance','mode','chatDay','chatCount','rng'],['lastChatTick','releasedAt','breakout',...(version>=334?['kind334']:[])])||!int(p.capturedAt,0,tick)||p.kind334!==undefined&&!isResistanceKindAt334(p.kind334,version)||!int(p.initialResistance,...resistanceBounds334(p.kind334))||!finite(p.resistance,0,p.initialResistance)||!['maintain','reduce','recruit','release',...(version>=364?['execute']:[])].includes(p.mode)||!int(p.chatDay,0,Math.floor(tick/6000))||p.chatDay!==Math.floor(tick/6000)||!int(p.chatCount,0,2)||!int(p.rng,1,0xffffffff)||p.lastChatTick!==undefined&&!int(p.lastChatTick,p.capturedAt,tick)||p.chatCount>0&&p.lastChatTick===undefined||p.releasedAt!==undefined&&(!int(p.releasedAt,p.capturedAt,tick)||p.mode!=='release'))return false;const b=p.breakout;if(b!==undefined&&(!obj(b)||!keys(b,['rng'],['lastAt'])||!int(b.rng,1,0xffffffff)||b.lastAt!==undefined&&!int(b.lastAt,p.capturedAt,tick)))return false;}
 const v=g.visitor;if(v&&(!obj(v)||!keys(v,['group','role','phase','goal','personalFoodIds'],['merchantKind','medicalGuestAt'])||!int(v.group,1)||!['traveler','visitor','trader'].includes(v.role)||!['arriving','staying','leaving'].includes(v.phase)||v.goal!==null||!dense(v.personalFoodIds,8)||!v.personalFoodIds.every(id=>int(id,1,nextId-1))||new Set(v.personalFoodIds).size!==v.personalFoodIds.length||v.merchantKind!==undefined&&(v.merchantKind!=='exotic'||v.role!=='trader')||v.medicalGuestAt!==undefined&&!int(v.medicalGuestAt,0,tick)))return false;
 const pod=g.podRescue;if(pod&&(!obj(pod)||!keys(pod,['incidentId'],['admittedAt'])||!int(pod.incidentId,1,32)||pod.admittedAt!==undefined&&!int(pod.admittedAt,0,tick)))return false;
 const raid=g.raid;return !raid||obj(raid)&&keys(raid,['group','exiting','goal'],version>=334?['kind334']:[])&&int(raid.group,1)&&typeof raid.exiting==='boolean'&&raid.goal===null&&(raid.kind334===undefined||isResistanceKindAt334(raid.kind334,version));
}
const forbiddenPawn=['openCasket','allowedAreaId','allowedAreaReturn','bedSlot','priorityWork','transitExit','draft','flee','bombRefuge','tactics','melee','shooting','stagger','stun','meleeThreat','equipmentDropPending','droppedWeaponId','surgeryRequest','burning','filthFeet','visitor','prisoner','podRescue','raid','rescue','animalRescue','tend','feed','surgery','ward','trade','orbitalTrade','deepWork','research','hunting','animalHandling','animalCare','animalFeed','burial','cleaning','firefighting','heatRefuge','equipmentTask','medicalSleep'];
const animalKeys=['id','species','sex','x','z','food','rest','state','path','nextDecision','health','corpseRot','domestic','ageTicks','parents','pregnancy','manhunter'];
/** Shape only, with true personal clock. No terrain, pathfinder, climate generation or passive advance. */
function validAnimal(a:unknown,archive:AbandonedMapContents,nextId:number,version:number,clock=archive.removedAt):boolean {
 if(!obj(a)||!validAnimalAreaField287(a,version,nextId)||!validDetachedHiveInsect256(a,version,nextId)||!validHiveRuntimeFields256(a,version,clock,nextId)||!validAnimalMindFields256(a,version,clock,archive.context.width,archive.context.height,false)||!validArrivalRotation256(a,version)||!validAnimalAgeCoreRemainder256(a,version,clock)||Object.hasOwn(a,'caravanCarrySick')&&(version<256||typeof a.caravanCarrySick!=='boolean')||!keys(a,['id','species','sex','x','z','food','rest','state','path','nextDecision','ageTicks'],[...animalKeys,...(version>=256?['corpseDamage','eggLayer','mapBed','ageCoreRemainder','caravanCarrySick','growthTracker','arrivalRotation','wander','confusion','hive','hiveThink']:[]),...(version>=266?['caravanRest']:[]),...(isSchema287OrLater(version)?['animalMapAreas287','filthFeet']:[])])||!int(a.id,1,nextId-1)||!isAnimalSpeciesInVersion(a.species,version)||!int(a.x,0,archive.context.width-1)||!int(a.z,0,archive.context.height-1)||!['female','male'].includes(String(a.sex))||!finite(a.food,0,a.growthTracker?animalNutritionMax(a as unknown as import('./wildlife-state.ts').WildAnimal):animalSpecies(a.species).nutrition)||!finite(a.rest,0,1)||!['idle','downed','dead'].includes(String(a.state))||!dense(a.path,0)||!int(a.nextDecision,0,clock+100)||!int(a.ageTicks))return false;
 const feet=Object.getOwnPropertyDescriptor(a,'filthFeet');
 if((feet||'filthFeet'in a)&&(!isSchema287OrLater(version)||!feet?.enumerable||!Object.hasOwn(feet,'value')||!validFilthFeet(feet.value,version)))return false;
 const animal=a as unknown as import('./wildlife-state.ts').WildAnimal,h=animal.health;if(!validToxicBuildupTransport256(animal,version,clock))return false;if(a.health!==undefined&&!obj(a.health))return false;
 if(!validRetainedCorpseDamage256(animal,version)||!validAnimalEggState256(animal,version,{width:archive.context.width,height:archive.context.height,nextId,tick:clock}))return false;
 if(h&&Object.hasOwn(h,'animalBirthTick')&&!isAnimalSpecies256(animal.species)&&!animal.growthTracker)return false;
 if(isAnimalSpecies256(animal.species)&&!animalMechanicalReadiness256(animal.species).ok||h&&!validAnimalClinicalOwner256(h,animal.species,animal.ageTicks,clock))return false;
 if(h?.cryptosleepSickness?.vomit)return false;
 const thermal=animalThermalFields466(animal,version),medicalClock=h?(isSchema287OrLater(version)?medicalCivilTick271(h):h.tick):clock;
 if(h&&(validateMedicalRecord(h,true,true,thermal.heat,thermal.cold,true,true,true,true,true,true,true,version)!==null||h.body!==animal.species||(h.death?medicalClock>clock:medicalClock!==clock)||(medicalStatus(h)==='mobile'?['downed','dead'].includes(animal.state):animal.state!==medicalStatus(h))))return false;
 if(!validCaravanRestField266(a,version,Math.min(clock,h?.death?.tick??clock)))return false;
 if(!h&&['downed','dead'].includes(animal.state)||!validDetachedDomesticAnimal(animal,clock,nextId,version))return false;
 if(a.corpseRot!==undefined&&(animal.state!=='dead'||!h?.death||!validCorpseRot(a.corpseRot,clock,h.death.tick,version,h)))return false;
 if(!validAnimalParents(a.parents,animal.id,version))return false;
 const pregnancy=a.pregnancy;if(pregnancy!==undefined&&(!obj(pregnancy)||!keys(pregnancy,['fatherId','progress'],['coreProgress399'])||!int(pregnancy.fatherId,1,nextId-1)||pregnancy.fatherId===animal.id||!int(pregnancy.progress,0,gestationTicks(animal.species,version))||!validCoreGestation399(pregnancy,gestationTicks(animal.species,version),version)||animal.sex!=='female'||animal.ageTicks<adultAgeTicks(animal.species)||animal.state==='dead'))return false;
 const m=a.manhunter;return m===undefined||obj(m)&&keys(m,['startedAtCore','rng','zeroRestTicks'],['exhausted'])&&int(m.startedAtCore,0,clock*10)&&int(m.rng,1,0xffffffff)&&int(m.zeroRestTicks,0,clock*10-m.startedAtCore+150)&&m.zeroRestTicks%150===0&&!animal.domestic&&animal.state==='idle'&&(m.exhausted===undefined||m.exhausted===true&&m.zeroRestTicks>1000&&animal.rest<.0001);
}
/** Only the compact format is admitted; the provisional full-map owner cannot be imported. */
export function validLostArchiveShape(value:unknown,tick:number,nextId:number,version=255,geography?:Pick<World,'planet'|'worldMaps'>):value is AbandonedMapContents {
 if(!plain(value,{left:Math.min(4000000,Math.max(20000,nextId*128))})||!obj(value)||!keys(value,['mapId','tile','removedAt','context','filthPresent','humans','animals','pods','lost'],(version===259||version===260||(version===261||(Number(version)===262||isSchema263OrLater(Number(version)))))?['lostColonistIds259']:[])||!int(value.mapId)||!int(value.tile)||!int(value.removedAt,0,tick)||!validGroupMapContext(value.context,value.removedAt,version,geography)||typeof value.filthPresent!=='boolean'||!dense(value.humans,nextId)||!dense(value.animals,nextId)||!dense(value.pods,nextId)||!obj(value.lost)||!keys(value.lost,['items','structures','resources','packed'])||!obj(value.lost.items)||!int(value.lost.structures)||!int(value.lost.resources)||!int(value.lost.packed)||Object.entries(value.lost.items).some(([item,quantity])=>!Object.hasOwn(ITEM_DEFINITIONS,item)||!int(quantity,1)))return false;
 for(const h of value.humans)if(!obj(h)||!keys(h,['id','name','kind','clock','items','packed'],['pawn','carriedById','podId','guest'])||!int(h.id,1,nextId-1)||typeof h.name!=='string'||!h.name.length||h.name.length>80||!['world-lost','starting-pod','visitor-departure','pod-departure','raid-departure','prison-departure',...(version>=378?['banished-departure']:[])].includes(String(h.kind))||!int(h.clock,0,value.removedAt)||h.kind==='world-lost'&&h.clock!==value.removedAt||!dense(h.items,nextId)||!dense(h.packed,nextId)||h.pawn!==undefined&&(!obj(h.pawn)||!keys(h.pawn,requiredPawn,[...passivePawn,...version>=378?['identity378']:[],...isMoodBasics345(version)?['roomSize345']:[],...isOutdoors359(version)?['outdoors359']:[],...isInspirations360(version)?['inspiration360']:[],...isTraitLinks362(version)?['indoors362']:[],...isFinishFrameSchema301(Number(version))?['jobTickDelta301']:[],...isSchema299OrLater(version)?['lastIngestAtCore299']:[],...sleepClamorKeys545(Number(version)),...heldPawnLaterKeys565(version),...version>=266?['caravanRest']:[],...version>=265?['drugPolicyId']:[],...(version===259||version===260||(version===261||(Number(version)===262||isSchema263OrLater(Number(version)))))?['worldAffiliation259','prisonerHistory259']:[],...version>=256?['mapBed','caravanCarrySick','arrivalRotation','hiveDefeats','nativeHuman']:[],...version>=392?['chemicalDesire392','colonyOptimism392']:[]])||h.pawn.id!==h.id||h.pawn.name!==h.name)||h.pawn===undefined&&!['raid-departure','prison-departure'].includes(String(h.kind))||h.carriedById!==undefined&&(!int(h.carriedById,1,nextId-1)||h.carriedById===h.id||h.kind!=='world-lost')||(h.kind==='starting-pod'?!int(h.podId,1,nextId-1):h.podId!==undefined)||h.guest!==undefined&&(!obj(h.guest)||!keys(h.guest,[],['prisoner','visitor','podRescue','raid'])||h.kind!=='world-lost'))return false;
 const receipt=Object.getOwnPropertyDescriptor(value,'lostColonistIds259');if(receipt&&((version!==259&&version!==260&&(version!==261&&(Number(version)!==262&&!isSchema263OrLater(Number(version)))))||!Object.hasOwn(receipt,'value')||!receipt.enumerable||!dense(receipt.value,nextId-1)||!receipt.value.length||receipt.value.some((id,i)=>!int(id,1,nextId-1)||Object.getOwnPropertyDescriptor(receipt.value,String(i))!.enumerable!==true)||new Set(receipt.value).size!==receipt.value.length||receipt.value.some(id=>(value.humans as AbandonedWorldPawn[]).some(h=>h.id===id))))return false;
 const archive=value as unknown as AbandonedMapContents;
 for(const h of archive.humans){
  const pawn=h.pawn;if(!pawn)continue;
  const record=pawn as unknown as Record<string,unknown>;
  if(version>=392&&(!validChemicalDesire392(record,version)||!validColonyOptimism392(record,version)))return false;
  if(!validRaiderDrugFields574(record,version,Number(h.clock)*10+9,nextId)||!validGuiltField613(record,version,Number(h.clock)))return false;
  if(!validHumanBodyShape(pawn.body,version,Number(h.clock),pawn.health))return false;
  if(pawn.body!==undefined){
   if(!obj(pawn.body)||pawn.state!=='dead'||!obj(pawn.health)||!obj(pawn.health.death)||!int(pawn.health.death.tick,0,Number(h.clock))||Number(pawn.body.observedAt)<pawn.health.death.tick)return false;
   if(version>=256&&pawn.body.lostAt!==undefined&&((h.items as unknown[]).length||(h.packed as unknown[]).length))return false;
  }
 }
 if(archive.humans.some(h=>h.kind==='starting-pod'&&!archive.pods.some(p=>p?.id===h.podId&&p.pawnId===h.id)))return false;
 for(const row of value.animals)if(!obj(row)||!keys(row,['animal'],['carriedById',...version>=256?['items','packed','clock']:[]])||['items','packed','clock'].some(k=>Object.hasOwn(row,k)&&(version<256||Object.getOwnPropertyDescriptor(row,k)!.enumerable!==true))||Object.hasOwn(row,'items')&&!dense(row.items,nextId)||Object.hasOwn(row,'packed')&&!dense(row.packed,nextId)||Object.hasOwn(row,'clock')&&(!Object.getOwnPropertyDescriptor(row,'clock')!.enumerable||!int(row.clock,0,archive.removedAt))||!validAnimal(row.animal,archive,nextId,version,Object.hasOwn(row,'clock')?Number(row.clock):archive.removedAt)||row.carriedById!==undefined&&!int(row.carriedById,1,nextId-1))return false;
 for(const pod of value.pods)if(!obj(pod)||!keys(pod,['id','pawnId','items'])||!int(pod.id,1,nextId-1)||!int(pod.pawnId,1,nextId-1)||!dense(pod.items,nextId)||!archive.humans.some(h=>h.id===pod.pawnId&&h.podId===pod.id))return false;

 return true;
}
export function validateLostArchives(root:CampaignState,known:ReadonlyMap<number,import('./relationship-state.ts').RelationshipPerson>,ids:Set<number>):string[] {
 const version=root.schemaVersion;
 const errors:string[]=[],capture=captureLostOwners(root),allKnown=new Map([...known,...capture.people]),humanIds=new Set(allKnown.keys());
 const add=(id:number)=>{if(!int(id,1,root.nextId-1)){errors.push('Invalid compact Thing identity.');return;}if(ids.has(id))errors.push('Duplicate compact campaign Thing identity.');ids.add(id);};
 const item=(pile:MaterialPile,a:AbandonedMapContents,clock:number,ownerId?:number,podId?:number)=>{add(pile.id);errors.push(...validatePileRecordShape(pile as unknown as Record<string,unknown>,{...a.context,tick:clock,nextId:root.nextId},version,clock));if(podId!==undefined?pile.owner.type!=='starting-pod'||pile.owner.podId!==podId:!('pawnId'in pile.owner)||pile.owner.pawnId!==ownerId||!['pawn','inventory','equipment','apparel'].includes(pile.owner.type))errors.push('Lost item has no actual compact holder.');if(pile.damage!==undefined&&(!int(pile.damage,1,pileMaxHp(pile,version)-1)||pile.apparel||pile.weapon))errors.push('Invalid compact item damage.');if(pile.innerResource)add(pile.innerResource.id);if(pile.kind!=='corpse'){const rot=pile.rot;if(isPerishable(pile.item)?!rot||!obj(rot)||!keys(rot,['progress','atTick'],['rate'])||!int(rot.atTick,0,clock)||!finite(rot.progress,0,ROT_DAYS[pile.item]*6000)||rot.progress>=ROT_DAYS[pile.item]*6000||rot.rate!==undefined&&!finite(rot.rate,0,1-Number.EPSILON)||ticksUntilRot(pile,clock)<=0:rot!==undefined)errors.push('Invalid compact food age.');}};
 const packed=(packs:readonly PackedFurniture[],a:AbandonedMapContents,clock:number,ownerId:number,inventoryOnly:boolean)=>{errors.push(...validateGroupPackedComponents258(root as World,packs,root.schemaVersion,clock));errors.push(...validatePackedFurnitureRecords(packs,{...a.context,tick:clock,nextId:root.nextId},root.schemaVersion,new Set()));for(const pack of packs){if(pack.owner.type==='ground'||pack.owner.pawnId!==ownerId||inventoryOnly&&pack.owner.type!=='inventory')errors.push('Lost furniture has no actual carrier.');add(pack.building.id);if(pack.minifiedId514!==undefined)add(pack.minifiedId514);const b=pack.building;if(!keys(b as unknown as Record<string,unknown>,['id','kind','x','z','orientation','footprint'],[...((root.schemaVersion>=256&&['urn','table','table-square','glow-pod'].includes(b.kind)||targetBuilding263(root,b))?['factionId',...b.kind==='glow-pod'?['glowPod']:[]]:[]),'vent','shelf','spikeTrap','deepDrill','deepScanner','emp','turret','breakdown','gatherSpot','pen','art','flower','quality','grave','heater','wind','prisoner','battery','cooler','damage','medical','power','door','material','bills','fuel']))errors.push('Unknown retained packed field.');if(['urn','table','table-square','glow-pod'].includes(b.kind)&&Object.hasOwn(b,'factionId')&&b.factionId!==null&&b.factionId!==root.worldFactions?.playerFactionId)errors.push('Retained ancient furniture faction is not the real player owner.');const quality=['bed',...root.schemaVersion>=256?['bedroll']:[],...root.schemaVersion>=363?['table-large','double-bedroll']:[],...root.schemaVersion>=365?['couch']:[],'hospital-bed','double-bed',...root.schemaVersion>=552?['royal-bed']:[],'table','stool','dining-chair','armchair','end-table','dresser','table-square','table-long','flower-pot','chess-table','small-sculpture','large-sculpture','grand-sculpture'].includes(b.kind);if(quality?!isFurnitureQuality(b.quality):b.quality!==undefined)errors.push('Invalid retained packed quality.');if(b.damage!==undefined&&!int(b.damage,1,structureMaxHp(b,version)-1))errors.push('Invalid retained packed damage.');if(b.gatherSpot!==undefined&&(!['table','table-square','table-long'].includes(b.kind)||typeof b.gatherSpot!=='boolean'))errors.push('Invalid retained gathering spot.');if(b.kind==='flower-pot'?(b.flower===undefined||validateFlowerPotState(b.flower,clock).length>0):b.flower!==undefined)errors.push('Invalid retained flower pot.');if(stationRecipe(b)?!Array.isArray(b.bills)||b.bills.length>64:b.bills!==undefined)errors.push('Invalid retained bills.');for(const bill of b.bills??[]){if(!stationAccepts(b,bill.recipe)||!validBillSettings(bill,bill.recipe,version))errors.push('Invalid retained bill settings.');add(bill.id);}for(const id of pack.building.shelf?.cells??[])add(id);}};
 for(const a of root.worldGroups!.abandonedContents){
  if(!validLostArchiveShape(a,root.tick,root.nextId,version,root)){errors.push('Invalid compact owner shape or future field.');continue;}
  const carriers=new Set<number>();for(const h of a.humans){add(h.id);if(h.carriedById!==undefined){if(carriers.has(h.carriedById)||!a.humans.some(c=>c.id===h.carriedById&&c.pawn&&c.kind==='world-lost'&&c.carriedById===undefined)||h.pawn?.state!=='downed')errors.push('Invalid compact Rescue holder.');carriers.add(h.carriedById);}
   const p=h.pawn;if(p){if((hasCoupleFields285(p)||hasPartyMemoryField292(p))&&!validCouplePawnContext285(p,{version,tick:h.clock,nextId:root.nextId,knownHumanIds:humanIds}))errors.push('Invalid compact couple clock or memory.');if(!validWorldAffiliationForeignKeys259(p,root.worldFactions))errors.push('Invalid compact actual faction/host foreign key.');if(!validPawnMapAreaBindings(p,root as World,false))errors.push('Invalid compact per-map area reference.');const c={...a.context,tick:h.clock,nextId:root.nextId,schemaVersion:root.schemaVersion};errors.push(...validateDetachedPawnRecordShape(p as unknown as Record<string,unknown>,c,version,h.clock),...validateRecreationRecordShape(p as unknown as Record<string,unknown>,version,h.clock),...validatePawnHealthRecord(p,c,!['world-lost','starting-pod'].includes(h.kind)),...validateHumanSocial(p,version,h.clock,humanIds,[]));if(!validMentalShape(p.mental,version,h.clock,c.width,c.height)||!validHumanBereavement(p.bereavement,p,version,h.clock,allKnown)||!validSchedule(p.schedule))errors.push('Invalid compact personal tracker.');if(p.filthFeet!==undefined&&!validFilthFeet(p.filthFeet,version))errors.push('Invalid carried filth.');if(!int(p.foodPolicyId,1,root.nextFoodPolicyId-1)||!int(p.restZeroTicks,0,4500)||typeof p.collapsePending!=='boolean'||p.collapsePending&&(p.rest>=.01||p.restZeroTicks<=100)||!obj(p.orders)||!keys(p.orders,['active','queue'])||!dense(p.orders.queue,0)||!int(p.apparelPolicyId??1,1)||((p.apparelPolicyId!==undefined||p.apparelAutomation!==undefined||p.nextApparelCheckAt!==undefined)&&(!int(p.apparelPolicyId,1,(root.nextApparelPolicyId??0)-1)||typeof p.apparelAutomation!=='boolean'||!int(p.nextApparelCheckAt,0,h.clock+APPAREL_POLICY_INTERVAL.max)))||!guestValid(h.guest,h.clock,root.nextId,version))errors.push('Invalid compact policy, guest history or need counter.');if(!int(p.x,0,c.width-1)||!int(p.z,0,c.height-1))errors.push('Invalid compact former position.');if(h.kind==='world-lost'&&(forbiddenPawn.some(k=>Object.hasOwn(p,k))||p.jobId!==null||p.haul!==null||p.cooking!==null||p.need!==null||p.bedId!==null||p.moveCooldown!==0||p.motion!==undefined||p.path.length||p.orders.active!==null||p.orders.queue.length||p.recreation.task!==null))errors.push('Detached Pawn retains local work or placement.');}
   for(const i of h.items)item(i,a,h.clock,h.id);const worn:MaterialPile[]=[];for(const i of h.items)if(i.owner.type==='apparel'){if(!isApparelItem(i.item)||!i.apparel||i.apparel.forbidden||worn.some(other=>conflictsWith(other,i)))errors.push('Invalid compact worn apparel.');worn.push(i);}const equip=h.items.filter(i=>i.owner.type==='equipment');if(equip.length>1||equip.some(i=>i.kind!=='weapon'||i.weapon?.forbidden))errors.push('Invalid compact equipment.');const carry=h.items.filter(i=>i.owner.type==='pawn').length+h.packed.filter(i=>i.owner.type==='pawn').length;if(carry>1||(a.humans.some(patient=>patient.carriedById===h.id)||a.animals.some(patient=>patient.carriedById===h.id))&&carry)errors.push('Duplicate compact carry tracker.');packed(h.packed,a,h.clock,h.id,false);
  }
  for(const row of a.animals){const clock=row.clock??a.removedAt;add(row.animal.id);for(const pile of row.items??[]){if(pile.owner.type!=='inventory')errors.push('Lost animal item has no actual inventory holder.');item(pile,a,clock,row.animal.id);}packed(row.packed??[],a,clock,row.animal.id,true);const father=row.animal.pregnancy?a.animals.find(r=>r.animal.id===row.animal.pregnancy!.fatherId)?.animal:undefined;if(father&&(father.sex!=='male'||father.species!==row.animal.species||father.ageTicks<adultAgeTicks(father.species)))errors.push('Invalid retained animal father.');if(row.carriedById!==undefined){if(carriers.has(row.carriedById)||!a.humans.some(h=>h.id===row.carriedById&&h.pawn&&h.kind==='world-lost'&&h.carriedById===undefined)||row.animal.state!=='downed')errors.push('Invalid compact animal Rescue holder.');carriers.add(row.carriedById);}}
  for(const pod of a.pods){add(pod.id);for(const pile of pod.items)item(pile,a,0,undefined,pod.id);}
 }
 return errors;
}
