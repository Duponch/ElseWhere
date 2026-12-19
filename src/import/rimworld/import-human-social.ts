import type {World} from '../../sim/types.ts';
/** Restore actual social and mood records, under the current clock model.
 * A map starts at its adopted local tick, not the source campaign's absolute
 * tick; records requiring an absolute departure date cannot always encode
 * the old age. Retain remaining duration for expiry-based memories, and mark
 * the closest currently representable state as adapted elsewhere. */
import type {Pawn,Memory} from '../../sim/types.ts';
import {TICKS_PER_DAY} from '../../sim/types.ts';
import type {ImportContext} from './convert.ts';
import {referencedThingId,readThing,type RwsThing,type RwsMap} from './rws-save.ts';
import {at as xmlAt,dictionary,items,num,text} from './xml.ts';
import type {XmlNode} from './xml.ts';
import {socialSeed,socialMemoryDuration,memoryOffset,INSULT_MOOD_DURATION,type SocialKind,type SocialMemory,type SocialMoodKind383} from '../../sim/social-state.ts';
import {socialStamp383} from '../../sim/social-memory-core-383.ts';
import {COLONY_OPTIMISM_DURATION_CORE} from '../../sim/colony-optimism-392.ts';
import {validateHumanSocial} from '../../sim/social-save.ts';
import {relationshipLinkCompare,type RelationshipKind,type RelationshipLink} from '../../sim/relationship-state.ts';
import {validateRelationships} from '../../sim/relationship-save.ts';
import {captureRelationshipPeople} from '../../sim/relationship-namespace.ts';
import {validRoomExperience,type RoomMemory,type RoomMemoryKind} from '../../sim/room-experience.ts';
import {ROOM_MEMORY_DURATION,ROOM_MEMORY_OFFSETS} from '../../sim/room-impressiveness.ts';
import {FIRST_DAYS_MEMORIES_343,isFirstDaysMemory343} from '../../sim/first-days-memories-343.ts';
import {MOOD_POOL_MEMORIES_350,isMoodPoolMemory350} from '../../sim/mood-pool-memories-350.ts';
import {COUPLE_MEMORY_DURATION_285,validCoupleMemories285} from '../../sim/couple-memories-285.ts';
import {isKilledMyKind583,isKilledMyKindAt592,isKilledMySchema583} from '../../sim/killed-my-rules-583.ts';
import {grudgeKindInVersion,isGrudgeKind} from '../../sim/grudge-rules.ts';
import {sourceWorldHumans} from './import-world-people.ts';
type Human={thing:RwsThing;pawn:Pawn};
const relationKinds:Readonly<Record<string,RelationshipKind>>={Parent:'parent',Child:'parent',Sibling:'sibling',Lover:'lover',Fiance:'fiance',Spouse:'spouse',ExLover:'ex-lover',ExSpouse:'ex-spouse'};
const socialKinds:Readonly<Record<string,SocialKind>>={
 // Schema 583: Core's KilledMy* social thoughts.
 KilledMyFriend:'killed-my-friend',KilledMyRival:'killed-my-rival',KilledMyLover:'killed-my-lover',KilledMyFiance:'killed-my-fiance',KilledMySpouse:'killed-my-spouse',
 KilledMyFather:'killed-my-father',KilledMyMother:'killed-my-mother',KilledMySon:'killed-my-son',KilledMyDaughter:'killed-my-daughter',
 KilledMyBrother:'killed-my-brother',KilledMySister:'killed-my-sister',KilledMyKin:'killed-my-kin',
 // Schema 592: the Bond relation's killedThought.
 KilledMyBondedAnimal:'killed-my-bonded-animal',
 // HarmedMe and BotchedMySurgery (grudge-rules).
 HarmedMe:'harmed-me',BotchedMySurgery:'botched-my-surgery',RescuedMeByOfferingHelp:'rescued-me-offering-help',
 // Schema 640: Recipe_AdministerIngestible's opinions of the doctor (grudge-rules).
 ForcedMeToTakeDrugs:'forced-me-drugs',ForcedMeToTakeLuciferium:'forced-me-luciferium',
 // Schema 634: Cannibalism_Classic's opinion about a raw human flesh eater.
 AteRawHumanlikeMeat:'ate-raw-human-opinion',
 ButcheredHumanlikeCorpseOpinion:'butchered-human-opinion',Chitchat:'chitchat',DeepTalk:'deep-talk',RapportBuilt:'rapport',KindWords:'kind-words',Slighted:'slight',Insulted:'insult',HadCatharticFight:'fight-cathartic',HadAngeringFight:'fight-angering',SocialFightCatharsis:'fight-cathartic',SocialFightAnger:'fight-angering',RecruitedMe:'recruited-me',CrashedTogether:'crashed-together',RescuedMe:'rescued-me'};
const mealKinds:Readonly<Record<string,Memory['kind']>>={AteWithoutTable:'ate-without-table',AteRawFood:'ate-raw-food',AteFineMeal:'ate-fine-meal',AteLavishMeal:'ate-lavish-meal',AteNutrientPaste:'ate-nutrient-paste',AteKibble:'ate-kibble'};
const roomKinds:Readonly<Record<string,RoomMemoryKind>>={ForcedMeToTakeDrugsMood:'forced-drugs-mood',ForcedMeToTakeLuciferiumMood:'forced-luciferium-mood',ButcheredHumanlikeCorpse:'butchered-human',KnowButcheredHumanlikeCorpse:'knows-butchered-human',AteInsectMeatDirect:'ate-insect-raw',AteInsectMeatAsIngredient:'ate-insect-cooked',AteHumanlikeMeatDirect:'ate-human-raw',AteHumanlikeMeatAsIngredient:'ate-human-cooked',AteHumanlikeMeatDirectCannibal:'ate-human-raw-cannibal',AteHumanlikeMeatAsIngredientCannibal:'ate-human-cooked-cannibal',SleptInBedroom:'bedroom',SleptInBarracks:'barracks',AteInImpressiveDiningRoom:'dining',JoyActivityInImpressiveRecRoom:'recreation',
 SleptInCold:'slept-in-cold',SleptInHeat:'slept-in-heat',SleptOutside:'slept-outside',SleptOnGround:'slept-on-ground',SoakingWet:'soaking-wet',SleepDisturbed:'sleep-disturbed',Nuzzled:'nuzzled',ReleasedHealthyPrisoner:'released-prisoner',BondedAnimalDied:'bonded-animal-died',BondedAnimalLost:'bonded-animal-lost',BondedAnimalReleased:'bonded-animal-released',ColonistBanished:'colonist-banished',ColonistBanishedToDie:'colonist-banished-to-die',KnowBuriedInSarcophagus:'buried-in-sarcophagus',ColonyPrisonerEscaped:'colony-prisoner-escaped',WasImprisoned:'was-imprisoned',Rescued:'rescued'};
const fallbackOffset:Partial<Record<SocialKind,number>>={'butchered-human-opinion':-10,'ate-raw-human-opinion':-5,'deep-talk':15,rapport:2,'kind-words':15,slight:-5,insult:-15,'fight-cathartic':38,'fight-angering':-22,'recruited-me':20,'crashed-together':25,'rescued-me':15};
const endpoint=(ctx:ImportContext,node:XmlNode):number|undefined=>{
 const ref=referencedThingId(text(node,'otherPawn'));return ref?ctx.thingIds.get(ref):undefined;
};
const ageCore=(node:XmlNode)=>num(node,'age')??0;
const ageLocal=(node:XmlNode)=>Math.max(0,Math.floor(ageCore(node)/10));
const memoryRows=(node:XmlNode):XmlNode[]=>items(node,'needs/needs').filter(n=>text(n,'def')==='Mood').flatMap(n=>items(n,'thoughts/memories/memories'));

type ParentGender='Female'|'Male';
type ParentRow={id:number;at:number};
interface VirtualHolder {pawn:Pawn;real:Partial<Record<ParentGender,ParentRow>>;virtual:Partial<Record<ParentGender,ParentRow>>}
const VIRTUAL_SIBLING='Relation : fratrie par parents virtuels';
/** Core keeps a RelationshipRecord when a parent is destroyed, and
 * ParentRelationUtility.HasSameParent compares, gender by gender, the real
 * parent and then the first virtual Parent record. No record or virtual
 * relation is stored here: a Core full sibling pair (same mother AND same
 * father, at least one of them through a record) becomes the existing sibling
 * link. A half sibling through a record cannot be represented without the
 * records themselves. */
function virtualSiblingCandidates(ctx:ImportContext,humans:readonly Human[],humanIds:ReadonlySet<number>):{link:RelationshipLink;def:string;at:number;virtual:true}[] {
 const {w,notes}=ctx,records=new Map<string,{id:number;gender:ParentGender|'None'}>();
 for(const [,value] of dictionary(xmlAt(ctx.save.game,'relationshipRecords/records'))){
  const id=num(value,'id'),gender=text(value,'gender');
  // RelationshipRecord.gender is scribed with the default None: a record
  // without gender is neither a mother nor a father.
  if(id!==undefined&&Number.isSafeInteger(id))records.set(`RelationshipRecord_${id}`,{id,gender:gender==='Female'||gender==='Male'?gender:'None'});
 }
 // A pawn's saved gender defaults to Male (Pawn.ExposeData).
 const genders=new Map(humans.map(h=>[h.pawn.id,text(h.thing.node,'gender')==='Female'?'Female':text(h.thing.node,'gender')==='None'?'None':'Male'] as const));
 const holders:VirtualHolder[]=[];
 for(const {thing,pawn} of humans){
  const rows=items(thing.node,'social/virtualRelations');if(!rows.length)continue;
  const holder:VirtualHolder={pawn,real:{},virtual:{}};
  // Core GetMother/GetFather: the first direct Parent relation to a pawn of that gender.
  for(const row of items(thing.node,'social/directRelations')){
   const other=text(row,'def')==='Parent'?endpoint(ctx,row):undefined,gender=other===undefined||!humanIds.has(other)?undefined:genders.get(other);
   if(other!==undefined&&(gender==='Female'||gender==='Male')&&!holder.real[gender])holder.real[gender]={id:other,at:num(row,'startTicks')??0};
  }
  for(const row of rows){
   const def=text(row,'def')??'?',record=records.get(text(row,'record')??'');
   if(def!=='Parent'){notes.def('social',`Relation virtuelle : ${def}`,'dropped',undefined,'Seul le parent virtuel entre dans une règle Core (HasSameParent).');continue;}
   if(!record||record.gender==='None'){notes.def('social','Parent virtuel','dropped',undefined,!record?'Fiche RelationshipRecord absente de la sauvegarde.':'Fiche sans genre : ni mère ni père pour Core.');continue;}
   if(holder.virtual[record.gender]){notes.def('social','Parent virtuel','dropped',undefined,'Second parent virtuel du même genre, ignoré par Core.');continue;}
   holder.virtual[record.gender]={id:record.id,at:num(row,'startTicks')??0};
   notes.def('social','Parent virtuel','adapted',undefined,'Fiche Core lue pour les fratries (HasSameParent) ; le parent virtuel lui-même n’est pas représenté.');
  }
  holders.push(holder);
 }
 const same=(a:VirtualHolder,b:VirtualHolder,gender:ParentGender):'real'|'virtual'|undefined=>{
  const ra=a.real[gender],rb=b.real[gender],va=a.virtual[gender],vb=b.virtual[gender];
  return ra&&rb&&ra.id===rb.id?'real':va&&vb&&va.id===vb.id?'virtual':undefined;
 };
 const realIds=(h:VirtualHolder)=>Object.values(h.real).map(row=>row.id).sort((x,y)=>x-y).join(',');
 const candidates:{link:RelationshipLink;def:string;at:number;virtual:true}[]=[];
 for(let i=0;i<holders.length;i++)for(let j=i+1;j<holders.length;j++){
  const a=holders[i]!,b=holders[j]!,mother=same(a,b,'Female'),father=same(a,b,'Male');
  if(mother!=='virtual'&&father!=='virtual')continue; // Real parents alone: the parent links decide.
  if(!mother||!father){notes.def('social','Relation : demi-fratrie par parent virtuel','dropped',undefined,'Non représentée : il faudrait garder les fiches des parents virtuels.');continue;}
  // A local sibling link shares the known parents of the two components.
  if(realIds(a)!==realIds(b)){notes.def('social',VIRTUAL_SIBLING,'dropped','sibling','Parents réels différents : le lien local de fratrie prêterait un parent de plus.');continue;}
  const rows=[a,b].flatMap(h=>(['Female','Male'] as const).flatMap(g=>{const row=(g==='Female'?mother:father)==='virtual'?h.virtual[g]:h.real[g];return row?[row.at]:[];}));
  const sourceAt=Math.max(0,...rows);
  candidates.push({link:{kind:'sibling',aId:Math.min(a.pawn.id,b.pawn.id),bId:Math.max(a.pawn.id,b.pawn.id),recordedAt:Math.max(0,Math.min(w.tick,Math.floor(sourceAt/10)))},def:VIRTUAL_SIBLING,at:sourceAt,virtual:true});
 }
 return candidates;
}

function importRelationships(ctx:ImportContext,humans:readonly Human[],humanIds:ReadonlySet<number>):void {
 const {w,notes}=ctx,people=captureRelationshipPeople(w);
 const candidates:{link:RelationshipLink;def:string;at:number;virtual?:true}[]=[],seen=new Set<string>();
 for(const {thing,pawn} of humans)for(const row of items(thing.node,'social/directRelations')){
  const def=text(row,'def')??'?',kind=relationKinds[def],other=endpoint(ctx,row);
  if(def==='Bond')continue; // animal's dedicated owner imports this bond.
  if(!kind||other===undefined||!humanIds.has(other)||other===pawn.id){
   notes.def('social',`Relation : ${def}`,'dropped',undefined,!kind?'Type de relation absent du modèle.':'Personne référencée non importée.');continue;
  }
  const aId=def==='Parent'?pawn.id:def==='Child'?other:Math.min(pawn.id,other),
   bId=def==='Parent'?other:def==='Child'?pawn.id:Math.max(pawn.id,other);
  const key=`${kind}:${aId}:${bId}`;if(seen.has(key))continue;seen.add(key);
  const at=num(row,'startTicks')??0;
  candidates.push({link:{kind,aId,bId,recordedAt:Math.max(0,Math.min(w.tick,Math.floor(at/10)))},def,at});
 }
 for(const candidate of virtualSiblingCandidates(ctx,humans,humanIds)){
  const key=`sibling:${candidate.link.aId}:${candidate.link.bId}`;if(seen.has(key))continue;seen.add(key);candidates.push(candidate);
 }
 // Retain kinship first, then actual active relationships. Core can retain
 // several living partners; each direct pair is admitted independently.
 const weight=(l:RelationshipLink)=>l.kind==='parent'||l.kind==='sibling'?0:l.kind==='lover'||l.kind==='fiance'||l.kind==='spouse'?1:2;
 candidates.sort((a,b)=>weight(a.link)-weight(b.link)||b.at-a.at||relationshipLinkCompare(a.link,b.link));
 // Base generation can create links between the placeholder starters. Those
 // IDs now own source people, not the generated identities: neither retain
 // a fictional link nor let it block a real source relation.
 const links:RelationshipLink[]=[];
 for(const {link,def,at,virtual} of candidates){
  const next=[...links,link].sort(relationshipLinkCompare),errs:string[]=[],label=virtual?def:`Relation : ${def}`;
  if(validateRelationships({links:next},{tick:w.tick,nextId:w.nextId,people},w.schemaVersion,errs)){
   links.push(link);
   if(virtual)notes.def('social',label,'adapted',link.kind,'Fratrie Core reconstruite ; les parents virtuels eux-mêmes ne sont pas représentés.');
   else notes.def('social',label,at===link.recordedAt*10?'exact':'adapted',link.kind,at===link.recordedAt*10?undefined:'Horodatage arrondi au tick local.');
  }else {
   notes.def('social',label,'dropped',link.kind,`Graphe actuel incompatible : ${errs[0]??'invariant'}`);
  }
 }
 if(links.length)w.relationships={links:links.sort(relationshipLinkCompare)};
 else delete w.relationships;
}

function importMemories(ctx:ImportContext,h:Human,humanIds:ReadonlySet<number>):void {
 const {w,notes}=ctx,{pawn:p,thing}=h;
 // Decide compatibility in the old youngest-first order for stores that
 // still admit only one representative. Keep each real source position so
 // the admitted occurrences can be selected in their original Core order.
 const rows=memoryRows(thing.node).map((row,ordinal)=>({row,ordinal})).sort((a,b)=>ageCore(a.row)-ageCore(b.row));
 p.social??={rng:socialSeed(w.seed,p.id),memories:[]};
 for(const {row,ordinal} of rows){
  const order=w.schemaVersion>=383?{sourceMemoryOrdinal383:ordinal}:{};
  const def=text(row,'def')??'?',age=ageLocal(row),meal=mealKinds[def],room=roomKinds[def];
  const exactTime=ageCore(row)%10===0,plainMood=(num(row,'moodPowerFactor')??1)===1;
  if(w.schemaVersion>=392&&(def==='NewColonyOptimism'||def==='NewColonyHope')){
   const coreAge=ageCore(row);
   if(p.colonyOptimism392||!Number.isInteger(coreAge)||coreAge<0||coreAge>COLONY_OPTIMISM_DURATION_CORE||!plainMood||
      (num(row,'stageIndex')??0)!==0||(num(row,'durationTicksOverride')??-1)!==-1||text(row,'permanent')==='True'){
    notes.def('social',def,'dropped',undefined,'Souvenir expiré, doublon ou paramètres spéciaux non représentés.');continue;
   }
   p.colonyOptimism392={stage:def==='NewColonyHope'?'hope':'optimism',ageCore:coreAge};
   notes.def('social',def,'exact','souvenir de nouvelle colonie','Âge Core repris, avec succession de l’optimisme puis de l’espoir.');continue;
  }
  if(meal){
   if(age>=TICKS_PER_DAY||p.memories.some(m=>m.kind===meal)){notes.def('social',def,'dropped',meal,'Souvenir expiré ou doublon non admis.');continue;}
   p.memories.push({kind:meal,expiresAt:w.tick+TICKS_PER_DAY-age,...order});
   notes.def('social',def,exactTime&&plainMood?'exact':'adapted',meal,'Durée restante reprise.');continue;
  }
  if(room){
   const pool=isMoodPoolMemory350(room)?MOOD_POOL_MEMORIES_350[room]:undefined;
   const duration=pool?.duration??(isFirstDaysMemory343(room)?FIRST_DAYS_MEMORIES_343[room].duration:ROOM_MEMORY_DURATION);
   const otherId=pool?.perOther?endpoint(ctx,row):undefined;
   if(age>=duration||pool?.perOther&&otherId===undefined){notes.def('social',def,'dropped',room,'Souvenir expiré ou référent absent.');continue;}
   const stage=pool||isFirstDaysMemory343(room)?0:num(row,'stageIndex')??0;
   const entry:RoomMemory={kind:room,stage,expiresAt:w.tick+duration-age,...otherId!==undefined?{otherId}:{},...order};
   const next=[...(p.roomMemories??[]),entry];
   if(validRoomExperience({...p,roomMemories:next},w.schemaVersion,w.tick)){
    p.roomMemories=next;notes.def('social',def,exactTime&&plainMood?'exact':'adapted',room,'Durée restante reprise.');
   }else notes.def('social',def,'dropped',room,'Stade ou cumul incompatible avec les règles actuelles.');
   continue;
  }
  const listed=socialKinds[def],kind=isKilledMyKind583(listed)&&(!isKilledMySchema583(w.schemaVersion)||!isKilledMyKindAt592(listed,w.schemaVersion))||isGrudgeKind(listed)&&!grudgeKindInVersion(listed,w.schemaVersion)||listed==='ate-raw-human-opinion'&&w.schemaVersion<634?undefined:listed,other=endpoint(ctx,row);
  if(def==='GotSomeLovin'){
   if(other===undefined||!humanIds.has(other)||other===p.id||age>=COUPLE_MEMORY_DURATION_285){notes.def('social',def,'dropped',undefined,'Partenaire absent ou souvenir expiré.');continue;}
   const at=Math.max(0,w.tick-age),next=[...(p.coupleMemories285??[]),{otherId:other,at,...order}];
   if(validCoupleMemories285(next,w.schemaVersion,w.tick)){
    p.coupleMemories285=next;notes.def('social',def,age<=w.tick&&exactTime?'exact':'adapted','souvenir intime',age>w.tick?'Âge antérieur à l’horloge de la carte ; date bornée.':undefined);
   }else notes.def('social',def,'dropped',undefined,'Cumul incompatible.');
   continue;
  }
  const moodKind:SocialMoodKind383|undefined=w.schemaVersion>=383?(def==='InsultedMood'?'insult-mood':def==='KindWordsMood'?'kind-words-mood':undefined):undefined;
  const canonicalKind=moodKind??kind;
  if(!canonicalKind||other===undefined||!humanIds.has(other)||other===p.id){
   notes.def('social',def,'dropped',kind,!kind?'Souvenir non représenté dans le modèle actuel.':'Personne référencée non importée.');continue;
  }
  const coreAge=ageCore(row),power=num(row,'moodPowerFactor')??1,sourceOffset=moodKind?(num(row,'moodOffset')??0):num(row,'opinionOffset');
  if(w.schemaVersion>=383&&Number.isSafeInteger(coreAge)&&coreAge>=0&&Number.isFinite(power)&&power>=0&&sourceOffset!==undefined&&Number.isFinite(sourceOffset)&&(moodKind?Number.isInteger(sourceOffset):sourceOffset!==0)&&
    (num(row,'stageIndex')??0)===0&&(num(row,'durationTicksOverride')??-1)===-1&&text(row,'permanent')!=='True'&&(moodKind||(num(row,'moodOffset')??0)===0)){
   const durationCore=(moodKind?INSULT_MOOD_DURATION:socialMemoryDuration(kind!))*10,live=kind==='chitchat'?coreAge<60000:coreAge<=durationCore;
   if(!live){notes.def('social',def,'dropped',canonicalKind,'Souvenir expiré.');continue;}
   const memory:SocialMemory={kind:canonicalKind,otherId:other,at:Math.max(0,w.tick-age),offset:moodKind?sourceOffset:Math.fround(sourceOffset),...order,core383:socialStamp383(p.nativeHuman?.sourceThingId382??p.id,w.tick,coreAge,power,w.phaseCore297??0)};
   p.social.memories.push(memory);
   if(validateHumanSocial(p,w.schemaVersion,w.tick,humanIds,w.pawns).length){p.social.memories.pop();notes.def('social',def,'dropped',canonicalKind,'Valeur ou cumul incompatible avec les règles actuelles.');continue;}
   notes.def('social',def,'exact',canonicalKind,'Occurrence Core distincte, âge exact, position source et valeur flottante conservés.');continue;
  }
  if(!kind){notes.def('social',def,'dropped',moodKind,'Paramètres spéciaux de ce souvenir moral hors du modèle.');continue;}
  const raw=num(row,'opinionOffset')??fallbackOffset[kind];
  const duration=socialMemoryDuration(kind),at=Math.max(0,w.tick-age);
  if(raw===undefined||raw===0||(kind!=='chitchat'&&age>=duration)){
   notes.def('social',def,'dropped',kind,'Valeur nulle, absente ou souvenir expiré.');continue;
  }
  // EW's active opinion curve agrees with Core for these supported kinds.
  // When the old creation tick is negative in the adopted clock, variable
  // offsets may encode the current decayed effect (not its future expiry).
  let offset=raw;
  if(kind==='chitchat'&&age>w.tick)offset=Math.max(0,raw-Math.floor((age-w.tick)/TICKS_PER_DAY));
  else if(age>w.tick&&!['fight-cathartic','fight-angering','recruited-me','crashed-together','rescued-me'].includes(kind)){
   const target=memoryOffset({otherId:other,kind,at:0,offset:raw},age);
   const factor=memoryOffset({otherId:other,kind,at,offset:1},w.tick);
   if(factor>0)offset=target/factor;
  }
  const memory:SocialMemory={kind,otherId:other,at,offset,...order};
  p.social.memories.push(memory);
  if(validateHumanSocial(p,w.schemaVersion,w.tick,humanIds,w.pawns).length){
   p.social.memories.pop();notes.def('social',def,'dropped',kind,'Valeur ou cumul incompatible avec les règles actuelles.');continue;
  }
  const adapted=age>w.tick||offset!==raw||!exactTime||!plainMood;
  notes.def('social',def,adapted?'adapted':'exact',kind,adapted?'Effet d’opinion conservé au plus proche ; âge antérieur à l’horloge locale ou autre facteur non représenté.':undefined);
 }
 if(!p.social.memories.length)delete p.social;else if(w.schemaVersion>=383)p.social.memories.sort((a,b)=>(a.sourceMemoryOrdinal383??-1)-(b.sourceMemoryOrdinal383??-1));
}

export function peopleOnRwsMap(ctx:ImportContext,map:RwsMap,w:World):Human[] {
 const pawns=new Map(w.pawns.map(p=>[p.id,p]));
 return map.things.flatMap(thing=>{
  if(thing.cls!=='Pawn'||thing.def!=='Human')return [];
  const pawn=pawns.get(ctx.thingIds.get(thing.id)??-1);
  return pawn?[{thing,pawn}]:[];
 });
}

export function importHumanSocial(ctx:ImportContext,humans:readonly Human[],secondary:readonly {source:RwsMap;world:World}[]=[]):void {
 // Only actual source-mapped originals participate. Generated external
 // placeholders must not receive a fictional relationship merely because
 // their label resembles a reference.
 const owners=new Map<number,Pawn>();
 for(const row of ctx.w.worldPawns?.owners??[])if(row.kind==='human')owners.set(row.actor.id,row.actor);
 const leaders=new Map((ctx.w.worldFactions?.leaders??[]).map(l=>[l.pawn.id,l.pawn]));
 const maps=[{source:ctx.map,world:ctx.w},...secondary];
 const local=new Map(maps.flatMap(m=>m.world.pawns.filter(p=>p.state==='dead'||p.health?.death).map(p=>[p.id,p] as const)));
 const held=new Map<number,Pawn>();
 for(const {world} of maps)for(const s of world.structures){
  for(const p of s.casket?.humans??[])held.set(p.id,p);
  if(s.cryptosleep?.human)held.set(s.cryptosleep.human.id,s.cryptosleep.human);
  const occupant=s.shipCryptosleep277?.occupant;if(occupant?.kind==='human')held.set(occupant.pawn.id,occupant.pawn);
 }
 // Some actual dead/held people are deeply serialized inside their physical
 // owner, not separately listed in WorldPawns. Do not invent a second owner.
 const buried:RwsThing[]=[];
 const nested=(node:XmlNode)=>{for(const row of items(node,'innerContainer/innerList')){
  if(text(row,'def')==='Human')buried.push(readThing(row,'Pawn'));
  else if(row.attrs?.Class==='Corpse')nested(row);
 }};
 for(const {source} of maps)for(const thing of source.things){if(thing.cls==='Corpse'||['Grave','Sarcophagus','AncientCryptosleepCasket','CryptosleepCasket','Ship_CryptosleepCasket'].includes(thing.def))nested(thing.node);}
 const secondaryHumans=secondary.flatMap(({source,world})=>peopleOnRwsMap(ctx,source,world));
 const present=[...humans,...secondaryHumans],seen=new Set(present.map(h=>h.pawn.id));
 const external:Human[]=[],externalMemories:Human[]=[];
 for(const thing of [...sourceWorldHumans(ctx).map(r=>r.thing),...buried]){
  const id=ctx.thingIds.get(thing.id),p=id===undefined?undefined:owners.get(id)??leaders.get(id)??local.get(id)??held.get(id);
  if(!p||seen.has(p.id))continue;seen.add(p.id);
  const h={thing,pawn:p};external.push(h);
  // The current actual faction leader's closed owner whitelist does not
  // admit social/memory fields. Its relationship graph can still refer to it.
  if(owners.has(p.id)&&p.state!=='dead'&&!p.health?.death)externalMemories.push(h);
 }
 const all=[...present,...external],ids=new Set(all.map(h=>h.pawn.id));
 importRelationships(ctx,all,ids);
 for(const h of [...present,...externalMemories])importMemories(ctx,h,ids);
}
