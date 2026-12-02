/** Local regression corpus. Reads explicitly named, private RWS files; does
 * not copy them or modify the source. The actual converter and strict
 * campaign codec are used, and measurements are emitted as JSON lines.
 *
 * npx tsx scripts/qualify-rws-witnesses.ts --ticks 600 <Yes.rws> <Test.rws> --developer-test <GeneratedSave.rws>
 */
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {basename,join} from 'node:path';
import {createHash} from 'node:crypto';
import {readRwsSave,type RwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave,type RwsConversion} from '../src/import/rimworld/convert.ts';
import {captureDeveloperImport381} from '../src/import/rimworld/developer-test-import.ts';
import {productionResearchUnlocked} from '../src/sim/machining.ts';
import {serializeWorld,deserializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {SnapshotEncoder,SnapshotDecoder} from '../src/bridge/snapshots.ts';
import {FAMILIES} from '../src/import/rimworld/notes.ts';
import {gapOrigin} from '../src/import/rimworld/gap-origin.ts';
import {analyzeRwsSave} from '../src/import/rimworld/analyze.ts';
import {frenchReport} from '../src/import/rimworld/report-fr.ts';
import {items,num,text,type XmlNode} from '../src/import/rimworld/xml.ts';
import {parseActiveApparelColor383} from '../src/sim/apparel-active-color-383.ts';
import {effectivePlantAgeCore256} from '../src/sim/initial-plant-age-256.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {batteryWattDays} from '../src/sim/power-battery.ts';
import {footprintCells} from '../src/sim/definitions.ts';
import {isConstructionLightPlant,constructionFinalWipesPlants} from '../src/sim/construction-plants.ts';
import {conduitKeepsPlant} from '../src/sim/power-construction.ts';
import {hydroponicPlantAllowed} from '../src/sim/farming-save.ts';
import {nativeHumanBiologicalCore256} from '../src/sim/native-human-identity-256.ts';
import {syncNativeHumanClinicalScale256} from '../src/sim/native-human-clinical-scale-256.ts';
import type {World} from '../src/sim/types.ts';

const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const args=process.argv.slice(2),inputs:{file:string;developerTest:boolean}[]=[];
let ticks=600,contract=false,details=false,transport=false,birthdayProbe=false;
let reports:string|undefined;
for(let i=0;i<args.length;i++){
 const arg=args[i]!;
 if(arg==='--ticks'){ticks=Number(args[++i]);if(!Number.isSafeInteger(ticks)||ticks<0)throw Error('Nombre de ticks invalide.');continue;}
 if(arg==='--contract'){contract=true;continue;}
 if(arg==='--details'){details=true;continue;}
 if(arg==='--transport'){transport=true;continue;}
 if(arg==='--birthday-probe'){birthdayProbe=true;continue;}
 if(arg==='--reports'){reports=args[++i];if(!reports||reports.startsWith('--'))throw Error('Dossier des rapports attendu.');continue;}
 const dev=arg==='--developer-test',file=dev?args[++i]:arg;
 if(!file||file.startsWith('--'))throw Error('Chemin RWS attendu.');
 inputs.push({file,developerTest:dev});
}
if(!inputs.length)throw Error('Indiquer les sauvegardes .rws.');
const sum=<T>(xs:readonly T[],value:(x:T)=>number)=>xs.reduce((acc,x)=>acc+value(x),0);
/** Cold witness: independent source traversal and actual physical item IDs,
 * including off-map/casket owners. No tally of import messages can substitute
 * for the exact saved RGBA values. */
function activeApparelCensus(w:World,c:RwsConversion,save:RwsSave){
 const apparel=new Map<number,import('../src/sim/types.ts').MaterialPile>(),seen=new WeakSet<object>(),objects:unknown[]=[w];
 while(objects.length){const value=objects.pop();if(!value||typeof value!=='object'||seen.has(value))continue;seen.add(value);const record=value as Record<string,unknown>;
  if(record.kind==='apparel'&&typeof record.id==='number'&&record.apparel)apparel.set(record.id,record as unknown as import('../src/sim/types.ts').MaterialPile);
  for(const child of Object.values(record))if(child&&typeof child==='object')objects.push(child);
 }
 let source=0,mapped=0,exact=0;const nodes:XmlNode[]=[save.game];
 while(nodes.length){const n=nodes.pop()!;for(const child of n.children)nodes.push(child);
  const def=text(n,'def');if(!def?.startsWith('Apparel_')||text(n,'colorActive')!=='True')continue;
  source++;const item=apparel.get(c.thingIds.get(text(n,'id')??'')??-1);if(!item)continue;
  mapped++;const expected=parseActiveApparelColor383(text(n,'color'));
  if(expected&&JSON.stringify(expected)===JSON.stringify(item.apparel?.activeColor383))exact++;
 }
 return {source,mapped,exact};
}
function census(w:World,conversion:RwsConversion,save:RwsSave){
 const animals=w.wildlife?.animals??[];
 const acceptedCoreRequests=(w.tradeRequests284?.entries??[]).filter(q=>q.status==='accepted'&&q.coreAccepted393);
 const alive=w.pawns.filter(p=>p.state!=='dead'&&!p.health?.death),resources=new Map(w.resources.map(p=>[p.id,p]));
 const plantAge=save.maps[0]!.things.filter(t=>t.cls==='Plant'&&num(t.node,'age')!==undefined&&(()=>{const p=resources.get(conversion.thingIds.get(t.id)??-1);return !!p?.plantLife&&effectivePlantAgeCore256(p.plantLife)===num(t.node,'age');})()).length;
 return {
  schema:w.schemaVersion,tick:w.tick,core:effectiveCore297(w),site:w.site?.revision===3?w.site.tileId:null,
  pawns:alive.length,deadPeople:w.pawns.length-alive.length,corpses:w.piles.filter(p=>p.kind==='corpse').length,
  casketHumans:sum(w.structures,s=>s.casket?.humans.length??0),casketAnimals:sum(w.structures,s=>s.casket?.animals.length??0),worldSites:w.worldSites263?.entries.length??0,escapeShipSites:w.worldSites263?.entries.filter(s=>s.kind==='item-stash'&&s.escapeShip419).length??0,
  acceptedCoreRequests:acceptedCoreRequests.length,acceptedBionicArms:sum(acceptedCoreRequests,q=>q.family==='bionic-arm'?q.quantity:0),
  heldMarineRewards:sum(acceptedCoreRequests,q=>sum(q.options,o=>sum(o.items,p=>p.item==='marine-armor'||p.item==='marine-helmet'?p.quantity:0))),
  animals:animals.length,domestic:animals.filter(a=>a.domestic).length,
  goats:animals.filter(a=>a.species==='goat').length,pigs:animals.filter(a=>a.species==='pig').length,thrumbos:animals.filter(a=>a.species==='thrumbo').length,
  mechs:w.mechanoids?.length??0,structures:w.structures.length,wallLamps:w.structures.filter(s=>s.kind==='wall-lamp').length,barricades:w.structures.filter(s=>s.kind==='barricade').length,plants:w.resources.length,daylilies:w.structures.filter(s=>s.flower?.plant).length,
  bookcases:w.structures.filter(s=>s.kind==='bookcase').length,smallBookcases:w.structures.filter(s=>s.kind==='small-bookcase').length,
  hiddenConduits:w.structures.filter(s=>s.kind==='hidden-conduit').length,ordinaryConduits:w.structures.filter(s=>s.kind==='power-conduit').length,
  piles:w.piles.length,packed:w.packed.length,filth:w.filth?.items.length??0,
  animalFilth:w.filth?.items.filter(f=>f.kind==='animal-filth').length??0,animalFilthThickness:sum(w.filth?.items.filter(f=>f.kind==='animal-filth')??[],f=>f.thickness),
  activeApparel:activeApparelCensus(w,conversion,save),
  bionicLegUnits:sum(w.piles.filter(p=>p.item==='bionic-leg'),p=>p.quantity),bionicEyeUnits:sum(w.piles.filter(p=>p.item==='bionic-eye'),p=>p.quantity),bionicHeartUnits:sum(w.piles.filter(p=>p.item==='bionic-heart'),p=>p.quantity),
  workpieces:w.piles.filter(p=>p.kind==='unfinished').length,
  penoxyStacks:w.piles.filter(p=>p.item==='penoxycyline').map(p=>p.quantity).sort((a,b)=>a-b),
  completedResearch:w.research?Number(w.research.completedAt!==undefined)+Object.values(w.research).filter(v=>v&&typeof v==='object'&&'completedAt'in v&&v.completedAt!==undefined).length:0,
  completedAdvancedLights:w.research?.advancedLights?.completedAt!==undefined,
  concreteOnSoftSand:w.tiles.filter(t=>t.terrain==='soft-sand'&&t.floor==='ancient-concrete').length,
  developerFloors:w.developerPlacements381?.floors.length??0,developerBills:w.developerPlacements381?.bills?.length??0,
  floodLights:w.structures.filter(s=>s.kind==='flood-light').length,customLampColors:w.structures.filter(s=>s.lightColor!==undefined).length,
  partialStorageHauls:w.pawns.filter(p=>p.haul?.partialStorage431).length,
  billsBeforeResearch:sum(w.structures,s=>s.bills?.filter(b=>!productionResearchUnlocked(w,b.recipe)).length??0),
  marineBillsBeforeResearch:sum(w.structures,s=>s.bills?.filter(b=>(b.recipe==='make-marine-armor'||b.recipe==='make-marine-helmet')&&!productionResearchUnlocked(w,b.recipe)).length??0),
  bionicBillsBeforeResearch:sum(w.structures,s=>s.bills?.filter(b=>b.recipe.startsWith('make-bionic-')&&!productionResearchUnlocked(w,b.recipe)).length??0),
  stockCells:w.stockpiles.length,fieldCells:sum(w.growingZones.filter(z=>z.basinId===undefined),z=>z.cells.length),
  bills:sum(w.structures,s=>s.bills?.length??0),jobs:w.jobs.length,
  batteries:w.structures.filter(s=>s.battery).map(s=>batteryWattDays(s.battery!)),
  geothermal:w.structures.filter(s=>s.kind==='geothermal-generator').length,
  powerConsumersOn:w.structures.filter(s=>s.power?.on&&!['solar-generator','wind-turbine','geothermal-generator','wood-generator','chemfuel-generator'].includes(s.kind)).length,
  coolers:w.structures.filter(s=>s.cooler).map(s=>s.cooler!.target),
  snow:w.tiles.filter(t=>t.snowDepth).length,deepCells:w.deepResources?.cells.length??0,
  deepUnits:sum(w.deepResources?.cells??[],c=>c.count),rockDamage:w.tiles.filter(t=>t.miningDamage).length,
  deepSteelCells:w.deepResources?.cells.filter(c=>c.item==='steel').length??0,deepSteelUnits:sum(w.deepResources?.cells.filter(c=>c.item==='steel')??[],c=>c.count),
  deepUraniumCells:w.deepResources?.cells.filter(c=>c.item==='uranium').length??0,deepUraniumUnits:sum(w.deepResources?.cells.filter(c=>c.item==='uranium')??[],c=>c.count),
  plantAge,plantDamage:w.resources.filter(p=>p.damage).length,
  ambrosiaPlants:w.resources.filter(p=>p.species==='ambrosia').length,tinctoriaPlants:w.resources.filter(p=>p.kind==='tinctoria').length,
  smashedStumps:w.resources.filter(p=>p.species==='smashed-stump').length,choppedStumps:w.resources.filter(p=>p.species==='chopped-stump').length,burnedStumps:w.resources.filter(p=>p.species==='burned-stump').length,
  weather:w.weather&&{current:w.weather.current,age:w.weather.ageCore,duration:w.weather.durationCore},
  thermalRegions:w.thermal?.regions.length??0,thermalCells:sum(w.thermal?.regions??[],r=>r.cells.length),
  nativeHumans:alive.filter(p=>p.nativeHuman).length,sourceHumanIds:alive.filter(p=>p.nativeHuman?.sourceThingId382).length,ambrosiaTolerance:alive.filter(p=>p.health?.ambrosia382?.tolerance).length,titles:alive.filter(p=>p.identity378?.title).length,
  beards:alive.filter(p=>p.appearance?.beard&&p.appearance.beard!=='NoBeard').length,
  bestMedical:alive.filter(p=>p.medicalCare==='best').length,relations:w.relationships?.links.length??0,
  memories:sum(w.pawns,p=>p.memories.length+(p.social?.memories.length??0)+(p.roomMemories?.length??0)+(p.coupleMemories285?.length??0)),
  pregnancy:animals.filter(a=>a.pregnancy).length,fertilizedEggUnits:sum(w.piles.filter(p=>p.egg),p=>p.quantity),
  rotNonzero:w.piles.filter(p=>(p.rot?.progress??0)>0).length,archives:w.letters352?.archive.length??0,activeLetters:w.letters352?.stack.length??0,
  foodPolicies:w.foodPolicies?.length??0,apparelPolicies:w.apparelPolicies?.length??0,drugPolicies:w.drugPolicies?.length??0,
 };
}
type Census=ReturnType<typeof census>;
/** These are regression minima, not a ceiling on fidelity. Only the actual
 * source file digest selects a contract; a changed save is another witness.
 * Stable source state (date/positions etc.) is exercised by dedicated unit
 * contracts, and these real file invariants prevent silently dropping owners. */
const contracts:Record<string,{developerTest?:boolean;exact:Partial<Census>;minimum:Partial<Record<keyof Census,number>>}>={
 'bd9af6c8d0da9c9f29ff98ae2193f0ebb64f95614ec51021f6f5ae5fa2e952b3':{
  // The active BanditCamp, cache and undated EscapeShip each keep their own parent.
 developerTest:false,exact:{site:86845,core:12305756,domestic:101,animals:150,goats:16,pigs:9,thrumbos:1,pawns:12,daylilies:13,wallLamps:31,barricades:16,plants:21815,completedResearch:54,completedAdvancedLights:true,geothermal:2,batteries:[600,600,600],coolers:[-3,-3,-3,21],snow:35,pregnancy:14,fertilizedEggUnits:51,nativeHumans:12,sourceHumanIds:12,ambrosiaTolerance:1,ambrosiaPlants:20,tinctoriaPlants:4,smashedStumps:234,choppedStumps:35,burnedStumps:119,titles:10,bestMedical:12,stockCells:690,fieldCells:2060,casketHumans:1,worldSites:3,escapeShipSites:1,acceptedCoreRequests:1,acceptedBionicArms:2,heldMarineRewards:2,
   weather:{current:'clear',age:63152,duration:92110},deepCells:68,deepUnits:20265,deepSteelCells:58,deepSteelUnits:17265,deepUraniumCells:10,deepUraniumUnits:3000,hiddenConduits:138,ordinaryConduits:283,animalFilth:78,animalFilthThickness:112,bookcases:1,smallBookcases:2,bionicLegUnits:3,bionicEyeUnits:1,bionicHeartUnits:1},
  minimum:{animals:149,mechs:1,structures:2152,filth:1331,bills:29,packed:7,rockDamage:13,plantAge:21364,deadPeople:6,corpses:7,memories:394,relations:9,rotNonzero:257,archives:200,foodPolicies:6,apparelPolicies:5,drugPolicies:4}
 },
 '50232588cecceb82dabb2c26c14bc78b1774488eae465413ee65f7f7758ff064':{
  developerTest:false,exact:{site:59170,core:1376,pawns:3,domestic:1,nativeHumans:3,bestMedical:3,mechs:0,casketHumans:3},
  minimum:{animals:60,structures:436,filth:2517,plants:27834,plantAge:27820,archives:1}
 },
 '6ea7c4dd0b78eabe97629909344b82f918b3ae10c9b0bba54c3b123a743c992a':{
  // The nine bionic bills and the Core Firefoam, SmokepopBelt and FlakJacket bills retain their real research locks.
  exact:{site:55885,core:12068,pawns:29,casketAnimals:8,daylilies:1,penoxyStacks:[150,150,150],completedResearch:7,concreteOnSoftSand:206,developerFloors:0,developerBills:0,billsBeforeResearch:110,bionicBillsBeforeResearch:9,marineBillsBeforeResearch:2,mechs:1,casketHumans:6},
  minimum:{structures:3295,plants:11,piles:1564,filth:3812,bills:131,workpieces:3,archives:13}
 }
};
function contractErrors(digest:string,val:Census,developerTest:boolean):string[]{
 const c=contracts[digest];if(!c)return ['Empreinte du témoin non reconnue ; enregistrer explicitement le nouveau contrat.'];
 const errors:string[]=[];
 if(c.developerTest!==undefined&&c.developerTest!==developerTest)errors.push('Mode attendu différent.');
 for(const [k,v] of Object.entries(c.exact))if(JSON.stringify(val[k as keyof Census])!==JSON.stringify(v))errors.push(`${k} : attendu ${JSON.stringify(v)}, reçu ${JSON.stringify(val[k as keyof Census])}.`);
 for(const [k,v] of Object.entries(c.minimum)){const actual=val[k as keyof Census];if(typeof actual!=='number'||actual<v)errors.push(`${k} : minimum ${v}, reçu ${JSON.stringify(actual)}.`);}
 return errors;
}
function invalidResourceOverlaps(w:World){
 const map=new Map<number,World['structures'][number]>();
 for(const s of w.structures)for(const cell of footprintCells(s)){
  const index=cell.z*w.width+cell.x;
  if(!map.has(index)||s.kind!=='power-conduit')map.set(index,s);
 }
 return w.resources.flatMap(r=>{
  const index=r.z*w.width+r.x,s=map.get(index);
  if(!s||isConstructionLightPlant(r)&&!constructionFinalWipesPlants(s.kind)||conduitKeepsPlant(s.kind,r.kind)||
   s.kind==='animal-sleeping-spot'&&r.kind!=='rock'||s.kind==='sleeping-spot'&&!['rock','tree'].includes(r.kind)||
   s.kind==='hydroponics-basin'&&hydroponicPlantAllowed(w,s.id,r))return [];
  return [{resource:{id:r.id,kind:r.kind,species:r.species,x:r.x,z:r.z,growth:r.growth},structure:{id:s.id,kind:s.kind,x:s.x,z:s.z},zones:w.growingZones.filter(z=>z.cells.includes(index)).map(z=>({id:z.id,plant:z.plant,allowSow:z.allowSow,allowCut:z.allowCut,basinId:z.basinId})),jobs:w.jobs.filter(j=>j.x===r.x&&j.z===r.z).map(j=>({id:j.id,kind:j.kind}))}];
 });
}
let failed=false;
for(const {file,developerTest} of inputs){
 const bytes=readFileSync(file),sourceHash=hash(bytes),started=performance.now(),name=basename(file);
 const result:Record<string,unknown>={name,developerTest,sourceHash};
 try{
  const save=readRwsSave(bytes.toString('utf8')),map=save.maps[0]!;
  result.source={version:save.meta.gameVersion,ticks:save.ticksGame,worldSeed:save.world?.seed,dimensions:[map.width,map.height],things:map.things.length,
   bills:sum(map.things,t=>items(t.node,'billStack/bills').length),archive:items(save.game,'history/archive/archivables').length};
  const c=convertRwsSave(save,{onStage:(stage,part)=>{if(part===undefined)console.error(`${name}: ${stage}`);}}),w=c.world;
  if(developerTest)captureDeveloperImport381(c);
  result.importMs=performance.now()-started;
  const errors=validateWorld(w),facts=census(w,c,save);result.errors=errors;result.census=facts;
  const worldOwners=new Set((w.worldPawns?.owners??[]).filter(o=>o.kind==='human').map(o=>o.actor.id));
  const leaders=new Set((w.worldFactions?.leaders??[]).map(l=>l.pawn.id));
  const sourceIds=[...items(save.game,'world/worldPawns/pawnsAlive'),...items(save.game,'world/worldPawns/pawnsMothballed'),...items(save.game,'world/worldPawns/pawnsDead')].map(n=>n.children.find(c=>c.name==='id')?.text.trim()).filter((id):id is string=>!!id);
  const people={sourceIds:sourceIds.length,mappedOwners:sourceIds.filter(id=>worldOwners.has(c.thingIds.get(id)??-1)).length,mappedLeaders:sourceIds.filter(id=>leaders.has(c.thingIds.get(id)??-1)).length};
  result.worldPeople=people;
  if(contract){const e=contractErrors(sourceHash,facts,developerTest);
   if(facts.activeApparel.exact!==facts.activeApparel.mapped)e.push('Une couleur active de vêtement effectivement importé diffère de la source.');
   if(sourceHash==='bd9af6c8d0da9c9f29ff98ae2193f0ebb64f95614ec51021f6f5ae5fa2e952b3'&&(facts.activeApparel.source!==183||facts.activeApparel.mapped<114))e.push('Régression du corpus de couleurs actives de Yes (183 sources, au moins 114 propriétaires admis).');
   if(contracts[sourceHash]&&(people.mappedOwners<5||people.mappedLeaders<6))e.push('Régression des identités hors carte / chefs de faction.');
   const yes=sourceHash==='bd9af6c8d0da9c9f29ff98ae2193f0ebb64f95614ec51021f6f5ae5fa2e952b3',test=sourceHash==='50232588cecceb82dabb2c26c14bc78b1774488eae465413ee65f7f7758ff064';
   if(contracts[sourceHash]){
    if((c.notes.after.get('active-jobs')??0)<(yes?12:test?3:29))e.push('Régression des tâches en cours.');
    if((c.notes.after.get('reservations')??0)<(yes?32:test?2:51))e.push('Régression des réservations actives.');
    if(facts.floodLights!==(test?0:1)||facts.customLampColors!==(yes?11:0))e.push('Projecteur ou couleur de lampe perdue.');
    if(facts.partialStorageHauls!==(yes?2:0))e.push('Dépôt partiel en cours perdu.');
   }
   result.contractErrors=e;if(e.length)failed=true;}
  result.families=Object.fromEntries(FAMILIES.map(f=>[f,{before:c.notes.before.get(f),after:c.notes.after.get(f),...c.notes.summary(f)}]));
  if(details)result.gaps=FAMILIES.flatMap(f=>[...(c.notes.tallies.get(f)?.values()??[])].filter(row=>row.status!=='exact').map(row=>({family:f,...row,origin:gapOrigin(f,row)})));
  result.losses=c.notes.messages.filter(m=>m.kind==='lost');
  if(errors.length)failed=true;
  else{
   const raw=serializeWorld(w),loaded=deserializeWorld(raw);
   result.roundTrip=serializeWorld(loaded)===raw;
   if(birthdayProbe){
    // Deliberate isolated boundary test, not a claim that we played the
    // intervening days. Keep the full real map, owner and medical dossier.
    const probe=deserializeWorld(raw),actual=[...probe.pawns,...(probe.worldPawns?.owners??[]).flatMap(row=>row.kind==='human'&&row.mode==='active'?[row.actor]:[])],p=actual.filter(p=>p.nativeHuman&&p.state!=='dead'&&!p.health?.death).sort((a,b)=>nativeHumanBiologicalCore256(b)%3600000-nativeHumanBiologicalCore256(a)%3600000)[0];
    if(p){const core=nativeHumanBiologicalCore256(p),remaining=Math.ceil((3600000-core%3600000)/10),shift=remaining-1;
     p.age!.biologicalTicks+=shift;p.age!.chronologicalTicks+=shift;syncNativeHumanClinicalScale256(p,nativeHumanBiologicalCore256(p));
     const before=validateWorld(probe),year=Math.floor(nativeHumanBiologicalCore256(p)/3600000);if(!before.length)stepWorld(probe,2);
     const after=validateWorld(probe),crossed=Math.floor(nativeHumanBiologicalCore256(p)/3600000)===year+1,encoded=after.length?'':serializeWorld(probe);
     const reloaded=!!encoded&&serializeWorld(deserializeWorld(encoded))===encoded;
     result.birthdayProbe={owner:probe.pawns.includes(p)?'map':'world-pawn',sourceDistance:remaining,shift,yearsBefore:year,yearsAfter:Math.floor(nativeHumanBiologicalCore256(p)/3600000),before,after,crossed,reloaded};
     if(before.length||after.length||!crossed||!reloaded)failed=true;
    }
   }
   const digestBefore=hash(Buffer.from(raw));
   result.convertedHash=digestBefore;
   const encoder=transport?new SnapshotEncoder({structureDelta:true,minimumStructures:1000}):undefined,decoder=transport?new SnapshotDecoder():undefined;
   const received:{tick:number;status:string;reason?:string}[]=[];
   const publish=(full:boolean)=>{if(!encoder||!decoder)return;const r=decoder.adopt(structuredClone(encoder.encode(loaded,0,full?0:1,full)));received.push({tick:loaded.tick,status:r.status,...r.status==='resync'?{reason:r.reason}:{}});};
   publish(true);
   let played=0,after:string[]=[],simulationMs=0;
   for(;played<ticks;){const beforeStep=performance.now();stepWorld(loaded);simulationMs+=performance.now()-beforeStep;played++;if(transport&&played<=15&&played%5===0)publish(false);if(played%60===0||played===ticks){after=validateWorld(loaded);if(after.length)break;}}
   if(played)result.msPerTick=simulationMs/played;
   if(transport){result.transport=received;if(received.some(r=>r.status!=='applied'))failed=true;}
   result.ticksRun=played;result.afterTicks=after;
   result.coreAfter=effectiveCore297(loaded);if(played===ticks&&result.coreAfter!==save.ticksGame+played*10)failed=true;
   if(after.includes('Resource overlaps a structure.'))result.resourceOverlaps=invalidResourceOverlaps(loaded);
   result.afterRoundTrip=after.length?false:(()=>{const next=serializeWorld(loaded);return serializeWorld(deserializeWorld(next))===next;})();
   if(!result.roundTrip||after.length||!result.afterRoundTrip)failed=true;
  }
  if(reports){
   mkdirSync(reports,{recursive:true});
   const body=frenchReport({title:`Qualification de ${name} — schéma ${w.schemaVersion}`,analysis:analyzeRwsSave(save),conversion:c,checks:{valid:errors.length===0,errors,roundTrip:result.roundTrip===true,ticksRun:Number(result.ticksRun??0),validAfterTicks:Array.isArray(result.afterTicks)&&result.afterTicks.length===0,planetMode:c.planetMode,elapsedMs:performance.now()-started}});
   const snapshots=Array.isArray(result.transport)?result.transport as {tick:number;status:string;reason?:string}[]:[];
   writeFileSync(join(reports,`${name.replace(/\.rws$/i,'')}-schema${w.schemaVersion}.md`),`${body}\n## Qualification du client\n\n${snapshots.map((s,i)=>`- ${i===0?'Checkpoint complet':'Delta'} au tick ${s.tick} : ${s.status}${s.reason?` (${s.reason})`:''}.`).join('\n')}\n\nEmpreinte source : ${sourceHash}.\n`);
  }
 }catch(e){result.failure=e instanceof Error?e.stack??e.message:String(e);failed=true;}
 result.sourceUnchanged=sourceHash===hash(readFileSync(file));if(!result.sourceUnchanged)failed=true;
 result.elapsedMs=performance.now()-started;
 console.log(JSON.stringify(result));
}
if(failed)process.exitCode=1;
