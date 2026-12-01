import { BufferGeometry, Float32BufferAttribute } from 'three/webgpu';

/** Eight flat side charts and two caps. Each chart shares its actual corners;
 * the caps need neither an interpolated centre nor an extra seam vertex. */
export function createTurretCastGeometry():BufferGeometry {
  const sides=8,step=2*Math.PI/sides;
  const ring=Array.from({length:sides},(_,i)=>[Math.sin(i*step),Math.cos(i*step)] as const);
  const positions:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[];
  const vertex=(i:number,y:number,nx:number,ny:number,nz:number,u:number,v:number)=>{
    const [x,z]=ring[i%sides]!;
    positions.push(.5*x,y,.5*z);normals.push(nx,ny,nz);uv.push(u,v);
  };
  for(let i=0;i<sides;i++){
    const start=positions.length/3,normal=(i+.5)*step,nx=Math.sin(normal),nz=Math.cos(normal);
    vertex(i,-.5,nx,0,nz,i/sides,0);
    vertex(i+1,-.5,nx,0,nz,(i+1)/sides,0);
    vertex(i,.5,nx,0,nz,i/sides,1);
    vertex(i+1,.5,nx,0,nz,(i+1)/sides,1);
    indices.push(start,start+1,start+2,start+1,start+3,start+2);
  }
  for(const sign of [1,-1]){
    const start=positions.length/3;
    for(let i=0;i<sides;i++){
      const [x,z]=ring[i]!;
      vertex(i,.5*sign,0,sign,0,.5+.5*z,.5+.5*x*sign);
    }
    for(let i=1;i<sides-1;i++){
      const a=start+i,b=a+1;
      if(sign===1)indices.push(start,a,b);
      else indices.push(start,b,a);
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  return geometry;
}
