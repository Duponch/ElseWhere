import {isColonist} from './affiliation.ts';
import {burialClaim} from './burial.ts';
import {corpseFresh,corpseStage} from './corpses.ts';
import {addFilth} from './filth.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {addSocialMemory,socialSeed} from './social-state.ts';
import {noteButcheryTale634} from './thoughts-634.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

const indifferent=(p:Pawn)=>p.traits?.some(t=>t==='psychopath'||t==='cannibal'||t==='bloodlust')===true;

export function canButcherCorpse422(w:World,pile:MaterialPile,workerId?:number):boolean {
 const human=pile.humanCorpse;
 return human?w.schemaVersion>=422&&corpseStage(pile,w.tick)==='fresh'&&!burialClaim(w,human.pawnId,workerId):corpseFresh(pile,w.tick);
}

export function noteHumanButchery422(w:World,butcher:Pawn):void {
 addFilth(w,butcher,'blood');
 noteButcheryTale634(w,butcher);
 if(!indifferent(butcher))gainMoodPoolMemory350(butcher,'butchered-human',w.tick);
 for(const p of w.pawns){
  if(p===butcher||!isColonist(p)||p.prisoner||p.visitor||p.state==='dead'||indifferent(p))continue;
  gainMoodPoolMemory350(p,'knows-butchered-human',w.tick);
  addSocialMemory(p.social??={rng:socialSeed(w.seed,p.id),memories:[]},butcher.id,'butchered-human-opinion',w.tick,1,{pawn:p,world:w});
 }
}
