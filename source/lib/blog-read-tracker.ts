// A view belongs to one qualifying page visit, not a person or browser.
// The same random receipt is used for retries so the server can count once.
export type ReadResult='ok'|'retry'|'stop';

export function startBlogRead(opts:{
  send:(visitId:string)=>Promise<ReadResult>;
  newVisitId:()=>string;
  visible:()=>boolean;
  setTimer:(callback:()=>void,ms:number)=>number;
  clearTimer:(timer:number)=>void;
}){
  let timer:number|undefined;
  let retryTimer:number|undefined;
  let disposed=false;
  let qualified=false;
  let visitId=opts.newVisitId();
  let generation=0;
  function clear(){
    if(timer!==undefined) opts.clearTimer(timer);
    if(retryTimer!==undefined) opts.clearTimer(retryTimer);
    timer=retryTimer=undefined;
  }
  async function record(id:string,attempt:number,version:number){
    if(disposed||generation!==version) return;
    let result:ReadResult='retry';
    try{result=await opts.send(id);}catch{/* Retry transient failures. */}
    if(disposed||generation!==version||result!=='retry'||attempt>=3) return;
    retryTimer=opts.setTimer(()=>{void record(id,attempt+1,version);},1000*2**attempt);
  }
  function check(){
    if(timer!==undefined) opts.clearTimer(timer);
    timer=undefined;
    if(disposed||qualified||!opts.visible()) return;
    timer=opts.setTimer(()=>{
      timer=undefined;
      if(disposed||qualified||!opts.visible()) return;
      qualified=true;
      void record(visitId,0,generation);
    },5000);
  }
  function restart(){
    if(disposed) return;
    clear();generation++;qualified=false;visitId=opts.newVisitId();check();
  }
  function dispose(){disposed=true;clear();}
  check();
  return {check,restart,dispose};
}
