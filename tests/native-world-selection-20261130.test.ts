import {expect,test} from 'vitest';
import {selectNativeWorldObjects,worldMarkersInRectangle,worldSelectionRectangle,type NativeWorldMarker} from '../src/ui3d/native-world-selection';

function marker(kind:NativeWorldMarker['kind'],id:number,type:string=kind):NativeWorldMarker {
 return {kind,id,key:`${kind}:${id}`,type,tile:42,label:`Objet ${id}`,color:0};
}
const first=marker('caravan',1),second=marker('caravan',2),camp=marker('map',1,'camp'),site=marker('site',1,'item-stash');

test('click selects identities and cycles overlapping objects; Shift adds and toggles',()=>{
 const hits=[first,camp],visible=[...hits,site,second];
 expect(selectNativeWorldObjects([],hits,visible,'click',false)).toEqual([first.key]);
 expect(selectNativeWorldObjects([first.key],hits,visible,'click',false)).toEqual([camp.key]);
 expect(selectNativeWorldObjects([site.key],hits,visible,'click',true)).toEqual([site.key,first.key]);
 expect(selectNativeWorldObjects([site.key,first.key],hits,visible,'click',true)).toEqual([site.key]);
 expect(selectNativeWorldObjects([first.key],[],visible,'click',true)).toEqual([first.key]);
 expect(selectNativeWorldObjects([first.key],[],visible,'click',false)).toEqual([]);
});

test('double-click expands to the same visible type and keeps existing Shift selection',()=>{
 const hidden=marker('caravan',3),visible=[first,second,camp,site];
 expect(selectNativeWorldObjects([camp.key],[first],visible,'double',false)).toEqual([first.key,second.key]);
 const added=selectNativeWorldObjects([camp.key],[first],visible,'double',true);
 expect(added).toEqual([camp.key,first.key,second.key]);
 expect(added).not.toContain(hidden.key);
});

test('a reversed rectangle prioritizes caravans inside it and keeps earlier Shift selections',()=>{
 const at=(marker:NativeWorldMarker,x:number,y:number)=>({marker,x,y});
 const visible=[at(first,20,12),at(second,80,12),at(camp,21,15),at(site,26,27)];
 const box=worldSelectionRectangle({x:35,y:28},{x:12,y:9});
 const hits=worldMarkersInRectangle(visible,box);
 expect(hits).toEqual([first]);
 expect(selectNativeWorldObjects([site.key,first.key],hits,[], 'rectangle',true)).toEqual([site.key,first.key]);
 expect(worldMarkersInRectangle(visible,{left:21,top:15,width:6,height:13})).toEqual([camp,site]);
});
