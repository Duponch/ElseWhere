/** The cultivated catalogue is separate from plants found in the wild. */
/** Schema 358 appends devilstrand (sown only after its research). */
export const CROP_KINDS = ['rice', 'potato', 'corn', 'cotton', 'healroot', 'haygrass','hops','devilstrand','tinctoria','psychoid','smokeleaf','strawberry','rose','daylily'] as const;
export type CropKind = typeof CROP_KINDS[number];
export const isCropKind = (value: unknown): value is CropKind =>
  typeof value === 'string' && (CROP_KINDS as readonly string[]).includes(value);
export const isCropKindInVersion = (value: unknown, version: number): value is CropKind =>
  value === 'rice' && version >= 8 || value === 'cotton' && version >= 71
  || (value === 'potato' || value === 'corn') && version >= 84 || value === 'healroot' && version >= 182 || value === 'haygrass' && version >= 227 || value === 'hops' && version >= 265 || value === 'devilstrand' && version >= 358 || value==='tinctoria'&&version>=382||value==='psychoid'&&version>=395||value==='smokeleaf'&&version>=397||value==='strawberry'&&version>=435||value==='rose'&&version>=441||value==='daylily'&&version>=455;
export const cropProduct = (kind: CropKind): 'berries' | 'rice' | 'potato' | 'corn' | 'cloth' | 'herbal-medicine' | 'hay' | 'hops' | 'devilstrand' | 'dye' | 'psychoid-leaves' | 'smokeleaf-leaves' | null => kind==='rose'||kind==='daylily'?null:kind==='strawberry'?'berries':kind==='smokeleaf'?'smokeleaf-leaves': kind==='psychoid'?'psychoid-leaves':kind === 'haygrass' ? 'hay' : kind === 'cotton' ? 'cloth' : kind === 'healroot' ? 'herbal-medicine' : kind==='tinctoria'?'dye':kind;
