import {indexShipParts276,readShipAssembly276} from './ship-part-reader-276.ts';
import type {Structure,World} from './types.ts';
/** Schema 565: ShipUtility.LaunchFailReasons, in Core's order. Missing parts
 * first, in RequiredParts order (casket, computer core, reactor, engines,
 * beam, sensors), then every attached part still hibernating or not ready,
 * then the absence of an occupied casket. The launch button is disabled with
 * the first one (Building_ShipComputerCore.GetGizmos). */
export const SHIP_LAUNCH_REASONS_SCHEMA_565=565;
const CORE_ORDER=['casket','computer','reactor','engine','beam','sensors'] as const;
export function shipLaunchFailReasons565(w:Pick<World,'structures'|'width'|'height'>,computerId:number):string[] {
 const indexed=indexShipParts276(w.structures,w.width,w.height);if(!indexed.ok)return ['Le réseau physique du vaisseau est invalide.'];
 const report=readShipAssembly276(indexed.index,computerId);if(!report.ok)return ['L’ordinateur n’appartient plus à son réseau.'];
 const reasons:string[]=[];
 for(const id of CORE_ORDER){const row=report.missing.find(r=>r.id===id);if(row)reasons.push(`Pièce manquante : ${row.missing} × ${row.label} (${row.required} requis)`);}
 for(const part of report.parts){
  const source=part.source as Structure;if(source.kind!=='ship-reactor')continue;
  const state=source.shipReactor275?.state;
  if(state!=='running')reasons.push(state==='starting'?'Réacteur stellaire pas encore prêt.':'Réacteur stellaire en hibernation.');
 }
 if(!report.occupiedCaskets)reasons.push('Aucun caisson spatial occupé.');
 return reasons;
}
