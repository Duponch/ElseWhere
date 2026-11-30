/** A closed Core Quest, with the evidence left after QuestPart cleanup.
 * A historical receipt is never an active site, delivery or reward owner. */
export interface QuestReceipt408 {
  id:number;
  root:string;
  title:string;
  outcome:'Success'|'Fail'|'InvalidPreAcceptance'|'Unknown';
  body?:string;
  appearanceCore?:number;
  acceptanceCore?:number;
  cleanupCore?:number;
  acceptedBy?:string;
  hidden?:true;
  parts:string[];
}

export const QUEST_RECEIPT_LIMIT_408=2048;
export const isQuestOutcome408=(value:unknown):value is QuestReceipt408['outcome']=>
  value==='Success'||value==='Fail'||value==='InvalidPreAcceptance'||value==='Unknown';

const txt=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length>0&&value.length<=max;
const tick=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const keys=['id','root','title','outcome','body','appearanceCore','acceptanceCore','cleanupCore','acceptedBy','hidden','parts'];
export function validQuestReceipt408(value:unknown):value is QuestReceipt408 {
  if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype||!Reflect.ownKeys(value).every(key=>{
    const d=Object.getOwnPropertyDescriptor(value,key)!;
    return typeof key==='string'&&keys.includes(key)&&d.enumerable&&Object.hasOwn(d,'value');
  }))return false;
  const q=value as QuestReceipt408;
  return tick(q.id)&&txt(q.root,200)&&txt(q.title,300)&&isQuestOutcome408(q.outcome)
    &&(!Object.hasOwn(q,'body')||txt(q.body,8192))
    &&(!Object.hasOwn(q,'acceptedBy')||txt(q.acceptedBy,200))
    &&(!Object.hasOwn(q,'hidden')||q.hidden===true)
    &&['appearanceCore','acceptanceCore','cleanupCore'].every(k=>!Object.hasOwn(q,k)||tick(q[k as keyof QuestReceipt408]))
    &&Array.isArray(q.parts)&&q.parts.length<=128&&[...q.parts].every(v=>txt(v,200));
}
