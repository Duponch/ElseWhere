import {num,text} from './xml.ts';
import type {RwsSave} from './rws-save.ts';
import {validCoreQuestCycle446,type CoreQuestCycle446} from '../../sim/natural-quests-446.ts';

/** Read actual source identity only. Absence, malformed input, a different
 * narrator or any expansion/mod cannot become a guessed Core-only seed. */
export function readCoreQuestCycle446(save:Pick<RwsSave,'world'|'game'|'meta'|'storyteller'>,core:number):CoreQuestCycle446|undefined {
 if(save.storyteller!=='Cassandra'&&save.storyteller!=='Phoebe'&&save.storyteller!=='Randy'||save.meta.modIds.some(id=>id.toLowerCase()!=='ludeon.rimworld'))return;
 const worldRandom=num(save.world?.node,'info/persistentRandomValue'),rawSettled=text(save.game,'tickManager/lastSettleTicks');
 const settledAtCore=rawSettled===undefined?0:num(save.game,'tickManager/lastSettleTicks');
 const source={worldRandom,settledAtCore};
 return validCoreQuestCycle446(source,core)?source:undefined;
}
