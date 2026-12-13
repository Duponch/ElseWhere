import {armorPiece} from './apparel-rules.ts';
import {resolveArmor} from './armor.ts';
import type {ImpactProtection} from './apparel-protection.ts';
import {createMedicalRecord,medicalStatus} from './injury-state.ts';
import {resolveUnarmoredMelee} from './melee-impact.ts';
import {toughDamage361} from './traits.ts';
import type {AncientHeldPile256} from './ancient-casket-state-256.ts';
import type {MaterialPile,Pawn} from './types.ts';
import type {WorldGenerationRandom} from './world-generation-random.ts';

/** Schema 594, ThingSetMaker_MapGen_AncientPodContents.GenerateHalfEatenAncient
 * (Core 1.6): the AncientSoldier takes Rand.Range(6, 10) bites (6 to 9) of
 * Rand.Range(3, 8) points each (3 to 7), DamageDefOf.Bite without armor
 * penetration. DamageWorker_Bite picks a random outside part weighted by its
 * coverage, the worn apparel then mitigates and wears (sharp), Tough halves
 * the damage. Nothing forces the person down: the bites leave it standing,
 * downed or, rarely, dead. The draws come from the person's own stream, so
 * the map's generation stream is unchanged. */
export function halfEatenBites594(p:Pawn,items:AncientHeldPile256[],random:WorldGenerationRandom,tick:number):void {
 p.health??=createMedicalRecord(tick);
 // WorldGenerationRandom.value() may round to 1; the impact draws exclude it.
 const draw=():number=>{const v=random.value();return v<1?v:0.99999994;};
 const bites=random.integer(6,10);
 for(let n=0;n<bites&&!p.health.death;n++){
  const amount=random.integer(3,8);
  const worn=items.filter(i=>i.owner.type==='apparel'&&i.owner.pawnId===p.id&&i.apparel);
  let wear:readonly {id:number;remaining:number}[]=[];
  const pieces=worn.map(i=>armorPiece(i as MaterialPile));
  const protect:ImpactProtection|undefined=pieces.length?(part,value)=>{
   const result=resolveArmor({part,amount:value,category:'sharp',penetration:0},pieces,{sharp:0,blunt:0,heat:0},draw);
   wear=result.wear;return {amount:result.amount,converted:result.category==='blunt'};
  }:undefined;
  const impact=resolveUnarmoredMelee(p.health,{damage:toughDamage361(p,amount),kind:'bite'},draw,protect,true);
  p.health=impact.record;
  for(const entry of wear){
   const index=items.findIndex(i=>i.id===entry.id),pile=items[index];
   if(!pile?.apparel)continue;
   if(entry.remaining)pile.apparel.hitPoints=entry.remaining;else items.splice(index,1);
  }
 }
 const status=medicalStatus(p.health);
 if(status==='dead')p.state='dead';else if(status==='downed')p.state='downed';
}
