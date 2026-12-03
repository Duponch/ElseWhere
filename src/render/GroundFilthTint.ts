import * as THREE from 'three/webgpu';
import {Fn,If,Loop,float,mix,texture,uniform,vec2,vec3} from 'three/tsl';
import {FILTH_ATLAS} from './filth-appearance';
import type {FilthPresentationPiece} from './filth-presentation-pieces';

const wordsPerPiece=12;
type GroundBlock=readonly FilthPresentationPiece[];
type Occurrence={block:GroundBlock;piece:FilthPresentationPiece};
type CellRange={first:number;capacity:number;rows:Occurrence[]};
function coveredBy(piece:FilthPresentationPiece,width:number,height:number,visit:(x:number,z:number)=>void):void {
  const p=piece.patch;
  const west=Math.max(0,Math.floor(p.minX+.5)),east=Math.min(width-1,Math.floor(p.maxX+.5));
  const north=Math.max(0,Math.floor(p.minZ+.5)),south=Math.min(height-1,Math.floor(p.maxZ+.5));
  for(let z=north;z<=south;z++)for(let x=west;x<=east;x++)visit(x,z);
}
function writePiece(values:Float32Array,at:number,{decal:d,patch:p}:FilthPresentationPiece):void {
  const angle=Math.fround(d.rotation);
  values[at++]=d.x;values[at++]=d.z;
  values[at++]=Math.cos(angle);values[at++]=Math.sin(angle);
  values[at++]=d.width;values[at++]=d.height;values[at++]=d.tile;values[at++]=Number(d.flip);
  values[at++]=p.minX;values[at++]=p.minZ;values[at++]=p.maxX;values[at]=p.maxZ;
}
function upload(map:THREE.DataTexture,data:Float32Array,w:number,h:number):void {
  if(map.image.width!==w||map.image.height!==h)map.dispose();
  map.image={data,width:w,height:h};map.needsUpdate=true;
}
/** A spatial directory of the existing decal pieces, never a blade census.
 * Records keep the same F32 pose/shape/clip and draw order as FilthLayer. The
 * atlas itself is shared, so the root reads its actual pigment and soft edge. */
export class GroundFilthTint {
  readonly index=new THREE.DataTexture(new Float32Array(4),1,1,THREE.RGBAFormat,THREE.FloatType);
  readonly records=new THREE.DataTexture(new Float32Array(12),3,1,THREE.RGBAFormat,THREE.FloatType);
  private readonly bounds=uniform(new THREE.Vector4(0,0,-1,-1));
  private readonly indexSize=uniform(new THREE.Vector2(1,1));
  private readonly recordsSize=uniform(new THREE.Vector2(3,1));
  private readonly active=uniform(0);
  private coveredCells:ReadonlySet<number>=new Set();
  /** Immutable adoption snapshots let grass reuse its existing alpha channel
   * as a candidate flag. Stable membership keeps the same snapshot identity. */
  get cells():ReadonlySet<number>{return this.coveredCells;}
  private width=0;
  private height=0;
  private ground:readonly GroundBlock[]=[];
  private ranges=new Map<number,CellRange>();
  private end=0;
  private live=0;
  constructor(readonly atlas:THREE.DataTexture){
    for(const map of [this.index,this.records]){map.minFilter=map.magFilter=THREE.NearestFilter;map.generateMipmaps=false;map.needsUpdate=true;}
  }
  shade(base:THREE.Node,root:THREE.Node,enabled:THREE.Node<'bool'>):THREE.Node {
    return Fn(()=>{
      const result=vec3(base as ReturnType<typeof vec3>).toVar(),p=vec2(root as ReturnType<typeof vec2>),cell=p.add(.5).floor();
      If(enabled.and(this.active.greaterThan(0)).and(cell.x.greaterThanEqual(this.bounds.x)).and(cell.y.greaterThanEqual(this.bounds.y))
        .and(cell.x.lessThanEqual(this.bounds.z)).and(cell.y.lessThanEqual(this.bounds.w)),()=>{
        const range=texture(this.index,cell.sub(this.bounds.xy).add(.5).div(this.indexSize)).level(float(0));
        Loop({start:0,end:range.y.toInt(),type:'int'},({i})=>{
          const record=range.x.add(float(i)).mul(3),at=vec2(record.mod(this.recordsSize.x),record.div(this.recordsSize.x).floor());
          const clip=texture(this.records,at.add(vec2(2.5,.5)).div(this.recordsSize)).level(float(0));
          If(p.x.greaterThanEqual(clip.x).and(p.y.greaterThanEqual(clip.y)).and(p.x.lessThan(clip.z)).and(p.y.lessThan(clip.w)),()=>{
            // Reject other physical pieces before fetching their transform.
            // Keep the accepted root's UV arithmetic and pigment unchanged.
            const pose=texture(this.records,at.add(.5).div(this.recordsSize)).level(float(0));
            const shape=texture(this.records,at.add(vec2(1.5,.5)).div(this.recordsSize)).level(float(0));
            const delta=p.sub(pose.xy),local=vec2(delta.x.mul(pose.z).add(delta.y.mul(pose.w)),delta.y.mul(pose.z).sub(delta.x.mul(pose.w))).div(shape.xy).add(.5);
            If(local.x.greaterThanEqual(0).and(local.y.greaterThanEqual(0)).and(local.x.lessThanEqual(1)).and(local.y.lessThanEqual(1)),()=>{
              const flipped=vec2(shape.w.greaterThan(0).select(local.x.oneMinus(),local.x),local.y);
              const atlasUV=flipped.add(vec2(shape.z.mod(FILTH_ATLAS.columns),shape.z.div(FILTH_ATLAS.columns).floor())).div(vec2(FILTH_ATLAS.columns,FILTH_ATLAS.rows));
              const pigment=texture(this.atlas,atlasUV).level(float(0));
              result.assign(mix(result,pigment.rgb,pigment.a));
            });
          });
        });
      });
      return result;
    })();
  }
  /** Source blocks survive the decal producer's updates by identity. Touch the
   * old and new footprints of the changed blocks, retaining blend order among
   * the surviving pieces. Changing the directory bounds or source order is a
   * complete rebuild, as is excessive fragmentation of the record texture. */
  private patch(ground:readonly GroundBlock[]):boolean {
    if(!this.ground.length||!ground.length)return false;
    const order=new Map<GroundBlock,number>();
    for(let i=0;i<ground.length;i++)order.set(ground[i]!,i);
    if(order.size!==ground.length)return false;
    const removed=new Set<GroundBlock>(),added=new Set(ground);
    let last=-1;
    for(const block of this.ground){
      const current=order.get(block);
      if(current===undefined){removed.add(block);continue;}
      if(current<=last)return false;
      last=current;added.delete(block);
    }
    const dirty=new Map<number,Occurrence[]>(),bounds=this.bounds.value,width=this.width;
    let outside=false;
    for(const blocks of [removed,added])for(const block of blocks)for(const piece of block)coveredBy(piece,width,this.height,(x,z)=>{
      if(x<bounds.x||x>bounds.z||z<bounds.y||z>bounds.w){outside=true;return;}
      const cell=z*width+x;
      let rows=dirty.get(cell);
      if(!rows){rows=(this.ranges.get(cell)?.rows??[]).filter(row=>!removed.has(row.block));dirty.set(cell,rows);}
      if(blocks===added)rows.push({block,piece});
    });
    if(outside)return false;
    let end=this.end,live=this.live;
    const writes=new Map<number,CellRange>();
    for(const [cell,rows]of dirty){
      const old=this.ranges.get(cell);
      live+=rows.length-(old?.rows.length??0);
      rows.sort((a,b)=>order.get(a.block)!-order.get(b.block)!);
      if(!rows.length)continue;
      if(old&&rows.length<=old.capacity)writes.set(cell,{first:old.first,capacity:old.capacity,rows});
      else {writes.set(cell,{first:end,capacity:rows.length,rows});end+=rows.length;}
    }
    if(end>2*live+128||end*3>=2**24)return false;
    const index=this.index.image.data as Float32Array,iw=this.index.image.width;
    let records=this.records.image.data as Float32Array;
    if(end*wordsPerPiece>records.length){
      const rw=Math.min(1023,end*3),rh=Math.ceil(end*3/rw),next=new Float32Array(rw*rh*4);
      next.set(records);records=next;upload(this.records,records,rw,rh);this.recordsSize.value.set(rw,rh);
    }else if(writes.size)this.records.needsUpdate=true;
    let coverage:Set<number>|undefined,indexChanged=false;
    for(const cell of dirty.keys()){
      const next=writes.get(cell),old=this.ranges.get(cell);
      if(next){this.ranges.set(cell,next);let offset=next.first*wordsPerPiece;
        for(const row of next.rows){writePiece(records,offset,row.piece);offset+=wordsPerPiece;}
      }else this.ranges.delete(cell);
      if(!!next!==!!old){coverage??=new Set(this.coveredCells);if(next)coverage.add(cell);else coverage.delete(cell);}
      const at=((Math.floor(cell/width)-bounds.y)*iw+cell%width-bounds.x)*4,first=next?.first??0,count=next?.rows.length??0;
      if(index[at]!==first||index[at+1]!==count){index[at]=first;index[at+1]=count;indexChanged=true;}
    }
    if(indexChanged)this.index.needsUpdate=true;
    if(coverage)this.coveredCells=coverage;
    this.active.value=Number(live>0);this.ground=ground;this.end=end;this.live=live;
    return true;
  }
  update(ground:readonly GroundBlock[],width:number,height:number,patchResident=false):void {
    if(this.width===width&&this.height===height&&(this.ground===ground||!this.ground.length&&!ground.length))return;
    if(patchResident&&this.width===width&&this.height===height&&this.patch(ground))return;
    const buckets=new Map<number,Occurrence[]>();
    let references=0;
    let minX=width,minZ=height,maxX=-1,maxZ=-1;
    for(const block of ground)for(const piece of block){
      const row={block,piece};coveredBy(piece,width,height,(x,z)=>{
        const cell=z*width+x,list=buckets.get(cell);if(list)list.push(row);else buckets.set(cell,[row]);
        references++;
        minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);
      });
    }
    let coverageChanged=buckets.size!==this.coveredCells.size;
    if(!coverageChanged)for(const cell of buckets.keys())if(!this.coveredCells.has(cell)){coverageChanged=true;break;}
    if(coverageChanged)this.coveredCells=new Set(buckets.keys());
    const present=buckets.size>0,w=present?maxX-minX+1:1,h=present?maxZ-minZ+1:1,index=new Float32Array(w*h*4);
    // Store directly in the final texture order. Three adjacent texels per
    // piece; rows never split a record, and unused tail texels remain zero.
    const texels=references*3,rw=Math.min(1023,Math.max(3,texels)),rh=Math.max(1,Math.ceil(texels/rw));
    const records=new Float32Array(rw*rh*4);
    this.ranges.clear();let offset=0;
    for(const [cell,rows]of buckets){
      const at=((Math.floor(cell/width)-minZ)*w+cell%width-minX)*4;
      const first=offset/wordsPerPiece;
      index[at]=first;index[at+1]=rows.length;
      this.ranges.set(cell,{first,capacity:rows.length,rows});
      for(const row of rows){writePiece(records,offset,row.piece);offset+=wordsPerPiece;}
    }
    upload(this.index,index,w,h);upload(this.records,records,rw,rh);
    this.indexSize.value.set(w,h);this.recordsSize.value.set(rw,rh);this.bounds.value.set(minX,minZ,maxX,maxZ);this.active.value=Number(present);
    this.ground=ground;this.width=width;this.height=height;this.end=this.live=references;
  }
  dispose():void {this.ranges.clear();this.index.dispose();this.records.dispose();}
}
