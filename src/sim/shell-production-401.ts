/** Numeric recipes at the machining table. Alternate Classic Mortars costs
 * belong to that difficulty option. Elsewhere uses the Core standard mode. */
export const SHELL_PRODUCTION_401={
 'make-shell-high-explosive':{output:'shell-high-explosive',steel:15,chemfuel:15,component:0,research:'mortars',version:401},
 'make-shell-incendiary':{output:'shell-incendiary',steel:10,chemfuel:20,component:0,research:'mortars',version:401},
 'make-shell-emp':{output:'shell-emp',steel:15,chemfuel:0,component:2,research:'microelectronics',version:404},
 'make-shell-smoke':{output:'shell-smoke',steel:25,chemfuel:0,component:0,research:'mortars',version:404},
 'make-shell-firefoam':{output:'shell-firefoam',steel:25,chemfuel:0,component:0,research:'firefoam',version:404},
} as const;
export type ShellRecipe401=keyof typeof SHELL_PRODUCTION_401;
export const isShellRecipe401=(recipe:unknown):recipe is ShellRecipe401=>typeof recipe==='string'&&Object.hasOwn(SHELL_PRODUCTION_401,recipe);
export const shellRecipeAvailable401=(recipe:unknown,version:number):recipe is ShellRecipe401=>
 isShellRecipe401(recipe)&&version>=SHELL_PRODUCTION_401[recipe].version;
export const SHELL_RECIPE_MATERIALS_401=['steel','chemfuel','component'] as const;
export function shellQuota401(recipe:ShellRecipe401,item:string):number {
 const material=SHELL_RECIPE_MATERIALS_401.find(key=>key===item);
 return material?SHELL_PRODUCTION_401[recipe][material]:0;
}
export const SHELL_RECIPE_WORK_401=80;
export const SHELL_RECIPE_SKILL_401=4;
export function validShellIngredients401(recipe:ShellRecipe401,parts:readonly {item:string;quantity:number}[]):boolean {
 const needed=SHELL_PRODUCTION_401[recipe];
 return parts.every(part=>shellQuota401(recipe,part.item)>0)
  &&SHELL_RECIPE_MATERIALS_401.every(item=>parts.reduce((n,p)=>n+(p.item===item?p.quantity:0),0)===needed[item]);
}
