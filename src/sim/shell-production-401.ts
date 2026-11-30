/** Core MakeableShellBase, with the two shell defs already in the catalogue. */
export const SHELL_PRODUCTION_401={
 'make-shell-high-explosive':{output:'shell-high-explosive',steel:15,chemfuel:15},
 'make-shell-incendiary':{output:'shell-incendiary',steel:10,chemfuel:20},
} as const;
export type ShellRecipe401=keyof typeof SHELL_PRODUCTION_401;
export const isShellRecipe401=(recipe:unknown):recipe is ShellRecipe401=>typeof recipe==='string'&&Object.hasOwn(SHELL_PRODUCTION_401,recipe);
export const SHELL_RECIPE_WORK_401=80;
export const SHELL_RECIPE_SKILL_401=4;
export function validShellIngredients401(recipe:ShellRecipe401,parts:readonly {item:string;quantity:number}[]):boolean {
 const needed=SHELL_PRODUCTION_401[recipe];
 let steel=0,chemfuel=0;
 for(const p of parts){
  if(p.item==='steel')steel+=p.quantity;
  else if(p.item==='chemfuel')chemfuel+=p.quantity;
  else return false;
 }
 return steel===needed.steel&&chemfuel===needed.chemfuel;
}
