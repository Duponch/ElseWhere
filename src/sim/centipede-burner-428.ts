import type {BodyPart,CentipedePartId428} from './body-definition.ts';

/** Core 1.6.4871 MechCentipede / Mech_CentipedeBurner, factual constants. */
export const CENTIPEDE_BURNER_428=Object.freeze({
 mechKind:'centipede-burner' as const,label:'Mille-pattes incendiaire',bodySize:3,healthScale:4.32,moveSpeed:1.9,mass:180,combatPower:400,psychicSensitivity:.75,
 armor:Object.freeze({sharp:.72,blunt:.22,heat:2}),headPart:'centipede-burner-head' as const,
});
/** Core BodyDef pre-order, including the two separately owned fluid filters. */
export const CENTIPEDE_BODY_428:readonly BodyPart[]=(()=>{
 const parts:BodyPart[]=[];
 const add=(suffix:string,label:string,parent:string|null,hp:number,coverage:number,inside=false,height:BodyPart['height']='middle')=>{
  parts.push(Object.freeze({id:`centipede-burner-${suffix}` as CentipedePartId428,label,parent:parent===null?null:`centipede-burner-${parent}` as CentipedePartId428,
   hp:Math.ceil(Math.fround(Math.fround(hp)*Math.fround(CENTIPEDE_BURNER_428.healthScale))),coverage,depth:inside?'inside':'outside',height,groups:Object.freeze([]),destroyable:true,conceptual:false}));
 };
 add('thorax','Premier anneau',null,45,1);
 add('head','Tête','thorax',30,.15,false,'top');
 add('brain','Cerveau mécanique','head',10,.05,true,'top');
 for(const side of ['left','right'])add(`${side}-sight-sensor`,`Capteur visuel ${side==='left'?'gauche':'droit'}`,'head',10,.08,false,'top');
 for(const side of ['left','right'])add(`${side}-hearing-sensor`,`Capteur auditif ${side==='left'?'gauche':'droit'}`,'head',10,.08,false,'top');
 add('smell-sensor','Capteur olfactif','head',10,.08,false,'top');
 add('ring-2','Deuxième anneau','thorax',40,.71);
 add('reactor','Réacteur','ring-2',20,.05,true);
 add('ring-3','Troisième anneau','ring-2',35,.8);
 add('left-fluid-reprocessor','Premier filtre de fluide','ring-3',15,.05,true);
 add('ring-4','Quatrième anneau','ring-3',30,.75);
 add('right-fluid-reprocessor','Second filtre de fluide','ring-4',15,.06,true);
 add('ring-5','Cinquième anneau','ring-4',25,.66);
 add('ring-6','Sixième anneau','ring-5',20,.5);
 return Object.freeze(parts);
})();
