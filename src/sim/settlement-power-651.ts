/** Schema 651: GenStep_Power for a faction settlement, right after its base:
 * batteries without a generator, power users without a source and generators
 * without a user are wired to the nearest net that suits them, or receive a
 * new solar generator and battery. Conduits follow Core's flood fill. */
import {appendStructureEntries} from './structure-navigation.ts';
import {footprintCells} from './definitions.ts';
import {terrainSupportsAffordance256} from './natural-terrain-runtime-256.ts';
import {buildingSupportNeed256} from './bridge-rules.ts';
import {START_STRUCTURE_PHYSICS_256} from './player-start-physics-256.ts';
import {isRoofed} from './roof-rules.ts';
import {isPowerTransmitter} from './power-grid.ts';
import {isPowerActive,newPowerState,powerDemand,powerPotential} from './power-rules.ts';
import {BATTERY_CAPACITY} from './power-battery.ts';
import {PowerTopologyCache,type PowerTopology} from './power-topology.ts';
import {reconcilePower} from './power.ts';
import {BaseRandom651,randomCellNear651} from './base-gen-map-651.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {Cell,Structure,StructureKind,World} from './types.ts';

export const SETTLEMENT_POWER_651=Object.freeze({
 seedPart:1186199651,
 /** GenStep_Power fields of the MapGeneratorDef: both may be spawned. */
 turretCableLimit:13,batteryCable:[20,50] as const,searchRadius:8,
 newBatteryStored:[.2,.5] as const,solarClearance:3,roofMargin:2,minimumRoofHolders:2,plainBatteryChance:.1,
});
const GENERATORS=new Set<StructureKind>(['solar-generator','wood-generator','chemfuel-generator','wind-turbine','geothermal-generator','watermill-generator']);
const generator=(s:Structure)=>GENERATORS.has(s.kind);
const user=(s:Structure,w:World)=>!!s.power&&!generator(s)&&s.kind!=='battery'&&!isConduit(s)&&powerDemand(s,w)>0;
const isConduit=(s:Structure)=>s.kind==='power-conduit';

export function connectSettlementPower651(w:World,factionId:number,source:WorldGenerationRandom):{conduits:number;solars:number;batteries:number} {
 const P=SETTLEMENT_POWER_651,random=new BaseRandom651(source),W=w.width,H=w.height,n=W*H,made={conduits:0,solars:0,batteries:0};
 const transmitter=new Int32Array(n).fill(-1),edifice=new Uint8Array(n),roofed=new Uint8Array(n),holder=new Uint8Array(n),blocked=new Uint8Array(n),items=new Set<number>(),pawns=new Set<number>(),turrets=w.structures.some(s=>s.kind==='mini-turret');
 const index=(c:Cell)=>c.z*W+c.x,inMap=(x:number,z:number)=>x>=0&&z>=0&&x<W&&z<H;
 const occupy=(s:Structure)=>{
  const facts=START_STRUCTURE_PHYSICS_256[s.kind];
  for(const c of footprintCells(s)){const i=index(c);if(isPowerTransmitter(s.kind))transmitter[i]=s.id;if(facts?.edifice)edifice[i]=1;if(s.kind==='wall'||s.kind==='door')holder[i]=1;if(facts&&facts.passability!==0)blocked[i]=1;}
 };
 for(const s of w.structures)occupy(s);
 for(let i=0;i<n;i++)if(isRoofed(w,i))roofed[i]=1;
 for(const p of w.piles)if(p.owner.type==='ground')items.add(index(p.owner));
 for(const p of w.pawns)pawns.add(index(p));
 const light=(i:number)=>{const t=w.tiles[i]!;return !t.mineable&&t.terrain!=='rock'&&terrainSupportsAffordance256(t,'Light',w);},carries=(i:number)=>transmitter[i]!>=0||light(i);
 const standable=(i:number)=>!blocked[i]&&!w.tiles[i]!.mineable&&w.tiles[i]!.terrain!=='rock';
 const structures=new Map(w.structures.map(s=>[s.id,s])),cache=new PowerTopologyCache();let topology:PowerTopology|undefined,members=new Map<number,Structure[]>();
 /** powerNetManager.UpdatePowerNetsAndConnections_First. */
 const nets=():PowerTopology=>{
  if(topology)return topology;reconcilePower(w);topology=cache.read(w);members=new Map();
  for(const s of w.structures){if(!s.power)continue;const net=topology.netOf.get(s.id)??(s.power.parentId===null?undefined:topology.netOf.get(s.power.parentId));if(net===undefined)continue;const list=members.get(net);if(list)list.push(s);else members.set(net,[s]);}
  return topology;
 };
 const netOf=(s:Structure):number|undefined=>{const t=nets();return t.netOf.get(s.id)??(s.power?.parentId===null||!s.power?undefined:t.netOf.get(s.power.parentId));};
 const of=(net:number)=>members.get(net)??[];
 const hasGenerator=(net:number)=>of(net).some(generator),hasUser=(net:number)=>of(net).some(s=>user(s,w)),hasSource=(net:number)=>of(net).some(s=>s.kind==='battery'||generator(s));
 const on=new Set<number>();
 const gain=(net:number)=>of(net).reduce((sum,s)=>sum+(generator(s)?isPowerActive(s)?powerPotential(s,w):0:on.has(s.id)?-powerDemand(s,w):0),0);
 const stored=(net:number)=>of(net).some(s=>(s.battery?.stored??0)>0);
 const turnOn=(s:Structure)=>{const net=netOf(s);if(net!==undefined&&gain(net)>0){on.add(s.id);if(s.power)s.power.on=true;}};
 const append=(s:Structure)=>{if(!Number.isSafeInteger(w.nextId+1))throw Error('Settlement power identities exhausted');appendStructureEntries(w,s);structures.set(s.id,s);w.nextId++;occupy(s);topology=undefined;};
 const parents=new Int32Array(n),queue=new Int32Array(n);
 /** FloodFiller over the cells a conduit can cross, cardinal, nearest first. */
 const flood=(root:number,found:(cell:number)=>boolean):number[]|undefined=>{
  if(!carries(root))return undefined;parents.fill(-1);parents[root]=root;queue[0]=root;let head=0,tail=1;
  while(head<tail){
   const c=queue[head++]!;if(found(c)){const path:number[]=[c];for(let at=c;at!==root;)path.push(at=parents[at]!);return path.reverse();}
   const x=c%W,z=(c-x)/W;
   for(const [nx,nz] of [[x,z+1],[x+1,z],[x,z-1],[x-1,z]] as const){if(!inMap(nx,nz))continue;const next=nz*W+nx;if(parents[next]!==-1||!carries(next))continue;parents[next]=c;queue[tail++]=next;}
  }
  return undefined;
 };
 const closestNet=(root:Cell,accept:(net:number)=>boolean):number[]|undefined=>{
  const t=nets(),known=new Map<number,boolean>();
  return flood(index(root),c=>{const id=transmitter[c]!;if(id<0)return false;const net=t.netOf.get(id);if(net===undefined)return false;let ok=known.get(net);if(ok===undefined)known.set(net,ok=accept(net));return ok;});
 };
 const wire=(cells:readonly number[]|undefined)=>{for(const c of cells??[])if(transmitter[c]!<0){append({id:w.nextId,kind:'power-conduit',x:c%W,z:Math.floor(c/W),orientation:0,footprint:'standard',material:'steel',factionId,power:newPowerState('power-conduit')});made.conduits++;}};
 const wireTo=(from:Cell,to:Cell)=>{const end=index(to);wire(flood(index(from),c=>c===end));};
 const near=(origin:Cell,kind:'battery'|'solar-generator'):Structure|undefined=>{
  const build=(x:number,z:number):Structure=>({id:w.nextId,kind,x,z,orientation:0,footprint:'standard',material:'steel',factionId,power:newPowerState(kind)}),need=buildingSupportNeed256({kind,material:'steel'});
  const cell=randomCellNear651(W,H,origin,P.searchRadius,random,(x,z)=>{
   const c=z*W+x;if(!standable(c)||roofed[c]||!carries(c))return false;
   const cells=footprintCells(build(x,z));
   if(!cells.every(p=>{if(!inMap(p.x,p.z))return false;const i=index(p);return !roofed[i]&&!edifice[i]&&!items.has(i)&&transmitter[i]!<0&&!pawns.has(i)&&light(i)&&(!need||terrainSupportsAffordance256(w.tiles[i]!,need,w));}))return false;
   if(kind!=='battery')return true;
   const m=P.solarClearance,xs=cells.map(p=>p.x),zs=cells.map(p=>p.z);
   for(let bz=Math.min(...zs)-m;bz<=Math.max(...zs)+m;bz++)for(let bx=Math.min(...xs)-m;bx<=Math.max(...xs)+m;bx++)if(inMap(bx,bz)&&structures.get(transmitter[bz*W+bx]!)?.kind==='solar-generator')return false;
   return true;
  });
  if(!cell)return undefined;
  const s=build(cell.x,cell.z),cells=new Set(footprintCells(s).map(index));
  if(kind==='battery')s.battery={stored:Math.floor(BATTERY_CAPACITY*random.float(...P.newBatteryStored))};
  if(w.resources.some(r=>cells.has(index(r))))w.resources=w.resources.filter(r=>!cells.has(index(r)));
  append(s);if(kind==='battery'){made.batteries++;roofOver(s);}else made.solars++;
  return s;
 };
 /** SpawnRoofOver: four corner walls when fewer than two roof holders stand
  * within two cells, then a constructed roof over the whole patch. */
 const roofOver=(s:Structure)=>{
  const cells=footprintCells(s),m=P.roofMargin,minX=Math.min(...cells.map(c=>c.x))-m,maxX=Math.max(...cells.map(c=>c.x))+m,minZ=Math.min(...cells.map(c=>c.z))-m,maxZ=Math.max(...cells.map(c=>c.z))+m,patch:number[]=[];
  for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++)if(inMap(x,z))patch.push(z*W+x);
  const holds=(i:number)=>w.tiles[i]!.terrain==='rock'||!!holder[i];
  let holders=patch.filter(holds).length;
  if(holders<P.minimumRoofHolders){
   const material=random.element(['wood','steel'] as const);
   for(const [x,z] of [[minX,minZ],[maxX,minZ],[maxX,maxZ],[minX,maxZ]] as const){
    if(!inMap(x,z))continue;const i=z*W+x,need=buildingSupportNeed256({kind:'wall',material});
    if(!standable(i)||items.has(i)||edifice[i]||transmitter[i]!>=0||pawns.has(i)||need&&!terrainSupportsAffordance256(w.tiles[i]!,need,w)||doorBeside(x,z))continue;
    if(w.resources.some(r=>index(r)===i))w.resources=w.resources.filter(r=>index(r)!==i);
    append({id:w.nextId,kind:'wall',x,z,orientation:0,footprint:'standard',material,factionId});holders++;
   }
  }
  if(!holders)return;
  const roof=w.roofing??={constructed:[],build:[],remove:[],cursor:0},all=new Set(roof.constructed);for(const i of patch)if(!roofed[i]){all.add(i);roofed[i]=1;}roof.constructed=[...all].sort((a,b)=>a-b);
 };
 const doorBeside=(x:number,z:number)=>w.structures.some(b=>b.kind==='door'&&Math.abs(b.x-x)<=1&&Math.abs(b.z-z)<=1);
 const sourceFor=(s:Structure):boolean=>{
  let from:Cell=s;
  if(random.chance(turrets?1:P.plainBatteryChance)){const battery=near(s,'battery');if(battery){wireTo(s,battery);from=battery;}}
  const solar=near(from,'solar-generator');if(!solar)return false;wireTo(from,solar);return true;
 };
 // EnsureBatteriesConnectedAndMakeSense.
 for(const s of w.structures.slice()){
  if(s.kind!=='battery')continue;const net=netOf(s);if(net!==undefined&&hasGenerator(net))continue;
  const path=closestNet(s,hasGenerator);
  if(path){
   let solar:Structure|undefined;const [short,long]=P.batteryCable;
   if(random.chance(Math.max(0,Math.min(1,(path.length-short)/(long-short)))))solar=near(s,'solar-generator');
   if(solar)wireTo(s,solar);else wire(path);
  }else{const solar=near(s,'solar-generator');if(solar)wireTo(s,solar);}
 }
 // EnsurePowerUsersConnected.
 for(const s of w.structures.slice()){
  if(!user(s,w))continue;const net=netOf(s);if(net!==undefined&&hasSource(net)){turnOn(s);continue;}
  const demand=powerDemand(s,w);let path=closestNet(s,id=>gain(id)-demand>0);
  if(path){const own=s.kind==='mini-turret'&&path.length>P.turretCableLimit&&sourceFor(s);if(!own)wire(path);turnOn(s);}
  else if(sourceFor(s))turnOn(s);
  else if((path=closestNet(s,stored)))wire(path);
  else{const battery=near(s,'battery');if(battery){wireTo(s,battery);turnOn(s);}}
 }
 // EnsureGeneratorsConnectedAndMakeSense.
 for(const s of w.structures.slice())if(generator(s)){const net=netOf(s);if(net===undefined||!hasUser(net))wire(closestNet(s,hasUser));}
 nets();return made;
}
