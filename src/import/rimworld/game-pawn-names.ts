import {unityTextAsset} from './game-grammar.ts';
import {linesFromString} from '../../sim/verse-text.ts';
import {freezeStartingNameBank,validStartingNameBank,type StartingNameBank} from '../../sim/starting-name-bank.ts';
import {readGameSolidContent490} from './game-solid-bios-487.ts';

/** Six Unity TextAssets, read in memory from the chosen installation. A
 * partial bank cannot replace the chooser's own default names. Duplicated
 * source entries retain their original selection probability. */
export function readGameStartingNames(resources:Uint8Array):StartingNameBank|undefined {
 const keys={firstMale:'First_Male',firstFemale:'First_Female',nickMale:'Nick_Male',nickFemale:'Nick_Female',nickUnisex:'Nick_Unisex',last:'Last'} as const;
 const lists:Partial<Record<keyof typeof keys,readonly string[]>>={};
 for(const [key,asset] of Object.entries(keys)){
  const text=unityTextAsset(resources,asset);if(text===undefined)return;
  lists[key as keyof typeof keys]=linesFromString(text);
 }
 if(!validStartingNameBank(lists))return;
 const solidContent=readGameSolidContent490(resources),bank=solidContent?{...lists,...solidContent}:lists;
 return freezeStartingNameBank(validStartingNameBank(bank)?bank:lists);
}
