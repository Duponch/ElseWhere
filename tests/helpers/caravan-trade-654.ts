import {setMigrationStepValidation} from '../../src/sim/serialization.ts';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {applyCommand,stepWorld} from '../../src/sim/engine.ts';
import {addMaterial} from '../../src/sim/materials.ts';
import {constructFreshInitialWildAnimal256} from '../../src/sim/initial-animal-constructor-256.ts';
import {INITIAL_ANIMAL_FACTS_256} from '../../src/sim/initial-animal-data-256.ts';
import {WorldGenerationRandom} from '../../src/sim/world-generation-random.ts';
import {TAMENESS_DECAY} from '../../src/sim/animal-handling.ts';
import {GroupCampaignRuntime256} from '../../src/sim/group-campaign-runtime-256.ts';
import {createGroupCampaignGeometry256} from '../../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../../src/sim/group-caravan-physical-256.ts';
import {preparePlanetNavigation256} from '../../src/sim/planet-route-256.ts';
import {groupDestinationValid} from '../../src/sim/group-capture.ts';
import {arriveGeographicGroupPost256} from '../../src/sim/group-geographic-post-256.ts';
import {withGroupExchange} from '../../src/sim/group-reorganization-balance.ts';
import {registeredMap,registeredMapId,flushRegisteredMap,withWorldGroup} from '../../src/sim/world-map-context.ts';
import {isColonist} from '../../src/sim/affiliation.ts';
import {startingPawn} from '../../src/sim/starting-pawns.ts';
import {createPrisonerState} from '../../src/sim/prisoner-state.ts';
import {bindBornHumanFaction259,commitCapturedGuest259} from '../../src/sim/world-affiliation-259.ts';
import {WORLD_FACTION_DEFINITIONS_256} from '../../src/sim/world-faction-catalog.ts';
import {SCHEMA_VERSION} from '../../src/sim/types.ts';
import {serializeCampaign,deserializeCampaign,deserializeWorld} from '../../src/sim/serialization.ts';
import type {CivilianPost} from '../../src/sim/commercial-state.ts';
import type {MaterialPile,Pawn,World} from '../../src/sim/types.ts';
import type {AwayGroup} from '../../src/sim/group-capture.ts';

/** Public geographic colony Les Éclaircies (V419), as in caravan-banish-616:
 * three colonists, a tame Labrador and a captured prisoner (declared
 * preparation) form a caravan and leave by the real engine. */
export const away=(w:World):AwayGroup=>w.worldGroups!.groups.map(r=>r.state).find((g):g is AwayGroup=>'members'in g)!;
const runtime=(w:World)=>{if(w.planet?.revision===3)preparePlanetNavigation256(w.planet);const rt=new GroupCampaignRuntime256(createGroupCampaignGeometry256(w),new GroupCaravanPhysical256());rt.bootstrap(w);return rt;};

interface Departed {text:string;a:number;b:number;c:number;dog:number;prisoner:number}
let departed:Departed|undefined;
// The real departure takes minutes: one cached result per schema, never a source.
const CACHE=`tmp/host-cache/caravane-654-schema${SCHEMA_VERSION}.json`;
export function prepareCaravan654():Departed {
 if(departed)return departed;
 if(existsSync(CACHE))return departed=JSON.parse(readFileSync(CACHE,'utf8')) as Departed;
 departed=depart();mkdirSync('tmp/host-cache',{recursive:true});writeFileSync(CACHE,JSON.stringify(departed));return departed;
}
/** A fresh copy of the departed caravan, its people by name of role. */
export function departedCaravan654() {
 const d=prepareCaravan654(),w=deserializeCampaign(d.text) as World,rt=runtime(w),g=away(w),person=(id:number)=>g.members.find(p=>p.id===id)!;
 return {w,rt,a:person(d.a),b:person(d.b),c:person(d.c),prisoner:person(d.prisoner),dog:g.animalOwners!.members.find(x=>x.id===d.dog)!};
}
function depart():Departed {
 // Only a source here: the migration steps of this save are checked by their own tests.
 setMigrationStepValidation(false);let w:World;
 try{w=deserializeWorld(readFileSync('public/test-saves/v419/les-eclaircies.json','utf8'));}finally{setMigrationStepValidation(true);}
 const rt=runtime(w);
 const map=registeredMap(w,w.worldMaps!.selectedMapId!)!;
 const [a,b,c]=map.pawns.filter(p=>isColonist(p)&&!p.prisoner&&p.state!=='downed'&&p.state!=='dead'&&!p.mental?.crisis) as [Pawn,Pawn,Pawn];
 const made=constructFreshInitialWildAnimal256({fact:INITIAL_ANIMAL_FACTS_256.LabradorRetriever,id:map.nextId,cell:{x:a.x,z:a.z},tick:map.tick,random:new WorldGenerationRandom(map.seed+5)});
 if(made.status!=='ready')throw Error('Declared animal construction blocked: '+made.reason);
 const dog=made.animal;map.nextId++;delete dog.health;dog.domestic={since:map.tick,care:'herbal',tameness:5,nextDecay:map.tick+TAMENESS_DECAY};
 dog.startingPet={revision:1,name:'Rex',bondedPawnId:a.id};map.wildlife!.animals.push(dog);
 addMaterial(map,'food',2,{type:'inventory',pawnId:c.id},'survival-meal');
 const factions=map.worldFactions!,foreign=factions.factions.find(x=>x.id!==factions.playerFactionId&&!x.hidden&&WORLD_FACTION_DEFINITIONS_256[x.def].humanlike&&!x.lifecycle259?.defeated)!;
 const relation=factions.relations.find(r=>r.aId===Math.min(foreign.id,factions.playerFactionId)&&r.bId===Math.max(foreign.id,factions.playerFactionId));
 const prisoner=startingPawn(map.nextId++,'Prisonnier déclaré',b.x,b.z,3,80,map.seed,map.tick,SCHEMA_VERSION);
 prisoner.faction=relation?.kind==='hostile'?'outlaws':'outlanders';
 if(!bindBornHumanFaction259(map,prisoner,foreign.id))throw Error('Declared prisoner faction binding refused');
 map.pawns.push(prisoner);prisoner.prisoner=createPrisonerState(map,prisoner);commitCapturedGuest259(map,prisoner);
 flushRegisteredMap(map);
 const home=w.planet!.homeTile;let destination=home+1;while(!groupDestinationValid(w.planet!,destination))destination++;
 const started=applyCommand(w,{type:'group-start',originMapId:registeredMapId(map)!,memberIds:[a.id,b.id,c.id,prisoner.id],animalIds:[dog.id],sources:[],destination},rt);
 if(!started.ok)throw Error(started.reason);
 for(let i=0;i<8000&&!away(w);i++)stepWorld(w,1,undefined,rt);
 stepWorld(w,1,undefined,rt);
 return {text:serializeCampaign(w),a:a.id,b:b.id,c:c.id,dog:dog.id,prisoner:prisoner.id};
}
/** Declared: the caravan stands at a settlement of `def`, neutral, with silver
 * in one member's pocket; the real arrival event makes the finite stock. */
export function caravanAtPost654(def:string,silver:number,f=departedCaravan654()) {
 const {w}=f,g=away(w),registry=w.worldFactions!,faction=registry.factions.find(x=>x.def===def)!;
 const settlement=registry.settlements.find(s=>s.factionId===faction.id);if(!settlement)throw Error('No settlement of '+def);
 const relation=registry.relations.find(r=>r.aId===Math.min(faction.id,registry.playerFactionId)&&r.bId===Math.max(faction.id,registry.playerFactionId))!;
 relation.goodwill=0;relation.kind='neutral';
 Object.assign(g,{phase:'at-site',tile:settlement.tile,destination:settlement.tile,route:[settlement.tile],segment:null,stop:{kind:'at-site'},paused:true});
 const piles:MaterialPile[]=[];
 for(let left=silver;left>0;left-=500)piles.push({id:w.nextId++,item:'silver',kind:'silver',quantity:Math.min(500,left),owner:{type:'inventory',pawnId:f.b.id}});
 g.items.push(...piles);g.reorganization=withGroupExchange(g.reorganization!,'received',piles);
 if(!withWorldGroup(w,g.id,view=>arriveGeographicGroupPost256(view,view.group as AwayGroup)))throw Error('Actual post arrival refused');
 const postId=w.worldFactions!.settlements.find(s=>s.id===settlement.id)!.postId!;
 return {...f,groupId:g.id,postId,factionId:faction.id,settlementId:settlement.id,post:():CivilianPost=>w.worldGroups!.posts.find(p=>p.id===postId)!.state};
}
