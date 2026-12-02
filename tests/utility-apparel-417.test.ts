import {describe,expect,it} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {startFire} from '../src/sim/fire.ts';
import {addGroundMaterial,addMaterial,reservedSource} from '../src/sim/materials.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {autoFirefoam417,autoSmokeAtImpact417} from '../src/sim/utility-apparel-416.ts';
import {applyPsychicLance417} from '../src/sim/psychic-lance-targets-417.ts';
import {apparelAppearance} from '../src/render/character-apparel.ts';
import {PawnLayer} from '../src/render/PawnLayer.ts';
import {WORN_UTILITY_SCALE_417} from '../src/render/pawn-apparel-bits.ts';
import {pawnGeometry} from '../src/render/pawn-geometry.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
import type {Mechanoid} from '../src/sim/mechanoid-state.ts';
import {UTILITY_APPAREL_SCHEMA_416,type UtilityApparel416} from '../src/sim/utility-apparel-content-416.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {medicalCamp} from './scenarios/health.ts';
import {HUMAN_RIG_VERTICES} from './scenarios/human-rig-counts';
import {withoutHumanLeather422} from './scenarios/old-schema.ts';

function wear(w:World,item:UtilityApparel416,index=0) {
  const pawnId=w.pawns[index]!.id;
  addMaterial(w,'apparel',1,{type:'apparel',pawnId},item);
  return w.piles.find(p=>p.item===item&&p.owner.type==='apparel'&&p.owner.pawnId===pawnId)!;
}

describe('Core utility continuation',()=>{
  it('reserves, gathers and reloads several real piles after reloading the save',()=>{
    let w=medicalCamp(),p=w.pawns[0]!;
    w.structures=[];w.resources=[];w.jobs=[];w.piles=[];
    Object.assign(p,{x:6,z:6});
    const pack=wear(w,'firefoam-pack'),use={type:'utility-use' as const,pawnId:p.id,itemId:pack.id};
    expect(applyCommand(w,use).ok).toBe(true);
    for(const [x,quantity] of [[7,12],[9,9],[13,20]])addGroundMaterial(w,'chemfuel',quantity!,{x:x!,z:6},'chemfuel');
    const first=w.piles.find(p=>p.item==='chemfuel')!;
    expect(applyCommand(w,{...use,type:'utility-reload'})).toMatchObject({ok:true});
    expect(reservedSource(w,first.id)).toBe(12);
    w=deserializeWorld(serializeWorld(w));p=w.pawns[0]!;
    stepWorld(w);
    expect(w.piles.find(p=>p.id===first.id)?.owner).toEqual({type:'inventory',pawnId:p.id});
    w=deserializeWorld(serializeWorld(w));p=w.pawns[0]!;
    for(let i=0;i<100&&p.utilityApparelJob416;i++)stepWorld(w);
    expect(w.piles.find(p=>p.id===pack.id)?.apparel?.charges416).toBe(1);
    expect(w.piles.filter(p=>p.item==='chemfuel').map(p=>p.quantity)).toEqual([11]);
    expect(validateWorld(w)).toEqual([]);
  });
  it('rejects a future reload shape in a 416 source',()=>{
    const w=medicalCamp(),p=w.pawns[0]!,pack=wear(w,'smokepop-belt');
    pack.apparel!.charges416=0;
    addGroundMaterial(w,'chemfuel',15,p,'chemfuel');
    expect(applyCommand(w,{type:'utility-reload',pawnId:p.id,itemId:pack.id}).ok).toBe(true);
    const raw=serializeWorld(w);
    expect(()=>deserializeWorld(withoutHumanLeather422(raw).replace(`"schemaVersion":${SCHEMA_VERSION}`,`"schemaVersion":${UTILITY_APPAREL_SCHEMA_416}`))).toThrow(/416/);
  });
  it('carries four distinct utility codes in the existing appearance projection',()=>{
    const w=medicalCamp(4);
    const items=['firefoam-pack','smokepop-belt','psychic-shock-lance','psychic-insanity-lance'] as const;
    expect(items.map((item,i)=>apparelAppearance([wear(w,item,i)]).utility417)).toEqual([1,2,3,4]);
  });
  it('extends the resident rig once a utility is worn, retaining its instanced streams',()=>{
    const w=medicalCamp(),layer=new PawnLayer(),plain=pawnGeometry();
    try{
      expect(plain.getAttribute('position').count).toBe(HUMAN_RIG_VERTICES.ordinary);
      layer.update(w,1,true);
      const base=layer.feedbackSource!,streams=['aFrom','aTravel','aEquipment'];
      const pack=wear(w,'firefoam-pack');
      pack.owner={type:'ground',x:6,z:6};
      layer.update(w,1,false);
      expect(layer.feedbackSource).toBe(base);

      pack.owner={type:'apparel',pawnId:w.pawns[0]!.id};
      layer.update(w,1,false);
      const extended=layer.feedbackSource!;
      expect(extended).not.toBe(base);
      for(const name of streams)expect(extended.getAttribute(name)).toBe(base.getAttribute(name));
      expect(extended.getAttribute('position').count-base.getAttribute('position').count).toBe(48);
      const equipment=extended.getAttribute('aEquipment');
      expect(equipment.getY(0)%1).toBe(1/WORN_UTILITY_SCALE_417);

      pack.owner={type:'ground',x:6,z:6};
      layer.update(w,1,false);
      expect(layer.feedbackSource).toBe(extended);
      expect(equipment.getY(0)%1).toBe(0);
    }finally{plain.dispose();layer.dispose();}
  });
  it('AI foam follows the hash interval and the human player keeps the decision',()=>{
    const w=medicalCamp(2),[player,guest]=w.pawns;
    Object.assign(player!,{x:6,z:6});Object.assign(guest!,{x:12,z:12,faction:'outlanders'});
    const control=wear(w,'firefoam-pack'),pack=wear(w,'firefoam-pack',1);
    while((w.tick*10+guest!.id)%60>=10)w.tick++;
    for(const actor of [player!,guest!]){
      addGroundMaterial(w,'wood',20,actor,'wood');
      expect(startFire(w,actor)).toBe(true);
    }
    autoFirefoam417(w,player!);autoFirefoam417(w,guest!);
    expect(control.apparel?.charges416).toBe(1);
    expect(pack.apparel?.charges416).toBe(0);
    expect(w.fires?.items.some(f=>f.x===guest!.x&&f.z===guest!.z)).toBe(false);
  });
  it('smoke reacts only to nearby enemy turret bullets and only without gas',()=>{
    const w=medicalCamp(2),[player,foe]=w.pawns;
    const turret=fixtureBuilding(w,'mini-turret',5,4);
    Object.assign(foe!,{x:10,z:10,faction:'outlaws'});
    Object.assign(player!,{x:11,z:11});
    const nonPlayer=wear(w,'smokepop-belt',1),playerPack=wear(w,'smokepop-belt');
    const at={x:11,z:10},core=w.tick*10;
    expect(autoSmokeAtImpact417(w,`pawn:${player!.id}`,at,core)).toBe(false);
    expect(autoSmokeAtImpact417(w,`structure:${turret.id}`,{x:14,z:10},core)).toBe(false);
    expect(autoSmokeAtImpact417(w,`structure:${turret.id}`,at,core)).toBe(true);
    expect(autoSmokeAtImpact417(w,`structure:${turret.id}`,at,core)).toBe(false);
    expect(nonPlayer.apparel?.charges416).toBe(2);expect(playerPack.apparel?.charges416).toBe(3);
  });
  it('can aim at an animal and induce the same clinical shock after warmup',()=>{
    const {world:w,handler:p,animal}=animalHaulingCamp459(),pack=wear(w,'psychic-shock-lance');
    Object.assign(p,{x:9,z:9});
    Object.assign(animal,{x:13,z:9});
    expect(applyCommand(w,{type:'draft',pawnIds:[p.id],enabled:true}).ok).toBe(true);
    expect(applyCommand(w,{type:'utility-use',pawnId:p.id,itemId:pack.id,targetId:animal.id}).ok).toBe(true);
    stepWorld(w,15);
    expect(animal.state).toBe('downed');
    expect(animal.health?.psychicShockUntil416).toBeGreaterThan(w.tick);
  });
  it('lets a mechanical brain recover from its actual state without counting as a kill',()=>{
    const w=medicalCamp(),m:Mechanoid={id:w.nextId++,mechKind:'scyther',x:20,z:20,state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0};
    w.mechanoids=[m];
    applyPsychicLance417(w,m,true);
    expect(m.state).toBe('downed');
    expect(m.health?.death).toBeUndefined();
    m.health!.psychicShockUntil416=w.tick+1;
    stepWorld(w,2);
    expect(m.health?.psychicShockUntil416).toBeUndefined();
    expect(m.state).toBe('idle');
  });
  it('lets a berserk mechanoid attack another machine outside a raid',()=>{
    const w=medicalCamp(),combatant=(x:number):Mechanoid=>({id:w.nextId++,mechKind:'scyther',x,z:20,state:'idle',path:[],heading:0,moveCooldown:0,planCooldown:0});
    const attacker=combatant(20),target=combatant(21);
    w.structures=[];w.resources=[];
    w.mechanoids=[attacker,target];
    applyPsychicLance417(w,attacker,false);
    for(let i=0;i<20&&!attacker.melee?.strike;i++)stepWorld(w);
    expect(attacker).toMatchObject({melee:{strike:{targetId:target.id}}});
    expect(validateWorld(w)).toEqual([]);
  });
});
