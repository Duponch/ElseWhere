import * as THREE from 'three/webgpu';
import {bestiaryPaintProfile} from './reference-profiles';
import {createBestiaryReference} from './bestiary-reference.literal';
import {createBestiaryPresentation} from './bestiary-presentation';
import {createBestiaryAdaptations,BESTIARY_ADAPTATION_MANIFEST,type BestiaryAdaptationId} from './bestiary-adaptations';
import {BESTIARY_NEW_SPECIES,compileBestiaryAnimalBody,type CompiledBestiaryBody} from './bestiary-geometry';
import type {BestiaryFactory,BestiaryGroup,RegisterMaterial} from './bestiary-types';
import type {CompiledAnimalCargoBack} from './animal-cargo-back';
import {applySpeciesCoat} from './species-coats';
import {hasInsectoidSilhouette,refineInsectoidSilhouette} from './animal-silhouette';
import {extendAnimalNeck} from './animal-silhouette-neck';
import {currentAssetSet} from '../asset-set';
import {buildKitAnimal,KIT_ANIMAL_SPECIES} from '../new-assets/animal-kit';

export interface OrigamiAnimalReferenceInfo {
 readonly kind:'existing-reference'|'new-reference'|'explicit-adaptation';
 readonly status:'reference'|'origami';readonly referenceId:string;readonly sourceKey:string;
 readonly parent?:string;readonly variant?:string;readonly changes:readonly string[];readonly sourceSha256?:string;
}
const SOURCE_SHA='2f64fb66c94e4fc92262ed73d8021c1ee8f88ebac5f21f14303223e0990a86ed';
const adaptationIds=Object.keys(BESTIARY_ADAPTATION_MANIFEST.species) as BestiaryAdaptationId[];
export const BESTIARY_ANIMAL_SPECIES:readonly string[]=Object.freeze([...Object.keys(BESTIARY_NEW_SPECIES),...adaptationIds]);
const information=new Map<string,OrigamiAnimalReferenceInfo>();
for(const [species,referenceId]of Object.entries(BESTIARY_NEW_SPECIES))information.set(species,Object.freeze({kind:'new-reference',status:'reference',referenceId,sourceKey:`best46:${referenceId}`,sourceSha256:SOURCE_SHA,
 changes:Object.freeze(['Présentation adaptée : yeux sur les faces, joints et détails autorisés ; recette canonique conservée.'])}));
for(const species of adaptationIds){const descriptor=BESTIARY_ADAPTATION_MANIFEST.species[species];information.set(species,Object.freeze({kind:'explicit-adaptation',status:'origami',referenceId:species,sourceKey:`best46:${descriptor.parent}`,parent:descriptor.parent,variant:species,sourceSha256:SOURCE_SHA,changes:descriptor.changes}));}
const KIT_INFO:OrigamiAnimalReferenceInfo=Object.freeze({kind:'new-reference',status:'origami',referenceId:'new-assets-kit',sourceKey:'new-assets:animal-kit',changes:Object.freeze(['Nouveau modèle : kit d’animaux d’après la page de référence du 5 décembre.'])});
export function bestiaryAnimalReferenceInfo(species:string):OrigamiAnimalReferenceInfo|undefined{return currentAssetSet()==='new'&&KIT_ANIMAL_SPECIES.has(species)?KIT_INFO:information.get(species);}

let factories:{canonical:BestiaryFactory;presentation:BestiaryFactory;adapted:BestiaryFactory}|undefined;
function sourceFactories():NonNullable<typeof factories>{
 if(factories)return factories;
 const register:RegisterMaterial=(key,config)=>{
  const material=new THREE.MeshBasicMaterial({color:config.baseColor});
  material.userData.referencePaintIndex=bestiaryPaintProfile(key);
  material.userData.referencePaintProfileKey=`best46:${key}`;return material;
 };
 const canonical=createBestiaryReference(THREE,register),presentation=createBestiaryPresentation(THREE,undefined,undefined,canonical);
 factories={canonical,presentation,adapted:createBestiaryAdaptations(THREE,undefined,undefined,presentation)};return factories;
}
export function buildBestiaryAnimal(species:string,presentation=true):BestiaryGroup|undefined {
 // The new asset set's animal, from the kit, for every species it knows.
 if(currentAssetSet()==='new'){const kit=buildKitAnimal(species);if(kit)return kit;}
 if(!information.has(species))return;
 const sources=sourceFactories(),reference=BESTIARY_NEW_SPECIES[species];
 const root=reference?(presentation?sources.presentation:sources.canonical).build(reference):sources.adapted.build(species);
 if(presentation){
  applySpeciesCoat(species,root);
  if(hasInsectoidSilhouette(species))refineInsectoidSilhouette(species,root);
  else extendAnimalNeck(species,root);
 }
 return root;
}

type CompiledBody=CompiledBestiaryBody;
/** The two model sets keep separate compiled templates. */
const cacheKey=(species:string,presentation:boolean)=>`${currentAssetSet()==='new'&&KIT_ANIMAL_SPECIES.has(species)?'kit:':''}${species}:${presentation?'presentation':'canonical'}`;
const compiled=new Map<string,CompiledBody>();
/** A metadata view only: all immutable body/index attributes keep their source
 * identities. Remove a template-only backlink without touching any older body
 * view or runtime companion that may still belong to a live renderer. */
function detachedBodyView(source:THREE.InstancedBufferGeometry):THREE.InstancedBufferGeometry {
 const body=new THREE.InstancedBufferGeometry();
 for(const [name,attribute]of Object.entries(source.attributes))body.setAttribute(name,attribute);
 if(source.index)body.setIndex(source.index);
 body.setDrawRange(source.drawRange.start,source.drawRange.count);for(const group of source.groups)body.addGroup(group.start,group.count,group.materialIndex);
 body.boundingBox=source.boundingBox?.clone()??null;body.boundingSphere=source.boundingSphere?.clone()??null;
 body.instanceCount=source.instanceCount;body.userData={...source.userData};delete body.userData.origamiWear;
 return body;
}
function cached(species:string,presentation:boolean,includeWear=true):CompiledBody|undefined {
 const key=cacheKey(species,presentation),other=compiled.get(key);
 if(other&&(!includeWear||other.wear)){
  if(!includeWear&&other.wear){const bodyOnly={body:other.body,receipt:other.receipt};compiled.set(key,bodyOnly);return bodyOnly;}
  return other;
 }
 const root=buildBestiaryAnimal(species,presentation);if(!root)return;
 try{
  // The compiler writes metadata even when it borrows body arrays. Give it an
  // independent view so a concurrent old runtime/template remains untouched.
  const result=compileBestiaryAnimalBody(species,root,material=>{
   const profile:unknown=material.userData.referencePaintIndex;if(typeof profile!=='number')throw Error('Unregistered bestiary paint profile');return profile;
  },includeWear,other?detachedBodyView(other.body):undefined);
  // New positive compilations attach their source wear in userData. A cache
  // body must never keep that hidden ownership after switching the recipe off.
  const next=Object.hasOwn(result.body.userData,'origamiWear')?{...result,body:detachedBodyView(result.body)}:result;
  compiled.set(key,next);return next;
 }finally{root.traverse(object=>{if(object instanceof THREE.Mesh)object.geometry.dispose();});}
}
/** New attribute views share immutable compiled CPU arrays. Mutable wear gets
 * its own interleaved positions, exactly like the earlier reference path. No
 * brush graph is retained: SpeciesRig owns its single actual ribbon geometry. */
function instantiate(source:THREE.InstancedBufferGeometry,mutable=false):THREE.InstancedBufferGeometry {
 const geometry=new THREE.InstancedBufferGeometry(),buffers=new Map<THREE.InterleavedBuffer,THREE.InterleavedBuffer>();
 for(const [name,attribute]of Object.entries(source.attributes)){
  if(attribute instanceof THREE.InterleavedBufferAttribute){
   let buffer=buffers.get(attribute.data);if(!buffer){buffer=new THREE.InterleavedBuffer(mutable?attribute.data.array.slice():attribute.data.array,attribute.data.stride);buffers.set(attribute.data,buffer);}
   geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,attribute.itemSize,attribute.offset,attribute.normalized));
  }else geometry.setAttribute(name,new THREE.BufferAttribute(attribute.array,attribute.itemSize,attribute.normalized));
 }
 geometry.userData={...source.userData};geometry.instanceCount=0;return geometry;
}
/** includeWear defaults true; zero has no compiled or instantiated wear data. */
export function bestiaryAnimalGeometry(capacity:number,species:string,presentation=true,includeWear=true):THREE.InstancedBufferGeometry|undefined {
 const template=cached(species,presentation,includeWear);if(!template)return;
 const geometry=instantiate(template.body),wear=template.wear?instantiate(template.wear,true):undefined,instances=new THREE.InstancedInterleavedBuffer(new Float32Array(capacity*33),33).setUsage(THREE.StaticDrawUsage);
 // A zero template may borrow a positive body whose canonical userData points
 // at its wear. Never copy that borrowed companion into the zero runtime view.
 if(!wear)delete geometry.userData.origamiWear;
 for(const [name,size,offset]of [['aFrom',4,0],['aTo',4,4],['aTravel',4,8],['aAnimal',4,12],['aScale',1,16],['aBodyBlood',1,17],['aAbsent',1,18],['aCarrier',4,19],['aCorpseHandoff',2,23],['aCorpseFrom',4,25],['aCorpseTo',4,29],['aBiology',3,16]] as const){
  const attribute=new THREE.InterleavedBufferAttribute(instances,size,offset);geometry.setAttribute(name,attribute);wear?.setAttribute(name,attribute);
 }
 if(wear)geometry.userData.origamiWear=wear;geometry.userData.origamiReferenceInfo=bestiaryAnimalReferenceInfo(species);return geometry;
}
function metadataTemplate(species:string):CompiledBody|undefined{return compiled.get(cacheKey(species,true))??cached(species,true,false);}
/** Nominal dedicated cache buffers only; live runtimes retain their own aliases
 * until their ordinary disposal. This read never creates a source template. */
export function bestiaryAnimalCachedWearBytes(species:string,presentation=true):number {
 const entry=compiled.get(cacheKey(species,presentation)),buffers=new Set<ArrayBufferLike>();
 for(const geometry of [entry?.wear,entry?.body.userData.origamiWear as THREE.InstancedBufferGeometry|undefined])if(geometry){
  for(const attribute of Object.values(geometry.attributes))buffers.add((attribute instanceof THREE.InterleavedBufferAttribute?attribute.data.array:attribute.array).buffer);
  for(const key of ['referenceWearBasePositions','referenceWearExpandDirections']){const array=geometry.userData[key] as Float32Array|undefined;if(array)buffers.add(array.buffer);}
 }
 return [...buffers].reduce((sum,buffer)=>sum+buffer.byteLength,0);
}
export function bestiaryAnimalBodyCenter(species:string):number|undefined{return metadataTemplate(species)?.body.userData.origamiBodyCenter;}
/** Borrow the eight immutable numbers from the presentation template. This
 * follows its existing lazy compile cache; it never instantiates actor buffers. */
export function bestiaryAnimalCargoBack(species:string):CompiledAnimalCargoBack|undefined{return metadataTemplate(species)?.body.userData.origamiCargoBack;}
/** Shared read-only source corners for first adoption of each cargo variant. */
export function bestiaryAnimalCargoTorso(species:string):Float32Array|undefined{return metadataTemplate(species)?.body.userData.origamiCargoTorso;}
