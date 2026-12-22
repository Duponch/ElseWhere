import {startScenarioDeathExplosion655} from './bomb-system.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {scenarioRules655} from './scenario-rules-655.ts';
import type {Cell,World} from './types.ts';

/** ScenPart_OnPawnDeathExplode.Notify_PawnDied: every body that lies on the map
 * explodes, person, animal or mechanoid. Called once at the start of a local
 * step with the tick that has just ended, whatever Core phase the death fell
 * in: each death is seen exactly once and nothing is kept. */
export function advanceScenarioDeaths655(world:World,tick:number):void {
 const blast=scenarioRules655(world)?.explode;if(!blast)return;
 const fallen=new Map<number,Cell>();
 for(const p of world.pawns)if(p.state==='dead'&&p.health?.death?.tick===tick&&!p.body?.lostAt)fallen.set(p.id,{x:p.x,z:p.z});
 for(const a of world.wildlife?.animals??[])if(a.state==='dead'&&a.health?.death?.tick===tick)fallen.set(a.id,{x:a.x,z:a.z});
 for(const m of world.mechanoids??[])if(m.state==='dead'&&m.health?.death?.tick===tick)fallen.set(m.id,{x:m.x,z:m.z});
 for(const pile of world.piles)if(pile.owner.type==='ground'&&(pile.corpse?.health.death?.tick??pile.mechCorpse?.health.death?.tick)===tick)fallen.set(pile.id,{x:pile.owner.x,z:pile.owner.z});
 if(!fallen.size)return;
 const core=effectiveCore297(world);
 for(const [id,cell] of [...fallen].sort((a,b)=>a[0]-b[0]))startScenarioDeathExplosion655(world,id,cell,{damage:blast.damage==='Flame'?'flame':'bomb',radius:blast.radius},core);
}
