export interface ArtInscription391 {
  title?:string;
  author?:string;
  taleRef?:{seed:number;tale?:string;nativeTale408?:number};
}

/** A native creation has an author identity and date. An inscription may
 * survive independently of both, including on furniture with CompArt. */
export interface ArtProvenance {
  authorId?:number;
  createdAt?:number;
  inscription391?:ArtInscription391;
}

const plain=(v:unknown,keys:readonly string[]):v is Record<string,unknown>=>{
  if(!v||typeof v!=='object'||Array.isArray(v))return false;
  const proto=Object.getPrototypeOf(v);
  return (proto===Object.prototype||proto===null)&&Reflect.ownKeys(v).every(k=>{
    const d=Object.getOwnPropertyDescriptor(v,k)!;
    return typeof k==='string'&&keys.includes(k)&&d.enumerable&&Object.hasOwn(d,'value');
  });
};
const validText=(v:unknown):boolean=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const integer=(v:unknown,min:number,max:number):boolean=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;

export function validArtProvenance(art:unknown,version:number,tick:number,nextId=Number.MAX_SAFE_INTEGER):art is ArtProvenance {
  if(!plain(art,version>=391?['authorId','createdAt','inscription391']:['authorId','createdAt']))return false;
  const native=Object.hasOwn(art,'authorId')||Object.hasOwn(art,'createdAt');
  if(native&&(!integer(art.authorId,1,nextId-1)||!integer(art.createdAt,0,tick)))return false;
  if(!Object.hasOwn(art,'inscription391'))return native;
  const ink=art.inscription391;
  if(!plain(ink,['title','author','taleRef'])||Object.hasOwn(ink,'title')&&!validText(ink.title)||Object.hasOwn(ink,'author')&&!validText(ink.author))return false;
  if(!Object.hasOwn(ink,'taleRef'))return true;
  const reference=ink.taleRef;
  return plain(reference,version>=408?['seed','tale','nativeTale408']:['seed','tale'])&&integer(reference.seed,0,2147483647)
    &&(!Object.hasOwn(reference,'nativeTale408')||!Object.hasOwn(reference,'tale')&&integer(reference.nativeTale408,1,Number.MAX_SAFE_INTEGER))
    &&(!Object.hasOwn(reference,'tale')||typeof reference.tale==='string'&&/^Tale_\d{1,10}$/.test(reference.tale));
}
