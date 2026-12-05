/** Position nodes whose still pose is the stored geometry under its instance
 * transform: the shader only adds a displacement that is zero at rest (the
 * wind of plants). The designer export reads meshes drawn with such a node
 * as fixed shapes; any other position node keeps them reported as posed by
 * the GPU. A display-side registry only: nothing here reaches the World. */
const restPositions=new WeakSet<object>();
export function markRestPosition<T extends object>(node:T):T {restPositions.add(node);return node;}
export function isRestPosition(node:unknown):boolean {return typeof node==='object'&&node!==null&&restPositions.has(node);}
