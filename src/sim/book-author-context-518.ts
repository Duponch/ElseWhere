import type {OriginPerson496,OriginRelations496} from './starting-origin-relations-496.ts';
import type {StartingNameState490} from './starting-solid-name-490.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {FreeBookHuman521} from './starting-book-redress-521.ts';
import type {StartingNameContext} from './starting-name-bank.ts';

/** Observations at Book.GenerateBook, never reconstructed from displayed names.
 * The caller may allocate the transient Pawn/gear Things from the real birth
 * frontier. No temporary author is inserted into the colony by this view. */
export interface BookAuthorContext518 {
 readonly factions:readonly {readonly id:number;readonly def:string;readonly tech:number}[];
 readonly freeWorldPawnCount:number;
 readonly freeHumanFactions?:ReadonlySet<number|null>;
 readonly currentYear?:number;
 readonly allocate?:()=>number;
 readonly twelfthTemperatures?:readonly [number,number];
 readonly onNameState?:(state:StartingNameState490)=>void;
 readonly currentNameState524?:()=>StartingNameState490|undefined;
 /** Finder order supplied by the actual draft, including the chooser slots. */
 readonly discovery?:{readonly people:readonly OriginPerson496[];readonly links:Readonly<OriginRelations496['links']>};
 /** Actual faction hostility, when a discovery graph is available. */
 readonly hostile?:(factionId:number|null,generatedFactionId?:number|null)=>boolean;
 readonly redress521?:{
  select(factionId:number|null,random:WorldGenerationRandom):FreeBookHuman521|undefined;
  depart(row:FreeBookHuman521):void;
 };
 readonly relate522?:(author:OriginPerson496,random:WorldGenerationRandom,names?:StartingNameContext)=>{commit():void;adaptations:readonly string[]};
}
