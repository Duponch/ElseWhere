import {describe,expect,test} from 'vitest';
import {newApparelState,type ApparelItem} from '../src/sim/apparel-rules';
import {createMedicalRecord} from '../src/sim/injury-state';
import {newWeaponState,type WeaponItem} from '../src/sim/equipment-rules';
import {HEAT_UNIT} from '../src/sim/heat-rules';
import {roofIndex} from '../src/sim/roof-rules';
import type {MaterialPile,Pawn,World} from '../src/sim/types';
import {coreAlertPriority} from '../src/ui/alert-priority';
import {objectNotificationTarget,personNotificationTarget} from '../src/ui/notification-focus';
import {readStatusAlerts} from '../src/ui/status-alerts';
import {readNativeDomainAlerts} from '../src/ui3d/native-domain-alerts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction';

/** Alerts lot D: carried weapons, shields, nudity, joy furniture nobody can
 * use, buildings under a roof, heatstroke. */
const row=(w:World,key:string)=>readStatusAlerts(w).find(r=>r.key===key);
const keys=(w:World)=>readStatusAlerts(w).map(r=>r.key);
function hold(w:World,p:Pawn,item:WeaponItem):MaterialPile {
  const pile={id:w.nextId++,item,quantity:1,kind:'weapon',weapon:newWeaponState(item),owner:{type:'equipment',pawnId:p.id}} as MaterialPile;
  w.piles.push(pile);return pile;
}
function wear(w:World,p:Pawn,item:ApparelItem):MaterialPile {
  const pile={id:w.nextId++,item,quantity:1,kind:'apparel',apparel:newApparelState(item),owner:{type:'apparel',pawnId:p.id}} as MaterialPile;
  w.piles.push(pile);return pile;
}
const camp=()=>{const w=deconstructionCamp(2);for(const p of w.pawns)delete p.traits;return w;};

describe('alerts about what colonists hold and wear',()=>{
  test('a brawler with a ranged weapon, never with a club, and never without the trait',()=>{
    const w=camp(),[a,b]=w.pawns as [Pawn,Pawn];
    const gun=hold(w,a,'revolver');
    expect(keys(w)).not.toContain('brawler-ranged');
    a.traits=['brawler'];b.traits=['brawler'];
    expect(row(w,'brawler-ranged')).toMatchObject({text:'Bagarreur armé à distance',targets:[personNotificationTarget(w,a.id)]});
    expect(coreAlertPriority(row(w,'brawler-ranged')!)).toBe('medium');
    w.piles.splice(w.piles.indexOf(gun),1);
    expect(keys(w)).not.toContain('brawler-ranged');
  });
  test('a shield belt with a ranged weapon, and the hunter who can no longer hunt',()=>{
    const w=camp(),[a,b]=w.pawns as [Pawn,Pawn];
    wear(w,a,'shield-belt');hold(w,b,'revolver');
    expect(keys(w)).not.toContain('shield-ranged');
    hold(w,a,'revolver');
    expect(row(w,'shield-ranged')!.targets).toEqual([personNotificationTarget(w,a.id)]);
    expect(keys(w)).not.toContain('hunter-shield');
    a.priorities.hunt=3;b.priorities.hunt=3;
    expect(row(w,'hunter-shield')!.targets).toEqual([personNotificationTarget(w,a.id)]);
  });
  test('unhappy nudity follows the thought: garments and the nudist trait silence it',()=>{
    const w=camp(),[a,b]=w.pawns as [Pawn,Pawn];
    w.piles=w.piles.filter(p=>p.owner.type!=='apparel');
    expect(row(w,'unhappy-nudity')).toMatchObject({text:'Nudité mal vécue ×2',tab:'needs'});
    b.traits=['nudist'];
    expect(row(w,'unhappy-nudity')).toMatchObject({text:'Nudité mal vécue',targets:[personNotificationTarget(w,a.id)]});
    wear(w,a,'cloth-shirt');wear(w,a,'cloth-pants');
    expect(keys(w)).not.toContain('unhappy-nudity');
  });
});

describe('alerts about furniture and buildings nobody can use',()=>{
  test('a billiards table against a wall, corners included',()=>{
    const w=camp(),table=fixtureBuilding(w,'billiards-table',5,5);
    expect(keys(w)).not.toContain('billiards-space');
    const wall=fixtureBuilding(w,'wall',4,4);
    expect(row(w,'billiards-space')!.targets).toEqual([objectNotificationTarget('structure',table.id,table)]);
    w.structures=w.structures.filter(s=>s!==wall);
    expect(keys(w)).not.toContain('billiards-space');
  });
  test('chess and poker tables want a seat on a side, not on a corner',()=>{
    const w=camp(),chess=fixtureBuilding(w,'chess-table',5,5),poker=fixtureBuilding(w,'poker-table',20,20);
    fixtureBuilding(w,'stool',4,4);
    expect(row(w,'chess-chairs')!.targets).toEqual([objectNotificationTarget('structure',chess.id,chess)]);
    expect(row(w,'poker-chairs')!.targets).toEqual([objectNotificationTarget('structure',poker.id,poker)]);
    fixtureBuilding(w,'stool',5,4);fixtureBuilding(w,'dining-chair',19,20);
    expect(keys(w)).not.toContain('chess-chairs');expect(keys(w)).not.toContain('poker-chairs');
  });
  test('a roofed telescope',()=>{
    const w=camp(),telescope=fixtureBuilding(w,'telescope',6,6);
    expect(keys(w)).not.toContain('unusable-roofed');
    w.roofing={...w.roofing??{build:[],remove:[],cursor:0},constructed:[roofIndex(w,telescope)]};
    expect(row(w,'unusable-roofed')!.targets).toEqual([objectNotificationTarget('structure',telescope.id,telescope)]);
  });
});

test('heatstroke is one High alert for the people of the colony, apart from the heat wave',()=>{
  const w=camp(),a=w.pawns[0]!;
  expect(keys(w)).not.toContain('heatstroke');
  a.health={...createMedicalRecord(w.tick),heatstroke:.3*HEAT_UNIT};
  const alert=row(w,'heatstroke')!;
  expect(alert).toMatchObject({text:'Coup de chaleur',tab:'health',targets:[personNotificationTarget(w,a.id)]});
  expect(coreAlertPriority(alert)).toBe('high');
  expect(readNativeDomainAlerts(w).some(r=>r.key==='domain:heatwave')).toBe(false);
});

test('reading the alerts never changes the world',()=>{
  const w=camp();fixtureBuilding(w,'billiards-table',5,5);fixtureBuilding(w,'chess-table',12,12);
  const before=JSON.stringify(w);readStatusAlerts(w);expect(JSON.stringify(w)).toBe(before);
});
