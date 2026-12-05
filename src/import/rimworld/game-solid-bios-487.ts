import {unityTextAsset} from './game-grammar.ts';
import {parseXml,type XmlNode} from './xml.ts';
import {dotNetTrim} from '../../sim/verse-text.ts';
import {hashCombineInt} from '../../sim/verse-rand.ts';
import {monoThingIdHash481} from '../../sim/raid-water-plan-481.ts';
import {CORE_SOLID_BACKSTORY_FACT_LIST_487,CORE_SOLID_BACKSTORY_FACTS_487,isCoreSolidBackstoryId487} from '../../sim/core-solid-backstory-facts-487.ts';
import type {StartingSolidNamePools490} from '../../sim/starting-solid-name-490.ts';
import type {StartingSolidBio487} from '../../sim/starting-name-bank.ts';

interface BioTemplate487 {
 childhood?:string;adulthood?:string;
 gender:StartingSolidBio487['gender'];rare:boolean;pirateKing:boolean;
}
/** Logical ResourceManager order, not physical TextAsset object order.
 * TextAsset names retain their actual case. Names-only entries retain their
 * source order and gender; they never become complete biography candidates. */
const ASSETS_487=[
 {name:'backstories',full:299,names:0},
 {name:'names',full:0,names:16135},
 {name:'Rare',full:9,names:0},
 {name:'Requested',full:0,names:1},
] as const;
const leaf=(node:XmlNode):string=>{
 if(node.children.length)throw Error('Nested SolidBio scalar.');
 return node.text;
};
function boolean487(node:XmlNode):boolean {
 const value=dotNetTrim(leaf(node)).toLowerCase();
 if(value==='true')return true;if(value==='false')return false;
 throw Error('Invalid SolidBio boolean.');
}
function gender487(node:XmlNode):StartingSolidBio487['gender'] {
 // Enum.TryParse is case sensitive; numeric enum spellings are also valid.
 switch(dotNetTrim(leaf(node))){
  case 'Male':case '0':return 'male';
  case 'Female':case '1':return 'female';
  case 'Either':case '2':return 'either';
  default:throw Error('Unsupported SolidBio gender.');
 }
}
function name487(firstValue:string|undefined,nickValue:string|undefined,lastValue:string|undefined):StartingSolidBio487['name'] {
 // NameTriple trims its constructor inputs; ResolveMissingPieces turns a
 // missing first/last into empty strings. An empty explicit nick is unset.
 const first=dotNetTrim(firstValue??''),last=dotNetTrim(lastValue??''),given=dotNetTrim(nickValue??'');
 if(!first&&!last&&!given)throw Error('Missing SolidBio name.');
 // NameTriple.Nick uses Mono string hashes and Gen.HashCombine<int> on the
 // second hash. The generic int overload and HashCombineInt are identical.
 const nick=given||(last===''?first:first===''?last:
  (hashCombineInt(monoThingIdHash481(first),monoThingIdHash481(last))&1)===1?first:last);
 return Object.freeze({first,nick,last,...given?{}:{nickSet515:false}});
}
/** Complete Core 1.6.4871 SolidBio bank, read only from the chosen installation.
 * Incomplete assets, unresolved roles or a different pool return undefined so
 * the caller can retain its established fallback. Nothing here persists names
 * or grants backstories; the chooser owns this optional in-memory bank. */
export function readGameSolidContent490(resources:Uint8Array):Readonly<{solidBios487:readonly StartingSolidBio487[];solidNames490:StartingSolidNamePools490}>|undefined {
 try{
  const result:StartingSolidBio487[]=[],seen=new Set<string>();
  const names:Record<'male'|'female'|'either',StartingSolidBio487['name'][]>= {male:[],female:[],either:[]};
  for(const asset of ASSETS_487){
   const source=unityTextAsset(resources,asset.name);if(source===undefined)return;
   const root=parseXml(source),templates=new Map<string,BioTemplate487>();
   if(root.name!=='PlayerCreatedBios'&&root.name!=='Backstories')return;
   let fullCount=0,nameCount=0;
   for(const node of root.children){
    if(node.name!=='PawnBio')return;
    const parent=node.attrs?.ParentName;
    if(parent!==undefined&&!templates.has(parent))return;
    const bio:BioTemplate487=parent===undefined?{gender:'male',rare:false,pirateKing:false}:{...templates.get(parent)!};
    let first:string|undefined,nick:string|undefined,last:string|undefined;
    const readNamePart=(part:XmlNode,insideName:boolean):void=>{
     switch(part.name.toLowerCase()){
      case 'first':first=leaf(part);return;
      case 'nick':nick=leaf(part);return;
      case 'last':last=leaf(part);return;
      case 'firstint':if(insideName){first=leaf(part);return;}break;
      case 'nickint':if(insideName){nick=leaf(part);return;}break;
      case 'lastint':if(insideName){last=leaf(part);return;}break;
     }
     throw Error('Unsupported SolidBio name field.');
    };
    for(const field of node.children){
     switch(field.name.toLowerCase()){
      case 'name':for(const part of field.children)readNamePart(part,true);break;
      case 'first':case 'nick':case 'last':readNamePart(field,false);break;
      case 'childhood':bio.childhood=leaf(field);break;
      case 'adulthood':bio.adulthood=leaf(field);break;
      case 'gender':bio.gender=gender487(field);break;
      case 'rare':bio.rare=boolean487(field);break;
      case 'pirateking':bio.pirateKing=boolean487(field);break;
      default:return;
     }
    }
    if(node.attrs?.Abstract==='True'){
     const key=node.attrs.Name;if(!key||templates.has(key))return;
     // SolidBioDatabase inherits only these five fields, never a name.
     templates.set(key,bio);continue;
    }
    if(!bio.childhood||!bio.adulthood){names[bio.gender].push(name487(first,nick,last));nameCount++;continue;}
    const childhood=bio.childhood,adulthood=bio.adulthood;
    if(!isCoreSolidBackstoryId487(childhood)||!isCoreSolidBackstoryId487(adulthood)
      ||!CORE_SOLID_BACKSTORY_FACTS_487[childhood].solidBioRoles.includes('childhood')
      ||!CORE_SOLID_BACKSTORY_FACTS_487[adulthood].solidBioRoles.includes('adulthood')
      ||seen.has(childhood)||seen.has(adulthood)||childhood===adulthood)return;
    const name=name487(first,nick,last);
    seen.add(childhood);seen.add(adulthood);fullCount++;
    result.push(Object.freeze({childhood,adulthood,gender:bio.gender,rare:bio.rare,pirateKing:bio.pirateKing,name}));
   }
   if(fullCount!==asset.full||nameCount!==asset.names)return;
  }
  if(result.length!==308||seen.size!==CORE_SOLID_BACKSTORY_FACT_LIST_487.length)return;
  return Object.freeze({solidBios487:Object.freeze(result),solidNames490:Object.freeze({male:Object.freeze(names.male),female:Object.freeze(names.female),either:Object.freeze(names.either)})});
 }catch{
  // Missing or malformed optional installation data cannot replace a bank.
  // No diagnostic includes a native name or text from the installed assets.
  return undefined;
 }
}

/** Historical biography-only callers do not own a mutable name pool. */
export function readGameSolidBios487(resources:Uint8Array):readonly StartingSolidBio487[]|undefined {
 return readGameSolidContent490(resources)?.solidBios487;
}
