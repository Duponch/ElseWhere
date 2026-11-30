/** Numeric facts from Core 1.6.4871 ShellBase and the loaded projectile defs.
 * This catalogue has no runtime dependencies. */
export const MORTAR_SHELLS_404={
  'shell-high-explosive':{label:'Obus explosif',radius:2.9,damage:'bomb',amount:50,market:55,color:0x8c925b},
  'shell-incendiary':{label:'Obus incendiaire',radius:2.9,damage:'flame',amount:10,market:55,color:0xb1744f},
  'shell-emp':{label:'Obus IEM',radius:8.9,damage:'emp',amount:50,market:55,color:0x638292},
  'shell-smoke':{label:'Obus fumigène',radius:7.2,damage:'smoke',amount:0,market:55,color:0xbdb8a3},
  'shell-firefoam':{label:'Obus à mousse',radius:5,damage:'foam',amount:999999,market:55,color:0x8db5a5},
  'shell-antigrain':{label:'Ogive antigrain',radius:14.9,damage:'bomb',amount:550,market:1200,color:0xba9c68},
} as const;
export type MortarShell404=keyof typeof MORTAR_SHELLS_404;
export type SpecializedShell404=Exclude<MortarShell404,'shell-high-explosive'|'shell-incendiary'>;
export const SPECIALIZED_SHELLS_404=['shell-emp','shell-smoke','shell-firefoam','shell-antigrain'] as const;
export const isMortarShell404=(value:unknown):value is MortarShell404=>typeof value==='string'&&Object.hasOwn(MORTAR_SHELLS_404,value);
export const isSpecializedShell404=(value:unknown):value is SpecializedShell404=>value==='shell-emp'||value==='shell-smoke'||value==='shell-firefoam'||value==='shell-antigrain';
export const MORTAR_SHOT_SPEED_404=41/100;
export const MORTAR_SHOT_ARC_404=4;
export const MORTAR_WARMUP_404=240;
export const MORTAR_COOLDOWN_404=1680;
export const MORTAR_BARREL_SHOTS_404=20;
export const MORTAR_BARREL_404='reinforced-barrel';
export const futureMortarItem404=(item:unknown,version:number)=>version<404&&(isSpecializedShell404(item)||item===MORTAR_BARREL_404);
const item=(label:string,kind:'shell'|'component',stackLimit:number,color:number)=>({label,kind,stackLimit,color,nutrition:0,maxIngest:0});
export const SPECIALIZED_SHELL_ITEMS_404=Object.fromEntries(SPECIALIZED_SHELLS_404.map(id=>{
  const facts=MORTAR_SHELLS_404[id];return [id,{...item(facts.label,'shell',25,facts.color),kind:'shell' as const}];
})) as Record<SpecializedShell404,ReturnType<typeof item>&{kind:'shell'}>;
export const MORTAR_BARREL_ITEM_404={...item('Canon renforcé','component',25,0x737b71),kind:'component' as const};
