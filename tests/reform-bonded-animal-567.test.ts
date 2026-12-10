import {expect,test} from 'vitest';
import {registryCamp,preparedMap} from './helpers/world-maps-v255.ts';
import {flushRegisteredMap,registeredMap} from '../src/sim/world-map-context.ts';
import {notifyMapLost} from '../src/sim/world-map-lost.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';

// Found replaying Yes's second expedition: a colonist leaving a battlefield by
// Reform, her bonded grizzly left behind. The bonded-animal-lost memory
// (schema 350) was written on her while the map-removal transaction still
// sealed her as a departed original, so the Reform threw "Stale MapRemoved
// before area commit" and the caravan could not leave the battlefield. The
// removal now receives the memories to write once it has committed.
const lost=(p:object)=>JSON.stringify(p).includes('bonded-animal-lost');
function bondedCamp(){
 const root=registryCamp(),camp=preparedMap(root,52,'camp'),home=registeredMap(root,root.worldMaps!.rootMapId!)!,owner=home.pawns[0]!;
 const animal={id:camp.nextId++,species:'husky' as const,sex:'female' as const,ageTicks:adultAgeTicks('husky'),x:camp.pawns[0]!.x,z:camp.pawns[0]!.z,food:1,rest:1,state:'idle' as const,path:[],nextDecision:camp.tick,
  domestic:{since:camp.tick,care:'herbal' as const,tameness:5,nextDecay:camp.tick+6000,productFullness:0},
  startingPet:{revision:1,name:'Pistache',bondedPawnId:owner.id,masterId:owner.id,obedience:{steps:3,wanted:true}}};
 camp.wildlife={profile:'temperate-hares-v1',rng:1,animals:[animal as never],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 root.nextId=camp.nextId;flushRegisteredMap(camp);
 return {root,camp,owner,campId:root.worldMaps!.sites.find(s=>s.kind==='camp')!.id};
}
test('a deferred map loss writes the bonded-animal memory only once the removal has committed',()=>{
 const {root,camp,owner,campId}=bondedCamp();
 const apply=notifyMapLost(root,camp,campId,false,undefined,true);
 expect(lost(owner)).toBe(false);
 apply();expect(lost(owner)).toBe(true);
});
test('an immediate map loss still writes it at once',()=>{
 const {root,camp,owner,campId}=bondedCamp();
 notifyMapLost(root,camp,campId,false);expect(lost(owner)).toBe(true);
});
