import {authorAccepted565} from './absent-author-565.ts';
import {furnitureBecomesArt558} from './furniture-art-558.ts';
import {sarcophagusArt561} from './sarcophagus-561.ts';
import {isArtMaterial,isArtRecipe} from './art-rules.ts';
import {isFurnitureQuality} from './furniture-stats.ts';
import {validArtProvenance} from './art-provenance-391.ts';
import type {World} from './types.ts';

/** Attribution is factual provenance, not a generated Core narrative. */
export function validateArtObjects(world:World,version:number):string[] {
  const errors:string[]=[];
  for(const s of [...world.structures,...(world.packed??[]).map(p=>p.building)]) {
    if(!isArtRecipe(s.kind)){
      if(s.art!==undefined&&(!isFurnitureQuality(s.quality)||!validArtProvenance(s.art,version,world.tick,world.nextId)
        ||s.art.authorId!==undefined&&!furnitureBecomesArt558(version,s.kind,s.quality)&&!sarcophagusArt561(version,s.kind)))errors.push('Invalid furniture art inscription.');
      continue;
    }
    const a=s.art;
    if(version<104||s.kind==='grand-sculpture'&&version<427||!isArtMaterial(s.material,version)||!isFurnitureQuality(s.quality)||s.orientation!==0||s.footprint!=='standard'
      ||!validArtProvenance(a,version,world.tick,world.nextId)
      ||a.authorId!==undefined&&!authorAccepted565(world,a.authorId,version))
      errors.push('Invalid sculpture provenance, material or quality.');
  }
  for(const job of world.jobs)if((job as unknown as {art?:unknown}).art!==undefined)errors.push('Art provenance on a job.');
  return errors;
}
