import {COMPLETE_DIRECT_RELATIONS_SCHEMA_499,captureRelationshipIndex,relationshipLinkCompare,type RelationshipKind,type RelationshipLink,type RelationshipState} from './relationship-state.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import type {StartingNameTriple} from './starting-name-bank.ts';
import type {MaterialPile,Pawn} from './types.ts';
import {captureStartingPawnFinder519,STARTING_PAWN_FINDER_SCHEMA_519,type StartingPawnFinder519} from './starting-pawn-finder-519.ts';

const f=Math.fround;
export const STARTING_RETAINED_PARTNER_SCHEMA_517=517;
export type OriginRelation496='parent'|'child'|'sibling'|'spouse'|'fiance'|'lover'|'ex-spouse'|'ex-lover';
export const ORIGIN_BLOOD_RELATIONS_496=['parent','child','sibling'] as const;
export const ORIGIN_PARTNER_RELATIONS_496=['spouse','fiance','lover','ex-spouse','ex-lover'] as const;
const weights:Readonly<Record<OriginRelation496,number>>={parent:1,child:1,sibling:.4,spouse:.4,fiance:.08,lover:.35,'ex-spouse':.09,'ex-lover':.1};
const partnerKinds:readonly RelationshipKind[]=['spouse','fiance','lover'];
const formerKinds:readonly RelationshipKind[]=['ex-spouse','ex-lover'];

/** These are references to the original unpublished people. The insertion
 * order is the World/temporary discovery order used for generation samples. */
export interface OriginPerson496 {
 pawn:Pawn;factionId:number|null;player:boolean;tech:number;
 name?:StartingNameTriple;birthLastName?:string;generating?:true;initialTreatments496?:number;chronologicalCore?:number;items500?:MaterialPile[];
}
export interface OriginRelations496 {
 people:OriginPerson496[];
 /** Direct relations retain insertion order during generation. The campaign
  * receives its ordinary canonical graph only when the draft is admitted. */
 links:RelationshipLink[];
 marriageNames?:Map<string,number>;
 /** Actual world membership and chooser slots of newly prepared drafts. */
 finder519?:StartingPawnFinder519;
}
export interface OriginRelationRequest496 {
 factionId:number|null;player:boolean;tech:number;colonistFactor:number;
 allowGay:boolean;generateNonFamily:boolean;
 hostile:(factionId:number|null)=>boolean;
 version?:number;
}
export interface OriginRelationChoice496 {person:OriginPerson496;kind:OriginRelation496}
export interface OriginRelationAdaptation496 {kind:RelationshipKind;aId:number;bId:number;reason:string}
export type OriginRandom496=Pick<WorldGenerationRandom,'value'|'integer'|'float'>;
const biological=(person:OriginPerson496)=>f(f(person.pawn.age!.biologicalTicks*10+(person.pawn.nativeHuman?.biologicalCoreRemainder??0))/3600000);
const chronological=(person:OriginPerson496)=>f(f(person.chronologicalCore??(person.pawn.age!.chronologicalTicks*10+(person.pawn.nativeHuman?.biologicalCoreRemainder??0)))/3600000);
const dead=(person:OriginPerson496)=>person.pawn.state==='dead'||!!person.pawn.health?.death;
const sex=(person:OriginPerson496)=>person.pawn.nativeHuman?.gender==='Male'?'male':person.pawn.nativeHuman?.gender==='Female'?'female':person.pawn.appearance?.sex;
const otherId=(link:RelationshipLink,id:number)=>link.aId===id?link.bId:link.bId===id?link.aId:undefined;
const findPerson=(state:OriginRelations496,id:number)=>state.people.find(person=>person.pawn.id===id);
const parent=(state:OriginRelations496,child:OriginPerson496,gender:'male'|'female')=>{
 const link=state.links.find(link=>link.kind==='parent'&&link.aId===child.pawn.id&&sex(findPerson(state,link.bId)!)===gender);
 return link?findPerson(state,link.bId):undefined;
};
const partners=(state:OriginRelations496,person:OriginPerson496,kinds:readonly RelationshipKind[]=partnerKinds)=>state.links.filter(link=>kinds.includes(link.kind)&&otherId(link,person.pawn.id)!==undefined);
const spouse=(state:OriginRelations496,person:OriginPerson496)=>{
 const link=state.links.find(link=>link.kind==='spouse'&&otherId(link,person.pawn.id)!==undefined);
 return link?findPerson(state,otherId(link,person.pawn.id)!):undefined;
};
const oppositeSpouse=(state:OriginRelations496,person:OriginPerson496)=>{
 const link=state.links.find(link=>link.kind==='spouse'&&otherId(link,person.pawn.id)!==undefined&&sex(findPerson(state,otherId(link,person.pawn.id)!)!)!==sex(person));
 return link?findPerson(state,otherId(link,person.pawn.id)!):undefined;
};
function hasCurrentPartner(state:OriginRelations496,person:OriginPerson496,version=496):boolean {
 // The default Core call includes deceased partners while their direct
 // relation exists. It does not change the separate past-partner lottery.
 const current=partners(state,person);
 return version>=STARTING_RETAINED_PARTNER_SCHEMA_517?current.length>0:current.some(link=>{
  const mate=findPerson(state,otherId(link,person.pawn.id)!);return mate&&!dead(mate);
 });
}
const children=(state:OriginRelations496,person:OriginPerson496)=>state.links.filter(link=>link.kind==='parent'&&link.bId===person.pawn.id).map(link=>findPerson(state,link.aId)!).filter(Boolean);
const hasPair=(state:OriginRelations496,a:OriginPerson496,b:OriginPerson496,kinds:readonly RelationshipKind[])=>state.links.some(link=>kinds.includes(link.kind)&&otherId(link,a.pawn.id)===b.pawn.id);
/** RelatedPawns filters its direct-graph discovery through the real blood,
 * partner, step and in-law workers. An unrelated partner of a partner is not
 * retained merely because both can be reached through direct edges. */
export function originRelatedIds496(state:OriginRelations496,id:number):Set<number> {
 const index=captureRelationshipIndex({links:state.links}),seen=new Set([id]);
 const spouses=(personId:number)=>state.links.filter(link=>link.kind==='spouse'&&otherId(link,personId)!==undefined).map(link=>otherId(link,personId)!);
 for(const {pawn} of state.people){
  const other=pawn.id;if(other===id)continue;
  const related=index.knownBloodRelated(id,other)||state.links.some(link=>link.kind!=='parent'&&link.kind!=='sibling'&&otherId(link,id)===other)
   ||index.parents(id).some(parentId=>spouses(parentId).includes(other))||index.parents(other).some(parentId=>spouses(parentId).includes(id))
   ||spouses(id).some(mate=>index.parents(mate).includes(other))||spouses(other).some(mate=>index.parents(mate).includes(id));
  if(related)seen.add(other);
 }
 return seen;
}
function parentAgeChance(parent:OriginPerson496,child:OriginPerson496):number {
 const minimum=sex(parent)==='male'?14:16,usual=sex(parent)==='male'?30:27,maximum=sex(parent)==='male'?50:45;
 const lower=Math.max(f(biological(parent)-chronological(child)),0),upper=Math.min(biological(parent),f(chronological(parent)-chronological(child)));
 if(upper<=0||lower>upper)return 0;
 if(lower<=usual&&upper>=usual)return 1;
 const at=(age:number)=>age<=minimum||age>=maximum?0:f(Math.pow(age<usual?f(f(age-minimum)/f(usual-minimum)):f(f(maximum-age)/f(maximum-usual)),f(1.6)));
 return Math.max(at(lower),at(upper));
}
export function originChildChance496(state:OriginRelations496,child:OriginPerson496,father:OriginPerson496|undefined,mother:OriginPerson496|undefined):number {
 if(father&&sex(father)!=='male'||mother&&sex(mother)!=='female')return 0;
 const oldFather=parent(state,child,'male'),oldMother=parent(state,child,'female');
 if(father&&oldFather&&oldFather!==father||mother&&oldMother&&oldMother!==mother)return 0;
 if(father&&mother&&!hasPair(state,father,mother,[...partnerKinds,...formerKinds]))return 0;
 let paternal=1,maternal=1,remaining=1,orientation=1,marital=1;
 if(father&&!oldFather){paternal=parentAgeChance(father,child);if(paternal===0)return 0;if(father.pawn.traits?.includes('gay'))orientation=f(.1);}
 if(mother&&!oldMother){
  maternal=parentAgeChance(mother,child);if(maternal===0)return 0;
  const wanted=new WorldGenerationRandom(Math.imul(mother.pawn.id,3)).integer(0,4),count=children(state,mother).length;
  if(count>=wanted)return 0;
  remaining=f(1-f(count/wanted));if(mother.pawn.traits?.includes('gay'))orientation=f(.1);
 }
 if(mother){const married=spouse(state,mother);if(married&&married!==father)marital=f(marital*f(.15));}
 if(father){const married=spouse(state,father);if(married&&married!==mother)marital=f(marital*f(.15));}
 return f(f(f(f(paternal*maternal)*remaining)*marital)*orientation);
}
function baseChance(other:OriginPerson496,request:OriginRelationRequest496):number {
 let chance=1;
 if(request.factionId!==other.factionId)chance=f(chance*f(.65));
 if(request.hostile(other.factionId))chance=f(chance*f(.7));
 if(other.player&&!request.player)chance=f(chance*f(.5));
 if(other.player)chance=f(chance*f(request.colonistFactor));
 if(request.tech&&other.tech&&request.tech!==other.tech)chance=f(chance*f(.85));
 if((request.tech<=2)!==(other.tech<=2))chance=f(chance*f(.03));
 return chance;
}
function exAgeGap(a:OriginPerson496,b:OriginPerson496):number {
 const since=f(chronological(a)-14);
 if(since<0)return 0;
 const oldest=Math.min(biological(b),f(chronological(b)-since));
 if(oldest<14)return -1;
 const youngest=Math.max(f(biological(b)-since),0);
 return youngest<=14?0:f(youngest-14);
}
function partnerChance(state:OriginRelations496,generated:OriginPerson496,other:OriginPerson496,request:OriginRelationRequest496,former:boolean):number {
 const a=biological(generated),b=biological(other),same=sex(generated)===sex(other);
 if(a<14||b<14||same&&(!other.pawn.traits?.includes('gay')||!request.allowGay)||!same&&other.pawn.traits?.includes('gay'))return 0;
 let previous=1;
 if(former)previous=f(Math.pow(f(.2),partners(state,other,formerKinds).length));
 else if(hasCurrentPartner(state,other,request.version))return 0;
 let gap=Math.abs(f(a-b));
 if(former){for(const candidate of [exAgeGap(generated,other),exAgeGap(other,generated)])if(candidate>=0)gap=Math.min(gap,candidate);}
 if(gap>40)return 0;
 const age=(value:number)=>Math.max(0,Math.min(1,f(f(value-14)/13)));
 const gapFactor=Math.max(f(.001),Math.min(1,f(1+f(f(f(.001)-1)*f(gap/20)))));
 const blood=captureRelationshipIndex({links:state.links}).knownBloodRelated(generated.pawn.id,other.pawn.id)?f(.01):1;
 return f(f(f(f(f(previous*age(a))*age(b))*gapFactor)*(same?f(.01):1))*blood);
}
export function originRelationWeight496(state:OriginRelations496,generated:OriginPerson496,other:OriginPerson496,kind:OriginRelation496,request:OriginRelationRequest496):number {
 let chance=0,extra=1;
 if(kind==='parent'){
  const opposite=oppositeSpouse(state,other);
  chance=sex(other)==='male'?originChildChance496(state,generated,other,opposite):originChildChance496(state,generated,opposite,other);
 }else if(kind==='child'){
  chance=sex(generated)==='male'?originChildChance496(state,other,generated,parent(state,other,'female')):originChildChance496(state,other,parent(state,other,'male'),generated);
 }else if(kind==='sibling'){
  const father=parent(state,other,'male'),mother=parent(state,other,'female');
  const gap=Math.abs(f(chronological(generated)-chronological(other)));
  chance=f((father||mother?originChildChance496(state,generated,father,mother):1)*(gap>40?f(.2):gap>10?f(.65):1));
 }else{
  chance=partnerChance(state,generated,other,request,formerKinds.includes(kind));
  if(kind==='fiance'){
   const age=(person:OriginPerson496)=>Math.max(f(.01),Math.min(1,f(1+f(f(f(.01)-1)*f((Math.floor(biological(person))-50)/30)))));
   extra=f(age(generated)*age(other));
  }
 }
 return f(f(weights[kind])*f(f(chance*baseChance(other,request))*extra));
}
/** Core samples with replacement before evaluating any weights. The default
 * lottery consumes its own Value, followed by a second draw only on success. */
export function drawOriginRelation496(state:OriginRelations496,generated:OriginPerson496,people:readonly OriginPerson496[],kinds:readonly OriginRelation496[],request:OriginRelationRequest496,random:OriginRandom496):OriginRelationChoice496|undefined {
 if(!people.length)return;
 const sampled=Array.from({length:40},()=>({person:people[random.integer(0,people.length)]!,kind:kinds[random.integer(0,kinds.length)]!}));
 const weighted=sampled.map(choice=>({choice,weight:originRelationWeight496(state,generated,choice.person,choice.kind,request)}));
 let total=0;for(const choice of weighted)total=f(total+choice.weight);
 const colonists=people.filter(person=>person.player).length;
 const defaultWeight=f(f(f(45+f(f(colonists)*f(2.7)))*40)/f(people.length*kinds.length));
 if(random.value()<f(defaultWeight/f(defaultWeight+total))||total===0)return;
 const roll=f(random.value()*total);let cumulative=0;
 for(const {choice,weight} of weighted){if(weight<=0)continue;cumulative=f(cumulative+weight);if(cumulative>=roll)return choice;}
 return weighted.findLast(row=>row.weight>0)?.choice;
}
/** Preserve every direct Core fact, including when a pair has more than one
 * type. Historical schemas keep the admission rules of their own graph. */
export function captureRepresentedOriginRelationships496(state:OriginRelations496,version:number):{relationships:RelationshipState;adaptations:OriginRelationAdaptation496[]} {
 const index=version<COMPLETE_DIRECT_RELATIONS_SCHEMA_499?captureRelationshipIndex({links:state.links}):undefined;
 const adaptations:OriginRelationAdaptation496[]=[];
 const links=(index?state.links.filter(link=>{
  if(link.kind==='parent'||link.kind==='sibling')return true;
  let reason:string|undefined;
  if(index.kinds(link.aId,link.bId).some(kind=>kind==='parent'||kind==='child'||kind==='sibling'))reason='Le couple consanguin tiré par Core dépasse les parentés proches admises par le graphe persistant.';
  const pair=state.links.filter(other=>other.aId===link.aId&&other.bId===link.bId).map(other=>other.kind);
  if(!reason&&pair.includes('spouse')&&(link.kind==='lover'||link.kind==='fiance')||!reason&&pair.includes('fiance')&&link.kind==='lover')reason='Le mariage le plus engagé est repris et le second lien amoureux direct reste adapté.';
  if(!reason&&link.kind==='ex-lover'&&(pair.includes('lover')||pair.includes('fiance')))reason='Le lien amoureux repris conserve son présent et son ancien lien direct reste adapté.';
  if(!reason)return true;
  adaptations.push({kind:link.kind,aId:link.aId,bId:link.bId,reason});return false;
 }):state.links).map(link=>({...link})).sort(relationshipLinkCompare);
 for(const [key] of version<506?state.marriageNames??[]:[]){
  const [aId,bId]=key.split(':').map(Number);
  if(links.some(link=>link.kind==='fiance'&&link.aId===aId&&link.bId===bId))adaptations.push({kind:'fiance',aId,bId,reason:'Le choix de patronyme de la future cérémonie est tiré dans le brouillon et reste adapté à la reprise de son pilote.'});
 }
 return {relationships:{links},adaptations};
}

export interface OriginParentRequest496 {
 sex:'male'|'female';biologicalYears:number;chronologicalYears:number;lastName?:string;
 existingChild:OriginPerson496;
}
export interface OriginCreation496 {
 generateParent(request:OriginParentRequest496,random:OriginRandom496):OriginPerson496;
 /** GeneratePawnName used for a married person's separate birth surname. */
 birthName(person:OriginPerson496,random:OriginRandom496):string|undefined;
}
interface MutableRequest496 {fixedLastName?:string;fixedBirthName?:string}
const triple=(person:OriginPerson496)=>person.pawn.nativeHuman?.name??person.name;
const wantsParentName=(person:OriginPerson496)=>!!triple(person)&&new WorldGenerationRandom(person.pawn.id^0x542eafc).value()<f(.99);
function definitelyMarriedName(state:OriginRelations496,person:OriginPerson496):boolean {
 const name=triple(person);if(!name)return true;
 return partners(state,person,['spouse']).some(link=>{
  const mate=findPerson(state,otherId(link,person.pawn.id)!)!,mateName=triple(mate);
  return mateName?.last===name.last&&(['male','female'] as const).some(gender=>{const ancestor=parent(state,mate,gender);return ancestor&&triple(ancestor)?.last===name.last;});
 });
}
function addDirect(state:OriginRelations496,kind:RelationshipKind,a:OriginPerson496,b:OriginPerson496,random:OriginRandom496):void {
 const aId=kind==='parent'?a.pawn.id:Math.min(a.pawn.id,b.pawn.id),bId=kind==='parent'?b.pawn.id:Math.max(a.pawn.id,b.pawn.id);
 if(state.links.some(link=>link.kind===kind&&link.aId===aId&&link.bId===bId))return;
 state.links.push({kind,aId,bId,recordedAt:0});
 if(kind==='fiance'){
  // Both Core-only owners have the same null ideology. OnRelationCreated
  // chooses amongst the three allowed name-change history events once.
  (state.marriageNames??=new Map()).set(`${aId}:${bId}`,random.integer(0,3));
 }
}
function setParent(state:OriginRelations496,child:OriginPerson496,ancestor:OriginPerson496,random:OriginRandom496):void {
 const old=parent(state,child,sex(ancestor)==='male'?'male':'female');
 if(old&&old!==ancestor)state.links=state.links.filter(link=>link.kind!=='parent'||link.aId!==child.pawn.id||link.bId!==old.pawn.id);
 addDirect(state,'parent',child,ancestor,random);
}
function exPartner(state:OriginRelations496,a:OriginPerson496,b:OriginPerson496,random:OriginRandom496):void {
 addDirect(state,random.value()<.5?'ex-lover':'ex-spouse',a,b,random);
}
function resolveSpouseName(state:OriginRelations496,generated:OriginPerson496,request:MutableRequest496,random:OriginRandom496,create:OriginCreation496):void {
 if(request.fixedLastName!==undefined)return;
 const marriage=random.integer(0,3);if(marriage===2)return;
 const mate=spouse(state,generated);if(!mate)return;
 const man=sex(generated)===sex(mate)?(generated.pawn.id<mate.pawn.id?generated:mate):sex(generated)==='male'?generated:mate;
 const woman=man===generated?mate:generated,manName=triple(man),womanName=triple(woman);
 if(!manName||!womanName)return;
 // The Core method mutates the request after biography generation. Existing
 // labels stay as recorded; only birth surname bookkeeping can be changed.
 if(generated===woman&&marriage===1){man.birthLastName=create.birthName(man,random);request.fixedLastName=manName.last;}
 else if(generated===man&&marriage===1){request.fixedLastName=womanName.last;request.fixedBirthName=create.birthName(man,random);}
 else if(generated===woman){request.fixedLastName=manName.last;request.fixedBirthName=create.birthName(woman,random);}
 else {woman.birthLastName=create.birthName(man,random);request.fixedLastName=womanName.last;}
}
function resolveChildName(state:OriginRelations496,child:OriginPerson496,otherParent:OriginPerson496|undefined,request:MutableRequest496,random:OriginRandom496):void {
 if(request.fixedLastName!==undefined||definitelyMarriedName(state,child)||!wantsParentName(child))return;
 const childName=triple(child)!;
 if(!otherParent||!triple(otherParent)){if(random.value()<f(.875))request.fixedLastName=childName.last;return;}
 if(childName.last!==triple(otherParent)!.last)request.fixedLastName=childName.last;
}
function shareChildren(state:OriginRelations496,generated:OriginPerson496,other:OriginPerson496,extra:number,random:OriginRandom496):void {
 if(sex(generated)===sex(other))return;
 for(const child of children(state,other)){
  const chance=sex(generated)==='male'?originChildChance496(state,child,generated,other):originChildChance496(state,child,other,generated);
  if(random.value()<f(chance*f(extra)))setParent(state,child,generated,random);
 }
}
function parentParameters(state:OriginRelations496,generated:OriginPerson496,other:OriginPerson496,gender:'male'|'female',random:OriginRandom496):OriginParentRequest496 {
 const minimum=gender==='male'?14:16,maximum=gender==='male'?50:45,usual=gender==='male'?30:27;
 const oldest=f(Math.max(chronological(generated),chronological(other))+minimum),peak=f(oldest+f(usual-minimum)),end=f(oldest+f(maximum-minimum));
 const first=random.value(),second=random.value();
 const normal=f(f(Math.sqrt(f(-2*f(Math.log(first)))))*f(Math.sin(f(f(Math.PI*2)*second))));
 const age=f(peak+f(normal*f(normal<=0?f(f(peak-oldest)/2):f(f(end-peak)/2))));
 const chronologicalYears=Math.max(oldest,Math.min(end,age)),biologicalYears=random.float(minimum,Math.min(80,chronologicalYears));
 let lastName:string|undefined;
 if(!definitelyMarriedName(state,other)&&wantsParentName(other)){
  const name=triple(other)!,mother=parent(state,other,'female'),father=parent(state,other,'male');
  if(!mother&&!father){if(random.value()<.5)lastName=name.last;}
  else {const ancestorName=mother?triple(mother)?.last:father?triple(father)?.last:undefined;if(name.last!==ancestorName)lastName=name.last;}
 }
 return {sex:gender,biologicalYears,chronologicalYears,...lastName!==undefined?{lastName}:{},existingChild:other};
}
export function createOriginRelation496(state:OriginRelations496,generated:OriginPerson496,choice:OriginRelationChoice496,random:OriginRandom496,create:OriginCreation496,version=496):void {
 const {person:other,kind}=choice,request:MutableRequest496={};
 if(kind==='parent'){
  setParent(state,generated,other,random);
  const mate=oppositeSpouse(state,other);if(mate)setParent(state,generated,mate,random);
  if(wantsParentName(generated)){
   const mother=parent(state,generated,'female'),father=parent(state,generated,'male');
   let useFather=random.value()<.5||!mother;if(!father)useFather=false;
   request.fixedLastName=triple((useFather?father:mother)!)?.last;
  }
  return;
 }
 if(kind==='child'){
  setParent(state,other,generated,random);
  const remaining=parent(state,other,sex(generated)==='male'?'female':'male');
  resolveChildName(state,other,remaining,request,random);
  if(remaining){
   if(remaining.pawn.traits?.includes('gay'))addDirect(state,'ex-lover',generated,remaining,random);
   else if(random.value()<f(.85)&&!hasCurrentPartner(state,remaining,version)){addDirect(state,'spouse',generated,remaining,random);resolveSpouseName(state,generated,request,random,create);}
   else exPartner(state,generated,remaining,random);
  }
  return;
 }
 if(kind==='sibling'){
  const hadMother=!!parent(state,other,'female'),hadFather=!!parent(state,other,'male');
  let married=random.value()<f(.85);
  for(const gender of ['female','male'] as const){const existing=parent(state,other,gender);if(existing&&hasCurrentPartner(state,existing,version))married=false;}
  for(const gender of ['female','male'] as const){
   let ancestor=parent(state,other,gender);
   if(!ancestor){ancestor=create.generateParent(parentParameters(state,generated,other,gender,random),random);if(!state.people.includes(ancestor))state.people.push(ancestor);setParent(state,other,ancestor,random);}
   setParent(state,generated,ancestor,random);
  }
  const mother=parent(state,other,'female')!,father=parent(state,other,'male')!;
  if(!hadMother||!hadFather){
   if(mother.pawn.traits?.includes('gay')||father.pawn.traits?.includes('gay'))addDirect(state,'ex-lover',father,mother,random);
   else if(married){addDirect(state,'spouse',father,mother,random);if(triple(mother))resolveSpouseName(state,mother,{},random,create);}
   else exPartner(state,father,mother,random);
  }
  if(wantsParentName(generated)){
   if(random.value()<.5&&triple(father))request.fixedLastName=triple(father)!.last;
   else if(triple(mother))request.fixedLastName=triple(mother)!.last;
  }
  return;
 }
 addDirect(state,kind,generated,other,random);
 shareChildren(state,generated,other,kind==='fiance'?.7:kind==='lover'||kind==='ex-lover'?.35:1,random);
 if(kind==='spouse')resolveSpouseName(state,generated,request,random,create);
}
/** Both lotteries use the same initial discovery array. Relatives generated
 * by the first chosen relation enter later births' samples, not this second
 * snapshot, exactly as GeneratePawnRelations' local array does. */
export function generateOriginRelations496(state:OriginRelations496,generated:OriginPerson496,request:OriginRelationRequest496,random:OriginRandom496,create:OriginCreation496):void {
 const owned=state.people.filter(person=>!person.generating);
 const people=(request.version??496)>=STARTING_PAWN_FINDER_SCHEMA_519&&state.finder519?captureStartingPawnFinder519(state.finder519):
  [...owned.filter(person=>!person.player&&!dead(person)),...owned.filter(person=>person.player&&!dead(person)),
   ...owned.filter(person=>!person.player&&dead(person)),...owned.filter(person=>person.player&&dead(person))];
 generated.generating=true;state.people.push(generated);
 const blood=drawOriginRelation496(state,generated,people,ORIGIN_BLOOD_RELATIONS_496,request,random);
 if(blood)createOriginRelation496(state,generated,blood,random,create,request.version);
 if(request.generateNonFamily){const partner=drawOriginRelation496(state,generated,people,ORIGIN_PARTNER_RELATIONS_496,request,random);if(partner)createOriginRelation496(state,generated,partner,random,create,request.version);}
}
