import type Node from 'three/src/nodes/core/Node.js';
import {buffer,sharedUniformGroup,uint} from 'three/tsl';
import {packHumanHeadgearFitRows} from './human-headgear-fit';

// One static binding shared by every human material/pose variant. Unlike
// UniformArrayNode this has no per-render packing callback. The explicitly
// versioned group never changes after construction, including shadow draws.
const packed=packHumanHeadgearFitRows();
const group=sharedUniformGroup('humanHeadgearFit',0,null);
const binding=buffer(packed.rows,'vec4',packed.rows.length/4).setGroup(group);
// Installed Three typings omit BufferNode's supported element chaining.
const lookup=binding as typeof binding&{element(index:Node<'int'>):Node<'vec4'>};

export function humanHeadgearFitNodes(headgear:Node<'uint'>,fit:Node<'float'>):{rim:Node<'vec4'>;lock:Node<'vec4'>} {
  return {
    rim:lookup.element(headgear.shiftRight(uint(1)).toInt()),
    lock:lookup.element(fit.negate().toInt().add(packed.rimRows)),
  };
}
