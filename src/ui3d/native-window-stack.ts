import type {NativePage} from './native-contract';

const order={inspect:0,main:1,dialog:2,super:3};
export function nativeWindowLayer(page:NativePage):number{
 return order[page.windowLayer??(page.layout==='inspector'?'inspect':page.floatMenu?'super':'dialog')];
}

function windowType(page:NativePage):string{
 return page.windowType??(page.layout==='info'?'info-card':page.id);
}

/** Game windows live independently of the inspector and the selected main tab. */
export class NativeWindowStack {
 private windows:NativePage[]=[];
 get pages():readonly NativePage[]{return this.windows;}
 get current():NativePage|undefined{return this.windows.at(-1);}
 set current(page:NativePage|undefined){if(page)this.show(page);else this.windows.pop();}
 has(page:NativePage):boolean{return this.windows.includes(page);}
 remove(id:string):void{const at=this.windows.findIndex(page=>page.id===id);if(at>=0)this.windows.splice(at,1);}
 clear():void{this.windows.length=0;}
 show(page:NativePage):void{
  const at=this.windows.findIndex(item=>windowType(item)===windowType(page));
  if(at>=0){
   if(this.windows[at]!.id===page.id){this.windows[at]=page;return;}
   this.windows.splice(at,1);
  }
  this.insert(page);
 }
 focus(page:NativePage):void{
  const at=this.windows.indexOf(page);if(at<0||page===this.current)return;
  this.windows.splice(at,1);this.insert(page);
 }
 refresh(project:(page:NativePage)=>NativePage|null):void{
  for(let i=this.windows.length-1;i>=0;i--){
   const page=project(this.windows[i]!);
   if(page)this.windows[i]=page;
   else this.windows.splice(i,1);
  }
 }
 private insert(page:NativePage):void{
  const layer=nativeWindowLayer(page),at=this.windows.findIndex(item=>nativeWindowLayer(item)>layer);
  this.windows.splice(at<0?this.windows.length:at,0,page);
 }
}
