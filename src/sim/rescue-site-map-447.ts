import type {World,Structure} from './types.ts';
import type {AncientRect256} from './local-ancient-placement-256.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {ItemStash263} from './world-sites-state-263.ts';
import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {terrainSupportsAffordance256,terrainSupportsFloor256} from './natural-terrain-runtime-256.ts';
import {invalidateTerrainJournal} from './terrain-mutation-journal.ts';
import {appendStructureEntries} from './structure-navigation.ts';
import {newDoorState} from './door-rules.ts';

/** DownedRefugee and PrisonerWillingToJoin keep their own generation seeds.
 * The prison's eight-cell wooden shell/bed is the local BaseGen content
 * interpretation. It does not contain a second generated human or loot. */
export function generateRescueSiteMap447(w:World,site:ItemStash263,usedRects:AncientRect256[],random:WorldGenerationRandom):AncientRect256 {
 const quest=site.rescue447;if(!quest?.held||w.schemaVersion<447||w.pawns.length)throw Error('Actual unspawned rescue holder required');
 const occupiedResources=new Set(w.resources.map(r=>r.z*w.width+r.x));
 const physical=captureActualLocalDistricts256(w),size=quest.kind==='prisoner-joiner'?8:3,candidates:AncientRect256[]=[];
 for(let z=20;z<w.height-20-size;z++)for(let x=20;x<w.width-20-size;x++){
  const rect={minX:x,minZ:z,maxX:x+size-1,maxZ:z+size-1};
  if(usedRects.some(r=>r.minX<=rect.maxX&&rect.minX<=r.maxX&&r.minZ<=rect.maxZ&&rect.minZ<=r.maxZ))continue;
  let valid=true;for(let dz=0;dz<size&&valid;dz++)for(let dx=0;dx<size;dx++){
   const cell=(z+dz)*w.width+x+dx;
   if(!physical.standable(cell)||physical.edifice(cell)||occupiedResources.has(cell)||quest.kind==='prisoner-joiner'&&(!terrainSupportsAffordance256(w.tiles[cell]!,'Heavy',w)||!terrainSupportsFloor256(w.tiles[cell]!,w))){valid=false;break;}
  }
  if(valid)candidates.push(rect);
 }
 if(!candidates.length)throw Error('No supported rescue Site location');
 const rect=candidates[random.integer(0,candidates.length)]!;
 if(quest.kind==='prisoner-joiner'){
  const structures:Structure[]=[],roofs:number[]=[];
  for(let z=rect.minZ;z<=rect.maxZ;z++)for(let x=rect.minX;x<=rect.maxX;x++){
   const edge=x===rect.minX||x===rect.maxX||z===rect.minZ||z===rect.maxZ,door=z===rect.maxZ&&x===rect.minX+3;
   if(edge)structures.push({id:w.nextId++,kind:door?'door':'wall',x,z,orientation:0,footprint:'standard',material:'wood',factionId:site.factionId,...door?{door:newDoorState(w.tick)}:{}});
   else{const c=z*w.width+x;w.tiles[c]={...w.tiles[c]!,floor:'wood-planks'};roofs.push(c);}
  }
  structures.push({id:w.nextId++,kind:'bed',x:rect.minX+1,z:rect.minZ+1,orientation:0,footprint:'standard',material:'wood',factionId:site.factionId,quality:'normal',prisoner:true});
  appendStructureEntries(w,...structures);invalidateTerrainJournal(w.tiles);w.roofing??={constructed:[],build:[],remove:[],cursor:0};w.roofing.constructed=[...new Set([...w.roofing.constructed,...roofs])].sort((a,b)=>a-b);
 }
 usedRects.push(rect);return rect;
}
