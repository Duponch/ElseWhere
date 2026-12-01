export const TORNADO_MIN_CORE_421=2700;
export const TORNADO_MAX_CORE_421=10080;
export const TORNADO_FADE_CORE_421=120;
export interface Tornado421 {
  id:number;x:number;z:number;direction:number;createdAtCore:number;
  untilCore:number;fadeAtCore?:number;
}

export function tornadoFade421(t:Tornado421,core:number):number {
  const into=(core-t.createdAtCore)/TORNADO_FADE_CORE_421;
  const out=t.fadeAtCore===undefined?1:1-(core-t.fadeAtCore)/TORNADO_FADE_CORE_421;
  return Math.max(0,Math.min(1,into,out));
}
