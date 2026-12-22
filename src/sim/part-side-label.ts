/** « gauche » and « droit » after the name of a body part, in its gender. The
 * side of a part goes by its first word: a paw is « avant droite » when it is a
 * « patte », « avant droit » when it is a « pied ». */
const FEMININE_PART=/^(?:Antenne|Aile|Clavicule|Corne|Côte|Défense|Griffe|Jambe|Lame|Main|Oreille|Patte|Pince|Épaule)(?= |$)/;
export const sidedPart=(name:string,side:string|null|undefined):string=>side==='left'?`${name} gauche`:side==='right'?`${name} ${FEMININE_PART.test(name)?'droite':'droit'}`:name;
