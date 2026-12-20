import {useLayoutEffect,useMemo,useRef,type ComponentType,type Ref} from "react";
import {UIManager,type ViewProps} from "react-native";
import {assertVideoRequest,type NativeVideoPlayerProps} from "./NativeVideoPlayer.types.ts";
import {createQtVideoSession} from "./qt-video-session.ts";
export type {NativeVideoPlayerProps,NativeVideoStatus} from "./NativeVideoPlayer.types.ts";

type Player={seek:(seconds:number)=>void};
// The host supplies this optional peer. Keep it out of mobile and browser bundles.
declare function require(id:"@rn-qnx/react-native-qnx/qt"):{
  QtVideo:ComponentType<ViewProps&{
    ref:Ref<Player>;source:string;paused:boolean;muted:boolean;volume:number;rate:number;
    controls:boolean;resizeMode:"contain";
    onLoad:(event:{duration:number})=>void;
    onProgress:(event:{currentTime:number})=>void;
    onSeek:(event:{currentTime:number;seekTime:number})=>void;
    onError:(event:{message:string})=>void;
    onEnd:()=>void;
  }>;
};
const {QtVideo}=require("@rn-qnx/react-native-qnx/qt");

export function NativeVideoPlayer(props:NativeVideoPlayerProps){
  assertVideoRequest(props);
  return <Source key={JSON.stringify([props.sourceId,props.uri])} {...props}/>;
}

function Source(props:NativeVideoPlayerProps){
  const player=useRef<Player>(null);
  const session=useMemo(createQtVideoSession,[]);
  useLayoutEffect(()=>()=>session.detach(),[session]);
  const available=UIManager.hasViewManagerConfig("QnxQtVideo");
  useLayoutEffect(()=>{
    session.sync(props,player.current);
    if(!available)session.error("This host requires Qt Multimedia and RNQNX_ENABLE_QT_VIDEO=ON");
  });
  if(!available||props.uri.startsWith("content://"))return null;
  return <QtVideo ref={player} accessible accessibilityLabel={props.label}
    source={props.uri} paused={props.paused} muted={props.muted??false}
    volume={props.volume??1} rate={props.rate??1} controls={false} resizeMode="contain"
    style={{width:props.width,height:props.height}}
    onLoad={event=>session.load(event.duration,player.current)}
    onProgress={event=>session.progress(event.currentTime)}
    onSeek={event=>session.sought(event.currentTime,event.seekTime)}
    onError={event=>session.error(event.message)}
    onEnd={session.end}/>;
}
