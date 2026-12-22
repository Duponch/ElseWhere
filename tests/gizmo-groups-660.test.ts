/** Schema 660: the buttons of several selected things act together (Core
 * GizmoGridDrawer, Command_Toggle), as one command. */
import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {newCoolerState} from '../src/sim/cooler.ts';
import {newHeaterState} from '../src/sim/heater.ts';
import {newMortar404} from '../src/sim/mortar-404.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {newCookingBill} from '../src/sim/cooking-bills.ts';
import type {Command,Structure,StructureKind,World} from '../src/sim/types.ts';
import {groupChoices660,groupGizmos660,prisonBedOwners660} from '../src/ui/group-gizmos-660.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {wornShield396} from '../src/sim/shield-belt-396.ts';
import {maxShieldEnergy396} from '../src/sim/shield-belt-content-396.ts';
import {shieldGauge660} from '../src/ui/shield-gauge-660.ts';
import {layoutNativePage} from '../src/ui3d/native-layout.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';

const select=(...list:Structure[])=>list.map(s=>({kind:'structure' as const,id:s.id}));
const gizmo=(w:World,list:Structure[],id:string)=>groupGizmos660(w,select(...list)).find(g=>g.id===id);
const together=(w:World,commands:readonly Command[])=>applyCommand(w,{type:'gizmo-group-660',commands});
const valid=(w:World)=>expect(validateWorld(w).join(' | ')).toBe('');
const wired=(w:World,kind:StructureKind,x:number,z:number,parentId:number|null=null):Structure=>{
 const s:Structure={id:w.nextId++,kind,x,z,orientation:0,footprint:'standard',material:'steel',power:{...newPowerState(kind),parentId}};
 if(kind==='heater')s.heater=newHeaterState();if(kind==='cooler')s.cooler=newCoolerState();
 w.structures.push(s);return s;
};

test('a mixed selection shares only the buttons of the same name, and one click is one command',()=>{
 const w=deconstructionCamp(),a=wired(w,'heater',4,4),b=wired(w,'heater',8,4),c=wired(w,'cooler',12,4),fire=fixtureBuilding(w,'campfire',16,4) as Structure;
 const raise=gizmo(w,[a,b,c,fire],'climate-10')!;
 expect(raise.commands).toEqual([{type:'heater-adjust',structureId:a.id,offset:10},{type:'heater-adjust',structureId:b.id,offset:10},{type:'cooler-adjust',structureId:c.id,offset:10}]);
 // An already gone building refuses its own part only.
 expect(together(w,[...raise.commands,{type:'heater-adjust',structureId:9999,offset:10}])).toEqual({ok:true,affected:3,skipped:1});
 expect([a.heater!.target,b.heater!.target,c.cooler!.target]).toEqual([31,31,31]);
 expect(together(w,gizmo(w,[a,b,c],'climate-null')!.commands)).toMatchObject({ok:true,affected:3});
 expect([a.heater!.target,b.heater!.target,c.cooler!.target]).toEqual([21,21,21]);
 expect(gizmo(w,[a,b,c,fire],'refuel')!.commands).toHaveLength(1);
});

test('a grouped switch follows Command_Toggle: mixed states turn the inactive ones on, then all go off together',()=>{
 const w=deconstructionCamp(),beds=[4,8,12].map(x=>Object.assign(fixtureBuilding(w,'bed',x,4) as Structure,{material:'wood',quality:'normal'}));beds[0]!.medical=true;
 const first=gizmo(w,beds,'special-medical-bed')!;
 expect(first.active).toBe(false);expect(first.commands.map(c=>c.type==='medical-bed'&&[c.bedId,c.enabled])).toEqual([[beds[1]!.id,true],[beds[2]!.id,true]]);
 expect(together(w,first.commands)).toEqual({ok:true,affected:2});expect(beds.every(b=>b.medical)).toBe(true);
 const second=gizmo(w,beds,'special-medical-bed')!;expect(second.active).toBe(true);expect(second.commands).toHaveLength(3);
 together(w,second.commands);expect(beds.some(b=>b.medical)).toBe(false);valid(w);
 const table=fixtureBuilding(w,'table',4,10) as Structure,fire=fixtureBuilding(w,'campfire',10,10) as Structure;
 const spots=gizmo(w,[table,fire],'gather-spot')!;expect(spots.active).toBe(true);together(w,spots.commands);
 expect(gizmo(w,[table,fire],'gather-spot')!.active).toBe(false);
});

test('a group is refused when it is empty, nested or holds an order to a person',()=>{
 const w=deconstructionCamp(),a=wired(w,'heater',4,4),before=serializeWorld(w),one:Command={type:'heater-adjust',structureId:a.id,offset:1};
 const refused:Command[][]=[[],[one,{type:'gizmo-group-660',commands:[one]}],[one,{type:'draft',pawnIds:[w.pawns[0]!.id],enabled:true} as unknown as Command],[null as unknown as Command]];
 for(const commands of refused)
  expect(together(w,commands)).toMatchObject({ok:false});
 expect(applyCommand(w,{type:'gizmo-group-660',commands:[one],more:1} as unknown as Command)).toMatchObject({ok:false});
 expect(together(w,[{type:'heater-adjust',structureId:9999,offset:1}])).toMatchObject({ok:false});
 expect(serializeWorld(w)).toBe(before);
});

test('the same plant is offered to basins and zones only when it suits them all',()=>{
 const w=deconstructionCamp(),zone=(x:number,plant:'rice'|'potato')=>{const id=w.nextId++;w.growingZones.push({id,cells:[4*w.width+x],plant,allowSow:true,allowCut:true});return id;};
 const ids=[zone(4,'rice'),zone(8,'potato')],selected=ids.map(id=>({kind:'growing' as const,id}));
 const choice=groupChoices660(w,selected,p=>p).find(c=>c.id==='special-crop-select')!;
 expect(choice.value).toBe('');expect(choice.options!.some(o=>o.value==='corn')).toBe(true);expect(choice.commands('unknown')).toEqual([]);
 expect(together(w,choice.commands('corn'))).toMatchObject({ok:true,affected:2});expect(w.growingZones.map(z=>z.plant)).toEqual(['corn','corn']);
 const sow=groupGizmos660(w,selected).find(g=>g.id==='allow-sow')!;together(w,sow.commands);expect(w.growingZones.some(z=>z.allowSow)).toBe(false);
});

test('a copied bill is pasted whole on several benches',()=>{
 const w=deconstructionCamp(),benches=[4,10].map(x=>{const s=fixtureBuilding(w,'campfire',x,6) as Structure;s.bills=[];return s;});
 const {id:_id,recipe:_recipe,worker:_worker,reservePause:_pause,...rest}=newCookingBill(1,'simple-meal',w.schemaVersion),settings={...rest,mode:'times' as const,target:7};
 const paste=(s:Structure):Command=>({type:'bill-paste-660',structureId:s.id,recipe:'simple-meal',settings,worker:{pawnId:99999,skillMin:3,skillMax:15}});
 expect(together(w,benches.map(paste))).toEqual({ok:true,affected:2});
 for(const s of benches){expect(s.bills).toHaveLength(1);expect(s.bills![0]).toMatchObject({recipe:'simple-meal',target:7,worker:{pawnId:null,skillMin:3,skillMax:15}});}
 // Unusable settings take the added bill away again.
 const before=serializeWorld(w);expect(applyCommand(w,{...paste(benches[0]!),settings:{...settings,target:-1}} as Command)).toMatchObject({ok:false});
 expect(JSON.parse(serializeWorld(w)).structures).toEqual(JSON.parse(before).structures);
});

test('« Reconnecter » joins the nearest other network, then the next, then starts again',()=>{
 const w=deconstructionCamp(),near=wired(w,'power-conduit',12,10),middle=wired(w,'power-conduit',7,10),far=wired(w,'power-conduit',10,15),lamp=wired(w,'standing-lamp',10,10);
 stepWorld(w,1);expect(lamp.power!.parentId).toBe(near.id);
 const tried:number[]=[];const again=()=>{tried.push(lamp.power!.parentId!);expect(applyCommand(w,{type:'power-reconnect-660',structureId:lamp.id,recent:tried})).toEqual({ok:true});return lamp.power!.parentId;};
 expect(again()).toBe(middle.id);expect(again()).toBe(far.id);expect(again()).toBe(near.id);
 // The chosen connection stays through play and a save.
 applyCommand(w,{type:'power-reconnect-660',structureId:lamp.id});expect(lamp.power!.parentId).toBe(middle.id);
 stepWorld(w,5);expect(lamp.power!.parentId).toBe(middle.id);expect(deserializeWorld(serializeWorld(w)).structures.find(s=>s.id===lamp.id)!.power!.parentId).toBe(middle.id);
 expect(applyCommand(w,{type:'power-reconnect-660',structureId:near.id})).toMatchObject({ok:false});
 expect(applyCommand(w,{type:'power-reconnect-660',structureId:lamp.id,recent:[.5]})).toMatchObject({ok:false});
});

test('mortars: the shell comes out beside them, and holding fire forgets the forced target',()=>{
 const w=deconstructionCamp(1,48),mortars=[8,16].map(x=>{const s:Structure={id:w.nextId++,kind:'mortar',x,z:8,orientation:0,material:'steel',footprint:'standard',mortar404:newMortar404()};w.structures.push(s);return s;});
 for(const s of mortars)s.mortar404!.shell='shell-high-explosive';
 together(w,mortars.map(s=>({type:'mortar-fire',structureId:s.id,target:{x:12,z:44}})));expect(mortars.every(s=>s.mortar404!.forced649?.z===44)).toBe(true);
 together(w,gizmo(w,mortars,'turret-hold-fire')!.commands);expect(mortars.every(s=>s.mortar404!.holdFire649&&!s.mortar404!.forced649)).toBe(true);
 const extract=gizmo(w,mortars,'mortar-extract')!;expect(extract.commands).toHaveLength(2);
 expect(together(w,extract.commands)).toEqual({ok:true,affected:2});expect(mortars.every(s=>s.mortar404!.shell===null)).toBe(true);
 expect(w.piles.filter(p=>p.item==='shell-high-explosive').reduce((n,p)=>n+p.quantity,0)).toBe(2);valid(w);
 expect(gizmo(w,mortars,'mortar-extract')).toBeUndefined();expect(applyCommand(w,extract.commands[0]!)).toMatchObject({ok:false});
 // Nobody mans it: a shell the filter refuses stays loaded (Tick asks MannedByColonist).
 mortars[0]!.mortar404!.shell='shell-incendiary';applyCommand(w,{type:'mortar-shells',structureId:mortars[0]!.id,shells:['shell-high-explosive']});stepWorld(w,5);expect(mortars[0]!.mortar404!.shell).toBe('shell-incendiary');
});

test('the prison bed question names the owners who lose a bed of the room, never for the chosen bed alone',()=>{
 const w=deconstructionCamp(2),[a,b]=[4,8].map(x=>fixtureBuilding(w,'bed',x,4) as Structure) as [Structure,Structure];w.pawns[0]!.bedId=a.id;
 expect(prisonBedOwners660(w,[a.id],true,()=>7)).toEqual([]);
 w.pawns[1]!.bedId=b.id;expect(prisonBedOwners660(w,[a.id],true,()=>7)).toEqual(w.pawns.map(p=>p.name));
 expect(prisonBedOwners660(w,[a.id],true,bed=>bed.id)).toEqual([]);
});

test('the charge of a worn shield belt is shown to the selected colonist, on a line of its own',()=>{
 // Gizmo_EnergyShieldStatus: energy and maximum, both times one hundred.
 const w=deconstructionCamp(),p=w.pawns[0]!;expect(shieldGauge660(w,p)).toBeUndefined();
 addMaterial(w,'apparel',1,{type:'apparel',pawnId:p.id},'shield-belt');
 const belt=wornShield396(w,p)!,max=Math.round(maxShieldEnergy396(belt.apparel!.quality)*100);
 expect(shieldGauge660(w,p)).toMatchObject({id:'shield',label:`Bouclier 0 / ${max}`,fill:0});
 belt.apparel!.shield396={energy:.55,resetTicks:0,atCore:w.tick*10};
 expect(shieldGauge660(w,p)).toMatchObject({label:`Bouclier 55 / ${max}`,fill:.55/Math.max(1,maxShieldEnergy396(belt.apparel!.quality))});
 belt.apparel!.shield396={energy:0,resetTicks:3200,atCore:w.tick*10};expect(shieldGauge660(w,p)!.hint).toContain('dans 54 s');
 const gauges=[0,1,2,3,4].map(n=>({id:String(n),label:String(n),fill:1,color:'#fff',hint:''}));
 const box=layoutNativePage({id:'inspector',title:'Témoin',layout:'inspector',rows:[{id:'pawn-tabs',label:'',region:'navigation',compact:true,controls:[]},{id:'pawn-gauges',label:'',inspectPane:true,gauges}]},{width:1600,height:900},false,(text,size)=>text.length*size*.5);
 const rects=box.inspectorParts!.gauges!.map(g=>g.rect);
 expect(rects.slice(0,4).every(r=>r.y===rects[0]!.y)).toBe(true);expect(rects[4]).toMatchObject({x:rects[0]!.x,y:rects[0]!.y+18});
});
