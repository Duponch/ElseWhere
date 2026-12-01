/** Core TorchWallLamp, CompRefuelable, and Placeworker_AttachedToWall. */
export const WALL_TORCH_413={wood:15,coreWork:100,hitPoints:50,glow:{radius:9,red:184,green:136,blue:83}} as const;
export const isWallAttachment=(kind:unknown):boolean=>kind==='wall-lamp'||kind==='wall-torch';
export const isWoodTorch=(kind:unknown):boolean=>kind==='torch-lamp'||kind==='wall-torch';
