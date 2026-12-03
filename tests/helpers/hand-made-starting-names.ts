import type {StartingNameBank} from '../../src/sim/starting-name-bank';

/** Invented names and a tiny synthetic Unity TextAsset stream. */
export const handMadeStartingNames=():StartingNameBank=>({
 firstMale:Array.from({length:16},(_,i)=>'Varo'+i),
 firstFemale:Array.from({length:16},(_,i)=>'Lumi'+i),
 nickMale:['Orin','Tako'],nickFemale:['Nela','Mori'],nickUnisex:['Vex','Toli'],
 last:Array.from({length:24},(_,i)=>'Farn'+i),
});
export function handMadeNameAssets(bank:StartingNameBank=handMadeStartingNames(),skip?:keyof StartingNameBank):Uint8Array {
 const labels={firstMale:'First_Male',firstFemale:'First_Female',nickMale:'Nick_Male',nickFemale:'Nick_Female',nickUnisex:'Nick_Unisex',last:'Last'} as const;
 const encoder=new TextEncoder(),parts:Uint8Array[]=[new Uint8Array([19,4,0,9])];
 for(const [key,label] of Object.entries(labels)){
  if(key===skip)continue;
  const name=encoder.encode(label),body=encoder.encode('\uFEFF'+bank[key as keyof StartingNameBank].join('\n')+'\n');
  const padded=(name.length+3)&~3,part=new Uint8Array(8+padded+body.length),view=new DataView(part.buffer);
  view.setInt32(0,name.length,true);part.set(name,4);view.setInt32(4+padded,body.length,true);part.set(body,8+padded);parts.push(part);
 }
 const result=new Uint8Array(parts.reduce((sum,part)=>sum+part.length,0));let offset=0;
 for(const part of parts){result.set(part,offset);offset+=part.length;}
 return result;
}
