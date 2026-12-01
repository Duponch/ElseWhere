import {expect,test} from 'vitest';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {campaignPresentation} from '../src/sim/secondary-site-presentation.ts';
import {bridgeWorkshopV387} from './scenarios/bridge-v387.ts';
import {historicalSmallMaps253} from './helpers/historical-map-archive.ts';
import {numberOnlyWorld} from './scenarios/old-schema.ts';

test('253 is validated on both real maps before neutral254; future shallow cells and malformed map data are refused before migration',()=>{
 const w=historicalSmallMaps253(),raw=JSON.stringify(w);
 expect(deserializeWorld(raw)).toEqual(numberOnlyWorld(JSON.parse(raw)));
 for(const side of ['home','secondary'] as const){const bad=structuredClone(w),map=side==='home'?bad:bad.secondarySite!.map;map.tiles[0]={terrain:'water-shallow'};expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow(/version253/);
 const malformed=structuredClone(w);(side==='home'?malformed:malformed.secondarySite!.map).tiles=[];expect(()=>deserializeWorld(JSON.stringify(malformed))).toThrow(/version253/);}
 const forged=structuredClone(w);Object.assign(forged.secondarySite!.map,{escapedShips298:[]});
 expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/victory|escaped|second-site|registry/i);
});

test('current full/delta retains literal shallow water and old full/delta cannot acquire it, even at the same tick',()=>{
 const w=bridgeWorkshopV387(32).world,i=16*w.width+16;w.tiles[i]={terrain:'water-shallow'};
 const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 w.tiles[i]!.bridge=true;const packet=structuredClone(encoder.encode(w,0,0));const adopted=decoder.adopt(packet);expect(adopted.status).toBe('applied');if(adopted.status!=='applied')throw Error('Expected bridge delta');expect(adopted.world.tiles[i]).toEqual({terrain:'water-shallow',bridge:true});
 const history=historicalSmallMaps253(),henc=new SnapshotEncoder(),hdec=new SnapshotDecoder();
 history.secondarySite!.selected=false;
 const first=structuredClone(henc.encode(campaignPresentation(history),0,0));
 if(first.kind!=='checkpoint')throw Error('Expected initial checkpoint');
 const admitted=hdec.adopt(first);expect(admitted.status,'reason' in admitted?admitted.reason:undefined).toBe('applied');
 const old=structuredClone(first),before=structuredClone(first.world.tiles[i]);old.world.tiles[i]={terrain:'water-shallow'};
 expect(new SnapshotDecoder().adopt(old).status).toBe('resync');
 history.tiles[i]={terrain:'water-shallow'};const future=structuredClone(henc.encode(campaignPresentation(history),0,0));expect(future.kind).toBe('delta');expect(hdec.adopt(future).status).toBe('resync');expect(first.world.tiles[i]).toEqual(before);
 expect(serializeWorld(deserializeWorld(JSON.stringify(w)))).toBe(serializeWorld(w));
});

test('the actual secondary view of a 253 campaign publishes the same terrain without future shared ownership',()=>{
 const history=historicalSmallMaps253();history.secondarySite!.selected=true;
 const published=campaignPresentation(history);
 expect(published.campaignMap).toMatchObject({active:'secondary'});
 expect(published.tiles).toBe(history.secondarySite!.map.tiles);
 expect(Object.hasOwn(published,'escapedShips298')).toBe(false);
 const packet=structuredClone(new SnapshotEncoder().encode(published,0,0)),adopted=new SnapshotDecoder().adopt(packet);
 expect(adopted.status,'reason' in adopted?adopted.reason:undefined).toBe('applied');
 if(adopted.status==='applied')expect(adopted.world.tiles).toEqual(history.secondarySite!.map.tiles);
});

test('unchanged shallow tile still rejects a newly unsupported building or plant owner; malformed floor/snow and deep-water bridge are refused',()=>{
 const w=bridgeWorkshopV387(32).world,i=16*w.width+16;w.tiles[i]={terrain:'water-shallow'};const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('applied');
 w.structures.push({id:w.nextId++,kind:'power-conduit',x:16,z:16,orientation:0,footprint:'standard',material:'steel'});expect(decoder.adopt(structuredClone(encoder.encode(w,0,0))).status).toBe('resync');
 for(const tile of [{terrain:'water-shallow',floor:'wood-planks'},{terrain:'water-shallow',snowDepth:.1},{terrain:'water',bridge:true}] as const){const bad=bridgeWorkshopV387(32).world;bad.tiles[i]={...tile};expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(bad,0,0))).status).toBe('resync');}
 const plant=bridgeWorkshopV387(32).world;plant.tiles[i]={terrain:'water-shallow'};plant.resources.push({id:plant.nextId++,kind:'tree',x:16,z:16,amount:10});expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(plant,0,0))).status).toBe('resync');
});
