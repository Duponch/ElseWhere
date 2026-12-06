import * as THREE from 'three/webgpu';

/** View test for a mesh whose instances are placed by its own vertex program.
 * Three cannot bound such a mesh, so these batches were submitted to every
 * pass. Three r186 asks `intersectsFrustum` once per pass with that pass's
 * frustum (the view, then the shadow map): the mesh is submitted when one
 * instance at least may touch it. A pass that sets `frustumCulled=false`
 * (program compilation, shadow preparation) still submits it. */
export interface InstanceViewReader {
  /** Instances drawn now. Called once before the instances of a test are read. */
  count():number;
  /** A sphere holding everything instance `index` can draw; false when it draws nothing. */
  bounds(index:number,target:THREE.Sphere):boolean;
}

const counters={tests:0,kept:0,culled:0,instanceReads:0};
export function instanceViewCullingMetrics():Readonly<typeof counters>{return{...counters};}

export function cullByInstanceBounds(mesh:THREE.Mesh,reader:InstanceViewReader):void{
  const sphere=new THREE.Sphere();
  mesh.frustumCulled=true;
  mesh.intersectsFrustum=function(frustum:THREE.Frustum|THREE.FrustumArray):boolean{
    counters.tests++;
    // An array camera tests each of its views with its own arguments: keep the batch.
    if(!(frustum instanceof THREE.Frustum)){counters.kept++;return true;}
    for(let i=0,n=reader.count();i<n;i++){
      counters.instanceReads++;
      if(reader.bounds(i,sphere)&&frustum.intersectsSphere(sphere)){counters.kept++;return true;}
    }
    counters.culled++;return false;
  };
}

/** Farthest bind-space vertex from the rig root: no rotation about the root moves a vertex beyond it. */
export function bindRadius(position:THREE.BufferAttribute|THREE.InterleavedBufferAttribute):number{
  let furthest=0;
  for(let i=0;i<position.count;i++){const x=position.getX(i),y=position.getY(i),z=position.getZ(i),d=x*x+y*y+z*z;if(d>furthest)furthest=d;}
  return Math.sqrt(furthest);
}

type Stream=THREE.BufferAttribute|THREE.InterleavedBufferAttribute|undefined;
/** The instance streams shared by the actor rigs: `aFrom`/`aTo` are the two
 * ends of the confirmed edge the body travels, `aCorpseFrom`/`aCorpseTo` the
 * two anchors of a body handed over while `aCorpseHandoff` is set, `aScale`
 * the growth of the body. The sphere holds the body at both ends and at both
 * anchors: twice the bind radius covers a part turned about a pivot inside
 * the body (a lowered head, a body rolled on its side or lifted on a
 * shoulder), `margin` the gestures added by the program (recoil, gait,
 * strokes). Geometry is read at each test: a grown rig replaces it. */
export function actorEdgeBounds(geometry:()=>THREE.InstancedBufferGeometry,radius:number,margin=2):InstanceViewReader{
  let from:Stream,to:Stream,scale:Stream,handoff:Stream,handoffFrom:Stream,handoffTo:Stream;
  return{
    count(){
      const g=geometry(),n=g.instanceCount;
      from=g.getAttribute('aFrom');to=g.getAttribute('aTo');scale=g.getAttribute('aScale');handoff=g.getAttribute('aCorpseHandoff');handoffFrom=g.getAttribute('aCorpseFrom');handoffTo=g.getAttribute('aCorpseTo');
      return from&&to&&Number.isFinite(n)?Math.min(n,from.count,to.count):0;
    },
    bounds(i,target){
      const ax=from!.getX(i),ay=from!.getY(i),az=from!.getZ(i),bx=to!.getX(i),by=to!.getY(i),bz=to!.getZ(i);
      let minX=Math.min(ax,bx),maxX=Math.max(ax,bx),minY=Math.min(ay,by),maxY=Math.max(ay,by),minZ=Math.min(az,bz),maxZ=Math.max(az,bz);
      if(handoff&&handoffFrom&&handoffTo&&(handoff.getX(i)!==0||handoff.getY(i)!==0))for(const anchor of [handoffFrom,handoffTo]){
        const x=anchor.getX(i),y=anchor.getY(i),z=anchor.getZ(i);
        if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;if(z<minZ)minZ=z;if(z>maxZ)maxZ=z;
      }
      const growth=scale?Math.max(1,scale.getX(i)):1,dx=maxX-minX,dy=maxY-minY,dz=maxZ-minZ;
      target.center.set((minX+maxX)/2,(minY+maxY)/2,(minZ+maxZ)/2);
      target.radius=Math.sqrt(dx*dx+dy*dy+dz*dz)/2+2*radius*growth+margin;
      return true;
    },
  };
}
