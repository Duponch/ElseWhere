import * as THREE from 'three/webgpu';
import {connectedAnimalLoft} from './animal-presentation';
import {findReferenceSurface, referenceSurfaceHit} from './bestiary-presentation';
import {animalHeadProfiles, animalTorsoProfiles} from './animal-silhouette-profiles';
import {animalMesh, animalSectionMesh, removeAnimalMesh, sculptAnimalPart, sculptAnimalWing, type AnimalMesh, type AnimalProfile} from './animal-sculpt';

const skullNames = new Set(['cranium','skull','headBox','headMesh']);
const maneFusedIntoTorso = new Set(['red-fox','fennec-fox','arctic-fox','timber-wolf','arctic-wolf']);
const birds = new Set(['ostrich','emu','cassowary','turkey','duck']);
const heavyFeet = new Set(['elephant','rhinoceros','megasloth','grizzly-bear','polar-bear']);
const slopedNecks = new Set(['horse','donkey','alpaca','elk','caribou','deer','thrumbo']);
const muzzle: AnimalProfile = [[0,0,1,1],[1,.10,.78,.68]];
const shortMuzzle: AnimalProfile = [[0,.03,1,1],[1,.14,.84,.88]];
const neck: AnimalProfile = [[0,0,1,1],[.51,.14,.83,.80],[1,.18,.73,.69]];
const slopedNeck: AnimalProfile = [[0,0,1,1],[1,.38,.92,.69]];
const tailEnd: AnimalProfile = [[0,.08,.92,.67],[1,.20,.81,.88]];
const ear: AnimalProfile = [[0,0,.94,1],[.54,.06,1,.88],[1,.28,.73,.65]];
const fold: AnimalProfile = [[0,0,1,1],[1,.18,.79,.70]];

const role = (mesh: THREE.Object3D) => String(mesh.userData.referenceAnatomyRole ?? mesh.name);
const sizeOf = (mesh: AnimalMesh) => {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox!.getSize(new THREE.Vector3());
};

/** Put the upper ring inside the sculpted ribs. The group and the native
 * bind point stay where the pose expects them, even for single-mesh limbs. */
function shoulderInTorso(trunk: AnimalMesh, limb: THREE.Object3D, height: number): THREE.Vector3 {
  const anchor=trunk.worldToLocal(limb.localToWorld(new THREE.Vector3(0,height,0)));
  const middle=trunk.geometry.boundingBox!.getCenter(new THREE.Vector3());
  for(const inset of [.13,.26,.40,.61,1]){
    const sample=anchor.clone().lerp(middle,inset);
    const sole=findReferenceSurface(THREE,trunk.geometry,1,-1,sample);
    if(!sole)continue;
    const back=referenceSurfaceHit(THREE,trunk.geometry,1,1,sample);
    const span=back.point.y-sole.point.y;
    sample.y=THREE.MathUtils.clamp(anchor.y,sole.point.y+.32*span,back.point.y-.22*span);
    return limb.worldToLocal(trunk.localToWorld(sample));
  }
  throw Error('Animal shoulder has no torso contact');
}

function shapeLeg(leg: THREE.Object3D, species: string, trunk: AnimalMesh): void {
  if (animalMesh(leg)) {
    const size=sizeOf(leg);
    const originalHip=leg.geometry.boundingBox!.max.y;
    const sole=leg.geometry.boundingBox!.min.y;
    const broad = species === 'cassowary' || species === 'ostrich';
    const profile:AnimalProfile=birds.has(species)
      ? [[0,0,1,1],[.49,.25,.85,broad?.80:.68],[1,.13,.93,.93]]
      : [[0,0,1,1],[1,.12,.88,.88]];
    sculptAnimalPart(leg,profile,1,false);
    const shoulder=shoulderInTorso(trunk,leg,originalHip);
    const p=leg.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getY(i)-originalHip)<1e-5){
        p.setXYZ(i,shoulder.x+p.getX(i)*.80,shoulder.y,shoulder.z+p.getZ(i)*.80);
      } else if(birds.has(species)&&Math.abs(p.getY(i)-sole)<1e-5){
        p.setX(i,p.getX(i)*1.22+size.x*.24);
        if(species==='duck')p.setZ(i,p.getZ(i)*1.43);
      }
    }
    leg.geometry.computeVertexNormals();
    leg.geometry.computeBoundingBox();
    leg.userData.referenceBindLocalY=originalHip;
    return;
  }
  const parts = leg.children.filter(animalMesh);
  if (parts.length !== 3 || parts.some(part => part.rotation.x || part.rotation.y || part.rotation.z)) return;
  const [upper, sock, foot] = parts as [AnimalMesh, AnimalMesh, AnimalMesh];
  const upperSize = sizeOf(upper), sockSize = sizeOf(sock);
  const upperBounds = upper.geometry.boundingBox!, sockBounds = sock.geometry.boundingBox!;
  const knee = (upper.position.y + upperBounds.min.y + sock.position.y + sockBounds.max.y) * .5;
  const hip = shoulderInTorso(trunk,leg,upper.position.y + upperBounds.max.y), ankle = sock.position.y + sockBounds.min.y;
  const heavy = heavyFeet.has(species), rear = leg.position.x < 0;
  const offset = (heavy ? -.05 : rear ? -.34 : -.23) * sockSize.x;
  const kneeW = sockSize.x * (heavy ? .97 : .84), kneeD = sockSize.z * (heavy ? .98 : .86);
  const ring = (part: AnimalMesh, x: number, y: number, w: number, d: number, z=0) =>
    ([[-1,-1],[-1,1],[1,1],[1,-1]] as const).map(([a,b]) =>
      [x + a*w*.5 - part.position.x, y - part.position.y, z+b*d*.5 - part.position.z] as const);
  const replace = (part: AnimalMesh, sections: readonly ReturnType<typeof ring>[], caps: readonly [boolean,boolean]) => {
    part.geometry.dispose();
    part.geometry = animalSectionMesh(sections, 1, [0,1], caps);
    part.userData.referenceEdgeAngle = 54;
  };
  replace(upper, [ring(upper,offset,knee,kneeW,kneeD),ring(upper,hip.x,hip.y,upperSize.x*.82,upperSize.z*.80,hip.z)], [false,true]);
  replace(sock, [ring(sock,0,ankle,sockSize.x*.94,sockSize.z*.91),ring(sock,offset,knee,kneeW,kneeD)], [true,false]);
  // The foot retains its own closed surface and independent clinical bit.
  sculptAnimalPart(foot, [[0,0,1,1],[1,.08,.85,.88]], 1, false);
}

function followFace(skull: AnimalMesh, part: AnimalMesh, origin: THREE.Vector3, axis: 0 | 2, side: number): void {
  const hit = referenceSurfaceHit(THREE,skull.geometry,axis,side,origin);
  const clearance = .001, depth = sizeOf(part).z;
  part.position.copy(hit.point).addScaledVector(hit.normal,depth*.5 + clearance);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),hit.normal);
  part.userData.referenceEyeSurface = {point:hit.point.toArray(),normal:hit.normal.toArray(),clearance};
}

function shapeSkull(skull: AnimalMesh, head: THREE.Object3D, profile: AnimalProfile, species: string): void {
  const legacyEyes = head.children.filter(animalMesh).filter(part => part.name === 'eye');
  const eyes = skull.children.filter(animalMesh).filter(part => part.userData.referenceEyeSurface !== undefined);
  const oldSize = sizeOf(skull), center = skull.geometry.boundingBox!.getCenter(new THREE.Vector3());
  // Preserve the planar cheek beneath the raccoon's painted face mask.
  sculptAnimalPart(skull,profile,0, ['pig','elephant','rhinoceros','capybara','cat','hare','snow-hare','cobra'].includes(species));
  for (const part of eyes) {
    const anchor = part.userData.referenceEyeSurface as {point:number[];normal:number[]};
    const normal = new THREE.Vector3().fromArray(anchor.normal);
    const axis = Math.abs(normal.x) > .65 && species === 'monkey' ? 0 : 2;
    const point = new THREE.Vector3().fromArray(anchor.point);
    // Bring the eye towards the brow section as the muzzle narrows.
    if (axis === 2) {
      point.x = center.x + (point.x - center.x) * .70;
      point.y = center.y + (point.y - center.y) * .64;
    }
    followFace(skull,part,point,axis,Math.sign(normal.getComponent(axis)));
  }
  if (legacyEyes.length) {
    skull.updateMatrix();
    const inverse = skull.matrix.clone().invert();
    for (const part of legacyEyes) {
      const side = Math.sign(part.position.z);
      const point = part.position.clone().applyMatrix4(inverse);
      point.x = THREE.MathUtils.clamp(point.x,center.x-oldSize.x*.24,center.x+oldSize.x*.23);
      point.y = THREE.MathUtils.clamp(point.y,center.y-oldSize.y*.14,center.y+oldSize.y*.19);
      const hit = referenceSurfaceHit(THREE,skull.geometry,2,side,point);
      const normal = hit.normal.transformDirection(skull.matrix);
      part.position.copy(hit.point.applyMatrix4(skull.matrix)).addScaledVector(normal,.001);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
    }
  }
  for (const mask of skull.children.filter(animalMesh).filter(part => part.name.startsWith('raccoon-mask-'))) {
    const p = mask.geometry.getAttribute('position'), side = mask.name.endsWith('--1') ? -1 : 1;
    const point = new THREE.Vector3();
    for (let i=0; i<p.count; i++) {
      point.fromBufferAttribute(p,i);
      point.x = center.x + (point.x-center.x)*.83;
      point.y = center.y + (point.y-center.y)*.57;
      const hit = referenceSurfaceHit(THREE,skull.geometry,2,side,point);
      hit.point.addScaledVector(hit.normal,.0005);
      p.setXYZ(i,hit.point.x,hit.point.y,hit.point.z);
    }
    mask.geometry.computeVertexNormals();
  }
}

function joinAngularChain(parts: AnimalMesh[], taper: number): void {
  const [first,...other] = parts;
  const endpoints = parts.map(part => {
    part.updateMatrix();
    sizeOf(part);
    const bounds=part.geometry.boundingBox!;
    return [bounds.min.x,bounds.max.x].map(x => new THREE.Vector3(x,0,0).applyMatrix4(part.matrix));
  });
  const widths=parts.map(part=>sizeOf(part).y);
  const rings = endpoints.map(([point],i) => ({point:point!.toArray(),width:widths[i]!}));
  rings.push({point:endpoints.at(-1)![1]!.toArray(),width:widths.at(-1)!*taper});
  first!.geometry.dispose();
  first!.geometry = connectedAnimalLoft(rings,true);
  first!.position.set(0,0,0);
  first!.rotation.set(0,0,0);
  first!.userData.referenceEdgeAngle=50;
  other.forEach(removeAnimalMesh);
}

/** Single preparation pass for the runtime model. The source fixtures, mesh
 * parents, clinical roles and all limb/head group pivots stay independent
 * of the sculpt. Prefer the existing piece and pigment to a layered detail. */
export function refineAnimalSilhouette(species: string, root: THREE.Group): void {
  const profile = animalTorsoProfiles[species], headProfile = animalHeadProfiles[species];
  if (!profile || !headProfile) throw Error('Missing animal silhouette: '+species);
  const head = root.userData.headGroup as THREE.Group;
  const legs = root.userData.legs as THREE.Object3D[];
  const trunk = root.children.find(animalMesh);
  if (!trunk) throw Error('Missing animal torso: '+species);
  const direct = root.children.filter(animalMesh);
  const bevelTorso = !['grizzly-bear','polar-bear','warg','boomalope','boomrat','deer','gazelle','caribou','elk','ibex','donkey','alpaca','megasloth'].includes(species);
  sculptAnimalPart(trunk,profile,0,bevelTorso);
  trunk.geometry.computeBoundingBox();
  root.updateMatrixWorld(true);
  if (maneFusedIntoTorso.has(species)) {
    for (const mesh of direct.slice(1)) if (mesh.material === trunk.material) removeAnimalMesh(mesh);
  }
  if(species==='tortoise')removeAnimalMesh(direct[1]!);
  for (const part of direct.slice(1)) {
    if (!part.parent || legs.includes(part) || part.name==='haunch') continue;
    const name=role(part);
    if (name.endsWith('-wing')) {
      sculptAnimalWing(part);
      const sample=trunk.worldToLocal(part.getWorldPosition(new THREE.Vector3()));
      const side=Math.sign(sample.z);
      const flank=referenceSurfaceHit(THREE,trunk.geometry,2,side,sample);
      flank.point.z-=side*sizeOf(part).z*.12;
      part.position.copy(root.worldToLocal(trunk.localToWorld(flank.point)));
    } else if (name === 'hump') {
      // The camel's hump has local X vertical after the source rotation.
      sculptAnimalPart(part, [[0,0,1,1],[.63,.20,.80,.70],[1,.43,.61,.25]]);
    } else if(species==='cobra' && part===direct[1]){
      // Continue the raised neck inside the head at its unchanged bind point.
      sculptAnimalPart(part,[[0,0,1,1],[1.06,.47,1.21,.74]],1,false);
    } else if(species==='cobra' && part.geometry.userData.paperCutout){
      const size=sizeOf(part), bottom=part.geometry.boundingBox!.min.y;
      const p=part.geometry.getAttribute('position');
      for(let i=0;i<p.count;i++){
        const y=p.getY(i), at=(y-bottom)/size.y, x=p.getX(i)*(.31+.69*at);
        p.setXYZ(i,x,y,p.getZ(i)+size.z*.80*(1-Math.abs(x)/(.5*size.x)));
      }
      part.geometry.computeVertexNormals();
      part.geometry.computeBoundingBox();
    } else if (name === 'tail') {
      const profile:AnimalProfile=species==='iguana'?[[0,.38,.59,.14],[1,0,1,1]]:tailEnd;
      sculptAnimalPart(part,profile,0,false);
    }
    else if (part.geometry.getAttribute('position').count===36) sculptAnimalPart(part,fold,0,false);
  }
  for (const leg of [...legs,...direct.filter(part=>part.name==='haunch')]) shapeLeg(leg,species,trunk);
  const headParts = head.children.filter(animalMesh);
  const skull = headParts.find(part=>role(part)==='head' || skullNames.has(part.name))
    ??headParts.find(part=>part.name==='muzzle') ?? headParts[0];
  if (!skull) throw Error('Missing animal skull: '+species);
  shapeSkull(skull,head,headProfile,species);
  for (const part of headParts) {
    if (part===skull) continue;
    const name=role(part);
    if (name === 'neck') {
      const sloped=slopedNecks.has(species);
      sculptAnimalPart(part,sloped?slopedNeck:neck,1,sloped);
    }
    else if (name === 'jaw' || name === 'muzzle' || part.name === 'snout') {
      sculptAnimalPart(part, ['pig','cat','monkey','grizzly-bear','labrador-retriever'].includes(species)?shortMuzzle:muzzle,0,false);
    } else if (name === 'beak') {
      sculptAnimalPart(part,species==='duck'?[[0,.01,.92,.79],[.55,0,1,1],[1,.17,.83,.70]]:[[0,0,1,1],[1,.36,.63,.45]],0,false);
    } else if (name === 'beard' || name === 'neckRuff') sculptAnimalPart(part,fold,1,false);
  }
  // Legacy ears with inset paper, carved horns, wing-cover seams and other
  // purpose-built details keep their authored contour and attachment.
  head.traverse(part=>{
    if (!animalMesh(part)) return;
    const name=part.name;
    if (name.endsWith('-ear-added') || name==='topknot') sculptAnimalPart(part,ear,1,false);
    else if((name==='ear'||/^(left|right)-ear$/.test(role(part))) && part.geometry.getAttribute('position').count===36 && !part.children.length){
      sculptAnimalPart(part,[[0,0,1,1],[1,.24,.80,.60]],1,false);
    }
    // The inset ear patch must remain above the new outer fold.
    if (name.endsWith('-ear-added')) {
      for (const inner of part.children.filter(animalMesh)) inner.scale.set(.79,.97,1);
    }
  });
  if(species==='goat')for(const side of [-1,1]){
    const horns=headParts.filter(part=>part.name.startsWith('horn-')&&Math.sign(part.position.z)===side);
    joinAngularChain(horns,0);
  }
  const tail = root.userData.tailGroup as THREE.Group | undefined;
  const tailParts = tail?.children.filter(animalMesh) ?? [];
  if (tailParts.length>1&&['pig','cat','rat','monkey','goat'].includes(species))joinAngularChain(tailParts,.48);
  else {
    for (const part of tailParts) {
      if (part.geometry.getAttribute('position').count !== 36 || part.name.includes('band') || part.children.length) continue;
      const size=sizeOf(part);
      sculptAnimalPart(part,tailEnd,size.y>size.x?1:0,false);
    }
  }
}
