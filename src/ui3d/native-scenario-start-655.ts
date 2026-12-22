import {tutorialMode347} from '../sim/game-profile';
import {CLASSIC_SCENARIOS_655} from '../sim/scenario-classics-655';
import {partOf655} from '../sim/scenario-model-655';
import {worldScenario655} from '../sim/scenario-selection-655';
import type {World} from '../sim/types';
import {NATIVE_MESSAGE} from './native-dialog-metrics';
import type {NativeControl,NativePage} from './native-contract';

type StartWorld=Pick<World,'tick'|'scenario'|'gameProfile'|'schemaVersion'>;
export const SCENARIO_START_PAGE_655='scenario-start',SCENARIO_IMPACT_PAGE_655='scenario-impact';
const message=(id:string,title:string,text:string,action:NativeControl):NativePage=>({id,title,modal:true,forcePause:true,closable:false,closeOnCancel:false,layout:'message',width:NATIVE_MESSAGE.width,height:NATIVE_MESSAGE.height,
 rows:[{id:`${id}-text`,label:text}],actions:[action],onAccept:()=>action.onActivate()});

/** ScenPart_GameStartDialog.PostGameStart: the text of the scenario, once, on
 * a new colony. The tutorial opens with its own lessons instead. */
export function scenarioStartDialog655(world:StartWorld,close:()=>void|Promise<unknown>):NativePage|undefined {
 if(tutorialMode347(world))return undefined;
 const chosen=worldScenario655(world),scenario=typeof chosen==='string'?CLASSIC_SCENARIOS_655[chosen]:chosen;
 const text=scenario&&partOf655(scenario,'GameStartDialog')?.text;
 return text?message(SCENARIO_START_PAGE_655,scenario.name,text,{id:'scenario-start-close',label:'Commencer',onActivate:close}):undefined;
}
/** GameCondition_Planetkiller.Impact: the end of the game, without going on. */
export const scenarioImpactDialog655=(leave:()=>void|Promise<unknown>):NativePage=>message(SCENARIO_IMPACT_PAGE_655,'La planète est détruite',
 'Le tueur de planète a frappé. En quelques instants, la croûte se fend, l’atmosphère brûle et plus rien ne vit à la surface. L’histoire de votre colonie s’arrête ici.',{id:'scenario-impact-leave',label:'Menu principal',onActivate:leave});
