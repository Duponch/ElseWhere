import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {plainCoreText} from '../src/import/rimworld/core-text.ts';
import {convertRwsSave,ImportContext} from '../src/import/rimworld/convert.ts';
import {placeRwsMaterial,placeRwsPacked} from '../src/import/rimworld/convert-items.ts';
import {ImportNotes} from '../src/import/rimworld/notes.ts';
import {readRwsSave,readThing} from '../src/import/rimworld/rws-save.ts';
import {parseXml} from '../src/import/rimworld/xml.ts';
import {groundCapacity,groundPilesAt} from '../src/sim/ground-placement.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {shelfAt} from '../src/sim/shelf-storage.ts';
import {resolveStartingName490} from '../src/sim/starting-solid-name-490.ts';

const fixture=readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8');
function context(){
 const save=readRwsSave(fixture),conversion=convertRwsSave(save,{planet:false});
 const ctx=new ImportContext(save,save.maps[0]!,conversion.world,new ImportNotes(),false);
 for(const [source,id] of conversion.thingIds)ctx.thingIds.set(source,id);
 return ctx;
}
const thing=(xml:string)=>readThing(parseXml(xml));
const free=(ctx:ImportContext)=>{const w=ctx.w;return w.tiles.map((_,i)=>({x:i%w.width,z:Math.floor(i/w.width)}))
 .find(c=>!shelfAt(w,c)&&!groundPilesAt(w,c).length&&groundCapacity(w,c,'wood')>=1)!;};
const TAG=/<\/?(?:color|b|i|size|material)\b|<quad\b|\(\*|\(\//i;

describe('Core TaggedString text in imported saves (schema 580)',()=>{
 it('keeps only the visible text of Core markers and resolved rich-text tags',()=>{
  expect(plainCoreText("<color=#D09B61FF>Billy 'L'Ancien' Lozly</color>")).toBe("Billy 'L'Ancien' Lozly");
  expect(plainCoreText('(*Name)Ada(/Name) a <b>gagné</b> <i>vraiment</i> <size=24>gros</size><material=2>.</material>')).toBe('Ada a gagné vraiment gros.');
  expect(plainCoreText('<COLOR=#FF0000>rouge</COLOR> <quad material=1 size=20 x=0.1 y=0.1 width=0.5 height=0.5>')).toBe('rouge ');
  expect(plainCoreText('ligne 1\r\nligne 2\rligne 3')).toBe('ligne 1\nligne 2\nligne 3');
  // Ordinary angle brackets are text, not tags.
  expect(plainCoreText('Je <3 les baies, a<b et <br> restent')).toBe('Je <3 les baies, a<b et <br> restent');
  expect(plainCoreText('')).toBe('');
 });
 it('imports a coloured signature, a coloured book title and tagged archived letters as visible text',()=>{
  const ctx=context(),owner={type:'ground' as const,...free(ctx)};
  const packed=placeRwsPacked(ctx,thing('<thing Class="MinifiedThing"><def>MinifiedThing</def><id>BoxArt580</id><innerContainer><innerList><li Class="Building"><def>SculptureSmall</def><id>Art580</id><stuff>WoodLog</stuff><quality>Excellent</quality><title>&lt;b&gt;Un passage&lt;/b&gt;</title><authorName>&lt;color=#D09B61FF&gt;Alma Rivière&lt;/color&gt;</authorName></li></innerList></innerContainer></thing>'),owner);
  expect(packed?.building.art?.inscription391).toEqual({title:'Un passage',author:'Alma Rivière'});
  const empty=placeRwsPacked(ctx,thing('<thing Class="MinifiedThing"><def>MinifiedThing</def><id>BoxArt581</id><innerContainer><innerList><li Class="Building"><def>SculptureSmall</def><id>Art581</id><stuff>WoodLog</stuff><quality>Excellent</quality><title>Seul</title><authorName>&lt;color=#D09B61FF&gt;&lt;/color&gt;</authorName></li></innerList></innerContainer></thing>'),{type:'ground' as const,...free(ctx)});
  expect(empty?.building.art?.inscription391).toEqual({title:'Seul'});
  const book=placeRwsMaterial(ctx,thing('<thing Class="Book"><def>Novel</def><id>Novel580</id><quality>Good</quality><title>&lt;i&gt;La mer&lt;/i&gt;</title><authorName>&lt;color=#FFFFFFFF&gt;Iris&lt;/color&gt;</authorName><descriptionFlavor>(*Name)Iris(/Name) écrit.</descriptionFlavor><joyFactor>1</joyFactor></thing>'),{type:'ground' as const,...free(ctx)});
  expect(book?.book).toMatchObject({title:'La mer',author:'Iris',description:'Iris écrit.'});
  const source=fixture.replace('</tickManager>','</tickManager><history><archive><archivables>'
   +'<li Class="Message"><ID>42</ID><text>&lt;color=#D09B61FF&gt;Billy&lt;/color&gt; est arrivé</text><startingTick>123450</startingTick></li>'
   +'<li Class="ChoiceLetter"><def>NeutralEvent</def><ID>43</ID><label>(*Name)Ada(/Name) &lt;b&gt;rejoint&lt;/b&gt;</label><text>Ligne 1\r\n&lt;i&gt;Ligne 2&lt;/i&gt;</text><arrivalTick>123460</arrivalTick></li>'
   +'</archivables></archive></history>');
  const w=convertRwsSave(readRwsSave(source),{planet:false}).world;
  const archive=JSON.stringify(w.letters352?.archive??[]);
  expect(archive).toContain('Billy est arrivé');
  const letter=(w.letters352?.archive??[]).find(e=>JSON.stringify(e).includes('Ada rejoint'));
  expect(JSON.stringify(letter)).toContain(JSON.stringify('Ligne 1\nLigne 2').slice(1,-1));
  expect(TAG.test(archive)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 });

 it('derives the Core nickname of an imported human saved without <nick> (NameTriple.Nick) and keeps a native identity',()=>{
  // Core: empty last name -> first, empty first name -> last, else the low bit of
  // HashCombineInt(first, last) over Mono string hashes picks first or last.
  expect(resolveStartingName490('Alma',undefined,'')?.nick).toBe('Alma');
  expect(resolveStartingName490('','',' Rivière')?.nick).toBe('Rivière');
  const derived=resolveStartingName490('Mule','','Iñoabrucoña')!.nick;
  expect(['Mule','Iñoabrucoña']).toContain(derived);
  const source=fixture.replace('<first>Alma</first><nick>Fourmi</nick><last>Rivière</last>','<first>Mule</first><last>Iñoabrucoña</last>');
  expect(source).not.toBe(fixture);
  const conversion=convertRwsSave(readRwsSave(source),{planet:false}),w=conversion.world;
  const p=w.pawns.find(pawn=>pawn.nativeHuman?.name.first==='Mule')!;
  expect(p.nativeHuman?.name).toEqual({first:'Mule',last:'Iñoabrucoña',nick:derived,nickSet:false});
  expect(p.name).toBe('Mule Iñoabrucoña');
  expect(validateWorld(w)).toEqual([]);
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
 });
});
