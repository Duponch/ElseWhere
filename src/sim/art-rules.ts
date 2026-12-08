import type { Pawn } from './types.ts';
import { METAL_CRAFTS_SCHEMA_554,stuffCount554 } from './stuff-volume-554.ts';
import type { SkillRecord } from './skills.ts';

export const ART_MATERIALS=['wood','steel','jade','granite-blocks','limestone-blocks','marble-blocks','sandstone-blocks','slate-blocks','silver','gold','plasteel','uranium'] as const;
/** Schema 554: the Metallic stuff Core sculptures also take. */
export const ART_METALS_554=['silver','gold','plasteel','uranium'] as const;
const isArtMetal554=(v:unknown):boolean=>v==='silver'||v==='gold'||v==='plasteel'||v==='uranium';
export type ArtMaterial=typeof ART_MATERIALS[number];
export type ArtRecipe='small-sculpture'|'large-sculpture'|'grand-sculpture';
export const isArtMaterial=(v:unknown,version=256):v is ArtMaterial=>(version>=256||v!=='jade')&&(version>=METAL_CRAFTS_SCHEMA_554||!isArtMetal554(v))&&(ART_MATERIALS as readonly unknown[]).includes(v);
/** Bill filters: older records never name a metal sculpture stuff. */
export const artMaterialAt554=(recipe:unknown,material:unknown,version:number):boolean=>version>=METAL_CRAFTS_SCHEMA_554||!isArtRecipe(recipe)||!isArtMetal554(material);
/** Core SculptureBase defaultIngredientFilter disallows gold, silver, plasteel, jade and uranium. */
export const artInitialMaterial554=(material:unknown):boolean=>material!=='jade'&&!isArtMetal554(material);
/** Core CostListAdjusted: silver and gold are smallVolume, ten units per stuff count. */
export const artUnits554=(recipe:ArtRecipe,material:ArtMaterial):number=>stuffCount554(material,recipe==='small-sculpture'?50:recipe==='large-sculpture'?100:400);
/** Bounds of one staged ingredient and of a whole task: a 554 gold or silver
 * pile holds up to 500, a task the material's own count. */
export const artIngredientLimit554=(recipe:ArtRecipe,version:number):number=>version>=METAL_CRAFTS_SCHEMA_554?500:recipe==='small-sculpture'?50:recipe==='large-sculpture'?100:400;
export const artTaskUnits554=(recipe:ArtRecipe,ingredients:readonly {item:unknown}[],version:number):number=>{const m=ingredients[0]?.item;return isArtMaterial(m,version)?artUnits554(recipe,m):-1;};
export const artStackLimit554=(material:ArtMaterial):number=>material==='silver'||material==='gold'?500:75;
export const isArtRecipe=(v:unknown):v is ArtRecipe=>v==='small-sculpture'||v==='large-sculpture'||v==='grand-sculpture';
/** Core WorkToMake (not WorkToBuild), 10 Core ticks per local tick. */
const factors:Record<ArtMaterial,number>={wood:.7,steel:1,jade:1.4,'granite-blocks':1.3,'limestone-blocks':1.3,'marble-blocks':1.15,'sandstone-blocks':1.1,'slate-blocks':1.3,silver:1,gold:.9,plasteel:2.2,uranium:1.9};
export const artWorkTotal=(recipe:ArtRecipe,material:ArtMaterial):number=>Math.round((recipe==='small-sculpture'?1800:recipe==='large-sculpture'?3000:10500)*factors[material]*10000);
export const artisticSkill=(pawn:Pawn):SkillRecord=>pawn.skills.artistic??{level:0,xp:0,dailyXp:0,passion:0};
