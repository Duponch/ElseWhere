import {unityTextAsset} from './game-grammar.ts';
import {linesFromString} from '../../sim/verse-text.ts';
import {freezeStartingNameBank,validStartingNameBank,type StartingNameBank} from '../../sim/starting-name-bank.ts';

/** Six Unity TextAssets, read in memory from the chosen installation. A
 * partial bank cannot replace the chooser's own default names. Duplicated
 * source entries retain their original selection probability. */
export function readGameStartingNames(resources:Uint8Array):StartingNameBank|undefined {
 const keys={firstMale:'First_Male',firstFemale:'First_Female',nickMale:'Nick_Male',nickFemale:'Nick_Female',nickUnisex:'Nick_Unisex',last:'Last'} as const;
 const lists:Partial<Record<keyof StartingNameBank,readonly string[]>>={};
 for(const [key,asset] of Object.entries(keys)){
  const text=unityTextAsset(resources,asset);if(text===undefined)return;
  lists[key as keyof StartingNameBank]=linesFromString(text);
 }
 return validStartingNameBank(lists)?freezeStartingNameBank(lists):undefined;
}
