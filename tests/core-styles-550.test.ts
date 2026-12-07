import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readRwsSave } from '../src/import/rimworld/rws-save';
import { convertRwsSave } from '../src/import/rimworld/convert';
import { at, parseXml } from '../src/import/rimworld/xml';
import { createWorld } from '../src/sim/engine';
import { deserializeWorld, serializeWorld } from '../src/sim/serialization';
import { BEARD_STYLES, BEARD_STYLES_448, HAIR_STYLES, HAIR_STYLES_448, validatePawnAppearance, type PawnAppearance } from '../src/sim/pawn-appearance';
import { asNumberOnly } from './scenarios/old-schema';
import { SCHEMA_VERSION } from '../src/sim/types';

const male:PawnAppearance={version:1,sex:'male',bodyType:'Male',headType:'Male_AverageNormal',hair:'Bald',beard:'SoulPatch',skinColor:0xd0a080,hairColor:0x303030};

describe('schema 550: every Core hair and beard def', () => {
  it('lists the 51 hairs of HairsGeneral.xml and the 31 beards of BeardDefs.xml', () => {
    expect(new Set(HAIR_STYLES.map(h=>h.id)).size).toBe(51);
    expect(new Set(BEARD_STYLES.map(b=>b.id)).size).toBe(31);
    expect(HAIR_STYLES_448).toHaveLength(37);
    expect(BEARD_STYLES_448).toHaveLength(27);
  });
  it('accepts the new styles from 550 only', () => {
    expect(validatePawnAppearance(male,550)).toEqual([]);
    expect(validatePawnAppearance(male,549)).toEqual(['appearance.hair: invalid','appearance.beard: invalid']);
  });
  it('imports a saved Core hair and beard as themselves', () => {
    const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
    const node=save.maps[0]!.things.filter(t=>t.def==='Human')[1]!.node;
    const story=at(node,'story')!,hair=at(node,'story/hairDef');
    if(hair)hair.text='ShaveTopBraid';else story.children.push(parseXml('<hairDef>ShaveTopBraid</hairDef>'));
    node.children.push(parseXml('<style><beardDef>Anchor</beardDef></style>'));
    const pawn=convertRwsSave(save).world.pawns[1]!;
    expect(pawn.appearance).toMatchObject({hair:'ShaveTopBraid',beard:'Anchor'});
  });
  it('migrates 549 by the number only and refuses the new styles there', () => {
    const w=createWorld(550,40,40);
    expect(deserializeWorld(asNumberOnly(serializeWorld(w),549)).schemaVersion).toBe(SCHEMA_VERSION);
    w.pawns[0]!.appearance={...male,skinColor:w.pawns[0]!.appearance!.skinColor,hairColor:w.pawns[0]!.appearance!.hairColor};
    const raw=JSON.parse(serializeWorld(w)) as {schemaVersion:number};
    expect(deserializeWorld(JSON.stringify(raw)).pawns[0]!.appearance!.hair).toBe('Bald');
    raw.schemaVersion=549;
    expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  });
});
