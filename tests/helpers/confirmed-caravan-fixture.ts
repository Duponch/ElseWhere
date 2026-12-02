import {stepWorld} from '../../src/sim/engine.ts';
import {createGroupCampaignGeometry256} from '../../src/sim/group-campaign-geometry-256.ts';
import {GroupCaravanPhysical256} from '../../src/sim/group-caravan-physical-256.ts';
import {GroupCampaignRuntime256} from '../../src/sim/group-campaign-runtime-256.ts';
import type {World} from '../../src/sim/types.ts';

const runtimes=new WeakMap<World,GroupCampaignRuntime256>();

/** Step an admitted campaign with the runtime that owns its Core frontier.
 * A deserialized campaign creates its own runtime from its saved owners. */
export function stepConfirmedCaravanFixture(world:World,ticks=1):void {
 let runtime=runtimes.get(world);
 if(!runtime){
  runtime=new GroupCampaignRuntime256(createGroupCampaignGeometry256(world),new GroupCaravanPhysical256());
  runtime.bootstrap(world);runtimes.set(world,runtime);
 }
 stepWorld(world,ticks,undefined,runtime);
}
