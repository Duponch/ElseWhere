import type {BodyPart,TermitePartId612} from './body-definition.ts';
import {CENTIPEDE_BURNER_428} from './centipede-burner-428.ts';

/** Schema 612: Core 1.6.4871 Mech_CentipedeBlaster, Mech_CentipedeGunner and
 * Mech_Termite (Races_Mechanoid.xml, PawnKinds_Breach.xml). A save names them
 * only from this schema on. */
export const MECH_DEFENDERS_SCHEMA_612=612;
export type CentipedeKind612='centipede-burner'|'centipede-blaster'|'centipede-gunner';
export type HeavyMechKind612=CentipedeKind612|'termite';
export const isCentipede612=(kind:unknown):kind is CentipedeKind612=>kind==='centipede-burner'||kind==='centipede-blaster'||kind==='centipede-gunner';
/** Races whose butcherProducts are Steel 30 and Plasteel 10. */
export const isHeavyMech612=(kind:unknown):kind is HeavyMechKind612=>isCentipede612(kind)||kind==='termite';
export const isMechKind612=(kind:unknown):kind is 'centipede-blaster'|'centipede-gunner'|'termite'=>kind==='centipede-blaster'||kind==='centipede-gunner'||kind==='termite';
/** Schema 612: corpses of the centipede blaster, centipede gunner and termite. */
export const MECH_CORPSE_ITEMS_612=['centipede-blaster-corpse','centipede-gunner-corpse','termite-corpse'] as const;
export const isMechCorpseItem612=(item:unknown):boolean=>MECH_CORPSE_ITEMS_612.some(i=>i===item);
/** Core race ThingDef of each local mechanical kind. */
export const MECH_THING_DEF_612=Object.freeze({scyther:'Mech_Scyther',lancer:'Mech_Lancer',pikeman:'Mech_Pikeman','centipede-burner':'Mech_CentipedeBurner',
 'centipede-blaster':'Mech_CentipedeBlaster','centipede-gunner':'Mech_CentipedeGunner',termite:'Mech_Termite'} as const);
/** First schema able to name each Core mechanical race. */
export const mechKindSchema612=(kind:string):number=>kind==='scyther'?194:kind==='lancer'||kind==='pikeman'?197:kind==='centipede-burner'?428:612;

/** MechCentipede: the three centipedes share their race statistics and the
 * MechanicalCentipede BodyDef. Only the PawnKind weapon tag differs. */
export const CENTIPEDE_BLASTER_612=Object.freeze({...CENTIPEDE_BURNER_428,mechKind:'centipede-blaster' as const,label:'Mille-pattes blaster'});
export const CENTIPEDE_GUNNER_612=Object.freeze({...CENTIPEDE_BURNER_428,mechKind:'centipede-gunner' as const,label:'Mille-pattes mitrailleur'});
/** Mech_Termite: MoveSpeed 2.1, armor 0.56/0.22/2, baseBodySize 1.6 (mass
 * 60 × 1.6), baseHealthScale 2.16; Mech_Termite_Breach combatPower 110. */
export const TERMITE_612=Object.freeze({
 mechKind:'termite' as const,label:'Termite',bodySize:1.6,healthScale:2.16,moveSpeed:2.1,mass:96,combatPower:110,psychicSensitivity:.75,
 armor:Object.freeze({sharp:.56,blunt:.22,heat:2}),headPart:'termite-head' as const,
});
/** MechanicalTermite pre-order: three rings, the head on the first one, a
 * single fluid reprocessor in the third ring. */
export const TERMITE_BODY_612:readonly BodyPart[]=(()=>{
 const parts:BodyPart[]=[];
 const add=(suffix:string,label:string,parent:string|null,hp:number,coverage:number,inside=false,height:BodyPart['height']='middle')=>{
  parts.push(Object.freeze({id:`termite-${suffix}` as TermitePartId612,label,parent:parent===null?null:`termite-${parent}` as TermitePartId612,
   hp:Math.ceil(Math.fround(Math.fround(hp)*Math.fround(TERMITE_612.healthScale))),coverage,depth:inside?'inside':'outside',height,groups:Object.freeze([]),destroyable:true,conceptual:false}));
 };
 add('thorax','Premier anneau',null,50,1);
 add('head','Tête','thorax',30,.15,false,'top');
 add('brain','Cerveau mécanique','head',10,.05,true,'top');
 for(const side of ['left','right'])add(`${side}-sight-sensor`,`Capteur visuel ${side==='left'?'gauche':'droit'}`,'head',10,.08,false,'top');
 for(const side of ['left','right'])add(`${side}-hearing-sensor`,`Capteur auditif ${side==='left'?'gauche':'droit'}`,'head',10,.08,false,'top');
 add('smell-sensor','Capteur olfactif','head',10,.08,false,'top');
 add('ring-2','Deuxième anneau','thorax',40,.71);
 add('reactor','Réacteur','ring-2',20,.05,true);
 add('ring-3','Troisième anneau','ring-2',35,.8);
 add('fluid-reprocessor','Filtre de fluide','ring-3',15,.05,true);
 return Object.freeze(parts);
})();
