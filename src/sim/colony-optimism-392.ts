import type {MoodThought} from './mood.ts';
import type {Pawn} from './types.ts';

export const COLONY_OPTIMISM_DURATION_CORE=8*60000;
export interface ColonyOptimism392 {stage:'optimism'|'hope';ageCore:number}

export function renewColonyOptimism392(pawn:Pawn):void {
  pawn.colonyOptimism392={stage:'optimism',ageCore:0};
}

/** Thought_Memory ages in Need_Mood's 150-tick pass. Its nextThought starts
 * at age zero after the last interval in which the old thought still exists. */
export function advanceColonyOptimism392(pawn:Pawn):void {
  const memory=pawn.colonyOptimism392;
  if(!memory||pawn.state==='dead'||pawn.cryptosleepHeldAt271!==undefined||pawn.shipCryptosleepHeldAt277!==undefined)return;
  memory.ageCore+=150;
  if(memory.ageCore<=COLONY_OPTIMISM_DURATION_CORE)return;
  if(memory.stage==='hope')delete pawn.colonyOptimism392;
  else {memory.stage='hope';memory.ageCore=0;}
}

const OPTIMISM:MoodThought=Object.freeze({id:'colony-optimism',label:'Optimisme de nouvelle colonie',kind:'memory',offset:10,description:'Le début d’une nouvelle colonie donne confiance.'});
const HOPE:MoodThought=Object.freeze({id:'colony-hope',label:'Espoir de nouvelle colonie',kind:'memory',offset:5,description:'L’optimisme du début a laissé place à l’espoir.'});
export const colonyOptimismThought392=(memory:ColonyOptimism392):MoodThought=>memory.stage==='hope'?HOPE:OPTIMISM;

export function validColonyOptimism392(pawn:Record<string,unknown>,version:number):boolean {
  if(!('colonyOptimism392' in pawn))return true;
  const descriptor=Object.getOwnPropertyDescriptor(pawn,'colonyOptimism392');
  if(!descriptor)return false;
  const memory=descriptor.value as Record<string,unknown>|undefined;
  if(version<392||!descriptor.enumerable||!Object.hasOwn(descriptor,'value')||!memory||Object.getPrototypeOf(memory)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(memory);
  if(keys.length!==2||keys.some(k=>{
    const field=Object.getOwnPropertyDescriptor(memory,k)!;
    return k!=='stage'&&k!=='ageCore'||!field.enumerable||!Object.hasOwn(field,'value');
  }))return false;
  const age=memory.ageCore;
  return (memory.stage==='optimism'||memory.stage==='hope')&&typeof age==='number'&&Number.isInteger(age)&&age>=0&&age<=COLONY_OPTIMISM_DURATION_CORE;
}
