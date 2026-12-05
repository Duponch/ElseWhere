import {createOriginRelation496,drawOriginRelation496,ORIGIN_BLOOD_RELATIONS_496,ORIGIN_PARTNER_RELATIONS_496,type OriginCreation496,type OriginPerson496,type OriginRelationChoice496,type OriginRelationRequest496,type OriginRelations496,type OriginRandom496} from './starting-origin-relations-496.ts';
import {captureRelationshipIndex,type RelationshipLink} from './relationship-state.ts';

export const STARTING_BOOK_RELATIONS_SCHEMA_522=522;
export interface BookOriginEffects522 {
 readonly people:readonly OriginPerson496[];
 readonly parents:readonly OriginPerson496[];
 readonly links:readonly RelationshipLink[];
 readonly marriageNames:ReadonlyMap<string,number>;
 readonly adaptations:readonly string[];
}

/** Use one immutable discovery array for both lotteries. The second reads
 * the first relation's real graph and consumes the ongoing book stream. */
export function drawStartingBookRelations522(generated:OriginPerson496,discovery:readonly OriginPerson496[],detached:readonly OriginPerson496[],links:readonly RelationshipLink[],request:OriginRelationRequest496,random:OriginRandom496,create:OriginCreation496,canGenerateParents:(child:OriginPerson496)=>boolean):BookOriginEffects522 {
 const people=discovery.map(person=>({...person}));
 const state:OriginRelations496={people:[...people,...detached.map(person=>({...person})),generated],links:links.map(link=>({...link}))};
 const parents:OriginPerson496[]=[],adaptations:string[]=[];
 const prompt={...create,generateParent(input:Parameters<OriginCreation496['generateParent']>[0],draw:OriginRandom496){
  const parent=create.generateParent(input,draw);parents.push(parent);return parent;
 }};
 const apply=(choice:OriginRelationChoice496|undefined)=>{
  if(!choice)return;
  if(choice.kind==='sibling'&&!canGenerateParents(choice.person)){
   const ids=captureRelationshipIndex({links:state.links}).parents(choice.person.pawn.id);
   const genders=new Set(ids.map(id=>state.people.find(slot=>slot.pawn.id===id)?.pawn.nativeHuman?.gender).filter(Boolean));
   if(genders.size<2){adaptations.push(`Parent du chef ${choice.person.pawn.id} : naissance de son PawnKind encore adaptée.`);return;}
  }
  createOriginRelation496(state,generated,choice,random,prompt,request.version);
 };
 apply(drawOriginRelation496(state,generated,people,ORIGIN_BLOOD_RELATIONS_496,request,random));
 if(request.generateNonFamily)apply(drawOriginRelation496(state,generated,people,ORIGIN_PARTNER_RELATIONS_496,request,random));
 return {people:state.people,parents,links:state.links,marriageNames:state.marriageNames??new Map(),adaptations};
}
