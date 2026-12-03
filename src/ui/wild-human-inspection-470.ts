import {isWildHuman470} from '../sim/wild-man-state-470.ts';
import type {World,Pawn} from '../sim/types.ts';
export function wildHumanInspection470(world:World,pawn:Pawn){
 if(world.schemaVersion<470||!isWildHuman470(pawn)||pawn.prisoner||pawn.state==='dead')return;
 const designated=pawn.wildMan470.designated===true;
 return {label:designated?'Annuler l’apprivoisement':'Apprivoiser',selected:designated,
  disabled:pawn.state==='downed'||pawn.state==='sleeping'||!!pawn.mental?.crisis,
  command:{type:'tame-wild-human' as const,pawnId:pawn.id,enabled:!designated},
  hint:'Animaux 7 requis. Deux rations, trois échanges et une tentative au maximum par demi-journée. Risque de rage à l’échec : 10 %.'};
}
