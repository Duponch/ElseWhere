import {captureRelationshipIndex,RELATIONSHIP_IMPORTANCE,RELATIONSHIP_OPINION,type RelationshipLink,type RelationshipViewKind} from './relationship-state.ts';
import {validStartingOriginalRequest256,type StartingOriginalRequest256} from './starting-original-request-256.ts';
import {plainWorldPawnData256} from './world-pawn-save-256.ts';
import type {OriginPerson496} from './starting-origin-relations-496.ts';

export interface StartingSocialRelation {
 readonly candidateId:number;
 readonly otherId:number;
 readonly name:string;
 readonly kinds:readonly RelationshipViewKind[];
}
export interface StartingPawnsPreview {
 readonly party:StartingOriginalRequest256;
 readonly relations:readonly StartingSocialRelation[];
}

/** Before landing, Core knows the chooser's people and faction leaders.
 * Generated relatives enter the graph but are not automatically discovered. */
export function startingSocialPreview(party:StartingOriginalRequest256,people:readonly OriginPerson496[],links:readonly RelationshipLink[],leaderIds:readonly number[]):StartingPawnsPreview {
 const rosterIds=new Set(party.roster.flatMap(row=>row.birthId496===undefined?[]:[row.birthId496]));
 const seen=new Set([...rosterIds,...leaderIds]);
 const known=people.filter(person=>seen.has(person.pawn.id));
 // A new game is always created at the current schema (617+): Core's implied
 // blood, step and in-law relations are listed, as Core's social card lists GetRelations.
 const index=captureRelationshipIndex({links:[...links]},{implied617:true});
 const relations:StartingSocialRelation[]=[];
 for(const candidateId of rosterIds){
  const rows=known.flatMap(({pawn})=>{
   const kinds=index.kinds(candidateId,pawn.id);
   return kinds.length?[{candidateId,otherId:pawn.id,name:pawn.name,kinds}]:[];
  });
  const opinion=(row:StartingSocialRelation)=>row.kinds.reduce((total,kind)=>total+RELATIONSHIP_OPINION[kind],0);
  rows.sort((a,b)=>RELATIONSHIP_IMPORTANCE[b.kinds[0]!]-RELATIONSHIP_IMPORTANCE[a.kinds[0]!]||opinion(b)-opinion(a)||a.otherId-b.otherId);
  relations.push(...rows);
 }
 return {party,relations};
}

/** Presentation metadata never enters the authoritative start request. */
export function validStartingPawnsPreview(value:unknown):value is StartingPawnsPreview {
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||Reflect.ownKeys(value).length!==2)return false;
 const party=Object.getOwnPropertyDescriptor(value,'party'),rows=Object.getOwnPropertyDescriptor(value,'relations');
 if(!party?.enumerable||!rows?.enumerable||!Object.hasOwn(party,'value')||!Object.hasOwn(rows,'value')||!validStartingOriginalRequest256(party.value))return false;
 const relations:unknown=rows.value;
 if(!Array.isArray(relations)||relations.length>1024||!plainWorldPawnData256(relations))return false;
 const ids=new Set(party.value.roster.map(row=>row.birthId496)),seen=new Set<string>();
 for(const row of relations){
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==4||!Number.isSafeInteger(row.candidateId)||!ids.has(row.candidateId)
   ||!Number.isSafeInteger(row.otherId)||row.otherId<1||row.otherId===row.candidateId||typeof row.name!=='string'||row.name.length<1||row.name.length>80||/[\u0000-\u001f\u007f]/u.test(row.name)
   ||!Array.isArray(row.kinds)||row.kinds.length<1||row.kinds.length>Object.keys(RELATIONSHIP_IMPORTANCE).length||new Set(row.kinds).size!==row.kinds.length
   ||!row.kinds.every((kind:unknown)=>typeof kind==='string'&&Object.hasOwn(RELATIONSHIP_IMPORTANCE,kind)))return false;
  const key=`${row.candidateId}:${row.otherId}`;if(seen.has(key))return false;seen.add(key);
 }
 return true;
}
