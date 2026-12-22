import {describe,expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine.ts';
import {lyingBed350,hospitalPatientThought350} from '../src/sim/mood-pool-350.ts';
import {BedOwners,ROOM_ROLE_LABEL,bedsMakeBedroom,prisonRoomRole,roomRoleTitle,type RoomRole} from '../src/sim/room-role.ts';
import {captureRoomQuality} from '../src/sim/room-quality.ts';
import {ownedRoom361} from '../src/sim/trait-thoughts-361.ts';
import {WorkEnvironmentCache} from '../src/sim/work-environment.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';
import {enclosedRoom} from './scenarios/cleanliness.ts';

/* RoomRoleWorker_* of RimWorld 1.6.4871 over a real closed room. */
function camp():World {const w=createWorld(41,32,32);w.structures=[];enclosedRoom(w,{x:5,z:5},12);return w;}
let column=0;
function put(w:World,kind:Structure['kind'],more:Partial<Structure>={}):Structure {
  const slot=column++;const s:Structure={id:w.nextId++,kind,x:7+slot%4*2,z:7+Math.floor(slot/4)*3,orientation:0,footprint:'standard',material:'wood',...more};
  w.structures.push(s);return s;
}
const inside={x:15,z:15};
/** The two readers of a role agree. */
function role(w:World):RoomRole {
  const work=new WorkEnvironmentCache().read(w).room(inside)!.role;expect(captureRoomQuality(w).room(inside)!.role).toBe(work);return work;
}
function fresh():World {column=0;return camp();}
const own=(p:Pawn,bed:Structure)=>{p.bedId=bed.id;};
const love=(w:World,a:Pawn,b:Pawn,kind:'lover'|'fiance'|'spouse')=>{(w.relationships??={version:1,links:[]} as unknown as NonNullable<World['relationships']>).links.push({kind,aId:Math.min(a.id,b.id),bId:Math.max(a.id,b.id),recordedAt:0});};

describe('the buildings of a room',()=>{
  test('an empty room is a plain room; the open map has no role',()=>{
    const w=fresh();expect(role(w)).toBe('room');
    expect(new WorkEnvironmentCache().read(w).room({x:1,z:1})!.role).toBe('none');
  });
  test.each([
    ['storeroom',['shelf']],['storeroom',['hopper']],['tomb',['sarcophagus']],['barn',['animal-sleeping-spot']],['barn',['animal-bed']],
    // The butcher table and spot make kibble, food a person can eat.
    ['kitchen',['butcher-table']],['kitchen',['butcher-spot']],['kitchen',['stonecutter','electric-stove']],
    ['recreation',['flatscreen-television']],['recreation',['megascreen-television']],['recreation',['telescope']],
    // 60 for a research bench against 5 tables: the dining room is defined first.
    ['laboratory',['research-bench','table','table','table','table']],['dining',['research-bench','table','table','table','table','table']],
    // 50 for a sarcophagus, 56 for two stoves, 54 for two benches.
    ['kitchen',['sarcophagus','butcher-table','butcher-table']],['workshop',['sarcophagus','stonecutter','stonecutter']],
    // Seven shelves do not outweigh one recreation table (7): it is defined first.
    ['recreation',['shelf','shelf','shelf','shelf','shelf','shelf','shelf','chess-table']],
    // A bookcase is no storage building, a grave no sarcophagus, a campfire no production building.
    ['room',['bookcase']],['room',['grave']],['room',['campfire']],['room',['electric-crematorium']],['room',['end-table']],
  ] as const)('%s: %j',(expected,kinds)=>{
    const w=fresh();for(const kind of kinds)put(w,kind);
    expect(role(w)).toBe(expected);
  });
});

describe('the beds of a room',()=>{
  test('one bed makes a bedroom, whoever shares it; a second free bed makes barracks',()=>{
    const w=fresh(),[a,b]=w.pawns as [Pawn,Pawn];for(const p of w.pawns)p.bedId=null;
    const double=put(w,'double-bed');expect(role(w)).toBe('bedroom');
    own(a,double);own(b,double);expect(role(w)).toBe('bedroom');
    put(w,'sleeping-spot');expect(role(w)).toBe('barracks');
  });
  test('the beds of lovers stay a bedroom, through a common partner too; a stranger makes barracks',()=>{
    const w=fresh(),[a,b,c]=w.pawns as [Pawn,Pawn,Pawn];for(const p of w.pawns)p.bedId=null;delete w.relationships;
    const beds=[put(w,'bed'),put(w,'bed')];own(a,beds[0]!);own(b,beds[1]!);
    expect(role(w)).toBe('barracks');
    love(w,a,b,'spouse');expect(role(w)).toBe('bedroom');
    beds.push(put(w,'bed'));expect(role(w)).toBe('barracks');       // a free bed
    own(c,beds[2]!);expect(role(w)).toBe('barracks');
    love(w,b,c,'lover');expect(role(w)).toBe('bedroom');
    expect(bedsMakeBedroom(beds,new BedOwners(w))).toBe(true);
    // One cache sees a bed change hands: nothing was built.
    const cache=new WorkEnvironmentCache();expect(cache.read(w).room(inside)!.role).toBe('bedroom');
    c.bedId=null;expect(cache.read(w).room(inside)!.role).toBe('barracks');
    expect(cache.read(w).room(inside)!.owners).toEqual([]);
  });
  test('a hospital needs a medical bed and no ordinary bed; prisoners make cells',()=>{
    const w=fresh(),[a]=w.pawns as [Pawn];for(const p of w.pawns)p.bedId=null;
    const one=put(w,'bed',{medical:true}),two=put(w,'bed',{medical:true});expect(role(w)).toBe('hospital');
    delete two.medical;expect(role(w)).toBe('barracks');             // 100 100 against 100 000
    own(a,two);expect(role(w)).toBe('barracks');
    two.medical=true;one.prisoner=two.prisoner=true;a.bedId=null;expect(role(w)).toBe('prison-barracks');
    delete two.prisoner;expect(role(w)).toBe('room');                // a prisoner bed met first cancels all
    delete one.prisoner;two.prisoner=true;expect(role(w)).toBe('hospital');
    w.structures=w.structures.filter(s=>s!==one);delete two.medical;expect(role(w)).toBe('prison-cell');
  });
  test('prison scores of RoomRoleWorker_PrisonCell and _PrisonBarracks',()=>{
    expect(prisonRoomRole(0,0)).toBeUndefined();
    expect(prisonRoomRole(1,0)).toEqual({role:'prison-cell',score:170000});expect(prisonRoomRole(0,1)).toEqual({role:'prison-cell',score:100000});
    expect(prisonRoomRole(1,1)!.role).toBe('prison-cell');           // 170 000 beats 150 101
    expect(prisonRoomRole(2,0)!.role).toBe('prison-barracks');expect(prisonRoomRole(0,2)!.role).toBe('prison-barracks');
    expect(prisonRoomRole(1,2)!.role).toBe('prison-barracks');       // 200 102 beats 170 000
  });
  test('the hospital thought follows the role, the owned room follows the owners',()=>{
    const w=fresh(),[a,b]=w.pawns as [Pawn,Pawn];for(const p of w.pawns)p.bedId=null;
    const bed=put(w,'bed',{medical:true});
    Object.assign(a,{x:bed.x,z:bed.z,moveCooldown:0,need:{kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z}}});
    expect(lyingBed350(w,a)).toBe(bed);
    const awful=captureRoomQuality(w).room(a)!;expect(awful.role).toBe('hospital');
    const thought=hospitalPatientThought350(w,a);expect(thought?.offset??null).toBe([-4,-2,null,null,1,2,3,4,5,6][awful.stage]);
    const other=put(w,'bed');expect(captureRoomQuality(w).room(a)!.role).toBe('barracks');expect(hospitalPatientThought350(w,a)).toBeUndefined();
    // Barracks belong to the only person who owns a bed there, to nobody with two.
    own(b,other);expect(ownedRoom361(w,b)?.id).toBe(awful.id);
    own(w.pawns[2]!,put(w,'bed'));expect(captureRoomQuality(w).room(a)!.role).toBe('barracks');expect(ownedRoom361(w,b)).toBeUndefined();
  });
  test('the title names the owners as in Core',()=>{
    expect(roomRoleTitle('bedroom',[{name:'Léa'}])).toBe('Chambre de Léa');
    expect(roomRoleTitle('bedroom',[{name:'Anna'},{name:'Élie'}])).toBe('Chambre d’Anna et d’Élie');
    expect(roomRoleTitle('hospital',[])).toBe(ROOM_ROLE_LABEL.hospital);
  });
});
