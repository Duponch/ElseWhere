type PauseLease={speed:number;canResume:()=>boolean;paused:boolean};

/** Holds the speed across one or more consecutive force-pause pages. */
export class NativeDialogPause{
  private lease:PauseLease|undefined;
  private pending=Promise.resolve();
  active=false;

  constructor(private readonly host:{
    capture:()=>Omit<PauseLease,'paused'>;
    setSpeed:(speed:number)=>Promise<unknown>;
    onError:(error:unknown)=>void;
  }){}

  set(active:boolean):void{
    if(active===this.active)return;
    this.active=active;
    if(active)this.lease??={...this.host.capture(),paused:false};
    const lease=this.lease;
    this.pending=this.pending.then(async()=>{
      if(!lease||lease!==this.lease||active!==this.active)return;
      if(active){
        if(lease.speed>0&&!lease.paused){await this.host.setSpeed(0);lease.paused=true;}
        return;
      }
      try{
        if(lease.paused&&lease.canResume()){
          lease.paused=false;
          await this.host.setSpeed(lease.speed);
        }
      }finally{
        if(!this.active&&this.lease===lease)this.lease=undefined;
      }
    }).catch(error=>this.host.onError(error));
  }

  /** A confirmed new game owns its own speed. */
  discardResume():void{this.lease=undefined;}
  whenSettled():Promise<void>{return this.pending;}
}
