import {noteParts653,openBlow653} from './battle-log-653.ts';
import {apparelProtection} from './apparel-protection.ts';
import {prepareColonistExternalHarm486} from './colonist-harm-486.ts';
import {createAnimalMedicalRecord256} from './animal-clinical-age-v256.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {medicalModel} from './body-model.ts';
import {calendarTick} from './calendar.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {FireContent} from './fire-content.ts';
import {ensureFireState,fireRandom} from './fire-rules.ts';
import {healthRandom,reconcilePawnHealth,updatePawnHealth} from './health.ts';
import {appendTornadoTale421} from './history-407.ts';
import {createMedicalRecord} from './injury-state.ts';
import {commitMechanoidImpact} from './mechanoid-health.ts';
import {mechanoidProtection} from './mechanoid-impact.ts';
import {resolveUnarmoredMelee} from './melee-impact.ts';
import {naturalArmor321,naturalArmorProtection321} from './natural-armor-321.ts';
import {carrierOf} from './rescue-state.ts';
import {roofKindAt} from './roof-rules.ts';
import {collapseTornadoRoofs421} from './roofing.ts';
import {damagePile,damageResource,damageStructure} from './thing-damage.ts';
import {TORNADO_FADE_CORE_421,TORNADO_MAX_CORE_421,TORNADO_MIN_CORE_421,type Tornado421} from './tornado-state-421.ts';
import type {Cell,World} from './types.ts';
import {Perlin,QualityMode} from './verse-noise.ts';
import {advanceAnimalHealth,commitAnimalImpact} from './wildlife-health.ts';
import {combatTargetKey,type LivingTarget} from './combat-target.ts';

let directionNoise:Perlin|undefined;
const closeRadius=4.2;
const farRadius=10;
const speed=Math.fround(1.7/60);
const within=(w:World,c:Cell)=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height;
const index=(w:World,c:Cell)=>c.z*w.width+c.x;
const atCell=(t:Tornado421)=>({x:Math.floor(t.x),z:Math.floor(t.z)});
const absoluteCore=(w:World,core:number)=>calendarTick(w)*10+core-w.tick*10;

export function startTornado421(w:World,center:Cell,_pawnId:number,core:number):boolean {
  if(w.schemaVersion<421||!within(w,center)||!Number.isSafeInteger(w.nextId+1)||(w.fires?.tornadoes421?.length??0)>=64)return false;
  const state=ensureFireState(w),direction=Math.fround(fireRandom(state)*360);
  const duration=TORNADO_MIN_CORE_421+Math.floor(fireRandom(state)*(TORNADO_MAX_CORE_421-TORNADO_MIN_CORE_421+1));
  (state.tornadoes421??=[]).push({id:w.nextId++,x:center.x+.5,z:center.z+.5,direction,createdAtCore:core,untilCore:core+duration});
  appendTornadoTale421(w);
  return true;
}

function localCells(w:World,center:Cell,radius:number):Cell[] {
  const cells:Cell[]=[];
  for(let dz=-Math.floor(radius);dz<=radius;dz++)for(let dx=-Math.floor(radius);dx<=radius;dx++){
    const c={x:center.x+dx,z:center.z+dz};
    if(dx*dx+dz*dz<=radius*radius&&within(w,c))cells.push(c);
  }
  return cells;
}

function protectedCell(w:World,c:Cell):boolean {
  const i=index(w,c);
  return w.tiles[i]!.terrain==='rock'||roofKindAt(w,i)==='natural-thick';
}

function scratch(w:World,a:LivingTarget,amount:number,core:number):void {
  const machine='mechKind'in a,animal='species'in a;
  if(animal)advanceAnimalHealth(w,a);else if(!machine&&(!a.health||a.health.tick<w.tick))updatePawnHealth(w,a);
  if(a.health?.death||a.state==='dead')return;
  const current=a.health??(animal?createAnimalMedicalRecord256(w,a):{...createMedicalRecord(w.tick),...machine?{body:a.mechKind}:{}});
  const rng={rng:w.rng},random=()=>healthRandom(rng);
  const harm=!machine&&!animal?prepareColonistExternalHarm486(w,a,core):undefined;
  const garments=!machine&&!animal?apparelProtection(w,a,'sharp',0,random):undefined;
  const natural=animal?naturalArmor321(a):undefined;
  const resist=natural?naturalArmorProtection321(natural,'sharp',0,random):machine?mechanoidProtection('sharp',0,random,a.mechKind):garments?.protect;
  const hit=resolveUnarmoredMelee(machine?{...current,tick:w.tick}:current,{damage:amount,kind:'scratch'},random,resist,true,true);
  garments?.commit();harm?.();
  const blow653=openBlow653(w,{k:'harm',x:'tornado',b:combatTargetKey(a)});noteParts653(hit);
  if(animal)commitAnimalImpact(w,a,hit.record,rng,core);
  else if(machine)commitMechanoidImpact(w,a,hit.record,rng,core);
  else{w.rng=rng.rng;a.health=hit.record;reconcilePawnHealth(w,a,undefined,true);}
  blow653?.close();
}

function damageCells(w:World,center:Cell,cells:Cell[],core:number,draw:()=>number,far:boolean):boolean {
  const actorCells=new Map<number,LivingTarget[]>();
  const actors=[...w.pawns.filter(p=>!carrierOf(w,p.id)),...w.wildlife?.animals.filter(a=>!animalCarrier(w,a.id))??[],...w.mechanoids??[]];
  for(const a of actors)if(a.state!=='dead'){
    const key=index(w,a),at=actorCells.get(key);
    if(at)at.push(a);else actorCells.set(key,[a]);
  }
  let content=new FireContent(w),changed=false;
  for(const c of cells){
    if(protectedCell(w,c))continue;
    const live=actorCells.get(index(w,c))??[];
    if(!far&&live[0]?.state==='downed'&&draw()<.5)continue;
    let factor=far?.5:1-.8*Math.hypot(c.x-center.x,c.z-center.z)/closeRadius;
    const amount=()=>{
      const exact=30*factor,rounded=Math.floor(exact);
      return Math.max(1,rounded+Number(draw()<exact-rounded));
    };
    const counts=[w.structures.length,w.piles.length,w.resources.length,w.packed.length];
    for(const a of live){
      factor*=Math.min(1,a.health?medicalModel(a.health).healthScale:1);
      if('species'in a)factor*=.75;
      if(a.state==='downed')factor*=.2;
      scratch(w,a,amount(),core);changed=true;
    }
    for(const t of content.allTargets(c)){
      if(t.kind==='structure'){factor*=.8;changed=damageStructure(w,t.value,amount(),'melee')||changed;}
      else if(t.kind==='pile'){factor*=.68;changed=damagePile(w,t.value,amount(),'bullet')||changed;}
      else{factor*=1.7;changed=damageResource(w,t.value,amount(),'bullet')||changed;}
    }
    if(counts[0]!==w.structures.length||counts[1]!==w.piles.length||counts[2]!==w.resources.length||counts[3]!==w.packed.length)content=new FireContent(w);
  }
  return changed;
}

/** Only active tornadoes enter the physical tick. Damage uses Core's 15/20
 * hash intervals, the far strike MTB, and its own saved direction and life. */
export function advanceTornadoes421(w:World,core:number):boolean {
  const count=w.fires!.tornadoes421!.length;
  const draw=()=>fireRandom(w.fires!);
  let changed=false,expired=false;
  for(let offset=0;offset<count;offset++){
    // A real roof collapse can replace the fire-state envelope. Read the
    // next original from the live envelope, after all preceding mutations.
    const t=w.fires!.tornadoes421![offset]!;
    if(core<=t.createdAtCore)continue;
    if(t.fadeAtCore!==undefined){expired ||= core>=t.fadeAtCore+TORNADO_FADE_CORE_421;continue;}
    directionNoise??=new Perlin(Math.fround(.002),2,.5,4,1948573612,QualityMode.Medium);
    t.direction=Math.fround(t.direction+Math.fround(directionNoise.getValue(absoluteCore(w,core),(t.id%500)*1000,0))*.78);
    const radians=t.direction*Math.PI/180;
    const old=atCell(t),x=Math.fround(t.x+Math.sin(radians)*speed),z=Math.fround(t.z-Math.cos(radians)*speed);
    const center={x:Math.floor(x),z:Math.floor(z)};
    if(!within(w,center)){
      t.fadeAtCore=core;changed=true;continue;
    }
    t.x=x;t.z=z;
    changed ||= old.x!==center.x||old.z!==center.z;
    if(core>=t.untilCore){t.fadeAtCore=core;changed=true;}
    const hash=core+t.id,close=hash%15===0;
    if(close)changed=damageCells(w,center,localCells(w,center,closeRadius),core,draw,false)||changed;
    if(draw()<1-Math.exp(-1/15)){
      const far=localCells(w,center,farRadius);
      changed=damageCells(w,center,[far[Math.floor(draw()*far.length)]!],core,draw,true)||changed;
    }
    if(hash%20===0&&w.roofing?.constructed.length){
      const roofs=localCells(w,center,closeRadius).filter(c=>!protectedCell(w,c)&&roofKindAt(w,index(w,c))==='constructed');
      if(roofs.length)changed=collapseTornadoRoofs421(w,roofs,effectiveCore297(w))||changed;
    }
  }
  if(expired){
    const state=w.fires!;
    state.tornadoes421=state.tornadoes421!.filter(t=>t.fadeAtCore===undefined||core<t.fadeAtCore+TORNADO_FADE_CORE_421);
    if(!state.tornadoes421.length)delete state.tornadoes421;
  }
  return changed||expired;
}
