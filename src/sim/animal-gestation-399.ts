export interface AnimalGestation {fatherId:number;progress:number;coreProgress399?:number}
export const gestationProgress399=(severity:number,duration:number):number=>Math.floor(severity*duration);

export function keepCoreGestation399(pregnancy:AnimalGestation,duration:number,factor:number):boolean {
  // With no growth, preserve an old integer clock until there is an actual
  // advance. Converting its ratio to float can floor it one tick backwards.
  if(factor===0)return pregnancy.progress===duration;
  const current=pregnancy.coreProgress399??Math.fround(pregnancy.progress/duration);
  const gain=Math.fround(Math.fround(factor/Math.fround(duration*10))*10);
  const next=Math.min(1,Math.fround(current+gain));
  pregnancy.coreProgress399=next;
  pregnancy.progress=gestationProgress399(next,duration);
  return next===1;
}

export function validCoreGestation399(pregnancy:{progress?:unknown;coreProgress399?:unknown},duration:number,version:number):boolean {
  if(!Object.hasOwn(pregnancy,'coreProgress399'))return true;
  const severity=pregnancy.coreProgress399;
  return version>=399&&typeof severity==='number'&&severity>=0&&severity<=1&&severity===Math.fround(severity)&&
    pregnancy.progress===gestationProgress399(severity,duration);
}
