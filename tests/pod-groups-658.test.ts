import {describe,expect,it} from 'vitest';
import {createWorld,applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {newBuildingFuel,FUEL_UNIT_TICKS} from '../src/sim/fuel.ts';
import {addMaterial,refreshStock} from '../src/sim/materials.ts';
import {controlledInjury} from './scenarios/health.ts';
import {generatePlanet,planetHomeInput} from '../src/sim/planet-generation.ts';
import {podLauncherPort409} from '../src/sim/transport-pod-content-409.ts';
import {podRangeForFuel658,type PodArrival409} from '../src/sim/transport-flight-409.ts';
import {GroupCampaignRuntime256} from '../src/sim/group-campaign-runtime-256.ts';
import {GroupCaravanPhysical256} from '../src/sim/group-caravan-physical-256.ts';
import {createGroupCampaignGeometry256} from '../src/sim/group-campaign-geometry-256.ts';
import {distributePodLoad658,podGroupOf658,podNeighbours658,podRoomGrams658} from '../src/sim/transport-group-658.ts';
import {planetTile} from '../src/sim/planet-geography-256.ts';
import {initialWorldRegistry} from '../src/sim/world-map-context.ts';
import {projectProgress,researchCost,type ResearchProject} from '../src/sim/research.ts';
import {researchParentProjects} from '../src/sim/research-prerequisites.ts';
import {SCHEMA_VERSION,type Structure,type World} from '../src/sim/types.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {openPodLoad658,podContentRows658} from '../src/ui3d/native-pod-load-658.ts';
import {podLaunchRows658} from '../src/ui3d/native-pod-launch-658.ts';
import type {NativeControl,NativeRow} from '../src/ui3d/native-contract.ts';

/** The project and everything it asks for, prepared as already known. */
function learn(world:World,project:ResearchProject):void {
  for(const parent of researchParentProjects(project,SCHEMA_VERSION))learn(world,parent);
  Object.assign(projectProgress(world.research!,project),{points:researchCost(project),completedAt:world.tick});
}
/** Two launchers back to back, each with its pod, on a bare 24×24 map. */
export function twoPods(){
  const world=createWorld(438,24,24);
  world.structures=[];world.resources=[];world.jobs=[];world.piles=[];world.packed=[];
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));
  if(world.wildlife)world.wildlife.animals=[];
  world.planet=generatePlanet(438,planetHomeInput(world),world.tick);
  initialWorldRegistry(world);
  world.worldMaps!.sites[0]!.tile=world.planet.homeTile;
  const launchers:Structure[]=([[8,2],[9,0]] as const).map(([z,orientation])=>({id:world.nextId++,kind:'pod-launcher',x:10,z,orientation,footprint:'standard',material:'steel',fuel:newBuildingFuel('pod-launcher')}));
  for(const l of launchers)l.fuel!.ticks=150*FUEL_UNIT_TICKS;
  const pods:Structure[]=launchers.map(l=>({id:world.nextId++,kind:'transport-pod',...podLauncherPort409(l),orientation:0,footprint:'standard',material:'steel'}));
  world.structures.push(...launchers,...pods);
  world.research={points:0,project:null};for(const known of ['complex-clothing','air-conditioning','stonecutting','complex-furniture','passive-cooler','transport-pods'] as const)learn(world,known);
  world.pawns.forEach((p,i)=>Object.assign(p,{x:6+i*2,z:14,state:'idle',path:[],hunger:100,rest:100,bedId:null,need:null}));refreshStock(world);
  return {world,launchers,pods};
}
const drop=(w:World,item:'steel'|'wood'|'silver',quantity:number,x:number,z:number)=>{addMaterial(w,item,quantity,{type:'ground',x,z},item);return w.piles.at(-1)!;};
const check=(w:World,why='')=>{const errors=validateWorld(w);if(errors.length)throw Error(`${why} t=${w.tick}: ${errors.slice(0,5).join(' | ')}`);};
const run=(w:World,until:()=>boolean,limit=900)=>{for(let i=0;i<limit&&!until();i++){stepWorld(w,1);check(w);}
  if(!until())throw Error(`délai dépassé: ${JSON.stringify({orders:w.podLoadOrders410,pawns:w.pawns.map(p=>({n:p.name,s:p.state,h:p.haul,r:p.rescue,need:p.need?.kind,x:p.x,z:p.z,job:p.jobId})),groups:w.worldGroups?.groups.map(g=>g.state.id),events:w.events.slice(-4)})}`);};

const planetNeighbour=(w:World)=>planetTile(w.planet!,w.planet!.homeTile)!.neighbours[0]!;

describe('capsules groupées',()=>{
  it('répartit la liste comme AssignTransferablesToRandomTransporters',()=>{
    const line=(id:number,grams:number,quantity:number)=>({grams,quantity,make:(podId:number,q:number)=>({podId,kind:'item' as const,id,remaining:q})});
    // The heaviest line (20 × 5 kg) first, cut in ceil(20/3)=7, 7 and 6; then 3 × 10 kg, one a pod.
    const orders=distributePodLoad658([1,2,3],[line(7,10_000,3),line(8,5_000,20)]);
    expect(orders).toEqual([
      {podId:1,kind:'item',id:8,remaining:7},{podId:2,kind:'item',id:8,remaining:7},{podId:3,kind:'item',id:8,remaining:6},
      {podId:1,kind:'item',id:7,remaining:1},{podId:2,kind:'item',id:7,remaining:1},{podId:3,kind:'item',id:7,remaining:1}]);
    // A single thing goes to the pod whose list is the shortest.
    expect(distributePodLoad658([1,2],[line(9,60_000,1),line(10,50_000,1)]).map(o=>o.podId)).toEqual([1,2]);
    expect([podRangeForFuel658(150),podRangeForFuel658(2.2),podRangeForFuel658(45)]).toEqual([66,0,20]);
  });
  it('charge deux capsules en une fois, part et atterrit capsule par capsule',()=>{
    const {world,launchers,pods}=twoPods(),people=world.pawns.slice(0,2),pile=drop(world,'steel',75,14,14),wood=drop(world,'wood',60,15,14);
    expect(podNeighbours658(world,pods[0]!).map(p=>p.id)).toEqual(pods.map(p=>p.id));
    world.pawns[0]!.priorities.haul=0;
    const command={type:'pod-group-load658' as const,podIds:pods.map(p=>p.id),people:people.map(p=>p.id),animals:[],items:[{pileId:pile.id,quantity:75},{pileId:wood.id,quantity:60}],packed:[]};
    // 70 + 70 + 37,5 kg d'acier + 24 kg de bois : trop pour une capsule, pas pour deux.
    expect(applyCommand(world,{...command,podIds:[pods[0]!.id]}).ok).toBe(false);
    const result=applyCommand(world,command);if(!result.ok)throw Error(result.reason);
    expect(podGroupOf658(world,pods[0]!).length).toBe(2);check(world,'liste');
    expect(world.podLoadOrders410!.filter(o=>o.kind==='item'&&o.id===pile.id).map(o=>o.kind==='item'?o.remaining:0)).toEqual([38,37]);
    const saved=deserializeWorld(serializeWorld(world));expect(serializeWorld(saved)).toBe(serializeWorld(world));
    run(world,()=>!world.podLoadOrders410);
    expect(world.pawns.some(p=>people.includes(p))).toBe(false);
    const contents=pods.map(p=>world.structures.find(s=>s.id===p.id)!.podContents409!);
    expect(contents.map(c=>c.people.length)).toEqual([1,1]);
    expect(contents.flatMap(c=>c.piles).filter(p=>p.item==='steel'&&p.owner.type==='ground').reduce((n,p)=>n+p.quantity,0)).toBe(75);
    // One pod alone never leaves without its group, and the other launchers' fuel limits the trip.
    const tile=world.planet!.homeTile,arrival={kind:'land' as const,tile,cell:{x:18,z:18}};
    expect(applyCommand(world,{type:'pod-launch409',podIds:[pods[0]!.id],arrival}).ok).toBe(false);
    expect(applyCommand(world,{type:'pod-auto658',launcherId:launchers[0]!.id,enabled:true}).ok).toBe(true);
    expect(applyCommand(world,{type:'pod-launch409',podIds:pods.map(p=>p.id),arrival}).ok).toBe(true);check(world,'vol');
    expect(world.podFlights409![0]!.pods658!.length).toBe(2);
    expect(launchers.map(l=>world.structures.find(s=>s.id===l.id)!.fuel!.ticks)).toEqual([149*FUEL_UNIT_TICKS,149*FUEL_UNIT_TICKS]);
    // The automatic launcher plans its next pod at once, on its own port only.
    expect(world.jobs.filter(j=>j.kind==='transport-pod').map(j=>[j.x,j.z])).toEqual([[pods[0]!.x,pods[0]!.z]]);
    const again=deserializeWorld(serializeWorld(world));expect(serializeWorld(again)).toBe(serializeWorld(world));
    run(world,()=>!world.podFlights409,60);run(again,()=>!again.podFlights409,60);
    expect(serializeWorld(again)).toBe(serializeWorld(world));
    const landed=people.map(p=>world.pawns.find(q=>q.id===p.id)!);
    expect(landed.every(p=>Math.hypot(p.x-18,p.z-18)<=12)).toBe(true);
    expect(world.piles.filter(p=>p.item==='steel').reduce((n,p)=>n+p.quantity,0)).toBe(75);
  });
  it('annule tout le groupe et rend ce qui était chargé, refuse les champs avant 658',()=>{
    const {world,pods}=twoPods(),pile=drop(world,'steel',75,14,14);
    const ok=applyCommand(world,{type:'pod-group-load658',podIds:pods.map(p=>p.id),people:[world.pawns[1]!.id],animals:[],items:[{pileId:pile.id,quantity:75}],packed:[]});if(!ok.ok)throw Error(ok.reason);
    run(world,()=>pods.some(p=>world.structures.find(s=>s.id===p.id)!.podContents409));
    const json=serializeWorld(world);
    expect(()=>deserializeWorld(json.replace(/"schemaVersion":\d+/g,'"schemaVersion":657'))).toThrow();
    const older=deserializeWorld(asOldSchema(json,657));expect(older.structures.some(s=>s.podGroup658!==undefined)).toBe(false);
    expect(applyCommand(world,{type:'pod-group-cancel658',podId:pods[1]!.id}).ok).toBe(true);check(world,'annulation');
    expect(world.podLoadOrders410).toBeUndefined();
    expect(pods.every(p=>{const s=world.structures.find(x=>x.id===p.id)!;return s.podGroup658===undefined&&!s.podContents409;})).toBe(true);
    expect(world.piles.filter(p=>p.item==='steel').reduce((n,p)=>n+p.quantity,0)).toBe(75);
    expect(podRoomGrams658(world,pods[0]!)).toBe(150_000);
  });
  it('part avec ce qui est chargé et laisse le reste, porte une personne à terre',()=>{
    const {world,pods}=twoPods(),hurt=world.pawns[2]!,far=drop(world,'silver',400,2,2);
    controlledInjury(world,hurt,'left-leg',30000);controlledInjury(world,hurt,'right-leg',30000);expect(hurt.state).toBe('downed');check(world,'blessée');
    const done=applyCommand(world,{type:'pod-group-load658',podIds:pods.map(p=>p.id),people:[hurt.id,world.pawns[0]!.id],animals:[],items:[{pileId:far.id,quantity:400}],packed:[]});if(!done.ok)throw Error(done.reason);
    stepWorld(world,1);
    expect(world.pawns.some(p=>p.haul?.destination.type==='transport-pod410')).toBe(true);
    const tile=world.planet!.homeTile;
    expect(applyCommand(world,{type:'pod-launch409',podIds:pods.map(p=>p.id),arrival:{kind:'land',tile}}).ok).toBe(false);
    run(world,()=>!world.podLoadOrders410?.some(o=>o.kind==='human'));
    expect(pods.flatMap(p=>world.structures.find(s=>s.id===p.id)!.podContents409?.people??[]).some(p=>p.id===hurt.id&&p.state==='downed')).toBe(true);
    const left=world.podLoadOrders410?.length??0;
    expect(applyCommand(world,{type:'pod-launch409',podIds:pods.map(p=>p.id),arrival:{kind:'land',tile},partial658:true}).ok).toBe(true);check(world,`départ ${left}`);
    expect(world.podLoadOrders410).toBeUndefined();
    run(world,()=>!world.podFlights409,60);
    expect(world.pawns.some(p=>p.id===hurt.id)).toBe(true);
  });
  it('montre une fenêtre de chargement pour tout le groupe et les choix d’arrivée',async()=>{
    const {world,launchers,pods}=twoPods(),pile=drop(world,'steel',75,14,14);
    const control=(id:string,label:string,run:(g?:never)=>unknown,disabled=false,active=false):NativeControl=>({id,label,disabled,active,onActivate:async()=>{await run();}});
    let rows:NativeRow[]=[],actions:NativeControl[]=[],closed=0;
    openPodLoad658({world:()=>world,actions:{} as never,send:async c=>{const result=applyCommand(world,c);if(!result.ok)throw Error(result.reason);},button:control as never,
      show:(_title,r,c=[])=>{rows=r;actions=c;},close:()=>{closed++;}},pods[0]!.id);
    const row=(id:string)=>rows.find(r=>r.id===id)!,press=async(id:string)=>{const c=[...rows.flatMap(r=>r.controls??[]),...actions].find(c=>c.id===id)!;await c.onActivate({} as never);};
    expect(row('pod-mass').value).toBe('0 kg / 300 kg');
    const person=world.pawns[0]!;
    await press(`pod-person-${person.id}`);
    expect(rows.map(r=>r.id)).toEqual(expect.arrayContaining(['pod-food','pod-visibility']));
    expect(row('pod-visibility').value).toBe('20 %');
    const steel=rows.find(r=>r.label.startsWith('Acier'))!;await press(`${steel.id}-all`);
    expect(row('pod-mass').value).toBe(`${(70+37.5).toLocaleString('fr-FR')} kg / 300 kg`);
    await press('pod-accept');expect(closed).toBe(1);
    expect(world.podLoadOrders410!.filter(o=>o.kind==='item').map(o=>o.id)).toEqual([pile.id,pile.id]);
    expect(podContentRows658(world,pods[0]!).map(r=>r.value)).toContain('Attendu');
    run(world,()=>!world.podLoadOrders410);
    const home=world.planet!.homeTile,sent:unknown[]=[];
    const launch=(tile:number)=>podLaunchRows658({world,origin:home,tile,tileLabel:String,caravans:[],button:(id,label,go,extra)=>({id,label,...extra,onActivate:go}),
      send:async c=>{sent.push(c);},confirm:()=>{},...tile===home?{mapId:0}:{},land:()=>{}});
    expect(launch(home)[0]).toMatchObject({label:'2 capsules chargées'});
    expect(launch(home)[0]!.controls!.map(c=>c.label)).toEqual(['Atterrir à l’endroit choisi…','Atterrir sur la carte','Former une caravane']);
    await launch(home)[0]!.controls![1]!.onActivate({} as never);
    expect(sent).toEqual([{type:'pod-launch409',podIds:pods.map(p=>p.id),arrival:{kind:'land',tile:home}}]);
    launchers[1]!.fuel!.ticks=2*FUEL_UNIT_TICKS;
    const near=world.planet&&launch(planetNeighbour(world))[0]!.controls!;
    expect(near!.every(c=>c.disabled&&c.hint!.includes('portée de 0'))).toBe(true);
  });
  it('donne le contenu d’une capsule à une caravane qui se tient sur la case ou à côté',()=>{
    const {world,pods}=twoPods(),planet=world.planet!,home=planet.homeTile,tiles=(planet as unknown as {tiles:{biome:string;neighbours:number[]}[]}).tiles;
    const other=planetTile(planet,home)!.neighbours.find(id=>tiles[id]!.biome!=='ocean')!,beside=tiles[other]!.neighbours.find(id=>id!==home&&tiles[id]!.biome!=='ocean')!;
    const runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(world),new GroupCaravanPhysical256());runtime.bootstrap(world);
    const fly=(i:number,ids:number[],pileId:number|undefined,arrival:PodArrival409)=>{
      const load=applyCommand(world,{type:'pod-group-load658',podIds:[pods[i]!.id],people:ids,animals:[],items:pileId===undefined?[]:[{pileId,quantity:50}],packed:[]});if(!load.ok)throw Error(load.reason);
      for(let n=0;n<900&&world.podLoadOrders410;n++)stepWorld(world,1,undefined,runtime);
      const go=applyCommand(world,{type:'pod-launch409',podIds:[pods[i]!.id],arrival});if(!go.ok)throw Error(go.reason);check(world,'vol');
      for(let n=0;n<200&&world.podFlights409;n++)stepWorld(world,1,undefined,runtime);
      expect(world.podFlights409).toBeUndefined();
    };
    const traveller=world.pawns[0]!,pile=drop(world,'steel',50,14,14);
    fly(0,[traveller.id],undefined,{kind:'caravan',tile:other});
    const caravan=world.worldGroups!.groups[0]!.state;expect(caravan).toMatchObject({tile:other,members:[{id:traveller.id}]});
    // The other pod aims at the next tile: the caravan beside it still receives the steel.
    fly(1,[],pile.id,{kind:'give658',tile:beside,groupId:caravan.id});
    const joined=world.worldGroups!.groups[0]!.state as {items:{item:string;quantity:number;owner:{pawnId?:number}}[]};
    expect(world.worldGroups!.groups.length).toBe(1);
    expect(joined.items.filter(p=>p.item==='steel').map(p=>[p.quantity,p.owner.pawnId])).toEqual([[50,traveller.id]]);
    expect(world.worldGroups!.events.at(-1)?.message).toContain('ont rejoint la caravane');
    check(world,'donné');expect(serializeWorld(deserializeWorld(serializeWorld(world)))).toBe(serializeWorld(world));
  });
});
