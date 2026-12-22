import {isSchema256Or257} from './schema-compatibility-257.ts';
/** Strict independent guards; ROOT owns RAW/Decoder insertion and ordering.
 * Header O(1), per-tile O(1); full wrapper is for full RAW/checkpoints only. */
const record=(value:unknown):value is object=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype;
/** Most cells carry none of the fields read here: absence allocates nothing. */
const ABSENT=Object.freeze({present:false,valid:true,value:undefined});
function data(value:object,key:string|number):{present:boolean;valid:boolean;value:unknown} {
 if(!(key in value))return ABSENT;
 const d=Object.getOwnPropertyDescriptor(value,key);return d?{present:true,valid:Object.hasOwn(d,'value')&&d.enumerable===true,value:Object.hasOwn(d,'value')?d.value:undefined}:{present:true,valid:false,value:undefined};
}
export function validExplorationHeader256(raw:unknown,version:number):boolean {
 if(!record(raw))return false;const marker=data(raw,'exploration');if(!marker.valid)return false;
 const site=data(raw,'site');if(!site.valid)return false;let site3=false;
 if(site.present&&record(site.value)){const revision=data(site.value,'revision');if(!revision.valid)return false;site3=revision.value===3;}
 if(version<=255||!site3)return !marker.present;
 if(!isSchema256Or257(version)||!marker.present||!record(marker.value))return false;
 const revision=data(marker.value,'revision');return revision.valid&&revision.present&&revision.value===1&&Reflect.ownKeys(marker.value).length===1;
}
/** enabled must come from the already-validated actual map header. False and
 * undefined are not alternate serialized spellings of zero: absence alone. */
export function validExplorationTile256(tile:unknown,version:number,enabled:boolean):boolean {
 if(!record(tile))return false;const fog=data(tile,'fogged');return fog.valid&&(!fog.present||isSchema256Or257(version)&&enabled&&fog.value===true);
}
export function validateExploration256(raw:unknown,version:number):string[] {
 return validateExploration(raw,version,false);
}
/** Private graph from the text decoder and its synchronous migrations. */
export function validateDecodedExploration256(raw:unknown,version:number):string[] {
 return validateExploration(raw,version,true);
}
function validateExploration(raw:unknown,version:number,decodedSave:boolean):string[] {
 if(!validExplorationHeader256(raw,version))return ['Invalid local exploration marker/version.'];
 if(!record(raw))return ['Invalid exploration map.'];const tiles=data(raw,'tiles');if(!tiles.valid||!Array.isArray(tiles.value))return ['Invalid exploration tiles.'];
 if(decodedSave&&version<256){
  // The text reader owns the decoded data. Its actual array indices already
  // have enumerable value descriptors. Check each index and the same closed
  // tile shape in order. Even an inherited fog marker is still prohibited.
  const cells:unknown[]=tiles.value;
  for(let i=0;i<cells.length;i++){
   if(!Object.hasOwn(cells,i))return ['Invalid prospective fog cell.'];
   const tile=cells[i];if(!record(tile)||'fogged' in tile)return ['Invalid prospective fog cell.'];
  }
  return [];
 }
 const enabled=data(raw,'exploration').present;
 if(decodedSave){
  // Same decoded array as above: its indices are enumerable values.
  const cells:unknown[]=tiles.value;
  for(let i=0;i<cells.length;i++)if(!Object.hasOwn(cells,i)||!validExplorationTile256(cells[i],version,enabled))return ['Invalid prospective fog cell.'];
  return [];
 }
 for(let i=0;i<tiles.value.length;i++){const item=data(tiles.value,i);if(!item.present||!item.valid||!validExplorationTile256(item.value,version,enabled))return ['Invalid prospective fog cell.'];}return [];
}
