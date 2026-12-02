import { televisionWatchCells,tvActive,televisionCapacity,televisionGain } from '../sim/television-recreation';
import type { Structure,World } from '../sim/types';

/** Read confirmed tasks and the shared simulation rules only at inspection. */
export function televisionInspection(world:World,tv:Structure):string {
  if(tv.kind!=='tube-television'&&tv.kind!=='flatscreen-television'&&tv.kind!=='megascreen-television')return '';
  const viewers=world.pawns.filter(p=>p.recreation.task?.activity==='watch-television'&&p.recreation.task.buildingId===tv.id);
  const active=viewers.filter(p=>p.recreation.task!.phase==='active').length;
  const geometry=televisionWatchCells(tv).length;
  const maximum=tv.kind==='megascreen-television'?7:tv.kind==='flatscreen-television'?6:4,seat=tv.kind==='tube-television'?'siège réel libre':'place libre';
  return ` · Télévision · ${active} spectateur(s) sur place, ${viewers.length}/${televisionCapacity(tv.kind)} places réservées · ${tvActive(tv)?'Écran allumé':'Écran éteint : aucun plaisir'} · ${geometry} cases géométriques à 2–${maximum} cases devant l’écran ; ${seat} dans la même pièce et vue dégagée requises · plaisir ×${televisionGain(tv.kind)} · aucun plaisir pendant le trajet`;
}
