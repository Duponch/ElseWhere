import type {StartingPossession501} from './starting-possessions-501.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {Structure} from './types.ts';

export const STARTING_PACKED_SCHEMA_514=514;
/** Core StuffDefs order, filtered by Metallic/Woody/Stony. RandomStuffFor
 * chooses uniformly, including the generated five block definitions. */
export const STARTING_FURNITURE_STUFF_514=['silver','gold','steel','plasteel','wood','uranium','jade','sandstone-blocks','granite-blocks','limestone-blocks','slate-blocks','marble-blocks'] as const;
export type StartingFurnitureStuff514=typeof STARTING_FURNITURE_STUFF_514[number];
const kinds={Urn:'urn',PlantPot:'flower-pot',SunLamp:'sun-lamp',GameOfUrBoard:'game-of-ur-board',Telescope:'telescope'} as const;
const labels={Urn:'Urne',PlantPot:'Pot de fleurs',SunLamp:'Lampe solaire',GameOfUrBoard:'Plateau du jeu royal d’Ur',Telescope:'Télescope'} as const;
export const isStartingPackedPossession514=(def:string):boolean=>Object.hasOwn(kinds,def);
export const startingPackedPossessionLabel514=(def:string):string|undefined=>Object.hasOwn(labels,def)?labels[def as keyof typeof labels]:undefined;
export function startingFurnitureStuffs514(def:string):readonly StartingFurnitureStuff514[]|undefined {
 if(!isStartingPackedPossession514(def)||def==='SunLamp'||def==='Telescope')return;
 return def==='Urn'?STARTING_FURNITURE_STUFF_514.filter(stuff=>stuff!=='wood'):STARTING_FURNITURE_STUFF_514;
}
export interface StartingPackedReceipt514 extends StartingPossession501 {readonly id:number;readonly innerId514:number;readonly pawnId:number;readonly stuff514?:StartingFurnitureStuff514}
export interface StartingPackedFurniture514 extends Omit<PackedFurniture,'owner'> {minifiedId514:number;forbidden514:true;owner:{type:'starting-pod';podId:number}}

/** Quality is requested on the wrapper, which has no CompQuality. Core's
 * normal inner quality survives and there is no random quality draw. The
 * unspawned pose is canonical local data; only the outer owner has a cell. */
export function newStartingPackedFurniture514(receipt:StartingPackedReceipt514,podId:number,version:number):StartingPackedFurniture514|undefined {
 if(version<STARTING_PACKED_SCHEMA_514||!isStartingPackedPossession514(receipt.def)||receipt.count!==1)return;
 const allowed=startingFurnitureStuffs514(receipt.def);
 if(allowed?!allowed.includes(receipt.stuff514!):receipt.stuff514!==undefined)return;
 const kind=kinds[receipt.def as keyof typeof kinds],building:Structure={id:receipt.innerId514,kind,x:0,z:0,orientation:0,footprint:'standard',material:receipt.stuff514??'steel',
  ...(kind==='flower-pot'||kind==='game-of-ur-board'?{quality:'normal' as const}:{}),
  ...(kind==='flower-pot'?{flower:{allowSow:true}}:{}),...(kind==='sun-lamp'?{power:{on:false,parentId:null}}:{})};
 return {building,minifiedId514:receipt.id,forbidden514:true,owner:{type:'starting-pod',podId}};
}
/** One entry only: the caller keeps the real selected pawn / receipt order,
 * interleaved with every other possession's MakeThing and random draws. */
export function materializeStartingPackedPossession514(world:{readonly schemaVersion:number;nextId:number},possession:StartingPossession501,pawnId:number,random:Pick<WorldGenerationRandom,'integer'>):{receipt:StartingPackedReceipt514;packed:StartingPackedFurniture514}|undefined {
 if(world.schemaVersion<STARTING_PACKED_SCHEMA_514||!isStartingPackedPossession514(possession.def)||possession.count===0)return;
 if(possession.count!==1||!Number.isSafeInteger(world.nextId+2))throw Error('Le mobilier du départ dépasse sa réserve d’identifiants.');
 const allowed=startingFurnitureStuffs514(possession.def),stuff514=allowed?.[random.integer(0,allowed.length)],innerId514=world.nextId++,id=world.nextId++;
 const receipt:StartingPackedReceipt514={...possession,id,innerId514,pawnId,...stuff514?{stuff514}:{}};
 return {receipt,packed:newStartingPackedFurniture514(receipt,0,world.schemaVersion)!};
}
export function validStartingPackedReceipts514(value:unknown,version:number):value is StartingPackedReceipt514[] {
 if(version<STARTING_PACKED_SCHEMA_514||!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<1||value.length>6||Reflect.ownKeys(value).length!==value.length+1)return false;
 const ids=new Set<number>();
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));if(!field?.enumerable||!Object.hasOwn(field,'value'))return false;
  const row=field.value;if(!row||Object.getPrototypeOf(row)!==Object.prototype)return false;
  const keys=['def','count','id','innerId514','pawnId',...(Object.hasOwn(row,'stuff514')?['stuff514']:[])];
  if(Reflect.ownKeys(row).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(row,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))return false;
  if(typeof row.def!=='string'||row.count!==1||![row.id,row.innerId514,row.pawnId].every(n=>Number.isSafeInteger(n)&&n>0)||row.innerId514<=row.pawnId||row.id!==row.innerId514+1||ids.has(row.id)||ids.has(row.innerId514))return false;
  const allowed=startingFurnitureStuffs514(row.def);if(!isStartingPackedPossession514(row.def)||(allowed?!allowed.includes(row.stuff514):Object.hasOwn(row,'stuff514')))return false;
  ids.add(row.id);ids.add(row.innerId514);
 }
 return true;
}
