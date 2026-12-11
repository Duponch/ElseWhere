import {expect,test} from 'vitest';
import {BLOOD_UNIT} from '../src/sim/injury-rules.ts';
import {reconcileMedicalDeath} from '../src/sim/injury-state.ts';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256.ts';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health.ts';
import {advanceCorpses} from '../src/sim/corpses.ts';
import {injurePawn} from '../src/sim/health.ts';
import {advanceHumanCorpses} from '../src/sim/human-corpses.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {materialAllowedForPlayer256,setMaterialForbidden256} from '../src/sim/material-permission-256.ts';
import {burialReason} from '../src/sim/burial.ts';
import {animalPileFood} from '../src/sim/wildlife-food.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {MaterialPile,World} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {medicalCamp} from './scenarios/health.ts';

/** Core Pawn.Kill: the corpse is placed on the death cell, then
 * SetForbiddenIfOutsideHomeArea, unless the body was killed by its hunter,
 * designated for hunting or for slaughter. The colony's haulers (burial) and
 * its own animals then leave a forbidden thing alone (CaresAboutForbidden). */
const exact=(w:World)=>{expect(validateWorld(w).join(' | ')).toBe('');const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);};
const kill=(w:World,a:WildAnimal)=>{
 a.health=createAnimalMedicalRecord256(w,a);a.health.bloodLoss=BLOOD_UNIT;reconcileMedicalDeath(a.health);reconcileAnimalHealth(w,a);advanceCorpses(w);
 return w.piles.find(p=>p.id===a.id&&p.kind==='corpse')!;
};

test('a human corpse placed outside the home area is forbidden, inside it stays allowed',()=>{
 for(const inside of [false,true]){
  const w=medicalCamp(2),pawn=w.pawns[0]!,cell={x:pawn.x,z:pawn.z};
  if(inside)w.home=[cell.z*w.width+cell.x];else delete w.home;
  w.pawns[1]!.priorities.haul=1;
  injurePawn(w,pawn,'heart','bruise',15000);expect(pawn.state).toBe('dead');advanceHumanCorpses(w);
  const corpse=w.piles.find(p=>p.humanCorpse?.pawnId===pawn.id)!;
  expect(corpse.owner).toEqual({type:'ground',...cell});
  expect(materialAllowedForPlayer256(corpse),String(inside)).toBe(inside);
  // Burial leaves a forbidden corpse alone, as any haul of a forbidden thing.
  expect(burialReason(w,w.pawns[1]!,pawn)==='Cette dépouille est interdite.',String(burialReason(w,w.pawns[1]!,pawn))).toBe(!inside);
  exact(w);
  if(!inside){setMaterialForbidden256(corpse,false);expect(burialReason(w,w.pawns[1]!,pawn)).not.toBe('Cette dépouille est interdite.');}
 }
});

test('an animal corpse is forbidden outside the home area, unless hunted or to slaughter',()=>{
 const cases=[['plain',false],['home',true],['slaughter',true],['hunt',true]] as const;
 for(const [kind,allowed] of cases){
  const f=animalHaulingCamp459(),w=f.world,a=f.animal;delete w.home;
  if(kind==='home')w.home=[a.z*w.width+a.x];
  if(kind==='slaughter')a.domestic!.slaughter=true;
  if(kind==='hunt'){delete a.domestic;w.hunting={targets:[a.id],completed:0};}
  const corpse=kill(w,a);expect(corpse,kind).toBeDefined();
  expect(materialAllowedForPlayer256(corpse),kind).toBe(allowed);
  exact(w);
 }
});

test('the colony\'s animals leave forbidden food alone; wild animals do not care',()=>{
 const f=animalHaulingCamp459(),w=f.world,a=f.animal,first=w.nextId;
 addMaterial(w,'food',10,{type:'ground',x:a.x+1,z:a.z},'kibble');
 const kibble=w.piles.find(p=>p.id>=first&&p.item==='kibble') as MaterialPile;
 expect(animalPileFood(w,a,kibble)).toBe(true);
 setMaterialForbidden256(kibble,true);expect(animalPileFood(w,a,kibble)).toBe(false);
 const wild=structuredClone(a);delete wild.domestic;expect(animalPileFood(w,wild,kibble)).toBe(true);
 // A schema 578 colony keeps its earlier rule.
 (w as {schemaVersion:number}).schemaVersion=578;expect(animalPileFood(w,a,kibble)).toBe(true);
});
