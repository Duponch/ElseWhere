import {throwShrapnel659} from './skyfaller-shrapnel-659.ts';
import {recordMajorThreat659} from './tales-659.ts';
import {scenarioFiring655} from './scenario-rules-655.ts';
import {crashedShipCells462} from './crashed-ship-state-462.ts';
import {healthRandom} from './health.ts';
import {CRASHED_SHIP_CONTENT_462,crashedShipLabel462,isCrashedShipKind462,type ActualCrashedShip462,type CrashedShipIncoming462,type CrashedShipKind462,type CrashedShipPart462} from './crashed-ship-state-462.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {structuresOfKind,appendStructureEntries} from './structure-navigation.ts';
import {actualMechanicalBirthFaction259} from './mechanoid-world-faction-259.ts';
import {mechMaxPawnCost} from './mechanoid-raid-composition.ts';
import type {MechanoidKind} from './mechanoid-definition.ts';
import {captureActualLocalDistricts256} from './actual-local-districts-256.ts';
import {foggedCell256} from './exploration-state-256.ts';
import {roofKindAt} from './roof-rules.ts';
import {footprintCells} from './definitions.ts';
import {isColonist} from './affiliation.ts';
import {advanceDefoliator462,advancePsychicShip462} from './crashed-ship-effects-462.ts';
import {wakeCrashedShipMechs462} from './crashed-ship-mechs-462.ts';
import {sendLetter352} from './letters-352.ts';
import {appendIncidentTale580} from './history-407.ts';
import {randomFreeColonistSpawned580} from './deep-drill-infestation-580.ts';
import {impactCrashedShip462} from './crashed-ship-impact-462.ts';
import {hitSkyfallerRoof256} from './roofing.ts';
import {planCrashedShipLanding462} from './crashed-ship-landing-462.ts';
import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {canStandAt} from './furniture-travel.ts';
import {nearbyGround} from './ground-placement.ts';
import type {World,Cell} from './types.ts';
import type {Mechanoid} from './mechanoid-state.ts';

const F=Math.fround;
const integer=(draw:()=>number,min:number,max:number)=>min+Math.floor(draw()*(max-min+1));
/** Eligible vanilla group-maker options retain their definition order. From
 * schema 612 the centipede blaster, centipede gunner and breach termite are
 * represented; an older world keeps their explicit admission failure. */
export function drawCrashedShipDefenders462(points:number,draw:()=>number,version=612):{roster:MechanoidKind[];unrepresented?:string}|undefined {
 const budget=F(Math.max(F(points*.9),300)),cap=F(mechMaxPawnCost(budget));
 const makers=[{weight:100,pool:['scyther','pikeman','lancer','blaster']},{weight:80,pool:['pikeman','lancer']},{weight:70,pool:['scyther']},{weight:30,pool:['blaster','gunner','centipede-burner']},{weight:1,pool:['pikeman','scyther','lancer','blaster','termite']}] as const;
 const costs:Readonly<Record<string,number>>={scyther:150,pikeman:110,lancer:190,blaster:400,gunner:400,'centipede-burner':400,termite:110};
 const eligible=makers.filter(m=>m.pool.some(k=>costs[k]!<=budget));
 if(!eligible.length)return;
 let ticket=F(F(draw())*eligible.reduce((n,m)=>n+m.weight,0)),selected=eligible.at(-1)!;
 for(const maker of eligible){ticket=F(ticket-maker.weight);if(ticket<0){selected=maker;break;}}
 const roster:MechanoidKind[]=[];let remaining=budget,highestCost=-1;
 for(;;){
  const pool=selected.pool.filter(k=>costs[k]!<=remaining&&costs[k]!<=cap);if(!pool.length)break;
  for(const kind of pool)highestCost=Math.max(highestCost,costs[kind]!);
  // The maximum affordable option is retained across the whole group. Core's
  // curve discounts cheap options relative to that maximum, not to the budget.
  const weights=pool.map(k=>{const fraction=F(costs[k]!/highestCost),factor=fraction<=.2?.01:fraction<.3?F(.01+F(F((fraction-.2)/.1)*.29)):fraction<.5?F(.3+F(F((fraction-.3)/.2)*.7)):1;return F(factor*(k==='gunner'||k==='centipede-burner'?5:k==='termite'?1:10));}),total=weights.reduce((a,b)=>F(a+b),0);
  let choice=F(F(draw())*total),index=pool.length-1;
  for(let i=0;i<pool.length;i++){choice=F(choice-weights[i]!);if(choice<0){index=i;break;}}
  const kind=pool[index]!;
  if((kind==='blaster'||kind==='gunner'||kind==='termite')&&version<612)return {roster,unrepresented:kind==='blaster'?'Mech_CentipedeBlaster':kind==='gunner'?'Mech_CentipedeGunner':'Mech_Termite_Breach'};
  roster.push(kind==='blaster'?'centipede-blaster':kind==='gunner'?'centipede-gunner':kind);remaining=F(remaining-costs[kind]!);
 }
 return roster.length?{roster}:undefined;
}
function placementCapture(world:World){
 const physical=captureActualLocalDistricts256(world),colonists=world.pawns.filter(p=>isColonist(p)&&p.state!=='dead'),player=world.worldFactions?.playerFactionId;
 const base=[...colonists,...world.structures.filter(s=>s.factionId===undefined||s.factionId===player)];
 const occupied=new Set(world.structures.flatMap(s=>footprintCells(s).map(c=>c.z*world.width+c.x)));
 const actorCells=new Set([...world.pawns,...world.wildlife?.animals??[],...world.mechanoids??[]].filter(a=>a.state!=='dead').flatMap(a=>[a.z*world.width+a.x,...a.motion&&a.motion.end>world.tick?[a.motion.from.z*world.width+a.motion.from.x]:[]]));
 const land=(c:Cell)=>{
  if(c.x<3||c.z<2||c.x+4>=world.width||c.z+2>=world.height||foggedCell256(world,c.z*world.width+c.x))return false;
  return crashedShipCells462(c).every(p=>{const i=p.z*world.width+p.x,roof=roofKindAt(world,i);return physical.standable(i)&&terrainSupportsAffordance256(world.tiles[i]!,'Light',world)&&!occupied.has(i)&&!actorCells.has(i)&&roof!=='natural-thin'&&roof!=='natural-thick';});
 };
 return {physical,base,actorCells,land};
}
function findShipCell(world:World,draw:()=>number,capture:ReturnType<typeof placementCapture>):Cell|undefined {
 const {base,physical,land}=capture;
 const candidates:Cell[]=[];
 for(let z=5;z<world.height-5;z++)for(let x=5;x<world.width-5;x++){const c={x,z};if(physical.standable(z*world.width+x)&&!foggedCell256(world,z*world.width+x))candidates.push(c);}
 if(!candidates.length)return;
 for(let attempt=0;attempt<200;attempt++){
  const available=[...candidates];let entry:Cell|undefined,min=F(65);
  for(let count=0;available.length;count++){
   const i=integer(draw,0,available.length-1),candidate=available[i]!;available[i]=available.at(-1)!;available.pop();min=F(min-.2);
   if(count>=300||base.every(p=>(candidate.x-p.x)**2+(candidate.z-p.z)**2>=min*min)){entry=candidate;break;}
  }
  if(!entry)entry=candidates[integer(draw,0,candidates.length-1)]!;
  for(const distance of [70,60,50,40,30,20,100,10]){
   const minX=Math.max(0,entry.x-60)+14,maxX=Math.min(world.width-1,entry.x+60)-14,minZ=Math.max(0,entry.z-60)+14,maxZ=Math.min(world.height-1,entry.z+60)-14;
   if(maxX<minX||maxZ<minZ)continue;
   for(let tries=0;tries<200;tries++){
    const c={x:integer(draw,minX,maxX),z:integer(draw,minZ,maxZ)};
    if(land(c)&&base.every(p=>(c.x-p.x)**2+(c.z-p.z)**2>=distance*distance))return c;
   }
  }
  if(land(entry))return entry;
 }
}
function component(kind:CrashedShipKind462,core:number,draw:()=>number):CrashedShipPart462 {
 return kind==='defoliator-ship-part'?{revision:1,landedAtCore:core,kind:'defoliator',ageCore:0,ageAtCore:core,nextHarmCore:core+1}
  :{revision:1,landedAtCore:core,kind:'psychic',gender:draw()<.5?'male':'female',level:2,nextIncreaseCore:core+150000,nextPulseCore:core+60000};
}
/** This capture is used only for the selected rare incident. The whole future
 * payload is ready before IDs, actors, blockers or the map are published. */
export function eligibleCrashedShip462(world:World,kind:CrashedShipKind462,points:number):boolean {
 if(world.schemaVersion<462||!isCrashedShipKind462(kind)||!Number.isFinite(points)||points<400&&!scenarioFiring655()||!actualMechanicalBirthFaction259(world.worldFactions)||structuresOfKind(world,kind).length)return false;
 if(scenarioFiring655())return true;
 const core=effectiveCore297(world),history=world.shipCrashHistory462,last=Math.max(history?.['defoliator-ship-part']??-900000,history?.['psychic-droner-ship-part']??-900000);return core-last>=900000;
}
export function captureCrashedShip462(world:World,kind:CrashedShipKind462,points:number,draw:()=>number):{fire():boolean;unrepresented?:string}|undefined {
 if(!eligibleCrashedShip462(world,kind,points)||world.crashedShipIncoming462?.some(p=>p.kind===kind))return;
 const faction=actualMechanicalBirthFaction259(world.worldFactions);if(!faction)return;
 const capture=placementCapture(world),cell=findShipCell(world,draw,capture);if(!cell)return;
 const group=drawCrashedShipDefenders462(points,draw,Number(world.schemaVersion));if(!group)return;
 if(group.unrepresented)return {unrepresented:group.unrepresented,fire:()=>false};
 const stands:Cell[]=[];
 for(let z=Math.max(0,cell.z-8);z<=Math.min(world.height-1,cell.z+8);z++)for(let x=Math.max(0,cell.x-8);x<=Math.min(world.width-1,cell.x+8);x++){
  if(x>=cell.x-2&&x<=cell.x+3&&z>=cell.z-1&&z<=cell.z+1)continue;
  const i=z*world.width+x;if(capture.physical.standable(i)&&!capture.actorCells.has(i)&&!foggedCell256(world,i)&&roofKindAt(world,i)!=='natural-thick')stands.push({x,z});
 }
 if(stands.length<group.roster.length||!Number.isSafeInteger(world.nextId+group.roster.length+2))return;
 const born=effectiveCore297(world),id=world.nextId,partId=id+1,part:ActualCrashedShip462={id:partId,kind,...cell,orientation:0,footprint:'standard',factionId:faction.factionId,crashedShip462:component(kind,born,draw)};
 const defenders:Mechanoid[]=group.roster.map((mechKind,i)=>{
  const pick=integer(draw,0,stands.length-1),position=stands[pick]!;stands[pick]=stands.at(-1)!;stands.pop();
  return {id:partId+1+i,mechKind,...position,worldFaction259:{...faction},state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0,crashedShip462:{revision:1,group:partId,partId,bornAtCore:born,awakeAtCore:null,point:{...cell},goal:null,phase:'defend'}};
 });
 const pods=defenders.map(mech=>({mechId:mech.id,cell:{x:mech.x,z:mech.z},landAtCore:born+120,openAtCore:born+231,roofHit:false}));
 const incoming:CrashedShipIncoming462={revision:1,id,bornAtCore:born,impactCore:born+integer(draw,60,120),partId,kind,cell:{...cell},part,defenders,pods};
 const next=world.nextId,structures=world.structures,mechs=world.mechanoids;
 return {fire(){
  if(world.nextId!==next||world.structures!==structures||world.mechanoids!==mechs||structuresOfKind(world,kind).length||world.crashedShipIncoming462?.some(p=>p.kind===kind))return false;
  world.nextId=partId+1+defenders.length;(world.crashedShipIncoming462??=[]).push(incoming);(world.shipCrashHistory462??={})[kind]=born;
  sendLetter352(world,{cls:'threat-small',title:crashedShipLabel462(kind),text:kind==='defoliator-ship-part'?'Un fragment ancien tombe près de la colonie. Son appareil détruit progressivement la végétation alentour. Des mécanoïdes dormants le protègent.':'Un fragment ancien tombe près de la colonie. Son appareil psychique peut affecter les colons et rendre les animaux agressifs. Des mécanoïdes dormants le protègent.',targets:[{kind:'cell',...cell}]});
  // IncidentWorker.TryExecute, after the worker's letter: both incident defs
  // (CRASHED_SHIP_CORE_DEFS_462) record their ShipPartCrash tale on a free
  // colonist present on the map, drawn from the incident's own stream.
  if(Number(world.schemaVersion)>=580)appendIncidentTale580(world,'ShipPartCrash',randomFreeColonistSpawned580(world,draw));
  recordMajorThreat659(world,crashedShipLabel462(kind));
  return true;
 }};
}
export function advanceCrashedShipParts462(world:World,core:number):boolean {
 if(world.schemaVersion<462)return false;
 let changed=false;
 const pending=world.crashedShipIncoming462;
 if(pending?.length)for(const incoming of pending.slice()){
  if(!incoming.partRoofHit&&incoming.part&&core>=incoming.impactCore-15){if(!hitSkyfallerRoof256(world,incoming.cell,core,crashedShipCells462(incoming.cell)))continue;incoming.partRoofHit=true;changed=true;}
  if(core>=incoming.impactCore&&incoming.partImpactedAtCore===undefined){
   const part=incoming.part!;if(!part)throw Error('Incoming crashed ship lost its original payload');
   if(!Number.isSafeInteger(world.nextId+1)||(world.bombWaves?.length??0)>=world.width*world.height)continue;
   const landing=planCrashedShipLanding462(world,part);if(!landing)continue;
   const state=part.crashedShip462;
   state.landedAtCore=core;
   if(state.kind==='defoliator'){state.ageAtCore=core;state.nextHarmCore=core+1;}
   else{state.nextIncreaseCore=core+150000;state.nextPulseCore=core+integer(()=>healthRandom(world),60000,150000);}
   landing.commit();
   appendStructureEntries(world,part);incoming.partImpactedAtCore=core;delete incoming.part;delete incoming.sourcePodOwnersElsewhere;impactCrashedShip462(world,part,core);throwShrapnel659(world,part,'ship-part',part.id);changed=true;
  }
  for(const pod of incoming.pods){
   if(pod.openedAtCore!==undefined)continue;
   if(!pod.roofHit&&core>=pod.landAtCore-15){if(!hitSkyfallerRoof256(world,pod.cell,core))continue;pod.roofHit=true;changed=true;}
   if(!pod.roofHit||core<pod.openAtCore)continue;
   const busy=new Set([...world.pawns,...world.wildlife?.animals??[],...world.mechanoids??[]].filter(a=>a.state!=='dead').flatMap(a=>[a.z*world.width+a.x,...a.motion&&a.motion.end>world.tick?[a.motion.from.z*world.width+a.motion.from.x]:[]]));
   const free=(c:Cell)=>!busy.has(c.z*world.width+c.x)&&canStandAt(world,c),at=free(pod.cell)?pod.cell:nearbyGround(world,pod.cell).find(free),mech=incoming.defenders.find(m=>m.id===pod.mechId);
   if(!at||!mech)continue;
   mech.x=at.x;mech.z=at.z;(world.mechanoids??=[]).push(mech);incoming.defenders=incoming.defenders.filter(m=>m!==mech);pod.openedAtCore=core;
   if(incoming.partImpactedAtCore!==undefined&&!world.structures.some(s=>s.id===incoming.partId)){mech.crashedShip462!.phase='assault';mech.crashedShip462!.awakeAtCore=world.mechanoids?.find(m=>m!==mech&&m.crashedShip462?.partId===incoming.partId)?.crashedShip462?.awakeAtCore??core;}
   changed=true;
  }
  if(!incoming.defenders.length&&core>=incoming.impactCore){world.crashedShipIncoming462=world.crashedShipIncoming462!.filter(p=>p!==incoming);if(!world.crashedShipIncoming462.length)delete world.crashedShipIncoming462;}
 }
 for(const kind of ['defoliator-ship-part','psychic-droner-ship-part'] as const)for(const structure of structuresOfKind(world,kind)){
  const part=structure as ActualCrashedShip462;if(!part.crashedShip462)continue;
  changed=(kind==='defoliator-ship-part'?advanceDefoliator462(world,part,core):advancePsychicShip462(world,part,core))||changed;
 }
 return changed;
}
export function notifyCrashedShipHarmed462(world:World,part:ActualCrashedShip462,core:number,instigatorKey?:string,destroyed=false):void {
 if(world.schemaVersion<462||!part.crashedShip462)return;
 const playerHuman=instigatorKey?.startsWith('pawn:')&&world.pawns.some(p=>`pawn:${p.id}`===instigatorKey&&p.state!=='dead');
 if(playerHuman||instigatorKey?.startsWith('mech:')||destroyed)wakeCrashedShipMechs462(world,part.id,core,destroyed);
 // CompCauseGameCondition.PostDestroy: MessageConditionCauserDespawned.
 if(destroyed&&part.crashedShip462.kind==='psychic'){
  world.events.push({tick:world.tick,type:'command',message:`${crashedShipLabel462(part.kind)} a été détruit : son émission psychique cesse.`});if(world.events.length>80)world.events.splice(0,world.events.length-80);
 }
}
