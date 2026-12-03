import type {ImportContext} from './convert.ts';
import {readThing,type RwsThing} from './rws-save.ts';
import {at,items,num,text,isNull} from './xml.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {meteoriteMineable465,meteoriteRockHp465,validMeteorites465,type MeteoriteIncoming465,type MeteoriteWorld465} from '../../sim/meteorite-state-465.ts';
import type {MineableDef256} from '../../sim/local-mineable-owner-256.ts';

/** Ordinary Core MeteoriteIncoming. A serialized held Building is never
 * reconstructed from its texture or replaced by a newly drawn ore family. */
export function importRwsMeteorite465(ctx:ImportContext,source:RwsThing):boolean {
 if(source.def!=='MeteoriteIncoming')return false;
 const w=ctx.w as MeteoriteWorld465,now=effectiveCore297(w),reject=(why:string)=>{ctx.notes.def('items',source.def,'dropped',undefined,why,1,'model');return true;};
 if(w.schemaVersion<465||w.site?.revision!==3||!source.pos)return reject('La carte ou le point physique de la météorite n’est pas admis.');
 if(items(source.node,'questTags').length||text(source.node,'moveAside')==='True'||text(source.node,'contentsCanOverlap')==='False')return reject('Le contenu de la météorite utilise un placement ou des signaux non représentés.');
 for(const key of ['hasHitRoof','moveAside','contentsCanOverlap']){const raw=text(source.node,key);if(raw!==undefined&&raw!=='True'&&raw!=='False')return reject('Un état booléen de la chute source est illisible.');}
 const left=num(source.node,'ticksToImpact'),age=num(source.node,'ageTicks')??0,cell=ctx.coordinates.cell(source.pos),raw=items(at(source.node,'innerContainer/innerList'));
 if(!Number.isSafeInteger(left)||left!<=0||left!>200||!Number.isSafeInteger(age)||age<0||now-age<0||age+left!>200||!ctx.inside(cell)||!raw.length||raw.length>20)return reject('Le contenu ou l’échéance Core de la météorite source est illisible.');
 const ids=new Map<string,number>(),rocks:MeteoriteIncoming465['rocks']=[];
 for(const node of raw){
  const thing=readThing(node),facts=meteoriteMineable465(thing.def),hp=facts?meteoriteRockHp465(thing.def as MineableDef256):0;
  if(!facts||thing.stack!==1||thing.faction||!thing.id||ids.has(thing.id)||text(node,'canChangeTerrainOnDestroyed')!=='False'||items(node,'questTags').length||thing.hp!==undefined&&(!Number.isSafeInteger(thing.hp)||thing.hp<=0||thing.hp>hp))return reject('Un rocher détenu n’a pas de propriétaire minable strictement équivalent.');
  const id=w.nextId+rocks.length;ids.set(thing.id,id);rocks.push({id,def:thing.def as MineableDef256,...thing.hp!==undefined&&thing.hp<hp?{damage:hp-thing.hp}:{}});
 }
 const incoming:MeteoriteIncoming465={id:w.nextId+rocks.length,bornAtCore:now-age,impactCore:now+left!,roofHit:text(source.node,'hasHitRoof')==='True',cell,rocks,impactLetter:!!at(source.node,'impactLetter')&&!isNull(at(source.node,'impactLetter')),reflected:true},nextId=incoming.id+1,state={revision:1 as const,incoming:[...w.meteorites465?.incoming??[],incoming]};
 if(!validMeteorites465({meteorites465:state},w.schemaVersion,{...w,nextId}))return reject('La géométrie, les identités ou les horloges de la météorite ne passent pas le contrat natif.');
 w.nextId=nextId;w.meteorites465=state;for(const [id,nativeId] of ids)ctx.thingIds.set(id,nativeId);if(source.id)ctx.thingIds.set(source.id,incoming.id);ctx.notes.countAfter('items');
 ctx.notes.def('items',source.def,'adapted','météorite en chute','Contenu minable original, dégâts, échéance, toiture et lettre d’impact conservés. Le repli de placement qui efface un bâtiment et la récupération d’un acteur enseveli n’ont pas encore de pilote natif général.');
 return true;
}
