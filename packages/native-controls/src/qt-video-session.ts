import type {NativeVideoPlayerProps,NativeVideoStatus} from "./NativeVideoPlayer.types.ts";

function micros(seconds:number){
  const value=Math.round(seconds*1_000_000);
  return Number.isSafeInteger(value)&&value>0?value:0;
}

/** One session per mounted source. Qt uses seconds and coalesces rapid seeks. */
export function createQtVideoSession(){
  let current:NativeVideoPlayerProps|undefined;
  let loaded=false,failed=false,ended=false,positionUs=0,durationUs=0;
  let requestedToken="",completedToken="",pendingSeconds:number|undefined;
  function emit(status:NativeVideoStatus["status"],error=""){
    current?.onStatus({sourceId:current.sourceId,status,positionUs,durationUs,seekToken:completedToken,error});
  }
  function seek(player:{seek:(seconds:number)=>void}|null){
    if(!loaded||!player||!current?.seekToken||current.seekToken===requestedToken)return;
    requestedToken=current.seekToken;
    pendingSeconds=(current.seekTimeUs??0)/1_000_000;
    ended=false;
    player.seek(pendingSeconds);
  }
  return {
    detach(){current=undefined;},
    sync(props:NativeVideoPlayerProps,player:{seek:(seconds:number)=>void}|null){
      const previous=current;
      current=props;
      if(failed)return;
      if(!previous&&!loaded){
        if(props.uri.startsWith("content://")){
          failed=true;
          emit("error","Android content URIs cannot be played on QNX");
        }else emit("loading");
      }
      seek(player);
      if(loaded&&!ended&&previous?.paused!==props.paused&&props.paused)emit("paused");
    },
    load(seconds:number,player:{seek:(seconds:number)=>void}|null){
      if(!current||failed)return;
      durationUs=micros(seconds);
      loaded=true;
      emit("ready");
      seek(player);
      if(current.paused)emit("paused");
    },
    progress(seconds:number){
      if(!current||!loaded||failed||ended||pendingSeconds!==undefined)return;
      positionUs=micros(seconds);
      emit(current.paused?"paused":"playing");
    },
    sought(seconds:number,target:number){
      if(!current||failed||pendingSeconds===undefined||Math.abs(target-pendingSeconds)>0.000001)return;
      completedToken=requestedToken;
      pendingSeconds=undefined;
      positionUs=micros(seconds);
      emit(current.paused?"paused":"playing");
    },
    end(){
      if(!current||failed||ended)return;
      ended=true;
      pendingSeconds=undefined;
      positionUs=durationUs||positionUs;
      emit("ended");
    },
    error(message:string){
      if(!current||failed)return;
      failed=true;
      emit("error",message||"Qt Multimedia could not play this source");
    },
  };
}
