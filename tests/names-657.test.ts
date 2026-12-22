import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {runRwsImport} from '../src/import/rimworld/import-job.ts';
import {animalMasterId657} from '../src/sim/animal-master-657.ts';
import {readAnimalTraining282} from '../src/sim/animal-training-282.ts';
import {newCookingBill} from '../src/sim/cooking-bills.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {LABEL_LIMIT_657,NAMING_AGE_657,billLabel657,namingDue657,settlementName657,zoneLabel657} from '../src/sim/names-657.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stockpileZoneId} from '../src/sim/stockpile-zones.ts';
import type {Command,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {mapHoverLines} from '../src/ui/map-hover-readout.ts';
import {adoptSettlementNames657,mapDisplayName} from '../src/ui/map-registry-adapter.ts';
import {suggestFactionName657,suggestSettlementName657} from '../src/ui/colony-name-suggestions-657.ts';
import {createColonyNaming657} from '../src/ui3d/native-names-657.ts';
import {animalColumns657} from '../src/ui3d/native-animal-columns-657.ts';
import type {NativePage} from '../src/ui3d/native-contract.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {raidCamp650} from './scenarios/raid-camp-650.ts';

const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const ok=(w:World,c:Command)=>{const r=applyCommand(w,c);expect(r.ok,JSON.stringify(r)).toBe(true);valid(w);};
const refused=(w:World,c:Command)=>{const before=serializeWorld(w),r=applyCommand(w,c);expect(r.ok,JSON.stringify(c)).toBe(false);expect(serializeWorld(w)).toBe(before);return r.reason!;};
const zone=(w:World,x0:number,z0:number,x1:number,z1:number)=>{ok(w,{type:'area',action:'stockpile',from:{x:x0,z:z0},to:{x:x1,z:z1}});return stockpileZoneId(w.stockpiles.find(s=>s.x===x0&&s.z===z0)!);};
function dog(w:World,startingPet?:WildAnimal['startingPet']):WildAnimal {
 const animal:WildAnimal={id:w.nextId++,species:'husky',sex:'female',ageTicks:adultAgeTicks('husky'),x:9,z:9,food:.5,rest:1,state:'idle',path:[],nextDecision:w.tick,domestic:{since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+4500},...startingPet?{startingPet}:{}};
 w.wildlife??={profile:'temperate-hares-v1',rng:1,animals:[],eatenItems:0,eatenNutrition:0,eatenPlants:0};w.wildlife.animals.push(animal);return animal;
}

test('zones and bills take a name, unique among zones, kept by the save and forgotten with their thing',()=>{
 const w=medicalCamp(2,32,2000);delete w.home;w.stockpiles=[];w.growingZones=[];
 const first=zone(w,10,10,12,11),second=zone(w,16,16,18,17);
 expect([zoneLabel657(w,'stockpile',first),zoneLabel657(w,'stockpile',second)]).toEqual(['Zone de stockage 1','Zone de stockage 2']);
 ok(w,{type:'rename-657',target:'stockpile',id:second,name:'  Chambre froide '});
 expect(zoneLabel657(w,'stockpile',second)).toBe('Chambre froide');expect(mapHoverLines(w,{x:16,z:16})).toContain('Chambre froide');
 expect(refused(w,{type:'rename-657',target:'stockpile',id:first,name:'Chambre froide'})).toContain('déjà pris');
 refused(w,{type:'rename-657',target:'stockpile',id:first,name:'   '});
 refused(w,{type:'rename-657',target:'stockpile',id:first,name:'x'.repeat(LABEL_LIMIT_657+1)});
 refused(w,{type:'rename-657',target:'growing',id:first,name:'Champ'});
 const bill=newCookingBill(w.nextId++,'simple-meal',w.schemaVersion);Object.assign(fixtureBuilding(w,'campfire',22,10),{bills:[bill]});
 ok(w,{type:'rename-657',target:'bill',id:bill.id,name:'Repas du soir'});
 expect(billLabel657(w,bill.id,'Repas simple')).toBe('Repas du soir');
 const copy=deserializeWorld(serializeWorld(w));expect(copy.names657).toEqual(w.names657);expect(serializeWorld(copy)).toBe(serializeWorld(w));
 // The zone goes, its name goes with the next naming.
 ok(w,{type:'delete-zone',kind:'stockpile',zoneId:second});ok(w,{type:'rename-657',target:'stockpile',id:first,name:'Chambre froide'});
 expect(w.names657!.labels).toEqual([{id:first,name:'Chambre froide'},{id:bill.id,name:'Repas du soir'}].sort((a,b)=>a.id-b.id));
});
test('the save refuses a malformed or older record of names',()=>{
 const w=medicalCamp(1,32,2000),bad=(names657:unknown)=>expect(validateWorld({...w,names657} as World).length,JSON.stringify(names657)).toBeGreaterThan(0);
 for(const value of [{},{faction:false},{labels:[]},{labels:[{id:w.nextId,name:'Trop loin'}]},{labels:[{id:3,name:'B'},{id:2,name:'A'}]},{labels:[{id:2,name:' A'}]},{settlements:[{id:0,name:'x'.repeat(65)}]},{autre:true},null])bad(value);
 expect(validateWorld({...w,names657:{settlements:[{id:0,name:'Valbrume'}]}} as World)).toEqual([]);
 const text=asOldSchema(serializeWorld({...w,names657:{faction:true}} as World),656),old=JSON.parse(text) as World;expect('names657'in old).toBe(false);
 expect(validateWorld({...old,names657:{faction:true}} as World).length).toBeGreaterThan(0);expect('names657'in deserializeWorld(text)).toBe(false);
 expect(applyCommand(old,{type:'colony-names-657',settlement:'Valbrume'}).ok).toBe(false);
});
/** A faction registry without its planet: names only, never saved. */
function namedCamp():World {
 const w=raidCamp650('none');for(const p of [...w.pawns])if(p.raid||p.state==='dead')w.pawns.splice(w.pawns.indexOf(p),1);return w;
}
test('the colony is asked for its names after 4.3 calm days with two colonists, once',()=>{
 const w=namedCamp();
 const at=(tick:number)=>namingDue657({...w,tick} as World);
 expect(at(Math.ceil(NAMING_AGE_657)-1)).toBeUndefined();expect(at(Math.ceil(NAMING_AGE_657))).toEqual({faction:true,settlement:true});
 expect(at(60000)).toBeUndefined();
 expect(namingDue657({...w,tick:30000,pawns:w.pawns.slice(0,1)} as World)).toBeUndefined();
 expect(applyCommand(w,{type:'colony-names-657',faction:'Ligue/Sud'})).toMatchObject({ok:false,reason:expect.stringContaining('64')});expect('names657'in w).toBe(false);
 expect(applyCommand(w,{type:'colony-names-657',faction:'Compagnie du Grand Large',settlement:'Valbrume'}).ok).toBe(true);
 const registry=w.worldFactions!;expect(registry.factions.find(f=>f.id===registry.playerFactionId)!.name).toBe('Compagnie du Grand Large');
 expect(settlementName657(w,0)).toBe('Valbrume');expect(at(30000)).toBeUndefined();
 adoptSettlementNames657(w);expect(mapDisplayName({id:0,tile:12,kind:'settlement'})).toBe('Valbrume · case 12');expect(mapDisplayName({id:0,tile:null,kind:'camp'})).toBe('Camp temporaire');
 adoptSettlementNames657(undefined);expect(mapDisplayName({id:0,tile:null,kind:'settlement'})).toBe('Foyer');
});
test('the naming window waits for a free screen, proposes names, refuses a bad one and closes on OK only',async()=>{
 const w=namedCamp(),calm=():World=>({...w,tick:30000} as World);
 let page:NativePage|undefined,blocked=true;const sent:Command[]=[],said:string[]=[];
 const naming=createColonyNaming657({readState:()=>({world:calm(),epoch:1,blocked}),command:async c=>{sent.push(c);return applyCommand(w,c);},show:next=>{page=next;},remove:()=>{page=undefined;},repaint:()=>naming.update(),notify:m=>said.push(m),random:()=>0});
 naming.update();expect(page).toBeUndefined();blocked=false;naming.update();
 expect(page).toMatchObject({modal:true,forcePause:true,closable:false});expect(page!.onClose).toBeUndefined();
 const field=(id:string)=>page!.rows.find(r=>r.id===id)!;
 expect(field('colony-name-faction').input!.value).toBe(suggestFactionName657(false,()=>0));expect(field('colony-name-settlement').input!.value).toBe(suggestSettlementName657(false,()=>0));
 await field('colony-name-settlement').input!.onCommit('Val:brume');await page!.onAccept!();
 expect(sent).toHaveLength(0);expect(field('colony-name-error').label).toContain('valable');
 await field('colony-name-settlement').input!.onCommit('Valbrume');await page!.onAccept!();
 expect(sent).toEqual([{type:'colony-names-657',faction:suggestFactionName657(false,()=>0),settlement:'Valbrume'}]);
 expect(page).toBeUndefined();expect(said).toHaveLength(1);naming.update();expect(page).toBeUndefined();
});
test('an animal takes a name, and its master is chosen like Core, with or without a bond',()=>{
 const w=medicalCamp(3,32,2000);delete w.home;const [a,b,c]=w.pawns as [World['pawns'][number],World['pawns'][number],World['pawns'][number]];
 for(const p of w.pawns)p.skills.animals={level:0,xp:0,dailyXp:0,passion:0};
 const pet=dog(w,{revision:1,name:'Neige',masterId:a.id,bondedPawnId:a.id,obedience:{steps:3,wanted:true}}),raw=dog(w,{revision:1,name:'Husky 2',numerical:true});valid(w);
 ok(w,{type:'rename-657',target:'animal',id:raw.id,name:'Ombre'});expect(raw.startingPet).toEqual({revision:1,name:'Ombre'});
 refused(w,{type:'rename-657',target:'animal',id:raw.id,name:'Nom bien trop long pour lui'});
 expect(refused(w,{type:'animal-master',animalId:raw.id,masterId:a.id})).toContain('obéissance');
 // TrainableUtility.CanBeMaster: the bonded colonist at any level, others by skill (a husky asks for none).
 ok(w,{type:'animal-master',animalId:pet.id,masterId:b.id});expect(animalMasterId657(pet)).toBe(b.id);expect(pet.startingPet).toEqual({revision:1,name:'Neige',bondedPawnId:a.id,obedience:{steps:3,wanted:true}});
 expect(readAnimalTraining282(pet,'obedience').learned).toBe(true);
 ok(w,{type:'animal-master',animalId:pet.id,masterId:null});expect(animalMasterId657(pet)).toBeUndefined();
 ok(w,{type:'animal-master-follow',animalId:pet.id,setting:'drafted',enabled:true});expect(pet.training!.followDrafted407).toBe(true);
 c.prisoner={capturedAt:w.tick} as never;expect(applyCommand(w,{type:'animal-master',animalId:pet.id,masterId:c.id}).ok).toBe(false);delete c.prisoner;
 ok(w,{type:'animal-master',animalId:pet.id,masterId:a.id});expect(animalMasterId657(pet)).toBe(a.id);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
 const columns=animalColumns657(w,w.wildlife!.animals);
 expect([...columns.training,...columns.bond,...columns.release].map(x=>x.key)).toEqual(['train-tameness','train-obedience','train-release','train-rescue','train-haul','follow-drafted','follow-fieldwork','master','bond','release']);
 expect(animalColumns657(w,[raw]).training).toHaveLength(5);
 const bond=columns.bond[1]!;expect([bond.value(w,pet),bond.value(w,raw)]).toEqual([2,0]);
 expect(columns.training[4]!.all!(w,raw,true)).toEqual({type:'animal-training',animalId:raw.id,skill:'haul',wanted:true});
});
test('an imported game brings the names the player gave, not the automatic ones',()=>{
 const source=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8')
  .replace('<label>Réserve</label>','<label>Congélateur</label><baseLabel>Zone de stockage</baseLabel>').replace('<label>Champ</label>','<label>Zone de culture 1</label><baseLabel>Zone de culture</baseLabel>')
  .replace('<nameInt>Le Camp</nameInt>','<nameInt>Le Camp</nameInt><namedByPlayer>True</namedByPlayer>')
  .replace('</things>','<thing Class="Building_WorkTable"><def>Campfire</def><id>Campfire_Test</id><map>0</map><pos>(10,0,15)</pos><health>80</health><billStack><bills><li><recipe>Make_Pemmican</recipe><loadID>1000</loadID><repeatCount>9</repeatCount><playerCustomName>Vivres de route</playerCustomName></li></bills></billStack></thing></things>');
 const result=runRwsImport(source,'noms.rws');expect(result.status).toBe('converted');if(result.status!=='converted')return;
 const w=deserializeWorld(result.save),stock=stockpileZoneId(w.stockpiles[0]!),bill=w.structures.find(s=>s.kind==='campfire')!.bills![0]!;
 expect(zoneLabel657(w,'stockpile',stock)).toBe('Congélateur');expect(zoneLabel657(w,'growing',w.growingZones[0]!.id)).toBe('Zone de culture 1');
 expect(billLabel657(w,bill.id,'')).toBe('Vivres de route');expect(settlementName657(w,0)).toBe('Le Camp');expect(w.names657!.labels).toHaveLength(2);
});
