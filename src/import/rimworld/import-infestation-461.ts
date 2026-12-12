import type {ImportContext} from './convert.ts';
import type {RwsThing} from './rws-save.ts';
import {items,num,text} from './xml.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {validInfestation461,type InfestationTunnel461,type InfestationWorld461} from '../../sim/infestation-state-461.ts';

/** GroundSpawner has no serialized birth tick. The local admission anchor
 * only bounds its state, while the actual saved deadline drives emergence. */
export function importRwsInfestationTunnel461(ctx:ImportContext,source:RwsThing):boolean {
 if(source.def!=='TunnelHiveSpawner')return false;
 const w=ctx.w as InfestationWorld461,now=effectiveCore297(w),pos=source.pos&&ctx.coordinates.cell(source.pos);
 const reject=(reason:string)=>{ctx.notes.def('items',source.def,'dropped',undefined,reason,1,'model');return true;};
 if(w.schemaVersion<461||!pos||!ctx.inside(pos))return reject('Le tunnel ne possède pas de position physique admise.');
 if(items(source.node,'questTags').length)return reject('Les signaux de quête du tunnel ne peuvent pas être conservés.');
 for(const key of ['spawnHive','spawnedByInfestationThingComp']){const raw=text(source.node,key);if(raw!==undefined&&raw!=='True'&&raw!=='False')return reject('Un état booléen du tunnel source est illisible.');}
 // Schema 580: the drill's tunnel and its assault that spares deep drills exist.
 if(text(source.node,'spawnedByInfestationThingComp')==='True'&&Number(w.schemaVersion)<580)return reject('Le tunnel de foreuse exige le comportement de protection de son équipement créateur, encore absent du pilote insecte natif.');
 const deadline=num(source.node,'secondarySpawnTick'),points=Math.fround(num(source.node,'insectsPoints')??0),mtb=Math.fround(num(source.node,'filthSpawnMTB')??.3),radius=Math.fround(num(source.node,'filthSpawnRadius')??3);
 const bool=(key:string,fallback:boolean)=>text(source.node,key)===undefined?fallback:text(source.node,key)==='True';
 const tunnel:InfestationTunnel461={id:w.nextId,x:pos.x,z:pos.z,madeAtCore:now,lastCore:now,spawnAtCore:deadline??0,spawnHive:bool('spawnHive',true),insectsPoints:points,spawnedByInfestationThingComp:bool('spawnedByInfestationThingComp',false),filthSpawnMtb:mtb,filthSpawnRadius:radius};
 const state={revision:1 as const,tunnels:[...w.infestation461?.tunnels??[],tunnel],...w.infestation461?.lastIncidentCore!==undefined?{lastIncidentCore:w.infestation461.lastIncidentCore}:{}};
 if(!validInfestation461({infestation461:state},w.schemaVersion,{...w,nextId:w.nextId+1}))return reject('Échéance, champs ou occupation de tunnel source invalides pour le propriétaire natif.');
 w.nextId++;w.infestation461=state;ctx.thingIds.set(source.id,tunnel.id);ctx.notes.countAfter('items');
 ctx.notes.def('items',source.def,'adapted','tunnel d’insectes','Échéance Core, position, apparition de ruche et points d’insectes conservés. La date de naissance du tunnel étant absente, son contrôle local utilise la date d’admission.');
 return true;
}
