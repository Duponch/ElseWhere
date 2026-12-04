import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {ImportContext} from '../src/import/rimworld/convert.ts';
import {importPeople} from '../src/import/rimworld/convert-pawns.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {ACTUAL_SHRINES_750_256} from '../src/sim/ancient-temple-orchestration-256.ts';
import {stepWorld} from '../src/sim/engine.ts';
import {captureStandability} from '../src/sim/furniture-travel.ts';
import {createGeographicNewGame256} from '../src/sim/geographic-new-game-256.ts';
import {refreshStock} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {createStartingCandidateRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256} from '../src/sim/starting-original-request-256.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {generateGeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import {captureGeneratedGeography256} from '../src/sim/world-geography-owner-256.ts';
import type {Cell,World} from '../src/sim/types.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
const drain=<T,>(iter:Generator<unknown,T,void>):T=>{let s=iter.next();while(!s.done)s=iter.next();return s.value;};
const sourceCell=(w:World,c:Cell)=>`(${c.x},0,${w.height-1-c.z})`;

function source(w:World):ImportContext {
 const save=readRwsSave(fixture),original=save.maps[0]!;
 const map={...original,width:w.width,height:w.height,things:[],node:{...original.node,children:original.node.children.filter(n=>n.name!=='lordManager')}};
 const factions=w.worldFactions!,ally=factions.factions.find(f=>f.def==='OutlanderCivil')!;
 const relation=factions.relations.find(r=>r.aId===Math.min(ally.id,factions.playerFactionId)&&r.bId===Math.max(ally.id,factions.playerFactionId))!;
 relation.kind='ally';relation.goodwill=75;
 return new ImportContext(save,map,w,new ImportNotes(),true,new Map([['Faction_0',ally.id],['Faction_1',factions.playerFactionId]]));
}

function person(ctx:ImportContext,id:number,cell:Cell,duty:string){
 ctx.map.things.push(readThing(parseXml(`<thing Class="Pawn"><def>Human</def><kindDef>Town_Guard</kindDef><id>Human${id}</id><faction>Faction_0</faction><pos>${sourceCell(ctx.w,cell)}</pos><gender>Male</gender>
  <name Class="NameTriple"><first>Raoul</first><nick>Raoul</nick><last>Témoin</last></name>
  <ageTracker><ageBiologicalTicks>90000007</ageBiologicalTicks></ageTracker>
  <story><childhood>CaveChild30</childhood><adulthood>Hunter74</adulthood></story>
  <skills><skills><li><def>Melee</def><level>10</level><passion>Major</passion></li></skills></skills>
  <healthTracker><hediffSet><hediffs/></hediffSet></healthTracker>
  <mindState><duty><def>${duty}</def>${duty==='Defend'?'<radius>28</radius>':''}</duty></mindState>
  <equipment><equipment><innerList><li><def>MeleeWeapon_Knife</def><id>MeleeWeapon_Knife${id}</id><stuff>Steel</stuff></li></innerList></equipment></equipment>
  <apparel><wornApparel><innerList><li><def>Apparel_Pants</def><id>Apparel_Pants${id}</id><stuff>WoolSheep</stuff><quality>Good</quality><health>50</health></li></innerList></wornApparel></apparel>
 </thing>`)));
}

function lord(w:World,id:number,phase:number,refs:number[],fallback:Cell,edge:Cell,defense:Cell):string {
 const ticks=phase===0?100:80,withoutHarm=phase===2?50:0;
 // Core Lord.SetJob prepends five auto-flee transitions for this human
 // faction. The two actual timer records consequently use keys 6 and 10.
 return `<li><loadID>${id}</loadID><faction>Faction_0</faction><ownedPawns>${refs.map(ref=>`<li>Thing_Human${ref}</li>`).join('')}</ownedPawns>
  <lordJob Class="LordJob_AssistColony"><faction>Faction_0</faction><fallbackLocation>(-1000,-1000,-1000)</fallbackLocation></lordJob>
  <curLordToilIdx>${phase}</curLordToilIdx><ticksInToil>${ticks}</ticksInToil><numPawnsEverGained>${refs.length}</numPawnsEverGained>
  ${phase===2?`<lastPawnHarmTick>${w.tick*10-withoutHarm}</lastPawnHarmTick>`:''}
  <lordToilData><keys><li>0</li><li>1</li><li>2</li><li>3</li><li>4</li></keys><values>
   <li Class="LordToilData_HuntEnemies"><fallbackLocation>${sourceCell(w,fallback)}</fallbackLocation></li>
   <li Class="LordToilData_Travel"><dest>${sourceCell(w,edge)}</dest></li>
   <li Class="LordToilData_DefendPoint"><defendPoint>${sourceCell(w,defense)}</defendPoint></li>
   <li Class="LordToilData_ExitMap"/>
   <li Class="LordToilData_ExitMap"><locomotion>Jog</locomotion><canDig>True</canDig></li>
  </values></lordToilData>
  <triggerData><keys><li>6</li><li>10</li></keys><values>
   <li Class="TriggerData_TicksPassed"><ticksPassed>${withoutHarm}</ticksPassed></li>
   <li Class="TriggerData_TicksPassed"><ticksPassed>${phase===0?ticks:200}</ticksPassed></li>
  </values></triggerData></li>`;
}

test('imports complete AssistColony Lords in all five phases without inventing post-hunt birth dates and transfers an exiting original',()=>{
 const settings={...defaultWorldGenerationSettings(),rainfall:4,temperature:2} as const;
 const draft=drain(generateGeographicWorldDraft256({seed:'Camp2274 preview 256 🌲',settings,tick:0,nextThingId:1,playerDef:'PlayerColony',playerName:'QA482'}));
 const geography=captureGeneratedGeography256(draft),scenario='naked-brutality';
 const startingParty=startingOriginalRequestFromRoster256(343017,createStartingCandidateRoster(343017),scenario);
 const w=drain(createGeographicNewGame256({draft,geography,tile:27029,size:200,scenario,startingParty},{shrines750:ACTUAL_SHRINES_750_256}));
 stepWorld(w,35);
 const beforeImport=asOldSchema(serializeWorld(w),481);
 expect(deserializeWorld(beforeImport)).toEqual(numberOnlyWorld(JSON.parse(beforeImport)));
 const ctx=source(w),stand=captureStandability(w),colonist=w.pawns[0]!;
 const free=(c:Cell)=>stand(c)&&!w.pawns.some(p=>p.x===c.x&&p.z===c.z);
 const close:Cell[]=[];
 for(let z=colonist.z-4;z<=colonist.z+4;z++)for(let x=colonist.x-4;x<=colonist.x+4;x++)if(free({x,z}))close.push({x,z});
 const edges=Array.from({length:w.height},(_,z)=>({x:0,z})).filter(free);
 expect(close.length).toBeGreaterThanOrEqual(5);expect(edges.length).toBeGreaterThanOrEqual(2);
 const fallback=close[0]!,defense=close[2]!,edge=edges[0]!;
 person(ctx,9001,close[0]!,'HuntEnemiesIndividual');person(ctx,9002,close[1]!,'HuntEnemiesIndividual');
 person(ctx,9003,close[2]!,'TravelOrLeave');person(ctx,9004,close[3]!,'Defend');
 person(ctx,9005,edge,'ExitMapBest');person(ctx,9006,edges[1]!,'ExitMapBest');
 person(ctx,9007,close[4]!,'HuntEnemiesIndividual');
 ctx.map.node.children.push(parseXml(`<lordManager><lords>
  ${lord(w,601,0,[9002,9001],fallback,edge,defense)}
  ${lord(w,602,1,[9003],fallback,edge,defense)}
  ${lord(w,603,2,[9004],fallback,edge,defense)}
  ${lord(w,604,3,[9005],fallback,edge,defense)}
  ${lord(w,605,4,[9006],fallback,edge,defense)}
  ${lord(w,606,0,[9007,9999],fallback,edge,defense)}
 </lords></lordManager>`));
 const calendar=structuredClone(w.raids),openingNext=w.nextId;
 importPeople(ctx);refreshStock(w);
 const groups=w.assistColony482!.groups,[hunt,travel,defend,exit,dig]=groups;
 expect(groups).toHaveLength(5);expect(new Set(groups.map(g=>g.id)).size).toBe(5);
 expect(groups.every(g=>g.id>=openingNext)).toBe(true);
 expect(hunt).toMatchObject({origin:'rws',lordId:601,phase:'hunt',fallback,startedAtCore:250,phaseAtCore:250,members:[ctx.thingIds.get('Human9002'),ctx.thingIds.get('Human9001')]});
 expect(travel).toMatchObject({phase:'travel',phaseAtCore:270,exit:edge});
 expect(defend).toMatchObject({phase:'defend',phaseAtCore:270,exit:edge,defense,lastHarmAtCore:300});
 expect(exit).toMatchObject({phase:'exit',phaseAtCore:270});expect(exit!.exit).toBeUndefined();
 expect(dig).toMatchObject({phase:'dig',phaseAtCore:270});expect(dig!.exit).toBeUndefined();
 expect(groups.slice(1).every(g=>!Object.hasOwn(g,'startedAtCore'))).toBe(true);
 expect(ctx.thingIds.has('Human9007')).toBe(false);expect(groups.some(g=>g.lordId===606)).toBe(false);
 expect(ctx.notes.messages).toContainEqual(expect.objectContaining({kind:'lost',text:expect.stringContaining('Lord de renforts 606 : cohorte incomplète')}));
 expect(ctx.notes.messages).toContainEqual(expect.objectContaining({kind:'lost',text:expect.stringContaining('date initiale non sérialisée')}));
 expect(w.raids).toEqual(calendar);
 const departingId=ctx.thingIds.get('Human9005')!,departing=w.pawns.find(p=>p.id===departingId)!;
 expect(departing).toMatchObject({faction:'outlanders',assist482:exit!.id,name:'Raoul Témoin',nativeHuman:{sourceThingId382:9005}});
 expect(departing.raid).toBeUndefined();expect(departing.visitor).toBeUndefined();
 const clothing=w.piles.find(p=>p.id===ctx.thingIds.get('Apparel_Pants9005'))!;
 expect(clothing).toMatchObject({item:'sheep-wool-pants',owner:{type:'apparel',pawnId:departingId},apparel:{quality:'good',hitPoints:50}});
 expect(validateWorld(w)).toEqual([]);
 const saved=serializeWorld(w),copy=deserializeWorld(saved);
 expect(serializeWorld(copy)).toBe(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,481))).toThrow(/Invalid version481 save/);
 stepWorld(w,8);stepWorld(copy,8);
 expect(serializeWorld(copy)).toBe(serializeWorld(w));
 const moved=w.worldPawns!.owners.find(row=>row.actor===departing);
 expect(moved).toMatchObject({entryKind261:'map-exit',actor:{id:departingId,name:'Raoul Témoin'}});
 expect(moved?.items).toContain(clothing);expect(departing.assist482).toBeUndefined();
 expect(validateWorld(w)).toEqual([]);
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
},150_000);
