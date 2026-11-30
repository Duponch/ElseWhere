import {MACE_DEFINITIONS_269,MACE_MATERIALS_269,type MaceMaterial269} from './mace-content-269.ts';

export type BreachAxeMaterial402=Exclude<MaceMaterial269,'wood'>;
export type BreachAxe402=`${BreachAxeMaterial402}-breach-axe`;
export const BREACH_AXE_MATERIALS_402=MACE_MATERIALS_269.filter((m):m is BreachAxeMaterial402=>m!=='wood');
export const BREACH_AXES_402=BREACH_AXE_MATERIALS_402.map(m=>`${m}-breach-axe` as const);
export const isBreachAxe402=(v:unknown):v is BreachAxe402=>typeof v==='string'&&(BREACH_AXES_402 as readonly string[]).includes(v);
export const breachAxeMaterial402=(item:BreachAxe402):BreachAxeMaterial402=>item.slice(0,-11) as BreachAxeMaterial402;
export const breachAxeStuff402=(item:BreachAxe402)=>MACE_DEFINITIONS_269[breachAxeMaterial402(item)];
export const breachAxeLabel402=(item:BreachAxe402)=>`Hache de brèche en ${breachAxeStuff402(item).label}`;
export const breachAxeWorkTicks402=(m:BreachAxeMaterial402)=>MACE_DEFINITIONS_269[m].workTicks*5/6;
export const breachAxeValue402=(item:BreachAxe402)=>{
  const m=breachAxeMaterial402(item),stuff=breachAxeStuff402(item);
  return stuff.units*stuff.price+breachAxeWorkTicks402(m)*10*.0036;
};
export const BREACH_AXE_ITEMS_402=Object.fromEntries(BREACH_AXES_402.map(item=>[item,{
  label:breachAxeLabel402(item),kind:'weapon' as const,stackLimit:1,nutrition:0,maxIngest:0,color:breachAxeStuff402(item).color,
}])) as Record<BreachAxe402,{label:string;kind:'weapon';stackLimit:1;nutrition:0;maxIngest:0;color:number}>;

const AXE_ACTIONS={
  'haft-blunt':{power:9,kind:'blunt',cooldown:120},
  'haft-poke':{power:9,kind:'poke',cooldown:120},
  demolish:{power:7.5,kind:'blunt',cooldown:60},
} as const;
type AxeAction=keyof typeof AXE_ACTIONS;
export type BreachAxeTool402=`${BreachAxe402}-${AxeAction}`;
const axeTools402=new Map(BREACH_AXES_402.flatMap(item=>(Object.keys(AXE_ACTIONS) as AxeAction[]).map(action=>{
  const {bluntMultiplier,cooldownMultiplier}=breachAxeStuff402(item),base=AXE_ACTIONS[action];
  return [`${item}-${action}` as const,{
    damage:base.power*bluntMultiplier,kind:base.kind,cooldownCore:Math.round(base.cooldown*cooldownMultiplier),
  }] as const;
})));
export const AXE_ACTIONS_402=Object.keys(AXE_ACTIONS) as AxeAction[];
export const isBreachAxeTool402=(v:unknown):v is BreachAxeTool402=>typeof v==='string'&&axeTools402.has(v as BreachAxeTool402);
export const breachAxeTool402=(v:BreachAxeTool402)=>axeTools402.get(v)!;
