import {describe,expect,it,vi} from 'vitest';
import type {World} from '../src/sim/types';
import {colonistOrderKey,moveColonistPortrait,parseColonistOrder} from '../src/ui/colonist-order-preference';
import {NativeDialogPause} from '../src/ui3d/native-dialog-pause';

describe('pause requested by native pages',()=>{
  it('releases the exact speed after the last pausing page and honours an urgent hold',async()=>{
    let allowed=true;
    const setSpeed=vi.fn(async (_speed:number)=>{});
    const pause=new NativeDialogPause({capture:()=>({speed:6,canResume:()=>allowed}),setSpeed,onError:vi.fn()});
    pause.set(true);pause.set(true);await pause.whenSettled();
    expect(setSpeed.mock.calls).toEqual([[0]]);
    pause.set(false);await pause.whenSettled();
    expect(setSpeed.mock.calls).toEqual([[0],[6]]);
    pause.set(true);await pause.whenSettled();allowed=false;
    pause.set(false);await pause.whenSettled();
    expect(setSpeed.mock.calls).toEqual([[0],[6],[0]]);
  });
  it('releases a pause confirmed after the window closed and drops a displaced game’s resume',async()=>{
    let confirm!:()=>void;
    const setSpeed=vi.fn((speed:number)=>speed===0?new Promise<void>(resolve=>{confirm=resolve;}):Promise.resolve());
    const pause=new NativeDialogPause({capture:()=>({speed:3,canResume:()=>true}),setSpeed,onError:vi.fn()});
    pause.set(true);await Promise.resolve();pause.set(false);confirm();await pause.whenSettled();
    expect(setSpeed.mock.calls).toEqual([[0],[3]]);
    pause.set(true);await Promise.resolve();pause.discardResume();pause.set(false);confirm();await pause.whenSettled();
    expect(setSpeed.mock.calls).toEqual([[0],[3],[0]]);
  });
  it('keeps a game that was already paused in pause',async()=>{
    const setSpeed=vi.fn(async (_speed:number)=>{});
    const pause=new NativeDialogPause({capture:()=>({speed:0,canResume:()=>true}),setSpeed,onError:vi.fn()});
    pause.set(true);await pause.whenSettled();pause.set(false);await pause.whenSettled();
    expect(setSpeed).not.toHaveBeenCalled();
  });
});

it('persists reordered pawn IDs per colony across save ticks',()=>{
  const colony={seed:4711,tick:100} as World;
  const loaded={...colony,tick:200};
  expect(colonistOrderKey(loaded)).toBe(colonistOrderKey(colony));
  expect(colonistOrderKey({...colony,seed:42})).not.toBe(colonistOrderKey(colony));
  const order=moveColonistPortrait([8,20,31,42],8,31);
  expect(parseColonistOrder(JSON.stringify([...order,8,0,'12',null]))).toEqual([20,31,8,42]);
  expect(parseColonistOrder('broken')).toEqual([]);
});
