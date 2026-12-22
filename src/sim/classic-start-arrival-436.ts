import {startPlan655} from './scenario-start-655.ts';
import {bornExtras655} from './scenario-things-655.ts';
import {isApparelItem,newApparelState} from './apparel-rules.ts';
import {drawStartingApparelColor256} from './starting-apparel-color-256.ts';
import {consumeOriginalStartingRoster256,startingBookOwnerChanges522,type StartingOriginalRoster256} from './starting-original-roster-256.ts';
import {captureStartingGeneratedPlacement256} from './starting-generated-placement-256.ts';
import {captureStartingDropPhysics256} from './starting-drop-physics-256.ts';
import {captureStartingPlacePhysics256} from './starting-place-physics-256.ts';
import {findStartingPodDropSpot256} from './starting-cell-finder-256.ts';
import {findStartingPlaceNear256} from './starting-place-near-256.ts';
import {prepareStartingPetBirth256} from './starting-pet-birth-256.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {isWeaponItem,newWeaponState} from './equipment-rules.ts';
import {GEOGRAPHIC_FAUNA_PROFILE_256} from './initial-animals-256.ts';
import {refreshStock} from './materials.ts';
import {appendPileEntries} from './pile-identity-directory.ts';
import {materializeStartingLooseItems501} from './starting-loose-items-501.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';
import type {MaterialPile,World} from './types.ts';
import type {ActualStartingPet256} from './starting-pet-state-256.ts';
import {shelfAt} from './shelf-storage.ts';
import type {StartingPackedFurniture514} from './starting-packed-content-514.ts';
import type {PackedFurniture} from './furniture-rules.ts';

/** Pawn arrival with no transporter. Each original is placed on the actual map. */
export function arriveStanding436(world:World,roster:StartingOriginalRoster256,start:number,random:WorldGenerationRandom):void {
 const plan=startPlan655(roster.classic??'crashlanded'),center={x:start%world.width,z:Math.floor(start/world.width)};
 if(!plan.standing||world.startingArrival)throw Error('Missing standing arrival');
 const names=new Set(roster.all.map(e=>e.pawn.name));
 // PlayerStartingThings of every part, in the order of the scenario.
 const made=plan.things.map((thing):MaterialPile|ActualStartingPet256=>{
  if('animal'in thing){
   const birth=prepareStartingPetBirth256(world,roster,center,random,names,thing);
   if('blocked'in birth)throw Error('Starting animal birth refused: '+birth.blocked);
   world.nextId=birth.nextId;
   const animal=birth.commit();names.add(animal.startingPet.name);return animal;
  }
  const {item,quantity}=thing,id=world.nextId++;
  const apparel=isApparelItem(item)?newApparelState(item,undefined,world.schemaVersion):undefined,color=drawStartingApparelColor256(item,random);
  if(apparel&&color)apparel.birthColor=color;
  return {id,item,kind:ITEM_DEFINITIONS[item].kind,quantity,owner:{type:'ground',...center},...bornExtras655(item),
   ...apparel?{apparel}:isWeaponItem(item)?{weapon:newWeaponState(item)}:{}};
 });
 world.wildlife??={profile:GEOGRAPHIC_FAUNA_PROFILE_256,rng:world.seed,animals:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};
 const capture=captureStartingDropPhysics256(world,center),groups=roster.selected.map(({pawn})=>[pawn] as (typeof pawn|typeof made[number]|StartingPackedFurniture514)[]);
 const possessions=materializeStartingLooseItems501(world,roster,random,{type:'ground',...center},startingBookOwnerChanges522(world,roster));
 [...made,...possessions.map(entry=>entry&&('pile'in entry?entry.pile:entry.packed))].forEach((thing,index)=>{if(thing)groups[index%groups.length]!.push(thing);});
 for(const group of groups){
  let destination=findStartingPodDropSpot256(world.width,world.height,center,capture.readers,random);
  if(!destination)for(let attempt=0;attempt<1000;attempt++){
   const candidate={x:random.integer(0,world.width),z:random.integer(0,world.height)};
   if(capture.fallbackAllowed(candidate)){destination=candidate;break;}
  }
  if(!destination)throw Error('Standing arrival exhausted the drop search');
  for(const thing of group){
   if('building'in thing){
    const read=captureStartingPlacePhysics256(world,undefined,destination,new Map(world.piles.filter(p=>p.owner.type==='ground').map(p=>{const o=p.owner as {x:number;z:number};return [o.z*world.width+o.x,[p]];})),[]);
    const loc=findStartingPlaceNear256(destination,{id:thing.minifiedId514,category:'item',quantity:1,stackLimit:1,downed:false,saveCompressible:false},(c,t)=>{const facts=read(c,t);return {...facts,canSpawn:facts.canSpawn&&!shelfAt(world,c),maxItems:1};});
    if(!loc)throw Error('Le mobilier du départ n’a pas de case libre.');
    Object.assign(thing,{owner:{type:'ground',...loc}});world.packed.push(thing as unknown as PackedFurniture);
   }else if('owner'in thing){
    setMaterialForbidden256(thing,true);captureStartingGeneratedPlacement256(world,undefined,destination)(thing);
   }else{
    const loc=findStartingPlaceNear256(destination,{id:thing.id,category:'pawn',quantity:1,stackLimit:1,downed:false,saveCompressible:false},captureStartingPlacePhysics256(world,undefined,destination,new Map(),[]));
    if(!loc)throw Error('Standing arrival could not place the original pawn');
    Object.assign(thing,loc);
    if('startingPet'in thing)world.wildlife.animals.push(thing);else world.pawns.push(thing);
   }
  }
 }
 for(const entry of roster.selected)appendPileEntries(world.piles,...entry.items);
 consumeOriginalStartingRoster256(world,roster);refreshStock(world);
}
